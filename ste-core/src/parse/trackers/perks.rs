use crate::parse::model::{RowFact, Status};
use crate::parse::tables::{inner_key, read_table};
use crate::parse::trackers::TrackerContext;
use crate::parse::trackers::spells::Spells;
use crate::parse::types::PKSet;
use crate::pycsv::{Row, py_int16};
use std::collections::HashSet;

const PERK_BLOCK_MIN_A: u32 = 10;
const PERK_BLOCK_MAX_A: u32 = 4096;

fn vsval_at(d: &[u8], p: usize) -> Option<(u32, usize)> {
    if p >= d.len() {
        return None;
    }
    let b0 = d[p] as u32;
    let size = b0 & 3;
    let need = if size == 0 {
        1
    } else if size == 1 {
        2
    } else {
        3
    };
    if p + need > d.len() {
        return None;
    }
    let raw = match size {
        0 => b0,
        1 => b0 | (d[p + 1] as u32) << 8,
        _ => b0 | (d[p + 1] as u32) << 8 | (d[p + 2] as u32) << 16,
    };
    Some((raw >> 2, p + need))
}

fn refid_ok(raw: u32) -> bool {
    (raw & 0x3F_FFFF) != 0 && ((raw >> 22) & 3) != 3
}

fn rid(d: &[u8], p: usize) -> u32 {
    (d[p] as u32) << 16 | (d[p + 1] as u32) << 8 | d[p + 2] as u32
}

fn read_perk_block(d: &[u8], at: usize) -> Option<Vec<u32>> {
    let (n, mut p) = vsval_at(d, at)?;
    if !(PERK_BLOCK_MIN_A..=PERK_BLOCK_MAX_A).contains(&n) || p + 4 * n as usize > d.len() {
        return None;
    }
    let mut a = Vec::with_capacity(n as usize);
    let mut seen = HashSet::with_capacity(n as usize);
    for _ in 0..n {
        let raw = rid(d, p);
        if !refid_ok(raw) || !seen.insert(raw) {
            return None;
        }
        a.push(raw);
        p += 4;
    }
    let (m, mut p) = vsval_at(d, p)?;
    if m < 1 || m > n || p + 3 * m as usize > d.len() {
        return None;
    }
    for _ in 0..m {
        if !seen.contains(&rid(d, p)) {
            return None;
        }
        p += 3;
    }
    let (k, mut p) = vsval_at(d, p)?;
    if k > n || p + 7 * k as usize > d.len() {
        return None;
    }
    for _ in 0..k {
        if !seen.contains(&rid(d, p)) {
            return None;
        }
        p += 7;
    }
    Some(a)
}

fn find_perk_block(payload: &[u8]) -> Vec<Vec<u32>> {
    (0..payload.len()).filter_map(|i| read_perk_block(payload, i)).collect()
}

pub(in crate::parse) struct Perks {
    pub(in crate::parse) rows: Vec<RowFact>,
    pub(in crate::parse) perks_rows: Vec<Row>,
    pub(in crate::parse) perk_keys: Option<PKSet>,
}

pub(in crate::parse) fn track_perks(ctx: &TrackerContext, spells: &Spells) -> Result<Perks, String> {
    let pl = ctx.pl;
    let perks_rows = read_table(ctx.tables, "perks_tracker.csv", false)?;
    let mut perk_keys: Option<PKSet> = None;
    if let Some((idx, _)) = ctx.forms.achr_player
        && let Ok(payload) = ctx.forms.achr_forms[idx].payload()
    {
        let hits = find_perk_block(&payload);
        if hits.len() == 1 {
            let mut set = PKSet::new();
            for raw in &hits[0] {
                if pl.resolve(*raw).0.is_none() {
                    continue;
                }
                let (p, l, _) = pl.resolve_lc(*raw);
                set.add(p, l);
            }
            perk_keys = Some(set);
        }
    }

    let mut out = Vec::new();
    for row in &perks_rows {
        let p = row.req("Plugin")?.trim().to_lowercase();
        let l = py_int16(row.req("LocalID")?.trim())?;
        let signature = row.req("Signature")?.trim();
        if !matches!(signature, "PERK" | "SPEL") {
            return Err(format!("invalid perk Signature {signature}"));
        }
        let status = if signature == "SPEL" {
            if !spells.spells_list_ok {
                Status::Unknown
            } else if spells.learned.contains(&p, l) {
                Status::Obtained
            } else {
                Status::Incomplete
            }
        } else {
            match &perk_keys {
                None => Status::Unknown,
                Some(s) if s.contains(&p, l) => Status::Obtained,
                Some(_) => Status::Incomplete,
            }
        };
        out.push(RowFact::new(&inner_key(row, row.req("EditorID")?), status));
    }

    Ok(Perks { rows: out, perks_rows, perk_keys })
}
