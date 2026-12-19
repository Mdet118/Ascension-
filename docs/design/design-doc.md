# Ascension world map redesign

Dec 17, 2026 · @Matthew Detzel

## Product direction (owner, 2026-12-19)

The end goal is a mobile release on Google Play and the iPhone App Store. A one-month development trial runs from Dec 19, 2026 to Jan 19, 2027, then the owner reviews how the game plays.

- **Better than the genre first.** Build what future players will like; quality comes before monetization. Distinct AI rulers and lords with personalities, varied wars and emergent stories matter more than map size (Bannerlord’s critics complain about samey lords and repetitive AI, not a small map).
- **First hour and first day must hook players.** Mobile benchmarks: median day-1 return about 22%, day-7 3.4–3.9%, day-30 under 1%; median session 5–6 minutes; 46% of players quit a game that loads too slowly. Needed: fast loading, a guided start that teaches by doing, an early win, a steady stream of goals, things happening while away (offline progress, arrival and attack notifications), a reason to return tomorrow, time skip for marches.
- **Revenue later.** The realistic model is The Battle of Polytopia’s (six staff, 25M mobile downloads, free with no ads, paid tribes and merch), not the big 4X games that need 18–24 months of paid ads. No pay-to-win. Store fees (Apple $99 a year, Google $25 once) need the owner’s OK.
- **Release blockers (Stage 8):** sound and music, tutorial, time skip and offline progress, reliable saves, 30 fps on mid-range phones, real-phone play-tests by people, a Capacitor app build with game files bundled and some native features (Apple rejects apps that are just a website), privacy policy, age rating, store art. Android test release first.
- **Bannerlord-scale world and multiplayer:** doable in stages if scale means many living lords. Step 0 multiplayer-ready core (sim in a Web Worker, deterministic maths, replay checks); Step 1 a 384x384 map, 6 kingdoms, about 90 settlements, 150–250 lord parties; Step 2 512x512, 8–10 kingdoms; Step 3 opt-in friends/private multiplayer. Public multiplayer is deferred. Full research: `docs/redesign/research/` in the repo.
- **Order for the month (owner decided):** focus on the game itself. Finish map completion (7z); then individual lords (named lords with personalities, each its own party, kingdoms muster temporary armies from them); then the multiplayer-ready core where it helps. Deferred until later: first-hour fun work (it would change as the game develops) and mobile release readiness.

## Clans, empires and the reunification (owner, 2026-12-19)

The game is built around clans inside empires. You pick a clan, then an empire; you start with one city inside a broken empire and win back its lost villages and cities alongside AI clans of the same empire. Once the empire is whole, its clans govern it by council vote: war, raids, peace and deals. Numbers and names below are a first draft for the owner to change (marked proposed).

**Decided by the owner**

