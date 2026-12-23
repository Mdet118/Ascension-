from kit import *
s=reset();m=M()

src=open('/home/claude/cas/full.py').read();exec(src[src.index("def nt(name)"):src.index("mats={}")])
mats={};IX={}
def reg(k,a): IX[k]=a.pass_index=len(IX)+1;mats[k]=a
GP=lambda N:N('ShaderNodeNewGeometry')
def stone(name,c1,c2,mo,w,h,moss=.5):
    a,t,B,N,L=nt(name);uv=N('ShaderNodeTexCoord').outputs['UV'];g=GP(N);P=g.outputs['Position'];nn=N('ShaderNodeTexNoise');nn.inputs['Scale'].default_value=.7;L(uv,nn.inputs['Vector']);va=N('ShaderNodeVectorMath');va.operation='MULTIPLY_ADD';L(nn.outputs[1],va.inputs[0]);va.inputs[1].default_value=(.42,.42,0);L(uv,va.inputs[2]);b=N('ShaderNodeTexBrick');L(va.outputs[0],b.inputs['Vector']);b.inputs['Scale'].default_value=1;b.inputs['Brick Width'].default_value=w;b.inputs['Row Height'].default_value=h;b.inputs['Mortar Size'].default_value=.05;b.inputs['Mortar Smooth'].default_value=1;b.squash=.65;b.squash_frequency=3
    for k,c in(('Color1',c1),('Color2',c2),('Mortar',mo)): b.inputs[k].default_value=(*hexc(c),1)
    big=noise_(N,L,P,.3,5);c=mix(N,L,ramp(N,L,big,[(.4,0.),(.7,.5)]),b.outputs[0],'8d8fa3');sx=N('ShaderNodeSeparateXYZ');L(g.outputs['Normal'],sx.inputs[0]);pz=N('ShaderNodeSeparateXYZ');L(P,pz.inputs[0])
    mm=N('ShaderNodeMath');mm.operation='MULTIPLY';L(ramp(N,L,sx.outputs[2],[(.25,.18),(.8,1.)]),mm.inputs[0]);L(ramp(N,L,noise_(N,L,P,.7,6),[(.5-.1*moss,0.),(.62,1.)]),mm.inputs[1]);c=mix(N,L,mm.outputs[0],c,'6f8f35');L(c,B.inputs['Base Color']);B.inputs['Roughness'].default_value=.9;p=bump(N,L,B,b.outputs[1],-1,.16);bump(N,L,B,noise_(N,L,P,2.4,5),.35,.1,p);return a
reg('stone',stone('stone','c9b48f','a8977c','5d5148',1.15,.62));reg('trim',stone('trim','b59f7e','9a8a74','5d5148',1.6,.8,.7))
def tile(name,c1,c2,mo,w=.62,h=.5):
    a,t,B,N,L=nt(name);uv=N('ShaderNodeTexCoord').outputs['UV'];nn=N('ShaderNodeTexNoise');nn.inputs['Scale'].default_value=.9;L(uv,nn.inputs['Vector']);va=N('ShaderNodeVectorMath');va.operation='MULTIPLY_ADD';L(nn.outputs[1],va.inputs[0]);va.inputs[1].default_value=(.2,.28,0);L(uv,va.inputs[2]);b=N('ShaderNodeTexBrick');L(va.outputs[0],b.inputs['Vector']);b.inputs['Scale'].default_value=1;b.inputs['Brick Width'].default_value=w;b.inputs['Row Height'].default_value=h;b.inputs['Mortar Size'].default_value=.035;b.inputs['Mortar Smooth'].default_value=.8
    for k,c in(('Color1',c1),('Color2',c2),('Mortar',mo)): b.inputs[k].default_value=(*hexc(c),1)
    P=GP(N).outputs['Position'];L(mix(N,L,ramp(N,L,noise_(N,L,P,.5),[(.52,0.),(.68,.75)]),b.outputs[0],'7d8f3f'),B.inputs['Base Color']);B.inputs['Roughness'].default_value=.75;bump(N,L,B,b.outputs[1],-1,.13);return a
