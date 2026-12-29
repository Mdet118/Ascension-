# New plants for the storybook map, painted by Blender: python flora.py OUTDIR [cells]
import bpy,sys,math,random,numpy as np
from mathutils import Vector,Matrix,noise
out=sys.argv[1];want=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else [0,1,2,3,4,5,6,7,18]
FRAME={0:(1.8,.268),1:(1.8,.268),2:(1.8,.268),3:(1.8,.268),4:(.95,.365),5:(.95,.365),6:(.95,.365),7:(.95,.365),18:(1.9,.268),8:(1.8,.268),11:(1.8,.268),12:(1.8,.268),14:(1.8,.268),16:(1.8,.268),17:(1.8,.268),20:(1.8,.268),9:(1.35,.33),10:(1.35,.33),21:(1.35,.33),13:(.95,.365),15:(.95,.365),19:(.95,.365),22:(.95,.365),23:(.95,.365)}
FRAME.update({9:(1.35,.268),10:(1.2,.331),21:(1.35,.331),13:(.95,.331),15:(.95,.331),19:(.95,.331),22:(.95,.331),23:(.95,.331)})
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
def glow(col,k=1.6):
    m=bpy.data.materials.new('g');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=hexc(col);b.inputs['Emission Color'].default_value=hexc(col);b.inputs['Emission Strength'].default_value=k;return m
def cap(c,r,m,wh,dots,squash=1.,lean=(0,0),seed=1):
    P=[(1.0,-.04),(1.0,.03),(.94,.20),(.82,.42),(.62,.62),(.38,.76),(.15,.83),(.001,.845)];n=48;V=[];F=[]
    for a,h in P:
        for i in range(n):q=i/n*math.tau;V.append((c[0]+math.cos(q)*a*r+lean[0]*h*r,c[1]+math.sin(q)*a*r+lean[1]*h*r,c[2]+h*r*squash))
    for j in range(len(P)-1):
        for i in range(n):a=j*n+i;b=j*n+(i+1)%n;F.append((a,b,b+n,a+n))
    o=mesh(V,F,None,m);q=o.modifiers.new('s','SUBSURF');q.render_levels=1;tube([((c[0],c[1],c[2]-.10*r),r*.95),((c[0],c[1],c[2]-.06*r),r*.3)],wh,30)
    R=random.Random(seed)
    if dots:
        for a,h,q in((-1.5,.62,.19),(-.55,.42,.16),(-2.45,.40,.17),(.4,.60,.13),(-1.05,.17,.13),(-2.0,.15,.12),(2.4,.62,.13),(-.1,.16,.11),(3.0,.18,.12)):
            e=math.sqrt(max(0,1-(h/.845)**1.65));ball((c[0]+math.cos(a)*e*r*.99+lean[0]*h*r,c[1]+math.sin(a)*e*r*.99+lean[1]*h*r,c[2]+h*r*squash),q*r,wh,0,1,3,(1,1,.7))
def crystal(p,h,r,m,lean=(0,0),n=6):
    V=[];F=[];x,y,z=p
    for t,q in((0,.78),(.66,1.),(.74,.98)):
        for i in range(n):a=i/n*math.tau+.3;V.append((x+math.cos(a)*r*q+lean[0]*t*h,y+math.sin(a)*r*q+lean[1]*t*h,z+t*h))
    V.append((x+lean[0]*h,y+lean[1]*h,z+h))
    for j in range(2):
        for i in range(n):a=j*n+i;b=j*n+(i+1)%n;F.append((a,b,b+n,a+n))
    for i in range(n):F.append((2*n+i,2*n+(i+1)%n,3*n))
    o=mesh(V,F,None,m,False);q=o.modifiers.new('b','BEVEL');q.width=r*.10;q.segments=2;return o
