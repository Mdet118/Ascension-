from hand import *
def cols(d): return np.clip(d['c'],0,1)**(1/2.2)
def smooth(x,a,b): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def ld(p):
    e=read(p);d=load(p);k=[n for n in e if 'Position' in n]
    P=[e[n] for n in sorted(k)];d['p']=np.stack(P[:3],-1) if len(P)>1 else P[0][...,:3];d['al']=e[[n for n in e if 'Combined' in n][0]][...,3];return d
def story(d,s=1,fine=0):
    h,w=d['t'].shape;x=cols(d).astype('float32');x=cv2.bilateralFilter(x,0,.10,5*s);x=x*.55+cv2.GaussianBlur(x,(0,0),2.2*s)*.45;l=x.mean(-1,keepdims=True);x=l+(x-l)*1.28;sh=np.clip(.62-l,0,1);x=x+sh*np.array([.02,.0,.10])
    n=ns(h,w,120*s,4,1)-.5;n2=ns(h,w,28*s,3,2)-.5;x=1-(1-x)*(1+.95*n+.42*n2)[...,None];x=x*.95+.05
    idx=d['i'].astype(int);i=idx.astype('float32');e=((np.abs(cv2.Sobel(i,cv2.CV_32F,1,0,ksize=1))+np.abs(cv2.Sobel(i,cv2.CV_32F,0,1,ksize=1)))>.4).astype('float32');pool=cv2.GaussianBlur(dil(e,3),(0,0),4*s)*.9;x=1-(1-x)*(1+.55*pool)[...,None]
    a,b=edges(d);L=np.maximum(a,b*.8);L=np.where(fine,cv2.GaussianBlur(L.astype('float32'),(0,0),.55)*.62,cv2.GaussianBlur(dil(L,2 if s<1.3 else 3),(0,0),.75)).astype('float32');L=warp(L,1.5*s,44*s,5);L=np.clip(L*1.35,0,1)*np.clip(.5+.9*ns(h,w,36*s,3,6)-.05,0,1);x=x*(1-L[...,None]*.82)+L[...,None]*.82*np.array([.27,.17,.14])
    return np.clip(x*(.965+.07*(ns(h,w,2.4,2,7)))[...,None],0,1)
def pen(d,s=1,dense=1):
    h,w=d['t'].shape;paper=(.968+.03*(ns(h,w,3,3,1)-.5)*2)[...,None]*np.array([1,.985,.945]);t=d['t']*(.62+.38*np.clip(d['a'].mean(-1),0,1)**.45)/.95;t[d['sky']]=1;dk=cv2.GaussianBlur(np.clip(1.06-t,0,1),(0,0),1.5);ink=np.zeros((h,w),'float32')
    for a,lo,g,q in((-.95,.15,.52,11),(.75,.42,.5,13),(-.55,.60,.55,12)): ink=1-(1-ink)*(1-g*dense*hatch(h,w,a,5.6*s,np.clip((dk-lo)*1.8,0,.9),q))
    a,b=edges(d)
    for q,(am,sd,g) in enumerate(((1.5,21,.92),(3,25,.5),(4.2,29,.26))):
        l=np.maximum(a,b*.8);l=cv2.GaussianBlur(dil(l,2),(0,0),.75);l=warp(l,am*s,75*s,sd);ink=1-(1-ink)*(1-np.clip(l*1.4,0,1)*g*(.5+.7*ns(h,w,38*s,3,sd+2)))
    ink=np.clip(ink*(.74+.55*ns(h,w,2.2,2,6)),0,1)[...,None];return paper*(1-ink)+ink*np.array([.24,.23,.25])
def bleed(A,B,f,s=1):   # f>0: colour. the wash pools dark at its edge and leaves drops ahead
    h,w=f.shape;f=f+(ns(h,w,150*s,5,31)-.5)*1.5+(ns(h,w,26*s,3,32)-.5)*.34;m=smooth(f,-.03,.03);rim=np.exp(-((f-.035)/.05)**2)*m;wet=np.exp(-np.maximum(f,0)/.35)*m;B=B*(1-.22*rim[...,None]*np.array([.7,.9,.8]))+(1-B)*.10*wet[...,None]
    sp=np.zeros((h,w),'float32');r=np.random.default_rng(9)
    for _ in range(340):
        x,y=int(r.random()*w),int(r.random()*h)
        if -.42<f[y,x]<-.02: cv2.circle(sp,(x,y),max(1,int(r.exponential(3.2)*s)),1,-1,cv2.LINE_AA)
    m=np.maximum(m,sp*.85)[...,None];return A*(1-m)+B*m
if __name__=='__main__':
    for n in sys.argv[1:]:
        d=ld(n+'.exr');h,w=d['t'].shape;s=h/1500;P=d['p'];far=(d['i']==18)&(d['z']>(135 if n!='hero' else 9e9));d['z'][far]=1e10;d['i'][far]=0;d['n'][far]=0;d['n'][d['i']==0]=0;d['t'][far]=1;d['c'][far]=.95;d['sky']|=far;idx=d['i'].astype(int);small=np.isin(idx,(24,25,26,27,10,16)) if n=='battle' else np.zeros((h,w),bool);small|=(n in('battle',))&np.isin(idx,(9,7,8))&(P[...,1]<24)&(np.abs(P[...,0])<27)|(n=='town')&(np.isin(idx,(24,25,26))|(np.hypot(P[...,0],P[...,1]-1)<8.6)&(P[...,2]>.3));small=dil(small.astype('float32'),5)>0;X,Y=P[...,0],P[...,1]
        A,B=pen(d,s),story(d,s,small)
        if n=='hero':
            f=(X+9.5+3*np.sin(Y*.13)+.10*(Y-5))/9.5;f=np.where(P[...,2]<-2.6,2,f);x=bleed(A,B,f.astype('float32'),s);bg=(idx==0)|(idx==40);yy=np.linspace(0,1,h)[:,None];g=np.array([.95,.90,.80])*(1-yy[...,None]*.12);sh=np.where(idx==40,np.clip(d['c'].mean(-1)/np.percentile(d['c'][idx==40].mean(-1),80),.45,1),1);sh=cv2.GaussianBlur(sh.astype('float32'),(0,0),7);x=np.where(bg[...,None],g*sh[...,None]*(.97+.05*ns(h,w,4,3,3))[...,None],x)
        if n=='town':
            r=np.hypot(X/34,(Y-9)/36);f=(1.22-r)*2.6
            for a,b in((16,-11),(19.5,-4)): f=np.minimum(f,(np.hypot(X-a,Y-b)-4.6)/2.2)
            x=bleed(A,B,f.astype('float32'),s)
        if n=='battle':
            f=(7.5+2.5*np.sin(X*.2)-Y)/9;f=np.where(d['sky'],-3,f);x=bleed(A,B,f.astype('float32'),s);men=np.isin(idx,(10,16,24,25,26,27))|(np.isin(idx,(9,7,8))&(Y<24)&(np.abs(X)<27));mm=cv2.GaussianBlur(dil(men.astype('float32'),3),(0,0),.8)[...,None];x=x*(1-mm)+B*mm
        cv2.imwrite(n+'.png',(np.clip(x,0,1)[...,::-1]*255).astype('uint8'));print(n,flush=True)