reg('dark',flat('dark',(.02,.015,.02)));reg('roof',tile('roof','5d6f9c','40507d','1c2036'));reg('roof2',tile('roof2','b8593a','94402c','3a1a14'))
a,t,B,N,L=nt('thatch');uv=N('ShaderNodeTexCoord').outputs['UV'];q=N('ShaderNodeVectorMath');q.operation='MULTIPLY';q.inputs[1].default_value=(5,.6,1);L(uv,q.inputs[0]);n=noise_(N,L,q.outputs[0],1.4,6);L(ramp(N,L,n,[(.3,'8a6427'),(.7,'e0b452')]),B.inputs['Base Color']);bump(N,L,B,n,1,.22);reg('thatch',a)
a,t,B,N,L=nt('wood');uv=N('ShaderNodeTexCoord').outputs['UV'];q=N('ShaderNodeVectorMath');q.operation='MULTIPLY';q.inputs[1].default_value=(7,.7,1);L(uv,q.inputs[0]);n=noise_(N,L,q.outputs[0],1,6);L(ramp(N,L,n,[(.3,'4a2d1b'),(.7,'85552f')]),B.inputs['Base Color']);bump(N,L,B,n,.8,.1);reg('wood',a)
a,t,B,N,L=nt('plaster');n=noise_(N,L,GP(N).outputs['Position'],.7,6);L(ramp(N,L,n,[(.3,'d9bd86'),(.7,'fbeac2')]),B.inputs['Base Color']);bump(N,L,B,n,.6,.2);reg('plaster',a)
a=flat('gold',hexc('e8b23a'),.3);a.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.9;reg('gold',a);reg('flag',flat('flag',hexc('2f5fb5')))
def glow(k,c,e): a=flat(k,hexc(c));B=a.node_tree.nodes['Principled BSDF'];B.inputs['Emission Color'].default_value=(*hexc(c),1);B.inputs['Emission Strength'].default_value=e;reg(k,a)
glow('win','ffb545',3.2);glow('lamp','ffc864',14)
a,t,B,N,L=nt('land');g=GP(N);P=g.outputs['Position'];n=noise_(N,L,P,.12,7);c=mix(N,L,ramp(N,L,n,[(.35,0.),(.65,1.)]),'4f8a2c','9fbf48');c=mix(N,L,.45,c,ramp(N,L,noise_(N,L,P,3,6),[(.3,'6a7a50'),(.7,'ffffff')]),'MULTIPLY');sx=N('ShaderNodeSeparateXYZ');L(g.outputs['Normal'],sx.inputs[0]);c=mix(N,L,ramp(N,L,sx.outputs[2],[(.62,1.),(.78,0.)]),c,'9a8a70');L(c,B.inputs['Base Color']);bump(N,L,B,noise_(N,L,P,2,6),.7,.25);reg('land',a)
reg('path',stone('path','d8bf90','b89c70','8a7048',1.3,.9,.2))
a,t,B,N,L=nt('water');B.inputs['Base Color'].default_value=(.03,.16,.17,1);B.inputs['Roughness'].default_value=.06;bump(N,L,B,noise_(N,L,GP(N).outputs['Position'],.8,4),.25,.3);reg('water',a)
a,t,B,N,L=nt('leaf');L(ramp(N,L,noise_(N,L,GP(N).outputs['Position'],.45),[(.3,'2f6b27'),(.55,'6fa53a'),(.75,'b9c94c')]),B.inputs['Base Color']);B.inputs['Roughness'].default_value=.8;reg('leaf',a)
a,t,B,N,L=nt('leaf2');L(ramp(N,L,noise_(N,L,GP(N).outputs['Position'],.45),[(.3,'b0522a'),(.55,'e08a35'),(.75,'f3bd55')]),B.inputs['Base Color']);reg('leaf2',a)
a,t,B,N,L=nt('blade');L(ramp(N,L,noise_(N,L,GP(N).outputs['Position'],.3),[(.3,'4d8f2f'),(.6,'93bd46'),(.75,'c9cf66')]),B.inputs['Base Color']);reg('blade',a)
for k,c in(('fl1','e8566a'),('fl2','f6d64a'),('fl3','b48be0'),('cap','d63a2c'),('cream','fff2d8')): reg(k,flat(k,hexc(c)))
reg('rock',stone('rock','a89c92','8f8790','6a6470',3,2.2,.8))
class bend:
    def __init__(b,x,y,z,dx,dy,p=1.6,H=20,tw=0,bulge=0): b.a=(x,y,z,dx,dy,p,H,tw,bulge)
    def __enter__(b): b.n={k:len(v[0]) for k,v in m.p.items()}
    def __exit__(b,*_):
        x,y,z,dx,dy,p,H,tw,bu=b.a
        for k,v in m.p.items():
            for i in range(b.n.get(k,0),len(v[0])):
                X,Y,Z=v[0][i];t=max(0,(Z-z)/H);f=t**p;a=tw*t;q=1+bu*t*t;rx,ry=(X-x)*q,(Y-y)*q;v[0][i]=(x+rx*math.cos(a)-ry*math.sin(a)+dx*f,y+rx*math.sin(a)+ry*math.cos(a)+dy*f,Z)
