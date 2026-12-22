use crate::parse::model::{RowFact, Status};
use crate::parse::Tables;
use crate::parse::save::extradata::has_bit;
use crate::parse::save::plugins::Plugins;
use crate::parse::tables::{inner_key, read_table};
use crate::parse::trackers::TrackerContext;
use crate::parse::types::{PKMap, PKSet};
use crate::pycsv::{LIST_SEPARATOR, Row, py_int10, py_int16};
use crate::reader::{Eof, Reader};
use crate::rules::Rule;
use std::collections::HashMap;

struct QustResult {
    quest_flags: Option<u16>,
    stage_status: Vec<(u16, u8)>,
}

fn parse_qust_changeform(data: &[u8], change_flags: u32) -> Option<QustResult> {
    if has_bit(change_flags, 0) {
        return None;
    }
    let mut r = Reader::new(data);
    let res = (|| -> Result<QustResult, Eof> {
        let mut quest_flags = None;
        if has_bit(change_flags, 1) {
            quest_flags = Some(r.u16()?);
        }
        if has_bit(change_flags, 2) {
            r.f32()?;
        }
        let mut stage_status = Vec::new();
        if has_bit(change_flags, 31) {
            let count = r.vsval()?;
            for _ in 0..count {
                let stage = r.u16()?;
                let status = r.u8()?;
                stage_status.push((stage, status));
            }
        }
        Ok(QustResult { quest_flags, stage_status })
    })();
    res.ok()
}

struct QRow {
    key: String,
    candidates: Vec<(String, i64, String)>,
    overrides: HashMap<String, i64>,
    manual: bool,
}

fn load_quest_tracker(rows: &[Row]) -> Result<Vec<QRow>, String> {
    let mut out = Vec::new();
    for row in rows {
        let mut candidates = Vec::new();
        for entry in row.req("Candidates")?.split(LIST_SEPARATOR) {
            let entry = entry.trim();
            if entry.is_empty() {
                continue;
            }
            let (left, sub) = entry.rsplit_once('=').ok_or("not enough values to unpack")?;
            let (plugin, fid) = left.split_once(':').ok_or("not enough values to unpack")?;
            let local = py_int16(fid.trim())? & 0xFF_FFFF;
            candidates.push((plugin.trim().to_string(), local, sub.trim().to_string()));
        }
        let mut overrides = HashMap::new();
        for entry in row.req("StageOverrides")?.split(LIST_SEPARATOR) {
            let entry = entry.trim();
            if entry.is_empty() {
                continue;
            }
            let (sub, thr) = entry.rsplit_once(':').ok_or("not enough values to unpack")?;
            overrides.insert(sub.trim().to_string(), py_int10(thr.trim())?);
        }
        let manual = match row.req("TrackingMode")?.trim() {
            "manual" => true,
            "flag" => false,
            "override" if !overrides.is_empty() => false,
            "override" => return Err("TrackingMode override has no StageOverrides".into()),
            mode => return Err(format!("invalid TrackingMode {mode}")),
        };
        if manual {
            candidates.clear();
            overrides.clear();
        } else if candidates.is_empty() {
            return Err(format!(
                "quests_tracker.csv: row {} ({}) has no Candidates",
                row.req("Key")?,
                row.req("Name")?
            ));
        }
        out.push(QRow { key: inner_key(row, row.req("Key")?), candidates, overrides, manual });
    }
    Ok(out)
}

pub struct QStat {
    pub bit1: Option<bool>,
    pub bit6: Option<bool>,
    pub max_reached: Option<u16>,
    pub stages: Vec<u16>,
    pub stage_status: Vec<(u16, u8)>,
}

pub(in crate::parse) struct QuestIndex {
    quest_tracker: Vec<QRow>,
    quest_filter: PKSet,
}

pub(in crate::parse) struct Quests {
    pub(in crate::parse) rows: Vec<RowFact>,
    pub(in crate::parse) qstat: PKMap<QStat>,
    pub(in crate::parse) quest_unknown: PKSet,
}

