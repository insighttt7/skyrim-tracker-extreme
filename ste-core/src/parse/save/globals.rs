use crate::reader::Reader;

pub(in crate::parse) fn read_calendar(
    body: &[u8],
    table1_offset: u32,
    table1_count: u32,
    starting_offset: usize,
) -> Option<[f64; 5]> {
    let start = (table1_offset as i64) - starting_offset as i64;
    if start < 0 {
        return None;
    }
    let mut t = Reader::new(body);
    t.pos = start as usize;
    let mut block = None;
    for _ in 0..table1_count {
        let gtype = t.u32().ok()?;
        let glen = t.u32().ok()? as usize;
        if gtype == 3 {
            let a = t.pos.min(body.len());
            let b = t.pos.saturating_add(glen).min(body.len());
            block = Some(&body[a..b]);
            break;
        }
        t.pos = t.pos.saturating_add(glen);
    }
    let block = block?;
    let mut r = Reader::new(block);
    let count = r.vsval().ok()?;
    let mut found: [Option<f32>; 5] = [None; 5];
    for _ in 0..count {
        let raw = r.refid_raw().ok()?;
        let value = r.f32().ok()?;
        if raw >> 22 == 1 {
            let v = raw & 0x3F_FFFF;
            if (0x35..=0x39).contains(&v) {
                found[(v - 0x35) as usize] = Some(value);
            }
        }
    }
    if r.pos != block.len() {
        return None;
    }
    let mut out = [0f64; 5];
    for i in 0..5 {
        out[i] = found[i]? as f64;
    }
    Some(out)
}

/// one block of a global data table
pub(in crate::parse) fn global_block(
    body: &[u8],
    offset: u32,
    count: u32,
    starting_offset: usize,
    wanted: u32,
) -> Option<&[u8]> {
    let start = (offset as i64) - starting_offset as i64;
    if start < 0 {
        return None;
    }
    let mut t = Reader::new(body);
    t.pos = start as usize;
    for _ in 0..count {
        let gtype = t.u32().ok()?;
        let glen = t.u32().ok()? as usize;
        if gtype == wanted {
            return body.get(t.pos..t.pos.checked_add(glen)?);
        }
        t.pos = t.pos.checked_add(glen)?;
    }
    None
}
