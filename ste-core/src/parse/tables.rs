use crate::addons::Addon;
use crate::parse::Tables;
use crate::parse::save::plugins::Plugins;
use crate::pycsv::{Row, decode_utf8_sig, dict_reader};
use std::collections::HashSet;

pub const CSV_ORDER: [&str; 13] = [
    "locations_tracker.csv",
    "map_markers.csv",
    "quests_tracker.csv",
    "spells_tracker.csv",
    "shouts_tracker.csv",
    "enchanting_tracker.csv",
    "ingredients_tracker.csv",
    "perks_tracker.csv",
    "collectibles_tracker.csv",
    "collectibles_houses.csv",
    "books_tracker.csv",
    "stats_forms.csv",
    "rules.csv",
];

fn table<'t>(tables: &'t Tables, name: &str) -> Result<&'t [u8], String> {
    tables.get(name).map(|v| v.as_slice()).ok_or_else(|| format!("table {name} missing"))
}

pub(super) fn read_table(tables: &Tables, name: &str, replace: bool) -> Result<Vec<Row>, String> {
    let text = decode_utf8_sig(table(tables, name)?, replace)?;
    Ok(dict_reader(&text))
}

/// an add-on row's inner key ("<id>:<key>"), else the key of the table
pub(super) fn inner_key(row: &Row, key: &str) -> String {
    match row.get("_Key") {
        Some(k) if !k.trim().is_empty() => k.trim().to_string(),
        _ => key.to_string(),
    }
}

pub(super) fn merge_tables(
    base: &Tables,
    addons: &[Addon],
    off: &HashSet<String>,
    pl: &Plugins,
) -> Option<crate::merge::SaveMerge> {
    let any_addon = addons.iter().any(|a| a.error.is_none());
    if any_addon {
        let order: Vec<String> = pl.full.iter().chain(pl.lite.iter()).cloned().collect();
        let active = crate::merge::active_addons(addons, off, &order);
        Some(crate::merge::save_tables(base, addons, &active))
    } else {
        None
    }
}
