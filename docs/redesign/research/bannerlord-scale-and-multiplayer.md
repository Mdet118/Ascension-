# Build Bannerlord's living world, not its acreage

**Yes, it's doable, but only if "Bannerlord-scale" means a world with as many active AI agents as Bannerlord, not a world with as much land.** Ascension's architecture is already built the right way: a deterministic sim core, stable IDs, one authoritative clock, and AI that issues commands through the same path as the player. That is the hardest prerequisite for both bigger scale and multiplayer, and most projects have to retrofit it. What has to change is the structure of the world. Bannerlord has **54 towns, 68 castles and 180 villages** ([Fextralife](https://mountandblade2bannerlord.wiki.fextralife.com/Locations)), and every lord in it is a separate party. Ascension has about 50 places and one army per kingdom. Getting from one to the other on phones takes four engineering changes: chunked map rendering, road-graph pathfinding, AI that thinks on staggered schedules, and lords as independent parties. For multiplayer, the right model is an authoritative server for the world map. A free Cloudflare Durable Object can likely run one always-on world for $0. Lockstep (every client running the whole sim) is the wrong model for the world map. On whether people will play it: the audience is real (Bannerlord has **5M+ sales** and still has **20–28K** players online at once on Steam in 2026). But the biggest mobile clone has only about **63K downloads** on TapTap, and indie multiplayer games usually see **10–250** players online at once. So build a dense, single-player-first world of distinctive AI lords on multiplayer-ready infrastructure. Treat live multiplayer as a later, opt-in mode with friends, not the launch plan.

## One Bannerlord region is already the size of all of Ascension

The gap is large, and it is a gap in structure more than in numbers. Bannerlord's base map spreads about 300 settlements over 8 culture regions. On average each region has **about 7 towns, 8–9 castles and about 22 villages**, and villages are bound to a town or castle ([Fextralife](https://mountandblade2bannerlord.wiki.fextralife.com/Locations)). The War Sails expansion (Nov 2025) adds a Nord kingdom with **4 towns and 10 castles** on a separate, larger naval map ([TaleWorlds Q&A #3](https://www.taleworlds.com/en/News/579)). Ascension's 4 kingdoms of 5 places each come to 20 owned settlements, against Bannerlord's ~300. That is about 15× more. Counting Ascension's neutral places too, the gap is about 6×.

Counting settlements misses the real difference. Bannerlord's politics runs on **clans**. Clan leaders spend influence to propose decisions: war, peace, laws, annexation, expulsion, and who gets a captured fief. Other clans vote, and the ruler can overrule the vote by paying influence, which costs goodwill with vassals ([GameBanshee dev blog](https://gamebanshee.com/3whda)). Each lord moves on the map as their own party, and an "army" is a temporary gathering called by a marshal. Ascension's one standing army per kingdom is the opposite design. That single difference is what makes a Bannerlord map feel crowded with intent. A bigger map would not add that feeling.

Even TaleWorlds finds this hard. Patch v1.3.4 (Nov 2025), about five and a half years after early access, reworked war, peace and tribute scoring because wars were too short. It added alliances and trade agreements. It also rebuilt army and party AI so parties weigh strength, wounds and food before acting ([TaleWorlds News 587](https://www.taleworlds.com/en/News/587)). Balancing diplomacy is an ongoing job, not a feature you finish.

The research left several numbers unverified. No reliable source gave Bannerlord's count of hideouts, clans or lords, the number of mobile parties alive at once, or the map's real dimensions. The targets below are therefore engineering choices, not copies of Bannerlord's figures.

## Four techniques make 500 parties fit a phone's frame budget

### Rendering: memory is the wall, not drawing speed

On iPhones, the binding limit is Safari's canvas memory cap, not draw speed. The cap is about **224 MB on older iOS and 384 MB on iOS 15**, and no single canvas can exceed **16,777,216 pixels (4096×4096, 64 MB)**. Past the cap, `getContext('2d')` silently returns `null` ([PQINA](https://www.pqina.nl/blog/total-canvas-memory-use-exceeds-the-maximum-limit/); [PQINA area limit](https://pqina.nl/blog/canvas-area-exceeds-the-maximum-limit/)).

Ascension currently pre-renders one ground cache for the whole map. That cannot scale to a map several times larger. The fix has four parts:

1. Cut the ground into fixed chunks of 256–512 px.
2. Keep a bounded LRU pool of chunks around the camera. 40–80 chunks of about 1 MB each is roughly 40–80 MB.
3. Keep a separate chunk set for each zoom level.
4. At far zoom, show a single small strategic image of at most 2048 px.

OffscreenCanvas in Web Workers now works in every major browser, including Safari 16.4+ ([web.dev](https://web.dev/articles/offscreen-canvas)). Chunks can therefore be generated off the main thread from the seed and chunk coordinates, which also removes today's long pre-render stall.

Switching to WebGL is optional. Benchmarks that separate the renderers use 10,000 sprites ([Shirajuki benchmark](https://github.com/Shirajuki/js-game-rendering-benchmark)). A few hundred culled party icons drawn from one sprite sheet are well within canvas 2D's range. No phone-specific canvas-versus-WebGL measurement exists for this workload, so build a small in-game benchmark on real devices.

### Pathfinding: replace per-order grid A* with a road graph

The current per-order grid A* takes about 15 ms on 192×192. On a bigger map, with hundreds of parties replanning, it breaks first. The proven replacement is a hierarchy:

1. **Long trips** run on a baked settlement/road graph of a few hundred nodes, plus a cached next-hop table. For 300 settlements that table is an N×N `Uint16Array` of about 180 KB.
2. **The off-road "last mile"** uses grid A* inside a small local window.
3. **Long off-road trips** use HPA* if needed. HPA* is "up to 10× faster" than optimized A*, and its paths are within 1% of optimal after smoothing ([Botea et al. 2004](https://webdocs.cs.ualberta.ca/%7emmueller/ps/hpastar.pdf)).
4. **Flow fields** are only for sieges where many units converge on one goal. Supreme Commander 2 used them, tiled ([howtorts](https://howtorts.github.io/2014/01/04/basic-flow-fields.html)).

Bannerlord's own campaign-map patch notes credit "distance cache loading" for performance gains ([TaleWorlds News 587](https://www.taleworlds.com/en/News/587)). That points the same way: precompute distances between settlements. Route requests should go into a queue with a per-frame time budget. A finished route should enter the sim on a defined tick, not "whenever it's ready," so determinism survives.

### AI: think rarely, move cheaply

Shipped strategy games never run full AI for every agent on every tick:

- **CK3** updates AI council tasks monthly instead of daily, which cut that cost to **1/30**. Its AI never changes game state directly, so rendering continues while the AI thinks ([CK3 Dev Diary #36](https://forum.paradoxplaza.com/forum/threads/ck3-dev-diary-36-gotta-go-fast.1408620/latest)).
- **Victoria 3** schedules work on yearly, monthly, weekly and daily tick tasks, recomputes only what dirty flags mark as changed, and sorts results deterministically for multiplayer ([Victoria 3 DD #76](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-76-performance)).
- **RimWorld** splits work into a normal tick, a rare tick (every 250 ticks) and a long tick (every 2,000 ticks) ([RimWorld Wiki](https://rimworldwiki.com/wiki/Ticks)).

For Ascension, that means three layers:

1. **Movement every tick.** Plain vector math, with the hot fields kept in typed arrays.
2. **Party decisions every 1–2 in-game hours.** Each party utility-scores a few options: patrol, raid, return, join an army, flee. Spread the work by `id % N` so only a fraction of parties decide on any one tick.
3. **Kingdom strategy daily, diplomacy weekly.**

Parties off screen advance by distance along their cached route. In distant regions, battles can be auto-resolved by formula.

Two expectations to set. Typed arrays won't give much raw speed: benchmarks show only **5–10%** differences between layouts, and those swing from run to run ([joakin benchmark](https://awesome.ecosyste.ms/projects/github.com%2Fjoakin%2Fjs-data-oriented-benchmark)). Their real value is cheap snapshots, cheap Worker transfer and cheap network encoding. Saves should store the seed, the generator version and only the state that changes, compressed with the built-in CompressionStream, which every major browser supports ([web.dev](https://web.dev/blog/compressionstreams?authuser=8)).

### The phone budget, and what it means for players

Phones throttle under sustained load. One unsourced guide estimates frame-rate drops of **30–50%** in long sessions and says 60 fps uses **1.5–2× the power of 30 fps** ([abratabia](https://abratabia.com/mobile-browser-performance/battery-and-thermal.php)). Treat those figures as rough, but plan around them anyway:

- Run the overworld at 30 fps.
- Within the 33 ms frame, aim for at most 8 ms of rendering, 4 ms of sim and AI, and 2–3 ms of pathfinding. These splits are this report's proposal, not measured figures.
- Decouple sim ticks from frame rate, so a hot phone stutters but keeps the correct game speed.
- Skip redrawing when the camera is still.

On these budgets, 300–500 parties is feasible. Several thousand parties, or Bannerlord's full 300 settlements at Ascension's current pixel density, would not be safe on mid-range phones without measurement first.

## The sim core is already 70% of a multiplayer server

### Lockstep fails on the world map; an authoritative server fits

There are two classic multiplayer models.

**Deterministic lockstep** sends only commands between machines. Age of Empires executed commands two turns later, on turns of about 200 ms. Sending per-unit state instead would have "limited us to 250 moving units" ([1500 Archers](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond)). Lockstep has two problems for Ascension's world map:

- **Every client must simulate the whole world.** That means every phone runs every AI kingdom. It also conflicts with players joining mid-war or going offline.
- **Fog of war can't be enforced.** Hidden armies exist in every client's memory ([Factorio FFF #302](https://factorio.com/blog/post/fff-302)).

Browser JavaScript makes lockstep risky as well. In August 2026, a JS physics engine diverged between two V8 versions because of `Math.sin` and `Math.cos`. The fix was fdlibm-style implementations built only from `+ − × ÷`, with about a **1.10× slowdown** ([bounce issue #8](https://codeberg.org/perplexdotgg/bounce/issues/8)). Firefox and Safari were not tested.

**An authoritative server** fits the world map. The server holds the true state, clients send inputs, and a hacked client "wouldn't affect the state of the server" ([Gambetta](https://gabrielgambetta.com/client-side-prediction-server-reconciliation.html)). It sends each player only what they can see, which is both the anti-cheat and the bandwidth saver. A hybrid is the right overall design: an authoritative server for the world, and squad-level server snapshots for short battles.

### The shared world can't pause

The design changes are as large as the technical ones. Every persistent world runs on one global clock that players can't pause. Travian offers world speeds from ×1 to ×10, ties round length to speed, and scales troop travel more slowly than the economy ([Travian support](https://support.travian.com/es/articles/20-versiones-y-velocidad-del-juego)). Screeps resolves all of a tick's intents together, against the state at the start of the tick ([Screeps docs](https://docs.screeps.com/game-loop.html)). Ascension's pause and 4× speed therefore survive only in single-player and private worlds. A shared world needs a fixed, server-set speed.

### What to build now so multiplayer is cheap later

Each of these is small today and expensive to retrofit:

1. Move the sim into a Web Worker, which acts as a stand-in server. Later, a WebSocket replaces `postMessage`.
2. Purge `Math.random`, `Date.now` and unordered iteration from the sim.
3. Route all trigonometry through a deterministic math module, or use fixed-point positions. `Math.sqrt` and basic arithmetic are already deterministic across engines.
4. Stamp commands as `{tick, playerId, seq, type, payload}` and resolve them in a deterministic order.
5. Compare state checksums from replays of recorded command logs in CI. Riot rebuilt League of Legends for determinism for exactly this debugging payoff ([Riot](https://technology.riotgames.com/node/73)).
6. Version both the state and the protocol.
7. Add a `viewFor(playerId)` function, used now for fog of war and later for interest management.

### What hosting costs

**Cloudflare Workers plus Durable Objects is the only verified option that is truly $0, needs no card, and can host stateful WebSocket servers with SQLite storage.** The free tier allows, per day ([Cloudflare pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)):

| Free-tier item | Daily limit |
|---|---|
| Requests | 100,000 (incoming WebSocket messages billed at 20:1) |
| Duration | 13,000 GB-s |
| SQLite rows written | 100,000 |

An always-awake world billed at 128 MB uses about **10,800 GB-s a day**. Under that assumption, **one continuously running world fits the free tier and two do not**. The 128 MB billing basis was not confirmed on the fetched page, so verify it before relying on this. Battles that hibernate between sessions cost far less. The next step up is Workers Paid at **$5/month**.

Other options cost money or can't run the sim:

- **Fly.io** gives $5 of free usage only after you add a card ([Fly.io](https://docs.fly.io/about/pricing)).
- **Colyseus Cloud** starts at $15/month ([Colyseus](https://www.colyseus.io/pricing)).
- **Supabase Realtime**'s free plan allows 200 connections, but it is a message relay, not a host that can run the sim ([Supabase](https://supabase.com/docs/guides/realtime/limits)).

GitHub Pages keeps serving the client.

## People want this game, but on PC, and alone

The audience is real and loyal. Bannerlord passed **5 million sales** by March 2025 ([Gematsu](https://www.gematsu.com/2025/03/mount-blade-ii-bannerlord-sales-top-five-million-dlc-expansion-war-sails-announced)). Steam concurrent players averaged **20K–27.9K a month through 2026**, and peaked at **76.4K in November 2025** when War Sails launched ([SteamCharts](https://steamcharts.com/app/261550)).

Its criticisms are an opening for Ascension. Reviewers call it great "for the first hundred hours" but say "every NPC is essentially the same," the AI "almost always behaves in the same way," and the war loop repeats ([Tom's Guide](https://www.tomsguide.com/opinion/i-hate-to-say-it-but-bannerlord-hasnt-fulfilled-its-potential-not-even-close)). None of those are complaints about map size. Editorial consensus agrees that big empty maps feel "meaningless" unless deep systems fill them ([PC Gamer](https://www.pcgamer.com/size-isnt-everything-in-open-world-games)). Ascension's best edge is lords with traits, grudges and ambitions, plus anti-snowball politics, delivered at a manageable scale.

Mobile demand is narrower than it looks. The closest phone clone, *Steel And Flesh 2*, has 20 states and battles of up to 300 units. On TapTap it has only **63K downloads** (rated 9.0) ([TapTap](https://www.taptap.io/app/179135)). TaleWorlds' only official mobile port was a 2014 Warband release exclusive to Tegra 4 devices ([Android Police](https://www.androidpolice.com/2014/03/10/new-game-strategy-sleeper-hit-mount-blade-warband-comes-to-android-as-a-tegra-4-exclusive/)). The roughly $20B mobile strategy revenue pool belongs to big-publisher 4X games funded by paid user acquisition ([GameDevReports](https://gamedevreports.substack.com/p/sensor-tower-state-of-gaming-2026?open=false)). A $0 project can't compete there.

Web distribution rewards speed. **46% of players have quit a mobile game because it loaded too slowly**, and web sessions typically run **11–20 minutes** ([Poki](https://poki.com/blog/state-of-web-gaming-report-2026)). Median mobile D7 retention (players still active after 7 days) is just **3.4–3.9%** ([GameAnalytics via GameDevReports](https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks)). A bigger world therefore has to stream in progressively and must not slow the first minute of play. Bannerlord's **84-day year** ([TaleWorlds Dev Blog 12](https://www.taleworlds.com/en/Games/Bannerlord/Blog/14)) and its new Fast Mode show how to compress time. Phones also need "skip to arrival" travel.

Multiplayer is where the market evidence is harshest. Indie developer Dan Marshall, after his game's servers sat empty, put it bluntly: "if you're an indie developer, don't make multiplayer games" ([MCV/Develop](https://www.mcvuk.com/development/why-indies-probably-shouldnt-make-a-multiplayer-game)). The 2D MMO Piworld launched with about 10 players online and peaked at 245 after version 1.0 ([WN Hub](https://wnhub.io/news/stores-and-publishing/item-52580)). The strongest precedent points the other way. Erenshor, a single-player MMO made by one developer and filled with simulated players, sold **30K+ copies in its first month** at 94% positive reviews ([GamesRadar](https://www.gamesradar.com/games/mmo/he-spent-years-making-the-single-player-mmo-he-dreamt-of-for-decades-it-blew-his-expectations-and-sales-goals-out-of-the-water-and-of-course-fans-added-multiplayer-to-it)). Fifty-four percent of web gamers often play with friends or family ([Poki](https://poki.com/blog/state-of-web-gaming-report-2026)). That favors invite-a-friend co-op over public matchmaking.

No data links strategy map size to retention, so these conclusions rest on criticism and analogy, not on experiments.

## Staged plan: infrastructure first, density second, players last

The numbers below are this report's engineering targets. They are sized to the phone budgets above, not copied from Bannerlord.

| Stage | Build | Targets |
|---|---|---|
| **0 — Multiplayer-ready core** (first) | Sim in a Web Worker. Seeded PRNG and deterministic math. Tick-stamped commands with deterministic ordering. Replay and checksum tests in CI. Versioned state and protocol. A `viewFor` fog function. | Same content as today. Replays produce identical state hashes in Chrome, Firefox and Safari. |
| **1 — Structural scale** | Chunked LRU ground caches and zoom LOD. Road graph with next-hop cache. Three-layer staggered AI. Lords as independent parties, with temporary armies. Town/castle/village hierarchy. | Map **384×384**. **6 kingdoms**, each with 3–4 clans. **~90 settlements** (towns, castles and bound villages) plus neutrals. **150–250 parties**. 30 fps on a mid-range phone after 15 minutes. |
| **2 — Living world** | Clan influence and voting on decisions. Lord traits, grudges and ambitions. Alliances and anti-snowball rules. Compressed years and fast travel. Progressive loading. | Map **512×512**. **8–10 kingdoms** plus minor factions. **150–180 settlements**. **300–500 parties**. First screen playable in a few seconds. |
| **3 — Opt-in multiplayer** | One Cloudflare Durable Object per private world or battle. Friend invites. Fixed world speed. Squad-level battle snapshots. | One always-on world on the free tier. Move to $5/month when demand proves it. |

Some things should wait. A public persistent MMO world needs community evidence first, such as a Discord with hundreds of active members. Lockstep battles should wait until Safari's math determinism has been measured. Matching Bannerlord's full ~300 settlements and naval systems should wait until Stage 2 holds its frame budget on real phones.

The main risks, in order:

1. **iOS canvas memory failures.** These are silent and destructive. Null-check every context and shrink discarded canvases to 1×1.
2. **Cross-browser determinism.** It is unproven on Safari and Firefox.
3. **Snowballing and diplomacy balance.** TaleWorlds was still fixing these in 2025.
4. **An empty-feeling map.** Size added without density reads as tedium.
5. **Load time and payload growth.** These cost the 46% of players who quit over slow loads.
6. **Free-tier limits.** The 128 MB billing assumption could cap the game at less than one always-on world.
7. **Scope creep.** For one owner directing AI agents, this outweighs any single technical problem. Stages 1 and 2 are each larger than everything built so far.

## Conclusion

The research changes the question. The question isn't whether a browser game can be as big as Bannerlord. It's whether it can be as alive as Bannerlord, with fewer square kilometers and better-differentiated lords. Bannerlord's own players are telling TaleWorlds that size without variety gets stale after about a hundred hours. A smaller world of 8–10 kingdoms, where every lord is a visible, opinionated party, attacks the exact weakness of the market leader. It also stays inside a phone's frame budget.

The determinism work Ascension already did pays off twice. Once the sim runs headless in a Worker with checksummed replays, the same code becomes the multiplayer server and the regression-test harness for every AI change. So the cheapest insurance is to finish Stage 0 before adding any content. Live multiplayer then becomes something the community asks for, not something the game needs to survive.
