"""Ascension art pipeline prototype (stage 7y): procedural medieval town pieces -> transparent PNG sprites.
Run:  python3 tools/art/render_town.py OUTDIR      (needs `pip install bpy`; Cycles on CPU, no GPU needed)
Then: python3 tools/art/pack_atlas.py OUTDIR       (packs to game/art/town-atlas.webp + town-atlas.js)
All geometry is built in code (no downloaded assets, so no licence issues). Camera is orthographic, 40 degrees above the
ground, looking north, so the picture matches the game's oblique projection (front face + roof, light from upper left)."""
import bpy, bmesh, math, sys, os, random
from mathutils import Vector
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'
os.makedirs(OUT, exist_ok=True)
S = 448            # sprite size in px
SCALE = 3.4        # world units across a sprite (1 tile = 1 unit)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 40
    sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3
    sc.render.resolution_x = S; sc.render.resolution_y = S; sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.62, .72, .80, 1); bg.inputs[1].default_value = .55
    # warm low sun from upper left (shadows fall to lower right, like the 2D art)
    bpy.ops.object.light_add(type='SUN'); sun = bpy.context.object
    sun.rotation_euler = (math.radians(58), 0, math.radians(-38)); sun.data.energy = 4.2; sun.data.angle = math.radians(6)
    sun.data.color = (1, .93, .80)
    # shadow-catcher ground so each sprite carries its own soft shadow
    bpy.ops.mesh.primitive_plane_add(size=14); g = bpy.context.object; g.is_shadow_catcher = True
    bpy.ops.object.camera_add(); c = bpy.context.object
    c.data.type = "ORTHO"; c.data.ortho_scale = SCALE; c.data.shift_x = 0.2  # shadows fall to the right: keep room so they are not clipped
    el = math.radians(40)
    d = 20
    c.location = (0, -d * math.cos(el), d * math.sin(el) + 0.9)
    c.rotation_euler = (math.radians(90) - el, 0, 0)
    sc.camera = c

