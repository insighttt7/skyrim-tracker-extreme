use super::{Category, Record, Snapshot};
use crate::model::StorageSource;
use crate::pycsv::Row;
use std::collections::HashMap;

pub struct SearchKeys {
    pub english: String,
    pub editors: String,
    pub details: Option<String>,
    pub stages: Vec<String>,
}

impl SearchKeys {
    pub(super) fn read(category: Category, key: &str, row: &Row) -> Self {
        let get = |field| row.get(field).unwrap_or("");
        let mut editors: Vec<_> = ["EditorIDs", "EditorID", "BaseEditorIDs"]
            .into_iter()
            .map(get)
            .filter(|s| !s.is_empty())
            .collect();
        for field in [
            "Candidates",
            "MarkerIDs",
            "BaseIDs",
            "PersistentRefIDs",
            "AlternateCandidates",
        ] {
            editors.extend(
                get(field)
                    .split('~')
                    .filter_map(|s| s.split('=').nth(1))
                    .filter(|s| !s.is_empty()),
            );
        }
        let english = get("Name").to_lowercase();
        let details = matches!(
            category,
            Category::Books | Category::Collectibles | Category::Quests
        )
        .then(|| {
            let ids = row.get("EditorIDs").unwrap_or(get("BaseEditorIDs"));
            let candidates = row.get("Candidates").unwrap_or(get("BaseIDs"));
            let mut fields = vec![get("Name"), key];
            fields.extend(ids.split('~').filter(|s| !s.is_empty()));
            fields.push(candidates);
            fields.join(" ").to_lowercase()
        });
        let stages = get("Candidates")
            .split('~')
            .filter_map(|s| {
                let (plugin, id) = s.split_once('=')?.0.rsplit_once(':')?;
                let local = u32::from_str_radix(id, 16).ok()?;
                Some(format!("{}:{local:06X}", plugin.to_lowercase()))
            })
            .collect();
        Self {
            english,
            editors: editors.join("~").replace('~', ", ").to_lowercase(),
            details,
            stages,
        }
    }
}

impl Record {
    pub fn translated<'a>(
        &self,
        lookup: impl Fn(Category, &str) -> Option<&'a str>,
    ) -> Option<&'a str> {
        let find = |key: &str| lookup(self.id.category, key).filter(|s| !s.is_empty());
        find(&self.inner_key).or_else(|| self.translation_key.as_deref().and_then(find))
    }
}

impl Snapshot {
    pub fn full_forms(&self) -> Vec<(u32, &'static str, &str)> {
        let mut slots: HashMap<String, Vec<(u32, u32)>> = HashMap::new();
        // a repeated plugin name can occupy several slots in the save
        for (i, p) in self.facts.full.iter().take(0xfe).enumerate() {
            slots
                .entry(p.trim().to_lowercase())
                .or_default()
                .push(((i as u32) << 24, 0xffffff));
        }
        for (i, p) in self.facts.light.iter().take(0x1000).enumerate() {
            slots
                .entry(p.trim().to_lowercase())
                .or_default()
                .push((0xfe000000 | ((i as u32) << 12), 0xfff));
        }
        let mut result = Vec::new();
        for r in self.catalog.records() {
            for form in &r.forms {
                if let Some(matches) = slots.get(&form.plugin) {
                    for &(prefix, mask) in matches {
                        if form.local <= mask {
                            result.push((
                                prefix | form.local,
                                r.id.category.name(),
                                r.inner_key.as_str(),
                            ));
                        }
                    }
                }
            }
        }
        result
    }

    pub fn storage_keys(&self) -> Vec<(&'static str, &str, String)> {
        let mut keys = Vec::new();
        for (cat, entries) in [
            ("books", &self.facts.books_storage),
            ("collectibles", &self.facts.collectibles_storage),
        ] {
            for (key, hits) in entries {
                let text = hits
                    .iter()
                    .map(|hit| match &hit.source {
                        StorageSource::Holder(plugin, id) => {
                            format!("{} {id:06x}  {plugin}", hit.house)
                        }
                        StorageSource::Cell(plugin, id) => {
                            format!("{}  {id:08x} {plugin}", hit.house)
                        }
                    })
                    .collect::<Vec<_>>()
                    .join(" ")
                    .to_lowercase();
                keys.push((cat, key.as_str(), text));
            }
        }
        keys
    }
}
