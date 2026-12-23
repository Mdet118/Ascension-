from mix import *;import sys,subprocess
ID={k:i+1 for i,k in enumerate('stone trim dark roof roof2 thatch wood plaster gold flag win lamp land path water leaf leaf2 blade fl1 fl2 fl3 cap cream rock'.split())}
def tone(c):
    c=c*.98;b=cv2.GaussianBlur(np.maximum(c-.95,0).astype('float32'),(0,0),16)+cv2.GaussianBlur(np.maximum(c-1.3,0).astype('float32'),(0,0),50)*.7;c=c+b*.42;x=np.clip((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0,1)**(1/2.2);return x
def finish(d):   # warm haze, a little brushwork
    h,w=d['t'].shape;c=d['c0'].copy();z=np.minimum(d['z'],600);hz=1-np.exp(-np.maximum(z-95,0)/420);hz[d['sky']]=0;c=c*(1-hz[...,None])+np.array([.95,.74,.55])*hz[...,None];x=tone(c).astype('float32');y=x.copy()
    for _ in range(2): y=cv2.bilateralFilter(y,7,.07,4)
    x=y*.72+x*.28;l=x.mean(-1,keepdims=True);x=l+(x-l)*1.10;n=ns(h,w,46,4,1)-.5;x=1-(1-x)*(1+.16*n)[...,None];yy,xx=np.mgrid[0:h,0:w];v=((yy/h-.5)**2+(xx/w-.5)**2);return np.clip(x*(1.02-.42*v)[...,None],0,1).astype('float32')
def pencil2(d,s):
    d=dict(d);t=np.clip(cv2.GaussianBlur(tone(d['c0']).mean(-1).astype('float32'),(0,0),1.2)*1.18,0,1);idx=d['i'].astype(int);gr=np.isin(idx,(ID['blade'],ID['land'],ID['leaf'],ID['leaf2']));t=np.where(np.isin(idx,(ID['blade'],ID['land'])),np.clip(.50+cv2.GaussianBlur(t,(0,0),12)*.85,0,1),t);t=np.where(np.isin(idx,(ID['win'],ID['lamp'])),1,t);t[d['sky']]=1;d['t']=(t/.95).astype('float32');d['a']=np.ones_like(d['a'])*.75
    h,w=t.shape;paper=(.968+.03*(ns(h,w,3,3,1)-.5)*2)[...,None]*np.array([1,.985,.945]);dk=cv2.GaussianBlur(np.clip(1.02-t,0,1),(0,0),1.3);ink=np.zeros((h,w),'float32')
    for a,lo,g,q in((-.95,.20,.55,11),(.75,.42,.52,13),(-.55,.6,.56,12)): ink=1-(1-ink)*(1-g*hatch(h,w,a,5.2*s,np.clip((dk-lo)*1.9,0,.92),q))
    a,b=edges(d);near=np.clip(np.exp(-(np.minimum(d['z'],900)-60)/110),.2,1);k=np.where(np.isin(idx,(ID['blade'],)),.30,np.where(np.isin(idx,(ID['leaf'],ID['leaf2'],ID['fl1'],ID['fl2'],ID['fl3'])),.36,1.));l0=np.maximum(a,b*.8)*k*near;m,kk=bricks(d,1.15,.62,(1,));m2,k2=bricks(d,.62,.5,(4,5));l0=np.maximum(l0,np.maximum(m*(kk>.3)*.5,m2*(k2>.2)*.45)*near)
    for am,sd,g in((1.5,21,.95),(3,25,.42)): l=cv2.GaussianBlur(dil(l0.astype('float32'),2),(0,0),.75);l=warp(l,am*s,75*s,sd);ink=1-(1-ink)*(1-np.clip(l*1.4,0,1)*g*(.5+.7*ns(h,w,38*s,3,sd+2)))
    ink=np.clip(ink*(.74+.55*ns(h,w,2.2,2,6)),0,1)[...,None];return (paper*(1-ink)+ink*np.array([.24,.23,.25])).astype('float32')
def get(n): d=ld(n+'.exr');e=read(n+'.exr');d['c0']=e[[k for k in e if 'Combined' in k][0]][...,:3];d['c']=np.clip(d['c0'],0,1);return d
def save(n,x): cv2.imwrite(n,(np.clip(x,0,1)[...,::-1]*255).astype('uint8'))
H_=get('hero');A,B=pencil2(H_,1),finish(H_);save('hero_full.png',B);save('hero_pencil.png',A);h,w=H_['t'].shape;P=H_['p'];yy,xx=np.mgrid[0:h,0:w].astype('float32');X=np.where(H_['sky'],(xx/w-.5)*80,P[...,0])
f=((X+2+5*np.sin(yy*.006+1))/13).astype('float32');save('hero_half.png',bleed(A,B,f,1))
T_=get('top');C,D=pencil2(T_,1),finish(T_);save('top_full.png',D);Q=T_['p'];r=np.hypot((Q[...,0]-2)/36,(Q[...,1]-7)/33);save('top_half.png',bleed(C,D,((1.02-r)*2.6).astype('float32'),1))
np.savez('film.npz',A=A,B=B,z=np.minimum(H_['z'],900),X=X,Y=np.where(H_['sky'],200,P[...,1]),Z=np.where(H_['sky'],60+(.45-yy/h)*150,P[...,2]),win=np.isin(H_['i'].astype(int),(ID['win'],ID['lamp'])),sky=H_['sky'])