- Clans belong to empires. At the start you pick a lord (any of the 192 lords); the lord’s clan (own banner and attributes) and empire come with it. Every lord, clan and empire is pickable. In multiplayer, several people pick lords in the same world, the rest are AI, and the AI takes over a player who goes inactive. Scale confirmed: 8 empires, 6 clans each, 4 lords per clan, 8 free clans, about 150 settlements, 512 × 512 map (first build 6 empires on 384). Full lore: the Ascension lore doc (https://claude.ai/artifact/CbZzSvdwZaF52uk4AFECNE); it replaces the draft tables below.
- Empires sit in different zones of the map, roughly the size and scope of Bannerlord’s kingdoms.
- The opening is about reuniting your empire: you start with one city, several AI clans of the same empire are around you, and together you recapture the lost villages and cities.
- Once the empire is reunited, its clans vote on what it does. You have a share of the votes and can push for wars on other empires, raids, peace and deals.
- Each clan and empire gets its own character and backstory.

**How it plays (proposed)**

1. **The Long Winter (shared backstory).** Three winters of failed harvests and plague broke every empire. Rulers died, lords turned on each other, towns declared themselves free and bandits took the roads. The game starts the first spring after.
2. **Who holds the lost places.** Breakaway lords (beaten in battle, or talked back with gold or influence), bandit warbands, and now and then a garrison a neighbouring empire grabbed while you were weak.
3. **Reunify alongside your fellow clans.** Every clan of your empire is recapturing at the same time; whoever takes a place keeps it. Friends in war, rivals for land: the size of your share decides your votes later.
4. **The other empires reunify too.** It is a race: an empire that is whole first is strong and hungry, so you cannot dawdle.
5. **Reunited.** When your empire’s clans hold all of its original towns and castles (proposed: 80%), the council forms and elects a ruler. The player can win the crown.
6. **The council.** Votes per clan come from power: settlements held, troops and renown. About once an in-game week a clan (you included, paying influence) proposes a decision: war on an empire, a raid, peace, a trade deal, tribute, who receives a captured town, a policy. Every clan votes by its character and its feelings toward you. Losing clans grumble; badly treated clans can leave the empire.
7. **Individual lords.** Each clan has named lords who lead their own parties on the map; the council musters armies from them (Bannerlord model, already the next build step).

**Empires (proposed: 6 zones, matching the 384 map step)**

| Empire | Zone | Character | Fighting style | Banner |
| --- | --- | --- | --- | --- |
| The Old Crown of Aldmere | Green heartland, centre | Proud, lawful, oldest realm; its fall started the chaos | Knights and spearmen, stone keeps | Gold crown on deep blue |
| Vellmark | Snowy north and mountains | Hard oath-bound folk, longhouses, feuds | Axe infantry, shieldwalls | White wolf on grey |
| The Thornwood Pact | Deep forests, east | Free woods-folk who elect their chiefs | Archers and rangers, ambushes | Green thorn ring on brown |
| Saltreach | Coasts and isles, west | Merchant councils, harbours, sea trade | Marines and crossbows, rich in gold | Silver ship on teal |
| The Kharaz Dominion | Dry plains and badlands, south | Caravan cities, horse lords, sun temples | Horse archers and light cavalry | Red sun on sand |
| Emberfell | Volcanic highlands | Forge-towns ruled by iron masters | Heavy infantry, best iron and armour | Black anvil on ember red |

Each empire has 4 AI clans (proposed), each with a ruler style from the existing AI (aggressive, defensive, expansionist, economic) and a personality, for example in Aldmere: House Merrow (old nobility, honourable, defensive), the Greyhalls (ambitious, want the crown), Clan Odric (border hard-men, aggressive), House Fenn (merchant lords, economic).

**Player clans to choose from (proposed: 6)**

| Clan | Banner | Attribute (numbers are guesses to tune) | Backstory hook |
| --- | --- | --- | --- |
| House Varn | Red wolf on black | Warriors: infantry +10% attack | Lost their hall in the Long Winter; want it back with interest |
| Clan Ashford | Gold scales on green | Traders: +15% gold from trade and caravans | Kept the roads open when no one else would; everyone owes them |
| House Corvane | Silver raven on night blue | Spymasters: see farther, scouts move faster | Knew the empire would fall before it did |
| Clan Tallow | Hammer and tower on ochre | Builders: construction 20% faster, walls stronger | Built half the old capital’s walls |
| House Riven | White horse on red | Riders: cavalry and army marches 10% faster | Steppe-born, married into the empire two generations ago |
| Clan Morrow | Oak tree on cream | Stewards: +10% food, morale recovers faster | Fed the starving in the Long Winter; the people remember |

**Open questions for the owner**

- Six empires and six player clans: right number?
- Humans only, or other peoples too (the map already has monsters)?
- Can the player become ruler of the empire, and later break away to found a new one?
- What happens to the player’s empire if another empire reunites first and attacks?

**Answered by the owner (2026-12-19):** 8 empires (not 6), every lord pickable, all peoples human with monsters in the wild, and the proposals approved: the player can win the crown of a reunited empire; a lord who is not clan head starts with a party, one place and a say, and can rise to head or break away to found a new clan. The reunification race and the council as described above are approved.

## Lord AI: lords who act and talk like their lore (owner, 2026-12-19)

Every lord is driven by the lore written about them: their personality, goals, friends and grudges decide what they do, and their voice decides what they say. The same AI runs every lord nobody plays, and takes over a multiplayer player who goes inactive. Built from data and written text only: no paid services, works offline on a phone.

**Personality.** Each lord has seven scores from 1 to 5, written in the lore doc: Honour (keeps their word, follows the law), Boldness (takes risks), Greed (wants gold and loot), Loyalty (to clan, empire and liege), Mercy (spares prisoners and villages), Ambition (wants power and titles), Cunning (plans, schemes, deceives). Bannerlord uses five such traits and Crusader Kings uses similar weights to steer its AI.

**Opinions and memory.** Every lord holds an opinion of every other lord and of each player, from −100 to 100. Events change it: fought beside me, saved my army, broke a promise, raided my village, took a place I wanted, sent a gift, voted with me. Personality scales each change (a vengeful, low-mercy lord remembers harm longer; an honourable one hates broken promises most). Opinions fade slowly toward the lord’s written bonds and grudges, which never fade.

**Goals.** Each lord has one to three goals taken from their lore (for example Ulric Varn: retake Varnholt and kill Corbin Blackfeather; Prince Karim Idrani: find the Sultan’s poisoner and take the throne). Goals add weight to the actions that serve them.

**Deciding what to do (utility AI).** Every 1–2 game hours, staggered so only a few lords think at once, each AI lord scores its options: march, attack, defend, besiege, raid, answer or call a muster, rest, trade, send an envoy, propose or vote in the council, offer or break an alliance, defect. Score = how much the option helps × personality weights + goal bonus + opinion of the people involved + risk judged by Boldness. The best option wins, with a small random factor so lords are not predictable. Clans decide daily, the council weekly.

**Council voting.** A lord votes by personality (bold lords favour war, merciful ones peace, greedy ones raids), clan interest, goals, and opinion of whoever proposed it. Players can win votes by building opinion, trading favours and gifts.

**Loyalty and betrayal.** A lord with low Loyalty, high Ambition and a poor opinion of their ruler or clan head may plot, refuse musters, change sides, or break away to a free clan. Ambitious heirs may challenge their head. Loyal lords warn their head of plots they hear about.

**How lords talk.** Lines are chosen from written text, never generated at runtime:

- Situation lines: greeting, bargaining, threat, refusal, thanks, victory, defeat, surrender, council speech, gossip, battle shouts.
- Each line has versions by tone (formal, blunt, warm, cold, mocking, zealous), and a lord’s tone comes from their personality and current opinion of whoever they are speaking to.
- Every lord also has personal lines written in the lore doc (their “Says”), used first when they fit.
- Gossip spreads the lore’s mysteries: who poisoned the Sultan, what happened to the Mire Mother, whether Ragnvald Hrafn lives.

**Story threads.** The mysteries become quest chains that AI lords pursue too: Varn’s war on the Ravenhost, the Kharaz poisoner, the lost Mire Mother, the missing High Jarl, the Hollow Brothers’ cult, the Pyreth claim to the Ember crown.

**Caution.** The “Nemesis” system from Shadow of Mordor is protected by a patent. We build our own simpler opinion-and-memory system and do not copy its mechanics.

**Build order (proposed):** 1) lords as data from the lore doc, each with a party on the map; 2) personality, goals and utility decisions; 3) opinions and memory; 4) council voting and loyalty; 5) dialogue lines and gossip; 6) story threads.

## Battles and AI as good as the best in the genre (owner, 2026-12-19)

The owner wants battles as good as or better than the competition, and AI that feels as smart as the people playing: in decisions, fighting and pathing. Research notes: `docs/redesign/research/notes-battle_design.md` in the repo.

**What the research found.** Bannerlord’s battles are its most praised feature, but its AI “almost always behaves the same way”, so one tactic wins every time. Total War’s sieges are the genre’s most criticised battle type; its newest rework (announced 15 Dec 2026) builds ladders and siege gear before battle and gives gates their own defences. Ultimate General is the best-documented example of AI that is smart without cheating: no stat bonuses, it sees only what the player sees, it plans by goals, keeps reserves, stretches its line to surround you, and has nine commander personalities. Battle Brothers’ morale ladder (Confident to Fleeing, with rallying) is a good model. On phones, pinch, pan and tap-and-hold work; dragging out formations is awkward.

**AI rules.**

- **No cheating.** The AI sees only what a player in its place could see, gets no stat bonuses, and gets harder by playing smarter, not by getting bigger numbers.
- **Battle AI plans by goals.** It reads the field with influence maps (threat and strength per cell, cheap on a 40 × 24 field) and picks a plan: hold, flank, screen, focus fire, kite with archers, commit the reserve, withdraw. It re-plans when the battle changes.
- **Personality from the lore.** A bold lord commits early and charges, a cautious one holds and counters, a cunning one feints and flanks, a merciless one chases the rout. Lords remember the player’s last tactics and adapt, with some randomness so no single trick always works.
- **Strategy AI at the same level.** On the map, lords use the utility AI described in Lord AI, threat-aware routes (avoid strong enemies, use roads, set ambushes in forests and passes), scouting, and musters that gather before striking.
- **Measured, not guessed.** Automated AI-vs-AI tournaments and battle simulations in the test suite check that the AI wins fair fights about half the time, uses flanks and reserves, and does not do anything foolish (walking into walls, splitting forces, chasing into traps).

**Battle improvements, in priority order** (effort S/M/L; numbers are to be tuned in play-tests)

