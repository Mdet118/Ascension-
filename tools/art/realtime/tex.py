import sys,os;src=open('fin2.py').read();exec(src)
from PIL import Image
def wp(n,x,q=84): Image.fromarray((np.clip(x,0,1)*255).astype('uint8')).save('web/'+n,quality=q,method=6);print(n,os.path.getsize('web/'+n)//1024,'KB')
def film(c): c=np.maximum(c,0);x=np.clip((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0,1)**(1/2.2);l=x.mean(-1,keepdims=True);return np.clip(l+(x-l)*1.16,0,1)
W=sys.argv[1:]
if 'hatch' in W:   # R light shading, G dark cross shading, B soft noise, A paper: all repeat without a seam
    n=512;yy,xx=np.mgrid[0:n,0:n].astype('float32')
    def tn(s,o,seed):
        r=np.random.default_rng(seed);a=np.zeros((n,n));t=0;A=1
        for i in range(o): k=int(s*2**i);g=r.random((k,k));g=np.pad(g,((2,3),(2,3)),mode='wrap').astype('float32');c=((np.arange(n)+.5)/n*k+1.5).astype('float32');a+=A*cv2.remap(g,np.tile(c,(n,1)),np.tile(c[:,None],(1,n)),cv2.INTER_CUBIC);t+=A;A*=.5
        return a/t
    def ht(sg,per,seed,g): v=(xx+sg*yy)/n*per+(tn(3,3,seed)-.5)*1.1;f=np.abs(v-np.floor(v)-.5)*2;return np.clip((g-f)*3,0,1)*(.45+.75*tn(9,2,seed+3))
    b=tn(5,5,1);b=(b-b.min())/(b.max()-b.min());a=np.dstack([ht(-1,40,11,.52),np.maximum(ht(1,40,17,.5),ht(-1,40,11,.6)),b,tn(64,2,5)]);Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save('web/hatch.webp',lossless=True,exact=True);print('hatch',os.path.getsize('web/hatch.webp')//1024)
if 'sprites' in W:
    A=np.zeros((1024,2048,4));B=np.zeros((1024,2048,4))
    for i in range(8):
        d=ld(f'sp{i}.exr');al=d['al'];e=read(f'sp{i}.exr');c=e[[k for k in e if 'Combined' in k][0]][...,:3]/np.maximum(al,.02)[...,None];x=film(c*1.0).astype('float32');m=(al>.5).astype('uint8')
        x=cv2.inpaint((x*255).astype('uint8'),(1-m)*255 if 0 else cv2.bitwise_and(cv2.dilate(m,np.ones((9,9))),1-m)*255,4,cv2.INPAINT_TELEA)/255.
        t=np.clip(cv2.GaussianBlur(x.mean(-1).astype('float32'),(0,0),4)*1.5,0,1);dk=1-t;p=np.ones((512,512),'float32')
        for a,lo,g,q in((-.95,.25,.5,3),(.75,.5,.5,4)): p*=1-g*hatch(512,512,a,11,np.clip((dk-lo)*1.8,0,.85),q,4)
        mm=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7)));ed=cv2.dilate(mm,np.ones((3,3)))-cv2.erode(mm,np.ones((7,7)));p*=1-.72*np.clip(cv2.GaussianBlur(ed.astype('float32'),(0,0),1.2),0,1)
        r,cx=i//4,i%4;A[r*512:r*512+512,cx*512:cx*512+512]=np.dstack([x,np.clip((al-.2)/.6,0,1)]);B[r*512:r*512+512,cx*512:cx*512+512,:3]=p[...,None];B[...,3]=1
    A=(np.clip(A,0,1)*255).astype('uint8');Image.fromarray(A).save('web/sprites.webp',quality=86,method=6,exact=True);wp('spritespen.webp',cv2.resize(B[...,0].astype('float32'),(1024,512),interpolation=cv2.INTER_AREA)[...,None].repeat(3,2),80);print('sprites',os.path.getsize('web/sprites.webp')//1024)
if 'atlas' in W:
    a0=np.load('atlas.npy');a=a0[...,:3].copy();bad=((a0[...,3]<.5)|(a.sum(-1)<1e-4)).astype('uint8');_,lab=cv2.distanceTransformWithLabels(bad,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);ok=np.argwhere(bad==0);m0=np.zeros(lab.max()+1,'int32');m0[lab[bad==0]]=np.arange(len(ok));q=ok[m0[lab]];a=a[q[...,0],q[...,1]];a=cv2.bilateralFilter(a.astype('float32'),5,.25,2);wp('atlas.webp',film(a*1.02),88)
if 'ground' in W:
    d=ld('ground.exr');e=read('ground.exr');c=e[[k for k in e if 'Combined' in k][0]][...,:3];x=film(c*1.0).astype('float32')
    l0=x.mean(-1);print('dark',np.percentile(l0,[.2,1,3,10,50]));ho=((l0<.17)|((d['i'].astype(int)==ID['path'])&(l0<.36))).astype('uint8');ho=cv2.dilate(ho,np.ones((7,7)));print('holes',ho.mean());sm=cv2.inpaint((x*255).astype('uint8'),ho,5,cv2.INPAINT_TELEA)/255.;k=cv2.GaussianBlur(ho.astype('float32'),(0,0),1.5)[...,None];x=(x*(1-k)+sm*k).astype('float32')
    big=cv2.resize(cv2.GaussianBlur(cv2.resize(x,(512,512),interpolation=cv2.INTER_AREA),(0,0),7),(2048,2048));l=x.mean(-1,keepdims=True);bl=big.mean(-1,keepdims=True);fl=np.clip(l/(bl*.52+1e-3),.02,1);x=np.where(l<bl*.52,x/fl*.5+big*.52*.5,x).astype('float32')   # no black holes under trunks
    x=x*np.array([1.03,.96,.98]);l=x.mean(-1,keepdims=True);x=np.clip(l+(x-l)*.93,0,1);wp('ground.webp',x,86)
    idx=d['i'].astype(int);ids={k:i+1 for i,k in enumerate(json_ids)} if 'json_ids' in globals() else {};h=idx.shape[0];Z=(400-d['z']).astype('float32');print('z',Z.min(),Z.max(),(abs(Z+6.3)<.06).mean())
    water=(np.abs(Z+6.3)<.06).astype('float32');road=(idx==ID['path']).astype('float32');lum=cv2.GaussianBlur(x.mean(-1),(0,0),5);loc=cv2.GaussianBlur(x.mean(-1),(0,0),60);sh=np.clip((loc-lum)*3.2,0,1)*(1-water)*(1-road)
    p=np.ones((h,h),'float32')
    p*=1-.34*hatch(h,h,0.03,15,water*.42,8,3)
    sl=np.hypot(cv2.Sobel(cv2.GaussianBlur(Z,(0,0),5),cv2.CV_32F,1,0),cv2.Sobel(cv2.GaussianBlur(Z,(0,0),5),cv2.CV_32F,0,1));sl=np.where(water>0,0,sl);p*=1-.30*hatch(h,h,.6,10,np.clip(sl/np.percentile(sl,99)*1.2-.45,0,.75),9)
    def out_(m,w): m=cv2.GaussianBlur(m,(0,0),1.6);e=np.clip(1-np.abs(m-.5)*2.4,0,1);return np.clip(cv2.GaussianBlur(warp(cv2.dilate(e,np.ones((w,w))),2.4,60,5),(0,0),.8)*1.2,0,1)
    p*=1-.72*out_(water,2);p*=1-.60*out_(road,1);p*=1-.25*out_((Z<-4.4).astype('float32')*(1-water)+water,2)
    r=np.random.default_rng(3);T_=np.zeros((h,h),'float32')
    for _ in range(1500):
        X,Y=r.integers(20,h-20,2)
        if water[Y,X] or road[Y,X]:continue
        for o,q in((-4,-5),(0,-8),(4,-5)): cv2.line(T_,(int(X+o*.4),int(Y)),(int(X+o),int(Y+q)),.55,1,cv2.LINE_AA)
    p*=1-T_*.7;p*=.985;wp('groundpen.webp',np.dstack([p,cv2.GaussianBlur(water,(0,0),1.5),np.clip(sh*1.5,0,1)]),82)

if 'grass' in W:   # tileable painted grass blades (R) and roof shingles (G)
    n=512;r=np.random.default_rng(4);a=np.full((n,n),.5,'float32')
    for _ in range(9000):
        x0,y0=r.integers(0,n,2);h=int(r.integers(10,30));lx=int(r.integers(-7,8));v=float(np.clip(.5+r.normal(0,.22),.1,.95))
        for ox in(-n,0,n):
            for oy in(-n,0,n):
                if -40<x0+ox<n+40 and -40<y0+oy<n+40: cv2.fillConvexPoly(a,np.array([[x0+ox-2,y0+oy],[x0+ox+2,y0+oy],[x0+ox+lx,y0+oy-h]]),v,cv2.LINE_AA)
    b=np.zeros((n,n),'float32');R_=8;C_=8;H_=n//R_;W_=n//C_
    for j in range(R_+1):
        for i in range(-1,C_+1):
            v=.55+.4*np.random.default_rng((j%R_)*50+((i)%C_)).random();cx=i*W_+(W_//2 if j%2 else 0)+W_//2;yb=n-j*H_
            cv2.rectangle(b,(cx-W_//2,yb-H_*2),(cx+W_//2,yb-14),v,-1);cv2.ellipse(b,(cx,yb-14),(W_//2,16),0,0,180,v,-1,cv2.LINE_AA);cv2.ellipse(b,(cx,yb-14),(W_//2,16),0,0,180,.12,4,cv2.LINE_AA);cv2.line(b,(cx-W_//2,yb-H_),(cx-W_//2,yb-14),.2,3)
    b=b[::1];wp('grass.webp',np.dstack([a,b,a]),84)
