==============================================================================
                          SKYRIM TRACKER EXTREME
                                  v2.2.0
               A 100% completion tracker for Skyrim SE / AE
==============================================================================

Author:  Alexey Insight


------------------------------------------------------------------------------
READ THIS FIRST
------------------------------------------------------------------------------

* The tracker supports Skyrim Special Edition and Anniversary Edition ONLY:
  the base game, Dawnguard, Hearthfire, Dragonborn and the Creation Club
  content of the Anniversary Edition.

* All counts and examples in this guide use the built-in vanilla SE / AE
  tables with all supported content installed. You can use STE without
  unofficial patches. Your totals depend on the plugins in your save,
  your quest choices and which optional entries you have completed.

* Mods can change existing records or add new ones. STE supports tracking
  these changes through add-ons (see chapter 12).

* The tracker only READS save files. It never changes, moves or deletes a
  save. Your game is never touched.

* For tracking requirements, hover over the (i) icon next to a category
  title. For example, carrying a book is not enough to collect it. Store
  it in a supported place in a tracked home. Chapter 8 covers each
  category, including quests.


------------------------------------------------------------------------------
CONTENTS
------------------------------------------------------------------------------

   1. What it is
   2. Requirements
   3. Installing and starting
   4. Loading a save
   5. The screen
   6. Keyboard shortcuts
   7. Statuses and tags
   8. The categories
   9. Mark - why some quests are ticked by hand
  10. Creation Club content
  11. Languages
  12. Add-ons
  13. Settings and files
  14. Troubleshooting
  15. Credits, license and contact


==============================================================================
1. WHAT IT IS
==============================================================================

Skyrim Tracker Extreme (STE) reads a Skyrim save file (.ess) and shows
progress across eight categories. Books have a separate checklist and
do not affect overall completion. STE reads most entries from the save.
You tick entries with a Mark tag yourself.

Press F4 to open a save. After playing, save again in Skyrim and load the
new file in STE. Press F5 to compare saves of the same character or F7
to inspect quest stages and item storage.


==============================================================================
2. REQUIREMENTS
==============================================================================

* Windows 10 or Windows 11, 64-bit.
* Microsoft Edge WebView2 Runtime. If it is missing, install the Evergreen
  Runtime from Microsoft at
  https://developer.microsoft.com/microsoft-edge/webview2/
* Skyrim Special Edition or Anniversary Edition (Steam or GOG), any game
  language.
* Nothing else. Everything the tracker needs is inside the program.


==============================================================================
3. INSTALLING AND STARTING
==============================================================================

1. Extract the entire archive to a folder where you can save files, such
   as your Desktop or Documents. There is no installer.

2. The folder holds:

      Skyrim Tracker Extreme\
        Skyrim Tracker Extreme.exe   - start the program with this
        data\                        - your settings (created on first start)
        lang\                        - language files (see chapter 11)
        addons\                      - add-ons for mods (see chapter 12)
        README.txt, LICENSE.txt, THIRD_PARTY_NOTICES.txt

   The settings are kept in the "data" folder next to the .exe. To start it
   from the Desktop, make a shortcut: right-click the .exe - Send to -
   Desktop (create shortcut).

3. Start "Skyrim Tracker Extreme.exe". The window opens maximized.

4. If Windows displays a warning, check where you downloaded the archive
   before running the program. See chapter 14.

The program is portable: copy the folder to another place or computer and it
keeps working, with your settings.


==============================================================================
4. LOADING A SAVE
==============================================================================

* Press F4 or click "Choose .ess file" and select a Skyrim SE / AE save.

* The first time, the dialog opens in the standard save folder:
      Documents\My Games\Skyrim Special Edition\Saves
  (or "Skyrim Special Edition GOG\Saves" for the GOG version). If you pick a
  save from another folder, the tracker remembers that folder and opens it
  next time.

* A loading card shows each step: reading the save, unpacking it, then every
  category. To skip the animations, open Settings (F6) > View and turn on
  Fast loading. Results appear as soon as they are ready. If loading takes
  longer than 200 ms, a static indicator appears. The same data is read
  in both modes. Fast loading is off by default.

* The tracker does not follow the game live. After a new save in the game,
  click "Choose .ess file" again (or press F4) and pick the new save.

