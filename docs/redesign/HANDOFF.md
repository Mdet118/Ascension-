# Ascension redesign: handoff for the next work session

Read this first. Each scheduled run starts with no memory of earlier chats. Update this file at the end of every run.

## Rules (from the owner, Matthew)
- Work only on branch `redesign` through small PRs into it (one per sub-step, squash-merge). NEVER push or merge to `main`. The only PR to `main` is the final `redesign` -> `main` one, which waits for the owner's approval (the old-save wipe happens then).
- Priorities: functionality, stability, fun, balance, performance, graphics. No spending money. Never fabricate test results; say proposed / implemented / tested / verified honestly.
- Quality bar: be as detailed as possible, leave no gaps, make it smooth and professional. Test every change (node tests, browser tests, screenshots, phone-size viewport 844x390 and a portrait phone), look at the result, fix what looks off before shipping.
- Research real 2.5D terrain/texture techniques each stage and note what was used. Art target: tilted 2.5D, raised plateaus with rock cliff walls, painted muted teal-green palette, glassy blue-teal water with sparkle and pale edges, turquoise rivers with foamy banks, mountains with brown rock and white snow caps.
- Mobile controls must keep working. Stable IDs and an authoritative sim clock (sim-core.js). Write regression tests.
- Don't commit secrets. Don't bypass checks. Avoid duplicate PRs. Other AI agents also touch the repo: fetch first.
- GraphQL is blocked: use `gh api` REST for PRs (create with -f title/head/base, merge with PUT .../merge -f merge_method=squash).
- Start each branch from fresh origin: `git fetch -q origin redesign && git checkout -q -B <name> FETCH_HEAD`.
- Post a short progress comment on issue #1 (dev HQ) after each merged step. Commit trailers: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Where things are
- Design doc (Claude Docs artifact): https://claude.ai/artifact/2f9V9cvupgeEYydVa8ez9W (doc id 0d6ca195-5363-48e9-bd3d-1d78c19e4ec9). Read it with the Claude Docs `read` tool; it holds every design decision.
- Play-test artifact of the slice: https://claude.ai/artifact/13Fku161mfmArf9ebuU7KE (republish changed files from slice/ after each step; copy to a folder with index.html that lists scripts sim-core.js, terrain.js, art/manifest.js, sprites.js, squads.js, places.js, slice.js).
- Slice code: `slice/` (terrain.js seeded world N=128 with biomes/rivers/lakes/streams; places.js places, garrisons, capture, territory, battle layouts; squads.js squad battles with walls/gate pathing and high ground; slice.js renderer, 2.5D projection, game loop). Tests: `tests/*.cjs` (node) and `python3 tests/slice.py` (browser, ~3 min; wrap with `timeout 290`).
- Main game (current live game): `index.html` + many js files. Its city view is a tile city (s.tiles, city-render.js, city-art.js): walled square, gate, corner watch houses, road, house/farm plots, hall. Raid battles: `group-battle.js`, `battle-hud.js`.

## Slice is FINISHED (owner said so, 2026-12-18 09:12)
The slice in `slice/` is the proven prototype. Stop polishing it. Build the full game now, reusing slice code (terrain.js, places.js, city.js, squads.js, sim-core.js, renderer ideas) in the real game on the `redesign` branch. `slice/city.js` already turns main-game-shaped city tiles (12x24, Wall/Gate/Watchtower/House/Hall...) into battle layouts. Known slice gap to fix in the full game: on a portrait phone the battle canvas stretches the 40x24 field to the screen (distorts buildings); keep the aspect ratio (letterbox or rotate the field).

## Stage plan and status
1. Sim core: DONE.
2. World map slice (terrain, camera, armies, field battle): DONE, polish ongoing.
3. Places and territory: DONE in slice (places, garrisons regrow, capture, soft territory colours, bandit camps destroyed not captured, place spacing, tap owned place to enter).
4a. Field battles: bigger, slower, terrain-matched with high ground: DONE (see git log).
5. Economy and city (NEXT, biggest; city.js adapter + real-city battle layouts DONE in the slice): connect the slice to the real game's city. A place you own becomes a real city grid with real buildings; battles at a city read the real city (walls, buildings, garrison) instead of the generated layout in places.js `layout()`. Also iron, Town Hall, tiers, research tree, remove mages/mana, HUD cleanup, own the final HUD.
4b. Sieges: DONE (2026-12-18, see Full game status). Squads per side are already capped at 3 (one per troop type).
6. Commanders and Tavern.
7. Life on the map: caravans, bandits, ruins, monsters, fog of war, AI kingdoms.
8. Polish: sound, notifications, catch-up summary, saves (wipe old saves once when the redesign ships), remaining terrain features (bridges, canyons, volcano, frozen lakes), phone feel and performance pass, fill design-doc placeholders (Performance/tech, Sources).
Final: PR `redesign` -> `main` for the owner's approval.

