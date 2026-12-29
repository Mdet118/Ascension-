# The dead of Endless Waves in the storybook look: round, chunky people like the soldiers (kingsward/troops.py), gone green. Writes game/look/undead.json
# Same format as troops.json plus w: how much a corner glows. They face -y, z is up. Run: python3 tools/look/waves/undead.py
import os,re,json,base64,math,numpy as np
D=os.path.dirname(os.path.abspath(__file__));src=open(D+'/../kingsward/troops.py').read();exec(src[:src.index('def man(')])
class Z(M):
    def __init__(s,d=1):super().__init__(d);s.w=[];s.glow=0;s.small=[.17,.10,0][d];s.few=[4,6,11][d]
    # hats are what one sees from above: rounder than the rest
    def round(s,n=10):s.few,k=n if s.d else 7,s.few;return k
    def add(s,V,T,col,limb,cloth=0,smooth=True):
        n=len(s.t);super().add(V,T,col,limb,cloth,smooth)
        if len(s.t)>n:s.w.append(np.full(len(T)*3,s.glow))
    def tube(s,P,col,limb,cloth=0,n=12,rot=None,cap=True,off=(0,0,0)):
        k=s.few;s.few=max(k,7) if max(p[3] for p in P)>.34 else k;super().tube(P,col,limb,cloth,n,rot,cap,off);s.few=k
    def ball(s,c,r,col,limb,cloth=0,n=10,m=7,lo=-1,hi=1,rot=None):
        big=np.max(r)>.28;k=s.few;s.few=max(k,7) if big else k;super().ball(c,r,col,limb,cloth,n,m if s.d else 6 if big else 4,lo,hi,rot);s.few=k
    def out(s):o=super().out();o['w']=base64.b64encode(np.round(np.concatenate(s.w)*60).astype(np.uint8).tobytes()).decode();return o
LEG1,LEG2,ARML,ARMR=1,2,4,3
def eyes(m,x,y,z,r=.075,c='#e6ff5a',dark='#24301c',limb=0):
    # deep sockets with a small shining eye in each: one a little bigger, so the face looks foolish and not cruel
    for s,k in((-1,1.18),(1,.9)):
        m.ball((x*s,y+.03,z),(r*1.5*k,r*.8,r*1.5*k),dark,limb,0,8,5);m.glow=2.2;m.ball((x*s,y-r*.25,z-.005),(r*k,r*.75,r*k),c,limb,0,7,5);m.glow=0
def mouth(m,y,z,w=.15,teeth=2,limb=0):
    m.ball((0,y,z),(w,.06,.075),'#3a1c22',limb,0,9,5)
    for i in range(teeth):m.plate([(-.026,0),(.026,0),(.018,-.062),(-.018,-.062)],((i-(teeth-1)/2)*.12,y-.045,z+.055),.03,'#f2ead0',limb)
def rags(m,z,r,ry,col,n=9,h=.22,limb=0,seed=1):
    if not m.d:
        if limb:return
        n=6
    # a torn hem: pointed strips all round
    q=np.random.RandomState(seed)
    for i in range(n):
        a=(i+.5)/n*math.tau;w=math.tau/n*.56*r;l=h*(.55+.8*q.rand());m.plate([(-w,.04),(w,.04),(w*.25,-l)],(math.cos(a)*r,math.sin(a)*ry,z),.05,col,limb,0,0,RZ(a+math.pi/2))
def legs(m,sk,trousers,shoe='#5a3a24',bare=1):
    for s,l in((-1,LEG1),(1,LEG2)):
        x=.20*s;m.tube([(x,.02,.24,.12,.125),(x,.02,.50,.14,.145)],sk,l,0,8);m.tube([(x,.02,.46,.19,.20),(x,.01,.72,.19,.20),(x,0,1.0,.21,.22)],trousers,l,0,9);rags(m,.48,.155,.16,trousers,5,.16,l,3+l)
        if l==LEG1 or not bare:m.ball((x,-.07,.13),(.17,.25,.16),shoe,l,0,8,5);m.tube([(x,.02,.18,.165,.17),(x,.02,.31,.17,.175)],shoe,l,0,8)
        else:
            m.ball((x,-.09,.10),(.15,.25,.11),sk,l,0,8,5)
            for t in(-1,0,1):m.ball((x+t*.085,-.31,.075),(.05,.06,.05),sk,l,0,6,4)
