// Letters from the other rulers about what you did: you took a place near them, or from their friend or their enemy, you lost one, you grew,
// or one of their own rides with you. How they write depends on the writer, and so does what they like to hear. Rules first, then the small screen part.
(function(root){
'use strict';
// GUESS: a letter at most every PAUSE seconds of the game, the same lord about the same thing only once; an answer moves the relation by LIKE or DISLIKE
const PAUSE=420,FRESH=240,LIKE=8,DISLIKE=-5,NEAR=26,GROWN=[5,10,20];
// what kind of writer: the strongest side of the personality
function kindOf(p){p=p||{};const L=[['bold',(p.B||3)+(p.A||3)*.3],['kind',Math.max(p.H||3,p.M||3)+(p.L||3)*.3],['greedy',(p.G||3)+.8+(p.C||3)*.3],['sly',(p.C||3)+.6+(p.A||3)*.3]];return L.sort((a,b)=>b[1]-a[1])[0][0]}
// {p} the place, {x} the other realm, {n} how many places, {c} the champion
const TEXT={
 near:{bold:'So {p} is yours now. I can see its towers from my border. Good. I was getting bored with my neighbours.',kind:'They tell me {p} has a new lord. Please be gentle with the people there. Some of them have cousins on my side of the hill.',greedy:'{p} sits on a good road, and my carts use that road. I trust that nothing about it will become expensive.',sly:'{p} already? You move faster than my spies can write. I should pay them more, or you less attention.'},
 foe:{bold:'You took {p} from {x}! I laughed so loudly that the dogs ran out. Do it again.',kind:'{x} has brought much grief to my people. I take no joy in war, but tonight we sleep better. Thank you.',greedy:'{x} lost {p} to you, and with it the tolls. Every coin they lose is a good coin. We should talk more often.',sly:'The enemy of {x} has taken {p}. I do not say that we are friends. I say that we have the same bad dreams.'},
 friend:{bold:'You took {p} from {x}. They have eaten at my table. Look me in the eye and tell me why.',kind:'{x} wept when they told me about {p}. They are my friends. I hope you had a reason that I can forgive.',greedy:'{x} owed me money, and you took {p}, which was going to pay for it. You see my trouble.',sly:'{x} asks me whom I will stand with, now that {p} has fallen. I told them I am thinking. I am.'},
 lost:{bold:'You lost {p}. It happens to everyone once. To the good ones it happens only once.',kind:'I heard about {p}. I am sorry. Nobody wrote to me when I lost my first town, so I write to you.',greedy:'{p} is gone, they say. If you need to sell something quickly, I am a fair man on quiet days.',sly:'{p} fell in one night. Ask yourself who knew that the walls were thin. I would.'},
 grown:{bold:'{n} places under your banner. I had you down for three. I like being wrong about fighters.',kind:'{n} places look to you now. That is many kitchens and many children. I hope you sleep well, and they too.',greedy:'{n} places! Do you know what that is in taxes? I do. I worked it out twice, for pleasure.',sly:'{n} places. My council says you are a danger. I told them that dangers are best kept as friends.'},
 kin:{bold:'{c} rides with you now. Bring my blood back alive, or come and explain it to me in person.',kind:'{c} has gone to you, and the house is quiet. See that my dear one eats. And wears something warm.',greedy:'{c} was worth twenty men to us. You pay one wage. I hope you know what a bargain is.',sly:'{c} chose your banner. I wonder what you promised. I keep the seat warm, and my ears open.'}};
// two ways to answer, and who likes which
const SAY={
 near:[['Your border is safe with me','soft'],['Then keep a good watch','hard']],foe:[['Glad to be of use','soft'],['They will lose more','hard']],friend:[['I did not want to hurt you','soft'],['{p} was there to be taken','hard']],
 lost:[['Thank you for writing','soft'],['I will take it back','hard']],grown:[['There is room for us both','soft'],['I have only begun','hard']],kin:[['I will look after {c}','soft'],['{c} looks after me','hard']]};
const LIKES={bold:'hard',kind:'soft',greedy:'soft',sly:'hard'},BACK={bold:['Ha! That is how I like it.','Too many words, too little steel.'],kind:['That eases my heart.','I had hoped for a warmer answer.'],greedy:['Good. Quiet neighbours are good for business.','That sounds expensive.'],sly:['An honest answer. How unusual.','Hm. That was what I expected you to say.']};
const fill=(t,o)=>t.replace(/\{(\w)\}/g,(m,k)=>o[k]==null?m:o[k]);
// e: {why, ...words}; lord: who writes
function write(e,lord){const k=kindOf(lord.personality);return{kind:k,text:fill(TEXT[e.why][k],e),answers:SAY[e.why].map(([t,s])=>({text:fill(t,e),style:s,likes:LIKES[k]===s}))}}
const answer=(kind,style)=>{const ok=LIKES[kind]===style;return{change:ok?LIKE:DISLIKE,text:BACK[kind][ok?0:1]}};
// who writes about a place that changed hands. ks: realms that may write [{id, places:[{x,y}], war, rel(otherId)}]
function about(e,ks){const d=k=>Math.min(...k.places.map(p=>Math.hypot(p.x-e.at.x,p.y-e.at.y)),1e9),L=ks.filter(k=>!k.war&&k.id!==e.from&&k.places.length).map(k=>({k,d:d(k)})).sort((a,b)=>a.d-b.d);
  if(e.type==='won'){if(e.from!=null){const foe=L.find(q=>q.k.rel(e.from)<=-30);if(foe)return{k:foe.k,why:'foe'};const pal=L.find(q=>q.k.rel(e.from)>=40);if(pal)return{k:pal.k,why:'friend'}}const n=L.find(q=>q.d<=NEAR);return n?{k:n.k,why:'near'}:null}
  if(e.type==='lost'&&L[0]&&L[0].d<=NEAR*1.6)return{k:L[0].k,why:'lost'};return null}
function may(mail,id,why,time){return time-(mail.at==null?-1e9:mail.at)>=PAUSE&&!(mail.sent||[]).includes(id+':'+why)}
const API={PAUSE,FRESH,LIKE,DISLIKE,GROWN,TEXT,SAY,LIKES,kindOf,write,answer,about,may};
if(typeof module!=='undefined'&&module.exports){module.exports=API;return}
root.Letters=API;const G=root.slice;if(!G||!root.StoryUI)return;const{S,K}=G,L=root.Lore||root.RivalLore,Kd=G.Kingdoms||root.Kingdoms,lord=id=>L.lords.find(l=>l.id===id);
const mail=()=>K.mail=K.mail||{at:S.time-PAUSE+120,sent:[],big:0},own=()=>S.places.filter(p=>p.owner==='you'&&p.kind!=='camp');let was=null,wait=[],busy=false;
const realms=()=>S.kingdoms.kingdoms.filter(k=>!k.kin&&!k.fallen&&k.lords&&k.lords.length).map(k=>({id:k.id,k,war:(k.relation||0)<=Kd.WAR_AT,places:S.places.filter(p=>p.owner===k.id),rel:o=>{const z=S.kingdoms.kingdoms.find(z=>z.id===o);return z?Kd.relBetween(k,z):0}}));
function look(){const now=new Map(S.places.map(p=>[p.id,p.owner]));if(was)for(const p of S.places){const a=was.get(p.id),b=p.owner;if(a===b||!/^(village|town|castle|fort)$/.test(p.kind)||a===undefined)continue;
    if(b==='you')wait.push({type:'won',at:p,p:p.name,from:/^k/.test(String(a))||S.kingdoms.kingdoms.some(k=>k.id===a)?a:null,t:S.time});else if(a==='you')wait.push({type:'lost',at:p,p:p.name,from:b,t:S.time})}was=now;
  const n=own().length,m=mail(),step=GROWN.filter(g=>n>=g).length;if(step>(m.big||0)){m.big=step;wait.push({type:'grown',n,t:S.time})}wait=wait.filter(e=>S.time-e.t<FRESH).slice(-4)}
function pick(){const ks=realms(),m=mail();for(const e of wait.slice().reverse()){let r=null;if(e.type==='kin'){const k=S.kingdoms.kingdoms.find(k=>(k.lords||[]).some(l=>l.id===e.lord));if(k)r={k:{k,id:k.id},why:'kin',lord:e.lord}}else if(e.type==='grown'){const q=ks.filter(q=>!q.war&&q.k.met)[0];if(q)r={k:q,why:'grown'}}else r=about(e,ks);if(r&&may(m,r.k.id,r.why,S.time))return{e,r}}return null}
async function send(x){const k=x.r.k.k,m=mail(),id=x.r.lord||(root.RivalLords.rulerOf(k)||{}).id,who=lord(id);wait=wait.filter(e=>e!==x.e);if(!who)return;m.at=S.time;m.sent=(m.sent||[]).concat(x.r.k.id+':'+x.r.why).slice(-60);k.met=true;const xn=x.e.from!=null&&S.kingdoms.kingdoms.find(z=>z.id===x.e.from),w=write(Object.assign({},x.e,{why:x.r.why,x:xn?xn.name:'them'}),who);
  const a=await StoryUI.card({who,title:'A letter from '+k.name,text:['\u201c'+w.text+'\u201d'],buttons:w.answers.map((b,i)=>({id:i,label:'\u201c'+b.text+'\u201d'}))});const s=a==null?null:w.answers[a];if(!s)return;const r=answer(w.kind,s.style);k.relation=Math.max(-100,Math.min(100,(k.relation||0)+r.change));
  G.toast('\u201c'+r.text+'\u201d '+k.name+' '+(r.change>0?'+':'\u2212')+Math.abs(r.change),'\u{1F4DC}');G.hud()}
API.champion=(c,q)=>{wait.push({type:'kin',c:c.short,lord:q.id,t:S.time})};API.due=pick;API.tick=tick;
async function tick(){if(busy)return;look();if(!root.CourtUI||!CourtUI.idle||!CourtUI.idle()||S.time<(S.coolUntil<1e8?S.coolUntil:0))return;const x=pick();if(!x)return;busy=true;try{await send(x)}finally{busy=false}}
if(!root.navigator.webdriver||root.__letters)setInterval(tick,3000);
})(typeof window==='undefined'?globalThis:window);
