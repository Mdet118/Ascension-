# Ascension fun plan

Approved by the owner on 2026-12-21, after a review of the live build. **This is the current order of work.** It replaces the "NEXT" items and the order-of-work list in HANDOFF.md where they disagree.

**How to use it:** do tasks in order and take the first unticked one. Tick it only when its "Done when" is true and tested, and add the PR number. Add new gaps as new tasks. Do not enlarge the map until phase 6 passes. All new balance numbers are guesses until play-tested.

## Phase 0: Bugs that spoil the start
- [ ] **0.1 Each lord starts in their own place (owner bug report).** Every lord starts at the same castle. Cause: `HOME` in `game/game.js` is a fixed point (about 138,192 on the 384 map), and `lord-entry.js` loads game.js without passing on the chosen lord; `LordCues.bind` only swaps the commander and stores ids afterwards. Fix: pass the chosen lord in before the world is set up. A clan head starts at the clan seat (`clan.seat` in lore.js, placed by `world-plan.js`), using that place itself, not an extra "Your castle" beside it. Name, camera, army, starting neighbours and fog all follow it. Special cases: House Merrow and House Varn share Kingsward, because Varnholt is Varn's lost seat. Free-clan leaders need a start too if they are pickable. *Done when:* a test starts all 48 clan heads and gets 48 valid, reachable starts in the right empire, with no two clans on the same place.
- [ ] **0.2 Starts for lords who are not clan head.** Lore gives 44 of 48 clans one place and 4 clans two, so most clans need another place for their other lords. Give each one a lore village or castle of the same empire, never another clan's seat. *Done when:* all four lords of a clan start in different, sensible places.
- [ ] **0.3 Your own empire is not your enemy.** Your empire is currently run as a rival realm: in the review Aveline's seat, Kingsward, belonged to rival k1. Fellow clans start friendly or neutral, and your seat is yours. *Done when:* no fresh start has your own empire hostile or holding your seat.
- [ ] **0.4 Existing saves.** Keep a current save where it is. Offer a new game to get the correct start; never move or erase a save silently. *Done when:* an old save loads unchanged in a test.
- [ ] **0.5 Top bar fits long names.** "Merrow" breaks as "Merro / w" at 390 px. *Done when:* the longest lord name reads cleanly at 390x844 and 844x390.
- [ ] **0.6 Stop repeated contact prompts.** In a sped-up idle test the same 160-strong army prompted again and again. *Done when:* after Hold or a timeout, the same army does not ask again unless something changes.

## Phase 1: One set of battle rules
- [ ] **1.1 Write one rules table** (health, damage, speed, range, counters, morale) read by both the 3D battle (`game/siege/siege.js`) and auto-resolve (`slice/squads.js`).
- [ ] **1.2 Make auto-resolve agree with 3D.** Now 200 infantry beat 200 archers easily in 3D and lose badly in auto-resolve. Best option: auto-resolve runs the 3D rules without drawing. *Done when:* the same armies with no orders give the same winner and similar losses in both, across a set of test fights.
- [ ] **1.3 Fair sides.** The attacker hits harder (27 against 20 in melee, 25 against 18 for arrows). Remove this, or make it a visible rule. *Done when:* mirrored fights split about evenly over many seeds.
- [ ] **1.4 Commander morale skills work in 3D.** `campaign.js` passes damage, armour, range and siege, but not morale, so Inspiring does nothing. Pass every active skill and unique.

## Phase 2: Battles where orders matter
- [ ] **2.1 Clear counters**, shown on the unit cards: infantry beat cavalry, cavalry beat archers, archers beat infantry.
- [ ] **2.2 Flank and rear attacks** do more damage and more morale harm.
- [ ] **2.3 Morale**: steady, wavering, routing. Fear spreads; squads rally when safe.
- [ ] **2.4 Cavalry charge** with impact, then pull back and charge again.
- [ ] **2.5 Terrain**: high ground, woods and fords change the fight.
- [ ] **2.6 One lord ability per battle** (rally, charge, shield wall or volley), drawn from the lord's skill.
- [ ] **2.7 Enemy lords fight by personality**: bold ones charge, cautious ones hold, cunning ones flank. No cheating bonuses.
- [ ] **2.8 Battle feel**: hit reactions, a horn when a side breaks, a short slow-down on the rout, and a results screen naming the best squad.
- [ ] **2.9 Skill check test.** *Done when:* in even fights good orders clearly beat no orders, and no single trick wins every time.

## Phase 3: The first 15 minutes
- [ ] **3.1 Opening scene**: who you are, what you lost, what you want, in three short cards with your lord's portrait.
- [ ] **3.2 A goal always on screen**, with a marker on the map. Tapping it moves the view there.
- [ ] **3.3 The Varnholt opening** for Aldmere lords: Ulric Varn asks for help, you march, you fight the Ravenhost. This needs Varnholt held by the Ravenhost, as in the lore; the review found it neutral.
- [ ] **3.4 The first big choice**: return Varnholt to House Varn or keep it. Ulric remembers, and it changes what he does later.
- [ ] **3.5 Teach by doing.** Wire `tutorial-script.js` and `adapt-tutorial.js`: move, fight, build, train, one step at a time, skippable.
- [ ] **3.6 Tune the first fight**: winnable, but careless play costs real losses (the review won 195 of 200 with no orders).
- [ ] **3.7 An opening for each of the other seven empires**, built on the same pattern from its own lore.
- [ ] **3.8 A shared fallback opening** for any lord without a personal one: win back a named lost place of your clan.

