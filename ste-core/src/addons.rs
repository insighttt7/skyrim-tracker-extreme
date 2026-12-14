//! validate manifests and tables before merging any rows from an add-on

use crate::parse::Tables;
use crate::pycsv::{decode_utf8_sig, dict_reader, header, py_int10, py_int16, Row, LIST_SEPARATOR};
use std::collections::{HashMap, HashSet};
use std::path::Path;

pub const ADDON_FORMAT: &str = "ste-addon/1";

/// the files an add-on may have, with the columns each must have
pub const ADDON_FILES: [(&str, &[&str]); 14] = [
    ("rules.csv", crate::rules::COLUMNS),
    ("quests_tracker.csv", &["Tab", "Section", "Block", "SubBlock", "Name", "EditorIDs", "Key", "NoCount",
        "FormIDCandidates", "OverrideMap", "Category", "ContentPlugin", "After", "Tags"]),
    ("locations_tracker.csv", &["Block", "SubBlock", "Name", "Tags", "MarkerFormIDs", "Key", "After"]),
    ("spells_tracker.csv", &["Block", "SubBlock", "Name", "Tags", "Plugin", "LocalID", "EditorID", "After"]),
    ("shouts_tracker.csv", &["Block", "Name", "Tags", "Plugin", "LocalID", "EditorID", "After"]),
    ("enchanting_tracker.csv", &["Block", "Name", "Tags", "Plugin", "LocalID", "EditorID", "After"]),
    ("ingredients_tracker.csv", &["Block", "Name", "Tags", "Plugin", "LocalID", "EditorID", "AltCandidates",
        "ContentPlugin", "After"]),
    ("perks_tracker.csv", &["Block", "SubBlock", "Name", "Tags", "Plugin", "LocalID", "EditorID", "Source", "After"]),
    ("books_tracker.csv", &["Block", "SubBlock", "Name", "Tags", "BaseKeys", "BaseEditorIDs", "Key", "PersistentRefs", "After"]),
    ("collectibles_tracker.csv", &["Block", "Name", "Tags", "Mode", "Required", "BaseKeys", "BaseEditorIDs", "Key", "PersistentRefs", "After"]),
    ("stats_forms.csv", &["Signature", "Plugin", "LocalID", "EditorID", "Name", "School"]),
    ("collectibles_houses.csv", &["Kind", "House", "Plugin", "LocalID"]),
    ("map_markers.csv", &["FormID", "Plugin", "CanTravelTo"]),
    ("remove.csv", &["Category", "Key"]),
];

/// remove.csv categories and their tables
pub const CATEGORIES: [(&str, &str); 10] = [
    ("rules", "rules.csv"),
    ("quests", "quests_tracker.csv"),
    ("locations", "locations_tracker.csv"),
    ("spells", "spells_tracker.csv"),
    ("shouts", "shouts_tracker.csv"),
    ("enchanting", "enchanting_tracker.csv"),
    ("ingredients", "ingredients_tracker.csv"),
    ("perks", "perks_tracker.csv"),
    ("books", "books_tracker.csv"),
    ("collectibles", "collectibles_tracker.csv"),
];

const TABS: [&str; 6] = ["Skyrim", "Dawnguard", "Dragonborn", "Townsfolk Requests", "Hidden Bosses", "Treasures"];

pub struct Addon {
    pub folder: String,
    pub id: String,
    pub name: String,
    pub version: String,
    pub author: String,
    pub tracker: String,
    pub plugin: String,
    pub tag: String,
    pub requires: Vec<String>,
    /// the add-on's files that were read, by their standard names
    pub tables: Tables,
    /// first error shown for an invalid add-on
    pub error: Option<String>,
    /// every problem found, for error.log
    pub problems: Vec<String>,
}