def window(x,y,z,a,w=1,h=1.7): m.arch(x,y,z,w,h,a,.5,'win','trim');C,S=math.cos(a),math.sin(a);m.box('dark',(x+.36*S,y-.36*C,z),(.1,.1,h),a);m.box('dark',(x+.36*S,y-.36*C,z+h*.45),(w,.1,.1),a)
def tw_(x,y,z,r,h,roof,rm='roof',lean=(0,0),wins=3,flag=0,tip=(1.6,0),half=False):
    H=h+roof
    with bend(x,y,z+h*.35,lean[0],lean[1],1.4,H):
        m.lathe('stone',x,y,[(r*1.5,z-5),(r*1.45,z),(r*1.12,z+h*.14),(r*.94,z+h*.42),(r*.98,z+h*.72),(r*1.05,z+h*.8)],20,0,False)
        n=max(7,int(r*4.2))
        for i in range(n): a=6.283*i/n;m.box('wood' if half else 'trim',(x+r*1.24*math.cos(a),y+r*1.24*math.sin(a),z+h*.74),(r*.55,.42,.95),a)
        R2=r*1.5;b=z+h*.8
        m.lathe('plaster' if half else 'stone',x,y,[(R2*.96,b),(R2,b+.3),(R2*1.04,z+h)],20,0,True)
        if half:
            for i in range(n): a=6.283*(i+.5)/n;m.box('wood',(x+R2*1.01*math.cos(a),y+R2*1.01*math.sin(a),b),(.28,.42,h*.2),a)
        for zz in(b+.05,z+h-.35): m.lathe('wood' if half else 'trim',x,y,[(R2,zz),(R2+.24,zz+.05),(R2+.24,zz+.45),(R2,zz+.5)],20,0,False)
        for i in range(max(4,int(r*2))): a=-2.6+i*6.283/max(4,int(r*2));window(x+(R2*1.0)*math.cos(a),y+(R2*1.0)*math.sin(a),b+h*.05,a+math.pi/2,r*.34,h*.115)
        for i in range(wins): a=-1.57+R.uniform(-.7,.7);zz=z+h*(.26+.18*i);window(x+r*.97*math.cos(a),y+r*.97*math.sin(a),zz,a+math.pi/2,r*.32,r*.62)
        with bend(x,y,z+h+roof*.45,tip[0]*r*.8,tip[1]*r*.8,2,roof*.55):
            o=R2*1.32;m.lathe(rm,x,y,[(o*.97,z+h-.55),(o,z+h-.35),(o*.80,z+h+roof*.12),(o*.52,z+h+roof*.34),(o*.31,z+h+roof*.58),(o*.14,z+h+roof*.82),(.1,z+h+roof)],20,0,False);m.lathe('gold',x,y,[(.09,z+h+roof-.3),(.42,z+h+roof+.1),(.12,z+h+roof+.55),(.05,z+h+roof+1.6),(.0,z+h+roof+1.7)],10)
            if flag: m.flag(x,y,z+h+roof+.8,3.4,3.2)
