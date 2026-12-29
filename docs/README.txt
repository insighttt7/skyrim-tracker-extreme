==============================================================================
                          SKYRIM TRACKER EXTREME
                                  v2.3.0
               A 100% completion tracker for Skyrim SE / AE
==============================================================================

Author:  Alexey Insight


------------------------------------------------------------------------------
READ THIS FIRST
------------------------------------------------------------------------------

* STE supports Skyrim Special Edition and Anniversary Edition, including
  Dawnguard, Hearthfire, Dragonborn and Anniversary Edition Creations.

* This guide uses the built-in lists with all supported content installed.
  Your totals depend on plugins, add-ons, quest choices and completed
  Optional entries.

* STE only reads saves. It never modifies your saves or game files.

* Hover over the (i) icon beside a category title for tracking requirements.


------------------------------------------------------------------------------
CONTENTS
------------------------------------------------------------------------------

   1. What it is
   2. Requirements
   3. Installing and starting
   4. Loading a save
   5. The screen
   6. Hotkeys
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

Skyrim Tracker Extreme (STE) reads Skyrim saves (.ess) and tracks eight
categories toward 100% completion. Books have a separate checklist.
STE detects progress automatically except for quests with the Mark tag.

Open a new save after playing to update your progress. STE does not
monitor the game live.


==============================================================================
2. REQUIREMENTS
==============================================================================

* Windows 10 or Windows 11, 64-bit.
* Microsoft Edge WebView2 Runtime. If it is missing, install the Evergreen
  Runtime from Microsoft at
  https://developer.microsoft.com/microsoft-edge/webview2/
* Skyrim Special Edition or Anniversary Edition (Steam or GOG), any game
  language.
* The program includes its tracking tables. You can open an .ess file
  without running Skyrim. No mod manager or script extender is required.


==============================================================================
3. INSTALLING AND STARTING
==============================================================================

1. Extract the entire archive to a folder where you can save files, such
   as your Desktop or Documents. There is no installer.

2. Check the extracted folder before starting STE.

      Skyrim Tracker Extreme\
        Skyrim Tracker Extreme.exe
        README.txt
        LICENSE.txt
        THIRD_PARTY_NOTICES.txt
        lang\README_lang.txt
        addons\README_addons.txt

   STE normally creates a data folder beside the program. If you cannot
   find your settings there, use F6 > Tools > Open data folder.

3. Start "Skyrim Tracker Extreme.exe". The window opens maximized.
   Launching STE again from the same folder restores the existing window.
   Copies in separate folders can run independently. They may share
   settings if both use the same fallback data folder.

Updating STE or moving to another computer

1. In the old copy, open Settings (F6) > Tools > Open data folder. Leave
   that folder open in Explorer, then close STE.
2. Back up settings.json. It contains your preferences, disabled add-on
   choices and Mark ticks for all characters.
3. Extract the new archive into a separate writable folder. Create a data
   folder beside the new .exe and copy settings.json into it before the
   first launch. STE carries over the UI animations preference automatically.
4. Copy your translation files into lang. Install only compatible add-ons.
   Older add-ons may use a different table format.
5. Open a familiar save and check your Mark ticks, language and add-ons
   before removing the old copy.


==============================================================================
4. LOADING A SAVE
==============================================================================

* Press F4 or click "Choose .ess file" and select a Skyrim SE / AE save.

* STE remembers the last folder you chose. If it is unavailable or you
  have never selected a save, STE checks these folders in order.

      Documents\My Games\Skyrim Special Edition\Saves
      Documents\My Games\Skyrim Special Edition GOG\Saves
      Documents\My Games
      Documents

* To skip the progress screen, enable F6 > View > Fast loading. The
  current view stays visible until the save loads or an error appears.

