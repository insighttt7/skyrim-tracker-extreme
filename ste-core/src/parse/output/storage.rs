use crate::parse::model::{Storage, StorageSource};
use crate::pyjson;

pub(in crate::parse) fn storage_json(out: &mut String, storage: &Storage) {
    out.push('{');
    for (index, (key, hits)) in storage.iter().enumerate() {
        if index > 0 {
            out.push(',');
        }
        pyjson::string(out, key);
        out.push_str(":[");
        for (i, hit) in hits.iter().enumerate() {
            if i > 0 {
                out.push(',');
            }
            out.push_str("{\"house\":");
            pyjson::string(out, &hit.house);
            out.push_str(",\"plugin\":");
            match &hit.source {
                StorageSource::Holder(plugin, id) => {
                    pyjson::string(out, plugin);
                    out.push_str(&format!(",\"localID\":\"{id:06X}\""));
                }
                StorageSource::Cell(plugin, id) => {
                    pyjson::string(out, plugin);
                    out.push_str(&format!(",\"cellFormID\":\"{id:08X}\""));
                }
            }
            out.push_str(&format!(",\"count\":{}}}", hit.count));
        }
        out.push(']');
    }
    out.push('}');
}
