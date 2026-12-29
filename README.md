<h1 align="center">Skyrim Tracker Extreme</h1>

<p align="center">A completion tracker for Skyrim Special Edition and Anniversary Edition.</p>

<div align="center">

[![Nexus Mods](https://img.shields.io/badge/Nexus_Mods-B95216?style=flat)](https://www.nexusmods.com/skyrimspecialedition/mods/193801) [![Changelog](https://img.shields.io/github/v/tag/insighttt7/skyrim-tracker-extreme?sort=semver&label=Changelog&color=24746B&style=flat)](CHANGELOG.md) [![Add-on Kit](https://img.shields.io/badge/Add--on_Kit-343941?style=flat&logo=github&logoColor=white)](https://github.com/insighttt7/ste-addons-kit)

</div>

Skyrim Tracker Extreme is a Windows desktop app that reads Skyrim `.ess` save files without modifying them. It tracks completed entries and compares progress between saves.

## Contents

1. [Documentation](#documentation)
2. [Repository structure](#repository-structure)
3. [Architecture](#architecture)
4. [Tables](#tables)
5. [File formats](#file-formats)
6. [Runtime files](#runtime-files)
7. [Building](#building)
8. [Command-line parser](#command-line-parser)
9. [License](#license)

## Documentation

| Guide | Topics |
|---|---|
| [User guide](docs/README.txt) | Installation, controls, tracking requirements and troubleshooting |
| [Building on Windows](BUILD.md) | Prerequisites, tests and packaging |
| [Tracking tables](tables/README.md) | CSV formats, row keys and tracking rules |
| [Save parser](docs/PARSER.md) | ESS parsing, quest stages and JSON output |
| [Desktop IPC](docs/IPC.md) | Commands and events between Rust and the WebView2 interface |

## Repository structure

<details>
<summary>View the directory tree</summary>

```text
skyrim-tracker-extreme/
├── ste-core/                    parser and progress engine (Rust standard library)
│   └── src/
│       ├── engine/              rules, progress, comparison, search and export
│       ├── parse/
│       │   ├── model.rs         typed save facts
│       │   ├── facts.rs         conversion from parser results
│       │   ├── mod.rs           parser entry points and progress stages
│       │   ├── types.rs         shared record keys, results and errors
│       │   ├── tables.rs        CSV table loading and row keys
│       │   ├── save/            ESS layout, plugins and binary records
│       │   ├── trackers/        category logic, storage and statistics
│       │   ├── output/          tracker JSON and rule facts
│       │   └── tests.rs         parser progress and error reporting
│       ├── addons.rs            add-on manifests and table validation
│       ├── merge.rs             base and add-on table merging
│       ├── rules.rs             rule definitions and validation
│       └── bin/ste-parse.rs     command-line parser
├── src-tauri/                   desktop application
│   ├── src/main.rs              desktop setup and command registration
│   ├── src/loading.rs           file selection and save sessions
│   ├── src/progress.rs          progress reports and manual marks
│   ├── src/export.rs            CSV export and file selection
│   ├── src/paths.rs             executable and data directory resolution
│   ├── src/logging.rs           diagnostic log and rule errors
│   ├── src/resources.rs         embedded tables, add-ons and translations
│   ├── src/state.rs             application state and settings
│   ├── src/window.rs            WebView2 configuration and window startup
│   ├── src/ipc.ts               typed load requests and reply validation
│   ├── src/shim.ts              interface bridge to Tauri
│   ├── build_support/ui.cts     local TypeScript compiler setup and invocation
│   ├── build.rs                 embedded web asset assembly
│   └── tauri.conf.json          application configuration
├── web/
│   ├── ste.html                 page markup and asset order
│   ├── css/                     stylesheets
│   ├── ts/                      interface state, controls and rendering
│   ├── ipc.ts                   shared command, event and settings types
│   ├── types.d.ts               browser and application declarations
│   ├── rules.ts                 rules for imported JSON
│   ├── fonts/                   embedded typefaces
│   └── bg/                      theme images
├── tables/                      CSV tracking tables and rules
├── tests/                       interface regression tests
├── docs/                        documentation and third-party notices
├── .github/workflows/
│   └── build.yml                manual Windows build workflow
├── Cargo.toml                   workspace and release build settings
├── Cargo.lock                   pinned Rust dependency versions
├── package.json                 development dependencies and npm scripts
├── package-lock.json            pinned npm dependency versions
├── tsconfig.json                strict interface checks
├── tsconfig.node.json           strict build script and test checks
├── build.bat                    Windows build and release packaging
├── BUILD.md
├── CHANGELOG.md
└── LICENSE.txt
```

</details>

## Architecture

The Cargo workspace contains two packages. [ste-core](ste-core/src/) uses only the Rust standard library. [src-tauri](src-tauri/src/) provides the Tauri desktop app and hosts the interface in Microsoft Edge WebView2.

The desktop app and [command-line parser](#command-line-parser) share the same [ESS parser](ste-core/src/parse/). It reads the plugin list, resolves record IDs and extracts character data, quest stages, statistics and item storage locations. The [parser reference](docs/PARSER.md) describes how the parser represents each category, including cases where a record's status is unknown.

The desktop [progress engine](ste-core/src/engine/) works directly with these Rust structures. It applies tracking rules and manual marks, calculates totals and prepares CSV exports. Save comparison requires matching character names and different save numbers. It skips manual marks and entries whose status cannot be determined in both saves.

The app reads saves on a worker thread. Rust keeps the [pending save](src-tauri/src/loading.rs) separate from the last accepted snapshot. The [TypeScript bridge](src-tauri/src/ipc.ts) validates the reply and calls `finish_save` with the operation and session IDs. Only a matching acknowledgement can replace the snapshot used for comparisons, manual updates and exports. Cancellation, a parse failure or a rejected reply leaves the previous snapshot intact.

[web/ipc.ts](web/ipc.ts) defines the command, event and settings types. The [IPC reference](docs/IPC.md) describes the loading sequence and error handling. For imported tracker JSON, the browser interface evaluates rules using [web/rules.ts](web/rules.ts).

## Tables

The [table reference](tables/README.md) lists the headers, key formats and rule conditions. The folder contains 13 CSV files. The nine `*_tracker.csv` files define category entries and their grouping. Four supporting tables supply additional data.

| File | Purpose |
|---|---|
| `collectibles_houses.csv` | Home cells, containers and mannequins used for item tracking. |
| `map_markers.csv` | Map marker data used to determine location discovery. |
| `stats_forms.csv` | Record names and spell schools used by the statistics parser. |
| `rules.csv` | Conditions that adjust row status and whether a row counts. |

Each entry has a stable key within its category. Keep the key when renaming or moving a row so that rules, translations and manual marks still refer to the same entry. A row can cover several records. For example, discovering either map marker for Reachwind Eyrie completes the same location entry.

Rules test facts from the save. One rule's result cannot trigger another. A `stage` condition matches the highest recorded stage exactly, while a quest's `StageOverrides` threshold also matches higher stages. An unknown completion state satisfies neither `done` nor `not_done`.

Add-ons extend or override tracking entries without changing the base tables. STE [validates add-ons](ste-core/src/addons.rs) at startup. For each save, it selects enabled add-ons whose plugins are present and whose dependencies are active. The [merge logic](ste-core/src/merge.rs) processes full plugins first, then light plugins, in the order recorded for each group. When several add-ons replace the same row, the later plugin takes precedence.

Add-on tables follow the same [CSV conventions](tables/README.md#files-and-format) as the base tables. The [STE Add-on Kit](https://github.com/insighttt7/ste-addons-kit) provides templates and SSEEdit export scripts.

## File formats

Base CSV files use **UTF-8 without BOM**, `;` between columns and `~` between list entries. A literal `|` can be part of a row key. Column names are case-sensitive. The desktop CSV export includes a UTF-8 BOM for spreadsheet readers.

Keep hexadecimal IDs as text to preserve leading zeros. The tables and the [search engine](ste-core/src/engine/search.rs) distinguish four identifiers.

| Identifier | Meaning |
|---|---|
| `FormID` | Full record ID in the save. For full plugins, the high byte selects the plugin. For light plugins, the `FE` prefix is followed by a 12-bit plugin index and a 12-bit local ID. |
| `LocalID` | Record ID within a plugin. The pair `Dragonborn.esm:0143E3` identifies the Beast Stone map marker independently of load order. |
| `EditorID` | Text identifier assigned to a game record, such as `MQ101` for Unbound. |
| `Key` | Stable identity of a checklist row within a category. Some tables use the record's `EditorID` directly as the row key. |

Translation files in `lang/` use `ste-lang/1` and map row keys to localized names by category. Each add-on has its own directory under `addons/` with an `addon.json` manifest (`ste-addon/1`). Both directories are relative to the executable.

An add-on can include partial translations beside `addon.json`. For example, `addons/my-addon/de.json` can translate a quest from that add-on's CSV.

```json
{
  "format": "ste-lang/1",
  "code": "DE",
  "name": "German",
  "rows": {
    "quests": { "MQ101": "Entfesselt" }
  }
}
```

Use a lowercase two-letter filename matching the uppercase language code. Copy the exact `Key` from the category's CSV, or `EditorID` if it has no `Key` column. STE adds the add-on ID internally. English names stay in the CSV.

A language appears in F6 even without a main pack if at least one translation matches an installed, valid add-on row. The main pack supplies the language name when available. Otherwise the first matching add-on in folder order supplies it. Only the winning row's translation applies. An eligible base translation can fill a gap, followed by the English name. Invalid translation files are logged separately and leave the add-on enabled.

## Runtime files

The executable embeds the compiled interface, fonts, backgrounds and base tables. STE loads translations and add-ons from disk at startup. The following tree shows the portable package with the default data directory and both runtime files present.

```text
Skyrim Tracker Extreme/
├── Skyrim Tracker Extreme.exe
├── addons/
│   └── README_addons.txt
├── lang/
│   └── README_lang.txt
├── data/                       created at runtime
│   ├── settings.json
│   └── error.log
├── README.txt
├── LICENSE.txt
└── THIRD_PARTY_NOTICES.txt
```

At startup, [paths.rs](src-tauri/src/paths.rs) creates each candidate directory if needed and tests whether it can write a temporary file there. STE uses the first writable location in this order.

1. `data` beside the executable
2. `%LOCALAPPDATA%\Skyrim Tracker Extreme` if `LOCALAPPDATA` is set
3. `Skyrim Tracker Extreme` under the system temporary directory

If all three checks fail, STE falls back to the temporary directory itself. The choice of data directory affects only settings and diagnostics. The paths to `lang/` and `addons/` stay relative to the executable.

- `settings.json` stores preferences, window geometry, disabled add-on IDs and manual marks grouped by character name. The `theme` field records which of the three themes is selected. [state.rs](src-tauri/src/state.rs) writes changes to a temporary file in the same directory and renames it to `settings.json`.
- `error.log` is created on the first diagnostic write. [logging.rs](src-tauri/src/logging.rs) appends timestamped entries for errors and warnings, including invalid add-ons, unreadable translations and conflicting rules.

## Building

[BUILD.md](BUILD.md) lists the Windows build requirements and [test commands](BUILD.md#run-checks). Run `.\build.bat` from the repository root to build the desktop app and create the versioned ZIP under `dist/`.

The desktop build uses Node.js and npm to compile strict TypeScript. [build.rs](src-tauri/build.rs) assembles the interface in the order specified by [web/ste.html](web/ste.html). Edit the sources under `web/` and rebuild after changing the interface or embedded tables.

| Generated directory | Contents |
|---|---|
| `node_modules/` | Local TypeScript compiler and Node.js types. [ui.cts](src-tauri/build_support/ui.cts) runs `npm ci` if the compiler is missing. |
| `.ste-js/` | JavaScript emitted by `npm run build` and used by the interface tests. |
| `target/` | Default Cargo output directory for compiled binaries and intermediate files, including the desktop build's TypeScript output. |
| `src-tauri/gen/` | Tauri-generated configuration schemas and permission manifests. |
| `src-tauri/gen-web/` | Assembled page, rules and assets that Tauri embeds in the executable. |
| `dist/` | Portable application directory and ZIP created by `build.bat`. |
| `out/` | Files collected for the build artifact by the [GitHub Actions workflow](.github/workflows/build.yml). |

The portable app runs on 64-bit Windows 10 or 11 with the WebView2 Runtime. It does not require Rust, Node.js or npm.

## Command-line parser

To work with save data outside the desktop app, build just [ste-parse](ste-core/src/bin/ste-parse.rs) from the repository root. This requires the Rust toolchain described in [BUILD.md](BUILD.md).

```powershell
cargo build --release --locked -p ste-core --bin ste-parse
```

Pass the save path and the folder containing the 13 CSV files. Replace the example path with your own.

```powershell
.\target\release\ste-parse.exe "path\to\save.ess" tables
```

By default, the parser writes `save.tracker.json` beside `save.ess`. Supply a third argument to choose a different output path.

```powershell
.\target\release\ste-parse.exe "path\to\save.ess" tables ".\progress.json"
```

The parser refuses to overwrite an existing file by default. Append `--replace` as the last argument to replace a previous export at the default or explicit path. STE only replaces an existing file if it is a regular `.json` file with the expected STE export prefix.

The [JSON output](ste-core/src/parse/output/mod.rs) uses the format identifier `skyrim-tracker/2`. Inspect `questStages` and `questStageStates` for quest diagnostics. For stored items, look up the row key in `storage.books` or `storage.collectibles`.

The CLI reads the supplied CSV files on each run and exports the facts it extracts from the save. The desktop app uses embedded tables, merges applicable add-ons, applies [tracking rules](ste-core/src/engine/rules.rs) and includes locally stored Mark ticks. These steps can change the progress shown in the final checklist.

| Exit code | Meaning |
|---|---|
| `0` | The parser wrote the JSON file successfully. |
| `1` | Invalid arguments or a failure to read the save or a required table. |
| `2` | Parsing failed. The error message includes the processing stage. |
| `3` | The parser could not write the output file or refused to overwrite it. |

## License

Copyright (c) 2026 Alexey Insight. All rights reserved. See [LICENSE.txt](LICENSE.txt) for the terms and [THIRD_PARTY_NOTICES.txt](docs/THIRD_PARTY_NOTICES.txt) for third-party credits and licenses.
