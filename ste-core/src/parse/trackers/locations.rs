use crate::parse::Tables;
use crate::parse::save::extradata::{
    PErr, has_bit, initial_type, parse_extra_data_element, read_initial, read_vs_count_skip,
};
use crate::parse::save::plugins::{Kind, Plugins};
use crate::parse::tables::{inner_key, read_table};
use crate::parse::trackers::TrackerContext;
use crate::parse::types::{Final, PKMap, PKSet, fin};
use crate::pycsv::{LIST_SEPARATOR, Row, py_int16};
use crate::reader::Reader;
use crate::rules::Rule;

#[derive(Clone, Copy, PartialEq)]
pub(in crate::parse) enum LocStatus {
    Discovered,
    NotDiscovered,
    NoOverride,
    Unknown,
}

fn parse_location_marker_changeform(payload: &[u8], cf: u32, kind: Kind) -> LocStatus {
    let mut r = Reader::new(payload);
    let res = (|| -> Result<LocStatus, PErr> {
        read_initial(&mut r, initial_type(cf, kind))?;
        if has_bit(cf, 2) {
            read_vs_count_skip(&mut r, 1)?;
        }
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
        if !has_bit(cf, 31) {
            return Ok(LocStatus::NoOverride);
        }
        let count = r.vsval()?;
        if count > 1024 {
            return Err(PErr::Abort(format!("Invalid EXTRA_DATA_COUNT={count}")));
        }
        let mut value = None;
        for _ in 0..count {
            let (t, v) = parse_extra_data_element(&mut r)?;
            if t == 44 {
                value = v;
            }
        }
        Ok(match value {
            None => LocStatus::Unknown,
            Some(v) if v & 0x02 != 0 => LocStatus::Discovered,
            Some(_) => LocStatus::NotDiscovered,
        })
    })();
    res.unwrap_or(LocStatus::Unknown)
}

struct LocRow {
    markers: Vec<(String, i64)>,
    key: String,
}

fn load_location_tracker(rows: &[Row]) -> Result<Vec<LocRow>, String> {
    let mut out = Vec::new();
    for row in rows {
        let mut markers = Vec::new();
        for entry in row.req("MarkerFormIDs")?.split(LIST_SEPARATOR) {
            let entry = entry.trim();
            if let Some((p, f)) = entry.split_once(':') {
                markers.push((p.trim().to_string(), py_int16(f.trim())? & 0xFF_FFFF));
            }
        }
        if markers.is_empty() {
            return Err(format!("locations_tracker.csv: row {} has no MarkerFormIDs", row.req("Name")?));
        }
        let raw = crate::addons::row_key("locations_tracker.csv", row)
            .filter(|k| !k.is_empty() && !k.contains(LIST_SEPARATOR))
            .ok_or_else(|| "locations_tracker.csv: invalid Key".to_string())?;
        let key = inner_key(row, &raw);
        out.push(LocRow { markers, key });
    }
    Ok(out)
}

fn load_can_travel_to(rows: &[Row]) -> PKMap<bool> {
    let mut result: PKMap<bool> = PKMap::new();
    for row in rows {
        let fid = row.get("FormID").unwrap_or("").trim();
        let plugin = row.get("Plugin").unwrap_or("").trim();
        if fid.is_empty() || plugin.is_empty() {
            continue;
        }
        let local = match py_int16(fid) {
            Ok(v) => v & 0xFF_FFFF,
            Err(_) => continue,
        };
        let enabled = row.get("CanTravelTo").unwrap_or("").trim() == "1";
        if let Some(true) = result.get(plugin, local) {
            continue;
        }
        result.insert(plugin, local, enabled);
    }
    result
}

pub(in crate::parse) struct LocationIndex {
    loc_tracker: Vec<LocRow>,
    marker_filter: PKSet,
    can_travel_to: PKMap<bool>,
}

pub(in crate::parse) struct Locations {
    pub(in crate::parse) rows: Vec<Final>,
    pub(in crate::parse) per_marker: PKMap<LocStatus>,
    pub(in crate::parse) can_travel_to: PKMap<bool>,
}

pub(in crate::parse) fn prepare_locations(
    tables: &Tables,
    rules: &[Rule],
    pl: &Plugins,
) -> Result<LocationIndex, String> {
    let loc_rows_raw = read_table(tables, "locations_tracker.csv", false)?;
    let loc_tracker = load_location_tracker(&loc_rows_raw)?;
    let mut marker_filter = PKSet::new();
    for l in &loc_tracker {
        for (p, id) in &l.markers {
            marker_filter.add(p, *id);
        }
    }
    for rule in rules {
        if rule.source_type == "LOCATION"
            && let Some(plugin) = pl.full.iter().chain(pl.lite.iter()).find(|p| p.eq_ignore_ascii_case(&rule.plugin))
        {
            marker_filter.add(plugin, rule.local);
        }
    }
    let marker_rows = read_table(tables, "map_markers.csv", true)?;
    let can_travel_to = load_can_travel_to(&marker_rows);

    Ok(LocationIndex { loc_tracker, marker_filter, can_travel_to })
}

pub(in crate::parse) fn track_locations(ctx: &TrackerContext, index: LocationIndex) -> Locations {
    let pl = ctx.pl;
    let LocationIndex { loc_tracker, marker_filter, can_travel_to } = index;
    let mut per_marker: PKMap<LocStatus> = PKMap::new();
    for cf in &ctx.forms.location_forms {
        let (plugin, local, kind) = pl.resolve_lc(cf.refid);
        if marker_filter.get_lc(plugin, local).is_none() || pl.resolve(cf.refid).0.is_none() {
            continue;
        }
        // unreadable saved markers must not use the table fallback
        let st = match cf.payload() {
            Ok(payload) => parse_location_marker_changeform(&payload, cf.change_flags, kind),
            Err(_) => LocStatus::Unknown,
        };
        per_marker.insert(plugin, local, st);
    }
    let mut loc_final = Vec::new();
    for loc in &loc_tracker {
        let mut effs = Vec::new();
        for (p, l) in &loc.markers {
            let eff = match per_marker.get(p, *l) {
                Some(LocStatus::Discovered) => LocStatus::Discovered,
                Some(LocStatus::NotDiscovered) => LocStatus::NotDiscovered,
                Some(LocStatus::Unknown) => LocStatus::Unknown,
                _ => match can_travel_to.get(p, *l) {
                    Some(true) => LocStatus::Discovered,
                    Some(false) => LocStatus::NotDiscovered,
                    None => LocStatus::Unknown,
                },
            };
            effs.push(eff);
        }
        let s = if effs.contains(&LocStatus::Discovered) {
            "DISCOVERED"
        } else if effs.contains(&LocStatus::Unknown) {
            "UNKNOWN"
        } else {
            "NOT_DISCOVERED"
        };
        loc_final.push(fin(&loc.key, s));
    }

    Locations { rows: loc_final, per_marker, can_travel_to }
}
