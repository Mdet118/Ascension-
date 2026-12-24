import sys;K_='/home/claude/ascension-/tools/art/realms';sys.path[:0]=[K_,'/home/claude/hubart']
SC,W,SPP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);src_=open(K_+'/fab.py').read()
A=src_[:src_.index("HZ=f(3,22)")].replace("V=sys.argv[1]","V='hero'").replace("K=float(sys.argv[2])","K=1").replace("src=open('/home/claude/cas/full.py').read();exec(src[src.index(\"def nt(name)\"):src.index(\"mats={}\")])","from nodes import *")
def seg(a,b): i=src_.index(a);return src_[i:src_.index(b,i)]
exec(A);P=math.pi
import numpy as np
for k,c in dict(red='c23a24',blue='2f5fb5',night='2b2430',skin='e6b48a',steel='b8c0c8',cream2='fff0d0',teal='2a8f8a',violet='7a52a8',bandit='4a2f38').items(): reg(k,flat(k,hexc(c),.6))
glow('fire','ff7a18',5.5);glow('fire2','ffa838',5)
FC='flag';fl0=M.flag
M.flag=lambda s,x,y,z,h=4,w=2.2,col='flag',a=.3:fl0(s,x,y,z,h,w,FC if col=='flag' else col,a)
exec(seg("def ribb","ribb('path'"));exec(seg("def tube","if V=='hero': oak"));exec(seg("def ball","T=[ball"));exec(seg("G=[]","for _ in range(11500)"))
for o_ in G+[q for l in FL for q in l]: o_.hide_render=True
def man(x,y,q=1,b='blue',a=0,torch=0,shield=1,spear=1,hat='steel'):
    z=f(x,y);C,S=math.cos(a),math.sin(a);T=lambda u,v:(x+(u*C-v*S)*q,y+(u*S+v*C)*q)
    for o in(-.17,.17): m.lathe('night',*T(o,0),[(.13*q,z),(.15*q,z+.62*q)],7)
    m.lathe(b,x,y,[(.42*q,z+.55*q),(.36*q,z+1.0*q),(.33*q,z+1.42*q),(.12*q,z+1.55*q)],10);m.lathe('skin',x,y,[(.05,z+1.5*q),(.24*q,z+1.62*q),(.26*q,z+1.8*q),(.1*q,z+2.0*q)],10);m.lathe(hat,x,y,[(.30*q,z+1.8*q),(.27*q,z+1.98*q),(.05,z+2.2*q)],10)
    hx,hy=T(.48,-.15)
    if spear: m.lathe('wood',hx,hy,[(.045*q,z+.2*q),(.04*q,z+2.9*q)],5);m.lathe('steel',hx,hy,[(.1*q,z+2.85*q),(.01,z+3.25*q)],5)
    if torch: m.lathe('wood',hx,hy,[(.05*q,z+.9*q),(.06*q,z+2.1*q)],5);m.lathe('fire',hx,hy,[(.05*q,z+2.05*q),(.2*q,z+2.3*q),(.03,z+2.85*q)],7)
    if shield: sx,sy=T(-.42,-.22);m.box(b,(sx,sy,z+.75*q),(.62*q,.12*q,.8*q),a);m.box('gold',(*T(-.42,-.31),z+1.05*q),(.2*q,.05*q,.2*q),a)
def banner(x,y,h,b,a=.2,w=2.6): z=f(x,y);m.flag(x,y,z,h,w,b,a)
def brazier(x,y,z): m.lathe('dark',x,y,[(.12,z),(.1,z+.8),(.5,z+1.1),(.6,z+1.4)],9);m.lathe('fire',x,y,[(.45,z+1.35),(.55,z+1.7),(.25,z+2.5),(.03,z+3.1)],9)
def lampl(x,y,z,e,c=(1,.62,.28),r=.4):
    l=bpy.data.lights.new('p','POINT');l.energy=e;l.color=c;l.shadow_soft_size=r;o=bpy.data.objects.new('p',l);o.location=(x,y,z);bpy.context.scene.collection.objects.link(o)
