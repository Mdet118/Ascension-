from rd import read;import numpy as np,cv2,sys
RG=np.random.default_rng(3)
def ns(h,w,s,o=4,seed=0):
    r=np.random.default_rng(seed);o_=np.zeros((h,w),'float32');a=1;t=0
    for i in range(o):
        q=max(2,s/2**i);g=r.random((int(h/q)+3,int(w/q)+3)).astype('float32');o_+=a*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC);t+=a;a*=.5
    return o_/t
def warp(x,amp,s,seed):
    h,w=x.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype('float32');return cv2.remap(x,xx+(ns(h,w,s,3,seed)-.5)*2*amp,yy+(ns(h,w,s,3,seed+1)-.5)*2*amp,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def load(p):
    e=read(p);g=lambda k:next(v for n,v in e.items() if k in n)
    d=dict(c=np.clip(g('Combined')[...,:3],0,4),z=g('Depth').astype('float32'),i=g('Material Index'),a=g('Diffuse Color'));d['n']=np.stack([g('Normal.'+k) for k in 'XYZ'],-1);uv=[k for k in e if '.UV.' in k and k[-1] in 'UV'];
    d['uv']=np.stack([e[k] for k in sorted(uv)][:2],-1) if len(uv)>1 else e[uv[0]][...,:2]
    d['sky']=(d['z']>5e3);d['t']=np.clip(d['c'].mean(-1),0,1)**(1/2.2);d['t'][d['sky']]=1;return d
def edges(d,inner=True):
    z=np.log(np.minimum(d['z'],2000));L=np.abs(cv2.Laplacian(z,cv2.CV_32F,ksize=1));a=np.clip((L-.004)/.012,0,1);n=d['n'];g=sum(np.abs(cv2.Sobel(n[...,k],cv2.CV_32F,1,0,ksize=1))+np.abs(cv2.Sobel(n[...,k],cv2.CV_32F,0,1,ksize=1)) for k in range(3));b=np.clip((g-.5)/.7,0,1);i=d['i'].astype('float32');c=((np.abs(cv2.Sobel(i,cv2.CV_32F,1,0,ksize=1))+np.abs(cv2.Sobel(i,cv2.CV_32F,0,1,ksize=1)))>.4).astype('float32')
    return a,np.maximum(b*.8,c*.9)
def bricks(d,w,h,mat=(1,2),th=.07):
    u,v=d['uv'][...,0],d['uv'][...,1];r=np.floor(v/h);fv=np.abs(v/h-np.round(v/h));uu=u/w+(r%2)*.5;fu=np.abs(uu-np.round(uu));px=np.abs(np.gradient(v)[0])+np.abs(np.gradient(v)[1])+1e-6;pu=np.abs(np.gradient(u)[0])+np.abs(np.gradient(u)[1])+1e-6
    m=np.maximum(np.clip(1.3-fv*h/px,0,1),np.clip(1.3-fu*w/pu,0,1));m[(px>h*.45)|(px>1)]=0;m[~np.isin(d['i'].astype(int),mat)]=0;key=(np.floor(uu)*73+r*179).astype('int64')%997;return m.astype('float32'),key/997.
def hatch(h,w,ang,per,tone,seed,wob=2.4):
    yy,xx=np.mgrid[0:h,0:w].astype('float32');C,S=np.cos(ang),np.sin(ang);u=xx*C+yy*S;v=-xx*S+yy*C+(ns(h,w,170,3,seed)-.5)*wob*9+(ns(h,w,26,2,seed+5)-.5)*wob;k=np.floor(v/per);f=np.abs(v/per-k-.5)*2
    r=np.random.default_rng(seed).random(4096);off=r[(k.astype(int)*7)%4096];L=70+80*r[(k.astype(int)*3+9)%4096];s=(u/L+off*9);b=s-np.floor(s);prs=np.clip(np.minimum(b,1-b)*7,0,1)*(.55+.45*r[((np.floor(s)*31+k*17).astype(int))%4096])
    wd=np.clip(tone,0,1)*1.0;return np.clip((wd-f)*per*.55+.1,0,1)*prs*(tone>.03)
def dil(x,n): return cv2.dilate(x,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n)))
def pencil(d):
    h,w=d['t'].shape;paper=.955+.035*(ns(h,w,3,3,1)-.5)*2+.02*(ns(h,w,300,3,2)-.5);t=d['t']*(.55+.45*np.clip(d['a'].mean(-1),0,1)**.45)/.95;t[d['sky']]=1
    dist=np.clip(np.exp(-(np.minimum(d['z'],900)-60)/120),.18,1);dk=np.clip(1.08-t,0,1)*dist;dk=cv2.GaussianBlur(dk,(0,0),1.6);ink=np.zeros((h,w),'float32')
    for a,lo,g,s in((-.95,.12,.62,11),(-.6,.34,.6,12),(.75,.52,.62,13),(.05,.7,.6,14)): ink=1-(1-ink)*(1-g*hatch(h,w,a,5.2,np.clip((dk-lo)*1.9,0,.95),s))
    ink=np.maximum(ink,.16*cv2.GaussianBlur(dk,(0,0),5)*(.6+.8*ns(h,w,5,3,31)))
    a,b=edges(d);m,k=bricks(d,.95,.48);m2,k2=bricks(d,.6,.5,(4,5,6))
    br=m*(k>.58)*np.clip(ns(h,w,60,3,8)*2.6-.9,0,1)*.6*dist;br=np.maximum(br,m2*(k2>.35)*.55*dist)
    for q,(am,s,g) in enumerate(((1.6,21,.95),(3.2,25,.6),(4.6,29,.34))):
        l=np.maximum(a,b*.8);l=cv2.GaussianBlur(dil(l,2 if q else 3),(0,0),.7);l=warp(l,am,75,s);ink=1-(1-ink)*(1-np.clip(l*1.3,0,1)*g*(.45+.75*ns(h,w,38,3,s+2))*dist)
    ink=1-(1-ink)*(1-warp(br,1.4,50,41))
    gr=ns(h,w,2.2,2,6);ink=np.clip(ink*(.72+.62*gr),0,1)
    yy,xx=np.mgrid[0:h,0:w].astype('float32');vg=np.clip(1.35-1.5*(((xx/w-.5)/.62)**4+((yy/h-.52)/.60)**4)+.6*(ns(h,w,90,3,51)-.5),0,1);ink*=vg
    for y0,x0,x1 in((.05,.08,.5),): pass
    gl=np.zeros((h,w),'float32')   # construction lines
    for (x0,y0,x1,y1) in((.5,.0,.5,1),(.04,.665,.97,.655),(.12,.98,.56,.06),(.9,.98,.5,.05)): cv2.line(gl,(int(x0*w),int(y0*h)),(int(x1*w),int(y1*h)),1,1,cv2.LINE_AA)
    ink=np.maximum(ink,warp(gl,2,200,61)*.2*(.4+ns(h,w,30,2,62)));p=paper[...,None]*np.array([.985,.98,.96]);return p*(1-ink[...,None])+ink[...,None]*np.array([.20,.20,.22])
