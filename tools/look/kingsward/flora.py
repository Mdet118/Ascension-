# New plants for the storybook map, painted by Blender: python flora.py OUTDIR [cells]
import bpy,sys,math,random,numpy as np
from mathutils import Vector,Matrix,noise
out=sys.argv[1];want=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else [0,1,2,3,4,5,6,7,18]
FRAME={0:(1.8,.268),1:(1.8,.268),2:(1.8,.268),3:(1.8,.268),4:(.95,.365),5:(.95,.365),6:(.95,.365),7:(.95,.365),18:(1.9,.268)}
S=bpy.context.scene
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True);global S;S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=72;S.cycles.use_denoising=False;S.cycles.device='CPU';S.render.film_transparent=True;S.view_settings.view_transform='Standard';S.render.resolution_x=S.render.resolution_y=512;S.cycles.max_bounces=5;S.cycles.transparent_max_bounces=4
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(.62,.76,1,1);b.inputs[1].default_value=.62
    L=bpy.data.lights.new('s','SUN');L.energy=4.3;L.color=(1,.88,.66);L.angle=.12;o=bpy.data.objects.new('s',L);S.collection.objects.link(o);o.rotation_euler=Vector((-.62,-.42,.80)).to_track_quat('Z','Y').to_euler()
def hexc(h):
    return tuple((lambda v:v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in(1,3,5))+(1,)
def mat(col,rough=.7,var=None,attr=False,spec=.25,sub=0):
    m=bpy.data.materials.new('m');m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=rough;b.inputs['Specular IOR Level'].default_value=spec
    if attr:
        a=n.nodes.new('ShaderNodeVertexColor');a.layer_name='c';n.links.new(a.outputs[0],b.inputs['Base Color'])
        if sub:
            t=n.nodes.new('ShaderNodeBsdfTranslucent');n.links.new(a.outputs[0],t.inputs[0]);x=n.nodes.new('ShaderNodeMixShader');x.inputs[0].default_value=sub;n.links.new(b.outputs[0],x.inputs[1]);n.links.new(t.outputs[0],x.inputs[2]);n.links.new(x.outputs[0],n.nodes['Material Output'].inputs[0])
    else:b.inputs['Base Color'].default_value=hexc(col)
    return m
def mesh(V,F,C=None,m=None,smooth=True):
    me=bpy.data.meshes.new('x');me.from_pydata([tuple(v) for v in V],[],F)
    if C is not None:
        a=me.color_attributes.new('c','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.asarray(C,np.float32).ravel())
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(F))
    o=bpy.data.objects.new('x',me);S.collection.objects.link(o);o.data.materials.append(m);return o
def ball(c,r,m,amp=.0,f=3,sub=4,scale=(1,1,1)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1);o=bpy.context.object
    for v in o.data.vertices:
        d=v.co.normalized();q=1+amp*noise.noise(d*f+Vector(c)*9);v.co=Vector((d.x*r*q*scale[0],d.y*r*q*scale[1],d.z*r*q*scale[2]))
    o.location=c;o.data.materials.append(m);o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));return o
def tube(path,m,n=18,ridge=0):
    V=[];F=[]
    for j,(p,r) in enumerate(path):
        for i in range(n):
            a=i/n*math.tau;q=r*(1+ridge*math.sin(a*5+j*.35)+ridge*.5*math.sin(a*9-j*.2));V.append((p[0]+math.cos(a)*q,p[1]+math.sin(a)*q,p[2]))
    for j in range(len(path)-1):
        for i in range(n):a=j*n+i;b=j*n+(i+1)%n;F.append((a,b,b+n,a+n))
    return mesh(V,F,None,m)
