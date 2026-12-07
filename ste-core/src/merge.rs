//! Add-on rows joined with the tracker's tables.
//!
//! The page gets every loaded add-on at start (`page_tables`); a save then decides which rows
//! are shown (`save_tables`). An add-on row keeps its key as written, and gets an inner key
//! "<id>:<key>" in `_Key`. Unchanged vanilla names can reuse an exact translation key.

use crate::addons::{location_key, row_key, Addon, CATEGORIES};
use crate::parse::Tables;
use crate::pycsv::{decode_utf8_sig, dict_reader, header, Row};
use std::collections::{HashMap, HashSet};

/// tables whose rows are kept in alphabetical order inside a block
const ALPHABETICAL: [&str; 5] =
    ["locations_tracker.csv", "spells_tracker.csv", "enchanting_tracker.csv", "ingredients_tracker.csv", "books_tracker.csv"];

/// tables an add-on only adds to
const ADDITIVE: [&str; 2] = ["collectibles_houses.csv", "MapMarkerExport.csv"];

struct Entry {
    cols: HashMap<String, String>,
    /// the key as written in the table (lower case)
    raw: String,
    /// "<id>:<key>" for an add-on row, the key for a vanilla row
    key: String,
    /// the add-on of the row; None = vanilla
    addon: Option<String>,
    /// vanilla translation key, only for an unchanged name and EditorID identity
    translation: Option<String>,
    /// the row an `After` placed this one behind
    anchor: Option<String>,
}

impl Entry {
    fn get(&self, c: &str) -> &str {
        self.cols.get(c).map(|s| s.trim()).unwrap_or("")
    }
    /// the block a row goes into: quests also by tab and section
    fn scope(&self, quests: bool) -> (String, String, String, String) {
        let t = |c: &str| self.get(c).to_string();
        if quests {
            (t("Tab"), t("Section"), t("Block"), t("SubBlock"))
        } else {
            (String::new(), String::new(), t("Block"), t("SubBlock"))
        }
    }
}

fn text(t: &Tables, name: &str) -> Option<String> {
    t.get(name).and_then(|b| decode_utf8_sig(b, true).ok())
}

fn cols_of(head: &[String], r: &Row) -> HashMap<String, String> {
    head.iter().map(|h| (h.clone(), r.get(h).unwrap_or("").to_string())).collect()
}

/// the rows of one table: vanilla first, then every add-on in the given order, each in its place
fn place(file: &str, base: &Tables, addons: &[&Addon]) -> (Vec<String>, Vec<Entry>) {
    let quests = file == "quests_tracker.csv";
    let base_text = text(base, file).unwrap_or_default();
    let mut head = header(&base_text);
    let mut list: Vec<Entry> = dict_reader(&base_text)
        .iter()
        .map(|r| {
            let k = row_key(file, r).unwrap_or_default();
            Entry { cols: cols_of(&head, r), raw: k.to_lowercase(), key: k, addon: None, translation: None, anchor: None }
        })
        .collect();

    for a in addons {
        let t = match text(&a.tables, file) {
            Some(t) => t,
            None => continue,
        };
        let ahead = header(&t);
        for h in &ahead {
            if !head.contains(h) {
                head.push(h.clone());
            }
        }
        for r in dict_reader(&t) {
            let k = row_key(file, &r).unwrap_or_default();
            let raw = k.to_lowercase();
            let after = r.get("After").unwrap_or("").trim().to_string();
            let identity = match file {
                "quests_tracker.csv" => "EditorIDs",
                "books_tracker.csv" | "collectibles_tracker.csv" => "BaseEditorIDs",
                _ => "EditorID",
            };
            let translation = list.iter().find(|x| x.addon.is_none() && x.raw == raw)
                .filter(|x| file != "rules.csv" && x.get("Name") == r.get("Name").unwrap_or("").trim()
                    && x.get(identity) == r.get(identity).unwrap_or("").trim())
                .map(|x| x.key.clone());
            let mut e = Entry { cols: cols_of(&ahead, &r), raw: raw.clone(), key: format!("{}:{}", a.id, k), addon: Some(a.id.clone()), translation, anchor: None };

            // 1. the key of a row that is already there: right behind it
            if let Some(i) = list.iter().rposition(|x| x.raw == raw) {
                list.insert(i + 1, e);
                continue;
            }
            // 2. After: behind that row (own rows first, then vanilla, then other add-ons);
            //    only in the same block, so a block is never cut in two
            if !after.is_empty() {
                let al = norm_key(file, &after);
                let target = list
                    .iter()
                    .position(|x| x.raw == al && x.addon.as_deref() == Some(a.id.as_str()))
                    .or_else(|| list.iter().position(|x| x.raw == al && x.addon.is_none()))
                    .or_else(|| list.iter().position(|x| x.raw == al))
                    .filter(|&i| list[i].scope(quests) == e.scope(quests));
                if let Some(i) = target {
                    let tk = list[i].key.clone();
                    let mut j = i + 1;
                    while j < list.len() && list[j].anchor.as_deref() == Some(tk.as_str()) {
                        j += 1;
                    }
                    e.anchor = Some(tk);
                    list.insert(j, e);
                    continue;
                }
            }
            // 3. its block
            let at = block_place(file, quests, &list, &e);
            list.insert(at, e);
        }
    }
    (head, list)
}

