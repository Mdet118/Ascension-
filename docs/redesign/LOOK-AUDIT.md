# What matches the look, and what does not

Made on 2026-12-28 by opening every main screen on a phone-sized page and comparing it with `STYLE-GUIDE.md`. **Keep** = fits. **Improve** = right idea, needs work. **Replace** = drawn or built anew. Nothing here has been changed yet.

## Campaign: the map
| Thing | Files | Verdict |
|---|---|---|
| Pencil land and the way it fills with colour | `look/look.js`, `*pen.webp`, `hatch.webp` | Keep |
| Kingsward and the other castles, towns, villages | `look/props.json`, `atlas.webp` | Improve: orange roofs are blotchy, walls bare |
| Trees, flowers, mushrooms, tufts, rocks, palms | `look/flora.webp` | Replace: coarse up close, mushrooms as big as trees |
| Plants of the other lands (snow, swamp, desert, embers, glowing groves) | `look/flora.webp` | Improve: same painter as the new trees |
| Animals | `look/critters.webp` | Improve: smaller; the hedgehog was the size of a soldier |
| Walking trees | `storymap.js` `treants` | Improve: they stood inside other trees; need the new leaves |
| Soldiers, archers, riders | `look/troops.json` | Replace: melted into one blue clump |
| Ground, shore, border line | `storymap.js`, `grass.webp` | Improve: scratchy grass, jagged lake, border like a river, sharp folds |
| Lamp posts | `look/look.js` `Lamps` | Improve: seemed to lie on the ground |
| Clouds | `look/look.js` `Clouds` | Improve: covered the castle |
| Quest box, season and world buttons | `story-ui.js`, `index.html` | Improve: one line instead of a box |

## Campaign: towns and battles
| Thing | Files | Verdict |
|---|---|---|
| Town inside | `town3d.js`, `city-art.js` | Improve: thin walls and small buildings beside the map's chunky castle; other trees |
| Placing buildings, lists, pages | `builder.js`, `town-screens.js` | Keep |
| Siege and field battle: ground, castle | `siege/view.js`, `siege/settlement.js` | Done 2026-12-29: towers, houses and keeps are cut from the map's own models (`look/kit.json`, `tools/look/kit`) |
| Siege and field battle: soldiers, engines | `siege/view.js`, `siege-engines.js` | Replace with the one set of soldiers |
| Battle orders and buttons | `siege/index.html` | Improve: right colours, small text |
| Duels | `siege/duelist.js`, `siege/heads.js` | Improve: heads far simpler than Ulric; keep the moves |
| Fishing and hunting | `wild3d/` | Improve: same trees and animals as the map |

## Endless Waves
| Thing | Files | Verdict |
|---|---|---|
| Castle, walls, ground, night light | `waves/models.js`, `waves/view.js` | Replace the models, keep the light |
| Zombies and night kings | `waves/models.js` | Improve: rounder, same build as the soldiers |
| The hero | `waves/models.js`, `waves/skins.js` | Replace: the player's own Lord |
| Cards, castle planner, result page | `waves/play.js`, `waves/plan.js` | Keep |

## Screens outside the two modes
| Thing | Files | Verdict |
|---|---|---|
| Main page | `hub.js`, `hub.css` | Replace the colours: dark navy and gold, the only dark place in the game. The pictures stay |
| Lord Hall, packs | `hall.js`, `hall.css` | Goes, see `NOBLES-AND-SAVES.md`; the Store takes its place |
| Choosing a lord | `lord-entry.js`, `lord-stage.js` | Improve: the page is right; the portraits are old clay heads |
| 192 portraits | `look/lords/` (247 pictures) | Improve: stay for rival lords, painted anew kingdom by kingdom |
| Small icons | `icons.js`, `look/hall/`, `look/looks/` | Keep |
| Kingdoms, reports, army, trade pages | `realm-book.js`, `reports.js`, `army-*.js`, `trade-ui.js` | Keep |
| Opening film | `film-3d.js` | Improve later: the new castle and Ulric in it |
| Link card and poster | `app/share.jpg` | Replace after the map |

## Order of work this suggests
1. Map: plants, soldiers, ground, castle (the sample scene does this for Kingsward and the plains).
2. The one set of soldiers into sieges, field battles and Endless Waves.
3. Castles and walls of the battles.
4. Main page in cream.
5. Portraits, film, posts.
