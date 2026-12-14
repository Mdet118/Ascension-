from playwright.sync_api import sync_playwright
from pathlib import Path
from hosting import serve
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=390,height=664),has_touch=True,is_mobile=True)
 serve(p,lambda:Path('index.html').read_text())
 p.goto('http://localhost/')
 p.on('dialog',lambda d:d.accept())
 p.evaluate("$('titleNew').click();$('worldForm').requestSubmit()")
 for i in range(3):
    print(p.evaluate("""()=>{
      s=fresh('Ridge',30,100);draw();setLayout(true);
      for(let i=0;i<4;i++)expandCapital();
      for(let i=90;i<120;i++)Object.assign(s.tiles[i],{building:'House',remaining:3});
      draw();
      const map=$('map'),mini=$('minimap'),nodes=new Set(map.children),m=new Set(mini.children);
      const start=performance.now();
      for(let i=0;i<20;i++){step();void map.offsetHeight}
      return [performance.now()-start,[...map.children].filter(n=>nodes.has(n)).length,
         [...mini.children].filter(n=>m.has(n)).length,s.pop,s.tiles.length,constructionSites().length]
    }"""))
