# Ascension-
## Living Kingdom · map-first preview

The title screen offers **New Game** and **Load Game**. Touch-first and narrow screens start with map-first controls. On desktop, choose **Settings** on the title screen or **Map-first preview** beside the speed controls. Tap a navigation item again or tap the map to dismiss its panel. Use **Settings → Use Classic layout** to return. Layout is session-only. Loading a world pauses play.

Drag with one finger or a mouse, pinch or use the wheel to zoom, and tap to inspect. Choose a tool in **Build**. Tap to preview a structure or drag to draw a road or wall. Confirm or cancel the preview. **Pan only** lets you move without editing a route. **Done** returns to inspection. Leaving preview mode for Classic with instant placement enabled cancels an unconfirmed building preview without spending resources.

Use **Guide** for the tutorial and **Log** for the journal. After a tutorial selection, dismiss Build to use the map. Pause, 1× and 3× stay available in the top bar.

Serve the repository root with a static server and keep hud.js, hud.css, march.js, towns.js, city-render.js, orders.js, bandits.js, districts.js, world-view.js, factions.js, interface.css, interface.js, title.css, title.js and vale.svg beside index.html. The UI owns panel and camera state separately from saves. Programmatic callers use openPanel or closePanel. Only direct user input should toggle panels.

Run the Chromium suite from the repository root with Python Playwright and /usr/bin/chromium installed.

```sh
for f in tests/*.py; do python -u "$f" || exit 1; done
```

The mobile test prints viewport bounds, DOM counters before and after 20 layout cycles, then world width, AI count, population, army size and median/p95 frame intervals in milliseconds during a short scripted camera pan. Verify safe areas, browser toolbar resizing, gestures and sustained performance on physical iOS devices before making this layout the default.

## Starting a reign

Choose a kingdom name and banner color, world seed, frontier size and kingdom count. The tutorial is optional. Free player testing starts enabled, including mana and expanded recruitment. Uncheck it before starting for normal costs. This choice travels with a named kingdom. Older worlds use the existing testing default. The AI always pays normal costs.

Easy, Normal and Hard increase raid strength by 1, 2 and 5 per raid respectively, on top of 5 base strength. The Kingdom panel’s Difficulty action changes the setting during play. Legacy worlds keep the previous two-level toggle.

Load Game reads three slots, autosave and recovery without overwriting a recovery copy with the temporary startup world. Empty and invalid saves are disabled. A loaded game starts paused. Switch layouts from title Settings or during play. On phones, long lists scroll within their panels while the top and bottom controls stay in view. Classic remains a scrolling fallback.

The landscape in vale.svg is original artwork created for this repository. All launch assets are local. Run `python tests/title.py` to exercise launch, loading and compact viewport controls.

## Field guide

Open **Field guide** below the event log. **Start tutorial** checks for a completed house, a completed farm, two adjacent road tiles and a successful manual save. It uses your current world and never saves or spends on your behalf. Choose a slot carefully because saving replaces its contents. You can end the tutorial at any time. Loading another world ends the session. Starting again recognizes existing construction.

Use **Building help** to compare effects, normal material costs and work time without changing your selected tool. Selecting a tool in Build updates its help entry.

Run `python tests/guide.py` to exercise the tutorial in Chromium with both economy settings.

## Saving a settlement

Open **Settings** and choose a slot before using Save or Load. Slot 1 reads the original local save. Slots 2 and 3 are independent. Saving replaces the selected slot. The selector starts at slot 1 after a refresh.

Autosave is off by default. Select 1, 5 or 15 minutes to update a separate shared autosave while the simulation is running. Browser background throttling can delay saves.

During play, Load, import and New game pause play and keep one recovery copy of the previous settlement. Undo swaps the current settlement and that copy. These actions need enough browser storage for the backup. Overwriting a manual slot does not create a backup.

Use **Export save** for a portable JSON file. Import accepts a single settlement up to 5 MB and leaves manual slots untouched until you save. Browser storage is local to this site and browser profile. Clearing site data removes local saves.

