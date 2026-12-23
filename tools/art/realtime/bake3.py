import sys;sys.path.insert(0,'.');W0=sys.argv[1];exec(open('mats.py').read())
import json,base64
X0,Y0,NT,TU=112,152,72,8.0;HALF=NT*TU/2
wd=json.load(open('/tmp/world.json'));N0=wd['N'];crop=lambda k:np.array(wd['arr'][k],dtype='float32').reshape(N0,N0)[Y0-2:Y0+NT+3,X0-2:X0+NT+3]
EL,BI=crop('elev'),crop('biome').astype(int);RV=crop('river')
def blur(a,k=1):
    for _ in range(k): p=np.pad(a,1,mode='edge');a=(p[1:-1,1:-1]*4+p[:-2,1:-1]*2+p[2:,1:-1]*2+p[1:-1,:-2]*2+p[1:-1,2:]*2+p[:-2,:-2]+p[2:,2:]+p[:-2,2:]+p[2:,:-2])/16
    return a
HG=np.clip((blur(EL,2)-.42),-.2,.5)*95;wat=(BI==0)|(BI==8)|(RV>0);wb=blur(wat.astype('float32'),2);HG=HG*(1-wb)+(-9)*wb*(wb>.02);PL=[]
for n,k,o,x,y,emp in wd['places']:
    if X0<=x<X0+NT and Y0<=y<Y0+NT: PL.append((n,k,o,(x-X0+.5)*TU-HALF,HALF-(y-Y0+.5)*TU))
def grid(a,x,y):
    u=(x+HALF)/TU-.5+2;v=(HALF-y)/TU-.5+2;u=min(max(u,0),a.shape[1]-1.001);v=min(max(v,0),a.shape[0]-1.001);i,j=int(v),int(u);fy,fx=v-i,u-j;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);return (a[i,j]*(1-fx)+a[i,j+1]*fx)*(1-fy)+(a[i+1,j]*(1-fx)+a[i+1,j+1]*fx)*fy
def height(x,y):
    h=grid(HG,x,y)+3.2*fbm(x,y,.012,3)*(1-min(1,grid(wb,x,y)*3))
    for n,k,o,px,py in PL:
        r=30 if k=='castle' else 17;d=math.hypot(x-px,y-py)
        if d<r*1.7: t=min(1,max(0,(d/r-1)/.7));t=t*t*(3-2*t);h=h*t+(1-t)*(grid(HG,px,py)+(4 if k=='castle' else 1.5))
    return h
f=lambda x,y:0.0
def castle():
    tw_(0,9,-.5,5,25,20,'roof',(2.0,0),3,1,(1.9,0));tw_(-9.5,5,-.5,3.6,17,15,'roof2',(-2,0),3,0,(-1.8,.3));tw_(9.8,4.5,-.5,3.7,15,14.5,'roof2',(1.9,0),2,0,(1.9,0),True);tw_(-4,16.5,-.5,2.7,30,15,'roof',(-3,1),3,1,(-2.2,0),True);tw_(8,15,-.5,2.5,23,13,'roof2',(3.0,0),2,0,(2,0));tw_(-15.5,-4,-.5,3,11.5,11.5,'roof',(-1.5,0),2,0,(-1.8,0),True);tw_(16,-4.5,-.5,3.1,11,11.5,'roof',(1.6,0),2,1,(1.8,0))
    with bend(0,5,0,0,0,1.5,30,0,.10): m.box('stone',(0,5,-4),(14.5,11,18));[window(o,-.55,6.5,0,1.7,4) for o in(-4.6,-1.5,1.6,4.7)]
    with bend(0,5,14,1.1,0,2,10): m.gable('roof',(0,5,14),(12.5,16.5),9,math.pi/2,1.1,'plaster')
    for a,b,c,d in((-15.5,-4,-5,-8.5),(5,-8.5,16,-4.5),(-15.5,-4,-15,17),(16,-4.5,15,17),(-15,17,15,17)): m.wall(a,b,c,d,6.4,1.8,0)
    for x in(-5,5): tw_(x,-9.3,-.5,2.1,11,9,'roof2',((-1 if x<0 else 1)*1.0,0),1,0,((-1 if x<0 else 1)*1.5,0))
    m.box('stone',(0,-9,-3),(8,3.6,11));m.arch(0,-10.85,0,4.4,6.6,0,1.2,'wood')
def fort():
    tw_(0,4,-.5,4,19,15,'roof2',(1.6,0),3,1,(1.8,0));tw_(-9,-3,-.5,2.8,11,10.5,'roof',(-1.4,0),2,0,(-1.8,0),True);tw_(9.5,-3,-.5,2.8,11.5,10.5,'roof',(1.5,0),2,0,(1.8,0),True)
    for a,b,c,d in((-9,-3,-3,-5),(3,-5,9.5,-3),(-9,-3,-7,11),(9.5,-3,7,11),(-7,11,7,11)): m.wall(a,b,c,d,5.6,1.6,0)
    m.box('stone',(0,-5,-3),(6.4,3,10));m.arch(0,-6.55,0,3.4,5,0,1.1,'wood');m.gable('roof2',(0,-5,7),(4.2,6.6),3.6,math.pi/2,.7,'plaster')
def well(x,y): m.lathe('stone',x,y,[(1.3,-1),(1.3,1.1),(1,1.1),(1,.4)],10);[rod('wood',(x+o,y,.5),(x+o,y,3.2),.13,.13,5) for o in(-1.1,1.1)];m.gable('thatch',(x,y,3),(2.4,2.8),1.5,math.pi/2,.3)
def vil(sd):
    A=((-6.5,1.5,.45,1.25,'thatch',-.5),(6.4,.5,-.45,1.2,'roof2',.55),(.6,8.5,.08,1.25,'thatch' if sd else 'roof',.4))
    for x,y,a,q,rm,le in A: cott(x,y,0,a,q,rm if not(sd and x<0) else 'roof',le)
    well(0,-3)
def town(): 
    for x,y,a,q,rm,le in((-11,-2,.5,1.15,'roof2',-.5),(10.5,-3,-.5,1.15,'thatch',.5),(-6.5,9,.2,1.2,'thatch',.5),(8,8,-.25,1.15,'roof',-.4),(-13,8,.6,1,'roof',-.4),(1.5,-6,0,1.1,'roof2',.4)): cott(x,y,0,a,q,rm,le)
    tw_(0,4,-.5,2.6,14,12,'roof',(1.3,0),3,1,(1.9,0),True);well(-4,-3)
def market():
    cott(-9,5,0,.45,1.2,'thatch',-.5);cott(8.5,6.5,0,-.4,1.2,'roof2',.5)
    for x,y,k in((-5,-4,'red'),(4.5,-4.5,'blue'),(0,1.5,'gold'),(9.5,-3,'red')):
        [rod('wood',(x+a,y+b,0),(x+a,y+b,3.4 if b<0 else 4),.14,.14,5) for a in(-2,2) for b in(-1.5,1.5)]
        for i in range(6): t=-2.4+i*.8;m.add(k if i%2 else 'cloth',[(x+t,y-2,3.1),(x+t+.8,y-2,3.1),(x+t+.8,y+1.8,4.3),(x+t,y+1.8,4.3),(x+t,y-2,2.4),(x+t+.8,y-2,2.4)],[(0,1,2,3),(4,5,1,0)],[[(0,0)]*4]*2)
        m.box('wood',(x,y-1,0),(3.8,1.1,1.5));[ell(('fl1','fl2','leaf')[i%3] if i%3<2 else 'dkgreen',(x-1.5+i*.6,y-1,1.65),(.27,.27,.24),6) for i in range(6)]
def camp():
    for x,y,r,k in((-6,2,3.6,'red'),(5.5,1,3.4,'leather'),(0,8,4.2,'red')): m.lathe(k,x,y,[(r,-.2),(r*.72,1.6),(r*.34,4.2),(.12,6.6)],8,.2);rod('wood',(x,y,6),(x+.3,y,8.4),.1,.06,5);slab('black',[(0,0),(1.9,-.45),(0,-1)],(x+.3,y,8.3),.05);m.arch(x,y-r*.86,0,1.7,2.6,0,.4,'dark','leather')
    for i in range(26): a=.55+i*(6.283-1.1)/25-1.57;m.lathe('wood',13*math.cos(a),4+12*math.sin(a),[(.5,-1),(.45,3.4+.5*math.sin(i*2)),(.03,4.7+.5*math.sin(i*2))],5)
    [rod('wood',(1.1*math.cos(a),-3+1.1*math.sin(a),0),(0,-3,1.5),.18,.12,5) for a in np.arange(0,6.2,1.05)];ell('lamp',(0,-3,.8),(.6,.6,.9),6)
