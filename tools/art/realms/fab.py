import sys;sys.path.insert(0,'.');from kit import *
V=sys.argv[1];K=float(sys.argv[2]);SPP=int(sys.argv[3]);s=reset();m=M()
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
# --- everything leans: bend a finished piece over its own foot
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
hill=lambda x,y:13*math.exp(-(((x-3)/25)**4+((y-22)/21)**4))
river=lambda x:-27+4*math.sin(x*.07+.6)
def f(x,y):
    z=hill(x,y)+1.5*fbm(x,y,.045)+max(0,y-62)*.20*(1+.7*fbm(x,y,.014))+max(0,abs(x)-52)*.18;d=abs(y-river(x));return z-4.6*math.exp(-(d/4.6)**2)+(.8*math.exp(-((d-9)/4)**2))
pathx=lambda y:-1+6*math.sin(y*.11+.3)*(1 if y<8 else .55)
HZ=f(3,22)
tw_(3,25,HZ-1,5,31,21,'roof',(2.4,0),4,1,(1.9,0));tw_(-7.5,20,HZ-2,3.5,22,16,'roof2',(-2.4,0),3,0,(-1.8,.3));tw_(13.5,19,HZ-2,3.7,19,15,'roof2',(2.2,0),3,0,(1.9,0),True);tw_(-1.5,33,HZ-1,2.7,38,16,'roof',(-3.6,1),4,1,(-2.2,0),True);tw_(12,31,HZ-1,2.5,29,14,'roof2',(3.8,0),3,0,(2,0));tw_(-13.5,11,f(-13,11)-1,3,12,12,'roof',(-1.6,0),2,0,(-1.8,0),True);tw_(19.5,9,f(19,9)-1,3.1,11.5,12,'roof',(1.8,0),2,1,(1.8,0))
with bend(3,20,HZ,0,0,1.5,30,0,.10): m.box('stone',(3,20,HZ-4),(15,11,21));[window(3+o,14.45,HZ+8,0,1.7,4.2) for o in(-4.6,-1.5,1.6,4.7)]
with bend(3,20,HZ+17,1.2,0,2,10): m.gable('roof',(3,20,HZ+17),(12.5,17),9,math.pi/2,1.1,'plaster')
W_=[(-13.5,11),(-5,6.6),(-3.4,6.4)];
for (a,b),(c,d) in(((-13.5,11),(-4.6,6.4)),((7.2,5.6),(19.5,9)),((-13.5,11),(-15,30)),((19.5,9),(22,30))): m.wall(a,b,c,d,7,1.8,min(f(a,b),f(c,d))+.3)
for x in(-3.7,6.3): tw_(x,5.4,f(x,5.4)-1,2.1,11.5,9,'roof2',((-1 if x<0 else 1)*1.0,0),1,0,((-1 if x<0 else 1)*1.5,0))
m.box('stone',(1.3,5.6,f(1,5)-3),(8,3.6,12.5));m.arch(1.3,3.72,f(1.3,4)-.2,4.4,7,0,1.2,'wood');window(1.3,3.7,f(1.3,4)+8.4,0,1.6,1.9)
for x,y,a,q,rm,le in((-17,-10,.5,1.15,'thatch',-.5),(-27,-5,.9,1,'roof2',.6),(13,-9,-.5,1.1,'thatch',.55),(23,-5,-.8,1.05,'roof',-.5),(-24,-17,.35,1.15,'roof2',-.6),(19.5,-17.5,-.35,1.2,'thatch',.6),(-10,-1.5,.25,.85,'roof2',.4),(30,-14,-.6,1,'roof2',.5),(-35,-13,.7,1.1,'thatch',-.4)): cott(x,y,f(x,y)+.2,a,q,rm,le)
def ribb(k,g,ts,w):
    vs=[]
    for t in ts:
        x,y=g(t);x2,y2=g(t+.1);l=math.hypot(x2-x,y2-y);nx,ny=-(y2-y)/l,(x2-x)/l
        for o in(-1,-.5,0,.5,1): X,Y=x+nx*w*o/2,y+ny*w*o/2;vs.append((X,Y,f(X,Y)+.16-.08*abs(o)))
    m.add(k,vs,[(5*i+j+1,5*i+j+6,5*i+j+5,5*i+j) for i in range(len(ts)-1) for j in range(4)],[[(j,i),(j+1,i),(j+1,i+1),(j,i+1)] for i in range(len(ts)-1) for j in range(4)])
ribb('path',lambda t:(pathx(4-t),4-t),np.linspace(0,26,60),4);ribb('path',lambda t:(pathx(4-t),4-t),np.linspace(36,75,70),4.4)
bx=pathx(-27)   # humpback bridge
for i in range(15):
    t=(i-7)/7;y=-27+t*8.2;z=1.2+3.0*math.cos(t*1.45);x=pathx(y)*.4+bx*.6;m.box('path',(x,y,z-1.4),(4.6,1.35,1.4));[m.box('stone',(x+o,y,z-1.4),(.8,1.3,2.9+.25*(i%2))) for o in(-2.6,2.6)]
