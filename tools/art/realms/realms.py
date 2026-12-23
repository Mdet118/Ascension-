# Eight pictures for the arrival screen, one for each realm, from the same crooked-castle kit as the title picture (fab.py).
# python3 realms.py REALM SCALE SAMPLES
import sys;sys.path.insert(0,'/home/claude/realms')
RM=sys.argv[1];src_=open('/home/claude/fab/fab.py').read()
A=src_[:src_.index("HZ=f(3,22)")].replace("V=sys.argv[1]","V='hero'")
def seg(a,b): i=src_.index(a);return src_[i:src_.index(b,i)]
COL=dict(roof=('5d6f9c','40507d','1c2036'),roof2=('b8593a','94402c','3a1a14'),stone=('c9b48f','a8977c'),leaf=('2f6b27','6fa53a','b9c94c'),leaf2=('b0522a','e08a35','f3bd55'),blade=('4d8f2f','93bd46','c9cf66'),land=('4f8a2c','9fbf48'),flag='2f5fb5',thatch=('8a6427','e0b452'),path=('d8bf90','b89c70'),win='ffb545')
SKY=dict(h=(1,.72,.42),m=(.95,.78,.62),t=(.16,.36,.72),c=(1.25,1.0,.78),s=.75);SUN=((.74,.42,-.42),5.2,(1,.76,.46))
C2={ 'aldmere':dict(roof=('4a74c8','3558a4','1a2450'),roof2=('e0b03c','c08f28','5a3f10'),blade=('a98a2c','e0bd4a','f2dc84'),land=('a08a34','d9bf58'),flag='f0c040'),
 'vellmark':dict(roof=('5f7f96','486476','20303c'),roof2=('a8433a','84302c','3a1414'),stone=('a9adb8','868c9c'),leaf=('dfeaf4','f4f8fc','ffffff'),leaf2=('2c5a52','4a7f72','dfeaf4'),land=('dfe9f3','ffffff'),blade=('cfdcea','eef4fa','ffffff'),flag='d8dde6',path=('b9c4d2','97a3b5'),thatch=('c8d4e2','f6faff'),win='ffa53a'),
 'highcairn':dict(roof=('5d8a5a','44693f','1c3020'),roof2=('8a7a6a','6c5e52','2c2620'),stone=('b4b2ac','8f908c'),land=('4d8044','8fb35a'),blade=('3f8040','7fae52','b9cc7a'),leaf2=('6a5aa0','9a7cc4','c9a8e0'),flag='4f8a4a'),
 'thornwood':dict(roof=('4f8a3c','3a6a2c','18300f'),roof2=('a86a34','84502a','361c0c'),stone=('8a6238','6c4a2a'),land=('2f6a34','5f9a3c'),blade=('2c7a3a','58a848','9fd06a'),leaf=('1f5a2c','4a8f3a','8fbf4c'),flag='6a8f2c',plaster=1),
 'emberfell':dict(roof=('5a4a52','42343c','160f14'),roof2=('c8482a','9a3020','341010'),stone=('7c706c','5c5250'),land=('4a3c38','7a645a'),blade=('6a4a34','a0683a','d8923c'),leaf=('5a3a2a','8a5030','c87a34'),leaf2=('a03a20','d86a28','f2a43c'),flag='d8432a',win='ff8a2a',path=('8a7668','6c5a50')),
 'kharaz':dict(roof=('2fa0a0','1f7c82','0c3438'),roof2=('e0a83a','bd8526','5a3a0c'),stone=('ecd09a','d2b078'),land=('e2bc74','f6dda0'),blade=('b8a050','d8c070','ecdc98'),flag='d2452e',thatch=('c08a40','f0c878'),path=('f4e0b0','d8bc84')),
 'saltreach':dict(roof=('2f8f9c','21707c','0c2c34'),roof2=('e8785a','c45a42','4a1c14'),stone=('e4dcc8','c4bba6'),land=('d8c68c','a4bc5c'),blade=('6fa03c','a8c858','dce08c'),flag='f4f0e0'),
 'fenmoor':dict(roof=('7a5aa4','5c4284','221634'),roof2=('6a8a6c','4c6a50','1c2c20'),stone=('9a9a86','7a7c6a'),land=('4a6a44','7c9458'),blade=('4a7a4a','86a458','c2c878'),leaf=('3c6448','6f9464','a8b878'),leaf2=('7a6a3a','b09a4c','d8c878'),flag='8a6ab8',win='ffd05a')}[RM]
K_={**COL,**C2}
def sub(a,b):
    global A
    assert a in A,a;A=A.replace(a,b)
