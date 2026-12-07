# Tracker tables

These are the vanilla Skyrim SE / AE tables embedded in Skyrim Tracker Extreme. They define the entries shown by the interface, the records read from a save and the rules used to interpret progress. Changes to the base tables take effect after rebuilding the program.

## Contents

1. [Files and format](#files-and-format)
2. [Row identities](#row-identities)
3. [Quests](#quests)
4. [Rules](#rules)
5. [Grouping, tags and plugins](#grouping-tags-and-plugins)
6. [Locations](#locations)
7. [Ingredients and perks](#ingredients-and-perks)
8. [Books and collectibles](#books-and-collectibles)
9. [Statistics](#statistics)

## Files and format

All tables use **UTF-8 without BOM**, `;` between columns and a header row with case-sensitive names. Multiple values usually use `|`; the exception is `KeyRL` in `rules.csv`, which uses `~` between target keys. Values containing a semicolon, a quote or a line break are quoted using standard CSV syntax.

The nine `*_tracker.csv` files define category rows. The other four tables supply home references, map marker data, the statistics catalog and tracking rules.

| File | Columns |
|---|---|
| `quests_tracker.csv` | `Tab;Section;Block;SubBlock;Name;EditorIDs;Key;NoCount;FormIDCandidates;OverrideMap;StageComplete;StageFailed;Category;ContentPlugin;Source;Tags` |
| `locations_tracker.csv` | `Block;SubBlock;Name;Tags;MarkerFormIDs` |
| `spells_tracker.csv` | `Block;SubBlock;Name;Tags;Plugin;LocalID;EditorID` |
| `shouts_tracker.csv` | `Block;Name;Tags;Plugin;LocalID;EditorID` |
| `enchanting_tracker.csv` | `Block;Name;Tags;Plugin;LocalID;EditorID` |
| `ingredients_tracker.csv` | `Block;Name;Tags;Plugin;LocalID;EditorID;AltCandidates;ContentPlugin` |
| `perks_tracker.csv` | `Block;SubBlock;Name;Tags;Plugin;LocalID;EditorID;Source` |
| `collectibles_tracker.csv` | `Block;Name;Tags;Mode;Required;BaseKeys;BaseEditorIDs;PersistentRefs` |
| `books_tracker.csv` | `Block;SubBlock;Name;Tags;BaseKeys;BaseEditorIDs;PersistentRefs` |
| `collectibles_houses.csv` | `Kind;House;Plugin;LocalID;EditorID;Name` |
| `MapMarkerExport.csv` | `FormID;Plugin;EditorID;MarkerName;MarkerType;AlwaysVisible;LinkedLocationEditorID;CellContext;FNAMHex;CanTravelTo;InitiallyDisabled;Deleted;EnableParent;EnableParentDisabled;EnableParentOpposite;RefByCount;RefBy;Location;WinningFile;Verdict;Overrides` |
| `stats_forms.csv` | `Signature;Plugin;LocalID;EditorID;Name;School` |
| `rules.csv` | `RuleID;TypeFB;PluginFB;EditorIDFB;LocalIDFB;KeyFB;ConditionFB;StageFB;TypeRL;KeyRL;StatusRL;CountRL` |

`MapMarkerExport.csv` keeps the full xEdit export. The parser uses `Plugin`, `FormID` and `CanTravelTo` for the map marker fallback; the other export columns provide reference information.

## Row identities

The parser and interface match rows by stable keys, not by their position or displayed name.

| Category | Row key |
|---|---|
| Quests | `Key` |
| Locations | The first entry in `MarkerFormIDs`, normalized as `Plugin:LOCAL6` |
| Spells, shouts, enchanting, ingredients and perks | `EditorID` |
| Books and collectibles | The complete `BaseEditorIDs` field |
| Rules | `RuleID` |

A key must be nonempty and unique in its table. A quest key is often its Editor ID, but can include a suffix when several rows use the same quest record. In books and collectibles, several base Editor IDs can share one row and one key.

`Plugin` and `LocalID` identify the actual game record. Local IDs are hexadecimal and do not include the plugin's load-order prefix. Fields such as `BaseKeys`, `PersistentRefs` and `MarkerFormIDs` use `Plugin:LocalID` entries separated by `|`.

## Quests

`quests_tracker.csv` uses three tracking categories:

- `flag` - reads the saved completion and failure flags.
- `override` - completion can also be confirmed when the highest reached stage meets or exceeds the threshold in `OverrideMap`.
- `handle` - a manual Mark row, with no automatic quest completion read from the save.

`FormIDCandidates` lists the records for a row in the form `Plugin:LocalID=EditorID`. Several candidates are separated by `|`. `OverrideMap` uses `EditorID:stage` pairs, also separated by `|`.

`EditorIDs` supplies the IDs displayed in the interface. `NoCount=1` keeps a row out of the overall quest total while allowing it to appear and count inside its block, for example when the same quest is listed in more than one place.

`StageComplete` and `StageFailed` are stage annotations for Progress Details. Several stages use `|`. They label the saved stages shown there and do not change the parser's completion or failure logic.

## Rules

Each row in `rules.csv` describes one action based on facts from the save. Conditions are evaluated before their effects are applied, so one rule's result does not trigger another rule. Manual Mark ticks are not saved quest facts.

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

`ConditionFB` accepts `done`, `not_done`, `failed` and `stage`. For every category, `done` means the source is completed, obtained or learned, according to its tracking logic; `not_done` means that state is explicitly false. Missing plugins or unknown states do not satisfy `not_done`. For quests, `not_done` checks the completion flag; failure is a separate state. The `stage` and `failed` conditions apply only to quests. `StageFB` is filled only for `stage`; it is empty for the other conditions.

For `INGREDIENT`, `BOOK` and `COLLECTIBLE` sources, a matching `KeyFB` checks the tracked row, including its alternate records or item requirements. Without a matching key, the rule checks `PluginFB` and `LocalIDFB` directly. For an ingredient row, `done` requires a fully learned version; two partial versions cannot complete it. `QUEST` conditions read the source record's own saved flags and stages, before any `OverrideMap` thresholds or rule effects. `SHOUT` refers to an individual Word of Power.

A stage rule compares the **highest reached stage saved for the quest** with `StageFB` by exact equality. A higher stage does not satisfy a lower-stage rule. This is separate from the completion thresholds in the quest table's `OverrideMap`.

`normal` restores ordinary tracking for a branch; `alternative` marks the other path. `done` and `failed` supply a status through a fallback, with `failed` limited to quest targets. `CountRL` determines whether the target keeps its usual counting behavior, is included or is excluded. `keep` uses the row's ordinary counting logic: ordinary rows count immediately, while Optional rows count after completion. An already learned alternative spell remains counted even with `exclude`. `normal` does not force completion. The overall exclusion of a `NoCount` duplicate still applies.

Missing plugins or unknown save data do not satisfy a condition. Conflicting actions for the same target are ignored for that target and reported in `data/error.log`.

## Grouping, tags and plugins

`Tab` and `Section` place quests in the interface. `Block` and `SubBlock` group entries within a category; an empty `SubBlock` means no nested group. The sequence of rows in the CSV supplies their display order.

`Tags` holds labels and initial tracking states, separated by `|`:

- `Optional` - the entry is not required for completion and joins the count when completed or obtained.
- `Alternative` - an initial branch state whose status and counting are adjusted by the rules.
- `AE`, `Dawnguard`, `Dragonborn`, `Hearthfire`, `Necromantic Grimoire` and `Rare Curios` - source labels shown beside entries.

`ContentPlugin` identifies the plugin that supplies a quest or ingredient when this differs from the record's own plugin. Otherwise, availability is derived from the record fields. Rows for absent optional plugins are hidden and do not count. A source label alone does not determine whether a row is available.

In the quest table, `Source` provides a display label when needed. In the perk table, `Source` has a different meaning: `PERK` reads a perk record, while `SPEL` reads a learned spell or ability.

## Locations

`MarkerFormIDs` lists one or more map markers for a location. Any discovered marker can confirm the row. A visible map icon alone is not enough: discovery follows fast-travel availability.

When a marker has no usable change record in the save, `MapMarkerExport.csv` provides its `CanTravelTo` fallback. The full export also contains `AlwaysVisible`, but `CanTravelTo` is the field used when that column is present.

Military camp branches are controlled by `rules.csv`. CW02A and CW02B, the two versions of The Jagged Crown, determine the side. Until a side is confirmed, both sets of camps remain Alternative and counted as not discovered. Afterwards, the player's own camps remain Alternative and leave the count; the opposing camps are included.

## Ingredients and perks

Ingredients are tracked by their four learned-effect bits, in the record's effect order. `AltCandidates` lists equivalent ingredient records as `Plugin:LocalID=EditorID`, separated by `|`. The row shows the single record with the most learned effects, preferring the primary record on a tie, then the first equally known alternate. Effects from different records are never combined. Completion requires all four effects to be learned on at least one record. If a candidate is unknown and no known candidate has all four effects, the row remains unknown. The primary and alternate records must have the same four effects in the same order; this is used for the two versions of Flame Stalk and Nightshade.

Perks use the record kind in `Source`. Each ranked perk has its own row. Spell-based rewards use `SPEL` so the parser reads them from the character's spell or ability data.

## Books and collectibles

`BaseKeys` lists the base item records, and `BaseEditorIDs` supplies the row identity. Several records can represent variants of the same item. `PersistentRefs` lists placed references associated with the row's first base item, where needed.

Items count when found in a supported home, using the cells, containers and mannequins in `collectibles_houses.csv`. Its `Kind` values are `CELL`, `CONTAINER` and `MANNEQUIN`; `House` groups those references. An item carried in the player's inventory is not enough, and reading a book does not count as storing it.

Collectibles use `Mode` and `Required`:

- `ANY` - at least one of the listed base items is found.
- `ALL` - every listed base item is found.
- `COUNT` - the total quantity reaches `Required`, for example the five Kagrumez gems.

Books use the same home-based item scan. They have their own category and are not included in overall completion.

## Statistics

`stats_forms.csv` is a record catalog rather than a visible checklist. `Signature` identifies weapons (`WEAP`), shouts (`SHOU`), spells (`SPEL`) and scrolls (`SCRL`). `Plugin` and `LocalID` identify a record, `Name` supplies its display name, and `School` supplies the spell-school classification.

The statistics parser uses this catalog to name favorite records and group casts by school. `School` is empty where no school applies. This catalog follows the vanilla records; compatibility changes are supplied separately.

Add-on table formats and examples are documented in the [STE Add-on Kit](https://github.com/insighttt7/ste-addons-kit).
