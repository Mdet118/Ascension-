import sys,os;os.chdir('/home/claude/fab');sys.path.insert(0,'.')
src=open('/home/claude/realms/fin.py').read();NAMES=sys.argv[1:];sys.argv=['x'];exec(src)
from PIL import Image
O='/home/claude/ascension-/game/look/realms/';os.makedirs(O,exist_ok=True)
for r in NAMES:
    d=ld('../realms/'+r+'.exr');e=read('../realms/'+r+'.exr');d['c0']=e[[k for k in e if 'Combined' in k][0]][...,:3]
    q=g[g.index('def finish'):g.index('def pencil2')].replace('[.95,.74,.55]',str(list(HAZE[r])));exec(q)
    B=finish(d);A=pencil2(d,1);yy_=np.linspace(0,1,A.shape[0])[:,None,None];k_=np.clip((yy_-.58)/.2,0,1)*.5;A=A*(1-k_)+np.array([.968,.953,.915])*k_
    for n,x in((r,B),(r+'pen',A)):
        im=Image.fromarray((np.clip(x,0,1)*255).astype('uint8'))
        for ql in(84,78,72,64,56,46,38):
            im.save(O+n+'.webp',quality=ql,method=6)
            if os.path.getsize(O+n+'.webp')<(215 if n==r else 150)*1024:break
        print(n,im.size,ql,os.path.getsize(O+n+'.webp')//1024)