def woodcut(d):
    h,w=d['t'].shape;t=d['t']*(.35+.65*np.clip(d['a'].mean(-1),0,1)**.5)/.9;t[d['sky']]=1;dk=np.clip(1.05-cv2.GaussianBlur(t.astype('float32'),(0,0),1.6),0,1);n=d['n'];
    yy,xx=np.mgrid[0:h,0:w].astype('float32');u,v=d['uv'][...,0],d['uv'][...,1];ink=np.zeros((h,w),'float32');idx=d['i'].astype(int)
    def cutl(coord,tone,j): f=np.abs(coord-np.floor(coord)-.5)*2;return np.clip((tone*1.12+(ns(h,w,18,2,j)-.5)*.35-f)*3.2,0,1)
    wall=np.isin(idx,(1,2,8));roof=np.isin(idx,(4,5,6));grd=np.isin(idx,(11,12,13,14,15));wb=(ns(h,w,60,3,5)-.5)*7
    ink=np.where(wall,cutl((xx+wb)/8.5,np.clip(dk*1.35-.33,0,1),1),ink);ink=np.where(roof,cutl((xx*.94+yy*.34+wb)/8,np.clip(dk*.95-.02,.16,1),2),ink)
    ink=np.where(grd,cutl((yy+wb*3+(xx-w/2)**2/9000)/9.5,np.clip(dk*1.25-.28,0,1),3),ink);ink=np.where(np.isin(idx,(3,7)),1,ink)
    sx,sy=.79*w,.16*h;r=np.hypot(xx-sx,yy-sy);an=np.arctan2(yy-sy,xx-sx)
    sk=cutl((r+wb*1.5)/15,np.clip(.30+.1*np.sin(an*3),0,1),4)*(r>.17*w);rays=(np.abs(((an/6.2832*28)%1)-.5)*2<np.clip(1.15-r/(.23*w),0,1)*.7)&(r>.10*w);cl=ns(h,w,210,3,77);sky=sk*(cl<.56)*(~rays)*(r>.235*w)
    ink=np.where(d['sky'],sky,ink);m,_=bricks(d,1.5,.72);ink=np.maximum(ink,dil(warp(m,1.2,40,8),2)*.95)
    a,b=edges(d);l=np.maximum(dil(a,6),dil(b,3));l=cv2.GaussianBlur(warp(l,2.0,34,9),(0,0),1.1);ink=np.maximum(ink,np.clip((l-.34)*5,0,1))
    ring=np.abs(r-.095*w)<4;ink=np.where(d['sky']&ring,1,ink);ink=cv2.GaussianBlur(ink.astype('float32'),(0,0),.8);ink=np.clip((ink-.42)*5,0,1);ink*=np.clip(1.18-np.clip(ns(h,w,2.5,2,12)-.62,0,1)*5*ns(h,w,120,3,13)*2,0,1)
    paper=np.array([.93,.875,.75])*(.95+.07*ns(h,w,4,3,1)+.05*ns(h,w,200,3,2))[...,None];col=paper.copy();off=lambda mk,dx,dy:np.roll(np.roll(mk,dx,1),dy,0)
    red=off(np.isin(idx,(4,5,10))|(d['sky']&(r<.095*w)),5,-4);och=off(np.isin(idx,(6,12,9,11)),-4,4)
    tx=(.82+.3*ns(h,w,3,2,20)*ns(h,w,40,2,21)*2)[...,None];col=np.where(red[...,None],col*np.array([.80,.27,.20])*tx,col);col=np.where(och[...,None],col*np.array([.95,.76,.42])*tx,col)
    return np.clip(col*(1-ink[...,None])+ink[...,None]*np.array([.09,.075,.07]),0,1)
