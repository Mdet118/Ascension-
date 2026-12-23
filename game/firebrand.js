// Fire, hunger and false news (The Art of War, chapters 12, 2 and 13). An army beside an enemy place can burn its stores instead of storming it:
// the realm loses gold, and its armies in the field go hungry and tire. Enemy lords who find your wall too strong do the same to you, unless an army
// of yours stands near. The turned spy is a job in deeds.js and works through `fooled` here. Rules first, the button on the map below. GUESS: all numbers.
(function(root){
'use strict';
const NEAR=4.2,REST=900,HUNGER=.35,LONG=600;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// why this army cannot set the fire, or null
function cannot(p,army,time,war){if(!war)return'You are not at war with them';if(!army||army.count<30)return'It takes 30 men';if(time<(p.burnNext||0))return'Nothing is left to burn here yet';return null}
// what the garrison does to the men who carry the torches: a strong one sallies, at night it sees them too late
const risk=(p,army,night)=>Math.max(.01,Math.min(.25,(p.garrison||0)/Math.max(1,army.count)*(night?.04:.1)));
// env: {time, night, places, armies}
function burn(k,p,army,env){const lost=Math.round(army.count*risk(p,army,env.night)),taken=Math.round(Math.min(400,(k.gold||0)*.35)),f=army.count?(army.count-lost)/army.count:0;
  if(army.troops)for(const t in army.troops)army.troops[t]=Math.round(army.troops[t]*f);army.count-=lost;army.tired=Math.min(1,(army.tired||0)+.12);
  k.gold=(k.gold||0)-taken;p.garrison=Math.max(1,Math.round(p.garrison*.92));p.burntAt=env.time;p.burnNext=env.time+REST;k.relation=Math.max(-100,(k.relation||0)-8);
  const mine=env.places.filter(q=>q.owner===k.id);let hungry=0;for(const a of env.armies)if(a.role==='kingdom'&&a.kid===k.id&&mine.slice().sort((x,y)=>d(x,a)-d(y,a))[0]===p){a.tired=Math.min(1,(a.tired||0)+HUNGER);hungry++}
  return{lost,loot:Math.round(taken*.3),food:80,taken,hungry}}
// an enemy lord turns away from a place of yours: does he set its fields alight before he goes? Merciful men do not, and an army of yours near by stops him
function spite(p,army,mind,env){if(env.time<1200||env.time<(env.last||0)+REST||d(p,army)>18||(mind&&mind.M>=4))return null;if(env.armies.some(a=>a.owner==='you'&&d(a,p)<7))return{stopped:true};return{share:.1}}
// a turned spy tells his lords that this place is weak: they march on it, whoever leads them
const fool=(k,place,time)=>{k.fooled={until:time+LONG,place:place.id}};
const fooled=(k,time)=>k.fooled&&time<k.fooled.until?k.fooled.place:null;
const API={NEAR,REST,HUNGER,cannot,risk,burn,spite,fool,fooled};
if(typeof module!=='undefined'&&module.exports){module.exports=API;return}root.Firebrand=API;

// ---- the button: it stands above Scout while the chosen army is beside an enemy place
const start=()=>{const G=root.slice,{S,K}=G,b=document.createElement('button');b.id='burnBtn';b.style.cssText='position:fixed;z-index:8;right:10px;display:none;min-height:48px;max-width:230px;padding:6px 14px;border-radius:12px;border:2px solid #7c2c10;background:linear-gradient(#d2622c,#b5461f);color:#fffaf0;font:700 15px/1.2 AscIcons,system-ui;box-shadow:0 2px 0 #7c2c10';document.body.append(b);
 const night=()=>!!(root.BattleField&&root.BattleField.hour(S.time)==='night');
 const target=()=>{const a=S.armies.find(a=>a.id===S.selected&&a.owner==='you');if(!a||a.in||a.attack||G.battle||G.inside||G.offer||G.contact||G.atlas||G.panel.style.display==='block')return null;
   const p=S.places.filter(p=>p.kingdom&&p.owner===p.kingdom&&d(p,a)<=NEAR).sort((x,y)=>d(x,a)-d(y,a))[0],k=p&&S.kingdoms.kingdoms.find(k=>k.id===p.owner&&!k.fallen&&!k.kin);return k?{a,p,k,why:cannot(p,a,S.time,G.Kingdoms.statusOf(k)==='War'&&!G.Kingdoms.pactActive(k))}:null};
 const sync=()=>{const t=target();if(!t){b.style.display='none';return}b.style.display='';b.disabled=!!t.why;b.style.opacity=t.why?'.65':'1';const lose=Math.max(1,Math.round(t.a.count*risk(t.p,t.a,night())));b.innerHTML='\u{1F525} Burn the stores<br><small style="font-weight:500">'+(t.why||'about '+lose+' of your men'+(night()?', the dark helps':', fewer at night'))+'</small>';
   const s=document.getElementById('scoutBtn'),r=s&&s.getBoundingClientRect();b.style.bottom=(r&&r.height?innerHeight-r.top+8:90)+'px'};
 b.onclick=e=>{e.stopPropagation();const t=target();if(!t||t.why)return;const o=burn(t.k,t.p,t.a,{time:S.time,night:night(),places:S.places,armies:S.armies});K.res.gold+=o.loot;K.res.food+=o.food;K.burnt=(K.burnt||0)+1;root.SFX&&root.SFX.play&&root.SFX.play('charge',1,.6);
   const say=o.taken+' gold of '+t.k.name+' went up in smoke, and you carried off '+o.loot+' gold and '+o.food+' food. You lost '+o.lost+(o.lost===1?' man.':' men.')+(o.hungry?' '+(o.hungry===1?'An army of theirs goes':o.hungry+' armies of theirs go')+' hungry tonight.':'');G.info(say);G.toast('The stores of '+t.p.name+' are burning','\u{1F525}');G.note({kind:'battle',icon:'\u{1F525}',title:'You burned the stores of '+t.p.name,text:say,place:{x:t.p.x,y:t.p.y}});G.hud();sync()};
 setInterval(sync,400);root.Firebrand.sync=sync;
 // called when an army of a realm turns back from a place of yours
 root.Firebrand.turnedBack=(k,army,p)=>{const mind=(k.lords||[]).find(l=>l.id===army.lord)?.personality,o=spite(p,army,mind,{time:S.time,last:K.burntMe,armies:S.armies});if(!o)return false;K.burntMe=S.time;if(o.stopped){G.toast('Your army near '+p.name+' chases off men with torches','\u{1F6E1}');return true}
   const n=Math.round(Math.min(400,K.res.food*o.share));K.res.food-=n;p.burntAt=S.time;const say=(army.lordName||k.name)+' could not take '+p.name+', so he burned its fields before he left: '+n+' food lost. An army standing near a place keeps such men away.';G.toast((army.lordName||k.name)+' burns the fields of '+p.name+': \u2212'+n+' food','\u{1F525}');G.note({kind:'battle',icon:'\u{1F525}',title:'Fields burned at '+p.name,text:say,place:{x:p.x,y:p.y}});return true}};
root.slice?start():addEventListener('load',start);
})(typeof globalThis!=='undefined'?globalThis:this);
