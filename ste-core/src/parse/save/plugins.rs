use crate::reader::{Eof, Reader};

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub(in crate::parse) enum Kind {
    Zero,
    FormIdx,
    FormIdxOutOfRange,
    Default,
    Created,
    Invalid,
}

pub(in crate::parse) struct Plugins {
    pub(in crate::parse) full: Vec<String>,
    pub(in crate::parse) lite: Vec<String>,
    pub(in crate::parse) full_lc: Vec<String>,
    pub(in crate::parse) lite_lc: Vec<String>,
    pub(in crate::parse) form_ids: Vec<u32>,
}

#[derive(Clone, Copy)]
enum P {
    None,
    Full(usize),
    Lite(usize),
    Created,
}

impl Plugins {
    fn get_plugin_for(&self, formid: u32) -> P {
        let index = ((formid >> 24) & 0xFF) as usize;
        let subindex = ((formid & 0xFF_FFFF) >> 12) as usize;
        if index < 0xFE && index < self.full.len() {
            P::Full(index)
        } else if index == 0xFE && subindex < self.lite.len() {
            P::Lite(subindex)
        } else {
            P::None
        }
    }

    fn resolve_p(&self, raw: u32) -> (P, i64, Kind) {
        let val_part = raw & 0x3F_FFFF;
        let type_idx = (raw >> 22) & 3;
        if val_part == 0 {
            return (P::None, 0, Kind::Zero);
        }
        match type_idx {
            0 => {
                let form_index = val_part as usize - 1;
                if form_index < self.form_ids.len() {
                    let formid = self.form_ids[form_index];
                    let p = self.get_plugin_for(formid);
                    let is_lite = matches!(p, P::Lite(_));
                    let local = formid & if is_lite { 0xFFF } else { 0xFF_FFFF };
                    (p, local as i64, Kind::FormIdx)
                } else {
                    (P::None, -1, Kind::FormIdxOutOfRange)
                }
            }
            1 => {
                let p = if self.full.is_empty() { P::None } else { P::Full(0) };
                (p, val_part as i64, Kind::Default)
            }
            2 => (P::Created, val_part as i64, Kind::Created),
            _ => (P::None, 0, Kind::Invalid),
        }
    }

    /// plugin and record a reference points to
    pub(in crate::parse) fn resolve(&self, raw: u32) -> (Option<&str>, i64, Kind) {
        let (p, l, k) = self.resolve_p(raw);
        let name = match p {
            P::None => None,
            P::Full(i) => Some(self.full[i].as_str()),
            P::Lite(i) => Some(self.lite[i].as_str()),
            P::Created => Some("(Created)"),
        };
        (name, l, k)
    }

    /// the same, plugin name in lower case
    pub(in crate::parse) fn resolve_lc(&self, raw: u32) -> (&str, i64, Kind) {
        let (p, l, k) = self.resolve_p(raw);
        let name = match p {
            P::None => "",
            P::Full(i) => self.full_lc[i].as_str(),
            P::Lite(i) => self.lite_lc[i].as_str(),
            P::Created => "(created)",
        };
        (name, l, k)
    }
}

pub(in crate::parse) fn read_plugins(
    b: &mut Reader,
    warn: &mut dyn FnMut(&str),
) -> Result<(u8, Vec<String>, Vec<String>), String> {
    let e = |x: Eof| x.0;
    let form_version = b.u8().map_err(e)?;
    let supports_esl = form_version >= 78;
    let declared = b.u32().map_err(e)? as usize;
    let start = b.pos;
    let number_of_full = b.u8().map_err(e)?;
    let mut full = Vec::new();
    for _ in 0..number_of_full {
        full.push(b.wstring().map_err(e)?);
    }
    let mut lite = Vec::new();
    if supports_esl {
        let n = b.u16().map_err(e)?;
        for _ in 0..n {
            lite.push(b.wstring().map_err(e)?);
        }
    }

    // keep the cursor after the parsed lists even when the size field is inconsistent
    let actual = b.pos - start;
    if declared != actual {
        warn(&format!("Plugin block size mismatch: declared {declared} bytes, read {actual} bytes. Continuing with the parsed lists."));
    }
    Ok((form_version, full, lite))
}
