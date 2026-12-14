use super::storage::{CollRow, Items, Matches, found_nonempty, item_result};
use crate::parse::types::fin;

pub(in crate::parse) fn track_books(rows: &[CollRow], hits: Matches) -> Items {
    let Matches { found, unknown } = hits;
    let mut out = Vec::with_capacity(rows.len());
    for row in rows {
        let any = row.bases.iter().any(|(p, l)| found_nonempty(&found, p, *l));
        let status = if any {
            "OBTAINED"
        } else if unknown {
            "UNKNOWN"
        } else {
            "NOT OBTAINED"
        };
        out.push(fin(&row.key, status));
    }
    item_result(out, rows, &found)
}
