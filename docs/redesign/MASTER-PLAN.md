# Ascension master plan

Written 2026-12-21 after a full review, at the owner's request. **This is the only current task list.** It replaces FUN-PLAN.md and wins over older "NEXT" notes in HANDOFF.md.

**How to use it:** take the first unticked task. Tick it only when it is built and tested, and add the PR number. "Wire" means the module exists and has tests but the game does not load it. Tasks marked for the owner cannot be done by an agent: skip them and say so. Do not enlarge the map before milestone J. New balance numbers are guesses until play-tested.

**Basis:** the live build was played in a phone-sized browser from the title screen, the code and notes were read, and battles were simulated. It was not tried on a real phone and nobody else has play-tested it.

## Game structure (owner decision, 2026-12-21)
- **Act 1, short to mid game: become leader of your kingdom.** Noble ambitions are the way there. Finishing them, reuniting your own empire and winning the council vote gives the crown. This is a real victory with its own ending screen.
- **Act 2, long game: reunite the whole map.** The same save continues; the player now rules an empire and brings the other seven under one crown.
- **Confirmed by the owner (2026-12-21): empires can be united both by war and peacefully** (marriage, alliance, vassalage, council vote). Both routes must be able to reach the final ending.
- Proposed: players may stop at the Act 1 victory.

## ONE GAME: the direction since 2026-12-27 (do this before every open task below)
One game, one world, one art style, one combat engine, two ways to play. Full text and decisions: `docs/redesign/ART-DIRECTION.md`. Small stages; the game stays playable after each one; nothing goes live without the owner's yes. Where an older task below disagrees, this section wins.