/// every add-on folder in `dir`, sorted by folder name; no folder = no add-ons
pub fn read_addons(dir: &Path, tracker_version: &str, base: &Tables) -> Vec<Addon> {
    let mut folders: Vec<(String, Vec<AddonFile>)> = Vec::new();
    let entries = match std::fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return Vec::new(),
    };
    for e in entries.flatten() {
        let path = e.path();
        if !path.is_dir() {
            continue;
        }
        let folder = e.file_name().to_string_lossy().into_owned();
        let mut files = Vec::new();
        if let Ok(inner) = std::fs::read_dir(&path) {
            for f in inner.flatten() {
                let name = f.file_name().to_string_lossy().into_owned();
                let low = name.to_lowercase();
                if !(low.ends_with(".json") || low.ends_with(".csv")) || !f.path().is_file() {
                    continue;
                }
                files.push((name, std::fs::read(f.path()).map_err(|e| e.to_string())));
            }
        }
        folders.push((folder, files));
    }
    folders.sort_by_key(|a| a.0.to_lowercase());
    let mut addons: Vec<Addon> = folders.iter().map(|(f, files)| check_addon(f, files, tracker_version, base)).collect();
    check_requires(&mut addons);
    // rejecting one add-on can invalidate another rule target
    loop {
        let all_tables = crate::merge::page_tables(base, &addons);
        let mut rejected = false;
        for a in &mut addons {
            if a.error.is_some() { continue; }
            if let Ok(rules) = crate::rules::read(&a.tables)
                && let Err(e) = crate::rules::validate_targets(&rules, &all_tables)
            {
                a.problems.push(e.clone());
                a.error = Some(e);
                rejected = true;
            }
        }
        if !rejected { break; }
    }
    addons
}

/// a file of an add-on folder: its name and bytes (or why it could not be read)
pub type AddonFile = (String, Result<Vec<u8>, String>);

/// one add-on from its folder name and files
pub fn check_addon(folder: &str, files: &[AddonFile], tracker_version: &str, base: &Tables) -> Addon {
    let mut a = Addon {
        folder: folder.to_string(),
        id: String::new(),
        name: folder.to_string(),
        version: String::new(),
        author: String::new(),
        tracker: String::new(),
        plugin: String::new(),
        tag: String::new(),
        requires: Vec::new(),
        tables: Tables::new(),
        error: None,
        problems: Vec::new(),
    };
    let file = |n: &str| files.iter().find(|(f, _)| f.eq_ignore_ascii_case(n)).map(|(_, b)| b);

    match file("addon.json") {
        None => a.problems.push("no addon.json".into()),
        Some(Err(_)) => a.problems.push("addon.json can not be read".into()),
        Some(Ok(raw)) => match decode_utf8_sig(raw, false) {
            Err(_) => a.problems.push("addon.json is not UTF-8".into()),
            Ok(text) => match json::parse(&text) {
                Err(e) => a.problems.push(format!("addon.json is broken: {e}")),
                Ok(v) => read_manifest(&mut a, &v, folder, tracker_version),
            },
        },
    }

    if file("MapMarkerExport.csv").is_some() {
        a.problems.push("MapMarkerExport.csv is obsolete, use map_markers.csv".into());
    }
    let mut base_keys: HashMap<&str, HashSet<String>> = HashMap::new();
    for (name, cols) in ADDON_FILES.iter() {
        let raw = match file(name) {
            Some(r) => r,
            None => continue,
        };
        let raw = match raw {
            Ok(r) => r,
            Err(_) => {
                a.problems.push(format!("{name} can not be read"));
                continue;
            }
        };
        let text = match decode_utf8_sig(raw, false) {
            Ok(t) => t,
            Err(_) => {
                a.problems.push(format!("{name} is not UTF-8"));
                continue;
            }
        };
        let head = header(&text);
        if *name == "quests_tracker.csv" && head.iter().any(|h| h == "Source") {
            a.problems.push(format!("{name}: use Tags instead of Source"));
            continue;
        }
        let missing: Vec<&str> = cols.iter().filter(|c| !head.iter().any(|h| h == *c)).copied().collect();
        if !missing.is_empty() {
            a.problems.push(format!("{name}: no column {}", missing.join(", ")));
            continue;
        }
        if *name == "rules.csv"
            && let Err(e) = crate::rules::parse(&text)
        {
            a.problems.push(e);
            continue;
        }
        let rows = dict_reader(&text);
        let vanilla = base_keys.entry(name).or_insert_with(|| vanilla_keys(base, name));
        let mut seen = HashSet::new();
        for (i, r) in rows.iter().enumerate() {
            let line = i + 2;
            if let Err(e) = check_row(name, r, vanilla) {
                a.problems.push(format!("{name} line {line}: {e}"));
                continue;
            }
            if let Some(k) = row_key(name, r)
                && !seen.insert(k.to_lowercase())
            {
                a.problems.push(format!("{name} line {line}: key {k} is twice in the table"));
            }
        }
        a.tables.insert(name.to_string(), text.into_bytes());
    }
    if a.tables.is_empty() && a.problems.is_empty() {
        a.problems.push("no tables".into());
    }
    if let Some(p) = a.problems.first() {
        a.error = Some(p.clone());
    }
    a
}