Progress Changed (F5)

  Open two saves in sequence, older first. STE compares them automatically.
  Press F5 to see the changes. Reversing the order reverses the direction
  of the comparison.

  Character names must match exactly and save numbers must differ.
  Otherwise STE clears the comparison. A valid comparison can show zero
  changes. Cancelling or failing to open a file keeps the previous save.

  STE compares entries common to both saves, including ingredient effects
  and stored gem counts. It skips manual entries and unresolved statuses.

  Click a change to open its tab and highlight the entry. This closes Save
  Details and keeps Progress Changed open. STE clears a search or filter
  only if it would hide the entry. Disabling an add-on hides its entries
  from the comparison. Enable it again to bring them back. Switching an
  add-on reloads the current save and keeps the existing comparison.
  The reloaded save becomes the starting point for the next comparison.

      Cross          A quest changed to Failed.
      Tick           You gained progress, such as a new ingredient effect.
      Dashed circle  Progress decreased, or a quest returned to Not done.

  The list follows the order above. Press F5, Esc or Hide to close it.


==============================================================================
5. THE SCREEN
==============================================================================

Top bar
  - Click the theme icon to the left of Choose .ess file to select one
    of three themes. The current theme appears on the right. STE
    remembers your choice.
    With the page focused, press Tab and Enter to open the picker.
    Use the arrow keys to move, Enter to select or Esc to close.
  - Choose .ess file shows the file name after loading.
  - Search by English or translated name, Editor ID or FormID. Use 1 to 6
    hex digits for a local ID or 8 for a full ID from the current save.
    The 0x prefix is optional. A local ID can match several plugins.
    Search finds Editor IDs even when hidden.
  - The gear opens Settings.

Player panel
  - Hover over a shortened value to read it in full.
  - Level ring with your character level and experience.
  - Location, playtime, character name, race, in-game date, number of
    plugins and light plugins, save version, form version and save number,
    taken from the save. The location is shown in the language of your game.
  - Health, Magicka and Stamina, each shown as current : maximum values
    from the save.
  - COMPLETION combines Quests, Locations, Spells, Shouts, Enchanting,
    Ingredients, Perks and Collectibles. STE divides the sum of completed
    units by the sum of counted units and rounds the displayed percentage
    down. Hover over the bar to see both numbers. Books are separate.

    Filters count rows. Progress counts complete shouts, fully discovered
    ingredients and individual Kagrumez gems.
  - Click a category bar to open its tab.
  - Hover over the add-on indicator to see installed and active add-ons.
  - Click the chart to open Statistics. Click again to return.
  - A red "!" means the save includes the Unofficial Skyrim Special
    Edition Patch (USSEP) without an active USSEP - Compatibility add-on.

Tabs
  - DAWNGUARD, SKYRIM, DRAGONBORN: the quest lists.
  - Enchanting, Ingredients, Spells, Shouts, Locations, Perks, Collectibles,
    Books: the other categories.

Filter pills
  - Each filter shows the number of matching rows. The labels depend on
    the category. For example, Locations uses Discovered and Not discovered.
    The main quest tabs show Failed and Mark when those rows are present.
    A row can match more than one filter, such as Optional and Done.
  - During a global search, use All, Done or Not done. Not done includes
    failed quests. Select a result group to open its tab with the search
    text intact. Clear the search to see the full list for your filter.
  - Each tab remembers the pill you picked, also after a restart.
  - A tab always opens at its start, wherever you were on the last one.

Section tools
  - Collapse all / expand all blocks.
  - Compact rows: shows more rows on the screen.
  - In Skyrim, use the Townsfolk Requests, Hidden Bosses and Treasures
    buttons to open those lists. Click the same button to return.

Each block shows a progress bar and a "done / total" counter. The counter is
in the theme colour at 0, yellow while in progress and green when complete.

When you scroll down, a compact header keeps your level, completion and
category icons within reach. Use the icons to switch tabs and the arrow
buttons to jump to the top or bottom. Click the small profile to return to
the top. Its completion bar and percentage turn green at 100%.

Click an entry name, or the Editor ID of a quest, to copy it to the
clipboard. A COPIED badge in the top right corner shows what was copied.

