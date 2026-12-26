// Tells you when a newer version of the game is on the site, and shows once what an update brought. A phone can keep a page open for days, so the page asks by itself.
(function(){
'use strict';
const G=window.slice,mine=(window.__rel||'').replace('?r=','');if(!G)return;const{S,K}=G,GAP=location.search.includes('fresh=test')?1500:300000;let bar=null,last=0,asking=false;
const read=t=>(t.match(/\?r=([0-9a-z]+)/)||[])[1]||null;
async function ask(){if(window.InApp||asking||bar||document.hidden||!mine)return;asking=true;last=Date.now();try{const r=await fetch('index.html?fresh='+Date.now(),{cache:'no-store'});if(r.ok){const v=read(await r.text());if(v&&v!==mine)show()}}catch{}asking=false}
function show(){if(bar)return;bar=document.createElement('div');bar.id='fresh';bar.setAttribute('role','status');bar.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom));z-index:30;width:min(94vw,430px);box-sizing:border-box;display:flex;gap:10px;align-items:center;background:var(--page,#fbf0d4);border:3px solid #c98a1e;border-radius:16px;padding:10px 12px;color:#4a3222;font:600 15px/1.3 AscIcons,system-ui;box-shadow:0 6px 20px rgba(0,0,0,.45)';
  const t=document.createElement('span');t.style.flex='1';t.textContent='\u2728 A new version of the game is ready.';const b=(n,f,go)=>{const x=document.createElement('button');x.type='button';x.textContent=n;x.style.cssText='min-height:46px;padding:6px 14px;border-radius:12px;border:2px solid '+(go?'#7c2c0d;background:#b2461c;color:#fff':'#8a6a48;background:#f6e2b3;color:#4a3222')+';font:700 16px AscIcons,system-ui';x.onclick=f;return x};
  bar.append(t,b('Update',update,true),b('Later',()=>{bar.remove();bar=null;last=Date.now()+3e6}));document.body.append(bar)}
// your game is saved first; in a battle it waits, because a battle is not saved
async function update(){if(G.battle||G.offer||G.contact){G.toast('First finish this battle','\u2728');return}G.saveGame('update');try{const r=await navigator.serviceWorker?.getRegistration();if(r)await r.update()}catch{}location.reload()}
setInterval(()=>{if(Date.now()-last>GAP)ask()},GAP<9999?500:20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>20000)ask()});addEventListener('pageshow',e=>{if(e.persisted)ask()});setTimeout(ask,4000);
// ---- once for each update: what is new, with a button that leads to it
const quiet=()=>!G.battle&&!G.offer&&!G.contact&&!G.atlas&&!G.place&&!G.inside&&G.panel.style.display!=='block'&&!document.getElementById('letter')&&!document.getElementById('away')&&!document.getElementById('fb')&&!(window.TownScreens&&TownScreens.on)&&!(window.WildsUI&&WildsUI.on);
async function news(){const W=window.WhatsNew;if(!W||!quiet()||!window.StoryUI||!StoryUI.card||(navigator.webdriver&&!location.search.includes('fresh=test')))return;const n=W.unseen(K);if(!n||(K.newsTold||0)>=W.latest)return;K.newsTold=W.latest;const told=K.newsSeen,L=W.NEWS.filter(e=>e.n>told),e=L.find(e=>e.go)||L[0],rest=L.filter(x=>x!==e).map(x=>x.title),go=e.go==='wild'&&window.WildsUI;
  const r=await StoryUI.card({title:'New: '+e.title,text:rest.length?['Also new: '+rest.join(', ')+'. Read it under Reports, What\u2019s new.']:[],list:e.lines,buttons:[{id:1,label:go?'Try it now':'Show me'},{id:0,label:'Later',quiet:true}]});if(r===1){if(go)WildsUI.menu();else G.reportsPanel()}}
setTimeout(()=>setInterval(news,2500),2500);
window.Fresh={ask,show,update,news,read,get bar(){return bar}};
})();
