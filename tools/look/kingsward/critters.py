# New animals, walking trees and clouds for the storybook map: python critters.py OUTDIR [cells]
import bpy,sys,math,random,numpy as np
from mathutils import Vector,Matrix,noise
out=sys.argv[1];want=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else list(range(24))
FRAME={0:(1.8,.268),1:(1.8,.268),2:(1.8,.268),3:(1.8,.268),4:(.95,.365),5:(.95,.365),6:(.95,.365),7:(.95,.365),18:(1.9,.268),8:(1.8,.268),11:(1.8,.268),12:(1.8,.268),14:(1.8,.268),16:(1.8,.268),17:(1.8,.268),20:(1.8,.268),9:(1.35,.33),10:(1.35,.33),21:(1.35,.33),13:(.95,.365),15:(.95,.365),19:(.95,.365),22:(.95,.365),23:(.95,.365)}
FRAME.update({9:(1.35,.268),10:(1.2,.331),21:(1.35,.331),13:(.95,.331),15:(.95,.331),19:(.95,.331),22:(.95,.331),23:(.95,.331)})
S=bpy.context.scene
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True);global S;S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=72;S.cycles.use_denoising=False;S.cycles.device='CPU';S.render.film_transparent=True;S.view_settings.view_transform='Standard';S.render.resolution_x=S.render.resolution_y=384;S.cycles.max_bounces=5;S.cycles.transparent_max_bounces=4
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

def blob(parts,m,voxel=.011,smooth=9):
    # balls melted into one soft body. parts: (centre, radius, (sx,sy,sz), turn round y)
    bpy.ops.object.select_all(action='DESELECT');L=[]
    for p in parts:
        c,r=p[0],p[1];sc=p[2] if len(p)>2 else (1,1,1);bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=16,radius=r,location=c);o=bpy.context.object;o.scale=sc
        if len(p)>3:o.rotation_euler=(0,p[3],0)
        L.append(o)
    for o in L:o.select_set(True)
    bpy.context.view_layer.objects.active=L[0]
    if len(L)>1:bpy.ops.object.join()
    o=bpy.context.object;bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
    q=o.modifiers.new('r','REMESH');q.mode='VOXEL';q.voxel_size=voxel;q=o.modifiers.new('s','SMOOTH');q.iterations=smooth;q.factor=.6;bpy.ops.object.modifier_apply(modifier='r');bpy.ops.object.modifier_apply(modifier='s');o.data.materials.clear();o.data.materials.append(m);o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));return o
def eye(x,y,z,r,white=False,look=.25):
    bk=mat('#1d120c',.12,spec=.9);w=mat('#ffffff',.25);d=.0
    if white:ball((x,y,z),r*1.55,w,0,1,3);ball((x+r*look,y-r*1.05,z),r*.85,bk,0,1,3);ball((x+r*look+r*.28,y-r*1.78,z+r*.34),r*.24,glow('#ffffff',1.2),0,1,2)
    else:ball((x,y,z),r,bk,0,1,3,(1,.7,1.12));ball((x+r*.3,y-r*.62,z+r*.42),r*.30,glow('#ffffff',1.2),0,1,2)
def cone_(a,b,r0,r1,m,n=14):
    a,b=Vector(a),Vector(b);d=(b-a);l=d.length;bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r0,radius2=r1,depth=l,location=(a+b)/2);o=bpy.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();o.data.materials.append(m);o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));q=o.modifiers.new('b','BEVEL');q.width=min(r0,l)*.18;q.segments=3;return o