def den():
    for x,y,q in((0,3,5.2),(5,1.5,3.4),(-5,1.2,3.6),(2.2,5.5,4.2)): m.lathe('rock',x,y,[(q,-2),(q*1.08,q*.35),(q*.8,q*.95),(q*.35,q*1.25),(.1,q*1.3)],9,R.random()*3)
    m.arch(0,-2.1,0,4.2,4.4,0,1.0,'dark','rock')
    for q in(-1,1): m.lathe('win',q*.75,-3.0,[(.05,1.9),(.34,2.1),(.34,2.4),(.05,2.6)],8)
    for x,y,a in((-4,-3.5,.5),(4.4,-3.2,-.4),(2.2,-5,.1)): rod('cream',(x-.9*math.cos(a),y-.9*math.sin(a),.2),(x+.9*math.cos(a),y+.9*math.sin(a),.35),.16,.16,6);[ell('cream',(x+q*.95*math.cos(a),y+q*.95*math.sin(a),.3),(.27,.27,.24),6) for q in(-1,1)]
def ruin():
    m.lathe('trim',0,1,[(8.2,-1),(8,.5),(7.4,.9),(.1,.95)],14)
    for x,y,h in((-4.8,-1,7.5),(-1.6,-2.2,9.0),(1.8,-2.2,3.6),(5,-1,6.2),(4.4,4,8.6),(-4.4,4.4,4.4)):
        with bend(x,y,1,R.uniform(-.7,.7),0,1.6,9): m.lathe('stone',x,y,[(1.35,.8),(1.35,1.4),(.95,1.6),(.86,h*.6),(.92,h),(.1,h+.1)],12,0,False);(m.box('trim',(x,y,h),(2.4,2.4,.7),.1) if h>5 else 0)
    m.box('trim',(-3.2,-1.6,8.6),(6.2,1.7,1.0),-.36);m.box('stone',(1.5,3,.9),(3.2,1.5,1.4),.5);m.arch(0,5.4,.9,2.8,4.6,0,.9,'lamp','stone')
    for x,y,q in((6.8,-3.4,.9),(-7,-2.4,1.1),(-6.4,-3.8,.6)): m.lathe('rock',x,y,[(q,-1),(q*1.05,q*.3),(q*.7,q*.85),(.1,q*1.05)],7)
def iron():
    for x,y,q in((0,4,5.4),(5.2,3,3.8),(-5.4,3,4)): m.lathe('rock',x,y,[(q,-2),(q*1.08,q*.35),(q*.8,q*.95),(q*.35,q*1.25),(.1,q*1.3)],9,R.random()*3)
    m.arch(0,-1.4,0,4.0,4.6,0,1.2,'dark','wood');[rod('wood',(q*2.3,-2.2,-.5),(q*1.9,-2.0,5.2),.36,.3,6) for q in(-1,1)];rod('wood',(-3.0,-2.2,5.1),(3.0,-2.2,5.3),.38,.38,6);m.lathe('lamp',2.9,-2.6,[(.05,3.4),(.34,3.6),(.34,4.2),(.05,4.4)],8)
    [rod('steel',(q*.75,-1.5,.2),(q*.75,-8.5,.2),.1,.1,4) for q in(-1,1)];[m.box('wood',(0,-2.4-i*1.2,.02),(2.4,.45,.2)) for i in range(6)];m.box('wood',(0,-6.2,.5),(2.4,3,1.6));[ell('gorg',(R.uniform(-.9,.9),-6.2+R.uniform(-1.1,1.1),2.2),(.5,.5,.42),6) for _ in range(9)];tw_(8.2,-1,-.5,1.6,7.5,6,'roof',(-.8,0),1,1,(1.6,0),True)
def harbor():
    for i in range(10): m.box('wood',(0,-9+i*1.5,.6),(4.4,1.3,.4),R.uniform(-.03,.03))
    [rod('wood',(q*2.1,-8.6+i*4,-2),(q*2.15,-8.6+i*4,2.0),.3,.26,6) for q in(-1,1) for i in range(4)];cott(-5.8,5.5,.3,.35,1.15,'roof',-.4);m.lathe('lamp',2.15,-8.6,[(.05,2.0),(.34,2.2),(.34,2.8),(.05,3)],8)
    P=[(-1.6,-4,1.7),(-1.8,0,1.2),(-1.2,3.4,1.5)];hull=[];n=9
    for j in range(n):
        t=j/(n-1);w_=1.9*math.sin(math.pi*(.12+.76*t))**.7;z=1.2+1.5*(2*t-1)**2
        for a in np.linspace(-1.57,1.57,7): hull.append((6.6+w_*math.sin(a),-9+t*9,z-1.7*math.cos(a)*(1-.35*(2*t-1)**2)))
    m.add('wood',hull,[(j*7+i,j*7+i+1,(j+1)*7+i+1,(j+1)*7+i) for j in range(n-1) for i in range(6)],[[(0,0),(1,0),(1,1),(0,1)]]*((n-1)*6));rod('wood',(6.6,-5,0),(6.9,-5,8.5),.2,.14,6);v=[(6.7+1.2*math.sin(u*3.1),-5-2.6*(1-k*.45)+5.2*(1-k*.45)*u,2.6+k*5) for k in np.linspace(0,1,5) for u in np.linspace(0,1,7)];m.add('cloth',v,[(j*7+i,j*7+i+1,(j+1)*7+i+1,(j+1)*7+i) for j in range(4) for i in range(6)],[[(0,0),(1,0),(1,1),(0,1)]]*24);m.flag(6.9,-5,8,2.6,2.4)
    for x,y in((-1.2,4.6),(1.2,5.2),(3.4,3.6)): m.lathe('wood',x,y,[(.6,0),(.78,.8),(.6,1.7),(.05,1.72)],10)
reg('gorg',flat('gorg',hexc('c9743a'),.5))
PR=[('castle',castle),('fort',fort),('village0',lambda:vil(0)),('village1',lambda:vil(1)),('town',town),('market',market),('camp',camp),('den',den),('ruin',ruin),('iron',iron),('harbor',harbor)]
b64=lambda a:base64.b64encode(a.tobytes()).decode()
def tris(o,extra=None):
    me=o.data;me.calc_loop_triangles();lt=me.loop_triangles;L=np.zeros(len(lt)*3,'i');lt.foreach_get('loops',L);V=np.zeros(len(me.loops),'i');me.loops.foreach_get('vertex_index',V);co=np.zeros(len(me.vertices)*3,'f');me.vertices.foreach_get('co',co);return L,V[L],co.reshape(-1,3)
def lightrig(bg=.9,s_=5.0):
    w=s.world;w.use_nodes=True;B=w.node_tree.nodes['Background'];B.inputs[0].default_value=(.62,.74,1,1);B.inputs[1].default_value=bg;sun((.62,.42,-.66),s_,(1,.80,.55),.05)
