use crate::inflate::zlib_decompress;
use crate::lz4::decompress_block;
use crate::reader::{Eof, Reader};

pub(in crate::parse) struct Header {
    pub(in crate::parse) starting_offset: usize,
    pub(in crate::parse) comp_type: u16,
    pub(in crate::parse) version: u32,
    pub(in crate::parse) save_number: u32,
    pub(in crate::parse) name: String,
    pub(in crate::parse) level: u32,
    pub(in crate::parse) location: String,
    pub(in crate::parse) game_date: String,
    pub(in crate::parse) race_eid: String,
    pub(in crate::parse) sex: u16,
    pub(in crate::parse) cur_xp: f32,
    pub(in crate::parse) needed_xp: f32,
}

pub(in crate::parse) fn parse_header(f: &mut Reader) -> Result<Header, String> {
    let e = |x: Eof| x.0;
    let magic = f.read(13).map_err(e)?;
    if magic != b"TESV_SAVEGAME" {
        return Err(format!(
            "Unexpected signature: {:?}. Is this really a Skyrim SE/AE save file?",
            String::from_utf8_lossy(magic)
        ));
    }
    let header_size = f.u32().map_err(e)? as usize;
    let header_start = f.pos;
    let version = f.u32().map_err(e)?;
    let save_number = f.u32().map_err(e)?;
    let name = f.wstring().map_err(e)?;
    let level = f.u32().map_err(e)?;
    let location = f.wstring().map_err(e)?;
    let game_date = f.wstring().map_err(e)?;
    let race_eid = f.wstring().map_err(e)?;
    let sex = f.u16().map_err(e)?;
    let cur_xp = f.f32().map_err(e)?;
    let needed_xp = f.f32().map_err(e)?;
    let _filetime = f.u64().map_err(e)?;
    let shot_w = f.u32().map_err(e)? as usize;
    let shot_h = f.u32().map_err(e)? as usize;
    let comp_type = f.u16().map_err(e)?;
    let consumed = f.pos - header_start;
    if consumed != header_size {
        return Err(format!(
            "Header size mismatch: HEADERSIZE={header_size}, actually read {consumed} bytes. \
             This may not be a regular SKYRIM_SE Steam save (VR/another platform?), where the \
             compression field is laid out differently."
        ));
    }
    let shot = 4usize.checked_mul(shot_w).and_then(|v| v.checked_mul(shot_h)).unwrap_or(usize::MAX);
    f.read(shot).map_err(e)?;
    Ok(Header {
        starting_offset: f.pos,
        comp_type,
        version,
        save_number,
        name,
        level,
        location,
        game_date,
        race_eid,
        sex,
        cur_xp,
        needed_xp,
    })
}

pub(in crate::parse) fn decompress_body(f: &mut Reader, comp_type: u16) -> Result<Vec<u8>, String> {
    if comp_type == 0 {
        return Ok(f.data[f.pos..].to_vec());
    }
    let e = |x: Eof| x.0;
    let uncompressed_len = f.u32().map_err(e)? as usize;
    let compressed_len = f.u32().map_err(e)? as usize;
    let comp = f.read(compressed_len).map_err(e)?;
    match comp_type {
        1 => zlib_decompress(comp, uncompressed_len).map_err(|x| format!("Error while decompressing data: {}", x.0)),
        2 => decompress_block(comp, uncompressed_len).map_err(|x| x.0),
        _ => Err(format!("Unknown compression type: {comp_type}")),
    }
}