# a leaf: a pointed oval with a fold along the middle
LV=[(0,0,0),(.30,.28,.05),(.36,.58,.03),(.18,.86,-.05),(0,1,-.12),(-.18,.86,-.05),(-.36,.58,.03),(-.30,.28,.05),(0,.5,-.04)];LF=[(0,1,8),(1,2,8),(2,3,8),(3,4,8),(4,5,8),(5,6,8),(6,7,8),(7,0,8)]
def leaves(balls,n,size,cols,seed):
    R=random.Random(seed);V=[];F=[];C=[];tot=sum(b[1]**2 for b in balls);lo=min(b[0][2]-b[1] for b in balls);hi=max(b[0][2]+b[1] for b in balls);cols=[np.array(hexc(c)) for c in cols]
    for (c,r) in balls:
        c=Vector(c)
        for _ in range(int(n*r*r/tot)):
            z=R.uniform(-.85,1);a=R.uniform(0,math.tau);s=math.sqrt(1-z*z);d=Vector((s*math.cos(a),s*math.sin(a),z));p=c+d*r*R.uniform(.90,1.06)
            if any((p-Vector(k)).length<q*.86 for k,q in balls if (Vector(k)-c).length>1e-6):continue
            down=(Vector((0,0,-1))-d*(-d.z)+Vector((R.gauss(0,.45),R.gauss(0,.45),R.gauss(0,.45))));y=(down+d*.42).normalized();x=y.cross(d).normalized();zz=x.cross(y);k=size*R.uniform(.72,1.25);b=len(V)
            h=(p.z-lo)/(hi-lo);t=min(.999,max(0,h*.75+.12+R.gauss(0,.17)))*(len(cols)-1);i=int(t);col=cols[i]*(1-t+i)+cols[i+1]*(t-i)
            for q in LV:V.append(p+(x*q[0]+y*(q[1]-.4)+zz*q[2])*k);C.append(col*(1 if q!=LV[8] else 1.18))
            F+=[tuple(b+i for i in f) for f in LF]
    C=np.array(C);C[:,3]=1;return mesh(V,F,C,mat('',.55,attr=True,spec=.3,sub=.28))
BARK='#7a4526'
def tree(seed,balls,cols,h0,n=2600,size=.115,trunk=.105,lean=0,bark=BARK):
    R=random.Random(seed);m=mat(bark,.85);P=[];top=h0+.16
    for j in range(17):
        t=j/16;r=trunk*(.92-.36*t)+trunk*.62*math.exp(-t*7);P.append(((lean*t*t,0,t*top-.02),r))
    tube(P,m,26,.07)
    for a in range(5):
        an=a*1.257+R.uniform(-.2,.2);ball((math.cos(an)*trunk*1.35,math.sin(an)*trunk*1.35,-.012),trunk*.40,m,.1,3,3,(1.2,1.2,.62))
    core=mat(cols[0],.9)
    for c,r in balls:ball(c,r*.90,core,.05,2,3)
    leaves(balls,n,size,cols,seed)
