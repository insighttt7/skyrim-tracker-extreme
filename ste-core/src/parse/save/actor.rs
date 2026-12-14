use crate::parse::save::extradata::{PErr, has_bit};
use crate::parse::save::inventory::walk_achr;
use crate::parse::save::plugins::Kind;
use crate::reader::Reader;
use std::collections::HashSet;

const K_MIN_ACTOR_SPELLS: u32 = 32;
const K_MAX_ACTOR_SPELLS: u32 = 2048;

fn read_spell_array_raw(block: &[u8], at: usize) -> Option<Vec<u32>> {
    if block.len() - at < 4 {
        return None;
    }
    let count = u32::from_le_bytes([block[at], block[at + 1], block[at + 2], block[at + 3]]);
    if !(K_MIN_ACTOR_SPELLS..=K_MAX_ACTOR_SPELLS).contains(&count) {
        return None;
    }
    let mut at = at + 4;
    if (block.len() - at) / 3 < count as usize {
        return None;
    }
    let mut found = Vec::with_capacity(count as usize);
    let mut seen = HashSet::with_capacity(count as usize);
    for _ in 0..count {
        let raw = (block[at] as u32) << 16 | (block[at + 1] as u32) << 8 | block[at + 2] as u32;
        let val_part = raw & 0x3F_FFFF;
        let type_idx = (raw >> 22) & 3;
        if val_part == 0 || type_idx == 3 {
            return None;
        }
        if !seen.insert(raw) {
            return None;
        }
        found.push(raw);
        at += 3;
    }
    Some(found)
}

fn find_actor_spells_raw(block: &[u8]) -> Vec<u32> {
    let mut out: Vec<u32> = Vec::new();
    let n = block.len();
    let mut i = 0;
    while i + 4 <= n {
        if let Some(spells) = read_spell_array_raw(block, i) {
            if !out.is_empty() {
                return Vec::new(); // ambiguous
            }
            out = spells;
        }
        i += 1;
    }
    out
}

/// current and maximum health / magicka / stamina, before display rounding
#[derive(Debug, PartialEq)]
pub(in crate::parse) struct PlayerVitals {
    pub(in crate::parse) current: [f32; 3],
    pub(in crate::parse) maximum: [f32; 3],
}

/// six actor-value tables, tables 2 and 3 hold current and maximum values
fn read_player_vital_tables(block: &[u8]) -> Option<PlayerVitals> {
    let mut r = Reader::new(block);
    let mut current = [None; 3];
    let mut maximum = [None; 3];
    for table in 0..6 {
        let count = r.u32().ok()? as usize;
        if count > 256 || count > block.len().saturating_sub(r.pos) / 9 {
            return None;
        }
        // other table layouts are not supported
        if table != 2 && table != 3 && count != 0 {
            return None;
        }
        let mut seen = [[false; 3]; 256];
        for _ in 0..count {
            let index = r.u32().ok()? as usize;
            let value = r.f32().ok()?;
            let modifier = r.u8().ok()? as usize;
            if index >= 256 || modifier > 2 || !value.is_finite() || seen[index][modifier] {
                return None;
            }
            seen[index][modifier] = true;
            if (24..=26).contains(&index) {
                // these values use modifier slot 1
                if modifier != 1 {
                    return None;
                }
                let values = if table == 2 { &mut current } else { &mut maximum };
                values[index - 24] = Some(value);
            }
        }
    }
    let current = [current[0]?, current[1]?, current[2]?];
    let maximum = [maximum[0]?, maximum[1]?, maximum[2]?];
    if maximum.iter().any(|v| *v < 0.0) {
        return None;
    }
    Some(PlayerVitals { current, maximum })
}

/// finds one valid table group 12 bytes after a -1.0f process marker
fn find_player_vitals(block: &[u8]) -> Option<PlayerVitals> {
    let marker = (-1.0f32).to_le_bytes();
    let mut found = None;
    for (at, bytes) in block.windows(marker.len()).enumerate() {
        if bytes != marker {
            continue;
        }
        let Some(tables) = at.checked_add(12).and_then(|start| block.get(start..)) else { continue };
        if let Some(vitals) = read_player_vital_tables(tables) {
            if found.is_some() {
                return None;
            }
            found = Some(vitals);
        }
    }
    found
}

pub(in crate::parse) struct ActorData {
    pub(in crate::parse) spells: Vec<u32>,
    pub(in crate::parse) vitals: Option<PlayerVitals>,
}

/// share the existing achr prefix walk, search only the actor process after it
/// failure to identify the vital tables must not change spell tracking
pub(in crate::parse) fn parse_achr_actor_data(payload: &[u8], cf: u32, kind: Kind) -> Option<ActorData> {
    let mut r = Reader::new(payload);
    walk_achr(&mut r, cf, kind, true).ok()?;
    let block = &payload[r.pos..];
    Some(ActorData { spells: find_actor_spells_raw(block), vitals: find_player_vitals(block) })
}

