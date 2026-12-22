use crate::parse::model::RowFact;
use crate::parse::save::actor::{PlayerVitals, parse_achr_actor_data, parse_npc_base_spells};
use crate::parse::tables::read_table;
use crate::parse::trackers::{TrackerContext, learned_rows};
use crate::parse::types::PKSet;

pub(in crate::parse) struct Spells {
    pub(in crate::parse) rows: Vec<RowFact>,
    pub(in crate::parse) learned: PKSet,
    pub(in crate::parse) spells_list_ok: bool,
    pub(in crate::parse) player_vitals: Option<PlayerVitals>,
}

pub(in crate::parse) fn track_spells(ctx: &TrackerContext) -> Result<Spells, String> {
    let pl = ctx.pl;
    let spells_rows = read_table(ctx.tables, "spells_tracker.csv", false)?;
    let mut learned = PKSet::new();
    let mut spells_list_ok = false;
    let mut player_vitals = None;
    if let Some((idx, kind)) = ctx.forms.achr_player {
        let cf = &ctx.forms.achr_forms[idx];
        if let Ok(payload) = cf.payload()
            && let Some(actor) = parse_achr_actor_data(&payload, cf.change_flags, kind)
        {
            player_vitals = actor.vitals;
            spells_list_ok = !actor.spells.is_empty();
            for raw in actor.spells {
                let (p, l, _) = pl.resolve_lc(raw);
                if pl.resolve(raw).0.is_none() {
                    continue;
                }
                learned.add(p, l);
            }
        }
    }
    if let Some(cf) = &ctx.forms.npc_player
        && let Ok(payload) = cf.payload()
    {
        for raw in parse_npc_base_spells(&payload, cf.change_flags) {
            if pl.resolve(raw).0.is_none() {
                continue;
            }
            let (p, l, _) = pl.resolve_lc(raw);
            learned.add(p, l);
        }
    }

    let spells_final = learned_rows(&spells_rows, &learned)?;

    Ok(Spells { rows: spells_final, learned, spells_list_ok, player_vitals })
}
