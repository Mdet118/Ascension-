import sys;sys.path.insert(0,'.');exec(open('mats.py').read())
import json,os
FEM=set('aveline celia elinor pell edda asta ingrid ulla ragna brenna saga solveig torunn aud rhonwen gwenllian seren elin nia dilys branwen tamsin elsbeth linnet merrin corrie hester bryony magda ottilie ilse greta dagny kara sela livia petra hilde mira sabine zahra samira amira huda noor brina yarrow bulrush sloane gilly rosalind beatrix joan mara ottoline nell wyn agatha iris molly annie morwen vela isa rana maud sigrun isolde hilda margery wynn mother marl sister lady mistress sef old-mother astrid freya thora gudrun yrsa eira maren rowena alys alis anwen carys eluned mabyn olwen tegan rhiannon sorcha moira catrin nesta leila yasmin layla soraya farah safiya nadia fatima jamila tamar inara ada edith marian agnes cecily joyce rosamund philippa ysolde mirabel sable wren hazel ivy fern willow briar juniper posy tansy sorrel'.split())
P=json.load(open('lords.json'))
for p in P: p['female']=not p['beard'] and any(w in FEM for w in p['id'].split('-')[:2]) or (not p['beard'] and p['female'] and p['id'].split('-')[0] not in('tomas','simon','thrain','einar'))
def rgbh(h,f=1.0): return tuple(min(1,c*f) for c in hexc(h[1:]))
def setc(k,c,r=.7,bmp=0):
    a=bpy.data.materials.get(k)
    if not a: a=flat(k,c,r);mats[k]=a
    B=a.node_tree.nodes['Principled BSDF'];B.inputs['Base Color'].default_value=(*c,1);B.inputs['Roughness'].default_value=r
    if k=='pskin': B.inputs['Subsurface Weight'].default_value=.12;B.inputs['Subsurface Radius'].default_value=(.3,.12,.07)
    return a
for k,c in(('eyew','fbf6ea'),('pup','140d0c'),('glint','ffffff'),('lipd','7a2c22'),('erm','fff4e2'),('gemr','c22a3a'),('gemb','2f6fd0'),('gemg','2f9a5a')): reg(k,flat(k,hexc(c),.35 if k in('pup','gemr','gemb','gemg') else .7))
SM=None
def arc(k,pts,r0,r1=None,n=8):
    r1=r0 if r1 is None else r1;N_=len(pts)-1
    for i in range(N_): rod(k,pts[i],pts[i+1],r0+(r1-r0)*i/N_,r0+(r1-r0)*(i+1)/N_,n)
    for i in range(1,N_): q=r0+(r1-r0)*i/N_;ell(k,pts[i],(q,q,q),8)
def braid(k,x,y,z0,z1,r,n=11):
    for i in range(n): t=i/(n-1);ell(k,(x+(.05 if i%2 else -.05),y-.02*i,z0+(z1-z0)*t),(r*(1-.35*t),r*(1-.35*t),abs(z1-z0)/n*1.25),12)
    ell('gold',(x,y-.14,z1-.10),(r*.6,r*.6,.05),10);ell(k,(x,y-.15,z1-.24),(r*.5,r*.5,.14),8)
