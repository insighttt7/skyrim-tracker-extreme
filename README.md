# Skyrim Tracker Extreme

Source code for the Skyrim Special Edition / Anniversary Edition completion tracker. The project consists of a Rust save parser, a Tauri desktop application, an HTML/CSS/JavaScript interface and CSV tracking tables.

[Downloads](https://www.nexusmods.com/skyrimspecialedition/mods/193801) | [User manual](docs/README.txt) | [Build requirements](BUILD.md) | [Changelog](CHANGELOG.md)

## Contents

1. [Repository structure](#repository-structure)
2. [Architecture](#architecture)
3. [Tables](#tables)
4. [File formats](#file-formats)
5. [Building](#building)
6. [Add-ons](#add-ons)
7. [License](#license)

## Repository structure

```text
skyrim-tracker-extreme/
├── ste-core/                    save parser (Rust, standard library only)
│   └── src/
│       ├── parse.rs             save records and tracker JSON output
│       ├── rules.rs             rule validation and saved anchor facts
│       ├── addons.rs            add-on loading and validation
│       ├── merge.rs             base and add-on table merging
│       └── bin/ste-parse.rs      command-line parser
├── src-tauri/                   desktop application
│   ├── src/main.rs              window, file dialogs, settings and parser calls
│   ├── src/shim.js              interface bridge to Tauri
│   ├── build.rs                 prepares the embedded web assets
│   └── tauri.conf.json          application configuration
├── web/
│   ├── Skyrim_Tracker_v15.html  tracker page and interface logic
│   ├── rules.js                 evaluates rules against saved facts
│   ├── fonts/
│   └── bg/                      theme images
├── tables/                      CSV tracking tables and rules
├── docs/                        documentation and third-party notices
├── .github/workflows/
│   └── build.yml
├── Cargo.toml                   workspace and release build settings
├── Cargo.lock                   pinned dependency versions
├── build.bat                    Windows build and release packaging
├── BUILD.md
├── CHANGELOG.md
└── LICENSE.txt
```

## Architecture

`ste-core` reads the save and produces tracker JSON containing category progress, character data, statistics and facts used by the rules. It is shared by the desktop application and the command-line parser.

`src-tauri` handles the application window and files. Its `shim.js` connects the interface to the Rust commands. The page builds its lists from the CSV tables, fills them with the parser's results and evaluates the rules through `web/rules.js`.

The interface, fonts, images and base tables are embedded in the executable. `src-tauri/build.rs` prepares the web assets under `src-tauri/gen-web/` during compilation; that directory is generated build output.

## Tables

`tables/` contains 13 CSV files. The nine `*_tracker.csv` files define the category entries and their grouping. Four supporting tables provide the remaining data:

| File | Purpose |
|---|---|
| `collectibles_houses.csv` | Home cells, containers and mannequins used for item tracking. |
| `MapMarkerExport.csv` | Map marker data used to determine location discovery. |
| `stats_forms.csv` | Record names and spell schools used by the statistics parser. |
| `rules.csv` | Conditions that adjust row status and whether a row counts. |

Entries have stable keys shared by the parser and interface. Their displayed names and positions are separate from those identities. The CSV sequence and grouping fields determine how the lists are arranged.

Rules are evaluated against facts from the save. Each rule describes one action, and a stage condition matches the exact saved stage.

## File formats

Source text, CSV and JSON files use **UTF-8 without BOM**. CSV tables use `;` between columns and `|` between multiple values in most fields. In `rules.csv`, `KeyRL` uses `~` between target keys. The header row defines the columns; column names are case-sensitive.

Add-on manifests and parser output use standard JSON syntax.

## Building

[BUILD.md](BUILD.md) lists the Windows build requirements. `build.bat` builds the application and creates the release archive under `dist/`.

The command-line parser reads a save using the supplied table folder and writes tracker JSON without opening the desktop application:

```text
target\release\ste-parse.exe "path\to\save.ess" tables
```

## Add-ons

The embedded tables describe vanilla Skyrim SE / AE. Add-ons supply data for mods or adjust existing entries. Loading and validation are handled by `addons.rs`; `merge.rs` combines the tables for the interface and the loaded save.

The separate **USSEP - Compatibility** add-on is an example of patch-specific changes kept outside the base tables.

The [STE Add-on Kit](https://github.com/insighttt7/ste-addons-kit) contains the add-on documentation, schemas, templates and export tools.

## License

Copyright (c) 2026 Alexey Insight. All rights reserved. See [LICENSE.txt](LICENSE.txt) for the terms and [THIRD_PARTY_NOTICES.txt](docs/THIRD_PARTY_NOTICES.txt) for third-party credits and licenses.