Settings (F6)
  Opening Settings closes Progress Changed and Save Details.
  - LANGUAGE
      Choose the language of entry names.
  - ADD-ONS
      View installed add-ons and their status. See chapter 12.
  - VIEW
      Show Editor IDs         Show quest Editor IDs. On by default.
      UI animations           Enable interface animations. On by default.
                              Theme changes, add-on transitions,
                              smooth scrolling and the loading screen
                              keep their own behavior.
      Skia Graphite           On by default. WebView2 decides whether to
                              use it. Restart STE after changing this setting.
      Fast loading            Skip the progress screen. Off by default.
  - TOOLS
      Save Details (F7)       Inspect quest stages and item storage.
      Progress Changed (F5)   Open the latest comparison when available.
      Open data folder        Open the settings and log folder in Explorer.
      Export not done         Save incomplete entries as CSV.
  - RESET
      Reset Mark ticks        Remove all ticks for the current character.
                              Click Sure? within 3 seconds to confirm.
                              Closing Settings or changing saves cancels it.
      Reset view settings     Restore the default theme, English,
                              normal rows, All filters and visible IDs.
                              UI animations and Skia Graphite turn on.
                              Fast loading turns off. Restart to apply
                              Graphite changes.
                              Mark ticks, add-on choices, zoom, window
                              size and the last save folder are kept.
      Reset Progress Changed  Clear the latest comparison immediately.
                              The current save stays open.

Export not done
  Export covers all tabs, including Books, regardless of search and
  filters. The UTF-8 file includes a BOM and uses semicolons.

      Tab;Block;Name;ID;Status

  Names use the selected language. Nested groups appear as Block / SubBlock.
  ID contains the Editor ID or row key. Status uses the category label,
  such as Not learned. Failed quests and unticked manual entries on the
  active path use Failed and Mark. A partially collected set appears once.

  For the built-in lists, the export skips completed entries, Alternative
  line entries and unfinished Optional quests, spells and perks.

Save Details (F7)
  Browse Quests, Collectibles and Books even before opening a save.
  F7 is unavailable during loading. Fast loading keeps an open panel
  visible and refreshes it on success. A loading screen or error closes it.

  Press Ctrl + F to search the selected list by English or translated
  name, Editor ID, local record ID or plugin name. For stored items,
  you can also search by house or storage ID. This search matches text.
  Use the main search for full FormIDs from the current save.
  Each list remembers its search and selection as you switch between them.

  Select an entry on the left. Click an ID or plugin on the right to
  copy it. Save Details is read-only and can stay open alongside F5.

  Quests
    Stages in Save shows Done, Not done or Unknown for each stage.
    "No stages recorded" means the list is empty. "Stage data unavailable"
    means STE could not read it reliably.

    StageComplete and StageFailed label potential completion and failure
    stages. The status beside each stage shows what the save records.

    Under Tracking Conditions, Flag means STE checks the completion flag.
    Stage gives an additional threshold. Reaching that stage or a later
    one can confirm completion unless the candidate has failed.

    Fallback lists related quests. A listed rule may not have triggered.
    Manual quests are omitted from this view.

  Collectibles and Books
    House and Storage ID show where STE found each item. Containers and
    mannequins have their own IDs. Cell identifies the room for loose
    items. An item can appear in several places.

    Obtained means the requirement is met. A fraction shows progress.
    Not obtained means a complete scan found no match. Unknown means
    the scan was inconclusive.

Statistics page
  - Your favourite weapon, spell, school of magic and shout, each with how
    many of your last 100 uses it took.
  - General Stats grouped by General, Quest, Combat, Magic, Crafting,
    Crime and Other, plus Total Kills.
  - Click the STATISTICS title to copy the whole list as text.


