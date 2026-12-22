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
- Separate list entries with `~`, including multiple targets in `TargetKeys`.
- Preserve literal `|` characters in compound keys. For example, *Fetch me that Book!* has two `EditorIDs` (`MGR20~MGR20B`) and one `Key` (`MGR20|MGR20B`).
- Keep IDs as text when editing in a spreadsheet. Preserve leading zeros, empty fields and trailing separators.

The nine `*_tracker.csv` files define category rows. The other four tables supply home references, map marker data, the statistics catalog and tracking rules.

| File | Columns |
|---|---|
| [`quests_tracker.csv`](quests_tracker.csv) | `Tab;Section;Block;SubBlock;Name;Tags;EditorIDs;Key;ExcludeFromTotal;Candidates;StageOverrides;CompletionStages;FailureStages;TrackingMode;ContentPlugin` |
| [`locations_tracker.csv`](locations_tracker.csv) | `Block;SubBlock;Name;Tags;MarkerIDs;Key` |
| [`spells_tracker.csv`](spells_tracker.csv) | `Block;SubBlock;Name;Tags;Plugin;LocalID;EditorID` |
| [`shouts_tracker.csv`](shouts_tracker.csv) | `Block;Name;Tags;Plugin;LocalID;EditorID` |
| [`enchanting_tracker.csv`](enchanting_tracker.csv) | `Block;Name;Tags;Plugin;LocalID;EditorID` |
| [`ingredients_tracker.csv`](ingredients_tracker.csv) | `Block;Name;Tags;Plugin;LocalID;EditorID;AlternateCandidates;ContentPlugin` |
| [`perks_tracker.csv`](perks_tracker.csv) | `Block;SubBlock;Name;Tags;Plugin;LocalID;EditorID;Signature` |
| [`collectibles_tracker.csv`](collectibles_tracker.csv) | `Block;Name;Tags;MatchMode;RequiredCount;BaseIDs;BaseEditorIDs;Key;PersistentRefIDs` |
| [`books_tracker.csv`](books_tracker.csv) | `Block;SubBlock;Name;Tags;BaseIDs;BaseEditorIDs;Key;PersistentRefIDs` |
| [`collectibles_houses.csv`](collectibles_houses.csv) | `StorageType;House;Plugin;LocalID` |
| [`map_markers.csv`](map_markers.csv) | `Plugin;LocalID;Name;CanTravelTo` |
| [`stats_forms.csv`](stats_forms.csv) | `Signature;Plugin;LocalID;EditorID;Name;School` |
| [`rules.csv`](rules.csv) | `RuleID;SourceType;SourcePlugin;SourceEditorID;SourceLocalID;SourceKey;Condition;Stage;TargetType;TargetKeys;TargetStatus;TargetCount` |

## Row identities

A row key identifies one checklist entry across the parser, interface and rules. Keep it stable when renaming a row, moving it or updating the records that can satisfy it. Changing a key can break rule targets and translations. Changing a quest key can also disconnect stored Mark ticks.

| Table | Identity |
|---|---|
| Quests, locations, books and collectibles | Explicit `Key` |
| Spells, shouts, enchanting, ingredients and perks | `EditorID` |
| Rules | `RuleID` |
| Statistics catalog, map markers and storage references | `Plugin` and `LocalID` |

Use a nonempty, unique key within each table. Reserve `~` for lists. If two rows share a quest record, give each row a distinct key. When editing rules, use the row key in `TargetKeys` and the game record in `SourcePlugin` and `SourceLocalID`.

Identify a game record by its plugin name and hexadecimal local ID. Omit the load-order prefix. For example, `Skyrim.esm:01B008` identifies the base book record for *Father Of The Niben*. The row key is `SkillMarksman4`. Both `MarkerIDs` and `map_markers.csv` require exactly six hexadecimal digits per local ID. In `collectibles_houses.csv`, the ID identifies an individual cell or storage reference. Several references can share a house name.

## Quests

Set `TrackingMode` on every base quest row. The [quest tracker](../ste-core/src/parse/trackers/quests.rs) uses three tracking modes.

| TrackingMode | Candidates | StageOverrides | How progress is determined |
|---|---|---|---|
| `flag` | Required | Leave empty | Read the saved completion and failure flags. |
| `override` | Required | Required | Also accept completion when the highest reached stage meets or exceeds the candidate's threshold. |
| `manual` | Leave empty | Leave empty | Use the player's Mark tick. |

