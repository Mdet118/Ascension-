# What hangs on the nobles, and how every save is carried over

Made on 2026-12-28 for stage 2 of ONE GAME. The collection part was carried out on 2026-12-31 (`Purse.settle` in `game/purse.js`). Different from the plan: outfits, wings and capes do not fit the new Lord and are paid back in full; five old nobles stay as champions instead of being paid back. Commanders and the Campaign save are still a plan.

## Three different things are called "noble" or "lord"
1. **The collection** (Lord Hall, packs, gear, skills, levels). Used by Endless Waves, and its worn gear by the player in Campaign sieges. **This goes.**
2. **The lords of the story**: 192 people in `lore.js` who rule clans and kingdoms, write letters, are rivals and fight duels. **They stay.**
3. **Commanders** in the Campaign, hired in the Tavern, who lead armies and gain levels up to 30. **Every army gets a plain captain instead**; the player's own Lord may ride with one army.

## Where the code depends on it
| Files | What they use | What happens |
|---|---|---|
| `purse.js` | crowns, seals, 26 nobles, gear, skills, packs, looks | Splits: crowns, looks, store purchases and daily limits stay. Nobles, gear, skills, seals and packs become read-only, then go |
| `hall.js`, `hall.css` | the Lord Hall and pack pages | Replaced by My Lord, Champions and Store |
| `hub.js` | tabs, store, crowns | Tab "Lords" becomes "My Lord" |
| `waves/play.js` | choice of noble, trial of a noble, seals after a night | Chooses the Lord or a champion; crowns only |
| `waves/rules.js` | weapon, qualities, ultimates of a noble | The rules stay, fed by the Lord's or champion's fixed values |
| `waves/view.js`, `models.js`, `skins.js` | looks of the hero | New bodies, same sockets for looks |
| `siege/campaign.js` | `Purse.lordGear`: up to 30% more health and damage | Falls away. Sieges must be weighed again (stage 6) |
| `game.js`, `till.js` | crowns and purchases | No change |
| `commanders.js`, `army-screen.js`, `army-sheet.js`, `army-manage.js`, `send-army.js`, `warband.js`, `warbook.js`, `adapt-military.js` | a commander for each army | Generic captain per army; army name, banner and veteran ranks take over |
| `dynasty.js` | marriage, children, death | Not used by the live game; stays unused |
| `reunion.js`, `reunion-ui.js`, `goals.js`, `story.js` | a wedding is one of two ways to bind a realm; some lords have a marriage as their goal | The other way (a gift) stays. Goals of the kind "marry" already turn into "ally" |
| `court.js`, `alliance-talk.js`, `lore.js`, `treaties.js` | weddings in stories and talk | Stay as stories; the `marriage-pact` in `treaties.js` goes |
| `tutorial-script.js`, `tips.js`, `support.js`, `descriptions.js`, `whats-new.js`, film and posts | words | Written anew, "192 nobles" goes |
| Tests: `purse.cjs`, `hall.py`, `gear.cjs`, `waves.*`, `siege-lords.py`, `battle-skills.py` | the old rules | Changed together with the code, never switched off |

## What is saved on a player's device
| Key | Holds | Plan |
|---|---|---|
| `ascension-hall` | crowns, seals, nobles, gear, skills, looks, daily limits, store purchases | Copied first, then converted (below) |
| `ascension-redesign-save` | the Campaign, version 2 | Version 3: `K.commanders` stays readable; each army keeps its men, name and place |
| `ascension-waves-run` and similar | a night in progress | Played to its end with the old hero, then new rules |
| `ascension-waves-castles`, `-sum`, `-board`, `-id`, `-set` | castles, records | No change; a new season starts on the public board |
| `ascension-till` | the code that proves purchases | Never touched |
| settings (`-sound`, `-text`, `-drawn`, …) | choices | No change |

## How `ascension-hall` is converted
1. The whole old text is written to `ascension-hall-before` and stays there. If anything fails, the old one is used and the player loses nothing.
2. **Crowns, looks, purchases and daily limits are carried over exactly.**
3. Everything that goes is paid back in crowns. Values the owner agreed to on 2026-12-28:

| | Common | Uncommon | Rare | Legendary |
|---|---|---|---|---|
| Noble | 15 | 40 | 100 | 250 |
| Gear or skill | 10 | 25 | 60 | 150 |

   One quarter of the shop price (`PRICE` in `purse.js`), for the first copy; further copies are worth what they give today as spare seals. Ten seals = 10 crowns.
   **Why not the full price:** almost everything came from free packs, and the purse does not remember which noble was bought with crowns. A full refund would hand out thousands of crowns.
   No crowns have been sold for money up to now: no store is open and no keys are in `till.js`. So nobody can lose money he spent. If a store opens before this change, bought crowns must be tracked first.
4. Every player gets **Ulric** as the free first champion. Whoever owned one of the four legendary nobles (Aldous Wren, Bjarki Brannoc, Leyla Idrani, Aurel Pyreth) also gets a look for his Lord that recalls that noble, free.
5. A page tells the player once, in plain words, what he had and what he got.

## How the Campaign save is converted
- Commanders become captains with the same names; the army keeps the bonus it had until the campaign ends, so a running war does not turn against the player.
- Captured lords stay captured: they are people of the story.
- A binding by marriage that already exists stays valid.
- `save-migrate.js` gets the step 2 to 3. An unreadable save is set aside as today (`-unreadable`), never erased.

## Before stage 2 begins
- Tests with saves from every version since `fresh.js`: empty, rich, broken, half a campaign, a night in progress.
- Done on 2026-12-28: the owner said yes to the refund values, and marriage is gone from uniting the realms (`reunion.js`: `oath` or `gift`; a `wedding` in an older save stays valid).