def grassy(n,ok,ar,sc=(.7,1.4),fl=.06):
    for _ in range(n):
        x,y=R.uniform(*ar[:2]),R.uniform(*ar[2:])
        if not ok(x,y): continue
        inst(R.choice(G),x,y,f(x,y)-.04,R.uniform(*sc),R.random()*6.28)
        if R.random()<fl:
            for o in FL[R.randrange(3)]: inst(o,x,y,f(x,y),R.uniform(.8,1.3),R.random()*6)
def trees(n,ok,ar,ks=('leaf','leaf','leaf2'),sc=(1,2)):
    T=[ball(k) for k in ks]
    for l in T:
        for o in l: o.hide_render=True
    for _ in range(n):
        x,y=R.uniform(*ar[:2]),R.uniform(*ar[2:])
        if ok(x,y):
            for o in R.choice(T): inst(o,x,y,f(x,y),R.uniform(*sc),R.random()*6.28)
river=lambda x:-999
SKY=dict(h=(1,.72,.42),m=(.95,.78,.62),t=(.16,.36,.72),c=(1.25,1.0,.78),s=.75);SUN=((.74,.42,-.42),5.2,(1,.76,.46));H=int(W*.66);WM=('cap','wood','red','blue','skin','steel','night','bandit','fire','cream2')
if SC=='waves':
    f=lambda x,y:.9*fbm(x,y,.05)+2.6*math.exp(-((y-16)/11)**2)+max(0,y-60)*.16
    wy=lambda x:14+.012*(x-6)**2
    X=[-46,-30,-14,2,18,34,50]
    for a,b in zip(X,X[1:]): m.wall(a,wy(a),b,wy(b),9.5,2.6,f((a+b)/2,14)-.3)
    for i,x in enumerate(X[1:-1]): tw_(x,wy(x)-.4,f(x,14)-1,3.3,15+(i%2)*3,12+(i%2)*2,('roof','roof2')[i%2],((-1.2,1.0,-.8,1.2,.9)[i],0),2,i%2==0,((-1.4,1.2,-1,1.4,1)[i],0))
    m.arch(10,wy(10)-1.5,f(10,13),5,7.4,0,1.4,'wood');tw_(22,42,3,5,30,19,'roof',(2.4,0),4,1,(1.8,0));tw_(8,40,3,3.6,24,15,'roof2',(-2,0),3,0,(-1.5,0));tw_(34,44,3,3.4,22,15,'roof2',(2,0),3,1,(1.5,0))
    for x in(-24,-8,6.5,13.5,26): z=f(x,14)+9.2;brazier(x,wy(x)-.4,z);lampl(x,wy(x)-3,z+2.6,900)
    for i in range(17):
        x=-38+i*4.6+R.uniform(-.8,.8);z0=f;f_=f;f=lambda a,b,q=f_(x,14)+9.4:q;man(x,wy(x)-.3,1.15,'blue',0,0,0,1);f=f_
    for i in range(38): x=-44+i*2.45;y=2.5+R.uniform(-.8,.8);z=f(x,y);[m.lathe('wood',x+o,y+o*.4,[(.2,z-.5),(.17,z+1.7),(.01,z+2.6)],6) for o in(0,.75)] if abs(x-10)>4 else 0
    n=0
    while n<120:
        x,y=R.uniform(-34,46),-R.random()**.8*46-3
        if abs(x-8)>34+y*.1: continue
        man(x,y,R.uniform(1.0,1.3),R.choice(('red','bandit','bandit')),R.uniform(-.25,.25)+P,R.random()<.42,R.random()<.5,R.random()<.5,R.choice(('night','steel')));n+=1
    for x,y in((-16,-14),(4,-24),(22,-12),(31,-27),(12,-7)): banner(x,y,8.5,'red',.3,3);lampl(x,y-1,4,420)
    for x,y in((-6,-19),(27,-19),(14,-33)): lampl(x,y,3.4,520)
    for bx,by in((-20,-24),(30,-8)):   # stone throwers
        z=f(bx,by)
        for o in(-1.5,1.5): m.box('wood',(bx+o,by,z+.7),(.5,6,.6));tube('wood',[(bx+o,by-1.5,z+1),(bx+o,by,z+4.6),(bx+o,by+1.5,z+1)],[.24]*3,7)
        tube('wood',[(bx,by-4.2,z+2.2),(bx,by,z+4.6),(bx,by+3.4,z+8)],[.26,.3,.18],7);m.lathe('fire',bx,by+3.5,[(.1,z+7.9),(.7,z+8.4),(.1,z+9.4)],9);m.box('rock',(bx,by-4.4,z+1.2),(1.8,1.6,1.6))
        for o in(-2.1,2.1):
            for w_ in(-2,2): m.lathe('wood',bx+o,by+w_,[(.1,z),(.1,z+.1)],6)
    trees(90,lambda x,y:y>58,(-110,120,58,170),('leaf','leaf2'),(1.2,2.4));grassy(4200,lambda x,y:True,(-48,56,-52,12),(.6,1.2),.01)
    SKY=dict(h=(1,.36,.16),m=(.62,.26,.34),t=(.05,.07,.22),c=(.8,.36,.32),s=.62);SUN=((.62,-.55,-.34),1.7,(1,.46,.30));C_=((-14,-62,13.5),(6,14,9),31)
