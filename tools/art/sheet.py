"""contact sheet of rendered PNGs: python3 tools/art/sheet.py OUTDIR kind -> OUTDIR/sheet_<kind>.png (rows: intact, damaged, ruin; columns: tier 1-5)"""
import sys, os
from PIL import Image
d, k = sys.argv[1], sys.argv[2]; cell = 300
im = Image.new('RGBA', (cell * 5, cell * 3), (112, 150, 100, 255))
for r, st in enumerate(['', '_dmg', '_ruin']):
    for t in range(1, 6):
        p = os.path.join(d, '%s_t%d%s.png' % (k, t, st))
        if os.path.exists(p):
            s = Image.open(p).resize((cell, cell), Image.LANCZOS); im.alpha_composite(s, ((t - 1) * cell, r * cell))
im.convert('RGB').save(os.path.join(d, 'sheet_%s.png' % k))