for o in(-2.75,2.75): m.arch(bx+o,-27,-3.6,7.4,5.8,math.pi/2,.55,'dark','trim')
for y in(-35.5,-18.6):
    for o in(-3.2,3.2): x=pathx(y)*.4+bx*.6+o;z=f(x,y);m.lathe('stone',x,y,[(.9,z-1),(.75,z+3),(1,z+3.2),(1,z+3.6)],8);m.lathe('lamp',x,y,[(.1,z+3.6),(.42,z+3.8),(.42,z+4.6),(.1,z+4.8)],8);m.lathe('dark',x,y,[(.62,z+4.8),(.05,z+5.6)],8)
def tube(k,P,R_,n=9):
    vs=[]
    for i,p in enumerate(P):
        d=(Vector(P[min(i+1,len(P)-1)])-Vector(P[max(i-1,0)])).normalized();u=d.orthogonal().normalized();v=d.cross(u);[vs.append(tuple(Vector(p)+(u*math.cos(6.283*j/n)+v*math.sin(6.283*j/n))*R_[i])) for j in range(n)]
    m.add(k,vs,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(P)-1) for j in range(n)],[[(j/3,i),((j+1)/3,i),((j+1)/3,i+1),(j/3,i+1)] for i in range(len(P)-1) for j in range(n)])
def leafmesh(C,n,sz,k):
    v=[];F=[]
    for _ in range(n):
        x,y,z,r=R.choice(C);d=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized()*r*R.uniform(.8,1.04);p=Vector((x,y,z))+d;a=(Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)))).normalized()*sz;b=a.orthogonal().normalized()*sz*.7;o=len(v);v+=[tuple(p-a),tuple(p+b),tuple(p+a),tuple(p-b)];F.append((o,o+1,o+2,o+3))
    m2=M();m2.p[k]=[v,F,[(0,0)]*len(F)*4];return m2
def oak(x,y,q,k='leaf',n=9000):   # a big twisted storybook oak
    z=f(x,y);P=[(x,y,z-1)]
    for i in range(1,8): t=i/7;P.append((x+q*(.10*math.sin(t*5+x)+.05*t),y+q*.07*math.cos(t*4),z+q*.46*t))
    tube('wood',P,[q*(.13*(1-t)**1.5+.045) for t in np.linspace(0,1,8)]);C=[]
    for i in range(6): a=i*1.05+x;t=P[5+i%3];e=(t[0]+q*.34*math.cos(a),t[1]+q*.30*math.sin(a),t[2]+q*R.uniform(.05,.26));md=((t[0]+e[0])/2,(t[1]+e[1])/2,(t[2]+e[2])/2-q*.03);tube('wood',[t,md,e],[q*.045,q*.03,q*.012],6);C.append((*e,q*R.uniform(.17,.25)))
    C+=[(P[-1][0],P[-1][1],P[-1][2]+q*.22,q*.27),(P[-1][0]+q*.12,P[-1][1]-q*.1,P[-1][2]+q*.05,q*.2)];leafmesh(C,n,q*.017+.06,k).build(mats,'oak')
if V=='hero': oak(-31,-41,27,'leaf',22000);oak(33,-36,20,'leaf2',15000)
else: oak(-34,-30,20,'leaf',14000)
for x,y,q,k in((-40,6,15,'leaf'),(38,8,14,'leaf'),(-33,24,16,'leaf2'),(39,26,16,'leaf'),(-44,-22,14,'leaf'),(46,-14,14,'leaf2')): oak(x,y,q,k,6500)
def ball(k):
    C=[(R.uniform(-1.4,1.4),R.uniform(-1.4,1.4),R.uniform(3.6,6.6),R.uniform(1.3,2)) for _ in range(8)];o=leafmesh(C,3200,.24,k).build(mats,'b')[0];t=M();t.lathe('wood',0,0,[(.5,-1),(.32,1.5),(.25,4.5)],7);return [o]+t.build(mats,'bt')
T=[ball('leaf'),ball('leaf'),ball('leaf2')]
for _ in range(330):
    x,y=R.uniform(-125,125),R.uniform(34,230)
    if math.hypot((x-3)/27,(y-22)/22)<1 or fbm(x,y,.025)<-.16:continue
    for o in T[0 if R.random()<.8 else 2]: inst(o,x,y,f(x,y),R.uniform(1,2),R.random()*6.28)
for _ in range(34):
    a=R.uniform(0,6.28);x,y=3+25*math.cos(a),21+20*math.sin(a)
    if y<12 and abs(x)<17:continue
    for o in T[1]: inst(o,x,y,f(x,y)-.5,R.uniform(.6,1.1),R.random()*6)
