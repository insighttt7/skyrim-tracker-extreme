pub(super) mod actor;
pub(super) mod changeforms;
pub(super) mod extradata;
pub(super) mod globals;
pub(super) mod header;
pub(super) mod inventory;
pub(super) mod plugins;

use crate::parse::save::globals::read_calendar;
use crate::parse::save::header::Header;
use crate::parse::save::plugins::Plugins;
use crate::reader::Reader;

pub(super) struct SaveData<'a> {
    pub(super) header: Header,
    pub(super) body: &'a [u8],
    pub(super) form_version: u8,
    pub(super) pl: Plugins,
    pub(super) calendar: Option<[f64; 5]>,
    pub(super) table1_offset: u32,
    pub(super) table1_count: u32,
    pub(super) table2_offset: u32,
    pub(super) table2_count: u32,
    pub(super) changeform_count: u32,
}

pub(super) fn read_layout<'a>(
    b: &mut Reader<'a>,
    header: Header,
    plugins: (u8, Vec<String>, Vec<String>),
) -> Result<SaveData<'a>, String> {
    let (form_version, full, lite) = plugins;
    let body = b.data;
    let starting_offset = header.starting_offset;
    let e = |x: crate::reader::Eof| x.0;
    let mut flt = [0u32; 10];
    for v in flt.iter_mut() {
        *v = b.u32().map_err(e)?;
    }
    b.read(15 * 4).map(|_| ()).map_err(e)?;
    let [
        formid_array_count_offset,
        _unknown_table3_offset,
        table1_offset,
        table2_offset,
        changeforms_offset,
        _table3_offset,
        table1_count,
        table2_count,
        _table3_count,
        changeform_count,
    ] = flt;

    let calendar = read_calendar(body, table1_offset, table1_count, starting_offset);

    let fpos = formid_array_count_offset as i64 - starting_offset as i64;
    if fpos < 0 {
        return Err(format!("FormID array offset {fpos} is before the file body"));
    }
    b.pos = fpos as usize;
    let formid_count = b.u32().map_err(e)?;
    if formid_count as usize > body.len().saturating_sub(b.pos) / 4 {
        return Err("FormID array count exceeds the remaining file body".into());
    }
    let mut form_ids = Vec::with_capacity(formid_count as usize);
    for _ in 0..formid_count {
        form_ids.push(b.u32().map_err(e)?);
    }
    let body_pos = changeforms_offset as i64 - starting_offset as i64;
    if !(0..=body.len() as i64).contains(&body_pos) {
        return Err(format!(
            "changeFormsOffset ({changeforms_offset}) - startingOffset ({starting_offset}) = {body_pos}, \
             which is outside the file body (0..{}).",
            body.len()
        ));
    }
    b.pos = body_pos as usize;

    let pl = Plugins {
        full_lc: full.iter().map(|s| s.to_lowercase()).collect(),
        lite_lc: lite.iter().map(|s| s.to_lowercase()).collect(),
        full,
        lite,
        form_ids,
    };

    Ok(SaveData {
        header,
        body,
        form_version,
        pl,
        calendar,
        table1_offset,
        table1_count,
        table2_offset,
        table2_count,
        changeform_count,
    })
}
