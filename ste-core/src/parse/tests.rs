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
        b"Key;FormIDCandidates;OverrideMap;Category\nBroken;P:1=A;;flag\nAbsent;P:2=B;;flag".to_vec());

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
    tables.insert("books_tracker.csv".into(), b"Key;BaseKeys;PersistentRefs\nTarget;Skyrim.esm:123;".to_vec());
    let mut rules = crate::rules::COLUMNS.join(";");
    for kind in ["BOOK", "COLLECTIBLE"] {
        rules.push_str(&format!("\n{kind};{kind};Skyrim.esm;;456;;done;;BOOK;Target;done;keep"));
    }
    tables.insert("rules.csv".into(), rules.into_bytes());
    let json = parse_save(&empty_save(), "test.ess", &tables, &mut |_| {}).unwrap();
    assert!(json.contains(r#""ruleFacts":{"BOOK":{"done":null"#));
    assert!(json.contains(r#""COLLECTIBLE":{"done":null"#));
}

#[test]
fn collectible_errors_take_precedence_over_book_errors() {
    let mut tables = empty_tables();
    tables.insert("collectibles_tracker.csv".into(), b"Key;BaseKeys;PersistentRefs\nItem;Skyrim.esm:123;".to_vec());
    tables.remove("books_tracker.csv");
    let err = parse_save(&empty_save(), "test.ess", &tables, &mut |_| {}).unwrap_err();
    assert_eq!(err.stage, 11);
    assert_eq!(err.message, "column Mode missing");
}