* Progress Changed (F5) compares the last two saves you opened in this
  session. Load them one after the other, older save first. The character
  names must match and the save numbers must differ. STE compares entries
  present in both lists and skips manual Mark ticks.

      Cross          A quest changed to Failed.
      Tick           You gained progress, such as a new ingredient effect.
      Dashed circle  Progress decreased, or a quest returned to Not done.

  Failed quests appear first. Press F5, click Hide or press Esc to close
  the panel. You can compare saves in reverse order, but the symbols then
  describe the change from the newer save to the older one.

* If the file is not a Skyrim save, or the save is damaged or still being
  written by the game, the card says so and you can pick another file.

Wait for Skyrim to finish writing the file before opening it in STE.


==============================================================================
5. THE SCREEN
==============================================================================

Top bar
  - Theme button: switches between the two themes, Dragonbone Parchment
    (light, used on the first start) and Stalhrim Hollow (dark). The theme
    you pick is remembered.
  - Choose .ess file: loads a save. After loading it shows the save's name.
  - SKYRIM title.
  - Search: find entries across all categories by English or translated
    name. You can also search for quests by Editor ID.
  - Settings button (the gear next to the search, or F6): opens the
    Settings box, see below.

Player panel
  - Hover over a shortened value to read it in full.
  - Level ring with your character level and experience.
  - Location, playtime, character name, race, in-game date, number of
    plugins and light plugins, save version, form version and save number,
    taken from the save. The location is shown in the language of your game.
  - Health, Magicka and Stamina, each shown as current : maximum values
    from the save.
  - COMPLETION combines Quests, Locations, Spells, Shouts, Enchanting,
    Ingredients, Perks and Collectibles. STE adds up completed entries
    across these categories and divides by the total number of counted
    entries. Hover over the completion bar to see both numbers. Books
    have a separate checklist.
  - On the right: a small bar for each of those 8 categories.
  - Hover over the add-on indicator to see installed and active add-ons.
  - The chart button in the top right corner of the panel opens the
    Statistics page; a second click returns to the tab you were on.
  - A red "!" indicates that a patch in the save may affect tracking.
    Hover over the warning for details.

Tabs
  - DAWNGUARD, SKYRIM, DRAGONBORN: the quest lists.
  - Enchanting, Ingredients, Spells, Shouts, Locations, Perks, Collectibles,
    Books: the other categories.

Filter pills (under the tabs)
  - Each filter shows the number of matching rows. The labels depend on
    the category. For example, Locations uses Discovered and Not discovered.
    The main quest tabs show Failed and Mark when those rows are present.
    A row can match more than one filter, such as Optional and Done.
  - During a global search, use All, Done or Not done. Not done includes
    failed quests. Select a result group to open its tab with the search
    text intact. Clear the search to see the full list for your filter.
  - Each tab remembers the pill you picked, also after a restart.
  - A tab always opens at its start, wherever you were on the last one.

Section tools (right side of each section title)
  - Collapse all / expand all blocks.
  - Compact rows: shows more rows on the screen.
  - In the Skyrim tab: the Townsfolk Requests, Hidden Bosses and Treasures
    buttons (see chapter 8).

Each block shows a progress bar and a "done / total" counter. The counter is
in the theme colour at 0, yellow while in progress and green when complete.

When you scroll down, a compact header keeps your level, completion and
category icons within reach. Use the icons to switch tabs and the arrow
buttons to jump to the top or bottom. Click the small profile to return to
the top. Its completion bar and percentage turn green at 100%.

Click one of the 8 small bars in the player panel to open that category.

Click an entry name, or the Editor ID of a quest, to copy it to the
clipboard. A COPIED badge in the top right corner shows what was copied.

Settings box (gear button or F6)
  It opens on the right side of the window, the mirror of Progress Changed;
  only one of the two boxes is open at a time. F6, Hide or Esc closes it.
  - LANGUAGE: the language of the entry names (see chapter 11).
  - ADD-ONS: one row per installed add-on, with its name, version and
    author and a box to switch it on or off (see chapter 12). The section
    is shown only when an add-on is installed. The list shows up to five
    rows before scrolling. Hover over a shortened name to see it in full.
    Languages also scroll when the list does not fit.
  - MARK - Reset Mark ticks: removes all Mark ticks of the character whose
    save is loaded. The button asks "Sure?" first: click it again within
    3 seconds.
  - VIEW
      Show Editor IDs         Show or hide quest Editor IDs.
      Fast loading            Skip loading animations (see chapter 4).
  - TOOLS
      Save Details (F7)       Inspect quest stages and item storage.
      Open data folder        Open the settings and log folder in Explorer.
      Reset Progress Changed  Clear the F5 comparison.
      Reset view settings     Restore the light theme, English, normal rows,
                              All filters and visible IDs. Turn Fast loading
                              off. Mark ticks and add-on choices are kept.
      Export not done         Choose a destination for a CSV file covering
                              all tabs, regardless of search or filters.
                              It includes failed quests and unticked Mark
                              entries on the active path. Names use the
                              selected language. The columns are
                              Tab;Block;Name;ID.
  The program version is shown at the bottom of the box.