q=K_['roof'];sub("tile('roof','5d6f9c','40507d','1c2036')","tile('roof','%s','%s','%s')"%q);q=K_['roof2'];sub("tile('roof2','b8593a','94402c','3a1a14')","tile('roof2','%s','%s','%s')"%q)
q=K_['stone'];sub("stone('stone','c9b48f','a8977c'","stone('stone','%s','%s'"%q);q=K_['thatch'];sub("(.3,'8a6427'),(.7,'e0b452')","(.3,'%s'),(.7,'%s')"%q);q=K_['path'];sub("'d8bf90','b89c70'","'%s','%s'"%q)
q=K_['leaf'];sub("(.3,'2f6b27'),(.55,'6fa53a'),(.75,'b9c94c')","(.3,'%s'),(.55,'%s'),(.75,'%s')"%q);q=K_['leaf2'];sub("(.3,'b0522a'),(.55,'e08a35'),(.75,'f3bd55')","(.3,'%s'),(.55,'%s'),(.75,'%s')"%q);q=K_['blade'];sub("(.3,'4d8f2f'),(.6,'93bd46'),(.75,'c9cf66')","(.3,'%s'),(.6,'%s'),(.75,'%s')"%q)
q=K_['land'];sub("'4f8a2c','9fbf48'","'%s','%s'"%q);sub("hexc('2f5fb5')","hexc('%s')"%K_['flag']);sub("'win','ffb545',3.2","'win','%s',3.2"%K_['win'])
if RM in('vellmark','kharaz','emberfell','saltreach'): sub("c,'6f8f35')","c,'%s')"%{'vellmark':'f4f8ff','kharaz':'f2dcab','emberfell':'3a302e','saltreach':'f2ecd8'}[RM]);sub("'7d8f3f'","'%s'"%{'vellmark':'f2f7ff','kharaz':'9adcd0','emberfell':'2c2428','saltreach':'8fd0c8'}[RM])
if RM=='vellmark': sub("(.3,'6a7a50'),(.7,'ffffff')","(.3,'c4d2e6'),(.7,'ffffff')");sub("c,'9a8a70')","c,'8a93a6')")
if RM=='kharaz': sub("(.3,'6a7a50'),(.7,'ffffff')","(.3,'d8b888'),(.7,'ffffff')")
if RM=='emberfell': sub("'d8bf90','b89c70'" if 0 else "'8a7048'","'2c2422'")
exec(A);P=math.pi
glow('lava','ff4a10',3.2);glow('fire','ffd27a',9);reg('snow',flat('snow',hexc('f4f8ff'),.7));reg('green',flat('green',hexc('6fa04a'),.8));reg('violet',flat('violet',hexc('8a62c0'),.7));reg('sail',flat('sail',hexc('fff4dc'),.8));reg('grey',stone('grey','a8a8a2','85868a','5c5c60',4,3,.9))
exec(seg("def ribb","ribb('path'"));exec(seg("def tube","if V=='hero': oak"));exec(seg("def ball","T=[ball"))
flower=.10;grass=11500;caps=[];riverrocks=0;walls=True
def pine(sn=1):
    t=M();t.lathe('wood',0,0,[(.45,-1),(.3,2)],7)
    with_=[];z=1.4
    for i in range(5):
        r=2.7*(1-i/5.6);t.lathe('leaf2',0,0,[(r,z),(r*.55,z+1.3),(r*.18,z+2.3)],11,i,False)
        if sn: t.lathe('snow',0,0,[(r*.86,z+.42),(r*.5,z+1.5),(r*.12,z+2.5)],11,i,False)
        z+=1.55
    return t.build(mats,'p')
def many(T,n,area,ok=lambda x,y:True,sc=(1,2)):
    for _ in range(n):
        x,y=R.uniform(*area[:2]),R.uniform(*area[2:])
        if math.hypot((x-3)/27,(y-22)/22)<1.02 or not ok(x,y): continue
        for o in R.choice(T): inst(o,x,y,f(x,y)-.1,R.uniform(*sc),R.random()*6.28)
def dome(x,y,z,r,h,k='roof',lean=(0,0),flag=0,wins=3):
    H=h+r*3.4
    with bend(x,y,z+h*.3,*lean,1.4,H):
        m.lathe('stone',x,y,[(r*1.4,z-5),(r*1.32,z),(r*1.05,z+h*.2),(r*.95,z+h*.6),(r,z+h*.85)],22,0,False)
        n=max(8,int(r*4))
        for i in range(n): a=6.283*i/n;m.arch(x+r*1.0*math.cos(a),y+r*1.0*math.sin(a),z+h*.70,r*.38,h*.12+.8,a+P/2,.4,'win' if i%2 else 'dark','trim')
        for zz in(z+h*.62,z+h*.87): m.lathe('gold',x,y,[(r,zz),(r+.3,zz+.06),(r+.3,zz+.4),(r,zz+.5)],22,0,False)
        m.lathe('stone',x,y,[(r*1.02,z+h*.86),(r*1.12,z+h*.93),(r*1.12,z+h)],22,0,True)
        b=z+h;m.lathe(k,x,y,[(r*.88,b-.1),(r*1.12,b+r*.35),(r*1.24,b+r*.85),(r*1.08,b+r*1.45),(r*.72,b+r*1.95),(r*.36,b+r*2.4),(r*.12,b+r*2.95),(.05,b+r*3.3)],24,0,False);m.lathe('gold',x,y,[(.1,b+r*3.0),(.5,b+r*3.3),(.12,b+r*3.6),(.4,b+r*3.85),(.04,b+r*4.3)],10)
        for i in range(wins): a=-1.57+R.uniform(-.6,.6);window(x+r*.97*math.cos(a),y+r*.97*math.sin(a),z+h*(.18+.16*i),a+P/2,r*.3,r*.6)
        if flag: m.flag(x,y,b+r*4.1,3.4,3.2)
