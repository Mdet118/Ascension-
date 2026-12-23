import bpy,math,random,sys,os
import numpy as np
from mathutils import Vector,noise
R=random.Random(5)
class M:  # mesh builder: verts, faces, uvs in metres, one per material
    def __init__(s): s.p={}
    def add(s,mat,vs,fs,uvs):
        d=s.p.setdefault(mat,[[],[],[]]);o=len(d[0]);d[0]+=vs;d[1]+=[tuple(i+o for i in f) for f in fs];d[2]+=[u for f in uvs for u in f]
    def build(s,mats,name='c',smooth=()):
        out=[]
        for k,(v,f,u) in s.p.items():
            me=bpy.data.meshes.new(name+k);me.from_pydata(v,[],f);l=me.uv_layers.new(name='uv');l.data.foreach_set('uv',np.array(u,'f').ravel());me.update();o=bpy.data.objects.new(name+k,me);bpy.context.scene.collection.objects.link(o)
            me.materials.append(mats.get(k) or mats['stone']);o['k']=k
            if k in smooth: me.polygons.foreach_set('use_smooth',[True]*len(f))
            out.append(o)
        return out
    def lathe(s,mat,x,y,prof,n=24,rot=0,cap=True,flute=0):
        vs=[];fs=[];uv=[];rm=max(r for r,_ in prof)
        for r,z in prof:
            for i in range(n):
                a=rot+2*math.pi*i/n;q=r;vs.append((x+q*math.cos(a),y+q*math.sin(a),z))
        L=0
        for j in range(len(prof)-1):
            dl=math.hypot(prof[j+1][0]-prof[j][0],prof[j+1][1]-prof[j][1])
            for i in range(n):
                k=(i+1)%n;fs.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i));a0,a1=2*math.pi*rm*i/n,2*math.pi*rm*(i+1)/n;uv.append([(a0,L),(a1,L),(a1,L+dl),(a0,L+dl)])
            L+=dl
        if cap and prof[-1][0]>.01: fs.append(tuple((len(prof)-1)*n+i for i in range(n)));uv.append([(vs[(len(prof)-1)*n+i][0],vs[(len(prof)-1)*n+i][1]) for i in range(n)])
        s.add(mat,vs,fs,uv)
    def box(s,mat,c,d,rz=0,taper=1,top=None):
        x,y,z=c;w,l,h=d;C,S=math.cos(rz),math.sin(rz);vs=[]
        for k,(zz,t) in enumerate(((0,1),(h,taper))):
            for a,b in((-1,-1),(1,-1),(1,1),(-1,1)): px,py=a*w/2*t,b*l/2*t;vs.append((x+px*C-py*S,y+px*S+py*C,z+zz))
        fs=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
        u0=R.random()*9;uv=[[(0,0),(0,l),(w,l),(w,0)],[(0,0),(w,0),(w,l),(0,l)]]+[[(u0,z),(u0+q,z),(u0+q,z+h),(u0,z+h)] for q in(w,l,w,l)]
        s.add(mat,vs,fs,uv)
    def gable(s,mat,c,d,h,rz=0,over=.4,wall=None,hip=0):
        x,y,z=c;w,l=d;C,S=math.cos(rz),math.sin(rz);W,Lh=w/2+over,l/2+over
        P=[(-W,-Lh,0),(W,-Lh,0),(W,Lh,0),(-W,Lh,0),(0,-Lh+hip,h),(0,Lh-hip,h)];T=lambda p:(x+p[0]*C-p[1]*S,y+p[0]*S+p[1]*C,z+p[2]);sl=math.hypot(W,h)
        fs=[(1,2,5,4),(3,0,4,5)];uv=[[(0,0),(2*Lh,0),(2*Lh-hip,sl),(hip,sl)]]*2
        s.add(mat,[T(p) for p in P],fs+([(0,1,4),(2,3,5)] if hip or not wall else []),uv+([[(0,0),(2*W,0),(W,sl)]]*2 if hip or not wall else []))
        if wall and not hip:
            q=[(-w/2,-l/2,0),(w/2,-l/2,0),(0,-l/2,h*.97),(-w/2,l/2,0),(w/2,l/2,0),(0,l/2,h*.97)];s.add(wall,[T(p) for p in q],[(0,1,2),(4,3,5)],[[(0,z),(w,z),(w/2,z+h)]]*2)
    # --- parts
    def merlons_round(s,mat,x,y,r,z,n,w=.9,h=1.1,t=.5):
        for i in range(n): a=2*math.pi*(i+.5)/n;s.box(mat,(x+r*math.cos(a),y+r*math.sin(a),z),(t,w,h),a)
    def slit(s,x,y,r,z,a,w=.35,h=1.6,arch=True): s.box('dark',(x+(r-.02)*math.cos(a),y+(r-.02)*math.sin(a),z),(.14,w,h),a);s.box('trim',(x+(r+.02)*math.cos(a),y+(r+.02)*math.sin(a),z-.18),(.22,w+.4,.16),a)
    def flag(s,x,y,z,h=4,w=2.2,col='flag',a=.3):
        s.lathe('wood',x,y,[(.07,z),(.05,z+h)],6)
        n=8;vs=[];
        for i in range(n+1):
            t=i/n;yy=.32*math.sin(t*6+x)*t
            for k in(0,1): vs.append((x+t*w*math.cos(a)-yy*math.sin(a),y+t*w*math.sin(a)+yy*math.cos(a),z+h-.1-k*1.3*(1-.35*t)-.3*t))
        s.add(col,vs,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],[[(0,0)]*4]*n)
    def tower(s,x,y,r,h,z=0,n=28,top='flat',roof=None,batter=.18,over=.45,mat='stone',slits=6,flag=None,rot=0,merl=None,bands=(),rmat='roof',wmat=None):
        H=z+h;s.lathe(mat,x,y,[(r*(1+batter),z-4),(r*(1+batter),z),(r,z+h*.16),(r*.985,H-1.2)],n,rot,False)
        for b in bands: s.lathe('trim',x,y,[(r,z+h*b-.2),(r+.16,z+h*b-.12),(r+.16,z+h*b+.12),(r,z+h*b+.2)],n,rot,False)
        ro=r+over
        k=max(8,int(2*math.pi*ro/1.15))
        for i in range(k): a=2*math.pi*i/k;s.box('trim',(x+(r+over*.4)*math.cos(a),y+(r+over*.4)*math.sin(a),H-1.55),(over*1.1,.34,.75),a)
        s.lathe(wmat or mat,x,y,[(ro,H-.85),(ro,H+.35),(ro-.5,H+.35),(ro-.5,H-.1)],n,rot,True)
        if top=='flat' or top=='both':
            k=merl or max(6,int(2*math.pi*ro/1.9));s.merlons_round(wmat or mat,x,y,ro-.25,H+.3,k)
        if top in('cone','both'):
            q=ro-.55 if top=='both' else ro+.35;b=H+.35
            if top=='both': s.lathe(mat,x,y,[(q-.2,H),(q-.2,H+1.7)],n,rot,False);b=H+1.6
            e=roof or r*2.6;s.lathe(rmat,x,y,[(q+.15,b-.12),(q+.15,b),(q*.62,b+e*.36),(q*.26,b+e*.74),(.03,b+e)],n,rot,False);s.lathe('gold',x,y,[(.03,b+e-.2),(.22,b+e+.15),(.03,b+e+.6),(.02,b+e+1.1)],8);top_z=b+e+.8
        else: top_z=H
        for i in range(slits): a=R.uniform(0,6.28);s.slit(x,y,r*1.0,z+h*(.25+.62*(i+.5)/slits),a,h=R.uniform(1.1,1.8))
        if flag: s.flag(x,y,top_z,flag)
    def wall(s,x1,y1,x2,y2,h,t=2,z=0,mat='stone',merl=True,z2=None):
        L=math.hypot(x2-x1,y2-y1);a=math.atan2(y2-y1,x2-x1);cx,cy=(x1+x2)/2,(y1+y2)/2;s.box(mat,(cx,cy,z-4),(L,t,h+4),a)
        ox,oy=-math.sin(a),math.cos(a);s.box('trim',(cx,cy,z+h-.25),(L,t+.35,.25),a)
        if merl:
            n=max(2,int(L/1.9))
            for sd in(1,-1):
                for i in range(n): q=-L/2+(i+.5)*L/n;s.box(mat,(cx+q*math.cos(a)+sd*ox*(t/2-.22),cy+q*math.sin(a)+sd*oy*(t/2-.22),z+h),(.95,.45,1.15),a)
        for i in range(int(L/5)):
            q=-L/2+(i+.6)*5
            for sd in(1,-1): s.box('dark',(cx+q*math.cos(a)+sd*ox*t/2,cy+q*math.sin(a)+sd*oy*t/2,z+h*.5),(.28,.1,1.4),a)
    def arch(s,x,y,z,w,h,a,depth=.5,mat='dark',frame='trim'):
        n=12;C,S=math.cos(a),math.sin(a)
        def ring(W,Hh): return [(-W/2,0),(W/2,0)]+[(W/2*math.cos(math.pi*i/n),Hh-W/2+W/2*math.sin(math.pi*i/n)*1.15) for i in range(n+1)]
        for W,Hh,m,o in((w+.9,h+.45,frame,depth*.5),(w,h,mat,depth*.62)):
            P=ring(W,Hh);k=len(P);vs=[(x+u*C-(-o)*S,y+u*S+(-o)*C,z+v) for u,v in P]+[(x+u*C,y+u*S,z+v) for u,v in P];P0=list(range(k));s.add(m,vs,[tuple(P0)]+[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)],[[p for p in P]]+[[(0,0),(1,0),(1,1),(0,1)]]*k)
    def house(s,x,y,w,l,h,rz,z=0,wall='plaster',timber=True,rh=None):
        s.box(wall,(x,y,z-2),(w,l,h+2),rz);s.gable('thatch' if R.random()<.35 else 'roof2',(x,y,z+h),(w,l),rh or w*.75,rz,.45,wall);C,S=math.cos(rz),math.sin(rz)
        T=lambda a,b:(x+a*C-b*S,y+a*S+b*C)
        if timber:
            for a,b in((-w/2,-l/2),(w/2,-l/2),(w/2,l/2),(-w/2,l/2)): s.box('wood',(*T(a,b),z-.5),(.26,.26,h+.5),rz)
            for b in(-l/2,l/2): s.box('wood',(*T(0,b),z+h-.2),(w,.24,.24),rz);s.box('wood',(*T(0,b),z+h*.5),(w,.2,.16),rz)
            for a in(-w/2,w/2): s.box('wood',(*T(a,0),z+h-.2),(.24,l,.24),rz)
        s.box('dark',(*T(0,-l/2),z),(1,.12,1.9),rz);s.box('dark',(*T(w/2,l*.15),z+1),(.12,.8,.9),rz);s.box('trim',(*T(w*.22,l*.2),z+h+w*.2),(.7,.7,w*.75),rz)
