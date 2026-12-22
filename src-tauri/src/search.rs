use serde_json::{Value, json};
use ste_core::engine::Catalog;

pub(crate) fn search_keys(catalog: &Catalog) -> Value {
    let mut keys = json!({});
    for r in catalog.records() {
        let search = &r.search;
        let mut item = json!({
            "english":search.english, "editors":search.editors,
            "local":r.forms.iter().map(|f| f.local).collect::<Vec<_>>()
        });
        if let Some(details) = &search.details {
            item["details"] = json!(details);
        }
        if !search.stages.is_empty() {
            item["stages"] = json!(search.stages);
        }
        keys[r.id.category.name()][&r.inner_key] = item;
    }
    keys
}

pub(crate) fn languages(catalog: &Catalog, langs: &[Value]) -> Vec<Value> {
    langs
        .iter()
        .map(|language| {
            let mut rows = json!({});
            for r in catalog.records() {
                if let Some(name) =
                    r.translated(|cat, key| language["rows"][cat.name()][key].as_str())
                {
                    rows[r.id.category.name()][&r.inner_key] =
                        json!({"name":name,"search":name.to_lowercase()});
                }
            }
            json!({"code":language["code"],"name":language["name"],"rows":rows})
        })
        .collect()
}
