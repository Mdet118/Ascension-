# The storyteller of the opening film (game/opening.js): python3 tools/voice/film.py RECORDING -> game/audio/voice-teller.mp3 and game/film-lines.js
# RECORDING is the owner's own file, made with ElevenLabs on 2026-12-26 from the script below (their terms: free accounts may not use it commercially, see HANDOFF).
# The times are where each phrase begins and ends in that recording: a new recording needs new times.
import sys,json,subprocess,os
P=[('one',[("Come closer, and sit by the fire.",0,2.13),("Long ago, a single crown held this whole land together,",3.0,6.63),("from sea to sea.",7.03,8.23)]),
('broke',[("Then the mountain burned.",8.89,10.31),("The sky went dark,",10.85,11.98),("and the winter stayed for three long years.",12.34,14.85),("And that, my friend, is when the crown broke.",15.44,18.07)]),
('war',[("Now eight kingdoms fight over the pieces.",18.63,20.94),("I am an old man, and I have never seen one of them win.",21.63,24.77)]),
('aldmere',[("This is Aldmere.",25.56,26.84),("The old king died without an heir, and the great houses have been fighting over his empty chair ever since.",27.45,33.2)]),
('vellmark',[("This is Vellmark.",34.0,35.28),("The High Jarl marched south with three thousand warriors, and not one of them came home.",35.83,40.76)]),
('highcairn',[("This is Highcairn.",41.4,42.68),("The circle of stones is broken, and now every hill stands alone.",43.19,47.04)]),
('thornwood',[("This is the Thornwood.",47.69,49.04),("The old pact is broken, and no clan of the forest trusts another.",49.53,53.29)]),
('emberfell',[("This is Emberfell.",53.88,55.17),("The mountain buried the city, and the whole council with it, in a single night.",55.67,59.92)]),
('kharaz',[("This is Kharaz.",60.51,61.69),("The Sultan was poisoned at his own table, and every house still suspects the other.",62.2,66.93)]),
('fenmoor',[("This is Fenmoor.",67.48,68.63),("The Mire Mother walked into the mist one morning, and she never came back.",69.16,72.88)]),
('saltreach',[("This is Saltreach.",73.44,74.74),("The debts were never paid, so now the houses rob each other.",75.2,78.52)]),
('you',[("But there is still one clan that I would follow, old as I am.",79.12,82.42),("And that clan is yours.",82.95,84.54)]),
('g1',[("So, first of all, win the trust of your own people.",85.03,88.48)]),('g2',[("Then go and win the crown of your kingdom.",88.91,91.14)]),
('g3',[("And when you are ready, bring all eight kingdoms home again, under one crown.",91.59,96.15)]),('go',[("Go on, now. Your reign begins today.",96.7,99.17)])]
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../game/')
# gentle: a little warmth, a small stone room, an even loudness; no change of pitch or speed
subprocess.run(['ffmpeg','-v','error','-y','-i',sys.argv[1],'-map_metadata','-1','-af','highpass=f=60,equalizer=f=170:t=q:w=1:g=1.5,aecho=0.9:0.5:23|41|67:0.10|0.07|0.045,loudnorm=I=-17:TP=-2:LRA=9','-ar','44100','-ac','1','-b:a','64k',R+'audio/voice-teller.mp3'],check=True)
with open(R+'film-lines.js','w') as f:f.write('// Made by tools/voice/film.py: what the storyteller of the opening film says, phrase by phrase: [words, begins, ends] in game/audio/voice-teller.mp3\nwindow.FilmLines={\n'+',\n'.join(json.dumps(i)+':'+json.dumps(p) for i,p in P)+'};\n')
