//! skyrim tracker extreme save parser using only the standard library

pub mod addons;
pub mod engine;
mod inflate;
mod lz4;
pub mod merge;
mod parse;
mod pycsv;
mod pyjson;
mod reader;
pub mod rules;

pub use parse::{
    CSV_ORDER, ParseError, STAGE_NAMES, Tables, extract_facts, model, parse_save, parse_save_with_addons,
    parse_save_with_diagnostics,
};
