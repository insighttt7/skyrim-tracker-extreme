mod facts;
pub mod model;
mod output;
mod save;
mod tables;
mod trackers;
mod types;

use self::model::{AddonSelection, Categories, SaveFacts};
use self::save::changeforms::read_forms;
use self::save::header::{decompress_body, parse_header};
use self::save::plugins::read_plugins;
use self::save::read_layout;
use self::tables::{merge_tables, read_table};
use self::trackers::books::track_books;
use self::trackers::collectibles::track_collectibles;
use self::trackers::enchanting::track_enchanting;
use self::trackers::ingredients::track_ingredients;
use self::trackers::locations::{prepare_locations, track_locations};
use self::trackers::perks::track_perks;
use self::trackers::quests::{prepare_quests, track_quests};
use self::trackers::shouts::track_shouts;
use self::trackers::spells::track_spells;
use self::trackers::storage::{load_collectibles_tracker, scan_storage};
use self::trackers::{TrackerContext, TrackerResults};
use crate::addons::Addon;
use crate::reader::Reader;
use std::collections::HashSet;

pub use tables::CSV_ORDER;
pub use types::{ParseError, Tables};

/// loading stages, as the loader on the page shows them
pub const STAGE_NAMES: [&str; 14] = [
    "Reading save",
    "Decompressing",
    "Plugins",
    "Change forms",
    "Quests",
    "Locations",
    "Spells",
    "Shouts",
    "Enchanting",
    "Ingredients",
    "Perks",
    "Collectibles",
    "Books",
    "Building tracker",
];

/// reads a save and returns the tracker.json text, `progress` gets each stage as it starts
pub fn parse_save(
    raw: &[u8],
    file_name: &str,
    tables: &Tables,
    progress: &mut dyn FnMut(usize),
) -> Result<String, ParseError> {
    parse_save_with_addons(raw, file_name, tables, &[], &HashSet::new(), progress)
}

/// with add-ons, `off` are the ids the player switched off
pub fn parse_save_with_addons(
    raw: &[u8],
    file_name: &str,
    base: &Tables,
    addons: &[Addon],
    off: &HashSet<String>,
    progress: &mut dyn FnMut(usize),
) -> Result<String, ParseError> {
    parse_save_with_diagnostics(raw, file_name, base, addons, off, progress, &mut |_| {})
}

/// report nonfatal warnings separately from the tracker json and stage updates
pub fn parse_save_with_diagnostics(
    raw: &[u8],
    file_name: &str,
    base: &Tables,
    addons: &[Addon],
    off: &HashSet<String>,
    progress: &mut dyn FnMut(usize),
    warn: &mut dyn FnMut(&str),
) -> Result<String, ParseError> {
    let facts = extract_facts(raw, file_name, base, addons, off, progress, warn)?;
    facts.to_tracker_json()
}

