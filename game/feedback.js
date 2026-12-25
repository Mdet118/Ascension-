// "Tell us what you think": three short questions and a few facts about the game so far, sent to the owner's page (support.js), or without internet through the phone's own share sheet.
// Nothing leaves the device by itself: the whole text stands on the screen before it goes. After twenty minutes of play it asks once.
(function(){
'use strict';
const G=window.slice;if(!G)return;const KEY='ascension-feedback',{S,K}=G;
let d={};try{d=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
d.play=d.play||0;d.fps=d.fps||{};
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(d))}catch{}};
// how smooth it runs, by scene: pictures and seconds. Pauses longer than half a second (another app, a phone put down) do not count
const scene=()=>document.querySelector('iframe[title="Ascension battle"]')?'battle':G.place?'town':'map';
let last=0,now='map',n=0;
requestAnimationFrame(function f(t){const dt=(t-last)/1000;last=t;if(dt>0&&dt<.5&&!document.hidden){const o=d.fps[now]=d.fps[now]||[0,0];o[0]++;o[1]+=dt;d.play+=dt;}if(++n%60===0)now=scene();requestAnimationFrame(f)});
setInterval(()=>{keep();if(d.play>1200&&!d.asked&&!document.getElementById('letter')&&!G.battle&&scene()!=='battle'&&(G.panel.style.display!=='block')){d.asked=1;keep();open(true)}},15000);
addEventListener('pagehide',keep);
const speed=()=>['map','town','battle'].filter(k=>d.fps[k]?.[1]>5).map(k=>k+' '+Math.round(d.fps[k][0]/d.fps[k][1])).join(', ')||'not measured yet';
function facts(){const y=G.you?.(),q=K.quests?.at?.learn||0,mine=S.places.filter(p=>p.owner==='you').length,ua=navigator.userAgent,phone=/iPhone OS ([\d_]+)/.exec(ua)?'iPhone, iOS '+RegExp.$1.replace(/_/g,'.'):/Android ([\d.]+)/.exec(ua)?'Android '+RegExp.$1:/iPad/.test(ua)?'iPad':'computer';
 return['Lord: '+(y?y.name:'unknown'),'Played: '+Math.round(d.play/60)+' min','Places held: '+mine,'Lessons done: '+q,'Pictures a second: '+speed(),'Device: '+phone+', '+innerWidth+' x '+innerHeight,'Version: '+(window.__rel||'').replace('?r=','')]}
const ASK=[['goal','What were you trying to do in the game?'],['odd','What was confusing or annoying?'],['next','Do you want to keep playing? Why?']];
const css=document.createElement('style');css.textContent=`#fb{position:fixed;inset:0;z-index:41;display:flex;align-items:center;justify-content:center;background:rgba(58,36,20,.55);padding:12px}
#fb section{width:min(430px,100%);max-height:calc(100dvh - 24px);overflow:auto;box-sizing:border-box;padding:16px;border:2px solid #8a6a48;border-radius:18px;background:#fbf0d4;color:#4a3222;font:16px/1.4 AscIcons,system-ui}
#fb h2{margin:0 0 4px;font:700 24px Almendra,AscIcons,serif;color:#8a3b16}#fb label{display:block;margin:12px 0 4px;font-weight:700}#fb textarea{width:100%;box-sizing:border-box;min-height:58px;font:16px/1.35 AscIcons,system-ui;padding:8px}
#fb .stars{display:flex;gap:6px;border:0;padding:0;margin:4px 0}#fb .stars button{flex:1;min-height:46px;font:700 18px AscIcons,system-ui;padding:0}#fb button{min-height:48px;border:2px solid #8a6a48;border-radius:12px;background:#f6e2b3;color:#4a3222;font:700 16px AscIcons,system-ui;padding:8px 14px}
#fb .stars [aria-pressed=true]{background:#d2622c;color:#fffaf0;border-color:#7c2c10}#fb .go{width:100%;margin-top:14px;background:linear-gradient(#d2622c,#b5461f);color:#fffaf0;border-color:#7c2c10}#fb .no{width:100%;margin-top:8px;background:none}#fb details{margin-top:12px;font-size:14px;color:#6b4a2c}#fb summary{min-height:32px}#fb [role=status]{margin:10px 0 0;font-weight:700;color:#8a3b16}`;document.head.append(css);
const words=o=>['Ascension: what I think',o.fun?'Fun: '+o.fun+' of 5':'',...ASK.map(([k,q])=>o[k]?q+'\n'+o[k]:''),facts().join('\n')].filter(Boolean).join('\n\n');
function open(asked){if(document.getElementById('fb'))return;const o=Object.assign({},d.draft),was=S.speed;S.speed=0;G.panel.style.display='none';
 const box=document.createElement('div');box.id='fb';box.setAttribute('role','dialog');box.setAttribute('aria-label','Tell us what you think');
 box.innerHTML='<section><h2>Tell us what you think</h2><div>'+(asked?'You have ruled for a while now. ':'')+'Short answers are fine. Every question may stay empty.</div><label>How much fun is it?</label><div class="stars">'+[1,2,3,4,5].map(i=>'<button data-f="'+i+'" aria-pressed="'+(o.fun===i)+'">'+i+'</button>').join('')+'</div>'+ASK.map(([k,q])=>'<label for="fb-'+k+'">'+q+'</label><textarea id="fb-'+k+'" data-k="'+k+'" maxlength="600"></textarea>').join('')+'<details><summary>What is sent along</summary>'+facts().map(t=>'<div></div>').join('')+'</details><button class="go">Send</button><button class="no">'+(asked?'Not now':'Close')+'</button><p role="status"></p></section>';
 box.querySelectorAll('details div').forEach((e,i)=>e.textContent=facts()[i]);
 const say=box.querySelector('[role=status]'),close=()=>{box.remove();S.speed=was||1;keep()};
 for(const b of box.querySelectorAll('[data-f]'))b.onclick=()=>{o.fun=+b.dataset.f;d.draft=o;for(const x of box.querySelectorAll('[data-f]'))x.setAttribute('aria-pressed',String(x===b))};
 for(const t of box.querySelectorAll('textarea')){t.value=o[t.dataset.k]||'';t.oninput=()=>{o[t.dataset.k]=t.value.trim();d.draft=o}}
 box.querySelector('.no').onclick=close;
 box.querySelector('.go').onclick=async()=>{const text=words(o);try{if(window.Support&&await Support.send('opinion','campaign',text.slice(0,3000))==='ok'){say.textContent='Thank you! It has arrived.';d.draft=null;keep();return}}catch{}
  try{if(navigator.share){await navigator.share({title:'Ascension',text});say.textContent='Thank you!';d.draft=null;keep();return}}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text);say.textContent='Copied. Paste it into a message to the person who sent you the game. Thank you!'}catch{const t=document.createElement('textarea');t.value=text;t.readOnly=true;say.textContent='Copy this text and send it to the person who sent you the game:';say.after(t);t.select()}};
 document.body.append(box)}
window.Feedback={open,facts,words};
})();
