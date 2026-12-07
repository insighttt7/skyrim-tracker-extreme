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

* The tracker uses vanilla SE / AE tables. USSEP (Unofficial Skyrim Special
  Edition Patch) and USCCP (Unofficial Skyrim Creation Club Content Patch)
  are not required. For a save with USSEP, install and enable the separate
  USSEP - Compatibility add-on. It supplies the tracking changes for a
  patched game, including the USCCP changes; no separate USCCP add-on is
  needed (see chapter 12).

* Content added by mods is tracked ONLY through add-ons (see chapter 12).
  Without an add-on, mods that add new quests, locations, spells, perks,
  items, books or anything else to collect will not show up in the tracker,
  and mods that change vanilla quests or records can make their status
  wrong. Out of the box the tracker knows only what exists in SE / AE.

* The tracker only READS save files. It never changes, moves or deletes a
  save. Your game is never touched.

* Every category except Quests has an annotation - the small (i) icon next
  to the category title. PLEASE READ THEM. Each one explains the exact
  in-game action that makes an entry count, and some of them are not
  obvious (for example, enchantments count only after disenchanting, and
  books count only when placed in one of your homes).


------------------------------------------------------------------------------
CONTENTS
------------------------------------------------------------------------------

   1. What it is
   2. Requirements
   3. Installing and starting
   4. Loading a save
   5. The screen
   6. Keyboard shortcuts
   7. Statuses and chips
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

Skyrim Tracker Extreme reads your save file (.ess) and shows how far you are
from 100% completion of Skyrim: quests, locations, spells, shouts,
enchantments, ingredients, perks, collectibles and books. Most statuses are
read from the save; entries with a Mark chip are ticked by hand.

You pick a save, the tracker reads it in a couple of seconds and fills every
list. After you play more, save in the game and load the new save in the
tracker.

Content from mods can be added with add-ons (see chapter 12).


==============================================================================
2. REQUIREMENTS
==============================================================================

* Windows 10 or Windows 11, 64-bit.
* Microsoft Edge WebView2 Runtime. It is part of Windows 11 and of every
  up-to-date Windows 10. If the window stays empty, install the "Evergreen"
  runtime from Microsoft:
  https://developer.microsoft.com/microsoft-edge/webview2/
* Skyrim Special Edition or Anniversary Edition (Steam or GOG), any game
  language.
* Nothing else. Everything the tracker needs is inside the program.


==============================================================================
3. INSTALLING AND STARTING
==============================================================================

1. Unpack the WHOLE archive into any folder, for example your Desktop or
   Documents. There is no installer.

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

4. Windows may show a blue "Windows protected your PC" window the first
   time. This appears for new programs that are not signed with a paid
   certificate. Click "More info" and then "Run anyway".

The program is portable: copy the folder to another place or computer and it
keeps working, with your settings.


==============================================================================
4. LOADING A SAVE
==============================================================================

* Click "Choose .ess file" in the top left corner and pick a save.

* The first time, the dialog opens in the standard save folder:
      Documents\My Games\Skyrim Special Edition\Saves
  (or "Skyrim Special Edition GOG\Saves" for the GOG version). If you pick a
  save from another folder, the tracker remembers that folder and opens it
  next time.

* A loading card shows each step: reading the save, unpacking it, then every
  category. When it finishes, the tracker opens with your data.

* The tracker does not follow the game live. After a new save in the game,
  click "Choose .ess file" again (or press F4) and pick the new save.

* Progress Changed: after a second save of the same character is loaded,
  press F5 to see what changed since the save loaded before it:
      cross         a quest that became failed
      tick          an entry that is new: done, learned, discovered...
      dashed circle an entry that is no longer done (an older save)
  Failed quests come first. The box sits in the top left corner; F5 or
  Hide closes it, Esc too. Mark ticks are not part of it - they are not in
  the save. The comparison lasts while the program is open.

* If the file is not a Skyrim save, or the save is damaged or still being
  written by the game, the card says so and you can pick another file.

Tip: use a manual save or a quicksave made in a calm moment. Any save works,
but the save you see in the tracker is exactly the moment it was made.


