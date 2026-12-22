//! owned save facts in table order, independent of the ess buffer and json

use crate::rules::{Fact, Rule};
use std::collections::{HashMap, HashSet};

pub use super::save::{actor::PlayerVitals, header::Header};
pub use super::trackers::quests::QStat;
pub use super::trackers::stats::{Favorite, Favorites, MiscStat, Stats};
pub use super::trackers::storage::{StorageHit, StorageSource};

pub struct SaveFacts {
    pub file_name: String,
    pub header: Header,
    pub form_version: u8,
    pub calendar: Option<[f64; 5]>,
    pub vitals: Option<PlayerVitals>,
    // a missing spell is conclusive for rules only when the actor list was readable
    pub spells_list_ok: bool,
    pub full: Vec<String>,
    pub light: Vec<String>,
    pub categories: Categories,
    pub quest_records: HashMap<String, HashMap<i64, QStat>>,
    pub stats: Option<Stats>,
    pub rules: Vec<(Rule, Fact)>,
    pub collectibles_storage: Storage,
    pub books_storage: Storage,
    pub addons: Option<AddonSelection>,
}

pub type Storage = Vec<(String, Vec<StorageHit>)>;

pub struct AddonSelection {
    pub active: Vec<String>,
    pub hidden: Vec<(String, Vec<String>)>,
}

pub struct Categories {
    pub quests: Vec<RowFact>,
    pub locations: Vec<RowFact>,
    pub spells: Vec<RowFact>,
    pub shouts: Vec<RowFact>,
    pub enchanting: Vec<RowFact>,
    pub ingredients: Vec<RowFact>,
    pub perks: Vec<RowFact>,
    pub collectibles: Vec<RowFact>,
    pub books: Vec<RowFact>,
}

impl Categories {
    pub fn ordered(&self) -> [(&'static str, &[RowFact]); 9] {
        [
            ("quests", &self.quests),
            ("locations", &self.locations),
            ("spells", &self.spells),
            ("shouts", &self.shouts),
            ("enchanting", &self.enchanting),
            ("ingredients", &self.ingredients),
            ("perks", &self.perks),
            ("collectibles", &self.collectibles),
            ("books", &self.books),
        ]
    }

    pub(super) fn validate(&self) -> Result<(), String> {
        for (cat, rows) in self.ordered() {
            let mut seen = HashSet::new();
            for row in rows {
                let key = row.key.trim();
                if key.is_empty() {
                    return Err(format!("{cat}: row has no key"));
                }
                if !seen.insert(key) {
                    return Err(format!("{cat}: key {key:?} is not unique"));
                }
            }
        }
        Ok(())
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Unknown,
    Absent,
    Manual,
    Failed,
    DoneFlag,
    DoneOverride,
    Incomplete,
    Discovered,
    Learned,
    Obtained,
    /// low four bits in effect order, zero is a confirmed empty mask
    Effects(u8),
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Progress {
    pub have: i64,
    pub required: i64,
}

pub struct RowFact {
    pub key: String,
    pub status: Status,
    // a partial count can coexist with an unreadable storage reference
    pub progress: Option<Progress>,
}

impl RowFact {
    pub(super) fn new(key: &str, status: Status) -> Self {
        Self {
            key: key.to_owned(),
            status,
            progress: None,
        }
    }
}
