# Ascension: game review and working guide

Written 2026-12-22 for any AI or developer who joins the project. Part 1 is an honest review. Part 2 is everything you need to start working. Newer facts live in `docs/redesign/HANDOFF.md`; if the two disagree, the code wins, then HANDOFF, then this file.

**In one line:** a single-player medieval fantasy strategy game for the phone browser. You pick one of 192 named lords, build a town, lead armies on a living map, win your kingdom's crown (Act 1), then reunite eight realms by war or peace (Act 2).

- Play: https://mdet118.github.io/Ascension-/game/
- Code: https://github.com/Mdet118/Ascension- (public; no licence file)
- Owner: Matthew (GitHub `Mdet118`). He plays on an iPhone, directs the game and does not write the code.

---

# Part 1. Review

**What this rests on.** The build of 2026-12-22 was opened in a phone-sized test browser (390 x 844) and walked through from the title to every town tab. The rest comes from the code, automated play tests and simulated battles. The owner has played it. No outside player has been observed, and no speed was measured on a real phone. Scores are one reviewer's opinion.

| Area | Score | Why |
|---|---|---|
| World and characters | 9/10 | 8 empires, 48 clans, 192 lords with ages, wants, bonds, voices and seven personality scores. Rare depth for this genre |
| First impression | 8/10 | Painted title, clear three-step choice of kingdom, clan and lord |
| Town building | 8/10 | 100 x 100 plots, no visible grid, walls you draw and bend. The most distinctive thing in the game |
| Defence and sieges | 7/10 | The wall you draw is the wall you fight on, and good designs measurably hold more |
| Story and goals | 7/10 | Two acts, a named rival, council votes, a real ending. Some written goals are swapped for generic ones |
| Battles | 6/10 | Fair rules, counters, terrain, commander abilities, and each empire's own soldiers. Enemy plans in sieges are simple |
| World map | 7/10 | 384 x 384, about 160 places, 63 dens, rivals who really expand, trade routes to guard. The ground between places still looks empty |
| Economy | 6/10 | Works and is readable. Few hard either/or choices, and long-run balance is unproven |
| Clarity of screens | 6/10 | One drawn icon set and one hint at a time. Panels still hold a lot of small text |
| Sound | 4/10 | Generated music and effects. Works, does not carry mood yet |
| Proof that it is fun | 2/10 | Nobody outside the project has been watched playing it |

## What is good
1. **The builder.** Drag, turn, draw, bend, close a gap, test with a mock attack, undo. It is friendlier than most games in the genre.
2. **Design matters.** With the same garrison, the attack a castle can hold rises from 0.95 times its size with no walls to 1.3 (ring), 1.7 (gatehouse), 2.1 (star) and 2.5 (double wall).
3. **Lords are people.** Your rival, your friends and your council come from written lore, not random names.
4. **Two ways to win.** Realms can be joined by war, by wedding, gift and vote, or by mercy.
5. **It respects the player.** No ads, no timers for sale, works offline after the first visit, keeps a second copy of the save.

## What holds it back
1. **No outside playtest.** This is the biggest risk. Everything about fun is still a guess.
2. **Empires fight alike.** Their soldiers look different now, but the same three troop types with the same numbers stand behind every costume.
3. **The map feels bare up close.** Trade wagons help, but little invites you off the path.
4. **Too much small text.** The town panels explain well, but in long lines of small print.
5. ~~The start is slow in the town.~~ A new town now earns wood and stone, builds quickly at first and points at the next step. Not yet tried by a new player.
6. **Three art styles.** Painted title, low-poly town and map, plainer battle ground.
7. **`game/game.js` is about 295 KB in one file** with very long lines. It slows every change.
8. **Many finished modules are not used** (list in Part 2). They look like features but do nothing.

