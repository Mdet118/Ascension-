"""Pack the building PNGs (tools/art/buildings.py) into three atlases by state: game/art/b-ok.webp, b-dmg.webp, b-ruin.webp,
plus game/art/b-atlas.js (window.B_ATLAS). Damaged and ruin atlases can be loaded later than the intact one.
Sprite names are <kind>_t<tier>; per sprite: x,y,w,h in the atlas, ox,oy = ground anchor inside the crop, ppu = px per tile,
smoke = chimney smoke anchors as [dx,dy] px from that ground anchor (screen space, y down), up = tallest point above the anchor."""
import sys, os, json
from PIL import Image
src = sys.argv[1]; meta = json.load(open(os.path.join(src, 'meta.json')))
dst = os.path.join(os.path.dirname(__file__), '..', '..', 'game', 'art'); os.makedirs(dst, exist_ok=True)
W = 2048; out = {}
for key, suf in (('ok', ''), ('dmg', '_dmg'), ('ruin', '_ruin')):
    tiles = []
    for n, m in meta.items():
        base = n[:-len(suf)] if suf else n
        if (suf and not n.endswith(suf)) or (not suf and (n.endswith('_dmg') or n.endswith('_ruin'))): continue
        im = Image.open(os.path.join(src, n + '.png')).convert('RGBA')
        al = im.getchannel('A').point(lambda v: 0 if v < 22 else v); im.putalpha(al); bb = al.getbbox()
        tiles.append((base, im.crop(bb), bb, m))
    x = y = rowh = 0; pos = {}
    for n, im, bb, m in tiles:
        if x + im.width + 2 > W: x = 0; y += rowh + 2; rowh = 0
        pos[n] = (x, y); x += im.width + 2; rowh = max(rowh, im.height)
    H = y + rowh + 2; atlas = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sp = {}
    for n, im, bb, m in tiles:
        atlas.alpha_composite(im, pos[n]); ox, oy = m['ox'] - bb[0], m['oy'] - bb[1]
        sp[n] = {'x': pos[n][0], 'y': pos[n][1], 'w': im.width, 'h': im.height, 'ox': round(ox, 1), 'oy': round(oy, 1), 'ppu': m['ppu'], 'smoke': [[round(a - 0, 1), round(b, 1)] for a, b in m['smoke']], 'up': round(oy, 1)}
    atlas.save(os.path.join(dst, 'b-%s.webp' % key), quality=82, method=6)
    out[key] = {'image': 'b-%s.webp' % key, 'w': W, 'h': H, 'sprites': sp}
    print(key, len(sp), 'sprites', W, H, os.path.getsize(os.path.join(dst, 'b-%s.webp' % key)) // 1024, 'KB')
open(os.path.join(dst, 'b-atlas.js'), 'w').write('window.B_ATLAS=' + json.dumps(out, separators=(',', ':')) + ';\n')
