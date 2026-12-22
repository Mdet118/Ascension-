// Quest lines on the screen: a strip that always shows the next lesson (map and town), and a list of every line with progress and a Go button.
(function(){
'use strict';
const G=window.slice,Q=window.QuestLines;if(!G||!Q||window.__noStory)return;const{S,K}=G,E=G.Economy,panel=G.panel;
const x=()=>({S,K,E,flags:{entered:K.entered}}),IC=window.CityPlan.IC,pay=q=>Object.keys(q.pay).map(r=>'+'+q.pay[r]+' '+IC[r]).join(' ');
const css=document.createElement('style');css.textContent=`#quest{position:fixed;z-index:7;left:8px;display:none;max-width:min(330px,calc(100vw - 178px));border:2px solid #7fa05a;border-radius:12px;background:rgba(24,30,16,.94);color:#eef1dc;box-shadow:0 3px 10px rgba(0,0,0,.4);min-height:44px;padding:6px 12px;font:14px/1.3 system-ui;text-align:left}
#quest.town{max-width:min(420px,calc(100vw - 16px))}#quest b{color:#cfe8a0}#quest small{color:#c2caa8;font-size:12.5px}
#questpanel .ql{border:1px solid #6b5530;border-radius:12px;padding:8px 10px;margin:8px 0;background:rgba(0,0,0,.2)}#questpanel .bar{height:6px;border-radius:3px;background:#2a2113;margin:6px 0}#questpanel .bar i{display:block;height:6px;border-radius:3px;background:#9ac46a}#questpanel small{color:#cbbd98}`;document.head.append(css);
const strip=document.createElement('button');strip.id='quest';document.body.append(strip);
const front=()=>Q.LINES.find(l=>l.id===(K.quests&&K.quests.follow)&&Q.current(K,l))||(!Q.state(K).off.learn&&Q.current(K,Q.line('learn'))?Q.line('learn'):null);
let last='';
function paint(){const l=front(),q=l&&Q.current(K,l),busy=G.battle||G.atlas||G.offer||G.contact||G.place||(G.inside&&(G.inside.intro||panel.style.display==='block'||+document.getElementById('info').style.opacity!==0))||document.getElementById('letter');strip.style.display=q&&!busy?'block':'none';if(!q||busy)return;
  const goal=document.getElementById('goal'),town=!!G.inside,top=document.getElementById('top').getBoundingClientRect().bottom;strip.className=town?'town':'';strip.style.top=town?'auto':(goal&&goal.style.display==='block'?goal.getBoundingClientRect().bottom+6:top+8)+'px';strip.style.bottom=town?'calc(64px + env(safe-area-inset-bottom))':'auto';
  const n=Q.progress(q,x()),t=l.icon+' <b>'+q.title+'</b><br><small>'+(q.need>1?n+' of '+q.need+' \u00b7 ':'')+(town?q.how:'<u>Show me</u>')+'</small>';if(t!==last){strip.innerHTML=t;last=t}
  const ts=document.getElementById('toasts');if(ts&&!town)ts.style.top=(strip.getBoundingClientRect().bottom+8)+'px'}
const tile=n=>{const c=G.cityOf(S.places[0]);return c?c.tiles.findIndex(t=>t.building===n&&!(t.remaining>0)):-1},home=()=>{if(!G.inside||G.inside.pl!==S.places[0]){if(G.inside)G.leavePlace();G.enterPlace(S.places[0])}G.skipIntro();G.ctSync()};
const open=(n,keep)=>{home();const i=tile(n);if(i>=0){G.showInView(i);G.showTile(i)}else build(n)};
function build(n){home();if(window.Builder)return Builder.open(n);const c=G.cityOf(S.places[0]),b=window.CityPlan.best(c,n),v=b&&G.kcmds.can({type:'build',name:n,city:c.id,tile:b.i});if(v&&v.ok)G.startPlace(n);else{G.cityTab('build');G.toast(n+': '+(v?v.reason:'no free ground'),'\u{1F528}')}}
function go(q){panel.style.display='none';const g=q.go;if(g.startsWith('build:'))return build(g.slice(6));if(g==='home')return home();if(g==='hall')return open('Hall');if(g==='barracks')return open('Barracks');if(g==='tavern')return open('Tavern');if(g==='keep'){home();G.cityTab('army');return}
  if(g==='family'){home();return G.familyPanel()}if(g==='citizens'){home();return G.cityTab('citizens')}if(g==='realms')return G.realmPanel();if(G.inside)G.leavePlace();G.ctSync();const a=G.myArmies()[0];if(a){S.selected=a.id;G.centerOn(a)}G.toast(q.how||q.title,'\u{1F9ED}')}
function show(){const st=panel.querySelector('#questpanel')?panel.scrollTop:0;panel.innerHTML='';panel.style.display='block';const root=document.createElement('div');root.id='questpanel';panel.append(root);const close=G.btn('\u2715',null,()=>{panel.style.display='none';paint()});close.style.float='right';close.setAttribute('aria-label','Close');root.append(close);
  const h=document.createElement('div');h.innerHTML='<b style="font-size:17px">Quests</b>';h.style.cssText='min-height:44px;display:flex;align-items:center';root.append(h);
  const box=(icon,name,sub,body,pct,btns)=>{const d=document.createElement('div');d.className='ql';d.innerHTML='<b>'+icon+' '+name+'</b> <small>'+sub+'</small>'+(pct==null?'':'<div class="bar"><i style="width:'+pct+'%"></i></div>')+'<div>'+body+'</div>';for(const[t,f]of btns)d.append(G.btn(t,null,f));root.append(d)};
  const gl=document.getElementById('goalgo');if(gl&&K.story)box('\u{1F451}','Main story','your lord\u2019s road to the throne','<b>'+(gl.querySelector('b')?gl.querySelector('b').textContent:'')+'</b>',null,[['Show me',()=>{panel.style.display='none';if(G.inside)G.leavePlace();G.ctSync();gl.click()}]]);
  const my=window.RealmLife&&RealmLife.mystery();if(my)box('\u{1F50E}','Mystery: '+my.title,my.done+' of '+my.all+' solved',my.text,null,my.place?[['Show me',()=>{panel.style.display='none';if(G.inside)G.leavePlace();G.ctSync();G.locate(my.place)}]]:[]);
  for(const l of Q.LINES){const q=Q.current(K,l),n=Q.state(K).at[l.id]||0,fl=front()===l;if(!q){box(l.icon,l.name,'all '+l.quests.length+' done','\u2714 Finished',100,[]);continue}const p=Q.progress(q,x());
    box(l.icon,l.name,n+' of '+l.quests.length,'<b>'+q.title+'</b>'+(q.need>1?' \u00b7 '+p+' of '+q.need:'')+(q.how?'<br><small>'+q.how+'</small>':'')+'<br><small>Reward: '+pay(q)+'</small>',Math.round(100*(n+p/q.need)/l.quests.length),[['Show me',()=>go(q)],[fl?'On screen \u2714':'Keep on screen',()=>{Q.state(K).follow=l.id;last='';show()}]])}
  panel.scrollTop=st;paint()}
strip.onclick=()=>{const l=front(),q=l&&Q.current(K,l);if(!q)return;if(G.inside)show();else go(q)};
let hold=0;function tick(){if(G.battle||G.offer||G.contact||document.getElementById('letter')){paint();return}if(hold>0)hold--;else{const l=Q.ready(K,x())[0];if(l){const q=Q.claim(K,l);hold=2;G.toast(q.title+': done. '+pay(q),l.icon);if(!Q.current(K,l))G.toast('Quest line finished: '+l.name,'\u{1F3C6}');last=''}}paint()}
// the way in when nothing is on screen: a button in the top menu row
const b=document.createElement('button');b.id='qbtn';b.textContent='\u2756';b.title='Quests';b.setAttribute('aria-label','Quests');b.style.cssText='position:relative;flex:none;min-width:44px;min-height:40px;padding:2px 8px;border-radius:10px;border:2px solid #7fa05a;background:#2f3d1e;color:#fff;font-size:18px';b.onclick=()=>{if(panel.style.display==='block'&&panel.querySelector('#questpanel'))panel.style.display='none';else show()};const tb=document.getElementById('topbtns');if(tb)tb.prepend(b);
window.QuestUI={show,go,front,paint};paint();setInterval(tick,1000);
})();
