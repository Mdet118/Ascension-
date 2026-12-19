"""Pack the rendered town PNGs into one webp atlas + a JS manifest the game can load.
Usage: python3 tools/art/pack_atlas.py RENDER_DIR   -> game/art/town-atlas.webp, game/art/town-atlas.js
Each sprite is cropped to its visible pixels (shadow included); `ox,oy` is where the piece's ground centre (world 0,0,0) sits
inside the cropped sprite and `ppu` is pixels per tile, so the game can place a piece on a tile at any zoom."""
import sys, os, json
from PIL import Image
src = sys.argv[1]; meta = json.load(open(os.path.join(src, 'meta.json')))
names = list(meta.keys()); tiles = []
for n in names:
    im = Image.open(os.path.join(src, n + '.png')).convert('RGBA')
    # the shadow-catcher ground leaves a faint haze (alpha < ~20) over the whole frame: cut it so crops are tight
    al = im.getchannel('A').point(lambda v: 0 if v < 22 else v); im.putalpha(al); bb = al.getbbox()
    tiles.append((n, im.crop(bb), bb))
W = 1536; x = y = rowh = 0; pos = {}
for n, im, bb in tiles:
    if x + im.width + 2 > W: x = 0; y += rowh + 2; rowh = 0
    pos[n] = (x, y); x += im.width + 2; rowh = max(rowh, im.height)
H = y + rowh + 2
atlas = Image.new('RGBA', (W, H), (0, 0, 0, 0)); out = {}
for n, im, bb in tiles:
    atlas.alpha_composite(im, pos[n]); m = meta[n]
    out[n] = {'x': pos[n][0], 'y': pos[n][1], 'w': im.width, 'h': im.height, 'ox': round(m['ox'] - bb[0], 1), 'oy': round(m['oy'] - bb[1], 1), 'ppu': m['ppu']}
dst = os.path.join(os.path.dirname(__file__), '..', '..', 'game', 'art'); os.makedirs(dst, exist_ok=True)
atlas.save(os.path.join(dst, 'town-atlas.webp'), quality=88, method=6)
open(os.path.join(dst, 'town-atlas.js'), 'w').write('window.TOWN_ATLAS=' + json.dumps({'image': 'town-atlas.webp', 'w': W, 'h': H, 'sprites': out}, separators=(',', ':')) + ';\n')
print('atlas', W, H, os.path.getsize(os.path.join(dst, 'town-atlas.webp')) // 1024, 'KB')