Write each candidate as `Plugin:LocalID=EditorID` and each threshold as `EditorID:stage`. Match the Editor ID to a candidate and write the threshold in decimal. Separate multiple entries in either field with `~`.

For example, *The Pale Lady* uses `Skyrim.esm:0CF915=dunFrostmereCryptQST` and `dunFrostmereCryptQST:100`. Stage 100 or higher can confirm completion. A failure flag takes precedence for that candidate. When several candidates represent one row, the first available result in this priority order wins.

```text
DoneFlag > DoneOverride > Failed > Unknown > Incomplete > Absent
```

`EditorIDs` supplies the IDs shown in the interface. Use `ExcludeFromTotal=1` for a duplicate that should count within its block but stay out of the overall quest total.

`CompletionStages` and `FailureStages` supply the `StageComplete` and `StageFailed` labels in **Save Details (F7)**. Either or both can be empty, including on `override` rows. List multiple stages with `~`. These annotations do not determine status. Leave them empty when the source has no such stage labels, even if `StageOverrides` supplies a threshold.

## Rules

Each row in `rules.csv` describes one action. The [parser](../ste-core/src/parse/facts.rs) extracts facts from the save and the [desktop engine](../ste-core/src/engine/rules.rs) or the [browser importer](../web/rules.ts) evaluates the rules. Conditions are evaluated before their effects are applied, so one rule's result does not trigger another rule. Manual Mark ticks are not saved quest facts.

| Fields | Meaning |
|---|---|
| `RuleID` | Unique key using only ASCII letters, digits, underscores and hyphens. |
| `SourceType` | Category of the source record. |
| `SourcePlugin`, `SourceLocalID` | One plugin and a hexadecimal local ID up to `FFFFFF`, without a load-order prefix. |
| `SourceEditorID`, `SourceKey` | At most one descriptive Editor ID and one optional tracked-row key. The source record does not need its own visible row. |
| `Condition`, `Stage` | For `Condition=stage`, enter exactly one stage number in `Stage`. Leave `Stage` empty for all other conditions. |
| `TargetType`, `TargetKeys` | Target category and one or more nonempty row keys separated by `~`. Keys must be unique within the list, ignoring case. |
| `TargetStatus` | `normal`, `alternative`, `done` or `failed`. Only `QUST` targets accept `failed`. For manual quests (Mark), use only `normal` or `alternative`. |
| `TargetCount` | `keep`, `include` or `exclude`. |

The tracker category codes are `QUST`, `LCTN`, `SPEL`, `WOOP`, `ENCH`, `INGR`, `PERK`, `BOOK` and `COLL`.

`LCTN` refers to locations tracked through map markers. `COLL` is the STE code for collectibles. `WOOP` refers to one Word of Power. The statistics catalog uses `SHOU` for an entire shout.

### Source conditions

| `Condition` | When it matches |
|---|---|
| `done` | The source is complete, discovered, learned or obtained according to its category. |
| `not_done` | The source has an explicit false completion state. Failed quests also qualify. Missing plugins and unknown states do not qualify. |
| `failed` | The source quest has its failure flag set. |
| `stage` | The highest reached stage of the source quest equals `Stage`. |

