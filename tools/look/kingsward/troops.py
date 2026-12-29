# New soldiers for the storybook map: round, chunky men in steel and team colour, like the hero picture. Writes the same data as game/look/troops.json
import numpy as np,math,json,base64,sys
F=np.float32;H=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],F)
class M:
    # d: how fine. Small parts are left out of the plainer versions, nobody can see them from there
    def __init__(s,d=2):s.t=[];s.d=d;s.few=[4,5,11][d];s.small=[.40,.19,0][d]
    def add(s,V,T,col,limb,cloth=0,smooth=True):
        V=np.asarray(V,F);T=np.asarray(T)
        if (V.max(0)-V.min(0)).max()<s.small:return
        fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
        if smooth:
            N=np.zeros_like(V)
            for k in range(3):np.add.at(N,T[:,k],fn)
            key=np.round(V*2000).astype(int);_,iv=np.unique(key,axis=0,return_inverse=True);iv=iv.ravel();A=np.zeros((iv.max()+1,3),F);np.add.at(A,iv,N);N=A[iv];n=N[T].reshape(-1,3)
        else:n=np.repeat(fn,3,0)
        n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;c=np.tile(H(col),(len(T)*3,1)) if isinstance(col,str) else np.asarray(col,F)[T].reshape(-1,3)
        s.t.append((V[T].reshape(-1,3),n,c,np.full(len(T)*3,limb+16*cloth)))
    # rings along a path: [(x,y,z, rx,ry)], closed at both ends
    def tube(s,P,col,limb,cloth=0,n=12,rot=None,cap=True,off=(0,0,0)):
        V=[];T=[];n=min(n,s.few)
        if s.d==0 and len(P)>3:P=[P[0],P[len(P)//2],P[-1]] if len(P)<6 else [P[0],P[len(P)//3],P[2*len(P)//3],P[-1]]
        if s.d==1 and len(P)>5:P=[P[0]]+P[1:-1:2]+[P[-1]]
        if s.d==0 and len(P)==2:cap=False
        for x,y,z,rx,ry in P:
            for i in range(n):a=(i+.5)/n*math.tau;V.append((x+math.cos(a)*rx,y+math.sin(a)*ry,z))
        for j in range(len(P)-1):
            for i in range(n):a=j*n+i;b=j*n+(i+1)%n;T+=[(a,b,b+n),(a,b+n,a+n)]
        if cap:
            V+=[P[0][:3],P[-1][:3]];q=len(V)
            for i in range(n):T+=[(q-2,(i+1)%n,i),(q-1,(len(P)-1)*n+i,(len(P)-1)*n+(i+1)%n)]
        V=np.array(V,F)
        if rot is not None:V=V@np.array(rot,F).T
        s.add(V+np.array(off,F),T,col,limb,cloth)
    def ball(s,c,r,col,limb,cloth=0,n=10,m=7,lo=-1,hi=1,rot=None):
        r=(r,)*3 if not hasattr(r,'__len__') else r;P=[(0,0,math.sin(a)*r[2],max(.001,math.cos(a))*r[0],max(.001,math.cos(a))*r[1]) for a in np.linspace(math.asin(lo),math.asin(hi),m)];s.tube(P,col,limb,cloth,n,rot,True,c)
    # a flat shape with an edge, facing -y; pts (x,z)
    def plate(s,pts,c,th,col,limb,cloth=0,bulge=.0,rot=None):
        n=len(pts);p=np.array(pts,F);m=p.mean(0);V=[(x,0,z) for x,z in p]+[(x,-th,z) for x,z in p]+[(m[0],0,m[1]),(m[0],-th-bulge,m[1])];T=[]
        for i in range(n):j=(i+1)%n;T+=[(i,2*n,j)[::1],(n+i,n+j,2*n+1),(i,j,n+j),(i,n+j,n+i)]
        V=np.array(V,F)
        if rot is not None:V=V@np.array(rot,F).T
        V=V+np.array(c,F);T=np.array(T);P=V[T];nn=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);ce=V.mean(0);bad=((P.mean(1)-ce)*nn).sum(1)<0;T[bad]=T[bad][:,::-1];s.add(V,T,col,limb,cloth,False)
    def out(s):
        p,n,c,g=[np.concatenate([q[i] for q in s.t]) for i in range(4)]
        # a little shade low down and inside, so the shapes read from far away
        c=c*(.80+.20*np.clip(p[:,2:3]/1.7,0,1));B=lambda a:base64.b64encode(a.tobytes()).decode();return dict(p=B(np.clip(np.round(p*4096),-32767,32767).astype(np.int16)),n=B(np.round(n*127).astype(np.int8)),c=B(np.clip(c,0,255).astype(np.uint8)),g=B(g.astype(np.uint8)))
RX=lambda a:[[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]];RZ=lambda a:[[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]];RY=lambda a:[[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]]
ST,ST2,GO,SK,LE,LD,WO,WH,CL='#dfe5ec','#aab4c2','#f0b93a','#f2b488','#8a5630','#5a3520','#8c5a30','#fff3d6','#6a6a6a'
def man(kind,red,d):
    m=M(d);hi=d==2;n=[5,6,9][d];b=[3,4,5][d]
    for s,l in((-1,1),(1,2)):
        x=.215*s;m.tube([(x,.02,.30,.165,.17),(x,.02,.55,.185,.19),(x,0,.98,.20,.21)],ST2 if kind=='guard' else '#6b4a30',l,0,n);m.ball((x,-.07,.15),(.19,.27,.19),LE,l,0,n,b);m.tube([(x,.02,.24,.20,.21),(x,.02,.36,.205,.215)],LD,l,0,n)
        if hi and kind=='guard':m.ball((x,-.12,.62),(.13,.12,.13),ST,l,0,n,b)
    # tunic with a gold hem, belt, and the chest
    m.tube([(0,0,.62,.52,.42),(0,0,.70,.51,.41)],GO,0,0,n+4);m.tube([(0,0,.68,.50,.40),(0,0,.86,.44,.36),(0,0,1.02,.40,.33)],CL,0,1,n+4,cap=False);m.tube([(0,0,.98,.425,.35),(0,0,1.10,.43,.355)],LE,0,0,n+4)
    m.tube([(0,0,1.08,.40,.33),(0,0,1.30,.47,.37),(0,.01,1.55,.44,.35),(0,.01,1.68,.27,.25)],CL,0,1,n+4)
    if d:m.plate([(-.07,.98),(.07,.98),(.07,1.11),(-.07,1.11)],(0,-.33,0),.05,GO,0)
    if kind=='guard':m.tube([(0,.01,1.55,.40,.35),(0,.01,1.66,.36,.33),(0,.01,1.74,.24,.24)],ST,0,0,n+2)
    # head
    m.ball((0,-.02,1.98),(.33,.32,.33),SK,0,0,n+2,b+2)
    if d:
        m.ball((0,-.355,1.93),(.055,.06,.055),'#eb9f74',0,0,6,5)
        for s in(-1,1):m.ball((.115*s,-.305,2.0),(.034,.03,.048),'#2b1b10',0,0,6,5);hi and m.plate([(.05*s,2.09),(.18*s,2.10),(.18*s,2.135),(.05*s,2.125)],(0,-.30,0),.04,LD,0)
    if kind=='guard':
        m.ball((0,.0,2.07),(.40,.40,.40),ST,0,0,n+4,b+1,.05,.999);m.tube([(0,0,2.03,.425,.425),(0,0,2.06,.445,.445),(0,0,2.12,.42,.42)],GO,0,0,n+4);m.tube([(0,.26,1.68,.36,.17),(0,.18,1.90,.38,.24),(0,.12,2.08,.385,.30)],ST2,0,0,n+2)
        if d:m.plate([(-.035,1.93),(.035,1.93),(.045,2.10),(-.045,2.10)],(0,-.385,0),.05,ST,0)
        m.ball((0,0,2.50),(.075,.075,.09),GO,0,0,8,5)
        if d:m.tube([(0,.04,2.54,.05,.07),(0,.10,2.72,.09,.14),(0,.22,2.82,.08,.15),(0,.36,2.76,.03,.05)],CL,0,1,8)
    else:
        G='#3f8f3a' if not red else '#9a3a22';G2='#57ad46' if not red else '#bd5030'
        # a hood with a drooping point, open at the face
        m.tube([(0,.05,1.60,.47,.42),(0,.06,1.70,.40,.37)],G2,0,0,n+2);P=[(0,.13,1.68,.37,.27),(0,.12,1.95,.385,.29),(0,.08,2.16,.38,.34),(0,.06,2.30,.31,.30),(0,.10,2.46,.19,.19),(0,.20,2.60,.10,.10),(0,.36,2.64,.03,.04)];m.tube(P,G,0,0,n+4);m.tube([(0,.0,2.15,.405,.375),(0,.0,2.215,.40,.37)],G2,0,0,n+4)
        # quiver
        m.tube([(0,0,-.32,.10,.10),(0,0,.36,.12,.12)],LE,0,0,8,RY(.45),True,(.02,.46,1.36))
        for q in(-1,0,1)if d else(0,):m.tube([(q*.05,0,.34,.022,.022),(q*.05,0,.52,.03,.03)],WH,0,0,5,RY(.45),True,(.02,.46,1.36))
    # arms: 3 is the right hand of the picture (+x), 4 the other
    for s,l in((1,3),(-1,4)):
        x=.50*s;m.ball((x,0,1.52),(.185,.19,.18),ST if kind=='guard' else CL,l,int(kind!='guard'),n,b)
        if kind=='guard' and d:m.tube([(x+.02*s,0,1.42,.195,.20),(x+.02*s,0,1.46,.20,.205)],GO,l,0,n)
        m.tube([(x+.03*s,0,1.44,.135,.14),(x+.08*s,-.06,1.22,.13,.135)],CL,l,1,n);m.tube([(x+.08*s,-.05,1.26,.14,.14),(x+.07*s,-.20,1.06,.15,.15)],LE,l,0,n);m.ball((x+.06*s,-.27,1.03),(.135,.14,.135),SK if kind!='guard' else LD,l,0,n,b)
    if kind=='guard':
        # a tall spear with a small team pennant
        m.tube([(.57,-.30,.10,.034,.034),(.57,-.30,2.85,.030,.030)],WO,3,0,6);m.tube([(.57,-.30,2.80,.03,.02),(.57,-.30,2.92,.10,.035),(.57,-.30,3.22,.004,.004)],ST,3,0,8);m.tube([(.57,-.30,2.76,.055,.055),(.57,-.30,2.83,.055,.055)],GO,3,0,6)
        if d:m.plate([(.03,2.44),(.03,2.74),(.44,2.60)],(.57,-.29,0),.02,CL,3,1)
        # shield: team colour, gold rim, a white emblem
        q=lambda k:[(x*k,z*k) for x,z in((-.34,.36),(0,.42),(.34,.36),(.345,.02),(.22,-.28),(0,-.46),(-.22,-.28),(-.345,.02))];R=RZ(.10);c=(-.60,-.44,1.10);m.plate(q(1),c,.07,GO,4,0,0,R);m.plate(q(.84),(c[0],c[1]-.045,c[2]),.05,CL,4,1,.05,R)
        if d:m.plate([(0,.20),(.055,.055),(.20,0),(.055,-.055),(0,-.22),(-.055,-.055),(-.20,0),(-.055,.055)],(c[0]+.0,c[1]-.115,c[2]+.03),.03,WH,4,0,.02,R)
    else:
        # bow
        K=[7,11,17][d];P=[(-.62+.0,-.34-.30*math.cos(a),1.05+.78*math.sin(a)*1.0,.032,.032) for a in np.linspace(-1.35,1.35,K)];m.tube(P,WO,4,0,6);m.tube([(-.62,-.40,.30,.009,.009),(-.62,-.40,1.80,.009,.009)],WH,4,0,4)
    return m.out()
def knight(red,d):
    m=M(d);n=[5,6,9][d];b=[3,4,5][d];HB='#8a4f28' if not red else '#3b2a26';HD='#4a2814' if not red else '#1f1614';HL='#c98d5a' if not red else '#6b4a3c'
    for x,y,l in((-.24,-.60,5),(.24,-.60,6),(-.24,.66,7),(.24,.66,8)):
        m.tube([(x,y,.26,.105,.11),(x,y-.02,.62,.12,.13),(x,y,1.15,.17,.20)],HB,l,0,n);m.tube([(x,y,.10,.135,.15),(x,y,.36,.12,.13)],WH if not red else HL,l,0,n);m.tube([(x,y-.03,0,.15,.17),(x,y-.02,.13,.13,.145)],'#2b1b12',l,0,n)
    m.ball((0,.02,1.32),(.44,.98,.42),HB,0,0,n+4,b+2)
    # cloth over the horse, with a gold hem
    for y0,y1 in((-.98,-.18),(.22,.98)):
        for s in(-1,1):
            q=[(s*.40,y0,.78),(s*.44,(y0+y1)/2,.70),(s*.40,y1,.80)];k=[(s*.46,y0*.92,1.36),(s*.48,(y0+y1)/2,1.36),(s*.46,y1*.92,1.36)];V=q+k+[(s*.18,y0*.8,1.78),(s*.20,(y0+y1)/2,1.80),(s*.18,y1*.8,1.76)];T=[(0,1,4),(0,4,3),(1,2,5),(1,5,4),(3,4,7),(3,7,6),(4,5,8),(4,8,7)];T=[t if s>0 else t[::-1] for t in T];m.add(V,T,CL,0,1);h=[(s*.42,y0,.72),(s*.46,(y0+y1)/2,.63),(s*.42,y1,.74)];m.add(h+[(x*1.02,y,z+.09) for x,y,z in h],[t if s>0 else t[::-1] for t in((0,1,4),(0,4,3),(1,2,5),(1,5,4))],GO,0)
    m.tube([(0,-1.02,.86,.34,.06),(0,-1.04,1.35,.36,.10),(0,-.96,1.70,.22,.12)],CL,0,1,n)
    # neck, head, mane, tail
    m.tube([(0,-.72,1.35,.27,.32),(0,-.98,1.78,.20,.26),(0,-1.18,2.16,.165,.21),(0,-1.24,2.34,.12,.16)],HB,0,0,n+2)
    R=RX(-.62);m.tube([(0,0,-.46,.115,.105),(0,0,-.40,.15,.14),(0,0,-.16,.135,.15),(0,0,.10,.18,.20),(0,0,.26,.12,.13)],HB,0,0,n+2,RX(-.72),True,(0,-1.40,2.18));m.ball((0,-1.66,1.88),(.15,.15,.13),HL,0,0,n,b)
    for s in(-1,1):
        m.tube([(s*.10,-1.20,2.36,.055,.04),(s*.115,-1.20,2.58,.008,.008)],HB,0,0,6)
        if d:m.ball((s*.168,-1.42,2.24),(.03,.05,.055),'#1c110a',0,0,6,5)
    m.tube([(0,-.55,1.72,.05,.14),(0,-.76,2.02,.07,.16),(0,-.98,2.38,.07,.15),(0,-1.20,2.50,.05,.12)],HD,0,0,8);m.tube([(0,1.00,1.55,.07,.07),(0,1.20,1.40,.13,.12),(0,1.28,1.02,.14,.12),(0,1.22,.66,.03,.03)],HD,0,0,8)
    if d:m.tube([(0,0,-.03,.175,.18),(0,0,.03,.175,.18)],GO,0,0,n,RX(-.72),True,(0,-1.50,2.06))
    # the rider
    z=1.02
    m.tube([(0,.10,z+.62,.36,.40),(0,.10,z+.80,.34,.36)],LE,0,0,n)
    for s in(-1,1):m.tube([(s*.40,-.16,z+.02,.12,.17),(s*.42,-.08,z+.40,.14,.17),(s*.33,.02,z+.76,.18,.20)],ST2,0,0,n);m.ball((s*.40,-.24,z-.02),(.13,.22,.12),LE,0,0,n,b)
    m.tube([(0,.06,z+.70,.40,.34),(0,.06,z+.98,.38,.32)],CL,0,1,n+2,cap=False);m.tube([(0,.06,z+.94,.40,.34),(0,.06,z+1.05,.405,.345)],LE,0,0,n+2);m.tube([(0,.06,z+1.03,.38,.32),(0,.06,z+1.30,.47,.38),(0,.07,z+1.55,.43,.35),(0,.07,z+1.68,.26,.25)],ST,0,0,n+4)
    if d:m.plate([(-.20,0),(-.24,.42),(.24,.42),(.20,0),(0,-.10)],(0,-.27,z+1.06),.06,CL,0,1,.05);m.plate([(0,.13),(.10,0),(0,-.13),(-.10,0)],(0,-.355,z+1.29),.03,WH,0)
    m.ball((0,.03,z+1.98),(.345,.35,.37),ST,0,0,n+4,b+2);m.tube([(0,.03,z+1.60,.30,.30),(0,.03,z+1.72,.35,.345)],ST2,0,0,n+2);m.tube([(0,.03,z+2.13,.365,.37),(0,.03,z+2.19,.355,.36)],GO,0,0,n+4)
    if d:
        m.plate([(-.26,1.98),(.26,1.98),(.26,2.045),(-.26,2.045)],(0,-.27,z),.06,'#1d1a1c',0);m.plate([(-.035,1.70),(.035,1.70),(.035,2.14),(-.035,2.14)],(0,-.30,z),.06,GO,0)
    m.tube([(0,.05,z+2.32,.05,.06),(0,.10,z+2.56,.10,.16),(0,.28,z+2.68,.10,.18),(0,.52,z+2.56,.07,.12),(0,.64,z+2.36,.02,.03)],CL,0,1,9)
    for s,l in((1,3),(-1,4)):
        x=.50*s;m.ball((x,.05,z+1.50),(.20,.21,.19),ST,l,0,n,b);d and m.tube([(x+.02*s,.05,z+1.38,.20,.205),(x+.02*s,.05,z+1.43,.205,.21)],GO,l,0,n);m.tube([(x+.06*s,.02,z+1.40,.13,.14),(x+.09*s,-.08,z+1.14,.125,.13)],CL,l,1,n);m.tube([(x+.09*s,-.06,z+1.18,.14,.14),(x+.07*s,-.24,z+1.02,.145,.145)],ST2,l,0,n);m.ball((x+.05*s,-.30,z+1.0),.13,LD,l,0,n,b)
    A=RX(1.05);m.tube([(0,0,-.75,.04,.04),(0,0,2.25,.034,.034)],WO,3,0,7,A,True,(.60,-.30,z+1.0));m.tube([(0,0,2.22,.05,.05),(0,0,2.34,.075,.075),(0,0,2.68,.004,.004)],ST,3,0,8,A,True,(.60,-.30,z+1.0));m.tube([(0,0,.12,.10,.10),(0,0,.34,.035,.035)],GO,3,0,8,A,True,(.60,-.30,z+1.0));d and m.plate([(.03,1.62),(.03,2.02),(.46,1.82)],(.60,-.30,z+1.0),.02,CL,3,1,0,A)
    q=lambda k:[(x*k,zz*k) for x,zz in((-.33,.34),(0,.40),(.33,.34),(.335,.02),(.21,-.28),(0,-.46),(-.21,-.28),(-.335,.02))];R=RZ(.55);c=(-.66,-.30,z+1.02);m.plate(q(1),c,.07,GO,4,0,0,R);m.plate(q(.84),(c[0]-.026,c[1]-.043,c[2]),.05,CL,4,1,.05,R)
    if d:m.plate([(0,.20),(.055,.055),(.20,0),(.055,-.055),(0,-.22),(-.055,-.055),(-.20,0),(-.055,.055)],(c[0]-.062,c[1]-.10,c[2]+.03),.03,WH,4,0,.02,R)
    return m.out()
src,dst=sys.argv[1:3];D=json.load(open(src))
for kind in('guard','archer'):
    for t in('blue','red'):
        for suf,d in(('_hi',2),('',1),('_far',0)):
            D[f'{kind}_{t}{suf}']=q=man(kind,t=='red',d);print(kind,t,suf,len(base64.b64decode(q['g'])))
for t in('blue','red'):
    for suf,d in(('_hi',2),('',1),('_far',0)):D[f'knight_{t}{suf}']=q=knight(t=='red',d);print('knight',t,suf,len(base64.b64decode(q['g'])))
json.dump(D,open(dst,'w'),separators=(',',':'))
