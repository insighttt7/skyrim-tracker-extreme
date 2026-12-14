use crate::parse::save::changeforms::ChangeForm;
use crate::parse::save::extradata::{initial_type, read_initial};
use crate::parse::save::inventory::{CollParsed, coll_parse_achr_inventory, coll_parse_refr};
use crate::parse::save::plugins::{Kind, Plugins};
use crate::parse::tables::{inner_key, read_table};
use crate::parse::trackers::TrackerContext;
use crate::parse::types::{Final, PKMap, PKSet};
use crate::pycsv::{LIST_SEPARATOR, Row, py_int16};
use crate::pyjson;
use crate::reader::Reader;

const COLL_REFR_EXTRA_BITS_A: &[u32] = &[6, 10, 11, 12, 17, 25, 26, 29, 31];
const COLL_REFR_EXTRA_BITS_B: &[u32] = &[6, 10, 11, 12, 17, 25, 26, 29, 31, 30];
const COLL_FORM_FLAG_DELETED: u32 = 0x20;
const COLL_EXTRA_NOT_IN_WORLD: u8 = 0x1C;

pub(in crate::parse) struct CollRow<'a> {
    pub(in crate::parse) key: String,
    pub(in crate::parse) row: &'a Row,
    pub(in crate::parse) bases: Vec<(String, i64)>,
    prefs: Vec<(String, i64)>,
}

fn coll_key(s: &str) -> Result<(String, i64), String> {
    let parts: Vec<&str> = s.split(':').collect();
    if parts.len() != 2 {
        return Err(format!("bad Plugin:LocalID {s:?}"));
    }
    Ok((parts[0].trim().to_lowercase(), py_int16(parts[1].trim())?))
}

pub(in crate::parse) fn load_collectibles_tracker(rows: &[Row]) -> Result<Vec<CollRow<'_>>, String> {
    let mut out = Vec::new();
    for r in rows {
        let key = r.req("Key")?.trim();
        if key.is_empty() || key.contains(LIST_SEPARATOR) {
            return Err(format!("invalid item key: {key}"));
        }
        let mut bases = Vec::new();
        for x in r.req("BaseKeys")?.split(LIST_SEPARATOR) {
            if !x.trim().is_empty() {
                bases.push(coll_key(x)?);
            }
        }
        let mut prefs = Vec::new();
        for x in r.req("PersistentRefs")?.split(LIST_SEPARATOR) {
            if !x.trim().is_empty() {
                prefs.push(coll_key(x)?);
            }
        }
        out.push(CollRow { key: inner_key(r, key), row: r, bases, prefs });
    }
    Ok(out)
}

pub(in crate::parse) struct Holder {
    plugin: String,
    local_id: i64,
    kind: String,
    house: String,
}

pub(in crate::parse) fn load_collectibles_houses(rows: &[Row]) -> Result<(PKMap<String>, PKMap<Holder>), String> {
    let mut cells = PKMap::new();
    let mut holders = PKMap::new();
    for r in rows {
        let p = r.req("Plugin")?.trim().to_lowercase();
        let l = py_int16(r.req("LocalID")?.trim())?;
        if r.req("Kind")? == "CELL" {
            cells.insert(&p, l, r.req("House")?.to_string());
        } else {
            holders.insert(
                &p,
                l,
                Holder {
                    plugin: r.req("Plugin")?.trim().to_string(),
                    local_id: l,
                    kind: r.req("Kind")?.to_string(),
                    house: r.req("House")?.to_string(),
                },
            );
        }
    }
    Ok((cells, holders))
}

enum StorageSource {
    Holder(String, i64),
    Cell(String, u32),
}

impl Holder {
    fn source(&self) -> StorageSource {
        StorageSource::Holder(self.plugin.clone(), self.local_id)
    }
}

pub(in crate::parse) struct StorageHit {
    house: String,
    source: StorageSource,
    pub(in crate::parse) count: i64,
}

type StoredItems = PKMap<Vec<StorageHit>>;