def lamppost(x,y,h=3): z=f(x,y);m.lathe('wood',x,y,[(.25,z-1),(.16,z+h)],7);m.lathe('fire',x,y,[(.1,z+h),(.5,z+h+.25),(.5,z+h+1),(.1,z+h+1.3)],8);m.lathe('dark',x,y,[(.7,z+h+1.3),(.05,z+h+2)],8)
def toad(x,y,q,k='cap'):
    z=f(x,y)
    with bend(x,y,z,.4*q,0,1.5,3*q): m.lathe('cream',x,y,[(.42*q,z-.3),(.3*q,z+1.2*q),(.36*q,z+1.7*q)],12);m.lathe(k,x,y,[(.3*q,z+1.45*q),(1.35*q,z+1.5*q),(1.2*q,z+2.1*q),(.7*q,z+2.65*q),(.05,z+2.85*q)],20);[m.lathe('cream',x+.8*q*math.cos(a),y+.8*q*math.sin(a),[(.2*q,z+2.05*q),(.17*q,z+2.42*q),(.02,z+2.45*q)],7) for a in(-2.5,-1.5,-.5,.8,2)]
def gate(k='roof2'):
    for x in(-3.7,6.3): tw_(x,5.4,f(x,5.4)-1,2.1,11.5,9,k,((-1 if x<0 else 1)*1.0,0),1,0,((-1 if x<0 else 1)*1.5,0))
    m.box('stone',(1.3,5.6,f(1,5)-3),(8,3.6,12.5));m.arch(1.3,3.72,f(1.3,4)-.2,4.4,7,0,1.2,'wood');window(1.3,3.7,f(1.3,4)+8.4,0,1.6,1.9)
def keep(k='roof',w=15,h=21,x=3):
    with bend(x,20,HZ,0,0,1.5,30,0,.10): m.box('stone',(x,20,HZ-4),(w,11,h));[window(x+o,14.45,HZ+h-13,0,1.7,4.2) for o in(-4.6,-1.5,1.6,4.7)]
    with bend(x,20,HZ+h-4,1.2,0,2,10): m.gable(k,(x,20,HZ+h-4),(w-2.5,17),9,P/2,1.1,'plaster')
def curtain(h=7):
    for (a,b),(c,d) in(((-13.5,11),(-4.6,6.4)),((7.2,5.6),(19.5,9)),((-13.5,11),(-15,30)),((19.5,9),(22,30))): m.wall(a,b,c,d,h,1.8,min(f(a,b),f(c,d))+.3)
def homes(L):
    for x,y,a,q,rm,le in L: cott(x,y,f(x,y)+.2,a,q,rm,le)
def road(k='path'): ribb(k,lambda t:(pathx(4-t),4-t),np.linspace(0,26,60),4);ribb(k,lambda t:(pathx(4-t),4-t),np.linspace(26,75,90),4.4)
def mountains(L,k,cap=None):
    for x,y,r,h in L:
        z=f(x,y)-6;pr=[(r,z),(r*.72,z+h*.28),(r*.46,z+h*.55),(r*.2,z+h*.82),(.3,z+h)]
        with bend(x,y,z+h*.3,h*.16*(1 if x>0 else -1),0,1.8,h*.7):
            m.lathe(k,x,y,pr,11,x)
            if cap: m.lathe(cap,x,y,[(r*.36,z+h*.665),(r*.26,z+h*.77),(r*.13,z+h*.9),(.4,z+h+.5)],11,x)
river=lambda x:-999
river0=lambda x:-27+4*math.sin(x*.07+.6)
HL=[(-17,-10,.5,1.15,'thatch',-.5),(-27,-5,.9,1,'roof2',.6),(15,-9,-.5,1.1,'thatch',.55),(25,-5,-.8,1.05,'roof',-.5),(-25,-19,.35,1.15,'roof2',-.6),(21,-18,-.35,1.2,'thatch',.6),(31,-14,-.6,1,'roof2',.5)]
if RM=='aldmere':   # river land: gold wheat, a white town on the water, the old crown over the gate
    river=river0;HZ=f(3,22);tw_(3,25,HZ-1,5.6,36,20,'roof2',(0,0),4,1,(1.5,0));tw_(-9,22,HZ-2,3.7,25,16,'roof',(-2.6,0),3,1,(-1.8,0));tw_(15,22,HZ-2,3.7,25,16,'roof',(2.6,0),3,1,(1.8,0));tw_(-4,33,HZ-1,2.6,34,14,'roof',(-3,1),3,0,(-2,0),True);tw_(11,33,HZ-1,2.6,34,14,'roof',(3,1),3,0,(2,0),True);tw_(-14.5,11,f(-14,11)-1,3,13,12,'roof2',(-1.4,0),2,0,(-1.6,0));tw_(20.5,10,f(20,10)-1,3,13,12,'roof2',(1.4,0),2,0,(1.6,0));keep('roof');curtain();gate('roof')
    homes(HL);ribb('path',lambda t:(pathx(4-t),4-t),np.linspace(0,26,60),4);ribb('path',lambda t:(pathx(4-t),4-t),np.linspace(36,75,70),4.4);exec(seg("bx=pathx(-27)","def tube"))
    oak(-32,-40,24,'leaf',18000);T=[ball('leaf'),ball('leaf2')];many(T,300,(-125,125,36,230));flower=.05
    for i in range(16): x=R.uniform(16,42);y=R.uniform(-66,-40);z=f(x,y);m.lathe('thatch',x,y,[(1.0,z),(.45,z+1.3),(1.1,z+2.5),(.2,z+2.3)],10)
