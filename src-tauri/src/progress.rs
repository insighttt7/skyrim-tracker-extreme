use crate::state::AppState;
use serde_json::{Value, json};
use std::collections::HashSet;
use ste_core::engine::{Availability, Baseline, Category, Count, Report, Snapshot, Total};

fn pair(n: Total) -> [i64; 2] {
    [n.done, n.total]
}

pub(crate) fn load_report(
    snapshot: &Snapshot,
    marks: &HashSet<String>,
    session: u32,
    previous: Option<&Baseline>,
    quiet: bool,
) -> (Value, Baseline) {
    let result = snapshot.progress(marks);
    let baseline = Baseline::new(snapshot, &result);
    let comparison = previous
        .filter(|_| !quiet)
        .and_then(|before| before.compare(&baseline, &result))
        .map(|changes| {
            let items: Vec<_> = changes
                .items
                .into_iter()
                .map(|(cat, key, kind)| (cat.name(), key, kind))
                .collect();
            json!({"from":changes.from,"items":items})
        });
    let mut view = report(result, session, false);
    view["comparison"] = json!(comparison);
    view["statistics"] = json!(snapshot.statistics());
    view["forms"] = json!(snapshot.full_forms());
    let mut storage = json!({});
    for (cat,key,text) in snapshot.storage_keys() {
        storage[cat][key] = Value::String(text);
    }
    view["storageKeys"] = storage;
    (view, baseline)
}

fn report(result: Report<'_>, session: u32, quests_only: bool) -> Value {
    let mut rows = json!({});
    let mut totals = json!({});
    let mut panels = json!({});
    for (cat, total) in result.totals {
        totals[cat.name()] = json!(pair(total));
    }
    for (panel, total) in result.panels {
        panels[panel] = json!(pair(total));
    }
    for row in result.rows {
        let r = row.record;
        if quests_only && r.id.category != Category::Quests {
            continue;
        }
        let mut item = json!({
            "done":row.done,"failed":row.failed,"alt":row.alternative,"counted":row.counted,
            "inBlock":row.counted_in_block,"block":row.block,"sub":row.sub_block
        });
        if let Some(mask) = row.mask {
            item["mask"] = mask.into();
        }
        if let Some(n) = row.progress {
            item["have"] = n.have.into();
        }
        if let Some(effect) = row.effect {
            let status = match effect.status {
                Availability::Normal => "normal",
                Availability::Alternative => "alternative",
                Availability::Failed => "failed",
                Availability::Done => "done",
            };
            let count = match effect.count {
                Count::Keep => "keep",
                Count::Include => "include",
                Count::Exclude => "exclude",
            };
            item["effect"] = json!({"status":status,"count":count});
        }
        rows[r.id.category.name()][&r.inner_key] = item;
    }
    json!({"session":session,"rows":rows,"totals":totals,"panels":panels,
           "blocks":result.blocks.into_iter().map(pair).collect::<Vec<_>>(),"errors":result.errors})
}

pub(crate) fn saved_marks(state: &AppState, name: &str) -> HashSet<String> {
    let settings = state.settings.lock().unwrap();
    let owner = if name.is_empty() { "-" } else { name };
    settings
        .get("marks")
        .and_then(|v| v.get(owner))
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
        .map(|key| {
            const MAPS: [&str; 11] = [
                "Riverwood",
                "Valtheim",
                "SolLightHouse",
                "Whiterun",
                "LostValleyRedoubt",
                "Korvanjund",
                "GallowsRock",
                "DragonBridge",
                "BrokenHelm",
                "IlinaltasDeep",
                "FortNeugrad",
            ];
            if let Some(i @ 1..=11) = key
                .strip_prefix("STE_TreasureMap")
                .filter(|s| s.len() == 2 && s.bytes().all(|c| c.is_ascii_digit()))
                .and_then(|s| s.parse::<usize>().ok())
            {
                return format!("dunTreasMap{}", MAPS[i - 1]);
            }
            key.to_owned()
        })
        .collect()
}

#[tauri::command]
pub(crate) fn mark_progress(
    state: tauri::State<'_, AppState>,
    session: u32,
    marks: HashSet<String>,
) -> Option<Value> {
    let current = state.last_save.lock().unwrap();
    let loaded = current.as_ref().filter(|save| save.session == session)?;
    Some(report(loaded.snapshot.progress(&marks), session, true))
}