G=['#2f7a1c','#4b9c22','#6cba2a','#93d035','#b8e04a'];O=['#a8480f','#cf6512','#ee8a1c','#fbab30','#ffc84e']
def cell(k):
    clear();R=random.Random(k*7+1)
    if k==0:tree(1,[((0,0,.84),.33),((-.27,-.06,.70),.25),((.28,-.04,.70),.25),((.05,-.24,.66),.25),((-.05,.2,.76),.27),((-.20,-.04,1.0),.25),((.20,0,1.02),.24),((.0,-.02,1.13),.21)],G,.42,3300,.118)
    elif k==1:tree(2,[((0,0,.74),.32),((-.19,-.12,.66),.23),((.21,-.10,.68),.23),((-.10,.10,.90),.24),((.12,-.03,.95),.23),((.0,-.04,1.04),.18)],G,.36,2500,.112,.095)
    elif k==2:tree(3,[((.05,0,.80),.31),((-.23,-.08,.66),.24),((.29,-.02,.78),.22),((.05,-.22,.64),.22),((-.04,.1,.96),.23),((.14,-.02,1.05),.19)],O,.38,2900,.114,.10,.04)
    elif k==3:
        m=mat(BARK,.85);tube([((0,0,-.02),.13),((0,0,.10),.085),((0,0,.4),.07)],m,20,.06);V=[];F=[];C=[];cs=[np.array(hexc(c)) for c in('#17512f','#2a7a3c','#4aa148','#86cc5c')]
        ball((0,0,.55),.27,mat('#17512f',.9),.05,2,3,(1,1,1.5));T=7
        for t in range(T):
            z=.22+t*.158;r=.46*(1-t/T)**.85+.05;n=int(120*r/.46)+16
            for lay in range(3):
                for i in range(n):
                    a=(i+R.random())/n*math.tau;q=r*(1-.23*lay)*R.uniform(.88,1.08);d=Vector((math.cos(a),math.sin(a),0));p=d*q*.50+Vector((0,0,z+.10+.05*lay));y=(d-Vector((0,0,.55+R.gauss(0,.12)))).normalized();x=Vector((-d.y,d.x,0))+Vector((0,0,R.gauss(0,.25)));zz=x.cross(y);s=q*.72;b=len(V);u=min(.999,max(0,.18+t/T*.5+.16*lay*.5+R.gauss(0,.12)))*3;w=int(u);c=cs[w]*(1-u+w)+cs[w+1]*(u-w)
                    for v in LV:V.append(p+x*v[0]*s*.55+y*v[1]*s+zz*v[2]*s);C.append(c*(.75+.45*v[1]))
                    F+=[tuple(b+i for i in f) for f in LF]
        C=np.array(C);C[:,3]=1;mesh(V,F,C,mat('',.6,attr=True,spec=.25,sub=.15))
    elif k==4:
        red=mat('#e8331f',.28,spec=.6);wh=mat('#fff6e6',.6);st=mat('#f6e7cd',.75)
        for x,y,s,l in((-.02,0,1,.03),(.21,-.09,.62,.05),(-.20,-.10,.52,-.05)):
            tube([((x,y,-.01),.055*s*1.35),((x+l*.3,y,.08*s),.045*s*1.2),((x+l,y,.24*s),.04*s*1.2)],st,20,.02);P=[(1.0,-.02),(.99,.03),(.93,.20),(.80,.42),(.60,.62),(.36,.76),(.14,.83),(.001,.845)];n=40;V=[];F=[];c=(x+l,y,.22*s);r=.155*s
            for a,h in P:
                for i in range(n):q=i/n*math.tau;V.append((c[0]+math.cos(q)*a*r,c[1]+math.sin(q)*a*r,c[2]+h*r))
            for j in range(len(P)-1):
                for i in range(n):a=j*n+i;b=j*n+(i+1)%n;F.append((a,b,b+n,a+n))
            o=mesh(V,F,None,red);mo=o.modifiers.new('s','SUBSURF');mo.render_levels=1;tube([((c[0],c[1],c[2]-.012*s),r*.96),((c[0],c[1],c[2]-.002),r*.3)],wh,30)
            for a,h,q in((-1.5,.62,.21),(-.5,.42,.17),(-2.5,.40,.18),(.5,.56,.15),(-1.05,.18,.14),(-2.0,.16,.13),(2.4,.6,.15),(1.4,.3,.2),(-.1,.16,.12),(3.0,.18,.13)):
                e=math.sqrt(max(0,1-(h/.845)**1.65));ball((c[0]+math.cos(a)*e*r*.99,c[1]+math.sin(a)*e*r*.99,c[2]+h*r),q*r,wh,0,1,3,(1,1,.75))
        blades(R,40,.26,.10)
    elif k==5:
        for x,y,s,q in((-.04,.03,.20,1),(.17,-.06,.12,2),(-.20,-.08,.10,3)):
            o=ball((x,y,s*.45),s,mat('#a9a49b',.85),.30,1.9,5,(1.1,1,.80));o.rotation_euler=(0,0,q)
        ball((-.06,.05,.24),.10,mat('#7fae3c',.95),.5,4,4,(1.3,1.1,.3));blades(R,60,.33,.10)
    elif k==6:
        cols=['#ff8fb4','#ff8fb4','#ffb3cd','#ffd64f','#fff2f6','#c79bff'];y0=mat('#ffd23c',.5);gm=mat('#4f9a2b',.7);blades(R,110,.34,.10)
        for i in range(17):
            a=R.uniform(0,math.tau);q=math.sqrt(R.random())*.36;x,y=math.cos(a)*q,math.sin(a)*q*.8;h=R.uniform(.09,.17);tube([((x,y,0),.006),((x,y,h),.005)],gm,6);m=mat(R.choice(cols),.6);s=R.uniform(.030,.040);t=Vector((R.gauss(0,.25),-.55+R.gauss(0,.2),.9)).normalized();X=t.orthogonal().normalized();Y=t.cross(X)
            for p in range(5):
                an=p/5*math.tau;d=X*math.cos(an)+Y*math.sin(an);o=ball(tuple(Vector((x,y,h))+d*s*.92),s*.78,m,0,1,2,(1,1,.42));o.rotation_euler=t.to_track_quat('Z','Y').to_euler()
            ball((x+t.x*.012,y+t.y*.012,h+t.z*.012),s*.50,y0,0,1,2)
    elif k==7:blades(R,230,.30,.17)
    elif k==18:
        m=mat('#a8703a',.8)
        for j in range(11):
            t=j/10;tube([((.24*t*t,0,t*.80),.075-.022*t+.012),((.24*(t+.1)**2,0,(t+.1)*.80),.066-.022*t)],m,16)
        V=[];F=[];C=[];cs=[np.array(hexc(c)) for c in('#3b9a35','#62c043','#a6e05a')]
        for i in range(19):
            a=i/19*math.tau*1.0+R.uniform(-.12,.12);L=R.uniform(.48,.60);up=.34 if i%2 else .12
            for s in range(20):
                u=s/20;p=Vector((.24+math.cos(a)*L*u,math.sin(a)*L*u,.86+up*u-(.62+up*.3)*u*u));w=.12*math.sin(math.pi*min(1,u*.86+.14))**.8
                for sd in(-1,1):
                    d=Vector((math.cos(a)*.75-math.sin(a)*sd*.8,math.sin(a)*.75+math.cos(a)*sd*.8,-.45)).normalized();b=len(V);x=Vector((math.cos(a),math.sin(a),0))*.022;c=cs[0]*(1-u)+cs[1]*u if up<.2 else cs[1]*(1-u)+cs[2]*u
                    V+= [p-x,p+x,p+d*w*1.25];C+=[c*.8,c*.8,c*1.15];F.append((b,b+1,b+2))
        C=np.array(C);C[:,3]=1;mesh(V,F,C,mat('',.5,attr=True,spec=.4,sub=.25),False)
        for a in(0,2.1,4.2):ball((.24+.06*math.cos(a),.06*math.sin(a),.82),.052,mat('#6b3f1f',.6),0,1,3)
    w,g=FRAME[k];cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=w;o=bpy.data.objects.new('c',cam);S.collection.objects.link(o);e=math.radians(40);d=Vector((0,-math.cos(e),math.sin(e)));up=Vector((0,math.sin(e),math.cos(e)));o.location=d*6+up*(.5-g)*w;o.rotation_euler=(math.pi/2-e,0,0);S.camera=o;S.render.filepath=f'{out}/{k}.png';bpy.ops.render.render(write_still=True)
