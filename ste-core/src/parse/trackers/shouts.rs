use crate::parse::trackers::{Learned, TrackerContext, learned_forms};

pub(in crate::parse) fn track_shouts(ctx: &TrackerContext) -> Result<Learned, String> {
    learned_forms(ctx, "shouts_tracker.csv", &ctx.forms.shout_forms)
}
