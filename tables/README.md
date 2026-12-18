# Tracker tables

These are the vanilla Skyrim SE / AE tables embedded in Skyrim Tracker Extreme. They define the entries shown by the interface, the records read from a save and the rules used to interpret progress. Rebuild the desktop app after changing these files. The [command-line parser](../README.md#command-line-parser) reads the supplied table folder on each run.

## Contents

1. [Files and format](#files-and-format)
2. [Row identities](#row-identities)
3. [Quests](#quests)
4. [Rules](#rules)
5. [Grouping, tags and plugins](#grouping-tags-and-plugins)
6. [Locations](#locations)
7. [Spells, shouts and enchanting](#spells-shouts-and-enchanting)
8. [Ingredients and perks](#ingredients-and-perks)
9. [Books and collectibles](#books-and-collectibles)
10. [Statistics](#statistics)

## Files and format

Use **UTF-8 without BOM** and preserve the case of column names.

- Separate columns with `;`. Enclose fields containing semicolons, quotes or line breaks in double quotes. Double any quote inside a quoted field.
- Separate list entries with `~`, including multiple targets in `KeyRL`.
- Preserve literal `|` characters in compound keys. For example, *Fetch me that Book!* has two `EditorIDs` (`MGR20~MGR20B`) and one `Key` (`MGR20|MGR20B`).
- Keep IDs as text when editing in a spreadsheet. Preserve leading zeros, empty fields and trailing separators.

The nine `*_tracker.csv` files define category rows. The other four tables supply home references, map marker data, the statistics catalog and tracking rules.

| File | Columns |
|---|---|
| [`quests_tracker.csv`](quests_tracker.csv) | `Tab;Section;Block;SubBlock;Name;EditorIDs;Key;NoCount;FormIDCandidates;OverrideMap;StageComplete;StageFailed;Category;ContentPlugin;Tags` |
| [`locations_tracker.csv`](locations_tracker.csv) | `Block;SubBlock;Name;Tags;MarkerFormIDs;Key` |
| [`spells_tracker.csv`](spells_tracker.csv) | `Block;SubBlock;Name;Tags;Plugin;LocalID;EditorID` |
| [`shouts_tracker.csv`](shouts_tracker.csv) | `Block;Name;Tags;Plugin;LocalID;EditorID` |
| [`enchanting_tracker.csv`](enchanting_tracker.csv) | `Block;Name;Tags;Plugin;LocalID;EditorID` |
| [`ingredients_tracker.csv`](ingredients_tracker.csv) | `Block;Name;Tags;Plugin;LocalID;EditorID;AltCandidates;ContentPlugin` |
| [`perks_tracker.csv`](perks_tracker.csv) | `Block;SubBlock;Name;Tags;Plugin;LocalID;EditorID;Source` |
| [`collectibles_tracker.csv`](collectibles_tracker.csv) | `Block;Name;Tags;Mode;Required;BaseKeys;BaseEditorIDs;Key;PersistentRefs` |
| [`books_tracker.csv`](books_tracker.csv) | `Block;SubBlock;Name;Tags;BaseKeys;BaseEditorIDs;Key;PersistentRefs` |
| [`collectibles_houses.csv`](collectibles_houses.csv) | `Kind;House;Plugin;LocalID` |
| [`map_markers.csv`](map_markers.csv) | `FormID;Plugin;MarkerName;CanTravelTo` |
| [`stats_forms.csv`](stats_forms.csv) | `Signature;Plugin;LocalID;EditorID;Name;School` |
| [`rules.csv`](rules.csv) | `RuleID;TypeFB;PluginFB;EditorIDFB;LocalIDFB;KeyFB;ConditionFB;StageFB;TypeRL;KeyRL;StatusRL;CountRL` |

## Row identities

A row key identifies one checklist entry across the parser, interface and rules. Keep it stable when renaming a row, moving it or updating the records that can satisfy it. Changing a quest key can also disconnect stored Mark ticks.

| Table | Identity |
|---|---|
| Quests, locations, books and collectibles | Explicit `Key` |
| Spells, shouts, enchanting, ingredients and perks | `EditorID` |
| Rules | `RuleID` |
| Statistics catalog | `Plugin` and `LocalID` |

Use a nonempty, unique key within each table. Reserve `~` for lists. If two rows share a quest record, give each row a distinct key. When editing rules, use the row key in `KeyRL` and the game record in `PluginFB` and `LocalIDFB`.

Game records use a plugin name and a hexadecimal local ID. For example, `Skyrim.esm:01B008` identifies the base book record for *Father Of The Niben*. The row key is `SkillMarksman4`. The [location table](#locations) also accepts full marker FormIDs.

## Quests

Set `Category` on every base quest row. The [quest tracker](../ste-core/src/parse/trackers/quests.rs) uses three categories.

- `flag` - reads the saved completion and failure flags.
- `override` - completion can also be confirmed when the highest reached stage meets or exceeds the threshold in the required `OverrideMap`.
- `handle` - a manual Mark row, with no automatic quest completion read from the save.

For automatic rows, supply at least one `FormIDCandidates` entry in the form `Plugin:LocalID=EditorID`. Each `OverrideMap` entry pairs a candidate's Editor ID with a decimal threshold (`EditorID:stage`). Separate multiple entries in either field with `~`.

For example, *The Pale Lady* uses `Skyrim.esm:0CF915=dunFrostmereCryptQST` and `dunFrostmereCryptQST:100`. Stage 100 or higher can confirm completion. A failure flag takes precedence for that candidate. If several candidates represent one row, a completed candidate takes precedence over a failed one.

`EditorIDs` supplies the IDs shown in the interface. Use `NoCount=1` for a duplicate that should count within its block but stay out of the overall quest total.

`StageComplete` and `StageFailed` label stages in **Save Details (F7)**. Either or both can be empty, including on `override` rows. List multiple stages with `~`. These annotations do not determine status. Leave them empty when the source has no such stage labels, even if `OverrideMap` supplies a threshold.

## Rules

Each row in `rules.csv` describes one action. The [parser](../ste-core/src/parse/output/facts.rs) extracts facts from the save and the [interface](../web/rules.js) evaluates the rules. Conditions are evaluated before their effects are applied, so one rule's result does not trigger another rule. Manual Mark ticks are not saved quest facts.

| Fields | Meaning |
|---|---|
| `RuleID` | Unique rule key. |
| `TypeFB` | Category of the source record. |
| `PluginFB`, `LocalIDFB` | Plugin and local record ID used as the source. |
| `EditorIDFB`, `KeyFB` | A descriptive Editor ID and an optional tracked-row key. The source record does not need its own visible row. |
| `ConditionFB`, `StageFB` | Condition and, for a stage condition, the exact stage number. |
| `TypeRL`, `KeyRL` | Target category and one or more row keys. Multiple target keys use `~`. |
| `StatusRL` | `normal`, `alternative`, `done` or `failed`. |
| `CountRL` | `keep`, `include` or `exclude`. |

The category names are `QUEST`, `LOCATION`, `SPELL`, `SHOUT`, `ENCHANTMENT`, `INGREDIENT`, `PERK`, `BOOK` and `COLLECTIBLE`.

### Source conditions

| `ConditionFB` | When it matches |
|---|---|
| `done` | The source is complete, discovered, learned or obtained according to its category. |
| `not_done` | The source has an explicit false completion state. Failed quests also qualify. Missing plugins and unknown states do not qualify. |
| `failed` | The source quest has its failure flag set. |
| `stage` | The highest reached stage of the source quest equals `StageFB`. |

Only quests support `failed` and `stage`. For `stage`, run [`ExportAddonQuests.pas`](https://github.com/insighttt7/ste-addons-kit/blob/main/scripts/ExportAddonQuests.pas) in SSEEdit to generate `quests_info.csv`. Find the source quest by matching `Plugin` and `LocalID` to `PluginFB` and `LocalIDFB`. From the `~`-separated list in `AllStages`, copy the single stage number you want the rule to match into `StageFB`. Leave `StageFB` empty for all other conditions.

For `INGREDIENT`, `BOOK` and `COLLECTIBLE` sources, a matching `KeyFB` checks the tracked row, including its alternate records or item requirements. Without a matching key, the rule checks `PluginFB` and `LocalIDFB` directly. For an ingredient row, `done` requires a fully learned version. Two partial versions cannot complete it. `QUEST` conditions read the source record's own saved flags and stages, before any `OverrideMap` thresholds or rule effects. `SHOUT` refers to an individual Word of Power.

For example, `bittercup_40` selects the Power branch when the highest reached stage is 40. At 41 that rule no longer matches. An `OverrideMap` threshold of 40 would still be met.

### Target actions

`normal` restores ordinary tracking for a branch. `alternative` marks the other path. `done` and `failed` supply a status through a fallback, with `failed` limited to quest targets. `CountRL` determines whether the target keeps its usual counting behavior, is included or is excluded. `keep` uses the row's ordinary counting logic. Ordinary rows count immediately, while Optional rows count after completion. An already learned alternative spell remains counted even with `exclude`. `normal` does not force completion. The overall exclusion of a `NoCount` duplicate still applies.

Missing plugins or unknown save data do not satisfy a condition. Conflicting actions for the same target are ignored for that target and reported in `data/error.log`.

## Grouping, tags and plugins

`Tab` and `Section` place quests in the interface. `Block` and `SubBlock` group entries within a category. An empty `SubBlock` means no nested group. The sequence of rows in the CSV supplies their display order.

`Tags` holds labels and initial tracking states, separated by `~`.

- `Optional` - the entry is not required for completion and joins the count when completed or obtained.
- `Alternative` - an initial branch state whose status and counting are adjusted by the rules.
- `AE`, `Dawnguard`, `Dragonborn`, `Hearthfire`, `Necromantic Grimoire` and `Rare Curios` - source labels shown beside entries.

`ContentPlugin` identifies the plugin that supplies a quest or ingredient when this differs from the record's own plugin. Otherwise, availability is derived from the record fields. Rows for absent optional plugins are hidden and do not count. A source label alone does not determine whether a row is available.

Put quest source labels in `Tags`. For example, *The Reaper* has the `Dawnguard` tag. The `Source` column belongs to perks.

## Locations

`MarkerFormIDs` lists one or more map markers for a location. Any discovered marker can confirm the row. A visible map icon alone does not confirm discovery. The marker must allow fast travel.

For example, *Reachwind Eyrie* has two markers in `MarkerFormIDs` (`Skyrim.esm:000B23A3~Skyrim.esm:000F5FDE`) and the stable key `Skyrim.esm:0B23A3`. The [location tracker](../ste-core/src/parse/trackers/locations.rs) uses the low six hexadecimal digits of each marker ID together with its plugin.

| Marker data in the save | Result |
|---|---|
| Readable discovery state | Use the saved state. |
| No change record or no marker override | Look up `Plugin` and `FormID` in `map_markers.csv`. Only `CanTravelTo=1` confirms discovery. A blank or `0` means undiscovered. |
| Unreadable marker data | Keep the marker unknown. The table fallback does not apply. |

Keep rows with an empty `CanTravelTo`. A missing fallback row leaves the marker unknown. If no marker confirms discovery and at least one is unknown, the parser reports the location as unknown. `MarkerName` is for reference.

Military camp branches are controlled by `rules.csv`. CW02A and CW02B, the two versions of The Jagged Crown, determine the side. Until a side is confirmed, both sets of camps remain Alternative and counted as not discovered. Afterwards, the player's own camps remain Alternative and leave the count. The opposing camps are included.

## Spells, shouts and enchanting

Each row identifies a record by `Plugin` and `LocalID` and uses `EditorID` as its key.

- **Spells** group learned spells by school in `Block`. Use `SubBlock` for a nested group where needed.
- **Shouts** use one row per Word of Power. For example, the *Animal Allegiance* block groups `WordRaan`, `WordMir` and `WordTah`. A rule targeting one word uses that word's key.
- **Enchanting** tracks learned effects. Use the base enchantment record, such as `EnchWeaponAbsorbHealthBase` for *Absorb Health*.

## Ingredients and perks

Ingredients are tracked by their four learned-effect bits, in the record's effect order. `AltCandidates` lists equivalent ingredient records as `Plugin:LocalID=EditorID`, separated by `~`. The row shows the single record with the most learned effects, preferring the primary record on a tie, then the first equally known alternate. Effects from different records are never combined. Completion requires all four effects to be learned on at least one record. If a candidate is unknown and no known candidate has all four effects, the row remains unknown. The primary and alternate records must have the same four effects in the same order. Examples include the two versions of Flame Stalk and Nightshade.

For perks, set `Source` to `PERK` for a perk record or `SPEL` for a learned spell or ability. Each ranked perk has its own row.

## Books and collectibles

One checklist row can cover several versions of an item. For example, *The Totems of Hircine* in `books_tracker.csv` has two base records.

```text
BaseKeys       Skyrim.esm:0F683F~Skyrim.esm:0F6840
BaseEditorIDs  CR12TotemsOfHircine~CR12TotemsOfHircineAbbr
Key            CR12TotemsOfHircine|CR12TotemsOfHircineAbbr
```

Keep `BaseEditorIDs` in the same order as `BaseKeys`. Preserve the explicit `Key` when adding a variant. If needed, list placed references in `PersistentRefs` as `Plugin:LocalID` entries. The scanner associates them with the first base record.

### Storage

The [storage scanner](../ste-core/src/parse/trackers/storage.rs) uses `collectibles_houses.csv` for both categories. `House` groups references by home. Each `Kind` identifies what `Plugin` and `LocalID` refer to.

- `CELL` covers items placed directly in the room.
- `CONTAINER` and `MANNEQUIN` identify individual storage references. A container inside a tracked cell still needs its own entry.

Carrying an item or reading a book does not count as storing it. **Save Details (F7)** shows matching houses and storage IDs. A complete scan with no match gives *Not obtained*. An incomplete scan can give *Unknown* when the item requirement remains unconfirmed. An unlisted container alone does not cause *Unknown*.

### Collectible requirements

Supply a positive integer in `Required`. The [collectible tracker](../ste-core/src/parse/trackers/collectibles.rs) interprets `Mode` as follows.

| Mode | Completion condition |
|---|---|
| `ANY` | Find at least one listed base item. Any version of Miraak's mask qualifies. |
| `ALL` | Find every distinct base item listed. Extra copies of one item cannot replace another. |
| `COUNT` | Sum quantities across the listed records until the total reaches `Required`. Each of the five Kagrumez Resonance Gems contributes one unit of progress. |

Books use a separate checklist and do not contribute to overall completion.

## Statistics

`stats_forms.csv` is a record catalog rather than a visible checklist. `Signature` identifies weapons (`WEAP`), shouts (`SHOU`), spells (`SPEL`) and scrolls (`SCRL`). `Plugin` and `LocalID` identify a record, `Name` supplies its display name, and `School` supplies the spell-school classification.

The statistics parser uses this catalog to name favorite records and group casts by school. `School` is empty where no school applies. This catalog follows the vanilla records.