#[cfg(test)]
mod table_tests {
    use super::*;

    fn load(name: &str, csv: &str) -> Addon {
        let manifest = br#"{"format":"ste-addon/1","id":"example","name":"Example","version":"1.0.0","author":"Tests","tracker":"2.2.0","plugin":"P.esm","tag":"TEST"}"#;
        let files = [
            ("addon.json".into(), Ok(manifest.to_vec())),
            (name.into(), Ok(csv.as_bytes().to_vec())),
        ];
        check_addon("example", &files, "2.2.0", &Tables::new())
    }

    #[test]
    fn tracker_keys_must_be_present_and_nonempty() {
        for name in ["locations_tracker.csv", "books_tracker.csv", "collectibles_tracker.csv", "quests_tracker.csv"] {
            let cols = ADDON_FILES.iter().find(|(file, _)| *file == name).unwrap().1;
            let missing = cols.iter().copied().filter(|c| *c != "Key").collect::<Vec<_>>().join(";");
            assert_eq!(load(name, &missing).error, Some(format!("{name}: no column Key")));
            let empty = format!("{}\n{}", cols.join(";"), ";".repeat(cols.len() - 1));
            assert_eq!(load(name, &empty).error, Some(format!("{name} line 2: no key")));
        }
    }

    #[test]
    fn marker_table_requires_current_name_and_travel_column() {
        let csv = "FormID;Plugin;CanTravelTo\n000123;P.esm;";
        assert!(load("map_markers.csv", csv).error.is_none());
        assert!(load("MapMarkerExport.csv", csv).error.unwrap().contains("map_markers.csv"));
        let old = csv.replace("CanTravelTo", "AlwaysVisible");
        assert!(load("map_markers.csv", &old).error.unwrap().contains("CanTravelTo"));
    }

    #[test]
    fn location_keys_do_not_depend_on_marker_order() {
        let name = "locations_tracker.csv";
        let csv = "Block;SubBlock;Name;Tags;MarkerFormIDs;Key;After\nCaves;;Place;;P:1~P:2;Stable|Place;";
        for markers in ["P:1~P:2", "P:2~P:1"] {
            let addon = load(name, &csv.replace("P:1~P:2", markers));
            assert!(addon.error.is_none(), "{:?}", addon.problems);
            let rows = dict_reader(std::str::from_utf8(&addon.tables[name]).unwrap());
            assert_eq!(row_key(name, &rows[0]).as_deref(), Some("Stable|Place"));
        }
        let old = csv.replace("P:1~P:2", "P:1|P:2");
        assert!(load(name, &old).error.unwrap().contains("MarkerFormIDs"));
    }

    #[test]
    fn replacements_need_a_known_tab_and_valid_candidates() {
        let vanilla = HashSet::from(["example".to_string()]);
        for line in [";Example;flag;P:1=A", "Skyrim;Example;handle;invalid"] {
            let csv = format!("Tab;Key;Category;FormIDCandidates\n{line}");
            assert!(check_row("quests_tracker.csv", &dict_reader(&csv)[0], &vanilla).is_err());
        }
    }