def arm(m,s,sk,sl,reach=1.0,up=1.5,limb=None,hand=True,seed=2):
    l=limb or(ARMR if s>0 else ARML);x=.49*s;m.ball((x,0,1.50),(.18,.19,.18),sl,l,0,8,5)
    P=[(x,0,1.50),(x+.04*s,-.34*reach,1.50+(up-1.5)*.45),(x-.02*s,-.66*reach,up)];R=[.155,.15,.165]
    def limbtube(P,R,c):
        V=[];n=8 if m.d else 4;T=[]
        P=np.array(P)
        for j,p in enumerate(P):
            d=P[min(j+1,len(P)-1)]-P[max(j-1,0)];d=d/np.linalg.norm(d);a=np.cross(d,[1,0,0]);a/=np.linalg.norm(a);b=np.cross(d,a)
            for i in range(n):q=(i+.5)/n*math.tau;V.append(p+(a*math.cos(q)+b*math.sin(q))*R[j])
        for j in range(len(P)-1):
            for i in range(n):a=j*n+i;b=j*n+(i+1)%n;T+=[(a,a+n,b+n),(a,b+n,b)]
        V+=[P[0],P[-1]];q=len(V)
        for i in range(n):T+=[(q-2,i,(i+1)%n),(q-1,(len(P)-1)*n+(i+1)%n,(len(P)-1)*n+i)]
        V=np.array(V);T=np.array(T);C=V.mean(0);f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);ce=V[T].mean(1);k=np.argmin(((ce[:,None]-P[None])**2).sum(2),1);bad=((ce-P[k])*f).sum(1)<0;T[bad]=T[bad][:,::-1];m.add(V,T,c,l)
    limbtube(P,R,sl)
    h=np.array([x-.04*s,-1.0*reach,up+.02]);limbtube([(x-.01*s,-.60*reach,up-.01),(x-.03*s,-.80*reach,up+.02),tuple(h)],[.105,.095,.085],sk)
    if hand:
        m.ball(tuple(h+[0,-.05,0]),(.115,.125,.085),sk,l,0,8,5)
        for t in(-1,0,1)if m.d else():
            e=h+[t*.075,-.17,.0];limbtube([tuple(e),tuple(e+[t*.02,-.10,-.03]),tuple(e+[t*.02,-.13,-.12])],[.04,.036,.02],sk)
    return h
def body(m,cloth,trim,belt,seed=1,lean=.0):
    m.tube([(0,0,.80,.45,.37),(0,0,1.02,.41,.34)],cloth,0,0,12);rags(m,.84,.42,.34,cloth,9,.26,0,seed);m.tube([(0,0,.98,.425,.35),(0,0,1.09,.43,.355)],belt,0,0,12)
    m.tube([(0,0,1.07,.40,.33),(0,-.01,1.30,.46,.37),(0,-.02,1.54,.43,.35),(0,-.03,1.67,.27,.25)],cloth,0,0,12)
    m.plate([(-.15,-.13),(.14,-.15),(.16,.12),(-.12,.15)],(.17,-.335,1.30),.05,trim,0,0,.01,RZ(.38))
    for i in(-1,1):m.plate([(-.012,-.05),(.012,-.05),(.012,.05),(-.012,.05)],(.17+i*.13,-.365+(.05 if i>0 else 0),1.31),.05,'#f2ead0',0)
