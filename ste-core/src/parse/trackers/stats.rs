use crate::parse::Tables;
use crate::parse::save::SaveData;
use crate::parse::save::globals::global_block;
use crate::parse::save::plugins::{Kind, Plugins};
use crate::parse::tables::read_table;
use crate::pycsv::Row;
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
        let (Some(p), Some(id)) = (r.get("Plugin"), r.get("LocalID")) else {
            continue;
        };
        let Ok(local) = i64::from_str_radix(id.trim(), 16) else {
            continue;
        };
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

pub struct MiscStat {
    pub name: String,
    pub category: u8,
    pub value: i32,
}

pub struct Favorite {
    pub plugin: Option<String>,
    pub local: i64,
    pub editor_id: Option<String>,
    pub name: Option<String>,
    pub uses: usize,
}

pub struct Favorites {
    pub weapon: Option<Favorite>,
    pub spell: Option<Favorite>,
    pub school: Option<(String, usize)>,
    pub shout: Option<Favorite>,
}

pub struct Stats {
    pub misc: Option<Vec<MiscStat>>,
    pub favorites: Option<Favorites>,
}

fn misc_stats(block: &[u8]) -> Option<Vec<MiscStat>> {
    let mut r = Reader::new(block);
    let n = r.u32().ok()?;
    let mut rows = Vec::new();
    for _ in 0..n {
        rows.push(MiscStat {
            name: r.wstring().ok()?,
            category: r.u8().ok()?,
            value: r.i32().ok()?,
        });
    }
    (r.pos == block.len()).then_some(rows)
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

fn favorite(pl: &Plugins, forms: &HashMap<(String, i64), StatForm>, list: &[u32]) -> Option<Favorite> {
    let (raw, uses) = most_used(list)?;
    let (p, local, kind) = pl.resolve(raw);
    let (lc, _, _) = pl.resolve_lc(raw);
    let form = forms.get(&(lc.to_string(), local)).filter(|_| kind != Kind::Created);
    Some(Favorite {
        plugin: p.filter(|_| kind != Kind::Created).map(str::to_owned),
        local,
        editor_id: form.map(|f| f.editor_id.clone()),
        name: form.map(|f| f.name.clone()),
        uses,
    })
}

/// school with the most casts, spells without a school are left out
fn favorite_school(pl: &Plugins, forms: &HashMap<(String, i64), StatForm>, list: &[u32]) -> Option<(String, usize)> {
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
    most_used(&schools)
}

pub(in crate::parse) fn track_stats(save: &SaveData, tables: &Tables) -> Option<Stats> {
    let rows = read_table(tables, "stats_forms.csv", true).ok()?;
    let forms = load_stats_forms(&rows);
    let pl = &save.pl;
    let offset = save.header.starting_offset;
    let misc = global_block(save.body, save.table1_offset, save.table1_count, offset, 0).and_then(misc_stats);
    let favorites = global_block(save.body, save.table2_offset, save.table2_count, offset, 102)
        .and_then(usage_lists)
        .map(|[w, s, h]| Favorites {
            weapon: favorite(pl, &forms, &w),
            spell: favorite(pl, &forms, &s),
            school: favorite_school(pl, &forms, &s),
            shout: favorite(pl, &forms, &h),
        });
    Some(Stats { misc, favorites })
}