    #[test]
    fn list_separators_do_not_change_compound_keys() {
        let name = "books_tracker.csv";
        let csv = "Block;SubBlock;Name;Tags;BaseKeys;BaseEditorIDs;Key;PersistentRefs;After\nBooks;;\"A; B\";;P:1~P:2;A~B;Stable|Key;P:3~P:4;X|Y";
        let addon = load(name, csv);
        assert!(addon.error.is_none(), "{:?}", addon.problems);
        assert_eq!(addon.tables[name].as_slice(), csv.as_bytes());
        for list in ["P:1~P:2", "A~B", "P:3~P:4"] {
            let invalid = csv.replace(list, &list.replace('~', "|"));
            assert!(load(name, &invalid).error.unwrap().contains("line 2"));
        }
    }

    #[test]
    fn quest_lists_require_tildes_and_source_labels_use_tags() {
        let name = "quests_tracker.csv";
        let csv = "Tab;Section;Block;SubBlock;Name;EditorIDs;Key;NoCount;FormIDCandidates;OverrideMap;StageComplete;StageFailed;Category;ContentPlugin;After;Tags\nSkyrim;Main;Group;;Quest;A~B;A|B;;P:1=A~P:2=B;A:10~B:20;10~20;30~40;override;;;Optional~Dawnguard";
        let addon = load(name, csv);
        assert!(addon.error.is_none(), "{:?}", addon.problems);
        for list in ["A~B", "P:1=A~P:2=B", "A:10~B:20", "10~20", "30~40", "Optional~Dawnguard"] {
            let invalid = csv.replace(list, &list.replace('~', "|"));
            assert!(load(name, &invalid).error.unwrap().contains("line 2"));
        }
        let old = csv.replace("After;Tags", "After;Source;Tags");
        assert!(load(name, &old).error.unwrap().contains("Source"));
    }
}

/// a required add-on that is not installed
pub fn check_requires(addons: &mut [Addon]) {
    let ids: HashSet<String> = addons.iter().filter(|a| a.id == a.folder).map(|a| a.id.clone()).collect();
    for a in addons.iter_mut() {
        for r in a.requires.clone() {
            if !ids.contains(&r) {
                let p = format!("needs {r} (not installed)");
                a.problems.push(p.clone());
                if a.error.is_none() {
                    a.error = Some(p);
                }
            }
        }
    }
}

fn read_manifest(a: &mut Addon, v: &json::Value, folder: &str, tracker_version: &str) {
    let obj = match v {
        json::Value::Obj(o) => o,
        _ => {
            a.problems.push("addon.json is not an object".into());
            return;
        }
    };
    let get = |k: &str| obj.iter().find(|(n, _)| n == k).map(|(_, v)| v);
    let text = |k: &str, problems: &mut Vec<String>| -> String {
        match get(k) {
            Some(json::Value::Str(s)) if !s.trim().is_empty() => s.trim().to_string(),
            Some(json::Value::Str(_)) | None => {
                problems.push(format!("addon.json has no \"{k}\""));
                String::new()
            }
            Some(_) => {
                problems.push(format!("addon.json: \"{k}\" is not text"));
                String::new()
            }
        }
    };
    let mut p = Vec::new();
    let format = text("format", &mut p);
    a.id = text("id", &mut p);
    let name = text("name", &mut p);
    a.version = text("version", &mut p);
    a.author = text("author", &mut p);
    a.tracker = text("tracker", &mut p);
    a.plugin = text("plugin", &mut p);
    a.tag = text("tag", &mut p);
    if !name.is_empty() {
        a.name = name;
    }
    if !format.is_empty() && format != ADDON_FORMAT {
        p.push(format!("format {format} is not {ADDON_FORMAT}"));
    }
    if !a.id.is_empty() {
        if !a.id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-') {
            p.push("id may have only a-z, 0-9 and -".into());
        } else if a.id != folder {
            p.push(format!("the folder name is not the id ({})", a.id));
        }
    }
    if !a.tracker.is_empty() {
        match (version(&a.tracker), version(tracker_version)) {
            (Some(need), Some(have)) if need > have => p.push(format!("needs tracker {}", a.tracker)),
            (None, _) => p.push(format!("tracker version {} is not like 2.2.0", a.tracker)),
            _ => {}
        }
    }
    if !a.plugin.is_empty() {
        let low = a.plugin.to_lowercase();
        if !(low.ends_with(".esp") || low.ends_with(".esm") || low.ends_with(".esl")) {
            p.push(format!("plugin {} is not a .esp, .esm or .esl", a.plugin));
        }
    }
    match get("requires") {
        None => {}
        Some(json::Value::Arr(items)) => {
            for it in items {
                match it {
                    json::Value::Str(s) if !s.trim().is_empty() => a.requires.push(s.trim().to_string()),
                    _ => p.push("addon.json: \"requires\" must be a list of ids".into()),
                }
            }
        }
        Some(_) => p.push("addon.json: \"requires\" must be a list of ids".into()),
    }
    a.problems.extend(p);
}