fn storage_json(out: &mut String, rows: &[CollRow], found: &StoredItems) {
    out.push('{');
    let mut first = true;
    for row in rows {
        let mut hits = row.bases.iter().filter_map(|(p, l)| found.get(p, *l)).flatten().peekable();
        if hits.peek().is_none() {
            continue;
        }
        if !first {
            out.push(',');
        }
        first = false;
        pyjson::string(out, &row.key);
        out.push_str(":[");
        for (i, hit) in hits.enumerate() {
            if i > 0 {
                out.push(',');
            }
            out.push_str("{\"house\":");
            pyjson::string(out, &hit.house);
            out.push_str(",\"plugin\":");
            match &hit.source {
                StorageSource::Holder(plugin, id) => {
                    pyjson::string(out, plugin);
                    out.push_str(&format!(",\"localID\":\"{id:06X}\""));
                }
                StorageSource::Cell(plugin, id) => {
                    pyjson::string(out, plugin);
                    out.push_str(&format!(",\"cellFormID\":\"{id:08X}\""));
                }
            }
            out.push_str(&format!(",\"count\":{}}}", hit.count));
        }
        out.push(']');
    }
    out.push('}');
}

pub(in crate::parse) struct Matches {
    pub(in crate::parse) found: StoredItems,
    pub(in crate::parse) unknown: bool,
}

impl Matches {
    fn add_hit(&mut self, p: &str, l: i64, house: &str, source: StorageSource, count: i64) {
        let hit = StorageHit { house: house.to_string(), source, count };
        if let Some(v) = self.found.get_mut(p, l) {
            v.push(hit);
        } else {
            self.found.insert(p, l, vec![hit]);
        }
    }
}

struct Search {
    base_keys: PKSet,
    pref_to_base: PKMap<(String, i64)>,
    hits: Matches,
}

impl Search {
    fn new(rows: &[CollRow]) -> Self {
        let mut base_keys = PKSet::new();
        let mut pref_to_base: PKMap<(String, i64)> = PKMap::new();
        for row in rows {
            for (p, l) in &row.bases {
                base_keys.add(p, *l);
            }
            for (p, l) in &row.prefs {
                if let Some(b) = row.bases.first() {
                    pref_to_base.insert(p, *l, b.clone());
                }
            }
        }

        Self { base_keys, pref_to_base, hits: Matches { found: PKMap::new(), unknown: false } }
    }
}

pub(in crate::parse) fn scan_storage(
    ctx: &TrackerContext,
    items: &[CollRow],
    books: &[CollRow],
) -> Result<[Matches; 3], String> {
    let houses = read_table(ctx.tables, "collectibles_houses.csv", false)?;
    let (cells, holders) = load_collectibles_houses(&houses)?;
    let mut anchors = Search::new(&[]);
    for rule in ctx.rules {
        if matches!(rule.source_type.as_str(), "BOOK" | "COLLECTIBLE") {
            anchors.base_keys.add(&rule.plugin, rule.local);
        }
    }
    let mut searches = [Search::new(items), Search::new(books), anchors];
    stored_items_scan(&mut searches, &cells, &holders, &ctx.forms.location_forms, &ctx.forms.achr_forms, ctx.pl);
    Ok(searches.map(|s| s.hits))
}

