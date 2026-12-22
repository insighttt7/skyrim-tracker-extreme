use super::*;

fn empty_save() -> Vec<u8> {
    let mut raw = b"TESV_SAVEGAME".to_vec();
    raw.extend(48u32.to_le_bytes());
    raw.extend(12u32.to_le_bytes());
    raw.extend([0; 44]);

    raw.push(78);
    raw.extend(3u32.to_le_bytes());
    raw.extend([0; 3]);
    // both empty sections start immediately after the 25 layout words
    let end = raw.len() as u32 + 25 * 4;
    for index in 0..25 {
        raw.extend(if matches!(index, 0 | 4) { end } else { 0 }.to_le_bytes());
    }
    raw.extend(0u32.to_le_bytes());
    raw
}

fn empty_tables() -> Tables {
    CSV_ORDER.into_iter().filter(|name| *name != "rules.csv").map(|name| (name.into(), Vec::new())).collect()
}

#[test]
fn empty_save_reports_all_stages_in_order() {
    let mut stages = Vec::new();
    let json = parse_save(&empty_save(), "test.ess", &empty_tables(), &mut |s| stages.push(s)).unwrap();
    assert_eq!(stages, (0..14).collect::<Vec<_>>());
    assert!(json.contains(r#""plugins":{"full":[],"light":[]},"categories":{}"#));
    assert!(json.ends_with(r#""questStages":{},"questStageStates":{}}"#));
}

#[test]
fn plugin_size_warnings_do_not_change_the_export() {
    let mut raw = empty_save();
    let tables = empty_tables();
    let expected = parse_save(&raw, "test.ess", &tables, &mut |_| {}).unwrap();
    // signature, header length, header and form version precede the size field
    let offset = 13 + 4 + 48 + 1;
    for declared in [3u32, 0, 5, u32::MAX] {
        raw[offset..offset + 4].copy_from_slice(&declared.to_le_bytes());
        let mut warnings = Vec::new();
        let json = parse_save_with_diagnostics(
            &raw, "test.ess", &tables, &[], &HashSet::new(), &mut |_| {}, &mut |s| warnings.push(s.to_owned()),
        ).unwrap();
        assert_eq!(json, expected);
        if declared == 3 {
            assert!(warnings.is_empty());
        } else {
            assert_eq!(warnings.len(), 1);
            assert!(warnings[0].contains(&format!("declared {declared} bytes, read 3 bytes")));
        }
    }
}

#[test]
fn truncated_plugin_list_still_fails_at_stage_two() {
    let mut raw = empty_save();
    raw.truncate(13 + 4 + 48 + 1 + 4 + 2);
    let err = parse_save_with_diagnostics(
        &raw, "test.ess", &empty_tables(), &[], &HashSet::new(), &mut |_| {}, &mut |_| panic!("unexpected warning"),
    ).unwrap_err();
    assert_eq!(err.stage, 2);
}

#[test]
fn missing_tables_keep_their_original_error_stages() {
    for (name, stage, last) in
        [("quests_tracker.csv", 0, 3), ("perks_tracker.csv", 10, 10), ("books_tracker.csv", 12, 12)]
    {
        let mut tables = empty_tables();
        tables.remove(name);
        let mut stages = Vec::new();
        let err = parse_save(&empty_save(), "test.ess", &tables, &mut |s| stages.push(s)).unwrap_err();
        assert!(err.table_error);
        assert_eq!(err.stage, stage);
        assert_eq!(err.message, format!("table {name} missing"));
        assert_eq!(stages, (0..=last).collect::<Vec<_>>());
    }
}

#[test]
fn unreadable_quest_is_distinct_from_absent_quest() {
    let mut raw = empty_save();
    let mut tables = empty_tables();
    tables.insert("quests_tracker.csv".into(),
        b"Key;Candidates;StageOverrides;TrackingMode\nBroken;P:1=A;;flag\nAbsent;P:2=B;;flag".to_vec());

    // replace the empty plugin list and layout with a single truncated quest payload
    raw.truncate(raw.len() - (4 + 3 + 25 * 4 + 4));
    raw.extend(6u32.to_le_bytes());
    raw.extend([1, 1, 0, b'P', 0, 0]);
    let form = [0x40, 0, 1, 2, 0, 0, 0, 8, 1, 1, 0, 0];
    let start = raw.len() as u32 + 25 * 4;
    for index in 0..25 {
        let value = match index {
            0 => start + form.len() as u32,
            4 => start,
            9 => 1,
            _ => 0,
        };
        raw.extend(value.to_le_bytes());
    }
    raw.extend(form);
    raw.extend(0u32.to_le_bytes());
    let json = parse_save(&raw, "test.ess", &tables, &mut |_| {}).unwrap();
    assert!(json.contains(r#""quests":{"done":[],"unknown":["Broken"]}"#));
}

#[test]
fn item_rules_do_not_require_a_synthetic_tracker_key() {
    let mut tables = empty_tables();
    tables.insert("books_tracker.csv".into(), b"Key;BaseIDs;PersistentRefIDs\nTarget;Skyrim.esm:123;".to_vec());
    let mut rules = crate::rules::COLUMNS.join(";");
    for kind in ["BOOK", "COLL"] {
        rules.push_str(&format!("\n{kind};{kind};Skyrim.esm;;456;;done;;BOOK;Target;done;keep"));
    }
    tables.insert("rules.csv".into(), rules.into_bytes());
    let json = parse_save(&empty_save(), "test.ess", &tables, &mut |_| {}).unwrap();
    assert!(json.contains(r#""ruleFacts":{"BOOK":{"done":null"#));
    assert!(json.contains(r#""COLL":{"done":null"#));
}

#[test]
fn kagrumez_gems_count_individually_in_totals() {
    use crate::engine::{Catalog, Category, Snapshot, Total};

    let mut tables = empty_tables();
    tables.insert("collectibles_tracker.csv".into(),
        b"Block;Key;BaseIDs;PersistentRefIDs;MatchMode;RequiredCount\nItems;Gems;Dragonborn.esm:02145A;;COUNT;5".to_vec());
    let catalog = std::sync::Arc::new(Catalog::from_page_tables(&tables).unwrap());
    for done in [5, 2, 0] {
        let mut facts = extract_facts(
            &empty_save(), "test.ess", &tables, &[], &HashSet::new(), &mut |_| {}, &mut |_| {},
        ).unwrap();
        let gems = &mut facts.categories.collectibles[0];
        gems.progress.as_mut().unwrap().have = done;
        gems.status = if done == 5 { model::Status::Obtained } else { model::Status::Incomplete };
        let snapshot = Snapshot::new(catalog.clone(), facts).unwrap();
        let report = snapshot.progress(&HashSet::new());
        let expected = Total { done, total: 5 };
        assert_eq!(report.blocks[0], expected);
        assert_eq!(report.panels["collectibles"], expected);
        assert_eq!(report.totals[&Category::Collectibles], expected);
    }
}

#[test]
fn collectible_errors_take_precedence_over_book_errors() {
    let mut tables = empty_tables();
    tables.insert("collectibles_tracker.csv".into(), b"Key;BaseIDs;PersistentRefIDs\nItem;Skyrim.esm:123;".to_vec());
    tables.remove("books_tracker.csv");
    let err = parse_save(&empty_save(), "test.ess", &tables, &mut |_| {}).unwrap_err();
    assert_eq!(err.stage, 11);
    assert_eq!(err.message, "column MatchMode missing");
}
