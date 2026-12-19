# Scaling techniques for a Bannerlord-scale browser strategy map (canvas 2D, plain JS, phones)

Context: "Ascension" today has a 192x192 cell map, ~50 places, ~15 armies, single-threaded JS, canvas 2D, pre-rendered ground caches, A* per order (~15 ms on the 192 map), and a deterministic sim core. Target: 10-20 kingdoms, 100-300 settlements, several hundred moving parties. For reference, Bannerlord itself has eight major kingdoms, each made of several clans plus smaller factions — [Wikipedia](https://en.wikipedia.org/wiki/Mount_%26_Blade_II:_Bannerlord). (Exact Bannerlord settlement counts were not confirmed from a primary source; see Gaps.)

## Rendering huge 2.5D maps on canvas (chunked caches, LOD, culling, OffscreenCanvas/Workers, WebGL vs 2D, iOS memory caps)

### Takeaway
The hard limit on phones is iOS Safari's canvas memory, not draw speed. Total canvas memory is capped (about 224 MB on older iOS, about 384 MB on iOS 15), and a single canvas can't exceed 16,777,216 pixels (4096x4096 = 64 MB). One giant pre-rendered ground cache for a much bigger map won't work. Use fixed-size chunk caches (for example 256-512 px), keep a bounded LRU pool of them for the visible area, and render lower-detail versions when zoomed out. OffscreenCanvas in Workers now works in every major browser (Safari 16.4+), so chunk rendering can move off the main thread. WebGL/PixiJS mainly helps with thousands of sprites. A few hundred parties is within canvas 2D range if they're culled.

### Cited Findings
- On iOS Safari 15, total canvas memory is capped at about 384 MB (lower in earlier versions, and it varies by device). Past the cap, `getContext('2d')` returns `null` and canvases draw transparent. Safari also keeps unreferenced canvases in memory for a while. The fix is to shrink canvases you've finished with to 1x1 and call `clearRect`, and to null-check the context — [PQINA: Total Canvas Memory Use Exceeds The Maximum Limit](https://www.pqina.nl/blog/total-canvas-memory-use-exceeds-the-maximum-limit/)
- An older iOS error message reports a 224 MB limit — [Apple Developer Forums thread title "Total canvas memory use exceeds the maximum limit (224 MB)"](https://developer.apple.com/forums/thread/112218); see also [Ionic forum report](https://forum.ionicframework.com/t/total-canvas-memory-use-exceeds-the-maximum-limit-224-mb-on-ios/190361)
- A single canvas on iOS Safari can't exceed 16,777,216 pixels (width x height). 4096x4096 is the practical square maximum, at 64 MB of RGBA (4 bytes per pixel). Other browsers' limits are "much higher" — [PQINA: Canvas Area Exceeds The Maximum Limit](https://pqina.nl/blog/canvas-area-exceeds-the-maximum-limit/); [PQINA (memory article)](https://www.pqina.nl/blog/total-canvas-memory-use-exceeds-the-maximum-limit/)
- WebKit has an open bug about canvases not being garbage-collected promptly on iOS — [WebKit Bug 195325](https://bugs.webkit.org/show_bug.cgi?id=195325)
- OffscreenCanvas runs detached from the DOM, can live in a Web Worker, and keeps heavy canvas work off the main thread. `transferControlToOffscreen()` lets a worker draw straight to an on-page canvas. Support: Chrome 69, Edge 79, Firefox 105, Safari 16.4. The article gives no measured speedup numbers — [web.dev: OffscreenCanvas](https://web.dev/articles/offscreen-canvas)
- PixiJS v8 performance guidance: culling is off by default (enable `cullable`). Sprites batch across up to 16 textures. Mixing sprites and graphics, or alternating blend modes, adds draw calls. On low-end devices use `antialias:false` and `backgroundAlpha:1`, ship 0.5x textures, and destroy textures a few per frame (for example 5) to avoid hitches — [PixiJS performance tips](https://pixijs.com/8.x/guides/concepts/performance-tips)
- Rendering benchmark with 10,000 moving sprites on a Ryzen 5 4500U laptop (Edge 109, so not mobile): Babylon.js 56 FPS, Pixi.js 47, Phaser 43, Kaboom/Kaplay 3. The author warns Canvas vs WebGL comparisons may be biased and publishes no plain-Canvas FPS figure — [Shirajuki js-game-rendering-benchmark](https://github.com/Shirajuki/js-game-rendering-benchmark)

### Inferences
- Rough sizing: a 512x512-cell map at the current per-cell pixel density would need many multiples of a 4096x4096 cache. A cache-everything approach would far exceed the 224-384 MB iOS budget. Chunked caches (for example 512x512 px, about 1 MB each) with an LRU cap of about 40-80 chunks (about 40-80 MB) stay safely inside the limit. Size the pool from screen area x zoom levels rather than map size.
- Zoom-based LOD for a Bannerlord-style overworld:
  - Close zoom: full 2.5D terrain chunks, individual party sprites.
  - Mid zoom: half-resolution chunks, simplified party icons.
  - Far zoom: one small "strategic map" image (for example ≤2048 px), with factions as colored regions and parties grouped into icons.
  Each level needs its own chunk set, rendered on demand and cached in a bounded pool.
- Several hundred parties is small next to the 10k sprite benchmarks. Culling plus icon batching (one shared sprite sheet, integer coordinates, no per-frame shadows/filters) should keep canvas 2D viable. Moving to PixiJS is optional, not required. Its main gains would be GPU compositing of big chunk textures during pan and zoom.
- Render ground chunks in a Worker with OffscreenCanvas and send them back as ImageBitmap. Procedural per-chunk generation from seed + chunk coords keeps the main thread free of the current long pre-render stall. Feature-detect and fall back to main-thread rendering spread over idle frames.

### Gaps
- No reliable, recent (2023-2026) phone-specific benchmark found that compares canvas 2D against WebGL/PixiJS for a few hundred sprites plus large textured backgrounds. Recommend an in-game micro-benchmark on target phones.
- iOS canvas memory caps on iOS 17/18 weren't found in a primary source. The 384 MB figure is for iOS 15.
- Didn't verify whether OffscreenCanvas-produced ImageBitmaps count against the same iOS canvas memory pool.

## Pathfinding at scale (HPA*, flow fields, road/waypoint graphs, caching, time-slicing, Workers)

### Takeaway
On a bigger map, per-order grid A* (~15 ms on 192x192 today) grows far too costly with hundreds of parties re-planning. Proven fixes, used together:
1. A precomputed abstract graph: either a settlement/road graph or HPA* with about 10x10 clusters. HPA* is "up to 10x" faster than optimized A*, within 1% of optimal after smoothing.
2. Flow fields when many agents share one goal (for example armies converging on a siege).
3. Caching paths between settlements.
4. Time-slicing or moving path requests to a Worker so no single frame takes the hit.

### Cited Findings
- HPA* (Botea, Müller, Schaeffer 2004) is up to 10x faster than a highly optimized A*. Paths are within 1% of optimal after smoothing. Level-1 clusters of 10x10 tiles minimized expanded nodes, and higher levels group 2x2 clusters. The extra graph edges cost about 8.83% memory (1,846 intra-edges on a 4,469-node / 16,420-edge base). Average open-list size fell from 51.24 to 17.23. Average search took <10 ms for any path length and <5 ms up to length 400 on an 800 MHz Pentium III. Tested on 120 Baldur's Gate maps from 50x50 to 320x320 — [Botea et al., "Near Optimal Hierarchical Path-Finding" (PDF)](https://webdocs.cs.ualberta.ca/%7emmueller/ps/hpastar.pdf); [UAlberta papersdb entry](https://papersdb.cs.ualberta.ca/~papersdb/view_publication.php?pub_id=585)
- Flow fields store one direction vector per cell, built by a Dijkstra flood from the destination. They suit "a large group of agents to a common destination" because every agent shares one field. Memory and build time grow with map size, and a full-map field "will probably be too big," so tiling is recommended. Supreme Commander 2 (Elijah Emerson, Game AI Pro) and Planetary Annihilation use flow-field tiling, and SupCom2 adds line-of-sight checks to the goal — [howtorts: Basic Flow Fields](https://howtorts.github.io/2014/01/04/basic-flow-fields.html); [Game AI Pro ch. 17 (O'Reilly listing)](https://www.oreilly.com/library/view/game-ai-pro/9781482254792/K23980_C017.xhtml)
- Search algorithms only care about graph connectivity, not layout. Algorithms that use grid properties can beat regular A* on grids — [Red Blob Games: Grids and Graphs](https://www.redblobgames.com/pathfinding/grids/graphs.html); index of techniques at [Amit's A* Pages](https://theory.stanford.edu/~amitp/GameProgramming/)
- Web Workers plus OffscreenCanvas are supported in all major browsers (Safari 16.4+), so heavy computation can leave the main thread — [web.dev: OffscreenCanvas](https://web.dev/articles/offscreen-canvas)

### Inferences
- Recommended stack for Ascension:
  - (a) Bake a settlement/road graph once: 100-300 nodes, edges = road segments with precomputed polyline and cost. Long-distance "march to town X" becomes Dijkstra/A* on about 300 nodes (microseconds) plus a cached polyline lookup.
  - (b) Use grid A* only for the short "last mile" off-road, bounded to a local window (for example 32x32 cells), or HPA* with 10-16 cell clusters for off-road long trips.
  - (c) Cache all-pairs or on-demand settlement-to-settlement routes. With 300 settlements, all-pairs is about 45k entries. Storing next-hop only (an N x N Uint16Array is about 180 KB) is cheap.
  - (d) Use flow fields only for convergent sieges or battles, tiled and built on demand.
- Time-slicing: give pathfinding a per-frame ms budget (for example 2-3 ms on phones) and queue requests. Far parties (see AI LOD) can wait several frames for a route. Determinism holds if results enter the sim on a defined tick, not "whenever done." That matters for future server-authoritative multiplayer.
- Rerunning HPA* graph construction only for clusters touched by dynamic changes (destroyed bridges and the like) is the standard approach. The paper says more levels cost "more storage and pre-processing time" but gives no timings.

### Gaps
- No JS/browser-specific HPA* or flow-field benchmark numbers found. The only hard numbers are from Botea 2004 (C++, Pentium III).
- Couldn't retrieve Emerson's chapter text directly for exact SupCom2 sector sizes or costs.

## AI at scale (strategic faction AI, utility/GOAP/BT/HTN, AI LOD, staggered ticks, how Paradox/RimWorld budget AI)

### Takeaway
Big strategy games don't run full AI for every agent every tick. They run frequent cheap updates for what the player sees and rare updates for everything else. CK3 updates AI council tasks monthly instead of daily, cutting that cost to 1/30. Victoria 3 splits work into yearly/monthly/weekly/daily/regular tick tasks with dependencies. RimWorld has Tick (1/60 s), TickRare (250 ticks) and TickLong (2,000 ticks). For Ascension: a cheap per-tick movement layer, a per-party decision layer every N ticks, staggered by ID, and a faction strategy layer every in-game day or week. The AI must never mutate state directly. It emits orders that the deterministic sim applies, which also fits server authority.

### Cited Findings
- CK3: AI characters' council tasks update monthly, players' daily, which "reduce[s] the cost of these updates to 1/30." Systems run in parallel and apply changes serially afterward. The AI never changes gamestate directly, so rendering can continue while it decides. In a one-minute max-speed test, multithreading got 958 days versus 546 without it (~75% faster). Game design itself limits the options the AI considers (the AI "virtually never" walks deep into enemy land without sieging) — [CK3 Dev Diary #36 "Gotta Go Fast"](https://forum.paradoxplaza.com/forum/threads/ck3-dev-diary-36-gotta-go-fast.1408620/latest)
- Victoria 3: a tick is 6 in-game hours. Work runs as yearly/monthly/weekly/daily/regular tick tasks, each with a frequency and dependencies. Weekly ticks are slow because they also run all daily work. Expensive per-country jobs are estimated and scheduled separately (via standard deviation of cost). Modifiers use dirty flags so only affected ones are recomputed. The sim pauses between tasks so graphics can read state and stay near 60 fps. A deterministic sort step keeps multiplayer clients in sync. A mimalloc swap gave about 4% — [Victoria 3 Dev Diary #76: Performance](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-76-performance)
- RimWorld: 60 ticks per real second at speed 1 (x3, x6, x15 at higher speeds). Rare tick = 250 ticks (~4.16 s), long tick = 2,000 ticks (~33.3 s). Speed targets may not be reached on slow machines — [RimWorld Wiki: Ticks](https://rimworldwiki.com/wiki/Ticks)
- Academic "simulation level of detail" work covers reducing simulation fidelity for agents far from the player. These are papers and theses, not shipped-game numbers — [Simulation LOD for virtual humans (Springer, 2007)](https://www.springerprofessional.de/en/simulation-level-of-detail-for-virtual-humans/2882154); [TCD dissertation 2016](https://publications.scss.tcd.ie/theses/diss/2016/TCD-SCSS-DISSERTATION-2016-055.pdf); [ICAART 2013 paper](https://www.scitepress.org/Papers/2013/42615/42615.pdf)

### Inferences
- Suggested three-layer AI budget for several hundred parties on phones:
  - (1) Movement and collision every sim tick: vector math on typed arrays, cheap.
  - (2) Party decisions (utility-score a small set of actions: patrol, raid village, return to town, join army, flee), with each party evaluated every ~1-2 in-game hours, staggered by `id % N` so only about 1/N of parties think per tick.
  - (3) Faction strategy (utility AI over war targets, peace, army gathering) once per in-game day. Diplomacy and memory (opinion values, grudges with decay) update weekly.
  - That spreads hundreds of party evaluations over many ticks, the same idea as CK3's 1/30.
- Utility AI is the cheapest to tune and run at scale. GOAP/HTN planners cost more per decision, so if used at all, keep them for faction-level plans that run rarely.
- AI LOD by distance/visibility:
  - Visible parties move along their actual polyline every tick.
  - Off-screen parties advance by "distance along cached route," with no grid lookups.
  - Parties in distant regions can be summarized (for example "X raiders active in region R") and resolved statistically, with battles auto-resolved by formula.
- Determinism and multiplayer: the AI reads state and emits orders, and the sim applies orders on fixed ticks in ID order (the Victoria 3 sort step and CK3's "AI never changes gamestate" pattern). The same code then runs on a server unchanged.

### Gaps
- No primary-source TaleWorlds technical writeup found on how Bannerlord budgets campaign-map AI per tick. Mod pages exist but aren't authoritative.
- No sourced Dwarf Fortress numbers on world-gen/offscreen simulation budget were collected.
- No published per-decision CPU costs for utility AI versus GOAP versus HTN in JS were found.

## Simulating offscreen/abstract regions, event-driven vs fixed tick, data-oriented JS

### Takeaway
Use a fixed-tick deterministic core (Victoria 3 and RimWorld are both tick-based), but schedule work by frequency and use dirty flags so idle things cost nothing. In JS, struct-of-arrays with typed arrays helps mostly through memory and GC stability and transferability to Workers or the network. Raw speedups in microbenchmarks are small (~5-10%) and inconsistent. Don't expect magic, but typed arrays are a good fit for snapshotting, serialization and future multiplayer.

### Cited Findings
- Victoria 3's dependency/dirty-flag modifier system recomputes only affected nodes, batched for parallelism. Tasks run at different frequencies — [Victoria 3 DD #76](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-76-performance)
- js-data-oriented-benchmark (Node, author's laptop) compared typed arrays, plain arrays, SoA and AoS. AoS was slowest in every run (~384-394 ops/s), but typed arrays, arrays and SoA differed only ~5-10%, and which won varied by run (403-452 ops/s). The author drew no firm conclusion — [joakin/js-data-oriented-benchmark (via ecosyste.ms)](https://awesome.ecosyste.ms/projects/github.com%2Fjoakin%2Fjs-data-oriented-benchmark)
- Factorio FFF #204: software prefetching the next entity sped up updates by ~9-13% on most saves. Just trimming a few bytes per entity "didn't make a measurable impact." Sharing one animation offset across crafting machines gave a further ~2% — [Factorio Friday Facts #204](https://factorio.com/blog/post/fff-204). Factorio 2.0 optimization overview: [FFF #421](https://cf-www.factorio.com/blog/post/fff-421) (not fetched in detail)

### Inferences
- For several hundred parties, entity count isn't the bottleneck. Pathfinding and AI decision frequency are. Keep the sim in plain objects with stable IDs if it's simpler, but put hot per-party state (x, y, route index, speed, faction, strength) in typed arrays (SoA). That makes snapshots (`.slice()`), Worker transfer and network delta encoding cheap.
- Event-driven scheduling inside a fixed tick: keep a priority queue of "next wake tick" per party or settlement (arrival, siege end, production). Settlements producing goods don't need per-tick updates. Compute production lazily from elapsed ticks when someone reads it or on a monthly tick.

### Gaps
- No 2020-2026 measured numbers found for V8/JavaScriptCore typed-array versus object performance on mobile specifically.

## Save size and load time for big worlds

### Takeaway
Store seed + generator version + diffs (changed settlements, party table, faction relations, event log) instead of raw terrain. Compress with the built-in CompressionStream (gzip/deflate, supported in all major browsers including Safari 16.4+). The library costs nothing, and the save fits easily in IndexedDB.

### Cited Findings
- The Compression Streams API supports gzip, deflate and deflate-raw. It's in Chrome 80, Edge 80, Firefox 113 and Safari 16.4 ("now supported on all browsers") — [web.dev: Compression Streams are now supported on all browsers](https://web.dev/blog/compressionstreams?authuser=8); [MDN CompressionStream](https://developer.mozilla.org/en-US/docs/Web/API/CompressionStream)

### Inferences
- With deterministic terrain from seed, a save needs only the mutable state: 300 settlements x ~100 bytes + 500 parties x ~64 bytes + faction matrices (20x20) + logs. That's on the order of tens of KB before gzip. These are estimates, not measured.
- Pin the generator version in the save. Any change to terrain generation code otherwise breaks old saves. Store a terrain hash to detect mismatches.

### Gaps
- No sourced compression-ratio benchmarks for game-state JSON versus binary were collected.

## Effects on phones: CPU/battery/thermal throttling, frame budgets

### Takeaway
Phones throttle under sustained load. Design for the warmed-up device, not the first minute: render at 30 fps on the overworld (or cap adaptively), keep the sim plus AI to a few ms per frame, and avoid redrawing static ground every frame. The specific numbers available come from a non-peer-reviewed guide and should be treated as rough guidance.

### Cited Findings
- Throttling can cut frame rates by 30-50% in long sessions. Flagship phones throttle after ~2-5 minutes of peak GPU load, budget phones in 60-90 s. Mid-range phones sustain ~50-65% of peak GPU. Aim for 60-70% of peak capacity, frame times of ~10-12 ms for 60 fps and 22-25 ms for 30 fps on a warmed device. 60 fps uses ~1.5-2x the power of 30 fps. Fall back to a locked 30 fps when frame time variance rises. Test 10-15 minutes on real devices. **Caveat:** this guide cites no sources, and it wrongly says `navigator.deviceMemory` reads temperature. Treat the numbers as rough author estimates — [abratabia: Battery and thermal (mobile browser performance)](https://abratabia.com/mobile-browser-performance/battery-and-thermal.php)
- Academic work confirms thermal throttling hurts interactive performance on mobile — [Southampton: Mitigating interactive performance degradation from mobile device thermal throttling](https://eprints.soton.ac.uk/439709/); Android's Adaptive Performance (ADPF) case study (native only, not reachable from the web): [Android developers: Netmarble ADPF](https://developer.android.com/stories/games/netmarble-got-adpf)
- Victoria 3 keeps rendering near 60 fps by pausing the sim between tick tasks so graphics can run — [Victoria 3 DD #76](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-76-performance)

### Inferences
- Proposed phone frame budget at 30 fps (33 ms frame):
  - ≤8 ms render (blit cached chunks + party icons)
  - ≤4 ms sim + AI slice
  - ≤2-3 ms pathfinding slice
  - The rest is slack for GC/browser
  - On desktop, run more AI slices per frame.
- Decouple sim speed from frame rate: the sim runs fixed ticks from an accumulator, and the render interpolates. On a throttled device the game runs at the same in-game speed, just less smoothly. Fast-forward speeds (x3/x6 like RimWorld) should be capped by a measured budget, not assumed.
- Skip re-rendering when the camera is still and nothing visible has changed (dirty-rect or "static frame") to save battery.

### Gaps
- No primary-source (Apple/Google) published figures on browser-specific throttling timelines.
- No sourced measurements of canvas 2D power draw versus WebGL on phones.
