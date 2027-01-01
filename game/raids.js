// Raids: the other crowns do not forget you, however far away they live. Now and then the ruler who likes you least sends men against one of your places.
// He asks for gold first, you see him coming, and whoever holds his walls keeps what the raiders leave behind. Friends and realms with a treaty never come.
// Your personal rival has his own visits (story-ui.js); these begin later and stay out of his way. Rules first, then the small screen part.
(function(root){
'use strict';
// GUESS: all numbers. FIRST: no raid before 30 minutes; GAP: from one to the next, shorter later; WARN: seconds between the letter and the fight
const FIRST=1800,GAP=[1500,900],WARN=150,MIN=50,MAX=340;
const gap=n=>Math.max(GAP[1],GAP[0]-n*75);
// how much a ruler wants to hurt you. ks: {style, rel, d (distance to your land)}. 0 or less: he stays at home
const wants=k=>(k.rel<=-30?60:0)+({Aggressive:45,Expansionist:18,Economic:0,Defensive:-15}[k.style]||0)-k.rel*1.5-Math.max(0,k.d-60)/8-(k.again?30:0);   // somebody else's turn, if another one hates you nearly as much
function who(ks){const l=ks.filter(k=>k.rel<20).map(k=>[wants(k),k]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]||(a[1].id<b[1].id?-1:1));return l.length?l[0][1]:null}
// how many: a share of what stands behind your walls, more every time, never so many that holding out is hopeless. defence already counts the walls
function men(defence,n,castle){return Math.round(Math.max(MIN,Math.min(MAX,defence*Math.min(castle?.8:.95,.5+.07*n))))}
// where: the weakest place outside your castle. The castle itself only if you hold nothing else, or every fourth time. ps: {castle, def}
function where(ps,n){const out=ps.filter(p=>!p.castle).sort((a,b)=>a.def-b.def);return(!out.length||n%4===3)&&ps.find(p=>p.castle)||out[0]||null}
const price=m=>Math.max(60,Math.round(m*1.4/10)*10),spoils=m=>({gold:Math.round(m*.8),iron:Math.round(m*.3)});
const toneOf=p=>!p?'cold':p.C>=4?'mocking':p.H>=4?'formal':p.M>=4?'warm':p.B>=4?'blunt':'cold';
const API={FIRST,GAP,WARN,MIN,MAX,gap,wants,who,men,where,price,spoils,toneOf};
if(typeof module!=='undefined'&&module.exports){module.exports=API;return}
root.Raids=API;const G=root.slice;if(!G||!root.StoryUI)return;const{S,K}=G,Kd=G.Kingdoms||root.Kingdoms,L=root.Lore||root.RivalLore,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);let busy=false;
const box=()=>K.raids=K.raids||{n:0,next:Math.max(FIRST,S.time+300),held:0},mine=()=>S.places.filter(p=>p.owner==='you'&&p.kind!=='camp'),castle=p=>p===S.places[0],lordOf=id=>L.lords.find(l=>l.id===id);
const defence=p=>Kd.defenceOf(p,castle(p)?Object.values(K.reserve||{}).reduce((n,v)=>n+v,0):0),hasPact=k=>!!(Kd.pactActive&&Kd.pactActive(k));
function plan(){const b=box(),M=mine(),st=K.story;if(!M.length)return null;const rival=st&&st.rival&&root.Lore&&lordOf(st.rival),rc=rival&&(L.clans||[]).find(c=>c.id===rival.clan);
  const k=who(S.kingdoms.kingdoms.filter(k=>!k.kin&&!k.fallen&&!hasPact(k)&&!(K.crown&&K.reunion&&root.Reunion&&Reunion.joined(K,k))&&!(rc&&k.empire===rc.empire&&st.raids<4)).map(k=>{let d=1e9;for(const p of S.places)if(p.owner===k.id)for(const q of M)d=Math.min(d,dist(p,q));return{id:k.id,k,style:k.style,rel:k.relation||0,d,again:k.id===b.kid}}));if(!k)return null;
  const t=where(M.map(p=>({p,castle:castle(p),def:defence(p)})),b.n);return t&&{k:k.k,p:t.p,men:men(t.def,b.n,t.castle)}}
