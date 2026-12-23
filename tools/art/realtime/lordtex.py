src=open('fin2.py').read();exec(src);from PIL import Image;import glob,os,sys
def film(c): c=np.maximum(c,0);x=np.clip((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0,1)**(1/2.2);l=x.mean(-1,keepdims=True);return np.clip(l+(x-l)*1.12,0,1)
O='/home/claude/ascension-/game/look/lords';os.makedirs(O,exist_ok=True)
for f in sorted(glob.glob('lords/*.exr')):
    e=read(f);k=[k for k in e if 'Combined' in k][0];c=e[k];al=np.clip(c[...,3],0,1);x=film(c[...,:3]/np.maximum(al,.03)[...,None]*1.02).astype('float32');y=cv2.bilateralFilter(x,5,.06,3);Image.fromarray((np.dstack([y,al])*255).astype('uint8')).save(f'{O}/{os.path.basename(f)[:-4]}.webp',quality=82,method=6)
print(len(glob.glob(O+'/*')),sum(os.path.getsize(p) for p in glob.glob(O+'/*'))//1024,'KB')