/// "2.2.0" -> (2, 2, 0)
fn version(s: &str) -> Option<(u32, u32, u32)> {
    let mut it = s.trim().split('.');
    let x = it.next()?.parse().ok()?;
    let y = it.next()?.parse().ok()?;
    let z = it.next()?.parse().ok()?;
    if it.next().is_some() {
        return None;
    }
    Some((x, y, z))
}

/// the key of a row, as the tracker's page uses it
pub fn row_key(file: &str, r: &Row) -> Option<String> {
    let g = |c: &str| r.get(c).unwrap_or("").trim().to_string();
    match file {
        "rules.csv" => Some(g("RuleID")),
        "quests_tracker.csv" | "locations_tracker.csv" | "books_tracker.csv" | "collectibles_tracker.csv" => Some(g("Key")),
        "spells_tracker.csv" | "shouts_tracker.csv" | "enchanting_tracker.csv" | "ingredients_tracker.csv"
        | "perks_tracker.csv" => Some(g("EditorID")),
        "stats_forms.csv" => location_key(&format!("{}:{}", g("Plugin"), g("LocalID"))),
        _ => None,
    }
}

/// normalize a statistics record id without the load order prefix
pub fn location_key(m: &str) -> Option<String> {
    let (p, f) = m.trim().split_once(':')?;
    let id = py_int16(f.trim()).ok()? & 0xFF_FFFF;
    if p.trim().is_empty() {
        return None;
    }
    Some(format!("{}:{:06X}", p.trim(), id))
}

/// the keys of the tracker's own table (lower case)
pub fn vanilla_keys(base: &Tables, file: &str) -> HashSet<String> {
    let text = match base.get(file).and_then(|b| decode_utf8_sig(b, true).ok()) {
        Some(t) => t,
        None => return HashSet::new(),
    };
    dict_reader(&text).iter().filter_map(|r| row_key(file, r)).map(|k| k.to_lowercase()).collect()
}

fn plugin_local(s: &str) -> Result<(), String> {
    let (p, l) = s.trim().split_once(':').ok_or_else(|| format!("{s} is not Plugin:FormID"))?;
    if p.trim().is_empty() {
        return Err(format!("{s} has no plugin"));
    }
    py_int16(l.trim()).map_err(|_| format!("{s}: {l} is not a hex number"))?;
    Ok(())
}

fn hex(s: &str, col: &str) -> Result<(), String> {
    let id = py_int16(s.trim()).map_err(|_| format!("{col} {s} is not a hex number"))?;
    if col == "LocalID" && !(0..=0xFF_FFFF).contains(&id) {
        return Err("LocalID includes a load-order prefix or is negative".into());
    }
    Ok(())
}

fn tags(r: &Row) -> Result<(), String> {
    for t in r.get("Tags").unwrap_or("").split(LIST_SEPARATOR) {
        let t = t.trim();
        if let Some(b) = t.strip_prefix("Branch=") {
            match b.split_once(':') {
                Some((g, x)) if !g.trim().is_empty() && !x.trim().is_empty() => {}
                _ => return Err(format!("tag {t} is not Branch=group:branch")),
            }
        }
    }
    Ok(())
}