Save Details (Settings > Tools, or F7)
  Load a save with F4, then choose Collectibles, Quests or Books in F7.
  Press Ctrl + F to search the selected list by English or translated name,
  Editor ID, FormID or plugin name. For stored items you can also search
  by house or storage ID.
  Each list remembers its search and selection as you switch between them.

  Select a row on the left to inspect it. Click an ID or plugin name on the
  right to copy it. You can keep Progress Changed (F5) open alongside F7.
  Press F7 or click Hide to return to the tracker. This view is read-only.

  Quests
    Stages in Save shows Done, Not done or Unknown for each recorded stage.
    Unknown means STE could not determine the state of that stage.
    "No stages recorded" means the list is empty. "Stage data unavailable"
    means STE could not read the stage data reliably.

    StageComplete and StageFailed label known completion and failure
    stages. Tracking Conditions shows the flag or stage threshold used
    to check the quest. Fallback lists the Editor IDs of other quests
    that can confirm progress. An ID here means a rule exists. To see
    how it works, read Fallback tracking in chapter 8. Manual Mark quests
    are omitted from this list.

  Collectibles and Books
    Check Status, House and Storage ID. A container or mannequin has its
    own ID and plugin. For items placed in the room, including masks on
    display, Cell identifies the room by its FormID and plugin. An item
    can appear in more than one place.

    Obtained means the requirement is met. A fraction shows progress
    towards the required quantity. Not obtained means the scan found no
    qualifying item. Unknown means the scan was incomplete and could not
    confirm the item. The main checklist has no separate Unknown filter.
    Before loading a save, you will see "Load a save to view status".

Statistics page
  - Your favourite weapon, spell, school of magic and shout, each with how
    many of your last 100 uses it took.
  - The statistics the game itself keeps (the General Stats menu in the
    game), grouped as General, Quest, Combat, Magic, Crafting, Crime and
    Other, plus Total Kills.
  - Click the STATISTICS title to copy the whole list as text.


==============================================================================
6. KEYBOARD SHORTCUTS
==============================================================================

  Ctrl + F                Focus the search; in Save Details, focus
                          that window's search.
  F4 or Ctrl + O          Choose a save (the same as "Choose .ess file").
  F5                      Show / hide Progress Changed (see chapter 4).
  F6 or Ctrl + comma      Show / hide Settings (see chapter 5).
  F7                      Show / hide Save Details (see chapter 5).
  F11                     Full screen on / off.
  Esc                     Close an open panel. In the main search field,
                          clear the search and leave the field.
  Ctrl + mouse wheel      Zoom in / out. Ctrl + plus / Ctrl + minus do the
                          same. The zoom is remembered.
  Ctrl + 0                Reset the zoom.

Only the tracker's hotkeys and normal text editing in search fields use the
keyboard. Tab does not move focus or switch tabs. Page Up, Page Down, Home,
End and the arrow keys do not scroll the page; use the mouse wheel or the
scroll controls. Browser actions such as reload and print are disabled.

==============================================================================
7. STATUSES AND TAGS
==============================================================================

Status tags
  Done / Obtained / Learned / Discovered
      The entry is complete.
  Not done / Not obtained / Not learned / Not discovered
      The entry is incomplete.
  Optional
      An unfinished optional entry leaves both numbers unchanged.
      Completing it adds one to both the completed count and the total.
  Alternative line
      A choice determines whether this entry counts. See chapter 8 for
      quest paths, military camps and spells.
  Failed
      STE has recorded a failed quest. See chapter 8 for the Civil War
      missions that can later count as Done.
  Mark
      Cannot be read from a save - you tick it yourself (see chapter 9).