const party=()=>{const b=box();return b.party&&S.armies.find(a=>a.id===b.party)};
function home(a){a.grudge=false;a.target='home';a.path=null;a.prog=null;a.wait=0}
async function tick(){if(busy)return;const b=box(),a=party();
  if(b.party&&!a){const k=S.kingdoms.kingdoms.find(k=>k.id===b.kid),s=spoils(b.men),p=S.places.find(p=>p.id===b.aim);b.party=null;b.next=S.time+gap(b.n);if(!p||p.owner!=='you')return;b.held++;for(const r in s)K.res[r]=(K.res[r]||0)+s[r];   // none of them went home
    if(k){k.beaten=(k.beaten||0)+1}G.toast('The raiders are beaten. They left '+s.gold+' gold and '+s.iron+' iron','\u{1F6E1}');G.note&&G.note({kind:'world',icon:'\u{1F6E1}',title:p.name+' held',text:(k?k.name:'The raiders')+' lost '+b.men+' men. Your people picked up '+s.gold+' gold and '+s.iron+' iron.',place:{x:p.x,y:p.y}});G.hud();return}
  if(a&&a.target!==b.aim&&!a.held){a.grudge=false;b.party=null;b.next=S.time+gap(b.n);return}   // he took what he came for, or turned back
  if(a||root.__noStory||S.time<b.next||K.story&&(K.story.step==='first'||K.story.party))return;if(!root.CourtUI||!CourtUI.idle||!CourtUI.idle())return;
  const x=plan();if(!x){b.next=S.time+240;return}busy=true;try{const l=(x.k.lords||[]).find(l=>!S.armies.some(a=>a.lord===l.id))||{id:null,name:x.k.name,style:x.k.style},r=Kd.raidParty(G.kingEnv(),x.k,l,x.p,x.men,WARN);if(!r){b.next=S.time+300;return}
    b.n++;b.party=r.id;b.aim=x.p.id;b.kid=x.k.id;b.men=x.men;x.k.met=true;x.k.relation=Math.min(x.k.relation||0,Kd.WAR_AT+5);const cost=price(x.men),B=[{id:'see',label:'Show me'}];if(K.res.gold>=cost)B.push({id:'pay',label:'Pay '+cost+' gold',note:'They turn back, for now'});
    const how=await StoryUI.card({who:lordOf(l.id)||undefined,title:'Raiders on the road',text:[x.men+' soldiers of '+x.k.name+(l.id?' under '+l.name:'')+' march on '+x.p.name+'. They will be there in about three minutes.','Send an army there to stand with the garrison, or meet them on the road. Better feelings with '+x.k.name+' or a treaty would have kept them away.'],buttons:B});
    if(how==='pay'&&K.res.gold>=cost){K.res.gold-=cost;home(r);b.party=null;b.next=S.time+gap(b.n);G.toast('They take the '+cost+' gold and turn back','\u{1FA99}');G.hud()}else if(how==='see'){if(G.inside)G.leavePlace();G.panel.style.display='none';G.centerOn(x.p)}}finally{busy=false}}
// ---- the alarm: as long as anybody marches on a place of yours, one line says who, how many, where and when. A tap shows him
const css=document.createElement('style');css.textContent='#alarm{position:fixed;left:12px;z-index:4;max-width:min(250px,62vw);min-height:44px;padding:6px 12px;border:2px solid #8f2a1a;border-radius:14px;background:#fff0dc;color:#8f2a1a;font:700 15px/1.25 "Alegreya Sans",AscIcons,sans-serif;text-align:left;box-shadow:0 3px 0 rgba(90,40,20,.25)}#alarm small{display:block;font-weight:500;color:#5b3a25}';document.head.append(css);
const el=document.createElement('button');el.id='alarm';el.style.display='none';el.setAttribute('aria-live','polite');document.body.append(el);let at=null;
function eta(a){if(!a.path||!a.prog)return 0;let s=0,x=a.x,y=a.y;const T=G.T,v=.9*(a.speed||.85);for(let i=a.prog.seg+1;i<a.path.length;i++){const q=a.path[i];s+=Math.hypot(q.x-x,q.y-y)/(v*Math.max(.3,T.cellSpeed(G.w,Math.round((x+q.x)/2),Math.round((y+q.y)/2))||.3));x=q.x;y=q.y}return s}
const coming=()=>S.armies.filter(a=>a.role==='kingdom'&&a.target&&a.target!=='home').map(a=>({a,p:S.places.find(p=>p.id===a.target)})).filter(o=>o.p&&o.p.owner==='you').map(o=>({...o,t:eta(o.a)})).sort((x,y)=>x.t-y.t);
function paint(){const l=G.battle||G.atlas||G.offer||G.contact||document.getElementById('letter')||G.panel.style.display==='block'?[]:coming();if(!l.length){el.style.display='none';at=null;return}
  const{a,p,t}=l[0],k=S.kingdoms.kingdoms.find(k=>k.id===a.kid);at=p;el.innerHTML='\u2694 '+Math.round(a.count)+' men \u2192 '+p.name.replace(/[<&]/g,'')+'<small>'+(k?k.name:'')+' \u00b7 '+(t>4?'in '+G.fmtTime(t):'at the gate')+(l.length>1?' \u00b7 and '+(l.length-1)+' more':'')+'</small>';
  const g=document.getElementById('goal'),b=x=>x&&getComputedStyle(x).display!=='none'?x.getBoundingClientRect().bottom:0;el.style.top=Math.max(b(document.getElementById('top'))+(G.inside?104:8),b(g)+8,b(document.getElementById('quest'))+8)+'px';el.style.display='block'}
el.onclick=()=>{if(!at)return;if(G.inside)G.leavePlace();G.centerOn(at)};
// ---- what he shouts up to your walls: one line by his temper, always the same for the same army
API.word=(a,p)=>{const l=lordOf(a&&a.lord);if(!l||!root.Dialogue)return'';let h=0;for(const c of a.id+p.name)h=(h*31+c.charCodeAt(0))>>>0;try{return Dialogue.pick('threat',toneOf(l.personality),{name:'my lord',place:p.name,clan:((L.clans||[]).find(c=>c.id===l.clan)||{}).name||'my house'},()=>h%997/997)}catch(e){return''}};
Object.assign(API,{plan,tick,coming,paint,box});setInterval(paint,500);if(!root.navigator.webdriver||root.__raids)setInterval(tick,1000);
})(typeof window==='undefined'?globalThis:window);
