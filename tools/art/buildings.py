"""Ascension building set (stage 8a): every city building, tiers 1-5, in three states (intact, damaged, ruin) -> transparent PNGs.
Run:  python3 tools/art/buildings.py OUTDIR [name-filter ...]     e.g.  ... out house_t3 wall
Names are  <kind>_t<tier>  /  <kind>_t<tier>_dmg  /  <kind>_t<tier>_ruin .  meta.json also records chimney smoke anchors.
Tier language (same as game/city-art.js): 1 wattle + thatch, 2 timber frame + shingle, 3 stone + red tile + chimney,
4 dressed stone + slate + smoke, 5 white stone + blue roof + gold ridge.
Damage is built from the same objects: scorch marks, a hole cut through the roof with charred rafters, a bite out of the stone,
fallen debris. Ruin replaces the building with broken wall stumps, rubble, charred beams and ash."""
import sys, os, math, json, random, time
sys.path.insert(0, os.path.dirname(__file__))
import render_town as R
from render_town import (bpy, bmesh, Vector, box, gable, cyl, beam, door, window, chimney, barrel, crate, front_timber, mat, C, M, obj_from)
from mathutils import Quaternion
from bpy_extras.object_utils import world_to_camera_view

R.S = 384; R.SCALE = 3.7
KSCALE = {'house': 2.8, 'well': 2.2, 'garden': 2.8, 'tavern': 3.1, 'barracks': 3.1, 'academy': 3.4, 'warehouse': 3.1, 'lumbermill': 3.1, 'mine': 3.2, 'quarry': 3.3, 'farm': 3.4, 'hall': 3.9, 'watchtower': 3.5, 'wall': 2.4, 'wallv': 2.4, 'gate': 3.2, 'gatev': 3.2, 'field': 2.9, 'yard': 2.6, 'site1': 2.6, 'site2': 2.6, 'site3': 2.8, 'prop_hay': 2.0, 'prop_logs': 2.2, 'prop_stone': 2.0, 'prop_cart': 2.4, 'prop_barrels': 1.8, 'prop_dummies': 2.2}
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'
FILTER = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)

CREATED = []
_orig = R.obj_from
def _track(bm, name, material, smooth=False):
    o = _orig(bm, name, material, smooth); CREATED.append(o); return o
R.obj_from = _track

EX = {}
def X(k):
    if k not in EX:
        EX[k] = {
            'ashlar': lambda: mat('ashlar', C('#b4b0a4'), .9, .9, 10, col2=C('#7c786e')),
            'white': lambda: mat('white', C('#ece8dc'), .9, .5, 12, col2=C('#bdb7a6')),
            'blueroof': lambda: mat('blueroof', C('#3f6fa8'), .5, .7, 45, col2=C('#223e66')),
            'gold': lambda: mat('gold', C('#d9b24a'), .35, .2, 1, noise=False),
            'wheat': lambda: mat('wheat', C('#d8b64c'), .95, .9, 60, col2=C('#a98a30')),
            'soil': lambda: mat('soil', C('#6a4a2c'), 1, .9, 40, col2=C('#42301c')),
            'hay': lambda: mat('hay', C('#d4b45a'), 1, 1, 50, col2=C('#9a7e34')),
            'char': lambda: mat('char', C('#231d18'), 1, .6, 30, col2=C('#0e0b09')),
            'ash': lambda: mat('ash', C('#4c4640'), 1, .6, 25, col2=C('#2a2622')),
            'water': lambda: mat('water', C('#5fa9c8'), .1, 0, 1, noise=False),
            'leaf': lambda: mat('leaf', C('#3e7a52'), 1, .5, 20, col2=C('#1f4a30')),
            'flowerR': lambda: mat('flowerR', C('#d8504a'), .8, 0, 1, noise=False),
            'flowerY': lambda: mat('flowerY', C('#e8c84a'), .8, 0, 1, noise=False),
            'flowerP': lambda: mat('flowerP', C('#d88ab0'), .8, 0, 1, noise=False),
            'ore': lambda: mat('ore', C('#5a5560'), .6, .8, 18, col2=C('#2a2830')),
            'rock': lambda: mat('rock', C('#8a7f72'), .95, 1.1, 7, col2=C('#4e463c')),
            'cloth': lambda: mat('cloth', C('#a8322a'), .9, .2, 20, col2=C('#6a1c18')),
            'rope': lambda: mat('rope', C('#b89a62'), 1, 0, 1, noise=False),
        }[k]()
    return EX[k]
def MT(k):
    return X(k) if k in ('ashlar', 'white', 'blueroof', 'gold', 'wheat', 'soil', 'hay', 'char', 'ash', 'water', 'leaf', 'flowerR', 'flowerY', 'flowerP', 'ore', 'rock', 'cloth', 'rope') else M(k)

ST = {1: dict(wall='plaster', roof='thatchM', base='dirt'), 2: dict(wall='plaster', roof='shingle', base='stone'),
      3: dict(wall='plaster', roof='tile', base='stone'), 4: dict(wall='ashlar', roof='slate', base='ashlar'),
      5: dict(wall='white', roof='blueroof', base='white')}
DMG = False
INFO = None
def new_info():
    return {'roofs': [], 'walls': [], 'fronts': [], 'smoke': [], 'w': 1., 'd': .8, 'tall': .5, 'wallmat': 'stone', 'roofmat': 'tile', 'kind': 'b', 'stump': .25}

def B(x, y, z, w, d, h, m, name='box'):
    """box with material key or material object"""
    o = box(x, y, z, w, d, h, MT(m) if isinstance(m, str) else m, name); return o
def CY(x, y, z, r, h, m, seg=20, r2=None, name='cyl'):
    return cyl(x, y, z, r, h, MT(m) if isinstance(m, str) else m, seg, r2, name)
def BM(x1, y1, z1, x2, y2, z2, t, m):
    return beam(x1, y1, z1, x2, y2, z2, t, MT(m) if isinstance(m, str) else m)
def smoke_at(x, y, z): INFO['smoke'].append((x, y, z))

def roof(x, y, z, w, d, h, over, key, t, ridge_x=True, name='roof'):
    o = gable(x, y, z, w, d, h, over, MT(key), name, ridge_x)
    W, D = w + 2 * over, d + 2 * over
    INFO['roofs'].append((o, x, y, z, W, D, h, ridge_x)); INFO['roofmat'] = key
    if t == 5:
        if ridge_x: B(x, y, z + h, W + .12, .05, .035, 'gold', 'ridge')
        else: B(x, y, z + h, .05, D + .12, .035, 'gold', 'ridge')
    return o

def flue(x, y, z, t, h=.4):
    cm = 'stone' if t < 4 else 'ashlar'; B(x, y, z, .17, .17, h, cm, 'chimney'); B(x, y, z + h, .22, .22, .05, 'stoneL', 'chimney cap')
    if t >= 3: smoke_at(x, y, z + h + .06)
    elif t == 2: smoke_at(x, y, z + h + .06)

def banner(x, y, z, h=.45, col='cloth'):
    BM(x, y, z, x, y, z + h, .02, 'woodD'); B(x + .09, y, z + h * .55, .18, .015, h * .42, col, 'banner')

def body(t, w, d, x=0, y=0, storeys=1, sh=.4, rh=.5, door_x=-.25, nwin=2, ridge_x=True, over=.14, tim=True):
    """a gabled building. returns roof z. tiers pick wall/roof material; t3+ with two storeys has a stone ground floor."""
    s = ST[t]; z = 0
    B(x, y, 0, w + .08, d + .08, .05, s['base'] if t > 1 else 'dirt', 'plinth')
    z = .05
    for i in range(storeys):
        low = (i == 0 and storeys > 1 and t >= 3)
        wm = s['base'] if low else s['wall']
        ow = .0 if i == 0 else .06
        o = B(x, y - ow / 2 * 0, z, w + ow, d + ow, sh, wm, 'wall'); INFO['walls'].append(o)
        INFO['wallmat'] = wm
        if t <= 3 and not low and tim: front_timber(x, y - d / 2 - ow / 2, z + .01, w * .97, sh - .02, .03 + .004 * t, cross=(t >= 2))
        if i == 0:
            door(x + door_x * w / 1.0, y - d / 2, z, .2 if t < 4 else .22, sh * .72 if storeys == 1 else sh * .8, arch=True)
            for k in range(nwin): window(x + (door_x * -1 if nwin == 1 else (-.25 + k * .5) * w + .0) * (1 if nwin == 1 else 1) + (0 if nwin == 1 else .0), y - d / 2, z + sh * .3, .12)
        else:
            for k in range(2): window(x + (-.26 + k * .52) * w, y - d / 2 - ow / 2, z + sh * .28, .12)
        z += sh
        if i + 1 < storeys: B(x, y, z, w + .1, d + .1, .03, 'woodD' if t < 4 else 'stoneL', 'ledge'); z += .03
    roof(x, y, z, w + (.06 if storeys > 1 else 0), d + (.06 if storeys > 1 else 0), rh, over, s['roof'], t, ridge_x)
    INFO['w'] = w; INFO['d'] = d; INFO['tall'] = z + rh; INFO['fronts'].append((x, y - d / 2, z * .5, w, z))
    return z

# ------------------------------------------------------------------ buildings
def b_house(t):
    w, d = [(.85, .7), (.95, .78), (1.05, .85), (1.12, .9), (1.2, .95)][t - 1]
    sh = [.36, .46, .34, .36, .4][t - 1]; rh = [.5, .55, .6, .62, .66][t - 1]
    z = body(t, w, d, storeys=1 if t < 3 else 2, sh=sh, rh=rh, door_x=-.26, nwin=1, over=.14)
    if t >= 2: flue(w * .3, d * .08, z + rh * .45, t, .35 + .03 * t)
    if t >= 2:
        roof(0, -d / 2 - .05, z - .02, .3, .12, .2, .03, ST[t]['roof'], t, ridge_x=False, name='dormer'); B(0, -d / 2 - .02, z + .02, .15, .05, .13, ST[t]['wall']); window(0, -d / 2 - .06, z + .04, .07)
    if t >= 4: roof(-w * .32, -d / 2 - .04, z - .02, .26, .1, .2, .03, ST[t]['roof'], t, ridge_x=False, name='dormer2')
    if t == 5:    # bay tower with blue cone, gold finial
        CY(-w / 2 - .02, -d / 2 + .08, .05, .17, z + .1, 'white', 20); CY(-w / 2 - .02, -d / 2 + .08, z + .15, .21, .4, 'blueroof', 20, r2=.0); CY(-w / 2 - .02, -d / 2 + .08, z + .52, .012, .15, 'gold', 6)
    barrel(w / 2 + .12, -d / 2 + .05)
    if t >= 2: crate(-w / 2 - .12, -d / 2 + .05)
    if t == 1: B(.15, d / 2 + .12, 0, .5, .2, .02, 'soil');

