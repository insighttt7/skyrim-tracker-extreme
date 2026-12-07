//! Skyrim Tracker Extreme save parser. Standard library only.

pub mod addons;
pub mod merge;
pub mod rules;
mod inflate;
mod lz4;
mod parse;
mod pycsv;
mod pyjson;
mod reader;

pub use parse::{parse_save, parse_save_with_addons, ParseError, Tables, CSV_ORDER, STAGE_NAMES};
