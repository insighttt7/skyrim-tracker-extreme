use super::storage::{CollRow, Items, Matches, StorageHit, item_result};
use crate::parse::model::{Progress, RowFact, Status};
use crate::pycsv::py_int10;

pub(in crate::parse) fn track_collectibles(rows: &[CollRow], hits: Matches) -> Result<Items, String> {
    let Matches { found, unknown } = hits;
    let mut out = Vec::with_capacity(rows.len());
    for row in rows {
        let per_base: Vec<&[StorageHit]> = row
            .bases
            .iter()
            .map(|(p, l)| found.get(p, *l).map(|v| v.as_slice()).unwrap_or(&[]))
            .collect();
        let mode = row.row.req("MatchMode")?.trim().to_uppercase();
        let required = py_int10(row.row.req("RequiredCount")?)?;
        let (ok, progress) = if mode == "ALL" {
            let have = per_base.iter().filter(|v| !v.is_empty()).count();
            (
                have == row.bases.len(),
                Some(Progress {
                    have: have as i64,
                    required: row.bases.len() as i64,
                }),
            )
        } else if mode == "COUNT" {
            let have: i64 = per_base.iter().flat_map(|v| v.iter()).map(|hit| hit.count).sum();
            (
                have >= required,
                Some(Progress {
                    have: have.min(required),
                    required,
                }),
            )
        } else {
            (per_base.iter().any(|v| !v.is_empty()), None)
        };
        let status = if ok {
            Status::Obtained
        } else if unknown {
            Status::Unknown
        } else {
            Status::Incomplete
        };
        let mut f = RowFact::new(&row.key, status);
        f.progress = progress;
        out.push(f);
    }

    Ok(item_result(out, rows, &found))
}
