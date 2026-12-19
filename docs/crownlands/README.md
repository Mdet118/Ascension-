> **Historical reference.** This earlier build is preserved for comparison. Use the [current master plan](../../README.md#current-master-plan) for development decisions.

# Crownlands campaign overview

Open World and pinch out or choose Fit World. Tap a colored area to select its nearest holding, then Locate to return to terrain. Tap striped contested ground to inspect it directly. Unexplored positions still require scouting. An active friendly march shows a gold marker and a dotted path. A red diamond marks bandits in current sight.

## How the map works

Each capital, mapped rival seat, town and hub spreads influence along passable routes. Equal travel distances between different kingdoms produce contested ground. A new town or hub can shift the frontier. Influence does not transfer ownership, spend resources, block routes or change AI land totals. The existing territory records remain authoritative.

The overview projects the original 48 × 48 Crownlands onto curved terrain. The saved map, terrain barriers, bridges, passes and pathfinding remain unchanged. Two reversible passes in atlas-art.js map between world coordinates and screen positions. The projected paper and province layers are cached independently. Only the public fixed geography is used for the relief. Older procedural worlds retain their neutral chart.

## Review captures

Chromium 156 on Linux, touch emulation at 390 × 844, paused on Day 1. These are gameplay captures from edf4472. Physical iPhone and Safari checks remain outstanding.

[10 kingdoms](10.png) · [100 kingdoms](100.png)

Run `node tests/provinces.cjs` for influence and projection tests and `python -u tests/political.py` for browser checks.

## Heraldry

[View all 101 original flag designs](flags.png). The royal crown uses the player color. Each rival has one of ten field divisions and one of ten charges, assigned using its persistent faction index. Map banners, settlement flags and the diplomacy list share the same cached artwork. The designs require no external assets and add no fields to saves. The contact sheet includes the extra rival supported in legacy campaigns.

## Visibility and outposts

Fog of war starts off. Use Settings → Fog of war to restore it. This preference is local to the browser and applies across save slots. Viewing terrain and previewing marches do not grant exploration or write enemy sightings. Confirmed orders chart the route in the existing known-region list so the march stays valid across saves and fog changes. Scouting, exploration rewards, bandit spawning and settlement visibility still use actual campaign progress.

A staffed war camp extends Crownlands influence while a friendly army is stationed there. When the last force departs, the flag dims and extra influence recedes. War camps do not grant permanent ownership. Select a clear, staffed camp on an active deposit in World for Camp → Hub, or use Kingdom → Frontier on eligible land for Camp → Town. Conversion replaces the defense bonus, requires confirmation and charges the usual construction cost once. Canceling keeps the camp.

## World army controls

Select an army, then press and hold a region for half a second in Terrain or Territories. Release and tap a command. A drag or pinch cancels the hold. The simulation keeps its current speed.

* Move sends the selected force to a reachable region. Patrol travels back and forth between the current region and the target. Patrol endpoints survive a save and reload.
* Hold stops at the army's current region. Retreat orders a march back to the capital. Both can withdraw the selected force from a bandit encounter.
* On visible bandits, Attack and Surround replace movement actions. Surround uses the normal attack cost and adds two damage per round while another staffed friendly army remains stationary in an adjacent region. It does not move the supporting army. If the target moves before confirmation, reopen the menu to choose again.
* City raid orders and the existing Send Army picker remain available. Rival kingdoms are outside the scope of bandit encounters.