def fbm(x,y,s=1,o=5): return noise.fractal(Vector((x*s,y*s,1.7)),1,2,o)
def terrain(f,size=160,n=260,mat=None,name='land',cx=0,cy=0):
    xs=np.linspace(-size/2,size/2,n);v=[(x+cx,y+cy,f(x+cx,y+cy)) for y in xs for x in xs];F=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(n-1) for i in range(n-1)]
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],F);l=me.uv_layers.new(name='uv');idx=np.array([i for q in F for i in q]);va=np.array(v,'f')[:,:2];l.data.foreach_set('uv',va[idx].ravel());me.polygons.foreach_set('use_smooth',[True]*len(F));me.update();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);o['k']=name
    if mat: me.materials.append(mat)
    return o
def inst(src,x,y,z,s,rz,rx=0):
    o=bpy.data.objects.new('i',src.data);o.location=(x,y,z);o.scale=(s,s,s) if not isinstance(s,tuple) else s;o.rotation_euler=(rx,0,rz);bpy.context.scene.collection.objects.link(o);o['k']=src.get('k','x');return o
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True);R.seed(5);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.world=bpy.data.worlds.new('w');s.render.threads_mode='FIXED';s.render.threads=2;return s
def cam(loc,look,lens=45,ortho=None):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);bpy.context.scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler();c.lens=lens;c.clip_end=5000
    if ortho: c.type='ORTHO';c.ortho_scale=ortho
    bpy.context.scene.camera=o;return o
