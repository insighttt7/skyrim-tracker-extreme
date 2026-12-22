use super::Snapshot;

type Group<'a> = Vec<(&'a str, i64)>;

fn swap(group: &mut Group<'_>, a: &str, b: &str) {
    let index = |name| group.iter().position(|m| m.0 == name);
    if let (Some(i), Some(j)) = (index(a), index(b)) {
        group.swap(i, j);
    }
}

impl Snapshot {
    pub fn statistics(&self) -> Option<[Group<'_>; 7]> {
        let misc = self.facts().stats.as_ref()?.misc.as_ref()?;
        let mut groups: [Group<'_>; 7] = Default::default();
        for stat in misc {
            if !stat.name.starts_with("Favorite ") {
                groups[usize::from(stat.category).min(6)].push((&stat.name, i64::from(stat.value)));
            }
        }
        swap(&mut groups[6], "NumVampirePerks", "NumWerewolfPerks");
        let quests = &mut groups[1];
        if let Some(i) = quests.iter().position(|m| m.0 == "Main Quests Completed") {
            quests[..=i].rotate_right(1);
        }
        if let Some(i) = quests.iter().position(|m| m.0 == "Quests Completed") {
            quests[i..].rotate_left(1);
        }
        swap(quests, "Side Quests Completed", "Misc Objectives Completed");
        let combat = &mut groups[2];
        let mut total = 0;
        let mut last = None;
        for (i, &(name, value)) in combat.iter().enumerate() {
            if matches!(
                name,
                "People Killed"
                    | "Animals Killed"
                    | "Creatures Killed"
                    | "Undead Killed"
                    | "Daedra Killed"
                    | "Automatons Killed"
            ) {
                total += value;
                last = Some(i);
            }
        }
        if let Some(i) = last {
            combat.insert(i + 1, ("Total Kills", total));
        }
        for (name, _) in groups.iter_mut().flatten() {
            *name = match *name {
                "NumVampirePerks" => "Vampire Perks",
                "NumWerewolfPerks" => "Werewolf Perks",
                "StalhrimItemsCrafted" => "Stalhrim Items Crafted",
                "Thieves' Guild Quests Completed" => "Thieves Guild Quests Completed",
                n => n,
            };
        }
        Some(groups)
    }
}
