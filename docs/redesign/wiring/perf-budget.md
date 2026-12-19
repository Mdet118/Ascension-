# 40 · Performance budget page

Load ../slice/terrain.js before opinions.js before lore.js before ../slice/squads.js before game/perf-budget.js. Browser global `PerfBudget`. Node exports the same API.

Open game/perf-budget.html from a static server. run(seed, clock) uses an injected monotonic clock. No gameplay installation.