fn stored_items_scan(
    searches: &mut [Search],
    cells: &PKMap<String>,
    holders: &PKMap<Holder>,
    refr: &[ChangeForm],
    achr: &[ChangeForm],
    pl: &Plugins,
) {
    for cf in refr {
        let (p_, l_, k_) = pl.resolve_lc(cf.refid);
        let holder = holders.get_lc(p_, l_);
        let is_holder = holder.map(|h| h.kind == "CONTAINER").unwrap_or(false);
        let relevant = |s: &Search| is_holder || s.pref_to_base.get_lc(p_, l_).is_some();
        if k_ != Kind::Created && !searches.iter().any(relevant) {
            continue;
        }
        let Ok(payload) = cf.payload() else {
            for s in searches.iter_mut().filter(|s| relevant(s)) {
                s.hits.unknown = true;
            }
            continue;
        };
        let mut parsed = None;
        for bits in [COLL_REFR_EXTRA_BITS_A, COLL_REFR_EXTRA_BITS_B] {
            if let Ok(x) = coll_parse_refr(&payload, cf.change_flags, k_, bits) {
                parsed = Some(x);
                break;
            }
        }
        let fallback = parsed.is_none();
        let parsed = match parsed {
            Some(x) => x,
            None => {
                for s in searches.iter_mut().filter(|s| relevant(s)) {
                    s.hits.unknown = true;
                }
                if is_holder || k_ != Kind::Created {
                    continue;
                }
                let mut r = Reader::new(&payload);
                match read_initial(&mut r, initial_type(cf.change_flags, k_)) {
                    Ok((cell, base)) => {
                        CollParsed { cell, base, form_flags: None, extra_types: Vec::new(), stacks: Vec::new() }
                    }
                    Err(_) => continue,
                }
            }
        };
        let cell = parsed.cell.and_then(|raw| {
            let (plugin, local, kind) = pl.resolve(raw);
            let plugin = plugin?;
            let house = cells.get(plugin, local).filter(|name| !name.is_empty())?;
            // the form array already contains the save's full load index, including esl slots
            let id = match kind {
                Kind::Default => local as u32,
                Kind::FormIdx => *pl.form_ids.get((raw & 0x3f_ffff) as usize - 1)?,
                _ => return None,
            };
            Some((house, plugin, id))
        });

        if let Some((house, plugin, id)) = cell {
            let gone = parsed.form_flags.is_some_and(|f| f & COLL_FORM_FLAG_DELETED != 0)
                || parsed.extra_types.contains(&COLL_EXTRA_NOT_IN_WORLD);
            for s in &mut *searches {
                let pref = s.pref_to_base.get_lc(p_, l_);
                // a truncated persistent reference is unknown only for its own category
                if fallback && pref.is_some() {
                    continue;
                }
                if k_ == Kind::Created
                    && let Some(base) = parsed.base
                {
                    let (bp, bl, _) = pl.resolve_lc(base);
                    if s.base_keys.get_lc(bp, bl).is_some() {
                        s.hits.add_hit(bp, bl, house, StorageSource::Cell(plugin.to_owned(), id), 1);
                    }
                }
                if let Some((bp, bl)) = pref
                    && !gone
                {
                    s.hits.add_hit(bp, *bl, house, StorageSource::Cell(plugin.to_owned(), id), 1);
                }
            }
        }
        if let Some(h) = holder.filter(|_| is_holder) {
            add_stacks(searches, pl, h, &parsed.stacks);
        }
    }

    for cf in achr {
        let (p_, l_, k_) = pl.resolve_lc(cf.refid);
        let holder = match holders.get_lc(p_, l_) {
            Some(h) if h.kind == "MANNEQUIN" => h,
            _ => continue,
        };
        let stacks =
            cf.payload().ok().and_then(|payload| coll_parse_achr_inventory(&payload, cf.change_flags, k_).ok());
        if let Some(stacks) = stacks {
            add_stacks(searches, pl, holder, &stacks);
        } else {
            for s in &mut *searches {
                s.hits.unknown = true;
            }
        }
    }
}

fn add_stacks(searches: &mut [Search], pl: &Plugins, holder: &Holder, stacks: &[(u32, i32)]) {
    for &(raw, count) in stacks {
        if count <= 0 {
            continue;
        }
        let (p, l, _) = pl.resolve_lc(raw);
        for s in &mut *searches {
            if s.base_keys.get_lc(p, l).is_some() {
                s.hits.add_hit(p, l, &holder.house, holder.source(), i64::from(count));
            }
        }
    }
}

pub(in crate::parse) fn found_nonempty(found: &StoredItems, p: &str, l: i64) -> bool {
    found.get(p, l).map(|v| !v.is_empty()).unwrap_or(false)
}

pub(in crate::parse) struct Items {
    pub(in crate::parse) rows: Vec<Final>,
    pub(in crate::parse) storage: String,
}