def cott(x,y,z,a,q=1,rm='thatch',lean=.5,ch=1):
    w,l,h=5.4*q,6.8*q,3.3*q;C,S=math.cos(a),math.sin(a);T=lambda u,v:(x+u*C-v*S,y+u*S+v*C)
    with bend(x,y,z,lean*q*1.4*C,lean*q*1.4*S,1.5,9*q,0,.10):
        m.box('stone',(x,y,z-3),(w*1.04,l*1.04,4.0),a);m.box('plaster',(x,y,z+1),(w,l,h-1),a)
        for u,v in((-w/2,-l/2),(w/2,-l/2),(w/2,l/2),(-w/2,l/2),(0,-l/2)): m.box('wood',(*T(u,v),z+.9),(.42*q,.42*q,h-.8),a)
        for v in(-l/2,l/2): m.box('wood',(*T(0,v),z+h-.4),(w+.6,.45,.45),a)
        n=9;W=w/2+1.1;prof=[(-W,-.55),(-W*.86,.5*q),(-W*.58,2.1*q),(-W*.27,3.9*q),(0,4.7*q),(W*.27,3.9*q),(W*.58,2.1*q),(W*.86,.5*q),(W,-.55)];vs=[];k=6
        for j in range(k+1):
            v=(-1+2*j/k)*(l/2+1.0);sag=.42*q*(1-(2*j/k-1)**2)
            for u,zz in prof: vs.append((*T(u,v),z+h+zz-sag))
        P=len(prof);fs=[(j*P+i,(j+1)*P+i,(j+1)*P+i+1,j*P+i+1) for j in range(k) for i in range(P-1)];L_=[0]
        for i in range(P-1): L_.append(L_[-1]+math.dist(prof[i],prof[i+1]))
        uv=[[(j*l/k,L_[i]),((j+1)*l/k,L_[i]),((j+1)*l/k,L_[i+1]),(j*l/k,L_[i+1])] for j in range(k) for i in range(P-1)];m.add(rm,vs,fs,uv)
        for v in(-l/2-.02,l/2+.02): pts=[(-w/2,0),(w/2,0),(W*.56,1.95*q),(W*.25,3.75*q),(0,4.4*q),(-W*.25,3.75*q),(-W*.56,1.95*q)];m.add('plaster',[(*T(u,v),z+h+zz) for u,zz in pts],[tuple(range(7))],[[p for p in pts]])
        m.box('wood',(*T(0,-l/2-.05),z+h),(.4*q,.3,4*q),a);m.arch(*T(-w*.2,-l/2-.02),z,1.35*q,2.5*q,a,.6,'wood','trim');window(*T(w*.23,-l/2-.02),z+1.25,a,1.1*q,1.4*q);window(*T(0,-l/2-.06),z+h+.9*q,a,.85*q,1.25*q);[window(*T(w/2+.02,v),z+1.25,a+math.pi/2,1*q,1.3*q) for v in(-1.6*q,1.6*q)]
        if ch:
            cx,cy=T(w*.27,l*.2)
            with bend(cx,cy,z+h+1,R.uniform(-1.2,1.2)*q,0,1.5,7*q): m.box('stone',(cx,cy,z+h),(1.3*q,1.3*q,6.4*q),a,.8);m.box('trim',(cx,cy,z+h+6.3*q),(1.5*q,1.5*q,.4*q),a);[m.lathe('roof2',cx+o*q,cy,[(.24*q,z+h+6.6*q),(.2*q,z+h+7.5*q)],8) for o in(-.32,.32)]
        lx,ly=T(-w*.2-1.2*q,-l/2-.7);m.box('dark',(lx,ly,z+2.6*q),(.1,.8,.1),a);m.lathe('lamp',lx,ly-.3,[(.05,z+2.0*q),(.22*q,z+2.1*q),(.22*q,z+2.45*q),(.05,z+2.55*q)],8)
for k,c,r in(('skin','e9ad80',.7),('steel','b9c2cc',.35),('leather','6b4327',.7),('cloth','f1e4c6',.9),('hair','8a4a22',.9),('blue','2458b8',.85),('red','b32a22',.85),('horse','7a4a2a',.8),('mane','2f2018',.9),('fur','a08a6a',1),('dkgreen','3d5a34',.9),('black','17130f',.5)): reg(k,flat(k,hexc(c),r))
mats['steel'].node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.55
# --- people. every piece knows which limb it is on: 0 body 1 left leg 2 right leg 3 weapon arm 4 shield arm 5-8 horse legs
TAG={}
class limb:
    def __init__(b,k): b.k=k
    def __enter__(b): b.n={k:len(v[0]) for k,v in m.p.items()}
    def __exit__(b,*_):
        for k,v in m.p.items():
            t=TAG.setdefault(k,[]);n0=b.n.get(k,0);t+= [0]*(n0-len(t));t+=[b.k]*(len(v[0])-n0)