| # | Improvement | Effort | Why |
| --- | --- | --- | --- |
| 1 | Facing, with flank and rear attack bonuses | M | The heart of tactical play in every top battle game |
| 2 | Morale ladder (steady, wavering, shaken, routing) with fear spreading between squads and rallying when safe | M | Battles turn on breaking points, not only on hit points |
| 3 | A clear counter triangle (spears beat horse, horse beat archers, archers beat slow foot) shown on unit cards | S | Readable choices on a small screen |
| 4 | Goal-planning battle AI on influence maps (rules above) | L | AI as smart as a player |
| 5 | Lord personality and memory in battle | M | Every enemy lord fights differently |
| 6 | Fair AI: same sight, no bonuses | S | Players trust what they see |
| 7 | Cavalry charge impact, then pull back and charge again | S | The most dramatic moment in medieval battles |
| 8 | Flow-field pathing with steering, soldier slots in each block, columns through gates and breaches | M | Smooth, believable movement without clumping |
| 9 | Sieges: rams and ladders chosen in setup, gates and towers that shoot back, capture points | M–L | Fixes the genre’s most criticised battle type |
| 10 | Touch controls: drag to move with a facing arrow, a radial order menu, Auto per squad, pause and speed | M | Command on a phone without fighting the controls |
| 11 | Ammunition for archers, fatigue for heavy troops | S | Pacing and choices over a battle |
| 12 | Forests (cover, slow, ambush) and rivers or fords (choke points) in battle | M | Terrain from the world map matters in the fight |
| 13 | A lord ability on a meter (rally, charge, shield wall, volley) | M | Your lord matters in the fight |
| 14 | Feel: hit feedback, sound, morale bars, slow-motion on a rout, an after-battle summary | M | Battles feel dramatic and readable |
| 15 | Auto-resolve runs the same battle simulation | M | Skipped battles give the same results as fought ones |

Battles should last about 2–4 minutes on a phone (opinion; no data found).

## Goals

The world map should feel like Bannerlord’s: a huge, hand-shaped land you cross slowly, full of places and traffic that make it feel alive. Today it is a small, symmetrical tile grid with dot icons.

- A land about 20 times the area of today’s, with real elevation, rivers, mountain ranges, forests, desert and snow, drawn into the terrain with no grid.
- Armies that answer at once and move freely, at speeds set by the terrain they are standing on.
- Every object on the map has its own icon: towns look like towns, mines look like mines, bandits are small armies.
- Territory comes from the places you hold, and shows on the map when you capture a place.
- A living map: neutral caravans, hunting bandits, roaming monsters, ruins to explore, and loot for winning fights.
- The field view and the world view are drawn from the same map, so they line up.

## The world

The new world has about 20 times the area of today’s 48 by 48 map, roughly 215 by 215 cells (about 46,000), drawn as one continuous landscape.

- **Elevation:** a height map under everything. Mountains join into ranges and passes, hills roll, and rivers run downhill to the sea.
- **Biomes:** plains, forest, desert, snow, mountain, rivers, coast. Biomes blend at their edges and follow height and distance from water.
- **Hand-drawn, asymmetric:** the layout is designed by hand with generated detail, not mirrored or evenly spaced. Large features come from a fixed design; small detail comes from a seed.
- **No grid:** terrain is painted in. Forests are drawn trees, mountains have shaded faces, rivers wind. A faint overlay can appear only in planning modes.
- **Cities where cities belong:** river crossings, coast and harbors, mountain passes, fertile plains, and meeting points of trade routes.
- **One map, two views:** the field view and world view read from the same terrain data so they always match.

## Places

Every place has its own icon and can be captured, except trade hubs. Independent towns start neutral and can be taken by you or the AI.

| Place | Walls | Captured? | What it gives |
| --- | --- | --- | --- |
| City | Strong | Yes | Large territory, recruits, big income |
| Castle | Strong | Yes | Holds passes and rivers, garrison |
| Town | Basic | Yes | Territory, recruits, trade |
| Village | None | Yes | Territory and one resource, like a resource site |
| Resource site (farm, sawmill, quarry, iron mine, gold mine) | None | Yes | Food, wood, stone, iron or gold |
| Harbor | Basic | Yes | Territory, coastal trade, ship routes |
| Trade hub | None | No | Neutral market; spawns caravans |
| Ruins | None | Explored, not held | Resources found by scouts, for you or the AI |
| Monster den | None | Cleared | Guarded loot; sends out small monster packs until cleared |

Villages and resource sites are one kind of capturable place. Capturing a place gives its territory and its resource output, not soldiers.

## City building

The city is one open square you grow into. It has no grid, and building rules are decided below.

- **No grid:** buildings sit anywhere, have a footprint, and can be rotated. Walls are lines you draw and can curve. A hidden navigation layer underneath keeps walls, gates, ramps, pathing and battles working.
- **Layout:** about 70 percent of the area in the middle is buildable. The outer 30 percent is a ring you cannot build on. Raiders form up there, and armies have room to maneuver.
- **Defense stance:** your army holds behind the walls by default and sorties only when you order it.
- **Roads:** they form themselves where citizens walk. A path starts as dirt and becomes cobble as the city grows. Roads look good and guide citizens, and do not change troop speed.
- **Citizens:** a crowd, not named individuals. Population grows with housing only.
- **Tiers:** buildings have five tiers, each looking clearly different. The Town Keep sets the tier cap for every other building. The top two tiers need research.
- **Resources:** food, wood, stone, gold and iron. Iron is needed for weapons and armor, so stronger troops cost iron to train and a big army needs real mines behind it.
- **Walls:** five tiers, from wooden palisade to thick stone. In a city battle, archers start on the walls and other troops start on the ground. You can move groups during the deploy countdown.
- **Scale:** the full upgrade climb is tuned to about one month. Early upgrades are cheap and late ones are very expensive, so one city cannot pay for them alone and you must hold villages and mines. Warehouses are their own upgrade path. Storage gates the biggest upgrades.
- **Classes:** guards, archers and cavalry. Mages, the Mage Tower and mana are removed. A siege workshop (rams and catapults from wood and iron) comes later.

## Morale, healing and the HUD

- **Morale:** one number. Taxes lower it, hunger lowers it, and battles move it. A win raises it and a loss lowers it, both fading over eight real hours. Morale changes how much your people produce, with a floor so nobody stops working entirely.
- **Casualties and healing:** about half of the fallen die and half are wounded. There is no wounded list. An army’s health bar refills while it sits in a place, very slowly anywhere and faster with a healing tent. The tent’s level sets the rate.
- **HUD cleanup:** remove old controls and menu items that no longer matter, including everything tied to mages and mana. It is done together with the rest of the work, not on its own.
- **Time:** the research and build times are stretched so that fully upgrading everything takes about a month.

## Research