LT=M.lathe
if W0=='props':
    objs=[]
    for i,(n,fn) in enumerate(PR):
        m.p.clear();fn()
        for k in list(m.p):   # thinner cylinders: drop nothing, only centre the piece
            m.p[k][0]=[(x+i*90,y,z) for x,y,z in m.p[k][0]]
        q=m.build(mats,n);[o.select_set(True) for o in q];objs+=q
    vis=objs;bpy.ops.object.select_all(action='DESELECT');[o.select_set(True) for o in objs];bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();o=bpy.context.view_layer.objects.active
    # nobody sees what lies under the ground
    import bmesh;bm=bmesh.new();bm.from_mesh(o.data);bm.normal_update();rn=[i for i,z in enumerate(o.data.materials) if z.name.split('.')[0] in('roof','roof2','thatch')];fl=[q for q in bm.faces if q.material_index in rn and q.normal.z<-.05];print('roof faces turned',len(fl),rn);bmesh.ops.reverse_faces(bm,faces=fl);bmesh.ops.delete(bm,geom=[q for q in bm.faces if all(v.co.z<-.35 for v in q.verts)],context='FACES');bm.to_mesh(o.data);bm.free()
    uvb=o.data.uv_layers.new(name='bake');o.data.uv_layers.active=uvb;o.data.uv_layers['uv'].active_render=True
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.2,island_margin=.0012,area_weight=0,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.mesh.primitive_plane_add(size=1700,location=(450,0,-.02));bpy.context.object.data.materials.append(flat('gr',hexc('7da23c')))
    im=bpy.data.images.new('atlas',2048,2048,float_buffer=True)
    for a in o.data.materials: t=a.node_tree;n=t.nodes.new('ShaderNodeTexImage');n.image=im;t.nodes.active=n;[setattr(z,'select',False) for z in t.nodes];n.select=True
    lightrig();bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;s.cycles.samples=72;s.cycles.max_bounces=4;s.render.bake.margin=6;bpy.ops.object.bake(type='COMBINED')
    px=np.zeros(2048*2048*4,'f');im.pixels.foreach_get(px);np.save('atlas.npy',px.reshape(2048,2048,4)[::-1])
    out_={}
    names=[z.name.split('.')[0] for z in o.data.materials];own=[i for i,z in enumerate(names) if z in('roof','flag')]
    def dump(o,tag,bigs):
        me=o.data;L,V,co=tris(o);uv=np.zeros(len(me.loops)*2,'f');me.uv_layers['bake'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)[L];P=co[V];mi=np.zeros(len(me.loop_triangles),'i');me.loop_triangles.foreach_get('material_index',mi);fl=np.repeat(np.isin(mi,own),3).astype('i')
        for i,(n,_) in enumerate(PR):
            c=P.reshape(-1,3,3).mean(1)[:,0];sel=np.repeat((c>i*90-45)&(c<i*90+45),3);p=P[sel]-[i*90,0,0];u=uv[sel];f=fl[sel];key=np.round(np.concatenate([p*100,u*8192,f[:,None]],1)).astype('i');_,idx,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();print(n+tag,len(p)//3,'triangles',len(idx),'points',flush=True)
            out_[n+tag]=dict(p=b64(np.round(p[idx]*256).astype('i2')),u=b64(np.round(np.clip(u[idx],0,1)*65535).astype('u2')),m=b64(f[idx].astype('u1')*255),i=b64(inv.astype('u2') if len(idx)<65535 else inv.astype('u4')),big=int(len(idx)>=65535))
    dump(o,'',0);d=o.modifiers.new('d','DECIMATE');d.ratio=.22;d.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d');dump(o,'_lo',0)
    json.dump(out_,open('props.json','w'))
def treeset():
    def lm(C,n,sz,k):
        v=[];F=[]
        for _ in range(n): x,y,z,r=R.choice(C);d=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized()*r*R.uniform(.8,1.04);p=Vector((x,y,z))+d;a=(Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)))).normalized()*sz;b=a.orthogonal().normalized()*sz*.7;o=len(v);v+=[tuple(p-a),tuple(p+b),tuple(p+a),tuple(p-b)];F.append((o,o+1,o+2,o+3))
        q=M();q.p[k]=[v,F,[(0,0)]*len(F)*4];return q
    T=[]
    for i,k in enumerate(('leaf','leaf','leaf2','leaf')):
        t=M();global m;keep=m;m=t
        if i==3:   # a crooked pine
            with bend(0,0,2,1.6,0,1.8,11):
                t.lathe('wood',0,0,[(.7,-1),(.45,1),(.3,9)],8);[t.lathe('dkgreen',0,0,[(3.3-.62*j,1.6+2.0*j),(2.3-.5*j,2.5+2.0*j),(.35,4.6+2.0*j)],11,j) for j in range(4)]
            T.append(t.build(mats,'tree%d'%i))
        else:
            with bend(0,0,0,R.uniform(-.9,.9),0,1.5,6): t.lathe('wood',0,0,[(1.05,-1),(.7,.5),(.5,2.4),(.42,4.8)],9)
            C=[(R.uniform(-1.9,1.9),R.uniform(-1.6,1.6),R.uniform(4.6,8),R.uniform(1.6,2.5)) for _ in range(9)];T.append(lm(C,4200,.30,k).build(mats,'tree%d'%i)+t.build(mats,'trunk'))
        m=keep
    return T

for k,c in(('vio','8a4fc4'),('violet2','b48be0'),('teal','2f9c94'),('tealdk','1f6a62'),('ice','a9dcf2'),('frost','c9dfe6'),('frostdk','7fa3b4'),('char','33262a'),('bark','6b4a34'),('cact','5f9a4a'),('cactl','8fbf5a'),('sandy','e2b86a'),('coral','f08a86'),('shell','ffe2c4'),('pink','f3a8c0'),('pinkdk','d97a9c'),('reed','7f9a45'),('fluff','fff6e8'),('brown','a8683c'),('fox','e07a30'),('grey','9a97a4'),('frog','5fbf6a'),('crab','e2563a'),('duck','ffd34a'),('beak','f08a2a'),('drag','7a5ac8'),('blush','f59a9a')): reg(k,flat(k,hexc(c),.8))
for k,c,e in(('gteal','4fffe0',5),('gvio','d48cff',4),('gblue','6fc8ff',4),('gorange','ff7a22',7),('gice','bfeaff',.6),('glv','ffb030',5)): glow(k,c,e)
a,t,B,N,L=nt('leafp');L(ramp(N,L,noise_(N,L,GP(N).outputs['Position'],.45),[(.3,'d9688f'),(.55,'f59ab8'),(.75,'ffd3dd')]),B.inputs['Base Color']);reg('leafp',a)
a,t,B,N,L=nt('leafe');L(ramp(N,L,noise_(N,L,GP(N).outputs['Position'],.45),[(.3,'c9301a'),(.55,'ff6a1c'),(.75,'ffb42e')]),B.inputs['Base Color']);L(ramp(N,L,noise_(N,L,GP(N).outputs['Position'],.45),[(.4,'000000'),(.8,'ff5a10')]),B.inputs['Emission Color']);B.inputs['Emission Strength'].default_value=1.2;reg('leafe',a)
a,t,B,N,L=nt('leafg');L(ramp(N,L,noise_(N,L,GP(N).outputs['Position'],.45),[(.3,'8f9a2c'),(.55,'c9b53a'),(.75,'f0dc6a')]),B.inputs['Base Color']);reg('leafg',a)
def crystal(k,x,y,h,r,lx,ly,n=6):
    with bend(x,y,0,lx,ly,1,h): m.lathe(k,x,y,[(r*.75,-.6),(r,h*.45),(r*.86,h*.72),(.02,h)],n,R.random()*3)
def shroom(x,y,h,r,cap,stem='cream',spots=None,lean=(0,0),glowk=None,fl=.55):
    with bend(x,y,0,lean[0],lean[1],1.5,h):
        m.lathe(stem,x,y,[(r*.34,-.4),(r*.22,h*.3),(r*.18,h*.7),(r*.24,h*.95)],12);m.lathe(cap,x,y,[(r*.2,h*.9),(r,h*.92),(r*.97,h*.92+r*.18),(r*.72,h*.92+r*fl),(r*.35,h*.92+r*fl*1.38),(.03,h*.92+r*fl*1.5)],20)
        if glowk: m.lathe(glowk,x,y,[(r*.25,h*.86),(r*.9,h*.905)],16,0,False);m.lathe(glowk,x,y,[(r*1.0,h*.915),(r*1.03,h*.915+r*.05),(r*.99,h*.915+r*.1)],20,0,False)
        if spots:
            for i in range(11): a=R.random()*6.28;t=R.uniform(.25,.9);q=r*t;zz=h*.92+r*fl*1.5*(1-t**2.4);ell(spots,(x+q*math.cos(a),y+q*math.sin(a),zz),(r*.11,r*.11,r*.05),8)
def leaves(C,n,sz,k):
    v=[];F=[]
    for _ in range(n): x,y,z,r,f=R.choice(C);d=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized()*r*R.uniform(.8,1.04);d.z*=f;p=Vector((x,y,z))+d;a=(Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)))).normalized()*sz;b=a.orthogonal().normalized()*sz*.7;o=len(v);v+=[tuple(p-a),tuple(p+b),tuple(p+a),tuple(p-b)];F.append((o,o+1,o+2,o+3))
    m.add(k,v,F,[[(0,0)]*4]*len(F))
def br(k,P,r0,r1): n=len(P)-1;[rod(k,P[i],P[i+1],r0+(r1-r0)*i/n,r0+(r1-r0)*(i+1)/n,8) for i in range(n)]
def F8(): shroom(0,0,6.4,3.6,'cap','cream','cream',(.8,0),None,.62);shroom(-2.6,-1,2.6,1.5,'cap','cream','cream',(-.5,0));shroom(2.5,-1.2,1.7,1.0,'cap','cream','cream',(.3,0))
def F9():
    for x,y,h,r,l in((0,0,7.6,2.5,1.2),(-1.9,-.6,5.2,1.9,-1.1),(1.9,-.9,4.2,1.7,.9),(-.6,-1.6,2.6,1.1,-.3),(3,-.4,2.2,.9,.5)): shroom(x,y,h,r,'vio','violet2','gvio',(l,0),'gteal',.5)
def F10():
    for _ in range(15): x,y=R.gauss(0,1.35),R.gauss(0,.8);h=R.uniform(.8,2.5);shroom(x,y,h,R.uniform(.4,.85),'teal','frost',None,(R.uniform(-.4,.4),0),'gteal',.8)
