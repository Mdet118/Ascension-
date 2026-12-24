# Who sounds like what. Every noble gets a voice of his own: a blend of the free Kokoro voices (Apache-2.0), chosen by sex, age, realm and
# by how the lore says he speaks. Kin never share a first voice. No real person's voice is copied.
import json,re,subprocess,os
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'))
LORDS=json.loads(subprocess.check_output(['node','-e',"const L=require('./game/lore.js'),C=require('./game/lord-cues.js');console.log(JSON.stringify(L.lords.map(l=>({id:l.id,age:l.age,clan:l.clan,empire:L.clans.find(c=>c.id===l.clan).empire,voice:l.voice,line:C.cue(l).line,p:l.personality}))))"],cwd=R))
WOMEN=set('bryn pell aveline celia maud elinor sigrun edda margery isolde asta ingrid hilda ulla ragna brenna saga freydis solveig torunn aud ylva rhonwen gwenllian seren ffion elin nia dilys mererid branwen angharad tangwen wenna tamsin elsbeth linnet merrin corrie hester bryony sorrel agnes magda ottilie ilse greta wynn dagny kara sela livia petra hilde mira sabine leyla yasmin zahra nadia samira amira huda sora layla noor maelis wren brina yarrow vipera sloane orla gilly rosalind beatrix joan mara ottoline nell wyn agatha iris molly annie'.split())
woman=lambda l:any(w in WOMEN for w in l['id'].split('-')) and l['id'] not in('aldous-wren',)
F=dict(cold=['bf_isabella','bf_emma','af_kore','bf_alice'],formal=['bf_emma','bf_isabella','af_sarah','bf_alice'],warm=['af_heart','bf_emma','af_aoede','bf_lily'],loud=['af_bella','bf_isabella','af_kore','af_heart'],quick=['af_bella','bf_lily','af_heart','af_sky'],dry=['bf_emma','af_kore','bf_alice','af_sarah'],soft=['af_heart','bf_lily','af_aoede','bf_emma'],hush=['af_nicole','bf_lily'])
M=dict(cold=['bm_lewis','am_onyx','bm_george','am_michael'],formal=['bm_george','bm_daniel','bm_lewis','bm_fable'],warm=['bm_fable','am_michael','bm_george','am_fenrir'],loud=['am_fenrir','bm_fable','am_puck','am_michael'],quick=['am_puck','bm_fable','am_echo','am_fenrir'],dry=['bm_daniel','am_michael','bm_lewis','bm_fable'],soft=['bm_george','am_michael','bm_fable','bm_daniel'],hush=['bm_lewis','am_onyx'])
TINT=dict(kharaz=(('hf_alpha','hf_beta'),('hm_omega','hm_psi')))
def mood(v):
    v=v.lower()
    for k,r in(('hush','whisper|hushed|dreamy|odd, speaks'),('loud','loud|roaring|rowdy|boast|bellow|rough|crude|gruff|swagger|harsh|fierce|hearty|stubborn'),('cold','cold|menac|threat|grim|sneer|hard|clipped|few words|short|flat|low'),('quick','quick|fast|eager|hot|cocky|cheeky|cheerful|bright|brash|breathless|witty|charming|teasing|pushy|fervent'),('dry','dry|exact|precise|sharp|sly|mock|cynical|haggl|bargain|blunt|crisp|brisk|shrewd|plain'),('formal','formal|measured|solemn|council|courtly|stately|grand|cool|polished|silken|smooth|courte'),('soft','soft|quiet|gentle|calm|kind|mild|patient|tired|slow'),('warm','warm|genial|honey|earnest|kind|chatty|motherly')):
        if re.search(r,v):return k
    return'warm'
def speed(l,m):
    v=l['voice'].lower();s=dict(hush=.86,loud=1.0,cold=.9,quick=1.08,dry=.96,formal=.9,soft=.88,warm=.95)[m]
    if re.search('slow|unhurried|solemn|ramb|deliberate|sparing',v):s-=.07
    if re.search('quick|fast|breathless|brisk|hot',v):s+=.05
    if l['id'] in('isolde-lisle','pell-fenn','jalal-saffar'):s-=.13   # too fast to follow
    return round(max(.76,min(1.15,s-(max(0,l['age']-50)*.0035))),3)
def cast():
    used={};out={}
    for n,l in enumerate(LORDS):
        f=woman(l);m=mood(l['voice']);pool=(F if f else M)[m];taken=used.setdefault(l['clan'],[]);seed=sum(ord(c)*(i+3) for i,c in enumerate(l['id']))
        order=pool[seed%len(pool):]+pool[:seed%len(pool)];a=next((v for v in order if v not in taken),None) or next(v for v in sum((F if f else M).values(),[]) if v not in taken);taken.append(a)
        rest=[v for v in sum((F if f else M).values(),[]) if v!=a and v!='af_nicole'];b=rest[(seed//7)%len(rest)];mix={a:.62,b:.38} if m!='hush' else {a:.6,b:.4}
        if l['empire'] in TINT:
            t=TINT[l['empire']][0 if f else 1][seed%2];mix={k:w*.78 for k,w in mix.items()};mix[t]=.22
        if l['age']>=62 and not f:mix={k:w*.75 for k,w in mix.items()};mix['am_santa']=mix.get('am_santa',0)+.25
        # age and build: the size of the throat, a little lower for the old and the hard, a little higher for the young
        throat=1+(-.035 if l['age']>=60 else -.02 if l['age']>=48 and not f else .02 if l['age']<=24 else 0)+(-.02 if m in('cold','loud') and not f else 0)+((seed%5)-2)*.008
        if l['age']<=16:mix={'am_puck':.45,'af_sky':.55};throat=1.03
        out[l['id']]=dict(l,female=f,mood=m,mix={k:round(w,3) for k,w in mix.items()},speed=speed(l,m),throat=round(throat,3))
    return out
if __name__=='__main__':
    c=cast();print(len(c),sum(x['female'] for x in c.values()),'women')
    from collections import Counter;print(Counter(x['mood'] for x in c.values()),Counter(max(x['mix'],key=x['mix'].get) for x in c.values()))
    print('distinct blends',len({json.dumps([x['mix'],x['speed'],x['throat']]) for x in c.values()}))
