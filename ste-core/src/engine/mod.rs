//! binds typed save facts to the rows of the installed catalog

mod catalog;
mod comparison;
mod csv;
mod progress;
mod rules;
mod search;
mod statistics;

pub use search::SearchKeys;

pub use comparison::{Baseline, Changes};
pub use progress::{Report, RowProgress, Total};
pub use rules::{Availability, Count, Effect};

use crate::model::{RowFact, SaveFacts};
pub use catalog::{Catalog, Category, Form, Placement, Record, RowId};
use std::collections::{HashMap, HashSet};
use std::sync::Arc;

struct Binding {
    fact: Option<usize>,
    visible: bool,
}

pub struct Snapshot {
    catalog: Arc<Catalog>,
    facts: SaveFacts,
    bindings: Vec<Binding>,
}

pub struct Entry<'a> {
    pub record: &'a Record,
    /// hidden or inactive add-on variants have no fact in the selected tables
    pub fact: Option<&'a RowFact>,
    pub visible: bool,
}

impl Category {
    fn rows(self, facts: &SaveFacts) -> &[RowFact] {
        let c = &facts.categories;
        match self {
            Self::Quests => &c.quests,
            Self::Locations => &c.locations,
            Self::Spells => &c.spells,
            Self::Shouts => &c.shouts,
            Self::Enchanting => &c.enchanting,
            Self::Ingredients => &c.ingredients,
            Self::Perks => &c.perks,
            Self::Collectibles => &c.collectibles,
            Self::Books => &c.books,
        }
    }
}

impl Snapshot {
    pub fn new(catalog: Arc<Catalog>, facts: SaveFacts) -> Result<Self, String> {
        let mut available = HashMap::new();
        for cat in Category::ORDER {
            for (index, row) in cat.rows(&facts).iter().enumerate() {
                if available.insert((cat, row.key.trim()), index).is_some() {
                    return Err(format!("{}: duplicate fact {}", cat.name(), row.key));
                }
            }
        }
        let mut hidden = HashSet::new();
        let mut active = HashSet::new();
        if let Some(addons) = &facts.addons {
            active.extend(addons.active.iter());
            for (category, keys) in &addons.hidden {
                hidden.extend(keys.iter().map(|key| (category.as_str(), key.as_str())));
            }
        }
        let plugins: HashSet<_> = facts
            .full
            .iter()
            .chain(&facts.light)
            .map(|p| p.trim().to_lowercase())
            .collect();
        let mut bindings = Vec::with_capacity(catalog.records.len());
        for record in &catalog.records {
            let category = record.id.category;
            let key = record.inner_key.as_str();
            let excluded = record.id.addon.as_ref().is_some_and(|id| !active.contains(id))
                || hidden.contains(&(category.name(), key));
            let fact = if excluded {
                None
            } else {
                Some(
                    available
                        .remove(&(category, key))
                        .ok_or_else(|| format!("{}: missing fact {key}", category.name()))?,
                )
            };
            // a plugin filter hides a selected row without discarding its raw fact
            let visible =
                fact.is_some() && (record.providers.is_empty() || record.providers.iter().any(|p| plugins.contains(p)));
            bindings.push(Binding { fact, visible });
        }
        if let Some(((cat, key), _)) = available.into_iter().next() {
            return Err(format!("{}: unmatched fact {key}", cat.name()));
        }
        Ok(Self {
            catalog,
            facts,
            bindings,
        })
    }

    pub fn facts(&self) -> &SaveFacts {
        &self.facts
    }

    pub fn entries(&self) -> impl Iterator<Item = Entry<'_>> {
        self.catalog
            .records
            .iter()
            .zip(&self.bindings)
            .map(|(record, binding)| Entry {
                record,
                fact: binding.fact.map(|index| &record.id.category.rows(&self.facts)[index]),
                visible: binding.visible,
            })
    }

    pub fn get(&self, id: &RowId) -> Option<Entry<'_>> {
        self.entries().find(|e| e.record.id == *id)
    }

    /// match the winner chosen by the merge even if the add-on changed key casing
    pub fn selected(&self, category: Category, key: &str) -> Option<Entry<'_>> {
        let raw = key.to_lowercase();
        self.entries()
            .find(|e| e.fact.is_some() && e.record.id.category == category && e.record.id.key.to_lowercase() == raw)
    }
}