==============================================================================
5. THE SCREEN
==============================================================================

Top bar
  - Theme button: switches between the two themes, Dragonbone Parchment
    (light, used on the first start) and Stalhrim Hollow (dark). The theme
    you pick is remembered.
  - Choose .ess file: loads a save. After loading it shows the save's name.
  - SKYRIM title.
  - Search: searches every category at once by name or by FormID / Editor ID.
  - Settings button (the gear next to the search, or F6): opens the
    Settings box, see below.

Player panel
  - Level ring with your character level and experience.
  - Location, playtime, character name, race, in-game date, number of
    plugins and light plugins, save version, form version and save number,
    taken from the save. The location is shown in the language of your game.
  - Health, Magicka and Stamina, each shown as current : maximum values
    from the save.
  - COMPLETION: your overall progress in percent. It is calculated over 8
    categories: Quests, Locations, Spells, Shouts, Enchanting, Ingredients,
    Perks and Collectibles. Books are shown separately and are not part of
    the percentage.
  - On the right: a small bar for each of those 8 categories.
  - The add-on indicator lists installed and active add-ons on hover.
  - The chart button in the top right corner of the panel opens the
    Statistics page; a second click returns to the tab you were on.
  - A red "!" next to it: the loaded save contains USSEP, but the
    USSEP - Compatibility add-on is not active. Point at it for details.
    Install and enable the add-on for accurate tracking of patched records.
    Saves without USSEP do not need this add-on.

Tabs
  - DAWNGUARD, SKYRIM, DRAGONBORN: the quest lists.
  - Enchanting, Ingredients, Spells, Shouts, Locations, Perks, Collectibles,
    Books: the other categories.

Filter pills (under the tabs)
  - All, Done / Not done (or Obtained / Learned / Discovered and their
    opposites, depending on the category), Optional, Alternative line,
    Failed, Mark. Each pill shows how many entries it holds. Pills appear
    only when the current tab has such entries.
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
  - VIEW - Show Editor IDs: shows or hides the Editor ID / FormID on the
    right of every row. The search still finds them when they are hidden.
  - TOOLS
      Progress Details (F7)   saved quest stages, tracking conditions and
                              fallback records; see below.
      Open data folder        settings.json and error.log in Explorer.
      Reset Progress Changed  clears the list of changes.
      Reset all settings      theme, compact rows, language, the filter of
                              each tab and Show Editor IDs go back to the
                              start; Mark ticks stay. It asks "Sure?" first.
      Export not done         saves every entry that is not done yet as a
                              CSV file (Tab;Block;Name;ID) that Excel opens;
                              the names are in the chosen language.
  The program version is shown at the bottom of the box.

Progress Details (Settings - Tools, or F7)
  A searchable, alphabetical list of automatically tracked quests. Manual
  Mark rows are not included. Select a quest to see:
  - Stages in Save: the stages recorded in the save, with Done / Not done
    states. Known completion and failure stages are labelled in the list.
  - Tracking Conditions: whether completion uses a saved flag or a stage
    threshold.
  - Fallback: other quest records used to confirm progress, if any.
  The list uses your chosen language and can be searched by name or ID.
  The window fills the screen height. Its list and detail columns scroll
  independently while the tracker page stays in place. F7, Hide or Esc
  closes it. Ctrl + F focuses its search while it is open.
  This is a read-only view; it does not change your save or quest states.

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

  Ctrl + F                Focus the search; in Progress Details, focus
                          that window's search.
  F4                      Choose a save (the same as "Choose .ess file").
  F5                      Show / hide Progress Changed (see chapter 4).
  F6                      Show / hide Settings (see chapter 5).
  F7                      Show / hide Progress Details (see chapter 5).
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
7. STATUSES AND CHIPS
==============================================================================

Status chips
  Done / Obtained / Learned / Discovered
      The save shows that this entry is complete.
  Not done / Not obtained / Not learned / Not discovered
      The save shows that it is not complete yet.
  Optional
      Not required for 100%. It counts only after you complete it: while it
      is not done it is left out of both numbers of the counter, so 100% is
      reachable without it. When done, it shows Done as well and counts.
  Alternative line
      One of two mutually exclusive paths (see chapter 8, Quests).
  Failed
      The quest is failed in your save (see chapter 8, Quests).
  Mark
      Cannot be read from a save - you tick it yourself (see chapter 9).