def b_hall(t):
    """the keep, as a little castle: courtyard, curtain wall with a gatehouse, a central keep, corner towers from tier 3"""
    s = ST[t]; W, D = 1.5, 1.2
    stone = {1: 'wood', 2: 'stone', 3: 'stone', 4: 'ashlar', 5: 'white'}[t]; cap = 'stoneL' if t < 5 else 'white'
    B(0, 0, 0, W + .1, D + .1, .03, 'dirt', 'courtyard')
    wh = [.34, .3, .36, .4, .44][t - 1]       # curtain wall height
    # curtain wall: back and sides full, front with a gatehouse in the middle
    def wallbox(x, y, w, d, name):
        o = B(x, y, .03, w, d, wh, stone, name); INFO['walls'].append(o)
        if t == 1:
            return
        B(x, y, .03 + wh, w, d * .9, .04, cap, 'walk')
    if t == 1:
        for i in range(15):
            xx = -W / 2 + (i + .5) * W / 15
            for yy in (D / 2, -D / 2):
                if yy < 0 and abs(xx) < .17: continue
                CY(xx, yy, .03, .045, .38, 'wood', 8); CY(xx, yy, .41, .045, .1, 'wood', 8, r2=.004)
        for i in range(10):
            yy = -D / 2 + (i + .5) * D / 10
            for xx in (-W / 2, W / 2): CY(xx, yy, .03, .045, .38, 'wood', 8); CY(xx, yy, .41, .045, .1, 'wood', 8, r2=.004)
    else:
        wallbox(0, D / 2, W, .1, 'back'); wallbox(-W / 2, 0, .1, D, 'left'); wallbox(W / 2, 0, .1, D, 'right')
        wallbox(-.5, -D / 2, .5, .1, 'frontL'); wallbox(.5, -D / 2, .5, .1, 'frontR')
        for xx in (-.5, .5):
            for i in range(3): B(xx - .17 + i * .17, -D / 2 - .035, .03 + wh + .04, .09, .04, .07, cap, 'merlon')
    # gatehouse with arched door in the middle of the front
    gh = wh + .22
    B(0, -D / 2, .03, .36, .22, gh, stone if t > 1 else 'wood', 'gatehouse'); INFO['walls'].append(INFO['walls'][-1] if INFO['walls'] else None) if False else None
    B(0, -D / 2 - .11, .03, .24, .03, .24, 'woodD', 'gatedoor'); CY(0, -D / 2 - .112, .27, .12, .03, 'woodD', 18).rotation_euler = (math.radians(90), 0, 0)
    if t >= 2:
        for i in range(3): B(-.12 + i * .12, -D / 2 - .09, .03 + gh, .08, .05, .07, cap, 'merlon')
        B(0, -D / 2, .03 + gh, .4, .24, .03, cap, 'cap')
    else:
        roof(0, -D / 2, .03 + gh, .3, .2, .16, .05, s['roof'], t, True, 'gatecap')
    # the keep: a square tower in the middle-back, taller with the tier
    kw = .6 + .02 * t; kh = .55 + .1 * t; ky = D * .12
    ko = B(0, ky, .03, kw, kw, kh, stone if t > 1 else 'plaster', 'keep'); INFO['walls'].append(ko); INFO['wallmat'] = stone
    if t == 1: front_timber(0, ky - kw / 2, .05, kw, kh - .05, .035)
    B(0, ky, .03 + kh, kw + .1, kw + .1, .05, cap if t > 1 else 'woodD', 'corbel')
    if t == 1: roof(0, ky, .08 + kh, kw, kw, .34, .08, s['roof'], t, True, 'keeproof')
    else:
        for i in range(4):
            for sy in (-1, 1): B(-kw / 2 - .02 + i * (kw + .04) / 3, ky + sy * (kw / 2 + .02), .08 + kh, .1, .06, .1, cap, 'merlon')
            for sx in (-1, 1):
                if 0 < i < 3: B(sx * (kw / 2 + .02), ky - kw / 2 + i * kw / 3, .08 + kh, .06, .1, .1, cap, 'merlon')
        if t >= 4: roof(0, ky, .08 + kh + .02, kw - .08, kw - .08, .28 + .03 * t, .04, s['roof'], t, True, 'keeproof')
    for k in range(2): window(-.12 + k * .24, ky - kw / 2, .03 + kh * .5, .1)
    B(0, ky - kw / 2 - .005, .03 + kh * .2, .001, .001, .001, 'iron')
    # corner towers (round, conical roofs) from tier 3; tier 2 has square corner posts
    if t >= 3:
        for sx in (-1, 1):
            for sy in (-1, 1):
                tx, ty = sx * (W / 2), sy * (D / 2); th = wh + .38 + .04 * t
                CY(tx, ty, .03, .14, th, stone, 20, r2=.13)
                cone = CY(tx, ty, .03 + th, .18, .36 + .03 * t, 'tile' if t == 3 else 'slate' if t == 4 else 'blueroof', 20, r2=.0)
                if sy > 0: INFO['roofs'].append((cone, tx, ty, .03 + th, .5, .5, .36, True))
                if t == 5: CY(tx, ty, .03 + th + .36 + .03 * t, .012, .14, 'gold', 6)
    elif t == 2:
        for sx in (-1, 1):
            for sy in (-1, 1): B(sx * W / 2, sy * D / 2, .03, .2, .2, wh + .14, stone, 'post'); B(sx * W / 2, sy * D / 2, .03 + wh + .14, .24, .24, .04, cap, 'postcap')
    # banners and details
    if t >= 2: banner(0, ky - kw / 2 - .03, .03 + kh + .3 + (.28 + .03 * t if t >= 4 else 0), .4 + .04 * t, 'cloth' if t < 5 else 'blueroof')
    if t >= 4: banner(-W / 2 + .05, -D / 2 - .03, .03 + wh + .4, .35); banner(W / 2 - .05, -D / 2 - .03, .03 + wh + .4, .35)
    flue(.18, ky + .1, .03 + kh * .6, t, .3)
    for sx in (-1, 1): CY(sx * .24, -D / 2 - .13, .03, .03, .08, 'glass', 8)
    # courtyard life: well, barrels, a cart
    barrel(-.5, -.15); barrel(-.43, -.2); crate(.5, -.2, .03, .1); B(.45, .15, .03, .22, .14, .07, 'wood', 'cart')
    INFO['w'] = W; INFO['d'] = D; INFO['tall'] = kh + .5; INFO['wallmat'] = stone; INFO['stump'] = .28
    INFO['fronts'].append((0, ky - kw / 2, kh * .5, kw, kh))

def b_farm(t):
    # flat wheat field with furrows in front, barn behind, haystack and silo beside, windmill from tier 4
    B(-.05, -.22, 0, 1.08, .56, .02, 'soil', 'field')
    for i in range(7):
        B(-.05, -.42 + i * .075, .02, 1.0, .04, .02 + (.01 if t > 1 else 0), 'wheat' if t > 1 else 'hay', 'row')
    bw, bd = .62 + .06 * t, .45 + .03 * t
    body(t, bw, bd, x=-.1, y=.3, storeys=1, sh=.3 + .03 * t, rh=.34 + .04 * t, door_x=0, nwin=0, over=.12, tim=(t <= 3))
    INFO['w'] = 1.1; INFO['d'] = bd + .7; INFO['tall'] = .8
    B(.58, .22, 0, .17, .17, .15 + .03 * t, 'hay', 'stack'); CY(.58, .22, .15 + .03 * t, .1, .07, 'hay', 14, r2=.01)
    if t >= 2: CY(-.62, .22, 0, .09, .5 + .06 * t, ST[t]['base'] if t >= 3 else 'wood', 14); CY(-.62, .22, .5 + .06 * t, .11, .12, ST[t]['roof'], 14, r2=.0)
    if t >= 4:
        mx, my = .66, .52
        CY(mx, my, 0, .15, .62, ST[t]['base'], 14, r2=.11); CY(mx, my, .62, .15, .16, ST[t]['roof'], 14, r2=.0)
        for k in range(4):
            a = math.radians(45 + 90 * k); BM(mx, my - .17, .62, mx + .36 * math.cos(a), my - .17, .62 + .36 * math.sin(a), .035, 'woodD')
            BM(mx + .1 * math.cos(a), my - .19, .62 + .1 * math.sin(a), mx + .34 * math.cos(a) - .07 * math.sin(a), my - .19, .62 + .34 * math.sin(a) + .07 * math.cos(a), .07, 'canvas')
    if t == 5: banner(-.1, .3 + bd / 2, .75, .35)
    if t >= 2:
        for i in range(8): B(-.58 + i * .165, -.5, .02, .03, .03, .1, 'wood', 'fencepost')
        B(0, -.5, .08, 1.15, .02, .02, 'wood', 'fencerail')
    INFO['wallmat'] = ST[t]['wall']