Content tags
  Dawnguard, Dragonborn, Hearthfire - the entry comes from that DLC.
  AE - the entry comes from Anniversary Edition / Creation Club content.
  Rare Curios - the ingredient comes from the Rare Curios Creation.
  Other tags name the Creation the entry belongs to.
  A teal tag with a short name - the entry comes from an add-on (see
  chapter 12).

To see Editor IDs next to quest names, turn on Show Editor IDs in
Settings (F6) > View. You can search by Editor ID even when it is hidden.


==============================================================================
8. THE CATEGORIES
==============================================================================

------------------------------------------------------------------------------
QUESTS - 629 rows
------------------------------------------------------------------------------

  Skyrim tab            409 rows  (main and other quests, Civil War,
                                   Factions, Regions, Creation Club and
                                   Anniversary Edition content)
  Dawnguard tab          39 rows
  Dragonborn tab         60 rows
  Townsfolk Requests    108 rows  (opened from the Skyrim tab)
  Hidden Bosses           2 rows  (opened from the Skyrim tab)
  Treasures              11 rows  (opened from the Skyrim tab)

The 629 rows include 449 automatically tracked entries and 180 manual
Mark entries. Some quests appear in more than one block. The overall
quest counter counts each of those quests once.

For 349 rows, STE checks the completion flag in the save. Another 100
rows also have a stage threshold. If the completion flag is missing,
reaching that stage or a later one can confirm completion. To check a
specific quest, press F7, choose Quests and look at Tracking Conditions.

Optional quests (12) - not needed for 100%:
  Paarthurnax, Season Unending, The Forgemaster's Fingers, Rejoining the
  College, Rebuilding the Blades, Dragon Hunting, Dragon Research,
  Reparations, Honor Thy Family, Vald's Debt, Surgery and Black Book.

ALTERNATIVE LINES

  While a choice is unresolved, STE shows the competing paths as
  Alternative line. Once the save confirms a path, STE removes the
  excluded entries from the total. These are the checks for each story.

  Civil War
    Completing The Jagged Crown for the Imperial Legion (CW02A) or the
    Stormcloaks (CW02B) selects the corresponding quest list and military
    camps. Joining a faction alone leaves the choice open.

  Dark Brotherhood
    Completing With Friends Like These... selects the Brotherhood path.
    Failing that quest or completing Destroy the Dark Brotherhood! selects
    the opposing path. With Friends Like These... stays in the checklist
    on either path.

  Dawnguard
    STE checks for completion of A New Order or The Bloodstone Chalice.
    This choice also affects four Restoration spells (see Spells below).

  Thirsk
    Completing The Chief of Thirsk Hall selects the Rieklings. Completing
    Retaking Thirsk selects the Nords, including their requests from
    Hilund, Elmus and Halbarn.

  Bittercup
    STE checks the highest stage reached in A Dying Wish. Stage 40 selects
    The Pit and stage 50 selects Fortunate Son. These checks require the
    exact stage, so a higher number alone cannot confirm either path.

FALLBACK TRACKING

  A fallback lets STE use a later quest to confirm an earlier one. This
  can explain a Done tag even when the earlier quest has missing stages
  or a failure recorded in the save. STE changes only the checklist.
  Your save and in-game journal stay unchanged.

  Civil War - Imperial Legion and Stormcloaks
    During testing, saves made without the Unofficial Skyrim Special
    Edition Patch (USSEP) often showed different progress for the same
    Civil War missions. To account for these inconsistencies, STE checks
    whether the save marks the final siege (CWSiegeObj) as complete.

      Imperial Legion    Battle for Windhelm
      Stormcloaks        Battle for Solitude

    Once the siege is complete, STE credits two missions on your chosen
    side even if you missed one or the game recorded it as failed.

      A False Front      CWMission03
      Rescue from Fort   CWMission04

    For example, if Rescue from Fort shows Failed during an Imperial
    playthrough, it changes to Done when the save records victory in
    Battle for Windhelm. Every other quest in that branch still needs
    its own completion record. The opposing branch stays excluded.

    To check this, open F7 > Quests and select either mission. Look for
    CWSiegeObj under Fallback. Search for that ID to inspect the siege.
    Both sides share the same siege ID. The Jagged Crown determines
    which side counts.

  Dragon Hunting
    Skyrim can reset the Complete flag after you finish Dragon Hunting
    (fixed by USSEP). STE can confirm Dragon Hunting from its completion
    flag or from a recorded stage of 25 or higher.

    If those checks cannot confirm completion, STE also checks Dragon
    Research. You can only finish Dragon Research after completing Dragon
    Hunting. When the highest stage reached in Dragon Research is exactly
    100, STE counts Dragon Hunting as Done.

    To check this in F7, select Dragon Hunting. Under Fallback you will
    see FreeformSkyHavenTempleD. Search for that ID to open Dragon
    Research and inspect Stages in Save.

  Scroll Scouting
    If you already have the required Elder Scroll in your inventory,
    Scroll Scouting may never start, even though its quest conditions
    account for this case. The save can then contain no completion flag
    or stage history for Scroll Scouting.

    STE checks whether you have completed Unseen Visions. If you have,
    STE counts Scroll Scouting as Done. Having the scroll in your
    inventory alone does not trigger this fallback.

    In F7, select Scroll Scouting. Search for the fallback ID DLC1VQ06
    to inspect Unseen Visions. The fallback uses its completion flag.
    A StageComplete label alone does not confirm that the flag is set.