==============================================================================
6. HOTKEYS
==============================================================================

  Ctrl + F                Focus the search; in Save Details, focus
                          that window's search.
  F4 or Ctrl + O          Choose a save.
  F5                      Show / hide Progress Changed.
  F6 or Ctrl + comma      Show / hide Settings.
  F7                      Show / hide Save Details.
  F11                     Full screen on / off.
  Esc                     Close open panels. In the main search field,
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
      A choice determines whether the entry counts. Some entries count
      while the choice is pending.
  Failed
      A failed quest can block 100% completion if it still counts.
  Mark
      You record completion by hand.

Content tags
  Dawnguard, Dragonborn, Hearthfire - the entry comes from that DLC.
  AE - the entry comes from Anniversary Edition / Creation Club content.
  Rare Curios - the ingredient comes from the Rare Curios Creation.
  Other tags name the Creation the entry belongs to.
  A teal tag identifies the add-on that supplies the entry.


==============================================================================
8. THE CATEGORIES
==============================================================================

------------------------------------------------------------------------------
QUESTS - 629 rows
------------------------------------------------------------------------------

  Skyrim                409
  Dawnguard              39
  Dragonborn             60
  Townsfolk Requests    108
  Hidden Bosses           2
  Treasures              11

STE tracks 449 rows automatically. Of these, 349 use the completion flag
and 100 also accept a stage threshold. Failure takes priority for the
same quest record. The remaining 180 rows use Mark.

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
    This choice also affects four Restoration spells.

  Thirsk
    Completing The Chief of Thirsk Hall selects the Rieklings. Completing
    Retaking Thirsk selects the Nords, including their requests from
    Hilund, Elmus and Halbarn.

  Bittercup
    STE checks the highest stage reached in A Dying Wish. Stage 40 selects
    The Pit and stage 50 selects Fortunate Son. These checks require the
    exact stage, so a higher number alone cannot confirm either path.

FALLBACK TRACKING

  A later quest can confirm an earlier one, even if the earlier quest
  shows missing stages or a failure. In F7 > Quests, look under Fallback
  and search for the listed Editor ID to inspect the related quest.

  Civil War - Imperial Legion and Stormcloaks
    Completing the final siege (CWSiegeObj) credits A False Front
    (CWMission03) and Rescue from Fort (CWMission04) on your chosen side,
    even if you missed or failed them.

      Imperial Legion    Battle for Windhelm
      Stormcloaks        Battle for Solitude

    Both sides share the siege ID. The Jagged Crown determines which
    side counts. Other missions still need their own completion record.

  Dragon Hunting
    STE accepts the completion flag or stage 25 or higher. If the flag
    resets, Dragon Research (FreeformSkyHavenTempleD) can also confirm
    Dragon Hunting when its highest reached stage is exactly 100.

  Scroll Scouting
    If you already have the Elder Scroll, Scroll Scouting may never start.
    STE credits it when Unseen Visions (DLC1VQ06) has its completion flag
    set. Having the scroll alone is insufficient.

Black Books: "Waking Dreams" and "Epistolary Acumen" are the same quests as
"The Temple of Miraak" and "The Path of Knowledge" in the Dragonborn main
story. They are shown in both places: the Black Books block counts all 7
books, while the overall progress counts each of these quests only once.

The three main tabs contain 59 manual rows. The following lists are
entirely manual.

TOWNSFOLK REQUESTS
  Jobs and favours such as gathering wheat, mining ore, deliveries,
  brawls and crafting tutorials.

HIDDEN BOSSES
  Vulthuryol in Blackreach and The Reaper in the Soul Cairn.

TREASURES
  Treasure Maps I-X and Fort Neugrad Treasure Map.

------------------------------------------------------------------------------
LOCATIONS - 435 map locations in 37 blocks
------------------------------------------------------------------------------

  STE checks the fast-travel flag on the map marker. A visible icon
  alone does not confirm discovery. For example, Fort Dawnguard counts
  once its marker allows fast travel. Helgen counts from the start.

  The "Locations Discovered" line in the game's General Stats can be higher
  than the tracker. The game counts every location you have ever discovered
  over the whole playthrough and never takes one back: once discovered, a
  location stays in your save file and in that number forever, even if it
  is no longer on your map and you can no longer fast travel to it. Camps
  that disappear when the war ends are the usual example.
  The tracker shows your real, current progress: the locations you can fast
  travel to right now.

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