def sun(d,e,col=(1,1,1),ang=.02):
    l=bpy.data.lights.new('s','SUN');l.energy=e;l.color=col;l.angle=ang;o=bpy.data.objects.new('s',l);o.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o);return o
def flat(name,c,rough=.9):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough;return m
def hexc(h): return tuple(((int(h[i:i+2],16)/255)**2.2) for i in(0,2,4))
def out(path,w,h,spp,passes=False,view='AgX',look=None,exp=0):
    s=bpy.context.scene;s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.cycles.samples=spp;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.03
    try:s.cycles.use_denoising=True;s.cycles.denoiser='OPENIMAGEDENOISE'
    except Exception as e:print('denoise',e)
    s.cycles.max_bounces=6;s.view_settings.view_transform=view;s.view_settings.exposure=exp
    if look: s.view_settings.look=look
    if passes:
        v=s.view_layers[0];v.use_pass_z=v.use_pass_normal=v.use_pass_diffuse_color=v.use_pass_material_index=v.use_pass_uv=True;s.render.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(s.render.image_settings,'media_type') else None;s.render.image_settings.file_format='OPEN_EXR_MULTILAYER';s.render.image_settings.color_depth='32'
    else:
        if hasattr(s.render.image_settings,'media_type'): s.render.image_settings.media_type='IMAGE'
        s.render.image_settings.file_format='PNG'
    s.render.filepath=path;bpy.ops.render.render(write_still=True)