Failed quests
  A quest that still shows Failed and counts towards the total prevents
  100% completion. For A False Front and Rescue from Fort, check the
  final siege first. Other failed quests may require an earlier save.

Black Books: "Waking Dreams" and "Epistolary Acumen" are the same quests as
"The Temple of Miraak" and "The Path of Knowledge" in the Dragonborn main
story. They are shown in both places: the Black Books block counts all 7
books, while the overall progress counts each of these quests only once.

There are 180 manual rows: 59 in the three main quest tabs, 108 Townsfolk
Requests, 2 Hidden Bosses and 11 Treasures. They carry the Mark tag and
are ticked by hand - see chapter 9.

TOWNSFOLK REQUESTS
  Opened with the TOWNSFOLK REQUESTS button in the Skyrim tab (next to the
  collapse / expand buttons); the same button brings you back. The button
  shows your progress, for example 12 / 108. The panel holds the small jobs
  and favours people across Skyrim ask of you: chopping wood, mining ore,
  gathering wheat, brawls, gifts to beggars and drunks, rare gifts,
  deliveries, dungeon delving, persuasion, the crafting tutorials and more.
  Every row here is a Mark row. Each block also has a "Mark all" button
  (double tick, shown when you point at the block title) that ticks or
  unticks the whole block at once.

HIDDEN BOSSES
  Opened with the HIDDEN BOSSES button in the Skyrim tab, right of the
  TOWNSFOLK REQUESTS button; the same button brings you back. Bosses that
  no quest leads you to: Vulthuryol in Blackreach and The Reaper in the
  Soul Cairn. They are Mark rows and count in Quests and in the overall
  progress.

TREASURES
  Opened with the Treasures button in the Skyrim tab. Its All Treasure Maps
  block contains Treasure Map I-X and Fort Neugrad Treasure Map. All 11
  rows are ticked by hand and count in Quests and overall completion.

------------------------------------------------------------------------------
LOCATIONS - 435 map locations in 37 blocks
------------------------------------------------------------------------------

  STE checks the fast-travel flag on the map marker. A visible icon
  alone does not confirm discovery. For example, Fort Dawnguard counts
  once its marker allows fast travel. Helgen counts from the start.

  Military Camps
    The checklist includes 8 Imperial camps and 8 Stormcloak camps.
    - Until The Jagged Crown confirms a side, all 16 camps show
      Alternative line and count as not discovered, even if visited.
    - After completing the Imperial or Stormcloak version of The Jagged
      Crown, your side's camps remain Alternative line and leave the
      counter. The other side's camps count normally, including any
      already discovered.

  With all Anniversary Edition content, the counter starts at 435
  locations and drops to 427 once your side is confirmed. Totals are
  lower when optional content is absent.

  The game's "Locations Discovered" statistic can be higher than the
  checklist total. For example, a camp you discovered earlier may now
  belong to the side STE excludes from your total. Completing the final
  siege does not automatically discover any camps.

