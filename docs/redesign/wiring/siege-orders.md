# Standalone siege trial v8

Run game/siege/ independently. The campaign save is read only. Attack/Defend is a trial switch. No campaign battle entry point changed.

Siege.trial(Siege.create(side)) initializes continuous combat. The original discrete wave API remains available for legacy callers. The trial uses two scripted reinforcement arrivals per side, with Merrow and Ravenhost lore names. Times, counts, damage, cooldowns and distances are GUESS tuning. Mounted engines get the requested 30% over ground range. No upgrade level curve yet. The two gold circles are breaches on the approached outer wall. Catapults also attack the inner center barrier. Other wall meshes are scenery. AI orders stop at the end of battle.

## Proposed campaign wiring

Derive the player side and commander flags from the encounter. Replace timed trial entries and templates with real marching armies, their remaining travel times, formations and senders. Keep allied formations outside manual controls. Persist survivors exactly once. Derive field scenery from the encounter tile in the world map, including woodland and desert. Field encounters will need their own victory rules without gates, ladders or a keep. No field encounter adapter is installed yet.

## Checks

Run node tests/siege-orders.cjs and python tests/siege-prototype.py with Chromium and Playwright. The browser test injects a time jump solely in the test page. Check one-handed drag, pinch and long battles on physical phones before campaign rollout.