Content chips
  Dawnguard, Dragonborn, Hearthfire - the entry comes from that DLC.
  AE - the entry comes from Anniversary Edition / Creation Club content.
  Rare Curios - the ingredient comes from the Rare Curios Creation.
  Other chips name the Creation the entry belongs to.
  A teal chip with a short name - the entry comes from an add-on (see
  chapter 12).

Every row also shows its Editor ID or FormID on the right, so you can look it
up on UESP or in the game console.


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

These are the full vanilla table counts. Missing content hides its rows;
active add-ons can change the lists. Ancient Ice, Over the Edge and
Smith 'N Slash are included in the Anniversary Edition quests. The Blades
and Dark Brotherhood blocks have been reorganized, and the two Compelling
Tribute rows are no longer listed.

Most quests are read from the save: a quest counts as Done when the game
marks it completed, or, for quests the game never marks as completed, when
the save shows that its final stage was reached. Each rule was checked
against the quest data and in the game.

Optional quests (12) - not needed for 100%:
  Paarthurnax, Season Unending, The Forgemaster's Fingers, Rejoining the
  College, Rebuilding the Blades, Dragon Hunting, Dragon Research,
  Reparations, Honor Thy Family, Vald's Debt, Surgery and Black Book.

Alternative lines - mutually exclusive paths:
  - Civil War: the Imperial Legion or the Stormcloaks.
  - Dark Brotherhood: joining the Brotherhood or "Destroy the Dark
    Brotherhood!".
  - Dawnguard: the Dawnguard path or the vampire path.
  - Dragonborn, Thirsk: "The Chief of Thirsk Hall" or "Retaking Thirsk" with
    Hilund, Elmus and Halbarn.
  - A Dying Wish: "Fortunate Son" or "The Pit".
  Before the choice is confirmed, both paths show Alternative line and
  both count. Once the relevant quest or stage confirms a path, that path
  is tracked normally; the other remains Alternative line and leaves the
  counter. Civil War uses the completed version of The Jagged Crown,
  rather than joining a faction alone. A Dying Wish follows its saved
  choice stage.

Fallback tracking can confirm a quest when its own completion record is
missing. Dragon Research can confirm Dragon Hunting, and Unseen Visions
can confirm Scroll Scouting. Progress Details shows the fallback records.

Failed quests: a quest that is failed in your save is shown as Failed and
still counts in the total, so 100% is not possible while any quest is
failed. Only quests that the game itself can fail are checked. To fix it,
load an earlier save and complete the quest.

Black Books: "Waking Dreams" and "Epistolary Acumen" are the same quests as
"The Temple of Miraak" and "The Path of Knowledge" in the Dragonborn main
story. They are shown in both places: the Black Books block counts all 7
books, while the overall progress counts each of these quests only once.