------------------------------------------------------------------------------
SPELLS - 167 spells
------------------------------------------------------------------------------

  Grouped by school. Includes the spells of Dawnguard, Dragonborn and the
  Creation Club (for example Necromantic Grimoire, Saints & Seducers, The
  Cause). Conjure Staada is Optional. Master Transmute is an Alternative
  line controlled by the Bittercup choice: it is required on the path
  where it remains available, and excluded on the other path. If already
  learned, an alternative spell still counts as learned.
  Restoration ends with two blocks of spells that only one side of
  Dawnguard can buy: Dawnguard (Stendarr's Aura, Sun Fire, Vampire's Bane)
  and Vampire (Heal Undead). They follow the side you pick in the Dawnguard
  quests: until then all four show Alternative line and all count; after it
  the other side's spells show Alternative line and count only if you have
  learned them anyway.
  Annotation: a spell counts once it is learned - read its Spell Tome or be
  taught it directly.

------------------------------------------------------------------------------
SHOUTS - 27 shouts, 81 Words of Power
------------------------------------------------------------------------------

  Every word is its own row. The top bar counts shouts with all 3 words
  learned.
  A word counts once it is learned at a Word Wall and unlocked with a
  dragon soul. If a word you have learned and unlocked is still not
  counted, use that shout once and save again - some words are written
  into the save only after the shout has been used. Shouts that are
  already counted do not need to be used.

------------------------------------------------------------------------------
ENCHANTING - 58 enchantment effects
------------------------------------------------------------------------------

  Annotation: an effect counts only after you disenchant an item bearing it
  at an Arcane Enchanter. Finding or wearing the item is not enough.
  To learn Smithing Expertise, disenchant the Notched Pickaxe.

------------------------------------------------------------------------------
INGREDIENTS - 183 ingredients
------------------------------------------------------------------------------

  Each row has 4 flasks, one per effect of the ingredient in its game order.
  A lit flask is a learned effect.
  Annotation: an ingredient counts as Discovered only when ALL 4 effects are
  learned - by eating it or by brewing potions with it.
  Flame Stalk and Nightshade share a row with their equivalent Creation
  Club versions. The row shows the version with more learned effects; on
  a tie, it shows the primary version. All 4 effects must be learned on
  one version to complete the row. Effects from two partial versions are
  not combined.

------------------------------------------------------------------------------
PERKS - 282 rows
------------------------------------------------------------------------------

  The 18 skill trees (every rank of a perk is its own row), the Werewolf
  and Vampire Lord trees, and quest perks such as Agent of Mara, Agent of
  Dibella, Sinderion's Serendipity or Nightingale Armor. Werewolf and
  vampire perks stay in the save after a cure and keep counting.
  Optional: Dragon Infusion.
  Annotation: most perks need a perk point; quest perks count simply by
  finishing their quest.

------------------------------------------------------------------------------
COLLECTIBLES - 41 rows in 5 blocks, 45 entries
------------------------------------------------------------------------------

  Paragons (5), Dragon Claws (12), Dragon Priest Masks (14), Bugs in a
  Jar (8), Other Collectible Items: Diadem of the Savant and the Kagrumez
  Resonance Gems (5 gems in one row, shown as 5 gem icons; every gem counts
  on its own in Collectibles and in the overall progress).
  Annotation - IMPORTANT: an item counts only when it is placed in a
  supported cell, container or mannequin of one of the 18 tracked homes:
      Breezehome, Proudspire Manor, Honeyside, Vlindrel Hall, Hjerim,
      Severin Manor, Lakeview Manor, Windstad Manor, Heljarchen Hall,
      Bloodchill Cavern, Hendraheim, Tundra Homestead, Myrwatch,
      Shadowfoot Sanctum, Dead Man's Dread, Gallows Hall,
      Nchuanthumz and Goldenhills Plantation.
  Items in your inventory or in an untracked container do not count,
  even if the container is inside a tracked home. Use F7 to check where
  the tracker found an item.

------------------------------------------------------------------------------
BOOKS - 412 books (90 skill books + 322 other books)
------------------------------------------------------------------------------

  Skill books are grouped by skill, 5 per skill. Journals, notes, spell
  tomes, Black Books, the Elder Scrolls, Oghma Infinium and other quest
  copies are not part of the list.
  Annotation - IMPORTANT: like collectibles, a book counts only when it is
  stored in a supported place in one of the 18 tracked homes listed above.
  Reading a book does not count.
  Books are not part of the COMPLETION percentage.


==============================================================================
9. MARK - WHY SOME QUESTS ARE TICKED BY HAND
==============================================================================

