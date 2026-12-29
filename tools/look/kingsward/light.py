from sdf import *
import pickle,json,fast_simplification as fs
body,HANDS=pickle.load(open('body.pkl','rb'));hd,HW,HU=pickle.load(open('head.pkl','rb'))
P={k:list(p) for k,p in body.items()}
PW={}
for k,p in hd.items():P['h_'+k]=list(p);PW['h_'+k]=HW[k]
flip=lambda v,t,n,c,m:[v*V(-1,1,1),t[:,::-1].copy(),n*V(-1,1,1),c,m]
for k in('blade','hilt'):P[k]=flip(*P[k])
for k,p in HANDS.items():
    P[k+'L']=list(p)+['cloth']
    P[k+'R']=flip(*p,'cloth')
red=dict(cape=.72,mantle=.9,openL=.6,openR=.6,restL=.6,restR=.6,gripR=.6,gripL=.75,armring=.88,vambrace=.93,pauldrontrim=.9,anklering=.9,kneetrim=.92,boot=.94,belt=.9,tabard=.9,tabardback=.95,h_skin=.93,h_hair=.87,h_beard=.88,h_eyes=0,h_brows=.5,h_ears=.5,armhole=.92,neckline=.88,hem=.92,blade=.5,hilt=.88)
for k in('openL','openR','restR','rivet'):P.pop(k,None)
HID={'restL','restR','gripR','gripL','blade','hilt','helmet','helmettrim'};from scipy.spatial import cKDTree
tot=0
for k,(v,t,n,c,m) in P.items():
    r=red.get(k,.965);AR=np.linalg.norm(np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]),axis=1).sum()/2;AR=float(AR);w8={'h_skin':3.4,'h_beard':1.7,'h_hair':1.4,'h_eyes':6,'h_ears':2,'h_brows':3,'restL':3,'gripR':2.4,'gripL':2.4,'hilt':2.2,'buckle':2,'tabard':1.3,'cape':.42,'tabardback':.5,'hips':.5,'sleeve':.8,'blade':.35,'boot':.9}.get(k,1.);goal=max(90,AR/95*w8);r=max(0,1-goal/len(t))
    if r:
        v2,t2=v.astype(F),t.astype(np.int32);goal=len(t)*(1-r)
        for ag in(5,7,8,9,10,12):
            if len(t2)>goal*1.15:v2,t2=fs.simplify(v2,t2,target_reduction=float(1-goal/len(t2)),agg=ag)
        v2,t2=np.asarray(v2),np.asarray(t2);d,i=cKDTree(v).query(v2);P[k]=[v2.astype(F),t2.astype(np.int32),n[i],c[i],m];PW[k]=PW[k][i] if k in PW else None
    tot+=len(P[k][0])
print({k:(len(p[0]),len(p[1])) for k,p in P.items()});print('points',tot,'faces',sum(len(p[1]) for p in P.values()))
# soft shade in the folds and corners, seen from many sides
pts=np.concatenate([P[k][0] for k in P if k not in HID]);rng=np.random.default_rng(1);N=72;D=[]
for i in range(N):z=1-(i+.5)/N*2*.86;a=i*2.39996;s=np.sqrt(1-z*z);D.append((s*np.cos(a),z,s*np.sin(a)))
D=np.array(D,F);acc={k:np.zeros(len(P[k][0]),F) for k in P};wt={k:np.zeros(len(P[k][0]),F)+1e-6 for k in P}
for d in D:
    u=np.cross(d,(0,0,1) if abs(d[2])<.9 else (1,0,0));u/=np.linalg.norm(u);w=np.cross(d,u);Z=np.full((520,520),-1e9,F);q=lambda p:(np.clip(((p-V(0,340,0))@u/2+260).astype(int),0,519),np.clip(((p-V(0,340,0))@w/2+260).astype(int),0,519))
    i,j=q(pts);np.maximum.at(Z,(j,i),pts@d);Z=cv2.erode(cv2.dilate(Z,np.ones((3,3))),np.ones((3,3)))
    for k in P:
        v,t,n=P[k][:3];c=np.clip(n@d,0,1);i,j=q(v+n*3);vis=np.clip(1-(Z[j,i]-(v+n*3)@d-5)/10,0,1);sky=.6+.4*d[1];acc[k]+=c*vis*sky;wt[k]+=c*sky
for k in P:
    ao=np.clip(np.nan_to_num(acc[k]/wt[k],nan=1.),0,1)
    if k in HID:ao=ao*0+1
    A=adj(len(ao),P[k][1])
    for _ in range(3):ao=.5*ao+.5*(A@ao)
    st={'proj':.5}.get(k,.45 if (k.startswith('h_') or k[:4] in('open','rest','grip') or k in('boot','mantle','cape','belt','tabard')) else .8);ao=np.clip(ao,0,1);P[k].append(1-st*(1-ao)**1.1)