def F11():
    br('bark',[(0,0,-1),(.3,0,1.5),(-.4,0,3),(.5,0,4.6),(0,0,6)],1.0,.5);T_=[(0,0,6)]
    for a in np.arange(0,6.28,.7): e=(2.6*math.cos(a),1.9*math.sin(a),6.9+.5*math.sin(a*3));br('bark',[(0,0,5.6),(e[0]*.5,e[1]*.5,7),e],.35,.12);T_.append(e)
    v=[];
    for _ in range(240):
        a=R.random()*6.28;q=R.uniform(.6,3.4);x,y=q*math.cos(a),q*.75*math.sin(a);z=7.7-.12*q*q+R.uniform(-.2,.2);l=R.uniform(1.5,4.4);dx=R.uniform(-.3,.3);slab(R.choice(('tealdk','teal','dkgreen')),[(-.12,0),(.12,0),(.09+dx,-l*.6),(dx*1.6,-l)],(x,y,z),.03,R.random()*3)
    leaves([(0,0,7.6,2.4,.5)],700,.3,'tealdk')
    for _ in range(12): a=R.random()*6.28;ell('gteal',(3.0*math.cos(a),-abs(2.2*math.sin(a)),R.uniform(3.6,6.4)),(.2,.2,.24),8)
def F12():
    with bend(0,0,2,2.6,0,2.4,10.5):
        m.lathe('bark',0,0,[(.7,-1),(.45,1),(.3,9)],8)
        for j in range(5): m.lathe('frostdk' if j%2 else 'frost',0,0,[(3.4-.58*j,1.4+1.75*j),(3.2-.56*j,1.75+1.75*j),(2.2-.42*j,2.6+1.75*j),(.35,4.4+1.75*j)],13,j);m.lathe('fluff',0,0,[(2.55-.46*j,2.4+1.75*j),(1.9-.36*j,2.95+1.75*j),(.38,4.5+1.75*j)],13,j)
def F13():
    for x,y,h,r,l in((0,0,4.6,.7,.3),(-1.0,-.2,3.2,.55,-.9),(1.1,-.1,3.4,.55,1.0),(-1.8,-.4,1.9,.42,-.8),(1.9,-.5,1.8,.42,.8),(.3,-.9,2.1,.5,.1)): crystal('gice' if R.random()<.4 else 'ice',x,y,h,r,l,0)
    m.lathe('fluff',0,0,[(2.6,-.3),(2.3,.2),(1.2,.5),(.1,.6)],12)
def F14():
    br('char',[(0,0,-1),(-.4,0,1.4),(.5,0,3),(0,0,4.8)],1.05,.6);C=[]
    for a,l,h in((.3,2.9,6.4),(2.7,2.8,6.8),(1.5,1.2,7.6),(-1.2,2.0,6.0),(4.0,2.2,6.1),(0.9,2.2,7.7)): e=(l*math.cos(a),l*.7*math.sin(a),h);br('char',[(0,0,4.4),(e[0]*.35,e[1]*.4,5.6),(e[0]*.8,e[1]*.8,5.9),e],.42,.14);C.append((*e,1.25,.8))
    leaves(C,2300,.28,'leafe')
    for a in(.4,1.9,3.6,5.2): rod('gorange',(.95*math.cos(a),.95*math.sin(a),-.2),(.6*math.cos(a)-.3,.6*math.sin(a),1.6),.06,.02,5)
def F15():
    for x,y,q in((0,0,1.9),(1.9,-.5,1.2),(-1.8,-.4,1.3)): m.lathe('char',x,y,[(q,-1),(q*1.05,q*.3),(q*.7,q*.85),(.1,q*1.1)],7,R.random()*3)
    for x,y,h,r,l in((.2,-1.2,2.4,.38,.3),(-.8,-1.1,1.7,.32,-.5),(1.2,-1.3,1.5,.3,.6),(0,0,3.2,.4,-.2)): crystal('gorange',x,y,h,r,l,0)
def F16():
    m.lathe('cact',0,0,[(1.0,-.5),(1.5,1),(1.55,3),(1.3,5),(.7,6.3),(.05,6.7)],16)
    for i in range(12): a=6.28*i/12;br('cactl',[(1.05*math.cos(a),1.05*math.sin(a),0),(1.56*math.cos(a),1.56*math.sin(a),1.2),(1.6*math.cos(a),1.6*math.sin(a),3),(1.35*math.cos(a),1.35*math.sin(a),5),(.6*math.cos(a),.6*math.sin(a),6.4)],.09,.07)
    for q,h in((-1,2.6),(1,3.6)): br('cact',[(q*1.3,0,h),(q*2.6,0,h+.1),(q*3.0,0,h+.8),(q*3.0,0,h+2.4)],.6,.5);ell('cact',(q*3.0,0,h+2.4),(.55,.55,.5),10);[ell('pink',(q*3.0+.3*math.cos(a),.3*math.sin(a),h+2.95),(.28,.28,.16),8) for a in np.arange(0,6,1.25)];ell('fl2',(q*3.0,0,h+3.1),(.16,.16,.14),6)
    [ell('pinkdk' if i%2 else 'pink',(.55*math.cos(i*.9),.55*math.sin(i*.9),6.75),(.5,.5,.2),8) for i in range(7)];ell('fl2',(0,0,6.95),(.3,.3,.22),8)
def F17():
    br('bark',[(0,0,-1),(.2,0,2),(0,0,3.6)],1.0,.7);C=[]
    for i in range(9): a=6.28*i/9;e=(2.9*math.cos(a),2.2*math.sin(a),6.3);br('bark',[(0,0,3.3),(e[0]*.4,e[1]*.4,4.8),e],.42,.16);C.append((e[0]*.95,e[1]*.95,6.9,1.35,.42))
    C+= [(0,0,7.3,2.2,.32)]*3;leaves(C,3000,.27,'leafg')
def F18():
    P=[(0,0,-.6),(.5,0,1.5),(1.3,0,3.4),(1.5,0,5.2),(1.0,0,6.6)];br('bark',P,.6,.36);[m.lathe('sandy',P[1][0]*t+.0,0,[(.52,1.4*t),(.6,1.5*t),(.5,1.6*t)],10,0,False) for t in(.6,1)]
    for i in range(11):
        a=6.28*i/11;l=R.uniform(3,3.7);Q=[(1.0+l*t*math.cos(a),l*.85*t*math.sin(a),6.7+1.5*math.sin(t*2.2)-2.6*t*t) for t in np.linspace(0,1,8)];px,py=-math.sin(a),math.cos(a)
        for j in range(7):
            w0,w1=[.75*math.sin(math.pi*(.12+.88*q/7))+.04 for q in(j,j+1)];A,B_=Q[j],Q[j+1];m.add('cactl' if i%2 else 'cact',[(A[0]-px*w0,A[1]-py*w0,A[2]-.15),(A[0],A[1],A[2]+.1),(A[0]+px*w0,A[1]+py*w0,A[2]-.15),(B_[0]-px*w1,B_[1]-py*w1,B_[2]-.15),(B_[0],B_[1],B_[2]+.1),(B_[0]+px*w1,B_[1]+py*w1,B_[2]-.15)],[(0,1,4,3),(1,2,5,4)],[[(0,0)]*4]*2)
    [ell('brown',(1.0+.45*math.cos(a),-.35+.3*math.sin(a),6.3),(.34,.34,.36),8) for a in(0,2,4)]
def F19():
    for i in range(26): t=i/25;a=t*13;q=1.5*(1-t)**1.1+.05;ell('shell' if i%2 else 'coral',(-1.0+1.1*(1-t)*math.cos(a),1.0*(1-t)*math.sin(a),.8+t*2.9),(q*.72,q*.72,q*.5),12)
    for x,l in((1.4,1.0),(2.2,.8),(.8,.7)):
        for q in(-1,0,1): br('coral',[(x,-.5,-.2),(x+q*.3,-.5,1.2*l),(x+q*.7,-.5,2.3*l+.3*(q==0))],.24,.13);ell('pink',(x+q*.7,-.5,2.3*l+.3*(q==0)),(.2,.2,.2),8)
    ell('fl2',(-2.4,-1,.2),(.7,.7,.2),5)
def F20():
    with bend(0,0,0,.9,0,1.5,6): br('bark',[(0,0,-1),(-.3,0,1.5),(.3,0,3),(0,0,5)],.95,.45)
    leaves([(R.uniform(-2.2,2.6),R.uniform(-1.6,1.6),R.uniform(5,8.2),R.uniform(1.4,2.2),.85) for _ in range(10)],4400,.29,'leafp');[ell('pink',(R.gauss(.4,1.7),R.gauss(-.4,1),.06),(.13,.13,.04),5) for _ in range(40)]
