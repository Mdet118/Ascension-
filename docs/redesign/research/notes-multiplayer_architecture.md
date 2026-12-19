# Multiplayer architecture for Ascension (browser 2.5D medieval RTS, plain JS, GitHub Pages)

Research date: 2026-12-19. Prices and limits come from the vendors' own pages, fetched this month unless noted otherwise. The researcher limited the number of tool calls (about 19), so some vendors could not be checked; these are listed under Gaps rather than estimated.

## Q1. Architectures: lockstep vs authoritative server vs hybrid; which fits the world map and which fits battles; JS float determinism

### Takeaway
Deterministic lockstep sends only commands, so it scales to huge unit counts on little bandwidth. It needs bit-identical simulation on every client, though, and in browser JavaScript that is broken by default: `Math.sin` and `Math.cos` differ even between V8 versions. A server-authoritative model with client prediction fits a persistent world better and gives anti-cheat for free. A hybrid fits Ascension best: an authoritative server for the world map, and either an authoritative server or lockstep with deterministic math for short battles.

### Cited Findings
- Age of Empires used "simultaneous simulation", which ran "the exact same simulation on each machine, passing each an identical set of commands." Commands executed two turns after they were issued. Turns were "typically 200 msec" long, and a speed-control system adapted turn length to network and CPU conditions. — [1500 Archers on a 28.8 (Bettner & Terrano, Gamasutra/Game Developer)](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond)
- In the same paper, sending per-unit state would have "limited us to 250 moving units in the game at the most." The target machine was a Pentium 90 with a 28.8 modem. — [1500 Archers](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond)
- Out-of-sync bugs were the hardest problem. Tiny differences compounded and surfaced minutes later as checksum mismatches, and the game stopped on divergence. Lessons from the paper: consistent latency is better than variable latency (a steady 500 ms felt playable, while jitter felt "jerky"), "Metering is king", and filtering repeated clicks reduced command spikes. — [1500 Archers](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond)
- Factorio is a modern lockstep example. Clients simulate the full game and exchange only "Input Actions", and the server relays them so every client runs them on the same tick. Game state is "sacred": any difference is a desync. Latency is hidden with a separate non-authoritative "Latency State", which is reset to the game state every tick before the local input queue is reapplied. After a connection hiccup, a client "simulates up to 400 ticks in order to catch up." When a player's input arrives late, the server pushes it to a later tick instead of stalling everyone. A bug caused a "megapacket" (about 400 actions in one tick) that saturated the server's upload with about 200 players, and it took about two weeks to fix (v0.17.54). — [Factorio FFF #302](https://factorio.com/blog/post/fff-302); see also [FFF #83 Hide the latency](https://factorio.com/blog/post/fff-83) and [FFF #76 MP inside out](https://factorio.com/blog/post/fff-76)
- Glenn Fiedler (2010) says floating-point determinism is "yes, if…". It is achievable on the same compiler and architecture with careful settings, but expecting arbitrary float code to match across compilers or architectures is "incredibly naive". Transcendental functions (sin, cos, tan) gave different results on AMD and Intel. — [Gaffer on Games: Floating Point Determinism (Feb 2010, older)](https://gafferongames.com/post/floating_point_determinism)
- JS-specific evidence from August 2026: a JS physics engine diverged between Node 20 (V8 11.3) and Chrome 149 (V8 14.9) because of `Math.sin` and `Math.cos`. `Math.sqrt` matched, as IEEE 754 requires correct rounding for it. The fix replaced 32 sin/cos/atan call sites with fdlibm-derived implementations built only from `+ - * /` and comparisons. Hashes then matched, at about 1 ULP error and a 1.10× slowdown for sin. Firefox and Safari were not tested, and the author expects wider gaps there. — [bounce issue #8 (Codeberg, 2026-08-03)](https://codeberg.org/perplexdotgg/bounce/issues/8)
- The ECMAScript spec leaves the accuracy of Math special functions implementation-defined. This has been argued about for years (ES6 discussion), and Mozilla discussed moving to fdlibm for sin, cos and tan partly against fingerprinting. That implies engines did and can produce different results. — [esdiscuss: ES6 accuracy of special functions](https://esdiscuss.org/topic/es6-accuracy-of-special-functions); [Mozilla dev-platform: Intent to use fdlibm for Math.cos/sin/tan](https://groups.google.com/a/mozilla.org/g/dev-platform/c/0dxAO-JsoXI); [macwright: Math keeps changing (2020)](https://macwright.com/2020/02/14/math-keeps-changing)
- The authoritative-server model (Gambetta): the server holds the true state and clients send inputs. A hacked client can draw anything, but "it wouldn't affect the state of the server." Client prediction requires a deterministic local simulation. Each input carries a sequence number, the server acknowledges the last processed input, and the client resets to the server state and replays unacknowledged inputs. Do not predict irreversible results such as deaths. — [Gambetta, Fast-Paced Multiplayer Part II](https://gabrielgambetta.com/client-side-prediction-server-reconciliation.html); [Part III: Entity Interpolation](https://gabrielgambetta.com/entity-interpolation.html)
- Riot rebuilt League of Legends for determinism, including a unified clock, so it could replay server games for debugging. Even an authoritative-server game gains from a deterministic sim. — [Riot: Determinism in LoL – Unified Clock](https://technology.riotgames.com/node/73)

### Inferences
- **World map (persistent, many AI kingdoms, players come and go): use an authoritative server.** Lockstep requires every participant to simulate the entire world and to be present every tick. That conflicts with players joining mid-war and with offline players, and it forces every phone to simulate every AI kingdom. With an authoritative server, phones only render what they are sent. Map-level movement is also slow (armies marching), so snapshot bandwidth is small.
- **Tactical battles (short, many units, two or a few players):** two viable paths.
  1. Authoritative server streams squad-level snapshots. This is easiest if battles stay at squad granularity, for example 20 to 60 squads rather than thousands of individual soldiers. Clients interpolate soldier formations locally as cosmetics.
  2. Lockstep relayed through the server, AoE/Factorio style. This only works if the battle sim avoids `Math.sin`, `cos`, `atan2`, `exp` and `pow`, `Math.random`, and iteration over `Object.keys` or Map order where nondeterministic. It would use fixed-point or integer math plus a deterministic trig table or fdlibm port, and checksum every N ticks. Bandwidth is lowest, but desync debugging is costly, as AoE and Factorio both say.
- Ascension already has commands as data, a single tick clock, and stable IDs. That is the shared prerequisite for both models, since command logs serve as both lockstep input and server input. Using integer or fixed-point positions in the sim, or a deterministic math module, keeps both options open and enables replay tests. It costs little now and is expensive to retrofit.
- Make the sim's rendered visuals (soldier sway, particles) non-authoritative so cosmetic float math can stay.

### Gaps
- No measured data was found on how far `Math.sin` differs between Chrome, Firefox and Safari on iOS in 2026. The one source tested only two V8 versions.
- No published per-unit bandwidth numbers for a JS snapshot-sync RTS were found.

## Q2. Persistent-world strategy precedents (time, many players, no pause, offline catch-up)

### Takeaway
Every persistent-world precedent runs one fixed global clock that players cannot pause or speed up. Speed is a property of the server or world (Travian x1 to x10), not of the player. Offline players' assets keep existing and the server resolves them, either by computing from timestamps or by continuing to run their code or AI.

### Cited Findings
- Travian offers world speeds X1, X2, X3, X5 and X10. Production scales ×1 to ×10. Troop travel scales only ×1, ×2, ×2, ×2 and ×4 at those speeds, so it is deliberately slower than the economy. Build and training times divide by the speed factor. Round length is tied to speed: the Wonder of the World ends after 250, 160, 95, 71 or 35.5 days, and registration closes after 70, 35, 28, 15 or 7 days. — [Travian support: Versions and game speed](https://support.travian.com/es/articles/20-versiones-y-velocidad-del-juego)
- Screeps keeps one global tick counter (`Game.time`), and the next tick starts only after all players' code has run. Within a tick, all intents are evaluated against the start-of-tick state and applied together at the end, with predefined conflict priorities. Real-time tick length "depends on overall capacity of servers affected", and player code is limited by CPU (`Game.cpuLimit`). — [Screeps docs: Game loop](https://docs.screeps.com/game-loop.html); [Screeps architecture](https://docs.screeps.com/architecture.html); [CPU limit](https://docs.screeps.com/cpu-limit.html)
- Foxhole's 2017 "One World" revamp moved to a single unified war of "hundreds of players" across connected regions, with "longer term" wars and tech progressing "over days". — [Foxhole devblog: One World revamp (Dec 2017, older)](https://www.foxholegame.com/post/one-world-revamp). Later press reports battles of up to 3,000 players, but this was not verified from a primary source. — [mein-mmo (secondary)](https://mein-mmo.de/en/war-mmo-on-steam-receives-huge-update-and-battles-with-up-to-3000-players,724923)

### Inferences
- Ascension's current single-player features (pause, 4× speed) cannot exist in a shared world. A multiplayer world would need a fixed world speed chosen per server, Travian style, for example "fast world: 1 game-day = 10 real minutes". Pause and speed-up would stay available only in single-player or private worlds where the server sim runs at any rate.
- Screeps' model (collect intents, then apply them together at the end of the tick) matches Ascension's command dispatch well. Adopting "all commands for tick N resolve simultaneously in a deterministic order" now makes server migration straightforward.
- Offline catch-up for a world map with real-time marches: the server either keeps ticking for everyone, with AI-controlled garrisons or orders for absent players, or computes timed events lazily from timestamps (the Travian-style approach). The second is far cheaper on a $0 server. This is an inference: Travian's internal implementation was not documented in the sources found.
- A Bannerlord-scale world map with many AI kingdoms is CPU-heavy. On a server it runs once per world, not once per client, which is good. But free tiers bill CPU time (see Q4), so AI kingdoms should think at a low rate, for example every few seconds per kingdom with staggered schedules, not every tick.

### Gaps
- Primary sources on Tribal Wars, Ikariam, Forge of Empires, Lords & Knights, Rise of Kingdoms and Total Battle architecture were not fetched because of the tool-call budget. It is commonly said that these are server-side, timestamp-driven, with no pause, but that is unverified here.
- Foxhole's per-region server and player caps were not found on the fetched page.

## Q3. What must change in a single-player game to go multiplayer

### Takeaway
The big changes are: a real-time-only clock (no pause or speed for the shared world), server-held state instead of local saves, input-only clients with prediction, per-player visibility filtering, accounts, and server-run AI. Ascension's command-as-data design already covers the hardest prerequisite.

### Cited Findings
- Clients must send inputs, not state. The server is the authority, prediction is for display only, and reconciliation uses sequence numbers. — [Gambetta Part II](https://gabrielgambetta.com/client-side-prediction-server-reconciliation.html)
- A late joiner or reconnecting client needs a catch-up path. Factorio re-simulates up to 400 ticks, and the server reschedules late inputs instead of stalling. — [Factorio FFF #302](https://factorio.com/blog/post/fff-302)
- In lockstep, every client holds the full game state (Factorio: clients "simulate the game state themselves"). Hidden information therefore exists on the client, and lockstep cannot enforce fog of war against cheaters. — [Factorio FFF #302](https://factorio.com/blog/post/fff-302) (inference about fog drawn from that fact)
- Consistent latency matters more than low latency, and command spam must be metered or filtered. — [1500 Archers](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond)

### Inferences (checklist for Ascension)
1. **Time:** the shared world runs at a fixed server rate, with no pause and no 4×. Single-player keeps both by running the same sim locally.
2. **Saves become server state:** a versioned snapshot plus a command log. Durable Objects SQLite storage is one free option (Q4).
3. **Client prediction for orders:** on the map, show the march path immediately and confirm it from the server. Do not predict combat outcomes.
4. **Interest management and fog:** the server sends each player only the entities they can see. This is the only real anti-cheat for hidden armies, and it also cuts bandwidth. It rules out pure lockstep for the world map.
5. **Validation:** the existing "checked" step in command dispatch becomes the server's anti-cheat gate (ownership, resources, cooldowns, rate limits).
6. **Authentication:** players need accounts or tokens. Options include an anonymous device token first and OAuth later. Free auth providers were not verified here.
7. **Matchmaking or lobbies** for battles. A persistent world needs a world list instead.
8. **AI kingdoms move server-side:** the AI issues commands through the same dispatch as players, which Ascension already does.
9. **Reconnect:** a snapshot plus the commands since the snapshot, or a fresh filtered snapshot.
10. **Version skew:** client and server builds must match. A protocol version in the handshake and a state schema version are required.

### Gaps
- No sourced numbers on how many mobile players drop or reconnect per session.

## Q4. Free or near-free hosting and frameworks (December 2026)

### Takeaway
Cloudflare Workers plus Durable Objects is the only option verified here that is genuinely $0 with no card and can host an authoritative, stateful WebSocket game server with persistent SQLite storage. It is a good fit for one Durable Object per world or battle, within the daily caps. Fly.io's free plan gives $5 a month of usage, but only once a card is added. Colyseus is free only if self-hosted, which needs a machine; Colyseus Cloud starts at $15 a month. Supabase Realtime's free plan allows 200 concurrent connections, but it is a message relay, not a game-sim host.

### Cited Findings
- **Cloudflare Durable Objects, Free plan (SQLite backend only), per day:** 100,000 requests; 13,000 GB-s duration; 5 million SQLite rows read; 100,000 rows written; 5 GB total stored. "Exceeding any limit may cause further operations to fail." Limits reset at 00:00 UTC. — [Cloudflare DO pricing (page updated Dec 11, 2026)](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- **Cloudflare paid plan (Workers Paid, $5/month minimum):** includes 1M requests a month, then $0.15 per million; 400,000 GB-s a month, then $12.50 per million GB-s; 25 billion rows read and 50 million rows written included; 5 GB-month storage, then $0.20/GB-month. SQLite storage billing started January 2026. — [Cloudflare DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- **WebSocket billing:** opening a WebSocket counts as one request. Incoming WebSocket messages are billed at 20:1 (100 messages = 5 requests). Outgoing messages and incoming pings are not charged. — [Cloudflare DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- **Fly.io:** new accounts start on the Free plan. "You get $1 of credit with no credit card, and $5 of usage every month once you add a card." Limits: 3 Machines, 5 GB volumes, 1 member, personal orgs only. Usage above $5 moves the org to the Developer plan automatically. The smallest shared-cpu-1x 256 MB machine costs $2.19/month running continuously. Egress costs $0.02/GB in North America and Europe and up to $0.12/GB in Africa and India; inbound is free. — [Fly.io pricing docs](https://docs.fly.io/about/pricing)
- **Colyseus:** the open-source version is free to self-host with "no restrictions". Colyseus Cloud starts at $15/month (managed SSL, no CCU limits, unlimited bandwidth). — [Colyseus pricing](https://www.colyseus.io/pricing); [Colyseus Cloud pricing docs](https://docs.colyseus.io/cloud/pricing-billing)
- **Supabase Realtime, Free plan:** 200 concurrent connections, 100 messages per second, 100 channel joins per second. — [Supabase Realtime limits](https://supabase.com/docs/guides/realtime/limits)

### Inferences
- **Budget math for Cloudflare free:** 100k requests a day, with incoming messages at 20:1, allows roughly 2M incoming client messages a day if every request were a message. Order-based RTS clients send few messages (orders, not every frame), so a small community fits. The tighter limits are likely **13,000 GB-s a day of duration**, since a Durable Object ticking a world sim stays awake, and **100k SQLite rows written a day** (frequent per-entity saves would blow it, so batch snapshots). Rough calculation, using Cloudflare's 128 MB-per-object billing basis (an assumption from memory of their docs, not on the fetched page): one always-awake object uses 0.125 GB × 86,400 s = 10,800 GB-s a day. That means **one continuously running world fits the free tier, but two do not**. Battles that sleep between sessions (WebSocket hibernation) cost far less. Verify the 128 MB basis before relying on this.
- GitHub Pages can keep hosting the static client for free. Only the realtime server needs Cloudflare or another host.
- Supabase and Firebase-style relays suit lobbies, chat or lockstep relay, where clients simulate. They do not host an authoritative JS sim, so they work against the anti-cheat and fog goals.
- Colyseus offers rooms, state sync and matchmaking, but it needs a Node host that runs all the time. On Fly that is free only within the $5 credit after adding a card, and a card means potential charges.
- **Clear $0 path:** GitHub Pages (client) plus a Cloudflare Workers Free Durable Object (authoritative world or battle room with SQLite saves). Plan for paid ($5/month minimum on Workers Paid) once there is more than about one always-on world or traffic exceeds the daily caps.

### Gaps
- Not verified this session, so no numbers are given: PartyKit (now part of Cloudflare; pricing presumably follows Workers), Nakama (open source, self-host; Heroic Cloud pricing unknown), Firebase Realtime Database or Firestore Spark-plan limits, Supabase free-project inactivity pausing (not on the fetched page), and Cloudflare Workers Free CPU-time limit per request.
- Whether Durable Object duration on the free plan uses the 128 MB basis was not confirmed on the fetched page.

## Q5. "Multiplayer-ready now, multiplayer later" practices

### Takeaway
Keep the sim headless and authoritative in shape: commands in, state and events out, fixed ticks, a deterministic order, and integer or fixed-point math or a deterministic Math module. Run the sim in a Web Worker as a stand-in server, record command logs for replay tests, and version the state and protocol. Each step is cheap now and keeps both lockstep and server-authoritative options open.

### Cited Findings
- AoE and Factorio both show that command-only sims make sync bandwidth trivial and that desync detection needs checksums from day one ("Metering is king"). — [1500 Archers](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond); [Factorio FFF #302](https://factorio.com/blog/post/fff-302)
- Riot's determinism work let them replay real server games to debug them. — [Riot: Determinism in LoL](https://technology.riotgames.com/node/73)
- A deterministic sin, cos and atan built from basic operations fixed cross-engine divergence at about a 10% cost for sin. — [bounce issue #8](https://codeberg.org/perplexdotgg/bounce/issues/8)
- Prediction plus reconciliation needs inputs with sequence numbers and a deterministic local sim. — [Gambetta Part II](https://gabrielgambetta.com/client-side-prediction-server-reconciliation.html)
- Screeps resolves all intents at the end of each tick against the start-of-tick state, with fixed conflict priorities. — [Screeps game loop](https://docs.screeps.com/game-loop.html)

### Inferences (concrete steps for sim-core.js)
1. **Move the sim into a Web Worker now.** The main thread renders and sends commands through `postMessage`, and the worker returns snapshots or diffs. A WebSocket transport later replaces `postMessage`, and the rest stays the same. This also helps phones by moving AI kingdoms off the render thread.
2. **Make the sim pure:** no `Date.now()`, no `Math.random()` (use a seeded PRNG in state), no DOM access, no unordered iteration that affects outcomes, no render-side mutation.
3. **Deterministic math module (`detMath`):** use it for sin, cos and atan2 in the sim. Alternatively store positions and angles as integers or fixed-point, for example map units × 1000. `Math.sqrt` and `+ - * /` on doubles are deterministic across engines, so only transcendentals need replacing.
4. **Tick-batched commands:** each command carries `{tick, playerId, seq, type, payload}` and resolves at the tick boundary in a deterministic order.
5. **Checksums plus replay tests in CI:** feed a recorded command log to a fresh sim in Node and in a headless browser, and compare state hashes every N ticks. This catches nondeterminism early.
6. **Versioned state:** `stateVersion`, migration functions and `protocolVersion`.
7. **Per-player view function:** add `viewFor(playerId, state)`, which returns only the visible entities. Use it already for fog rendering, and it becomes the server's interest management later.
8. **Treat the local sim as the server:** single-player is simply a server with one human, run locally. AI kingdoms already use the command path.
9. **Separate world-map ticks from battle ticks:** a slow world tick (for example 1 to 4 Hz) and a fast battle tick in its own room. This maps onto one Durable Object per world and one per battle.

### Gaps
- No sourced benchmark for Web Worker `postMessage` cost on low-end phones at Ascension's state size. It needs measuring (structured clone vs transferable ArrayBuffer).
- "Will people play it" and market questions are outside this note's scope.
