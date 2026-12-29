# Desktop IPC

Skyrim Tracker Extreme uses Tauri inter-process communication (IPC) to exchange commands, replies and events between the WebView2 interface and the Rust shell.

## Contents

1. [Architecture](#architecture)
2. [Commands](#commands)
3. [Save loading](#save-loading)
4. [Interface transitions](#interface-transitions)
5. [Settings](#settings)
6. [Error handling](#error-handling)
7. [Development checks](#development-checks)

## Architecture

The Rust shell opens native dialogs, reads saves on a worker thread and keeps the accepted save in memory. The interface requests operations and renders their results. File paths stay in Rust. The interface receives the save file name.

| Source | Responsibility |
|---|---|
| [web/ipc.ts](../web/ipc.ts) | TypeScript declarations for commands, events, settings and progress reports |
| [shim.ts](../src-tauri/src/shim.ts) | Connects the page to Tauri and maps browser storage operations to settings commands |
| [src-tauri/src/ipc.ts](../src-tauri/src/ipc.ts) | Handles load events, validates replies and acknowledges save sessions |
| [loading.rs](../src-tauri/src/loading.rs) | Defines the Rust load protocol and manages pending and accepted saves |

The desktop app extends the [command-line parser](../README.md#command-line-parser) payload with an `engine` object. It contains the session ID, row progress, totals, comparison data, statistics, form and storage lookups, and rule errors. Both payloads use the `skyrim-tracker/2` format. Importing CLI JSON in a browser does not create a native save session.

## Commands

[main.rs](../src-tauri/src/main.rs) registers the commands. See the `Commands` interface in [web/ipc.ts](../web/ipc.ts) for argument and return types.

| Command | Purpose |
|---|---|
| `load_save` | Choose a save or reload the accepted save with a new list of disabled add-ons. |
| `finish_save` | Accept or discard a pending save for a matching operation and session. |
| `mark_progress` | Recalculate [progress](../src-tauri/src/progress.rs) with the supplied manual marks. A session mismatch returns `null`. |
| `export_csv` | [Export incomplete entries](../src-tauri/src/export.rs) from the accepted session or write CSV text supplied by the interface. |
| `set_setting` | Update or remove one page setting. |
| `zoom_changed` | Derive and remember the page zoom from the device pixel ratio and display scale. |
| `set_zoom` | Apply a zoom factor to the webview. |
| `log_rule_errors` | Write rule diagnostics to `data/error.log`. |
| `open_data_folder` | Open the application data directory in Explorer. |
| `open_nexus_page` | Open the mod page on Nexus Mods. |
| `page_ready` | Reveal the native window at startup, independently of save loading. |
| `toggle_fullscreen` | Switch the application window into or out of fullscreen mode. |

## Save loading

### Requests and events

Each `load_save` call carries an `operation` number and a request. The bridge assigns a new operation number to each load so it can match events and the final reply. Rust assigns a `session` number to a parsed save. Once accepted, that session identifies the snapshot used for reloads, manual marks and session-based CSV export.

| Action | Request | Interface behavior |
|---|---|---|
| Open a save | `choose` | Subscribe to `ste-load` before invoking Rust. Show progress after file selection. |
| Open with Fast Loading | `choose` | Use the same subscription and request. Keep the current view until the result arrives and skip progress playback. |
| Toggle an add-on | `reload` with `session` and `off` | Reuse the accepted file path and pass the proposed list of disabled add-on IDs. Skip the progress subscription. |

Rust serializes save loading, CSV export and opening the data folder with a shared guard. If another operation holds the guard, the request returns `busy`. Cancelling the file picker returns `cancelled`. Neither starts playback.

Rust emits `ste-load` events for both request modes. A `start` event carries the file name. A `stage` event carries a loading step from 0 through 13. The bridge accepts stages only after `start`, in increasing order, for the active operation. It ignores late events and invalid stages.

### Reply and acknowledgement

The command returns one reply with `operation`, `name`, `settingsSaved` and `status`. The file name lets the bridge start playback even if the reply arrives before the first event.

| Status | Additional fields | Result |
|---|---|---|
| `cancelled` | None | Restore the previous interface state. |
| `busy` | None | Leave the current save unchanged. |
| `error` | `kind`, `stage` | Report the [load failure](#error-handling). |
| `ready` | `session`, `json` | Validate the pending save before accepting it. |

1. Rust keeps the pending save separate from the last accepted snapshot.
2. The bridge checks the reply, parses the JSON string and verifies the format, required objects and arrays, and the match between `engine.session` and the positive reply session ID.
3. The bridge calls `finish_save` with `operation`, `session` and `accept`. A matching pair can be consumed only once. If payload validation fails, the bridge requests rejection.
4. Acceptance replaces the snapshot used for the next comparison. Rejection discards the pending save. A new load clears any abandoned candidate before choosing or reloading a file.

The bridge waits up to 30 seconds for a `reload` reply. A timeout leaves the native worker running with its guard until it finishes. The bridge rejects a late `ready` result. This deadline does not apply to the file picker or to `finish_save`.

## Interface transitions

[LoadState](../web/ts/load-state.ts) tracks the visible operation and the last rendered save. [TrackerLoader](../web/ts/loader.ts) controls playback and error presentation. Rust can accept a save before the interface finishes rendering it. A rendering failure after acceptance does not roll back the Rust snapshot.

| From | Action | To |
|---|---|---|
| Idle, Ready, Error | F4, Ctrl+O or file button | Loading, including the picker |
| Loading | Cancel or busy | Original phase with the previous save and panels |
| Loading | Successful render and reveal | Ready |
| Ready with a live session | Toggle an available add-on | Reloading, including the optional cover animation |
| Reloading | Success or busy | Ready, keeping F5 history |
| Loading or Reloading | Failure | Error, retaining the previous view if available |
| Error with a previous save | Back | Ready without another request |

During loading and reload, the interface blocks repeated file requests, add-on changes, Mark edits, file tools and opening F7. Once the operation has a file name, F6 is available and F5 can open an existing comparison. On failure, focus moves to Back or Choose unless the settings or comparison panel stays open.

After a successful reload, [settings.ts](../web/ts/settings.ts) persists the new disabled add-on list. A failed or busy reload leaves the stored list unchanged.

## Settings

The shell supplies the initial page settings at startup. [state.rs](../src-tauri/src/state.rs) validates each `set_setting` key and value against the following `PageSettings` fields. Passing `null` removes any key except `theme`. The shell rejects invalid theme writes, including `null`. On startup, a missing or unrecognised theme defaults to `dragonbone`.

| Value type | Keys |
|---|---|
| `stalhrim`, `dragonbone` or `dwemer` | `theme` |
| String | `tab`, `dense`, `eid`, `lang` |
| Boolean | `fast_loading`, `ui_animations`, `skia_graphite` |
| Array of nonempty strings | `addons_off` |
| Character names mapped to arrays of nonempty strings | `marks` |
| String keys mapped to strings | `filters` |

The shell manages the settings file version, window geometry, zoom and last save directory separately. The persistent settings format is version 2.

## Error handling

Rust returns a `kind` and a loading `stage` with `status=error`. The bridge also detects failures locally.

| Value | Origin | Meaning |
|---|---|---|
| `read` | Rust | The file could not be opened or read. |
| `not_save` | Rust | The file does not look like a Skyrim save. |
| `corrupt` | Rust | The parser could not read the initial save data. |
| `category` | Rust | The parser failed while reading a tracking category. |
| `table` | Rust | A tracker table could not be processed. |
| `stale` | Rust or bridge | The requested reload session is no longer current, or Rust rejected the acknowledgement. |
| `unknown` | Rust or interface | An unexpected failure occurred, including an invalid reply or a rendering exception. |
| `timeout` | Bridge | The reload deadline expired. |
| `busy` | Rust or bridge | An operation is already active. The interface restores the previous phase without showing a load error. |

`busy` is a separate reply status. `timeout` exists only in the bridge. Neither is a Rust error kind. A false `settingsSaved` value warns that the selected folder could not be saved and leaves the load outcome unchanged.

## Development checks

After changing the protocol, keep the Rust handlers, TypeScript declarations and runtime checks in sync. Run the [project checks](../BUILD.md#run-checks), then verify the affected paths in WebView2.

- Open a save with Fast Loading off and on. Check that both modes display the same progress totals.
- Cancel the picker and try an invalid file. Verify that cancellation preserves the current view and Back restores the previous save after an error.
- Open a second save, then toggle an available add-on. Verify that the reload preserves the F5 comparison and that the add-on selection survives a restart.
- Change a manual mark and export incomplete entries. Verify that both operations use the current save.
