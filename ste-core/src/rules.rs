//! table rules evaluated against saved facts

use crate::parse::Tables;
use crate::pycsv::{decode_utf8_sig, dict_reader, header, Row, LIST_SEPARATOR};
use std::collections::{HashMap, HashSet};

pub const COLUMNS: &[&str] = &[
    "RuleID", "TypeFB", "PluginFB", "EditorIDFB", "LocalIDFB", "KeyFB",
    "ConditionFB", "StageFB", "TypeRL", "KeyRL", "StatusRL", "CountRL",
];

pub const TYPES: &[(&str, &str, &str)] = &[
    ("QUEST", "quests", "quests_tracker.csv"),
    ("LOCATION", "locations", "locations_tracker.csv"),
    ("SPELL", "spells", "spells_tracker.csv"),
    ("SHOUT", "shouts", "shouts_tracker.csv"),
    ("ENCHANTMENT", "enchanting", "enchanting_tracker.csv"),
    ("INGREDIENT", "ingredients", "ingredients_tracker.csv"),
    ("PERK", "perks", "perks_tracker.csv"),
    ("BOOK", "books", "books_tracker.csv"),
    ("COLLECTIBLE", "collectibles", "collectibles_tracker.csv"),
];

pub struct Rule {
    pub id: String,
    pub source_type: String,
    pub plugin: String,
    pub local: i64,
    pub source_key: String,
    pub condition: String,
    pub stage: Option<i64>,
    pub target_type: String,
    pub targets: Vec<String>,
    pub status: String,
    pub count: String,
    pub addon: String,
}

pub struct Fact {
    pub done: Option<bool>,
    pub failed: Option<bool>,
    pub stage: Option<i64>,
}

impl Fact {
    pub fn unknown() -> Self { Self { done: None, failed: None, stage: None } }
    pub fn from_done(value: Option<bool>) -> Self {
        Self { done: value, failed: None, stage: None }
    }
}

pub fn facts_json(rules: &[Rule], mut fact: impl FnMut(&Rule) -> Fact) -> String {
    let mut out = String::from("{");
    for (i, rule) in rules.iter().enumerate() {
        if i > 0 { out.push(','); }
        let id = if rule.addon.is_empty() { rule.id.clone() } else { format!("{}:{}", rule.addon, rule.id) };
        crate::pyjson::string(&mut out, &id);
        let f = fact(rule);
        let boolean = |v: Option<bool>| match v { Some(true) => "true", Some(false) => "false", None => "null" };
        out.push_str(&format!(":{{\"done\":{},\"failed\":{},\"stage\":{}}}",
            boolean(f.done), boolean(f.failed), f.stage.map(|n| n.to_string()).unwrap_or_else(|| "null".into())));
    }
    out.push('}');
    out
}

pub fn category(kind: &str) -> Option<&'static str> {
    TYPES.iter().find(|(t, _, _)| *t == kind).map(|(_, c, _)| *c)
}

pub fn read(tables: &Tables) -> Result<Vec<Rule>, String> {
    let Some(raw) = tables.get("rules.csv") else { return Ok(Vec::new()) };
    parse(&decode_utf8_sig(raw, false)?)
}

pub fn parse(text: &str) -> Result<Vec<Rule>, String> {
    let head = header(text);
    let mut names = HashSet::new();
    for h in &head {
        if !names.insert(h.as_str()) { return Err(format!("rules.csv: duplicate column {h}")); }
    }
    for &c in COLUMNS {
        if !head.iter().any(|h| h.as_str() == c) { return Err(format!("rules.csv: no column {c}")); }
    }
    let mut ids = HashSet::new();
    let mut out = Vec::new();
    for (i, row) in dict_reader(text).iter().enumerate() {
        let r = parse_row(row).map_err(|e| format!("rules.csv line {}: {e}", i + 2))?;
        if !ids.insert((r.addon.clone(), r.id.clone())) {
            return Err(format!("rules.csv line {}: duplicate RuleID {}", i + 2, r.id));
        }
        out.push(r);
    }
    Ok(out)
}

