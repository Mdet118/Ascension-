# The pictures of the store, taken from the models of the game: CHROMIUM=... python3 looks.py [id ...]. Needs playwright and Pillow. Writes game/look/looks/<id>.webp
import sys,os,re
from sheet import session,root
src=open(root+'/game/purse.js').read();ids=re.findall(r"L\('((?:skin|wings|aura|castle|slay|fire|cape|roof)-[a-z]+)'",src);sets=re.findall(r"id:'([a-z]+)',big:1",src)
out=root+'/game/look/looks/';os.makedirs(out,exist_ok=True);want=sys.argv[1:]
def go(pic):
    for i,w,h in [(i,512,512) for i in ids]+[('set-'+s,1280,760) for s in sets]+[('crowns-%d'%n,440,440) for n in range(1,6)]:
        if want and i not in want:continue
        im=pic(i,w,h);im=im.resize((w//2,h//2),1);im.save(out+i+'.webp',quality=84,method=6)
session(go);print(len(os.listdir(out)),'pictures,',sum(os.path.getsize(out+f) for f in os.listdir(out))//1024,'KB')