def ice(col,strength=.35):
    m=mat(col,.12,spec=.9);b=m.node_tree.nodes['Principled BSDF'];b.inputs['Emission Color'].default_value=hexc(col);b.inputs['Emission Strength'].default_value=strength;return m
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
    elif k==8:
        red=mat('#e8331f',.28,spec=.6);wh=mat('#fff6e6',.6);st=mat('#f6e7cd',.75);tube([((0,0,-.02),.20),((0,0,.10),.15),((.02,0,.35),.115),((.04,0,.62),.13)],st,28,.03);tube([((.03,0,.50),.20),((.04,0,.55),.13)],wh,30);cap((.04,0,.60),.50,red,wh,1)
        for x,y,s in((-.40,-.12,.15),(.36,-.20,.12)):tube([((x,y,-.01),s*.42),((x,y,s*1.1),s*.32)],st,18);cap((x,y,s*1.1),s,red,wh,1)
        blades(R,70,.45,.12)
    elif k==9:
        a=ice('#a04de8',.30);b=mat('#efe2ff',.5);w=glow('#e9d4ff',.5)
        for x,y,h,s in((.05,.05,.52,.27),(-.28,-.05,.34,.19),(.32,-.08,.27,.16),(-.02,-.25,.15,.11),(.42,.12,.42,.12)):tube([((x,y,-.01),s*.42),((x,y,h*.4),s*.26),((x+.02,y,h),s*.28)],b,20,.03);cap((x+.02,y,h),s,a,w,1)
        blades(R,60,.42,.10)
    elif k==10:
        a=ice('#19c7d6',.35);b=mat('#e6fff9',.5);w=glow('#bafcff',.6)
        for i in range(15):
            an=R.uniform(0,math.tau);q=math.sqrt(R.random())*.46;x,y=math.cos(an)*q,math.sin(an)*q*.7;s=R.uniform(.07,.125)*(1.25-q);h=R.uniform(.14,.34)*(1.2-q);tube([((x,y,-.01),s*.38),((x,y,h),s*.26)],b,14);cap((x,y,h),s,a,w,0,.92,(0,0),i)
    elif k in(11,14,17,20):
        S_={11:(['#07504c','#0d7a6e','#17a08a','#3fcfb0'],'#5d4334'),14:(['#a3260a','#e04a10','#ff7a1a','#ffb02e'],'#38302f'),17:(['#8d7a12','#c2a51c','#e8cb32','#f8e566'],'#8f6236'),20:(['#c2417f','#e76fa6','#f79cc3','#ffd0e2'],'#6e4334')}[k]
        B={11:[((0,0,.86),.28),((-.22,-.05,.78),.22),((.22,-.05,.78),.22),((0,-.05,1.02),.21)],14:[((-.28,-.04,.84),.19),((.0,-.02,1.02),.22),((.30,-.02,.86),.19),((.04,-.18,.74),.18),((-.10,.10,.80),.18)],17:[((0,0,.86),.24),((-.28,-.02,.82),.21),((.28,-.02,.82),.21),((-.12,-.14,.90),.20),((.14,-.12,.92),.20)],20:[((0,0,.86),.30),((-.27,-.05,.76),.23),((.27,-.05,.78),.23),((.02,-.20,.70),.20),((-.08,0,1.05),.22),((.14,.02,1.0),.21)]}[k]
        tree(k,B,S_[0],.56 if k!=20 else .46,2900,.10 if k!=17 else .085,.085,.05 if k==14 else 0,S_[1])
        if k==11:
            g=mat('#0f8a78',.6);lg=glow('#9ffcff',2.2)
            for i in range(46):
                a=R.uniform(0,math.tau);q=R.uniform(.26,.42);x,y=math.cos(a)*q,math.sin(a)*q*.7;z=R.uniform(.62,.76);L=R.uniform(.14,.36);tube([((x,y,z),.012),((x*1.04,y*1.04,z-L*.6),.011),((x*1.05,y*1.05,z-L),.003)],g,6)
                if i%4==0:ball((x*1.05,y*1.05,z-L),.022,lg,0,1,2)
        if k==14:
            lv=glow('#ff9a1f',2.5)
            for x,z,s in((-.05,.18,.030),(.03,.34,.026),(-.01,.05,.034),(.06,.12,.022)):ball((x,-.088,z),s,lv,0,1,2,(.6,.5,1.8))
        if k==20:
            for i in range(34):a=R.uniform(0,math.tau);q=.15+math.sqrt(R.random())*.42;ball((math.cos(a)*q,math.sin(a)*q*.8,.008),.018,mat('#ffb9d4',.7),0,1,2,(1,.7,.3))
    elif k==12:
        sn=mat('#f4f9ff',.55,spec=.4);tube([((0,0,-.02),.11),((0,0,.3),.08)],mat(BARK,.85),18,.06);V=[];F=[];C=[];cs=[np.array(hexc(c)) for c in('#1f5a4e','#2f7f68','#5aa98c')];ball((0,0,.52),.25,mat('#1f5a4e',.9),.05,2,3,(1,1,1.5));T=6
        for t in range(T):
            z=.20+t*.178;r=.47*(1-t/T)**.85+.05;n=int(110*r/.47)+16
            for i in range(n*2):
                a=i/n*math.tau+R.uniform(-.05,.05);q=r*R.uniform(.92,1.12);d=Vector((math.cos(a),math.sin(a),0));p=d*q*.50+Vector((0,0,z+.06));y=(d-Vector((0,0,.62+R.gauss(0,.12)))).normalized();x=Vector((-d.y,d.x,0));zz=x.cross(y);s=q*.72;b=len(V);c=cs[R.randrange(3)]
                for v in LV:V.append(p+x*v[0]*s*.55+y*v[1]*s+zz*v[2]*s);C.append(c)
                F+=[tuple(b+i for i in f) for f in LF]
            # a thick cushion of snow on every storey, with a wavy edge
            n=40;SV=[];SF=[]
            for u,h in((1.0,.02),(1.02,.055),(.86,.12),(.56,.20),(.20,.27),(.001,.28)):
                for i in range(n):a=i/n*math.tau;w=1+.09*math.sin(a*5+t*2)*(u>.8)+.05*math.sin(a*9+t);SV.append((math.cos(a)*r*.86*u*w,math.sin(a)*r*.86*u*w,z+(h-.035*math.sin(a*5+t*2)*(u>.8))*(.55+.45*r/.47)))
            for j in range(5):
                for i in range(n):a=j*n+i;b=j*n+(i+1)%n;SF.append((a,b,b+n,a+n))
            mesh(SV,SF,None,sn)
        C=np.array(C);C[:,3]=1;mesh(V,F,C,mat('',.6,attr=True,spec=.25,sub=.1));ball((0,0,-.02),.30,sn,.12,2,4,(1.1,1,.22))
    elif k==13:
        a=ice('#8fd4ff',.25);b=ice('#c9efff',.25);ball((0,0,-.02),.36,mat('#f4f9ff',.6),.14,2,5,(1.05,.85,.36))
        for x,y,h,r_,l,m in((.0,.04,.46,.075,(.02,0),b),(-.17,.0,.33,.06,(-.35,-.05),a),(.18,.02,.34,.06,(.35,0),a),(-.07,-.14,.24,.05,(-.18,-.3),b),(.12,-.15,.21,.045,(.28,-.35),a),(-.28,-.06,.18,.04,(-.55,-.1),b),(.29,-.06,.17,.04,(.6,-.1),b)):crystal((x,y,.05),h,r_,m,l)
    elif k==15:
        ro=mat('#3a3236',.8);lv=glow('#ff7a12',2.6)
        for x,y,s,q in((0,.03,.24,1),(-.25,-.04,.15,2),(.25,-.06,.14,3)):
            o=ball((x,y,s*.5),s,ro,.42,1.8,5,(1.05,1,.95));o.rotation_euler=(0,0,q);i=ball((x,y,s*.5),s*.965,lv,.12,1.8,5,(1.05,1,.95));i.rotation_euler=(0,0,q)
        for x,y in((-.10,-.27),(.12,-.29),(.36,-.18)):ball((x,y,.02),.035,lv,.2,3,3,(1.4,1,.5))
    elif k==16:
        g=mat('#4ea33a',.6,spec=.35);sp=mat('#fff3c9',.6);pk=mat('#ff86ad',.55);y0=mat('#ffd23c',.5)
        def arm(P,r):
            V=[];F=[];n=60;P=[Vector(p) for p in P];X=None
            for j,p in enumerate(P):
                t=(P[min(j+1,len(P)-1)]-P[max(j-1,0)]).normalized();X=Vector((0,-1,0)) if X is None else (X-t*X.dot(t)).normalized();Y=t.cross(X);rr=r*(1 if 0<j<len(P)-1 else .55)
                for i in range(n):a=i/n*math.tau;q=rr*(1+.10*abs(math.cos(a*5.5))-.05);V.append(p+(X*math.cos(a)+Y*math.sin(a))*q)
            for j in range(len(P)-1):
                for i in range(n):a=j*n+i;b=j*n+(i+1)%n;F.append((a,b,b+n,a+n))
            F.append(tuple(range((len(P)-1)*n,len(P)*n)));o=mesh(V,F,None,g);q=o.modifiers.new('s','SUBSURF');q.render_levels=1
        def bloom(c,s):
            for p in range(6):a=p/6*math.tau;ball((c[0]+math.cos(a)*s,c[1]+math.sin(a)*s*.8-.01,c[2]+.01),s*.72,pk,0,1,3,(1,1,.6))
            ball((c[0],c[1]-.01,c[2]+s*.4),s*.5,y0,0,1,3)
        arm([(0,0,-.02),(0,0,.04),(0,0,.25),(0,0,.5),(0,0,.72),(0,0,.80),(0,0,.84)],.20);arm([(-.12,0,.36),(-.28,-.01,.36),(-.37,-.01,.42),(-.39,-.01,.52),(-.39,-.01,.62),(-.39,-.01,.655)],.085);arm([(.12,0,.44),(.27,-.01,.44),(.35,-.01,.50),(.37,-.01,.60),(.37,-.01,.71),(.37,-.01,.745)],.08);bloom((0,0,.86),.065);bloom((-.39,0,.67),.036);bloom((.37,0,.76),.036)
        for i in range(70):a=R.uniform(0,math.tau);z=R.uniform(.05,.76);ball((math.cos(a)*.205,math.sin(a)*.205,z),.0085,sp,0,1,1)
        ball((0,0,-.03),.28,mat('#e6c077',.9),.15,2,4,(1.2,1,.22))
    elif k==19:
        pk=mat('#ff9db0',.4,spec=.6);wh=mat('#fff1e8',.4,spec=.6)
        for i in range(12):
            a0=i/12*math.tau;V=[];F=[]
            for u in range(9):
                for w in range(5):
                    a=a0+w/4*math.tau/12+u*.14;q=.20*math.sin(math.pi*.5*(u/8))*(1+.05*math.sin(w/4*math.pi));V.append((-.10+math.cos(a)*q,-.02+math.sin(a)*q*.92,.02+.20*math.cos(math.pi*.5*(u/8))*(1+.05*math.sin(w/4*math.pi))))
            for u in range(8):
                for w in range(4):a=u*5+w;F.append((a,a+1,a+6,a+5))
            mesh(V,F,None,(pk,wh)[i%2])
        co=mat('#ff7f93',.6);tp=mat('#ffd6d0',.6)
        for i in range(9):x=.14+R.uniform(-.06,.22);y=R.uniform(-.10,.10);h=R.uniform(.14,.30);l=R.uniform(-.05,.07);tube([((x,y,-.01),.028),((x+l*.5,y,h*.6),.022),((x+l,y,h),.02)],co,12);ball((x+l,y,h),.027,tp,0,1,3)
        ye=mat('#ffc93c',.55);V=[(-.30,-.20,.035)];F=[]
        for i in range(10):a=i/10*math.tau-.3;q=.115 if i%2==0 else .055;V.append((-.30+math.cos(a)*q,-.20+math.sin(a)*q,.008))
        for i in range(10):F.append((0,1+i,1+(i+1)%10))
        mesh(V,F,None,ye);ball((0,0,-.02),.38,mat('#f2d79c',.9),.1,2,4,(1.05,.8,.10))
    elif k==21:
        st=mat('#aaa69c',.85);ms=mat('#7fae3c',.95);lg=glow('#8ff4ff',2.4)
        V=[(-.17,-.11,0),(.19,-.11,0),(.19,.11,0),(-.17,.11,0),(-.12,-.07,.92),(.15,-.07,.86),(.15,.08,.86),(-.12,.08,.92)];o=mesh(V,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)],None,st,False);q=o.modifiers.new('b','BEVEL');q.width=.045;q.segments=3
        def line(a,b):
            f=lambda p:Vector((p[0],-.110+.044*p[1]-.008,p[1]));a,b=f(a),f(b)
            for i in range(9):ball(tuple(a.lerp(b,i/8)),.017,lg,0,1,2)
        line((-.05,.70),(.06,.62));line((.06,.62),(-.05,.54));L=[(.01,.46),(.07,.38),(.01,.30),(-.05,.38)]
        for i in range(4):line(L[i],L[(i+1)%4])
        line((.01,.22),(.01,.14))
        for x,y,s,q in((-.33,-.06,.12,2),(.33,-.10,.14,3),(.22,-.22,.09,4)):o=ball((x,y,s*.5),s,st,.3,1.9,4,(1.05,1,.9));o.rotation_euler=(0,0,q)
        ball((.02,0,.87),.13,ms,.4,4,4,(1.1,.75,.3));ball((.32,-.08,.17),.08,ms,.4,4,4,(1.2,1,.35));blades(R,90,.45,.13)
    elif k==22:
        blades(R,120,.36,.22);gm=mat('#6d9a35',.7);br=mat('#8a4a22',.75);lg=glow('#c8ffef',2.2)
        for i in range(15):a=R.uniform(0,math.tau);q=math.sqrt(R.random())*.32;x,y=math.cos(a)*q,math.sin(a)*q*.7;h=R.uniform(.26,.44);l=R.uniform(-.04,.04);tube([((x,y,0),.008),((x+l*.5,y,h*.6),.007),((x+l,y,h),.005)],gm,6);tube([((x+l,y,h-.075),.008),((x+l,y,h-.065),.021),((x+l,y,h-.012),.021),((x+l,y,h),.008)],br,12)
        for i in range(5):ball((R.uniform(-.30,.30),-.1,R.uniform(.18,.46)),.012,lg,0,1,2)
    elif k==23:
        a=ice('#b48cff',.40);b=ice('#8feaff',.40);c=ice('#ffb3e6',.35);o=ball((0,0,.03),.33,mat('#a9a49b',.85),.28,2,5,(1.1,.85,.42));ball((-.18,-.16,.12),.09,mat('#7fae3c',.95),.4,4,4,(1.3,.8,.3))
        for x,y,h,r_,l,m in((.0,.04,.52,.085,(.02,0),a),(-.17,.02,.36,.062,(-.35,-.05),b),(.18,.02,.38,.062,(.34,0),b),(-.04,-.15,.26,.05,(-.08,-.25),b),(.13,-.13,.22,.045,(.25,-.3),c),(-.28,-.04,.20,.042,(-.6,-.1),c),(.30,-.04,.19,.042,(.6,-.1),a)):crystal((x,y,.09),h,r_,m,l)
    w,g=FRAME[k];cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=w;o=bpy.data.objects.new('c',cam);S.collection.objects.link(o);e=math.radians(40);d=Vector((0,-math.cos(e),math.sin(e)));up=Vector((0,math.sin(e),math.cos(e)));o.location=d*6+up*(.5-g)*w;o.rotation_euler=(math.pi/2-e,0,0);S.camera=o;S.render.filepath=f'{out}/{k}.png';bpy.ops.render.render(write_still=True)
