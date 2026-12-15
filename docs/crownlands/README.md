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
