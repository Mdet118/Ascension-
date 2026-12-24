// What an army is made of: six squads with a rank and three pieces of gear each, two captains from your family, and banners. Pure rules. GUESS: all numbers.
// a.troops stays the truth about how many men there are (battles and keeps change it); sync() spreads those men over the squads.
(function(root){
'use strict';
const SLOTS=6,TYPES=['infantry','archers','cavalry'],MAX_TIER=5,MAX_GEAR=5,ROMAN=['','I','II','III','IV','V'];
const GEAR={infantry:['Swords','Mail','Shields'],archers:['Bows','Leather','Arrows'],cavalry:['Lances','Barding','Saddles']};
const GIVES=[['+3% damage','+3% armour','+2% nerve'],['+3% damage','+3% armour','+2% range'],['+3% damage','+3% armour','+5% charge']];
const BANNERS=[{id:'red',name:'Red Field',text:'Everyone hits 4% harder',dmg:1.04},{id:'iron',name:'Iron Oak',text:'Armour +5%',armor:1.05},{id:'road',name:'Long Road',text:'Marches 10% faster',speed:1.1},{id:'horn',name:'Silver Horn',text:'Nerve +8%: men run later',morale:1.08}];
const BANNER2_AT=400;   // renown (the rank of Duke) for a second banner
const CAPTAIN={B:{text:'Riders hit 8% harder',type:{cavalry:1.08}},C:{text:'Archers hit 8% harder',type:{archers:1.08}},H:{text:'Armour +5%',armor:1.05},L:{text:'Nerve +8%',morale:1.08},M:{text:'Armour +5%',armor:1.05},G:{text:'Foot soldiers hit 6% harder',type:{infantry:1.06}},A:{text:'Everyone hits 4% harder',dmg:1.04}};
const captainGift=p=>{const q=(p&&p.personality)||{};let b='L',v=-1;for(const k of['B','C','A','G','H','L','M'])if((q[k]||0)>v){v=q[k]||0;b=k}return CAPTAIN[b]};
const blank=()=>({type:null,n:0,tier:1,gear:[0,0,0]}),slotMax=cap=>Math.max(20,Math.ceil(cap/4));
function spread(total,weights){const s=weights.reduce((a,b)=>a+b,0)||1,w=weights.map(x=>total*x/s),o=w.map(Math.floor);let left=total-o.reduce((a,b)=>a+b,0);w.map((x,i)=>[x-o[i],i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{if(left>0){o[i]++;left--}});return o}
function sync(a,cap){const max=slotMax(cap),q=a.squads=Array.isArray(a.squads)&&a.squads.length===SLOTS?a.squads:Array.from({length:SLOTS},blank);
  for(const t of TYPES){const want=Math.max(0,Math.round((a.troops&&a.troops[t])||0));let S=q.filter(s=>s.type===t);const have=S.reduce((n,s)=>n+s.n,0);if(have===want)continue;
    if(!S.length){let e=q.find(s=>!s.type);if(!e){e=q.filter(s=>!s.n)[0];if(!e){const twin=q.filter((s,i)=>q.some((z,j)=>j!==i&&z.type===s.type)).sort((x,y)=>x.n-y.n)[0],to=q.find(z=>z!==twin&&z.type===twin.type);to.n+=twin.n;e=twin}Object.assign(e,blank())}e.type=t;S=[e]}
    if(want>have){let more=want-have;for(const s of S){const m=Math.min(more,Math.max(0,max-s.n));s.n+=m;more-=m}while(more>0){const e=q.find(s=>!s.type);if(!e)break;e.type=t;e.n=Math.min(more,max);more-=e.n;S.push(e)}if(more>0){const add=spread(more,S.map(()=>1));S.forEach((s,i)=>{s.n+=add[i]})}}
    else{const o=spread(want,S.map(s=>s.n));S.forEach((s,i)=>{s.n=o[i]})}}
  return q}
// the bonuses of one kind of soldier in this army: every squad counts for its share of the men. kin: finds a relative by id
function mods(a,type,kin){const S=(a.squads||[]).filter(s=>s.type===type&&s.n>0),n=S.reduce((x,s)=>x+s.n,0)||1,av=f=>S.reduce((x,s)=>x+f(s)*s.n,0)/n,m={dmg:1,armor:1,morale:1,range:1,charge:1};
  if(S.length){m.dmg=av(s=>1+.03*s.gear[0]+.05*(s.tier-1));m.armor=av(s=>1+.03*s.gear[1]+.04*(s.tier-1));const x=av(s=>s.gear[2]);if(type==='infantry')m.morale=1+.02*x;if(type==='archers')m.range=1+.02*x;if(type==='cavalry')m.charge=1+.05*x}
  const add=g=>{if(!g)return;m.dmg*=(g.dmg||1)*((g.type||{})[type]||1);m.armor*=g.armor||1;m.morale*=g.morale||1};for(const id of a.captains||[])if(id)add(captainGift(kin&&kin(id)));for(const b of banners(a))add(b);return m}
const banners=a=>(a.banners||[]).map(id=>BANNERS.find(b=>b.id===id)).filter(Boolean),speed=a=>banners(a).reduce((v,b)=>v*(b.speed||1),1);
const WORTH={infantry:10,archers:11,cavalry:16};
const power=(a,kin,extra)=>Math.round(TYPES.reduce((n,t)=>{const m=mods(a,t,kin);return n+((a.troops&&a.troops[t])||0)*WORTH[t]*m.dmg*m.armor*(1+(m.morale-1)*.5+(m.range-1)*.5+(m.charge-1)*.3)},0)*(extra||1));
const promoteCost=(s,cap)=>({gold:Math.round(slotMax(cap)*2.4*s.tier/5)*5,iron:Math.round(slotMax(cap)*.8*s.tier/5)*5}),gearCost=(s,g,cap)=>({iron:Math.round(slotMax(cap)*.4*(s.gear[g]+1)/5)*5||5,gold:Math.round(slotMax(cap)*.6*(s.gear[g]+1)/5)*5||5});
const can=(res,c)=>Object.keys(c).every(r=>(res[r]||0)>=c[r]),pay=(res,c)=>{for(const r in c)res[r]-=c[r]};
// why not? null when it can be done. lim: {barracks tier, keep tier}
function cannotPromote(s,res,lim,cap){if(!s.type)return'Empty';if(s.tier>=MAX_TIER)return'Highest rank';if(s.tier>=Math.max(1,lim.barracks))return'Needs a Barracks of tier '+(s.tier+1);return can(res,promoteCost(s,cap))?null:'Not enough gold or iron'}
function cannotGear(s,g,res,lim,cap){if(!s.type)return'Empty';if(s.gear[g]>=MAX_GEAR)return'Best there is';if(s.gear[g]>=lim.keep+1)return'Needs a keep of tier '+s.gear[g];return can(res,gearCost(s,g,cap))?null:'Not enough gold or iron'}
function promote(s,res,lim,cap){if(cannotPromote(s,res,lim,cap))return false;pay(res,promoteCost(s,cap));s.tier++;return true}
function gear(s,g,res,lim,cap){if(cannotGear(s,g,res,lim,cap))return false;pay(res,gearCost(s,g,cap));s.gear[g]++;return true}
// Quick Fill: how many of each kind to take from the keep. Squads you already have fill up first, in balance; empty ones take what is left
function fillPlan(a,cap,pool){const q=sync(a,cap),max=slotMax(cap),take={infantry:0,archers:0,cavalry:0},left={};for(const t of TYPES)left[t]=Math.floor(pool[t]||0);let room=cap-q.reduce((n,s)=>n+s.n,0),go=true;const gain=q.map(()=>0);
  while(room>0&&go){go=false;q.map((s,i)=>i).filter(i=>q[i].type&&q[i].n+gain[i]<max&&left[q[i].type]>0).sort((x,y)=>q[x].n+gain[x]-q[y].n-gain[y]).slice(0,1).forEach(i=>{gain[i]++;left[q[i].type]--;take[q[i].type]++;room--;go=true})}
  for(const s of q)if(!s.type&&room>0){const t=TYPES.slice().sort((x,y)=>left[y]-left[x])[0],m=Math.min(room,max,left[t]);if(m>0){left[t]-=m;take[t]+=m;room-=m}}
  return take}
// what an army still lacks, kind by kind: the mix it had when it was whole (a.whole), or a good mix for a new one
const MIX={infantry:.5,archers:.3,cavalry:.2};
function lacks(a,cap){const tr=a.troops||{},w=a.whole&&TYPES.some(t=>a.whole[t]>0)?a.whole:null,sum=w?TYPES.reduce((n,t)=>n+w[t],0):1,out={};let room=Math.max(0,Math.floor(cap)-TYPES.reduce((n,t)=>n+Math.floor(tr[t]||0),0));for(const t of TYPES){const want=Math.round(cap*(w?w[t]/sum:MIX[t]));out[t]=Math.min(room,Math.max(0,want-Math.floor(tr[t]||0)));room-=out[t]}return out}
// Refill: first the men it lacks, so the same mix comes back, then whoever else fits
function refill(a,cap,pool){const take={infantry:0,archers:0,cavalry:0},left={},tr=a.troops||{};let room=Math.max(0,Math.floor(cap)-TYPES.reduce((n,t)=>n+Math.floor(tr[t]||0),0));for(const t of TYPES)left[t]=Math.floor(pool[t]||0);
  if(a.whole){const l=lacks(a,cap);for(const t of TYPES){const m=Math.min(l[t],left[t],room);take[t]=m;left[t]-=m;room-=m}}
  if(room>0){const p=fillPlan(a,cap,left);for(const t of TYPES){const m=Math.min(p[t],room,left[t]);take[t]+=m;left[t]-=m;room-=m}for(const t of TYPES){const m=Math.min(room,left[t]);take[t]+=m;room-=m}}
  return take}
const API={refill,lacks,SLOTS,TYPES,MAX_TIER,MAX_GEAR,ROMAN,GEAR,GIVES,BANNERS,BANNER2_AT,captainGift,blank,slotMax,sync,mods,banners,speed,power,promoteCost,gearCost,cannotPromote,cannotGear,promote,gear,fillPlan};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Warband=API;
})(typeof globalThis!=='undefined'?globalThis:this);
