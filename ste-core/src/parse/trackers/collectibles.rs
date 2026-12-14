use super::storage::{CollRow, Items, Matches, StorageHit, item_result};
use crate::parse::types::fin;
use crate::pycsv::py_int10;

pub(in crate::parse) fn track_collectibles(rows: &[CollRow], hits: Matches) -> Result<Items, String> {
    let Matches { found, unknown } = hits;
    let mut out = Vec::with_capacity(rows.len());
    for row in rows {
        let per_base: Vec<&[StorageHit]> =
            row.bases.iter().map(|(p, l)| found.get(p, *l).map(|v| v.as_slice()).unwrap_or(&[])).collect();
        let mode = row.row.req("Mode")?.trim().to_uppercase();
        let required = py_int10(row.row.req("Required")?)?;
        let (ok, progress) = if mode == "ALL" {
            let have = per_base.iter().filter(|v| !v.is_empty()).count();
            (have == row.bases.len(), format!("{}/{}", have, row.bases.len()))
        } else if mode == "COUNT" {
            let have: i64 = per_base.iter().flat_map(|v| v.iter()).map(|hit| hit.count).sum();
            (have >= required, format!("{}/{}", have.min(required), required))
        } else {
            (per_base.iter().any(|v| !v.is_empty()), String::new())
        };
        let status = if ok {
            "OBTAINED"
        } else if unknown {
            "UNKNOWN"
        } else {
            "NOT OBTAINED"
        };
        let mut f = fin(&row.key, status);
        f.progress = Some(progress);
        out.push(f);
    }

    Ok(item_result(out, rows, &found))
}
