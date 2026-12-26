# The storyteller of the opening film (game/opening.js): MODEL=folder python3 tools/voice/film.py OUT -> game/audio/voice-film.mp3 and the times in game/film-lines.js
# Kokoro-82M (Apache-2.0), a blend of two of its own voices, low and slow, in the same stone hall as the nobles (record.py). No real person is imitated.
import os,sys,json,subprocess,numpy as np,soundfile as sf
OUT=sys.argv[1];sys.argv=[sys.argv[0],OUT,'-'];src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'record.py')).read().rsplit('main()',1)[0]
exec(compile(src,'record.py','exec'))
LINES=[('one',"There was a time when one crown held this land together, from sea to sea."),
('broke',"Then the mountain burned, the sky went dark, and winter stayed for three years. The crown broke."),
('war',"Now eight kingdoms fight over the pieces. And nobody is winning."),
('aldmere',"This is Aldmere. Its king died without an heir, and the great houses fight over an empty throne."),
('vellmark',"This is Vellmark. Its High Jarl marched south with three thousand warriors. None came home."),
('highcairn',"This is Highcairn. The circle of stones is broken, and every hill stands alone."),
('thornwood',"This is the Thornwood. The old pact is broken, and no clan of the forest trusts another."),
('emberfell',"This is Emberfell. The mountain buried its city, and its whole council, in a single night."),
('kharaz',"This is Kharaz. The Sultan was poisoned at his own table, and every house suspects another."),
('fenmoor',"This is Fenmoor. The Mire Mother walked into the mist, and she never came back."),
('saltreach',"This is Saltreach. The debts were never paid, and its houses rob each other now."),
('you',"But one clan still has somebody worth following. You."),
('g1',"First, win the trust of your clan."),('g2',"Then, win the crown of your kingdom."),('g3',"And at last, bring all eight kingdoms back under one crown."),
('go',"Your reign begins today.")]
if __name__=='__main__':
    st=(V['bm_george']*.72+V['bm_lewis']*.28).astype(np.float32);gap=np.zeros(int(SR*.35));x=[gap];n=len(gap);out={}
    for id,line in LINES:
        best=None
        for sp in(.84,.88,.8):
            y,_=K.create(line,voice=st,speed=sp,lang='en-gb',trim=False);t=heard(y);m=match(t,line) if rec else 1;v,f=tune(y);s=m*3-abs(v-3)*.3
            if not best or s>best[0]:best=(s,y,m,t)
        p=OUT+'/film-'+id+'.wav';finish(best[1],dict(throat=.95),p);y,_=sf.read(p);out[id]=[round(n/SR,2),round(len(y)/SR,2)];x+=[y,gap];n+=len(y)+len(gap);print(id,round(best[2],2),out[id],best[3],flush=True)
    sf.write(OUT+'/film.wav',np.concatenate(x),SR);R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../game/');subprocess.run(['ffmpeg','-v','error','-y','-i',OUT+'/film.wav','-map_metadata','-1','-b:a','48k','-ac','1',R+'audio/voice-film.mp3'],check=True)
    open(R+'film-lines.js','w').write("// Made by tools/voice/film.py: what the storyteller of the opening film says, where it begins in game/audio/voice-film.mp3, and how long it lasts\nwindow.FilmLines="+json.dumps({i:[t]+out[i] for i,t in LINES},ensure_ascii=False,separators=(',',':')).replace('],','],\n')+';\n')
