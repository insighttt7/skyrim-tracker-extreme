use std::path::{Path, PathBuf};

use serde_json::{Map, Value};
use ste_core::{addons::Addon, engine::Catalog};

use crate::{logging::log_error, paths::app_dir, APP_VERSION};

const TABLES: [(&str, &[u8]); 13] = [
    ("rules.csv", include_bytes!("../../tables/rules.csv")),
    ("locations_tracker.csv", include_bytes!("../../tables/locations_tracker.csv")),
    ("map_markers.csv", include_bytes!("../../tables/map_markers.csv")),
    ("quests_tracker.csv", include_bytes!("../../tables/quests_tracker.csv")),
    ("spells_tracker.csv", include_bytes!("../../tables/spells_tracker.csv")),
    ("shouts_tracker.csv", include_bytes!("../../tables/shouts_tracker.csv")),
    ("enchanting_tracker.csv", include_bytes!("../../tables/enchanting_tracker.csv")),
    ("ingredients_tracker.csv", include_bytes!("../../tables/ingredients_tracker.csv")),
    ("perks_tracker.csv", include_bytes!("../../tables/perks_tracker.csv")),
    ("collectibles_tracker.csv", include_bytes!("../../tables/collectibles_tracker.csv")),
    ("collectibles_houses.csv", include_bytes!("../../tables/collectibles_houses.csv")),
    ("books_tracker.csv", include_bytes!("../../tables/books_tracker.csv")),
    ("stats_forms.csv", include_bytes!("../../tables/stats_forms.csv")),
];

pub(crate) fn tables() -> ste_core::Tables {
    TABLES.iter().map(|(n, b)| (n.to_string(), b.to_vec())).collect()
}

pub(crate) fn load_addons(log: &Path) -> Vec<ste_core::addons::Addon> {
    let dir = app_dir().join("addons");
    let _ = std::fs::create_dir_all(&dir);
    let addons = ste_core::addons::read_addons(&dir, APP_VERSION, &tables());
    for a in &addons {
        if !a.problems.is_empty() {
            log_error(log, &format!("addons\\{} not loaded", a.folder), &a.problems.join("\n"));
        }
    }
    addons
}

pub(crate) fn addons_json(addons: &[ste_core::addons::Addon]) -> Value {
    Value::Array(
        addons
            .iter()
            .map(|a| {
                let mut m = Map::new();
                m.insert("id".into(), Value::from(if a.id.is_empty() { a.folder.clone() } else { a.id.clone() }));
                m.insert("name".into(), Value::from(a.name.clone()));
                m.insert("version".into(), Value::from(a.version.clone()));
                m.insert("author".into(), Value::from(a.author.clone()));
                m.insert("tag".into(), Value::from(a.tag.clone()));
                m.insert("plugin".into(), Value::from(a.plugin.clone()));
                m.insert("requires".into(), Value::from(a.requires.clone()));
                if let Some(e) = &a.error {
                    m.insert("error".into(), Value::from(e.clone()));
                }
                Value::Object(m)
            })
            .collect(),
    )
}

const LANG_FORMAT: &str = "ste-lang/1";
const LANG_SECTIONS: [&str; 9] =
    ["quests", "locations", "spells", "shouts", "enchanting", "ingredients", "perks", "books", "collectibles"];

