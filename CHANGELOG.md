# Changelog

## v2.3.0 - 2026-12-29

### New

- Added the Dwemer Citadel theme.
- Add-ons can include translations alongside `addon.json`. The language selector in Settings works without the main language pack.
- Clicking an entry in Progress Changed opens its tab, expands its block and highlights it. The comparison stays open.
- The Tools section in Settings can reopen the latest comparison.
- All nine categories support searches by local or full FormID. Full IDs follow the current save's load order, including light plugins.
- The Export not done CSV includes a `Status` column with distinct labels for failed quests and unticked Mark entries.
- The View section in Settings includes a switch for UI animations. It takes effect immediately and leaves theme changes, add-on transitions, smooth scrolling and the loading screen unchanged.
- Skia Graphite can be disabled in the View section of Settings. Changes take effect after a restart.

### Interface

- The Add-ons list shows two entries at a time. Each lists the version and author below the name, followed by the plugin and activation status.
- Navigating from Progress Changed clears a search or filter only if it would hide the selected entry.
- Fast loading keeps the current screen visible until the next save is ready.
- STE remembers the selected tab and the Ingredients filter.

### Fixes

- Mark and Done stay underlined while pressed.
- Ticking an entry with UI animations off no longer makes the block border flash.
- Progress Changed skips entries with an unknown status.
- Disabling an add-on hides its entries without replacing the comparison. Re-enabling it restores them.
- Repeated clicks during a load or reload no longer start a second operation.
- Mark all can no longer change the previous character's ticks while another save loads.
- Save Details stays unavailable during loading and closes if the load fails.
- Cancelling the file dialog or returning from a loading error leaves the previous save open.
- After a loading error, focus returns to the search field unless another panel is open.
- STE reads `settings.json` files saved with a UTF-8 BOM, preserving settings and Mark ticks.
- STE no longer deletes temporary folders whose names start with `SkyrimTrackerExtreme_` at startup.
- Checking folder permissions leaves any existing `.write_test` file untouched.
- Importing a JSON file with invalid progress lists no longer clears the checklist.

### Technical

- Starting STE twice from the same folder brings the first window to the front. Copies in different folders can run independently.
- Settings, Mark ticks and translations carry over from 2.2.0.
- If a save's plugin list differs from its declared size, STE logs a warning in `data\error.log` and uses the plugins it could read.
- Rust handles progress counts, tracking rules, statistics, FormID lookup, save comparisons and CSV exports.
- The command-line parser retains the `skyrim-tracker/2` JSON format.
- The interface is written in TypeScript. Building the desktop app requires Node.js and npm. The portable app runs without either.
- Nine CSV tables have new column names.
- `MapMarkerExport.csv` is now `map_markers.csv`. Map markers use six-digit local IDs.
- Mark quests use `manual` in the `TrackingMode` column.
- Tracking rules use category codes such as `QUST`, `SPEL` and `LCTN`.
- Add-ons using the previous columns or codes require an update. For USSEP, use USSEP-Compatibility 1.0.2.

**629 quests, 2292 entries.**

## v2.2.0 - 2026-12-14

### New

- Add-ons can add, replace or remove checklist entries.
- Enabling or disabling an add-on in Settings (F6) reloads the current save. STE applies only enabled add-ons whose plugins are present in that save.
- Save Details (F7) opens from Settings or the keyboard and can stay open alongside Progress Changed (F5).
- The Quests tab in Save Details shows recorded stages, completion and failure labels, tracking conditions and fallback records. Manual Mark entries stay in the main checklist.
- Collectibles and Books show which homes hold each item, including the container, mannequin or room ID and its plugin. An incomplete scan can return Unknown.
- Search in Save Details (Ctrl + F) finds entries by name, ID, plugin or house. Each list remembers its search and selection.
- Clicking an ID or plugin name in the details pane copies it.
- Fast loading skips loading animations and shows results as soon as they are ready. A static indicator appears after 200 ms. The option is off by default.
- The player panel shows current and maximum Health, Magicka and Stamina.

### Interface

- The player panel keeps its four-row layout in narrow windows. Icons replace labels when space is tight, and tooltips show shortened values in full.
- The level ring displays the saved XP immediately in both themes.
- The compact header's progress bar and percentage turn green at 100%.
- Both themes use the updated Shouts icon in the tabs, compact header and Statistics.
- Reset all settings is now called Reset view settings. It restores the default view, including Fast loading, and keeps Mark ticks.