elif RM=='vellmark':
    HZ=f(3,22);tw_(3,26,HZ-1,5,34,24,'roof',(2,0),4,1,(1.6,0),True);tw_(-9,21,HZ-2,3.4,20,18,'roof2',(-2.6,0),3,0,(-1.8,0),True);tw_(15,20,HZ-2,3.4,22,18,'roof2',(2.4,0),3,1,(1.8,0),True)
    for x,y,q,a in((-8,8,2.1,.35),(15,8,2.1,-.35)): cott(x,y,f(x,y),a,q,'thatch',.3)
    keep('thatch',17,17);curtain(6);gate('roof');homes([(-20,-12,.5,1.35,'thatch',-.4),(-31,-6,.8,1.15,'thatch',.4),(19,-11,-.5,1.35,'thatch',.4),(31,-7,-.8,1.15,'thatch',-.4),(-27,-24,.35,1.3,'thatch',-.4),(24,-24,-.35,1.3,'thatch',.4)]);road()
    T=[pine(),pine()];many(T,260,(-125,125,36,220),sc=(1,2.4));many(T,34,(-52,-16,-58,8),lambda x,y:abs(x-pathx(y))>9 and all(math.hypot(x-a[0],y-a[1])>8 for a in((-20,-12),(-31,-6),(-27,-24))),(1.1,2));many(T,30,(20,54,-52,8),lambda x,y:all(math.hypot(x-a[0],y-a[1])>8 for a in((19,-11),(31,-7),(24,-24))),(1.1,2));[inst(o,-31,-49,f(-31,-49),3.0,1) for o in T[0]]
    mountains([(-90,190,60,90),(70,210,70,105),(-10,250,70,80),(150,200,60,85)],'grey','snow');grass=700;flower=0;[lamppost(x,y) for x,y in((-8,-30),(8,-22),(-9,-46),(9,-40))]
    SKY=dict(h=(.98,.80,.72),m=(.62,.72,.92),t=(.10,.20,.48),c=(1.0,.98,1.1),s=.85);SUN=((.74,.42,-.36),3.8,(1,.84,.70))
    for i in range(11): x=R.gauss(-13,3);y=R.gauss(-50,2.5)
elif RM=='highcairn':
    hill=lambda x,y:20*math.exp(-(((x-3)/24)**4+((y-24)/20)**4));HZ=f(3,22);tw_(3,26,HZ-1,6,25,18,'roof',(-2,0),3,1,(-1.8,0));tw_(-9,20,HZ-2,4.2,17,14,'roof2',(-2,0),2,0,(-1.8,0));tw_(15,20,HZ-2,4.4,15,15,'roof',(2,0),2,1,(1.8,0));tw_(10,32,HZ-1,2.8,27,14,'roof2',(3,0),3,0,(2,0));keep('roof',15,14);curtain(8);gate('roof2');homes([(-22,-6,.6,1.1,'thatch',-.5),(-33,-1,.9,1,'roof',.5),(24,-6,-.6,1.1,'thatch',.5),(35,-2,-.8,1,'roof',-.5)]);road()
    for i in range(9):   # the nine stones, a ring before the hill
        a=6.283*i/9+.35;x,y=2+21*math.cos(a),-33+12*math.sin(a);z=f(x,y);h=R.uniform(8,11)*(1.05 if y<-33 else 1)
        with bend(x,y,z,R.uniform(-1.4,1.4),0,1.4,h,R.uniform(-.2,.2)): q_=R.uniform(.9,1.15);m.lathe('grey',x,y,[(1.75*q_,z-1),(1.95*q_,z+h*.12),(1.7*q_,z+h*.4),(1.55*q_,z+h*.7),(1.1*q_,z+h*.9),(.35,z+h)],8,R.random()*3);m.lathe('leaf',x+.3,y-.2,[(2.6,z-.5),(2.1,z+.5),(.2,z+1.0)],9);[m.lathe('win',x,y,[(1.72*q_,z+h*u),(1.80*q_,z+h*u+.12),(1.72*q_,z+h*u+.3)],8,0,False) for u in(.42,)]
    T=[ball('leaf'),ball('leaf2')];many(T,150,(-125,125,40,200));mountains([(-85,170,70,95),(80,190,75,120),(0,240,90,130),(150,170,60,80),(-160,190,70,90)],'grey','snow');oak(-37,-44,19,'leaf2',14000);flower=.14
    SKY=dict(h=(.96,.86,.80),m=(.72,.80,.92),t=(.16,.34,.66),c=(1.1,1.05,1.05),s=.85)