def F21():
    with bend(0,0,0,.5,0,1.4,5): m.box('rock',(0,0,-.5),(2.0,1.0,5.0),.12,.72);m.box('trim',(0,0,4.3),(1.2,.8,.5),.12,.6)
    for q in([(-.35,3.4),(.35,2.9),(-.35,2.4)],[(-.3,1.7),(0,2.05),(.3,1.7),(0,1.35),(-.3,1.7)],[(0,1.0),(0,.4)]):
        for a,b in zip(q,q[1:]): rod('gblue',(a[0]+a[1]**1.4*.05,-.62+.03*a[1],a[1]),(b[0]+b[1]**1.4*.05,-.62+.03*b[1],b[1]),.075,.075,5)
    for x,y,q in((-1.8,-.3,.6),(1.7,-.5,.75),(1.1,-1.2,.4)): m.lathe('rock',x,y,[(q,-1),(q*1.05,q*.3),(q*.7,q*.85),(.1,q*1.05)],7,R.random()*3)
def F22():
    for _ in range(34): x,y=R.gauss(0,1.3),R.gauss(0,.6);h=R.uniform(1.5,3.6);l=R.uniform(-.5,.5);slab('reed',[(-.08,0),(.08,0),(l,h)],(x,y,-.1),.03,R.uniform(-.5,.5))
    for _ in range(9): x,y=R.gauss(0,1.2),R.gauss(0,.5);h=R.uniform(2.4,3.8);rod('reed',(x,y,0),(x+.1,y,h),.05,.04,5);ell('brown',(x+.1,y,h),(.17,.17,.42),8)
    [ell('gteal',(R.gauss(0,1.7),-.8,R.uniform(1.2,3.8)),(.09,.09,.09),6) for _ in range(7)]
def F23():
    for x,y,h,r,l in((0,0,5,.8,.4),(-1.2,-.2,3.6,.62,-1.0),(1.3,-.1,3.9,.65,1.1),(-1.9,-.6,1.9,.42,-.8),(1.9,-.7,2.1,.45,.8),(.2,-1,2.3,.5,-.1)): crystal('gvio' if h<2.2 else 'violet2' if R.random()<.5 else 'gblue',x,y,h,r,l,0)
    m.lathe('rock',0,0,[(2.4,-.6),(2.2,.2),(1.2,.6),(.1,.7)],8)
# ---- little creatures, seen from the side and walking to the right
def eyes(x,y,z,r=.13,d=.22): 
    for q in(-1,1): ell('black',(x+(q>0)*.02,y-d if q<0 else y+d,z),(r,r*.7,r*1.2),10);ell('fluff',(x+.05,(y-d-.09) if q<0 else y+d,z+.06),(r*.35,.04,r*.35),6)
def feet(k,xs,r=.17): [ell(k,(x,y,.1),(r*1.3,r,.12),8) for x in xs for y in(-.28,.28)]
def C0(): ell('brown',(-.2,0,.72),(.82,.6,.62),16);ell('brown',(.62,0,1.25),(.5,.45,.46),14);[ell('brown',(.42-.18*(q>0),q*.2,2.05),(.15,.1,.62),10,0,0) for q in(-1,1)];[ell('blush',(.45-.18*(q>0),q*.2-.06,2.05),(.08,.08,.45),8) for q in(-1,1)];ell('fluff',(-1.02,0,.8),(.3,.3,.3),10);ell('fluff',(.25,-.1,.55),(.45,.52,.42),12);ell('blush',(1.1,0,1.2),(.07,.08,.06),6);eyes(.86,0,1.36,.1,.36);feet('brown',(-.5,.45))
def C1():
    ell('sandy',(.45,0,.65),(.72,.55,.5),14);ell('black',(1.2,0,.62),(.12,.12,.11),8);eyes(.85,0,.86,.1,.36)
    for _ in range(330): a,b=R.uniform(-.35,1.0)*math.pi,R.uniform(-1.2,1.2);d=Vector((math.cos(a)*math.cos(b),math.sin(b),math.sin(a)*math.cos(b)));p=Vector((-.35,0,.62))+Vector((d.x*.9,d.y*.72,d.z*.72));(rod('brown' if R.random()<.6 else 'bark',tuple(p),tuple(p+(d+Vector((-.5,0,.15)))*.36),.06,.005,4) if d.z>-.25 else 0)
    ell('bark',(-.35,0,.62),(.88,.68,.68),14);feet('sandy',(-.3,.6))
def C2():
    ell('fox',(-.1,0,.95),(.85,.46,.46),14);ell('fox',(.85,0,1.45),(.5,.45,.42),14);ell('fluff',(1.2,0,1.3),(.36,.25,.2),10);ell('black',(1.55,0,1.36),(.08,.08,.07),6)
    for q in(-1,1): slab('fox',[(-.18,0),(.18,0),(0,.5)],(.75,q*.27,1.72),.12);slab('black',[(-.07,.3),(.07,.3),(0,.52)],(.75,q*.27-.02,1.72),.13)
    br('fox',[(-.8,0,1.0),(-1.2,0,1.3),(-1.35,0,1.9)],.2,.36);ell('fluff',(-1.35,0,2.15),(.36,.33,.4),10);[rod('black',(x,y,.7),(x,y,.05),.11,.09,7) for x in(-.65,.5) for y in(-.22,.22)];eyes(1.08,0,1.58,.09,.36);ell('fluff',(.55,-.12,.95),(.3,.36,.3),10)
def C3():
    m.lathe('cream',0,0,[(.55,.25),(.66,.6),(.6,1.15),(.5,1.5)],14);m.lathe('cap',0,0,[(.3,1.42),(1.1,1.5),(1.08,1.72),(.75,2.2),(.3,2.45),(.02,2.5)],18);[ell('cream',(.75*math.cos(a),.75*math.sin(a),2.12),(.2,.2,.1),8) for a in np.arange(.3,6.3,1.05)];ell('cream',(0,0,2.47),(.24,.24,.09),8)
    for x in(.02,.44): ell('black',(x,-.62+.12*(x>.3),1.0),(.1,.07,.15),10);ell('fluff',(x+.03,-.70+.12*(x>.3),1.07),(.035,.03,.04),6)
    ell('blush',(-.2,-.62,.76),(.1,.05,.07),8);ell('blush',(.58,-.42,.76),(.07,.08,.07),8);ell('bark',(.25,-.66,.8),(.07,.04,.035),6)
    [ell('cream',(x,y,.12),(.24,.18,.14),8) for x in(-.2,.3) for y in(-.25,.25)];[ell('cream',(q*.62+.1,-.2,.85),(.15,.13,.2),8) for q in(-1,1)]
def C4(): ell('frog',(0,0,.62),(.92,.75,.58),16);ell('cream',(.35,-.05,.45),(.6,.72,.38),14);[(ell('frog',(.45,q*.42,1.15),(.28,.26,.28),10),ell('fluff',(.55,q*.42-.1,1.2),(.2,.2,.2),10),ell('black',(.68,q*.42-.18,1.2),(.11,.12,.14),8)) for q in(-1,1)];[ell('frog',(-.4,q*.72,.35),(.55,.22,.33),10) for q in(-1,1)];[ell('gteal',(-.3+.3*i,-.42,1.02-.1*abs(i-1)),(.1,.09,.06),6) for i in range(3)];feet('frog',(.7,-.6),.2)
def C5():
    leaves([(0,0,.95,.88,1)],1500,.13,'fluff');ell('fluff',(0,0,.95),(.9,.86,.86),18);[ell('frostdk',(-.1,q*.4,1.75),(.16,.14,.3),8) for q in(-1,1)];eyes(.68,0,1.1,.12,.45);ell('blush',(.95,0,.92),(.07,.09,.06),6);feet('frostdk',(-.3,.4),.2)
def C6():
    br('crab',[(-1.9,0,.3),(-1.3,0,.35),(-.6,0,.5),(.2,0,.55)],.08,.42);ell('crab',(.1,0,.55),(.75,.42,.36),14);ell('crab',(.95,0,.8),(.48,.4,.34),12);eyes(1.12,0,.98,.1,.34);[ell('gorange',(-1.2+i*.42,0,.62+.12*min(i,3)),(.13,.1,.17),6) for i in range(6)];[ell('crab',(x,y,.14),(.24,.16,.14),8) for x in(-.3,.55) for y in(-.45,.45)]
def C7():
    ell('sandy',(-.1,0,.8),(.7,.42,.42),14);ell('sandy',(.65,0,1.25),(.42,.4,.36),14);[slab('sandy',[(-.24,0),(.2,0),(.1,1.0)],(.5,q*.3,1.45),.1,0) for q in(-1,1)];[slab('blush',[(-.13,.1),(.1,.1),(.06,.8)],(.5,q*.3-.03,1.45),.1,0) for q in(-1,1)];br('sandy',[(-.7,0,.85),(-1.2,0,.9),(-1.6,0,1.3)],.16,.26);ell('black',(1.1,0,1.18),(.07,.07,.06),6);eyes(.88,0,1.36,.1,.33);[rod('sandy',(x,y,.6),(x,y,.05),.1,.09,7) for x in(-.55,.4) for y in(-.2,.2)]