### Fixes

- Saves load faster and the compact header opens sooner on first use.
- Switching themes after visiting several tabs no longer freezes the interface or shifts the scroll position.
- Tab and other browser navigation keys no longer move focus or activate controls. Tracker shortcuts and text editing still work in search fields.
- Civil War quests and military camps follow the side chosen in The Jagged Crown. Joining a faction alone no longer closes the other path.
- If Skyrim resets the completion flag for Dragon Hunting, stage 100 of Dragon Research confirms completion. USSEP fixes the underlying game issue.
- Completing Unseen Visions also confirms Scroll Scouting when carrying the Elder Scroll prevented that quest from starting.
- Fort Dawnguard counts as discovered only when fast travel is available. The parser treats unreadable markers as unknown.
- Flame Stalk and Nightshade each use the variant with the most learned effects. The primary variant wins a tie. All four effects must come from one variant.
- Differences in plugin name capitalisation no longer cause STE to miss progress.
- STE detects damaged and truncated saves more reliably. Failed loads preserve the last successfully opened save.
- Tracking rules evaluate `done` and `not_done` consistently across categories. Missing plugins and unknown records no longer satisfy `not_done`.

### Technical

- The command-line parser includes item locations in the `storage` section of its JSON export.

### Removed

- Removed both Compelling Tribute entries from Quests.

### Content

- Added support for 10 more homes for books and collectibles, bringing the total to 18.
- Added Ancient Ice, Over the Edge and Smith 'N Slash to Quests.
- All Treasure Maps includes 11 manual Mark entries for Treasure Maps I-X and the Fort Neugrad Treasure Map.
- Fishing and Saints and Seducers have their own Creation Club section outside the Anniversary Edition section.
- Reorganised the Blades and Dark Brotherhood blocks.
- The Forgemaster's Fingers and Black Book are now optional.
- The choice in Bittercup determines whether Master Transmute appears on the alternative path.
- Updated the completion and failure stage labels in Save Details without changing quest tracking conditions.

**629 quests, 2292 entries.**

## v2.1.1 - 2026-11-07

### New

- Progress Changed (F5) compares the current save with the previous save of the same character. A tick marks new progress, a cross marks a newly failed quest and a dashed circle marks an entry that is no longer complete. Esc closes the comparison.
- F4 opens the save dialog.
- F11 toggles full screen.
- The gear button beside the search field and F6 open Settings. The panel shows the program version at the bottom.
- Language selection moved from the language button to Settings.
- Settings can reset Mark ticks for the current character.
- The View section can show or hide Editor IDs.
- The Tools section provides access to the data folder.
- Tools can clear the latest comparison or reset all settings while keeping Mark ticks.
- Tools can export all incomplete entries to a CSV file.
- A red exclamation mark in the player panel warns of a missing USSEP. It also warns of a missing USCCP for saves with Anniversary Edition content beyond the four free Creations. A tooltip identifies the missing patch.

### Interface

- Each tab remembers its status filter between sessions and opens at the top.
- Browser shortcuts for reloading, printing and searching are disabled. The zoom shortcuts still work.
- Settings opens on the right, opposite Progress Changed.
- The level ring tooltip shows the XP needed for the next level instead of a percentage.
- In the dark theme, annotations, the language list and the COPIED and zoom badges match the block colour. The selected language stands out more clearly.
- The moon icon on the theme button has smoother edges.
- The loading card's dashed frame uses the theme colour while reading a save and turns green when ready. The light theme uses bronze for the frame.
- The dark theme uses its accent colour for No Save Loaded and Reading Your Save.
- The line under each annotation title aligns with the block behind it.

### Fixes

- Pressing a key after clicking a button no longer adds a focus outline.
- Entries hidden because a plugin was missing now use the selected language when they reappear.
- Missing Creation Club plugins no longer delay updates to Mark ticks, counters, filters or percentages after using Mark or Mark all.
- Searching across tabs no longer resets the progress shown in other categories' block counters to zero.
- The Aloe Vera Leaves entry appears only when the save includes `_ResourcePack.esl`, so games before 1.6.1130 can reach 100% in Ingredients.

### Removed