Run `python tests/realms.py` and `python tests/archives.py` with Playwright and Chromium installed at `/usr/bin/chromium`.

## Event log and settlements

Open **Event log** below the game menus to see the last 100 events for this world, newest first. Filter by Raids, Building, Population or Towns, or search by day, region or message. The collapsed panel shows the latest update without interrupting play.

Choose **Settlements** in the filter to check capital housing and town stock levels. Select **View** to open a town in the frontier. The log travels with manual saves, autosaves and JSON exports. Older saves start with an empty history.

Run `python tests/journal.py` for filtering, town navigation, history limits and save recovery checks.

## Creating a world

Open **Settings → New world settings**, enter a seed or leave it blank for a random one, choose a frontier size, then press **New game** and confirm. The Settings panel shows the current seed. Use the same seed and size to reproduce the starting terrain and deposits. Capitals start on a 12 × 12 grid.

The frontier can be 14 × 14, 20 × 20 or 30 × 30. Scout adjacent regions to reveal their terrain. Forest towns gain wood, mountainous and tundra towns gain stone, desert towns gain gold and plains, river and lake towns gain food. This adds one unit each day. A settlement on a deposit extracts another unit of gold or stone daily until the deposit runs out. Open ocean can be scouted but cannot host towns.

Saves include the generated map and remaining deposits. Legacy saves retain their existing tiles and original 20 × 20 frontier rules. Use a build with world generation to reopen seeded exports.

Run `python tests/worlds.py` for reproducibility, frontier boundaries, town production and persistence checks.

## Settlement terrain

Water tiles share one riverbed, including diagonal bends. The terrain layer follows the map when zooming and panning. Ripples, chimney smoke, tree sway and walkers pause with the game and respect the browser's reduced-motion preference. Farm upgrades display the same banner as other upgraded producers.

Run `python tests/terrain.py` to check river connections, motion states and rendering on desktop and touch-emulated Chromium. The test captures viewport images under `/tmp/terrain-False.png` (desktop) and `/tmp/terrain-True.png` (touch).

## Moving and building

Drag one finger across the settlement to move in any direction, even at starting zoom. Pinch to zoom, or use the zoom buttons. Reset view restores the starting view. Use **Pan only** to move without placing anything, including while planning a road or wall. Tap it again to resume. Choosing a building switches back to construction.

Tap empty grass or forest to place a building. Road and wall tools accept taps or a continuous drag. The preview counts forest tiles to clear. Trees are cleared at no extra cost only when placement succeeds. Water, rock and occupied land still block new routes, except for compatible connections. Demolition leaves cleared land as grass.

Hammers mark staffed sites and hourglasses mark queued sites. Site labels include the builder and remaining time. Up to 16 civilian figures illustrate work and trips from the Hall. Travel is visual and does not delay production. The figures respect pause, speed and reduced motion. Run `python tests/worksites.py` for touch and desktop coverage with both economy settings.

## Following a raid

A raid report below the settlement shows the round, remaining enemy strength and last hit. Tap **Show raid** to center the enemy and zoom to at least 2×. The camera stays under your control afterward. Reset view returns to the original scale.

The recruitment panel and map share the same class symbols. Each symbol represents all troops of its class. The red mask marks the raiders. Pale lines show ranged attacks, and purple arcs show magic. Reduced motion keeps the positions and attack paths visible without animation.

During a raid, choose a standing order on the banner or cycle orders in **Military**. **Intercept** pursues the raiders, **Hold** keeps the army in place and **Defend Hall** sends it back along a passable route and keeps it there. Orders persist across raids and saves. Movement begins next round, with cavalry covering up to two spaces. A blocked army stays put.

Run `python tests/raids.py` for raid navigation, class markers, playback and outcome checks.

## Building search, placement and inventory

In **Build**, search by name across all categories. Select a category to clear the search. Exact matches appear first. In normal economy mode, the menu shows any materials you lack.

Enable **Preview first** to inspect a proposed building before committing. Tap a tile to see placement, cost and work ticks. Tap another tile to move the preview, **Build here** to confirm or **Cancel** to discard. Previews are never saved. Direct placement stays on by default. Roads and walls retain their existing route confirmation controls. Demolition and upgrades keep their existing controls.