pub(in crate::parse) fn prepare_quests(tables: &Tables, rules: &[Rule], pl: &Plugins) -> Result<QuestIndex, String> {
    let quest_rows_raw = read_table(tables, "quests_tracker.csv", false)?;
    let quest_tracker = load_quest_tracker(&quest_rows_raw)?;
    let mut quest_filter = PKSet::new();
    for q in &quest_tracker {
        for (p, l, _) in &q.candidates {
            quest_filter.add(p, *l);
        }
    }
    for rule in rules {
        if rule.source_type == "QUST"
            && let Some(plugin) = pl.full.iter().chain(pl.lite.iter()).find(|p| p.eq_ignore_ascii_case(&rule.plugin))
        {
            quest_filter.add(plugin, rule.local);
        }
    }

    Ok(QuestIndex { quest_tracker, quest_filter })
}

pub(in crate::parse) fn track_quests(ctx: &TrackerContext, index: QuestIndex) -> Quests {
    let QuestIndex { quest_tracker, quest_filter } = index;
    let pl = ctx.pl;
    let mut qstat: PKMap<QStat> = PKMap::new();
    let mut quest_unknown = PKSet::new();
    for cf in &ctx.forms.quest_forms {
        let (plugin, local, _) = pl.resolve(cf.refid);
        let Some(plugin) = plugin else { continue };
        if !quest_filter.contains(plugin, local) {
            continue;
        }
        let Ok(payload) = cf.payload() else {
            quest_unknown.add(plugin, local);
            continue;
        };
        let Some(res) = parse_qust_changeform(&payload, cf.change_flags) else {
            quest_unknown.add(plugin, local);
            continue;
        };
        let reached = res.stage_status.iter().filter(|(_, s)| *s == 1).map(|(n, _)| *n).max();
        let mut stages: Vec<u16> = res.stage_status.iter().map(|(n, _)| *n).collect();
        stages.sort_unstable();
        stages.dedup();
        qstat.insert(
            plugin,
            local,
            QStat {
                bit1: res.quest_flags.map(|f| (f >> 1) & 1 == 1),
                bit6: res.quest_flags.map(|f| (f >> 6) & 1 == 1),
                max_reached: reached,
                stages,
                stage_status: res.stage_status,
            },
        );
    }
    let mut quest_final = Vec::new();
    for qt in &quest_tracker {
        if qt.manual {
            quest_final.push(RowFact::new(&qt.key, Status::Manual));
            continue;
        }
        let mut statuses = Vec::new();
        for (p, l, sub) in &qt.candidates {
            let s = match qstat.get(p, *l) {
                None if quest_unknown.get(p, *l).is_some() => Status::Unknown,
                None => Status::Absent,
                Some(st) => {
                    if st.bit6 == Some(true) {
                        Status::Failed
                    } else if st.bit1 == Some(true) {
                        Status::DoneFlag
                    } else if matches!((qt.overrides.get(sub), st.max_reached), (Some(t), Some(m)) if m as i64 >= *t) {
                        Status::DoneOverride
                    } else if st.bit1 == Some(false) {
                        Status::Incomplete
                    } else {
                        Status::Unknown
                    }
                }
            };
            statuses.push(s);
        }
        let prio = [Status::DoneFlag, Status::DoneOverride, Status::Failed, Status::Unknown, Status::Incomplete, Status::Absent];
        let final_status = prio.iter().find(|p| statuses.contains(p)).copied().unwrap_or(Status::Absent);
        quest_final.push(RowFact::new(&qt.key, final_status));
    }

    Quests { rows: quest_final, qstat, quest_unknown }
}
#[cfg(test)]
mod rule_anchor_tests {
    use super::*;

    #[test]
    fn quest_stage_history_is_not_a_threshold_rule() {
        let payload = [2, 0, 8, 40, 0, 1, 50, 0, 1];
        let parsed = parse_qust_changeform(&payload, (1 << 1) | (1 << 31)).unwrap();
        assert_eq!(parsed.quest_flags, Some(2));
        assert_eq!(parsed.stage_status, [(40, 1), (50, 1)]);
        assert_eq!(parsed.stage_status.iter().filter(|(_, s)| *s == 1).map(|(n, _)| *n).max(), Some(50));
    }

    #[test]
    fn unsigned_stage_and_truncated_anchor() {
        let payload = [0, 0, 4, 255, 255, 1];
        let parsed = parse_qust_changeform(&payload, (1 << 1) | (1 << 31)).unwrap();
        assert_eq!(parsed.stage_status, [(65535, 1)]);
        assert!(parse_qust_changeform(&payload[..5], (1 << 1) | (1 << 31)).is_none());
    }
}