def head(m,sk,z=1.98,y=-.10):
    m.ball((0,y,z),(.35,.34,.35),sk,0,0,12,8);m.ball((0,y-.16,z-.20),(.225,.19,.15),sk,0,0,10,6)
    for s in(-1,1):m.ball((.35*s,y+.02,z-.02),(.07,.09,.11),sk,0,0,7,5)
    m.ball((.02,y-.345,z-.055),(.05,.055,.05),'#5f8a3c' if sk!='#a9c48a' else '#86a267',0,0,6,5);eyes(m,.135,y-.30,z+.055);mouth(m,y-.335,z-.20)
def hairtuft(m,c,z=2.28,y=-.06,n=5):
    for i in range(n):a=(i-(n-1)/2)*.42;m.tube([(0,0,-.04,.10,.09),(0,.02,.12,.075,.065),(.03,.07,.26,.012,.012)],c,0,0,6,RY(a),True,(math.sin(a)*.22,y+.05*(i%2),z-.09*abs(i-(n-1)/2)))
def walker(d=1):
    m=Z(d);sk='#93c95a';legs(m,sk,'#5a4a72');body(m,'#a8653a','#d9a94a','#4a2e1e');head(m,sk);hairtuft(m,'#3c2a24');arm(m,-1,sk,'#a8653a',1,1.58);arm(m,1,sk,'#a8653a',.93,1.42);return m.out()
def walker1(d=1):   # the farmer: straw hat, red neckerchief, a hay fork
    m=Z(d);sk='#9ccc62';legs(m,sk,'#6b5236','#4a3120');body(m,'#c9a35a','#b8432e','#5a3520',4);head(m,sk);m.tube([(0,-.03,1.62,.33,.30),(0,-.03,1.74,.30,.28)],'#c8402c',0,0,10);m.plate([(-.14,.05),(.14,.05),(.02,-.24)],(0,-.32,1.64),.05,'#c8402c',0)
    k=m.round();R=RX(.14);m.tube([(0,0,0,.62,.60),(0,0,.035,.64,.62),(0,0,.07,.36,.35)],'#e8bf55',0,0,14,R,True,(0,-.08,2.17));m.tube([(0,0,.05,.35,.34),(0,0,.26,.31,.30),(0,.02,.38,.17,.17)],'#e8bf55',0,0,11,R,True,(0,-.08,2.17));m.tube([(0,0,.07,.362,.352),(0,0,.14,.35,.34)],'#b8432e',0,0,11,R,True,(0,-.08,2.17))
    m.few=k;arm(m,-1,sk,'#c9a35a',1,1.60);h=arm(m,1,sk,'#c9a35a',.82,1.24);R=RX(.50);o=(h[0],h[1]-.04,h[2]);m.tube([(0,0,-1.0,.035,.035),(0,0,1.0,.032,.032)],WO,ARMR,0,6,R,True,o);m.tube([(-.17,0,1.0,.03,.03),(.17,0,1.0,.03,.03)],ST2,ARMR,0,5,None,True,(9,9,9)) if 0 else None
    m.plate([(-.20,.98),(.20,.98),(.20,1.05),(-.20,1.05)],o,.05,ST2,ARMR,0,0,R)
    for x in(-.17,0,.17):m.tube([(x,0,1.02,.026,.026),(x,0,1.42,.008,.008)],ST,ARMR,0,5,R,True,o)
    return m.out()
