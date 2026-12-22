# Can the whole game be 3D? (2026-12-21)

**Short answer: yes, and the game is closer to it than it looks.** What is not known yet is the speed on the owner's iPhone; the test page answers that.

## What was tested
`game/lab3d/` draws the real 384 x 384 world and the player's real castle (from the save) in one scene, with zoom from the whole world to the street.

| View | Triangles drawn | Draw calls |
|---|---|---|
| Whole world | about 110,000 | about 40 |
| Countryside | about 160,000 | about 30 |
| Castle | about 150,000 | about 25 |

That is a light load by phone standards, but the test computer has no graphics chip, so the speed itself has to be read on a phone (Speed test button).

## Why it is feasible
- The rules do not know how they are drawn. World, economy, armies, story and saves stay as they are.
- three.js is already in the game for the battles. No new download, no cost.
- The land already has real heights; the test uses them unchanged.
- The town is stored as tiles, so the 3D town is built from the same save.

## What it costs
| Part | Work | Risk |
|---|---|---|
| Town in 3D | medium | low: self-contained, biggest visible gain |
| World map in 3D | large | medium: fog, borders, labels, trails, marching armies and every tap must be redone and tested |
| Joining town, map and battle | medium | medium: phone memory, one scene instead of two |
| Models and looks for 15 buildings x 5 tiers x 8 empires | large, can be spread out | low |

## Risks
- Phone memory. iPhones close pages that use too much. Keep one 3D scene, few pictures, and close the battle scene when it ends.
- Battery and heat: draw fewer pictures a second when nothing moves.
- Old phones: keep the painted map as a fallback.

## Recommended order
1. Speed on the owner's phone (30 a second or more in all three views = go).
2. Town in 3D. 3. World map in 3D beside the painted one, switchable. 4. Join the scenes. 5. Retire the painted map.
