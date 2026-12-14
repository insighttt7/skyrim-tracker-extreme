use crate::parse::Tables;
use crate::parse::save::SaveData;
use crate::parse::save::globals::global_block;
use crate::parse::save::plugins::{Kind, Plugins};
use crate::parse::tables::read_table;
use crate::pycsv::Row;
use crate::pyjson;
use crate::reader::Reader;
use std::collections::HashMap;

struct StatForm {
    editor_id: String,
    name: String,
    school: String,
}

fn load_stats_forms(rows: &[Row]) -> HashMap<(String, i64), StatForm> {
    let mut out = HashMap::new();
    for r in rows {
        let (Some(p), Some(id)) = (r.get("Plugin"), r.get("LocalID")) else { continue };
        let Ok(local) = i64::from_str_radix(id.trim(), 16) else { continue };
        out.insert(
            (p.trim().to_lowercase(), local),
            StatForm {
                editor_id: r.get("EditorID").unwrap_or("").to_string(),
                name: r.get("Name").unwrap_or("").to_string(),
                school: r.get("School").unwrap_or("").to_string(),
            },
        );
    }
    out
}

fn misc_stats_json(block: &[u8]) -> Option<String> {
    let mut r = Reader::new(block);
    let n = r.u32().ok()?;
    let mut o = String::from("[");
    for i in 0..n {
        let name = r.wstring().ok()?;
        let cat = r.u8().ok()?;
        let value = r.i32().ok()?;
        if i > 0 {
            o.push(',');
        }
        o.push_str("{\"name\":");
        pyjson::string(&mut o, &name);
        o.push_str(&format!(",\"category\":{cat},\"value\":{value}}}"));
    }
    if r.pos != block.len() {
        return None;
    }
    o.push(']');
    Some(o)
}

/// the three lists of the last uses: weapons, spells (and scrolls), shouts
fn usage_lists(block: &[u8]) -> Option<[Vec<u32>; 3]> {
    let mut r = Reader::new(block);
    let n = r.u32().ok()? as usize;
    r.read(n.checked_mul(4)?).ok()?;
    r.u8().ok()?;
    let mut lists: [Vec<u32>; 3] = [Vec::new(), Vec::new(), Vec::new()];
    for list in lists.iter_mut() {
        let c = r.vsval().ok()?;
        for _ in 0..c {
            list.push(r.refid_raw().ok()?);
        }
    }
    Some(lists)
}

/// the most used entry, a tie keeps the earlier leader
fn most_used<K: PartialEq + Clone>(items: &[K]) -> Option<(K, usize)> {
    let mut counts: Vec<(K, usize)> = Vec::new();
    let mut leader: Option<usize> = None;
    for k in items {
        let i = match counts.iter().position(|(x, _)| x == k) {
            Some(i) => {
                counts[i].1 += 1;
                i
            }
            None => {
                counts.push((k.clone(), 1));
                counts.len() - 1
            }
        };
        if leader.map(|l| counts[i].1 > counts[l].1).unwrap_or(true) {
            leader = Some(i);
        }
    }
    leader.map(|l| counts[l].clone())
}

fn favourite_json(pl: &Plugins, forms: &HashMap<(String, i64), StatForm>, list: &[u32]) -> String {
    let Some((raw, uses)) = most_used(list) else { return "null".into() };
    let (p, local, kind) = pl.resolve(raw);
    let mut o = String::from("{\"plugin\":");
    match p {
        Some(name) if kind != Kind::Created => pyjson::string(&mut o, name),
        _ => o.push_str("null"),
    }
    o.push_str(&format!(",\"id\":\"{:06X}\"", local.max(0)));
    let (lc, _, _) = pl.resolve_lc(raw);
    match forms.get(&(lc.to_string(), local)).filter(|_| kind != Kind::Created) {
        Some(f) => {
            o.push_str(",\"editorId\":");
            pyjson::string(&mut o, &f.editor_id);
            o.push_str(",\"name\":");
            pyjson::string(&mut o, &f.name);
        }
        None => o.push_str(",\"editorId\":null,\"name\":null"),
    }
    o.push_str(&format!(",\"uses\":{uses}}}"));
    o
}

/// school with the most casts, spells without a school are left out
fn favourite_school(pl: &Plugins, forms: &HashMap<(String, i64), StatForm>, list: &[u32]) -> String {
    let mut schools = Vec::new();
    for &raw in list {
        let (lc, local, kind) = pl.resolve_lc(raw);
        if kind == Kind::Created {
            continue;
        }
        if let Some(f) = forms.get(&(lc.to_string(), local))
            && !f.school.is_empty()
        {
            schools.push(f.school.clone());
        }
    }
    match most_used(&schools) {
        Some((s, uses)) => {
            let mut o = String::from("{\"name\":");
            pyjson::string(&mut o, &s);
            o.push_str(&format!(",\"uses\":{uses}}}"));
            o
        }
        None => "null".into(),
    }
}

fn stats_json(
    body: &[u8],
    starting_offset: usize,
    t1_offset: u32,
    t1_count: u32,
    t2_offset: u32,
    t2_count: u32,
    pl: &Plugins,
    forms: &HashMap<(String, i64), StatForm>,
) -> String {
    let misc = global_block(body, t1_offset, t1_count, starting_offset, 0)
        .and_then(misc_stats_json)
        .unwrap_or_else(|| "null".into());
    let fav = match global_block(body, t2_offset, t2_count, starting_offset, 102).and_then(usage_lists) {
        Some([w, s, h]) => format!(
            "{{\"weapon\":{},\"spell\":{},\"school\":{},\"shout\":{}}}",
            favourite_json(pl, forms, &w),
            favourite_json(pl, forms, &s),
            favourite_school(pl, forms, &s),
            favourite_json(pl, forms, &h)
        ),
        None => "null".into(),
    };
    format!("{{\"misc\":{misc},\"favorites\":{fav}}}")
}

pub(in crate::parse) fn track_stats(save: &SaveData, tables: &Tables) -> String {
    let Ok(rows) = read_table(tables, "stats_forms.csv", true) else { return "null".into() };
    stats_json(
        save.body,
        save.header.starting_offset,
        save.table1_offset,
        save.table1_count,
        save.table2_offset,
        save.table2_count,
        &save.pl,
        &load_stats_forms(&rows),
    )
}
