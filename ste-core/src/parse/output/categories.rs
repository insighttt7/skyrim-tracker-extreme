use crate::parse::trackers::TrackerResults;
use crate::parse::types::Final;
use crate::pycsv::py_int10;
use crate::pyjson;

/// keys keep the order they were first set in
struct ODict(Vec<(String, String)>);
impl ODict {
    fn set(&mut self, k: &str, v: String) {
        if let Some(e) = self.0.iter_mut().find(|(kk, _)| kk == k) {
            e.1 = v;
        } else {
            self.0.push((k.to_string(), v));
        }
    }
}

pub(super) fn json_list(out: &mut String, list: &[String]) {
    out.push('[');
    for (i, s) in list.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        pyjson::string(out, s);
    }
    out.push(']');
}

fn category_json(cat: &str, rows: &[Final]) -> Result<String, String> {
    const DONE: [&str; 5] = ["DONE (flag)", "DONE (stage override)", "DISCOVERED", "LEARNED", "OBTAINED"];
    let mut done: Vec<String> = Vec::new();
    let mut unknown: Vec<String> = Vec::new();
    let mut failed: Option<Vec<String>> = None;
    let mut known = ODict(Vec::new());
    let mut counts: Option<ODict> = None;
    let mut seen = std::collections::HashSet::new();
    for r in rows {
        let key = r.key.trim().to_string();
        if key.is_empty() {
            return Err(format!("{cat}: row has no key"));
        }
        if !seen.insert(key.clone()) {
            return Err(format!("{cat}: key {key:?} is not unique"));
        }
        let st = r.status.trim();
        if st == "UNKNOWN" {
            unknown.push(key.clone());
        }
        if cat == "ingredients" {
            if let Some(k) = &r.known
                && k.contains('Y')
            {
                known.set(&key, k.clone());
            }
            continue;
        }
        if DONE.contains(&st) {
            done.push(key.clone());
        }
        if cat == "quests" && st == "FAILED" {
            failed.get_or_insert_with(Vec::new).push(key.clone());
        }
        if cat == "collectibles"
            && let Some(p) = r.progress.as_ref().filter(|p| !p.is_empty())
        {
            let have = py_int10(p.split('/').next().unwrap())?;
            counts.get_or_insert_with(|| ODict(Vec::new())).set(&key, have.to_string());
        }
    }
    let mut s = String::from("{");
    if cat == "ingredients" {
        s.push_str("\"known\":{");
        for (i, (k, v)) in known.0.iter().enumerate() {
            if i > 0 {
                s.push(',');
            }
            pyjson::string(&mut s, k);
            s.push(':');
            pyjson::string(&mut s, v);
        }
        s.push_str("},\"unknown\":");
        json_list(&mut s, &unknown);
    } else {
        s.push_str("\"done\":");
        json_list(&mut s, &done);
        s.push_str(",\"unknown\":");
        json_list(&mut s, &unknown);
        if let Some(f) = &failed {
            s.push_str(",\"failed\":");
            json_list(&mut s, f);
        }
        if let Some(c) = &counts {
            s.push_str(",\"counts\":{");
            for (i, (k, v)) in c.0.iter().enumerate() {
                if i > 0 {
                    s.push(',');
                }
                pyjson::string(&mut s, k);
                s.push(':');
                s.push_str(v);
            }
            s.push('}');
        }
    }
    s.push('}');
    Ok(s)
}

pub(super) fn categories(results: &TrackerResults) -> Result<Vec<(&'static str, String)>, String> {
    let mut cats = Vec::new();
    for (name, rows) in [
        ("quests", &results.quests.rows),
        ("locations", &results.locations.rows),
        ("spells", &results.spells.rows),
        ("shouts", &results.shouts.rows),
        ("enchanting", &results.enchanting.rows),
        ("ingredients", &results.ingredients.rows),
        ("perks", &results.perks.rows),
        ("collectibles", &results.collectibles.rows),
        ("books", &results.books.rows),
    ] {
        if !rows.is_empty() {
            cats.push((name, category_json(name, rows)?));
        }
    }
    Ok(cats)
}