elif RM=='thornwood':   # halls in and round giant trees
    HZ=f(3,22)
    for x,y,q in((3,27,46),(-16,24,34),(22,24,36)): oak(x,y,q,'leaf',30000)
    for x,y,r,h,ro,k,le,fl in((3,13,4.2,25,17,'roof',(1.5,0),1),(-10,14,3.2,17,14,'roof2',(-2,0),0),(15.5,14,3.2,19,14,'roof2',(2,0),1),(-18,8,2.6,12,11,'roof',(-1.5,0),0),(24,8,2.6,12,11,'roof',(1.5,0),0)): tw_(x,y,f(x,y)-1,r,h,ro,k,le,3,fl,(le[0]*.9,0),True)
    for (x,y,z),(X,Y,Z) in(((-9,13,HZ+9),(1,12,HZ+11)),((5,12,HZ+11),(14,13,HZ+10)),((-17,8,HZ+2),(-11,13,HZ+5)),((17,13,HZ+6),(23,8,HZ+2))):
        for i in range(12): t=(i+.5)/12;m.box('wood',(x+(X-x)*t,y+(Y-y)*t,z+(Z-z)*t-2.2*math.sin(P*t)),(1.0,2,.3),math.atan2(Y-y,X-x));[m.box('wood',(x+(X-x)*t,y+(Y-y)*t+o,z+(Z-z)*t-2.2*math.sin(P*t)),(.14,.14,1.5)) for o in(-1,1)]
    homes([(-21,-12,.5,1.1,'roof',-.6),(20,-12,-.5,1.1,'roof',.6),(31,-6,-.8,1,'roof2',-.5)]);road()
    oak(-32,-40,29,'leaf',24000);oak(36,-36,24,'leaf',18000);T=[ball('leaf'),ball('leaf'),ball('leaf2')];many(T,380,(-110,110,30,170),sc=(1.4,2.8))
    caps=[(-13,-46,2.6,'cap'),(-17.5,-43,1.7,'cap'),(-9,-49,1.3,'violet'),(16,-42,2.3,'violet'),(20.5,-45,1.4,'cap'),(12,-47,1.0,'cap'),(-24,-22,2.4,'violet'),(27,-22,2.8,'cap')];[lamppost(x,y) for x,y in((-8,-26),(8,-20),(-9,-38))]
    for _ in range(90): x,y=R.uniform(-40,40),R.uniform(-60,6);z=f(x,y)+R.uniform(1.5,14);m.lathe('fire',x,y,[(.02,z),(.11,z+.1),(.02,z+.2)],6)
    SKY=dict(h=(1,.86,.52),m=(.80,.88,.62),t=(.20,.46,.56),c=(1.2,1.1,.8),s=.72);SUN=((.74,.42,-.42),5.6,(1,.84,.5))
elif RM=='emberfell':
    hill=lambda x,y:12*math.exp(-(((x-3)/25)**4+((y-22)/21)**4));river=river0;HZ=f(3,22);tw_(3,26,HZ-1,6,28,17,'roof',(1.5,0),4,1,(1.6,0));tw_(-9.5,20,HZ-2,4.4,20,14,'roof2',(-2,0),3,0,(-1.7,0));tw_(16,19,HZ-2,4.6,17,15,'roof2',(2,0),3,1,(1.7,0));tw_(-15,10,f(-15,10)-1,3.4,11,10,'roof',(-1.3,0),2,0,(-1.5,0));tw_(21,9,f(21,9)-1,3.4,11,10,'roof',(1.3,0),2,0,(1.5,0));keep('roof2',16,17);curtain(8);gate('roof')
    for x,y,h in((-5,30,30),(11,30,33),(-26,2,13),(30,2,14)):   # forge chimneys
        z=f(x,y)
        with bend(x,y,z,2,0,1.6,h): m.lathe('stone',x,y,[(2.3,z-2),(1.6,z+h*.5),(1.4,z+h*.9),(1.9,z+h*.93),(1.9,z+h)],12,0,False);m.lathe('lava',x,y,[(1.5,z+h*.96),(.05,z+h*.97)],12)
    homes([(a,b,c,d,'roof' if i%2 else 'roof2',e) for i,(a,b,c,d,_,e) in enumerate(HL)]);ribb('path',lambda t:(pathx(4-t),4-t),np.linspace(0,26,60),4);ribb('path',lambda t:(pathx(4-t),4-t),np.linspace(36,75,70),4.4);exec(seg("bx=pathx(-27)","def tube"));mats['water']=mats['lava']
    x,y,r,h=-52,205,95,125;z=f(x,y)-20
    m.lathe('rock',x,y,[(r,z),(r*.62,z+h*.35),(r*.38,z+h*.65),(r*.23,z+h*.93),(r*.21,z+h),(r*.12,z+h*.94)],22,1,False);m.lathe('lava',x,y,[(r*.2,z+h*.985),(.1,z+h*.98)],22)
    for a,w in((-1.35,.12),(-1.9,.09),(-.95,.08),(-2.4,.07)): tube('lava',[(x+rr*1.01*math.cos(a+.16*math.sin(j*1.7+a*5)),y+rr*1.01*math.sin(a+.16*math.sin(j*1.7+a*5)),z+zz) for j,(rr,zz) in enumerate([(r*.215,h*.99),(r*.30,h*.80),(r*.40,h*.62),(r*.52,h*.46),(r*.66,h*.31),(r*.8,h*.19)])],[r*w*q for q in(.34,.16,.22,.12,.17,.05)],7)
    for i in range(26):
        t=i/25;q=9+34*t;cx,cy,cz=x+40*t+R.gauss(0,8*t+2),y-10,z+h+8+70*t**.8;mm_=reg if 0 else None;o_=len(m.p.get('rock',[[],[],[]])[0]);m.lathe('smoke',cx,cy,[(q*.1,cz-q*.8),(q*.7,cz-q*.5),(q*.95,cz),(q*.7,cz+q*.5),(q*.1,cz+q*.8)],14,t*9)
    reg('smoke',flat('smoke',hexc('8a7470'),1));T=[ball('leaf2'),ball('leaf')];many(T,130,(-125,125,40,150));oak(34,-40,20,'leaf2',9000);grass=5200;flower=0
    SKY=dict(h=(1,.42,.16),m=(.86,.40,.28),t=(.16,.12,.24),c=(.9,.45,.32),s=.75);SUN=((.74,.42,-.36),4.6,(1,.62,.36))
