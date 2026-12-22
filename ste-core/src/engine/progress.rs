use super::{Availability, Category, Count, Effect, Record, Snapshot, rules};
use crate::model::{Progress, Status};
use std::collections::{HashMap, HashSet};

#[derive(Default, Debug, Copy, Clone, PartialEq, Eq)]
pub struct Total {
    pub done: i64,
    pub total: i64,
}

impl Total {
    fn add(&mut self, units: Self) {
        self.done += units.done;
        self.total += units.total;
    }
}

pub struct RowProgress<'a> {
    pub record: &'a Record,
    pub raw: Status,
    pub effect: Option<Effect>,
    pub marked: bool,
    pub done: bool,
    pub failed: bool,
    pub alternative: bool,
    pub counted: bool,
    pub counted_in_block: bool,
    pub mask: Option<u8>,
    pub progress: Option<Progress>,
    pub block: usize,
    pub sub_block: Option<usize>,
}

pub struct Report<'a> {
    pub rows: Vec<RowProgress<'a>>,
    pub totals: HashMap<Category, Total>,
    pub panels: HashMap<&'static str, Total>,
    pub blocks: Vec<Total>,
    pub errors: Vec<String>,
}

fn completed(status: Status) -> bool {
    matches!(
        status,
        Status::DoneFlag
            | Status::DoneOverride
            | Status::Learned
            | Status::Obtained
            | Status::Discovered
            | Status::Effects(15)
    )
}

fn alternative(record: &Record, effect: Option<Effect>) -> bool {
    effect.map_or_else(
        || record.tags.iter().any(|tag| tag == "Alternative"),
        |e| e.status == Availability::Alternative,
    )
}

// perk rows share the saved plugin and local id even when their editor ids differ
fn perks<'a>(snapshot: &'a Snapshot, effects: &[Option<Effect>]) -> HashSet<&'a str> {
    let mut learned = HashSet::new();
    for e in snapshot.entries() {
        if let Some(key) = e.record.perk.as_deref()
            && e.fact.is_some_and(|f| completed(f.status))
        {
            learned.insert(key);
        }
    }
    for (r, &effect) in snapshot.catalog.records.iter().zip(effects) {
        if let Some(key) = r.perk.as_deref() {
            if effect.is_some_and(|e| e.status == Availability::Done) {
                learned.insert(key);
            } else if alternative(r, effect) {
                learned.remove(key);
            }
        }
    }
    learned
}

impl Snapshot {
    pub fn progress(&self, marks: &HashSet<String>) -> Report<'_> {
        use Category::*;
        let (effects, errors) = rules::evaluate(self);
        let learned = perks(self, &effects);
        let mut totals: HashMap<_, _> = Category::ORDER.into_iter().map(|cat| (cat, Total::default())).collect();
        let mut panels = HashMap::<_, Total>::new();
        let mut blocks = Vec::new();
        let mut rows = Vec::new();
        let mut previous = None;
        let mut block = 0;
        let mut sub_block = None;
        let mut shouts = Vec::new();
        for (entry, effect) in self.entries().zip(effects) {
            let r = entry.record;
            let cat = r.id.category;
            let p = &r.placement;
            let group = (p.panel, &p.section, &p.block);
            // hidden rows still delimit consecutive blocks in the original page
            if previous.is_none_or(|(g, _)| g != group) {
                block = blocks.len();
                blocks.push(Total::default());
                if cat == Shouts {
                    shouts.push(block);
                }
            }
            if previous != Some((group, &p.sub_block)) {
                sub_block = if p.sub_block.is_empty() {
                    None
                } else {
                    blocks.push(Total::default());
                    Some(blocks.len() - 1)
                };
            }
            previous = Some((group, &p.sub_block));
            if !entry.visible {
                continue;
            }
            let fact = entry.fact.expect("visible rows have facts");
            let raw = fact.status;
            let alt = alternative(r, effect);
            let optional = r.tags.iter().any(|s| s == "Optional");
            let marked = r.manual && marks.contains(&r.inner_key);
            let forced = effect.map(|e| e.status);
            let failed = !alt
                && (forced == Some(Availability::Failed)
                    || (raw == Status::Failed && forced != Some(Availability::Done)));
            let done = if alt && cat != Spells || failed {
                false
            } else if forced == Some(Availability::Done) {
                true
            } else if r.manual {
                marked
            } else if let Some(key) = r.perk.as_deref() {
                learned.contains(key)
            } else {
                completed(raw)
            };
            let mask = (cat == Ingredients).then_some(match (alt, done, raw) {
                (true, _, _) => 0,
                (_, true, _) => 15,
                (_, _, Status::Effects(m)) => m,
                _ => 0,
            });
            let mut progress = fact.progress;
            if r.count_units
                && let Some(n) = &mut progress
            {
                if done {
                    n.have = n.required;
                } else if alt {
                    n.have = 0;
                }
            }
            let counted_in_block = if cat == Spells && alt && done {
                true
            } else {
                match effect.map(|e| e.count).unwrap_or(Count::Keep) {
                    Count::Include => true,
                    Count::Exclude => false,
                    Count::Keep => !optional || done,
                }
            };
            let counted = counted_in_block && !(cat == Quests && r.no_count);
            // the legacy ingredient counter reads the first chip, including optional
            let units = if r.count_units
                && let Some(n) = progress
            {
                Total {
                    done: n.have,
                    total: n.required,
                }
            } else {
                Total {
                    done: i64::from(done && !(cat == Ingredients && optional)),
                    total: 1,
                }
            };
            if counted_in_block {
                blocks[block].add(units);
                if let Some(sub) = sub_block {
                    blocks[sub].add(units);
                }
            }
            if counted && cat != Shouts {
                let show = match cat {
                    Perks => !alt && (!optional || done),
                    Collectibles => !alt,
                    _ => true,
                };
                if show {
                    totals.get_mut(&cat).unwrap().add(units);
                    panels.entry(p.panel).or_default().add(units);
                }
            }
            rows.push(RowProgress {
                record: r,
                raw,
                effect,
                marked,
                done,
                failed,
                alternative: alt,
                counted,
                counted_in_block,
                mask,
                progress,
                block,
                sub_block,
            });
        }
        for i in shouts {
            let n = blocks[i];
            if n.total > 0 {
                let unit = Total {
                    done: i64::from(n.done == n.total),
                    total: 1,
                };
                totals.get_mut(&Shouts).unwrap().add(unit);
                panels.entry("shouts").or_default().add(unit);
            }
        }
        Report {
            rows,
            totals,
            panels,
            blocks,
            errors,
        }
    }
}
