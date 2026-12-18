# Skyrim Tracker Extreme

Skyrim Tracker Extreme (STE) is a Windows desktop app that tracks completion in Skyrim Special Edition and Anniversary Edition. It reads Skyrim save files (`.ess`) without modifying them and compares progress between saves. This repository contains the Rust parser, Tauri desktop app, web interface and tracking tables.

[Downloads](https://www.nexusmods.com/skyrimspecialedition/mods/193801) · [User manual](docs/README.txt) · [Build requirements](BUILD.md) · [Changelog](CHANGELOG.md) · [Add-on Kit](https://github.com/insighttt7/ste-addons-kit)

## Repository guide

1. [Repository structure](#repository-structure)
2. [Architecture](#architecture)
3. [Tables](#tables)
4. [File formats](#file-formats)
5. [Building](#building)
6. [Command-line parser](#command-line-parser)
7. [License](#license)

## Repository structure

```text
skyrim-tracker-extreme/
├── ste-core/                    save parser (Rust, standard library only)
│   └── src/
│       ├── parse/
│       │   ├── mod.rs           parser entry points and progress stages
│       │   ├── types.rs         shared record keys, results and errors
│       │   ├── tables.rs        CSV table loading and row keys
│       │   ├── save/            ESS layout, plugins and binary records
│       │   ├── trackers/        category logic, storage and statistics
│       │   ├── output/          tracker JSON and rule facts
│       │   └── tests.rs         parser progress and error reporting
│       ├── rules.rs             rule validation and saved anchor facts
│       └── bin/ste-parse.rs     command-line parser
├── src-tauri/                   desktop application
│   ├── src/main.rs              window, file dialogs, settings and parser calls
│   ├── src/shim.js              interface bridge to Tauri
│   ├── build.rs                 prepares the embedded web assets
│   └── tauri.conf.json          application configuration
├── web/
│   ├── ste.html                 page markup and asset order
│   ├── css/                     stylesheets
│   ├── js/                      interface scripts, including Save Details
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

`ste-core` reads the save and produces tracker JSON containing category progress, character data, statistics, item storage locations and facts used by the rules. It is shared by the desktop application and the command-line parser.

`src-tauri` handles the application window and files. Its `shim.js` connects the interface to the Rust commands. The page builds its lists from the CSV tables, fills them with the parser's results and evaluates the rules through `web/rules.js`.

The interface, fonts, images and base tables are embedded in the executable. `src-tauri/build.rs` assembles the CSS and JavaScript in the order specified by `web/ste.html` and writes the generated assets to `src-tauri/gen-web/`.

## Tables

The [table reference](tables/README.md) lists the headers, key formats and rule conditions. The folder contains 13 CSV files. The nine `*_tracker.csv` files define the category entries and their grouping. Four supporting tables supply additional data.

| File | Purpose |
|---|---|
| `collectibles_houses.csv` | Home cells, containers and mannequins used for item tracking. |
| `map_markers.csv` | Map marker data used to determine location discovery. |
| `stats_forms.csv` | Record names and spell schools used by the statistics parser. |
| `rules.csv` | Conditions that adjust row status and whether a row counts. |

Entries have stable keys shared by the parser and interface. Their displayed names and positions are separate from those identities. The CSV sequence and grouping fields determine how the lists are arranged.

Rules are evaluated against facts from the save. Each rule describes one action, and a stage condition matches the exact saved stage.

To track a mod's quests, locations or other content without editing the base tables, use the [STE Add-on Kit](https://github.com/insighttt7/ste-addons-kit). The kit includes SSEEdit export scripts and CSV templates. See the [example add-on](https://github.com/insighttt7/ste-addons-kit/blob/main/example/addons/ste-test/readme.txt) to get started.

## File formats

Base CSV files use **UTF-8 without BOM**, `;` between columns and `~` between list entries. A literal `|` can be part of a row key. Column names are case-sensitive. The desktop CSV export includes a UTF-8 BOM for spreadsheet readers.

## Building

[BUILD.md](BUILD.md) lists the Windows build requirements. `build.bat` builds the application and creates the release archive under `dist/`.

## Command-line parser

To work with save data outside the desktop app, build just [ste-parse](ste-core/src/bin/ste-parse.rs) from the repository root. This requires the Rust toolchain described in [BUILD.md](BUILD.md).

```powershell
cargo build --release -p ste-core --bin ste-parse
```

Pass the save path and the folder containing the 13 CSV files. Replace the example path with your own.

```powershell
.\target\release\ste-parse.exe "path\to\save.ess" tables
```

By default, the parser writes `save.tracker.json` beside `save.ess`. To keep exports elsewhere, supply a third argument. The parser refuses to overwrite an existing file by default. Append `--replace` to replace a previous STE JSON export.

```powershell
.\target\release\ste-parse.exe "path\to\save.ess" tables ".\progress.json"
```

The [JSON output](ste-core/src/parse/output/mod.rs) uses the format identifier `skyrim-tracker/2`. For quest diagnostics, inspect `questStages` and `questStageStates`. For item locations, look up the row key in `storage.books` or `storage.collectibles`.

The CLI reads the supplied CSV files on each run. The desktop app uses embedded tables, applies [tracking rules](web/rules.js) and includes locally stored Mark ticks. These steps can change the progress shown in the final checklist.

## License

Copyright (c) 2026 Alexey Insight. All rights reserved. See [LICENSE.txt](LICENSE.txt) for the terms and [THIRD_PARTY_NOTICES.txt](docs/THIRD_PARTY_NOTICES.txt) for third-party credits and licenses.