elif SC=='multi':
    hill=lambda x,y:sum(11*math.exp(-(((x-c)/15)**4+((y-20)/16)**4)) for c in(-30,34));f=lambda x,y:hill(x,y)+1.2*fbm(x,y,.05)+max(0,y-60)*.2-5*math.exp(-((x-2-3*math.sin(y*.08))/5.5)**2)
    for c,s_,a,b,fl in((-30,1,'roof','roof','blue'),(34,-1,'roof2','roof2','red')):
        Z=f(c,20);FC=fl;tw_(c,24,Z-1,4.8,25,18,a,(1.6*s_,0),4,1,(1.6*s_,0));tw_(c-9,20,Z-2,3.2,17,14,b,(-1.6,0),3,1,(-1.3,0));tw_(c+9,20,Z-2,3.2,17,14,b,(1.6,0),3,1,(1.3,0));m.wall(c-9,16,c+9,16,8,2,Z-1);m.arch(c,14.9,Z-1,4,6.4,0,1.2,'wood');
        for i in range(34): col_,row=i%7,i//7;x=c*.42+s_*(col_*1.9-6)+(0 if s_>0 else 3);y=-14-row*2.3;man(x,y,1.35,fl,-P/2*s_*-1 if 0 else (P/2 if s_>0 else -P/2),0,1,1)
        for x,y in((c*.42-3,-12),(c*.42+5,-13)): banner(x,y,10,fl,0 if s_>0 else P,3.6)
    river=lambda x:-999;bx=2
    for i in range(23): t=(i-11)/11;x=bx+t*11;y=-19+0;z=1.0+3.1*math.cos(t*1.4);m.box('path',(x,y,z-1.4),(1.1,6,1.4));[m.box('stone',(x,y+o,z-1.4),(1.05,.8,2.7+.25*(i%2))) for o in(-3.2,3.2)]
    m.box('stone',(bx,-19,-6),(17,5.45,7.6));m.box('stone',(bx,-19,-6),(11.5,5.7,8.9));m.arch(bx,-22.0,-4.4,7.2,6.0,0,.7,'dark','trim')
    oak(-52,-26,22,'leaf',15000);oak(58,-22,20,'leaf2',13000);trees(210,lambda x,y:y>42 and True,(-130,130,42,210));grassy(6500,lambda x,y:abs(x-2-3*math.sin(y*.08))>5.5,(-52,56,-52,8),(.7,1.4),.10)
    SKY=dict(h=(1,.70,.36),m=(.36,.60,.98),t=(.06,.20,.60),c=(1.35,1.12,.92),s=.8);SUN=((.72,.40,-.34),6.2,(1,.74,.42));C_=((2,-70,15),(2,14,14),30);WM+=('flag',)
