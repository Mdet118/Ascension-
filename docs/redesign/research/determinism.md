# Determinism audit

Run node tests/determinism.cjs for two identical seed 7 command streams and a seed 11 control. Compare six SHA-256 save snapshots across 240 quarter-second ticks. Uses the generated world fixture and a fixed savedAt. Input commands launch a scout and change tax. No renderer or complete multiplayer replay is covered.

At PR #326, grep -nHE 'Math\.random|Date\.now' game/*.js slice/*.js sim-core.js found no matches in kingdoms, life, economy, scouts, terrain, places, squads, city or sim-core.

- game/game.js line 846 and slice/slice.js line 323 use Math.random for wandering enemy destinations. Replace with an authoritative seeded stream before replaying map orders.
- game/dialogue.js line 129 defaults to Math.random. Inject the seeded stream for shared narrative.
- game/game.js lines 1189, 1207–1209 and slice/slice.js lines 454 and 464 use random visual effects. Keep those out of authoritative snapshots.
- game/game.js lines 1579, 1603, 1615, 1617, 1629 and 1642 use Date.now for notifications, save timestamps, away time and menu timing. Record approved away duration as a command when it changes the sim.

Still open: cross-engine floating point, client command ordering and long-duration battles.