def C8():
    ell('crab',(0,0,.6),(.95,.6,.42),16);[(rod('crab',(.2+q*.3,-.3,.9),(.25+q*.33,-.35,1.3),.05,.05,6),ell('fluff',(.25+q*.33,-.4,1.38),(.17,.15,.17),8),ell('black',(.3+q*.33,-.52,1.38),(.08,.07,.1),8)) for q in(-1,1)]
    for q in(-1,1): br('crab',[(q*.8,-.3,.6),(q*1.25,-.5,.9),(q*1.2,-.6,1.3)],.14,.16);ell('crab',(q*1.2,-.62,1.5),(.3,.2,.34),10);[rod('crab',(q*(.5+.15*i),-.3+.3*i,.45),(q*(1.1+.12*i),-.4+.35*i,.02),.07,.04,5) for i in range(3)]
def C9():
    ell('grey',(0,0,.95),(.72,.66,.85),16);ell('cream',(.3,-.08,.8),(.5,.6,.62),14);[(ell('fluff',(.5,q*.3-.12,1.45),(.27,.24,.28),12),ell('black',(.68,q*.3-.25,1.45),(.13,.12,.16),8)) for q in(-1,1)];slab('beak',[(-.1,.1),(.1,.1),(0,-.18)],(.72,-.35,1.25),.1);[slab('grey',[(-.14,0),(.14,0),(0,.35)],(.0,q*.4,1.68),.1) for q in(-1,1)];[ell('grey',(-.15,q*.66,.85),(.4,.14,.55),10) for q in(-1,1)];feet('beak',(.25,),.15)
def C10(): ell('duck',(-.1,0,.65),(.75,.58,.52),16);ell('duck',(.5,0,1.3),(.46,.44,.44),14);ell('beak',(1.0,0,1.2),(.26,.2,.09),10);eyes(.75,0,1.42,.09,.36);[ell('duck',(-.2,q*.55,.72),(.42,.12,.28),10) for q in(-1,1)];ell('duck',(-.85,0,.92),(.2,.2,.24),8);feet('beak',(.1,),.17)
def C11():
    ell('drag',(-.05,0,.9),(.78,.55,.62),14);ell('violet2',(.25,-.08,.75),(.52,.52,.46),12);ell('drag',(.75,0,1.6),(.52,.46,.42),14);ell('violet2',(1.1,0,1.45),(.34,.32,.24),10);eyes(.95,0,1.78,.11,.38);br('drag',[(-.7,0,.8),(-1.3,0,.6),(-1.8,0,.9)],.3,.06);[ell('duck',(.45-.32*i,0,1.98-.3*i if i<3 else 1.0),(.13,.07,.2),6) for i in range(4)]
    for q in(-1,1): slab('violet2',[(0,0),(-.9,.8),(-.75,.25),(-1.05,.1),(-.55,-.1)],(-.1,q*.45,1.35),.05,0,q*-.4);rod('cream',(.55,q*.2,1.95),(.4,q*.25,2.35),.08,.01,6)
    feet('drag',(-.35,.35),.22)
def C12():   # a fish mid-leap
    ell('gorangeb',(.05,0,1.2),(.95,.38,.52),16);ell('cream',(.15,-.05,1.0),(.75,.36,.36),14);slab('gorangeb',[(0,0),(-.62,.55),(-.42,0),(-.62,-.55)],(-.78,0,1.2),.12);slab('beak',[(-.35,0),(.35,0),(-.1,.45)],(0,0,1.62),.1);slab('beak',[(0,0),(-.42,-.12),(-.3,-.42)],(.2,-.38,1.05),.06)
    for q in(-1,1): ell('fluff',(.62,q*.27,1.34),(.17,.13,.17),10);ell('black',(.68,q*.37,1.35),(.09,.06,.11),8)
    [arc_('cream',[(-.45+.32*i,-.37,1.5),(-.36+.32*i,-.40,1.25),(-.45+.32*i,-.37,1.0)]) for i in range(3)]
def arc_(k,P): [rod(k,P[i],P[i+1],.03,.03,5) for i in range(len(P)-1)]
def birdy(up):
    ell('bluebird',(0,0,1.3),(.72,.36,.36),14);ell('cream',(.12,-.05,1.18),(.55,.33,.27),12);ell('bluebird',(.68,0,1.52),(.32,.30,.30),12);rod('beak',(.92,0,1.5),(1.22,0,1.44),.11,.01,6);slab('bluebirdd',[(0,.08),(-.62,.22),(-.55,-.02),(-.66,-.2),(0,-.08)],(-.62,0,1.32),.06);ell('black',(.80,-.24,1.60),(.055,.04,.07),8);ell('blush',(.70,-.28,1.44),(.07,.03,.05),6)
    for q in(-1,1):
        z=1 if up else -1;P=[(.35,q*.25,1.42),(.10,q*.75,1.42+z*.55),(-.35,q*1.25,1.42+z*1.0)];w_=[.62,.58,.30]
        for i in range(2):
            a,b=P[i],P[i+1];m.add('bluebirdd' if i else 'bluebird',[(a[0],a[1],a[2]),(b[0],b[1],b[2]),(b[0]-w_[i+1],b[1],b[2]),(a[0]-w_[i],a[1],a[2])],[(0,1,2,3)],[[(0,0)]*4])
def C13(): birdy(1)
def C14(): birdy(0)
def treant(kind,awake,step=0):
    sw=.35*step
    for q in(-1,1): br('bark',[(q*.75,0,2.4),(q*(1.0+.1),-.1,1.1),(q*1.05+sw*q,-.35-.3*step*q,.12+(.35 if step*q>0 else 0))],.62,.5);[rod('bark',(q*1.05+sw*q,-.35-.3*step*q,.2+(.35 if step*q>0 else 0)),(q*1.05+sw*q+d,-1.0-.3*step*q,.05+(.35 if step*q>0 else 0)),.24,.08,6) for d in(-.35,0,.35)]
    m.lathe('bark',0,0,[(1.15,1.7),(1.28,2.4),(1.12,3.6),(.98,4.7),(.85,5.4)],14)
    for q in(-1,1):
        P=[(q*1.0,0,3.9),(q*2.0,-.2,4.6 if awake else 3.4),(q*2.5,-.4,6.0 if awake else 2.3)];br('bark',P,.36,.22);[rod('bark',P[2],(P[2][0]+d*.5,P[2][1]-.2,P[2][2]+(.65 if awake else -.6)),.13,.04,5) for d in(-1,0,1)]
    for q in(-1,1):
        if awake: ell('cream',(q*.44,-1.08,3.9),(.36,.18,.40),14);ell('gteal' if kind else 'black',(q*.44+.06,-1.24,3.88),(.18,.08,.22),12);ell('fluff',(q*.44+.12,-1.32,4.0),(.06,.03,.07),6);rod('bark',(q*.16,-1.2,4.42),(q*.86,-1.05,4.60 ),.10,.09,6)
        else: arc_('black',[(q*.16,-1.17,3.86),(q*.44,-1.20,3.74),(q*.72,-1.08,3.86)]);rod('bark',(q*.14,-1.2,4.22),(q*.80,-1.05,4.22),.09,.08,6)
    ell('bark',(0,-1.28,3.45),(.22,.36,.26),10)
    if awake: ell('black',(0,-1.2,2.92),(.36,.10,.20),12)
    else: arc_('black',[(-.3,-1.24,2.95),(0,-1.28,2.86),(.3,-1.24,2.95)])
    R.seed(41)
    if kind==0: leaves([(R.uniform(-1.7,1.7),R.uniform(-1.1,1.3),R.uniform(5.7,7.4),R.uniform(1.2,1.7),.85) for _ in range(9)],3300,.27,'leaf');[ell('pink',(x,-1.5,z),(.18,.12,.18),6) for x,z in((-1.2,6.4),(.9,5.9),(.2,7.3))]
    else: [m.lathe('dkgreen' if j%2 else 'leaf',0,0,[(2.3-.45*j,5.0+1.0*j),(2.1-.42*j,5.3+1.0*j),(.3,6.7+1.0*j)],12,j) for j in range(3)]
def C15(): treant(0,0)
def C16(): treant(0,1,1)
def C17(): treant(0,1,-1)
def C18(): treant(1,0)
def C19(): treant(1,1,1)
def C23(): treant(1,1,-1)
def puffs(L):
    for x,z,r in L: ell('cloudy',(x,0,z),(r*1.18,r*.8,r),18)
