# One sheet of all pictures of a walk, small enough to stand in the log: python3 pictures.py <folder>. To see it: take the lines between the marks and decode them (base64, JPEG)
import sys,glob,io,base64,os
from PIL import Image
L=[Image.open(f).convert('RGB') for f in sorted(glob.glob(sys.argv[1]+'/*.png'),key=os.path.getmtime)]
if L:
    h=560;L=[i.resize((i.width*h//i.height,h),Image.LANCZOS) for i in L];s=Image.new('RGB',(sum(i.width for i in L)+4*len(L),h));x=0
    for i in L:s.paste(i,(x,0));x+=i.width+4
    b=io.BytesIO();s.save(b,'JPEG',quality=62);t=base64.b64encode(b.getvalue()).decode();print('PICTURES BEGIN')
    for k in range(0,len(t),2000):print('PIC '+t[k:k+2000])
    print('PICTURES END')
