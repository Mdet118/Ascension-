> **Historical reference.** This earlier build is preserved for comparison. Use the [current master plan](../../README.md#current-master-plan) for development decisions.

# Reborn · City and interface review

[#59](https://github.com/Mdet118/Ascension-/issues/59) · Phase A and the first playable village from Phase B. This build is for review. The capital uses the new artwork. Campaign terrain and outlying town boards retain their existing renderers.

| Earlier interface | Review build |
|---|---|
| ![Previous 390 px city](before/city-390.jpg) | ![Updated 390 px city](after/city-390.jpg) |

[Watch the touch sequence](after/navigation.mp4) · [Inspect at 2×](after/zoom-1280.jpg) · [Build](after/build-390.jpg) · [Blocked placement](after/occupied-390.jpg) · [Army](after/army-390.jpg)

## Try the same village

Serve the branch root with a static server. In a fresh browser profile, start a game and use **Settings → Import settlement JSON** with [juniper.json](after/juniper.json). Import replaces the active session and uses the recovery slot. Export valuable saves first. The sample starts paused in normal economy mode. New games still default to free player testing.

The village is a test fixture with buildings placed directly for comparison. It has 100 kingdoms including the player, 4 residents, no soldiers, a 20 × 20 frontier and 144 capital tiles. At hour 10 there are 13 occupied tiles, including six road segments. The clip uses emulated touch input on the imported save. It shows a pinch, a pan, reset, a blocked preview, a valid preview and cancel. The recording uses 118 sampled frames played at 10 frames per second with still holds. Use the timing data below for performance.

## Reproduction and measurements

The starting commit was `11363fc121b9386ac0a694edcc37469e86f2e3db`. Both renders use Juniper at 1× camera zoom with the clock paused. The baseline uses a detached worktree with the same benchmark and corrected static test server. The original server served HTML for a versioned stylesheet URL. Fixing the harness reduced baseline failures from 17 to 13 scripts. The gameplay build under test is `91fb702fcce202caa8afed3860f72739fd245d69`. The later review fixture and its import test are independent of the production assets.

```sh
for f in tests/*.py; do echo "$f"; timeout 260 python -u "$f" || echo "FAILED $f"; done
python -u tests/village.py
PYTHONPATH=tests python -u benchmarks/hud.py docs/hud/after
PYTHONPATH=tests python -u benchmarks/population.py
git diff --check
```

Headless Linux Chromium 156.0.8078.79, two virtual CPUs, 8 GiB memory limit. Phone dimensions use touch emulation. Each row shows median / p95 milliseconds over 60 requestAnimationFrame intervals during a pan. The handler column times synchronous pointer dispatch with simulated capture. Display latency and GPU memory are outside this measurement. Single-run comparisons can vary with host load.

| CSS viewport | Earlier frames | Review frames | Earlier handler | Review handler |
|---|---:|---:|---:|---:|
| [390 × 844 before](before/city-390.jpg) · [after](after/city-390.jpg) | 16.7 / 33.3 | 16.7 / 16.7 | 0.9 / 1.3 | 0.8 / 1.3 |
| [844 × 390 before](before/city-844.jpg) · [after](after/city-844.jpg) | 16.7 / 33.4 | 16.7 / 33.4 | 1.3 / 2.6 | 0.8 / 1.3 |
| [1280 × 720 before](before/city-1280.jpg) · [after](after/city-1280.jpg) | 50 / 66.7 | 33.3 / 33.4 | 1.3 / 2.8 | 1.1 / 5.5 |
| [1920 × 1080 before](before/city-1920.jpg) · [after](after/city-1920.jpg) | 100 / 116.8 | 50.1 / 66.7 | 1.2 / 2.6 | 0.9 / 3.6 |

The 1080p run remains below 30 FPS. A prior run of the same review scene measured 66.6 / 83.3 ms at 1080p. The p95 input handler times at both desktop sizes increased in the final run. A separate 1280 px pan in the mobile suite had a 116.6 ms p95. The phone results do not establish performance on real phones. In the 390 px 100-AI compatibility case, 20 layout cycles left 2,371 DOM nodes and 534 listeners before and after garbage collection. No listener growth appeared across the five layout scenarios. The expanded 240-tile forest test mounted 40–56 tile illustrations.

The kingdom regression ran 2,400 ticks per row with zero soldiers. Touch used development testing, desktop used normal economy. These are whole-loop times and include simulation plus synchronous interface work. Some test processes shared the host.

| Kingdoms including player | 390 × 820, ending population 16 | 1280 × 820, ending population 12 |
|---|---:|---:|
| 10 | 2.901 s | 2.023 s |
| 25 | 3.362 s | 2.512 s |
| 50 | 3.775 s | 3.100 s |
| 100 | 6.401 s | 3.801 s |

The separate population probe injects residents and reserve guards in a 390 × 844 development world with 99 AI kingdoms. The simulation runs one warmup tick, then 96 synchronous ticks. The 4-person start grew to 12. No more than 16 civilian figures were mounted. These synthetic populations exceed normal starting housing. They measure CPU time and a post-collection JavaScript heap snapshot, without establishing sustained gameplay frame rates.

| Starting citizens / guards | Tick median / p95 | JS heap after GC |
|---|---:|---:|
| 4 / 0 | 0.4 / 6.6 ms | 2.65 MB |
| 250 / 100 | 2.1 / 7.3 ms | 2.71 MB |
| 1,000 / 400 | 8.1 / 15.2 ms | 2.93 MB |
| 2,000 / 1,000 | 10.2 / 24.2 ms | 3.21 MB |

The full run passed all 22 test scripts plus the hosting helper. The separately added village import test passed on both viewports. The suite covers title flows, both layouts, keyboard and touch input, guide reentry, focus, construction and exact charges, mobile gestures, remote towns, raids, orders, roster migration, bandit pursuit, legacy worlds with 100 AI, imports, recovery, storage failures and save rejection. Each fixture is local. The updated tests use the current explicit construction confirmations, capital sight radius, hidden foreign territory, commander assignments, formation markers and two-hour infantry travel. No test was skipped to accommodate an obsolete feature contract. No browser errors were reported by these scenarios. WebKit, Safari and physical-device testing remain outstanding.

## Architecture and asset provenance

- The existing city keeps its DOM hit targets, building footprints, grid coordinates and camera transform. The sprite follows the same transform in the preview, placed model, and inspection sheet. Stable indices make model variation repeatable without consuming world randomness. The Hall remains at index 78. The game uses its existing standalone town and region IDs.
- `city-art.js` chooses local WebP models, textures connected road segments and paints the river once per water mask. `city-render.js` retains viewport culling for expanded districts. The mini-map texture is keyed by the visible terrain/building types and its rectangle moves independently. The original SVG set supplies the remaining buildings and a fallback for model decode failures.
- Originally modeled here with Blender 4.3.2. Run `blender -b -t 2 --python-exit-code 1 -P tools/village.py` from the repository root to regenerate the models and meadow. This offline tool builds geometry, shading, cast shadows and a seamless pasture procedurally. All 17 WebP files total 672,582 bytes. The browser needs no Blender, paid service, remote font, external art, or WebGL runtime. The hand-drawn HUD paths, terrain code and assets are original project work. Screenshots, JSON and video are review files only.
- `hud.js`, `hud.css` and `interface.js` move the existing controls and share one panel state. Menu operations, transforms, overlays and cached art stay outside saves. Army counts and capacity come from the active commander roster. Worker counts are kingdom-wide by profession. Buildings have no individual health field. Existing rotation, costs and confirmations remain authoritative.
- Returning from a raid previously recreated the retired stance field. The next load then triggered migration and an unnecessary backup. The raid now clears only the ward. Older saves still go through the existing validator, migration and original backup paths. There is no new save format.

## Inventory at the starting point

| Area | Current functions |
|---|---|
| Building | Search and category browsing, preview, move, rotate, clear, confirm, upgrade, demolish, drag roads and walls, gates and towers |
| Capital | Pan, zoom, reset, minimap, inspect, expand south, speed, help, journal, tutorial, Classic layout |
| Kingdom | Research, difficulty, expedition, outpost, diplomacy, trade, ward, atlas, scouts and town transfers |
| Citizens and economy | Professions, policy, recruitment, inventories, rates, stock limits and settlement summaries |
| Army | Create, assign, release, recruit, disband reserves, switch, inspect, locate, march, withdraw, long-press orders and raid controls |
| World | Camera, territory, vision, scouting, hubs, bandits, found towns, visit, build and trade |
| Settings | New world, tutorial, layout, slots, autosave, recovery, import, export, original backups |

The Hall and five buildable types have new models. They are House, Farm, Warehouse, Barracks and Lumbermill. There are three home, five forest and three ridge variants. Road rendering also changed. The remaining catalog contains Inn, Clinic, Garden, Well, Quarry, Mine, Forge, Trade Post, Wall, Gate, Watchtower, Stable, Mage Tower, Scout Post, Academy and Temple. Legacy definitions include Library, Training Yard, Armory, Bakery, Mill, Herbalist, Alchemy Lab, Guild Hall, Lodge, Fort, Orchard, Fishery, Hunter, Sawmill, Stoneworks, Workshop, Granary, School and Market. New selection is restricted to the 22 active types.

| Save area | Stored data |
|---|---|
| World and clock | `tick`, `kingdom` name, color, difficulty and testing, `generation` version, seed, size, cells, deposits, kingdoms and homes, `factions` with IDs, alignment, power, wealth, land and relations |
| Settlement | `tiles` terrain, building, remaining work, fraction, level, placement and wall points, optional `capitalGrid`, `r` food, wood, gold, stone, `pop`, `policy` and `research` |
| People | `people`, `nextPerson`, IDs, names, traits, health, mood, age, wealth, XP, skills, goals, interest, aptitude, job, post, review and service |
| Realm | `realm` army, units, XP, style, explored, relations, outposts, credits, difficulty, last report, mana, ward, raids, wins, expedition, order, destination, active battle positions, damage, rounds and outcome |
| Frontier and history | `frontier` known regions, position, scouts, armies, unit types, commander levels, victories, movement, hubs, encounters, towns, stock, farm totals, roads, plots and `events` bounded to 100 entries |

## Manual review and rollback

- [ ] Check portrait, landscape, safe areas and changing Safari toolbars on an actual iPhone. Check a tablet and a desktop browser at high pixel density.
- [ ] Compare the zoomed scene, roof and tree silhouettes, shadows, readability and hit targets. Review the remaining vector artwork separately.
- [ ] Drag and pinch, tap the minimap, then rotate the phone with a preview active. Confirm the selection, clock and resources remain correct.
- [ ] Import a copy of a real older game in a separate profile. Check the Hall, buildings, residents, battle state and frontier. Check a manual save and recovery.
- [ ] Verify normal costs and finite AI trade. Confirm testing remains player-only. Confirm roster totals after assignments, losses, retreat and reload.

For an immediate layout fallback use **Settings → Use Classic layout**. To roll back the entire change, revert the review commits together on a new branch and restore the matching static assets. No schema rollback is needed. Keep the user’s save slots and recovery copies intact. Continue with the remaining city models, worker artwork and high-resolution rendering measurements after visual review.