/// the values of one row; `vanilla` tells new rows from replaced ones
fn check_row(file: &str, r: &Row, vanilla: &HashSet<String>) -> Result<(), String> {
    let g = |c: &str| r.get(c).unwrap_or("").trim();
    // pipes are valid in compound keys and placement references
    if file.ends_with("_tracker.csv") {
        for column in [
            "Tags", "EditorIDs", "FormIDCandidates", "OverrideMap", "StageComplete", "StageFailed",
            "MarkerFormIDs", "AltCandidates", "BaseKeys", "BaseEditorIDs", "PersistentRefs",
        ] {
            if g(column).contains('|') {
                return Err(format!("{column}: use {LIST_SEPARATOR} between values instead of |"));
            }
        }
    }
    let key = row_key(file, r);
    if let Some(k) = &key {
        if k.is_empty() {
            return Err("no key".into());
        }
        if k.contains(LIST_SEPARATOR) {
            return Err("a key cannot contain ~".into());
        }
    }
    // a new row (not a vanilla key) needs a place
    let new_row = key.as_ref().map(|k| !vanilla.contains(&k.to_lowercase())).unwrap_or(false);
    if !["rules.csv", "stats_forms.csv"].contains(&file) && new_row && g("Block").is_empty() {
        return Err(format!("{} is a new row and has no Block", key.unwrap_or_default()));
    }
    match file {
        "quests_tracker.csv" => {
            tags(r)?;
            if new_row && (g("Tab").is_empty() || g("Section").is_empty()) {
                return Err(format!("{} is a new row and has no Tab or Section", g("Key")));
            }
            if !TABS.contains(&g("Tab")) {
                return Err(format!("Tab {} is not one of {}", g("Tab"), TABS.join(", ")));
            }
            let cat = g("Category").to_lowercase();
            if !["", "flag", "override", "handle"].contains(&cat.as_str()) {
                return Err(format!("Category {} is not flag, override or handle", g("Category")));
            }
            if cat != "handle" || !g("FormIDCandidates").is_empty() {
                let mut any = false;
                for e in g("FormIDCandidates").split(LIST_SEPARATOR).map(str::trim).filter(|e| !e.is_empty()) {
                    let (left, sub) = e.rsplit_once('=').ok_or_else(|| format!("{e} is not Plugin:FormID=EditorID"))?;
                    plugin_local(left)?;
                    if sub.trim().is_empty() {
                        return Err(format!("{e} has no Editor ID"));
                    }
                    any = true;
                }
                if !any {
                    return Err("no FormIDCandidates".into());
                }
            }
            for e in g("OverrideMap").split(LIST_SEPARATOR).map(str::trim).filter(|e| !e.is_empty()) {
                let (_, thr) = e.rsplit_once(':').ok_or_else(|| format!("{e} is not EditorID:stage"))?;
                py_int10(thr.trim()).map_err(|_| format!("{e}: stage {thr} is not a number"))?;
            }
            if cat == "override" && g("OverrideMap").is_empty() {
                return Err("Category override has no OverrideMap".into());
            }
        }
        "locations_tracker.csv" => {
            tags(r)?;
            let ms: Vec<&str> = g("MarkerFormIDs").split(LIST_SEPARATOR).map(str::trim).filter(|m| !m.is_empty()).collect();
            if ms.is_empty() {
                return Err("no MarkerFormIDs".into());
            }
            for m in ms {
                plugin_local(m)?;
            }
        }
        "spells_tracker.csv" | "shouts_tracker.csv" | "enchanting_tracker.csv" | "ingredients_tracker.csv"
        | "perks_tracker.csv" => {
            tags(r)?;
            if g("Plugin").is_empty() {
                return Err("no Plugin".into());
            }
            hex(g("LocalID"), "LocalID")?;
            if file == "ingredients_tracker.csv" {
                for candidate in g("AltCandidates").split(LIST_SEPARATOR).map(str::trim).filter(|s| !s.is_empty()) {
                    plugin_local(candidate.split('=').next().unwrap_or(""))?;
                }
            }
        }
        "books_tracker.csv" | "collectibles_tracker.csv" => {
            tags(r)?;
            let bs: Vec<&str> = g("BaseKeys").split(LIST_SEPARATOR).map(str::trim).filter(|m| !m.is_empty()).collect();
            if bs.is_empty() {
                return Err("no BaseKeys".into());
            }
            for b in bs {
                plugin_local(b)?;
            }
            for p in g("PersistentRefs").split(LIST_SEPARATOR).map(str::trim).filter(|m| !m.is_empty()) {
                plugin_local(p)?;
            }
            if file == "collectibles_tracker.csv" {
                if !["ANY", "ALL", "COUNT"].contains(&g("Mode")) {
                    return Err("Mode must be ANY, ALL or COUNT".into());
                }
                if g("Required").parse::<u32>().map_or(true, |n| n == 0) {
                    return Err("Required must be a positive 32-bit integer".into());
                }
            }
        }
        "stats_forms.csv" => {
            if !["WEAP", "SHOU", "SPEL", "SCRL"].contains(&g("Signature")) {
                return Err("Signature must be WEAP, SHOU, SPEL or SCRL".into());
            }
            if g("Plugin").is_empty() {
                return Err("no Plugin".into());
            }
            let local = py_int16(g("LocalID")).map_err(|_| "LocalID must be a local hex ID")?;
            if !(0..=0xFF_FFFF).contains(&local) {
                return Err("LocalID includes a load-order prefix".into());
            }
            if !["", "Alteration", "Conjuration", "Destruction", "Illusion", "Restoration"].contains(&g("School")) {
                return Err("unknown School".into());
            }
        }
        "collectibles_houses.csv" => {
            if !["CELL", "CONTAINER", "MANNEQUIN"].contains(&g("Kind")) {
                return Err(format!("Kind {} is not CELL, CONTAINER or MANNEQUIN", g("Kind")));
            }
            if g("House").is_empty() || g("Plugin").is_empty() {
                return Err("no House or Plugin".into());
            }
            hex(g("LocalID"), "LocalID")?;
        }
        "map_markers.csv" => {
            if g("Plugin").is_empty() {
                return Err("no Plugin".into());
            }
            hex(g("FormID"), "FormID")?;
        }
        "remove.csv" => {
            if !CATEGORIES.iter().any(|(c, _)| *c == g("Category")) {
                return Err(format!("Category {} is not one of the tables", g("Category")));
            }
            if g("Key").is_empty() {
                return Err("no Key".into());
            }
        }
        _ => {}
    }
    Ok(())
}