def C20(): puffs([(-2.6,2.5,1.1),(-1.4,3.2,1.5),(.2,3.7,1.8),(1.7,3.1,1.5),(2.9,2.5,1.1),(.2,2.6,1.5),(-1,2.4,1.2),(1.2,2.4,1.2)])
def C21(): puffs([(-1.9,2.6,1.1),(-.7,3.2,1.4),(.8,3.0,1.3),(1.9,2.5,.95),(0,2.4,1.1)])
def C22():   # a splash
    m.lathe('fluff',0,0,[(1.0,.04),(1.25,.22),(1.15,.05)],18,0,False);m.lathe('ice',0,0,[(.6,.03),(.78,.3),(.7,.03)],14,0,False)
    for i in range(11): a=i*.571;ell('ice' if i%2 else 'fluff',(.75*math.cos(a),.55*math.sin(a),.55+.5*abs(math.sin(i*2.1))),(.12,.12,.17),6)
for k,c in(('gorangeb','f7842f'),('bluebird','4f8fe0'),('bluebirdd','2f62b8'),('cloudy','ffffff')): reg(k,flat(k,hexc(c),.9))
if W0 in('sprites2','critters'):
    cr=W0=='critters';fs=[globals()[('C%d' if cr else 'F%d')%i] for i in(range(24) if cr else range(8,24))];only=[int(a) for a in sys.argv[2:]]
    lightrig(1.0,5);s.render.film_transparent=True;pit=math.radians(28 if cr else 50);cam((0,-80*math.cos(pit),80*math.sin(pit)),(0,0,0),50,ortho=13.6);SM={'skin','steel','cact','cactl','cap','cream','vio','violet2','teal','frost','crab','frog','fluff','fox','brown','grey','duck','drag','sandy','shell','coral','pink','bark','char','gorangeb','bluebird','cloudy','ice'}
    for n,fn in enumerate(fs):
        i=n if cr else n+8
        if only and i not in only: continue
        R.seed(i*7+3);m.p.clear();TAG.clear();fn()
        for v in m.p.values(): v[2]=[] if False else v[2]
        q=m.build(mats,'it',SM);b=(11.4 if n in(15,16,17,18,19,23) else 8.2 if n in(20,21) else 3.9) if cr else {8:14.4,9:14.4,11:14.4,12:14.4,14:14.4,16:14.4,17:14.4,18:14.4,20:14.4}.get(i,7.6);cz=(.26*b/math.cos(pit) if b>5 else 1.15) if cr else (5.2 if b>10 else 2.0);c=s.camera;c.data.ortho_scale=b;c.location=(0,-80*math.cos(pit),cz+80*math.sin(pit));out(f'/home/claude/rt/{"cr" if cr else "sp"}{i}.exr',512,512,36,True,'Standard')
        for o in q: bpy.data.objects.remove(o)
if W0=='sprites':
    T=treeset();items=[T[0],T[1],T[2],T[3]];m.p.clear()
    for q,x,y in((1.6,0,0),(1.05,-2.3,-.5),(.8,2,-.8)): m.lathe('cream',x,y,[(.42*q,-.3),(.3*q,1.2*q),(.36*q,1.7*q)],12);m.lathe('cap',x,y,[(.3*q,1.45*q),(1.35*q,1.5*q),(1.2*q,2.1*q),(.7*q,2.65*q),(.05,2.85*q)],16);[m.lathe('cream',x+.8*q*math.cos(a),y+.8*q*math.sin(a),[(.2*q,2.05*q),(.17*q,2.42*q),(.02,2.45*q)],7) for a in(-2.5,-1.5,-.5,.8)]
    items.append(m.build(mats,'mush'));m.p.clear()
    for x,y,q in((0,0,2.1),(2.2,-.4,1.3),(-1.9,-.6,1.1)): m.lathe('rock',x,y,[(q,-1),(q*1.05,q*.3),(q*.7,q*.85),(.1,q*1.05)],7,R.random()*3)
    items.append(m.build(mats,'rocks'));m.p.clear()
    for _ in range(46): x,y=R.gauss(0,1.5),R.gauss(0,1);h=R.uniform(.8,1.7);k=R.choice(('fl1','fl2','fl3'));m.lathe('blade',x,y,[(.05,0),(.03,h)],4);m.lathe(k,x,y,[(.05,h-.1),(.3,h),(.26,h+.14),(.05,h+.09)],7)
    items.append(m.build(mats,'flow'));m.p.clear()
    v=[];F=[]
    for _ in range(420): x,y=R.gauss(0,1.7),R.gauss(0,1);h=R.uniform(.7,2);w_=.09;lx=R.uniform(-.7,.7);o=len(v);v+=[(x-w_,y,0),(x+w_,y,0),(x+lx,y,h)];F.append((o,o+1,o+2))
    m.p['blade']=[v,F,[(0,0)]*len(F)*3];items.append(m.build(mats,'gras'))
    lightrig(1.0,5);s.render.film_transparent=True;pit=math.radians(50);cam((0,-80*math.cos(pit),80*math.sin(pit)),(0,0,0),50,ortho=13.6)
    for i,it in enumerate(items):
        for j,ot in enumerate(items):
            for o in ot:o.hide_render=(i!=j)
        c=s.camera;ce=(0,0,5.2 if i<4 else 1.6);c.data.ortho_scale=14.4 if i<4 else 7.6;c.location=(0,-80*math.cos(pit),ce[2]+80*math.sin(pit));out(f'/home/claude/rt/sp{i}.exr',512,512,40,True,'Standard')