G=[]
for i in range(4):
    v=[];F=[]
    for _ in range(90):
        x,y=R.gauss(0,.75),R.gauss(0,.75);h=R.uniform(.35,1.0);a=R.random()*6.28;w=.055;lx,ly=R.uniform(-.35,.35),R.uniform(-.35,.35);o=len(v);v+=[(x-w*math.cos(a),y-w*math.sin(a),0),(x+w*math.cos(a),y+w*math.sin(a),0),(x+lx*.4+w*.7*math.cos(a),y+ly*.4+w*.7*math.sin(a),h*.55),(x+lx*.4-w*.7*math.cos(a),y+ly*.4-w*.7*math.sin(a),h*.55),(x+lx,y+ly,h)];F+=[(o,o+1,o+2,o+3),(o+3,o+2,o+4)]
    q=M();q.p['blade']=[v,F,[(0,0)]*sum(len(z) for z in F)];G.append(q.build(mats,'g')[0])
FL=[]
for k in('fl1','fl2','fl3'):
    q=M()
    for _ in range(7): x,y,h=R.gauss(0,.7),R.gauss(0,.7),R.uniform(.7,1.2);q.lathe('blade',x,y,[(.03,0),(.02,h)],4);q.lathe(k,x,y,[(.03,h-.06),(.2,h),(.17,h+.09),(.03,h+.06)],7)
    FL.append(q.build(mats,'f'))
for _ in range(11500):
    x,y=R.uniform(-55,55),-78+R.random()**1.3*92
    if abs(y-river(x))<4.6 or abs(x-pathx(y))<2.6:continue
    z=f(x,y);inst(R.choice(G),x,y,z-.04,R.uniform(.7,1.5),R.random()*6.28)
    if R.random()<.10 and fbm(x,y,.12)>.02:
        for o in FL[int((fbm(x+90,y,.05)+1)*3)%3]: inst(o,x,y,z,R.uniform(.8,1.4),R.random()*6)
for x,y,q in((-13,-47,1.5),(-15.5,-45.5,1),(-11.2,-49,.8),(15,-44,1.3),(17,-46,.9),(-20,-52,1.1)): z=f(x,y);m.lathe('cream',x,y,[(.42*q,z-.3),(.3*q,z+1.2*q),(.36*q,z+1.7*q)],12);m.lathe('cap',x,y,[(.3*q,z+1.45*q),(1.35*q,z+1.5*q),(1.2*q,z+2.1*q),(.7*q,z+2.65*q),(.05,z+2.85*q)],16);[m.lathe('cream',x+1.0*q*math.cos(a)*.8,y+1.0*q*math.sin(a)*.8,[(.2*q,z+2.05*q),(.17*q,z+2.42*q),(.02,z+2.45*q)],7) for a in(-2.5,-1.5,-.5,.8)]
for _ in range(40): x=R.uniform(-50,50);y=river(x)+R.choice((-1,1))*R.uniform(4.4,6.6);q=R.uniform(.5,1.7);z=f(x,y);m.lathe('rock',x,y,[(q,z-1),(q*1.05,z+q*.3),(q*.7,z+q*.8),(.1,z+q)],7,R.random()*3)
land=terrain(f,330,420,mats['land'],'land',0,85);bpy.ops.mesh.primitive_plane_add(size=300,location=(0,-27,-1.9));bpy.context.object.data.materials.append(mats['water'])
m.build(mats,'c',('cap','wood'))
w=s.world;w.use_nodes=True;N=w.node_tree.nodes;LL=w.node_tree.links.new;tc=N.new('ShaderNodeTexCoord');sp=N.new('ShaderNodeSeparateXYZ');LL(tc.outputs['Generated'],sp.inputs[0]);r1=N.new('ShaderNodeValToRGB');LL(sp.outputs[2],r1.inputs[0]);e=r1.color_ramp.elements;e[0].position=.0;e[0].color=(1,.72,.42,1);e[1].position=.55;e[1].color=(.16,.36,.72,1);q=e.new(.16);q.color=(.95,.78,.62,1);mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1.3,1.3,3.6);LL(tc.outputs['Generated'],mp.inputs[0]);cn=N.new('ShaderNodeTexNoise');cn.inputs['Scale'].default_value=2.1;cn.inputs['Detail'].default_value=7;cn.inputs['Roughness'].default_value=.5;LL(mp.outputs[0],cn.inputs['Vector']);cr=N.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].position=.5;cr.color_ramp.elements[1].position=.66;LL(cn.outputs[0],cr.inputs[0]);mx=N.new('ShaderNodeMix');mx.data_type='RGBA';LL(cr.outputs[0],mx.inputs[0]);LL(r1.outputs[0],mx.inputs[6]);mx.inputs[7].default_value=(1.25,1.0,.78,1);LL(mx.outputs[2],N['Background'].inputs[0]);N['Background'].inputs[1].default_value=.75
sun((.74,.42,-.42),5.2,(1,.76,.46),.03)
s.view_layers[0].use_pass_position=True
if V=='hero': cam((-4,-86,13),(2,8,19.5),32);W,H=1200,1500
else: cam((2,-66,66),(1,4,5),34);W,H=1000,1500
out(f'/home/claude/fab/{V}.exr',int(W*K),int(H*K),SPP,True,'Standard')
