use crate::parse::tables::{inner_key, read_table};
use crate::parse::trackers::TrackerContext;
use crate::parse::types::{Final, PKMap, fin};
use crate::pycsv::{LIST_SEPARATOR, py_int16};

const INGR_OBSERVED_FLAGS: u32 = 0x8000_0000;

pub(in crate::parse) struct Ingredients {
    pub(in crate::parse) rows: Vec<Final>,
    pub(in crate::parse) masks: PKMap<Option<u32>>,
}

pub(in crate::parse) fn track_ingredients(ctx: &TrackerContext) -> Result<Ingredients, String> {
    let pl = ctx.pl;
    let ingr_rows = read_table(ctx.tables, "ingredients_tracker.csv", false)?;
    let mut masks: PKMap<Option<u32>> = PKMap::new();
    for cf in &ctx.forms.ingr_forms {
        if pl.resolve(cf.refid).0.is_none() {
            continue;
        }
        let (p, l, _) = pl.resolve_lc(cf.refid);
        let mut mask = None;
        if let Ok(payload) = cf.payload()
            && cf.change_flags == INGR_OBSERVED_FLAGS && payload.len() == 4
        {
            let v = u32::from_le_bytes([payload[0], payload[1], payload[2], payload[3]]);
            if v <= 0x0F {
                mask = Some(v);
            }
        }
        masks.insert(p, l, mask);
    }

    let mut out = Vec::new();
    for row in &ingr_rows {
        let p = row.req("Plugin")?.trim().to_lowercase();
        let l = py_int16(row.req("LocalID")?.trim())?;
        let mut candidates = vec![(p, l)];
        for candidate in
            row.get("AltCandidates").unwrap_or("").split(LIST_SEPARATOR).map(str::trim).filter(|s| !s.is_empty())
        {
            let (plugin, rest) = candidate.split_once(':').ok_or("invalid ingredient AltCandidates")?;
            let local = py_int16(rest.split('=').next().unwrap_or("").trim())?;
            candidates.push((plugin.trim().to_lowercase(), local));
        }
        // best single variant, ties keep the earlier record
        let mut known = 0u32;
        let mut unknown = false;
        for (plugin, local) in candidates {
            match masks.get(&plugin, local) {
                Some(Some(bits)) => {
                    if bits.count_ones() > known.count_ones() {
                        known = *bits;
                    }
                }
                Some(None) => unknown = true,
                None => {}
            }
        }
        let mask = if unknown && known != 15 { None } else { Some(known) };
        let (status, known) = match mask {
            None => ("UNKNOWN", "????".to_string()),
            Some(m) => {
                let bits: String = (0..4).map(|n| if m & (1 << n) != 0 { 'Y' } else { 'N' }).collect();
                let k = bits.matches('Y').count();
                (
                    if k == 4 {
                        "DISCOVERED"
                    } else if k > 0 {
                        "PARTIAL"
                    } else {
                        "NOT DISCOVERED"
                    },
                    bits,
                )
            }
        };
        let mut f = fin(&inner_key(row, row.req("EditorID")?), status);
        f.known = Some(known);
        out.push(f);
    }

    Ok(Ingredients { rows: out, masks })
}
