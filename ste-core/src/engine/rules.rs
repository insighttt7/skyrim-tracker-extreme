use super::Snapshot;
use crate::rules::{Fact, Rule, category};
use std::collections::{BTreeSet, HashMap};

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Availability {
    Normal,
    Alternative,
    Done,
    Failed,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Count {
    Keep,
    Include,
    Exclude,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Effect {
    pub status: Availability,
    pub count: Count,
}

fn matches(rule: &Rule, fact: Fact) -> bool {
    match rule.condition.as_str() {
        "done" => fact.done == Some(true),
        "not_done" => fact.done == Some(false),
        "failed" => fact.failed == Some(true),
        "stage" => fact.stage.is_some() && fact.stage == rule.stage,
        _ => false,
    }
}

#[derive(Default)]
struct Offers<'a> {
    statuses: BTreeSet<&'a str>,
    counts: BTreeSet<&'a str>,
    ids: BTreeSet<String>,
}

impl Offers<'_> {
    fn resolve(&self) -> Option<Effect> {
        let s = &self.statuses;
        if (s.contains("normal") && s.contains("alternative"))
            || (s.contains("done") && s.contains("failed"))
            || self.counts.len() > 1
        {
            return None;
        }
        let status = if s.contains("alternative") {
            Availability::Alternative
        } else if s.contains("failed") {
            Availability::Failed
        } else if s.contains("done") {
            Availability::Done
        } else {
            Availability::Normal
        };
        let count = match self.counts.first().copied() {
            Some("include") => Count::Include,
            Some("exclude") => Count::Exclude,
            _ => Count::Keep,
        };
        Some(Effect { status, count })
    }
}

pub(super) fn evaluate(snapshot: &Snapshot) -> (Vec<Option<Effect>>, Vec<String>) {
    let mut exact = HashMap::new();
    let mut owned = HashMap::new();
    let mut raw = HashMap::new();
    for (i, e) in snapshot.entries().enumerate().filter(|(_, e)| e.visible) {
        let r = e.record;
        let cat = r.id.category.name();
        let key = r.id.key.trim().to_lowercase();
        exact.entry((cat, r.inner_key.trim().to_lowercase())).or_insert(i);
        if let Some(owner) = r.id.addon.as_deref() {
            owned.entry((cat, owner, key.clone())).or_insert(i);
        }
        raw.entry((cat, key)).or_insert(i);
    }
    let mut pending = HashMap::new();
    let mut order = Vec::new();
    // merged rules already exclude disabled, removed and superseded sources
    for (rule, fact) in &snapshot.facts.rules {
        if !matches(rule, *fact) {
            continue;
        }
        let Some(cat) = category(&rule.target_type) else {
            continue;
        };
        let id = if rule.addon.is_empty() {
            rule.id.clone()
        } else {
            format!("{}:{}", rule.addon, rule.id)
        };
        for target in &rule.targets {
            let key = target.trim().to_lowercase();
            let Some(&i) = exact
                .get(&(cat, key.clone()))
                .or_else(|| owned.get(&(cat, rule.addon.as_str(), key.clone())))
                .or_else(|| raw.get(&(cat, key)))
            else {
                continue;
            };
            let offers = pending.entry(i).or_insert_with(|| {
                order.push(i);
                Offers::default()
            });
            offers.statuses.insert(rule.status.as_str());
            if rule.count != "keep" {
                offers.counts.insert(rule.count.as_str());
            }
            offers.ids.insert(id.clone());
        }
    }
    let mut effects = vec![None; snapshot.bindings.len()];
    let mut errors = Vec::new();
    for i in order {
        let offers = &pending[&i];
        effects[i] = offers.resolve();
        if effects[i].is_none() {
            let row = &snapshot.catalog.records[i];
            let ids = offers.ids.iter().map(String::as_str).collect::<Vec<_>>().join(", ");
            errors.push(format!(
                "Conflicting rules for {}:{}: {ids}",
                row.id.category.name(),
                row.inner_key
            ));
        }
    }
    (effects, errors)
}
