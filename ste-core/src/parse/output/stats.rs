use crate::parse::model::{Favorite, Stats};
use crate::pyjson;
use std::fmt::Write;

fn text(out: &mut String, value: Option<&str>) {
    match value {
        Some(s) => pyjson::string(out, s),
        None => out.push_str("null"),
    }
}

fn favorite(out: &mut String, item: Option<&Favorite>) {
    let Some(f) = item else { return out.push_str("null") };
    out.push_str("{\"plugin\":");
    text(out, f.plugin.as_deref());
    write!(out, ",\"id\":\"{:06X}\",\"editorId\":", f.local.max(0)).unwrap();
    text(out, f.editor_id.as_deref());
    out.push_str(",\"name\":");
    text(out, f.name.as_deref());
    write!(out, ",\"uses\":{}}}", f.uses).unwrap();
}

pub(super) fn write_stats(out: &mut String, stats: Option<&Stats>) {
    let Some(stats) = stats else {
        return out.push_str("null");
    };
    out.push_str("{\"misc\":");
    if let Some(rows) = &stats.misc {
        out.push('[');
        for (i, row) in rows.iter().enumerate() {
            if i > 0 {
                out.push(',');
            }
            out.push_str("{\"name\":");
            pyjson::string(out, &row.name);
            write!(out, ",\"category\":{},\"value\":{}}}", row.category, row.value).unwrap();
        }
        out.push(']');
    } else {
        out.push_str("null");
    }
    out.push_str(",\"favorites\":");
    if let Some(f) = &stats.favorites {
        out.push_str("{\"weapon\":");
        favorite(out, f.weapon.as_ref());
        out.push_str(",\"spell\":");
        favorite(out, f.spell.as_ref());
        out.push_str(",\"school\":");
        if let Some((name, uses)) = &f.school {
            out.push_str("{\"name\":");
            pyjson::string(out, name);
            write!(out, ",\"uses\":{uses}}}").unwrap();
        } else {
            out.push_str("null");
        }
        out.push_str(",\"shout\":");
        favorite(out, f.shout.as_ref());
        out.push('}');
    } else {
        out.push_str("null");
    }
    out.push('}');
}
