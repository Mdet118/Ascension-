"""Turns the game's dark brown and gold panels into storybook parchment. Works on the source: only CSS written inside the
files (color:, background:, border...), never canvas or 3D colours. Safe to run again after a merge: parchment colours stay as they are."""
import re,glob,sys,colorsys
ROOT=sys.argv[1] if len(sys.argv)>1 else '.'
SKIP=re.compile(r'(lore|rival-lore|town3d|storymap|world3d|ground|-sprites|city-art|/style|look/|art-|portraits|banners|heraldry|gl3)')
INK,MUTED,HEAD,RED,GREEN='#4a3222','#7a6146','#8a3b16','#b02e1c','#3f7a24'
PAGE,RAISED,EDGE,THIN='#fbf0d4','#f6e2b3','#8a6a48','#cdb283'
KEEP={c.lower() for c in(INK,MUTED,HEAD,RED,GREEN,PAGE,RAISED,EDGE,THIN,'#fffaf0','#b5412c','#5f8f3c','#fdf6e3')}
def rgb(c):
    c=c.lower()
    if c.startswith('#'):
        h=c[1:];h=''.join(x*2 for x in h) if len(h)==3 else h[:6];return tuple(int(h[i:i+2],16) for i in(0,2,4)),1
    v=[float(x) for x in re.findall(r'[\d.]+',c)];return tuple(int(x) for x in v[:3]),(v[3] if len(v)>3 else 1)
def hsl(c): (r,g,b),a=rgb(c);h,l,s=colorsys.rgb_to_hls(r/255,g/255,b/255);return h*360,s,l,a
def text(c):
    if c.lower() in KEEP:return c
    h,s,l,a=hsl(c)
    if l<.32:return c
    if s<.12:return INK
    if h<25 or h>335:return RED if s>.45 else INK
    if 70<=h<=170:return GREEN
    if 230<=h<=300:return '#6a3a9a'
    if 170<h<230:return '#2458a8'
    if s>.9 and l<.90 and l>.55:return HEAD       # gold headings
    return MUTED if l<.72 else INK
def back(c):
    if c.lower() in KEEP:return c
    (r,g,b),a=rgb(c);h,s,l,_=hsl(c)
    if (r,g,b)==(0,0,0) :return 'rgba(138,106,72,%s)'%(round(min(.24,a*.6),2)) if a<.6 else c
    if (r,g,b)==(201,162,74) and a<.5:return 'rgba(201,162,74,.26)'
    if s>.42 and (h<17 or h>345) and l<.5:return '#b5412c'
    if 75<=h<=165 and s>.2 and l>.2:return '#5f8f3c'
    if 165<h<260 and s>.1 and l>.2:return c
    if l>.45:return c
    q=RAISED if l>.155 and a==1 else PAGE
    if a<1:return 'rgba(251,240,212,%s)'%max(.93,a)
    return q
COLOR=r'#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)'
def block(m):
    s=m.group(0);bg=re.search(r'background(?:-color)?:([^;"\'`}]*)',s);nb=None
    if bg:
        new=re.sub(COLOR,lambda k:back(k.group(0)),bg.group(1));nb=re.findall(COLOR,new);s=s.replace(bg.group(0),bg.group(0)[:-len(bg.group(1))]+new if bg.group(1) else bg.group(0),1)
    if bg and 'inset:0' in s.replace(' ','') and nb and rgb(nb[0])[1]<1: s=s.replace(nb[0],'rgba(58,36,20,.55)',1)
    dark=bool(nb) and hsl(nb[0])[2]<.5 and hsl(nb[0])[3]>.5
    s=re.sub(r'(?<![-\w])color:\s*('+COLOR+')',lambda k:'color:'+('#fffaf0' if dark and hsl(k.group(1))[2]>.5 else text(k.group(1))),s)
    def edge(k):
        c=k.group(3);h,q,l,a=hsl(c)
        if c.lower() in KEEP or a<.5 or 165<h<300 or h<17 or 75<=h<=165:return k.group(0)
        return k.group(1)+k.group(2)+(THIN if l<.32 or c.lower() in('#6b5530','#5a4526') else EDGE)
    s=re.sub(r'(border(?:-\w+)*:\s*|outline:\s*)([\d.]+px (?:solid|dashed|dotted|double) )('+COLOR+')',edge,s)
    return re.sub(r'(border-color:\s*)()('+COLOR+')',edge,s)
# colours chosen by a condition, which the CSS pattern above cannot see
PAIRS=[("'#ffd978':'#6b5530'","'#c97b2e':'#cdb283'"),("'#5b3b1a':'#2a2013'","'#f3cf86':'#fbf0d4'"),("'#5b3b1a':'transparent'","'#f3cf86':'transparent'"),("'inset 0 0 0 2px #c9a24a'","'inset 0 0 0 2px #8a6a48'"),("'#5b3b1a':'#3a3226'","'#f6e2b3':'#eadcb8'"),("(ok?'#fff':'#998')","(ok?'#4a3222':'#a08a68')"),("color='#ddd0ab'","color='#4a3222'"),("color='#a99a74'","color='#7a6146'")]
def css(t):
    for a,b in PAIRS:t=t.replace(a,b)
    return css1(t)
def css1(t): return re.sub(r'[^{}"\'`]*\b(?:color|background|border|outline)[^{}"\'`]*',block,t)
if __name__=='__main__':
    n=0
    for f in sorted(glob.glob(ROOT+'/game/*.js')+glob.glob(ROOT+'/game/index.html')):
        if SKIP.search(f[len(ROOT):]):continue
        a=open(f,encoding='utf8').read();b=css(a)
        if a!=b:open(f,'w',encoding='utf8').write(b);n+=1;print(f)
    print(n,'files')
