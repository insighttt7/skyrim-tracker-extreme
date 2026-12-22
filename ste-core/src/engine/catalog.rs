use crate::Tables;
use crate::addons::row_key;
use crate::pycsv::{Row, decode_utf8_sig, dict_reader};
use std::collections::HashSet;

#[derive(Clone, Copy, Debug, Eq, Hash, PartialEq)]
pub enum Category {
    Quests,
    Locations,
    Spells,
    Shouts,
    Enchanting,
    Ingredients,
    Perks,
    Collectibles,
    Books,
}

impl Category {
    pub const ORDER: [Self; 9] = [
        Self::Quests,
        Self::Locations,
        Self::Spells,
        Self::Shouts,
        Self::Enchanting,
        Self::Ingredients,
        Self::Perks,
        Self::Collectibles,
        Self::Books,
    ];

    pub fn name(self) -> &'static str {
        match self {
            Self::Quests => "quests",
            Self::Locations => "locations",
            Self::Spells => "spells",
            Self::Shouts => "shouts",
            Self::Enchanting => "enchanting",
            Self::Ingredients => "ingredients",
            Self::Perks => "perks",
            Self::Collectibles => "collectibles",
            Self::Books => "books",
        }
    }
}

#[derive(Clone, Debug, Eq, Hash, PartialEq)]
pub struct RowId {
    pub category: Category,
    pub addon: Option<String>,
    pub key: String,
}

#[derive(Clone, Debug, Eq, Hash, PartialEq)]
pub struct Form {
    pub plugin: String,
    pub local: u32,
}

impl Form {
    fn parse(value: &str) -> Option<Self> {
        let (plugin, id) = value.split_once(':')?;
        let id = id.split('=').next()?.trim().to_ascii_lowercase();
        let hex = id.strip_prefix("0x").unwrap_or(&id);
        if plugin.trim().is_empty() || hex.len()>8 || !hex.bytes().all(|c| c.is_ascii_hexdigit()) {
            return None;
        }
        let local = u32::from_str_radix(hex, 16).ok()?;
        // marker tables may include an old load index
        Some(Self {
            plugin: plugin.trim().to_lowercase(),
            local: local & 0xffffff,
        })
    }
}

pub struct Placement {
    pub panel: &'static str,
    pub section: String,
    pub block: String,
    pub sub_block: String,
}

pub struct Record {
    pub id: RowId,
    pub inner_key: String,
    pub translation_key: Option<String>,
    pub english: String,
    pub editor_ids: Option<String>,
    pub placement: Placement,
    pub forms: Vec<Form>,
    pub search: super::SearchKeys,
    pub providers: Vec<String>,
    pub tags: Vec<String>,
    pub no_count: bool,
    pub manual: bool,
    pub count_units: bool,
    pub perk: Option<String>,
}

const PANELS: [(&str, &str); 6] = [
    ("Skyrim", "skyrim"),
    ("Dawnguard", "dawnguard"),
    ("Dragonborn", "dragonborn"),
    ("Townsfolk Requests", "subquests"),
    ("Hidden Bosses", "bosses"),
    ("Treasures", "treasures"),
];

fn providers(cat: Category, row: &Row) -> Vec<String> {
    let get = |k| row.get(k).unwrap_or("");
    let first = |k| get(k).split(':').next().unwrap_or("");
    let content = get("ContentPlugin");
    let filter = match cat {
        Category::Locations => first("MarkerIDs").to_owned(),
        Category::Books | Category::Collectibles => first("BaseIDs").to_owned(),
        Category::Perks => get("Plugin").to_owned(),
        _ if !content.is_empty() => content.to_owned(),
        Category::Quests => first("Candidates").to_owned(),
        _ => {
            let mut list = get("Plugin").to_owned();
            for alt in get("AlternateCandidates").split('~').filter(|s| !s.is_empty()) {
                list.push('|');
                list.push_str(alt.split(':').next().unwrap_or("").trim());
            }
            list
        }
    };
    let filter = filter.trim().to_lowercase();
    match filter.as_str() {
        "" | "skyrim.esm" | "update.esm" | "dawnguard.esm" | "hearthfires.esm" | "dragonborn.esm" => Vec::new(),
        _ => filter.split('|').map(|s| s.trim().to_owned()).collect(),
    }
}

