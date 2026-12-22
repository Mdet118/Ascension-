import numpy as np, glob, os, re, subprocess, pickle
import soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt, resample_poly
from scipy.ndimage import map_coordinates
SR=44100; V=os.environ.get('VSCO','vsco')+'/'   # a clone of github.com/sgossner/VSCO-2-CE
NN={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(s):
    m=re.match(r'([A-G])([#b]?)(-?\d)$',s); return 12*(int(m[3])+1)+NN[m[1]]+{'#':1,'b':-1,'':0}[m[2]]
def hz(m): return 440*2**((m-69)/12)
def load(f):
    x,sr=sf.read(f,always_2d=True,dtype='float32')
    if x.shape[1]==1: x=np.repeat(x,2,1)
    x=x[:,:2]
    if sr!=SR: x=resample_poly(x,SR,sr,axis=0).astype('float32')
    a=np.abs(x).max(1); w=np.convolve(a,np.ones(256)/256,'same'); on=np.argmax(w>w.max()*.06)
    return x[max(0,on-200):]
def f0(x,lo=40,hi=2200):
    m=x.mean(1); c=min(len(m)//3,int(.5*SR)); s=m[c:c+16384]
    if len(s)<4096: s=m[:16384]
    s=s*np.hanning(len(s)); F=np.fft.rfft(s,65536); ac=np.fft.irfft(np.abs(F)**2); n=len(s)
    win=np.hanning(n); wa=np.fft.irfft(np.abs(np.fft.rfft(win,65536))**2)
    L=np.arange(int(SR/hi),int(SR/lo)); r=ac[L]/np.maximum(wa[L]/wa[0],.05)/ac[0]
    pk=[i for i in range(1,len(r)-1) if r[i]>r[i-1] and r[i]>=r[i+1]]
    if not pk: return None
    best=max(r[i] for i in pk)
    if best<=.2: return None
    i=next(i for i in pk if r[i]>.9*best)
    d=(r[i-1]-r[i+1])/(2*(r[i-1]-2*r[i]+r[i+1])+1e-12); return SR/(L[i]+d)
LP=dict(violins=9000,fiddle=8500,violas=7000,celli=6000,bass=2500,vspic=10000,aspic=8000,cspic=7000,cpizz=5000,bpizz=3000,vpizz=9000,horns=5000,trumpet=9000,bones=5500,tuba=2500,flute=9000,oboe=9000,clar=7500,harp=8000)
from scipy.ndimage import percentile_filter
def clean(x,f=None,lp=9000,al=3.0,floor=.05):
    # remove room hiss: noise is read from the gaps between the overtones, then subtracted everywhere
    nf,h=4096,1024; w=np.hanning(nf+1)[:-1]; n=len(x); X=np.concatenate([np.zeros((nf,2)),x,np.zeros((nf*2,2))]); k=(len(X)-nf)//h; out=np.zeros_like(X); nz=np.zeros(len(X))
    fr=np.fft.rfftfreq(nf,1/SR); S=np.stack([np.fft.rfft(X[i*h:i*h+nf]*w[:,None],axis=0) for i in range(k)]); P=(np.abs(S)**2).mean(2)
    act=P.sum(1)>P.sum(1).max()*1e-4; med=np.median(P[act],0) if act.any() else P.mean(0)
    span=max(9,int((f or 300)/fr[1]*1.3)|1); N=percentile_filter(med,20,size=min(span,401),mode='nearest')*1.6
    N=np.minimum(N,np.percentile(P[act],15,axis=0)*4) if act.any() else N
    G=np.clip(1-al*N/(P+1e-20),floor,1)
    G=np.maximum(G,np.concatenate([G[:1],G[:-1]])*.6)
    if f:
        q=np.maximum(np.round(fr/f),1); d=np.abs(fr-q*f); wd=np.maximum(24,q*f*.032); mk=np.clip(1-(d-wd)/20,.12,1); mk[fr<f*.6]=.05; on=min(k,int(.09*SR/h)+4); G=G*np.where(np.arange(k)[:,None]<on,np.maximum(mk,.4),mk)
    G=G*(1/(1+(fr/lp)**6))
    Y=S*G[:,:,None]
    for i in range(k): out[i*h:i*h+nf]+=np.fft.irfft(Y[i],nf,axis=0)*w[:,None]; nz[i*h:i*h+nf]+=w**2
    return (out/np.maximum(nz,.3)[:,None])[nf:nf+n].astype('float32')
class Inst:
    def __init__(s,name,pat,sus,layers=None):
        s.name=name; s.sus=sus; s.z={}; items=[]
        for f in sorted(glob.glob(V+pat)):
            b=os.path.basename(f); m=re.search(r'_([A-G]#?\d)_',b); v=re.search(r'_v(\d)|_(p|mp|mf|f)\.',b)
            vel={'p':1,'mp':1,'mf':2,'f':3}.get(v[2],0) if v and v[2] else int(v[1]) if v else 1
            items.append((midi(m[1]),vel,load(f)))
        vote=[]
        det=[]
        for n,v,x in items:
            q=f0(x); q=69+12*np.log2(q/440) if q else None; det.append(q)
            if q and abs((q-n+6)%12-6)<.8: vote.append(round((q-n)/12))
        o=max(set(vote),key=vote.count)*12
        vs=sorted({v for _,v,_ in items}); s.nv=len(vs)
        for (n,v,x),q in zip(items,det):
            n+=o; t=n
            if q and abs((q-n+6)%12-6)<.6: t=n+((q-n+6)%12-6)
            x=clean(x,hz(t),LP.get(s.name,9000),3.0 if sus else 2.0)
            if sus:
                seg=x[int(.25*SR):int(2*SR)]; g=np.sqrt((seg**2).mean()+1e-9)
            else: g=np.abs(x).max()*.35
            s.z.setdefault(n,{}).setdefault(vs.index(v),[]).append((x/g*.1,t))
        s.rr=0
        ln=[len(a[0])/SR for z in s.z.values() for l in z.values() for a in l]
        print(f'{name:10s} oct{o//12:+d} range {min(s.z)}-{max(s.z)} len {min(ln):.1f}-{max(ln):.1f}s layers {s.nv} agree {len(vote)}/{len(items)}',flush=True)
    def note(s,m,dur,vel,rel=None):
        k=min(s.z,key=lambda a:abs(a-m)); z=s.z[k]; l=min(z,key=lambda a:abs(a-min(s.nv-1,int(vel*s.nv)))); s.rr+=1
        x,t=z[l][s.rr%len(z[l])]; r=2**((m-t)/12)
        rel=rel or (.28 if s.sus else .5); n=int((dur+rel)*SR) if s.sus else int(min(max(dur,.1)+rel+(1.5 if s.name in('harp','guitar','steel') else .4),len(x)/r/SR)*SR)
        need=int(n*r)+8
        if s.sus and need>len(x)-2000:      # extend with a crossfaded loop
            a=int(len(x)*.35); b=int(len(x)*.72); cf=min(int(.25*SR),(b-a)//2); w=np.linspace(0,1,cf)[:,None]
            out=x[:b].copy(); lp=x[a:b]
            while len(out)<need:
                out[-cf:]=out[-cf:]*np.sqrt(1-w)+lp[:cf]*np.sqrt(w); out=np.concatenate([out,lp[cf:]])
            x=out
        p=np.arange(n)*r; p=p[p<len(x)-2]; n=len(p)
        i=p.astype(int); f=(p-i)[:,None]; y=x[i]*(1-f)+x[i+1]*f
        rl=min(int(rel*SR),n); y[-rl:]*=(np.cos(np.linspace(0,np.pi,rl))*.5+.5)[:,None]
        return y*(.25+.75*vel)*(vel**.6)
def gm(name,prog,lo,hi,sus=False):
    import mido
    f=f'/tmp/{name}'; t=mido.MidiFile(); tr=mido.MidiTrack(); t.tracks.append(tr); tr.append(mido.Message('program_change',program=prog))
    ns=list(range(lo,hi,1))
    for n in ns: tr.append(mido.Message('note_on',note=n,velocity=88)); tr.append(mido.Message('note_off',note=n,time=2880)); tr.append(mido.Message('note_on',note=1,velocity=0,time=960))
    t.save(f+'.mid')
    subprocess.run(['fluidsynth','-ni','-R','0','-C','0','-g','.6','-r','44100','-F',f+'.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2',f+'.mid'],capture_output=True)
    x,_=sf.read(f+'.wav',always_2d=True,dtype='float32'); I=Inst.__new__(Inst); I.name=name; I.sus=sus; I.nv=1; I.rr=0; I.z={}
    for k,n in enumerate(ns):
        a=x[k*4*SR:(k+1)*4*SR-500]; on=np.argmax(np.abs(a).max(1)>.003); a=a[max(0,on-50):]; I.z[n]={0:[(a/(np.abs(a).max()+1e-6)*.35*.8,n)]}
    print(name,'ok'); return I
PAT=dict(violins=('Strings/Violin Section/susVib/*.wav',1),violas=('Strings/Viola Section/susvib/*.wav',1),celli=('Strings/Cello Section/susvib/*.wav',1),bass=('Strings/Solo Contrabass/SusVib/*.wav',1),
 vspic=('Strings/Violin Section/Spic/*.wav',0),aspic=('Strings/Viola Section/spic/*.wav',0),cspic=('Strings/Cello Section/spic/*.wav',0),cpizz=('Strings/Cello Section/pizzT/*.wav',0),bpizz=('Strings/Solo Contrabass/Pizz/*.wav',0),vpizz=('Strings/Violin Section/Pizz/*.wav',0),
 fiddle=('Strings/Solo Violin/Arco Vib/*.wav',1),horns=('Brass/F Horn/sus/*.wav',1),trumpet=('Brass/Trumpet/sus/*.wav',1),bones=('Brass/Tenor Trombone/sus/*.wav',1),tuba=('Brass/Tuba/sus/*.wav',1),
 flute=('Woodwinds/Flute/susvib/*.wav',1),oboe=('Woodwinds/Oboe/Vib/*.wav',1),clar=('Woodwinds/Clarinet/susLong/*.wav',1),harp=('Strings/Harp/*.wav',0))
def bank():
    c='/tmp/bank2.pkl'
    if os.path.exists(c): return pickle.load(open(c,'rb'))
    B={k:Inst(k,*v) for k,v in PAT.items()}
    B['guitar']=gm('guitar',24,38,86); B['steel']=gm('steel',25,50,90)
    for k,I in B.items():
        if k in('guitar','steel','harp'): continue
        th=.42 if I.sus else .25
        for z in I.z.values():
            for l in z.values():
                for i,(x,t) in enumerate(l):
                    e=np.sqrt(np.maximum(np.convolve(x.mean(1)**2,np.ones(700)/700,'same'),0)); on=int(np.argmax(e>th*e[:int(1.2*SR)].max())); on=max(0,on-int((.035 if I.sus else .012)*SR))
                    y=x[on:].copy(); f=min(int((.03 if I.sus else .004)*SR),len(y)); y[:f]*=(np.sin(np.linspace(0,np.pi/2,f))**2)[:,None]; l[i]=(y,t)
    z=B['bpizz'].z; del z[min(z,key=lambda a:abs(a-43))]
    pickle.dump(B,open(c,'wb')); return B
if __name__=='__main__':
    B=bank()
    for f in sorted(glob.glob(V+'Percussion/Timpani/*v3_rr1*')):
        x=load(f).mean(1)[2000:60000]; F=np.abs(np.fft.rfft(x*np.hanning(len(x)),1<<18)); fr=np.fft.rfftfreq(1<<18,1/SR); k=(fr>55)&(fr<260); p=fr[k][F[k].argmax()]; print(os.path.basename(f),round(p,1),round(69+12*np.log2(p/440),2))