------------------------------------------------------------------------------
SPELLS - 167 spells
------------------------------------------------------------------------------

  Spells are grouped by school. Conjure Staada is Optional.

  Master Transmute starts as an Alternative line. STE uses the following
  Bittercup choices to determine whether the spell is required. Each
  stage check uses the exact highest stage reached in the named quest.

    Fortunate Son, stage 1000     Required
    Fortunate Son, stage 400      Excluded
    A Dying Wish, stage 40        Excluded
    The Pit completed             Excluded

  A learned alternative spell still counts even on an excluded path.

  Restoration ends with two blocks of spells that only one side of
  Dawnguard can buy: Dawnguard (Stendarr's Aura, Sun Fire, Vampire's Bane)
  and Vampire (Heal Undead). They follow the side you pick in the Dawnguard
  quests: until then all four show Alternative line and all count; after it
  the other side's spells show Alternative line and count only if you have
  learned them anyway.
  A spell counts once learned from a Spell Tome or taught directly.

------------------------------------------------------------------------------
SHOUTS - 27 shouts, 81 Words of Power
------------------------------------------------------------------------------

  Every word is its own row. The top bar counts shouts with all 3 words
  learned.
  STE checks the word records in your save. If a word you have learned
  and unlocked is missing from the checklist, try using the shout once,
  then save again and open the new file. Words already counted need no
  further action.

------------------------------------------------------------------------------
ENCHANTING - 58 enchantment effects
------------------------------------------------------------------------------

  STE checks the learned enchantment records in the save. To learn an
  effect, disenchant an item bearing it at an Arcane Enchanter. Finding
  or wearing the item is not enough.
  To learn Smithing Expertise, disenchant the Notched Pickaxe.

------------------------------------------------------------------------------
INGREDIENTS - 183 ingredients
------------------------------------------------------------------------------

  Each row has 4 flasks, one per effect of the ingredient in its game order.
  A lit flask is a learned effect.
  An ingredient counts as Discovered only when all four effects are
  learned by eating it or brewing potions with it.
  Flame Stalk and Nightshade share a row with their equivalent Creation
  Club versions. The row shows the version with more learned effects; on
  a tie, it shows the primary version. All 4 effects must be learned on
  one version to complete the row. Effects from two partial versions are
  not combined.

------------------------------------------------------------------------------
PERKS - 282 rows
------------------------------------------------------------------------------

  Each rank has its own row. STE tracks all 18 skill trees, Werewolf,
  Vampire Lord and quest perks such as Agent of Mara. Werewolf and
  vampire perks still count after a cure.
  Optional: Dragon Infusion.
  STE checks perk records and certain learned abilities, such as
  Prowler's Profit. For a quest reward, check that the character has
  actually received the perk.

------------------------------------------------------------------------------
COLLECTIBLES - 41 rows in 5 blocks, 45 entries
------------------------------------------------------------------------------

  5 Paragons, 12 Dragon Claws, 14 Dragon Priest Masks, 8 Bugs in a Jar,
  the Diadem of the Savant and 5 Kagrumez Resonance Gems.

  The five gems share one row but count individually. Three stored gems
  light up three icons, add three units to completion and show 3 / 5 in
  F7. The row stays Not obtained until all five are stored.

  Store items in a supported cell, container or mannequin in one of
  these 18 homes.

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
  Store books in the same places as collectibles. Reading a book or
  carrying it does not count. Books do not affect overall completion.


==============================================================================
9. MARK - WHY SOME QUESTS ARE TICKED BY HAND
==============================================================================