There are 180 manual rows: 59 in the three main quest tabs, 108 Townsfolk
Requests, 2 Hidden Bosses and 11 Treasures. They carry the Mark chip and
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

  A location counts as Discovered when you have found it in the game - when
  you can fast travel to it.
  Annotation: travel within sight of the location to discover it. Helgen is
  the only location that counts from the very start.

  Military Camps: 8 camps of the Imperial Legion and 8 of the Stormcloaks.
  The game gives every camp to one side of the Civil War, and when the war
  is over it removes all the camps of the winning side from the map - only
  the camps of the losing side stay open for fast travel. So the camps
  follow your side:
    - Until The Jagged Crown confirms a side, all 16 camps show
      Alternative line and count as not discovered, even if visited.
    - After completing the Imperial or Stormcloak version of The Jagged
      Crown, your side's camps remain Alternative line and leave the
      counter. The other side's camps count normally, including any
      already discovered.
  With all Anniversary Edition content, the vanilla counter is 435 before
  a side is confirmed and 427 after. The USSEP - Compatibility add-on adds
  The Chill, bringing these totals to 436 and 428. Totals are lower when
  optional content is absent.
  The "Locations Discovered" line in the game's General Stats can be higher
  than the tracker. The game counts every location you have ever discovered
  over the whole playthrough and never takes one back: once discovered, a
  location stays in your save file and in that number forever, even if it
  is no longer on your map and you can no longer fast travel to it. Camps
  that disappear when the war ends are the usual example.
  The tracker shows your real, current progress: the locations you can fast
  travel to right now.
  Fort Dawnguard counts only when fast travel is available. A visible map
  marker by itself does not count as discovery.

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
  The vanilla list includes Smithing Expertise from the Notched Pickaxe.
  USSEP - Compatibility removes this effect, leaving 57 effects.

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
  USSEP - Compatibility adds the Notched Pickaxe, bringing the category to
  42 rows and 46 entries.
  Annotation - IMPORTANT: an item counts only when it is placed in a
  supported cell, container or mannequin of one of the 18 tracked homes:
      Breezehome, Proudspire Manor, Honeyside, Vlindrel Hall, Hjerim,
      Severin Manor, Lakeview Manor, Windstad Manor, Heljarchen Hall,
      Bloodchill Cavern, Hendraheim, Tundra Homestead, Myrwatch,
      Shadowfoot Sanctum, Dead Man's Dread, Gallows Hall,
      Nchuanthumz and Goldenhills Plantation.
  Items you only carry in your inventory do not count.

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

Some quests leave no reliable trace in the save file, so no program can read
them - not this tracker and not any other. The tracker does not guess: these
quests carry the Mark chip and you tick them yourself.

Why they cannot be read:

  * Radiant and repeatable quests - Companions jobs, Thieves Guild jobs,
    College of Winterhold tasks, the Dark Brotherhood contracts, the
    Dawnguard and vampire radiant quests, the First Catch radiant jobs and
    other repeatable work. The game restarts these quests over and over;
    each restart clears their stages and their "completed" flag, and the
    only thing left is a counter for the whole group.

  * Townsfolk requests and favours - chopping wood, mining, brawls, gifts,
    deliveries and the rest. The game keeps no record of which person you
    already helped.

  * The Thane quests of the 9 holds - the save does not keep a reliable
    trace of them (Thane of Whiterun, for example, is granted by the main
    story).

  * Hidden bosses - Vulthuryol and The Reaper. No quest leads to them,
    so there is no quest record to read.

  * Treasure maps - the All Treasure Maps checklist is tracked manually.

  * A few single cases, such as Pain in the Necklace, which never ends, and
    Hrodulf's Madness, which has only one stage.

How to use Mark:

  - Click the Mark chip of a row to tick it; it turns into Done and counts.
    Click again to untick it.
  - Rows are ticked one by one, even when several rows belong to the same
    quest record.
  - In the Townsfolk Requests panel, "Mark all" ticks a whole block.
  - The Mark filter pill shows how many Mark rows a tab has.
  - Ticks are saved automatically and belong to your character: each
    character (by name) has its own ticks, restored every time you load one
    of its saves.


==============================================================================
10. CREATION CLUB CONTENT
==============================================================================

The tracker reads the list of plugins from your save. Entries from a
Creation that is not in your save are hidden, and the counters and the
percentage count only what your game actually has. With the full
Anniversary Edition everything is shown; with Skyrim SE without Creation
Club content, all AE entries (and the AE section of the Skyrim tab) disappear
on their own. Fishing and Saints and Seducers have their own Creation Club
section, separate from the Anniversary Edition section. The AE chip remains
on those entries.
The same goes for Aloe Vera Leaves: they came with _ResourcePack.esl in game
update 1.6.1130 and are hidden on older versions of the game.


==============================================================================
11. LANGUAGES
==============================================================================

The tracker is in English. The names of the entries (quests, locations,
spells, shouts, perks, items, books and so on) can be shown in the language
of your game:

  German, Spanish, French, Italian, Japanese, Polish, Russian and
  Traditional Chinese.

