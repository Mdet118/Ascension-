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
4. Do not edit files another agent has claimed. Claude is currently working in: `game/game.js`, `game/kingdoms.js`, `slice/*.js`, `sim-core.js`. ChatGPT tasks below use new files, data and tests so we do not collide.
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

When all six are done, post a summary on issue #1 and stop. Claude will wire them into the lord AI.
