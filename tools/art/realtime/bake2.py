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
PR=[('castle',castle),('fort',fort),('village0',lambda:vil(0)),('village1',lambda:vil(1)),('town',town),('market',market),('camp',camp)]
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
    bpy.ops.mesh.primitive_plane_add(size=1400,location=(270,0,-.02));bpy.context.object.data.materials.append(flat('gr',hexc('7da23c')))
    im=bpy.data.images.new('atlas',2048,2048,float_buffer=True)
    for a in o.data.materials: t=a.node_tree;n=t.nodes.new('ShaderNodeTexImage');n.image=im;t.nodes.active=n;[setattr(z,'select',False) for z in t.nodes];n.select=True
    lightrig();bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;s.cycles.samples=72;s.cycles.max_bounces=4;s.render.bake.margin=6;bpy.ops.object.bake(type='COMBINED')
    px=np.zeros(2048*2048*4,'f');im.pixels.foreach_get(px);np.save('atlas.npy',px.reshape(2048,2048,4)[::-1])
    L,V,co=tris(o);uv=np.zeros(len(o.data.loops)*2,'f');o.data.uv_layers['bake'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)[L];P=co[V];out_={}
    for i,(n,_) in enumerate(PR):
        c=P.reshape(-1,3,3).mean(1)[:,0];sel=np.repeat((c>i*90-45)&(c<i*90+45),3);p=P[sel]-[i*90,0,0];u=uv[sel];key=np.round(np.concatenate([p*100,u*8192],1)).astype('i');_,idx,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();print(n,len(p)//3,'triangles',len(idx),'points')
        out_[n]=dict(p=b64(np.round(p[idx]*256).astype('i2')),u=b64(np.round(np.clip(u[idx],0,1)*65535).astype('u2')),i=b64(inv.astype('u2') if len(idx)<65535 else inv.astype('u4')),big=int(len(idx)>=65535))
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
     for k in('guard','archer','knight','folk1','folk2'):
         for t in(('blue','red') if k[0]!='f' else ('blue',)):
             m.p.clear();TAG.clear();KIND[k](t,6 if lod=='hi' else 5);P,C_,G_,NN=[],[],[],[]
             for mk,(v,F,u) in m.p.items():
                 col=np.array(mats[mk].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]) if mk not in('wood',) else np.array(hexc('7a4e2c'));tg=TAG.get(mk,[])
                 for fc in F:
                     for i in range(1,len(fc)-1):
                         q=[fc[0],fc[i],fc[i+1]];a,b,c=[Vector(v[z]) for z in q];n=(b-a).cross(c-a)
                         if n.length<1e-7:continue
                         n.normalize()
                         for z in q: P.append(v[z]);NN.append(tuple(n));C_.append(col);G_.append((tg[z] if z<len(tg) else 0)+(16 if mk in('blue','red') else 0))
             P=np.array(P,'f');NN=smooth(P,np.array(NN),np.array(G_),np.array(C_));print(lod,k,t,len(P)//3);o_[k+'_'+t+{'hi':'_hi','lo':'','far':'_far'}[lod]]=dict(p=b64(np.round(P*4096).astype('i2')),n=b64(np.round(np.array(NN)*127).astype('i1')),c=b64(np.round(np.clip(np.array(C_),0,1)**(1/2.2)*255).astype('u1')),g=b64(np.array(G_,'u1')))
    json.dump(o_,open('troops.json','w'))