def wash(d):
    h,w=d['t'].shape;t=d['t']*(.42+.58*np.clip(d['a'].mean(-1),0,1)**.55)/.95;t[d['sky']]=1;z=np.minimum(d['z'],400);yy,xx=np.mgrid[0:h,0:w].astype('float32')
    dist=np.where(d['sky'],0,np.clip(np.exp(-(z-70)/62),.10,1));dk=np.clip(1.02-t,0,1)
    a1=cv2.GaussianBlur(warp(dk.astype('float32'),9,60,1),(0,0),6);a2=cv2.GaussianBlur(warp(dk.astype('float32'),4,30,3),(0,0),2);q=lambda x,n:np.round(x*n)/n
    ink=(.42*a1+.62*cv2.GaussianBlur(q(a2,5).astype('float32'),(0,0),1.2))*cv2.GaussianBlur(dist.astype('float32'),(0,0),3);ink*=.72+.6*ns(h,w,46,5,5)
    rk=np.isin(d['i'].astype(int),(15,));dry=np.clip(ns(h,w,7,2,9)*1.2+ns(h,w,70,2,10)*.8-1.05,0,1)*2.2;ink+=np.where(rk,dry*dk*.8*dist,0)
    a,b=edges(d);wd=ns(h,w,55,3,14);l=np.maximum(a*1.,b*.75);l=np.where(wd>.55,dil(l,6),np.where(wd>.45,dil(l,3),l));l=cv2.GaussianBlur(warp(l.astype('float32'),3.4,48,15),(0,0),1);l=np.clip(l*1.35,0,1)*np.clip(.35+1.4*ns(h,w,24,3,16)-.2,0,1);ink=1-(1-np.clip(ink,0,1))*(1-l*.93*dist)
    mist=np.clip(ns(h,w,330,4,22)*1.7-.45+.9*np.clip((yy/h-.70)/.28,0,1),0,1)*np.clip((yy/h-.42)/.25,0,1);ink*=1-.92*mist
    halo=np.hypot(xx-.24*w,yy-.17*h);sun_=np.clip((.085*w-halo)/3,0,1)*(.82+.3*ns(h,w,20,3,30));bird=np.zeros((h,w),'float32')
    for x,y,s in((.70,.12,1),(.76,.15,.8),(.66,.165,.7),(.80,.105,.6)):
        X,Y=int(x*w),int(y*h);S=int(17*s);cv2.ellipse(bird,(X-S,Y),(S,int(S*.55)),0,200,345,1,3,cv2.LINE_AA);cv2.ellipse(bird,(X+S,Y),(S,int(S*.55)),0,195,340,1,3,cv2.LINE_AA)
    ink=np.maximum(ink,bird*.8);paper=np.array([.955,.94,.895])*(.965+.05*ns(h,w,4,3,1)+.03*ns(h,w,260,3,2))[...,None];c=paper*(1-ink[...,None])+ink[...,None]*np.array([.085,.085,.10])
    rf=(np.isin(d['i'].astype(int),(10,))).astype('float32');rd=np.maximum(cv2.GaussianBlur(dil(rf,3),(0,0),1),np.where(d['sky'],sun_,0))[...,None]*.9;return np.clip(c*(1-rd)+rd*np.array([.76,.17,.13]),0,1)