For some quests STE cannot reliably determine completion from the save.
These quests carry the Mark tag. Load your character's save before you
tick them.

Why STE uses Mark

  * Repeatable quests can restart, so their current stage may tell you
    little about past completions. Examples include Companions jobs,
    Thieves Guild jobs and repeatable Dawnguard or vampire quests.

  * Townsfolk requests and favours can share a quest record. STE cannot
    reliably tell which people you helped from that record alone. Tick
    each request separately as you complete it.

  * The Thane quests of the 9 holds - the save does not keep a reliable
    trace of them (Thane of Whiterun, for example, is granted by the main
    story).

  * Hidden bosses - tick Vulthuryol and The Reaper after defeating them.

  * Treasure maps - the All Treasure Maps checklist is tracked manually.

  * Pain in the Necklace and Hrodulf's Madness also use Mark because
    STE cannot reliably confirm their completion from the save.

How to use Mark:

  - Click the Mark tag to tick a row. Its status changes to Done.
    Click again to untick it.
  - Rows are ticked one by one, even when several rows belong to the same
    quest record.
  - In the Townsfolk Requests panel, "Mark all" ticks a whole block.
  - The Mark filter pill shows how many Mark rows a tab has.
  - Ticks are saved automatically and belong to your character: each
    character (by name) has its own ticks, restored every time you load one
    of its saves. Two characters with the same name share ticks. Loading
    an older save does not roll ticks back. Use F6 > Reset Mark ticks to
    clear them for the current name.


==============================================================================
10. CREATION CLUB CONTENT
==============================================================================

The tracker reads the list of plugins from your save. Entries from a
Creation that is not in your save are hidden, and the counters and the
percentage count only what your game actually has. With the full
Anniversary Edition everything is shown; with Skyrim SE without Creation
Club content, all AE entries (and the AE section of the Skyrim tab) disappear
on their own. Fishing and Saints and Seducers have their own Creation Club
section, separate from the Anniversary Edition section. The AE tag remains
on those entries.
The same goes for Aloe Vera Leaves: they came with _ResourcePack.esl in game
update 1.6.1130 and are hidden on older versions of the game.


==============================================================================
11. LANGUAGES
==============================================================================

English is built in. Starting with STE 2.2.0, all eight translations
come in one download on Nexus Mods called STE - All Languages.zip.
The archive contains a single lang folder with these files.

      lang\de.json     German
      lang\es.json     Spanish
      lang\fr.json     French
      lang\it.json     Italian
      lang\ja.json     Japanese
      lang\pl.json     Polish
      lang\ru.json     Russian
      lang\zh.json     Traditional Chinese

Installing translations

  1. Close STE and extract STE - All Languages.zip once.
  2. To install all eight languages, copy the extracted lang folder
     into the folder containing Skyrim Tracker Extreme.exe. Merge it
     with the existing lang folder.
     To install only selected languages, open the extracted lang folder
     and copy the .json files you want into the program's lang folder.
  3. Check that the files are directly inside lang. For example, a
     Russian installation should look like this.

       Skyrim Tracker Extreme\
         Skyrim Tracker Extreme.exe
         lang\
           ru.json

  4. Start STE, press F6 and select the language under Language.
     STE remembers your choice.

The selected language changes entry names. The interface stays in
English, and untranslated entries keep their English names. You can
search by either name. Save Details also displays and sorts names in
the selected language.

If a language is missing, check for an extra folder such as lang\lang\.
Move the .json files directly into lang\ and restart STE. STE skips
unreadable files and records the reason in data\error.log.


==============================================================================
12. ADD-ONS
==============================================================================

An add-on can extend the checklist or adjust tracking for records a mod
changes. Entries can show a tag with the add-on's short name. The counts
in chapter 8 describe the built-in tables before any such changes.

To install an add-on, close STE and place the add-on's own folder inside
the addons folder beside the program. Check that addon.json is directly
inside that folder, for example:

    Skyrim Tracker Extreme\addons\xx-addon\addon.json

Restart STE and open Settings (F6) > Add-ons. New add-ons are enabled
by default.