## Recommendations, most important first
1. Let five people play 20 minutes with no help. Fix the top three problems. *(Only the owner can arrange this.)*
2. ~~Soldiers you can tell apart.~~ Done 2026-12-22 (`DRESS` in `game/siege/view.js`).
3. ~~Clear trees and rocks.~~ Done 2026-12-22 (`clear` command in `game/economy.js`).
4. ~~Trade routes you protect or raid.~~ Done 2026-12-22 (`game/trade.js`, `game/trade-ui.js`).
5. ~~One hint at a time, and drawn icons instead of emoji.~~ Done 2026-12-22 (`tools/art/icon-font.py`, `game/quest-ui.js`).
6. ~~Empires that fight differently, and smarter rivals.~~ Done 2026-12-22 (`game/warbook.js`, `docs/redesign/ART-OF-WAR.md`).
7. ~~Gentler first ten minutes in town.~~ Done 2026-12-22 (`headStart` in `game/game.js`, `game/quest-ui.js`).
8. Zoom from map to town to battle without loading.
9. Split `game.js` in small, tested steps.
10. Then the app version (Android test first). Store fees need the owner's yes.

---

# Part 2. Working guide

## 1. Rules from the owner
- **Finish single player first.** Multiplayer only if the game is a success.
- **Whole game in 3D.** Mobile first, controls must work with one thumb.
- **Spend nothing.** No paid services, assets or store fees without his yes.
- **No pay-to-win, no paid timer skips.** The business model is undecided; he once showed a store with paid packs, and nothing was built.
- **Use only names from `docs/lore/`.** Do not invent lords, clans or places.
- **Other games are inspiration only.** Never copy art, text or assets. Avoid the patented Nemesis mechanics.
- **Never erase, move or reset saves silently.**
- **Never force-push or rewrite `main`.** No secrets in the repo.
- **Never overstate tests.** Say what ran and what did not.
- Do not make the world map larger until Act 2 has been playtested. (Town land was made 100 x 100 at his request.)
- Ask before closing old GitHub issues. #67 and the idea issues #17, #21, #22, #23, #25 stay open.
- Talk to him in short, plain sentences. He judges by playing, so tell him what to tap.

## 2. Start in five minutes
```sh
git clone https://github.com/Mdet118/Ascension-.git && cd Ascension-
git fetch origin && git checkout -B my-task origin/redesign
python3 -m http.server 8000        # then open http://localhost:8000/game/
node tests/fort.cjs                # one rule test
CHROMIUM=/path/to/chrome python3 tests/builder.py   # one browser test (needs: pip install playwright)
```
There is **no build step, no bundler and no package.json**. Plain JavaScript files are loaded by script tags. three.js r160 is stored in the repo (`game/siege/three.min.js`).

Read next: `docs/redesign/HANDOFF.md` (history and decisions), `docs/redesign/MASTER-PLAN.md` (the only task list), `docs/design/design-doc.md` (intended design), `docs/lore/` (story).

