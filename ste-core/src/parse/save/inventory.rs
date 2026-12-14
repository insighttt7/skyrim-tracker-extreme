use crate::parse::save::extradata::{
    PErr, has_bit, initial_type, parse_extra_data_element, read_initial, read_vs_count_skip,
};
use crate::parse::save::plugins::Kind;
use crate::reader::Reader;

const ACHR_ACTOR_EXTRA_DATA_BITS: [u32; 10] = [6, 9, 11, 17, 18, 25, 26, 29, 30, 31];

fn decode_inventory(r: &mut Reader, keep: bool) -> Result<Vec<(u32, i32)>, PErr> {
    let mut stacks = Vec::new();
    let count = r.vsval()?;
    if count > 200_000 {
        return Err(PErr::Abort(format!("Invalid INVENTORY_COUNT={count}")));
    }
    for _ in 0..count {
        let item = r.refid_raw()?;
        let n = r.i32()?;
        if keep {
            stacks.push((item, n));
        }
        let lists = r.vsval()?;
        if lists > 4096 {
            return Err(PErr::Abort(format!("Invalid INVENTORY_EXTRA_LISTS={lists}")));
        }
        for _ in 0..lists {
            let inner = r.vsval()?;
            if inner > 4096 {
                return Err(PErr::Abort(format!("Invalid EXTRA_DATA_COUNT (inventory)={inner}")));
            }
            for _ in 0..inner {
                parse_extra_data_element(r)?;
            }
        }
    }
    Ok(stacks)
}

/// walks an actor up to the end of its inventory, returns the inventory
pub(in crate::parse) fn walk_achr(
    r: &mut Reader,
    cf: u32,
    kind: Kind,
    animation: bool,
) -> Result<Vec<(u32, i32)>, PErr> {
    read_initial(r, initial_type(cf, kind))?;
    if has_bit(cf, 2) {
        read_vs_count_skip(r, 1)?;
    }
    r.read(8)?;
    if has_bit(cf, 0) {
        r.read(4)?;
        r.read(2)?;
    }
    if has_bit(cf, 7) {
        r.refid_raw()?;
    }
    if has_bit(cf, 4) {
        r.f32()?;
    }
    if ACHR_ACTOR_EXTRA_DATA_BITS.iter().any(|&b| has_bit(cf, b)) {
        let count = r.vsval()?;
        if count > 4096 {
            return Err(PErr::Abort(format!("Invalid EXTRA_DATA_COUNT={count}")));
        }
        for _ in 0..count {
            parse_extra_data_element(r)?;
        }
    }
    let mut stacks = Vec::new();
    if has_bit(cf, 5) || has_bit(cf, 27) {
        stacks = decode_inventory(r, !animation)?;
    }
    if animation && has_bit(cf, 28) {
        read_vs_count_skip(r, 1)?;
    }
    Ok(stacks)
}

pub(in crate::parse) struct CollParsed {
    pub(in crate::parse) cell: Option<u32>,
    pub(in crate::parse) base: Option<u32>,
    pub(in crate::parse) form_flags: Option<u32>,
    pub(in crate::parse) extra_types: Vec<u8>,
    pub(in crate::parse) stacks: Vec<(u32, i32)>,
}

pub(in crate::parse) fn coll_parse_refr(
    payload: &[u8],
    cf: u32,
    kind: Kind,
    extra_bits: &[u32],
) -> Result<CollParsed, PErr> {
    let mut r = Reader::new(payload);
    let (cell, mut base) = read_initial(&mut r, initial_type(cf, kind))?;
    if has_bit(cf, 2) {
        read_vs_count_skip(&mut r, 1)?;
    }
    let mut form_flags = None;
    if has_bit(cf, 0) {
        form_flags = Some(r.u32()?);
        r.read(2)?;
    }
    if has_bit(cf, 7) {
        base = Some(r.refid_raw()?);
    }
    if has_bit(cf, 4) {
        r.f32()?;
    }
    let mut extra_types = Vec::new();
    if extra_bits.iter().any(|&b| has_bit(cf, b)) {
        let c = r.vsval()?;
        if c > 4096 {
            return Err(PErr::Abort(format!("EXTRA_DATA_COUNT={c}")));
        }
        for _ in 0..c {
            // past the end: treated as the end of the data
            let t = *payload.get(r.pos).ok_or_else(|| PErr::Eof("index out of range".into()))?;
            extra_types.push(t);
            parse_extra_data_element(&mut r)?;
        }
    }
    let mut stacks = Vec::new();
    if has_bit(cf, 5) || has_bit(cf, 27) {
        stacks = decode_inventory(&mut r, true)?;
    }
    Ok(CollParsed { cell, base, form_flags, extra_types, stacks })
}

pub(in crate::parse) fn coll_parse_achr_inventory(
    payload: &[u8],
    cf: u32,
    kind: Kind,
) -> Result<Vec<(u32, i32)>, PErr> {
    let mut r = Reader::new(payload);
    walk_achr(&mut r, cf, kind, false)
}