def glass(d):
    h,w=d['t'].shape;yy,xx=np.mgrid[0:h,0:w].astype('float32');idx=np.where(d['sky'],0,d['i']).astype(int);idx[idx==2]=1;P=RG.random((1500,2))*[w,h];from scipy.spatial import cKDTree
    pts=[]
    for _ in range(26000):
        p=RG.random(2)*[w,h];
        k=idx[int(p[1]),int(p[0])];r={0:64,11:52,12:44,14:40,1:38,4:34}.get(k,24)
        pts.append((p[0],p[1],r))
    keep=[];grid={}
    for x,y,r in pts:
        cx,cy=int(x//30),int(y//30);ok=True
        for i in range(cx-3,cx+4):
            for j in range(cy-3,cy+4):
                for a,b in grid.get((i,j),()):
                    if (a-x)**2+(b-y)**2<r*r: ok=False;break
                if not ok:break
            if not ok:break
        if ok: keep.append((x,y));grid.setdefault((cx,cy),[]).append((x,y))
    P=np.array(keep);_,cell=cKDTree(P).query(np.stack([xx.ravel(),yy.ravel()],-1));cell=cell.reshape(h,w);key=cell*20+idx;_,inv=np.unique(key,return_inverse=True);inv=inv.reshape(h,w);n=inv.max()+1;cnt=np.bincount(inv.ravel(),minlength=n);T=np.bincount(inv.ravel(),d['t'].ravel(),n)/cnt;CY=np.bincount(inv.ravel(),yy.ravel(),n)/cnt/h;CX=np.bincount(inv.ravel(),xx.ravel(),n)/cnt/w;I=np.zeros(n,int);I[inv.ravel()]=idx.ravel()
    pal={0:None,1:('e9d9a8','c9a86a','f3e9c6'),2:('b98a4a','d9b066'),3:('1a2350','24306b'),4:('b3202a','d23a2e','8f1530'),5:('c8542a',),6:('e0952e',),7:('6a3a1c','8a4d22'),8:('f0e2b8',),9:('ffcf4a','f7b52c'),10:('ffcf4a','f2453d'),11:('2f8a4a','4fae52','6cc24e','1f6d4a'),12:('ffd36a','f3b63c'),13:('58c4e8','3a9fd6','8fdcf2'),14:('0f5a46','1c7a58','2a8f6f'),15:('8a86a0',),16:('2b62d9','4a86f0')}
    col=np.zeros((n,3));rr=RG.random(n)
    for k in range(n):
        if I[k]==0:
            rd=np.hypot(CX[k]-.5,(CY[k]-.30)*1.1);A=[np.array(hexv(c)) for c in ('ffe9a0','f9b84a','e5652f','8a3f9a','3a3f9e','1f2a72')];q=np.clip(rd/.62,0,.999)*5;j=int(q);col[k]=A[j]*(1-q+j)+A[j+1]*(q-j)
        else:
            p=pal.get(I[k]) or ('cccccc',);p=[x for x in p if len(x)==6] or ['cccccc'];col[k]=hexv(p[int(rr[k]*len(p))])
        col[k]*=(.72+.5*RG.random())*(.55+.62*T[k] if I[k] else 1)
    x=col[inv];x*=(.80+.42*ns(h,w,60,4,3)+.10*(ns(h,w,7,2,4)-.5))[...,None]
    e=((np.abs(cv2.Sobel(inv.astype('float32'),cv2.CV_32F,1,0,ksize=1))+np.abs(cv2.Sobel(inv.astype('float32'),cv2.CV_32F,0,1,ksize=1)))>.5).astype('float32');a,b=edges(d);a=a*(a>.6);e2=np.maximum(a,((np.abs(cv2.Laplacian(idx.astype('float32'),cv2.CV_32F))>.5)*1.).astype('float32'))
    L=np.maximum(dil(e,3),dil(e2,5));L=np.clip((cv2.GaussianBlur(L,(0,0),1.5)-.35)*4,0,1);dd=cv2.distanceTransform((L<.5).astype('uint8'),cv2.DIST_L2,5);x*=np.clip(.62+dd/16,0,1.12)[...,None];gx=cv2.Sobel(cv2.GaussianBlur(L,(0,0),2),cv2.CV_32F,1,1,ksize=5);sh=np.clip(.11+gx*.05,0.04,.42)
    glow=cv2.GaussianBlur((x*(1-L[...,None])).astype('float32'),(0,0),22);x=x*(1-L[...,None])+L[...,None]*(sh[...,None]*np.array([.9,.95,1.05]));x=x+glow*.30;return np.clip((x-.03)*1.08,0,1)
def hexv(c): return [int(c[i:i+2],16)/255 for i in(0,2,4)]
def tapestry(d):
    h,w=d['t'].shape;yy,xx=np.mgrid[0:h,0:w].astype('float32');idx=np.where(d['sky'],0,d['i']).astype(int);pal={0:'e4d6b6',1:'c9a86c',2:'8a4b32',3:'2d3a4a',4:'a5402f',5:'b8683a',6:'c99a3f',7:'6b4128',8:'e9dcc0',9:'d8a63c',10:'a5402f',11:'7d8f58',12:'d2b06a',13:'2f5575',14:'3f6f5c',15:'777777',16:'2f5575'}
    lut=np.array([hexv(pal.get(i,'888888')) for i in range(17)]);base=lut[idx];f=lambda k,s:(ns(h,w,s,3,k)-.5)
    # couching: long threads laid side by side, held by crossing stitches
    def thr(ang,per): 
        v=-xx*np.sin(ang)+yy*np.cos(ang)+f(3,40)*3;u=xx*np.cos(ang)+yy*np.sin(ang);k=np.floor(v/per);r=np.random.default_rng(8).random(2048);q=np.sqrt(np.clip(1-((v/per-k-.5)*2)**2,0,1));tw=.5+.5*np.sin((u+v*1.2)*1.5+r[k.astype(int)%2048]*6);hold=(np.abs(((u+ (k%2)*13)/26)%1-.5)<.055);return (.52+.52*q)*(.86+.16*tw)*(.86+.26*r[(k.astype(int)*5)%2048]),hold
    A,hA=thr(np.pi/2,5.2);B,hB=thr(.72,5.2);C_,hC=thr(0,5.2);st=np.where(np.isin(idx,(1,2,8,3)),A,np.where(np.isin(idx,(4,5,6,12)),B,C_));hd=np.where(np.isin(idx,(1,2,8,3)),hA,np.where(np.isin(idx,(4,5,6,12)),hB,hC))
    lin=.86+.10*np.sin(xx*2*np.pi/4.2)*np.cos(yy*2*np.pi/8.4)+.10*np.cos(yy*2*np.pi/4.2)*np.sin(xx*2*np.pi/8.4)+.12*f(5,3)+.16*f(6,240);bg=np.isin(idx,(0,));x=np.where(bg[...,None],base*lin[...,None],base*st[...,None]*(.86+.28*np.clip(d['t'],0,1))[...,None]);x=np.where((hd&~bg)[...,None],x*.80,x)
    a,b=edges(d);i=idx.astype('float32');e=((np.abs(cv2.Sobel(i,cv2.CV_32F,1,0,ksize=1))+np.abs(cv2.Sobel(i,cv2.CV_32F,0,1,ksize=1)))>.4).astype('float32');l=warp(dil(np.maximum(e,a),5),1.6,30,9);l=np.clip((cv2.GaussianBlur(l,(0,0),1.1)-.35)*4,0,1);rope=.55+.45*np.sin((xx+yy)*.9);sh=np.roll(np.roll(l,3,0),3,1);x=x*(1-.4*np.clip(sh-l,0,1))[...,None];x=x*(1-l[...,None])+l[...,None]*np.array([.20,.15,.15])*(.7+.75*rope)[...,None]
    bw=int(.088*h)   # borders with beasts and diamonds
    for top in(0,1):
        y0=0 if top==0 else h-bw;B_=np.zeros((bw,w,3))+np.array(hexv('e4d6b6'))*lin[y0:y0+bw,:,None];cv=(B_*255).astype('uint8').copy();n=9
        for k in range(n):
            X=int((k+.5)*w/n);Y=bw//2
            if k%2==0: cv2.fillConvexPoly(cv,np.array([(X-34,Y),(X,Y-34),(X+34,Y),(X,Y+34)]),[int(255*c) for c in hexv(('a5402f','2f5575','c99a3f')[k//2%3])],cv2.LINE_AA);cv2.circle(cv,(X,Y),11,(232,218,190),-1,cv2.LINE_AA)
            else:
                c=[int(255*q) for q in hexv(('5f7a4e','2f5575','a5402f','c99a3f')[k//2%4])];cv2.ellipse(cv,(X,Y+3),(28,13),0,0,360,c,-1,cv2.LINE_AA);cv2.circle(cv,(X+27,Y-12),10,c,-1,cv2.LINE_AA);[cv2.line(cv,(X+o,Y+10),(X+o-4,Y+32),c,5,cv2.LINE_AA) for o in(-18,-9,10,19)];cv2.ellipse(cv,(X-36,Y-10),(14,18),0,20,200,c,5,cv2.LINE_AA);[cv2.line(cv,(X+27+o,Y-20),(X+27+o*2,Y-31),c,4,cv2.LINE_AA) for o in(-3,4)]
        cv=cv/255.;m=(np.abs(cv-B_).sum(-1)>.12)[...,None];x[y0:y0+bw]=np.where(m,cv*(A[y0:y0+bw,:,None]),B_)
        ln=bw-5 if top==0 else h-bw;x[ln:ln+9]=np.array(hexv('8a4b32'))*(.6+.5*rope[ln:ln+9])[...,None]
    return np.clip(x,0,1)
if __name__=='__main__':
    for n in sys.argv[1:]:
        f=dict(sketch=pencil)[n] if n=='sketch' else globals()[n];x=f(load(n+'.exr'));cv2.imwrite(n+'.png',(np.clip(x,0,1)[...,::-1]*255).astype('uint8'));print(n,'ok',flush=True)
