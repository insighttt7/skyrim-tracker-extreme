# Save parser and JSON format

Skyrim Tracker Extreme reads Skyrim saves (`.ess`) and produces a `SaveFacts` value. This reference describes how the parser represents those facts in Rust and exports them as `skyrim-tracker/2` JSON. The examples show excerpts from the output.

## Contents

1. [Architecture](#architecture)
2. [Parsing stages](#parsing-stages)
3. [JSON structure](#json-structure)
4. [Category results](#category-results)
5. [Quest stages](#quest-stages)
6. [Rule facts](#rule-facts)
7. [Player and plugins](#player-and-plugins)
8. [Statistics](#statistics)
9. [Storage](#storage)
10. [Add-ons](#add-ons)

## Architecture

[`ste_core::extract_facts`](../ste-core/src/parse/mod.rs) reads the save bytes, file name, base [tables](../tables/README.md), available add-ons and disabled add-on IDs. Separate callbacks report progress and nonfatal warnings. The returned [`SaveFacts`](../ste-core/src/parse/model.rs) owns its data, so callers can release the input buffers and tables immediately.

The Rust functions `parse_save`, `parse_save_with_addons` and `parse_save_with_diagnostics` use the same extraction path and [`SaveFacts::to_tracker_json`](../ste-core/src/parse/output/mod.rs). The [command-line parser](../README.md#command-line-parser) calls `parse_save` with the supplied table directory.

The desktop app builds a snapshot from the extracted facts. It [adds the engine report](../src-tauri/src/loading.rs) to the serialized result for [desktop IPC](IPC.md). Manual marks and rule effects can change the displayed progress while the original category results remain available.

## Parsing stages

The progress callback reports the following steps in order. A fatal `ParseError` carries the stage, a message and a `table_error` flag. Nonfatal warnings are separate from the JSON output.

| Stage | Work |
|---|---|
| 0 | Read base rules, validate their targets and parse the save header. |
| 1 | Decompress the save body. |
| 2 | Read full and light plugin lists. |
| 3 | Read the save layout, merge applicable tables, prepare quest and location lookups and read ChangeForms. |
| 4 | Resolve quest candidates, flags and stages. |
| 5 | Resolve location markers. |
| 6 | Read learned spells and player vitals. |
| 7 | Resolve learned Words of Power. |
| 8 | Resolve learned enchantments. |
| 9 | Determine learned ingredient effects. |
| 10 | Resolve perks and spell-backed abilities. |
| 11 | Scan storage once for collectibles and books, then evaluate collectible requirements. |
| 12 | Evaluate books using the shared scan. |
| 13 | Collect statistics and rule facts, validate category keys and experience values, and assemble `SaveFacts`. |

Errors while preparing merged rules, quest tables or location tables are reported at stage 0 even when detected after plugin selection. JSON serialization errors use stage 13.

## JSON structure

| Top-level field | Contents | Presence |
|---|---|---|
| `format` | `"skyrim-tracker/2"` | Always |
| `save` | `file`, `number`, `version` and `formVersion` | Always |
| `player` | [Character, vitals and calendar](#player-and-plugins) | Always |
| `plugins` | Full and light plugin lists | Always |
| `categories` | [Results by tracker category](#category-results) | Always |
| `stats` | [Statistics](#statistics) or `null` | Always |
| `ruleFacts` | [Source facts by rule ID](#rule-facts) | When rules are present |
| `storage` | [Collectible and book matches](#storage) | Always |
| `questStages` | [Unique stage numbers](#quest-stages) by quest record | Always |
| `questStageStates` | Saved stage and status pairs by quest record | Always |
| `addons` | [Active add-ons and hidden keys](#add-ons) | When the parser runs the add-on merge |
| `engine` | Session, calculated progress, comparison and lookups | Desktop app only |

## Category results

[`Categories::ordered`](../ste-core/src/parse/model.rs) returns the nine categories in the order below. Each `RowFact` carries a key, a status and optional numeric progress. A nonempty merged `_Key` takes precedence over the base key. Stage 13 rejects empty or duplicate keys after trimming whitespace within each category. The same key can occur in different categories.

The [category serializer](../ste-core/src/parse/output/categories.rs) omits categories with no rows. Within each emitted category, it writes row keys in table order. Every category includes an `unknown` array, even when empty. Only `Status::Unknown` enters that array. All categories except ingredients include a `done` array. Empty `failed` and `counts` fields are omitted.

| Category | Base key | Mapping from Rust to JSON |
|---|---|---|
| `quests` | `Key` | `DoneFlag` and `DoneOverride` enter `done`. `Failed` enters `failed`. `Manual`, `Absent` and `Incomplete` remain distinct in Rust but appear in none of the status arrays. |
| `locations` | `Key` | `Discovered` enters `done`. Any discovered marker wins. Otherwise an unknown marker makes the row `Unknown`, and a confirmed miss gives `Incomplete`. |
| `spells` | `EditorID` | `Learned` enters `done`. Other rows are `Incomplete`. Rust keeps `spells_list_ok` separately to distinguish unreadable spell lists when evaluating rule sources. |
| `shouts` | `EditorID` | Each learned Word of Power enters `done` individually. Other rows are `Incomplete`. |
| `enchanting` | `EditorID` | Learned enchantments enter `done`. Other rows are `Incomplete`. |
| `ingredients` | `EditorID` | `known` maps keys to four effect flags. An unreadable candidate makes the row `Unknown` unless one candidate has all four effects. |
| `perks` | `EditorID` | `Obtained` enters `done`. `SPEL` rows use the actor spell list and `PERK` rows use perk records. An unavailable source yields `Unknown` and a confirmed miss yields `Incomplete`. |
| `collectibles` | `Key` | `Obtained` enters `done`. `ALL` and `COUNT` also export numeric progress in `counts`. Incomplete storage data can leave a row `Unknown` with partial progress. |
| `books` | `Key` | Any matching stored version yields `Obtained` and enters `done`. Without a match, an incomplete scan yields `Unknown` and a confirmed miss yields `Incomplete`. |

For [ingredients](../ste-core/src/parse/trackers/ingredients.rs), the parser selects the single candidate with the most learned effects. It reads bits 0 through 3 in effect order, starting with the low bit. `Effects(0)` has no entry in `known`. In this example, `Effects(5)` means the first and third effects are known.

```json
{
  "ingredients": {
    "known": { "Nightshade": "YNYN" },
    "unknown": []
  }
}
```

For [collectibles](../ste-core/src/parse/trackers/collectibles.rs), `ANY` has no counter. `ALL` counts matched base entries and requires every listed base. `COUNT` sums quantities and caps progress at the table's `RequiredCount`. Both counted modes retain `Progress { have, required }` in Rust. JSON exports only `have`, including zero.

Three stored Kagrumez Resonance Gems contribute three units toward the five required by the [collectibles table](../tables/collectibles_tracker.csv). The key enters `done` once the requirement is met.

```json
{
  "collectibles": {
    "done": [],
    "unknown": [],
    "counts": { "DLC2DweKagrumezControlGemInv01": 3 }
  }
}
```

## Quest stages

The [quest tracker](../ste-core/src/parse/trackers/quests.rs) indexes readable quest records by lowercase plugin name and numeric local ID in `quest_records`. Both JSON maps use the lowercase plugin name and a six-digit uppercase hexadecimal local ID. The serializer sorts the formatted keys.

- `questStages` contains sorted, unique stage numbers regardless of status.
- `questStageStates` preserves the saved order and status of each entry.
- Rust retains the raw completion and failure bits and `max_reached`, the highest stage whose saved status is `1`. If no entry qualifies, `max_reached` is absent.

```json
{
  "questStages": { "cckrtsse001_altar.esl:000D63": [20, 40, 50] },
  "questStageStates": {
    "cckrtsse001_altar.esl:000D63": [
      { "stage": 20, "status": 1 },
      { "stage": 50, "status": 0 },
      { "stage": 40, "status": 1 }
    ]
  }
}
```

Here the highest reached stage is 40. Stage 50 appears in the history with status 0.

For a single quest candidate, failure takes precedence over completion. Across candidates, the first available result in the following order determines the row status.

```text
DoneFlag > DoneOverride > Failed > Unknown > Incomplete > Absent
```

## Rule facts

The [parser](../ste-core/src/parse/facts.rs) records source facts before applying [rule actions](../tables/README.md#rules). The [serializer](../ste-core/src/rules.rs) uses `RuleID` for base rules and `AddonID:RuleID` for add-on rules. Each entry contains `done`, `failed` and `stage`.

```json
{
  "ruleFacts": {
    "bittercup_40": { "done": false, "failed": false, "stage": 40 }
  }
}
```

A Boolean `true` confirms the state, `false` records a negative result and `null` means the value is unknown or inapplicable. A missing source plugin gives three `null` values. For a present plugin, a missing quest record gives `false` for both flags and `null` for the stage unless the record was unreadable.

Quest facts use the source record's saved flags before row thresholds or manual marks. Failure sets `done` to `false`. The stage is independent of those flags and uses `max_reached`. A `stage` rule matches one exact stage. In the example, `bittercup_40` matches at 40 and stops matching at 41.

## Player and plugins

The [player serializer](../ste-core/src/parse/output/player.rs) writes the following fields under `player`.

| Fields | Meaning |
|---|---|
| `name`, `race`, `sex`, `level` | Character name, race Editor ID, saved sex value and level |
| `xp`, `xpMax` | Current and required experience rounded to integers |
| `location`, `playtime` | Location and playtime strings from the save header |
| `health`, `magicka`, `stamina`, `healthMax`, `magickaMax`, `staminaMax` | Current and maximum values. All six are `null` when vitals are unavailable. |
| `calendar` | Object with `year`, `month`, `day`, `hour` and `daysPassed`. The entire field is `null` if the calendar is missing or any value is nonfinite. |

`plugins.full` and `plugins.light` preserve the save's order within each plugin list.

## Statistics

The [statistics serializer](../ste-core/src/parse/output/stats.rs) writes `stats: null` when statistics are unavailable. Otherwise, `misc` and `favorites` can each be `null` independently.

- `misc` contains entries with `name`, `category` and `value`. An empty array represents a readable list with no entries.
- `favorites.weapon`, `favorites.spell` and `favorites.shout` contain `plugin`, `id`, `editorId`, `name` and `uses`. The local `id` is an uppercase hexadecimal string padded to six digits. Unresolved plugin, Editor ID or name fields can be `null`.
- `favorites.school` contains `name` and `uses`. Each missing favorite is `null`.

## Storage

The [storage serializer](../ste-core/src/parse/output/storage.rs) groups matches by row key under `storage.collectibles` and `storage.books`. Only rows with matches appear. Each match includes `house`, `plugin`, `count` and one source identifier.

| Source | Field | Format |
|---|---|---|
| Container or mannequin | `localID` | Six-digit hexadecimal local ID of the holder |
| Item placed in a tracked cell | `cellFormID` | Eight-digit hexadecimal FormID of the cell |

A missing storage entry alone cannot establish that the item is absent. Check the category's `unknown` array for an inconclusive scan.

## Add-ons

The [table merge](../ste-core/src/parse/tables.rs) runs when the caller supplies at least one valid add-on. The resulting `addons` object can be present even if no add-ons are active.

- `active` lists enabled, applicable add-on IDs in load order.
- `hidden` groups hidden row keys by category.

The parser uses merged row keys consistently across category results and storage. The standalone [`ste-parse` command](../ste-core/src/bin/ste-parse.rs) reads the supplied base tables without loading add-ons, so its output omits `addons`.