/// minimal json reader for addon.json
pub mod json {
    pub enum Value {
        Str(String),
        Arr(Vec<Value>),
        Obj(Vec<(String, Value)>),
        Other,
    }

    pub fn parse(s: &str) -> Result<Value, String> {
        let c: Vec<char> = s.trim_start_matches('\u{feff}').chars().collect();
        let mut i = 0;
        let v = value(&c, &mut i, 0)?;
        ws(&c, &mut i);
        if i < c.len() {
            return Err(format!("unexpected text at {}", pos(&c, i)));
        }
        Ok(v)
    }

    fn pos(c: &[char], i: usize) -> String {
        let line = c[..i.min(c.len())].iter().filter(|&&x| x == '\n').count() + 1;
        format!("line {line}")
    }

    fn ws(c: &[char], i: &mut usize) {
        while *i < c.len() && matches!(c[*i], ' ' | '\t' | '\r' | '\n') {
            *i += 1;
        }
    }

    fn value(c: &[char], i: &mut usize, depth: usize) -> Result<Value, String> {
        if depth > 128 { return Err("JSON nesting is too deep".into()); }
        ws(c, i);
        match c.get(*i) {
            Some('{') => {
                *i += 1;
                let mut out = Vec::new();
                ws(c, i);
                if c.get(*i) == Some(&'}') {
                    *i += 1;
                    return Ok(Value::Obj(out));
                }
                loop {
                    ws(c, i);
                    if c.get(*i) != Some(&'"') {
                        return Err(format!("a name in quotes expected at {}", pos(c, *i)));
                    }
                    let k = string(c, i)?;
                    if out.iter().any(|(name, _)| name == &k) {
                        return Err(format!("duplicate JSON field {k}"));
                    }
                    ws(c, i);
                    if c.get(*i) != Some(&':') {
                        return Err(format!("':' expected at {}", pos(c, *i)));
                    }
                    *i += 1;
                    out.push((k, value(c, i, depth + 1)?));
                    ws(c, i);
                    match c.get(*i) {
                        Some(',') => *i += 1,
                        Some('}') => {
                            *i += 1;
                            return Ok(Value::Obj(out));
                        }
                        _ => return Err(format!("',' or '}}' expected at {}", pos(c, *i))),
                    }
                }
            }
            Some('[') => {
                *i += 1;
                let mut out = Vec::new();
                ws(c, i);
                if c.get(*i) == Some(&']') {
                    *i += 1;
                    return Ok(Value::Arr(out));
                }
                loop {
                    out.push(value(c, i, depth + 1)?);
                    ws(c, i);
                    match c.get(*i) {
                        Some(',') => *i += 1,
                        Some(']') => {
                            *i += 1;
                            return Ok(Value::Arr(out));
                        }
                        _ => return Err(format!("',' or ']' expected at {}", pos(c, *i))),
                    }
                }
            }
            Some('"') => Ok(Value::Str(string(c, i)?)),
            Some(x) if x.is_ascii_alphanumeric() || *x == '-' => {
                let start = *i;
                while *i < c.len() && !matches!(c[*i], ',' | ']' | '}' | ' ' | '\t' | '\r' | '\n') {
                    *i += 1;
                }
                let text: String = c[start..*i].iter().collect();
                if !["true", "false", "null"].contains(&text.as_str()) && !number(&text) {
                    return Err(format!("invalid JSON value at {}", pos(c, start)));
                }
                Ok(Value::Other)
            }
            _ => Err(format!("a value expected at {}", pos(c, *i))),
        }
    }

