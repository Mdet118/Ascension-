# python3 tools/voice/pack.py RECORDINGS : one mp3 for each clan in game/audio, and game/lord-voices.js that knows where each noble speaks in it
import os,sys,json,subprocess,numpy as np,soundfile as sf
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import cast
C=cast.cast();S=sys.argv[1];G=cast.R+'/game/';SR=24000;gap=np.zeros(int(SR*.3));out={};size=0
for clan in dict.fromkeys(c['clan'] for c in C.values()):
    x=[gap];n=len(gap)
    for id,c in C.items():
        if c['clan']!=clan:continue
        y,r=sf.read(S+'/'+id+'.wav');assert r==SR;out[id]=[round(n/SR,2),round(len(y)/SR+.06,2)];x+=[y,gap];n+=len(y)+len(gap)
    sf.write('/tmp/pack.wav',np.concatenate(x),SR);p=G+'audio/voice-'+clan+'.mp3';subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/pack.wav','-map_metadata','-1','-b:a','48k','-ac','1',p],check=True);size+=os.path.getsize(p)
open(G+'lord-voices.js','w').write("// Made by tools/voice/pack.py: where each noble's line begins in the recording of his clan (game/audio/voice-<clan>.mp3), and how long it lasts, in seconds\nwindow.LordVoices="+json.dumps(out,separators=(',',':')).replace('],','],\n')+';\n')
print(len(out),'nobles',size//1024,'KB')