def blades(R,n,rad,h):
    V=[];F=[];C=[];cs=[np.array(hexc(c)) for c in('#4b8f22','#7fbe35','#b9e04e')]
    for _ in range(n):
        a=R.uniform(0,math.tau);q=math.sqrt(R.random())*rad;x,y=math.cos(a)*q,math.sin(a)*q*.8;k=h*(1.15-.6*(q/rad))*R.uniform(.6,1.2);b=len(V);an=R.uniform(-.9,.9);w=.0105;lx=(x/rad*.45+R.gauss(0,.25))*k;ly=(y/rad*.45+R.gauss(0,.2))*k;dx,dy=math.cos(an)*w,math.sin(an)*w;t=R.random()
        V+=[(x-dx,y-dy,0),(x+dx,y+dy,0),(x-dx*.8+lx*.35,y-dy*.8+ly*.35,k*.55),(x+dx*.8+lx*.35,y+dy*.8+ly*.35,k*.55),(x+lx,y+ly,k)];F+=[(b,b+1,b+3,b+2),(b+2,b+3,b+4)];C+=[cs[0]]*2+[cs[1]]*2+[cs[1]*(1-t)+cs[2]*t]
    C=np.array(C);C[:,3]=1;mesh(V,F,C,mat('',.6,attr=True,spec=.2,sub=.35),False)
for k in want:cell(k);print('cell',k,flush=True)