/// extract owned facts without retaining the save buffer or serializing the result
pub fn extract_facts(
    raw: &[u8],
    file_name: &str,
    base: &Tables,
    addons: &[Addon],
    off: &HashSet<String>,
    progress: &mut dyn FnMut(usize),
    warn: &mut dyn FnMut(&str),
) -> Result<SaveFacts, ParseError> {
    let mut stage: usize;
    let fail = |stage: usize, message: String| ParseError { stage, message, table_error: false };
    let table_error = |message| ParseError { stage: 0, message, table_error: true };
    macro_rules! st {
        ($i:expr) => {{
            stage = $i;
            progress(stage);
        }};
    }
    macro_rules! tryst {
        ($e:expr) => {
            $e.map_err(|m: String| fail(stage, m))?
        };
    }

    st!(0);
    let base_rules = crate::rules::read(base).map_err(table_error)?;
    crate::rules::validate_targets(&base_rules, base).map_err(table_error)?;
    let mut f = Reader::new(raw);
    let header = tryst!(parse_header(&mut f));

    st!(1);
    let body = tryst!(decompress_body(&mut f, header.comp_type));
    let mut b = Reader::new(&body);

    st!(2);
    let plugins = tryst!(read_plugins(&mut b, warn));

    st!(3);
    let save = tryst!(read_layout(&mut b, header, plugins));
    let pl = &save.pl;
    let merged = merge_tables(base, addons, off, pl);
    let tables: &Tables = merged.as_ref().map(|m| &m.tables).unwrap_or(base);
    // table errors belong to stage zero even after plugin selection
    let rules = if merged.is_some() { crate::rules::read(tables).map_err(table_error)? } else { base_rules };

    let quest_index = prepare_quests(tables, &rules, pl).map_err(table_error)?;
    let location_index = prepare_locations(tables, &rules, pl).map_err(table_error)?;
    let forms = tryst!(read_forms(&mut b, save.changeform_count, pl));
    let ctx = TrackerContext { tables, pl, forms: &forms, rules: &rules };

    st!(4);
    let quests = track_quests(&ctx, quest_index);
    st!(5);
    let locations = track_locations(&ctx, location_index);
    // category readers return table errors and represent missing save data in their results
    macro_rules! read_tracker {
        ($e:expr) => {
            $e.map_err(|message| ParseError { stage, message, table_error: true })?
        };
    }
    st!(6);
    let spells = read_tracker!(track_spells(&ctx));
    st!(7);
    let shouts = read_tracker!(track_shouts(&ctx));
    st!(8);
    let enchanting = read_tracker!(track_enchanting(&ctx));
    st!(9);
    let ingredients = read_tracker!(track_ingredients(&ctx));
    st!(10);
    let perks = read_tracker!(track_perks(&ctx, &spells));
    st!(11);
    let (collectibles, books, anchors) = {
        let raw_items = read_tracker!(read_table(tables, "collectibles_tracker.csv", false));
        let items = read_tracker!(load_collectibles_tracker(&raw_items));
        // prepare both filters for one scan, but report book errors only at stage 12
        let raw_books = read_table(tables, "books_tracker.csv", false);
        let book_rows = raw_books.as_ref().map_err(Clone::clone).and_then(|rows| load_collectibles_tracker(rows));
        let [item_hits, book_hits, anchors] =
            read_tracker!(scan_storage(&ctx, &items, book_rows.as_deref().unwrap_or_default()));
        let collectibles = read_tracker!(track_collectibles(&items, item_hits));
        st!(12);
        let books = track_books(&read_tracker!(book_rows), book_hits);

        (collectibles, books, anchors)
    };

    st!(13);
    let results = TrackerResults {
        quests,
        locations,
        spells,
        shouts,
        enchanting,
        ingredients,
        perks,
        collectibles,
        books,
        anchors,
    };
    let stats = trackers::stats::track_stats(&save, tables);
    let rules = facts::rule_facts(pl, &results, rules);
    let categories = Categories {
        quests: results.quests.rows,
        locations: results.locations.rows,
        spells: results.spells.rows,
        shouts: results.shouts.rows,
        enchanting: results.enchanting.rows,
        ingredients: results.ingredients.rows,
        perks: results.perks.rows,
        collectibles: results.collectibles.rows,
        books: results.books.rows,
    };
    categories.validate().map_err(|m| fail(stage, m))?;
    if !save.header.cur_xp.is_finite() || !save.header.needed_xp.is_finite() {
        return Err(fail(stage, "cannot convert float NaN to integer".into()));
    }
    Ok(SaveFacts {
        file_name: file_name.into(),
        header: save.header,
        form_version: save.form_version,
        calendar: save.calendar,
        vitals: results.spells.player_vitals,
        spells_list_ok: results.spells.spells_list_ok,
        full: save.pl.full,
        light: save.pl.lite,
        categories,
        quest_records: results.quests.qstat.m,
        stats,
        rules,
        collectibles_storage: results.collectibles.storage,
        books_storage: results.books.storage,
        addons: merged.map(|m| AddonSelection { active: m.active, hidden: m.hidden }),
    })
}

#[cfg(test)]
mod tests;