fn parse_row(r: &Row) -> Result<Rule, String> {
    let get = |c: &str| r.get(c).unwrap_or("").trim().to_string();
    let id = get("RuleID");
    if id.is_empty() || !id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-') {
        return Err("RuleID must use letters, digits, _ or -".into());
    }
    let source_type = get("TypeFB");
    let target_type = get("TypeRL");
    if category(&source_type).is_none() || category(&target_type).is_none() {
        return Err("unknown TypeFB or TypeRL".into());
    }
    let plugin = get("PluginFB");
    if plugin.is_empty() || plugin.chars().any(|c| matches!(c, ';' | ':' | '|' | '\n' | '\r')) {
        return Err("PluginFB must name one plugin".into());
    }
    let local_text = get("LocalIDFB");
    if local_text.is_empty() || local_text.len() > 8 || !local_text.bytes().all(|b| b.is_ascii_hexdigit()) {
        return Err("LocalIDFB must be a local hex ID".into());
    }
    let local = i64::from_str_radix(&local_text, 16).map_err(|_| "bad LocalIDFB")?;
    if local > 0xFF_FFFF { return Err("LocalIDFB includes a load-order prefix".into()); }
    let condition = get("ConditionFB");
    if !["done", "not_done", "failed", "stage"].contains(&condition.as_str()) {
        return Err("unknown ConditionFB".into());
    }
    if ["stage", "failed"].contains(&condition.as_str()) && source_type != "QUEST" {
        return Err("stage and failed require TypeFB=QUEST".into());
    }
    let stage_text = get("StageFB");
    let stage = if condition == "stage" {
        if stage_text.is_empty() || !stage_text.bytes().all(|b| b.is_ascii_digit()) {
            return Err("stage requires an integer StageFB".into());
        }
        let n = stage_text.parse::<u16>().map_err(|_| "stage requires StageFB between 0 and 65535")?;
        Some(i64::from(n))
    } else {
        if !stage_text.is_empty() { return Err("StageFB must be empty unless ConditionFB=stage".into()); }
        None
    };
    let source_key = get("KeyFB");
    if get("EditorIDFB").contains(['|', LIST_SEPARATOR]) { return Err("EditorIDFB must contain at most one Editor ID".into()); }
    if source_key.contains(LIST_SEPARATOR) { return Err("KeyFB must contain at most one key".into()); }
    let targets: Vec<String> = get("KeyRL").split(LIST_SEPARATOR).map(|k| k.trim().to_string()).collect();
    let mut seen = HashSet::new();
    for k in &targets {
        if k.contains("||") { return Err("KeyRL uses ~ between keys, not ||".into()); }
        if k.is_empty() || !seen.insert(k.to_lowercase()) {
            return Err("KeyRL contains an empty or duplicate target".into());
        }
    }
    let status = get("StatusRL");
    let count = get("CountRL");
    if !["normal", "alternative", "done", "failed"].contains(&status.as_str()) {
        return Err("unknown StatusRL".into());
    }
    if status == "failed" && target_type != "QUEST" {
        return Err("StatusRL=failed requires TypeRL=QUEST".into());
    }
    if !["keep", "include", "exclude"].contains(&count.as_str()) { return Err("unknown CountRL".into()); }
    Ok(Rule { id, source_type, plugin, local, source_key, condition, stage,
        target_type, targets, status, count, addon: get("_Addon") })
}

