import cv2,numpy as np,sys
from PIL import Image
for n,q in(('store',82),('waves',82),('multi',82)):
    x=np.asarray(Image.open(n+'.png').convert('RGB')).astype('float32')/255;h,w=x.shape[:2]
    l=x.max(-1);hot=np.clip((l-.80)/.2,0,1)*np.clip((x[...,0]-x[...,2])*2.2+.15,0,1);k=1 if n!='multi' else .25
    for sg,a in((w*.006,.9),(w*.022,.75),(w*.06,.45)): x=1-(1-x)*(1-np.clip(cv2.GaussianBlur(hot,(0,0),sg)[...,None]*np.array([1,.55,.18])*a*k*1.6,0,.95))
    g=x.mean(-1,keepdims=True);x=g+(x-g)*1.28;x=np.clip(x,0,1);x=x*.35+(x*x*(3-2*x))*.65;x=x*np.array([1.03,1.0,.96])
    yy,xx=np.mgrid[0:h,0:w];x*=(1.03-.34*((yy/h-.5)**2+(xx/w-.5)**2)*1.4)[...,None];x=x.astype('float32');y=cv2.bilateralFilter(np.clip(x,0,1).astype('float32'),5,.06,3);x=y*.6+x*.4
    im=Image.fromarray((np.clip(x,0,1)*255).astype('uint8'));im.save(n+'_f.png')