elif RM=='kharaz':
    HZ=f(3,22);dome(3,25,HZ-1,6.4,26,'roof',(0,0),1,4);dome(-9.5,20,HZ-2,3.9,19,'roof2',(-1.2,0),0);dome(15.5,19,HZ-2,3.9,19,'roof2',(1.2,0),0);dome(-3.5,33,HZ-1,2.3,37,'roof',(-1.6,0),1,4);dome(12,33,HZ-1,2.3,34,'roof',(1.6,0),0,4);dome(-14.5,10,f(-14,10)-1,3,12,'roof',(-.8,0),0,1);dome(20.5,9,f(20,9)-1,3,12,'roof',(.8,0),0,1)
    m.box('stone',(3,20,HZ-4),(17,11,17));[window(3+o,14.45,HZ+4,0,1.7,4.4) for o in(-5.4,-1.8,1.8,5.4)];curtain(7)
    for x in(-3.7,6.3): dome(x,5.4,f(x,5.4)-1,2.0,10.5,'roof2',(0,0),0,1)
    m.box('stone',(1.3,5.6,f(1,5)-3),(8,3.6,12.5));m.arch(1.3,3.72,f(1.3,4)-.2,4.6,7.4,0,1.2,'wood','gold')
    for x,y,a,w,h in((-18,-10,.4,7,5),(-28,-5,.7,6,4.4),(-26,-19,.3,7,5.4),(16,-9,-.4,7,5),(26,-5,-.7,6,4.6),(23,-19,-.3,7,5.4),(33,-14,-.6,6,4)):
        z=f(x,y);C,S=math.cos(a),math.sin(a)
        with bend(x,y,z,.5,0,1.5,h*2): m.box('stone',(x,y,z-3),(w,w,h+3),a,.94);m.arch(x+w*.49*S-1.2*C,y-w*.49*C-1.2*S,z,1.6,2.9,a,.5,'wood');window(x+w*.49*S+1.6*C,y-w*.49*C+1.6*S,z+1.5,a,1.1,1.6);m.lathe('roof' if h>5 else 'roof2',x,y,[(w*.40,z+h),(w*.45,z+h+w*.16),(w*.36,z+h+w*.40),(w*.16,z+h+w*.56),(.05,z+h+w*.70)],20);m.lathe('gold',x,y,[(.1,z+h+w*.66),(.3,z+h+w*.75),(.02,z+h+w*.95)],8)
        for j in range(5): m.box('flag' if j%2 else 'sail',(x+w*.5*S+(j-2)*.75*C+1.2*S,y-w*.5*C+(j-2)*.75*S-1.2*C,z+3.3),(.75,2.4,.12),a)
    road()
    def palm(x,y,h):
        z=f(x,y);le=R.uniform(-.35,.35)*h;Q=[(x+le*(i/7)**1.7,y,z-1+(h+1)*i/7) for i in range(8)];tube('wood',Q,[.62-.05*i for i in range(8)],8);X,Y,Z=Q[-1]
        for i in range(11):
            a=6.283*i/11;L=h*.55;v=[];F=[]
            for j in range(8): t=j/7;px,py,pz=X+L*t*math.cos(a),Y+L*t*math.sin(a),Z+L*(.42*t-.95*t*t);w=L*.13*math.sin(P*min(1,t*.9+.12));v+=[(px-w*math.sin(a),py+w*math.cos(a),pz-.35*w),(px,py,pz),(px+w*math.sin(a),py-w*math.cos(a),pz-.35*w)]
            m.add('leaf',v,[(3*j+k,3*j+k+1,3*j+k+4,3*j+k+3) for j in range(7) for k in(0,1)],[[(0,0)]*4]*14)
        m.lathe('roof2',X+.5,Y-.4,[(.05,Z-.9),(.4,Z-.6),(.05,Z-.2)],8)
    for x,y,h in((-28,-42,19),(-22.5,-46,14),(30,-38,17),(35,-41,13),(-37,4,14),(39,6,15),(-12,-3,10),(11.5,-2,9),(-42,-16,15)): palm(x,y,h)
    for x,y,h in((13,-46,5),(-12,-52,4),(18,-50,3.2),(-34,-30,5)):
        z=f(x,y);m.lathe('green',x,y,[(.6,z-1),(.75,z+h*.4),(.7,z+h*.85),(.1,z+h)],10)
        for q,zz in((-1,.35),(1,.5)): tube('green',[(x,y,z+h*zz),(x+q*1.3,y,z+h*zz+.1),(x+q*1.6,y,z+h*zz+.8),(x+q*1.6,y,z+h*zz+1.8)],[.4,.42,.42,.3],8)
    grass=900;flower=.25;SKY=dict(h=(1,.70,.40),m=(1,.80,.56),t=(.14,.44,.76),c=(1.2,1.0,.85),s=.8);SUN=((.74,.42,-.42),5.4,(1,.80,.52))