/// "After" is a key as written; locations get the page's form
fn norm_key(file: &str, k: &str) -> String {
    if file == "locations_tracker.csv" {
        location_key(k).unwrap_or_else(|| k.to_string()).to_lowercase()
    } else {
        k.trim().to_lowercase()
    }
}

/// where a row goes by its Block / SubBlock (section 5 of the kit's README)
fn block_place(file: &str, quests: bool, list: &[Entry], e: &Entry) -> usize {
    let (tab, sec, block, sub) = e.scope(quests);
    let same = |x: &Entry, with_sub: bool| {
        let (t2, s2, b2, sb2) = x.scope(quests);
        t2 == tab && s2 == sec && b2 == block && (!with_sub || sb2 == sub)
    };
    // the sub-block (or block) is there
    if let Some(last) = list.iter().rposition(|x| same(x, true)) {
        if ALPHABETICAL.contains(&file) {
            let first = list.iter().position(|x| same(x, true)).unwrap();
            let name = e.get("Name").to_lowercase();
            for i in first..=last {
                if same(&list[i], true) && list[i].get("Name").to_lowercase() > name {
                    return i;
                }
            }
        }
        return last + 1;
    }
    // a new sub-block: at the end of its block
    if let Some(last) = list.iter().rposition(|x| same(x, false)) {
        return last + 1;
    }
    // a new block
    if quests {
        // at the end of its section, a new section at the end of its tab
        if let Some(last) = list.iter().rposition(|x| x.get("Tab") == tab && x.get("Section") == sec) {
            return last + 1;
        }
        if let Some(last) = list.iter().rposition(|x| x.get("Tab") == tab) {
            return last + 1;
        }
        return list.len();
    }
    if file == "locations_tracker.csv" {
        // blocks in alphabetical order: before the first block that comes after it
        let b = block.to_lowercase();
        if let Some(i) = list.iter().position(|x| x.get("Block").to_lowercase() > b) {
            // the start of that block
            let mut j = i;
            while j > 0 && list[j - 1].get("Block") == list[i].get("Block") {
                j -= 1;
            }
            return j;
        }
    }
    list.len()
}

fn write(head: &[String], list: &[Entry]) -> Vec<u8> {
    let mut out = String::new();
    let line = |vals: Vec<&str>, out: &mut String| {
        let f: Vec<String> = vals.iter().map(|v| field(v)).collect();
        out.push_str(&f.join(";"));
        out.push_str("\r\n");
    };
    line(head.iter().map(|s| s.as_str()).collect(), &mut out);
    for e in list {
        let vals: Vec<&str> = head
            .iter()
            .map(|h| match h.as_str() {
                "_Key" => e.key.as_str(),
                "_Addon" => e.addon.as_deref().unwrap_or(""),
                "_TranslationKey" => e.translation.as_deref().unwrap_or(""),
                _ => e.cols.get(h).map(|s| s.as_str()).unwrap_or(""),
            })
            .collect();
        line(vals, &mut out);
    }
    out.into_bytes()
}

