# The sample scene of Kingsward (2026-12-28)
Not part of the game. These scripts make a private copy of `game/` with the new look, for the owner's approval.

- `flora.py OUT [cells]` paints all 24 plants with Blender (Python package `bpy`). `atlas.py` puts them into `flora.webp`, draws the pencil versions and makes the softer grass.
- `troops.py OLD.json NEW.json` builds guards, archers and riders in the format of `look/troops.json`.
- `patch.py` changes a copy of `look.js`, `storymap.js`, `storymap-land.js`, `world3d-land.js`, `gl3.js` and `index.html`: thrown shadows, shores, sizes, spacing, border, one-line quest box. Every change is a pair (old text, new text), so it fails loudly if the game has moved on.
- `ulric.js` stands Lord Ulric on the map (`window.__ulric={x,y,yaw,go}`). His model and pictures are the owner's and are **not** in this repository; `light.py` made the light version from the full one.
- `shot.py ROOT OUT` takes the pictures; `dump.py` and `page.html` make the small page for a phone; `ptest.py` tries it.

Paths inside point to `/home/claude/kingsward`. Before any of this goes into the game: fewer triangles for soldiers (done 2026-12-28: about 150,000 on screen, 90,000 before), `tests/look.*`, and a check on real phones.