Only quests support `failed` and `stage`. For `stage`, run [`ExportAddonQuests.pas`](https://github.com/insighttt7/ste-addons-kit/blob/main/scripts/ExportAddonQuests.pas) in SSEEdit to generate `quests_info.csv`. Find the source quest by matching `Plugin` and `LocalID` to `SourcePlugin` and `SourceLocalID`. From the `~`-separated list in `AllStages`, copy the single stage number you want the rule to match into `Stage`.

The save must contain `SourcePlugin` even when `SourceKey` matches a tracked row. If the plugin is missing, the source state is unknown and no condition matches.

For `INGR`, `BOOK` and `COLL` sources, a matching `SourceKey` checks the tracked row, including its alternate records or item requirements. Without a matching key, the rule checks `SourcePlugin` and `SourceLocalID` directly. For an ingredient row, `done` requires a fully learned version. Two partial versions cannot complete it. `QUST` conditions read the source record's own saved flags and stages, before any `StageOverrides` thresholds or rule effects.

For example, `bittercup_40` selects the Power branch when the highest reached stage is 40. At 41 that rule no longer matches. A quest threshold of 40 in `StageOverrides` would still be met.

### Target actions

`normal` restores ordinary tracking without forcing completion. `alternative` marks the other branch. `done` overrides the tracked status with completion, even for a failed quest. `failed` overrides a quest's status with failure. These actions affect the checklist and leave the underlying save facts unchanged.

`TargetCount` controls counting independently. With `keep`, ordinary rows count immediately and Optional rows count once complete. Use `include` or `exclude` to change that behavior. An already learned alternative spell still counts with `exclude`. A quest with `ExcludeFromTotal=1` stays out of the overall quest total even with `include`.

When several rules match the same target, the [engine](../ste-core/src/engine/rules.rs) combines their actions independently of CSV order.

| Matching actions | Result |
|---|---|
| `normal` and `alternative` | Conflict |
| `done` and `failed` | Conflict |
| `include` and `exclude` | Conflict |
| `keep` and either `include` or `exclude` | The explicit counting action wins. |
| `alternative` and either `done` or `failed` | The branch remains alternative. |
| `normal` and either `done` or `failed` | The explicit status wins. |

A conflict discards all matching actions for that target only. The desktop app reports the conflicting rules in `data/error.log`.

## Grouping, tags and plugins

Quest rows use `Tab` and `Section` for placement. Valid tabs are `Skyrim`, `Townsfolk Requests`, `Dawnguard`, `Dragonborn`, `Treasures` and `Hidden Bosses`.

`Block` and `SubBlock` group entries within a category. An empty `SubBlock` means no nested group. Keep rows of the same block or subblock together. Each consecutive group appears in CSV order within its tab.

`Tags` holds labels and initial tracking states, separated by `~`.

- `Optional` - the entry is not required for completion and joins the count when completed or obtained. Ingredients do not support this tag.
- `Alternative` - an initial branch state whose status and counting are adjusted by the rules.
- `AE`, `Dawnguard`, `Dragonborn`, `Hearthfire`, `Necromantic Grimoire` and `Rare Curios` - source labels shown beside entries.

The [catalog](../ste-core/src/engine/catalog.rs) determines which plugins control row visibility. A nonempty `ContentPlugin` takes precedence for quests and ingredients.

| Category | Plugin used for visibility |
|---|---|
| Quests | `ContentPlugin`, otherwise the first entry in `Candidates` |
| Locations | First entry in `MarkerIDs` |
| Books and collectibles | First entry in `BaseIDs` |
| Ingredients | `ContentPlugin`, otherwise any plugin from `Plugin` or `AlternateCandidates` |
| Spells, shouts, enchanting and perks | `Plugin` |

Rows with no provider or a single provider from `Skyrim.esm`, `Update.esm`, `Dawnguard.esm`, `HearthFires.esm` or `Dragonborn.esm` have no plugin filter. For other rows, at least one listed provider must be present in the save. Hidden rows do not count.

For a manual quest supplied by optional content, set `ContentPlugin` even though `Candidates` is empty. For example, *Stocking Up* uses `ccbgssse001-fish.esm`. Source labels alone do not control visibility.

Put quest source labels in `Tags`. For example, *The Reaper* has the `Dawnguard` tag.

## Locations

`MarkerIDs` lists one or more map markers for a location. Any discovered marker can confirm the row. A visible map icon alone does not confirm discovery. The marker must allow fast travel.

For example, *Reachwind Eyrie* has two markers in `MarkerIDs` (`Skyrim.esm:0B23A3~Skyrim.esm:0F5FDE`) and the stable key `Skyrim.esm:0B23A3`. The [location tracker](../ste-core/src/parse/trackers/locations.rs) pairs each six-digit local ID with its plugin.

| Marker data in the save | Result |
|---|---|
| Readable discovery state | Use the saved state. |
| No change record or no marker override | Look up `Plugin` and `LocalID` in `map_markers.csv`. Only the value `1` in `CanTravelTo` confirms discovery through this fallback. A blank or `0` means undiscovered. |
| Unreadable marker data | Keep the marker unknown. The table fallback does not apply. |

Keep rows with an empty `CanTravelTo`. A missing fallback row leaves the marker unknown. If no marker confirms discovery and at least one is unknown, the parser reports the location as unknown. `Name` is for reference.

Military camp branches are controlled by `rules.csv`. CW02A and CW02B, the two versions of The Jagged Crown, determine the side. Until a side is confirmed, both sets of camps remain Alternative and counted as not discovered. Afterwards, the player's own camps remain Alternative and leave the count. The opposing camps are included.

## Spells, shouts and enchanting

Each row identifies a record by `Plugin` and `LocalID` and uses `EditorID` as its key.

- **Spells** group learned spells by school in `Block`. Use `SubBlock` for a nested group where needed.
- **Shouts** use one row per Word of Power. For example, the *Animal Allegiance* block groups `WordRaan`, `WordMir` and `WordTah`. A rule targeting one word uses that word's key.
- **Enchanting** tracks learned effects. Use the base enchantment record, such as `EnchWeaponAbsorbHealthBase` for *Absorb Health*.

## Ingredients and perks

Ingredients are tracked by their four learned-effect bits, in the record's effect order. `AlternateCandidates` lists equivalent ingredient records as `Plugin:LocalID=EditorID`, separated by `~`. The row shows the single record with the most learned effects, preferring the primary record on a tie, then the first equally known alternate. Effects from different records are never combined. Completion requires all four effects to be learned on at least one record. If a candidate is unknown and no known candidate has all four effects, the row remains unknown. The primary and alternate records must have the same four effects in the same order. Examples include the two versions of Flame Stalk and Nightshade.

For perks, set `Signature` to `PERK` for a perk record or `SPEL` for a learned spell or ability. For example, *Prowler's Profit* uses `TGCrownProfit` with `Signature=SPEL`. Each perk rank has its own row.

## Books and collectibles

One checklist row can cover several versions of an item. For example, *The Totems of Hircine* in `books_tracker.csv` has two base records.

```text
BaseIDs        Skyrim.esm:0F683F~Skyrim.esm:0F6840
BaseEditorIDs  CR12TotemsOfHircine~CR12TotemsOfHircineAbbr
Key            CR12TotemsOfHircine|CR12TotemsOfHircineAbbr
```

Keep `BaseEditorIDs` in the same order as `BaseIDs`. Preserve the explicit `Key` when adding a variant. If needed, list placed references in `PersistentRefIDs` as `Plugin:LocalID` entries. The scanner associates them with the first base record.

### Storage

The [storage scanner](../ste-core/src/parse/trackers/storage.rs) uses `collectibles_houses.csv` for both categories. `House` groups references by home. Each `StorageType` identifies what `Plugin` and `LocalID` refer to.

- `CELL` covers items placed directly in the room.
- `CONTAINER` and `MANNEQUIN` identify individual storage references. A container inside a tracked cell still needs its own entry.

Carrying an item or reading a book does not count as storing it. **Save Details (F7)** shows matching houses and storage IDs. A complete scan with no match gives *Not obtained*. An incomplete scan can give *Unknown* when the item requirement remains unconfirmed. An unlisted container alone does not cause *Unknown*.

### Collectible requirements

Supply a positive integer in `RequiredCount` for every mode. Only `COUNT` uses that value as the completion threshold. The [collectible tracker](../ste-core/src/parse/trackers/collectibles.rs) checks the stored items and the [progress engine](../ste-core/src/engine/progress.rs) counts them as follows.

| MatchMode | Completion condition | Contribution to category progress |
|---|---|---|
| `ANY` | Find at least one listed base item. Any version of Miraak's mask qualifies. | One unit on completion. |
| `ALL` | Find every listed base item. Extra copies of one item cannot replace another. | One unit once the set is complete. |
| `COUNT` | Sum quantities across the listed records until the total reaches `RequiredCount`. | One unit per item, capped at `RequiredCount`. |

For example, *Kagrumez Resonance Gem* uses `COUNT` with `RequiredCount=5`. Three stored gems contribute `3/5` to category progress while the row remains incomplete.

Books use a separate checklist and do not contribute to overall completion.

## Statistics

`stats_forms.csv` is a record catalog rather than a visible checklist. `Signature` identifies weapons (`WEAP`), shouts (`SHOU`), spells (`SPEL`) and scrolls (`SCRL`). `Plugin` and `LocalID` identify a record, `Name` supplies its display name, and `School` supplies the spell-school classification.

The statistics parser uses this catalog to name favorite records and group casts by school. Valid `School` values are `Alteration`, `Conjuration`, `Destruction`, `Illusion` and `Restoration`. Leave the field empty where no school applies. The parser skips those records when calculating the favorite school.