Download the language pack you want from the Nexus page. To install it:

  1. Extract the downloaded archive to a temporary folder. If it contains
     several packs or more archives, extract the pack you want as well.
  2. Manually move its language file (xx.json) into the tracker's "lang"
     folder. Create the folder if needed. The full path must be:
       \Skyrim Tracker Extreme\lang\xx.json
     For example, the Russian file is lang\ru.json. Put the .json file
     directly in "lang", without another folder around it.
  3. Restart the tracker.
  4. Open Settings (the gear next to the search box, or F6) and pick the
     language under LANGUAGE. Your choice is remembered.

Only the entry names change; the rest of the interface stays in English.
The chosen language also applies to quest names in Progress Details.
Names a language file does not translate stay in English. The search finds
an entry by its translated name and by its English name, and by FormID /
Editor ID as always. English is built in and needs no file.

A language file that cannot be read is skipped, and the reason is written
to data\error.log.


==============================================================================
12. ADD-ONS
==============================================================================

An add-on adds support for a mod's content or adjusts tracking for records
that the mod changes. Its entries join the tracker's lists and count in
progress like other rows. An add-on's entries show a chip with its short
name.

USSEP - Compatibility adjusts the vanilla tables for saves with USSEP and
includes the USCCP tracking changes. It activates only when USSEP is in the
loaded save. A game without these patches uses the vanilla tables directly.

To install an add-on:

  1. Extract the downloaded archive to a temporary folder. If it contains
     several add-ons or more archives, extract the one you want as well.
  2. Manually move the add-on's own folder into the tracker's "addons"
     folder. Create "addons" if needed. The full path must be:
       \Skyrim Tracker Extreme\addons\xx-addon
     The folder must contain addon.json directly:
       \Skyrim Tracker Extreme\addons\xx-addon\addon.json
     For USSEP - Compatibility, the folder is "ussep-compatibility".
  3. Restart the tracker. New add-ons are switched on.

How add-ons work
  - An add-on shows its rows only while its mod's plugin is in the loaded
    save. Load a save without that mod and the add-on stays inactive; its
    checkbox is unavailable, and your remembered on/off choice is kept.
  - An add-on can also replace or remove vanilla rows that its mod
    changes. They come back as soon as the add-on is off. When several
    add-ons change the same entry, the one whose plugin loads later wins.
  - Settings (F6) - ADD-ONS switches each add-on on or off. The save is
    read again at once; the choice is remembered. Reset all settings does
    not change it.
  - Manual Mark ticks are kept when an add-on is disabled. They return
    with its rows when it is enabled again for the same character.
  - Base language packs cover standard entries. Add-on-specific names
    need translations supplied for that add-on.
  - A damaged add-on is shown in red with "Damaged - details in
    data\error.log" and is not loaded. The reason is written to
    data\error.log.

Questions about an add-on - an entry tracked wrong, a missing entry - go to
the page of that add-on, not to the tracker's page.

Anyone can make an add-on. The guide and all the tools are in the
STE Add-on Kit: https://github.com/insighttt7/ste-addons-kit


==============================================================================
13. SETTINGS AND FILES
==============================================================================

Everything is stored in the "data" folder next to the program:

  data\settings.json   theme, language, last opened tab, the filter of each
                       tab, compact rows, Show Editor IDs, the add-ons you
                       switched off, the last save folder, the window size,
                       the zoom and your Mark ticks
  data\error.log       appears only if something went wrong

The window always opens maximized. If you restore it to a smaller size, that
size is remembered.

Settings - Open data folder opens this folder. Settings - Reset all settings
goes back to the start without touching your Mark ticks.
To start from scratch, close the program and delete the "data" folder.
To keep your Mark ticks when you update the program, copy the "data" folder
into the new version. Also copy your "addons" and "lang" folders if you
use add-ons or language packs.


==============================================================================
14. TROUBLESHOOTING
==============================================================================

"Windows protected your PC"
  Click "More info" - "Run anyway". See chapter 3.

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
  - Make sure you loaded the newest save.
  - If the save contains USSEP, check that USSEP - Compatibility is
    installed and enabled. Without USSEP, use the vanilla tables.
  - Check whether another mod changes the affected content and needs its
    own tracking add-on.
  - If it still looks wrong, contact the author and add data\error.log if
    it exists, together with the save.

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
