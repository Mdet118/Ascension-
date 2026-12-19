# 37 · Campaign pacing bench

Load ../slice/terrain.js before ../slice/places.js before ../game/kingdoms.js before battle-bench.js before ../game/economy.js before ../game/commanders.js before ../slice/city.js before ../sim-core.js before tools/pacing-bench.js. Browser global `PacingBench`. Node exports the same API.

Run node tools/pacing-bench.js. Seed 7, 192 map, commanded start, rush town then rival while building Tavern. GUESS proxies use field battle versus infantry garrison, no siege walls, no road speedup or discoveries, rival contact at settlement arrival, static upkeep. Null means not observed within two hours. Compare fight to ten minutes and other milestones to first hour. No live gameplay measurement.


Seed 7 scripted results (seconds, rounded): commander assigned at 0, fight 131, first town 142, rival 173. The direct attack meets the early-win window under these optimistic assumptions. First additional hire missed even two hours, so the first-hour hiring objective needs an affordable offer or an earlier income source. Test a starter discount before tuning general prices.
