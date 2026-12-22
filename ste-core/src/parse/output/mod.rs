mod categories;
pub(super) mod player;
mod stats;
pub(super) mod storage;

use super::model::SaveFacts;
use super::ParseError;
use categories::{categories, json_list};
use player::write_player;
use crate::pyjson;

const TRACKER_JSON_FORMAT: &str = "skyrim-tracker/2";

impl SaveFacts {
    pub fn to_tracker_json(&self) -> Result<String, ParseError> {
        build_tracker(self).map_err(|message| ParseError { stage: 13, message, table_error: false })
    }
}

fn build_tracker(save: &SaveFacts) -> Result<String, String> {
    let header = &save.header;
    let form_version = save.form_version;
    let cats = categories(&save.categories);
    let mut o = String::with_capacity(64 * 1024);
    o.push_str("{\"format\":");
    pyjson::string(&mut o, TRACKER_JSON_FORMAT);
    o.push_str(",\"save\":{\"file\":");
    pyjson::string(&mut o, &save.file_name);
    o.push_str(&format!(
        ",\"number\":{},\"version\":{},\"formVersion\":{}}}",
        header.save_number, header.version, form_version
    ));

    write_player(&mut o, header, save.vitals.as_ref(), save.calendar)?;
    o.push_str(",\"plugins\":{\"full\":");
    json_list(&mut o, &save.full);
    o.push_str(",\"light\":");
    json_list(&mut o, &save.light);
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
    stats::write_stats(&mut o, save.stats.as_ref());
    if !save.rules.is_empty() {
        o.push_str(",\"ruleFacts\":");
        o.push_str(&crate::rules::write_facts(save.rules.iter().map(|(rule, fact)| (rule, *fact))));
    }
    o.push_str(",\"storage\":{\"collectibles\":");
    storage::storage_json(&mut o, &save.collectibles_storage);
    o.push_str(",\"books\":");
    storage::storage_json(&mut o, &save.books_storage);
    o.push('}');
    // saved quest stages for save details
    o.push_str(",\"questStages\":{");
    let mut stage_rows: Vec<(String, &Vec<u16>)> = save.quest_records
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
    let mut state_rows: Vec<_> = save.quest_records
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
    if let Some(m) = &save.addons {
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
