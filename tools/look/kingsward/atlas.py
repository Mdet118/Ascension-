import cv2,numpy as np
G='/tmp/play/look/old/';O='/home/claude/ascension-/game/look/';C=512
a=cv2.imread(G+'flora.webp',-1);p=cv2.imread(G+'florapen.webp',-1);print(a.shape,p.shape);p=p if p.ndim==2 else p[...,2]
def up(im,k,c=341):i,j=k%6,k//6;return cv2.resize(im[j*c:j*c+c,i*c:i*c+c],(C,C),interpolation=cv2.INTER_CUBIC)
A=np.zeros((4*C,6*C,4),np.uint8);P=np.full((4*C,6*C),255,np.uint8)
for k in range(24):
    s=(slice(k//6*C,k//6*C+C),slice(k%6*C,k%6*C+C));q=up(a,k);e=up(p,k,p.shape[0]//4)
    if __import__('os').path.exists(f'cells/{k}.png'):
        q=cv2.imread(f'cells/{k}.png',-1);al=q[...,3];f=al>100
        g=cv2.cvtColor(q[...,:3],cv2.COLOR_BGR2GRAY).astype(np.float32);b=cv2.GaussianBlur(g,(0,0),1.6);ed=np.hypot(cv2.Sobel(b,5,1,0),cv2.Sobel(b,5,0,1));m=f.astype(np.uint8);rim=cv2.dilate(m,np.ones((3,3)))-cv2.erode(m,np.ones((6,6)))
        lo=np.percentile(ed[f],70);ink=np.clip((ed-lo)/(lo*2.2+1),0,1)*(.24 if k in(18,22,7) else .42);sh=np.clip((95-cv2.GaussianBlur(g,(0,0),9))/90,0,1)*.35;e=255*(1-np.maximum(np.maximum(ink,sh)*f,rim*(.45 if k==18 else .78)));e=np.where(f|(rim>0),e,255).astype(np.uint8)
        # colour bleeds past the edge, so far-off trees get no dark rim
        rgb=q[...,:3].copy();
        if k==7:rgb=np.clip(rgb.astype(np.float32)*np.array([1.0,1.22,1.36])+[6,10,12],0,255).astype(np.uint8)
        fill=rgb.astype(np.float32)*(al[...,None]/255.);w=al/255.
        F=cv2.GaussianBlur(fill,(0,0),5);W=cv2.GaussianBlur(w.astype(np.float32),(0,0),5)[...,None];rgb=np.where((al>230)[...,None],rgb,np.clip(F/np.maximum(W,1e-3),0,255)).astype(np.uint8);q=np.dstack([rgb,al])
    A[s]=q;P[s]=e
cv2.imwrite(O+'flora.webp',A,[cv2.IMWRITE_WEBP_QUALITY,88]);cv2.imwrite(O+'florapen.webp',P,[cv2.IMWRITE_WEBP_QUALITY,80])
# softer grass: the tiles of the roofs (green channel) stay as they are
g=cv2.imread(G+'grass.webp',-1);print('grass',g.shape)
rng=np.random.default_rng(4);S=1024;h=np.full((S,S),.5,np.float32)
for i in range(26000):
    x,y=rng.integers(0,S,2);l=rng.uniform(9,22);dx=rng.normal(0,.32)*l;v=float(np.clip(rng.normal(.5,.27),0,1))
    for ox in(0,-S):
        for oy in(0,S):cv2.line(h,(int((x+ox)*8),int((y+oy)*8)),(int((x+dx+ox)*8),int((y-l+oy)*8)),v,2,cv2.LINE_AA,3)
h=cv2.GaussianBlur(np.tile(h,(2,2)),(0,0),.8)[S//2:S//2+S,S//2:S//2+S];h=np.roll(np.roll(h,S//2,0),S//2,1);h=(h-h.mean())/h.std()*.17+.5
b=cv2.resize(g,(S,S),interpolation=cv2.INTER_CUBIC);b[...,2]=np.clip(h*255,0,255);cv2.imwrite(O+'grass.webp',b,[cv2.IMWRITE_WEBP_QUALITY,90])
c=cv2.imread(G+'critters.webp',-1);f=c[...,3:]/255.;cv2.imwrite('crit.png',cv2.resize((c[...,:3]*f+(1-f)*np.array([60,185,140])).astype(np.uint8),None,fx=.5,fy=.5))
q=A; f=q[...,3:]/255.;cv2.imwrite('p.png',cv2.resize((q[...,:3]*f+(1-f)*np.array([60,185,140])).astype(np.uint8),None,fx=.5,fy=.5))