### Stage 1. Agree on the look (start Monday 2026-12-28). Nothing is removed in this stage
- [x] Q1. (`STYLE-GUIDE.md`, 2026-12-28) **The two master screenshots** are kept safe and a one-page style guide is drawn from them: colours, light, shapes, sizes, camera. *Owner:* send the two screenshots.
- [x] Q2. (`LOOK-AUDIT.md`, 2026-12-28) **List what does not match:** every picture, model and screen of both modes, marked keep, improve or replace.
- [x] Q3. (`NOBLES-AND-SAVES.md`, 2026-12-28) **List what hangs on nobles** (start: `purse.js`, `hall.js`, `waves/rules.js`, `waves/play.js`, `commanders.js`, `dynasty.js`, `court.js`, `goals.js`, `lord-entry.js`) and write down how each save is carried over. Keys at stake: `ascension-hall` and the campaign saves.
- [x] Q4. (2026-12-28, seen by the owner, who said to keep going; `tools/look/kingsward/`) **One sample scene** in the new look: castle, trees, water, a few soldiers, seen at play distance and close. *Done when:* the owner has said yes to it.
- [x] Q5. (2026-12-28: 59 pictures a second on the owner's iPhone; he stands near the home castle) **Ulric for the game:** a light version of his 3D model (a tenth of the size, same look), tried on the real map in a private test. *Done when:* the owner has said yes to him.

### Stage 2. Your Lord and the champions
- [x] Q6. (My Lord, live 2026-12-30) Lord maker: face, hair, beard, body, colours, banner, name. One Lord for both modes.
- [x] Q7. (six champions, live 2026-12-31) Champions: rules, the first one (Ulric), one ability, no gear.
- [x] Q8. (`Purse.settle`, tests/purse.cjs, 2026-12-31) Carry players over: nobles, gear, skills and seals become crowns or a matching champion. A copy of the old save is kept. *Done when:* tests open old saves of every kind and nothing is lost.
- [x] Q9. (`game/store/`, 2026-12-31; the old files are in the history of the repository) Store: looks for the Lord, champions one by one, no packs. Then the Lord Hall, packs, gear and skill pages leave; their files go to an archive folder.
- [x] Q10. (2026-12-28: the owner said weddings go; an oath takes their place, old saves keep theirs) Marriage and heirs leave the Campaign. **Open question for the owner:** uniting kingdoms by marriage is one of the peaceful ways to win. Proposal: alliance, vassalage and the council vote stay, marriage goes.

### Stage 3. One library
- [ ] Q11. (2026-12-31: houses, towers and castle of the town, the build menu and the opening film are those of the map; soldiers, plants, ground: map, towns and Campaign battles share them since 2026-12-28; open: castles of the battles, all models of Endless Waves) One set of models and pictures for both modes (soldiers, castles, walls, trees, water, effects, sounds).
- [ ] Q12. (main page and Lord Hall cream since 2026-12-28) One set of buttons, panels, icons and headings; every screen moved over, one at a time.
- [x] Q13. (2026-12-28, on `redesign`) The map: ground, plants, shores, cloud shadows, drawn fog.

### Stage 4. Armies
- [x] Champions in the Campaign (2026-12-31, `game/comrades.js`): called at the Tavern for 2,000 gold, as good as an uncommon commander; a relative takes over the seat (owner said yes); they stand at the head of their army on the map and in battle.
- [x] Q14. Armies without a noble: a captain leads, own name and banner, three from the start and one more for each place held (at most 8).
- [x] Q15. Veteran ranks (weak enemies do not count, recruits water them down; `ArmyManage.vetGain`, `vetMix`). Was: Veteran ranks up to 10%, history of battles, fewer points when troops are replaced, no farming. Build on `siege/veterans.js`.

### Stage 5. One combat engine (the largest job, so it comes late and in small steps)
- [ ] Q16. Compare `siege/` and `waves/rules.js`; choose what is shared first (soldiers, then walls, then siege engines).
- [ ] Q17. Endless Waves with the shared engine: your Lord on the field leading troops, siege waves, repairs and recruits between waves. **Open question for the owner:** Lord and army together, or an army only. Proposal: both together. The leaderboard starts a new season when the rules change.

### Stage 6. Life, sound, finish
- [ ] Q18. Wind, birds, smoke, fireflies in Endless Waves and weather on the map (`game/weather.js`): done 2026-12-31. Open: music that belongs together in both modes. (2027-01-01: both modes play the same pieces through one sound desk, `sfx.js`.)
- [ ] Q19. Phones: speed, landscape and upright, a test on a real iPhone, iPad and Android.
- [x] Q20. Store text and posts rewritten 2026-12-31 (`store/listing.md`, `store/posts.md`). The opening film has the storybook figures too (2026-12-31). Open: the film's houses.

## Next ten, reviewed 2026-12-23 after the storybook release (owner agreed to start)
1. [x] Browser tests green on GitHub.
2. [x] Burning arrows and real nights in battle (owner).
3. [x] Feedback page. Then: owner plays on his iPhone, five others play for 20 minutes, fix their top three.
4. [x] First hour: fights, timers, income.
5. [x] A rival who writes about what you did and holds a grudge.
6. [x] Walls and buildings break and burn during a siege; enemy lords defend in their own style.
7. [x] Fire raids, cut supplies, double agents.
8. [ ] Act 2 from the throne: orders to lords, laws, wars.
9. [ ] Storybook gaps: old names of colours (you are red when you defend), screens nobody restyled, lighter download.
10. [ ] App version, then the business decision.

## A. Fix the start and make the base safe
Every later task depends on this.
- [x] 1. **Each lord starts in their own place (owner bug report).** Every lord starts at the same castle. Cause: `HOME` in `game/game.js` is a fixed point (about 138,192 on the 384 map), and `lord-entry.js` loads game.js without passing on the chosen lord; `LordCues.bind` only swaps the commander and stores ids afterwards. Fix: pass the chosen lord in before the world is set up. A clan head starts at the clan seat (`clan.seat` in lore.js, placed by `world-plan.js`), using that place itself, not an extra "Your castle" beside it. Name, camera, army, starting neighbours and fog all follow it. Special cases: House Merrow and House Varn share Kingsward, because Varnholt is Varn's lost seat. Free-clan leaders need a start too if they are pickable. *Done when:* a test starts all 48 clan heads and gets 48 valid, reachable starts in the right empire, with no two clans on the same place. **Done 2026-12-21:** game/home.js, tests/home.cjs (all 192 lords) and tests/home-start.py (10 picks through the title screen).
- [x] 2. **Starts for lords who are not clan head.** Lore gives 44 of 48 clans one place and 4 clans two, so most clans need another place for their other lords. Give each one a lore village or castle of the same empire, never another clan's seat. *Done when:* all four lords of a clan start in different, sensible places. **Done 2026-12-21:** same files. Each lord of a clan gets a different place; two clans of one empire may share a village, since only one lord is played. Gap: a village home still looks and fights like a castle.
- [x] 3. **Your own empire is not your enemy.** Your empire is currently run as a rival realm: in the review Aveline's seat, Kingsward, belonged to rival k1. Fellow clans start friendly or neutral, and your seat is yours. *Done when:* no fresh start has your own empire hostile or holding your seat. **Done 2026-12-21:** your empire is marked as kin: friendly at 40, never raids you, no contact prompts.
- [x] 4. **Existing saves.** Keep a current save where it is. Offer a new game to get the correct start; never move or erase a save silently. *Done when:* an old save loads unchanged in a test. **Done 2026-12-21:** a save keeps its own start; an older save opens unchanged (tested).
- [x] 5. **Stop repeated contact prompts.** In a sped-up idle test the same 160-strong army prompted again and again. *Done when:* after Hold or a timeout, the same army does not ask again unless something changes. **Done 2026-12-21:** tested in home-start.py.
- [x] 6. **Realms list knows your world.** With fog off by default, the panel still shows eight rows of "An unknown kingdom", including your own. Show your empire first, then known neighbours, then the rest. **Done 2026-12-21:** your empire first, then by distance; with the fog on, unmet realms stay unknown.
- [ ] 7. **One way into the game.** `game/index.html` opened directly skips the title and does not load the 3D campaign battles, so most browser tests exercise the old battle view. Test the path players use. *Done when:* the main browser tests start from the title screen.
- [x] 8. **Safer saves.** Wire `save-migrate.js` / `adapt-save.js`: keep a backup copy, recover from a damaged save, and offer export and import. Saves live only on one device today. **Done 2026-12-22:** a second copy is kept each session and used if the save is damaged; the menu saves to a file and loads from one (a wrong file is refused).
- [ ] 9. **Automatic tests on every pull request** (free GitHub Actions), and fix or retire the flaky and failing ones: `realms.py`, `art-buildings.py` (10 old failures), fog timing. **Partly done 2026-12-22:** `.github/workflows/tests.yml` runs all rule tests and five browser tests on every pull request. The old failing tests (art-buildings) still need fixing or retiring.
- [x] 10. **Clean up old work.** About 30 open issues describe the old game. List which still apply and ask the owner before closing any. **Done 2026-12-22:** the owner said yes on 2026-12-22: 24 old issues closed; #67 (iPhone drag check) and five idea issues stay open.

## B. Battles worth fighting
The part players do most.
- [x] 11. **Write one rules table** (health, damage, speed, range, counters, morale) read by both the 3D battle (`game/siege/siege.js`) and auto-resolve (`slice/squads.js`). **Done 2026-12-21:** game/siege/rules.js. The old squad battle remains only as a fallback when the siege files are not loaded.
- [x] 12. **Make auto-resolve agree with 3D.** Now 200 infantry beat 200 archers easily in 3D and lose badly in auto-resolve. Best option: auto-resolve runs the 3D rules without drawing. *Done when:* the same armies with no orders give the same winner and similar losses in both, across a set of test fights. **Done 2026-12-21:** skipped fights run the 3D battle without pictures (CampaignBattle.resolve). Gap: about 0.5 to 1.5 s of work on a computer, not timed on a phone; raids while the page is hidden still use the short formula.
- [x] 13. **Fair sides.** The attacker hits harder (27 against 20 in melee, 25 against 18 for arrows). Remove this, or make it a visible rule. *Done when:* mirrored fights split about evenly over many seeds. **Done 2026-12-21:** same numbers and same blocks for both sides in the open; no siege engines in field battles. Mirror fights: attacker won 44 of 80.
- [x] 14. **Commander morale skills work in 3D.** `campaign.js` passes damage, armour, range and siege, but not morale, so Inspiring does nothing. Pass every active skill and unique. **Done 2026-12-21:** morale, floor and charge skills are passed in and tested.
- [x] 15. **Clear counters**, shown on the unit cards: infantry beat cavalry, cavalry beat archers, archers beat infantry. **Done 2026-12-22:** shown on the unit cards ("beats cavalry").
- [x] 16. **Flank and rear attacks** do more damage and more morale harm. **Done 2026-12-21:** side x1.25, rear x1.5.
- [x] 17. **Morale**: steady, wavering, routing. Fear spreads; squads rally when safe. **Done 2026-12-21:** steady, wavering, routing and rallying, with fear spreading. Squads inside walls fight on.
- [x] 18. **Cavalry charge** with impact, then pull back and charge again. **Done 2026-12-21:** x2.2 after a run-up; infantry standing firm in front blunt it.
- [ ] 19. **Terrain**: high ground, woods and fords change the fight. **Partly done 2026-12-22:** woods, bog, hills, rocks, snow, sand and open field change arrows, charges and speed in open battles, the same for both sides (GROUND in rules.js). Fords and high ground inside one battle are still to do.
- [x] 20. **One lord ability per battle** (rally, charge, shield wall or volley), drawn from the lord's skill. **Done 2026-12-21:** Rally, Charge, Shield wall or Volley, once per battle, from the leading commander's first skill.
- [ ] 21. **Enemy lords fight by personality**: bold ones charge, cautious ones hold, cunning ones flank. No cheating bonuses. **Partly done 2026-12-21:** bold, careful and cunning plans in open battles; still to do: sieges, and careful is the weakest of the three.
- [x] 22. **Simple battle controls on a phone**: drag to move and face, double-tap to select all of a type, pause and give orders, 1x and 2x speed. **Done 2026-12-22:** pull a squad's flag to march it, two quick taps on a card order every squad of that kind, pause, 1x and 2x. Turning a squad to face a side by hand was left out: squads face the enemy by themselves.
- [x] 23. **Defending is as good as attacking**: place squads on walls and gates, with a sensible default layout. Defenders start in a fixed column by the hall in the old view. **Done 2026-12-22:** before a defence you see your own walls and platforms and can place squads yourself, let the game do it, or mix both; Automatic is the default.
- [x] 24. **Battle feel**: hit reactions, a horn when a side breaks, a short slow-down on the rout, and a results screen naming the best squad. **Done 2026-12-22:** a horn and a short slow-down when a squad breaks; the results screen shows losses by kind, the best squad and who ran.
- [x] 25. **Skill check test.** *Done when:* in even fights good orders clearly beat no orders, and no single trick wins every time. **Done 2026-12-21:** tests/battle-rules.cjs: good orders won 23 of 24 even fights, no orders 10 of 24. Scripted orders, not people.

## C. The first 15 minutes
A new player knows who they are and what they want.
- [x] 26. **Opening scene**: who you are, what you lost, what you want, in three short cards with your lord's portrait. **Done 2026-12-21:** three short cards from the lore for every lord, skippable.
- [x] 27. **A goal always on screen**, with a marker on the map. Tapping it moves the view there. **Done 2026-12-21:** goal box and map marker; tap to go there, one more tap on the place marches the army.
- [x] 28. **The Varnholt opening** for Aldmere lords: Ulric Varn asks for help, you march, you fight the Ravenhost. This needs Varnholt held by the Ravenhost, as in the lore; the review found it neutral. **Done 2026-12-21:** works for all 192 lords; Aldmere lords near it get Varnholt from the Ravenhost. Gap: the defenders are not drawn as the Ravenhost.
- [x] 29. **The first big choice**: return Varnholt to House Varn or keep it. Ulric remembers, and it changes what he does later. **Done 2026-12-21:** give it or keep it; it changes relations, gold and that clan's council vote.
- [ ] 30. **Teach by doing.** Wire `tutorial-script.js` and `adapt-tutorial.js`: move, fight, build, train, one step at a time, skippable. **Partly done 2026-12-21:** the "Learn to rule" quest line (game/quest-lines.js, 20 steps) teaches every part of the game with real actions and stays on the screen. Orders inside the 3D battle are only named, not shown step by step.
- [ ] 31. **Tune the first fight**: winnable, but careless play costs real losses (the review won 195 of 200 with no orders). **Partly done 2026-12-21:** first garrison is 70: with no orders 133 of 200 lived in the test; still needs real players. **Partly done 2027-01-01:** measured again without orders: 50 defenders cost about 22 of 200 men, 70 about 36, 90 about 47, all won. Left at 50, because a beginner who led badly lost up to 147 against 70.
- [x] 32. **A shared fallback opening** for any lord without a personal one: win back a named lost place of your clan. **Done 2026-12-21:** nearest free place of the lord's own empire.

## D. Clear menus and touch controls
Make it readable before strangers test it.
- [x] 33. **Top bar fits long names.** "Merrow" breaks as "Merro / w" at 390 px. *Done when:* the longest lord name reads cleanly at 390x844 and 844x390. **Done 2026-12-21:** one line; tested at three sizes.
- [x] 34. **Smaller top bar in portrait.** It takes about 145 of 844 px. Show what matters now; tap for the rest. **Done 2026-12-21:** 78 px at 390 wide (was about 145). Tap the stores for rates, morale and builders.
- [ ] 35. **Bigger buttons.** Many are under the 44 px target: close is 33x25, troop buttons are 42x29. Fix every panel. **Partly done 2026-12-21:** all panels, the top bar and prompts are at least 44 px; the old squad battle and siege buttons were not checked.
- [x] 36. **Split the Hall panel.** Upgrade, tax, morale, troops and forming armies share one long scroll. Give building, taxes and troops their own views. **Done 2026-12-22:** each job has its own screen now: building (game/builder.js), armies (game/army-sheet.js), taxes, family, court and council.
- [x] 37. **Bigger map labels**: names and garrisons are very small at the starting zoom. Hide the less important ones until you zoom in. **Done 2026-12-22:** on the 3D map names are 12 to 13 px on a dark plate and small places hide until you zoom in; villages show what they make.
- [x] 38. **Plain icons, not emoji**, using the finished `icons.js`, so they look the same on every phone. **Done 2026-12-22:** a small colour font with 77 drawings of our own; icons.js itself is not used. To be seen on a real iPhone.
- [x] 39. **Landscape layout**: put panels at the side so they do not cover half the city. **Done 2026-12-22:** on a phone held sideways, panels stand at the right side instead of covering the map.
- [x] 40. **Hints that match the screen.** In the review the city hint was still showing on the world map after leaving by script; check the Leave button too. **Done 2026-12-22:** town hints disappear when you leave the town.
- [ ] 41. **Accessibility**: wire `a11y.js` for larger text, colour-blind patterns and reduced motion. **Partly done 2026-12-22:** larger text (game menu), and rain respects reduced motion. Colours of the realms that are easy to tell apart: under Game, Picture and text (2026-12-31). **Partly done 2027-01-01:** calm motion and a light picture in the game menu (`ease.js`), for every page with 3D but the lord, store and hunting pages.
- [ ] 42. **Owner check: drag and pinch on a real iPhone** (old issue #67). All four drag directions and pinch worked in emulated touch on 2026-12-21.

## E. A rival with a face
- [x] 43. **Pick your rival** from the chosen lord's written enemies in `lore.js` bonds, with a fallback. **Done 2026-12-21:** lore enemy or rival from another empire, else the hardest neighbour.
- [x] 44. **The rival introduces themselves** early, with portrait and their own lines (wire `dialogue.js`). **Partly done 2026-12-21:** a letter with his own line; situation lines from dialogue.js are not used yet. **Done 2027-01-01:** lords shout a line by temper when they stand at your gate (`raids.js`, `dialogue.js`).
- [x] 45. **A first attack within about 10 minutes**, with warning and time to prepare. Now there is a 15-minute grace period, and after it only Aggressive rulers or realms at war march on you. **Done 2026-12-21:** first attack about 8 to 9 minutes in, with a 75 second warning.
- [x] 46. **Idle test.** *Done when:* a player who does nothing for 20 game minutes has been contacted and attacked. **Done 2026-12-22:** a player who did nothing for 20 real minutes got decisions, a letter and a mystery, and was attacked about every three minutes from minute 1.4 (tests/idle.py, run by hand).

## TEST 1. Is the start fun?
Stop and check before building more.
- [x] 47. **Private play log on the device** (wire `playlog.js`): time to first fight, first capture, and where people stop. Nothing is sent anywhere. **Done 2026-12-22:** "Your game so far" in the game menu: first battle, win, capture and crown, visits and time, only on the device, with a copy button.
- [ ] 48. **Real-phone check by the owner**: speed, heat, touch, text size.
- [ ] 49. **Five people play 20 minutes with no help.** Only a person can do this. Ask: what was your goal, what was confusing, do you want to know what happens next?
- [ ] 50. **Fix the top three problems, then repeat 7.3.**

## F. Act 1: win your crown
- [ ] 51. **Lord ambitions**: turn each lord's written wants into trackable goals (wire `goals.js`); hand-check all 192 lords. **Partly done 2026-12-21:** two ambitions per lord with checkable finish lines, all generated from the lore labels; nobody has hand-checked all 192.
- [ ] 52. **Rewards**: each goal pays renown, influence or a follower. **Partly done 2026-12-21:** 100 gold per goal, 150 for the gift.
- [x] 53. **Renown perks work.** The Kingdom tab says rank perks are not active yet. **Done 2026-12-22:** Baron trains 10% faster, Count leads one more army, Duke's envoys do 50% more, King earns 20% more (game/court.js).
- [x] 54. **Steady pressure**: all ruler styles threaten a weak or rich neighbour in their own way. **Done 2026-12-31:** `pressure.js`: tribute, deals, claims on villages, complaints about armies near the border, or a gift; the nearest neighbour who is neither friend nor enemy, one about every quarter of an hour.
- [ ] 55. **Rivals remember and return.** Opinions change with what you do; a beaten rival returns changed. Use our own opinion system, not the patented Nemesis mechanics. **Partly done 2026-12-21:** returns up to 4 times with more men and a line by personality.
- [x] 56. **Capture, ransom, release or recruit** beaten lords. No endless escapes. **Done 2026-12-22:** a beaten lord may be taken: ransom, free, offer a command or keep in the tower (game/court.js, court-ui.js). While held he leads no army.
- [ ] 57. **Fellow clans act**: they ask for help, answer yours, and compete for places. **Partly done 2026-12-22:** heads of the other clans ask for grain, men, gold, timber or your word; a clan you help twice puts 80 men on your wall when you are attacked (game/lands.js). They do not yet compete with you for places.
- [x] 58. **Reunite the empire**: progress bar, and the approved finish line of 80% of its towns and castles. **Done 2026-12-21:** 6 of 7 towns and castles counted for Aldmere; box shows progress.
- [x] 59. **The council**: wire `council.js`; vote on war, peace, land and trade. **Done 2026-12-22:** the council (game/moot.js): war, peace, levy, common purse, open fairs; five heads vote, each with a reason.
- [x] 60. **Win the crown** by council vote, with an ending screen that tells your story. Then continue or start again. **Done 2026-12-21:** works from title to crown in tests/act-one.py; ending card with a short summary. No illustration yet.
- [x] 61. **Losing is a story too**: a proper ending screen, and a comeback path if you still have an army or ally. **Done 2026-12-22:** when everything is lost, a relative finds you and a village takes you in with a small band (game/realm-life.js).
- [x] 62. **Heirs**: wire `dynasty.js` so a dead lord's heir carries on. **Done 2026-12-22:** when everything is lost, your lord dies and a relative leads on; the name, portrait and family follow. Old age is not used.
- [x] 63. **An opening for each of the other seven empires**, built on the same pattern from its own lore. **Done 2026-12-22:** the story is built from each empire's own lore, for all eight (friend, rival, first target, ambitions; tests/story.cjs). A hand-written opening per empire can still come later.
- [ ] 64. **Your realm fights with you**: allies send armies, and several lords can join into one host. Alliances give no military help today. **Partly done 2026-12-22:** your empire and allies at 40 relations or better answer a call to arms: one of their lords brings men who obey you for 15 minutes. Allies do not yet come unasked, and there are no joint hosts. **Partly done 2027-01-01:** the raid letter can ask an ally for guards, for one favour (`raids.js`).
- [ ] 65. **Lords have homes, purses and followings.** Rival armies all spawn at the capital from one treasury today. **Partly done 2026-12-22:** each lord now sets out from his own castle or town. Purses and followings of their own are still to do.

## G. City and economy with real choices
- [ ] 66. **Shorter building timers.** Tier 2 to 5 keeps now take 30 min, 3 h, 12 h and 48 h. Early tiers finish within a play session. No paid skips. Use the timings the owner approved on 2026-12-15 (issue #66) as the starting point: early 30 s, middle 2 to 12 min, advanced 20 to 60 min. **Partly done 2026-12-21:** build tiers now take 30 s, 2, 12, 30 and 60 minutes, and research 1 minute to 2 hours (issue #66 ranges). Costs and income are unchanged, so gathering is now the slow part (tasks 67 and 68).
- [ ] 67. **Clearer city choices**: fewer obvious builds, more either/or decisions. **Partly done 2026-12-21:** good spots (gold, up to +50%), farms and mines outside the walls, free moving, and family posts give real choices. Either/or buildings are still to do.
- [x] 68. **Rebalance income.** In the 30-day test a farm paid for itself in about 8 minutes and unspent gold passed 83,000. **Partly done 2026-12-21:** yields are five times higher, tax four times, plus harvests you tap to collect. Needs a check over a long game. **Done 2026-12-31:** `tools/campaign-sim.js` plays a sensible evening: all three stores stood full 46% of the time because every builder was busy. Now one more builder with every keep tier, and double shifts for material (never money): 8%. With four times as many farms and mines still 51%.
- [x] 69. **Things worth spending gold on**: mercenaries, gifts, bribes, feasts, grand buildings. **Done 2026-12-22:** feasts, hired companies at rising prices, a three-stage monument, calls to arms.
- [x] 70. **Taxes and laws that matter**: real consequences for high tax, and a few either/or laws. **Done 2026-12-22:** three laws with two answers each, both with a price; high tax already lowers happiness.
- [x] 71. **Places specialise**: a mine town, a farm village and a fort should each play a different role. **Done 2026-12-22:** the land decides: mine towns, farm villages, quarries, harbours, forts and hubs each send something in or speed training; shown in the Court panel and on the map.
- [x] 72. **Clan strengths and flaws**: wire `clan-traits.js` so clans play differently. **Done 2026-12-22:** each clan's strength and flaw from the lore change your numbers (game/lands.js); shown in the Court panel.
- [x] 73. **Commander skills that say "coming"**: finish or remove Field Surgeon and Plunderer, and check Siege Engineer and Scout everywhere. **Done 2026-12-22:** Field Surgeon saves part of the fallen after a win, Plunderer takes more loot.
- [ ] 74. **Veterans and gear**: wire `veterancy.js` and `gear.js` if TEST 1 shows armies need more attachment. **Partly done 2026-12-22:** armies that win become tested, veteran and elite: +2% damage per victory, up to 10%. Gear is not used.

## H. A living world
- [x] 75. **Events**: wire `events.js`. It has only 8; write at least 40, with real trade-offs and named lords in them. **Done 2026-12-22:** 40 written decisions with real prices, some risky, some with a consequence later, some only in one season (game/court.js). They wait while someone marches on you.
- [x] 76. **Quest chains**: wire the 7 in `quests.js`, one at a time, each playable to its end. **Done 2026-12-22:** the seven mysteries arrive by letter from the 15th minute, nearest first; steps need an army near a place; two endings each (game/deeds.js).
- [x] 77. **Seasons**: wire `seasons.js` so winter changes marching and food. **Done 2026-12-22:** a year is one hour: harvest, marching and the look of the land change (game/court.js, world3d.js, town3d.js). seasons.js itself is not used.
- [x] 78. **"While you were away" ends with one decision to make.** **Done 2026-12-22:** after time away, a decision follows the summary. **Gone 2026-12-24 (owner):** no time passes while you are away.
- [ ] 79. **News and letters**: wire `news.js` so you hear what other lords are doing. **Partly done 2026-12-22:** captures by other realms, wars and leagues are in the reports. Other rulers write to you about what you did (`game/letters.js`, 2026-12-31).
- [x] 80. **Monsters that look like monsters**: use the finished `art-monsters.js` in dens; let packs roam. **Partly done 2026-12-22:** the beast of the den, or the enemy lord's portrait, stands in the battle offer. Dens on the map keep their cave look. **Done 2026-12-31:** packs of eight kinds of beasts (`look/beasts.js`) roam near dens close to your land; beating one weakens the den.
- [x] 81. **Trade routes you can protect or raid**, shown on the map. **Done 2026-12-22:** your own routes with wagons, guards, robbers and an alarm (game/trade.js); robbing a realm's merchants costs relations.
- [x] 82. **The land matters**: volcano, canyons and frozen lakes affect travel or battle, or they are only scenery and say so. **Done 2026-12-22:** the land changes march speed, open battles (GROUND in rules.js) and what villages make; the volcano and canyons are scenery you cannot march through.
- [ ] 83. **Fog of war decision.** It is off at the owner's request. Test it on again once scouting matters; owner decides.
- [x] 84. **Spies**: wire `spies.js` once rivals and the council work. **Done 2026-12-22:** four jobs in the game menu: listen, steal, bribe gatekeepers, rumours, with the risk shown.

## I. Look and sound
- [x] 85. **Sound for big moments** in play: war horn, victory, letter arriving. **Done 2026-12-22:** horn, victory, defeat and coin sounds follow the messages. New music for the title, map, towns, battles, victory and defeat came the same day.
- [ ] 86. **One art style.** The title is painted, the map is painted relief, the city is dark and the 3D battles are plain low-poly. Bring colour and light closer together. **Partly done 2026-12-22:** battle buildings use the same materials as the 3D town of that empire. Ground and light still differ.
- [x] 87. **Brighter, more alive city**: smoke, people, day and night. It looks dark beside the map. **Done 2026-12-22:** the 3D town has daylight, night, people and chimney smoke.
- [x] 88. **Each empire looks different**: buildings, banners and soldiers. **Partly done 2026-12-22:** each empire's town has its own walls, roofs and tower tops in 3D. Soldiers and the battles do not yet. battles now use the stone, plaster, roofs and towers of the empire whose place it is. Soldiers still look alike. **Done 2026-12-22:** each empire's soldiers have their own helmets, shields, weapons, capes and horses in battle (DRESS in siege/view.js).
- [x] 89. **Map polish**: tree and rock sprites, flowing rivers, less grain up close. **Done 2026-12-22:** answered by the 3D map: trees, rocks, moving water, no grain up close.
- [ ] 90. **Damage shows**: buildings break and burn in sieges. **Partly done 2026-12-22:** a stormed town shows black houses and smoke for ten minutes. Buildings do not break during the battle itself.
- [x] 91. **Weather and season looks**: wire `atmosphere.js`. **Partly done 2026-12-22:** autumn leaves and winter snow on the 3D map and town; Rain, storms and snow since 2026-12-31 (`game/weather.js`), on the map, in towns, in battles and in Endless Waves.

## TEST 2. Is winning the crown fun?
- [ ] 92. **Five people play Act 1 to the end** over several days. Record where they stop and why.
- [ ] 93. **Long-run balance test**: many simulated campaigns, checking no empire always wins and none stalls. **Partly done 2026-12-22:** one run of 6 game hours with nobody playing: largest realm 31 of about 165 places, none wiped out, about 160 changes of hands an hour (tests/long-run.py). More runs with other lords are still to do. **Partly done 2026-12-31:** browser run of 3 game hours with a simple robot player: no realm above 25 of about 170 places, 380 changes of hands. Nobody attacked the player in that time. A run of 30 hours or more is still open. **Partly done 2027-01-01:** 3.1 game hours with a robot player: 8 raids on him, his castle never fell, largest realm 33 of about 175 places.
- [ ] 94. **Go or no-go.** If at least four of five want to keep playing, start milestone J. If not, improve milestones B, E and F and test again.

## J. Act 2: reunite the whole map
- [ ] 95. **The crown changes play**: as ruler you give orders to lords and set wars and laws instead of leading every fight. **Partly done 2026-12-22:** in the "One crown" panel you send all your realms to war on another, or call them back. Laws are at court. Giving single lords orders is still to do.
- [x] 96. **Whole empires join at once.** Beat or win over the ruler and most clans follow, so the end is not 150 separate sieges. **Done 2026-12-22:** hold the capital of a realm and all of it follows (game/reunion.js).
- [x] 97. **Peaceful ways to unite**: marriage, alliance, vassalage, council vote. *Done when:* a test campaign can reach the final ending mostly by peace, and another mostly by war. **Done 2026-12-22:** friendship, then a wedding or great gift, then a question with the chance and reasons shown. Simulated test: a peace run and a war run both reach the ending (tests/reunion.cjs).
- [x] 98. **Rival empires respond**: they ally against a player who grows too strong. **Done 2026-12-22:** from four realms on, the rest form a league and march on you.
- [x] 99. **Trouble at home**: unhappy clans plot, break away or back another claimant. **Done 2026-12-22:** a clan you refuse twice may plot: pay, arrest or ignore, and a failed plot costs you a place.
- [x] 100. **Ruler ambitions**: new goals per empire united, so there is always a next step. **Done 2026-12-22:** the goal box counts the realms, and the panel shows the next step for each.
- [x] 101. **The final ending**: one crown over the map, plus an early finish when the outcome is certain. **Done 2026-12-22:** the last crown, or an offer from the last one or two weak realms; the ending tells how you did it.
- [ ] 102. **Bigger map decision**: only if Act 2 feels cramped. 512 is planned but untested in a browser.

## K. Speed and phone release
Store fees need the owner's yes first.
- [ ] 103. **Measure on real phones**: 30 fps or better, heat, battery, memory. Every number so far comes from a computer.
- [ ] 104. **Split up `game.js`** (about 240 KB in one file) so changes are safer and two helpers can work at once. Do it in small steps alongside other work.
- [ ] 105. **Load faster**: a new player downloads about 2.9 MB before reaching the map. Load battle art and music when needed. **Partly done 2026-12-22:** the title page now needs about 1.1 MB instead of 2.0 (building pictures load later). The map still needs about 2.9 MB more.
- [x] 106. **Play offline**: add the planned offline worker. **Done 2026-12-22:** game/sw.js: always asks the network first, uses the stored copy when there is no connection.
- [x] 107. **Catch-up that is fair**: marching armies stand still while you are away; decide what continues and make sure you never lose a castle unseen. **Done 2026-12-22:** your marching armies arrive while you are away; rivals wait for you, so no place falls unseen. **Replaced 2026-12-24 (owner):** the campaign stands still while you are away.
- [ ] 108. **Wrap it as an app**, Android test version first.
- [ ] 109. **Privacy page, age rating, real screenshots and store text.**
- [x] 110. **Achievements**: wire `achievements.js`. **Done 2026-12-22:** 27 honours with a list in the game menu.
- [ ] 111. **Business model decision by the owner.** No pay-to-win and no paid timer skips.

## L. Multiplayer (proposed; owner has not confirmed)
Only after TEST 2.
- [ ] 112. **Goals ready for multiplayer**: point values, public or secret.
- [ ] 113. **Same result on every device**: replay checks and fixed maths.
- [ ] 114. **A server that runs the match.** Any monthly cost needs the owner's yes.
- [ ] 115. **Quick duel with a friend**, about 15 minutes.
- [ ] 116. **Crown race for 4 to 8 players**, with AI taking over anyone who leaves.
- [ ] 117. **Long campaign with friends** using Act 2.

## M. The whole game in 3D (owner asked for a feasibility study 2026-12-21; report: docs/redesign/3D-REPORT.md)

A working test is at `/game/lab3d/`: the real world and the owner's own castle in one 3D scene. Nothing below starts until the owner has seen the speed on his phone and says yes.

- [x] 118. **Feasibility test** in the real game world, with a speed test. **Done 2026-12-21:** game/lab3d.
- [x] 119. **3D town** in place of the painted one: same tiles, same cards and taps, buildings that grow by tier, people, day and night. **Done 2026-12-22:** game/town3d.js. Buildings change with each of the five tiers, people, smoke, day and night, realm colours. Switch back in the game menu. The owner's iPhone ran the test page at a steady 60 in all three views.
- [x] 120. **3D world map** behind the same rules: land, rivers, fog, borders, places, armies that march, tap and drag orders. **Partly done 2026-12-22:** mountains in the test page (game/lab3d): ranges with ridges, simulated rain erosion, rock layers, scree, snow by height and slope; simple distant trees, because thick forest drew 947k triangles and fell to 44 a second on his phone. **Done 2026-12-22:** game/world3d.js, world3d-land.js (made in a worker), gl3.js (one shared 3D picture). Same camera numbers, taps, routes, fog and borders as the painted map; the view always faces north.
- [ ] 121. **One scene**: zoom from the world into the town and into a battle without a loading screen; share models with the 3D battles.
- [x] 122. **Fallback**: phones that cannot run it keep the painted map. **Done 2026-12-22:** no WebGL, or the picture lost twice, falls back to the painted map; the menu switches too; slow phones get a softer picture.
- [ ] 123. **Retire the painted map** only when the 3D one passes every test the painted one passes.

## N. Owner requests, 2026-12-21 late evening

- [x] 124. **Reports list**: every battle, letter, city and world message, filters, unread badge, Show on the map, saved. **Done 2026-12-21:** game/reports.js.
- [x] 125. **City revamp, first part**, after a comparison with Kingdom Maker: picture cards in three groups, tap to place, good spots, harvests, move, remove, family posts, names and timers on the town. **Done 2026-12-21:** game/city-plan.js.
- [x] 126. **City revamp, second part**: walls and towers you place yourself, more defences, looks for each tier, town for each empire's style. **Done 2026-12-22:** walls are drawn with a finger, each empire has its own look, and in battle the attacked side shows exactly what was drawn (Fort.front, own() in settlement.js, curtain() in view.js). A better design holds bigger attacks: tests/own-walls.cjs. Then, the same day: 100 x 100 plots of open land for every town of yours, building without squares, walls that bend (tests/open-land.cjs).
- [x] 127. **Quest lines**: main story, tutorial and four side lines in one list. **Done 2026-12-21:** game/quest-lines.js, game/quest-ui.js.

## O. The Art of War (owner, 2026-12-22)
- [x] Every empire fights in its own way, fair in equal armies
- [x] Rival lords count, chase, avoid, gather, turn and tire; faults you can use; the insult
- [x] Smarter plans in battle, also for your side in a fight you skip
- [x] Fire raids on stores, hungry armies, double agents (2026-12-23)

## P. Battles that are fun to play (owner, 2026-12-22)
- [x] Slower fights, a camera that follows, impact, dust, sounds
- [x] One skill per squad after its weapon, warnings before the enemy uses his
- [x] Draw a march with your finger
- [x] A second skill for high ranks
- [x] Lords in sieges, duels at the gate
- [x] A quicker first ten minutes in town
- [x] Your lord on the field with his banner, duels like a film
- [x] Battlefields with hills, fords, bridges, woods, weather and night
