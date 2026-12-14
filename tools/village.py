"""Offline original city models. Run blender -b -t 2 -P tools/village.py from the repo root."""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 14
scene.cycles.max_bounces = 2
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = 256
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 92
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Sky')
scene.world.color = (.48, .58, .74)
bpy.ops.object.light_add(type='SUN', location=(-3.1, -1.8, 11))
sun = bpy.context.object
sun.rotation_euler = (-sun.location).to_track_quat('-Z', 'Y').to_euler()
sun.data.energy = 5
sun.data.angle = .2
sun.data.color = (1, .87, .65)
bpy.ops.object.camera_add()
camera = scene.camera = bpy.context.object
camera.data.type = 'ORTHO'
view = Vector((5, -10, 7.8))
camera.rotation_euler = (-view).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=90)
bpy.context.object.is_shadow_catcher = True
output = Path('village').resolve()
output.mkdir(exist_ok=True)
wanted = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
rng = random.Random()
rand, pick = rng.uniform, rng.choice
materials = {}
verts, faces, colors = [], [], []
wood, beam, oak, linen = '794824','492916','b17640','f5d49c'
slate, tile, hay = '354d63','ad4526','c48a3c'
stone, dark, gold, red = 'ac9f88','221815','ffb32d','b61f16'


def material(col):
    if col not in materials:
        m = bpy.data.materials.new(col)
        m.diffuse_color = [(c/255)**2.2 for c in bytes.fromhex(col)] + [1]
        materials[col] = m
    return col


def mesh(points, polys, c):
    start = len(verts)
    verts.extend(points)
    faces.extend(tuple(start+i for i in f) for f in polys)
    colors.extend([material(c)]*len(polys))


def save(name, scale=10, z=1.7):
    if not wanted or name in wanted:
        data = bpy.data.meshes.new(name)
        data.from_pydata(verts, [], faces)
        slots = sorted(set(colors))
        for c in slots:
            data.materials.append(materials[c])
        data.polygons.foreach_set('material_index', [slots.index(c) for c in colors])
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        camera.location = view + Vector((0,0,z))
        camera.data.ortho_scale = scale
        scene.render.filepath = str(output / (name+'.webp'))
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.meshes.remove(data)
    verts.clear()
    faces.clear()
    colors.clear()


def pole(a, b, r, color, tip=None, n=7, rough=0):
    v = Vector(b)-Vector(a)
    u = v.orthogonal().normalized()
    w = v.normalized().cross(u)
    points = []
    for center, radius in [(a,r),(b,tip if tip is not None else r)]:
        for i in range(n):
            angle = math.tau*i/n
            points.append(Vector(center)+(u*math.cos(angle)+w*math.sin(angle))*radius*rand(1-rough,1+rough))
    mesh(points, [tuple(reversed(range(n))), tuple(range(n,n*2))]+
         [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],color)


