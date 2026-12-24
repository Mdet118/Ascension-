# Records every noble's line. MODEL=folder with kokoro-v1.0.onnx and voices-v1.0.bin (github.com/thewh1teagle/kokoro-onnx, model Kokoro-82M, Apache-2.0)
#   python3 tools/voice/record.py OUT [id ...]
# Three takes of each line, a little different in blend and pace. The take that speaks every word (checked by a speech recogniser, if ASR= is set)
# and moves the most like a living voice of that temper wins. Then: the size of the throat, warmth, a stone hall, even loudness.
import os,sys,json,re,subprocess,difflib,numpy as np,soundfile as sf,parselmouth
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import cast
from kokoro_onnx import Kokoro
M=os.environ['MODEL'];OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);K=Kokoro(M+'/kokoro-v1.0.onnx',M+'/voices-v1.0.bin');V=K.voices
A=os.environ.get('ASR');rec=None
if A:
    import sherpa_onnx;rec=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=A+'/base.en-encoder.int8.onnx',decoder=A+'/base.en-decoder.int8.onnx',tokens=A+'/base.en-tokens.txt',num_threads=2)
SR=24000;norm=lambda s:re.sub(r'[^a-z ]','',s.lower().replace('’','').replace('-',' ')).split()
def heard(x):
    if not rec:return''
    s=rec.create_stream();s.accept_waveform(SR,x.astype(np.float32));rec.decode_stream(s);return s.result.text
def match(a,b):a,b=''.join(norm(a)),''.join(norm(b));return difflib.SequenceMatcher(None,a,b,autojunk=False).ratio()
def tune(x):   # how much the pitch moves, in semitones
    f=parselmouth.Sound(x.astype(np.float64),SR).to_pitch(pitch_floor=60,pitch_ceiling=420).selected_array['frequency'];f=f[f>0]
    if len(f)<10:return 0,0
    s=12*np.log2(f/np.median(f));return float(np.std(s[np.abs(s)<14])),float(np.median(f))
LIVELY=dict(loud=3.6,quick=3.6,warm=3.2,dry=2.8,formal=2.7,soft=2.7,cold=2.4,hush=2.2)
def hall():   # a small stone hall, made from noise: early knocks and a short warm tail
    r=np.random.default_rng(7);n=int(SR*.9);t=np.arange(n)/SR;tail=r.standard_normal(n)*np.exp(-t*7.5);tail=np.convolve(tail,np.ones(5)/5,'same');tail[:int(.022*SR)]=0;h=tail/np.sqrt((tail**2).sum())*.17
    for d,g in((.011,.16),(.017,.12),(.026,.1),(.037,.07)):h[int(d*SR)]+=g
    h[0]=1;return h
H=hall()
def finish(x,c,path):
    tmp=path+'.t.wav';sf.write(tmp,x,SR);r=c['throat']
    y,_=sf.read(subprocess.run(['ffmpeg','-v','error','-y','-i',tmp]+([] if abs(r-1)<.006 else ['-af','rubberband=pitch=%.4f:formant=shifted:pitchq=quality:window=standard'%r])+[tmp+'2.wav'],check=True) and tmp+'2.wav')
    e=np.abs(y);on=np.where(np.convolve(e,np.ones(240)/240,'same')>.012)[0];y=y[max(0,on[0]-int(.05*SR)):on[-1]+int(.12*SR)];k=int(.008*SR);y[:k]*=np.linspace(0,1,k);y[-k:]*=np.linspace(1,0,k)
    wet=np.convolve(y,H);wet=np.concatenate([wet[:len(y)+int(.55*SR)]]);k=int(.3*SR);wet[-k:]*=np.linspace(1,0,k)**2;sf.write(tmp,wet*.7,SR)
    subprocess.run(['ffmpeg','-v','error','-y','-i',tmp,'-af','highpass=f=70,equalizer=f=190:t=q:w=1:g=1.8,equalizer=f=6800:t=q:w=1.4:g=-2,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=140,loudnorm=I=-18:TP=-2:LRA=11','-ar',str(SR),'-ac','1',path],check=True)
    for f in(tmp,tmp+'2.wav'):os.remove(f)
SAY={'Hrafn':'Ravn'}   # names the machine would spell out
def main():
    C=cast.cast();ids=sys.argv[2:] or list(C);log={}
    if os.path.exists(OUT+'/log.json'):log=json.load(open(OUT+'/log.json'))
    for id in ids:
        c=C[id];p=OUT+'/'+id+'.wav'
        if os.path.exists(p) and id in log and not sys.argv[2:]:continue
        best=None;line=c['line'].replace('’',"'")
        for n,(ds,sw) in enumerate(((0,0),(-.05,.12),(.05,-.12))):
            k=list(c['mix']);w=dict(c['mix'])
            if len(k)>1:w[k[0]]+=sw;w[k[1]]-=sw
            st=sum(V[a]*b for a,b in w.items());x,_=K.create(re.sub('|'.join(SAY),lambda m:SAY[m[0]],line),voice=st.astype(np.float32),speed=max(.7,c['speed']+ds),lang='en-gb',trim=False)
            t=heard(x);m=match(t,line) if rec else 1;v,f=tune(x);score=m*3-abs(v-LIVELY[c['mood']])*.35-(1 if np.abs(x).max()>=.999 else 0)
            if not best or score>best[0]:best=(score,x,m,v,f,t,n)
        finish(best[1],c,p);log[id]=dict(match=round(best[2],3),move=round(best[3],2),pitch=round(best[4]),heard=best[5],line=line,take=best[6],sec=round(sf.info(p).duration,2));json.dump(log,open(OUT+'/log.json','w'),indent=0);print(id,log[id]['match'],log[id]['move'],log[id]['pitch'],log[id]['sec'],flush=True)
main()