/// one language file: code, name, row names (section -> key -> text)
fn read_lang(path: &Path) -> Result<Value, String> {
    let text = std::fs::read_to_string(path).map_err(|e| e.to_string())?;
    let v: Value = serde_json::from_str(text.trim_start_matches('\u{feff}')).map_err(|e| e.to_string())?;
    if v.get("format").and_then(Value::as_str) != Some(LANG_FORMAT) {
        return Err(format!("\"format\" is not \"{LANG_FORMAT}\""));
    }
    let code = v.get("code").and_then(Value::as_str).unwrap_or("");
    if code.len() != 2 || !code.bytes().all(|b| b.is_ascii_uppercase()) {
        return Err("\"code\" must be two capital Latin letters".into());
    }
    if code == "EN" {
        return Err("English is built in".into());
    }
    let name = v.get("name").and_then(Value::as_str).map(str::trim).unwrap_or("");
    if name.is_empty() {
        return Err("\"name\" is missing".into());
    }
    let src = v.get("rows").and_then(Value::as_object).ok_or("\"rows\" is missing")?;
    // only the known sections and text values; anything else is left out
    let mut rows = Map::new();
    for sec in LANG_SECTIONS {
        let mut out = Map::new();
        if let Some(m) = src.get(sec).and_then(Value::as_object) {
            for (k, t) in m {
                if let Some(t) = t.as_str().map(str::trim).filter(|t| !t.is_empty()) {
                    out.insert(k.clone(), Value::from(t));
                }
            }
        }
        rows.insert(sec.into(), Value::Object(out));
    }
    let mut lang = Map::new();
    lang.insert("code".into(), Value::from(code));
    lang.insert("name".into(), Value::from(name));
    lang.insert("rows".into(), Value::Object(rows));
    Ok(Value::Object(lang))
}

fn language_files(dir: &Path) -> Vec<PathBuf> {
    let mut files: Vec<PathBuf> = match std::fs::read_dir(dir) {
        Ok(rd) => rd
            .filter_map(|e| e.ok().map(|e| e.path()))
            .filter(|p| p.is_file() && p.extension().is_some_and(|x| x.eq_ignore_ascii_case("json")))
            .collect(),
        Err(_) => return Vec::new(),
    };
    files.sort();
    files
}

fn merge_addon_language(path: &Path, id: &str, catalog: &Catalog, langs: &mut Vec<Value>) -> Result<(), String> {
    let local = read_lang(path)?;
    let code = local["code"].as_str().ok_or("missing language code")?;
    let expected = format!("{}.json", code.to_ascii_lowercase());
    if path.file_name() != Some(expected.as_ref()) {
        return Err(format!("language code requires {expected}"));
    }

    // qualify only keys owned by this add-on, including keys that contain colons
    let mut names = catalog.records().iter().filter_map(|record| {
        if record.id.addon.as_deref() != Some(id) {
            return None;
        }
        let section = record.id.category.name();
        let text = local["rows"][section][&record.id.key].as_str()?;
        Some((section, &record.inner_key, text))
    }).peekable();
    if names.peek().is_none() {
        return Err("no translations match this add-on's rows".into());
    }
    // keep the main pack's display name when present
    let index = langs.iter().position(|l| l["code"] == code).unwrap_or_else(|| {
        langs.push(serde_json::json!({"code":code, "name":local["name"], "rows":{}}));
        langs.len() - 1
    });
    for (section, key, text) in names {
        langs[index]["rows"][section][key] = Value::from(text);
    }
    Ok(())
}

pub(crate) fn load_langs(log: &Path, addons: &[Addon], catalog: &Catalog) -> Vec<Value> {
    let root = app_dir();
    let dir = root.join("lang");
    let _ = std::fs::create_dir_all(&dir);
    let mut langs: Vec<Value> = Vec::new();
    for f in language_files(&dir) {
        let shown = format!("lang\\{}", f.file_name().map(|n| n.to_string_lossy()).unwrap_or_default());
        match read_lang(&f) {
            Ok(l) => {
                let code = l["code"].as_str().unwrap_or("").to_string();
                if langs.iter().any(|x| x["code"] == code.as_str()) {
                    log_error(log, &format!("{shown} skipped"), &format!("another file already has the code {code}"));
                } else {
                    langs.push(l);
                }
            }
            Err(e) => log_error(log, &format!("{shown} skipped"), &e),
        }
    }
    for addon in addons.iter().filter(|a| a.error.is_none()) {
        for path in language_files(&root.join("addons").join(&addon.folder)) {
            let Some(stem) = path.file_stem().and_then(|s| s.to_str()) else { continue };
            if stem.len() != 2 || !stem.bytes().all(|b| b.is_ascii_alphabetic()) {
                continue;
            }
            if let Err(e) = merge_addon_language(&path, &addon.id, catalog, &mut langs) {
                log_error(log, &format!("addons\\{}\\{stem}.json skipped", addon.folder), &e);
            }
        }
    }
    langs
}