def walker2(d=1):   # the maid: a long torn dress, white apron and bonnet, two braids
    m=Z(d);sk='#a9c48a';c='#8a5aa6'
    for s,l in((-1,LEG1),(1,LEG2)):m.ball((.17*s,-.10,.10),(.14,.24,.11),'#4a3120' if s<0 else sk,l,0,8,5);m.tube([(.17*s,0,.12,.09,.09),(.17*s,0,.6,.10,.10)],sk,l,0,7)
    m.tube([(0,.02,.34,.60,.54),(0,.01,.66,.50,.44),(0,0,1.04,.36,.31)],c,0,0,13);rags(m,.36,.595,.535,c,11,.24,0,7);m.tube([(0,0,1.02,.365,.315),(0,0,1.10,.365,.315)],'#e8dfc8',0,0,12);m.tube([(0,0,1.07,.35,.30),(0,-.02,1.34,.41,.35),(0,-.03,1.55,.37,.32),(0,-.03,1.67,.24,.23)],c,0,0,12)
    m.plate([(-.26,-.62),(-.05,-.70),(.10,-.58),(.27,-.66),(.20,.0),(-.20,.0)],(0,-.36,1.06),.05,'#efe6d0',0,0,.02,RX(-.22));head(m,sk)
    k=m.round();m.ball((0,.03,2.08),(.40,.37,.34),'#7a3f22',0,0,11,6);m.ball((0,.02,2.20),(.415,.39,.27),'#f3ecd8',0,0,12,5,-.15,.99);m.tube([(0,-.03,2.14,.44,.42),(0,-.03,2.21,.43,.41)],'#d8b8d8',0,0,13)
    m.few=k
    for s in(-1,1):
        for i in range(4):m.ball((.36*s+.03*s*i,-.06-.03*i,1.86-.16*i),(.095-.012*i,.09-.012*i,.10),'#7a3f22',0,0,7,5)
        m.ball((.46*s,-.15,1.30),(.07,.05,.05),'#d8506a',0,0,6,4)
    arm(m,-1,sk,c,.95,1.62);arm(m,1,sk,c,1,1.50);return m.out()
def walker3(d=1):   # an old soldier: dented hat of iron with an arrow in it, faded red tunic, a broken sword
    m=Z(d);sk='#84ba55';legs(m,sk,'#5f6470','#3f2c20',0);body(m,'#a2463a','#7f8794','#4a2e1e',9);m.tube([(0,0,1.50,.42,.36),(0,-.01,1.62,.38,.34),(0,-.02,1.72,.27,.26)],'#8c95a4',0,0,12);head(m,sk)
    k=m.round();R=RX(.10);m.tube([(0,0,0,.53,.51),(0,0,.045,.54,.52),(0,0,.09,.37,.36)],'#98a1b0',0,0,14,R,True,(0,-.07,2.13));m.ball((0,-.05,2.19),(.365,.355,.32),'#a9b2c0',0,0,12,5,.0,.999);m.tube([(0,0,.07,.385,.375),(0,0,.13,.38,.37)],'#7a5a3a',0,0,12,R,True,(0,-.07,2.13))
    m.few=k;A=RY(-.75);m.tube([(0,0,.20,.02,.02),(0,0,.86,.02,.02)],WO,0,0,5,A,True,(-.05,0,2.18));
    for a in(0,1.57):m.plate([(-.07,.70),(.07,.70),(.07,.90),(-.07,.90)],(-.05,0,2.18),.025,'#d8402c',0,0,0,(np.array(A)@np.array(RZ(a))))
    arm(m,-1,sk,'#a2463a',1,1.55);h=arm(m,1,sk,'#a2463a',.80,1.30);R=RX(.62);o=(h[0],h[1]-.05,h[2]);m.tube([(0,0,-.17,.04,.04),(0,0,.10,.04,.04)],LD,ARMR,0,6,R,True,o);m.plate([(-.19,.09),(.19,.09),(.19,.16),(-.19,.16)],(o[0],o[1]+.03,o[2]),.07,'#a07a3a',ARMR,0,0,R);m.plate([(-.075,.14),(.075,.14),(.07,.74),(.02,.66),(-.02,.84),(-.07,.72)],o,.045,'#c2cad4',ARMR,0,.01,R)
    return m.out()
if __name__=='__main__':
    out={}
    for f in(walker,walker1,walker2,walker3):
      for suf,d in(('',1),('_far',0)):
        q=out[f.__name__+suf]=f(d);print(f.__name__+suf,len(base64.b64decode(q['g']))//3,'triangles')
    G=D+'/../../../game/look/undead.json';json.dump(out,open(G,'w'),separators=(',',':'));print(os.path.getsize(G))
