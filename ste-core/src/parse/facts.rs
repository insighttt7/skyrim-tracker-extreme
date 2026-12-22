use super::model::{RowFact, Status};
use super::save::plugins::Plugins;
use super::trackers::TrackerResults;
use crate::parse::trackers::locations::LocStatus;
use crate::parse::trackers::storage::found_nonempty;
use crate::pycsv::py_int16;
use crate::rules::{Fact, Rule};

pub(super) fn rule_facts(pl: &Plugins, results: &TrackerResults, rules: Vec<Rule>) -> Vec<(Rule, Fact)> {
    let tracked_progress = |rule: &Rule, finals: &[RowFact]| -> Option<Option<bool>> {
        if rule.source_key.is_empty() {
            return None;
        }
        let owned = format!("{}:{}", rule.addon, rule.source_key);
        let suffix = format!(":{}", rule.source_key);
        let f = finals
            .iter()
            .find(|f| !rule.addon.is_empty() && f.key.eq_ignore_ascii_case(&owned))
            .or_else(|| finals.iter().find(|f| f.key.eq_ignore_ascii_case(&rule.source_key)))
            .or_else(|| {
                finals
                    .iter()
                    .find(|f| f.key.to_ascii_lowercase().ends_with(&suffix.to_ascii_lowercase()))
            })?;
        Some(match f.status {
            Status::Obtained | Status::Effects(15) => Some(true),
            Status::Unknown => None,
            _ => Some(false),
        })
    };
    let resolve = |rule: &Rule| {
        let p = rule.plugin.to_lowercase();
        let id = rule.local;
        if !pl.full_lc.contains(&p) && !pl.lite_lc.contains(&p) {
            return Fact::unknown();
        }
        if rule.source_type == "QUST" {
            return match results.quests.qstat.get(&p, id) {
                Some(s) => {
                    let done = if s.bit6 == Some(true) { Some(false) } else { s.bit1 };
                    Fact {
                        done,
                        failed: s.bit6,
                        stage: s.max_reached.map(i64::from),
                    }
                }
                None if results.quests.quest_unknown.get(&p, id).is_some() => Fact::unknown(),
                None => Fact {
                    done: Some(false),
                    failed: Some(false),
                    stage: None,
                },
            };
        }
        let done = match rule.source_type.as_str() {
            "LCTN" => match results.locations.per_marker.get(&p, id) {
                Some(LocStatus::Discovered) => Some(true),
                Some(LocStatus::NotDiscovered) => Some(false),
                Some(LocStatus::Unknown) => None,
                _ => results.locations.can_travel_to.get(&p, id).copied(),
            },
            "SPEL" => {
                if results.spells.learned.contains(&p, id) {
                    Some(true)
                } else if results.spells.spells_list_ok {
                    Some(false)
                } else {
                    None
                }
            }
            "WOOP" => Some(results.shouts.keys.contains(&p, id)),
            "ENCH" => Some(results.enchanting.keys.contains(&p, id)),
            "INGR" => tracked_progress(rule, &results.ingredients.rows).unwrap_or_else(|| {
                results
                    .ingredients
                    .masks
                    .get(&p, id)
                    .copied()
                    .unwrap_or(Some(0))
                    .map(|m| m == 15)
            }),
            "PERK" => {
                let spell_perk = results.perks.perks_rows.iter().any(|r| {
                    r.get("Plugin").is_some_and(|s| s.eq_ignore_ascii_case(&p))
                        && r.get("LocalID").and_then(|s| py_int16(s).ok()) == Some(id)
                        && r.get("Signature") == Some("SPEL")
                });
                if spell_perk {
                    if results.spells.learned.contains(&p, id) {
                        Some(true)
                    } else if results.spells.spells_list_ok {
                        Some(false)
                    } else {
                        None
                    }
                } else {
                    results.perks.perk_keys.as_ref().map(|s| s.contains(&p, id))
                }
            }
            "BOOK" | "COLL" => {
                let tracked = if rule.source_type == "BOOK" {
                    tracked_progress(rule, &results.books.rows)
                } else {
                    tracked_progress(rule, &results.collectibles.rows)
                };
                tracked.unwrap_or_else(|| {
                    if found_nonempty(&results.anchors.found, &p, id) {
                        Some(true)
                    } else if results.anchors.unknown {
                        None
                    } else {
                        Some(false)
                    }
                })
            }
            _ => None,
        };
        Fact::from_done(done)
    };
    rules
        .into_iter()
        .map(|rule| {
            let fact = resolve(&rule);
            (rule, fact)
        })
        .collect()
}