- Removed the four Discovering Ruunvald journals from Books.
- Removed Admonition Against Ebony, Crypt of the Heart - Draft, Decree of Monument, Midden Incident Report, Spider Experiment Notes and The Keepers of the Razor from Books.

### Content

- Added Riften Docks from Shadowfoot Sanctum to Locations.
- The Military Camps block adds 8 Imperial and 8 Stormcloak camps, bringing Locations to 436 entries.
- Before joining a side, all 16 camps appear as Alternative line and count as undiscovered. After joining, only the opposing side's 8 camps count towards progress.
- Added "The Legend of Red Eagle", "A Kiss, Sweet Mother", "Tamrielic Lore: Revised" and "Saints and Seducers". The Books tab now contains 412 entries.
- Updated 9 book titles to match USSEP, including Death Blow of Ebernanit, The Nirnroot Missive and "Where Were You When the Dragon Broke?".
- Added Diadem of the Savant and Notched Pickaxe to Collectibles, bringing the total to 46.
- The Other Collectible Items block groups both new items with the Kagrumez gems.

**617 quests, 2281 entries.**

## v2.1.0 - 2026-10-26

### New

- Entry names are available in German, Spanish, French, Italian, Japanese, Polish, Russian and Traditional Chinese. The interface stays in English.
- Each language is a separate download for the `lang` folder. STE remembers the language selected beside the search field.
- Search accepts both English and translated names.
- The chart button in the player panel opens Statistics. It shows the General, Quest, Combat, Magic, Crafting, Crime and Other groups, plus Total Kills.
- Statistics also shows the character's favourite weapon, spell, school of magic and shout.
- Clicking the Statistics heading copies the full list.
- Clicking an entry name or quest Editor ID copies it. A COPIED badge confirms what was copied.

### Interface

- Entry names use the title font, with consistent row heights across languages.
- Shouts display each dragon word in capitals alongside its meaning.
- The fonts display `f` and `i` separately in words containing `fi`.
- The Optional label always appears first.
- Selected filters show their underline immediately.
- Tabs switch and progress bars fill instantly.
- The loading card moves faster and displays its final step in full while the tracker prepares the results.
- The loading card frame turns green while STE reads a save.
- The Shouts icon uses a solid triangle.

### Fixes

- The counters on the Townsfolk Requests and Hidden Bosses buttons remain legible when pressed in the light theme.
- The active tab keeps its colour on hover in the light theme.
- Switching themes with the header and tabs pinned no longer causes flickering.
- Double-clicking buttons, tabs or counters no longer selects text.
- The loading error badge renders correctly.

### Technical

- Rewriting the style sheets halved their size without changing the layout.

### Content

- Dungeon Delving entries in Townsfolk Requests show only the requested item, such as Hrolfdir's Shield or Helm of Winterhold.
- Corrected Lair's Retreat to Liar's Retreat.
- Updated the quest title Composure, Speed, and Precision.
- Updated the names of both halves of the Amethyst Dragon Claw.
- Quest Perks are in alphabetical order.

**617 quests, 2268 entries.**

## v2.0.0 - 2026-10-20

### New

- STE remembers the zoom level set with Ctrl and the mouse wheel or the plus and minus keys. A badge briefly shows the new level.
- Ctrl + F moves focus to the search field.
- The player panel shows playtime and the in-game date.

### Interface

- The window opens once the interface and theme background are ready.
- Cyrillic names use the interface font.
- Both themes have new backgrounds visible through translucent panels.
- The dark theme has a new colour palette.
- Both themes use coloured text for labels and filters.
- The Hearthfire label uses wood tones to distinguish it from the Not label.
- Hidden Bosses has a new icon.
- On screens at least 1400 pixels wide, the interface scales up by 5% instead of 10%.
- Blocks open and close instantly, eliminating stutter in large lists.

### Fixes

- Creation Club entries reappear when switching to a save that includes the relevant content.
- The mini profile stays in place when the header becomes pinned.
- The Mark animation no longer replays when reopening a tab.
- Pressing End or scrolling to the bottom no longer changes the page height.
- Switching themes no longer stutters.
- Annotation tooltips no longer end with a full stop on a line of its own.

### Technical

- Rust and Tauri 2 replace Python and pywebview. Tracking results match version 1.1.0.
- STE ships as a single executable without a separate `libs` folder.
- Startup and save loading are several times faster, and memory use is lower.

### Removed

