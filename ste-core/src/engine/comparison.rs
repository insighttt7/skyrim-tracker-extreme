use super::{Availability, Category, Report, RowId, RowProgress, Snapshot};
use crate::model::Status;
use std::collections::HashMap;

pub struct Baseline {
    name: String,
    number: u32,
    states: HashMap<RowId, i64>,
}

pub struct Changes<'a> {
    pub from: u32,
    pub items: Vec<(Category, &'a str, &'static str)>,
}

fn state(row: &RowProgress<'_>) -> Option<i64> {
    if row.record.manual
        || (row.raw == Status::Unknown
            && !matches!(
                row.effect.map(|e| e.status),
                Some(Availability::Done | Availability::Failed)
            ))
    {
        return None;
    }
    let done = i64::from(row.done);
    Some(match row.record.id.category {
        Category::Ingredients => i64::from(row.mask.unwrap_or_default()),
        Category::Collectibles => 1000 * done + row.progress.map_or(0, |p| p.have),
        Category::Quests if row.failed => -1,
        _ => done,
    })
}

impl Baseline {
    pub fn new(snapshot: &Snapshot, report: &Report<'_>) -> Self {
        let header = &snapshot.facts().header;
        Self {
            name: header.name.clone(),
            number: header.save_number,
            states: report
                .rows
                .iter()
                .filter_map(|row| Some((row.record.id.clone(), state(row)?)))
                .collect(),
        }
    }

    pub fn compare<'a>(&self, after: &Self, report: &Report<'a>) -> Option<Changes<'a>> {
        if self.name != after.name || self.number == after.number {
            return None;
        }
        let mut items = Vec::new();
        for row in &report.rows {
            let id = &row.record.id;
            let (Some(&a), Some(&b)) = (self.states.get(id), after.states.get(id)) else {
                continue;
            };
            if a == b {
                continue;
            }
            let kind = match id.category {
                Category::Quests if b == -1 => "failed",
                Category::Quests if b == 0 => "not",
                Category::Ingredients if a & !b != 0 => "not",
                _ if b > a => "done",
                _ => "not",
            };
            items.push((id.category, row.record.inner_key.as_str(), kind));
        }
        items.sort_by_key(|item| match item.2 {
            "failed" => 0,
            "done" => 1,
            _ => 2,
        });
        Some(Changes {
            from: self.number,
            items,
        })
    }
}
