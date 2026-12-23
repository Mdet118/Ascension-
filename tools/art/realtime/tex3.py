# packs the plants (6x4 cells of 341) and creatures (4x3 of 256), each with a pencil twin
src=open('fin2.py').read();exec(src)
from PIL import Image
import os
def film(c): c=np.maximum(c,0);x=np.clip((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0,1)**(1/2.2);l=x.mean(-1,keepdims=True);return np.clip(l+(x-l)*1.16,0,1)
def one(f,boost=1.):
    soft=f in{'sp%d.exr'%i for i in(0,1,2,7,11,14,17,20,6,22)}
    e=read(f);k=[k for k in e if 'Combined' in k][0];c=e[k];al=c[...,3];x=film(c[...,:3]/np.maximum(al,.02)[...,None]*boost).astype('float32');m=(al>.5).astype('uint8')
    x=cv2.inpaint((x*255).astype('uint8'),cv2.bitwise_and(cv2.dilate(m,np.ones((9,9))),1-m)*255,4,cv2.INPAINT_TELEA)/255.
    # pencil: outline, inner edges, hatching
    g=cv2.bilateralFilter(x.astype('float32'),7,.12,5);t=np.clip(cv2.GaussianBlur(g.mean(-1).astype('float32'),(0,0),9 if soft else 3)*(1.75 if soft else 1.45),0,1);dk=1-t;p=np.ones((512,512),'float32')
    for a,lo,q,z in((-.95,.25,.5,3),(.75,.5,.5,4)): p*=1-q*hatch(512,512,a,11,np.clip((dk-lo)*1.8,0,.85),z,4)
    ed=np.zeros((512,512),'float32')
    for ch in range(3): s=cv2.GaussianBlur(g[...,ch],(0,0),1.4);ed=np.maximum(ed,np.hypot(cv2.Sobel(s,cv2.CV_32F,1,0),cv2.Sobel(s,cv2.CV_32F,0,1)))
    p*=1-(.0 if soft else .6)*np.clip((cv2.GaussianBlur(ed,(0,0),1)-.16)*2.2,0,1)*(cv2.erode(m,np.ones((5,5)))>0);mm=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7)));o=cv2.dilate(mm,np.ones((3,3)))-cv2.erode(mm,np.ones((7,7)));p*=1-.72*np.clip(cv2.GaussianBlur(o.astype('float32'),(0,0),1.2),0,1)
    return np.dstack([x,np.clip((al-.2)/.6,0,1)]).astype('float32'),p
def sheet_(files,cols,rows,cell,name,out):
    A=np.zeros((cell*rows,cell*cols,4),'float32');B=np.ones((cell*rows,cell*cols),'float32')
    for i,f in enumerate(files):
        a,p=one(f);r,c=divmod(i,cols);A[r*cell:(r+1)*cell,c*cell:(c+1)*cell]=cv2.resize(a,(cell,cell),interpolation=cv2.INTER_AREA);B[r*cell:(r+1)*cell,c*cell:(c+1)*cell]=cv2.resize(p,(cell,cell),interpolation=cv2.INTER_AREA)
    Image.fromarray((np.clip(A,0,1)*255).astype('uint8')).save(f'{out}/{name}.webp',quality=86,method=6,exact=True)
    P=cv2.resize(B,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA);Image.fromarray((np.clip(P,0,1)*255).astype('uint8')).convert('RGB').save(f'{out}/{name}pen.webp',quality=80,method=6);print(name,A.shape,[os.path.getsize(f'{out}/{name}{z}.webp')//1024 for z in('','pen')])
OUT='/home/claude/full/assets';os.makedirs(OUT,exist_ok=True)
sheet_([f'sp{i}.exr' for i in range(24)],6,4,341,'flora',OUT);sheet_([f'cr{i}.exr' for i in range(24)],4,6,256,'critters',OUT)
