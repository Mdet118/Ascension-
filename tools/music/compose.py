import numpy as np, sys, os, subprocess, soundfile as sf
from engine import *
B=bank(); OUT=os.environ.get('OUT','out'); os.makedirs(OUT,exist_ok=True)
CH={'Dm':(2,5,9),'D':(2,6,9),'C':(0,4,7),'G':(7,11,2),'F':(5,9,0),'Am':(9,0,4),'Em':(4,7,11),'Bm':(11,2,6),'Bb':(10,2,5),'D5':(2,9,2),'A':(9,1,4),'Gm':(7,10,2)}
PAN=dict(violins=-.45,vspic=-.45,vpizz=-.45,fiddle=-.15,violas=.15,aspic=.15,celli=.4,cspic=.35,cpizz=.35,bass=.5,bpizz=.4,horns=-.3,trumpet=.2,bones=.35,tuba=.35,flute=-.1,oboe=.12,clar=.05,harp=-.55,guitar=.22,steel=-.3,whistle=0,timp=.1,drum=0,hand=-.12,slap=.18,tap=.35,click=-.35,toms=.1,cym=.25)
WET=dict(whistle=.34,guitar=.16,steel=.18,fiddle=.26,flute=.36,oboe=.36,hand=.16,slap=.18,tap=.18,click=.2,toms=.28,drum=.3,horns=.5,timp=.4)
LEAD=dict(violins=.04,violas=.04,celli=.04,bass=.04,horns=.05,bones=.04,tuba=.04,trumpet=.03,fiddle=.04,flute=.04,oboe=.03,clar=.03)
def near(pc,lo): return lo+(pc-lo)%12
def mel(s):
    out=[];p=0
    for w in s.replace('|',' ').split():
        n,d=w.split(':'); d=float(d)
        if n!='r': out.append((p,d,midi(n)))
        p+=d
    return out
