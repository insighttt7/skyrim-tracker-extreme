use crate::parse::save::plugins::Kind;
use crate::reader::{Eof, Reader};

// errors used while walking a change form (the text is for debugging)
#[allow(dead_code)]
pub(in crate::parse) enum PErr {
    Abort(String),
    Eof(String),
}

impl From<Eof> for PErr {
    fn from(e: Eof) -> Self {
        PErr::Eof(e.0)
    }
}

pub(in crate::parse) fn has_bit(flags: u32, n: u32) -> bool {
    (flags >> n) & 1 == 1
}

pub(in crate::parse) fn read_vs_count_skip(r: &mut Reader, size: usize) -> Result<(), PErr> {
    let count = r.vsval()? as usize;
    r.read(size * count)?;
    Ok(())
}

pub(in crate::parse) fn parse_extra_data_element(r: &mut Reader) -> Result<(u8, Option<u8>), PErr> {
    let type_code = r.u8()?;
    let mut map_marker = None;
    match type_code {
        0 => {}
        4 => {
            parse_extra_data_element(r)?;
        }
        8 => {
            parse_extra_data_element(r)?;
            parse_extra_data_element(r)?;
        }
        12 => {
            parse_extra_data_element(r)?;
            parse_extra_data_element(r)?;
            parse_extra_data_element(r)?;
        }
        22 | 23 => {}
        24 => {
            r.refid_raw()?;
            r.read(12)?;
            r.f32()?;
        }
        25 => {
            r.refid_raw()?;
            r.refid_raw()?;
            r.u32()?;
            r.read(3)?;
        }
        26 => {
            if r.refid_raw()? == 0 {
                return Err(PErr::Abort("TrespassPackage(26) incomplete (ref=0)".into()));
            }
        }
        27 => read_vs_count_skip(r, 4)?,
        28 => {
            r.refid_raw()?;
        }
        29 => {}
        30 => {
            r.u32()?;
        }
        31 => {
            r.u8()?;
        }
        32 => {}
        33..=35 => {
            r.refid_raw()?;
        }
        36 => {
            r.u16()?;
        }
        37 => {
            r.f32()?;
        }
        39 => {
            r.u32()?;
        }
        40 => {
            r.f32()?;
        }
        42 => {
            r.read(2)?;
            r.refid_raw()?;
            r.u32()?;
            r.u32()?;
        }
        43 => {
            r.read(12)?;
            r.read(12)?;
            r.u8()?;
            r.refid_raw()?;
        }
        44 => map_marker = Some(r.u8()?),
        45 => return Err(PErr::Abort("LeveledCreature(45): ChangeFormNPC.java structure not confirmed".into())),
        46 => {
            r.u32()?;
            r.u8()?;
        }
        47 => {
            r.f32()?;
        }
        49 => {
            r.u32()?;
            r.refid_raw()?;
            r.u32()?;
            r.u32()?;
            r.refid_raw()?;
            r.f32()?;
            r.refid_raw()?;
            r.refid_raw()?;
        }
        50 => {
            r.refid_raw()?;
            let count = r.vsval()?;
            for _ in 0..count {
                r.refid_raw()?;
                r.u8()?;
                r.vsval()?;
                read_vs_count_skip(r, 1)?;
            }
        }
        52 => read_vs_count_skip(r, 8)?,
        53 => {}
        56 => {
            r.refid_raw()?;
        }
        61 => {}
        62 => {
            r.refid_raw()?;
            r.u32()?;
        }
        68 => read_vs_count_skip(r, 4)?,
        69 | 72 => {
            r.refid_raw()?;
        }
        73 => {
            r.u8()?;
        }
        76 => {
            r.wstring_raw()?;
            r.read(5)?;
            for _ in 0..4 {
                r.refid_raw()?;
            }
        }
        77 => {
            r.u8()?;
        }
        79 => {
            r.read(2)?;
        }
        83 => {
            r.u32()?;
        }
        84 => {
            r.u8()?;
        }
        85 => {
            r.f32()?;
        }
        88 => {
            r.refid_raw()?;
            r.u32()?;
        }
        89 => {
            r.f32()?;
        }
        91 => {
            let count = r.vsval()?;
            for _ in 0..count {
                r.refid_raw()?;
                r.u8()?;
            }
            r.refid_raw()?;
            r.u8()?;
        }
        92 => {
            r.u16()?;
            r.u32()?;
            r.u32()?;
            r.u8()?;
            r.refid_raw()?;
            let count = r.vsval()?;
            for _ in 0..count {
                r.read(4)?;
                let inner = r.vsval()?;
                for _ in 0..inner {
                    r.refid_raw()?;
                }
            }
        }
        93 => {
            r.u32()?;
        }
        101 => {
            r.refid_raw()?;
        }
        102 => {
            r.refid_raw()?;
            r.refid_raw()?;
        }
        104 => {
            r.refid_raw()?;
        }
        106 => {
            r.refid_raw()?;
            r.u32()?;
        }
        111 => {
            let count = r.vsval()?;
            for _ in 0..count {
                r.refid_raw()?;
                r.u32()?;
                r.u32()?;
            }
        }
        112 => {
            r.refid_raw()?;
        }
        113 => {
            r.refid_raw()?;
            r.u8()?;
            r.u32()?;
            r.refid_raw()?;
            r.wstring_raw()?;
            r.wstring_raw()?;
            r.u32()?;
            r.u32()?;
            r.u8()?;
            r.refid_raw()?;
            r.refid_raw()?;
            r.refid_raw()?;
            r.u8()?;
        }
        120 => {
            let count = r.vsval()?;
            for _ in 0..count {
                r.refid_raw()?;
                r.u32()?;
                r.u8()?;
            }
        }
        133 => {
            r.refid_raw()?;
        }
        135 => {
            for _ in 0..4 {
                r.refid_raw()?;
            }
        }
        136 => {
            let count = r.vsval()?;
            for _ in 0..count {
                r.refid_raw()?;
                r.u32()?;
            }
        }
        140 => {
            let count = r.vsval()?;
            for _ in 0..count {
                r.refid_raw()?;
            }
        }
        142 | 146 => {
            r.refid_raw()?;
        }
        149 => {
            r.refid_raw()?;
            r.u32()?;
        }
        150 => {
            r.u8()?;
        }
        152 => {
            let count = r.vsval()?;
            for _ in 0..count {
                let rf = r.refid_raw()?;
                if rf != 0 {
                    let v = r.i16()?;
                    if v != -1 {
                        r.u32()?;
                        r.read(32)?;
                    }
                }
            }
            r.u16()?;
            r.u16()?;
        }
        153 => {
            let ref1 = r.refid_raw()?;
            let ref2 = r.refid_raw()?;
            let unk = r.i32()?;
            if ref1 == 0 && ref2 == 0 && unk == -2 {
                r.wstring_raw()?;
            }
        }
        155 => {
            r.refid_raw()?;
            r.u16()?;
        }
        156 => {
            r.u8()?;
        }
        157 => {
            r.refid_raw()?;
        }
        159 => {
            r.u32()?;
            r.u16()?;
        }
        160 => {
            r.u32()?;
        }
        161 => {
            r.read(4 * 18)?;
            r.read(4 * 4)?;
        }
        164 => {
            r.refid_raw()?;
        }
        169 => {
            r.u32()?;
            r.refid_raw()?;
            r.refid_raw()?;
            r.u8()?;
        }
        174 => {
            r.u32()?;
            r.refid_raw()?;
            r.wstring_raw()?;
            r.wstring_raw()?;
            r.read(12)?;
            r.read(12)?;
            r.u32()?;
            r.f32()?;
        }
        175 => {
            let count = r.u32()?;
            for _ in 0..count {
                r.refid_raw()?;
                r.u32()?;
            }
        }
        176 => {
            r.f32()?;
            r.f32()?;
        }
        t => {
            return Err(PErr::Abort(format!(
                "Unknown ExtraData type={t} (no such case in ChangeFormExtraDataData.java)"
            )));
        }
    }
    Ok((type_code, map_marker))
}

/// which start data a reference has (the order of checks matters)
pub(in crate::parse) fn initial_type(change_flags: u32, kind: Kind) -> u8 {
    if kind == Kind::Created {
        5
    } else if has_bit(change_flags, 25) || has_bit(change_flags, 3) {
        6
    } else if has_bit(change_flags, 2) || has_bit(change_flags, 1) {
        4
    } else {
        0
    }
}

/// reads the initial cell and base record
pub(in crate::parse) fn read_initial(r: &mut Reader, it: u8) -> Result<(Option<u32>, Option<u32>), Eof> {
    let (mut cell, mut base) = (None, None);
    match it {
        4 => {
            cell = Some(r.refid_raw()?);
            r.read(12)?;
            r.read(12)?;
        }
        5 => {
            cell = Some(r.refid_raw()?);
            r.read(12)?;
            r.read(12)?;
            r.read(1)?;
            base = Some(r.refid_raw()?);
        }
        6 => {
            cell = Some(r.refid_raw()?);
            r.read(12)?;
            r.read(12)?;
            r.refid_raw()?;
            r.read(2)?;
            r.read(2)?;
        }
        _ => {}
    }
    Ok((cell, base))
}
