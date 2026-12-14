pub(super) mod books;
pub(super) mod collectibles;
pub(super) mod enchanting;
pub(super) mod ingredients;
pub(super) mod locations;
pub(super) mod perks;
pub(super) mod quests;
pub(super) mod shouts;
pub(super) mod spells;
pub(super) mod stats;
pub(super) mod storage;

use self::{
    ingredients::Ingredients,
    locations::Locations,
    perks::Perks,
    quests::Quests,
    spells::Spells,
    storage::{Items, Matches},
};
use crate::parse::Tables;
use crate::parse::save::changeforms::{ChangeForm, ChangeForms};
use crate::parse::save::plugins::Plugins;
use crate::parse::tables::{inner_key, read_table};
use crate::parse::types::{Final, PKSet, fin};
use crate::pycsv::{Row, py_int16};
use crate::rules::Rule;

pub(super) struct TrackerContext<'a> {
    pub(super) tables: &'a Tables,
    pub(super) pl: &'a Plugins,
    pub(super) forms: &'a ChangeForms<'a>,
    pub(super) rules: &'a [Rule],
}

pub(super) struct TrackerResults {
    pub(super) quests: Quests,
    pub(super) locations: Locations,
    pub(super) spells: Spells,
    pub(super) shouts: Learned,
    pub(super) enchanting: Learned,
    pub(super) ingredients: Ingredients,
    pub(super) perks: Perks,
    pub(super) collectibles: Items,
    pub(super) books: Items,
    pub(super) anchors: Matches,
}

pub(super) struct Learned {
    pub(super) rows: Vec<Final>,
    pub(super) keys: PKSet,
}

fn simple_final(rows: &[Row], set: &PKSet, yes: &'static str, no: &'static str) -> Result<Vec<Final>, String> {
    let mut out = Vec::new();
    for row in rows {
        let p = row.req("Plugin")?.trim().to_lowercase();
        let l = py_int16(row.req("LocalID")?.trim())?;
        out.push(fin(&inner_key(row, row.req("EditorID")?), if set.contains(&p, l) { yes } else { no }));
    }
    Ok(out)
}

fn learned_forms(ctx: &TrackerContext, name: &str, forms: &[ChangeForm]) -> Result<Learned, String> {
    let rows = read_table(ctx.tables, name, false)?;
    let mut keys = PKSet::new();
    for cf in forms {
        if ctx.pl.resolve(cf.refid).0.is_some() {
            let (p, l, _) = ctx.pl.resolve_lc(cf.refid);
            keys.add(p, l);
        }
    }
    Ok(Learned { rows: simple_final(&rows, &keys, "LEARNED", "NOT_LEARNED")?, keys })
}
