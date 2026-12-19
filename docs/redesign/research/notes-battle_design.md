# Real-time battle design for Ascension: what makes battles great in medieval/fantasy strategy games

Researched 2026-12-19. Every fact below has a source next to it. Lines tagged **[Opinion]** are design judgement, not data. Games I could not research in the time available are listed under Gaps instead of being described from memory.

## 1. Which games set the bar, and what players praise or complain about

### Takeaway
Total War is still the reference for real-time medieval/fantasy battles. Its long-running weak spots are siege battles and an AI that is predictable. Bannerlord's battles are widely called its best feature, but critics say the AI "almost always behaves the same way." On mobile, the Medieval II port proves full real-time battles can work on touch. Its one weak spot is formation control on small phone screens.

### Cited Findings
- **Total War sieges have a long record of complaints.** PC Gamer calls sieges one of the series' "most contentious elements" and Warhammer's "least popular battle type" — [PC Gamer](https://www.pcgamer.com/total-war-warhammers-unloved-sieges-are-being-reworked-in-the-third-game)
- **WH3's first siege rework** (around launch) added:
  - more maps themed to each faction, multiple walls, and multi-level settlements with bridges and overlooks
  - bigger capture areas for towers
  - supply points earned by holding key locations, spent on barricades, towers and traps; when a point falls, the structures around it are lost
  - AI changes: fast units and flyers stop sallying cavalry from reaching ranged or siege units, and the AI judges better which areas are threatened and when to withdraw

  Source: [PC Gamer](https://www.pcgamer.com/total-war-warhammers-unloved-sieges-are-being-reworked-in-the-third-game)
- **A second rework was announced on 15 Dec 2026** for update 9.1, planned for February 2027:
  - "pocket ladders" are removed; ladders must be built before battle and wheeled to the walls
  - gates get their own defences (towers beside the gate and a turret in the arch)
  - a "Wall Climbing" trait for some units, and ethereal units can phase through walls
  - building during battle may be removed, so siege gear is built before the battle only, as in Three Kingdoms
  - a toggle keeps the old system

  Source: [PC Gamer, Dec 2026](https://www.pcgamer.com/games/strategy/total-war-warhammers-new-siege-rework-includes-gates-that-fight-back-rats-climbing-walls-and-ghost-units-ignoring-them-entirely/)
- **The 2025 siege beta covered "pocket ladder prohibition" and battle AI improvements** (per the article headline; not fetched) — [PC Gamer](https://www.pcgamer.com/games/strategy/total-war-warhammer-3s-siege-rework-beta-is-live-now-and-runs-into-august-letting-you-have-your-say-on-pocket-ladder-prohibition-battle-ai-improvements-and-more/)
- **WH3's 2025 AI fixes were campaign-side, not battle.** The April 2025 work fixed:
  - an AI that played too defensively, partly a bug that made it overreact to a single hero
  - a bias against the player, inflating the player's threat
  - armies attacking with no realistic chance of winning

  Source: [PC Gamer, 10 Apr 2025](https://www.pcgamer.com/games/strategy/creative-assembly-is-testing-a-second-round-of-ai-improvements-for-total-war-warhammer-3-we-heard-you-loud-and-clear)
- **Total War: Pharaoh deliberately slowed battles** to at least twice as slow as Troy (lead battle designer Milcho Vasilev). It also added dynamic weather, terrain that changes with it, spreading fire, and armour that wears down — [PC Gamer](https://pcgamer.com/total-war-pharaoh-is-making-huge-changes-to-battles-from-dynamic-weather-and-terrain-to-armour-degradation)
- **Bannerlord:**
  - Praise: battles are "still great, and the best thing about this game"; the pre-battle formation system and the banner/hero commander buffs are well liked.
  - Complaints: the AI "almost always behaves in the same way"; one tactic chosen at the start works every battle and the AI never responds; the new formation "priority" system is "fuzzy and overcomplicated"; slow-motion when giving orders feels cumbersome; battles feel like "autopilot."

  Source: [Tom's Guide, 16 Dec 2023](https://www.tomsguide.com/opinion/i-hate-to-say-it-but-bannerlord-hasnt-fulfilled-its-potential-not-even-close)
- **Medieval II on iOS/Android:**
  - Touch controls "mostly work": pinch and pan for the camera, tap-and-hold for interactions.
  - Unit formations are "a bit hard to do on an iPhone given how much you cover the screen," the only touch control that doesn't feel natural.
  - The reviewer enjoyed iPad more than iPhone.

  Source: [TouchArcade review](https://toucharcade.com/2022/04/12/medieval-2-total-war-mobile-review-iphone-ipad-pro-android-kingdoms-expansion-multiplayer-controls-icloud-sync/)
- **Ultimate General: Gettysburg is the best-documented example of "smart, fair" battle AI.**
  - no stat bonuses (the developer calls those fake challenge)
  - the same line of sight as the player
  - GOAP-driven decisions, not scripts
  - nine AI commander personalities: Cautious, Opportunist, Risky, Defensive, Balanced, Offensive, Cunning, Dynamic, Determined

  Source: [ModDB dev feature](https://www.moddb.com/games/ultimate-general-gettysburg/features/game-features-ai)
- **Rise of Kingdoms (mobile) uses abstract battles**, not tactics on a field:
  - combat runs in one-second "turns"; each army makes one normal attack per turn
  - counterattacks are unlimited, so ganging up on one army is rewarded
  - commander skills fire from a "rage" meter (1,000 rage)
  - formations such as wedge (more attack, less defence) and arch (better ranged) give stat bonuses

  Source: [BlueStacks RoK combat guide](https://bluestacks.com/blog/game-guides/rise-of-kingdoms/rok-combat-guide-en.html)

### Inferences
- **[Opinion]** "Tactical, readable and dramatic" comes from three things:
  - clear counters you can see on the field
  - morale that swings and collapses visibly
  - an AI that reacts to what you do

  Bannerlord's main complaint is the third one missing, even though its moment-to-moment combat is praised.
- **[Opinion]** Ascension sits between RoK (abstract, auto) and Total War (full control). On a phone that middle ground is a strength: a small number of squads with orders that matter, rather than micro-management.
- **[Opinion]** Sieges are the genre's weak spot. Ascension's 40×24 siege maps could stand out by copying WH3's newest direction:
  - capture points that fund defences
  - gates that fight back
  - siege gear built before the battle, not during it

### Gaps
- Not researched due to time: Field of Glory, Northgard, Age of Empires IV, Dawn of War, Battle Brothers player reviews, Kingdom Wars, the Rome mobile port, Polytopia, Total Battle, and "Warlords"-style games. Search results existed (e.g. [PC Gamer Northgard review](https://pcgamer.com/northgard-review), [PC Gamer Battle Brothers review](https://www.pcgamer.com/battle-brothers-review/)), but I did not read them, so nothing is claimed about them here.
- No player-review statistics (Steam sentiment percentages) were collected.

## 2. Mechanics that create depth

### Takeaway
The proven depth drivers are:
- rock-paper-scissors counters
- flank and rear bonuses
- a ladder of morale states with fleeing and rallying
- fatigue tied to unit weight
- terrain and weather that change unit matchups
- commander abilities on a meter
- in sieges: gate defences, ladders or rams prepared before battle, and capture points

### Cited Findings
- **Battle Brothers morale ladder** (a good template for Ascension):
  - five states: Confident (+1), Steady (0), Wavering (−1), Breaking (−2), Fleeing (−3)
  - negative checks come from seeing an ally die (harder the stronger or closer the ally) and from taking heavy wounds
  - positive checks come from enemies dying, scaled by importance; a chieftain's death matters far more than a random goblin's
  - fleeing units move away from visible enemies and can rally to Wavering once at a safe distance
  - each check is a roll against bravery; undead are immune
  - the devs say to flank low-morale enemies to scatter them and to kill leaders to throw the enemy into disarray

  Source: [Battle Brothers Dev Blog #20](https://battlebrothersgame.com/?p=883)
- **Shogun: Total War's combat AI weighed** unit type, condition, size, terrain, weather and morale through roughly 220 rules based on Sun Tzu, e.g. "If you outnumber the enemy 10:1, surround them" — [Game Developer, "The Road to War"](https://www.gamedeveloper.com/programming/the-road-to-war-the-ai-of-total-war-part-1-)
- **Pharaoh's terrain and weather mechanics:**
  - rain reduces range and accuracy and creates mud
  - sandstorms cut range, tire troops and deal small constant damage
  - heavy units tire faster and get bogged down in mud
  - fire spreads, burns trees and buildings, and kills soldiers
  - armour wears down as units take damage

  This lets players lure heavy units into mud or wait out archers — [PC Gamer](https://pcgamer.com/total-war-pharaoh-is-making-huge-changes-to-battles-from-dynamic-weather-and-terrain-to-armour-degradation)
- **Commander abilities on a meter:** RoK commanders fire active skills when rage reaches 1,000; two-commander armies fire the primary, then the secondary — [BlueStacks](https://bluestacks.com/blog/game-guides/rise-of-kingdoms/rok-combat-guide-en.html)
- **Bannerlord's banners** give buffs to troops in that formation, and heroes can lead formations — [Tom's Guide](https://www.tomsguide.com/opinion/i-hate-to-say-it-but-bannerlord-hasnt-fulfilled-its-potential-not-even-close)
- **Siege depth in WH3** comes from capture points that fund defences, gates with their own defences, and ladders built before battle — [PC Gamer](https://www.pcgamer.com/total-war-warhammers-unloved-sieges-are-being-reworked-in-the-third-game); [PC Gamer Dec 2026](https://www.pcgamer.com/games/strategy/total-war-warhammers-new-siege-rework-includes-gates-that-fight-back-rats-climbing-walls-and-ghost-units-ignoring-them-entirely/)
- **Ultimate General's reserves:** in large battles the AI keeps reserve lines and holds high ground with artillery while attacking a weak point — [ModDB](https://www.moddb.com/games/ultimate-general-gettysburg/features/game-features-ai)

### Inferences
- **[Opinion]** With only three squads per side, every mechanic must be visible at squad level. Priorities:
  1. **Facing:** each squad has a front, and hits to the side or rear deal more damage and more morale damage.
  2. **Charge impact:** cavalry gets a strong first hit, then a reason to pull out and charge again.
  3. **Counter triangle:** spearmen/infantry beat cavalry from the front, cavalry beats archers, archers wear down slow infantry.
  4. **Morale ladder:** a 3–5 state version of Battle Brothers' system, with fear spreading from routing allies and a general's death.
  5. **Fatigue** after running or long melee.
- **[Opinion]** Ammunition (e.g. 10–15 volleys) creates a timing decision for archers and keeps them from dominating a static fight.
- **[Opinion]** Forests (cover from arrows, slow movement, ambush for unseen units) and rivers (slow crossings that break formation) fit a 40×24 grid cheaply.

### Gaps
- I found no sourced specific numbers for Total War flank multipliers or charge bonus values. Tuning will need playtesting.
- Fog of war inside battles (as in Pharaoh/Troy) was not researched in detail.

## 3. Battle AI that feels as smart as a human

### Takeaway
The best "fair but smart" pattern is Ultimate General's:
- the same information as the player (shared line of sight)
- no stat cheats
- goal-based planning (GOAP or utility AI)
- several named commander personalities

For spatial reasoning, influence maps (threat and proximity layers) are the standard, cheap technique. They fit a 40×24 grid very well. The main failure to avoid is predictability (Bannerlord's critique).

### Cited Findings
- **Ultimate General's AI design:**
  - no stat bonuses for difficulty
  - shares the player's line of sight
  - many adjustable thresholds weight its goals
  - GOAP evaluates strategic locations, charges and fall-backs in real time
  - finds weak spots and extends its lines wider than yours to encircle
  - keeps reserves and holds high ground
  - nine personalities in three tiers; "Cunning" may hold back early and commit reserves later

  Source: [ModDB](https://www.moddb.com/games/ultimate-general-gettysburg/features/game-features-ai)
- **Shogun: Total War** used neural nets for unit AI, a Sun Tzu rule system for combat AI (about 220 rules), and a state machine plus genetic algorithms for distinct daimyo behaviour on the campaign map. Medieval added fixes for bottlenecks at bridges and narrow spaces and grew from three to nine combat AI systems — [Game Developer](https://www.gamedeveloper.com/programming/the-road-to-war-the-ai-of-total-war-part-1-)
- **Influence maps (Game AI Pro 2, ch. 30, "Modular Tactical Influence Maps"):**
  - each agent stamps a precomputed falloff template into a per-faction **proximity** map (where it can move in about 1 s) and a **threat** map (what it can hit; ranged threat forms a ring at firing range)
  - maps are rebuilt every 0.5–2 s
  - **Front line:** multiply enemy threat by ally threat.
  - **Avoid bunching:** subtract 0.5 × ally proximity.
  - **Safe spot:** take the inverse of enemy threat × an "interest" template, then the maximum.
  - **Area attack target:** take the maximum of enemy proximity.
  - flanking is listed as possible, but no formula is given

  Source: [Game AI Pro 2 Ch.30 (PDF)](https://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter30_Modular_Tactical_Influence_Maps.pdf)
- **WH3 AI improvements** included screening against sallies (fast units and flyers intercept cavalry going for ranged units) and better judgement of threatened areas and when to withdraw — [PC Gamer](https://www.pcgamer.com/total-war-warhammers-unloved-sieges-are-being-reworked-in-the-third-game)
- **Known failure (Bannerlord):** the same behaviour every battle, so a single exploit tactic always works — [Tom's Guide](https://www.tomsguide.com/opinion/i-hate-to-say-it-but-bannerlord-hasnt-fulfilled-its-potential-not-even-close)
- **Known failure (WH3 campaign AI):** a single bug in threat assessment, overreacting to one hero, made the whole AI passive. Threat scoring needs sanity caps — [PC Gamer](https://www.pcgamer.com/games/strategy/creative-assembly-is-testing-a-second-round-of-ai-improvements-for-total-war-warhammer-3-we-heard-you-loud-and-clear)
- **Focus fire is rewarded mechanically in RoK:** counterattacks are unlimited but each army makes only one normal attack per turn, so the game advises focusing fire to reduce incoming damage — [BlueStacks](https://bluestacks.com/blog/game-guides/rise-of-kingdoms/rok-combat-guide-en.html)

### Inferences
- **[Opinion] Recommended architecture for Ascension**, with three squads per side and a small grid:
  1. **Influence maps** on the 40×24 grid: threat, proximity and terrain value (high ground, forest, walls). Cost is trivial at 960 cells.
  2. **A utility-scored "battle plan" layer**, re-evaluated every 1–2 s. Candidate plans: Hold high ground, Advance, Flank left/right, Screen archers, Focus the weakest squad, Kite (archers retreat while firing), Commit reserve, Fighting withdrawal.
  3. **Squad behaviours** that carry out the chosen plan.
  4. **Personality weights** from each lord's lore (cautious, reckless, cunning), so different lords fight differently. This also ties into the user's "AI acts like its lore" goal.
  5. **Noise and memory:** some randomness in close-scoring plans, plus a memory of what the player did last battle (e.g. "the player flanks with cavalry, so keep spears on the flank"). This counters Bannerlord-style predictability.
- **[Opinion]** Keep it fair: the AI uses the same line of sight. Difficulty changes reaction time, re-plan frequency, how well it reads the influence maps, and its willingness to use advanced plans. It never changes stats. This follows Ultimate General's stated design.
- **[Opinion]** Retreat logic: withdraw a squad when expected losses exceed its value, or when morale is below a threshold and no ally is nearby. Then try to rally it behind the high ground.

### Gaps
- No primary source found on Bannerlord's or AoE IV's internal battle AI architecture.
- No primary source found on modern Total War (WH3/Pharaoh) battle AI internals. Game Developer parts 2 and 3 exist ([part 3](https://www.gamedeveloper.com/design/revolutionary-warfare-the-ai-of-total-war-part-3-)) but were not fetched.

## 4. Pathfinding and movement in battle

### Takeaway
For a 40×24 grid with three squads per side, use:
- a flow field (Dijkstra from each target) or A* per squad toward its goal
- formation slots that move as a rigid or semi-rigid block, with soldiers steering toward their own slot
- local separation or avoidance so soldiers don't clump

ORCA/RVO2 is the reference algorithm for collision avoidance, but simple separation steering is probably enough at this scale.

### Cited Findings
- **Flow fields:**
  - each cell stores a direction toward the cheapest route
  - built with a Dijkstra flood fill from the goal, then each cell points at its lowest-cost neighbour
  - agents read the field with bilinear interpolation and steer
  - best for many agents sharing one destination

  Source: [HowToRTS, Basic Flow Fields](https://howtorts.github.io/2014/01/04/basic-flow-fields.html)
- **Supreme Commander 2** added line-of-sight tests to the destination near the goal (to fix grid-shaped paths) and flow field tiling to save memory and generation time. Credited to Elijah Emerson's chapter in *Game AI Pro* — [HowToRTS](https://howtorts.github.io/2014/01/04/basic-flow-fields.html)
- **A flow field is the gradient of a distance field.** A*'s `came_from`/`cost_so_far` outputs give both — [Red Blob Games](https://www.redblobgames.com/blog/2024-04-27-flow-field-pathfinding/)
- **Basic flow fields** handle diagonals poorly (they can cut between two blocked cells) and have no collision avoidance built in — [HowToRTS](https://howtorts.github.io/2014/01/04/basic-flow-fields.html)
- **RVO2/ORCA:** an open-source library (Apache 2.0) for real-time 2D multi-agent navigation. Each agent independently computes a collision-free velocity, with "no oscillatory behaviors." It was used in Warhammer 40,000: Space Marine (2011) — [UNC GAMMA RVO2](https://gamma.cs.unc.edu/RVO2/)
- **Bottlenecks are a known problem:** Medieval: Total War improved unit AI specifically to prevent bottlenecks on bridges and in tight spaces — [Game Developer](https://www.gamedeveloper.com/programming/the-road-to-war-the-ai-of-total-war-part-1-)

### Inferences
- **[Opinion]** On a 960-cell grid, a full Dijkstra flow field per target costs very little. Compute one per active squad goal, add movement costs for terrain (forest, river, wall), and ban diagonal moves that cut corners.
- **[Opinion]** Gates and breaches are where blocks get stuck. Have the squad "reform as a column" through cells with low capacity, then fan back into its block shape on the far side. Give a gate cell a soldiers-per-second limit.
- **[Opinion]** Avoid clumping by giving each soldier a fixed slot offset in the squad's block (rotated to the squad's facing), plus a short-range separation force. Full ORCA is only needed if hundreds of individually pathing soldiers are added later.

### Gaps
- I did not fetch Emerson's original Game AI Pro chapter, only secondary write-ups.
- No source found on Total War's modern formation-movement internals.

## 5. Mobile and touch battle controls

### Takeaway
Pinch, pan and tap-and-hold work well on touch (Medieval II mobile). Drawing formations by dragging on a small phone is the known pain point. Session length data by genre was not found.

### Cited Findings
- **Medieval II mobile:** responsive pinch and pan for the camera and tap-and-hold for interactions work; formation setting is awkward on iPhone because fingers cover the screen; the game is better on iPad — [TouchArcade](https://toucharcade.com/2022/04/12/medieval-2-total-war-mobile-review-iphone-ipad-pro-android-kingdoms-expansion-multiplayer-controls-icloud-sync/)
- **Slow-motion on orders can feel cumbersome** to fast players (Bannerlord critique). Make it optional — [Tom's Guide](https://www.tomsguide.com/opinion/i-hate-to-say-it-but-bannerlord-hasnt-fulfilled-its-potential-not-even-close)
- **Statista survey on session length:** about 46% of Chinese respondents and 39% of Brazilian respondents report smartphone sessions over an hour. There is no genre breakdown — [Statista](https://www.statista.com/chart/amp/31342/average-smartphone-gaming-session-times)

### Inferences
- **[Opinion] Control scheme for Ascension:**
  - **Large unit cards** at the bottom of the screen (three squads fit easily).
  - **Select and order:** tap a card or squad to select, tap a cell to move, tap an enemy to attack.
  - **Facing:** drag from a squad to set its move destination and facing (an arrow preview with a large touch target). This avoids drag-to-draw formations, the known iPhone pain point.
  - **Commands:** a long press opens a radial menu (Hold, Charge, Withdraw, Fire at will / Hold fire).
  - **Global stances:** keep "All engage / All hold" and add an "Auto" toggle per squad, so players can let the AI run one squad.
- **[Opinion]** Add a pause or "tactical pause" in single-player, and a 0.5×/1×/2× speed control. Avoid forced slow-motion.
- **[Opinion]** Target battle length is about 2–4 minutes, assuming quick sessions; this is not data. Pharaoh's choice of slower battles suits PC, not phones.

### Gaps
- No reliable data found on session length for mobile strategy games specifically. The [Flurry](https://www.pocketgamer.biz/flurry-analytics-session-report-2017/) and [GameAnalytics](https://www.pocketgamer.biz/five-key-takeaways-gameanalytics-h1-2019-mobile-benchmark-report/) reports exist but were not read.
- Total Battle, Rise of Kingdoms and Polytopia controls were not researched.

## 6. Presentation and feel ("juice")

### Takeaway
Little sourced material was gathered here. Recommendations are mostly design opinion, informed by the readable morale states in Battle Brothers and the visible weather and fire effects in Pharaoh.

### Cited Findings
- **Battle Brothers shows morale as named states** (Confident/Steady/Wavering/Breaking/Fleeing) with icons — [Dev Blog #20](https://battlebrothersgame.com/?p=883); [ModDB morale effects image](https://www.moddb.com/games/battle-brothers/images/morale-effects-in-battle-brothers)
- **Pharaoh makes the battlefield itself change visibly** (mud, sandstorms, spreading fire), which creates dramatic moments — [PC Gamer](https://pcgamer.com/total-war-pharaoh-is-making-huge-changes-to-battles-from-dynamic-weather-and-terrain-to-armour-degradation)

### Inferences
- **[Opinion]** Juice checklist for a 2D canvas game:
  - **Hit feedback:** hit flashes, small screen shake on a charge impact, floating "−12" casualty numbers per squad.
  - **Status on the squad:** a morale icon or state word above each squad, arrows showing flank hits ("FLANKED!" "REAR!").
  - **Big moments:** a short slow-motion and zoom on a rout or the general's death, horn and drum sounds on charge and rout.
  - **After the battle:** a summary showing kills and losses per squad, the decisive moment ("Cavalry rear charge broke the Archers at 1:42"), and an MVP squad.
  - **Small screens:** use colour plus shape (not colour alone) to tell sides apart.

### Gaps
- No sourced studies on the effect of juice in strategy games. "Juice It or Lose It" (Jonasson & Purho, 2012) is a known talk but was not fetched here.

---

## Prioritized improvements for Ascension (all **[Opinion]**, informed by the findings above)

| # | Improvement | Effort | Why |
|---|---|---|---|
| 1 | **Facing plus flank and rear bonuses** (damage and extra morale damage) | M | The core of tactical depth; makes cavalry and positioning matter. Sun Tzu-style surround logic was core to Total War's first AI. |
| 2 | **Morale ladder (Steady → Wavering → Breaking → Routing) with fear spreading** (an ally routing or dying nearby, the general's death) **and rallying** | M | Proven in Battle Brothers; creates dramatic collapses and comebacks. |
| 3 | **Clear counter triangle**, shown on unit cards (infantry > cavalry from the front, cavalry > archers, archers > infantry at range) | S | Readability; the player always knows a good move. |
| 4 | **Influence-map plus utility battle AI** (plans: hold, flank, screen, focus, kite, reserve, withdraw) | L | Answers "as smart as players"; cheap on a 960-cell grid (Game AI Pro 2 ch. 30). |
| 5 | **AI personality from lord lore**, plus memory of the player's last tactics and randomness in close choices | M | Avoids Bannerlord's "same every time" critique; ties into the user's lore goals (Ultimate General's nine commanders as precedent). |
| 6 | **Fair AI**: same line of sight, difficulty from reaction time and plan quality, no stat bonuses | S | Ultimate General's stated design; players trust it. |
| 7 | **Charge momentum** (a strong first hit, then cavalry pulls back and charges again) | S | Makes cavalry feel distinct; creates timing decisions. |
| 8 | **Flow-field pathing per squad goal, soldier slots in the block, and gate/breach "column mode"** | M | Fixes clumping and gate jams, the classic bottleneck problem Medieval: TW had to fix. |
| 9 | **Siege upgrades**: pre-built rams or ladders chosen in the setup timer, gates that shoot back, capture points (e.g. the gatehouse or town square) that decide the siege | M–L | WH3's 2025–2026 direction; sieges are the genre's most criticised mode. |
| 10 | **Touch controls**: drag-to-move with a facing arrow, a radial order menu, large unit cards, an "Auto" toggle per squad, pause and speed controls | M | Avoids the iPhone formation pain point found in the Medieval II review. |
| 11 | **Archer ammunition and fatigue** (running or long melee lowers attack; heavy troops tire faster) | S | Timing decisions; Pharaoh's weight-and-terrain interplay. |
| 12 | **Terrain types**: forest (cover, slow, hidden), river or ford (slow, breaks formation), plus the existing high ground | M | Map variety at low cost; Pharaoh's terrain-as-tactic idea. |
| 13 | **General or lord ability on a meter** (e.g. Rally, Inspire, Shield Wall), one per lord tied to their lore | S–M | RoK and Bannerlord show commander buffs are popular; good for lore. |
| 14 | **Juice pass**: hit flashes, floating numbers, FLANKED and ROUTED callouts, slow-motion on a rout, horn sounds, an after-battle summary with the decisive moment | M | Readability and drama on small screens. |
| 15 | **Auto-resolve using the same simulation** (run the AI against the AI quickly) so results match what manual play would give | M | Keeps auto-resolve trustworthy; players shouldn't feel forced to fight manually. |