class Song:
    def __init__(s,name,bpm,bpb,bars,loop=True,tail=4,seed=1):
        s.name,s.b,s.bpb,s.bars,s.loop=name,60/bpm,bpb,bars,loop; s.N=int(bars*bpb*s.b*SR); s.L=s.N+int((tail+4)*SR); s.t={}; s.auto={}; s.r=np.random.default_rng(seed)
    def T(s,bar,beat=0): return (bar*s.bpb+beat)*s.b+(0 if s.loop else .2)
    def put(s,tr,t,y):
        d=s.t.setdefault(tr,np.zeros((s.L,2),'float32')); i=int(t*SR)
        if i<0:
            if s.loop: d[s.N+i:s.N]+=y[:-i][:s.N]
            y=y[-i:]; i=0
        y=y[:s.L-i]; d[i:i+len(y)]+=y
    def n(s,ins,bar,beat,dur,m,vel=.6,g=1,rel=None,tr=None):
        t=s.T(bar,beat)-LEAD.get(ins,0)+s.r.normal(0,.006); v=float(np.clip(vel+s.r.normal(0,.035),.08,1))
        s.put(tr or ins,t,B[ins].note(m,dur*s.b,v,rel)*g)
    def line(s,ins,bar,notes,vel=.6,g=1,tr=0,leg=1.04):
        for p,d,m in notes: s.n(ins,bar,p,d*leg,m+tr,vel+(.06 if p%s.bpb==0 else 0),g)
    def hit(s,tr,f,bar,beat,vel=.7,g=1,pitch=1,mx=5):
        x=PC.get(f)
        if x is None:
            x=load(V+f); x=clean(x,None,7000 if 'Wood' not in f else 9000,1.5,.08); x=x[:int(5*SR)]/np.abs(x).max()*.5; cut=int((1.6 if 'Timp' in f or ('bdrum' in f and 'muted' not in f) else .55)*SR); x=x[:cut+int(.3*SR)].copy(); e=np.ones(len(x)); e[cut:]=np.linspace(1,0,len(x)-cut)**2 if len(x)>cut else 0; x*=e[:,None]; PC[f]=x.astype('float32')
        n=int(min(len(x)/pitch,mx*SR)); p=np.arange(n)*pitch; y=np.stack([np.interp(p,np.arange(len(x)),x[:,c]) for c in(0,1)],1).astype('float32')
        y[-2000:]*=np.linspace(1,0,2000)[:,None]
        if vel<.6: y=sosfilt(butter(1,1200+vel*9000,fs=SR,output='sos'),y,axis=0)
        s.put(tr,s.T(bar,beat)+s.r.normal(0,.004),y*vel*g)
    def lo(s,b,t,v=.8,g=1): s.hit('hand',HAND+('ff_%d.wav'%s.r.integers(1,3) if v>.6 else 'f_%d.wav'%(1,2,4)[s.r.integers(3)]),b,t,v,g*1.0,s.r.uniform(.97,1.02))
    def slap(s,b,t,v=.7,g=1): s.hit('slap',TH+'f_%d.wav'%s.r.integers(1,4) if s.r.random()<.5 else CG+'High_hit_f_1.wav',b,t,v,g*.85,s.r.uniform(1.12,1.2))
    def tap(s,b,t,v=.4,g=1): s.hit('tap',BG+('HighBongo%d.wav' if s.r.random()<.6 else 'LowBongo%d.wav')%s.r.integers(1,3),b,t,v,g*.8,s.r.uniform(.97,1.03))
    def click(s,b,t,v=.5,g=1): s.hit('click',WC,b,t,v,g*.35,s.r.uniform(.8,.84))
    def stomp(s,b,t,v=.8,g=1): s.hit('drum',BD+'muted_ff_1.wav',b,t,v,g*1.1); s.hit('drum',MAL+'f_1.wav',b,t,v*.8,g*.7)
    def toms(s,b,t,v=.8,g=1): s.hit('toms',TL+'ff_%d.wav'%s.r.integers(1,4),b,t,v,g*.8,s.r.uniform(.72,.75))
    def groove(s,b,pat,g=1,fill=False):
        for w in pat.split():
            k,t=w[0],float(w[1:].split('/')[0]); v=float(w.split('/')[1]) if '/' in w else None
            if fill and t>=s.bpb*.66 and k!='S': continue
            f={'L':s.lo,'P':s.slap,'t':s.tap,'c':s.click,'S':s.stomp,'M':s.toms}[k]; f(b,t,*([v] if v else []),g=g)
        if fill:
            u=s.bpb/3; q=[(0,.5),(1/6,.45),(2/6,.6),(3/6,.55),(4/6,.7),(5/6,.8)]
            for i,(p,v) in enumerate(q): (s.slap if i%2 else s.lo)(b,s.bpb-u+p*u,v,g)
    def timp(s,bar,beat,m,vel=.7,g=1): s.hit('timp','Percussion/Timpani/Timpani1_Hit_v%d_rr%d_Sum.wav'%(3 if vel>.5 else 1,s.r.integers(1,3)),bar,beat,vel,g,2**((m-41.46)/12))
    def whistle(s,bar,notes,g=.2,tr=0):
        g*=.68
        phr=[[]]
        for q in notes:
            if phr[-1] and q[0]-(phr[-1][-1][0]+phr[-1][-1][1])>.01: phr.append([])
            phr[-1].append(q)
        for ph in phr:
            t0=ph[0][0]; n=int((ph[-1][0]+ph[-1][1]-t0)*s.b*SR)+int(.12*SR); f=np.zeros(n); a=np.zeros(n); vb=np.zeros(n)
            for k,(p,d,m) in enumerate(ph):
                i=int((p-t0)*s.b*SR); e=int((p+d-t0)*s.b*SR); f[i:]=m+tr+s.r.normal(0,.05); x=np.arange(e-i)/SR; D=max(d*s.b,.05)
                a[i:e]=(.72+.28*np.minimum(x/.12,1))*(1-.3*(x/D)**2)*(.92+.08*s.r.random()); vb[i:e]=np.clip((x-.22)/.35,0,1)
                if k: j=int(.012*SR); a[max(0,i-j):i+j]*=1-.35*np.hanning(min(n,i+j)-max(0,i-j))
            a[int((ph[-1][0]+ph[-1][1]-t0)*s.b*SR)-900:]=0
            k=np.hanning(int(.055*SR)); k/=k.sum(); f=np.convolve(np.pad(f,(len(k)//2,)*2,'edge'),k,'valid')[:n]; f[0:2600]-=.7*np.linspace(1,0,2600)**2
            k=np.hanning(int(.035*SR)); k/=k.sum(); a=np.convolve(a,k,'same')
            drift=np.convolve(s.r.normal(0,1,n+8000),np.hanning(8000)/65,'valid')[:n]
            x=np.arange(n)/SR; f=f+vb*.2*np.sin(2*np.pi*5.3*x+.4*np.sin(x))+drift*.05
            ph_=2*np.pi*np.cumsum(hz(f))/SR; y=np.sin(ph_)+.035*np.sin(2*ph_)+.012*np.sin(3*ph_)
            y=y*a*(1+.06*vb*np.sin(2*np.pi*5.3*x)); y=np.concatenate([y,np.zeros(10)])
            s.put('whistle',s.T(bar,t0)+.0,np.repeat((y*g)[:,None],2,1).astype('float32'))
    def strings(s,bar,chords,vel=.45,g=1,secs=('violins','violas','celli','bass'),beats=None,hi=0):
        bt=beats or s.bpb
        for k,c in enumerate(chords):
            if k and chords[k-1]==c and bt<=4: 
                pass
            pc=CH[c]; bb=bar+k*bt/s.bpb; d=bt*1.05
            if 'violins' in secs:
                s.n('violins',bb,0,d,near(pc[2],64+hi),vel,g*.5); s.n('violins',bb,0,d,near(pc[1],69+hi),vel,g*.5)
            if 'violas' in secs: s.n('violas',bb,0,d,near(pc[0],57),vel,g*.55); s.n('violas',bb,0,d,near(pc[1],53),vel,g*.4)
            if 'celli' in secs: s.n('celli',bb,0,d,near(pc[0],43),vel,g*.65); s.n('celli',bb,0,d,near(pc[2],48),vel,g*.35)
            if 'bass' in secs: s.n('bass',bb,0,d,near(pc[0],33),vel,g*.6)
    def brass(s,bar,chords,vel=.6,g=1,beats=None,low=True):
        bt=beats or s.bpb
        for k,c in enumerate(chords):
            pc=CH[c]; bb=bar+k*bt/s.bpb; d=bt*.98
            s.n('horns',bb,0,d,near(pc[0],53),vel,g*.45); s.n('horns',bb,0,d,near(pc[1],56),vel,g*.4)
            if low: s.n('bones',bb,0,d,near(pc[2],48),vel,g*.4); s.n('bones',bb,0,d,near(pc[0],43),vel,g*.45); s.n('tuba',bb,0,d,near(pc[0],33),vel,g*.45)
    def pick(s,ins,bar,chords,pat,step,vel=.5,g=1,lo=50):
        for k,c in enumerate(chords):
            pc=CH[c]; r=near(pc[0],40); up=sorted(near(x,lo+i*2) for i,x in enumerate(pc)); up=[r]+up+[up[0]+12,up[1]+12]
            for j,q in enumerate(pat):
                if q is None: continue
                s.n(ins,bar+k,j*step,step*2.5,up[q],vel+(.14 if j==0 else 0)-(.05 if j%2 else 0),g)
    def strum(s,ins,bar,beat,c,vel=.5,g=1,lo=45,up=False,k=5):
        ns=[]; m=lo
        for _ in range(k):
            m=min(near(x,m) for x in CH[c]); ns.append(m); m+=2
        for i,q in enumerate(ns[::-1] if up else ns): s.n(ins,bar,beat+i*.011/s.b,1.2,q,vel-(.02*i),g)
    def fade(s,tr,pts): s.auto[tr]=pts
    def render(s,lufs=-17):
        rng=np.random.default_rng(7); n=int(2.6*SR); x=np.arange(n)/SR; ir=np.zeros((n,2))
        for lo,hi,rt in((90,500,2.3),(500,2500,2.0),(2500,9000,1.15)):
            ir+=sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),rng.normal(0,1,(n,2)),axis=0)*np.exp(-6.9*x/rt)[:,None]
        ir*=np.minimum(x/.035,1)[:,None]; pre=int(.022*SR); ir=np.concatenate([np.zeros((pre,2)),ir])
        for t,a in((.013,5),(.019,-4),(.027,4),(.038,3)): ir[int(t*SR),0]+=a; ir[int(t*1.17*SR),1]+=a
        ir/=np.sqrt((ir**2).sum(0).mean())
        dry=np.zeros((s.L,2)); wet=np.zeros((s.L,2)); lev=[]
        for k,y in s.t.items():
            y=y.astype('float64')
            if k in s.auto:
                p=np.array(s.auto[k]); y*=np.interp(np.arange(s.L)/SR/s.b/s.bpb,p[:,0],p[:,1])[:,None]
            y=sosfilt(butter(2,{'whistle':500,'guitar':85,'steel':130,'violins':180,'fiddle':180,'drum':32,'timp':40,'bass':35,'tuba':35}.get(k,60),'high',fs=SR,output='sos'),y,axis=0)
            m=y.mean(1); sd=(y[:,0]-y[:,1])/2*.6; a=(PAN[k]+1)*np.pi/4; y=np.stack([m*np.cos(a)*1.414+sd,m*np.sin(a)*1.414-sd],1)
            act=np.abs(m)>1e-4; lev.append((20*np.log10(np.sqrt((m[act]**2).mean())+1e-9),k)); w=WET.get(k,.42); dry+=y*(1-.35*w); wet+=y*w
        print(s.name,' '.join(f'{k}:{v:.0f}' for v,k in sorted(lev,reverse=True)))
        z=dry+np.stack([fftconvolve(wet[:,c],ir[:,c])[:s.L] for c in(0,1)],1)*.62
        if s.loop: tl=z[s.N:]; z=z[:s.N].copy(); z[:len(tl)]+=tl[:s.N]
        z=sosfilt(butter(2,28,'high',fs=SR,output='sos'),np.concatenate([z[-SR:],z]) if s.loop else z,axis=0); z=z[SR:] if s.loop else z
        import pyloudnorm as pl
        M=pl.Meter(SR); z*=10**((lufs-M.integrated_loudness(z))/20)
        # soft compressor and limiter with circular look-ahead
        from scipy.ndimage import maximum_filter1d,uniform_filter1d
        md='wrap' if s.loop else 'nearest'
        e=np.sqrt(np.maximum(uniform_filter1d((z**2).mean(1),int(.12*SR),mode=md),0)); g=np.where(e>.16,(np.maximum(e,1e-6)/.16)**-.35,1); z*=uniform_filter1d(g,int(.08*SR),mode=md)[:,None]
        z*=10**((lufs-M.integrated_loudness(z))/20)
        pk=maximum_filter1d(np.abs(z).max(1),700,mode=md); g=np.minimum(1,.80/np.maximum(pk,1e-6)); print('   max limiting dB %.1f'%(20*np.log10(g.min()))); z*=uniform_filter1d(g,600,mode=md)[:,None]
        if not s.loop: z[-2*SR:]*=np.linspace(1,0,2*SR)[:,None]
        f=f'{OUT}/{s.name}.wav'; sf.write(f,z,SR,subtype='PCM_16'); print('   %.1fs LUFS %.1f peak %.2f'%(len(z)/SR,M.integrated_loudness(z),np.abs(z).max()))
PC={}
TH='VSCO 1 Percussion/drums/tenor/tenor_higher/tenorH_'; TL='VSCO 1 Percussion/drums/tenor/tenor_lower/tenor_'; CG='VSCO 1 Percussion/drums/other/ethnic/congo/muted/ethnic'; BG='VSCO 1 Percussion/drums/other/Bongos/'; WC='VSCO 1 Percussion/varWood/wood_click_f.wav'
HAND='VSCO 1 Percussion/drums/other/ethnic/giant/hand/EthnicLargeHand_hit_'; STK='VSCO 1 Percussion/drums/other/ethnic/giant/sticks/EthnicLargeSticks_hit_'; MAL='VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_'; BD='VSCO 1 Percussion/drums/bass/bdrum_'; CY='VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_'
# ---- the shared melody ("the road tune"), written for this game
A1='A4:1 D5:1.5 E5:.5 F5:1 | E5:1.5 C5:.5 A4:2 | G4:1 C5:1.5 D5:.5 E5:1 | D5:3 r:1 '
A2='A4:1 D5:1.5 E5:.5 F5:1 | G5:1.5 F5:.5 E5:1 C5:1 | D5:1.5 C5:.5 B4:1 G4:1 | A4:3 r:1'
A3='A4:1 D5:1.5 E5:.5 F5:1 | G5:1.5 F5:.5 E5:1 C5:1 | D5:1.5 E5:.5 C5:1 A4:1 | D5:3 r:1'
AC=['Dm','Am','C','Dm','Dm','C','G','Am']; AC3=['Dm','Am','C','Dm','Dm','C','Am','Dm']
BB='F5:2 E5:1 D5:1 | C5:1.5 D5:.5 C5:1 A4:1 | G4:1 A4:1 C5:1.5 D5:.5 | E5:3 r:1 | F5:2 G5:1 A5:1 | G5:1.5 E5:.5 C5:1 D5:1 | E5:1.5 D5:.5 C5:1 A4:1 | A4:3 r:1'
BC=['Bb','F','C','Am','F','C','Am','Dm']
def title():
    s=Song('title',76,4,24,tail=5,seed=3)
    s.pick('guitar',0,AC+BC+AC3,[0,2,3,4,1,3,2,3],.5,.42,.85,50)
    s.whistle(0,mel(A1+A2),.13,12)
    s.strings(4,AC[4:],.25,.55,('celli','bass','violas'))
    s.line('fiddle',8,mel(BB)[:13],.5,.75); s.line('fiddle',12,[(p-16,d,m) for p,d,m in mel(BB) if p>=16],.65,.8)
    s.strings(8,BC,.4,.75); s.line('horns',12,mel('A4:4 | G4:4 | E4:4 | F4:2 A4:2'),.45,.5); s.line('celli',8,mel('D3:2 F3:2 | A3:2 F3:2 | E3:2 G3:2 | A3:2 C4:2 | F3:2 A3:2 | E3:2 G3:2 | A3:2 E3:2 | D3:4'),.45,.6)
    s.strings(16,AC3,.62,.95); s.brass(16,AC3,.42,.7); s.line('violins',16,mel(A1+A3),.7,.95,12); s.line('violins',16,mel(A1+A3),.7,.7); s.line('horns',16,mel(A1+A3),.6,.7); s.whistle(20,mel(A3),.07,12)
    for k,c in enumerate(BC+AC3):
        for j in range(4): s.n('harp',8+k,j,1.5,near(CH[c][j%3],62+j*5),.5,.4)
    s.timp(16,0,38,.6,.8)
    for b in(17,18,19,20,21,22): s.timp(b,0,{'A':45,'C':36,'D':38}[AC3[b-16][0]],.45,.6)
    for j in range(8): s.timp(15,2+j*.25,45,.15+j*.05,.5)
    for b in range(2,24):
        if b<8: s.groove(b,'L0/.6 t1.5/.3 P2/.4 t3/.3 t3.5/.35',.75)
        elif b<16: s.groove(b,'S0/.5 L0/.7 t1/.3 t1.5/.4 P2/.55 L2.5/.5 t3/.35 P3.5/.45',.9,b%4==3)
        elif b<23: s.groove(b,'S0/.9 L0/.8 t.5/.4 t1/.45 L1.5/.6 P2/.8 S2.5/.6 t3/.5 P3.5/.65 t3.75/.4',1.05,b%4==3)
        else: s.groove(b,'L0/.6 P2/.35',.8)
    s.fade('violins',[(0,0),(8,.5),(12,.85),(15,.8),(16,1),(20,1.1),(22,.95),(23,.6),(24,.35)]); s.fade('horns',[(12,.7),(16,1),(21,1),(23,.5),(24,.3)]); s.fade('celli',[(4,.6),(8,.8),(16,1),(22,.9),(23.8,.4)]); s.fade('bones',[(16,.8),(20,1),(22,.8),(23.5,.3)])
    s.render(-18)
RC1=['D','C','G','D','D','C','G','A5' if 0 else 'Am']; RC2=['D','C','G','D','D','C','G','D']
R1='A4:1 D5:2 E5:1 F#5:2 | E5:2 C5:1 A4:3 | G4:1 B4:2 D5:1 E5:2 | D5:5 r:1 | A4:1 D5:2 E5:1 F#5:2 | G5:2 F#5:1 E5:2 C5:1 | D5:2 B4:1 A4:1 G4:1 B4:1 | A4:4 r:2'
R2='A4:1 D5:2 E5:1 F#5:2 | E5:2 C5:1 A4:3 | G4:1 B4:2 D5:1 E5:2 | D5:5 r:1 | A4:1 D5:2 E5:1 F#5:2 | G5:2 F#5:1 E5:2 C5:1 | D5:2 E5:1 D5:1 B4:1 A4:1 | D5:4 r:2'
RB='F#5:2 F#5:1 G5:2 A5:1 | B5:2 A5:1 G5:3 | E5:2 E5:1 F#5:2 G5:1 | A5:2 F#5:1 D5:3 | B4:2 D5:1 G5:2 F#5:1 | E5:2 C5:1 G4:3 | A4:1 B4:1 C5:1 D5:2 E5:1 | D5:4 r:2'
RBC=['D','G','C','D','G','C','Am','D']
def travel():
    s=Song('travel',92*3,6,48,tail=4,seed=5)      # beat = one eighth
    form=['D','C','G','D']+RC1+RC2+RBC+RBC+RC2+['D','C','G','D']
    for b,c in enumerate(form):
        v=.42 if b<12 or b>=44 else .5
        s.n('guitar',b,0,3,near(CH[c][0],40),v+.12,.9); s.strum('guitar',b,2,c,v-.1,.4,52,k=4); s.strum('guitar',b,3,c,v,.45,50,k=4); s.strum('guitar',b,5,c,v-.08,.4,52,True,4)
        if b>=12: 
            for j in(0,1,2,3,4,5): s.n('steel',b,j,1.2,near(CH[c][(0,1,2,1,2,1)[j]],69 if j%3 else 66),.4+(.12 if j%3==0 else 0),.26)
        if b<4: s.groove(b,'L0/.7 t2/.35 P3/.5 t5/.4' if b>1 else 'L0/.65 P3/.4',.9)
        elif b<12: s.groove(b,'L0/.8 t1/.3 t2/.45 P3/.65 t4/.3 L5/.5',1.0,b%4==3)
        elif b<20: s.groove(b,'S0/.6 L0/.8 t1/.35 t2/.5 P3/.75 t4/.35 L5/.55 c3/.4',1.05,b%4==3)
        elif b<28: s.groove(b,'L0/.7 t1/.3 t2/.45 P3/.55 t4/.35 t5/.5 c0/.35 c3/.45',1.0,b%4==3)
        elif b<44: s.groove(b,'S0/.95 L0/.9 t1/.45 L2/.6 P3/.95 S3/.6 t4/.45 L5/.7 P5/.4 c3/.5',1.15,b%4==3)
        else: s.groove(b,'L0/.7 t2/.4 P3/.5 t5/.4' if b<47 else 'L0/.6',.85)
        if 12<=b<44: s.n('bpizz',b,0,2,near(CH[c][0],33),.55,.7); s.n('bpizz',b,3,2,near(CH[c][2],33),.45,.6)
        if 20<=b<28: s.n('cpizz',b,2,1,near(CH[c][1],52),.45,.45); s.n('vpizz',b,5,1,near(CH[c][2],64),.4,.4)
    s.whistle(4,mel(R1),.13,12); s.line('fiddle',12,mel(R2),.6,.75); s.strings(12,RC2,.3,.5)
    s.line('oboe',20,mel(RB),.5,.55); s.line('flute',20,mel(RB),.5,.4,12); s.strings(20,RBC,.3,.45,('violas','celli'))
    s.line('violins',28,mel(RB),.75,.85); s.line('fiddle',28,mel(RB),.7,.4); s.line('horns',28,[(p,d,m-12) for p,d,m in mel(RB)],.6,.65); s.strings(28,RBC,.6,.85,('violas','celli','bass')); s.brass(28,RBC,.45,.5)
    s.strings(36,RC2,.55,.75); s.line('violins',36,mel(R2),.65,.65,12); s.whistle(36,mel(R2),.11,12); s.brass(36,RC2,.35,.4,low=False); s.line('celli',36,mel(R2),.55,.5,-12)
    s.whistle(44,mel('A5:1 D6:2 E6:1 D6:2 | C6:2 A5:4 | r:6 | r:6'),.09)
    s.timp(28,0,38,.6,.7)
    for b in range(29,44): s.timp(b,0,{'D':38,'G':43,'C':36,'A':45}[form[b][0]],.4,.45)
    s.render(-18)
TA='B4:1 D5:1 G5:1 | F#5:1.5 E5:.5 D5:1 | C5:1 E5:1 D5:1 | B4:3 | B4:1 D5:1 G5:1 | A5:1.5 G5:.5 E5:1 | D5:1 C5:.5 B4:.5 A4:1 | G4:3'
TC=['G','D','C','G','G','Am','D','G']
TB='E5:2 G5:1 | F#5:1 D5:1 B4:1 | C5:2 E5:1 | D5:3 | E5:1 F#5:1 G5:1 | B5:1 A5:.5 G5:.5 D5:1 | C5:1 B4:1 C5:1 | A4:3'
TBC=['Em','Bm','C','G','Em','G','Am','D']
def town():
    s=Song('town',108,3,40,tail=4,seed=9); form=TC+TC+TBC+TC+TC
    s.pick('guitar',0,form,[0,2,3,4,3,2],.5,.42,.8,52)
    for b,c in enumerate(form):
        if b>=8:
            s.n('harp',b,0,2,near(CH[c][0],55),.5,.45); s.n('harp',b,1,2,near(CH[c][1],64),.4,.35); s.n('harp',b,2,2,near(CH[c][2],67),.4,.35)
            s.n('bpizz',b,0,2,near(CH[c][0],33),.5,.65)
        if 16<=b<32:
            for j in(1,2): s.n('cpizz',b,j,.8,near(CH[c][j],52),.4,.4); s.n('vpizz',b,j,.6,near(CH[c][j-1],64),.38,.3)
        if b<8: s.groove(b,'L0/.6 t1/.35 t2/.4',.8)
        elif b<16: s.groove(b,'L0/.75 P1/.4 t1.5/.3 P2/.45 t2.5/.35',.9,b%8==7)
        elif b<24: s.groove(b,'L0/.7 t1/.4 t1.5/.35 t2/.45 c1/.35 c2/.35',.9,b%8==7)
        elif b<32: s.groove(b,'S0/.7 L0/.85 t.5/.35 P1/.65 t1.5/.4 P2/.7 L2.5/.5',1.05,b%4==3)
        else: s.groove(b,'L0/.7 P1/.4 t1.5/.3 P2/.45 t2.5/.3',.9 if b<39 else .7)
    s.line('clar',0,mel(TA),.45,.6); s.line('fiddle',8,mel(TA),.5,.65); s.line('clar',8,mel('G4:3|A4:3|G4:3|G4:3|B4:3|C5:3|A4:3|B4:3'),.35,.35)
    s.line('oboe',16,mel(TB),.5,.6); s.line('flute',20,[(p-12,d,m) for p,d,m in mel(TB) if p>=12],.5,.4,12); s.strings(16,TBC,.3,.5,('violas','celli','bass'))
    s.line('violins',24,mel(TA),.6,.8); s.line('flute',24,mel(TA),.5,.42,12); s.strings(24,TC,.45,.7,('violas','celli','bass')); s.line('horns',24,mel('D4:3|D4:3|E4:3|D4:3|D4:3|E4:3|F#4:3|G4:3'),.4,.45)
    s.whistle(32,mel(TA),.10,12); s.strings(32,TC,.28,.45)
    s.render(-19)
def battle():
    s=Song('battle',138,4,44,tail=4,seed=11)
    form=['Dm','Dm','Bb','C']+AC3+BC+AC3+AC3+BC[:4]+['Bb','C','Dm','Dm']; form=form[:44]
    full=lambda b:b<20 or b>=28
    for b,c in enumerate(form):
        pc=CH[c]; r=near(pc[0],38); th=near(pc[1],r); f=near(pc[2],r)
        if full(b):
            for j,q in enumerate([r,r,f,r,r,f,r,th]):
                a=.9 if j in(0,3,6) else .5
                s.n('cspic',b,j*.5,.35,q,a*(.7 if b<4 else .95),.95); s.n('bpizz' if b<4 else 'cspic',b,j*.5,.3,(q-12 if q-12>=36 else q),a*.8,.4)
                if b>=4: s.n('aspic',b,j*.5,.3,q+12,a*.85,.6)
                if b>=12: s.n('vspic',b,j*.5,.3,q+24,a*.75,.42)
            s.hit('drum',BD+'ff_1.wav',b,0,.9 if b>=4 else .6,1.2,1,2); s.hit('drum',BD+'f_1.wav',b,1.5,.65,.95,1,1.5); s.hit('drum',BD+'f_2.wav',b,3,.7,.95,1,1.5)
            s.hit('hand',STK+'f_1.wav',b,1,.75,.75); s.hit('hand',STK+'f_2.wav',b,3,.8,.85); s.hit('hand',STK+'mf_1.wav',b,2.5,.5,.35)
            if b>=4:
                for q in(.5,1.75,2,3.5,3.75): s.hit('hand',HAND+'f_%d.wav'%(1,2,4)[b%3],b,q,.4,.65)
                s.timp(b,0,near(pc[0],36),.8,.7); s.timp(b,1.5,near(pc[0],36),.55,.6); s.timp(b,3,near(pc[2],36),.6,.6)
            s.n('bass',b,0,4,near(pc[0],33),.7,.55)
            s.groove(b,'M0/.9 M1.5/.7 M3/.8 t.5/.5 t1/.45 P1/.8 t2/.5 L2.5/.7 P3/.9 t3.25/.45 t3.5/.55 t3.75/.5' if b>=4 else 'M0/.7 M1.5/.55 P3/.6 t2/.4 t2.5/.45',1.15,b%4==3)
            if b>=28: s.groove(b,'S0/1 S1.5/.7 S2/.6 S3/.8',.9)
        else:
            s.pick('guitar',b,[c],[0,None,0,3,0,None,2,3],.5,.62,.8,50); s.groove(b,'S0/.7 L0/.85 t1/.35 L1.5/.65 P2/.7 t2.5/.4 L3/.6 P3.5/.45 c2/.5' if b<24 else 'S0/.8 L0/.9 t.5/.4 t1/.45 L1.5/.7 P2/.8 t2.5/.5 L3/.7 P3.5/.6 t3.75/.45 c2/.55',1.15,b in(23,27))
            s.n('celli',b,0,4.1,38,.4,.5); s.n('bpizz',b,0,2,near(pc[0],33),.6,.7)
    s.line('horns',4,mel(A1+A3),.8,1.0,0); s.line('celli',4,mel(A1+A3),.8,.8,-12); s.line('bones',4,mel(A1+A3),.6,.5,-12)
    s.line('violins',12,mel(BB),.85,.95,0); s.line('violins',12,mel(BB),.85,.7,12); s.brass(12,BC,.65,.75); s.line('fiddle',12,mel(BB),.8,.35)
    s.whistle(20,mel(A1+A3),.15,12); s.line('fiddle',24,mel('A4:4|G4:4|E4:4|D4:4'),.4,.45)
    s.strings(20,AC3,.25,.3,('violins',))
    s.line('trumpet',28,mel(A1+A3),.75,.55); s.line('violins',28,mel(A1+A3),.9,.9,12); s.line('violins',28,mel(A1+A3),.9,.6); s.line('horns',28,mel(A1+A3),.85,.75); s.brass(28,AC3,.75,.85); s.strings(28,AC3,.7,.6,('violas','celli'))
    s.line('horns',36,mel(BB)[:13],.85,1); s.line('violins',36,mel(BB)[:13],.85,.8,12); s.brass(36,form[36:44],.75,.8); s.line('violins',40,mel('D5:2 F5:2 | E5:2 G5:2 | A5:3 G5:.5 E5:.5 | D5:3 r:1'),.9,.9); s.line('trumpet',40,mel('D5:2 F5:2 | E5:2 G5:2 | A5:3 G5:.5 E5:.5 | D5:2 r:2'),.75,.5)
    for b in(3,27):
        for j in range(8): s.timp(b,2+j*.25,45,.3+j*.07,.5)
    s.render(-15.5)
def victory():
    s=Song('victory',84,4,6,False,5,13); ch=['D','C','G','D']
    s.line('horns',0,mel('A4:1 D5:1.5 E5:.5 F#5:1 | G5:1.5 F#5:.5 E5:2 | D5:1 E5:1 F#5:1 G5:1 | A5:6'),.8,.9); s.line('violins',0,mel('A4:1 D5:1.5 E5:.5 F#5:1 | G5:1.5 F#5:.5 E5:2 | D5:1 E5:1 F#5:1 G5:1 | A5:6'),.85,.9,0); s.line('violins',2,mel('D6:1 E6:1 F#6:1 G6:1 | A6:6'),.7,.4)
    s.line('trumpet',2,mel('D5:1 E5:1 F#5:1 G5:1 | A5:6'),.7,.5); s.brass(0,ch[:3],.7,.8); s.strings(0,ch[:3],.7,.8); s.brass(3,['D'],.85,1,6); s.strings(3,['D'],.8,1,beats=6)
    for b,m in enumerate((38,36,43,38)): s.timp(b,0,m,.8,.8)
    for j in range(12): s.timp(2,1+j*.25,45,.3+j*.05,.5)
    s.hit('drum',BD+'ff_1.wav',3,0,.9,.8)
    for k in range(4): 
        for j in range(4): s.n('harp',k,j,2,near(CH[ch[k]][j%3],60+j*5),.6,.5)
    
    for b in range(4): s.groove(b,'S0/.95 L0/.9 t.5/.45 t1/.5 L1.5/.7 P2/.9 t2.5/.5 S3/.7 P3.5/.7',1.05,b==2)
    s.groove(4,'S0/.8 P2/.5 L3/.5',.9); s.whistle(4,mel('r:1.5 F#5:.5 E5:1 D5:3'),.09,12); s.render(-16)
def defeat():
    s=Song('defeat',58,4,4,False,5,17)
    s.line('fiddle',0,mel('A4:1 D5:1.5 E5:.5 F5:1 | E5:1.5 C5:.5 A4:2 | G4:1 Bb4:1.5 A4:.5 F4:1 | D4:4'),.45,.85); s.strings(0,['Dm','Am','Gm','Dm'],.3,.6,('violas','celli','bass')); s.pick('guitar',0,['Dm','Am','Gm','Dm'],[0,None,2,None,3,None,2,None],.5,.4,.8,50)
    for b in range(4): s.groove(b,'S0/.55 L0/.6 L.5/.35' if b<3 else 'S0/.5 L0/.5',.8)
    s.timp(0,0,38,.35,.6); s.timp(2,0,43,.3,.5); s.timp(3,0,38,.3,.6); s.render(-20)
for f in (sys.argv[1:] or ['title','travel','town','battle','victory','defeat']): globals()[f]()
