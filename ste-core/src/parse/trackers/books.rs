use crate::parse::model::{RowFact, Status};
use super::storage::{CollRow, Items, Matches, found_nonempty, item_result};

pub(in crate::parse) fn track_books(rows: &[CollRow], hits: Matches) -> Items {
    let Matches { found, unknown } = hits;
    let mut out = Vec::with_capacity(rows.len());
    for row in rows {
        let any = row.bases.iter().any(|(p, l)| found_nonempty(&found, p, *l));
        let status = if any {
            Status::Obtained
        } else if unknown {
            Status::Unknown
        } else {
            Status::Incomplete
        };
        out.push(RowFact::new(&row.key, status));
    }
    item_result(out, rows, &found)
}
