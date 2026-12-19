# Working on Ascension with Claude (read this first)

This repo is shared by the owner (Matthew), Claude and ChatGPT. Everything lives here so we can all work from the same files.

## Where things are
- `docs/redesign/HANDOFF.md`: the rules, product direction, stage plan and status. Read it first, every time.
- `docs/design/design-doc.md`: the full game design (copy of the owner's design doc).
- `docs/lore/00-world.md` to `09-free-clans.md`: the full lore. 8 empires, 48 clans, 192 lords, 8 free clans with 17 leaders, places, history, personality scores, goals, bonds, voices and sample lines. These files are now the MASTER copy of the lore. Edit them by pull request; the owner's Claude Doc "Ascension lore" is a readable copy that Claude refreshes from here.
- `docs/redesign/research/`: research reports (Bannerlord scale and multiplayer, battle design, market).
- Code: `sim-core.js` (ids, authoritative clock, commands), `slice/` (terrain, places, squads, sprites, city), `game/` (the full redesign game: `game.js`, `kingdoms.js`, `economy.js`, `commanders.js`, `life.js`, `fog.js`, art). Tests: `tests/*.cjs` (node) and `tests/*.py` (Playwright browser tests).

## Rules
1. Work through small pull requests into the `redesign` branch. The game is LIVE: `main` is the live site (its root opens game/index.html; the old game is at classic.html). The owner allows merging to live: after your PR is merged and the node tests pass, open a PR `redesign` -> `main` and merge it with a merge commit (never force-push `main`). If Claude already synced, there is nothing to do.
2. Start every branch from fresh `origin/redesign`.
3. Before starting a task, post a claim comment on issue #1 (task name, branch). When done, post a short result comment with what was tested. Release the claim if you stop.
4. Do not edit files another agent has claimed. Claude is currently working in: `game/game.js`, `game/kingdoms.js`, `slice/*.js`, `sim-core.js`, and will create `game/lords.js`, `game/lord-ai.js` and `game/battle-ai.js` (lords on the map, their decisions, battle AI). ChatGPT tasks below use new files, data and tests so we do not collide.
5. Run the node tests (`for f in tests/*.cjs; do node $f || echo FAIL $f; done`) before every PR. Add a test for everything new. Never fabricate or overstate test results; say what was and was not run.
6. $0 budget: no paid services, no new paid dependencies, no secrets in the repo.
7. Use only names from `docs/lore/`. Do not invent new lords, clans or places unless a task says so.

## Tasks for ChatGPT (start now; owner, 2026-12-19)
Do them in order; each is its own PR.

### 1. Lore data file (`game/lore.js`)
Turn `docs/lore/*.md` into one data module the game can load (browser `window.Lore` and node `module.exports`, same pattern as `game/kingdoms.js`).
- `empires`: id, name, zone (N, NE, E, SE, S, SW, W, centre), people, government, fighting style, banner text, motto, history, howItBroke, reunitedWhen.
- `places`: id, name, empire, kind (town/castle/village/ruin), holder at start (clan id or free clan id or bandit band), capital flag.
- `clans`: id, name, empire, banner text, seat place id, style (Aggressive/Defensive/Expansionist/Economic), strength family, flaw family, story.
- `lords`: id, name, clan, role, trait, story, age, personality {H,B,G,L,M,A,C} as numbers, wants (array), bonds (array of {lord id, kind: family/friend/rival/enemy, text}), voice, says (array of lines), isHead.
- `freeClans`, `bandits`, `attributeFamilies`, `timeline`.
- Stable ids in kebab case (`aldmere`, `house-merrow`, `aveline-merrow`).
- Test `tests/lore.cjs`: 8 empires, 48 clans (6 each), 192 lords (4 per clan, exactly one head per clan), 8 free clans, 17 free leaders; every id unique; every bond points to an existing lord; every seat and holder exists; every personality score is 1 to 5; every lord has at least one want, one bond and two lines.

### 2. Lore consistency review
The lord details were written tab by tab, so family ties, ages and cross-empire bonds can contradict each other (for example one tab says A is B's sister, another says cousin; a bond that is one-sided). Write `docs/lore/consistency-report.md` listing every contradiction found and the fix, then fix the lore files in the same PR (smallest change that keeps the story). Keep the open mysteries unsolved (who poisoned the Kharaz Sultan, what happened to Mire Mother Ysmay, whether High Jarl Ragnvald lives).

### 3. Dialogue line library (`game/dialogue.js`)
Written lines the lord AI picks from (no runtime text generation). Situations: greeting, bargain, threat, refusal, thanks, victory, defeat, surrender, council speech for, council speech against, gossip, battle shout, rally, rout. Tones: formal, blunt, warm, cold, mocking, zealous. At least 4 lines per situation and tone (14 x 6 x 4 = 336+). Use placeholders like `{name}`, `{place}`, `{clan}`, `{empire}`, `{enemy}`. Add 5 gossip lines per open mystery and per major feud in the lore. Medieval tone, no modern slang. Export a `pick(situation, tone, ctx, rng)` helper. Test `tests/dialogue.cjs`: every situation x tone has 4+ lines, placeholders are only from the allowed list, `pick` is deterministic with a seeded rng.

### 4. Clan trait numbers (`game/clan-traits.js`)
Map each attribute family (see `docs/lore/00-world.md`, "Clan attributes") to concrete game modifiers: strength about +10% to +20%, flaw about -5% to -10%, e.g. `{infantryAttack:1.12}`, `{buildTime:0.8}`, `{councilVotes:1.15}`. Export `modsFor(clanId)` returning the combined multipliers using `game/lore.js`. Mark every number as a GUESS in a comment. Test `tests/clan-traits.cjs`: every clan gets exactly one strength and one flaw, every multiplier is within 0.85 to 1.25.

### 5. Procedural banners (`game/banners.js`)
Draw every empire, clan and free clan banner from its text description (colours and a simple charge: wolf, raven, crown, tower, stones, tree, anvil, sun, ship, etc.) as SVG strings, with simple shapes only (no copied art). Export `bannerSVG(id, size)`. Add `game/banner-gallery.html` that shows all 64 banners. Test `tests/banners.cjs`: every clan id returns valid SVG, no two clans share the same colour and charge combination.

### 6. Lore page
Add `game/lore.html`: a simple readable page (works on a phone, 390 px wide) that lists empires, clans and lords from `game/lore.js` with their banners, so the owner can browse the world. No build step, no external libraries except fonts.

Batch 1 is DONE (#219, #220, #222, #224, #227, #228; all live).


## Batch 2 (owner, 2026-12-19): do in order, one PR each, claim each on issue #1
Every module: plain JS usable in the browser (`window.X`) and node (`module.exports`), same pattern as `game/lore.js`; deterministic (take an `rng` or seed, never `Math.random` or `Date.now`); a node test in `tests/`; numbers marked GUESS where they are guesses. Pure modules only: Claude wires them into the game.

### 7. Opinions and memory (`game/opinions.js`)
The relationship engine from the design doc section "Lord AI". State: opinion of every lord (and each player id) toward every other, -100..100, sparse map. Events (fought beside, saved army, broke promise, raided my village, took place I wanted, gift, voted with me, voted against me, spared prisoner, executed prisoner, insulted in council) each with a base change, scaled by the holder's personality (from `game/lore.js`: e.g. low Mercy and high Honour remember betrayal longer). Slow drift back toward a baseline from lore bonds (family/friend positive, rival/enemy negative; written grudges never fade below their floor). API: `create(lore)`, `event(state, who, about, kind, ctx)`, `opinion(state, a, b)`, `tick(state, days)`, `topFriends/topEnemies(state, a, n)`, `save/load`. Test: bonds give the right starting signs; drift; personality scaling; save round-trip; 200 lords x 200 is fast (< 50 ms tick).

### 8. Goals (`game/goals.js`)
Turn every lord's written "Wants" into structured goals the AI can score: `{type:'take-place'|'kill-lord'|'title'|'avenge'|'protect'|'find-truth'|'wealth'|'trade'|'restore'|'marry'|'leave'|'other', target, priority 1-3, text}`. Hand-check ambiguous ones; keep a small override table. API: `goalsFor(lordId)`, `served(goal, action, world)` returning 0..1 for an action like `{kind:'attack', place}` or `{kind:'vote', proposal}`. Test: every lord has 1-3 goals, every target id exists, at most 10% of goals are type 'other'.

### 9. The council (`game/council.js`)
Empire council after reunification (design doc "Clans, empires and the reunification"). Proposal kinds: declare war, make peace, raid, trade deal, tribute, grant a captured place, policy, elect ruler. Clan vote weight from power (places held, troops, renown). Each AI lord's vote from personality (bold favour war, merciful peace, greedy raids), clan interest, goals (`goals.js`), opinion of the proposer (`opinions.js`). Influence cost to propose; the ruler can overrule by paying influence equal to the margin (angers losers). API: `propose`, `tally(proposal, world, rng)` returning votes per clan with a one-line reason each, `resolve`. Test: a merciful council rejects a raid, a bold one accepts war, overrule costs influence and lowers opinions, deterministic with the same seed.

### 10. Story threads (`game/quests.js` + `docs/lore/quests.md`)
The lore's open threads as quest chains, each with 4-8 steps, clues, choices and 2-3 possible endings (the truth is decided by the seed or by player choices, never fixed in lore): Varn vs the Ravenhost and Varnholt; who poisoned Sultan Rahim Idrani; what happened to Mire Mother Ysmay; whether High Jarl Ragnvald Hrafn lives; the Hollow Brothers' cult; the Pyreth claim to the Ember crown; Morra Vane and the Salt Council's debt. Data only: steps with triggers (`{when:'place-taken', place}` etc.), clue texts, which lords are involved, rewards. Test: every referenced lord/place exists; every chain reachable from its first step; every ending reachable.

### 11. Unit roster and counters (`game/units.js`)
Troop types per empire flavour from the lore (Aldmere knights and spearmen, Vellmark axe infantry and shieldwalls, Highcairn hill archers and slingers, Thornwood longbows and rangers, Emberfell heavy infantry, Kharaz horse archers and light cavalry, Fenmoor spears and poison archers, Saltreach marines and crossbows) built on the three base types the battle engine has (infantry, archers, cavalry). Stats as multipliers (attack, defence, speed, range, morale, charge, ammo, armour, cost), a counter table (spears beat cavalry, cavalry beat archers, archers beat slow infantry, heavy armour resists arrows), and short unit-card text for phones. Test: every empire has 3-5 unit types, every base type covered, counters are consistent (no type beats everything), costs in a sane band.

### 12. Battle bench (`tests/battle-bench.cjs` + `tools/battle-bench.js`)
A headless runner that uses `slice/squads.js` WITHOUT editing it: fights two armies (compositions, sizes, terrain flags) N times with seeds and reports win rate, average length in sim seconds, survivors and routs. Include a standard matrix (equal armies, each base type vs each, 2:1 odds, high ground). Print a table; the test only checks it runs and is deterministic. This is how Claude will measure the battle AI.

### 13. Sound effects and music (`game/sfx.js`, `game/sound-test.html`)
All generated with the Web Audio API in code (no audio files, no downloads): sword clash, arrow volley, horse charge, horn, drum march, siege impact, building done, coin, UI tap, victory, defeat, plus a quiet generative medieval ambient loop (drone + plucked modal melody) for the map and a tenser one for battle. Master volume and mute saved in localStorage (try/catch). Must start only after a user tap (mobile rules). Test (node): the API exists and is a no-op without Web Audio.

### 14. Lord portraits (`game/portraits.js`, `game/portrait-gallery.html`)
Original procedural SVG portraits (simple shapes, painted look, no copied art) for all 192 lords and 17 free leaders, from age, empire (clothing colours, headwear: crown, fur hood, hood, helm, turban, cap), role and personality (stern brow for low Mercy, smile for warm voice, scars for high Boldness), deterministic per lord id. Gallery page that works at 390 px. Test: every lord id renders valid SVG; no two lords look identical (hash of features).

### 15. World plan for the bigger map (`game/world-plan.js`)
Plan where the 8 empires and their places go on a 384 or 512 map, using `slice/terrain.js` read-only: zones as in `docs/lore/00-world.md` (Vellmark north on snow/mountain, Kharaz south on dry land, Fenmoor south-west on swamp, Saltreach west on coast, Emberfell south-east near the volcano, Thornwood east in forest, Highcairn north-east on hills/plateaus, Aldmere centre on plains and rivers). Place each empire's 3 towns, 4 castles and 12 villages (names from `game/lore.js`) on fitting land, spaced, reachable, capitals central to their zone. API: `plan(seed, N)` returning places with x, y, empire, kind, name, holder. Note (owner, 2026-12-19): the terrain generator guarantees only a cold north and a dry south; a western coast, eastern forest, south-western swamp and the volcano's position vary by seed. So choose each empire's zone by scoring how well the real terrain fits (biome mix near the compass direction from the lore), not by fixed rectangles, and report a fit score per empire. Claude may later shape the generator so the lore's geography always appears; because `plan(seed, N)` recomputes from the terrain, it must keep working when that happens. Test: on seeds 7, 11, 23 at N=384: all 152 places placed, on land, spaced at least 9 cells, each empire's places inside its zone, reachable by path. Report generation time.

### 16. Deeper biographies (`docs/lore/biographies.md`)
For each of the 48 clan heads and the 8 free-clan heads: a 3-5 paragraph biography (youth, what they did in the Long Winter, what they want now, a secret), consistent with all lore files and the consistency report. Keep every open mystery unsolved. Then add a `biography` field for those lords in `game/lore.js` with a test that all 56 exist.

When batch 2 is done, post a summary on issue #1 and stop.