elif RM=='saltreach':   # a harbour city; the sea comes to its feet
    f0=f;f=lambda x,y:(lambda s:f0(x,y)*s-7*(1-s))(1/(1+math.exp(-(y+17+3*math.sin(x*.13)+max(0,abs(x)-34)*.2)/2.4)))
    HZ=f(3,22);tw_(3,25,HZ-1,5,30,19,'roof',(2,0),4,1,(1.7,0));tw_(-8,20,HZ-2,3.6,22,15,'roof2',(-2.2,0),3,0,(-1.8,0),True);tw_(14,19,HZ-2,3.6,20,15,'roof2',(2.2,0),3,1,(1.8,0),True);tw_(-2,33,HZ-1,2.6,35,15,'roof',(-3,0),4,0,(-2,0));keep('roof');curtain();gate('roof')
    x,y=34,-6;z=f(x,y);[m.lathe('stone' if i%2 else 'cap',x,y,[(3.4-.28*i,z-2+3.6*i),(3.12-.28*i,z+1.6+3.6*i)],20,0,False) for i in range(7)];m.lathe('trim',x,y,[(2.2,z+23),(2.2,z+23.8)],18);m.lathe('fire',x,y,[(1.1,z+23.8),(1.1,z+26.4)],14);m.lathe('roof',x,y,[(2.1,z+26.2),(1.2,z+28),(.1,z+31)],18)
    homes([(-15,-8,.3,1.1,'roof2',-.5),(-24,-6,.5,1.05,'roof',.5),(-33,-3,.7,1,'roof2',-.5),(12,-8,-.3,1.1,'roof2',.5),(22,-6,-.5,1.05,'roof',-.5)])
    for x0,L in((1,30),(-20,15),(18,14)):
        for i in range(int(L/1.1)): yy=-13-i*1.1;m.box('wood',(x0,yy,.15),(4 if x0==1 else 3,.98,.35));
        for i in range(int(L/5)+1): [m.lathe('wood',x0+o,-14-i*5,[(.32,-9),(.28,1.9)],7) for o in(-2.1,2.1)]
    def ship(x,y,q,a,k):
        C,S=math.cos(a),math.sin(a);T=lambda u,v,z:(x+(u*C-v*S)*q,y+(u*S+v*C)*q,-1.9+z*q);v=[];n=11
        for i in range(n):
            t=i/(n-1)*2-1;w=2.4*(1-abs(t)**2.6);up=1.7*abs(t)**2.2
            for p,zz in((-1,3+up),(-.8,1.2+up*.6),(0,-.3+up*.8),(.8,1.2+up*.6),(1,3+up)): v.append(T(t*7.5,w*p,zz))
        m.add('wood',v,[(5*i+j,5*i+j+1,5*i+j+6,5*i+j+5) for i in range(n-1) for j in range(4)]+[],[[(0,0),(1,0),(1,1),(0,1)]]*40);m.add('thatch',[T(t*6.6,p*1.9*(1-abs(t)**2.6),2.4) for t in np.linspace(-1,1,9) for p in(-1,1)],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(8)],[[(0,0)]*4]*8)
        for u,h,w in((-.6,15,4.2),(3.8,10.5,3)):
            tube('wood',[T(u,0,2),T(u,0,h)],[.22*q,.12*q],7);g=[];N_=7
            for i in range(N_):
                for j in range(N_): s_,t_=i/(N_-1),j/(N_-1);g.append(T(u+1.7*math.sin(P*t_)*math.sin(P*s_)+.2,(s_-.5)*2*w*(.78+.22*t_),h*.32+(h*.62)*(1-t_)))
            m.add('sail' if u<0 else k,g,[(i*N_+j,i*N_+j+1,(i+1)*N_+j+1,(i+1)*N_+j) for i in range(N_-1) for j in range(N_-1)],[[(0,0)]*4]*36)
        m.add(k,[T(-.6,0,h_) for h_ in(16.6,15.2)]+[T(-4.2,.5,15.9)],[(0,1,2)],[[(0,0)]*3]);tube('wood',[T(-.6,0,14),T(-.6,0,16.8)],[.1*q,.06*q],6)
    ship(-17,-36,1.2,1.12,'cap');ship(21,-34,1.0,2.05,'cap');ship(38,-58,.7,.2,'roof2');ship(-44,-28,.8,2.6,'roof2')
    T=[ball('leaf'),ball('leaf')];many(T,220,(-125,125,34,200));grass=5000;flower=.12
    SKY=dict(h=(1,.80,.60),m=(.86,.86,.86),t=(.14,.42,.78),c=(1.2,1.1,1.0),s=.85);SUN=((.74,.42,-.45),5.0,(1,.86,.66))
