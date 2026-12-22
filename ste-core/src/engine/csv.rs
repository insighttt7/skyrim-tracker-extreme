use super::{Category, Report, RowProgress};

const TABS: [(&str, &str); 14] = [
    ("dawnguard", "Dawnguard"),
    ("skyrim", "Skyrim"),
    ("subquests", "Townsfolk Requests"),
    ("bosses", "Hidden Bosses"),
    ("treasures", "Treasures"),
    ("dragonborn", "Dragonborn"),
    ("enchanting", "Enchanting"),
    ("ingredients", "Ingredients"),
    ("spells", "Spells"),
    ("shouts", "Shouts"),
    ("locations", "Locations"),
    ("perks", "Perks"),
    ("collectibles", "Collectibles"),
    ("books", "Books"),
];

fn status(row: &RowProgress<'_>) -> Option<&'static str> {
    use Category::*;
    let r = row.record;
    if row.alternative {
        return None;
    }
    let optional = r.tags.iter().any(|tag| tag == "Optional");
    if r.manual {
        if row.failed && !optional {
            return Some("Failed");
        }
        return (!row.marked).then_some("Mark");
    }
    if row.done || (optional && matches!(r.id.category, Quests | Spells | Perks)) {
        return None;
    }
    Some(match r.id.category {
        Quests if row.failed => "Failed",
        Quests => "Not done",
        Locations | Ingredients => "Not discovered",
        Shouts | Enchanting => "Not learned",
        _ => "Not obtained",
    })
}

fn field(text: &mut String, value: &str) {
    if value.contains([';', '"', '\r', '\n']) {
        text.push('"');
        text.push_str(&value.replace('"', "\"\""));
        text.push('"');
    } else {
        text.push_str(value);
    }
}

impl Report<'_> {
    pub fn not_done_csv<'a>(
        &self,
        translate: impl Fn(Category, &str) -> Option<&'a str>,
    ) -> (String, usize) {
        let mut text = String::from("\u{feff}Tab;Block;Name;ID;Status\r\n");
        let mut count = 0;
        for (panel, tab) in TABS {
            for row in &self.rows {
                let r = row.record;
                let p = &r.placement;
                if p.panel != panel {
                    continue;
                }
                let Some(label) = status(row) else { continue };
                let name = r.translated(&translate).unwrap_or(&r.english);
                let mut block = p.block.trim().to_owned();
                if !p.sub_block.is_empty() {
                    block.push_str(" / ");
                    block.push_str(p.sub_block.trim());
                }
                for value in [
                    tab,
                    &block,
                    name.trim(),
                    r.editor_ids.as_deref().unwrap_or(&r.inner_key),
                ] {
                    field(&mut text, value);
                    text.push(';');
                }
                text.push_str(label);
                text.push_str("\r\n");
                count += 1;
            }
        }
        (text, count)
    }
}