def ell(k,c,r,n=12,rz=0,rx=0,top=1.0,bot=1.0):
    vs=[];h=max(4,n//2);C,S=math.cos(rz),math.sin(rz);cx,sx=math.cos(rx),math.sin(rx)
    for j in range(h+1):
        p=math.pi*j/h;q=math.sin(p)*(bot+(top-bot)*j/h);
        for i in range(n): a=6.2832*i/n;X,Y,Z=r[0]*q*math.cos(a),r[1]*q*math.sin(a),-r[2]*math.cos(p);Y,Z=Y*cx-Z*sx,Y*sx+Z*cx;vs.append((c[0]+X*C-Y*S,c[1]+X*S+Y*C,c[2]+Z))
    m.add(k,vs,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(h) for i in range(n)],[[(i/n,j/h),((i+1)/n,j/h),((i+1)/n,(j+1)/h),(i/n,(j+1)/h)] for j in range(h) for i in range(n)])
def rod(k,a,b,r0,r1=None,n=8):
    r1=r0 if r1 is None else r1;a,b=Vector(a),Vector(b);d=(b-a).normalized();u=d.orthogonal().normalized();v=d.cross(u);vs=[tuple(p+(u*math.cos(6.2832*i/n)+v*math.sin(6.2832*i/n))*r) for p,r in((a,r0),(b,r1)) for i in range(n)]
    m.add(k,vs,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(range(n,2*n)),tuple(range(n))[::-1]],[[(0,0),(1,0),(1,1),(0,1)]]*n+[[(0,0)]*n]*2)
def slab(k,pts,o,th,yaw=0,pitch=0):   # flat shape facing -y
    n=len(pts);C,S=math.cos(yaw),math.sin(yaw);cp,sp=math.cos(pitch),math.sin(pitch)
    def T(x,y,z): y,z=y*cp-z*sp,y*sp+z*cp;return(o[0]+x*C-y*S,o[1]+x*S+y*C,o[2]+z)
    m.add(k,[T(x,0,z) for x,z in pts]+[T(x,th,z) for x,z in pts],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i+n,(i+1)%n+n,(i+1)%n,i) for i in range(n)],[[(0,0)]*n]*2+[[(0,0)]*4]*n)
