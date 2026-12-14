use crate::parse::trackers::{Learned, TrackerContext, learned_forms};

pub(in crate::parse) fn track_enchanting(ctx: &TrackerContext) -> Result<Learned, String> {
    learned_forms(ctx, "enchanting_tracker.csv", &ctx.forms.ench_forms)
}
