# Entered campaign battles

The hall loads siege/campaign.js on realm entry. It adapts only the viewed campaign encounter in Squads.step. Existing unattended, failed WebGL launch, and direct game/index.html developer sessions retain the original resolver. The campaign owns the result, XP, retreats, and settlement capture. The overlay returns counts by original squad, with large formations represented by weighted figures, then calls finishBattle and saveGame once. Use Return to campaign on the result screen. In-progress battles are not saved.

Encounter routing uses the actual place and City data for sieges, a single timber enclosure for villages, and the world tile near the clash for field encounters, dens and camps. The other walled settlements share a stone perimeter around campaign buildings. Fort tests use City.create's generic layout. The current world generator does not create a separate fort kind. Field presets use Terrain.generate(7,192). The deployment strip at local z 2–18, gate strength, unit damage, formation spacing and camera tuning are GUESS values.

The standalone trial retains test-side selection and scripted reinforcements. Entered encounters lock the player side, take campaign lineups, and have no scripted arrivals. Actual traveling allies are not connected yet. Engines are battle equipment rather than inventory, axemen are grouped as infantry. Commander attack, armor, range and siege modifiers carry over. This does not implement every legacy morale or charge rule. No native phone verification.

Test with the Node suite, tests/campaign-combat.py against an isolated browser profile at the root, and tests/siege-field.py against the trial. Inject encounters and advance the clock in the harness only.
