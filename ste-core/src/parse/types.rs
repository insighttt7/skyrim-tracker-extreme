use std::collections::HashMap;

use super::STAGE_NAMES;

#[derive(Debug)]
pub struct ParseError {
    /// the stage that failed
    pub stage: usize,
    pub message: String,
    pub table_error: bool,
}

impl std::fmt::Display for ParseError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "stage {} ({}): {}", self.stage, STAGE_NAMES[self.stage.min(13)], self.message)
    }
}

/// file name -> contents
pub type Tables = HashMap<String, Vec<u8>>;

/// values by plugin and record
pub(super) struct PKMap<V> {
    pub(super) m: HashMap<String, HashMap<i64, V>>,
}

impl<V> PKMap<V> {
    pub(super) fn new() -> Self {
        PKMap { m: HashMap::new() }
    }
    pub(super) fn insert(&mut self, p: &str, l: i64, v: V) {
        self.m.entry(p.to_lowercase()).or_default().insert(l, v);
    }
    pub(super) fn get(&self, p: &str, l: i64) -> Option<&V> {
        self.get_lc(&p.to_lowercase(), l)
    }

    /// plugin names from resolve_lc are already normalized
    pub(super) fn get_lc(&self, p: &str, l: i64) -> Option<&V> {
        self.m.get(p)?.get(&l)
    }
    pub(super) fn get_mut(&mut self, p: &str, l: i64) -> Option<&mut V> {
        self.m.get_mut(&p.to_lowercase()).and_then(|x| x.get_mut(&l))
    }
    pub(super) fn contains(&self, p: &str, l: i64) -> bool {
        self.get(p, l).is_some()
    }
}

pub(super) type PKSet = PKMap<()>;
impl PKSet {
    pub(super) fn add(&mut self, p: &str, l: i64) {
        self.insert(p, l, ());
    }
}

/// one tracker row with its result
pub(super) struct Final {
    pub(super) key: String,
    pub(super) status: &'static str,
    pub(super) known: Option<String>,    // ingredients
    pub(super) progress: Option<String>, // collectibles
}

pub(super) fn fin(key: &str, status: &'static str) -> Final {
    Final { key: key.to_string(), status, known: None, progress: None }
}

#[cfg(test)]
mod rule_anchor_tests {
    use super::*;

    #[test]
    fn rule_anchor_plugin_names_are_case_insensitive() {
        let mut map = PKMap::new();
        map.insert("Skyrim.esm", 1, true);
        map.insert("skyrim.esm", 2, false);
        assert_eq!(map.get("SKYRIM.ESM", 1), Some(&true));
        assert_eq!(map.get("skyrim.esm", 1), Some(&true));
        assert_eq!(map.get("Skyrim.esm", 2), Some(&false));
        assert_eq!(map.get("skyrim.esm", 3), None);
        assert_eq!(map.get_mut("SKYRIM.ESM", 2), Some(&mut false));
    }
}
