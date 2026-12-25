# python post.py INDIR OUTDIR: the PNGs of hall.py as small webp files
import cv2,sys,os
for f in sorted(os.listdir(sys.argv[1])):
    if not f.endswith('.png'): continue
    m=cv2.imread(sys.argv[1]+'/'+f,-1);n=f[:-4]
    if n.startswith('pk'): y0,y1,x0,x1=0,m.shape[0],int(m.shape[1]*.16),int(m.shape[1]*.84);m=m[y0:y1,x0:x1];s=(218,320)
    elif n in('seal','crown'): s=(96,96)
    else: s=(176,176)
    m=cv2.resize(m,s,interpolation=cv2.INTER_AREA);cv2.imwrite(sys.argv[2]+'/'+n+'.webp',m,[cv2.IMWRITE_WEBP_QUALITY,84])