def box(x,y,z,w,d,h,c):
    mesh([(x+a*w/2,y+b*d/2,z+k*h) for k in (0,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]],
         [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c)


def masonry(x,y,z,w,d,h):
    box(x,y,z,w,d,h,'645b50')
    rows = math.ceil(h/.31)
    for row in range(rows):
        for nx,ny in [(1,0),(0,1)]:
            length = w if nx else d
            i = 0
            while i < length-.04:
                b = min(length-i,rand(.34,.85))
                t = i+(b-length)/2
                box(x+nx*t+ny*w/2,y+ny*t-nx*d/2,z+h*row/rows,
                    b-.02 if nx else .11,.11 if nx else b-.02,h/rows-.02,
                    pick(['887f70','9a9587','c7ba9f','a8a08f','b8ad96']))
                i += b


def roof(x,y,z,w,d,h,c):
    """Lapped, irregular courses of split shingles on both roof pitches."""
    box(x,y,z-.13,w,d,.15,beam)
    for sign in (-1,1):
        edge = y+sign*d/2
        def at(i,t):
            return (x+i,edge-sign*t*d/2,z+t*h)
        for end in (-1,1):
            a = end*(w/2-.24)
            mesh([at(a,0),at(a,1),(x+a,y,z)],[(0,1,2)],linen)
            pole(at(a,0),at(a,1),.09,beam)
        rows = math.ceil(h/.19)
        for j in range(rows):
            i = -w/2
            while i<w/2-.01:
                b = min(rand(.25,.51),w/2-i)
                lo,hi = j/rows+rand(-.014,.014),(j+1)/rows+.01
                pts = [at(i,lo),at(i+b,lo),at(i+b,hi),at(i,hi)]
                low = [(px,py+sign*.11,pz-.072) for px,py,pz in pts[:2]]
                tint = pick([.7,.9,.95,1,1,1.15,1.25])
                col = bytes(min(255,int(v*tint)) for v in bytes.fromhex(c)).hex()
                mesh(low+pts[2:]+pts[:2],[(0,1,2,3),(0,4,5,1),(0,3,4),(1,5,2)],col)
                i += b
    pole((x-w/2-.05,y,z+h),(x+w/2+.05,y,z+h),.135,c)


def house(x,y,w,d,h,c=tile,wall=linen):
    box(x,y,0,w,d,h,wall)
    masonry(x,y,0,w,d,.62)
    f = y-d/2
    for z in [.58,h-.2]:
        box(x,y,z,w+.15,d+.12,.15,beam)
    for i in [-.5,-.26,.26,.5]:
        box(x+i*w,f,0,.155,.21,h,beam)
    for i in [-.5,0,.5]:
        box(x+w/2,y+i*d,0,.16,.17,h,beam)
    for sign in [-1,1]:
        a = sign*w*.37
        pole((x+a,f,.62),(x+sign*w*.5,f,h-.2),.09,wood)
        box(x+a,f-.08,h*.48,.47,.14,.76,dark)
        box(x+a,f-.16,h*.48+.12,.32,.05,.53,gold)
        box(x+a,f-.2,h*.48,.07,.05,.76,beam)
        box(x+w/2,y+sign*d/4,h*.46,.15,.51,.82,dark)
    box(x,f-.08,0,1.03,.16,1.72,beam)
    box(x,f-.17,0,.78,.06,1.53,dark)
    for i in range(3):
        box(x,f-.64+i*.14,i*.12,1.38,i*.14+.37,.12,stone)
    roof(x,y,h,w+.66,d+.67,d*.54,c)


def flag(x,y,z):
    pole((x,y,z),(x,y,z+1.92),.052,oak)
    pole((x,y,z+1.82),(x,y,z+2.07),.12,gold,.01)
    for i in range(8):
        def at(j,t):
            return (x+j*.22,y+math.sin(j)*.17,z+1.82-t*(1-j*.066)-j*.026)
        mesh([at(i,0),at(i+1,0),at(i+1,1),at(i,1)],[(0,1,2,3)],red)
        pole(at(i,0),at(i+1,0),.036,gold)


def turret(x,y,h):
    masonry(x,y,0,1.76,1.76,h)
    box(x,y,h-1.35,1.94,1.94,.17,stone)
    for v in [-.33,.33]:
        box(x+v,y-.96,h-1.15,.21,.1,.75,dark)
        box(x+.96,y+v,h-1.15,.1,.21,.75,dark)
    box(x,y,h-.15,2,2,.22,wood)
    for i in range(9):
        pole((x,y,h+i*.28),(x,y,h+i*.28+.31),1.48-.146*i,
             pick([slate,'364a59','486482']),1.19-.14*i,n=8)
    pole((x,y,h+2.3),(x,y,h+2.87),.11,gold,.03)


rng.seed('hall')
house(0,.68,5.4,3.36,3.5,'984128')
turret(-2.44,-.89,3.85)
turret(2.44,-.89,3.85)
roof(0,-1.55,2.4,2.64,1.83,1.02,slate)
for x in [-1,1]:
    box(x,-2.18,0,.23,.22,2.43,wood)
    box(x,-2.35,.94,.42,.05,1.19,red)
    box(x,-2.4,1.65,.4,.05,.18,gold)
flag(0,.68,5.31)
save('hall',10.4,2.63)


def barrel(x,y,z=0,r=.35):
    pole((x,y,z),(x,y,z+2.7*r),r,oak,n=12)
    for k in [.28,1.95]:
        pole((x,y,z+k*r),(x,y,z+(k+.28)*r),r*1.05,'423d34',n=12)


def log_pile(x,y):
    for i in range(3):
        for j in range(3-i):
            v = y+.48*j+.24*i
            z = .24+i*.42
            pole((x-1,v,z),(x+rand(.94,1.19),v,z),.23,wood)
            pole((x+1.14,v,z),(x+1.22,v,z),.19,oak)


def fence(x,y,n):
    for i in range(n+1):
        box(x+i,y,0,.14,.14,rand(.7,1.04),wood)
    for z in [.24,.59]:
        box(x+n/2,y,z,n,.11,.14,oak)


def tuft(x,y,z,r,shade):
    pole((x,y,z),(x+rand(-.15,.15)*r,y,z+r*.66),r,shade,r*.43,8,.32)
    pole((x,y,z-r*.63),(x,y,z),r*.35,shade,r,8,.29)


def shrub(x,y,r):
    for _ in range(28):
        a = rand(0,math.tau)
        b = rand(.1,.85)*r
        tuft(x+b*math.cos(a),y+b*math.sin(a),r-b*.65,rand(.2,.5)*r,
             pick(['546321','7c8826','676e24','344b19']))


for i,c in enumerate([tile,hay,'644435']):
    rng.seed('home'+str(i))
    house(-.45,0,3.6,2.74,2.24,c)
    masonry(.35,.68,2.4,.54,.62,1.89)
    box(.35,.68,4.29,.74,.8,.23,beam)
    barrel(1.82,-.89)
    barrel(2.34,-.25,r=.26,z=0)
    if i==0:
        log_pile(-1.68,1.96)
    elif i==1:
        fence(-2.64,-2.49,2)
    else:
        roof(1.68,.44,1.44,2.02,2.46,1.15,wood)
        box(2.42,-.59,0,.14,.14,1.44,beam)
    shrub(-2.34,-1.49,.72)
    shrub(1.37,-1.76,.61)
    save('home'+str(i),8.15,1.49)

rng.seed('barracks')
house(0,.98,5.52,3.04,2.89,'804028',stone)
turret(-2.21,-.96,2.99)
flag(1.65,.98,4.22)
for j in range(5):
    x = .32+j*.57
    box(x,-2,0,.45,.25,1.32,wood)
    pole((x,-2,1.32),(x,-2,1.69),.22,oak,.01)
    pole((x,-2.13,.88),(x,-2.32,.88),.27,red if j%2 else slate)
    pole((x,-2.3,.88),(x,-2.38,.88),.11,gold)
save('barracks',9.8,2.2)

rng.seed('store')
house(0,.48,5.2,3.22,2.19,'67503a',oak)
for i in range(7):
    box(-1.04+i*.345,-1.38,0,.32,.18,2,wood)
for a in [-1,1]:
    pole((a*1.16,-1.51,1.94),(-a*1.16,-1.51,.05),.1,oak)
for x,y in [(-2,-1.8),(1.6,-1.9),(2.3,-1.97),(3,-1.02)]:
    barrel(x,y,0)
for x,y in [(-1.7,-2.54),(2.21,-2.75),(2.94,-.1)]:
    box(x,y,0,.88,.79,.74,oak)
    pole((x-.44,y-.4,0),(x+.44,y-.4,.74),.08,wood)
save('store',9.16,1.59)

rng.seed('mill')
house(-1,1,3.64,2.43,2.5,'6e3825')
roof(1.71,.89,1.65,2.36,2.77,1,oak)
for x in [1,2.57]:
    box(x,-.31,0,.17,.17,1.7,beam)
log_pile(1.68,-2.2)
log_pile(1.71,.04)
for i in range(14):
    a = i*math.tau/14
    x,z = -1.98+1.35*math.cos(a),1.39+1.35*math.sin(a)
    pole((-1.98,-1.2,1.39),(x,-1.2,z),.076,beam)
    box(x,-.93,z,.4,.92,.38,oak)
barrel(-.31,-1,0)
save('mill',9.15,1.45)

rng.seed('farm')
box(0,0,.01,6.33,5.41,.1,'664224')
for i in range(12):
    x = i*.51-2.78
    for j in range(62):
        y = rand(-2.61,2.64)
        if i<5 and y>.45:
            continue
        a = x+rand(-.17,.17)
        h = rand(.37,.91)
        pole((a,y,0),(a+.07,y,h),.083,pick(['ecb437','aa6820','ebc557','d6942f']),.034,4)
house(-1.98,1.68,2.24,1.98,1.37,'983528',oak)
for i in [1.35,2.27]:
    pole((i,2.18,0),(i,2.18,1.46),.64,hay,.55,11,.18)
    pole((i,2.18,1.41),(i,2.18,2.13),.7,'e6ae42',.12,11,.2)
fence(-3,-2.87,4)
fence(1,-2.87,2)
save('farm',9.26,.62)

for i in range(3):
    rng.seed('ridge'+str(i))
    for j in range(96):
        a = rand(0,math.tau)
        b = rand(.01,2.92)
        x,y = math.cos(a)*b,math.sin(a)*b*.78
        h = rand(.39,1.47)*(3.43-b)
        r = rand(.13,.34)*(3.67-b)
        c = pick(['6f6b5a','6a6b6a','5c6063','98968f','807e73'])
        pole((x,y,.04),(x+.21*h,y+.1*h,h),r,c,r*rand(.19,.77),6,.39)
    shrub(-1.41,-1.55,.59)
    shrub(1.81,-1.31,.72)
    save('ridge'+str(i),8.65,1.72)

def fir(x,y,h):
    pole((x,y,0),(x,y,h),.18,wood,.032)
    hue = pick([['1f4430','2e5527','517130'],['123e30','21533c','41673e']])
    for i in range(13):
        t = i/13
        z = (.24+.71*t)*h
        for j in range(11):
            a = j*math.tau/11+rand(-.4,.4)
            b = (.24-.18*t)*h*rand(.54,1.12)
            u,v = math.cos(a)*b,math.sin(a)*b
            pole((x+u,y+v,z-b*.37),(x,y,z+b*.3),.027,pick(hue[:2]),b*.32,5,.52)
            pole((x+u*.62,y+v*.62,z-b*.05),(x+u*.43,y+v*.43,z+b*.36),
                 b*.27,pick(hue[1:]),.008,5,.6)


def oak_tree(x,y,h):
    pole((x,y,0),(x,y,h*.76),.24,beam,.11)
    hue = pick([['425b1e','638421','819b22','aaba3e'],['29491d','486829','669137','97ae34']])
    for j in range(23):
        a = rand(0,math.tau)
        b = rand(.1,1.46)
        u,v,z = x+math.cos(a)*b,y+math.sin(a)*b,h-b*.84
        pole((x,y,h*.27),(u,v,z),.09,beam,.04)
        tuft(u,v,z-.32,.73,hue[0])
        for k in range(19):
            t = rand(0,math.tau)
            r = rand(.04,.72)
            tuft(u+math.cos(t)*r,v+math.sin(t)*r,z+.49-r,rand(.19,.48),pick(hue))


for i in range(5):
    rng.seed('grove'+str(i))
    for j,(x,y) in enumerate([(-1.89,.5),(.28,1.28),(1.83,.46),(-.48,-1.33),(1.59,-1.39)]):
        if i in (0,2) and j==4:
            break
        if i==0 or (i==2 and j in [0,2]) or (i==4 and j==2):
            oak_tree(x,y,rand(3.41,4.54))
        else:
            fir(x,y,rand(3.72,6.91))
    for j in range(7):
        shrub(rand(-2.2,2.2),rand(-2.24,.2),rand(.29,.85))
    save('grove'+str(i),10.08,2.38)


def ground():
    """Seamless multiscale pasture with broken patches of dry earth and meadow."""
    import numpy as np
    n = 896
    gen = np.random.default_rng(117)
    def noise(cells):
        lattice = gen.standard_normal((cells,cells))
        t = np.arange(n)*cells/n
        lo = t.astype(int)
        hi = (lo+1)%cells
        t = t-lo
        u = t*t*(3-2*t)
        rows = lattice[:,lo]*(1-u)+lattice[:,hi]*u
        return rows[lo,:]*(1-u[:,None])+rows[hi,:]*u[:,None]
    fertility = noise(4)*.7+noise(11)*.4+noise(27)*.23+noise(56)*.15+noise(133)*.17
    patches = np.clip((noise(7)*.75+noise(23)*.4+noise(58)*.45+noise(125)*.23-1)*.68,0,1)
    light = noise(3)*9+noise(15)*5+noise(49)*4+noise(144)*5+noise(388)*6+noise(n)*6
    rgb = np.zeros((n,n,3))
    rgb[:] = [108,125,67]
    rgb += fertility[:,:,None]*[20,15,4]
    rgb += patches[:,:,None]*[40,5,9]
    rgb += light[:,:,None]*[1,.94,.7]
    for _ in range(3150):
        x,y = gen.integers(n,size=2)
        for _ in range(gen.integers(2,9)):
            dx,dy = gen.integers(-7,8,size=2)
            i,j = (x+dx)%n,(y+dy)%n
            rgb[i,j] *= .64
            rgb[(i+1)%n,j] *= 1.31
            rgb[(i+2)%n,(j+dx//5)%n] *= 1.27
    image = bpy.data.images.new('Pasture',n,n,alpha=False,float_buffer=True)
    pixels = np.ones((n,n,4),np.float32)
    pixels[:,:,:3] = (np.clip(rgb,0,255)/255)**2.2
    image.pixels.foreach_set(pixels.ravel())
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
    scene.render.image_settings.quality = 76
    image.save_render(str(output/'meadow.webp'),scene=scene)


if not wanted or 'meadow' in wanted:
    ground()