def animal(k):
    R=random.Random(k+3);W=mat('#fff8ee',.75);K=mat('#2a1a14',.5);PK=mat('#ff9fb0',.6)
    if k==0:
        b=mat('#c07a42',.8);blob([((-.06,0,.17),.155,(1.25,.95,.95)),((-.15,0,.16),.14),((.10,0,.19),.115),((.20,0,.30),.125,(1.08,.95,.95))],b);blob([((.09,-.05,.11),.10,(1,.8,1.1))],W);ball((-.31,0,.20),.062,W,.12,5,4);
        for q,l in((.035,.08),(-.02,-.02)):blob([((.17+q,.02+q,.50),.045,(.85,.6,2.7),.10+l)],b);blob([((.18+q,-.012+q,.50),.026,(.8,.5,3.6),.10+l)],PK)
        for x,y in((-.13,-.08),(.12,-.07)):blob([((x,y,.035),.055,(1.7,1,.7))],b)
        eye(.235,-.105,.325,.024);ball((.327,-.01,.295),.017,PK,0,1,3)
    elif k==1:
        sp=[mat(c,.7) for c in('#5a3420','#7a4a2a','#a06a3c')];blob([((-.05,0,.17),.17,(1.35,1,1))],sp[0]);f=mat('#edcf96',.8);blob([((.18,-.02,.13),.105),((.27,-.02,.11),.06,(1.4,.9,.9)),((.05,-.06,.08),.09,(1.8,.9,.6))],f);ball((.36,-.02,.12),.026,K,0,1,3);ball((.15,-.10,.215),.034,f,0,1,3)
        for i in range(620):
            z=R.uniform(-.25,1);a=R.uniform(0,math.tau);q=math.sqrt(1-z*z);d=Vector((q*math.cos(a),q*math.sin(a),z))
            if d.x>.55 or (d.x>.25 and d.z<.1):continue
            p=Vector((-.05+d.x*.225,d.y*.165,.17+d.z*.165));u=(d+Vector((-.75,0,.10))).normalized();cone_(p,p+u*R.uniform(.075,.105),.0135,.0015,sp[R.randrange(3)],5)
        eye(.235,-.105,.155,.021)
        for x in(-.12,.10):blob([((x,-.09,.022),.035,(1.5,1,.7))],f)
    elif k in(2,7):
        o,e,ti=(mat('#ee8426',.8),mat('#33211a',.7),W) if k==2 else (mat('#efd391',.8),mat('#d9b76c',.8),mat('#fff3d2',.8));blob([((-.10,0,.23),.105,(1.3,.9,.9)),((.06,0,.24),.105,(1.2,.9,.95)),((.17,0,.31),.075),((.235,0,.385),.095,(1.05,.95,.95)),((.32,0,.355),.048,(1.5,.9,.85))],o);blob([((.15,-.03,.235),.08,(.9,.85,1.15))],ti);blob([((.31,-.018,.335),.04,(1.5,.9,.7))],ti)
        blob([((-.22,0,.28),.055),((-.29,0,.35),.075,(1,.8,1.2)),((-.315,0,.45),.08,(1,.8,1.1))],o);blob([((-.32,0,.545),.062,(1,.85,1.25))],ti)
        for x,y in((-.15,-.05),(-.11,.05),(.09,-.05),(.13,.05)):cone_((x,y,.19),(x,y,.02),.032,.024,e);blob([((x+.012,y,.022),.028,(1.4,1,.8))],e)
        h=.13 if k==2 else .23
        for y in(-.055,.045):cone_((.205,y,.45),(.185,y*1.35,.45+h),.048,.006,o);cone_((.212,y-.022,.455),(.192,y*1.35-.012,.44+h*.9),.028,.004,e if k==2 else PK)
        eye(.265,-.085,.40,.021);ball((.39,0,.365),.021,K,0,1,3)
    elif k==3:
        blob([((0,0,.13),.135,(1,.9,1.05)),((0,0,.24),.115,(1,.9,1))],mat('#fff1dd',.7));cap((0,0,.325),.235,mat('#e8331f',.28,spec=.6),mat('#fff6e6',.6),1)
        for x in(-.055,.055):eye(x,-.118,.215,.022);ball((x*1.75,-.10,.165),.02,PK,0,1,3,(1,.5,.7))
        ball((0,-.128,.175),.012,K,0,1,3,(1.5,.6,.7))
        for x in(-.065,.065):blob([((x,-.05,.02),.042,(1.1,1.2,.6))],mat('#f0dcc0',.7))
    elif k==4:
        g=mat('#5fc06a',.45,spec=.5);blob([((-.05,0,.13),.135,(1.2,1,.9)),((.07,0,.17),.12,(1.1,1,.9)),((-.13,-.08,.08),.085,(1.2,.8,1)),((.10,-.055,.28),.05),((.10,.055,.28),.05)],g);blob([((.11,-.045,.11),.085,(1,.8,.95))],mat('#e6f7cf',.6))
        for x,y in((-.13,-.13),(.14,-.08)):blob([((x,y,.018),.04,(1.9,1,.5))],g)
        eye(.12,-.085,.30,.026,True);eye(.14,.03,.31,.022,True)
    elif k==5:
        blob([((0,0,.20),.17)],W);w=[mat(c,.85) for c in('#ffffff','#eaf3ff','#d5e6fb')]
        for i in range(900):
            z=R.uniform(-.8,1);a=R.uniform(0,math.tau);q=math.sqrt(1-z*z);d=Vector((q*math.cos(a),q*math.sin(a),z));p=Vector((0,0,.20))+d*.165
            if d.x>.35 and d.y<-.35 and abs(d.z)<.42:continue
            u=(d+Vector((-.2,0,-.45))).normalized();cone_(p,p+u*.05,.018,.002,w[R.randrange(3)],5)
        bl=mat('#8fc3ee',.5);eye(.075,-.155,.225,.024);eye(.145,-.09,.225,.022)
        for x in(-.05,.06):cone_((x,0,.345),(x*1.3,0,.43),.024,.004,bl)
        for x in(-.07,.08):blob([((x,-.06,.02),.045,(1.4,1,.6))],bl)
    elif k==6:
        o=mat('#f0562c',.4,spec=.55);blob([((-.02,0,.095),.085,(1.7,.95,.9)),((.17,0,.115),.075,(1.1,.95,.9)),((.27,0,.13),.075,(1.25,1,.9)),((-.19,0,.075),.055,(1.8,.9,.9)),((-.31,0,.055),.032,(2.2,.9,.9))],o);y0=mat('#ffd23c',.4)
        for i in range(6):x=-.24+i*.075;ball((x,-.0,.13+.045*min(1,(i+1)/3)),.024,y0,0,1,3)
        for x in(-.08,.17):blob([((x,-.10,.02),.034,(1.6,1.1,.6)),((x-.015,-.075,.045),.028)],o)
        eye(.285,-.075,.17,.020)
    elif k==8:
        o=mat('#ee4a2e',.35,spec=.6);blob([((0,0,.15),.12,(1.55,1,.72))],o);blob([((0,-.03,.12),.10,(1.6,1,.6))],mat('#ffb08a',.5))
        for s in(-1,1):
            cone_((s*.15,-.02,.16),(s*.25,-.04,.20),.026,.024,o);blob([((s*.29,-.04,.27),.068,(.9,.8,1.15)),((s*.265,-.04,.35),.026,(.8,.8,1.9),-s*.35)],o);cone_((s*.045,-.03,.21),(s*.055,-.04,.27),.012,.012,o);eye(s*.055,-.045,.285,.022,True,0)
            for i in range(3):cone_((s*(.13+i*.02),-.04+.03*i,.11),(s*(.25+i*.02),-.09+.05*i,.015),.016,.006,o)
    elif k==9:
        g=mat('#8d8aa3',.8);blob([((-.02,0,.17),.135,(1,.95,1.2)),((.02,0,.29),.125,(1.05,.95,.95))],g);blob([((.055,-.06,.15),.095,(.85,.8,1.25))],mat('#fff4e2',.8));blob([((-.09,-.09,.17),.07,(.75,.5,1.7),.2)],mat('#6c6985',.8))
        for x,y in((.03,-.085),(.12,-.03)):ball((x,y-.02,.31),.05,W,0,1,3);eye(x+.012,y-.062,.31,.027)
        cone_((.105,-.095,.285),(.125,-.125,.255),.018,.003,mat('#ffab2c',.5))
        for x,y in((-.04,-.05),(.06,.02)):cone_((x,y,.38),(x-.02,y,.47),.034,.004,g)
        for x in(-.02,.07):blob([((x,-.07,.015),.03,(1.4,1,.5))],mat('#ffab2c',.5))
    elif k==10:
        y0=mat('#ffd640',.8);blob([((-.02,0,.14),.115,(1.2,.95,.95)),((.09,0,.25),.095),((-.14,0,.18),.05,(1.1,.8,1))],y0);blob([((-.04,-.10,.15),.06,(1.3,.5,.85))],mat('#f7bd24',.8));o=mat('#ff8e22',.45);cone_((.17,-.01,.245),(.235,-.015,.235),.030,.004,o);eye(.12,-.085,.28,.021)
        for x in(-.03,.05):cone_((x,-.03,.05),(x,-.03,.01),.010,.010,o);blob([((x+.015,-.03,.012),.024,(1.6,1.2,.5))],o)
        for a in(-.3,.1):cone_((.085,0,.335),(.06+a*.06,0,.375),.010,.002,y0)
    elif k==11:
        p=mat('#8250dd',.45,spec=.55);l=mat('#d7bdff',.5);blob([((-.02,0,.18),.12,(1.15,.95,1)),((.08,0,.25),.08),((.15,0,.35),.10,(1.1,.95,.95)),((.235,0,.325),.055,(1.2,.95,.8)),((-.14,0,.13),.07,(1.3,.9,.9)),((-.23,0,.11),.04,(1.7,.9,.9)),((-.30,0,.14),.022,(1.5,.9,1))],p);blob([((.05,-.055,.16),.08,(.95,.7,1.15))],l)
        for y,s in((-.075,1),(.075,.85)):
            V=[(-.02,y,.27),(-.10,y*1.8,.50*s+.04),(-.17,y*2,.40),(-.235,y*2.2,.43*s+.03),(-.215,y*2,.31),(-.27,y*2,.27),(-.12,y,.21)];o=mesh([(a,b-.008,c) for a,b,c in V]+[(a,b+.008,c) for a,b,c in V],[(0,1,2),(0,2,3),(0,3,4),(0,4,5),(0,5,6),(7,9,8),(7,10,9),(7,11,10),(7,12,11),(7,13,12)],None,l,False)
        c=mat('#fff0c4',.5)
        for y in(-.05,.05):cone_((.12,y,.43),(.08,y*1.3,.505),.022,.003,c)
        for i in range(5):cone_((.02-i*.05,0,.285-i*.028),(.0-i*.055,0,.335-i*.03),.024,.003,mat('#ffc83c',.5))
        for x in(-.07,.07):blob([((x,-.06,.035),.045,(1.35,1,.85))],p)
        eye(.185,-.09,.375,.022)
    elif k==12:
        o=mat('#ff9a26',.35,spec=.6);blob([((0,0,.27),.125,(1.55,.75,.95)),((.10,0,.27),.10,(1,.8,1))],o);blob([((.06,-.03,.215),.08,(1.7,.75,.8))],W)
        for x in(-.08,-.02,.04):blob([((x,-.075,.28),.05,(.16,.4,1.1),.15)],W)
        for z,a in((.36,.7),(.19,-.7)):blob([((-.24,0,z),.06,(1.5,.28,.7),a)],o)
        blob([((-.02,0,.40),.055,(1.5,.25,.9))],o);blob([((.0,-.08,.17),.04,(1.2,.35,1))],o);eye(.145,-.082,.30,.024,True)
    elif k in(13,14):
        b=mat('#3f9df0',.6);d=mat('#2a78d2',.6);blob([((-.02,0,.27),.085,(1.7,.9,.85)),((.13,0,.32),.078)],b);blob([((.05,-.03,.235),.06,(1.7,.8,.8))],W);cone_((.20,-.01,.32),(.265,-.01,.31),.024,.003,mat('#ffab2c',.5));eye(.155,-.066,.345,.018)
        blob([((-.20,0,.27),.045,(2.0,.8,.35),.12)],d);s=1 if k==13 else -1
        for y in(-.06,.06):blob([((-.03,y,.27+s*.08),.055,(1.25,.35,1.7),-.25*s),((-.09,y*1.2,.27+s*.19),.045,(1.15,.3,2.0),-.35*s)],b if y<0 else d);y<0 and blob([((-.12,y*1.3,.27+s*.26),.034,(1.2,.32,1.7),-.4*s)],d)
    elif k in(15,16,17,18,19,23):
        pine=k in(18,19,23);up=k not in(15,18);step={16:1,17:-1,19:1,23:-1}.get(k,0);b=mat('#7a4526' if not pine else '#6b4028',.85);dk=mat('#4f2b17',.9);Z=.0
        parts=[((0,0,.20),.115,(1,.85,1.25)),((0,0,.31),.10,(.95,.85,1))]
        for s in(-1,1):parts+=[((s*.062+step*.012,0,.09),.052,(1,1,1.5)),((s*.068+step*s*.012,-.02-.02*step*s,.028),.050,(1.15,1.4,.62))]
        blob(parts,b,.009,6)
        for s in(-1,1):
            A=[(s*.09,-.01,.27),(s*.17,-.02,.235),(s*.21,-.05,.15)] if not up else [(s*.09,-.01,.27),(s*.18,-.02,.30),(s*.225,-.03,.41)];cone_(A[0],A[1],.034,.028,b);ball(A[1],.029,b,0,1,3);cone_(A[1],A[2],.028,.022,b)
            for a in(-.5,0,.5):cone_(A[2],(A[2][0]+math.sin(a+s*.2)*.05,A[2][1]-.01,A[2][2]+(1 if up else -1)*math.cos(a)*.05),.012,.005,b,8)
            for t in(-.03,0,.03):ball((s*.068+t,-.078,.018),.014,dk,0,1,2)
        if up:
            for x in(-.042,.042):eye(x,-.088,.285,.022,True,0)
            ball((0,-.10,.225),.022,K,0,1,3,(1.2,.5,1))
        else:
            for x in(-.042,.042):blob([((x,-.093,.28),.018,(1.3,.4,.28))],dk)
            blob([((0,-.10,.235),.018,(1.3,.4,.3))],dk)
        ball((0,-.105,.255),.017,b,0,1,3)
        if not pine:leaves_=[((0,0,.50),.145),((-.12,-.02,.455),.105),((.12,-.02,.455),.105),((0,.03,.60),.105),((-.07,-.07,.52),.09),((.08,-.06,.53),.09)];[ball(c,r*.9,mat(G[0],.9),.05,2,3) for c,r in leaves_];leaves(leaves_,1500,.056,G,k%2+5)
        else:
            V=[];F=[];C=[];cs=[np.array(hexc(c)) for c in('#17512f','#2a7a3c','#4aa148','#86cc5c')];T=5;ball((0,0,.52),.10,mat('#17512f',.9),.05,2,3,(1,1,1.5))
            for t in range(T):
                z=.425+t*.068;r=.205*(1-t/T)**.8+.03;n=int(75*r/.215)+12
                for lay in range(3):
                    for i in range(n):
                        a=(i+R.random())/n*math.tau;q=r*(1-.23*lay)*R.uniform(.88,1.08);d=Vector((math.cos(a),math.sin(a),0));p=d*q*.5+Vector((0,0,z+.04+.022*lay));y=(d-Vector((0,0,.5+R.gauss(0,.12)))).normalized();x=Vector((-d.y,d.x,0));zz=x.cross(y);s=q*.72;b0=len(V);u=min(.999,max(0,.18+t/T*.5+.08*lay+R.gauss(0,.12)))*3;w=int(u);c=cs[w]*(1-u+w)+cs[w+1]*(u-w)
                        for v in LV:V.append(p+x*v[0]*s*.55+y*v[1]*s+zz*v[2]*s);C.append(c*(.75+.45*v[1]))
                        F+=[tuple(b0+i for i in f) for f in LF]
            C=np.array(C);C[:,3]=1;mesh(V,F,C,mat('',.6,attr=True,spec=.25,sub=.15))
    elif k in(20,21):
        m=mat('#ffffff',1.,spec=.0);B=[((0,0,.30),.20),((-.18,0,.26),.15),((.19,0,.26),.16),((-.33,0,.22),.10),((.35,0,.22),.105),((.08,-.02,.36),.15),((-.10,-.02,.35),.14)] if k==20 else [((0,0,.27),.15),((-.15,0,.24),.115),((.16,0,.24),.115),((-.27,0,.21),.075),((.28,0,.21),.075)];o=blob(B+[((c[0],c[1],.18),r*.8,(1.1,1,.55)) for c,r in B],m,.012,14)
    elif k==22:
        m=ice('#c9f3ff',.25);w=mat('#ffffff',.3,spec=.7)
        for r,q,z,mm in((.21,.026,.03,w),(.12,.020,.05,m)):
            bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=q,major_segments=60,minor_segments=14,location=(0,0,z));o=bpy.context.object;o.data.materials.append(mm);o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
        for i in range(11):a=i/11*math.tau;h=R.uniform(.10,.24);q=R.uniform(.10,.18);blob([((math.cos(a)*q,math.sin(a)*q,h),R.uniform(.018,.030),(1,1,1.35))],(m,w)[i%2])