- Removed Gallows Hall and Japhet's Folly from Locations because neither has a permanent map marker.

### Content

- Added Kill the Forsworn Leader and Kill the Dragon to Townsfolk Requests.
- The Some Light Theft block includes requests from Dengeir of Stuhn, Malur Seloth and Stands-In-Shallows.
- Added Through a Glass, Darkly to the Anniversary Edition section.
- If I had a Hammer, Swift as an Arrow and The Edge of Ruin count at their final stages because Skyrim does not set their completion flags.
- Locations count as discovered only when fast travel is available. A marker revealed by a note or quest alone no longer counts.
- Added Chillwind Depths and Blackbone Isle, bringing Locations to 419 entries.
- The Chill uses the USSEP map marker.

**617 quests, 2268 entries.**

## v1.1.0 - 2026-10-10

### New

- Stalhrim Hollow (dark) and Dragonbone Parchment (light) replace Daedric Space and Stalhrim Parchment.
- The Hidden Bosses panel sits beside Townsfolk Requests in the Skyrim tab. Vulthuryol in Blackreach and The Reaper in the Soul Cairn count as manual Mark entries in Quests.
- Search includes Townsfolk Requests and Hidden Bosses.
- Spells includes an Alternative line filter.

### Interface

- Both themes have new colours, labels and cursors.
- Enriqueta, Barlow Semi Condensed and Crimson Text use font hinting for sharper text on Windows.
- The new app icon matches the themes.
- Dragonbone Parchment is the default on first launch. STE remembers subsequent theme choices.
- A pencil icon identifies Mark entries.
- The player panel uses the labels `Save v:` and `Form v:` and shows the save number last.
- The interface is 10% larger on screens at least 1400 pixels wide.
- The AE section heading now reads Anniversary Edition in full.

### Fixes

- Opening a tab from search results hides sections with no matches, including their headings and buttons.
- Coming of Age counts as complete at stage 81 even when Skyrim leaves its completion flag unset.
- Corrected the final stages for Surgery (50), Dragon's Breath Mead (20) and My Pet Mudcrab (30).
- Sanuarach Mine, The Pale Lady and Lair's Retreat now count as complete at stage 100.
- Speak to Degaine uses only `T01DegaineFavor` to determine completion.

### Technical

- `settings.json` stores the theme as `dark` or `light`. STE converts the previous values from 1.0.0 automatically.
- The third-party notices acknowledge the author's permission to use code from `Force67/recreation`.
- Updated the font notices for the new typefaces.

### Removed

- Removed the First Catch quest entry from the First Catch block.
- Removed Trius' Trinket because the quest cannot be completed.
- Removed Horse Whisperer from Wild Horses.
- Removed Berit's Ashes from Ingredients to match its treatment as a unique quest item in the Unofficial Patch. The category now contains 183 entries.
- Removed Smithing Expertise because the Unofficial Patch makes it unobtainable. Enchanting now contains 57 effects.

### Content

- Verified all 85 quests tracked by stage in the game.
- Renamed the quest Hrodulf's House to Hrodulf's Madness. The location keeps its original name.
- The Black Books block counts all 7 books. The two that also appear in the Dragonborn main quest line count only once towards overall progress.
- Heart Stones now uses a manual Mark tick.
- Out of Balance and Aftershock use manual Mark ticks because Skyrim resets them after completion.
- Honor Thy Family is optional and appears last in the Dark Brotherhood miscellaneous quests.
- Thane of the Rift appears at the end of its block, just before Vald's Debt.
- Vald's Debt is optional.
- The Wild Horses block in Anniversary Edition includes Creature of Legend and all seven horses.
- STE reads Creature of Legend directly from the save.
- Restoration ends with separate Dawnguard and Vampire blocks for Stendarr's Aura, Sun Fire, Vampire's Bane and Heal Undead.
- Spells from the opposing side appear as Alternative line and count only if learned.
- Heal Undead is no longer optional.
- Master Transmute is optional. It appears alongside Conjure Staada at the end of its block.
- Each Kagrumez gem counts separately, bringing Collectibles to 44 entries.

**611 quests, 2262 entries.**

## v1.0.0 - 2026-09-30

### New

- The first release tracks progress across 9 categories.
- Mark entries let players record quest completion manually.
- The interface offers two themes.
- STE runs as a portable executable.

**2254 entries.**