if W0=='ground':
    G_=400
    def cl(x,y): return height(x,y)
    a,t,B,N,L=nt('land3');g=GP(N);P=g.outputs['Position'];n=noise_(N,L,P,.018,7);c=mix(N,L,ramp(N,L,n,[(.36,0.),(.62,1.)]),'5f9a34','a3bd4c');c=mix(N,L,.42,c,ramp(N,L,noise_(N,L,P,.45,8,.7),[(.3,'6f8050'),(.7,'ffffff')]),'MULTIPLY');c=mix(N,L,ramp(N,L,noise_(N,L,P,.05,5),[(.58,0.),(.7,.5)]),c,'d2b45c');pz=N('ShaderNodeSeparateXYZ');L(P,pz.inputs[0]);mr=N('ShaderNodeMapRange');mr.inputs[1].default_value=-6.5;mr.inputs[2].default_value=-3.2;L(pz.outputs[2],mr.inputs[0]);c=mix(N,L,mr.outputs[0],'e8cf94',c);L(c,B.inputs['Base Color']);B.inputs['Roughness'].default_value=1;bump(N,L,B,noise_(N,L,P,.5,8,.7),.8,1.2);reg('land3',a)
    land=terrain(cl,HALF*2+40,560,mats['land3'],'land')
    a,t,B,N,L=nt('lake');P=GP(N).outputs['Position'];L(ramp(N,L,noise_(N,L,P,.05,4),[(.35,'1d6f8c'),(.65,'3aa3b0')]),B.inputs['Base Color']);B.inputs['Roughness'].default_value=.6;reg('lake',a);bpy.ops.mesh.primitive_plane_add(size=HALF*2+40,location=(0,0,-6.3));bpy.context.object.data.materials.append(a)
    lk=json.load(open('/tmp/links.json'));pos={};adj={}
    for a_,b_ in lk:
        for q in(a_,b_): pos.setdefault(q,[(q%N0-X0+.5)*TU-HALF,HALF-(q//N0-Y0+.5)*TU])
        adj.setdefault(a_,set()).add(b_);adj.setdefault(b_,set()).add(a_)
    for _ in range(4): pos={k:([.4*v[0]+.6*sum(pos[z][0] for z in adj[k])/len(adj[k]),.4*v[1]+.6*sum(pos[z][1] for z in adj[k])/len(adj[k])] if len(adj[k])==2 else v) for k,v in pos.items()}
    def disc(x,y,r): m.add('path',[(x+r*math.cos(i*.7854)*1,y+r*math.sin(i*.7854),cl(x+r*math.cos(i*.7854),y+r*math.sin(i*.7854))+.35) for i in range(8)],[tuple(range(8))],[[(x+r*math.cos(i*.7854),y+r*math.sin(i*.7854)) for i in range(8)]])
    for a_,b_ in lk:
        (x1,y1),(x2,y2)=pos[a_],pos[b_]
        if max(abs(x1),abs(y1))>HALF+20:continue
        l=math.hypot(x2-x1,y2-y1);nx,ny=-(y2-y1)/l*1.75,(x2-x1)/l*1.75;q=[(x1-nx,y1-ny),(x2-nx,y2-ny),(x2+nx,y2+ny),(x1+nx,y1+ny)]
        K_=4;vs=[];[vs.extend([(x1+(x2-x1)*t-nx,y1+(y2-y1)*t-ny),(x1+(x2-x1)*t+nx,y1+(y2-y1)*t+ny)]) for t in np.linspace(0,1,K_+1)];m.add('path',[(x,y,cl(x,y)+.35) for x,y in vs],[(2*i,2*i+2,2*i+3,2*i+1) for i in range(K_)],[[vs[2*i],vs[2*i+2],vs[2*i+3],vs[2*i+1]] for i in range(K_)]);disc(x1,y1,1.8);disc(x2,y2,1.8)
    for _ in range(5200):
        x,y=R.uniform(-HALF,HALF),R.uniform(-HALF,HALF)
        if fbm(x,y,.03)>.12 and cl(x,y)>-3: z=cl(x,y);q=R.uniform(.35,.7);m.add(R.choice(('fl1','fl2','fl3','cream')),[(x+q*math.cos(i*1.047),y+q*math.sin(i*1.047),z+.5) for i in range(6)],[tuple(range(6))],[[(0,0)]*6])
    road=[pos[k] for k in pos if max(abs(pos[k][0]),abs(pos[k][1]))<HALF+10];ra=np.array(road)
    m.build(mats,'road');m.p.clear()
    for i,(n,k,o,x,y) in enumerate(PL):
        dict(castle=castle,fort=fort,village=lambda:vil(i%2),town=town,hub=market,camp=camp)[k]();h=cl(x,y)
        q=.98 if k=='castle' else 1.12
        for kk in m.p: m.p[kk][0]=[(a*q+x,b*q+y,c*q+h) for a,b,c in m.p[kk][0]]
        for ob in m.build(mats,'pl'): ob.visible_camera=False
        m.p.clear()
    T=treeset();TR=[]
    for g_ in T:
        for o in g_:o.location=(0,0,-500)
    def ok(x,y,r=5): return cl(x,y)>-3.6 and np.min((ra[:,0]-x)**2+(ra[:,1]-y)**2)>r*r and all(math.hypot(x-p[3],y-p[4])>(27 if p[1]=='castle' else 19) for p in PL)
    for j in range(NT):
        for i in range(NT):
            b=BI[j+2,i+2]
            for q in range(3 if b==3 else 1):
                if b!=3 and R.random()>(.30 if fbm(i*8,j*8,.02)>.05 else .07):continue
                if b==3 and R.random()>.80:continue
                x=(i+R.random())*TU-HALF;y=HALF-(j+R.random())*TU
                if ok(x,y): k=R.choice((0,1,0,1,3,2 if R.random()<.5 else 0)) if b==3 else R.choice((0,1,2,0));TR.append((x,y,cl(x,y),R.uniform(.85,1.35),k))
    for x,y,z,q,k in TR:
        for o in T[k]: w_=inst(o,x,y,z,q,R.random()*6);w_.visible_camera=False
    SM=[]
    for _ in range(1500):
        x,y=R.uniform(-HALF,HALF),R.uniform(-HALF,HALF)
        if ok(x,y,4): SM.append((x,y,cl(x,y),R.uniform(.7,1.2),R.choice((4,5,6,6,7,7,7,7))))
    gn=145;hs=np.array([[cl(-HALF+i*HALF*2/(gn-1),HALF-j*HALF*2/(gn-1)) for i in range(gn)] for j in range(gn)],'f')
    json.dump(dict(half=HALF,gn=gn,h=b64(np.round(hs*128).astype('i2')),trees=[[round(v,2) for v in t] for t in TR+SM],places=[(n,k,o,round(x,1),round(y,1),round(cl(x,y),2)) for n,k,o,x,y in PL],roads=[[round(a,1) for a in pos[a_]+pos[b_]] for a_,b_ in lk if max(abs(v) for v in pos[a_]+pos[b_])<HALF+8]),open('land.json','w'),default=float)
    lightrig(.95,4.6);cam((0,0,400),(0,0.0001,0),50,ortho=HALF*2);s.camera.rotation_euler=(0,0,0);out('/home/claude/rt/ground.exr',2048,2048,36,True,'Standard')
if W0=='troops':
    _e,_r,_l,_s=ell,rod,m.lathe,slab
    ell=lambda k,c,r,n=5,*a,**w:None if max(r)<.09 else _e(k,c,r,5 if max(r)>.22 else 3,*a,**w)
    rod=lambda k,a,b,r0,r1=None,n=4:None if r0<.03 else _r(k,a,b,r0,r1,4)
    def _la(s_,mat,x,y,prof,n=6,rot=0,cap=True,flute=0):
        if not cap and max(z for _,z in prof)-min(z for _,z in prof)<.2 and mat not in('leather','cloth','fur'):return
        if mat=='steel' and max(r for r,_ in prof)>.3: return LT(s_,mat,x,y,prof,7,rot,cap)
        pr=[prof[0],prof[len(prof)//2],prof[-1]] if len(prof)>3 and max(r for r,_ in prof)<.3 else prof if len(prof)<6 else [prof[0]]+prof[1:-1][::2]+[prof[-1]]
        LT(s_,mat,x,y,pr,6 if max(r for r,_ in prof)>.3 else 4,rot,cap)
    M.lathe=_la
    def slab(k,pts,o,th,yaw=0,pitch=0):
        n=len(pts);C,S=math.cos(yaw),math.sin(yaw);cp,sp=math.cos(pitch),math.sin(pitch);T=lambda x,z:(o[0]+x*C+z*sp*S,o[1]+x*S-z*sp*C,o[2]+z*cp);m.add(k,[T(x,z) for x,z in pts],[tuple(range(n))],[[(0,0)]*n])
    def smooth(P,N,G,C):
        from collections import defaultdict
        D=defaultdict(list);K=[tuple(np.round(p*500).astype(int))+(int(g),)+tuple(np.round(c*50).astype(int)) for p,g,c in zip(P,G,C)]
        for i_,k_ in enumerate(K): D[k_].append(i_)
        O=N.copy()
        for q in D.values():
            n=N[q];d_=n@n.T>.25;v=d_.astype(float)@n;O[q]=v/np.maximum(np.linalg.norm(v,axis=1),1e-6)[:,None]
        return O
    o_={}
    LOW=(ell,rod,M.lathe,slab);HI=(_e,_r,LT,_s)
    def fell(k,c,q,n=5,*a,**w):
        if max(q)>=.17: _e(k,c,q,4,2 if len(a) else 2) if False else _e(k,c,q,4,2)
    def frod(k,a,b,r0,r1=None,n=4):
        if r0>=.055: _r(k,a,b,r0,r1,3)
    def flat_(s_,mat,x,y,prof,n=6,rot=0,cap=True,flute=0):
        R_=max(r for r,_ in prof);h_=max(z for _,z in prof)-min(z for _,z in prof)
        if mat=='steel' and R_>.3: return LT(s_,mat,x,y,prof if len(prof)<6 else [prof[0]]+prof[1:-1][::2]+[prof[-1]],6,rot,cap)
        if R_<.13 or (not cap and h_<.3): return
        LT(s_,mat,x,y,[prof[0],prof[len(prof)//2],prof[-1]] if len(prof)>3 else prof,5 if R_>.3 else 3,rot,cap)
    def fslab(k,pts,o,th,yaw=0,pitch=0): LOW[3](k,pts if len(pts)<7 else pts[::2],o,th,yaw,pitch)
    for lod in('hi','lo','far'):
     ell,rod,M.lathe,slab=HI if lod=='hi' else LOW if lod=='lo' else (fell,frod,flat_,fslab)
     for k in('guard','archer','knight'):
         for t in('blue','red'):
             m.p.clear();TAG.clear();KIND[k](t,6 if lod=='hi' else 5);P,C_,G_,NN=[],[],[],[]
             for mk,(v,F,u) in m.p.items():
                 col=np.array(mats[mk].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]) if mk not in('wood',) else np.array(hexc('7a4e2c'));tg=TAG.get(mk,[])
                 for fc in F:
                     for i in range(1,len(fc)-1):
                         q=[fc[0],fc[i],fc[i+1]];a,b,c=[Vector(v[z]) for z in q];n=(b-a).cross(c-a)
                         if n.length<1e-7:continue
                         n.normalize()
                         for z in q: P.append(v[z]);NN.append(tuple(n));C_.append(col);G_.append(tg[z] if z<len(tg) else 0)
             P=np.array(P,'f');NN=smooth(P,np.array(NN),np.array(G_),np.array(C_));print(lod,k,t,len(P)//3);o_[k+'_'+t+{'hi':'_hi','lo':'','far':'_far'}[lod]]=dict(p=b64(np.round(P*4096).astype('i2')),n=b64(np.round(np.array(NN)*127).astype('i1')),c=b64(np.round(np.clip(np.array(C_),0,1)**(1/2.2)*255).astype('u1')),g=b64(np.array(G_,'u1')))
    json.dump(o_,open('troops.json','w'))