pub(in crate::parse) fn parse_npc_base_spells(payload: &[u8], cf: u32) -> Vec<u32> {
    let mut r = Reader::new(payload);
    let res = (|| -> Result<Vec<u32>, PErr> {
        if has_bit(cf, 0) {
            r.read(6)?;
        }
        if has_bit(cf, 1) {
            r.u32()?;
            for _ in 0..8 {
                r.u16()?;
            }
            r.i16()?;
            r.u16()?;
        }
        if has_bit(cf, 6) {
            let count = r.vsval()?;
            if count > 4096 {
                return Err(PErr::Abort(format!("Invalid FACTIONS_COUNT={count}")));
            }
            for _ in 0..count {
                r.refid_raw()?;
                r.i8()?;
            }
        }
        if has_bit(cf, 4) {
            let mut lists: [Vec<u32>; 3] = [Vec::new(), Vec::new(), Vec::new()];
            for (i, key) in ["spells", "levelled_spells", "shouts"].iter().enumerate() {
                let count = r.vsval()?;
                if count > 4096 {
                    return Err(PErr::Abort(format!("Invalid SPELLLIST_COUNT={count} ({key})")));
                }
                for _ in 0..count {
                    lists[i].push(r.refid_raw()?);
                }
            }
            return Ok(std::mem::take(&mut lists[0]));
        }
        Ok(Vec::new())
    })();
    res.unwrap_or_default()
}

#[cfg(test)]
mod player_vitals_tests {
    use super::*;
    use crate::parse::output::player::player_vitals_json;

    fn tables() -> [Vec<(u32, f32, u8)>; 6] {
        [
            vec![],
            vec![],
            vec![(24, 2580.8542, 1), (25, 844.25, 1), (26, 2298.75, 1)],
            vec![(24, 3050.0, 1), (25, 1520.0, 1), (26, 2540.0, 1)],
            vec![],
            vec![],
        ]
    }

    fn actor_block(tables: &[Vec<(u32, f32, u8)>; 6]) -> Vec<u8> {
        let mut block = (-1.0f32).to_le_bytes().to_vec();
        block.extend_from_slice(&[0; 8]);
        for rows in tables {
            block.extend_from_slice(&(rows.len() as u32).to_le_bytes());
            for (index, value, modifier) in rows {
                block.extend_from_slice(&index.to_le_bytes());
                block.extend_from_slice(&value.to_le_bytes());
                block.push(*modifier);
            }
        }
        block
    }

    #[test]
    fn player_vitals_preserve_current_and_maximum_separately() {
        let block = actor_block(&tables());
        let v = find_player_vitals(&block).unwrap();
        assert_eq!(v.current, [2580.8542, 844.25, 2298.75]);
        assert_eq!(v.maximum, [3050.0, 1520.0, 2540.0]);
        let json = player_vitals_json(Some(&v));
        assert!(json.contains("\"magicka\":844.25,\"magickaMax\":1520.0"));
        assert!(json.contains("\"stamina\":2298.75,\"staminaMax\":2540.0"));
    }

    #[test]
    fn player_vitals_reject_incomplete_and_ambiguous_groups() {
        let block = actor_block(&tables());
        assert!(find_player_vitals(&block[..block.len() - 1]).is_none());
        assert!(find_player_vitals(&[block.clone(), block].concat()).is_none());
        let mut rows = tables();
        rows[3].remove(0); // never substitute current health for missing maximum
        assert!(find_player_vitals(&actor_block(&rows)).is_none());
        assert_eq!(
            player_vitals_json(None),
            ",\"health\":null,\"healthMax\":null,\"magicka\":null,\"magickaMax\":null,\"stamina\":null,\"staminaMax\":null"
        );
    }

    #[test]
    fn player_vitals_reject_invalid_entries_and_unestablished_layouts() {
        for value in [f32::NAN, f32::INFINITY, f32::NEG_INFINITY] {
            let mut rows = tables();
            rows[2][0].1 = value;
            assert!(find_player_vitals(&actor_block(&rows)).is_none());
        }
        let mut rows = tables();
        rows[3][0].1 = -1.0;
        assert!(find_player_vitals(&actor_block(&rows)).is_none());
        let mut rows = tables();
        rows[2].push(rows[2][0]);
        assert!(find_player_vitals(&actor_block(&rows)).is_none());
        let mut rows = tables();
        rows[2][0].2 = 0;
        assert!(find_player_vitals(&actor_block(&rows)).is_none());
        let mut rows = tables();
        rows[0].push((24, 100.0, 1));
        assert!(find_player_vitals(&actor_block(&rows)).is_none());
        let mut block = actor_block(&tables());
        block[20..24].copy_from_slice(&257u32.to_le_bytes());
        assert!(find_player_vitals(&block).is_none());
        let mut rows = tables();
        rows[2][0].0 = 256;
        assert!(find_player_vitals(&actor_block(&rows)).is_none());
    }

    #[test]
    fn player_vitals_absence_does_not_disable_actor_spells() {
        let mut payload = vec![0; 8]; // existing achr prefix for an unmoved actor
        payload.extend_from_slice(&32u32.to_le_bytes());
        for local in 1u32..=32 {
            payload.extend_from_slice(&(0x400000 | local).to_be_bytes()[1..]);
        }
        let actor = parse_achr_actor_data(&payload, 0, Kind::Default).unwrap();
        assert_eq!(actor.spells.len(), 32);
        assert!(actor.vitals.is_none());
        assert!(parse_achr_actor_data(&payload[..7], 0, Kind::Default).is_none());
    }
}