def bust(p):
    m.p.clear();TAG.clear();rr=__import__('random').Random(p['id']);old=p['age']>=55;f=p['female'];W=(p['width']-23)/6;J=(p['jaw']-10)/8;N=(p['nose']-4)/5
    setc('pskin',rgbh(p['skin']));sk=rgbh(p['skin']);setc('pnose',(min(1,sk[0]*1.08),sk[1]*.80,sk[2]*.74));setc('plip',(sk[0]*.80,sk[1]*.42,sk[2]*.40));setc('hairp',rgbh(p['hair'],1.15),.75);setc('hairp2',rgbh(p['hair'],.82),.8);setc('clo',rgbh(p['cloth'],1.12),.85);setc('clo2',rgbh(p['cloth'],.62),.9);setc('iris',rgbh(p['eyes'],1.7),.3)
    hw=.60+.10*W;hz=2.32;jaw=.40+.16*J+(0 if f else .05)
    # shoulders, robe, collar
    m.lathe('clo',0,.12,[(1.52,-1.0),(1.46,.35),(1.28,.82),(.86,1.16),(.44,1.38),(.36,1.5)],32);
    for q in(-1,1): ell('clo',(q*.98,.12,.62),(.52,.56,.46),18)
    rb=lambda z:np.interp(z,[-1,.35,.82,1.16,1.38],[1.52,1.46,1.28,.86,.44])
    def on(a,z,o=.05): q=rb(z)+o;return(q*math.sin(a),.12-q*math.cos(a),z)
    arc('gold',[on(a,.46+.62*abs(a/.92)**1.25,.06) for a in np.linspace(-.92,.92,19)],.045,.045)
    [ell('gold',on(0,z,.03),(.055,.05,.055),10) for z in(1.12,.92,.72)]
    ck=on(0,.46,.08)
    if p['head']: ell('gold',(0,ck[1]-.02,.32),(.21,.07,.21),18);ell('gemr' if p['emp'] in('aldmere','kharaz','saltreach') else 'gemg',(0,ck[1]-.09,.32),(.11,.06,.11),12)
    else: ell('gold',(0,ck[1]-.02,.37),(.13,.06,.13),12)
    e=p['emp'];fur={'aldmere':'erm','vellmark':'hairf','saltreach':'erm'}.get(e)
    if e=='vellmark' or p['hat']=='fur': fur='furm'
    if fur and(p['head'] or e=='vellmark'):
        for i in range(26):
            a=-2.55+i*5.1/25-1.57;ell(fur,(1.02*math.cos(a),.12+.94*math.sin(a),1.04-.30*max(0,-math.sin(a))),(.27,.25,.25),10)
            if fur=='erm' and i%3==1: ell('pup',(1.13*math.cos(a),.06+1.12*math.sin(a),1.06-.32*max(0,-math.sin(a))),(.045,.05,.09),6)
    elif p['hat']=='helm' or e in('emberfell',):
        for q in(-1,1):
            for j in range(3): ell('steelm',(q*(1.0+.12*j),.02,1.04-.2*j),(.46-.03*j,.52,.24),16)
            m.lathe('gold',q*.86,-.36,[(.02,1.02),(.10,1.04),(.02,1.1)],8)
    else: m.lathe('clo2',0,.1,[(1.0,1.06),(.82,1.36),(.62,1.5),(.5,1.42)],28,0,False);m.lathe('gold',0,.1,[(.995,1.05),(1.03,1.075),(.99,1.1)],28,0,False)
    m.lathe('pskin',0,.06,[(.36,1.2),(.31,1.55),(.33,1.9)],18)
    # head
    ell('pskin',(0,0,hz+.10),(hw,.60,.62),28);ell('pskin',(0,-.05,hz-.26),(jaw+.06,.50,.44-.03*(1-J)),24)
    if not f: ell('pskin',(0,-.33,hz-.58),(.19+.06*J,.17,.14),14)
    else: ell('pskin',(0,-.30,hz-.60),(.13,.14,.10),12)
    for q in(-1,1): ell('pskin',(q*(hw-.01),.03,hz+.02),(.10,.13,.17),12);ell('pnose',(q*(jaw*.74),-.415,hz-.18),(.14,.052,.10),12)
    nr=(.115+.05*N)*(.78 if f else 1.15);ell('pskin',(0,-.60,hz+.08),(.085,.12,.24),12);ell('pnose',(0,-.70-.03*N,hz-.06),(nr,nr*1.05,nr*.92),16);[ell('pnose',(q*nr*.78,-.64,hz-.09),(nr*.5,nr*.6,nr*.45),10) for q in(-1,1)]
    # eyes
    ex=.225+.02*W;ez=hz+.13;es=.150 if f else .135
    for q in(-1,1):
        ell('eyew',(q*ex,-.500,ez),(es*1.12,.10,es),18);ell('iris',(q*ex+.012,-.572,ez-.004),(es*.60,.05,es*.62),16);ell('pup',(q*ex+.014,-.607,ez-.004),(es*.34,.03,es*.36),12);ell('glint',(q*ex-.028,-.633,ez+.036),(.022,.012,.024),8)
        ell('pskin',(q*ex,-.475,ez+es*(.78 if p['stern'] else .95)),(es*1.28,.135,es*.52),16,q*(.0),0);ell('pskin',(q*ex,-.48,ez-es*.98),(es*1.2,.115,es*(.52 if old else .40)),14)
        if f: arc('pup',[(q*(ex-es*1.05),-.585,ez+es*.35),(q*ex,-.645,ez+es*.62),(q*(ex+es*1.18),-.565,ez+es*.60)],.017,.022,6)
        bz=ez+es*1.55+(.0 if p['stern'] else .05);t=(.085 if p['stern'] else -.03)*1.0;bw=.028 if f else .055
        arc('hairp2',[(q*(ex-.165),-.60,bz-t),(q*ex,-.625,bz+.045),(q*(ex+.19),-.52,bz-.01+t*.4)],bw,bw*.55,8)
    # mouth
    mz=hz-.34;sm=.075 if p['smile'] else(-.045 if p['stern'] else .02);w_=.15 if f else .185
    arc('plip' if f else 'lipd',[(-w_,-.50,mz+sm),(-w_*.5,-.555,mz+sm*.15),(0,-.57,mz-sm*.15),(w_*.5,-.555,mz+sm*.15),(w_,-.50,mz+sm)],.022,.022,6)
    if f: ell('plip',(0,-.545,mz-.035),(w_*.62,.05,.045),12)
    if p['scar']: q=1 if rr.random()<.5 else -1;arc('plip',[(q*.36,-.50,ez+.24),(q*.39,-.52,ez),(q*.36,-.50,ez-.27)],.016,.012,5)
    if old: [arc('pnose',[(q*(nr+.05),-.56,hz-.12),(q*.25,-.52,hz-.28)],.014,.01,5) for q in(-1,1)]
    # hair
    style=rr.randrange(4);hat=p['hat']
    ell('hairp',(0,.12,hz+.17),(hw+.05,.60,.62),24);
    if hat not in('hood','fur','helm','turban'):
        for i in range(9): a=-1.2+i*2.4/8;ell('hairp' if i%2 else 'hairp2',(math.sin(a)*(hw-.02),-.42*math.cos(a)-.04,hz+.56-.10*abs(math.sin(a*1.3+rr.random()))),(.17,.16,.15),10,rr.uniform(-.4,.4))
    for q in(-1,1): ell('hairp',(q*(hw+.0),.02,hz+.20),(.10,.28,.25),12)
    if f:
        if style==0:
            for q in(-1,1): braid('hairp',q*(hw+.10),-.22,hz-.05,hz-1.35,.17)
        elif style==1:
            ell('hairp',(0,.34,hz-.25),(hw+.16,.40,.95),20);[arc('hairp2' if j%2 else 'hairp',[(q*(hw+.03),-.12+j*.12,hz+.2),(q*(hw+.17),-.12+j*.13,hz-.35),(q*(hw+.10),-.10+j*.12,hz-1.0)],.13,.07,9) for q in(-1,1) for j in range(3)]
        elif style==2: ell('hairp',(0,.55,hz+.50),(.36,.36,.36),14);[ell('hairp2',(q*(hw+.05),-.05,hz-.18),(.075,.09,.30),10) for q in(-1,1)]
        else: ell('hairp',(0,.28,hz-.10),(hw+.17,.44,.66),20);[ell('hairp',(q*(hw+.07),-.10,hz-.25),(.16,.27,.40),12) for q in(-1,1)]
        [ell('gold',(q*(hw+.07),-.10,hz-.24),(.045,.045,.07),8) for q in(-1,1)]
    elif style==3 and not old: [ell('hairp',(q*(hw+.03),.14,hz-.22),(.13,.26,.38),12) for q in(-1,1)]
    if p['beard']:
        L=rr.choice((.30,.45,.75,1.0)) if p['age']>32 else rr.choice((.22,.32,.45))
        for q in(-1,1): ell('hairp',(q*(jaw+.02),-.16,hz-.22),(.13,.30,.30),14)
        ell('hairp',(0,-.30,hz-.52),(jaw+.09,.34,.26),20)
        for i in range(7): a=(i-3)/3;ell('hairp' if i%2 else 'hairp2',(a*(jaw-.02)*.92,-.44+.12*abs(a),hz-.60-L*.42*(1-a*a*.6)),(.165,.15,.20+L*.42*(1-.55*abs(a))),14,a*.25)
        if L>=.75: braid('hairp',0,-.55,hz-.95,hz-1.05-L*.5,.15,5)
    if not f and(p['beard'] or p['age']>38 and rr.random()<.45):
        for q in(-1,1): ell('hairp2',(q*.155,-.625,hz-.235),(.185,.085,.075),14,q*(.35 if p['stern'] else .12));ell('hairp2',(q*.33,-.545,hz-.265+(-.05 if p['stern'] else .045)),(.095,.06,.05),10,q*-.6)
    # hats
    z=hz+.52
    if hat=='crown':
        R0=hw*.94;m.lathe('gold',0,.05,[(R0,z-.03),(R0+.045,z),(R0+.03,z+.17),(R0-.01,z+.2)],30,0,False);n=7
        for i in range(n):
            a=-1.57+6.2832*i/n;h=.42 if i==0 else .30;c,s_=math.cos(a),math.sin(a);B_=[(R0*math.cos(a+d)*1.02,.05+R0*math.sin(a+d)*1.02,z+.15) for d in(-.42,.42)];T_=(R0*1.20*c,.05+R0*1.20*s_,z+.18+h);M_=(R0*1.0*c,.05+R0*1.0*s_,z+.16);m.add('gold',[B_[0],B_[1],T_,(M_[0]*.94,M_[1]*.94,M_[2])],[(0,1,2),(1,3,2),(3,0,2)],[[(0,0)]*3]*3);ell('gold',T_,(.065,.065,.065),10)
        [ell(('gemr','gemb','gemg')[i%3],(R0*1.08*math.cos(-1.57+d),.05+R0*1.08*math.sin(-1.57+d),z+.09),(.06,.05,.07),10) for i,d in enumerate((-1.1,-.55,0,.55,1.1))];ell('clo',(0,.1,z+.10),(R0*.93,R0*.93,.30),20)
    elif hat=='cap':
        with bend(0,.1,z,.30,.25,1.4,.8): m.lathe('clo',0,.08,[(hw+.02,z-.06),(hw+.16,z+.10),(hw+.10,z+.36),(hw*.6,z+.56),(.05,z+.62)],26)
        m.lathe('clo2',0,.08,[(hw+.03,z-.08),(hw+.09,z-.04),(hw+.08,z+.09),(hw+.01,z+.1)],26,0,False);ell('gold',(-hw*.72,-.42,z+.06),(.10,.06,.10),12);Q=[(-hw*.76,-.40,z+.06),(-hw*1.0,-.28,z+.42),(-hw*.95,-.05,z+.80),(-hw*.62,.18,z+.98)];[ell('erm' if j%2 else 'gemr',tuple(Vector(Q[j//2]).lerp(Vector(Q[j//2+1]),(j%2)/2)),(.085-.006*j,.10,.15),10,-.35+.18*j) for j in range(6)]
    elif hat=='helm':
        m.lathe('steelm',0,.06,[(hw+.10,z-.18),(hw+.13,z-.05),(hw+.08,z+.20),(hw*.72,z+.44),(.22,z+.58),(.04,z+.66)],30);m.lathe('gold',0,.06,[(hw+.11,z-.20),(hw+.17,z-.17),(hw+.16,z-.06),(hw+.12,z-.04)],30,0,False);slab('gold',[(-.055,-.42),(.055,-.42),(.075,.1),(-.075,.1)],(0,-hw-.12,z-.12),.05);ell('gold',(0,.06,z+.70),(.08,.08,.12),10)
        if e in('vellmark','emberfell'):
            for q in(-1,1): arc('erm',[(q*(hw+.08),.05,z+.10),(q*(hw+.42),.02,z+.20),(q*(hw+.58),0,z+.50),(q*(hw+.50),0,z+.86)],.12,.02,10)
        else: [ell('clo',(0,.0+.13*i,z+.80+.16*math.sin(i*.62)),(.075,.13,.19-.012*i),10) for i in range(6)]
    elif hat=='turban':
        for i in range(6): t=i/5;ell('clo' if i%2 else 'erm',(.03*(-1)**i,.06,z-.02+.44*t),(hw+.17-.30*t*t,hw+.13-.30*t*t,.135),24,(.12 if i%2 else -.12))
        ell('gold',(0,-hw-.10,z+.12),(.12,.05,.13),14);ell('gemr',(0,-hw-.14,z+.12),(.07,.05,.08),12);arc('erm',[(0,-hw-.06,z+.2),(.04,-hw*.9,z+.55),(.16,-hw*.7,z+.82)],.05,.015,7)
    elif hat in('hood','fur'):
        k='clo' if hat=='hood' else 'furm';
        with bend(0,.2,z-.1,.25,.55,1.7,1.1): m.lathe('clo' if hat=='hood' else 'clo2',0,.20,[(hw+.20,z-1.05),(hw+.22,z-.55),(hw+.18,z-.10),(hw+.02,z+.24),(hw*.62,z+.52),(.26,z+.80),(.03,z+1.06)],28,0,False)
        for i in range(22):
            a=-1.35+i*2.7/21;x=(hw+.13)*math.sin(a);zz=hz-.02+.74*math.cos(a);ell(k if hat=='fur' else 'clo2',(x,-.20-.10*math.cos(a),zz),(.17,.19,.17) if hat=='fur' else (.17,.20,.17),12)
        # open the front of the hood: nothing of it may cover the face
        for kk in('clo','clo2'):
            v,F,u=m.p.get(kk,[[],[],[]]);keep=[];nu=[];o=0
            for fc in F:
                c=[sum(v[i][j] for i in fc)/len(fc) for j in range(3)];hide=c[1]<-.12 and abs(c[0])<hw*.98 and hz-.95<c[2]<hz+.62 and c[1]>-.85 and abs(c[0])/hw<1 and not(c[2]<1.55)
                if not hide: keep.append(fc);nu+=u[o:o+len(fc)]
                o+=len(fc)
            if v: m.p[kk]=[v,keep,nu]
    # a slight turn of the head and of the whole person
    ty=math.radians(p['tilt']*3.2+(8 if p['tilt']>=0 else -8));C,S=math.cos(ty),math.sin(ty)
    for v in m.p.values(): v[0]=[(x*C-y*S,x*S+y*C,z) for x,y,z in v[0]]
reg('furm',flat('furm',hexc('b39a78'),1));a=flat('steelm',hexc('c3ccd6'),.3);a.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.6;reg('steelm',a)
w=s.world;w.use_nodes=True;B=w.node_tree.nodes['Background'];B.inputs[0].default_value=(.74,.80,1,1);B.inputs[1].default_value=.75;sun((.60,.62,-.62),4.2,(1,.82,.60),.12);sun((-.75,.25,-.25),1.3,(.62,.72,1),.3)
s.render.film_transparent=True;cam((0,-9.6,2.5),(0,0,2.10),92)
if __name__=='__main__':
    only=sys.argv[1:];os.makedirs('lords',exist_ok=True);smooth=set(mats)|{'pskin','pnose','plip','hairp','hairp2','clo','clo2','iris'}
    if only==['guests']:
        rr=__import__('random').Random(5);G=[]
        for i in range(40): q=dict(rr.choice(P));e=rr.choice(('aldmere','vellmark','highcairn','thornwood','emberfell','kharaz','fenmoor','saltreach'));fe=i%2==1;q.update(id='g%02d'%i,emp=e,cloth=dict(aldmere='#274879',vellmark='#485967',highcairn='#326044',thornwood='#486033',emberfell='#94382b',kharaz='#aa6528',fenmoor='#235348',saltreach='#236272')[e],hat=rr.choice({'kharaz':('turban','helm')}.get(e,('helm','cap','hood','fur' if e=='vellmark' else 'cap'))),head=False,female=fe,beard=not fe and rr.random()<.6,age=rr.randrange(24,60),skin=rr.choice(('#e1a47a','#c48155','#edbd94','#a56749','#d99164','#935740')),hair=rr.choice(('#302321','#643d29','#a6572b','#523425','#bc884a','#928172')),width=rr.randrange(23,30),jaw=rr.randrange(10,19),nose=rr.randrange(3,9),tilt=rr.randrange(-5,6),stern=rr.random()<.4,smile=rr.random()<.4,scar=rr.random()<.3,eyes=rr.choice(('#374838','#563722','#39485b')));G.append(q)
        P=G;only=[]
        json.dump([dict(female=g['female'],beard=g['beard'],emp=g['emp']) for g in G],open('guests.json','w'))
    for p in P:
        if only and p['id'] not in only: continue
        if not only and os.path.exists(f"lords/{p['id']}.exr"): continue
        bust(p);q=m.build(mats,'b',smooth);out(f"/home/claude/rt/lords/{p['id']}.exr",300,350,28,True,'Standard')
        for o in q: d=o.data;bpy.data.objects.remove(o);bpy.data.meshes.remove(d)
    json.dump({p['id']:dict(emp=p['emp'],female=p['female']) for p in P},open('lords2.json','w')) if P[0]['id'][0]!='g' or len(P)>60 else None