STE uses Mark when a save cannot reliably confirm completion. Repeatable
jobs can restart, and several requests can share a single quest record.
Other examples include the Thane quests, Pain in the Necklace and
Hrodulf's Madness.
  - Load your character's save. Click Mark to tick an entry or Done
    to undo it. Entries sharing a quest record have separate ticks.
  - In Townsfolk Requests, hover over a block title and click the double
    tick to mark the whole block, including filtered rows. If all rows
    are ticked, the button clears them.
  - The Mark filter includes both ticked and unticked entries. Ticked
    entries also appear under Done.

STE saves ticks by character name. Characters with the same name share
ticks, and loading an older save keeps them. To clear them for the current
name, use F6 > Reset > Reset Mark ticks.


==============================================================================
10. CREATION CLUB CONTENT
==============================================================================

STE hides entries for missing Creation plugins and excludes them from
the totals. Fishing and Saints & Seducers appear under Creation Club
and keep the AE tag. Aloe Vera Leaves require _ResourcePack.esl.


==============================================================================
11. LANGUAGES
==============================================================================

English is built in. The eight translations are available on Nexus Mods
in STE - All Languages.zip.
The archive contains a single lang folder with these files.

      lang\de.json     German
      lang\es.json     Spanish
      lang\fr.json     French
      lang\it.json     Italian
      lang\ja.json     Japanese
      lang\pl.json     Polish
      lang\ru.json     Russian
      lang\zh.json     Traditional Chinese

Close STE and extract the pack. Copy the desired .json files directly
into lang beside the .exe. For example, Russian uses lang\ru.json.
Restart STE and select the language under F6 > Language.

Entry names change, including the names and sorting in Save Details.
The interface and untranslated entries stay in English. Search accepts
both English and translated names.

In lang, STE loads the first valid file for each language code in
filename order and logs duplicates and unreadable files in error.log.


==============================================================================
12. ADD-ONS
==============================================================================

Add-ons can add, replace or remove entries to match a mod. Close STE and
place each compatible add-on in its own folder beside the other add-ons.

    Skyrim Tracker Extreme\addons\xx-addon\addon.json

Restart STE and open a save. In F6 > Add-ons, the checkbox shows your
preference and the status shows whether the add-on is active. New add-ons
are enabled by default.

  Load a save to enable            Open a save first.
  Plugin not found in save         The required mod plugin is absent.
  Inactive                         The add-on is switched off.
  Inactive - missing dependencies  A required add-on is missing or inactive.
  Active                           STE is using this add-on.
  Damaged                          Check error.log for details.

Switching an add-on reloads the current save. STE remembers the change
after a successful reload. If the plugin is absent, the checkbox is
disabled and your preference is kept.

When several add-ons replace the same entry, the later plugin wins.
Disabling an add-on preserves its Mark ticks.

An add-on can include its own translations. Place each language file
beside addon.json. For example, a German translation goes here.

    Skyrim Tracker Extreme\addons\xx-addon\de.json

Restart STE and select the language under F6 > Language. You can use
an add-on translation without installing the main language pack.
Only the winning add-on supplies a translation for a replaced entry.
Missing names use a matching base translation when available, then
the English name. A broken translation is logged in error.log and
does not disable the add-on.


==============================================================================
13. SETTINGS AND FILES
==============================================================================

Open Settings (F6) > Tools > Open data folder to find the files STE is
using. At startup STE chooses the first writable location in this order.

  1. data\ beside Skyrim Tracker Extreme.exe
  2. %LOCALAPPDATA%\Skyrim Tracker Extreme\
  3. %TEMP%\Skyrim Tracker Extreme\

If none of these locations works, STE tries the system temporary folder
itself. Temporary files can be removed by Windows. For reliable storage,
keep the program in a writable folder and back up your settings.

  settings.json   Theme, language, last tab, filters, compact rows,
                  Show Editor IDs, Fast loading, UI animations, Skia
                  Graphite, disabled add-ons, last save folder, window
                  size, zoom and Mark ticks grouped by character name.

  error.log       Created when STE first records an error or warning.
                  A warning can appear even if a save opens successfully.