Open **Economy** to search the inventory. Each resource shows capital stock, capacity and net production per tick before storage limits. Town totals are separate. In test mode the panel shows underlying stocks even though spending is free.

Run `python tests/catalog.py` to exercise these controls in both economy modes.

## Kingdoms in a new world

Choose **Settings → New world settings → Kingdoms**, then **New game**. The choices of 10 (default), 25, 50 and 100 include your own kingdom. Changing the selector leaves the current world untouched. See **Kingdom → World factions & expeditions** for the current roster.

New saves record the total in `generation.kingdoms`. The player remains separate from the AI array. Older saves with 100 AI kingdoms have 101 kingdoms in all. Their records and region assignments stay intact. Only an older save without a roster or count receives the original 100 AI kingdoms. A mismatched list fails validation. Keep a separate backup when trying this preview as older builds require exactly 100 AI records.

Run `python tests/kingdoms.py` with the history of draft #34 available to test a previous-build save, both economies, every kingdom count and 2,400 ticks per configuration.

## World and City

Choose **World** on the map toolbar. Drag to pan, pinch or use the wheel to zoom, and choose **Capital** to recenter. **City** returns to your capital with its camera and construction plan intact. Each camera is session-only. Time, stocks, discoveries and towns stay in the same save. Switching maps does not pause the simulation.

Question marks identify regions adjacent to explored land. Select one to preview the cost, then choose **Scout** to discover it. Scouting costs two food in normal play and is free in testing. Select a discovered region and choose **Inspect** to open its existing Frontier controls. Eligible land supports a town for 40 wood and 20 stone. Tap a town to enter its building view. Choose **Back** and **Manage** for local production, stock transfers and roads. Keyboard users can use **Kingdom → Frontier** for the same actions.

The banner color outlines capital and town regions. Dashed gold lines show which towns trade with the capital. Fog hides undiscovered terrain. Older worlds without generated biomes retain generic land. Pinch out to see ownership of explored regions.

The original terrain stamps in world-view.js are drawn locally. Run `python tests/strategic.py` to check map input, camera isolation, spending, construction previews and save continuity.

## Southern districts

Choose **Kingdom → Expand south** to add two rows (24 tiles) to the capital. Each expansion costs 40 wood and 20 stone in normal play and is free with player testing enabled. The confirmation replaces the recovery copy with your pre-expansion kingdom. Use **Settings → Restore recovery copy** to undo before another load, import or expansion. Enabled Autosave writes the enlarged capital at its next interval during play. With Autosave off, use a manual save or export to keep the expansion.

Older builds cannot open expanded capitals. Export the original or keep its manual slot before expanding. **Settings → Pre-expansion backups** also keeps a separate browser-local copy of each distinct original 12 × 12 kingdom. Restore it to play paused, or choose **Export original** to download the original JSON. Later loads, expansions and autosaves do not overwrite these copies. They use browser storage and are lost if site data is cleared.

This first expansion supports four districts, up to 12 × 20. The 12-column stride keeps the Hall at index 78 and preserves all existing building, crew and raid coordinates. Only expanded saves contain version 1 capitalGrid metadata. The game checks the original and proposed saves and backs up the original before applying changes. A failed backup cancels expansion. The frontier seed, territory and independent towns are unchanged.

Run `python tests/districts.py` for the boundary, recovery, raid and construction regressions.

### Field orders and roaming bandits

In City, press and hold a tile for half a second, then lift and choose an order. Leave Pan only or construction first. Attack uses Intercept. Move sends the army toward the selected location during a raid. Hold stops movement. Defend Hall returns the army to the capital Hall. Surround pursues the raiders and delays their advance on odd rounds when at least two defenders are in contact and two neighboring spaces are open. The ring shows contact. Standing orders apply to the next raid when the city is peaceful.