pub fn validate_targets(rules: &[Rule], tables: &Tables) -> Result<(), String> {
    let mut by_file = HashMap::new();
    for rule in rules {
        let file = TYPES.iter().find(|(t, _, _)| *t == rule.target_type.as_str()).map(|(_, _, f)| *f).unwrap();
        let keys = match by_file.entry(file) {
            std::collections::hash_map::Entry::Occupied(entry) => entry.into_mut(),
            std::collections::hash_map::Entry::Vacant(entry) => {
                let text = tables.get(file).map(|b| decode_utf8_sig(b, false)).transpose()?.unwrap_or_default();
                let mut keys = HashSet::new();
                for row in dict_reader(&text) {
                    let raw = crate::addons::row_key(file, &row);
                    if let Some(raw) = raw {
                        keys.insert(raw.to_lowercase());
                        if let Some(key) = row.get("_Key") { keys.insert(key.to_lowercase()); }
                    }
                }
                entry.insert(keys)
            }
        };
        for key in &rule.targets {
            if !keys.contains(&key.to_lowercase()) {
                return Err(format!("rules.csv: {} targets unknown {} key {key}", rule.id, rule.target_type));
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn builtin_tables() -> Tables {
        [
            ("rules.csv", include_bytes!("../../tables/rules.csv").as_slice()),
            ("quests_tracker.csv", include_bytes!("../../tables/quests_tracker.csv").as_slice()),
            ("locations_tracker.csv", include_bytes!("../../tables/locations_tracker.csv").as_slice()),
            ("spells_tracker.csv", include_bytes!("../../tables/spells_tracker.csv").as_slice()),
            ("shouts_tracker.csv", include_bytes!("../../tables/shouts_tracker.csv").as_slice()),
            ("enchanting_tracker.csv", include_bytes!("../../tables/enchanting_tracker.csv").as_slice()),
            ("ingredients_tracker.csv", include_bytes!("../../tables/ingredients_tracker.csv").as_slice()),
            ("perks_tracker.csv", include_bytes!("../../tables/perks_tracker.csv").as_slice()),
            ("books_tracker.csv", include_bytes!("../../tables/books_tracker.csv").as_slice()),
            ("collectibles_tracker.csv", include_bytes!("../../tables/collectibles_tracker.csv").as_slice()),
        ].into_iter().map(|(n, b)| (n.to_string(), b.to_vec())).collect()
    }

    fn addon(base: &Tables, rule_text: &str, remove: Option<&str>) -> crate::addons::Addon {
        let manifest = br#"{"format":"ste-addon/1","id":"patch","name":"Rule test","version":"1.0.0","author":"Tests","tracker":"2.2.0","plugin":"Skyrim.esm","tag":"TEST"}"#;
        let mut files = vec![("addon.json".into(), Ok(manifest.to_vec())),
            ("rules.csv".into(), Ok(rule_text.as_bytes().to_vec()))];
        if let Some(text) = remove { files.push(("remove.csv".into(), Ok(text.as_bytes().to_vec()))); }
        crate::addons::check_addon("patch", &files, "2.2.0", base)
    }

    #[test]
    fn builtin_rules_have_real_targets() {
        let base = builtin_tables();
        let rules = read(&base).unwrap();
        assert_eq!(rules.len(), 38);
        validate_targets(&rules, &base).unwrap();
    }

    #[test]
    fn addon_replaces_a_rule_and_off_restores_it() {
        let base = builtin_tables();
        let a = addon(&base, &csv("cw_imperial_quests;QUEST;Skyrim.esm;CW02A;02D75C;CW02A;done;;QUEST;MQ101;done;keep"), None);
        assert!(a.error.is_none(), "{:?}", a.problems);
        let all = vec![a];
        let on = crate::merge::save_tables(&base, &all, &["patch".into()]);
        let rules = read(&on.tables).unwrap();
        let replacement = rules.iter().find(|r| r.id == "cw_imperial_quests").unwrap();
        assert_eq!(replacement.addon, "patch");
        assert_eq!(replacement.targets, ["MQ101"]);
        assert!(on.hidden.iter().find(|(cat, _)| cat == "rules").unwrap().1.contains(&"cw_imperial_quests".into()));
        let off = crate::merge::save_tables(&base, &all, &[]);
        let restored = read(&off.tables).unwrap();
        assert!(restored.iter().all(|r| r.addon.is_empty()));
        assert!(restored.iter().find(|r| r.id == "cw_imperial_quests").unwrap().targets.len() > 1);
    }

    #[test]
    fn addon_can_remove_a_rule_and_invalid_rules_are_damaged() {
        let base = builtin_tables();
        let a = addon(&base, &csv(""), Some("Category;Key\nrules;cw_imperial_quests\n"));
        assert!(a.error.is_none(), "{:?}", a.problems);
        let merged = crate::merge::save_tables(&base, &[a], &["patch".into()]);
        let rules = read(&merged.tables).unwrap();
        assert_eq!(rules.len(), 37);
        assert!(rules.iter().all(|r| r.id != "cw_imperial_quests"));
        let broken = addon(&base, &csv("bad;QUEST;Skyrim.esm;CW02A;02D75C;CW02A;stage;;QUEST;MQ101;done;keep"), None);
        assert!(broken.error.is_some());
    }

    fn csv(body: &str) -> String { format!("{}\n{body}\n", COLUMNS.join(";")) }

    #[test]
    fn preserves_composite_keys() {
        let rules = parse(&csv("one;QUEST;Skyrim.esm;MQ1;000001;MQ1;done;;QUEST;MQ2|Title~MQ3;done;keep")).unwrap();
        assert_eq!(rules[0].targets, ["MQ2|Title", "MQ3"]);
    }

    #[test]
    fn rejects_bad_conditions() {
        for body in [
            "one;QUEST;Skyrim.esm;MQ1;000001;MQ1;obtained;;QUEST;MQ2;done;keep",
            "one;QUEST;Skyrim.esm;MQ1;000001;MQ1;not_obtained;;QUEST;MQ2;done;keep",
            "one;QUEST;Skyrim.esm;MQ1;000001;MQ1;not_done;40;QUEST;MQ2;done;keep",
            "one;QUEST;Skyrim.esm;MQ1;000001;MQ1;stage;;QUEST;MQ2;done;keep",
            "one;QUEST;Skyrim.esm;MQ1;000001;MQ1;done;40;QUEST;MQ2;done;keep",
            "one;SPELL;Skyrim.esm;Spell;000001;Spell;stage;40;QUEST;MQ2;done;keep",
            "one;QUEST;Skyrim.esm;MQ1;01000001;MQ1;done;;QUEST;MQ2;done;keep",
            "one;QUEST;Skyrim.esm;MQ1;000001;MQ1;done;;QUEST;MQ2~~MQ3;done;keep",
            "one;QUEST;Skyrim.esm;MQ1;000001;MQ1;done;;QUEST;MQ2||MQ3;done;keep",
            "one;QUEST;Skyrim.esm;MQ1;000001;MQ1;done;;SPELL;Spell;failed;keep",
        ] { assert!(parse(&csv(body)).is_err(), "{body}"); }
    }

    #[test]
    fn completion_conditions_work_for_every_source_type() {
        for (kind, _, _) in TYPES {
            for condition in ["done", "not_done"] {
                let body = format!("one;{kind};Skyrim.esm;Source;000001;Source;{condition};;QUEST;MQ2;done;keep");
                let rules = parse(&csv(&body)).unwrap();
                assert_eq!(rules[0].condition, condition);
                assert_eq!(rules[0].stage, None);
            }
        }
    }

    #[test]
    fn facts_preserve_false_and_unknown_without_duplicate_completion_fields() {
        let rules = parse(&csv("one;QUEST;Skyrim.esm;MQ1;000001;MQ1;not_done;;QUEST;MQ2;done;keep")).unwrap();
        assert_eq!(facts_json(&rules, |_| Fact::unknown()),
            "{\"one\":{\"done\":null,\"failed\":null,\"stage\":null}}");
        for (value, literal) in [(Some(true), "true"), (Some(false), "false"), (None, "null")] {
            assert_eq!(facts_json(&rules, |_| Fact::from_done(value)),
                format!("{{\"one\":{{\"done\":{literal},\"failed\":null,\"stage\":null}}}}"));
        }
    }
}