## 3. Repository map
| Path | What it is |
|---|---|
| `game/` | **The game.** Everything new goes here |
| `game/siege/` | 3D battles, shown in an iframe |
| `game/warbook.js` | How each empire fights and how lords think (Sun Tzu's ideas) |
| `slice/` | Started as a prototype. `terrain.js`, `places.js`, `squads.js`, `city.js`, `sprites.js` are used by the game; `slice.js` is not |
| `sim-core.js` | Stable ids, clock, command system |
| `tests/` | `*.cjs` rule tests (node), `*.py` browser tests (Playwright) |
| `tools/` | Generators and benchmarks |
| Root `*.js`, `classic.html` | The **old game**. Leave it alone |

## 4. How it runs
**Loading order**
1. `game/index.html` loads the shared scripts, then the title: `lore`, `banners`, `portraits`, `sfx`, `lord-cues`, `lord-stage`, `lord-entry`.
2. When the player enters, `lord-entry.js` loads `game.js`, then a fixed list: `siege/*`, `goals`, `story`, `story-ui`, `quest-lines`, `quest-ui`, `gl3`, `town3d`, `world3d`, `court`, `court-ui`, `reunion`, `reunion-ui`, `quests`, `deeds`, `lands`, `art-monsters`, `moot`, `realm-life`, `units`, `art-units`, `warband`, `army-sheet`, `fort`, `builder`, `trade`, `trade-ui`.

**A new script needs two entries:** the list in `lord-entry.js`, and the sorted list in `docs/redesign/wiring/offline.md` (checked by `tests/offline.cjs`).

**Pattern.** Rules files are pure (no screen, no clock) and work in node and the browser: `if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Name=API;`. Screen files are separate: `story.js` and `story-ui.js`, `fort.js` and `builder.js`.

**Drawing.** One canvas `#c` holds signs, names and touches. A second WebGL canvas behind it (`gl3.js`) draws the 3D map (`world3d.js`) or the town (`town3d.js`). If WebGL fails, painted 2D versions take over. Battles run in `game/siege/index.html` with their own scene.

### Main modules
| File | Does |
|---|---|
| `game.js` | World map, camera, touch, armies, panels, saves. Exposes `window.slice` |
| `economy.js` | Resources, buildings, research, training. Commands: build, upgrade, move, demolish, train, research, collect, setTax |
| `kingdoms.js`, `rival-lords.js`, `lord-decide.js` | The eight realms, their lords and choices |
| `world-plan.js`, `home.js` | Where lore places stand, where each lord starts |
| `story.js`, `reunion.js` | Act 1 and Act 2 rules |
| `court.js`, `moot.js`, `lands.js`, `deeds.js`, `realm-life.js` | Laws, seasons, council, what places give, honours, spies, mysteries |
| `warband.js`, `army-sheet.js` | Six squads per army, ranks, gear, captains |
| `city-plan.js`, `fort.js`, `builder.js`, `town3d.js` | Town rules, wall rules, building by hand, the 3D town |
| `trade.js`, `trade-ui.js` | Your trade routes: wagons, guards, robbers on the road, income while away |
| `siege/rules.js` | **The one table of battle numbers** |
| `siege/siege.js`, `view.js`, `campaign.js`, `settlement.js` | Battle simulation, 3D picture, link to the campaign, town into battlefield |
| `lore.js` | All lore as data. `rival-lore.js` is generated from it: run `node tools/rival-lore.cjs` |

### Written but not used by the game
`a11y achievements adapt-achievements adapt-military adapt-playlog adapt-save adapt-tutorial adapt-world-events atmosphere banner-maker barks clan-traits council debug-commands descriptions dialogue dynasty gear i18n icons names news perf-budget playlog return-hooks save-migrate seasons siege-engines sound-map spies time-skip tutorial-script veterancy`

Notes for many of them are in `docs/redesign/wiring/`. Several were replaced by newer code, so check before wiring one in.

## 5. State you will touch
`slice.S` is the world, `slice.K` your kingdom.
```
S: armies places time speed selected sites kingdoms nodes life scouts cities
K: t res tax morale… reserve training tech researching cities commanders posts
   playerLordId playerClanId playerEmpireId story quests court reports honours reunion

place  {id, kind: castle|town|fort|village|hub|camp|den, x, y, owner: 'you'|'neutral'|<realm id>, name, garrison, max, empire}
army   {id, owner:'you'|'foe', x, y, count, troops:{infantry,archers,cavalry}, path, in, into, kid}
realm  {id:'k2', empire, name, style, relation, rel, gold, capital, lords:[…], fallen, kin}   kin = your own empire
tile   {terrain: grass|forest|rock|water, building, level, remaining, ox, oz, rot, bonus, basket, weapon}
```
- `S.places[0]` is always your home.
- **Trade.** `K.trade.routes`. Wagons and robbers are armies with `trade: <route id>`; both have `owner: 'foe'`, so always check `a.trade` before treating a caravan or patrol as a stranger.
- **Clearing land.** `K.clearing` is the crew's queue of `[town id, tile]`; `city.cuts` counts cleared tiles and tells the pictures to refresh.
- **Towns.** Yours are 102 x 102 tiles (100 x 100 can be built on), keep at row 51, column 51. Towns of others are 12 x 24, keep at 6, 6, and grow when you take them. Use `City.mid(c)`; never write 6 or 51.
- **No visible grid.** A building keeps one tile for the rules and stands `ox`, `oz` away from its middle, turned by `rot`. Find an exact spot with `CityPlan.free(c, q, r, name)`.
- After changing `c.tiles` by hand, call `Economy.touch(c)` or `slice.refreshTown()`.
- **Battles** read the old square around the keep (`City.core`) and the wall on the attacked side (`Fort.front(city, side)`; 0 south, 1 east, 2 north, 3 west).
- **Saves** are in localStorage under `ascension-redesign-save`, with a second copy at `-copy`. A new game is about 73 KB. Town land is packed (`City.pack`). New fields must be optional, because old saves lack them.
- Times are real seconds, rates are per real hour. Time away counts up to 14 days.

## 6. Numbers worth knowing
- Resources: food, wood, stone, iron, gold. Start: 600, 600, 600, 80, 300.
- Building tiers 1 to 5 cost 1, 4, 15, 60, 250 times the base price and take 30 s, 2, 12, 30 and 60 minutes.
- Troops: guards beat cavalry, cavalry beat archers, archers beat guards (1.3 times damage). Flank 1.25, rear 1.5, charge 2.2.
- Anything marked `GUESS` in the code is a first tuning, not a decision.

## 7. Making a change
1. Branch from fresh `origin/redesign`.
2. Put rules in a pure file, the screen in another, and write a test for each.
3. Look at it at 390 x 844 **and** 844 x 390. Buttons are at least 44 px.
4. Run the rule tests and the browser tests for what you touched. `tests/battle-rules.cjs` needs over a minute.
   Also add one entry on top of `game/whats-new.js` when a player can notice the change: it is the "What's new" page in Reports.

5. **Raise the version stamps**, or returning players mix old and new files:
   - `?r=` in `game/lord-entry.js` and `game/index.html` (both the same), every release
   - `?v=` in `game/siege/index.html` and `campaign=` in `game/siege/campaign.js`, when battle files change
6. Update `HANDOFF.md` and tick `MASTER-PLAN.md`.
7. Pull request into `redesign` (squash). Then pull request `redesign` to `main` (merge commit). Pushing to `main` publishes the site in about a minute.

The owner has approved releases to live so far. Ask first for anything unusual, above all anything that touches saves.

GitHub runs all rule tests and thirteen browser tests on every pull request (`.github/workflows/tests.yml`). The browser half takes a long time.

## 8. Testing tricks
- Copy the opening of `tests/builder.py`: it clicks from the title to the map and closes the three letters.
- `window.__noSave=true` stops saving. `window.__noStory=true` (set early) skips story cards.
- Stop surprises while testing: `slice.S.coolUntil=1e9; Deeds.tales(slice.K).next=1e9; Lands.favours(slice.K).next=1e9; slice.K.court.next=1e9`.
- `localStorage['ascension-map']='flat'` uses the light painted map, which makes tests much faster. `ascension-town='flat'` does the same for the town.
- Useful calls: `slice.enterPlace(p)`, `slice.leavePlace()`, `slice.saveGame('x')`, `Builder.open('House')`, `Builder.walls('Wall')`, `slice.drill(place, men, 'south')`, `Town3D.settle()`, `Town3D.stats()`.
- To see a battle faster, wrap `Siege.tick` as `tests/own-walls.py` does.
- Headless Chrome needs `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`. Its speed says nothing about a phone.
- `tests/art-buildings.py` has old failures. Several older tests have `/usr/bin/chromium` written in.

## 9. Traps
- **Icons are a font.** The code writes ordinary emoji; `game/art/icons.woff2` draws them. Every font list must start with `AscIcons` (`AscIcons,system-ui`), on the canvas too. For a new sign add a drawing to `tools/art/icon-font.py` and run it. `tests/icons.cjs` checks this. Not yet seen on a real iPhone; if a browser cannot use the font, it shows its own emoji.
- **Very long lines.** Edit by exact text replacement and check that the text occurs once.
- **Rule files must not use `Math.random` or `Date.now`** (`tests/determinism.cjs`).
- `window.Lore` is the full lore; `RivalLore` is a shortened copy without strengths and flaws.
- `slice` is both a folder and the name of the running game object.
- Open land has 10,404 tiles per town. Never loop over all of them every frame; use `Economy.built(c)`.
- The town you start with should stay under about 120,000 triangles and 14 draw calls.
- Browsers keep files for ten minutes. If the live site looks old, check the version stamp first.
- Other AI agents have worked here too. Fetch first, and check issue #1 for claims.

## 10. Not known yet
- Speed, heat and memory on a real iPhone or Android phone.
- Whether new players understand the first ten minutes.
- Economy balance over many hours, and whether one realm wins too often (one simulated run of six game hours looked healthy).
- Whether all 192 lords' goals make sense. Nobody has read them all in play.
- The business model.