# ---- bones
B=[('hips',-1,(0,330,8)),('spine',0,(0,372,6)),('chest',1,(0,430,-6)),('head',2,(0,538,-24))]
for s,x in(('L',1),('R',-1)):b=len(B);B+=[('arm'+s,2,(x*98,478,-30)),('fore'+s,b,(x*166,408,-24)),('hand'+s,b+1,(x*232,350,-7))]
for s,x in(('L',1),('R',-1)):b=len(B);B+=[('thigh'+s,0,(x*66,268,6)),('shin'+s,b,(x*71,176,2)),('foot'+s,b+1,(x*66,58,-6))]
B+=[('cape1',2,(0,430,-108)),('cape2',16,(0,275,-128)),('tab',0,(0,325,90)),('tabb',0,(0,325,-66))];ID={b[0]:i for i,b in enumerate(B)}
def st(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def wts(k,v):
    W=np.zeros((len(v),len(B)),F);x,y,z=v.T;L=x>0;add=lambda n,w:W.__setitem__((slice(None),ID[n]),W[:,ID[n]]+w)
    def side(n,w):add(n+'L',w*L);add(n+'R',w*~L)
    def torso(w):a=st(y,365,430);b=st(y,330,372);add('chest',w*a);add('spine',w*(1-a)*b);add('hips',w*(1-a)*(1-b))
    if k.startswith('h_') or k.startswith('helmet'):
        a=st(y,519,536) if k=='h_skin' else np.ones(len(v));add('head',a);add('chest',1-a)
    elif k in('chest','armhole','collar','collarrim','clasp','neckline','hem'):torso(1)
    elif k in('belt','buckle'):add('hips',1.)
    elif k in('tabard','tabardback'):a=st(y,350,318);torso(1-a);add('tab' if k=='tabard' else 'tabb',a)
    elif k=='mantle':a=.35*st(abs(x),85,140)*st(y,430,470);side('arm',a);add('chest',1-a)
    elif k in('sleeve',):
        p=v*np.where(L,1,-1)[:,None]*V(1,0,0)+v*V(0,1,1);d=nz(V(68,-70,6));e=(p-V(98,478,-30))@d;l=98.;a=st(e,-22,22);f=st(e,l-20,l+20);add('chest',1-a);side('arm',a*(1-f));side('fore',a*f)
    elif k.startswith('pauldron') or k=='rivet':side('arm',.6);add('chest',.4)
    elif k in('vambrace','armring'):side('fore',1.)
    elif k[:4] in('open','rest','grip'):
        p=np.stack([abs(x),y,z],1);e=(p-V(232,350,-7))@nz(V(.66,-.73,.08));a=st(e,-12,10);side('hand',a);side('fore',1-a)
    elif k in('blade','hilt'):add('handR',1.)
    elif k=='hips':a=st(y,300,235)*st(abs(x),4,34);side('thigh',a);add('hips',1-a)
    elif k.startswith('skirt'):a=.45*st(abs(x),30,70)*st(y,335,265);side('thigh',a);add('hips',1-a)
    elif k=='thigh':side('thigh',1.)
    elif k=='kneecloth':a=st(y,198,160);side('thigh',1-a);side('shin',a)
    elif k in('knee','kneetrim'):side('thigh',.5);side('shin',.5)
    elif k in('greave','anklering'):side('shin',1.)
    elif k=='boot':a=st(y,72,48);side('foot',a);side('shin',1-a)
    elif k=='cape':a=st(y,440,330);b=st(y,300,130);add('chest',1-a);add('cape1',a*(1-b));add('cape2',a*b)
    else:raise SystemExit(k)
    return W
def nz(a):a=np.array(a,F);return a/np.linalg.norm(a)
TAG={**{k:'cape' for k in('cape','mantle','clasp')},**{k:'sword' for k in('gripR','blade','hilt')},'gripL':'fistL',**{k:'tabard' for k in('tabard','tabardback','belt','buckle')},**{k:k for k in('openL','openR','restL','restR')},**{k:'helmet' for k in('helmet','helmettrim')},'h_hair':'hair'}
blob=b'';head=[]
def put(a):
    global blob;a=a.tobytes();blob+=a+b'\0'*(-len(a)%4)
for k,(v,t,n,c,m,ao) in P.items():
    n=normals(v,t) if red.get(k,.965) and k not in('cape',) else n;W=wts(k,v);i=np.argsort(-W,1)[:,:3];w=np.take_along_axis(W,i,1);w/=w.sum(1,keepdims=True);w=np.round(w*255).astype(np.uint8)
    pj=PW.get(k);c=np.clip(c*(ao[:,None] if pj is None else 1),0,1);mt='tabard' if k=='tabard' else 'eye' if k in('h_eyes',) else 'metal' if m=='metal' else 'skin' if k.startswith('h_') else 'cloth'
    for nm,ar in(('v',v),('n',n),('c',c)):
        if not np.isfinite(ar).all():print('BAD',k,nm,(~np.isfinite(ar)).sum())
    n=np.nan_to_num(n);c=np.nan_to_num(c)
    head.append(dict(k=k,tag=TAG.get(k,''),m=mt,g=int(k in('armhole','neckline','hem','rivet','buckle','collarrim','skirttrim','kneetrim','anklering','armring','pauldrontrim','clasp','hilt','helmettrim')),n=len(v),f=len(t),pj=int(pj is not None)))
    put(np.round((v+400)*60).astype(np.uint16));put(np.round(n*127).astype(np.int8));put(np.round(c*255).astype(np.uint8));put(i.astype(np.uint8));put(w)
    if pj is not None:put(np.round(np.clip(pj,0,1)*255).astype(np.uint8));put(np.round(ao*255).astype(np.uint8))
    put(t.astype(np.uint32) if len(v)>65535 else t.astype(np.uint16))
j=json.dumps(dict(parts=head,bones=[[b[0],b[1],list(b[2])] for b in B],sheet=HU)).encode();j+=b' '*(-len(j)%4)
import gzip;raw=np.uint32(len(j)).tobytes()+j+blob;open('ulric-light.bin','wb').write(raw);print(len(raw)/1e6,'MB; packed',len(gzip.compress(raw))/1e6)