How add-ons work
  - An add-on shows its rows only while its mod's plugin is in the loaded
    save. Load a save without that mod and the add-on stays inactive; its
    checkbox is unavailable, and your remembered on/off choice is kept.
  - An add-on can also replace or remove vanilla rows that its mod
    changes. They come back as soon as the add-on is off. When several
    add-ons change the same entry, the one whose plugin loads later wins.
  - Settings (F6) - ADD-ONS switches each add-on on or off. The save is
    read again at once; the choice is remembered. Reset view settings does
    not change it.
  - Manual Mark ticks are kept when an add-on is disabled. They return
    with its rows when it is enabled again for the same character.
  - Base language packs cover standard entries. Add-on-specific names
    need translations supplied for that add-on.
  - A damaged add-on is shown in red with "Damaged - details in
    data\error.log" and is not loaded. The reason is written to
    data\error.log.

For questions about a specific add-on, contact its author.


==============================================================================
13. SETTINGS AND FILES
==============================================================================

Everything is stored in the "data" folder next to the program:

  data\settings.json   theme, language, last opened tab, the filter of each
                       tab, compact rows, Show Editor IDs, Fast loading,
                       disabled add-ons, last save folder, window size,
                       zoom and Mark ticks
  data\error.log       appears only if something went wrong

The window always opens maximized. If you restore it to a smaller size, that
size is remembered.

Settings - Open data folder opens this folder. Settings - Reset view settings
restores view defaults and keeps Mark ticks and add-on choices.
To start from scratch, close the program and delete the "data" folder.
To keep your Mark ticks when you update the program, copy the "data" folder
into the new version. Also copy your "addons" and "lang" folders if you
use add-ons or language packs.


==============================================================================
14. TROUBLESHOOTING
==============================================================================

"Windows protected your PC"
  Check the source of the download. If unsure, cancel and obtain the
  archive from the Skyrim Tracker Extreme page on Nexus Mods.

The window stays empty
  Install the Microsoft Edge WebView2 Runtime (see chapter 2).

"This isn't a Skyrim save" / "The save file is damaged"
  Pick a .ess file from the Saves folder. If the game was still writing the
  save, wait a few seconds and load it again.

A quest, word or item I have is not counted
  - Read the annotation of that category first - most cases are explained
    there (books and collectibles must be in a tracked home, enchantments
    must be disenchanted).
  - A learned and unlocked word that is not counted: use that shout once
    and save again.
  - Make sure you loaded the newest save. Open Save Details (F7) to check
    the quest conditions or item storage. For example, search for your
    house under Books to see which books the tracker found there.
  - For A False Front, Rescue from Fort, Dragon Hunting or Scroll
    Scouting, see Fallback tracking in chapter 8. Check the related
    quest under F7 > Quests.
  - Check whether a mod changes the affected content and whether the
    player panel shows a warning.
  - If the issue persists, report the entry name, its ID, your STE
    version and what F7 shows. Check data\error.log for details.

An add-on's rows do not show up
  - The mod's plugin must be in the loaded save, and the add-on must be on
    in Settings (F6) - ADD-ONS.
  - The add-on must sit in its own folder:
      \Skyrim Tracker Extreme\addons\xx-addon\addon.json
  - Restart the tracker after adding an add-on.
  - A red add-on is damaged: the reason is in data\error.log.


==============================================================================
15. CREDITS, LICENSE AND CONTACT
==============================================================================

Skyrim Tracker Extreme - Copyright (c) 2026 Alexey Insight. All rights
reserved. Free for personal, non-commercial use. See LICENSE.txt for the
full terms.

Credits
  - FallrimTools (ReSaver) by Mark Fairchild - the save-format reading is
    based on its code (Apache License 2.0).
    https://github.com/mdfairch/FallrimTools
  - Force67/recreation - save-format research used for the spell detection.
    https://github.com/Force67/recreation
  - Fonts: Enriqueta, Barlow Semi Condensed, Crimson Text, Crimson Pro (for
    Polish and other Latin Extended-A letters) and PT Serif (for Russian
    entry names) - SIL Open Font License 1.1; Roboto Condensed for Cyrillic
    letters of the interface (Apache License 2.0).
  - Built with Tauri, Rust and other open-source libraries.
  Full details and license texts: THIRD_PARTY_NOTICES.txt

Skyrim Tracker Extreme is an unofficial fan project and is not affiliated
with or endorsed by Bethesda Softworks or ZeniMax Media. The Elder Scrolls
and Skyrim are trademarks of their respective owners.

Questions, bug reports or permission requests: see the Skyrim Tracker Extreme
page on Nexus Mods and the author's profile there.
