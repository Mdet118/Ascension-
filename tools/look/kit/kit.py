# Cuts the castles, towns and villages of the map (game/look/props.json) into single pieces for the battles: game/look/kit.json
# Nothing is drawn anew: every piece keeps its pictures from atlas.webp. Needs numpy and Pillow. Run: python3 tools/look/kit/kit.py
import json,base64,os,numpy as np
from PIL import Image
R=os.path.abspath(os.path.dirname(__file__)+'/../../..')+'/game/look/';D=json.load(open(R+'props.json'));A=np.asarray(Image.open(R+'atlas.webp').convert('RGB'))/255.
b=lambda s,t:np.frombuffer(base64.b64decode(s),t)
def get(k):d=D[k];return b(d['p'],'<i2').reshape(-1,3)/256.,b(d['u'],'<u2').reshape(-1,2)/65535.,b(d['m'],'u1').astype(float),b(d['i'],'<u4' if d['big'] else '<u2').reshape(-1,3).astype(int)
def parts(p,i):   # which triangles hang together
    _,w=np.unique(np.round(p*200).astype(int),axis=0,return_inverse=True);w=w.ravel();f=list(range(w.max()+1))
    def r(x):
        while f[x]!=x:f[x]=f[f[x]];x=f[x]
        return x
    for t in w[i]:
        a=r(t[0])
        for q in t[1:]:
            q=r(q)
            if a!=q:f[q]=a
    return np.array([r(x) for x in w[i[:,0]]])
def cut(k,inside):
    p,u,m,i=get(k);c=parts(p,i);sel=np.zeros(len(i),bool)
    for a in np.unique(c):
        t=c==a;v=p[np.unique(i[t])]
        if inside(v,v.min(0),v.max(0),t.sum()):sel|=t
    q,inv=np.unique(i[sel],return_inverse=True);return p[q].copy(),u[q].copy(),m[q].copy(),inv.reshape(-1,3)
def tower(x,y,r,R):return lambda v,lo,hi,n:np.hypot(v[:,0]-x,v[:,1]-y).max()<=(R if lo[2]>9.2 and n>20 else r)
def box(x0,x1,y0,y1,z0=-9):return lambda v,lo,hi,n:lo[0]>=x0 and hi[0]<=x1 and lo[1]>=y0 and hi[1]<=y1 and lo[2]>=z0
def lay(u):return A[np.clip(((1-u[:,1])*A.shape[0]).astype(int),0,A.shape[0]-1),np.clip((u[:,0]*A.shape[1]).astype(int),0,A.shape[1]-1)]
out={}
def piece(name,k,inside,mid=None,roof=None,turn=False,paint=True):
    for s in('','_lo'):
        if k+s not in D:continue
        p,u,m,i=cut(k+s,inside);assert len(i),name+s
        c=parts(p,i)
        if roof:
            big=[a for a in np.unique(c) if roof((c==a).sum(),p[np.unique(i[c==a])])];assert big or s,name
            if s=='':
                rv=np.unique(i[np.isin(c,big)]);V=p[rv]
                M=np.array(mid) if mid else (V.min(0)+V.max(0))[:2]/2;ang=0
                if turn:   # lay the ridge straight: the smallest turn that makes the roof's outline a rectangle along the axes
                    ang=min(np.radians(np.arange(-45,45.1,.5)),key=lambda a:np.prod(np.ptp(V[:,:2]@np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]),axis=0)));T=np.array([[np.cos(ang),-np.sin(ang)],[np.sin(ang),np.cos(ang)]]);W=V[:,:2]@T;M=T@((W.min(0)+W.max(0))/2)
                piece.k=(M,ang);piece.box=(V.min(0),V.max(0))
            if paint:
                lo,hi=piece.box
                for a in np.unique(c):
                    v=np.unique(i[c==a]);q=p[v]
                    if (q.min(0)>=lo-.3).all() and (q.max(0)<=hi+.3).all() and np.ptp(q[:,0])>.8*(hi-lo)[0] and np.ptp(q[:,2])>.8*(hi-lo)[2]:m[v]=255
        M,ang=piece.k if roof else (np.array(mid),0)
        T=np.array([[np.cos(ang),-np.sin(ang)],[np.sin(ang),np.cos(ang)]]);p[:,:2]=(p[:,:2]-M)@T;p[:,2]=np.maximum(p[:,2],-.4)
        if turn:   # the roof is the widest part of a house: what reaches past it belongs to a neighbour
            if s=='':rt=(V[:,:2]-M)@T;piece.o=(rt.min(0)-.25,rt.max(0)+.25)
            ok=np.zeros(len(i),bool)
            for a in np.unique(c):
                t=c==a;q=p[np.unique(i[t])][:,:2];ok|=t&((q.min(0)>=piece.o[0]).all() and (q.max(0)<=piece.o[1]).all())
            q,inv=np.unique(i[ok],return_inverse=True);p,u,m,i=p[q],u[q],m[q],inv.reshape(-1,3)
        l=(lay(u[m>127])@np.array([.3,.59,.11])).mean() if (m>127).any() else 0
        big=len(p)>65535;e=lambda a:base64.b64encode(a.tobytes()).decode()
        out[name+s]=dict(p=e(np.round(p*256).astype('<i2')),u=e(np.round(u*65535).astype('<u2')),m=e(m.astype('u1')),i=e(i.astype('<u4' if big else '<u2')),big=int(big),l=round(float(l),3),s=[round(float(x),2) for x in np.r_[p.min(0),p.max(0)]])
        print(name+s,len(i),out[name+s]['s'],'light',out[name+s]['l'],'roof',round(float((m>127).mean()),2))
tall=lambda n,v:n>=20 and np.ptp(v[:,2])>7 and v[:,2].max()>15
gable=lambda n,v:np.ptp(v[:,2])>5 and v[:,2].min()>1.5 and np.ptp(v[:,0])>6
piece('corner','castle',tower(-15.5,-4,5.1,7.4),(-15.5,-4),lambda n,v:tall(n,v) and v[:,2].min()>9)
piece('gate','castle',tower(-5,-9.3,3.75,5.2),(-5,-9.3),lambda n,v:tall(n,v) and v[:,2].min()>9)
# the keep of a town is the whole castle or fort of the map, straight from props.json
piece('house0','village0',box(-13.2,.2,-5.5,8.3),None,gable,True)
piece('house1','village0',box(.1,12.9,-6.3,7.1),None,gable,True)
piece('house2','town',box(-2.7,5.9,-11.3,-.8),None,gable,True)
piece('house3','town',box(-17.4,-4.8,-8.6,4.4),None,gable,True)
piece('house4','town',box(4.4,16.8,-9.6,3.4),None,gable,True)
json.dump(out,open(R+'kit.json','w'),separators=(',',':'));print(os.path.getsize(R+'kit.json'))