## Full game (game/) status
- `game/index.html` + `game/game.js` (promoted from the slice; loads ../slice/* modules) + `game/economy.js` (pure kingdom economy). Tests: `tests/game-economy.cjs`, `tests/game.py` (browser, 3 screen sizes).
- Done: five-resource HUD with per-hour rates and morale, builders, build/upgrade in a tile city (tap a tile), Town Hall tax slider, Academy research, construction sites with timers, tier badges, field drawn with one scale (no stretch).
- Done: portrait-native city view (upright on tall screens, taps mapped through City.tileAt, layout redrawn from live tiles every frame).
- Done: Barracks training (iron, queue, Drill research), reserves join your army at the castle, army keeps its real troop mix through battles, soldier upkeep (0.25 food, 0.12 gold per soldier per hour, GUESS), soldiers in the HUD.
- Done: Tavern and commanders (game/commanders.js): the design-doc pool of 23, rarity odds and gold costs, offers every 2 real hours with the last 3 sets kept, hire and assign, xp curve (100 for level 2, +30% per level), army size 200 to 600 by level, +1% damage/armor/morale per level, skills Guard Master, Bowmaster, Horse Lord, Shieldwall Captain, Pathfinder, Quartermaster, Inspiring active in battle/march/upkeep (Siege Engineer, Field Surgeon, Plunderer, Scout shown as coming), armies need a commander to move, xp from battles.
- Done (6b): commanders roster from anywhere (crown button in the top bar: rarity-coloured cards, level, xp bar, skills with (coming) marks, army size and level bonuses, Lead your army). Legendary uniques now work in battle: Aurelian (morale floor 50%: his squads never shake or rout), Khaldun (cavalry gets a second charge on a fresh target); Isolde's wall archers wait for sieges. Squad panel is opaque. Tests: `tests/game-commanders.cjs` (+7 unique checks), `tests/commanders.py` (3 screen sizes). Fixed a racy check in `tests/game.py` (reserve joined between two evaluate calls).
- Note: two sessions built stage 6a at the same time on 2026-12-18 (#164 merged first; the other run's duplicate was dropped and only its extras became 6b). Fetch and check open PRs/branches right before starting a stage.
- Done (6c, owner request "make the field battles cover a lot more area"): open-field battles use a 96 x 56 field (was 40 x 24) that is a real 17 x 10 cell stretch of the map (WS=.175 cells per unit; relief, biome ground and scenery across all of it). Armies deploy at x 34 / 62 in centred lines 6 apart, setup zone is the whole left side up to x 46. Battle camera: starts framing both armies (at least 9 CSS px per unit; fills the height on tall phones; leaves room for the setup line on short landscape phones), drag empty ground to look around (a still tap still orders the selected squad), pinch or wheel zoom 1-5x, ⤢ Whole field / ⤡ Close up button, arrows at the screen edge for squads out of view, ground past the field edge dimmed, type labels hidden when zoomed far out. Banner and setup countdown now sit under the measured top bar (they were hidden under the wrapped HUD on portrait phones). Place/city battles keep 40 x 24 (sieges stage 4b). Tests: `tests/field-battle.py` (3 sizes, incl. CDP two-finger pinch), big-field cases in `tests/slice-squads.cjs`. Squads.create takes an optional opts {youX, foeX, gap, deployMax}.
- Done (4b sieges, tested): a fight at a walled place is a siege on the REAL city tiles. Walls are cut into 2.4-cell sections with hit points, gates are shut (`slice/squads.js` initSiege, opt-in via `create(...,{siege:true,attacker,auto})`; plain battles unchanged). Rules taken from the main game's city: gate hp = tier x base (240 x tier there), gate 25% armor, damage persists on the tile (`gateWear`, repaired over an hour), walls resist ordinary troops (20%; Siege Engineer skill gives full damage), towers/houses/hall block as before. Tap a squad then tap the gate or a wall section to batter it; infantry batter best, cavalry/archers barely. A sealed city makes defenders hold (no walking through stone); archers of the defending side start on the wall (range x1.3, take 0.7x arrows, Isolde x1.25 more) and come down when their section falls; battering squads take 0.45x arrows (mantlets); defenders near the hall hit 1.25x and rout later (last stand). Unattended sieges are commanded by the engine (`auto` sides). Commanders: Siege Engineer and Isolde now active. Tests: `tests/slice-siege.cjs` (40 checks), `tests/siege.py` (3 screen sizes, real pointer taps).
- TODO next: army count cap by holdings (1 + cities, max 8) with a way to raise new armies, city view art closer to the main game (tiers look clearly different), notifications when timers end, build queues, saves, remove mages/mana from any UI, soldiers/training at Barracks (iron), commanders/Tavern, caravans, fog, AI kingdoms.

## Known gaps / todo
- Sieges: no siege engines/rams as units (battering is a squad order), no repair command, only YOU attack in the live game (the engine supports you as defender, tested in node, but AI armies attacking your cities arrive with stage 7). Portrait phones show the siege field small (letterboxed 40x24); an upright siege layout would fill the screen better. Siege balance numbers are guesses (say so).
- Phone play-test by a person not done (automated screenshots at desktop, 844x390 and 390x844 only).
- Relief shading on field battles is faint; trees/rocks are scenery only (no cover).
- Tavern costs and the 20% trade cut are guesses: say so.
- Open offer to the owner: publish the slice on the live site at /slice/ via a PR to main (needs his yes).