def blades(R,n,rad,h):
    V=[];F=[];C=[];cs=[np.array(hexc(c)) for c in('#4b8f22','#7fbe35','#b9e04e')]
    for _ in range(n):
        a=R.uniform(0,math.tau);q=math.sqrt(R.random())*rad;x,y=math.cos(a)*q,math.sin(a)*q*.8;k=h*(1.15-.6*(q/rad))*R.uniform(.6,1.2);b=len(V);an=R.uniform(-.9,.9);w=.0105;lx=(x/rad*.45+R.gauss(0,.25))*k;ly=(y/rad*.45+R.gauss(0,.2))*k;dx,dy=math.cos(an)*w,math.sin(an)*w;t=R.random()
        V+=[(x-dx,y-dy,0),(x+dx,y+dy,0),(x-dx*.8+lx*.35,y-dy*.8+ly*.35,k*.55),(x+dx*.8+lx*.35,y+dy*.8+ly*.35,k*.55),(x+lx,y+ly,k)];F+=[(b,b+1,b+3,b+2),(b+2,b+3,b+4)];C+=[cs[0]]*2+[cs[1]]*2+[cs[1]*(1-t)+cs[2]*t]
    C=np.array(C);C[:,3]=1;mesh(V,F,C,mat('',.6,attr=True,spec=.2,sub=.35),False)
for k in want:cell(k);print('cell',k,flush=True)
