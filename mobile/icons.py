# The icons and first pictures of both apps, from game/app: python3 icons.py (needs Pillow)
from PIL import Image,ImageDraw
import glob,os
os.chdir(os.path.dirname(os.path.abspath(__file__)));sq=Image.open('../game/app/icon-512.png').convert('RGB');ro=Image.open('../game/app/icon-round.png').convert('RGB');R='android/app/src/main/res/'
def big(i,n):return i.resize((n,n),Image.LANCZOS)
def cut(i,n,r):
    k=4;m=Image.new('L',(n*k,n*k),0);ImageDraw.Draw(m).rounded_rectangle((0,0,n*k-1,n*k-1),r*n*k,fill=255);o=big(i,n).convert('RGBA');o.putalpha(m.resize((n,n),Image.LANCZOS));return o
big(sq,1024).save('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')
for d,n in[('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    cut(sq,n,.2).save(R+f'mipmap-{d}/ic_launcher.png');cut(ro,n,.5).save(R+f'mipmap-{d}/ic_launcher_round.png');big(ro,n*108//48).save(R+f'mipmap-{d}/ic_launcher_foreground.png')
def splash(w,h):
    s=Image.new('RGB',(w,h),'#0b0f1d');n=int(min(w,h)*.3);i=cut(sq,n,.22);s.paste(i,((w-n)//2,(h-n)//2),i);return s
for f in glob.glob(R+'drawable*/splash.png'):splash(*Image.open(f).size).save(f)
s=splash(2732,2732)
for f in glob.glob('ios/App/App/Assets.xcassets/Splash.imageset/*.png'):s.save(f)