pub(in crate::parse) fn item_result(rows: Vec<Final>, source: &[CollRow], found: &StoredItems) -> Items {
    let mut storage = String::new();
    storage_json(&mut storage, source, found);
    Items { rows, storage }
}

#[test]
fn storage_keeps_container_mannequin_and_loose_items_separate() {
    use crate::pycsv::dict_reader;
    let items = dict_reader("Key;BaseKeys;PersistentRefs;_Key\nBook;Skyrim.esm:123;;mod:Book");
    let rows = load_collectibles_tracker(&items).unwrap();
    let houses = dict_reader(
        "Kind;House;Plugin;LocalID\nCONTAINER;A;Home.esl;ABC\nMANNEQUIN;B;Skyrim.esm;ABC\nCELL;C;Skyrim.esm;10\nCELL;C;Home.esl;DEF",
    );
    let (cells, holders) = load_collectibles_houses(&houses).unwrap();
    let pl = Plugins {
        full: vec!["Skyrim.esm".into()],
        full_lc: vec!["skyrim.esm".into()],
        lite: vec!["Home.esl".into()],
        lite_lc: vec!["home.esl".into()],
        form_ids: vec![0xfe000abc, 0xfe000def],
    };
    let stack = [4, 0x40, 1, 0x23, 2, 0, 0, 0, 0];
    let mut actor = vec![0; 8];
    actor.extend_from_slice(&stack);
    let mut loose = [0; 31];
    loose[..3].copy_from_slice(&[0x40, 0, 0x10]);
    loose[28..].copy_from_slice(&[0x40, 1, 0x23]);
    let mut other_cell = loose;
    other_cell[..3].copy_from_slice(&[0, 0, 2]);
    let objects = [
        ChangeForm { refid: 1, change_flags: 32, length2: 0, data: &stack },
        ChangeForm { refid: 0x800001, change_flags: 0, length2: 0, data: &loose },
        ChangeForm { refid: 0x800002, change_flags: 0, length2: 0, data: &other_cell },
    ];
    let mannequins = [ChangeForm { refid: 0x400abc, change_flags: 32, length2: 0, data: &actor }];
    let mut searches = [Search::new(&rows), Search::new(&[]), Search::new(&[])];
    searches[2].base_keys.add("Skyrim.esm", 0x123);
    stored_items_scan(&mut searches, &cells, &holders, &objects, &mannequins, &pl);
    let [Matches { found, unknown }, books, anchors] = searches.map(|s| s.hits);
    assert!(!unknown);
    assert!(books.found.m.is_empty());
    assert_eq!(anchors.found.get("Skyrim.esm", 0x123).unwrap().len(), 4);
    let mut json = String::new();
    storage_json(&mut json, &rows, &found);
    assert_eq!(
        json,
        r#"{"mod:Book":[{"house":"A","plugin":"Home.esl","localID":"000ABC","count":2},{"house":"C","plugin":"Skyrim.esm","cellFormID":"00000010","count":1},{"house":"C","plugin":"Home.esl","cellFormID":"FE000DEF","count":1},{"house":"B","plugin":"Skyrim.esm","localID":"000ABC","count":2}]}"#
    );
}

#[test]
fn broken_persistent_reference_affects_only_its_category() {
    let pl = Plugins {
        full: vec!["Skyrim.esm".into()],
        full_lc: vec!["skyrim.esm".into()],
        lite: vec![],
        lite_lc: vec![],
        form_ids: vec![],
    };
    let mut searches = [Search::new(&[]), Search::new(&[]), Search::new(&[])];
    searches[1].pref_to_base.insert("Skyrim.esm", 0x123, ("skyrim.esm".into(), 0x456));
    let broken = ChangeForm { refid: 0x400123, change_flags: 32, length2: 0, data: &[] };
    stored_items_scan(&mut searches, &PKMap::new(), &PKMap::new(), &[broken], &[], &pl);
    assert_eq!(searches.map(|s| s.hits.unknown), [false, true, false]);
}
