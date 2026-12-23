import sys;sys.path.insert(0,'/home/claude/fab');import os;os.chdir('/home/claude/fab');g=open('go.py').read();exec(g[:g.index("H_=get('hero')")])
HAZE=dict(vellmark=(.62,.72,.92),highcairn=(.74,.80,.90),thornwood=(.72,.80,.50),emberfell=(.72,.30,.20),kharaz=(.98,.76,.52),saltreach=(.80,.82,.84),fenmoor=(.62,.58,.66),aldmere=(.95,.74,.55))
for r in sys.argv[1:]:
    d=ld('../realms/'+r+'.exr') if 'ld' in globals() else None;e=read('../realms/'+r+'.exr');d['c0']=e[[k for k in e if 'Combined' in k][0]][...,:3]
    src=g[g.index('def finish'):g.index('def pencil2')].replace('[.95,.74,.55]',str(list(HAZE[r])));exec(src);save(f'../realms/{r}.png',finish(d))