Keep lang and addons beside the .exe. STE remembers the restored window
size and starts maximized.

To reset all preferences and Mark ticks, open the data folder, close STE
and rename settings.json to an unused backup name. Restart STE to use the
defaults. To restore your settings, close STE and put the backup back
under its original name.


==============================================================================
14. TROUBLESHOOTING
==============================================================================

"Windows protected your PC"
  Check the source of the download. If unsure, cancel and obtain the
  archive from the Skyrim Tracker Extreme page on Nexus Mods.

The window stays empty
  Install the Microsoft Edge WebView2 Runtime.

"This isn't a Skyrim save" / "The save file is damaged"
  Pick an .ess file from the Saves folder. If the game was still writing the
  save, wait a few seconds and load it again.

"Plugin block size mismatch" in error.log
  The plugin list in the save took up a different number of bytes than
  the save reported. STE continues with the plugins it read. This warning
  alone does not mean the save is damaged.

A quest, word or item I have is not counted
  - Check the newest save and hover over the category's (i) icon.
  - Use F7 to inspect quest conditions or item storage. For example,
    search for a house under Books to see the books found there.
  - For A False Front, Rescue from Fort, Dragon Hunting or Scroll
    Scouting, see Fallback tracking in chapter 8.
  - Check for mods affecting the entry and warnings in the player panel.
  - If the issue persists, report the entry name, its ID, your STE
    version and what F7 shows. Check error.log for details.

"Settings could not be saved"
  Open F6 > Tools > Open data folder. Check that you can write files there.
  Back up settings.json and move STE to a writable folder if needed.
  Changes made since the last successful write may be lost on exit.

"Loading timed out"
  An add-on reload took longer than 30 seconds. The previous save stays
  open. Wait for the operation to finish before trying again.

"This save is no longer active"
  Press F4 and select the save again before changing add-ons.

"Couldn't read a tracker table"
  Check error.log in the active data folder. Verify that installed
  add-ons support your STE version. If the problem persists, try a
  freshly extracted copy without add-ons.

F5 does not open
  Open two saves in succession with exactly the same character name and
  different save numbers. After Reset Progress Changed, open another
  matching save to create a new comparison.

F7 shows Unknown
  STE could not establish the stage or item status. For a stored item,
  check the house and storage ID, then try another completed save.
  An unknown result alone does not mean you lost the item.

My Mark ticks are missing
  Check the character name and open the data folder from F6. If you
  moved STE, check that the active settings.json contains your previous
  settings. See chapter 13 before restoring a backup.

The completion total changed
  Compare the plugins in your saves and the active add-ons. Selecting a
  quest path can exclude entries. Completing an Optional entry can add
  it to the total. See chapters 7 and 8.

A translation is missing
  Check for a nested lang\lang folder or duplicate language codes.
  Restart STE and check error.log for skipped files.

An add-on's rows do not show up
  Check the folder layout in chapter 12 and restart STE. Open a save
  with the required plugin and check the status in F6 > Add-ons.
  Enable missing dependencies or check error.log for a damaged add-on.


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
  - Fonts under the SIL Open Font License 1.1 include Tracker Title
    (a modified version of Enriqueta), Barlow Semi Condensed, Crimson Text,
    Crimson Pro (Polish and other Latin Extended-A letters) and PT Serif
    (Russian entry names). Roboto Condensed supplies Cyrillic letters
    for the interface (Apache License 2.0).
  - Built with Tauri, Rust and other open-source libraries.
  Full details and license texts: THIRD_PARTY_NOTICES.txt

Skyrim Tracker Extreme is an unofficial fan project and is not affiliated
with or endorsed by Bethesda Softworks or ZeniMax Media. The Elder Scrolls
and Skyrim are trademarks of their respective owners.

Questions, bug reports or permission requests: see the Skyrim Tracker Extreme
page on Nexus Mods and the author's profile there.