fn field(v: &str) -> String {
    if v.contains(';') || v.contains('"') || v.contains('\n') || v.contains('\r') {
        format!("\"{}\"", v.replace('"', "\"\""))
    } else {
        v.to_string()
    }
}

/// what a save shows
pub struct SaveMerge {
    /// the tables for the parser: only shown rows
    pub tables: Tables,
    /// add-ons whose rows are shown, in load order
    pub active: Vec<String>,
    /// inner keys of the page's rows that this save does not show, by category
    pub hidden: Vec<(String, Vec<String>)>,
}

/// the tables the page builds its rows from: every loaded add-on, nothing hidden yet
pub fn page_tables(base: &Tables, addons: &[Addon]) -> Tables {
    let ok: Vec<&Addon> = addons.iter().filter(|a| a.error.is_none()).collect();
    let mut out = base.clone();
    if ok.is_empty() {
        return out;
    }
    for (_, file) in CATEGORIES.iter() {
        let (mut head, list) = place(file, base, &ok);
        head.retain(|h| !["After", "_Key", "_Addon", "_TranslationKey"].contains(&h.as_str()));
        head.push("_Key".into());
        head.push("_Addon".into());
        head.push("_TranslationKey".into());
        out.insert(file.to_string(), write(&head, &list));
    }
    out
}

/// the add-ons a save turns on: loaded, ticked, plugin in the save, every required one on too;
/// sorted by their plugin's place in the save (full plugins, then light ones)
pub fn active_addons(addons: &[Addon], off: &HashSet<String>, plugins: &[String]) -> Vec<String> {
    let pos = |p: &str| plugins.iter().position(|x| x.eq_ignore_ascii_case(p));
    let mut on: Vec<&Addon> =
        addons.iter().filter(|a| a.error.is_none() && !off.contains(&a.id) && pos(&a.plugin).is_some()).collect();
    loop {
        let ids: HashSet<&str> = on.iter().map(|a| a.id.as_str()).collect();
        let before = on.len();
        on.retain(|a| a.requires.iter().all(|r| ids.contains(r.as_str())));
        if on.len() == before {
            break;
        }
    }
    on.sort_by_key(|a| pos(&a.plugin).unwrap_or(usize::MAX));
    on.into_iter().map(|a| a.id.clone()).collect()
}