else:   # fenmoor: a town on stilts in the marsh
    f0=f;f=lambda x,y:f0(x,y)-(0 if y>8 else min(1,(8-y)/10)*(1.7+1.5*fbm(x+40,y,.07)))
    HZ=f(3,22);tw_(3,25,HZ-1,4.8,28,24,'roof',(-3,0),4,1,(-2.4,0),True);tw_(-8.5,20,HZ-2,3.5,19,19,'roof2',(-3,0),3,0,(-2.2,0),True);tw_(14,19,HZ-2,3.6,21,20,'roof',(3.4,0),3,0,(2.4,0),True);tw_(11,32,HZ-1,2.4,30,16,'roof2',(4,0),3,1,(2.4,0),True);tw_(-15,10,f(-15,10)-1,2.9,11,13,'roof',(-2,0),2,0,(-2,0),True);keep('roof2',14,15);curtain(6);gate('roof')
    for x,y,a,q,k,le in((-18,-11,.5,1.15,'roof',-.7),(-29,-5,.8,1,'roof2',.7),(17,-11,-.5,1.15,'roof',.7),(28,-6,-.8,1.05,'roof2',-.7),(-25,-23,.3,1.15,'roof',.6),(25,-23,-.3,1.2,'roof',-.6)):
        z=1.6;cott(x,y,z,a,q,k,le);m.box('wood',(x,y,z-.35),(9*q,10*q,.4),a);[m.lathe('wood',x+o*q*math.cos(a)-p_*q*math.sin(a),y+o*q*math.sin(a)+p_*q*math.cos(a),[(.35,-7),(.3,z)],7) for o in(-3.8,3.8) for p_ in(-4.4,0,4.4)]
    for i in range(66): yy=3-i*1.12;x=pathx(yy);z=max(f(x,yy),-1.4)+.45;m.box('wood',(x,yy,z),(4.2,1.0,.28),R.uniform(-.05,.05));(i%5==0) and [m.lathe('wood',x+o,yy,[(.26,-6),(.2,z+2)],7) for o in(-2.2,2.2)]
    for x,y,q in((-33,-40,25),(35,-38,21)):   # willows
        oak(x,y,q,'leaf',9000);Z=f(x,y)+q*.72;v=[];F=[]
        for _ in range(420):
            a=R.random()*6.283;r=q*R.uniform(.22,.46);X,Y=x+r*math.cos(a),y+r*math.sin(a);L=q*R.uniform(.3,.6);z0=Z+R.uniform(-.1,.08)*q
            for j in range(9): zz=z0-L*j/9;s_=.42;o=len(v);d=R.uniform(-.5,.5);v+=[(X+d-s_,Y,zz),(X+d,Y-.2,zz-.9),(X+d+s_,Y,zz),(X+d,Y+.2,zz+.9)];F.append((o,o+1,o+2,o+3))
        m.add('leaf',v,F,[[(0,0)]*4]*len(F))
    for _ in range(420):
        x,y=R.uniform(-48,48),R.uniform(-66,2);z=f(x,y)
        if abs(x-pathx(y))<4 or not -3.6<z<-1.2: continue
        h=R.uniform(2.4,4.2);z=-2.2;l=R.uniform(-.5,.5);tube('blade',[(x,y,z),(x+l*.4,y,z+h*.6),(x+l,y,z+h)],[.08,.06,.05],5);tube('wood',[(x+l,y,z+h-.1),(x+l,y,z+h+1)],[.17,.15],6)
    T=[ball('leaf'),ball('leaf2')];many(T,240,(-125,125,34,200));caps=[(-13,-44,2.0,'violet'),(-16.5,-42,1.3,'violet'),(15,-46,1.5,'cap'),(33,-18,2.4,'violet'),(-37,-14,2.4,'cap')];[lamppost(pathx(y)+o,y,4.4) for y,o in((-10,3),(-24,-3),(-38,3),(-50,-3))]
    for _ in range(60): x,y=R.uniform(-40,40),R.uniform(-60,6);z=R.uniform(0,11);m.lathe('fire',x,y,[(.02,z),(.13,z+.12),(.02,z+.24)],6)
    grass=6500;flower=.05;SKY=dict(h=(.96,.78,.60),m=(.72,.70,.78),t=(.24,.26,.50),c=(1.0,.86,.92),s=.75);SUN=((.74,.42,-.32),4.4,(1,.78,.58))
for c_ in caps: toad(*c_)
exec(seg("G=[]","for _ in range(11500)"))
for _ in range(grass):
    x,y=R.uniform(-55,55),-78+R.random()**1.3*92;z=f(x,y)
    if abs(y-river(x))<4.6 or abs(x-pathx(y))<2.6 or z<-1.7:continue
    inst(R.choice(G),x,y,z-.04,R.uniform(.7,1.5),R.random()*6.28)
    if R.random()<flower and fbm(x,y,.12)>.02:
        for o in FL[int((fbm(x+90,y,.05)+1)*3)%3]: inst(o,x,y,z,R.uniform(.8,1.4),R.random()*6)
if river(0)>-900 : exec(seg("for _ in range(40): x=R","land=terrain"))
land=terrain(f,330,420,mats['land'],'land',0,85);bpy.ops.mesh.primitive_plane_add(size=600 if RM=='saltreach' else 300,location=(0,-27,-1.9));bpy.context.object.data.materials.append(mats['water'])
m.build(mats,'c',('cap','violet','roof','wood','smoke','green') if RM=='kharaz' else ('cap','violet','wood','smoke','sail'))
wl=seg("w=s.world","sun((.74")
for a_,b_ in(("(1,.72,.42,1)",'h'),("(.16,.36,.72,1)",'t'),("(.95,.78,.62,1)",'m'),("(1.25,1.0,.78,1)",'c')): assert a_ in wl;wl=wl.replace(a_,str((*SKY[b_],1)))
exec(wl);N['Background'].inputs[1].default_value=SKY['s'];sun(*SUN,.03);s.view_layers[0].use_pass_position=True
cam((-4,-86,13),(2,8,19.5),32);K_s=float(sys.argv[2]);out(f'/home/claude/realms/{RM}.exr',int(1200*K_s),int(1500*K_s),int(sys.argv[3]),True,'Standard')
