use crate::parse::model::{Categories, RowFact, Status};
use crate::pyjson;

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

fn category_json(cat: &str, rows: &[RowFact]) -> String {
    let mut done = Vec::new();
    let mut unknown = Vec::new();
    let mut failed = Vec::new();
    let mut known = Vec::new();
    let mut counts = Vec::new();
    for row in rows {
        let key = row.key.trim();
        match row.status {
            Status::DoneFlag | Status::DoneOverride | Status::Discovered | Status::Learned | Status::Obtained => {
                done.push(key.to_owned())
            }
            Status::Unknown => unknown.push(key.to_owned()),
            Status::Failed => failed.push(key.to_owned()),
            Status::Effects(mask) if mask != 0 => known.push((key, mask)),
            _ => {}
        }
        if let Some(progress) = row.progress {
            counts.push((key, progress.have));
        }
    }
    let mut s = String::from("{");
    if cat == "ingredients" {
        s.push_str("\"known\":{");
        for (i, (key, mask)) in known.into_iter().enumerate() {
            if i > 0 {
                s.push(',');
            }
            pyjson::string(&mut s, key);
            s.push_str(":\"");
            for bit in 0..4 {
                s.push(if mask & (1 << bit) != 0 { 'Y' } else { 'N' });
            }
            s.push('"');
        }
        s.push('}');
    } else {
        s.push_str("\"done\":");
        json_list(&mut s, &done);
    }
    s.push_str(",\"unknown\":");
    json_list(&mut s, &unknown);
    if !failed.is_empty() {
        s.push_str(",\"failed\":");
        json_list(&mut s, &failed);
    }
    if !counts.is_empty() {
        s.push_str(",\"counts\":{");
        for (i, (key, have)) in counts.into_iter().enumerate() {
            if i > 0 {
                s.push(',');
            }
            pyjson::string(&mut s, key);
            s.push(':');
            s.push_str(&have.to_string());
        }
        s.push('}');
    }
    s.push('}');
    s
}

pub(super) fn categories(results: &Categories) -> Vec<(&'static str, String)> {
    results
        .ordered()
        .into_iter()
        .filter(|(_, rows)| !rows.is_empty())
        .map(|(name, rows)| (name, category_json(name, rows)))
        .collect()
}