def cell(k):
    clear();animal(k);cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=1.;o=bpy.data.objects.new('c',cam);S.collection.objects.link(o);e=math.radians(20);d=Vector((0,-math.cos(e),math.sin(e)));up=Vector((0,math.sin(e),math.cos(e)));o.location=d*6+up*.30;o.rotation_euler=(math.pi/2-e,0,0);S.camera=o;S.render.filepath=f'{out}/{k}.png';bpy.ops.render.render(write_still=True)
def blades(R,n,rad,h):
    V=[];F=[];C=[];cs=[np.array(hexc(c)) for c in('#4b8f22','#7fbe35','#b9e04e')]
    for _ in range(n):
        a=R.uniform(0,math.tau);q=math.sqrt(R.random())*rad;x,y=math.cos(a)*q,math.sin(a)*q*.8;k=h*(1.15-.6*(q/rad))*R.uniform(.6,1.2);b=len(V);an=R.uniform(-.9,.9);w=.0105;lx=(x/rad*.45+R.gauss(0,.25))*k;ly=(y/rad*.45+R.gauss(0,.2))*k;dx,dy=math.cos(an)*w,math.sin(an)*w;t=R.random()
        V+=[(x-dx,y-dy,0),(x+dx,y+dy,0),(x-dx*.8+lx*.35,y-dy*.8+ly*.35,k*.55),(x+dx*.8+lx*.35,y+dy*.8+ly*.35,k*.55),(x+lx,y+ly,k)];F+=[(b,b+1,b+3,b+2),(b+2,b+3,b+4)];C+=[cs[0]]*2+[cs[1]]*2+[cs[1]*(1-t)+cs[2]*t]
    C=np.array(C);C[:,3]=1;mesh(V,F,C,mat('',.6,attr=True,spec=.2,sub=.35),False)
for k in want:cell(k);print('cell',k,flush=True)