elif SC=='store':
    f=lambda x,y:.35*fbm(x,y,.08)+max(0,y-30)*.1
    for x,y,a,q,rm,le in((-15,17,.22,1.35,'roof',-.5),(0,20,.0,1.5,'roof2',.4),(15,17,-.22,1.35,'thatch',.5),(-28,13,.45,1.3,'roof2',-.4),(28,13,-.45,1.3,'roof',.4)): cott(x,y,f(x,y),a,q,rm,le)
    ribb('path',lambda t:(t*2-40,1.0+0*t),np.linspace(0,40,60),19)
    def stall(x,y,a,c1,goods):
        z=f(x,y)+.1;C,S=math.cos(a),math.sin(a);T=lambda u,v:(x+u*C-v*S,y+u*S+v*C)
        for u in(-3,3):
            for v,h in((-1.4,3.9),(1.6,5.0)): m.lathe('wood',*T(u,v),[(.17,z-.3),(.13,z+h)],7)
        m.box('wood',(*T(0,-.8),z),(6.4,1.8,1.7),a);m.box(c1,(*T(0,-1.75),z+.15),(6.5,.1,1.35),a);m.box('wood',(*T(0,-.8),z+1.7),(6.8,2.1,.18),a)
        for i in range(8):   # a striped cloth with a scalloped edge
            u0,u1=-3.6+i*.9,-2.7+i*.9;k=c1 if i%2 else 'cream2';vs=[];n=7
            for j in range(n):
                t=j/(n-1);v=2.0-4.4*t;zz=z+5.25-1.55*t-.35*math.sin(P*t)
                for u in(u0,u1): vs.append((*T(u,v),zz))
            o_=len(vs);vs+=[(*T(u0,-2.42),z+3.68),(*T(u1,-2.42),z+3.68),(*T(u1,-2.46),z+3.2),(*T((u0+u1)/2,-2.46),z+2.95),(*T(u0,-2.46),z+3.2)];m.add(k,vs,[(2*j,2*j+1,2*j+3,2*j+2) for j in range(n-1)]+[tuple(range(o_,o_+5))],[[(0,0)]*4]*(n-1)+[[(0,0)]*5])
        for u in(-2.6,2.6): X,Y=T(u,-2.1);m.lathe('dark',X,Y,[(.03,z+3.5),(.03,z+3.0)],5);m.lathe('fire2',X,Y,[(.05,z+2.35),(.26,z+2.5),(.26,z+2.9),(.05,z+3.05)],9);m.lathe('dark',X,Y,[(.32,z+3.0),(.04,z+3.3)],9);lampl(X,Y-.6,z+2.7,150)
        lampl(*T(0,.2),z+3.3,190)
        q=z+1.9
        if goods=='gold':
            X,Y=T(0,-.8);m.box('wood',(X,Y,q),(2.3,1.3,.95),a);m.box('gold',(X,Y,q+.85),(2.0,1.05,.25),a)
            for o in(-.8,.8): m.box('gold',(*T(o,-.8),q-.02),(.18,1.36,1.0),a)
            for _ in range(60): u,v=R.gauss(0,.65),R.gauss(-.8,.32);m.lathe('gold',*T(max(-1,min(1,u)),v),[(.16,q+1.05+R.random()*.3),(.16,q+1.13+R.random()*.3)],9)
            for u in(-2.3,2.3): m.lathe('gold',*T(u,-.8),[(.3,q),(.12,q+.3),(.12,q+.55),(.42,q+.95),(.5,q+1.35)],14)
        if goods=='cloth':
            for i,k in enumerate(('blue','red','teal','violet','gold','blue')): u=-2.5+i*1.0;m.lathe(k,*T(u,-.6),[(.3,q),(.32,q+1.3),(.05,q+1.35)],12)
            for i,k in enumerate(('teal','cream2','violet')): X,Y=T(-1.9+i*1.9,1.5);m.box(k,(X,Y,z+2.4),(1.5,.08,2.4),a)
        if goods=='shield':
            for i,k in enumerate(('red','blue','teal')): X,Y=T(-2+i*2,-.7);m.box(k,(X,Y,q),(1.15,.2,1.5),a);m.box('gold',(*T(-2+i*2,-.83),q+.45),(.42,.1,.6),a)
            for i in range(4): m.lathe('steel',*T(-2.4+i*1.6,1.3),[(.05,z+2),(.06,z+4),(.01,z+4.5)],6);m.lathe('steel',*T(-1.0+i*1.3,-1.35),[(.33,q),(.34,q+.3),(.05,q+.62)],12)
    stall(0,2.5,0,'red','gold');stall(-10.5,4,.28,'blue','cloth');stall(10.5,4,-.28,'teal','shield')
    for x,y,q in((-5.4,.3,1),(-4.5,-.6,.8),(5.2,0,1),(6.1,-.9,.75),(4.4,-1.0,.6)): z=f(x,y);m.lathe('wood',x,y,[(.6*q,z),(.78*q,z+.7*q),(.6*q,z+1.5*q)],14);[m.lathe('steel',x,y,[(.72*q,z+h*q),(.8*q,z+h*q+.05),(.72*q,z+h*q+.12)],14,0,False) for h in(.3,1.05)]
    for x,y,b,a in((-3.2,-2.4,'violet',P),(3.4,-1.9,'teal',P+.3),(-8,-.8,'red',P+.2),(8.6,-.5,'blue',P-.2)): man(x,y,1.35,b,a,0,0,0,'wood')
    for i in range(22):   # a string of lights between the roofs
        t=i/21;x=-17+34*t;zz=10.4-2.6*math.sin(P*((t*2)%1));m.lathe('fire2',x,8.6,[(.02,zz-.22),(.17,zz-.05),(.02,zz+.15)],8)
    tube('dark',[(-17+34*i/42,8.6,10.55-2.6*math.sin(P*((i/21)%1))) for i in range(43)],[.035]*43,5)
    trees(60,lambda x,y:True,(-80,80,34,100),('leaf','leaf2'),(1.4,2.4));oak(-24,2,13,'leaf',9000);oak(25,1,12,'leaf2',8000);grassy(1500,lambda x,y:y>11 or y<-9.5,(-30,30,-14,16),(.6,1),.12)
    SKY=dict(h=(.98,.48,.26),m=(.52,.30,.44),t=(.05,.08,.26),c=(.7,.42,.42),s=.42);SUN=((.6,.5,-.3),1.1,(1,.56,.40));C_=((0,-21,6.2),(0,6,4.3),30)
land=terrain(f,330,420,mats['land'],'land',0,85)
if SC=='multi': bpy.ops.mesh.primitive_plane_add(size=300,location=(0,-27,-2.6));bpy.context.object.data.materials.append(mats['water'])
m.build(mats,'c',WM)
wl=seg("w=s.world","sun((.74")
for a_,b_ in(("(1,.72,.42,1)",'h'),("(.16,.36,.72,1)",'t'),("(.95,.78,.62,1)",'m'),("(1.25,1.0,.78,1)",'c')): wl=wl.replace(a_,str((*SKY[b_],1)))
exec(wl);N['Background'].inputs[1].default_value=SKY['s'];sun(*SUN,.03);cam(*C_)
s=bpy.context.scene;s.view_settings.look='None'
out(f'/home/claude/hubart/{SC}.png',W,H,SPP,False,'AgX','AgX - Medium High Contrast' if 0 else None,.25)
