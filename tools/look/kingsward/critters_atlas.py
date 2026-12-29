import cv2,numpy as np
O='/home/claude/ascension-/game/look/';C=320
A=np.zeros((6*C,4*C,4),np.uint8);P=np.full((6*C,4*C),255,np.uint8)
for k in range(24):
    q=cv2.resize(cv2.imread(f'crit/{k}.png',-1),(C,C),interpolation=cv2.INTER_AREA);al=q[...,3];f=al>100;g=cv2.cvtColor(q[...,:3],cv2.COLOR_BGR2GRAY).astype(np.float32);b=cv2.GaussianBlur(g,(0,0),1.2);ed=np.hypot(cv2.Sobel(b,5,1,0),cv2.Sobel(b,5,0,1));m=f.astype(np.uint8);rim=cv2.dilate(m,np.ones((3,3)))-cv2.erode(m,np.ones((5,5)))
    ink=np.clip((ed-26)/70,0,1)*.6;dark=np.clip((70-g)/60,0,1)*.7;e=255*(1-np.maximum(np.maximum(ink,dark)*f,rim*.8));F=cv2.GaussianBlur(q[...,:3].astype(np.float32)*(al[...,None]/255.),(0,0),4);W=cv2.GaussianBlur((al/255.).astype(np.float32),(0,0),4)[...,None];rgb=np.where((al>230)[...,None],q[...,:3],np.clip(F/np.maximum(W,1e-3),0,255)).astype(np.uint8)
    s=(slice(k//4*C,k//4*C+C),slice(k%4*C,k%4*C+C));A[s]=np.dstack([rgb,al]);P[s]=np.where(f|(rim>0),e,255).astype(np.uint8)
cv2.imwrite(O+'critters.webp',A,[cv2.IMWRITE_WEBP_QUALITY,88]);cv2.imwrite(O+'critterspen.webp',P,[cv2.IMWRITE_WEBP_QUALITY,78])
f=A[...,3:]/255.;v=(A[...,:3]*f+(1-f)*np.array([60,185,140])).astype(np.uint8);T=lambda x:np.hstack([x[:3*C],x[3*C:]]);cv2.imwrite('p.png',cv2.resize(T(v),None,fx=.7,fy=.7))