Research has four branches of four techs. Every tech has five levels, matching the five building tiers, and a month of play cannot finish all of it, so you choose a direction. This follows the pattern in other long-session kingdom games, which split research into economy and military branches that players cannot finish for months, so priority is the real decision ([Rise of Kingdoms research guide](https://www.allclash.com/rise-of-kingdoms-academy-research-guide-best-path/)). Tech-tree design advice agrees that paths should commit a player to a strategy, not make every choice equal ([tech tree design](https://bugnet.io/blog/how-to-design-a-tech-tree-thats-meaningful)). The Academy is where you research.

| Branch | Tech | What each level adds |
| --- | --- | --- |
| Economy | Agriculture | More food from farms |
| Economy | Forestry | More wood from sawmills |
| Economy | Masonry | More stone from quarries |
| Economy | Mining | More iron and gold from mines |
| Military | Weaponry | Troop damage. Level 4 and 5 unlock the top weapon tiers |
| Military | Reinforced Armor | Troop armor. Level 4 and 5 unlock the top armor tiers |
| Military | Drill | Faster troop training, and a larger army size |
| Military | Field Medicine | Faster healing of army health in a tent or town |
| Defense | Fortification | Stronger walls and gates. Level 4 and 5 unlock wall tiers 4 and 5 |
| Defense | Archery Craft | Archer damage and range, and more archers fit on a wall |
| Defense | Siegecraft | Unlocks and improves the siege workshop, rams and catapults |
| Defense | Watchcraft | Longer sight on the map, and earlier warning of raids |
| Governance | Commerce | More caravan and trade income |
| Governance | Civics | Higher base morale and slower morale loss from high taxes |
| Governance | Engineering | Faster construction. Level 4 and 5 unlock building tiers 4 and 5 |
| Governance | Logistics | Faster army march speed, especially over rough terrain, and a bigger warehouse |

The top two building tiers and the top two wall tiers each need level 4 or 5 of the matching tech. This is how research gates the biggest upgrades.

**Pacing.** Level times and costs rise steeply, like the building upgrades, so early levels are cheap and quick and level 5 is a major commitment. The Academy gives more research at once as it upgrades.

| Level | Research time | Cost compared with level 1 |
| --- | --- | --- |
| 1 | 1 hour | 1 times |
| 2 | 4 hours | 4 times |
| 3 | 12 hours | 15 times |
| 4 | 30 hours | 60 times |
| 5 | 72 hours | 250 times |

Fully researching one tech takes about 119 hours, nearly 5 days. The full tree of 16 techs is about 80 days of research. With one research slot at Academy tier 1, two slots at tier 3 and three slots at tier 5, a focused player finishes around three quarters of the tree in a month. These numbers are a first guess to be tuned in play. Research times use real time, like the rest of the clock.

## Economy

The economy runs on five resources and shows big numbers.

- **Big numbers:** rates are shown per hour of real time, such as 1,200 food an hour, and top upgrades cost hundreds of thousands. Early costs stay small so the climb feels huge.
- **Upkeep:** soldiers cost food and gold every hour, so a large army drains you. Iron is spent only to train. Troops you cannot pay first become unhappy, and after a few days they start to desert.
- **Income:** captured villages, resource sites and mines pay straight into your stockpile, with no caravan between. Losing a place cuts income the moment it falls.
- **Trade hubs:** you can swap resources at neutral hubs, with a cut taken each way, so a round trip loses about 20 percent and there is no money loop. Prices follow the region: wood is cheap near forests and costly in the desert. Repeatedly dumping one resource worsens its price, and it recovers slowly.
- **Morale** changes production, as described above.

## Armies and commanders

- **Number of armies:** it grows with what you hold: one army to start, plus one for each city or castle, up to a cap of 8. The cap is a single number we can raise later. Each army has 3 to 6 groups, and its size grows with the commander’s level. Eight full armies is nearly 5,000 soldiers.
- **Commanders:** every army needs a commander. You recruit them at the Tavern.
- **Tavern offers:** every 2 real hours, a new set of commanders arrives and the old set leaves. The Tavern’s tier sets how many candidates appear, three at the first tier and up to five at the top, and improves the odds of rare ones. Hiring costs gold and scales with rarity.
- **Rarity** sets how many skills a commander has, and how strong they are. Every commander has 30 levels to start.

| Rarity | Chance per offer | Skills | Hire cost (gold) |
| --- | --- | --- | --- |
| Common | 60% | 1 | 500 |
| Uncommon | 25% | 1 plus a minor one | 2,000 |
| Rare | 10% | 2 | 10,000 |
| Epic | 4% | 2 strong plus 1 minor | 50,000 |
| Legendary | 1% | 3, one of them unique | 250,000 |

**Leveling.** Commanders gain experience, not levels from wins. Levels come fast at first and slow sharply later, so reaching level 30 takes a very long time. Experience comes from fights (more for bigger and harder ones), clearing monster dens and exploring ruins. Each level needs about 30 percent more experience than the one before it, starting at 100 for level 2, so the step from level 10 to 11 needs about 1,060 and the last step, from 29 to 30, needs roughly 155,000. The top level is 30 for now and can be raised later. Skill bonuses grow with level up to a cap, so a Legendary at level 30 is far stronger than a Common at level 30.

**What a level gives the army.** A commander’s level raises the whole army’s attributes, separate from his skills. Each level adds a small amount to army size (how many soldiers it can hold), troop damage, troop armor, morale and march speed, so a level 30 commander leads a much larger and tougher army than a level 1. First guess: army size grows toward 600 soldiers at level 30 (today’s level 10 limit), and damage, armor and morale each gain about 1 percent per level, up to 30 percent.

Skills add a bonus that grows with the commander’s level, with a cap. The skills are: Guard Master (guard damage), Bowmaster (archer damage and range), Horse Lord (cavalry damage and charge), Shieldwall Captain (armor in shield wall), Siege Engineer (siege and wall damage), Pathfinder (march speed, less rough-terrain slowdown), Quartermaster (lower upkeep), Field Surgeon (faster healing), Inspiring (morale and a stronger Rally), Plunderer (more loot from fights) and Scout (longer sight).

**First batch of commanders**

| Name | Rarity | Skills |
| --- | --- | --- |
| Aldric Vane | Common | Guard Master |
| Brenna Ashford | Common | Bowmaster |
| Corin Hale | Common | Pathfinder |
| Dorrik Stone | Common | Quartermaster |
| Edda Marsh | Common | Field Surgeon |
| Fenn Tarrow | Common | Scout |
| Garrick Holt | Uncommon | Guard Master, minor Shieldwall Captain |
| Hilde Rooke | Uncommon | Bowmaster, minor Scout |
| Ivo Kestrel | Uncommon | Horse Lord, minor Pathfinder |
| Jorun Skald | Uncommon | Inspiring, minor Quartermaster |
| Kessa Wren | Uncommon | Plunderer, minor Pathfinder |
| Lothar Brandt | Rare | Siege Engineer, Guard Master |
| Mira Dunmore | Rare | Horse Lord, Plunderer |
| Nils Ravensgate | Rare | Bowmaster, Shieldwall Captain |
| Orsa Thorne | Rare | Inspiring, Field Surgeon |
| Piers Calloway | Rare | Pathfinder, Quartermaster |
| Quenby Ironhart | Epic | Shieldwall Captain, Guard Master, minor Inspiring |
| Roderic Vale | Epic | Horse Lord, Pathfinder, minor Plunderer |
| Sigrun Hawke | Epic | Bowmaster, Scout, minor Field Surgeon |
| Tamsin Greaves | Epic | Siege Engineer, Quartermaster, minor Guard Master |
| Aurelian the Unbroken | Legendary | Guard Master, Shieldwall Captain, unique: his army’s morale never drops below half |
| Isolde of the Pass | Legendary | Bowmaster, Pathfinder, unique: archers on walls shoot farther and never run out |
| Khaldun Swiftblade | Legendary | Horse Lord, Plunderer, unique: his cavalry charge twice |

The batch is a pool the Tavern draws from. All names, skills and numbers are first guesses and easy to change.

## What other games suggest

I compared each decision so far with comparable games and design write-ups. All of the suggested changes below were approved on Dec 17 and are part of the plan.

| Area | What other games show | Suggested change |
| --- | --- | --- |
| Morale and routs | A history of pre-modern battles argues armies broke at roughly 10 percent losses and most deaths came in the rout and pursuit, and that most games break units far too late ([Total Generalship, morale and cohesion](https://acoup.blog/2022/07/01/collections-total-generalship-commanding-pre-modern-armies-part-iiic-morale-and-cohesion/)). It also separates morale (commitment to the cause) from cohesion (bond between soldiers). | Make groups break earlier than today’s 25 percent of starting size, give morale three visible states (steady, shaken, broken), and let a fleeing group take extra losses if chased. Losing a commander’s group could shake nearby groups. Battles become faster and more decisive. |
| Long timers | A write-up on timer design lists the harms of timers that force check-ins: lost sleep, idle resources, many unaligned timers and harsh penalties for missing one. It suggests queued actions, generous caps and forgiving failure ([Timer toxicities](https://www.lesswrong.com/posts/dGzuDr4955x5mNZ53/timer-toxicities)). | Let the player queue several builds and researches. Make warehouse caps generous so income is not wasted overnight. Keep tavern offers from vanishing: hold up to three past sets so a missed 2-hour roll is not lost. Add notifications when a timer ends. Never punish a missed check-in. |
| Mobile strategy shape | A review of mobile 4X history found success with deep heroes and research, lean systems (managing several cities felt tedious), marches that can be intercepted and redirected, and forgiving combat to avoid harassment. It warns against selling troops directly and against hard progress resets ([10 lessons from mobile 4X](https://gamedeveloper.com/business/10-lessons-from-the-history-of-mobile-4x-strategy)). | Auto-manage captured villages and mines so holding a lot of land is not a chore. Make marches interceptable and redirectable, as planned for free movement. Keep any future shortcuts tied to the core game and never sell troops. Keep the wipe of old saves limited to this development phase. |
| Free building placement | Manor Lords lets houses bend along roads and existing buildings, so towns look organic, but a reviewer notes placement can fail on open ground with no explanation ([Manor Lords preview](https://www.siliconera.com/preview-manor-lords-is-a-small-scale-city-builder/)). | Keep free placement and rotation, add optional snap guides while placing (off by default), and always show why a placement is refused. |
| Map and caravans | Bannerlord’s map uses terrain types that set party speed, with navigation built for many moving parties, and caravans that bandits prey on ([campaign map dev blog](https://www.gamebanshee.com/k48cf), [caravan guide](https://nerdlodge.com/bannerlord-caravan-guide)). | Matches the plan as written. Show the speed breakdown on the army, and cap caravan numbers globally. |
| Research | Rise of Kingdoms splits research into economy and military branches that players cannot finish for months, so priority is the choice ([research guide](https://www.allclash.com/rise-of-kingdoms-academy-research-guide-best-path/)). | Matches the plan. Test with real play that 80 days of tree against a month of play feels like choice, not like being locked out. |

**Items I could not confirm.** I looked for good public numbers on how other games price commander recruitment and trade-hub exchange rates and found nothing reliable, so the Tavern costs and the 20 percent trade cut are my own first guesses, to be tuned in play.

## More research suggestions, approved

A second round of research covered pathing, sieges, rival AI and touch controls. All four were approved on Dec 17 and are part of the plan.

| Area | What I found | Suggested change |
| --- | --- | --- |
| Pathing on a huge map | A standard reference on map representations recommends a hierarchical map for large worlds: search a few coarse zones first, then refine locally. Paths are usually close to optimal. It also suggests labeling connected regions so an unreachable destination is detected at once, with no long search ([Map representations](https://theory.stanford.edu/~amitp/GameProgramming/MapRepresentations.html)). | Build pathing in two levels: a coarse zone graph for long routes and a fine layer near the army, with path smoothing. Label connected land so orders to places across water or a sealed range are refused instantly with a message. |
| Sieges | Bannerlord’s design notes describe sieges as attacker tools against defender tactics. Ladders are cheap but expose troops, siege towers protect the approach, rams only work on gates, and mangonels can break wall tops. On the campaign map besiegers cut supplies so prices rise and defenders starve, and they can build engines to open a breach. Defenders can sally out or wait for a relief force ([Bannerlord siege dev blog](https://www.taleworlds.com/en/Games/Bannerlord/Blog/53)). | Make sieges of towns and castles take time on the world map, with supply pressure on the defender and a relief army as a real option. In battle, add ladders and siege towers beside the rams we already have, and let catapults damage wall tops. This fits the planned siege workshop. |
| Rival AI | Players criticize Bannerlord’s kingdom AI for random wars on stronger neighbors, wars with no purpose, no peace or recovery time, targets chosen by distance, and a drift to two or three superpowers ([Bannerlord forum thread](https://steamcommunity.com/app/261550/discussions/0/3056238885191569115/)). | Give each kingdom a war aim, such as retaking lost land, a needed resource, or its ruler’s personality, and require a reason to start a war. Add peace and a recovery period after costly wars. Add an anti-snowball limit, such as unrest that grows with overextension, so a few superpowers do not swallow the map. |
| Touch controls | Mobile control guidance says to make hit areas larger than icons, use magnet selection for world targets, tolerate small finger movement, offer buttons beside pinch gestures, and show pressed feedback at once ([Touch controls for mobile games](https://cursa.app/en/page/touch-controls-for-mobile-games-input-patterns-and-feedback)). | Treat this as the base for army orders: a tap on the map shows the route and a marker immediately, and the army starts moving on that same tap. Snap taps to the nearest army or place. Provide zoom buttons beside pinch. |

The sources for sieges, AI and touch controls are one page each, so treat them as informed opinion, not tested industry findings.

## More research suggestions, round 3 (approved: map drawing, monster dens, fog and scouting; endgame held)

Sources read this round: [Red Blob Games, mapgen4](https://www.redblobgames.com/maps/mapgen4/), [Civilization forum, dealing with barbarians](https://forums.civfanatics.com/threads/dealing-with-barbarians-vanilla.432029/), and [a Rise of Kingdoms Kingdom vs Kingdom guide](https://playnixvpn.com/rise-of-kingdoms-kvk-guide/). I could not read a fog-of-war design page (the fetch service was rate limited), so the fog row is my own reasoning, not a finding.

| Area | What I found | Suggested change |
| --- | --- | --- |
| Drawing the map | mapgen4 shapes elevation first, to match the look wanted, then derives rainfall, rivers and biomes from it. Its hand-drawn look mixes top-down rivers and coasts with side-view mountains and trees. | Paint elevation by hand, then compute rivers so they always run downhill and end at sea or lake. Draw mountains and trees side-on, rivers and coasts top-down. Biomes come from height and wetness, so they look natural. |
| Monster den spawns | Players found Civ barbarian spawn rates hard to predict; camps dried up once cleared; AI scouts stole rewards a player was working on; barbarians never heal. | Show a visible refill timer on each den. Cleared dens refill slowly, never instantly. Den packs never heal between fights. One tunable global cap. Whoever clears the den gets the loot. |
| Endgame | Rise of Kingdoms builds the whole game toward a season with a preparation phase and a war phase, first one around 60 to 90 days in. | Our tech tree takes about 80 days, so plan a late-game season: a preparation period, then a fight over a few central prize places, with a ranking and a reward. Not approved yet. Held for later discussion. |
| Fog and scouting (my idea) | Not researched this round. | Three states: never seen, seen before (shows last known state), and in sight now. Scouts, villages and armies give sight. Enemy armies show only while in sight. Makes scouts and ruins matter. |

Approved by Matthew: rows 1, 2 and 4. Row 3 (endgame season) is not approved and stays open.

## Territory and capture

**Who holds what**

- Every place (village, town, city, castle, harbor) trains its own defenders over time, whoever owns it. Neutral independent towns do too, so a neutral town gets harder the longer it is left alone.
- Each place type has a garrison cap. Villages hold the fewest, cities and castles the most. An untouched city takes days to fill, tied to the month-long scale of the rest of the game.
- Garrisons defend in place and never march out.
- You can station part of your army inside a place you own to strengthen it.

**Capturing**

- You take a place by beating its garrison with your army. Winning the battle captures it at once, with no capture timer. Walled places use the wall rules already built (ramps, towers, reserves, rams).
- A captured place starts with a small garrison that grows back over time, so a fresh capture is weak and needs protecting.
- After capture there is a short unrest period with reduced output.
- You can only lose a place by being beaten in battle, never by neglect. A village with no army nearby stays yours.

**Territory**

- Territory is drawn from the places you hold, with a radius that grows with the place’s tier.
- Where two territories touch, the border sits in the middle between the two places.
- Territory is shown on the map when captured.
- Territory zones look fluid, not rigid: soft, organic borders that flow around hills, rivers and coasts, with gently blended colors where two zones meet. No hard geometric shapes or straight edges. The borders ease smoothly when a place is captured, rather than snapping.

**Effects of territory** (numbers are placeholders, tuned in play)

- In your territory: healing about 1.5 times faster, cheaper supply, slightly faster morale recovery.
- Neutral ground: baseline. Healing is very slow, supply costs normal.
- Enemy territory: healing about half speed, supply costs more and grows the longer you stay, morale slowly drains. Soldiers never die just from marching in enemy land.

**Decided by Matthew:** all of the above, on 17 Dec 2026.

## Movement and pathing

- Free movement, no grid. Orders respond instantly. Marches can be intercepted or redirected.
- Pathing: coarse hidden layer plus local steering and smoothing. Unreachable orders are refused instantly.
- Terrain speed (placeholders, tuned in play): road 1.0, plains 1.0, forest 0.7, desert 0.7, snow 0.6, hills 0.7, mountains 0.4. The speed breakdown is shown.
- Roads between your places speed up marching, and form themselves where armies travel (modest bonus).
- Rivers block movement except at fords and bridges. Mountain ranges are passable only at passes, making chokepoints.
- An army moves at the pace of its slowest group (rams slow it, cavalry-only is fast). Commander level adds up to about 30% march speed.
- No stamina; supply and healing in territory cover long marches.
- When you give an order, the route and estimated arrival time show at once as a drawn line.
- Armies interact when their paths meet: they only stop when someone decides to act. When contact happens the player gets 10 seconds in real time to choose: Attack (battle starts now), Withdraw (pull back along the route; a faster enemy can chase and force a fight; costs some morale), Hold position (stop and wait, defensive bonus if attacked), or Negotiate (parley with AI kingdoms only, for a truce or ransom later). Bandits and monsters offer only the first three. Time never pauses. If the player makes no choice within 10 seconds, no decision is made for the player, but the AI still makes its own decision. So an AI army can still attack or retreat. If nobody decides, the armies simply move past each other and carry on. The AI chooses by the same rules and can retreat from a fight it is losing.
- No ships or sailing for now. Fishing boats appear at harbors for looks only. Ships may come later.

**Decided by Matthew:** all of the above, on 17 Dec 2026.

## Kingdoms and AI rivals

- 3 to 4 AI kingdoms plus the player. Each kingdom starts with 1 capital and 1 village, hand-placed in its own region of the asymmetric map. Many, many more places are neutral to everyone and can be captured by anyone.
- Each kingdom has its own personality, for example aggressive and raid-heavy, defensive and walled, trade and economy focused, or expanding by taking neutral towns first.
- Difficulty changes AI behavior as well as numbers: Easy attacks less often, Hard coordinates armies.
- AI kingdoms use the same economy, upkeep, commanders and contact rules as the player. Armies grow with holdings (1 plus one per city or castle, cap 8). They have war aims, peace and recovery periods, and an anti-snowball limit.
- War and peace only for now. Peace comes through Negotiate (truces). No alliances yet.
- AI kingdoms fight each other as well as the player.
- A kingdom survives while it holds any place, and is defeated when it holds none.
- How the player wins is left open for now (ties into the held endgame season).
- The player’s starting spot is fixed and hand-placed for now.

**Decided by Matthew:** the above, on 17 Dec 2026.

## Life on the map

**Caravans**

- Neutral caravans are fast and killable. They spawn from towns, trade hubs and cities, with a tunable global cap. Bandits hunt them.
- Killing a caravan gives its goods. No trade-hub reputation cost for now. You cannot escort or protect your own caravans for now.

**Bandits**

- Bandits are roaming armies that spawn from fixed hideout camps. You can clear a bandit camp for loot.
- They raid caravans, travelers and your villages (villages with no army nearby are the likeliest targets). They only plunder and never capture. A raided village loses some stored resources.

**Ruins and scouts**

- Ruins hold one-time loot, and a few have a monster guard. Scouts explore them, and the AI does too.
- Scouts are a separate cheap, fast, weak unit with their own vision radius.

**Monsters**

- Monster dens hold guarded loot and spawn small packs until cleared, with a visible refill timer. Cleared dens refill slowly, packs never heal, and whoever clears a den gets the loot. One tunable global cap.
- Monsters are stronger the farther they are from any capital, so the edges of the map are risky and rewarding.

**Other life**

- A traveling merchant appears sometimes and sells items or commanders for gold.
- Resource sites beyond villages and mines: iron deposits are capturable places, and fishing happens at harbors.
- Winning fights gives resources.
- Fog of war: three states (never seen, seen before, in sight now). Scouts, villages and armies give sight.

**Decided by Matthew:** all of the above, on 17 Dec 2026.

## Town Hall, taxes and laws

- The Town Keep is the main building. The Town Hall is its screen, showing a city overview (population, morale, food, upkeep) and where taxes and laws are set.
- Taxes are a slider, not fixed steps. Higher tax gives more gold but lowers morale, and the morale effect fades over 8 real hours.
- Laws trade one thing for another. 4 to 6 laws in total, with a few slots that grow with Governance research. Examples: Conscription (cheaper training, lower morale), Rationing (food lasts longer, lower production), Free trade (lower trade cut, caravans easier to raid), Martial law (stronger city defenders, lower output).
- Changing a law has a cooldown of a few hours.
- Occasional light city events, always with a choice and never ones that destroy progress. Examples: a festival (morale boost for gold), a plague (needs a healing tent).
- The city looks organic: soft paths, hand-painted ground, no visible grid lines.

**Decided by Matthew:** all of the above, on 17 Dec 2026.

## Progression and the long game (approved)

**What similar games do**

- [Clash of Clans](https://www.clash.ninja/guides/how-long-to-upgrade-th-2-to-15): getting from Town Hall 2 to 15 takes about 2 years 8 months (5 builders, no boosts). The last level alone takes about 9 months.
- [Rise of Kingdoms](https://riseofkingdomsguides.com/rise-of-kingdoms-city-hall-requirements-and-cost/): City Hall levels 20 to 25 take about 222 days, with level 25 alone about 126 days.
- [Rise of Kingdoms seasons](https://playnixvpn.com/rise-of-kingdoms-kvk-guide/): the first Kingdom vs Kingdom season starts around 60 to 90 days after a server opens.
- I could not find how long Travian rounds run (the page I read did not say).

**What players like and dislike** (from [a design essay on timers](https://www.lesswrong.com/posts/dGzuDr4955x5mNZ53/timer-toxicities) and [an article on why people play for years](https://www.gamedeveloper.com/business/exploring-motivation-why-people-play-games-for-years))

- Disliked: timers that need check-ins every few hours, penalties for a late check-in, many separate timers, hidden timers, and resources that sit idle because there is no queue.
- Accepted: slow steady accumulation, forgiving penalties where progress just pauses, queues, clear tracking, and a defined endpoint.
- Long-lasting games layer goals (collecting, research, variety) and add new reasons to return gradually.

**What this means for us (my suggestion)**

- Our current plan (about a month of building, about 80 days of research) is much shorter than the big games, which run for years. A 3-month first pass is reasonable for a game that has a defined end, but we need more layers after that (the held endgame season, more tech levels, more places to take) if you want it to last longer.
- Keep to what players like: building and research queues, nothing lost for missing a check-in, a catch-up summary when you return, and clear timers.
- Approved defaults (Matthew, 17 Dec 2026): first hour fast and rewarding, then a rhythm of a few check-ins a day; no daily login rewards; optional milestones with small rewards; rivals and monsters scale by time and holdings within the anti-snowball limit; no prestige for now; offline: production, research and training continue, armies keep moving along their routes, and places can be raided but not lost without a battle.
- Approved by Matthew, 17 Dec 2026: a full playthrough from start to everything maxed takes about 3 months of real time.

## Place layouts (draft, details being settled)

- The starting layout of a city is remade. Instead of a plain open square, the starting city gets a good-looking castle shape modeled after real castles and walled cities.
- Each kind of place has its own distinct design, modeled after real ones: village, town, city, castle and trade hub. A town looks different from a city, and so on.
- Matthew will not draw them. The shapes are designed by Claude from real examples and drawn in code (approved, below).

**Designs approved by Matthew, 17 Dec 2026** (based on [concentric castles](https://en.wikipedia.org/wiki/Concentric_castle), [Europe’s walled towns](https://www.ricksteves.com/watch-read-listen/read/articles/europe-walled-towns) and [caravanserais](https://education.nationalgeographic.org/resource/caravanserai/))

| Place | Real model | Shape in game |
| --- | --- | --- |
| Castle (also the start) | Beaumaris and Krak des Chevaliers: two rings, the outer wall lower than the inner, towers and a strong keep | Two wall rings with corner and flank towers, a bent gate, a keep in the inner ring, the space between rings as the fighting ground. Irregular outline that follows the terrain, square on flat ground |
| City | Carcassonne: nearly two miles of walls with 52 towers, a citadel inside | Large towered wall with several gates, a citadel on the highest point, streets running out from it |
| Town | Rothenburg and Óbidos: walkable ramparts with arrow slits around a hill of lanes | A single wall that follows the hill, two gates, a market square, walkable wall tops |
| Village | Small settlements with a simple palisade | A rough palisade ring or none, a well and a few houses |
| Trade hub | A caravanserai: walled like a fort with one big gate, a courtyard ringed by storerooms and stables, lodging above | A walled courtyard with a big gate, storerooms and stables around a central market, camel and cart yards outside. No military walls |

Fit with earlier rules: the wall outline takes this shape, with the buildable middle inside and the unbuildable ring outside the wall. Outlines upgrade through the 5 wall tiers (palisade to thick stone), and the footprint grows with the place’s tier.

## Battles

**How a battle starts**

- A field battle plays out as a scene on the terrain where the armies met (forests slow cavalry, hills help archers, and similar small effects).
- Setup countdown before the fight: 12 seconds. Groups can be moved during it.
- If you do not click into a battle, it simulates itself. If you click it, you enter and control the fight. A simulated result is slightly worse than playing it well. AI-versus-AI fights always simulate.
- Live control with simple commands (move a group, change formation, focus a target), 1x or 2x speed, and a slow-motion option. No pause.
- Commander skills matter in the fight (for example Bowmaster boosts archers, Shieldwall Captain boosts shield formation). A routed army can lose its commander to wounds or capture, and the commander can be ransomed.

**How squads look and are ordered** (reference: a screenshot Matthew shared from another game)

- Each squad is a wide, thin line or block of many small soldiers, drawn in blue (yours) and red (enemy).
- Each squad carries a round badge showing its troop count and its type icon.
- Move orders show as large translucent arrows on the ground, from the squad to where it is going.
- On touch you draw a squad’s path with your finger, and the squad follows that drawn line. The arrow follows the path you drew.

**Squads and the rest** (decided by Matthew, 17 Dec 2026)

- An army is made of its squads (3 to 6). Each squad is one unit you control in battle.
- No mixing: each squad holds one troop type only. For example the first squad is all infantry (guards), the second is whatever type you choose (archers, cavalry, and later siege). You decide each squad’s type.
- Friendly armies nearby can join a fight already in progress, after a delay based on their distance.
- Most battles last 2 to 5 minutes real time. Sieges run longer.
- Share and Replay buttons come later.
- Every battle command works with a single tap on a phone.
- Today’s army groups become squads, limited to one troop type each. Squad size grows with army level and commander level as already agreed. This changes how groups work in the current code, and is not built yet.
- Tap your army, then tap an enemy army: your army chases it and fights on contact, with no contact options. In battle, tap a squad and then an enemy squad to order it to attack. (Matthew, after play-testing the slice, 17 Dec 2026.)
- Walking away from a fight that has already begun slows the army or squad for a few seconds (a disengage penalty). This applies on the world map and in battle. (Matthew, 17 Dec 2026.)

## Time and multiplayer

**Decided by Matthew, 17 Dec 2026**

- Single-player for now, built so that switching to multiplayer later is easy.
- Real-time clock, no pause on the world map. Production, research and training continue while away, and AI kingdoms keep playing.

**What ‘easy switch to multiplayer’ means for the build** (approved)

- The simulation (world, armies, economy, clock) is kept separate from drawing and screens, so it could later run on a server.
- Everything the player does is a command the simulation receives (move army, build, research), not code that changes the world directly. Later the same commands can be sent over a network.
- Stable IDs for every place, army, squad and commander, and one authoritative clock.
- If multiplayer comes, one shared world per server with a kingdom per player.

**Also approved by Matthew, 17 Dec 2026**

- When you return, the game works out what happened while you were away, with a cap on how far it catches up and a catch-up summary.
- Local save now, cloud sync across devices later.
- A game-speed setting for testing only, not a player option.
- Server time when online and a guarded local clock offline, so changing the device clock does not skip timers.
- Research on the best multiplayer method ([network models overview](https://mas-bandwidth.com/choosing-the-right-network-model-for-your-multiplayer-game/), [server time and timers](https://docs.unity.com/en-us/cloud-code/scripts/use-cases/server-time-anti-cheat)): the usual choices are a server that simulates everything while clients send only inputs (low bandwidth, needs the server to run the game), or deterministic lockstep (every player runs the same simulation and only commands are sent; the usual choice for RTS games with huge unit counts, but it needs the simulation to be exactly deterministic). For timers, store an absolute finish time from the server clock, never the device clock. The sources did not address slow real-time strategy directly, so this is my conclusion, not something they state: for a slow game with a few commands at a time, a server-authoritative simulation fits best. Keep the simulation deterministic where possible so either method stays open. This matches the four build points already approved.

## Look, feel and mobile controls

**Approved by Matthew, 17 Dec 2026**

- One shared painted art style across the world map, cities and battles: soft shading, rich colors, realistic trees, a warm medieval palette.
- Camera: a slight angle with pinch zoom, from a close battle view out to the whole map.
- Layout: a top bar for resources and a bottom bar for the main actions (Kingdom Maker style), on the world map and in the city.
- Phone first, landscape and portrait both usable, with desktop working too.
- Light music and clear combat and UI sounds, all with an off switch.
- Professional-looking reports, plus a notification when an attack or a build finishes.
- Already agreed earlier: big touch targets, magnet selection, immediate route and marker, move on the same tap, zoom buttons, finger-drawn squad paths, fluid territory borders.

## Build stages and saves (approved: slice first)

No code is written until Matthew has reviewed the whole doc.

**Research:** two articles on [vertical slices versus full prototypes](https://www.wayline.io/blog/vertical-slice-vs-full-prototype) say to build one small part deeply first, playtest it with specific questions, and cut what does not work, instead of building everything at once. They did not address rewriting an existing game or prototyping risky systems first, so that part is my own reasoning.

**Best suggestion:** a small playable slice first. Matthew approved this on 17 Dec 2026, after briefly choosing to skip it. Work continues on its own through the stages below, in order, until done.

1. Separate the simulation from the screens (commands, stable IDs, one clock). No visible change.
2. **Slice:** a small piece of the new world (painted terrain, rivers, a few biomes, free movement and pathing) with one castle, one village, one AI army and one squad battle. The goal is to test that movement, pathing and fights feel right before building the rest.
3. The full world map.
4. Places and territory (layouts, garrisons, capture).
5. Squads and battles in full.
6. Economy and city (iron, Town Hall, tiers, research tree, removing mages and mana with the HUD cleanup).
7. Commanders and the Tavern.
8. Life on the map (caravans, bandits, ruins, monsters, fog, AI kingdoms).
9. Polish (sound, notifications, catch-up summary, cloud saves) and the save wipe when the new world ships.

**Rules for the build**

- The game stays playable after every stage.
- After each stage Matthew sees a working version and approves before the next one.
- The old game stays playable on its own page until the new world ships. Old saves are wiped once, when it ships.
- The plan is posted on the dev issue first so other agents do not build overlapping things.

## Next topics

Discussion paused on Dec 17. No code has been written for any of this. Topics still to cover:

1. **Battles:** field fights, sieges, city defense, siege machines, how much control you have, and how fights should look and feel.
2. **Kingdoms and AI rivals:** personalities, diplomacy, alliances, how the AI expands and fights on the free-movement map.
3. **Territory and capture:** how land is drawn from the places you hold, border look, what happens when a place changes hands, sieges of towns and castles.
4. **Movement and the map details:** terrain speeds, pathing, scouts, ruins, monster dens, bandits and caravans in more detail.
5. **Laws and the Town Hall:** what laws do besides taxes.
6. **Progression and the long game:** the month-long arc, endgame, what winning means.
7. **Time and multiplayer:** the real-time clock, offline play, and the path to multiplayer.
8. **Look and feel, and mobile controls:** art direction, the interface, the HUD cleanup list, phone controls.
9. **Build order:** which stages to build first, and how to keep the game playable while the map and city are rebuilt.

When the discussion resumes, pick any topic, or I’ll suggest starting with battles. After that I’ll finish the remaining sections, add sources, and lay out the build stages for review before any code is written.

## Art direction update (Dec 18, from the owner’s reference screenshots)

The map should look like a stylized 2.5D land: a tilted camera, raised plateaus with rock cliff walls, rounded clumps of trees, worn dirt paths, a muted teal-green painted palette, and water cut into channels. Mountains should be real raised terrain with brown rock slopes, ridgelines and white snow caps. The owner said “exactly this style”. The references are commercial 3D-rendered art, so we cannot copy them. We will build the same style in code, and the real packs could only be licensed if the owner chooses to spend money. Slice status: relief shading, sea depth and smooth ground are in. The 2.5D tilted renderer is the next art step.

Water: the owner wants the water to look like the reference pictures: glassy blue-teal lakes with a fine sparkle texture and soft pale edges, and bright turquoise rivers with light foamy banks where they cut through rock and grass.
