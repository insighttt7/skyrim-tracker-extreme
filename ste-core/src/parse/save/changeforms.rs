use crate::inflate::zlib_decompress;
use crate::parse::save::plugins::{Kind, Plugins};
use crate::reader::{Eof, Reader};

const QUST_TYPE_CODE: u8 = 8;
const REFR_TYPE_CODE: u8 = 0;
const ACHR_TYPE_CODE: u8 = 1;
const NPC_TYPE_CODE: u8 = 9;
const WOOP_TYPE_CODE: u8 = 34;
const ENCH_TYPE_CODE: u8 = 48;
const INGR_TYPE_CODE: u8 = 16;

const PLAYER_LOCAL_ID: i64 = 0x14;
const PLAYER_BASE_LOCAL_ID: i64 = 0x07;

pub(in crate::parse) struct ChangeForm<'a> {
    pub(in crate::parse) refid: u32,
    pub(in crate::parse) change_flags: u32,
    pub(in crate::parse) length2: u32,
    pub(in crate::parse) data: &'a [u8],
}

impl ChangeForm<'_> {
    /// change form data, unpacked if compressed
    pub(in crate::parse) fn payload(&self) -> Result<std::borrow::Cow<'_, [u8]>, String> {
        if self.length2 > 0 {
            zlib_decompress(self.data, self.length2 as usize).map(std::borrow::Cow::Owned).map_err(|e| e.0.to_string())
        } else {
            Ok(std::borrow::Cow::Borrowed(self.data))
        }
    }
}

pub(in crate::parse) struct ChangeForms<'a> {
    pub(in crate::parse) quest_forms: Vec<ChangeForm<'a>>,
    pub(in crate::parse) location_forms: Vec<ChangeForm<'a>>,
    pub(in crate::parse) shout_forms: Vec<ChangeForm<'a>>,
    pub(in crate::parse) ench_forms: Vec<ChangeForm<'a>>,
    pub(in crate::parse) ingr_forms: Vec<ChangeForm<'a>>,
    pub(in crate::parse) achr_forms: Vec<ChangeForm<'a>>,
    pub(in crate::parse) achr_player: Option<(usize, Kind)>,
    pub(in crate::parse) npc_player: Option<ChangeForm<'a>>,
}

pub(in crate::parse) fn read_forms<'a>(
    b: &mut Reader<'a>,
    changeform_count: u32,
    pl: &Plugins,
) -> Result<ChangeForms<'a>, String> {
    let mut quest_forms = Vec::new();
    let mut location_forms = Vec::new();
    let mut shout_forms = Vec::new();
    let mut ench_forms = Vec::new();
    let mut ingr_forms = Vec::new();
    let mut achr_forms: Vec<ChangeForm> = Vec::new();
    let mut achr_player: Option<(usize, Kind)> = None; // index into achr_forms
    let mut npc_player: Option<ChangeForm> = None;

    for index in 0..changeform_count {
        let rec = (|| -> Result<(ChangeForm, u8), Eof> {
            let refid = b.refid_raw()?;
            let change_flags = b.u32()?;
            let typefield = b.u8()?;
            let _version = b.i8()?;
            let type_code = typefield & 0x3F;
            let (length1, length2) = match typefield >> 6 {
                0 => (b.u8()? as u32, b.u8()? as u32),
                1 => (b.u16()? as u32, b.u16()? as u32),
                _ => (b.u32()?, b.u32()?),
            };
            let data = b.read(length1 as usize)?;
            Ok((ChangeForm { refid, change_flags, length2, data }, type_code))
        })();
        let (cf, type_code) = match rec {
            Ok(x) => x,
            Err(e) => return Err(format!("Change form {index} of {changeform_count} is truncated: {}", e.0)),
        };
        match type_code {
            QUST_TYPE_CODE => quest_forms.push(cf),
            REFR_TYPE_CODE => location_forms.push(cf),
            WOOP_TYPE_CODE => shout_forms.push(cf),
            INGR_TYPE_CODE => ingr_forms.push(cf),
            ENCH_TYPE_CODE => ench_forms.push(cf),
            ACHR_TYPE_CODE => {
                let (p, l, k) = pl.resolve(cf.refid);
                if p.is_some() && l == PLAYER_LOCAL_ID && !pl.full.is_empty() && p == Some(pl.full[0].as_str()) {
                    achr_player = Some((achr_forms.len(), k));
                }
                achr_forms.push(cf);
            }
            NPC_TYPE_CODE => {
                let (p, l, _) = pl.resolve(cf.refid);
                if p.is_some() && l == PLAYER_BASE_LOCAL_ID && !pl.full.is_empty() && p == Some(pl.full[0].as_str()) {
                    npc_player = Some(cf);
                }
            }
            _ => {}
        }
    }

    Ok(ChangeForms {
        quest_forms,
        location_forms,
        shout_forms,
        ench_forms,
        ingr_forms,
        achr_forms,
        achr_player,
        npc_player,
    })
}