/// the tables for one save: `active` in load order (the later add-on wins a row)
pub fn save_tables(base: &Tables, addons: &[Addon], active: &[String]) -> SaveMerge {
    let mut out = base.clone();
    let mut hidden = Vec::new();
    let ok: Vec<&Addon> = addons.iter().filter(|a| a.error.is_none()).collect();
    if ok.is_empty() {
        return SaveMerge { tables: out, active: Vec::new(), hidden };
    }
    let rank: HashMap<&str, usize> = active.iter().enumerate().map(|(i, id)| (id.as_str(), i + 1)).collect();
    // removed keys: by which add-on
    let mut removed: HashMap<(&str, String), Vec<usize>> = HashMap::new();
    for a in &ok {
        let r = match rank.get(a.id.as_str()) {
            Some(r) => *r,
            None => continue,
        };
        if let Some(t) = text(&a.tables, "remove.csv") {
            for row in dict_reader(&t) {
                let cat = row.get("Category").unwrap_or("").trim();
                if let Some((_, file)) = CATEGORIES.iter().find(|(c, _)| *c == cat) {
                    let k = norm_key(file, row.get("Key").unwrap_or(""));
                    removed.entry((file, k)).or_default().push(r);
                }
            }
        }
    }
    for (cat, file) in CATEGORIES.iter() {
        let (head, list) = place(file, base, &ok);
        // every key: the last word in load order wins (vanilla = 0)
        let mut winner: HashMap<&str, (usize, Option<usize>)> = HashMap::new();
        for (i, e) in list.iter().enumerate() {
            let r = match &e.addon {
                None => 0,
                Some(id) => match rank.get(id.as_str()) {
                    Some(r) => *r,
                    None => continue,
                },
            };
            let w = winner.entry(e.raw.as_str()).or_insert((r, Some(i)));
            if r >= w.0 {
                *w = (r, Some(i));
            }
        }
        for ((f, k), ranks) in &removed {
            if f != file {
                continue;
            }
            let top = *ranks.iter().max().unwrap();
            if let Some(w) = winner.get_mut(k.as_str()) {
                if top >= w.0 {
                    *w = (top, None);
                }
            }
        }
        let shown: HashSet<usize> = winner.values().filter_map(|(_, i)| *i).collect();
        let mut keep = Vec::new();
        let mut gone = Vec::new();
        for (i, e) in list.into_iter().enumerate() {
            if shown.contains(&i) {
                keep.push(e);
            } else {
                gone.push(e.key);
            }
        }
        let mut head = head;
        head.retain(|h| !["After", "_Key", "_Addon", "_TranslationKey"].contains(&h.as_str()));
        head.push("_Key".into());
        head.push("_Addon".into());
        head.push("_TranslationKey".into());
        out.insert(file.to_string(), write(&head, &keep));
        hidden.push((cat.to_string(), gone));
    }
    // homes and map markers: the active add-ons' rows are added
    for file in ADDITIVE.iter() {
        let mut extra = String::new();
        for id in active {
            if let Some(a) = ok.iter().find(|a| &a.id == id) {
                if let Some(t) = text(&a.tables, file) {
                    let base_head = header(&text(base, file).unwrap_or_default());
                    for r in dict_reader(&t) {
                        let vals: Vec<String> = base_head.iter().map(|h| field(r.get(h).unwrap_or(""))).collect();
                        extra.push_str(&vals.join(";"));
                        extra.push_str("\r\n");
                    }
                }
            }
        }
        if !extra.is_empty() {
            let mut b = text(base, file).unwrap_or_default();
            if !b.is_empty() && !b.ends_with('\n') {
                b.push_str("\r\n");
            }
            b.push_str(&extra);
            out.insert(file.to_string(), b.into_bytes());
        }
    }
    // Statistics: replace by Plugin/LocalID, including empty Name/School values.
    let catalogs: Vec<&Addon> = active.iter().filter_map(|id| ok.iter().copied()
        .find(|a| &a.id == id && a.tables.contains_key("stats_forms.csv"))).collect();
    if !catalogs.is_empty() {
        out.insert("stats_forms.csv".into(), merge_stats(base, &catalogs));
    }
    SaveMerge { tables: out, active: active.to_vec(), hidden }
}

/// Statistics keeps its six-column schema and base order, with new identities appended.
fn merge_stats(base: &Tables, addons: &[&Addon]) -> Vec<u8> {
    let file = "stats_forms.csv";
    let base_text = text(base, file).unwrap_or_default();
    let head: Vec<String> = ["Signature", "Plugin", "LocalID", "EditorID", "Name", "School"]
        .map(str::to_string).to_vec();
    let mut records: Vec<HashMap<String, String>> = Vec::new();
    let mut positions = HashMap::new();
    for t in std::iter::once(base_text).chain(addons.iter().filter_map(|a| text(&a.tables, file))) {
        for r in dict_reader(&t) {
            let Some(k) = row_key(file, &r) else { continue };
            let cols = cols_of(&head, &r);
            if let Some(&i) = positions.get(&k.to_lowercase()) {
                records[i] = cols;
            } else {
                positions.insert(k.to_lowercase(), records.len());
                records.push(cols);
            }
        }
    }
    let mut csv = head.join(";") + "\r\n";
    for r in records {
        csv.push_str(&head.iter().map(|h| field(r.get(h).map(String::as_str).unwrap_or(""))).collect::<Vec<_>>().join(";"));
        csv.push_str("\r\n");
    }
    csv.into_bytes()
}