KITE=[(0,-.86),(.3,-.45),(.5,.1),(.5,.5),(.27,.64),(0,.68),(-.27,.64),(-.5,.5),(-.5,.1),(-.3,-.45)]
SWAN=[(-.2,-.3),(.16,-.3),(.28,-.08),(.2,.06),(.02,-.02),(-.02,.12),(.05,.28),(-.05,.42),(-.24,.38),(-.34,.28),(-.2,.27),(-.14,.18),(-.24,-.04)]
def head(z,team,hat,n,y=0,x=0,face=1):
    ell('skin',(x,y,z+.28),(.30,.29,.33),n)
    if face:
        ell('skin',(x,y-.31,z+.24),(.085,.10,.095),max(6,n//2))                                       # a proper nose
        for q in(-1,1): ell('black',(x+q*.12,y-.275,z+.33),(.035,.025,.045),6);ell('hair',(x+q*.13,y-.29,z+.43),(.095,.035,.03),6,0)
        if team=='blue': [ell('hair',(x+q*.13,y-.31,z+.13),(.16,.07,.065),max(6,n//2),q*.25) for q in(-1,1)]
        else: ell('hair',(x,y-.17,z+.04),(.27,.2,.26),n)
    if hat=='kettle': m.lathe('steel',x,y,[(.60,z+.42),(.58,z+.47),(.36,z+.54),(.33,z+.72),(.20,z+.88),(.05,z+.95)],n);m.lathe('gold',x,y,[(.355,z+.52),(.375,z+.55),(.355,z+.61)],n,0,False)
    if hat=='hood':
        with bend(x,y,z+.5,.12,.62,1.6,1.0): m.lathe('dkgreen' if team=='blue' else 'leather',x,y+.02,[(.46,z-.06),(.42,z+.12),(.385,z+.42),(.35,z+.6),(.22,z+.86),(.1,z+1.18),(.02,z+1.45)],n,0,False)
        ell('skin',(x,y-.2,z+.27),(.225,.2,.25),n);ell('skin',(x,y-.42,z+.24),(.075,.08,.085),6);[ell('black',(x+q*.1,y-.385,z+.33),(.032,.025,.042),6) for q in(-1,1)];[ell('hair',(x+q*.1,y-.41,z+.14),(.12,.05,.05),6,q*.25) for q in(-1,1)]
    if hat=='horn':
        m.lathe('steel',x,y,[(.36,z+.36),(.355,z+.5),(.28,z+.74),(.05,z+.86)],n);m.lathe('leather',x,y,[(.35,z+.36),(.39,z+.4),(.36,z+.48)],n,0,False)
        for q in(-1,1): P=[(x+q*.3,y,z+.52),(x+q*.55,y,z+.58),(x+q*.68,y,z+.82),(x+q*.6,y,z+1.06)];[rod('cloth',P[i],P[i+1],.1-.03*i,.07-.03*i+.005,6) for i in range(3)]
    if hat=='great':
        m.lathe('steel',x,y,[(.37,z-.06),(.42,z+.1),(.41,z+.5),(.33,z+.68),(.05,z+.76)],n);slab('black',[(-.27,-.035),(.27,-.035),(.27,.035),(-.27,.035)],(x,y-.425,z+.36),.03);slab('gold',[(-.045,-.3),(.045,-.3),(.045,.28),(-.045,.28)],(x,y-.44,z+.3),.03)
        for i in range(5): t=i/4;ell(team,(x+.05*math.sin(t*6),y+.08+t*.5,z+.95+.28*math.sin(t*2.6)),(.13-.05*t,.17,.17-.06*t),max(6,n//2))
def legs(team,n,x=0,y=0):
    for i,q in((1,-1),(2,1)):
        with limb(i): rod('leather' if team=='red' else 'cloth',(x+q*.2,y,.95),(x+q*.21,y,.45),.17,.15,n);m.lathe('leather',x+q*.22,y,[(.20,.0),(.215,.12),(.19,.42),(.245,.5),(.23,.6)],n);ell('leather',(x+q*.23,y-.17,.12),(.2,.31,.15),n)
def torso(team,n,x=0,y=0,z=0,fat=1.0):
    m.lathe(team,x,y,[(.55*fat,z+.62),(.50*fat,z+.80),(.41*fat,z+1.06),(.455*fat,z+1.3),(.47*fat,z+1.52),(.36,z+1.72),(.2,z+1.8)],n);m.lathe('leather',x,y,[(.425*fat,z+.98),(.455*fat,z+1.0),(.455*fat,z+1.13),(.43*fat,z+1.15)],n,0,False);slab('gold',[(-.1,-.09),(.1,-.09),(.1,.09),(-.1,.09)],(x,y-.46*fat-.03,z+1.065),.05)
    m.lathe('cloth' if team=='blue' else 'fur',x,y,[(.56*fat,z+.60),(.575*fat,z+.66),(.545*fat,z+.71)],n,0,False)
def arm(k,q,team,n,hand,x=0,y=0,z=0):
    sh=(x+q*.47,y,z+1.56);el=((sh[0]+hand[0])/2+q*.13,(sh[1]+hand[1])/2+.05,(sh[2]+hand[2])/2-.08);rod(team,sh,el,.155,.13,n);rod('leather',el,hand,.13,.15,n);ell('leather',hand,(.165,.165,.165),n)
    if team=='blue': ell('steel',(x+q*.49,y,z+1.64),(.27,.26,.2),n);m.lathe('gold',x+q*.49,y,[(.255,z+1.55),(.275,z+1.58),(.255,z+1.62)],n,0,False)
    else: ell('fur',(x+q*.44,y,z+1.68),(.3,.3,.17),n)
def shield(team,o,n,s=1.12):
    P=[(a*s,b*s) for a,b in KITE]
    if team=='blue': slab('gold',[(a*1.1,b*1.09) for a,b in P],o,.07);slab(team,P,(o[0],o[1]-.05,o[2]),.06);slab('cloth',[(a*1.15*s,b*1.1*s-.05) for a,b in SWAN],(o[0],o[1]-.09,o[2]+.02),.05)
    else:
        for r,k,d in((.58,'leather',0),(.5,'red',-.04),(.17,'steel',-.09)): slab(k,[(r*math.cos(6.2832*i/n),r*math.sin(6.2832*i/n)) for i in range(n)],(o[0],o[1]+d,o[2]),.07)
def guard(team,n=14):
    legs(team,n)
    with limb(0): torso(team,n);head(1.74,team,'kettle' if team=='blue' else 'horn',n)
    with limb(3):
        h=(.72,-.28,1.12);arm(3,1,team,n,h)
        if team=='blue': rod('leather',(h[0],h[1]-.05,h[2]-.2),(h[0],h[1]-.05,h[2]+.16),.05,.05,6);slab('gold',[(-.24,-.05),(.24,-.05),(.24,.05),(-.24,.05)],(h[0],h[1]-.1,h[2]+.2),.1);slab('steel',[(-.105,0),(.105,0),(.12,1.05),(0,1.35),(-.12,1.05)],(h[0],h[1]-.08,h[2]+.24),.05)
        else: rod('leather',(h[0],h[1],h[2]-.45),(h[0],h[1],h[2]+1.0),.055,.05,6);slab('steel',[(.03,-.2),(.42,-.36),(.56,0),(.42,.36),(.03,.2)],(h[0],h[1]-.03,h[2]+.78),.06)
    with limb(4): o=(-.62,-.42,1.16);arm(4,-1,team,n,(o[0]+.02,o[1]+.12,o[2]));shield(team,o,n)
def archer(team,n=14):
    legs(team,n)
    with limb(0): torso(team,n,fat=.9);head(1.72,team,'hood',n);rod('leather',(.2,.3,1.0),(.38,.42,1.85),.13,.15,n);[rod('cloth',(.33+q,.4,1.8),(.37+q,.45,2.08),.03,.05,5) for q in(-.08,.02,.1)]
    with limb(4):
        h=(-.62,-.45,1.35);arm(4,-1,team,n,h);P=[(h[0],h[1]-.05+.42*math.cos(t*1.25)-.32,h[2]+1.12*math.sin(t*1.25)) for t in np.linspace(-1,1,9)];P=[(a,2*h[1]-.1-b,c) for a,b,c in P];[rod('wood',P[i],P[i+1],.045,.045,5) for i in range(8)];rod('cloth',P[0],P[-1],.014,.014,4)
    with limb(3): arm(3,1,team,n,(.62,-.35,1.2));rod('wood',(.62,-.42,.75),(.60,-.4,1.75),.022,.022,4);slab('steel',[(-.06,0),(.06,0),(0,.18)],(.60,-.41,1.74),.03)
def knight(team,n=14):
    for i,(x,y) in enumerate(((-.27,-.62),(.27,-.62),(-.27,.68),(.27,.68))):
        with limb(5+i): rod('horse',(x,y,1.05),(x,y,.42),.17,.12,n);m.lathe('cloth',x,y,[(.24,.0),(.2,.1),(.15,.3),(.13,.45)],n)
    with limb(0):
        ell('horse',(0,.05,1.32),(.52,1.05,.52),n);rod('horse',(0,-.72,1.5),(0,-1.18,2.15),.32,.22,n);ell('horse',(0,-1.38,2.2),(.2,.42,.23),n,0,.45);ell('cloth',(0,-1.66,2.05),(.165,.16,.16),n);[ell('horse',(q*.12,-1.13,2.5),(.055,.05,.15),6) for q in(-1,1)];[ell('black',(q*.185,-1.36,2.29),(.03,.05,.05),6) for q in(-1,1)];[ell('mane',(0,-.72-.1*i,1.98+.115*i),(.1,.16,.17),6) for i in range(5)]
        [ell('mane',(0,1.05+.09*i,1.45-.2*i),(.12-.01*i,.13,.2),6) for i in range(4)]
        m.lathe(team,0,0,[(.7,.62),(.62,.9),(.575,1.35),(.4,1.8)],n,0,False)
        v=m.p[team][0];k=(4)*n
        for i in range(len(v)-k,len(v)): v[i]=(v[i][0],v[i][1]*1.62+.05,v[i][2])
        ell('leather',(0,.1,1.88),(.34,.42,.1),n);torso(team,n,0,.1,1.02);head(2.76,team,'great' if team=='blue' else 'horn',n,.1);[rod('steel',(q*.35,.05,1.85),(q*.6,-.2,1.35),.17,.14,n) for q in(-1,1)];[ell('leather',(q*.62,-.32,1.2),(.14,.27,.13),n) for q in(-1,1)]
    with limb(3):
        h=(.74,-.25,2.05);arm(3,1,team,n,h,0,.1,1.02);a,b=Vector((h[0],h[1]+.9,h[2]-.25)),Vector((h[0],h[1]-2.3,h[2]+.72))
        for i in range(6): rod(team if i%2 else 'cloth',tuple(a.lerp(b,i/6)),tuple(a.lerp(b,(i+1)/6)),.085-.007*i,.078-.007*i,7)
        rod('steel',tuple(b),tuple(b+(b-a).normalized()*.34),.08,.005,7);slab(team,[(0,0),(0,-.34),(.62,-.17)],tuple(a.lerp(b,.9)),.03,math.pi/2)
    with limb(4): o=(-.66,-.22,2.1);arm(4,-1,team,n,(o[0]+.02,o[1]+.12,o[2]),0,.1,1.02);shield(team,o,n,.92)
def folk1(team,n=14):   # a farmer: straw hat, apron, a basket
    legs(team,n)
    with limb(0): torso(team,n,fat=1.05);slab('cloth',[(-.3,-.42),(.3,-.42),(.26,.3),(-.26,.3)],(0,-.52,1.02),.05);head(1.74,'blue','',n);m.lathe('straw',0,0,[(.74,2.16),(.72,2.2),(.36,2.25),(.34,2.46),(.05,2.52)],n);m.lathe('leather',0,0,[(.355,2.24),(.375,2.28),(.35,2.33)],n,0,False)
    with limb(3): h=(.5,-.42,1.12);arm2(3,1,team,n,h)
    with limb(4): h=(-.5,-.42,1.12);arm2(4,-1,team,n,h)
    with limb(0): m.lathe('straw',0,-.72,[(.26,.98),(.34,1.02),(.36,1.24),(.3,1.24)],n);[ell(k,(.13*math.cos(i*2.1),-.72+.13*math.sin(i*2.1),1.28),(.12,.12,.1),6) for i,k in enumerate(('capr','fl2','capr'))]
def folk2(team,n=14):   # a townswoman: long dress, headscarf, a bun of hair
    with limb(0): m.lathe(team,0,0,[(.66,.05),(.60,.35),(.44,.95),(.40,1.1),(.45,1.35),(.44,1.55),(.3,1.74),(.16,1.8)],n);m.lathe('cloth',0,0,[(.67,.05),(.69,.12),(.64,.2)],n,0,False);slab('cloth',[(-.26,-.75),(.26,-.75),(.2,.12),(-.2,.12)],(0,-.56,1.0),.04)
    with limb(0): ell('skin',(0,0,2.02),(.29,.28,.32),n);ell('skin',(0,-.30,1.98),(.07,.09,.08),6);[ell('black',(q*.115,-.265,2.07),(.034,.025,.045),6) for q in(-1,1)];ell('hair',(0,.06,2.12),(.32,.30,.31),n);ell('hair',(0,.26,2.30),(.17,.17,.17),6);m.lathe(team,0,.03,[(.33,2.06),(.345,2.16),(.27,2.32),(.12,2.40)],n,0,True)
    with limb(3): arm2(3,1,team,n,(.44,-.40,1.18))
    with limb(4): arm2(4,-1,team,n,(-.44,-.40,1.18))
def arm2(k,q,team,n,hand): sh=(q*.42,0,1.55);el=((sh[0]+hand[0])/2+q*.12,(sh[1]+hand[1])/2+.05,(sh[2]+hand[2])/2-.08);rod(team,sh,el,.14,.12,n);rod('cloth',el,hand,.11,.10,n);ell('skin',hand,(.12,.12,.12),n)
reg('straw',flat('straw',hexc('e2bd62'),.9));reg('capr',flat('capr',hexc('d63a2c'),.6))
KIND={'guard':guard,'archer':archer,'knight':knight,'folk1':folk1,'folk2':folk2}
def troop(kind,team,x=0,y=0,z=0,yaw=0,n=14,sc=1,stride=0):
    n0={k:len(v[0]) for k,v in m.p.items()};KIND[kind](team,n);C,S=math.cos(yaw),math.sin(yaw)
    for k,v in m.p.items():
        t=TAG.get(k,[])
        for i in range(n0.get(k,0),len(v[0])):
            X,Y,Z=v[0][i];g=t[i] if i<len(t) else 0
            if stride and g in(1,2,5,6,7,8): a=stride*(1 if g in(1,5,8) else -1);H=.95 if g<3 else 1.1;Y,Z=Y*math.cos(a)-(Z-H)*math.sin(a),H+Y*math.sin(a)+(Z-H)*math.cos(a)
            v[0][i]=(x+(X*C-Y*S)*sc,y+(X*S+Y*C)*sc,z+Z*sc)