In World, explore connected land and run the clock. One red hood can appear at hour 6 each day. It moves every six ticks if there is adjacent explored land outside settlements. Tap or hold the hood, then Attack for 3 food (free in testing). An encounter lasts up to three ticks and deals two damage per soldier, capped at eight per tick. Withdraw ends pursuit without a refund. Capital raids take priority. Defeating a band gives 8 gold and 10 XP once. See the Raids journal for outcomes.

Run `python tests/commands.py` for touch and encounter checks. Saves optionally store the Move destination and one frontier encounter. Older saves require no conversion.
## Construction rendering

The city keeps tile controls and the minimap in place as construction advances. Only changes to scaffold stages and finished buildings require new artwork. Expanded capitals draw terrain and buildings within the camera bounds plus one tile on each side. Unexpanded cities retain their original artwork behavior. The tile grid remains available for focus, previews, pointer gestures and worker coordinates.

Run `python tests/rendering.py` to check focus, live counters, building completion outside the viewport, and previews during camera movement. Run `PYTHONPATH=tests python benchmarks/construction.py` from the repository root to time three 20-tick construction runs on a 240-tile capital. The output shows elapsed milliseconds, retained tile and minimap nodes, population, tile count and remaining sites. This synchronous test forces layout at each tick and does not measure display FPS.

### Frontier construction

Tap a founded town in **World**, or use **Kingdom → Frontier → Visit town**. Choose a building, tap an empty plot and confirm. Cancel clears the preview. Back discards the plan and returns to the same map or panel. Remove requires confirmation and gives no refund. Pause and speed apply to the whole world.

| Building | Cost from town stores | Daily production |
| --- | --- | --- |
| Farm | 6 wood | 3 food |
| Lumbermill | 4 wood and 6 stone | 2 wood |
| Quarry | 8 wood | 1 stone |
| Watchtower | 8 wood and 6 stone | +5 defense during an attack |

Send materials through **Manage**. Local stock remains finite in development mode, as with the existing quick farm action. Each region ID owns one optional version 1 layout with 25 plots and a protected central Hall. First construction creates the layout. Older and quick-built farms stay off the board. The farm count includes placed farms, so the daily update counts each farm once. Towns share the capital clock and render only when visited.

Run `python tests/towns.py` from the repository root with Playwright and Chromium installed. This first board covers local production. Town roads still represent trade links. Local streets, workforce assignments and garrisons remain future work.

### Marching, territory and town defense

Tap your capital or town on **World** to enter it. The City camera stays local. Select explored land and tap **Move** to send the army flag one region per tick over connected land. Tap the occupied region and **Stop** to cancel a march. Attacking bandits now includes travel time before the three combat rounds. A capital raid recalls the army.

Diamonds mark deposits. Move onto an unowned deposit and choose **Hub** to claim it for 15 wood and 5 stone from the capital (free in test mode). The hub delivers one unit per day until depleted. Founding a town there transfers extraction to that town. Zoom out below 37 pixels per region to see colored territory. Only discovered holdings are shown. New worlds seed fixed AI home regions where space allows. Existing worlds keep their ownership data. Dynamic border expansion remains future work.

At daybreak a neighboring roaming band can attack a town. The simulator compares residents plus five per Watchtower and two per stationed soldier against band strength. The town either repels the band or loses up to three local food. See **Raids** in the journal.

Run `python tests/march.py` for world travel, save continuity, deposits, settlement entry and simulated defense.

### Two field armies

With two or more soldiers and no active march or encounter, tap **Split army** in World. Army II takes half the roster rounded down. Army I keeps the rest and receives new recruits. Tap **⇄** to change the selected army. The button shows its number and troop count. Each army can march independently. The army that starts a pursuit handles combat and withdrawal. Both armies contribute to town defense if stationed there.

Move both armies to the same region and finish any pursuit to **Reunite**. A capital raid recalls both armies to the same defense. These are headcounts within one roster. Class-specific assignments remain shared. If troop losses leave fewer than two soldiers, the split ends automatically. Old saves start with a single army and retain any existing march.

Run `python tests/armies.py` to exercise two deployments, switching, encounter saves, town access, reunion and troop losses.