def mat(name, col, rough=.85, bump=.35, scale=18, noise=True, emit=None, col2=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    if noise:
        tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = 8; n.inputs['Roughness'].default_value = .65
        nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        ramp = nt.nodes.new('ShaderNodeValToRGB'); c2 = col2 or tuple(max(0, x * .62) for x in col[:3]) + (1,)
        ramp.color_ramp.elements[0].color = c2; ramp.color_ramp.elements[1].color = col
        ramp.color_ramp.elements[0].position = .32; ramp.color_ramp.elements[1].position = .68
        nt.links.new(n.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
        bm = nt.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = bump
        nt.links.new(n.outputs['Fac'], bm.inputs['Height']); nt.links.new(bm.outputs['Normal'], b.inputs['Normal'])
    else:
        b.inputs['Base Color'].default_value = col
    if emit:
        b.inputs['Emission Color'].default_value = emit; b.inputs['Emission Strength'].default_value = 3
    return m

def C(h, a=1):
    h = h.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda x: x ** 2.2
    return (f(r), f(g), f(b), a)

MAT = {}
def M(k):
    if k not in MAT:
        MAT[k] = {
            'thatch': lambda: mat('thatch', C('#b98a3e'), .95, 1.2, 55, col2=C('#6e4a22')),
            'thatchM': lambda: mat('thatchM', C('#8c8a52'), .95, 1.2, 55, col2=C('#4e4a2a')),
            'plaster': lambda: mat('plaster', C('#e4d6b0'), .9, .25, 14, col2=C('#bba978')),
            'timber': lambda: mat('timber', C('#5b3d24'), .8, .5, 30, col2=C('#2e1d10')),
            'shingle': lambda: mat('shingle', C('#8a5a34'), .85, 1.0, 40, col2=C('#4a2e1a')),
            'stone': lambda: mat('stone', C('#a8a39a'), .9, .9, 9, col2=C('#6b675f')),
            'stoneL': lambda: mat('stoneL', C('#c3beb2'), .9, .8, 9, col2=C('#8c887e')),
            'tile': lambda: mat('tile', C('#b5472f'), .7, .9, 45, col2=C('#6a2316')),
            'slate': lambda: mat('slate', C('#5b6f86'), .6, .7, 40, col2=C('#2d3a4a')),
            'wood': lambda: mat('wood', C('#7a5638'), .85, .8, 22, col2=C('#42291a')),
            'woodD': lambda: mat('woodD', C('#4a3220'), .85, .5, 22, col2=C('#25170d')),
            'canvas': lambda: mat('canvas', C('#e9dcb8'), .95, .5, 25, col2=C('#c9b88a')),
            'red': lambda: mat('red', C('#a8322a'), .8, .3, 20, col2=C('#6a1c18')),
            'dirt': lambda: mat('dirt', C('#9a7a4c'), 1, .6, 12, col2=C('#6a5030')),
            'glass': lambda: mat('glass', C('#f2c46a'), .3, 0, 1, noise=False, emit=C('#ffb347')),
            'iron': lambda: mat('iron', C('#3a3838'), .5, 0, 1, noise=False),
            'moss': lambda: mat('moss', C('#5d7a46'), 1, .5, 20, col2=C('#34502a')),
        }[k]()
    return MAT[k]

def obj_from(bm, name, material, smooth=False):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(M(material) if isinstance(material, str) else material)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o

def box(x, y, z, w, d, h, material, name='box'):
    """box centred on (x,y), base at z; w along x, d along y"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts); bmesh.ops.translate(bm, vec=(x, y, z + h / 2), verts=bm.verts)
    return obj_from(bm, name, material)

def gable(x, y, z, w, d, h, over, material, name='roof', ridge_x=True):
    """prism roof, ridge along x (or y); eaves overhang by `over`"""
    bm = bmesh.new()
    W, D = w + 2 * over, d + 2 * over
    if ridge_x:
        v = [bm.verts.new(p) for p in [(-W / 2, -D / 2, 0), (W / 2, -D / 2, 0), (W / 2, D / 2, 0), (-W / 2, D / 2, 0), (-W / 2 - over * .3, 0, h), (W / 2 + over * .3, 0, h)]]
        faces = [(0, 1, 5, 4), (3, 4, 5, 2), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]
    else:
        v = [bm.verts.new(p) for p in [(-W / 2, -D / 2, 0), (W / 2, -D / 2, 0), (W / 2, D / 2, 0), (-W / 2, D / 2, 0), (0, -D / 2 - over * .3, h), (0, D / 2 + over * .3, h)]]
        faces = [(0, 1, 4), (3, 5, 2), (0, 4, 5, 3), (1, 2, 5, 4), (0, 3, 2, 1)]
    for f in faces: bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.translate(bm, vec=(x, y, z), verts=bm.verts)
    return obj_from(bm, name, material)

def cyl(x, y, z, r, h, material, seg=20, r2=None, name='cyl'):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=(r if r2 is None else r2), depth=h)
    bmesh.ops.translate(bm, vec=(x, y, z + h / 2), verts=bm.verts)
    return obj_from(bm, name, material, smooth=True)

def beam(x1, y1, z1, x2, y2, z2, t, material):
    a, b = Vector((x1, y1, z1)), Vector((x2, y2, z2)); L = (b - a).length
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(t, t, L), verts=bm.verts)
    o = obj_from(bm, 'beam', material); o.location = (a + b) / 2
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(b - a)
    return o

def front_timber(x, y, z, w, h, t=.035, cross=True):
    """half-timber frame on the front (-y) face of a wall"""
    yy = y - .004
    for fx in (-w / 2, 0, w / 2): beam(x + fx, yy, z, x + fx, yy, z + h, t, M('timber'))
    beam(x - w / 2, yy, z, x + w / 2, yy, z, t, M('timber')); beam(x - w / 2, yy, z + h, x + w / 2, yy, z + h, t, M('timber'))
    beam(x - w / 2, yy, z + h * .5, x + w / 2, yy, z + h * .5, t * .8, M('timber'))
    if cross:
        beam(x - w / 2, yy, z, x, yy, z + h * .5, t * .8, M('timber')); beam(x + w / 2, yy, z, x, yy, z + h * .5, t * .8, M('timber'))

def door(x, y, z, w, h, arch=True):
    box(x, y - .004, z, w, .04, h, 'woodD', 'door')
    if arch: cyl(x, y - .006, z + h, w / 2, .04, 'woodD', 18, name='arch').rotation_euler = (math.radians(90), 0, 0)
    box(x + w * .28, y - .03, z + h * .45, .03, .02, .03, 'iron')

def window(x, y, z, s):
    box(x, y - .004, z, s, .035, s * 1.15, 'glass', 'win')
    box(x, y - .02, z + s * 1.15, s + .06, .03, .035, 'woodD'); box(x, y - .02, z - .03, s + .06, .035, .035, 'woodD')
    box(x, y - .02, z + s * .5, .02, .03, s * 1.15, 'woodD'); 

def chimney(x, y, z, h=.45, mat_='stone'):
    box(x, y, z, .17, .17, h, mat_); box(x, y, z + h, .22, .22, .05, 'stoneL')

def barrel(x, y, z=0):
    cyl(x, y, z, .06, .12, 'wood', 14, r2=.05)

def crate(x, y, z=0, s=.1): box(x, y, z, s, s, s, 'wood')

def tuft_base(x, y, w, d):
    """packed-earth footing under a building (blends into any ground when the atlas is composed)"""
    box(x, y, 0, w + .18, d + .18, .015, 'dirt', 'footing')

# ---------- pieces ----------
def house(tier):
    w, d = (.95, .78) if tier == 1 else (1.05, .84) if tier == 2 else (1.12, .9)
    tuft_base(0, 0, w, d)
    if tier == 1:      # wattle-and-daub cottage, mossy thatch, round-top door
        h = .38; box(0, 0, 0, w, d, h, 'plaster')
        front_timber(0, -d / 2, 0, w * .96, h * .96, .03, cross=False)
        gable(0, 0, h, w, d, .5, .14, 'thatchM', ridge_x=True)
        door(-.2, -d / 2, 0, .2, .26); window(.25, -d / 2, .15, .13)
        chimney(.3, .1, h + .22, .35)
    elif tier == 2:    # timber-frame, shingle roof, upper window, garden fence
        h = .5; box(0, 0, 0, w, d, h, 'plaster'); box(0, 0, 0, w + .03, d + .03, .06, 'stone')
        front_timber(0, -d / 2, .06, w * .97, h - .08, .035)
        gable(0, 0, h, w, d, .55, .15, 'shingle', ridge_x=True)
        door(-.28, -d / 2, .06, .2, .3); window(.22, -d / 2, .2, .15)
        chimney(.33, .08, h + .25, .45)
        gable(.0, -d / 2 - .05, h - .02, .3, .12, .22, .03, 'shingle', ridge_x=False, name='dormer')
        box(0, -d / 2 - .02, h + .02, .15, .05, .14, 'plaster'); window(0, -d / 2 - .06, h + .04, .08)
    else:              # stone ground floor, timber upper storey, red tile roof, chimney, lantern
        h1, h2 = .34, .34
        box(0, 0, 0, w, d, h1, 'stone'); box(0, -.02, h1, w + .08, d + .08, h2, 'plaster')
        front_timber(0, -d / 2 - .06, h1, w * 1.0, h2, .04)
        gable(0, 0, h1 + h2, w + .06, d + .06, .6, .17, 'tile', ridge_x=True)
        door(-.3, -d / 2, 0, .22, .28); window(.25, -d / 2, .08, .14); window(-.28, -d / 2 - .06, h1 + .1, .13); window(.22, -d / 2 - .06, h1 + .1, .13)
        chimney(.36, .1, h1 + h2 + .28, .5); box(.5, -d / 2 - .06, h1 + .02, .02, .1, .02, 'iron')
        cyl(.5, -d / 2 - .12, h1 - .12, .035, .07, 'glass', 8)
    barrel(w / 2 + .12, -d / 2 + .05); 
    if tier >= 2: crate(-w / 2 - .12, -d / 2 + .04)

def wall_section():
    """straight stone curtain wall piece, one tile long, with walkway and crenellations"""
    L, T, H = 1.0, .34, .62
    box(0, 0, 0, L, T, H, 'stone', 'wall')
    box(0, .02, H, L, T * .96, .05, 'stoneL', 'walkway')
    for i in range(4):
        box(-L / 2 + .125 + i * .25, -T / 2 + .03, H + .05, .13, .06, .1, 'stoneL', 'merlon')
        box(-L / 2 + .125 + i * .25, T / 2 - .03, H + .05, .13, .06, .1, 'stoneL', 'merlon')
    for i in range(3): box(-.34 + i * .34, -T / 2 - .005, .0, .02, .01, H, 'stoneL')   # batter lines
    box(0, 0, 0, L + .02, T + .12, .05, 'stoneL', 'plinth')

def gate():
    """gatehouse: solid stone block with a banded double door in a stone frame, crenellated top, red tile roof, banner"""
    w, d, h = 1.5, .6, .85
    box(0, 0, 0, w + .1, d + .12, .05, 'stoneL', 'plinth')
    box(0, 0, .05, w, d, h - .05, 'stone', 'block')
    box(0, 0, h, w + .08, d + .08, .05, 'stoneL', 'cornice')
    for i in range(6):
        box(-.62 + i * .248, -d / 2 - .02, h + .05, .14, .07, .1, 'stoneL', 'merlon')
    # door frame, double door, iron bands, lamps
    box(0, -d / 2 - .005, .05, .62, .03, .62, 'stoneL', 'frame')
    box(0, -d / 2 - .02, .05, .5, .03, .5, 'woodD', 'doors')
    box(0, -d / 2 - .035, .05, .012, .02, .5, 'iron')
    for z in (.18, .4): box(0, -d / 2 - .04, z, .5, .02, .03, 'iron')
    cyl(0, -d / 2 - .02, .55, .25, .03, 'woodD', 24, name='doorarch').rotation_euler = (math.radians(90), 0, 0)
    for sx in (-.55, .55): cyl(sx, -d / 2 - .04, .5, .035, .06, 'glass', 8)
    for sx in (-.58, .58): box(sx, -d / 2 - .005, .55, .04, .02, .2, 'iron')       # arrow slits
    gable(0, 0, h + .05, 1.1, d - .1, .38, .09, 'tile', ridge_x=True)
    beam(0, -d / 2 - .03, h + .3, 0, -d / 2 - .03, h + .72, .02, M('woodD'))
    box(0, -d / 2 - .04, h + .45, .22, .02, .26, 'red')

def tower():
    """round stone tower with conical red roof and arrow slits"""
    r, h = .42, 1.25
    cyl(0, 0, 0, r + .05, .08, 'stoneL', 28, r2=r + .02, name='base')
    cyl(0, 0, .08, r, h, 'stone', 28, r2=r * .96, name='shaft')
    cyl(0, 0, h + .08, r + .1, .06, 'stoneL', 28, r2=r + .06, name='corbel')
    cyl(0, 0, h + .14, r + .08, .16, 'stone', 28, name='top')
    cyl(0, 0, h + .3, r + .16, .55, 'red', 28, r2=.0, name='roof')
    cyl(0, 0, h + .84, .02, .22, 'iron', 6, name='finial')
    box(.0, -.03, h + 1.0, .16, .02, .12, 'red')
    for z in (.45, .9): box(0, -r + .005, z, .045, .03, .2, 'iron')
    box(0, -r + .0, .2, .22, .03, .3, 'woodD')

def tent(big=False):
    """canvas tent with patched flaps and a pennant; big = round command tent with red roof"""
    if not big:
        bm = bmesh.new()
        v = [bm.verts.new(p) for p in [(-.5, -.45, 0), (.5, -.45, 0), (.5, .45, 0), (-.5, .45, 0), (-.5, 0, .55), (.5, 0, .55)]]
        for f in [(0, 1, 5, 4), (3, 4, 5, 2), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]: bm.faces.new([v[i] for i in f])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); obj_from(bm, 'tent', 'canvas')
        box(0, -.45, 0, .018, .01, .0001, 'iron')
        # open flap (dark), poles, ropes, patch
        bm = bmesh.new(); v = [bm.verts.new(p) for p in [(-.52, -.455, 0), (-.52, -.455, .0), (0, -.455, .0)]]
        box(-.5, -.45, 0, .03, .03, .62, 'wood'); box(.5, -.45, 0, .03, .03, .62, 'wood')
        box(0, -.452, 0, .26, .02, .3, 'woodD'); box(.25, -.1, .27, .2, .2, .01, 'red'); 
        beam(-.5, -.45, .62, -.7, -.62, 0, .012, M('woodD')); beam(.5, -.45, .62, .7, -.62, 0, .012, M('woodD'))
        beam(0, 0, .56, 0, 0, .8, .015, M('woodD')); box(.1, 0, .66, .2, .01, .12, 'red')
    else:
        cyl(0, 0, 0, .55, .3, 'canvas', 28, name='drum'); cyl(0, 0, .3, .62, .5, 'red', 28, r2=.02, name='roof')
        cyl(0, 0, .8, .015, .3, 'woodD', 6); box(.1, 0, .95, .22, .01, .14, 'red')
        box(0, -.55, 0, .26, .03, .24, 'woodD')
    barrel(.65 if not big else .7, -.2); crate(-.62, -.25)

def palisade():
    """log palisade section, sharpened tops, lashed with rope, one tile long"""
    n = 9; rnd = random.Random(4)
    for i in range(n):
        x = -.5 + (i + .5) / n; h = .62 + rnd.uniform(-.06, .08); r = .052
        cyl(x, rnd.uniform(-.015, .015), 0, r, h, 'wood', 10, name='log')
        cyl(x, 0, h, r, .12, 'wood', 10, r2=.004, name='point')
    beam(-.5, -.06, .22, .5, -.06, .22, .03, M('woodD')); beam(-.5, -.06, .42, .5, -.06, .42, .03, M('woodD'))
    box(0, 0, 0, 1.05, .22, .03, 'dirt')

def wall_side():
    wall_section()
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name not in ('Plane',) and not o.is_shadow_catcher: o.rotation_euler.z = math.radians(90)

PIECES = [('house1', lambda: house(1)), ('house2', lambda: house(2)), ('house3', lambda: house(3)),
          ('wall', wall_section), ('wallv', wall_side), ('gate', gate), ('tower', tower),
          ('tent', lambda: tent(False)), ('tentbig', lambda: tent(True)), ('palisade', palisade)]

if __name__ == '__main__':
    import time
    only = sys.argv[2:]
    import json
    META = {}
    if os.path.exists(os.path.join(OUT, 'meta.json')): META = json.load(open(os.path.join(OUT, 'meta.json')))
    for name, fn in PIECES:
        if only and name not in only: continue
        t = time.time(); reset(); MAT.clear(); fn()
        bpy.context.scene.render.filepath = os.path.join(OUT, name + '.png')
        bpy.ops.render.render(write_still=True)
        from bpy_extras.object_utils import world_to_camera_view
        v = world_to_camera_view(bpy.context.scene, bpy.context.scene.camera, Vector((0, 0, 0)))
        META[name] = {'ox': round(v.x * S, 1), 'oy': round((1 - v.y) * S, 1), 'ppu': round(S / SCALE, 2)}
        print('rendered', name, round(time.time() - t, 1), 's', flush=True)
    json.dump(META, open(os.path.join(OUT, 'meta.json'), 'w'), indent=1)