## Phase 4: Rivals with faces
- [ ] **4.1 Pick your rival** from the chosen lord's written enemies in `lore.js` bonds, with a fallback.
- [ ] **4.2 The rival introduces themselves** early, with portrait and their own lines (wire `dialogue.js`).
- [ ] **4.3 A first attack within about 10 minutes**, with warning and time to prepare. Now there is a 15-minute grace period, and after it only Aggressive rulers or realms at war march on you.
- [ ] **4.4 Steady pressure**: all ruler styles threaten a weak or rich neighbour in their own way.
- [ ] **4.5 Rivals remember and return.** Opinions change with what you do; a beaten rival returns changed. Use our own opinion system, not the patented Nemesis mechanics.
- [ ] **4.6 Capture, ransom, release or recruit** beaten lords. No endless escapes.
- [ ] **4.7 Fellow clans act**: they ask for help, answer yours, and compete for places.
- [ ] **4.8 Idle test.** *Done when:* a player who does nothing for 20 game minutes has been contacted and attacked.

## Phase 5: Goals and winning
- [ ] **5.1 Lord ambitions**: turn each lord's written wants into trackable goals (wire `goals.js`); hand-check all 192 lords.
- [ ] **5.2 Rewards**: each goal pays renown, influence or a follower.
- [ ] **5.3 Renown perks work.** The Kingdom tab says rank perks are not active yet.
- [ ] **5.4 Reunite the empire**: progress bar, and the approved finish line of 80% of its towns and castles.
- [ ] **5.5 The council**: wire `council.js`; vote on war, peace, land and trade.
- [ ] **5.6 Win the crown** by council vote, with an ending screen that tells your story. Then continue or start again.
- [ ] **5.7 Losing is a story too**: a proper ending screen, and a comeback path if you still have an army or ally.
- [ ] **5.8 Heirs**: wire `dynasty.js` so a dead lord's heir carries on.

### Game structure (owner decision, 2026-12-21)
- **Act 1, short to mid game: become leader of your kingdom.** Noble ambitions are the way there. Finishing them, reuniting your own empire and winning the council vote gives the crown. This is a real victory with its own ending screen.
- **Act 2, long game: reunite the whole map.** The same save continues; the player now rules an empire and brings the other seven under one crown.
- **Confirmed by the owner (2026-12-21): empires can be united both by war and peacefully** (marriage, alliance, vassalage, council vote). Both routes must be able to reach the final ending.
- Proposed: players may stop at the Act 1 victory.

## Phase 6: A choice every few minutes
- [ ] **6.1 Events**: wire `events.js`. It has only 8; write at least 40, with real trade-offs and named lords in them.
- [ ] **6.2 Quest chains**: wire the 7 in `quests.js`, one at a time, each playable to its end.
- [ ] **6.3 Seasons**: wire `seasons.js` so winter changes marching and food.
- [ ] **6.4 Shorter building timers.** Tier 2 to 5 keeps now take 30 min, 3 h, 12 h and 48 h. Early tiers finish within a play session. No paid skips.
- [ ] **6.5 Clearer city choices**: fewer obvious builds, more either/or decisions.
- [ ] **6.6 "While you were away" ends with one decision to make.**
- [ ] **6.7 Sound for big moments** in play: war horn, victory, letter arriving.

## Phase 6B: The long game (Act 2; build after phase 7 passes for Act 1)
- [ ] **6B.1 The crown changes play**: as ruler you give orders to lords and set wars and laws instead of leading every fight.
- [ ] **6B.2 Whole empires join at once.** Beat or win over the ruler and most clans follow, so the end is not 150 separate sieges.
- [ ] **6B.3 Peaceful ways to unite**: marriage, alliance, vassalage, council vote. *Done when:* a test campaign can reach the final ending mostly by peace, and another mostly by war.
- [ ] **6B.4 Rival empires respond**: they ally against a player who grows too strong.
- [ ] **6B.5 Trouble at home**: unhappy clans plot, break away or back another claimant.
- [ ] **6B.6 Ruler ambitions**: new goals per empire united, so there is always a next step.
- [ ] **6B.7 The final ending**: one crown over the map, plus an early finish when the outcome is certain.

## Phase 7: Prove it is fun
- [ ] **7.1 Private play log on the device** (wire `playlog.js`): time to first fight, first capture, and where people stop. Nothing is sent anywhere.
- [ ] **7.2 Real-phone check by the owner**: speed, heat, touch, text size.
- [ ] **7.3 Five people play 20 minutes with no help.** Only a person can do this. Ask: what was your goal, what was confusing, do you want to know what happens next?
- [ ] **7.4 Fix the top three problems, then repeat 7.3.**
- [ ] **7.5 Go or no-go.** If at least four of five want to keep playing, return to map growth and mobile release. If not, repeat phases 2 to 4.
