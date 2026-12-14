mod categories;
mod facts;
pub(super) mod player;

use crate::parse::output::categories::{categories, json_list};
use crate::parse::output::facts::rule_facts;
use crate::parse::output::player::write_player;
use crate::parse::save::SaveData;
use crate::parse::trackers::stats::track_stats;
use crate::parse::trackers::{TrackerContext, TrackerResults};
use crate::pyjson;

const TRACKER_JSON_FORMAT: &str = "skyrim-tracker/2";

pub(super) fn build_tracker(
    file_name: &str,
    save: &SaveData,
    ctx: &TrackerContext,
    results: &TrackerResults,
    merged: Option<&crate::merge::SaveMerge>,
) -> Result<String, String> {
    let header = &save.header;
    let form_version = save.form_version;
    let pl = ctx.pl;
    let qstat = &results.quests.qstat;
    let cats = categories(results)?;
    let mut o = String::with_capacity(64 * 1024);
    o.push_str("{\"format\":");
    pyjson::string(&mut o, TRACKER_JSON_FORMAT);
    o.push_str(",\"save\":{\"file\":");
    pyjson::string(&mut o, file_name);
    o.push_str(&format!(
        ",\"number\":{},\"version\":{},\"formVersion\":{}}}",
        header.save_number, header.version, form_version
    ));

    write_player(&mut o, header, results.spells.player_vitals.as_ref(), save.calendar)?;
    o.push_str(",\"plugins\":{\"full\":");
    json_list(&mut o, &pl.full);
    o.push_str(",\"light\":");
    json_list(&mut o, &pl.lite);
    o.push_str("},\"categories\":{");
    for (i, (cat, j)) in cats.iter().enumerate() {
        if i > 0 {
            o.push(',');
        }
        pyjson::string(&mut o, cat);
        o.push(':');
        o.push_str(j);
    }
    o.push_str("},\"stats\":");
    o.push_str(&track_stats(save, ctx.tables));
    if !ctx.rules.is_empty() {
        o.push_str(",\"ruleFacts\":");
        o.push_str(&rule_facts(ctx, results));
    }
    o.push_str(",\"storage\":{\"collectibles\":");
    o.push_str(&results.collectibles.storage);
    o.push_str(",\"books\":");
    o.push_str(&results.books.storage);
    o.push('}');
    // saved quest stages for save details
    o.push_str(",\"questStages\":{");
    let mut stage_rows: Vec<(String, &Vec<u16>)> = qstat
        .m
        .iter()
        .flat_map(|(plugin, records)| {
            records
                .iter()
                .map(move |(local, value)| (format!("{}:{:06X}", plugin.to_lowercase(), local), &value.stages))
        })
        .collect();
    stage_rows.sort_by(|a, b| a.0.cmp(&b.0));
    for (i, (key, stages)) in stage_rows.iter().enumerate() {
        if i > 0 {
            o.push(',');
        }
        pyjson::string(&mut o, key);
        o.push_str(":[");
        for (j, stage) in stages.iter().enumerate() {
            if j > 0 {
                o.push(',');
            }
            o.push_str(&stage.to_string());
        }
        o.push(']');
    }
    o.push('}');
    // each stage keeps its saved status
    o.push_str(",\"questStageStates\":{");
    let mut state_rows: Vec<_> = qstat
        .m
        .iter()
        .flat_map(|(plugin, records)| {
            records
                .iter()
                .map(move |(local, value)| (format!("{}:{:06X}", plugin.to_lowercase(), local), &value.stage_status))
        })
        .collect();
    state_rows.sort_by(|a, b| a.0.cmp(&b.0));
    for (i, (key, states)) in state_rows.iter().enumerate() {
        if i > 0 {
            o.push(',');
        }
        pyjson::string(&mut o, key);
        o.push_str(":[");
        for (j, (stage, status)) in states.iter().enumerate() {
            if j > 0 {
                o.push(',');
            }
            o.push_str(&format!("{{\"stage\":{},\"status\":{}}}", stage, status));
        }
        o.push(']');
    }
    o.push('}');
    if let Some(m) = merged {
        o.push_str(",\"addons\":{\"active\":");
        json_list(&mut o, &m.active);
        o.push_str(",\"hidden\":{");
        for (i, (cat, keys)) in m.hidden.iter().enumerate() {
            if i > 0 {
                o.push(',');
            }
            pyjson::string(&mut o, cat);
            o.push(':');
            json_list(&mut o, keys);
        }
        o.push_str("}}");
    }
    o.push('}');
    Ok(o)
}