impl Record {
    fn read(category: Category, file: &str, row: &Row) -> Result<Self, String> {
        let get = |k| row.get(k).unwrap_or("");
        let optional = |k| row.get(k).filter(|s| !s.is_empty()).map(str::to_owned);
        let key = row_key(file, row)
            .filter(|s| !s.is_empty())
            .ok_or_else(|| format!("{file}: missing key"))?;
        let inner_key = optional("_Key").unwrap_or_else(|| key.clone());
        let id = RowId {
            category,
            addon: optional("_Addon"),
            key,
        };
        let panel = if category == Category::Quests {
            PANELS
                .iter()
                .find(|(name, _)| *name == get("Tab").trim())
                .map(|(_, panel)| *panel)
                .ok_or_else(|| format!("{file}: unknown tab for {inner_key}"))?
        } else {
            category.name()
        };
        let placement = Placement {
            panel,
            section: get("Section").into(),
            block: get("Block").into(),
            sub_block: get("SubBlock").into(),
        };
        let mut forms = Vec::new();
        if let Some(form) = Form::parse(&format!("{}:{}", get("Plugin"), get("LocalID"))) {
            forms.push(form);
        }
        for field in ["Candidates", "MarkerIDs", "BaseIDs", "PersistentRefIDs", "AlternateCandidates"] {
            for form in get(field).split('~').filter_map(Form::parse) {
                if !forms.contains(&form) {
                    forms.push(form);
                }
            }
        }
        Ok(Self {
            id,
            search: super::SearchKeys::read(category, &inner_key, row),
            inner_key,
            placement,
            forms,
            translation_key: optional("_TranslationKey"),
            english: get("Name").into(),
            editor_ids: (category == Category::Quests).then(|| get("EditorIDs").replace('~', ", ").trim().to_owned()),
            providers: providers(category, row),
            tags: get("Tags")
                .split('~')
                .filter(|s| !s.is_empty())
                .map(str::to_owned)
                .collect(),
            no_count: get("ExcludeFromTotal").trim() == "1",
            manual: category == Category::Quests && get("TrackingMode").trim().eq_ignore_ascii_case("manual"),
            count_units: category == Category::Collectibles && get("MatchMode").trim().eq_ignore_ascii_case("COUNT"),
            perk: (category == Category::Perks).then(|| format!("{}:{}", get("Plugin"), get("LocalID"))),
        })
    }
}

pub struct Catalog {
    pub(super) records: Vec<Record>,
}

impl Catalog {
    /// use the same all-source tables as the page, before save-specific removals
    pub fn from_page_tables(tables: &Tables) -> Result<Self, String> {
        let mut records = Vec::new();
        for cat in Category::ORDER {
            let file = format!("{}_tracker.csv", cat.name());
            let bytes = tables.get(&file).ok_or_else(|| format!("table {file} missing"))?;
            let start = records.len();
            for row in dict_reader(&decode_utf8_sig(bytes, false)?) {
                records.push(Record::read(cat, &file, &row)?);
            }
            if cat == Category::Quests {
                // the page collects quests panel by panel before optional rows move
                records[start..].sort_by_key(|r| PANELS.iter().position(|(_, p)| *p == r.placement.panel));
            }
        }
        let mut seen = HashSet::new();
        for record in &records {
            if !seen.insert(&record.id) {
                return Err(format!("duplicate row {:?}", record.id));
            }
        }
        Ok(Self { records })
    }

    pub fn records(&self) -> &[Record] {
        &self.records
    }
}