    fn number(text: &str) -> bool {
        let b = text.as_bytes();
        let mut i = usize::from(b.first() == Some(&b'-'));
        match b.get(i) {
            Some(b'0') => i += 1,
            Some(b'1'..=b'9') => { i += 1; while b.get(i).is_some_and(u8::is_ascii_digit) { i += 1; } }
            _ => return false,
        }
        if b.get(i) == Some(&b'.') {
            i += 1; let start = i;
            while b.get(i).is_some_and(u8::is_ascii_digit) { i += 1; }
            if i == start { return false; }
        }
        if matches!(b.get(i), Some(b'e' | b'E')) {
            i += 1;
            if matches!(b.get(i), Some(b'+' | b'-')) { i += 1; }
            let start = i;
            while b.get(i).is_some_and(u8::is_ascii_digit) { i += 1; }
            if i == start { return false; }
        }
        i == b.len()
    }

    fn string(c: &[char], i: &mut usize) -> Result<String, String> {
        *i += 1;
        let mut out = String::new();
        while let Some(&x) = c.get(*i) {
            *i += 1;
            match x {
                '"' => return Ok(out),
                '\\' => {
                    let e = c.get(*i).copied().ok_or("unfinished text")?;
                    *i += 1;
                    match e {
                        'n' => out.push('\n'),
                        't' => out.push('\t'),
                        'r' => out.push('\r'),
                        'b' => out.push('\u{8}'),
                        'f' => out.push('\u{c}'),
                        'u' => {
                            let h: String = c.get(*i..*i + 4).ok_or("bad \\u")?.iter().collect();
                            *i += 4;
                            let n = u32::from_str_radix(&h, 16).map_err(|_| "bad \\u")?;
                            let n = if (0xD800..=0xDBFF).contains(&n) {
                                if c.get(*i) != Some(&'\\') || c.get(*i + 1) != Some(&'u') { return Err("unpaired Unicode surrogate".into()); }
                                *i += 2;
                                let h: String = c.get(*i..*i + 4).ok_or("bad Unicode escape")?.iter().collect();
                                *i += 4;
                                let low = u32::from_str_radix(&h, 16).map_err(|_| "bad Unicode escape")?;
                                if !(0xDC00..=0xDFFF).contains(&low) { return Err("unpaired Unicode surrogate".into()); }
                                0x10000 + ((n - 0xD800) << 10) + low - 0xDC00
                            } else { n };
                            out.push(char::from_u32(n).ok_or("unpaired Unicode surrogate")?);
                        }
                        '"' | '\\' | '/' => out.push(e),
                        _ => return Err("invalid JSON escape".into()),
                    }
                }
                control if control < '\u{20}' => return Err(format!("unescaped control character at {}", pos(c, *i - 1))),
                _ => out.push(x),
            }
        }
        Err("text not closed".into())
    }
}