def b_lumber(t):
    s = ST[t]
    w, d = .8 + .06 * t, .5 + .03 * t
    B(0, 0, 0, 1.2, 1.0, .02, 'dirt', 'yard')
    # open saw shed at the back (4 posts, roof), saw bench and logs in the open yard in front
    for sx in (-1, 1):
        for sy in (-1, 1): B(sx * w * .42, .3 + sy * d * .4, .02, .06, .06, .42, 'woodD' if t < 3 else 'stone', 'post')
    roof(0, .3, .44, w, d, .3 + .03 * t, .12, s['roof'], t, True)
    B(0, .3, .02, w * .6, .12, .09, 'wood', 'bench')
    for i in range(3 + t // 2):
        CY(-.5 + (i % 3) * .11, -.38 - (i // 3) * .0, (i // 3) * .1 + .02, .055, .5, 'wood', 10).rotation_euler = (0, math.radians(90), 0)
    CY(.15, -.18, .02, .055, .55, 'wood', 10).rotation_euler = (0, math.radians(90), 0)
    for sx in (-.06, .3): B(sx + .15, -.18, .02, .03, .2, .16, 'woodD', 'horse')
    for k in range(4): B(.52, -.4, .02 + k * .035, .32, .18, .03, 'woodD' if k % 2 else 'wood', 'plank')
    for k in range(2): CY(.7 + k * .0, .05 + k * .2, .02, .06, .22, 'wood', 10)
    if t >= 3: flue(-w * .3, .3, .44 + .26, t, .3)
    if t >= 4:   # water wheel and race at the side
        c = CY(-w / 2 - .12, .3, .27, .26, .07, 'wood', 18); c.rotation_euler = (0, math.radians(90), 0)
        for k in range(8):
            a = math.radians(45 * k); BM(-w / 2 - .12, .3, .27, -w / 2 - .12, .3 + .26 * math.cos(a), .27 + .26 * math.sin(a), .03, 'woodD')
        B(-w / 2 - .12, .3, 0, .12, .6, .03, 'water', 'race')
    if t == 5: banner(w * .42, .1, .5, .4)
    INFO['w'] = 1.1; INFO['d'] = .9; INFO['wallmat'] = 'wood'; INFO['tall'] = .9

def b_quarry(t):
    rnd = random.Random(11)
    B(0, 0, 0, 1.2, 1.0, .03, 'dirt', 'floor')
    # rugged stepped rock face at the back (brown rock), cut blocks and a crane in front
    for i in range(6):
        x = -.55 + i * .22 + rnd.uniform(-.03, .03); h = .38 + rnd.uniform(0, .3) + (.1 if t >= 4 else 0)
        o = B(x, .34 + rnd.uniform(-.04, .04), .03, .24, .26 + rnd.uniform(0, .1), h, 'rock', 'cliff'); INFO['walls'].append(o)
        B(x, .34 - .15, .03 + h * .55, .2, .04, h * .3, 'stone', 'ledge')
    for i in range(3): B(-.4 + i * .35, .14, .03, .3, .1, .12 + .04 * (i % 2), 'rock', 'step')
    nb = 2 + t
    for i in range(nb):
        B(-.5 + (i % 4) * .19, -.3 - (i // 4) * .12, .03 + (i // 4) * .09, .16, .11, .09, 'stoneL' if t < 4 else 'ashlar', 'block')
    px = .38
    if DMG:   # collapsed crane: one post standing, jib snapped, lying on a broken block
        BM(px - .08, 0, .03, px, 0, .5, .045, 'wood'); BM(px + .08, 0, .03, px, 0, .5, .045, 'char')
        BM(px, 0, .5, px - .2, -.1, .1, .04, 'woodD'); BM(px - .2, -.1, .1, px - .45, -.16, .05, .04, 'char')
        B(px - .35, -.2, .03, .12, .09, .06, 'stoneL', 'block')
    else:
        BM(px - .08, 0, .03, px, 0, .66, .045, 'wood'); BM(px + .08, 0, .03, px, 0, .66, .045, 'wood'); BM(px, 0, .66, px - .42, 0, .58, .04, 'wood')
        BM(px - .38, 0, .6, px - .38, 0, .34, .01, 'rope'); B(px - .38, 0, .26, .1, .08, .08, 'stoneL', 'hung')
    if t >= 2: B(-.62, -.05, .03, .02, .5, .1, 'wood', 'fence')
    if t >= 3: B(-.4, .0, .03, .3, .26, .2 + .04 * t, ST[t]['base'], 'hut'); roof(-.4, .0, .23 + .04 * t, .3, .26, .16, .07, ST[t]['roof'], t, True)
    if t >= 4:
        px2 = -.1; BM(px2 - .08, .12, .03, px2, .12, .8, .045, 'wood'); BM(px2 + .08, .12, .03, px2, .12, .8, .045, 'wood'); BM(px2, .12, .8, px2 + .38, .12, .7, .04, 'wood')
    if t == 5: banner(.52, .3, .55, .45, 'cloth')
    B(.58, -.32, .08, .26, .15, .07, 'wood', 'cart'); CY(.48, -.32, .0, .06, .03, 'woodD', 12).rotation_euler = (0, math.radians(90), 0); CY(.68, -.32, .0, .06, .03, 'woodD', 12).rotation_euler = (0, math.radians(90), 0)
    INFO['w'] = 1.2; INFO['d'] = 1.0; INFO['wallmat'] = 'rock'; INFO['tall'] = .9; INFO['stump'] = .2

def b_mine(t):
    rnd = random.Random(5)
    for i, (x, y, h, r) in enumerate([(-.35, .25, .5, .32), (.1, .3, .62, .36), (.45, .18, .42, .28), (-.05, .05, .36, .3)]):
        CY(x, y, 0, r, h + .06 * t, 'rock', 10, r2=r * .55)
    # timber (t1-2) or stone (t3+) portal on the front
    pm = 'woodD' if t < 3 else ST[t]['base']
    if DMG:    # cave-in: one post left, lintel fallen, rocks and broken timbers block the entrance
        B(-.17, -.12, .0, .07, .08, .34, pm, 'post'); B(.17, -.12, .0, .07, .08, .12, 'char', 'stub')
        BM(-.2, -.14, .32, .22, -.3, .06, .07, 'char'); B(0, -.1, 0, .3, .05, .32, 'char', 'hole')
        rr = random.Random(2)
        for i in range(10): rnd_rot(B(rr.uniform(-.2, .2), -.14 - rr.uniform(0, .12), rr.uniform(0, .15), .1 + rr.uniform(0, .08), .09, .09, 'rock', 'cavein'), rr)
    else:
        for sx in (-1, 1): B(sx * .17, -.12, .0, .07, .08, .34, pm, 'post')
        B(0, -.12, .32, .46, .09, .07, pm, 'lintel'); B(0, -.1, 0, .3, .05, .32, 'char', 'hole')
    for k in range(2): B(-.11 + k * .22, -.35, .0, .03, .5, .02, 'iron', 'rail')
    for k in range(5): B(0, -.18 - k * .1, .0, .3, .03, .015, 'woodD', 'sleeper')
    B(.05, -.5, .04, .2, .14, .09, 'woodD', 'cart'); CY(.05, -.5, .12, .1, .05, 'ore', 8, r2=.05)
    CY(-.12, -.58, 0, .035, .03, 'iron', 8);
    for k in range(3): B(.38 + k * .07, -.35, 0, .09, .07, .06, 'hay', 'sack')
    CY(-.2, -.18, .34, .03, .05, 'glass', 8); CY(.2, -.18, .34, .03, .05, 'glass', 8)
    if t >= 3 and not DMG: B(0, -.12, .39, .62, .12, .05, 'stoneL' if t < 5 else 'gold', 'cap'); [B(sx * .3, -.12, 0, .06, .1, .39, 'stoneL' if t < 5 else 'white', 'jamb') for sx in (-1, 1)]
    if t >= 4:   # timber headframe with winding wheel
        BM(.55, .3, 0, .55, .3, .95, .05, 'wood'); BM(.75, .3, 0, .62, .3, .95, .05, 'wood'); BM(.35, .3, 0, .5, .3, .95, .05, 'wood')
        c = CY(.55, .3, .92, .13, .04, 'woodD', 16); c.rotation_euler = (0, math.radians(90), 0)
        B(.55, .3, .95, .34, .24, .04, 'woodD', 'platform')
    if t == 5: banner(-.55, .1, .35, .5)
    INFO['w'] = 1.0; INFO['d'] = .9; INFO['wallmat'] = 'rock'; INFO['tall'] = .8; INFO['stump'] = .2

def b_warehouse(t):
    w, d = 1.1 + .04 * t, .7 + .02 * t
    z = body(t, w, d, sh=.34 + .02 * t, rh=.36 + .04 * t, door_x=0, nwin=0, over=.14)
    B(0, -d / 2 - .01, .05, .46, .035, .3, 'woodD', 'bigdoor'); B(0, -d / 2 - .03, .05, .012, .02, .3, 'iron')
    B(0, -d / 2 - .035, .24, .46, .02, .03, 'iron');
    BM(w * .3, -d / 2 - .02, z - .02, w * .3 + .22, -d / 2 - .22, z - .02, .04, 'wood')      # hoist beam
    BM(w * .3 + .22, -d / 2 - .22, z - .02, w * .3 + .22, -d / 2 - .22, z - .2, .01, 'rope'); crate(w * .3 + .22, -d / 2 - .22, z - .28, .09)
    for i in range(4 + t): crate(-w / 2 - .02 + (i % 3) * .13, -d / 2 - .12 - (i // 3) * .12, (i // 6) * .13 + .0, .12)
    for i in range(3): B(-w * .1 + i * .16, -d / 2 - .2, 0, .14, .1, .1 + .02 * i, 'hay', 'sack')
    barrel(w / 2 + .12, -d / 2 + .08); barrel(w / 2 + .14, -d / 2 - .05)
    if t >= 3: flue(-w * .35, 0, z + .2, t, .32)
    if t == 5: roof(w * .45, d * .3, .05 + .34 + .02 * t, .5, .4, .26, .08, ST[t]['roof'], t, False, 'wing'); B(w * .45, d * .3, .05, .5, .4, .34 + .02 * t, 'white')
    INFO['w'] = w; INFO['d'] = d

def b_well(t):
    B(0, 0, 0, .62, .62, .03, 'dirt', 'yard')
    ring = 'wood' if t == 1 else 'stone' if t < 4 else 'ashlar' if t == 4 else 'white'
    CY(0, 0, .03, .2, .18 + .02 * t, ring, 24, r2=.2); CY(0, 0, .15 + .02 * t, .15, .02, 'water', 20)
    if DMG and t < 5:    # roof burnt away: one post and a broken beam, bucket on the ground
        B(-.2, 0, .03, .04, .04, .5 + .03 * t, 'char', 'post'); B(.2, 0, .03, .04, .04, .18, 'char', 'stub'); BM(-.2, 0, .45, .05, -.1, .12, .04, 'char'); B(.15, -.3, .02, .09, .09, .09, 'wood', 'bucket')
    elif DMG:
        CY(0, 0, .03, .27, .05, 'white', 28); CY(0, 0, .19, .1, .12, 'white', 16, r2=.06); B(.12, -.12, .02, .1, .08, .07, 'white', 'chunk'); CY(0, 0, .08, .24, .005, 'water', 20); B(-.15, -.05, .02, .08, .06, .06, 'white', 'chunk')
    elif t < 5:
        for sx in (-1, 1): B(sx * .2, 0, .03, .04, .04, .5 + .03 * t, 'wood' if t < 3 else 'stoneL', 'post')
        B(0, 0, .52 + .03 * t, .5, .06, .04, 'wood', 'beam'); roof(0, 0, .55 + .03 * t, .46, .32, .16, .07, ST[t]['roof'], t, True)
        BM(0, 0, .55 + .03 * t, 0, 0, .3, .008, 'rope'); CY(0, 0, .22, .04, .06, 'wood', 10)
    if DMG: pass
    elif t == 5:   # fountain: tiered basin, gold finial
        CY(0, 0, .03, .27, .05, 'white', 28); CY(0, 0, .19, .1, .3, 'white', 16, r2=.06); CY(0, 0, .46, .15, .04, 'white', 20); CY(0, 0, .5, .13, .015, 'water', 20); CY(0, 0, .5, .02, .2, 'gold', 8, r2=.005)
    INFO['w'] = .5; INFO['d'] = .5; INFO['wallmat'] = ring; INFO['tall'] = .5; INFO['stump'] = .1

def b_garden(t):
    rnd = random.Random(3)
    B(0, 0, 0, 1.0, .9, .025, 'moss', 'lawn')
    for i, (x, y) in enumerate([(-.28, -.18), (.28, -.18), (-.28, .2), (.28, .2)][:min(4, 1 + t)]):
        if DMG and i % 2: B(x, y, .02, .42, .26, .03, 'char', 'burnt bed'); [rnd_rot(B(x + rnd.uniform(-.15, .15), y + rnd.uniform(-.08, .08), .03, .06, .05, .04, 'wood', 'bedplank'), rnd) for _ in range(4)]; continue
        B(x, y, .02, .42, .26, .05, 'wood' if t < 3 else 'stone', 'bedframe'); B(x, y, .06, .38, .22, .02, 'soil', 'bed')
        for k in range(8 + 2 * t): B(x + rnd.uniform(-.17, .17), y + rnd.uniform(-.09, .09), .07, .035, .035, .06 + rnd.uniform(0, .04), ['flowerR', 'flowerY', 'flowerP'][k % 3], 'flower')
    B(0, .43, .02, 1.0, .06, .1 + .02 * t, 'leaf', 'hedge')
    if t >= 2: B(-.5, 0, .02, .06, .8, .09, 'leaf', 'hedge'); B(.5, 0, .02, .06, .8, .09, 'leaf', 'hedge')
    if t >= 3: CY(0, .25, .02, .03, .3, 'char' if DMG else 'woodD', 8); CY(0, .25, .25, .2, .24, 'char' if DMG else 'leaf', 10, r2=.08)
    if t >= 4 and not DMG: CY(0, -.02, .02, .13, .06, 'ashlar', 20); CY(0, -.02, .07, .09, .01, 'water', 16); CY(0, -.02, .07, .02, .16, 'ashlar', 8)
    if t == 5 and not DMG:   # gazebo
        for a in range(6):
            B(.42 * 0 + math.cos(math.radians(60 * a)) * .17 + .0, -.02 + math.sin(math.radians(60 * a)) * .17, .02, .03, .03, .4, 'white', 'col')
        CY(0, -.02, .42, .24, .2, 'blueroof', 12, r2=.0); CY(0, -.02, .6, .012, .1, 'gold', 6)
    INFO['w'] = 1.0; INFO['d'] = .9; INFO['wallmat'] = 'leaf'; INFO['tall'] = .4; INFO['stump'] = .08

def b_barracks(t):
    """fortified drill hall: flat crenellated roof, shields on the front, a fenced training yard with dummies, spear rack, archery butt and banners"""
    s = ST[t]; W, D = 1.3, .55; wm = {1: 'plaster', 2: 'plaster', 3: 'stone', 4: 'ashlar', 5: 'white'}[t]; cap = 'stoneL' if t < 5 else 'white'
    H = .38 + .03 * t; y0 = .22
    B(0, .05, 0, 1.5, 1.1, .02, 'dirt', 'yard')
    B(0, y0, 0, W + .08, D + .08, .05, 'woodD' if t < 3 else cap, 'plinth')
    o = B(0, y0, .05, W, D, H, wm, 'wall'); INFO['walls'].append(o); INFO['wallmat'] = wm
    if t <= 2: front_timber(0, y0 - D / 2, .06, W * .98, H - .03, .035, cross=(t == 2))
    B(0, y0, .05 + H, W + .1, D + .1, .05, cap if t > 1 else 'woodD', 'roof slab')
    n = 8
    for i in range(n):
        xx = -W / 2 + .08 + i * (W - .16) / (n - 1)
        B(xx, y0 - D / 2 - .03, .1 + H, .09, .06, .1, cap if t > 1 else 'wood', 'merlon'); B(xx, y0 + D / 2 + .03, .1 + H, .09, .06, .1, cap if t > 1 else 'wood', 'merlon')
    for sx in (-1, 1):
        for i in range(3): B(sx * (W / 2 + .03), y0 - .15 + i * .15, .1 + H, .06, .09, .1, cap if t > 1 else 'wood', 'merlon')
    # a small hip-roofed command cabin on the roof (shows the tier colours)
    roof(0, y0 + .08, .1 + H, .46, .3, .26 + .02 * t, .06, s['roof'], t, True, 'cabin'); B(0, y0 + .08, .1 + H, .4, .28, .12, wm, 'cabin wall')
    door(0, y0 - D / 2, .05, .24, .26, arch=True)
    for k in range(5): CY(-W * .4 + k * W * .2, y0 - D / 2 - .02, .24 + .02, .06, .02, 'red' if k % 2 else 'iron', 14).rotation_euler = (math.radians(90), 0, 0)
    for sx in (-1, 1): window(sx * W * .3, y0 - D / 2, .12, .1)
    if t >= 3:
        for sx in (-1, 1): CY(sx * (W / 2), y0 - D / 2, .05, .1, H + .22, wm, 16); CY(sx * (W / 2), y0 - D / 2, .05 + H + .22, .13, .26, 'tile' if t == 3 else 'slate' if t == 4 else 'blueroof', 16, r2=.0)
    # training yard: fence, dummies, spear rack, archery butt, banners
    for i in range(9):
        xx = -.7 + i * .175
        if abs(xx) < .13: continue
        B(xx, -.45, .02, .03, .03, .14 + .02 * (t >= 3), 'wood' if t < 4 else 'stone', 'fencepost')
    B(-.4, -.45, .1, .55, .018, .018, 'wood', 'rail'); B(.4, -.45, .1, .55, .018, .018, 'wood', 'rail')
    for dx in (-.38, -.1):
        BM(dx, -.2, .02, dx, -.2, .32, .04, 'wood'); BM(dx - .12, -.2, .22, dx + .12, -.2, .22, .03, 'wood'); CY(dx, -.2, .32, .045, .05, 'hay', 8); B(dx, -.21, .12, .16, .02, .16, 'canvas', 'padding')
    B(.45, -.15, .02, .3, .05, .02, 'woodD', 'base'); 
    for k in range(5): BM(.34 + k * .055, -.15, .03, .34 + k * .055 + .03, -.15, .34, .015, 'woodD'); 
    CY(.6, -.3, .02, .02, .22, 'wood', 8); CY(.6, -.3, .12, .13, .03, 'hay', 18).rotation_euler = (math.radians(90), 0, 0)
    for sx in (-.62, .62): banner(sx, -.38, .02, .5 + .03 * t, 'cloth' if t < 5 else 'blueroof')
    if t >= 3: flue(W * .36, y0 + .1, .1 + H + .1, t, .3)
    INFO['w'] = 1.4; INFO['d'] = 1.1; INFO['tall'] = .9; INFO['stump'] = .22
    INFO['fronts'].append((0, y0 - D / 2, H * .5, W, H))

def b_warehouse(t):
    """storehouse: front-facing gable with a loading door and hoist, an open lean-to full of crates and barrels, stacks of sacks and a cart in the yard"""
    s = ST[t]; w, d = .9 + .03 * t, .75; wm = s['wall'] if t <= 3 else s['base']; sh = .38 + .03 * t; x0 = -.15
    B(0, .05, 0, 1.5, 1.15, .02, 'dirt', 'yard')
    B(x0, .12, 0, w + .08, d + .08, .05, 'woodD' if t < 3 else 'stoneL' if t < 5 else 'white', 'plinth')
    o = B(x0, .12, .05, w, d, sh, wm, 'wall'); INFO['walls'].append(o); INFO['wallmat'] = wm
    if t <= 3: front_timber(x0, .12 - d / 2, .06, w * .98, sh - .03, .035)
    B(x0, .12 - d / 2 - .01, .05, .5, .035, .32, 'woodD', 'bigdoor'); CY(x0, .12 - d / 2 - .012, .37, .25, .035, 'woodD', 20).rotation_euler = (math.radians(90), 0, 0)
    B(x0, .12 - d / 2 - .035, .05, .012, .02, .5, 'iron')
    for z in (.2, .4): B(x0, .12 - d / 2 - .04, z, .5, .02, .025, 'iron')
    roof(x0, .12, .05 + sh, w, d, .42 + .03 * t, .12, s['roof'], t, False)       # ridge along y: the gable end faces the viewer
    if t >= 2: B(x0, .12 - d / 2 - .02, .05 + sh + .1, .2, .03, .14, 'woodD', 'loft door')
    # hoist beam out of the gable with a rope and a crate
    BM(x0, .12 - d / 2 - .02, .05 + sh + .3, x0, .12 - d / 2 - .3, .05 + sh + .3, .045, 'wood'); BM(x0, .12 - d / 2 - .3, .05 + sh + .3, x0, .12 - d / 2 - .3, .05 + sh + .08, .01, 'rope'); crate(x0, .12 - d / 2 - .3, .05 + sh - .02, .1)
    # lean-to on the right: posts, sloped roof, crates and barrels inside
    lx = x0 + w / 2 + .3
    for sy in (-1, 1): B(lx + .26, .12 + sy * .3, .02, .05, .05, .32, 'woodD', 'post')
    gable(lx, .12, .24, .55, .7, .16, .03, MT(s['roof']), 'lean roof', True).rotation_euler = (0, math.radians(-10), 0) if False else (0, 0, 0)
    for i in range(6): crate(lx - .05 + (i % 3) * .12, .12 - .15 + (i // 3) * .2, .02 + (i // 4) * .1, .11)
    # in the yard: sack stacks, barrels, a pallet of crates and a cart
    for i in range(4 + t // 2): B(-.62 + (i % 4) * .11, -.38 - (i // 4) * .1, .02 + (i // 4) * .08, .1, .08, .08, 'hay', 'sack')
    for i in range(3): barrel(.35 + i * .1, -.4 - (i % 2) * .08)
    for i in range(4 + t // 2): crate(-.05 + (i % 3) * .13, -.45 - (i // 3) * .12, .02 + (i // 5) * .12, .12)
    B(.55, -.18, .08, .26, .15, .07, 'wood', 'cart'); CY(.45, -.18, .0, .06, .03, 'woodD', 12).rotation_euler = (0, math.radians(90), 0); CY(.65, -.18, .0, .06, .03, 'woodD', 12).rotation_euler = (0, math.radians(90), 0)
    if t >= 3: flue(x0 - w * .3, .2, .05 + sh + .22, t, .3)
    if t == 5: banner(x0 + w / 2 + .02, .12 - d / 2 - .03, .05 + sh + .2, .4, 'blueroof')
    INFO['w'] = 1.5; INFO['d'] = 1.1; INFO['tall'] = 1.0; INFO['stump'] = .2
    INFO['fronts'].append((x0, .12 - d / 2, sh * .5, w, sh))

def b_academy(t):
    w, d = .85 + .04 * t, .65 + .02 * t
    z = body(t, w, d, x=.15, sh=.36 + .02 * t, rh=.38 + .04 * t, door_x=-.1, nwin=1, over=.12, storeys=1 if t < 4 else 2)
    tx = -w / 2 - .05; r = .2 + .015 * t; th = .8 + .14 * t
    CY(tx, .05, .05, r, th, ST[t]['base'] if t > 1 else 'stone', 24)
    CY(tx, .05, .05 + th, r + .05, .05, 'stoneL' if t < 5 else 'white', 24, r2=r + .03)
    if t < 5: CY(tx, .05, .1 + th, r + .06, .3 + .03 * t, 'slate' if t >= 3 else ST[t]['roof'], 24, r2=.0); CY(tx, .05, .4 + th + .03 * t, .012, .15, 'gold' if t >= 4 else 'iron', 6)
    else:   # observatory dome
        s = bpy.ops.mesh.primitive_uv_sphere_add(radius=r + .06, location=(tx, .05, .1 + th)); o = bpy.context.object; o.scale.z = .75; o.data.materials.append(X('blueroof')); CREATED.append(o)
        for p in o.data.polygons: p.use_smooth = True
        B(tx, .05 - r - .03, .1 + th, .03, .02, .2, 'gold', 'slit'); CY(tx, .05, .1 + th + (r + .06) * .75 + .02, .015, .16, 'gold', 6)
    for k in range(3): B(tx, .05 - r + .01, .2 + k * .25 * (th / .9), .045, .03, .13, 'glass', 'slit')
    if t >= 3: flue(w * .3 + .15, 0, z + .2, t, .32)
    INFO['w'] = w + .4; INFO['d'] = d

def b_tavern(t):
    """inn: jettied upper floor, steep roof with dormers, a big hanging sign, a porch, and tables with stools in the yard"""
    s = ST[t]; w, d = 1.0 + .03 * t, .8; wm = s['wall'] if t <= 3 else s['base']; h1 = .3 + .02 * t; h2 = .28 + .02 * t
    B(0, .1, 0, 1.5, 1.15, .02, 'dirt', 'yard')
    B(0, .2, 0, w + .08, d + .08, .05, 'woodD' if t < 3 else 'stoneL' if t < 5 else 'white', 'plinth')
    o = B(0, .2, .05, w, d, h1, wm, 'ground floor'); INFO['walls'].append(o); INFO['wallmat'] = wm
    if t <= 3: front_timber(0, .2 - d / 2, .06, w * .98, h1 - .03, .035)
    B(0, .2 - .04, .05 + h1, w + .14, d + .1, h2, s['wall'] if t < 4 else 'ashlar', 'upper floor')     # jettied: wider than the floor below
    front_timber(0, .2 - .04 - (d + .1) / 2, .05 + h1 + .01, (w + .14) * .98, h2 - .02, .035, cross=True)
    for k in range(3): B(-w * .32 + k * w * .32, .2 - d / 2 - .06, .05 + h1 - .04, .05, .08, .05, 'woodD', 'bracket')
    door(-.2, .2 - d / 2, .05, .22, .27, arch=True)
    for k in range(2): window(.2 + k * .22, .2 - d / 2, .12, .11)
    for k in range(3): window(-.3 + k * .3, .2 - .04 - (d + .1) / 2 - .005, .05 + h1 + .08, .1)
    z = .05 + h1 + h2
    roof(0, .18, z, w + .14, d + .1, .62 + .04 * t, .15, s['roof'], t, True)
    for k, dx in enumerate((-.3, .3)):
        roof(dx, .2 - d / 2 - .1, z - .06, .26, .14, .22, .03, s['roof'], t, False, 'dormer%d' % k); B(dx, .2 - d / 2 - .06, z - .02, .15, .05, .13, wm, 'dormer wall'); window(dx, .2 - d / 2 - .09, z - .01, .07)
    flue(w * .34, .3, z + .32, t, .45); flue(-w * .34, .3, z + .32, t, .4) if t >= 4 else None
    # sign on a bracket
    BM(w / 2 + .07, .2 - d / 2 - .08, .05 + h1 + .02, w / 2 + .3, .2 - d / 2 - .08, .05 + h1 + .02, .03, 'woodD'); BM(w / 2 + .26, .2 - d / 2 - .08, .05 + h1 + .02, w / 2 + .26, .2 - d / 2 - .08, .05 + h1 - .05, .01, 'rope')
    B(w / 2 + .26, .2 - d / 2 - .09, .05 + h1 - .2, .2, .025, .16, 'gold' if t >= 4 else 'cloth', 'sign'); CY(w / 2 + .26, .2 - d / 2 - .11, .05 + h1 - .13, .045, .015, 'iron', 10).rotation_euler = (math.radians(90), 0, 0)
    # porch with posts
    roof(-.2, .2 - d / 2 - .13, .05 + h1 * .75, .5, .2, .12, .03, s['roof'], t, True, 'porch')
    for sx in (-.42, .02): B(sx, .2 - d / 2 - .22, .02, .03, .03, h1 * .75 + .03, 'woodD', 'post')
    # yard: round tables with stools, barrels, lantern posts
    for (tx, ty) in ((-.55, -.38), (.0, -.5), (.55, -.4)):
        CY(tx, ty, .16, .09, .02, 'wood', 14); CY(tx, ty, .02, .015, .14, 'woodD', 8)
        for a in (0, 2.1, 4.2): CY(tx + math.cos(a) * .16, ty + math.sin(a) * .16, .02, .035, .08, 'wood', 8)
    barrel(-w / 2 - .12, .0); barrel(-w / 2 - .12, .1); barrel(-w / 2 - .06, .06)
    for sx in (-.75, .75): BM(sx, -.2, .02, sx, -.2, .34, .025, 'woodD'); CY(sx, -.2, .34, .035, .06, 'glass', 8)
    if t == 5: banner(w / 2, .2 + d * .35, z + .45, .4, 'blueroof')
    INFO['w'] = w + .2; INFO['d'] = 1.1; INFO['tall'] = z + .7; INFO['stump'] = .22
    INFO['fronts'].append((0, .2 - d / 2, h1 * .5, w, h1 + h2))

def b_watch(t):
    r = .2 + .015 * t
    if t == 1:     # timber stilt tower with a roofed platform and ladder
        for sx in (-1, 1):
            for sy in (-1, 1): BM(sx * .2, sy * .2, 0, sx * .14, sy * .14, .85, .05, 'wood')
        for z in (.3, .6): B(0, -.2, z, .4, .03, .03, 'woodD', 'brace'); B(0, .2, z, .4, .03, .03, 'woodD', 'brace')
        B(0, 0, .85, .46, .46, .05, 'woodD', 'deck');
        for i in range(4): B(-.18 + i * .12, -.22, .88, .03, .03, .18, 'wood', 'rail')
        roof(0, 0, 1.05, .44, .44, .3, .1, 'thatchM', t, True); BM(.25, -.3, 0, .15, -.22, .85, .025, 'woodD')
        INFO['w'] = .5; INFO['d'] = .5; INFO['tall'] = 1.3; INFO['wallmat'] = 'wood'
        return
    h = [0, 0, 1.1, 1.3, 1.5, 1.7][t]
    if t == 2:
        B(0, 0, 0, .52, .52, .05, 'stone', 'plinth'); B(0, 0, .05, .44, .44, .5, 'stone', 'base'); front_timber(0, -.22, .55, .44, .5, .04)
        B(0, 0, .55, .46, .46, .5, 'plaster', 'upper'); B(0, 0, 1.05, .56, .56, .04, 'woodD', 'gallery'); roof(0, 0, 1.09, .52, .52, .34, .08, 'shingle', t, True)
        INFO['w'] = .5; INFO['d'] = .5; INFO['tall'] = 1.45; INFO['wallmat'] = 'stone'
        return
    B(0, 0, 0, r * 2.5, r * 2.5, .06, ST[t]['base'], 'plinth')
    INFO['walls'].append(CY(0, 0, .06, r, h, ST[t]['base'], 28, r2=r * .93)); INFO['wallmat'] = ST[t]['base']; CY(0, 0, h + .06, r + .08, .06, 'stoneL' if t < 5 else 'white', 28, r2=r + .04)
    CY(0, 0, h + .12, r + .06, .12, ST[t]['base'], 28)
    for k in range(10 if t > 3 else 8):
        a = math.radians(360 * k / (10 if t > 3 else 8)); B(math.cos(a) * (r + .04), math.sin(a) * (r + .04), h + .24, .09, .07, .08, 'stoneL' if t < 5 else 'white', 'merlon').rotation_euler.z = a + math.radians(90)
    roof_h = .5 + .03 * t
    cone = CY(0, 0, h + .2, r + .01, roof_h, 'tile' if t == 3 else 'slate' if t == 4 else 'blueroof', 28, r2=.0); INFO['roofs'].append((cone, 0, 0, h + .2, .62, .62, roof_h, True)); INFO['roofmat'] = 'tile' if t == 3 else 'slate' if t == 4 else 'blueroof'
    CY(0, 0, h + .2 + roof_h, .012, .18, 'gold' if t >= 4 else 'iron', 6)
    for z in (.45, .85): B(0, -r + .005, z, .045, .03, .2, 'iron', 'slit')
    B(0, -r + .0, .1, .22, .03, .3, 'woodD', 'door')
    if t >= 4: banner(r + .0, 0, h + .3, .4)
    INFO['w'] = r * 2; INFO['d'] = r * 2; INFO['tall'] = h + .8; INFO['wallmat'] = ST[t]['base']; INFO['stump'] = .3

def b_wall(t):
    L, T = 1.0, [.2, .3, .34, .38, .42][t - 1]; H = [.5, .5, .62, .74, .8][t - 1]
    if t == 1:     # log palisade
        rnd = random.Random(4)
        for i in range(9):
            x = -.5 + (i + .5) / 9; h = .55 + rnd.uniform(-.05, .07)
            CY(x, rnd.uniform(-.012, .012), 0, .052, h, 'wood', 10); CY(x, 0, h, .052, .12, 'wood', 10, r2=.004)
        BM(-.5, -.06, .2, .5, -.06, .2, .03, 'woodD'); BM(-.5, -.06, .38, .5, -.06, .38, .03, 'woodD')
        INFO['wallmat'] = 'wood'; INFO['w'] = 1.0; INFO['d'] = .2; INFO['tall'] = .7; INFO['stump'] = .14
        return
    wm = {2: 'stone', 3: 'stone', 4: 'ashlar', 5: 'white'}[t]
    o = B(0, 0, 0, L, T, H, wm, 'wall'); INFO['walls'].append(o); INFO['wallmat'] = wm
    B(0, .02, H, L, T * .96, .05, 'stoneL' if t < 5 else 'gold', 'walkway')
    if t == 2:
        for i in range(8): BM(-.44 + i * .125, 0, H + .04, -.44 + i * .125, 0, H + .3, .05, 'wood'); CY(-.44 + i * .125, 0, H + .3, .028, .08, 'wood', 6, r2=.002)
    else:
        n = 4 if t == 3 else 5
        for i in range(n):
            xx = -L / 2 + L / (2 * n) + i * L / n
            B(xx, -T / 2 + .03, H + .05, L / n * .52, .06, .11, 'stoneL' if t < 5 else 'white', 'merlon'); B(xx, T / 2 - .03, H + .05, L / n * .52, .06, .11, 'stoneL' if t < 5 else 'white', 'merlon')
    for i in range(3): B(-.34 + i * .34, -T / 2 - .005, 0, .02, .01, H, 'stoneL', 'batter')
    B(0, 0, 0, L + .02, T + .12, .05, 'stoneL' if t < 5 else 'white', 'plinth')
    if t >= 4:
        for xx in (-.3, .3): B(xx, -T / 2 - .005, H * .55, .04, .03, .16, 'char', 'slit')
    if t == 5: banner(.0, 0, H + .05, .38, 'blueroof')
    INFO['w'] = L; INFO['d'] = T; INFO['tall'] = H + .1; INFO['stump'] = .2

def b_gate(t):
    w, d = [1.0, 1.2, 1.5, 1.6, 1.7][t - 1], [.3, .45, .6, .62, .66][t - 1]
    if t == 1:     # log posts with a pointed lintel and plank doors
        for sx in (-1, 1): CY(sx * .42, 0, 0, .07, .85, 'wood', 10); CY(sx * .42, 0, .85, .07, .12, 'wood', 10, r2=.004)
        B(0, 0, .55, .9, .08, .08, 'woodD', 'lintel'); B(0, 0, 0, .66, .05, .55, 'woodD', 'doors'); B(0, -.03, 0, .01, .02, .55, 'iron')
        for z in (.15, .38): B(0, -.04, z, .66, .02, .03, 'iron')
        for sx in (-1, 1): CY(sx * .42, -.09, .3, .03, .06, 'glass', 8)
        for sx in (-1, 1):
            for i in range(2): CY(sx * (.5 + .08 * i), 0, 0, .05, .5, 'wood', 10); CY(sx * (.5 + .08 * i), 0, .5, .05, .1, 'wood', 10, r2=.004)
        INFO['w'] = 1.2; INFO['d'] = .2; INFO['tall'] = 1.0; INFO['wallmat'] = 'wood'; INFO['door'] = []; INFO['stump'] = .15
        return
    s = ST[t]; wm = 'plaster' if t == 2 else s['base']; h = [0, .7, .85, .95, 1.05][t - 1]
    B(0, 0, 0, w + .1, d + .12, .05, 'stoneL' if t > 2 else 'woodD', 'plinth')
    o = B(0, 0, .05, w, d, h - .05, wm if t > 2 else 'wood', 'block'); INFO['walls'].append(o); INFO['wallmat'] = wm if t > 2 else 'wood'
    if t == 2:
        front_timber(0, -d / 2, .08, w * .98, h - .12, .04)
    B(0, 0, h, w + .08, d + .08, .05, 'stoneL' if t < 5 else 'white', 'cornice')
    n = 6 if t >= 3 else 0
    for i in range(n): B(-.62 + i * (1.24 / (n - 1)) * (w / 1.5), -d / 2 - .02, h + .05, .14, .07, .1, 'stoneL' if t < 5 else 'white', 'merlon')
    B(0, -d / 2 - .005, .05, .62, .03, .62, 'stoneL' if t > 2 else 'woodD', 'frame')
    dr = B(0, -d / 2 - .02, .05, .5, .03, .5, 'woodD', 'doors'); INFO.setdefault('door', []).append(dr)
    B(0, -d / 2 - .035, .05, .012, .02, .5, 'iron')
    for z in (.18, .4): B(0, -d / 2 - .04, z, .5, .02, .03, 'iron')
    CY(0, -d / 2 - .02, .55, .25, .03, 'woodD', 24, name='doorarch').rotation_euler = (math.radians(90), 0, 0)
    for sx in (-.55, .55): CY(sx, -d / 2 - .04, .5, .035, .06, 'glass', 8)
    roof(0, 0, h + .05, w * .72, d - .1, .34 + .02 * t, .09, s['roof'], t, True)
    if t >= 4:     # flanking mini-towers
        for sx in (-1, 1):
            CY(sx * (w / 2 + .02), -d / 2 + .06, .05, .15, h + .2, s['base'], 20); CY(sx * (w / 2 + .02), -d / 2 + .06, h + .25, .19, .34, 'slate' if t == 4 else 'blueroof', 20, r2=.0)
            if t == 5: CY(sx * (w / 2 + .02), -d / 2 + .06, h + .58, .012, .12, 'gold', 6)
    beam_ok = BM(0, -d / 2 - .03, h + .3, 0, -d / 2 - .03, h + .72, .02, 'woodD'); B(0, -d / 2 - .04, h + .45, .22, .02, .26, 'cloth' if t < 5 else 'blueroof', 'flag')
    INFO['w'] = w; INFO['d'] = d; INFO['tall'] = h + .6; INFO['stump'] = .3

def b_gatev(t):
    """gate in a north-south wall: a gatehouse running along the wall with its door on the south end, so the door can be seen from the camera"""
    s = ST[t]; w = [.5, .6, .66, .7, .74][t - 1]; d = 1.5; h = [.62, .72, .85, .95, 1.05][t - 1]
    wm = 'wood' if t == 1 else 'plaster' if t == 2 else s['base']; cap = 'stoneL' if t < 5 else 'white'
    B(0, 0, 0, w + .1, d + .1, .05, 'stoneL' if t > 2 else 'woodD', 'plinth')
    o = B(0, 0, .05, w, d, h - .05, wm, 'block'); INFO['walls'].append(o); INFO['wallmat'] = wm
    if t == 2: front_timber(0, -d / 2, .08, w * .98, h - .12, .035)
    B(0, 0, h, w + .08, d + .08, .05, cap if t > 1 else 'woodD', 'cornice')
    if t >= 3:
        for i in range(5):
            for sx in (-1, 1): B(sx * (w / 2 + .01), -.6 + i * .3, h + .05, .07, .15, .1, cap, 'merlon')
    B(0, -d / 2 - .005, .05, w * .62, .03, .5, cap if t > 1 else 'woodD', 'frame')
    dr = B(0, -d / 2 - .02, .05, w * .5, .03, .44, 'woodD', 'doors'); INFO.setdefault('door', []).append(dr)
    B(0, -d / 2 - .035, .05, .012, .02, .44, 'iron')
    CY(0, -d / 2 - .02, .47, w * .25, .03, 'woodD', 20).rotation_euler = (math.radians(90), 0, 0)
    for sx in (-1, 1): CY(sx * (w / 2 - .02), -d / 2 - .04, .5, .03, .05, 'glass', 8)
    roof(0, 0, h + .05, w * .78, d - .1, .3 + .02 * t, .08, s['roof'], t, False)
    if t >= 4:
        for sy in (-1, 1): CY(0, sy * (d / 2 - .02), .05, .16, h + .14, s['base'], 18); CY(0, sy * (d / 2 - .02), h + .19, .2, .3, 'slate' if t == 4 else 'blueroof', 18, r2=.0)
    banner(0, -d / 2 - .03, h + .3, .36, 'cloth' if t < 5 else 'blueroof')
    INFO['w'] = w; INFO['d'] = d; INFO['tall'] = h + .5; INFO['stump'] = .3


# ------------------------------------------------------------------ construction sites, fields, yards, props
def scaffold(x, y, w, h, z0=.02, sides=('front',), planks=True):
    """timber scaffolding frame along the front (or sides) of a building under construction"""
    n = max(2, int(w / .3) + 1)
    for i in range(n):
        xx = x - w / 2 + i * w / (n - 1)
        BM(xx, y, z0, xx, y, z0 + h, .03, 'wood')
    for z in (z0 + h * .45, z0 + h * .9):
        B(x, y, z, w + .06, .03, .03, 'wood', 'ledger')
        if planks: B(x, y - .08, z - .01, w + .06, .16, .025, 'woodD', 'plank')
    BM(x - w / 2, y, z0, x, y, z0 + h * .9, .02, 'woodD'); BM(x + w / 2, y, z0, x, y, z0 + h * .9, .02, 'woodD')

def b_site(stage, t):
    """stage 1 foundation and material piles, 2 walls half up inside scaffolding, 3 walls done with bare rafters; size grows with the tier it is being built to"""
    f = .78 + .07 * t; rnd = random.Random(40 + t * 7 + stage)
    B(0, 0, 0, f + .5, f + .45, .02, 'dirt', 'yard')
    wm = {1: 'plaster', 2: 'plaster', 3: 'stone', 4: 'ashlar', 5: 'white'}[t]
    B(0, 0, .02, f + .06, f * .8 + .06, .06, 'stone', 'foundation')
    wallh = {1: 0.0, 2: .24, 3: .42}[stage]
    if stage >= 2:
        for sx in (-1, 1): B(sx * (f / 2 - .03), 0, .08, .06, f * .8, wallh, wm, 'side wall')
        B(0, f * .4 - .03, .08, f, .06, wallh, wm, 'back wall')
        for xx in (-f * .3, 0, f * .3): B(xx, -f * .4 + .03, .08, .06, .06, wallh + .04, 'timber', 'post')       # front wall still a bare frame
        B(0, -f * .4 + .03, .08 + wallh * .6, f, .04, .04, 'timber', 'tie')
    if stage == 3:
        H = .08 + wallh
        B(0, -f * .4 + .03, .08, f, .06, wallh * .55, wm, 'front wall low')
        for i in range(5):
            xx = -f / 2 + .05 + i * (f - .1) / 4
            BM(xx, -f * .38, H, xx * .1, 0, H + .3 + .02 * t, .035, 'wood'); BM(xx, f * .38, H, xx * .1, 0, H + .3 + .02 * t, .035, 'wood')
        BM(-f / 2, 0, H + .28 + .02 * t, f / 2, 0, H + .28 + .02 * t, .04, 'wood')
        for k in range(3): B(f * .3 - k * .18, f * .1, H + .08 + k * .05, .16, .05, .02, s_roof_mat(t), 'tiles')
    if stage >= 2: scaffold(0, -f * .4 - .1, f + .1, .1 + wallh + (.25 if stage == 3 else .1))
    if stage >= 2: scaffold(f / 2 + .12, 0, f * .6, .1 + wallh + .1, sides=('side',))
    # material piles: timber, stone blocks, sand and a wheelbarrow; a hand crane for stone buildings
    for i in range(4): CY(-f / 2 - .22 + (i % 2) * .08, -.2 + (i // 2) * .0, .02 + (i // 2) * .09, .045, .5, 'wood', 8).rotation_euler = (0, math.radians(90), 0)
    for i in range(3 + stage): B(f / 2 + .12 + (i % 3) * .1, -f * .55 - (i // 3) * .1, .02 + (i // 3) * .07, .09, .08, .07, 'stoneL' if t >= 3 else 'wood', 'material')
    CY(-.1, -f * .55 - .12, .02, .13, .07, 'hay', 14, r2=.05)
    B(.2, -f * .55 - .12, .06, .12, .08, .04, 'wood', 'barrow'); BM(.2, -f * .55 - .12, .06, .34, -f * .55 - .12, .12, .02, 'woodD'); CY(.2, -f * .55 - .12, .0, .035, .02, 'woodD', 8).rotation_euler = (0, math.radians(90), 0)
    if t >= 3 and stage >= 2:
        BM(-f / 2 - .15, f * .3, .02, -f / 2 - .15, f * .3, .85, .04, 'wood'); BM(-f / 2 - .15, f * .3, .85, -f / 2 + .15, f * .3, .8, .03, 'wood'); BM(-f / 2 + .1, f * .3, .8, -f / 2 + .1, f * .3, .45, .01, 'rope'); B(-f / 2 + .1, f * .3, .38, .09, .07, .07, 'stoneL', 'hung')
    BM(f / 2 + .3, f * .2, .02, f / 2 + .3, f * .2, .5, .02, 'woodD'); B(f / 2 + .38, f * .2, .35, .16, .015, .12, 'cloth', 'flag')
    if stage >= 2: smoke_at(-f / 2 - .1, -.2, .12)       # a builders' cooking fire
    INFO['w'] = f + .3; INFO['d'] = f; INFO['tall'] = .9; INFO['wallmat'] = wm; INFO['stump'] = .08

def s_roof_mat(t): return {1: 'thatchM', 2: 'shingle', 3: 'tile', 4: 'slate', 5: 'blueroof'}[t]

def b_field(t):
    """a farm field about one tile big; the tier is the farm's: sparse and weedy at 1, lush with a fence and scarecrow at 5. damaged = trampled, ruin = burnt"""
    rnd = random.Random(70 + t); W = 1.0; D = 1.0
    B(0, 0, 0, W + .1, D + .1, .02, 'soil', 'field')
    rows = 8 if t == 1 else 9
    for i in range(rows):
        y = -D / 2 + .06 + i * (D - .12) / (rows - 1)
        B(0, y + .035, .02, W, .03, .015, 'soil', 'furrow')
        if DMG and i % 3 == 1:
            B(0, y, .02, W * .9, .05, .012, 'char', 'trampled'); continue
        n = 16
        for j in range(n):
            x = -W / 2 + .06 + j * (W - .12) / (n - 1)
            if t == 1 and rnd.random() < .35: continue        # bare patches, weedy
            if DMG and rnd.random() < .3: continue
            h = .05 + .02 * t + rnd.uniform(0, .03) * (1 if not DMG else .4)
            B(x + rnd.uniform(-.012, .012), y, .02, .03, .045, h, 'wheat' if t > 1 else 'moss', 'crop')
    if t >= 2:
        for i in range(8): B(-W / 2 + i * W / 7, -D / 2 - .04, .02, .03, .03, .1 + .01 * t, 'wood' if t < 4 else 'stone', 'fencepost')
        B(0, -D / 2 - .04, .08, W + .05, .015, .015, 'wood', 'rail')
        if DMG:
            for k in range(2): rnd_rot(B(rnd.uniform(-.3, .3), -D / 2 - .12, .0, .18, .02, .02, 'wood', 'brokenrail'), rnd)
    if t >= 3:
        BM(.38, .3, .02, .38, .3, .34, .025, 'woodD'); BM(.28, .3, .26, .48, .3, .26, .02, 'woodD'); CY(.38, .3, .34, .04, .05, 'hay', 8); B(.38, .29, .17, .1, .02, .1, 'cloth' if not DMG else 'char', 'shirt')
    if t >= 4:
        for (hx, hy) in ((-.4, .38), (.42, -.25)): CY(hx, hy, .02, .07, .1, 'hay', 12, r2=.065); CY(hx, hy, .12, .065, .06, 'hay', 12, r2=.01)
    if t == 5:
        for k in range(3): CY(-.3 + k * .2, .5, .02, .02, .1, 'woodD', 6); CY(-.3 + k * .2, .5, .1, .07, .07, 'leaf', 8, r2=.02)
    INFO['w'] = W; INFO['d'] = D; INFO['tall'] = .3; INFO['wallmat'] = 'char'; INFO['stump'] = .03

def b_yard(t):
    """kitchen garden behind a house: cabbage and bean rows, bean poles, a low fence; the tier is the house's"""
    rnd = random.Random(90 + t); W, D = .9, .7
    B(0, 0, 0, W + .06, D + .06, .02, 'soil', 'plot')
    for i in range(4):
        y = -D / 2 + .1 + i * .16
        B(0, y, .02, W - .1, .1, .03, 'soil', 'bed')
        for j in range(7):
            x = -W / 2 + .1 + j * (W - .2) / 6
            if i % 2 == 0: CY(x, y, .04, .04, .05, 'leaf', 8, r2=.03)
            else: BM(x, y, .03, x + .02, y, .22, .014, 'woodD'); CY(x + .02, y, .12, .03, .08, 'leaf', 6, r2=.02)
    for i in range(7): B(-W / 2 + i * W / 6, -D / 2 - .03, .02, .025, .025, .09, 'wood', 'fencepost')
    B(0, -D / 2 - .03, .07, W, .012, .012, 'wood', 'rail')
    if t >= 3: CY(.35, .2, .02, .06, .08, 'hay', 10, r2=.05); CY(.35, .2, .1, .06, .05, 'hay', 10, r2=.01)
    if t >= 4: B(-.4, .22, .02, .12, .08, .1, 'wood', 'cold frame'); B(-.4, .22, .12, .13, .09, .015, 'glass', 'glass')
    INFO['w'] = W; INFO['d'] = D; INFO['tall'] = .25; INFO['wallmat'] = 'soil'

def b_prop(kind, t):
    if kind == 'hay':
        for (dx, dy, r) in ((-.14, 0, .14), (.15, .04, .11), (.0, -.14, .09)): CY(dx, dy, .0, r, r * 1.1, 'hay', 14, r2=r * .95); CY(dx, dy, r * 1.1, r * .95, r * .55, 'hay', 14, r2=.01)
    elif kind == 'logs':
        for i in range(10):
            CY(-.22 + (i % 4) * .13, -.05 + (i // 4) * .0 + (i // 4) * .0, .0 + (i // 4) * .1, .05, .6, 'wood', 10).rotation_euler = (0, math.radians(90), 0)
        for i in range(4): B(.3, .22 - i * .02, .02 + i * .03, .3, .12, .03, 'woodD' if i % 2 else 'wood', 'plank')
    elif kind == 'stone':
        rr = random.Random(3)
        for i in range(7): rnd_rot(B(-.24 + (i % 4) * .15, -.1 + (i // 4) * .17, (i // 5) * .1, .13, .1, .09, 'stoneL' if i % 2 else 'rock', 'block'), rr)
        B(.3, .15, .02, .22, .14, .04, 'rock', 'slab')
    elif kind == 'cart':
        B(0, 0, .1, .5, .28, .07, 'wood', 'bed'); B(0, .14, .1, .5, .02, .1, 'wood', 'side'); B(0, -.14, .1, .5, .02, .1, 'wood', 'side')
        for sx in (-.2, .2): CY(sx, .17, .1, .1, .03, 'woodD', 14).rotation_euler = (math.radians(90), 0, 0); CY(sx, -.17, .1, .1, .03, 'woodD', 14).rotation_euler = (math.radians(90), 0, 0)
        BM(.25, 0, .12, .62, 0, .08, .025, 'woodD')
        for k in range(4): B(-.12 + k * .08, 0, .17, .07, .1, .07, 'hay', 'sack')
    elif kind == 'barrels':
        for (dx, dy) in ((-.14, 0), (.1, .02), (-.02, -.14), (.22, -.12)): barrel(dx, dy)
        crate(-.25, -.15, 0, .13)
    elif kind == 'dummies':
        for dx in (-.25, .0, .25):
            BM(dx, 0, 0, dx, 0, .34, .045, 'wood'); BM(dx - .14, 0, .24, dx + .14, 0, .24, .03, 'wood'); CY(dx, 0, .34, .05, .06, 'hay', 8); B(dx, -.01, .12, .17, .03, .17, 'canvas', 'padding')
    INFO['w'] = .7; INFO['d'] = .5; INFO['tall'] = .4; INFO['wallmat'] = 'wood'; INFO['stump'] = .05

OK_ONLY = ('site1', 'site2', 'site3', 'yard', 'prop_hay', 'prop_logs', 'prop_stone', 'prop_cart', 'prop_barrels', 'prop_dummies')
TIERS_OF = {'prop_hay': (1,), 'prop_logs': (1,), 'prop_stone': (1,), 'prop_cart': (1,), 'prop_barrels': (1,), 'prop_dummies': (1,)}

KINDS = [('house', b_house), ('hall', b_hall), ('farm', b_farm), ('lumbermill', b_lumber), ('quarry', b_quarry), ('mine', b_mine), ('warehouse', b_warehouse),
         ('well', b_well), ('garden', b_garden), ('barracks', b_barracks), ('academy', b_academy), ('tavern', b_tavern), ('watchtower', b_watch),
         ('wall', b_wall), ('wallv', b_wall), ('gate', b_gate), ('gatev', b_gatev), ('field', b_field), ('yard', b_yard),
         ('site1', lambda t: b_site(1, t)), ('site2', lambda t: b_site(2, t)), ('site3', lambda t: b_site(3, t)),
         ('prop_hay', lambda t: b_prop('hay', t)), ('prop_logs', lambda t: b_prop('logs', t)), ('prop_stone', lambda t: b_prop('stone', t)), ('prop_cart', lambda t: b_prop('cart', t)), ('prop_barrels', lambda t: b_prop('barrels', t)), ('prop_dummies', lambda t: b_prop('dummies', t))]

# ------------------------------------------------------------------ damage and ruin
def cut(o, x, y, z, w, d, h):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts); bmesh.ops.translate(bm, vec=(x, y, z), verts=bm.verts)
    me = bpy.data.meshes.new('cutter'); bm.to_mesh(me); bm.free(); c = bpy.data.objects.new('cutter', me); bpy.context.collection.objects.link(c)
    mod = o.modifiers.new('cut', 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.object = c; mod.solver = 'EXACT'
    bpy.context.view_layer.objects.active = o
    try: bpy.ops.object.modifier_apply(modifier='cut')
    except Exception as e: print('cut failed', e)
    bpy.data.objects.remove(c)

def rnd_rot(o, rnd):
    o.rotation_euler = (rnd.uniform(-.4, .4), rnd.uniform(-.4, .4), rnd.uniform(0, 3.1)); return o

def rubble(cx, cy, w, d, n, rnd, mats, zmax=.12, size=(.04, .1)):
    for i in range(n):
        s = rnd.uniform(*size); x = cx + rnd.uniform(-w / 2, w / 2); y = cy + rnd.uniform(-d / 2, d / 2)
        o = B(x, y, rnd.uniform(0, zmax) * (1 - abs(x - cx) / (w / 2 + .01) * .6), s, s * rnd.uniform(.7, 1.2), s * rnd.uniform(.5, 1), rnd.choice(mats), 'rubble'); rnd_rot(o, rnd)

def damage(kind, t):
    rnd = random.Random(hash((kind, t)) & 0xffff)
    w, d = INFO['w'], INFO['d']
    mats = [INFO['wallmat'], INFO['roofmat'], 'woodD']
    if kind == 'watchtower' and t >= 3:
        for o in INFO['walls']:
            cut(o, w * .3, -w * .38, INFO['tall'] * .5, .34, .3, .4); cut(o, -w * .3, -w * .4, .6, .2, .2, .25)
        B(w * .32, -w * .6, 0, .12, .1, .08, INFO['wallmat'], 'chunk'); B(-.1, -w * .62, 0, .1, .08, .06, INFO['wallmat'], 'chunk')
    if kind in ('wall', 'wallv'):
        for o in INFO['walls']:
            cut(o, rnd.uniform(.0, .2), -d / 2 - .02, INFO['tall'] - .1, .34, d * .6, .2)     # a bite out of the top
            cut(o, -.33, -d / 2 - .02, INFO['tall'] - .2, .16, d * .5, .12)
        if t == 1:
            B(.1, 0, 0, .05, .05, .3, 'char', 'burnt'); B(-.25, -.03, .0, .5, .04, .22, 'char', 'scorch')
        for k in range(5): B(rnd.uniform(-.4, .4), -d / 2 - .12 - rnd.uniform(0, .12), 0, .1, .08, .07, INFO['wallmat'], 'chunk')
        B(-.15, -d / 2 - .008, .1, .3, .01, .22, 'char', 'scorch'); B(.3, -d / 2 - .008, .25, .2, .01, .18, 'char', 'crack')
        rubble(0.1, -d / 2 - .1, .6, .18, 8, rnd, [INFO['wallmat']], .08)
        return
    if kind in ('gate', 'gatev'):
        for d_ in INFO.get('door', []):
            d_.rotation_euler = (0, math.radians(14), 0); d_.location.x = .05; d_.location.y -= .04
        gx = .45 if kind == 'gate' else 0
        for o in INFO['walls']: cut(o, gx, -d / 2 - .02, INFO['tall'] - .55, .3, .3, .18)
        B(-.2 if kind == 'gate' else 0, -d / 2 - .01, .1, .45 if kind == 'gate' else .3, .01, .5, 'char', 'scorch'); B(.1, -d / 2 - .22, 0, .3, .1, .05, 'woodD', 'plank'); rubble(gx - .1, -d / 2 - .15, .6, .25, 8, rnd, [INFO['wallmat'], 'woodD'], .08)
    # roofs: a hole cut through, charred rafters, dark inside, fallen tiles
    for (o, x, y, z, W, D, h, rx) in INFO['roofs']:
        if W < .5 or D < .35 or o.name.startswith(('dormer', 'porch', 'frame')): continue
        hx, hy = x + (W * .18 if rx else 0), y - D * .1
        cut(o, hx, hy, z + h * .45, W * .3, D * .45, h * .9)
        B(hx, hy, z + h * .2, W * .28, D * .42, .02, 'char', 'inside')
        for k in range(3): B(hx - W * .12 + k * W * .12, hy, z + h * .35 - k * 0, .03, D * .5, .035, 'char', 'rafter').rotation_euler = (math.radians(-18), 0, 0)
        break
    if INFO['roofs']:
        o, x, y, z, W, D, h, rx = INFO['roofs'][0]
        for k in range(6): rnd_rot(B(x + rnd.uniform(-W / 2, W / 2), y - D / 2 - rnd.uniform(.03, .18), 0, .08, .06, .02, INFO['roofmat'], 'fallen'), rnd)
        for (fx, fy, fz, fw, fh) in INFO['fronts']:
            B(fx - fw * .28, fy - .008, .05, fw * .24, .01, fh * .6, 'char', 'scorch'); B(fx + fw * .3, fy - .008, fh * .3, fw * .12, .01, fh * .4, 'char', 'scorch')
            for o2 in INFO['walls'][:1]: cut(o2, fx + fw / 2, fy, fh * .9, .24, .3, .22)
    if not INFO['fronts']:
        for k in range(3): B(rnd.uniform(-w * .35, w * .35), rnd.uniform(-d * .35, d * .1), .0, rnd.uniform(.2, .35), rnd.uniform(.12, .2), .012, 'char', 'scorch')
        rubble(0, -d * .3, w * .8, d * .3, 7, rnd, [INFO['wallmat'], 'woodD', 'char'], .06)
    INFO['smoke'] = INFO['smoke'][:1]    # a lone thin smoke from the damaged one

def ruin(kind, t):
    rnd = random.Random(hash((kind, t, 'r')) & 0xffff)
    for o in list(CREATED):
        if o.name.startswith('cutter'): continue
        bpy.data.objects.remove(o)
    CREATED.clear()
    w, d, st = INFO['w'], INFO['d'], INFO['stump']; wm = INFO['wallmat']; rm = INFO['roofmat']
    if kind == 'field':     # burnt field: black earth, charred stubble, a few broken fence posts
        B(0, 0, 0, w + .1, d + .1, .02, 'ash', 'burnt')
        for i in range(70): B(rnd.uniform(-w / 2, w / 2), rnd.uniform(-d / 2, d / 2), .02, .02, .03, rnd.uniform(.02, .07), 'char', 'stubble')
        for i in range(5): B(-w / 2 + i * w / 4, -d / 2 - .04, .02, .03, .03, rnd.uniform(.03, .1), 'char', 'post')
        for k in range(3): B(rnd.uniform(-.35, .35), rnd.uniform(-.35, .35), .02, rnd.uniform(.2, .3), rnd.uniform(.1, .18), .01, 'char', 'scorch')
        INFO['smoke'] = [(rnd.uniform(-.15, .15), rnd.uniform(-.1, .1), .05)]; return
    horiz = kind != 'wallv'
    B(0, 0, 0, w + .2, d + .2, .015, 'ash', 'scorched ground')
    B(0, 0, .0, w * .96, d * .96, .02, 'dirt', 'floor')
    # broken wall stumps around the footprint: random heights, bigger for stone and higher tiers
    nseg = max(4, int(w * 7))
    for side, (sx, sy, ln, vert) in enumerate([(0, -d / 2, w, False), (0, d / 2, w, False), (-w / 2, 0, d, True), (w / 2, 0, d, True)]):
        n = max(3, int(ln * 6));
        for i in range(n):
            seg = ln / n; pos = -ln / 2 + seg * (i + .5)
            if rnd.random() < .22: continue
            hh = rnd.uniform(.04, st) * (1.0 if rnd.random() < .7 else .45)
            if kind in ('wall', 'wallv', 'gate') and side in (2, 3): continue
            if vert: B(sx, pos, .02, .09, seg * .95, hh, wm, 'stump')
            else: B(pos + sx, sy, .02, seg * .95, .09, hh, wm, 'stump')
    rubble(0, 0, w * .9, d * .9, 16 + int(w * d * 14), rnd, [wm, wm, rm, 'woodD', 'char'], st * .8, (.04, .11))
    for k in range(3 + int(w * 2)):       # charred beams, some leaning
        x = rnd.uniform(-w * .4, w * .4); y = rnd.uniform(-d * .4, d * .4); a = rnd.uniform(0, 6.28); L = rnd.uniform(.2, .4)
        BM(x, y, .03, x + math.cos(a) * L, y + math.sin(a) * L, rnd.uniform(.03, .22), .04, 'char')
    for k in range(4): B(rnd.uniform(-w * .4, w * .4), rnd.uniform(-d * .4, d * .4), .02, rnd.uniform(.15, .3), rnd.uniform(.12, .22), .01, 'ash', 'ash')
    if kind in ('gate', 'gatev'):
        for sx in (-1, 1): B(sx * w * .38, 0, .02, .26, d * .8, st + .12, wm, 'pier'); rubble(sx * w * .38, 0, .3, d * .8, 6, rnd, [wm], .2)
        for k in range(3): rnd_rot(B(rnd.uniform(-.2, .2), -d / 2 - .1, .02, .4, .06, .03, 'woodD', 'door plank'), rnd)
    INFO['smoke'] = [(rnd.uniform(-.1, .1), rnd.uniform(-.05, .05), .06)]    # embers

def rotate90():
    for o in CREATED:
        if o.name.startswith('cutter'): continue
        l = o.location; o.location = Vector((-l.y, l.x, l.z))
        if o.rotation_mode == 'QUATERNION': o.rotation_quaternion = Quaternion((0, 0, 1), math.pi / 2) @ o.rotation_quaternion
        else: o.rotation_euler.z += math.pi / 2
    INFO['smoke'] = []

# ------------------------------------------------------------------ main
if __name__ == '__main__':
    global_meta = json.load(open(os.path.join(OUT, 'meta.json'))) if os.path.exists(os.path.join(OUT, 'meta.json')) else {}
    jobs = [(k, fn, t, st) for (k, fn) in KINDS for t in TIERS_OF.get(k, range(1, 6)) for st in (('',) if k in OK_ONLY else ('', '_dmg', '_ruin'))]
    for k, fn, t, st in jobs:
        name = '%s_t%d%s' % (k, t, st)
        if FILTER and not any(f == name or name.startswith(f + '_') or f == k for f in FILTER): continue
        R.SCALE = KSCALE[k]; t0 = time.time(); R.reset(); R.MAT.clear(); EX.clear(); CREATED.clear(); INFO = new_info(); INFO['kind'] = k
        R.bpy.context.scene.cycles.samples = 32
        DMG = (st == '_dmg'); fn(t)
        if st == '_dmg': damage(k, t)
        elif st == '_ruin': ruin(k, t)
        if k == 'wallv': rotate90()
        # chimney smoke anchors as pixel offsets from the ground anchor (full frame px)
        bpy.context.view_layer.update()      # camera matrix must be current before projecting
        sc = bpy.context.scene; cam = sc.camera
        o0 = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
        sm = []
        for (x, y, z) in INFO['smoke']:
            v = world_to_camera_view(sc, cam, Vector((x, y, z))); sm.append([round((v.x - o0.x) * R.S, 1), round(-(v.y - o0.y) * R.S, 1)])
        sc.render.filepath = os.path.join(OUT, name + '.png')
        if not os.environ.get('META_ONLY'): bpy.ops.render.render(write_still=True)
        global_meta[name] = {'ox': round(o0.x * R.S, 1), 'oy': round((1 - o0.y) * R.S, 1), 'ppu': round(R.S / R.SCALE, 2), 'smoke': sm}
        print('rendered', name, round(time.time() - t0, 1), 's', flush=True)
        json.dump(global_meta, open(os.path.join(OUT, 'meta.json'), 'w'))
