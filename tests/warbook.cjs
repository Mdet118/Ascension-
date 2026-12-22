// The book of war (game/warbook.js): empires fight differently but fairly, lords count before they march, tired men, bait and faults.
const A=require('node:assert/strict'),W=require('../game/warbook'),K=require('../game/kingdoms'),S=require('../game/siege/siege'),C=require('../game/siege/campaign'),Lore=require('../game/lore'),world=require('./generated-world.js');
K.useLord(require('../game/adapt-lord-decide'));
for(const e of Lore.empires)A(W.DOCTRINE[e.id],e.id+' has a way of fighting');
// ---- every empire can win: a round of equal armies, each against each. Nobody sweeps and nobody is hopeless
const T=['infantry','archers','cavalry'],E=Object.keys(W.DOCTRINE),win={},n={};
function field(a,b,style){let i=0;const g=[];for(const team of[0,1])T.forEach((type,k)=>{const m=W.mods([a,b][team],type,'plains');g.push({index:i++,team,type,count:[84,66,50][k],damage:m.damage||1,armor:m.armor||1,range:m.range||1,siege:1,morale:m.morale||1,charge:m.charge||1,pace:m.pace,brace:m.brace,terror:m.terror})});return C.populate(S.field({x:1,y:1,biome:'plains',seed:1}),{groups:g,support:[],style},S)}
const run=s=>{while(!s.winner&&s.time<300)S.tick(s,1/15);return s.winner==='Merrow wins'};
for(const a of E)for(const b of E)if(a!==b){const st=['bold','careful','cunning'][(E.indexOf(a)+E.indexOf(b))%3],f=field(a,b,st);f.deputy=st;S.Skills.setup(f,[a,b],S.kind);const x=+run(f);win[a]=(win[a]||0)+x;win[b]=(win[b]||0)+1-x;n[a]=(n[a]||0)+1;n[b]=(n[b]||0)+1}
console.log(E.map(e=>e+' '+win[e]+'/'+n[e]).join('  '));for(const e of E)A(win[e]>=2&&win[e]<=12,e+' is neither hopeless nor unbeatable: '+win[e]);
// ---- the traits reach the soldiers through a campaign battle, for you and for them
{const k={id:'k',empire:'kharaz',lords:[]},b={me:{x:4,y:5,count:200},foe:{x:4,y:3,kid:'k',role:'kingdom',count:200,tired:1},biome:'plains',squads:T.flatMap(type=>['you','foe'].map(side=>({side,type,count:60,start:60})))},c=C.encounter({K:{playerEmpireId:'highcairn'},kingOf:()=>k,cityOf:()=>null},b),of=(t,type)=>c.groups.find(g=>g.team===t&&g.type===type);
 A(of(0,'archers').range>of(1,'archers').range,'your hill bows reach farther');A(of(1,'cavalry').pace>1,'their riders are faster');A(of(1,'infantry').morale<of(0,'infantry').morale,'a tired army has less heart');
 A(C.populate(S.field({biome:'plains'}),c,S).units.some(u=>u.team&&u.pace>1),'and it is on the units')}
// ---- marching tires, rest helps, a town more
{const a={};for(let i=0;i<150;i++)W.march(a,1,true);A(a.tired>.5&&W.tiredWord(a));const t=a.tired,b={tired:t,in:'x'};W.march(a,10,false);W.march(b,10,false);A(a.tired<t&&b.tired<a.tired);A(W.strengthOf({count:100,tired:1})<100)}
// ---- faults follow the lore scores
A.equal(W.faultOf({H:3,B:5,G:3,L:3,M:3,A:3,C:2}),'rash');A.equal(W.faultOf({H:3,B:1,G:3,L:3,M:3,A:3,C:3}),'timid');A.equal(W.faultOf({H:3,B:3,G:3,L:3,M:3,A:3,C:3}),null);
// ---- on the map
function fix(){const g=world(),{S:s}=g,ks=s.kingdoms.kingdoms,env={T:require('../slice/terrain'),w:g.w,places:s.places,armies:s.armies,kingdoms:ks,makeId:x=>x+'-t'+(++env.n),n:0,time:K.GRACE+100,ev:[],isHeld:p=>p.owner==='you',capture(p,o){p.owner=o;p.kingdom=o},onEvent(e){env.ev.push(e)},attackYou:()=>({attWins:false,attLeft:0})};return{g,s,ks,env,L:s.kingdoms}}
const open=()=>true,army=(f,o)=>{const a=Object.assign({id:f.env.makeId('army'),owner:'foe',role:'kingdom',path:null,prog:null,speed:.85,wait:0,troops:{infantry:1,archers:0,cavalry:0}},o);f.env.armies.push(a);return a};
{const f=fix(),k=f.ks[0];k.relation=-60;k.style='Aggressive';f.env.armies.length=0;const h=k.capital,a=army(f,{kid:k.id,x:h.x,y:h.y,count:150}),me=army(f,{owner:'you',role:undefined,x:h.x+6,y:h.y,count:60});
 K.think(k,f.env,a,1,open);A.equal(a.hunt,me.id,'a strong army turns on a weak one in the open');me.count=400;K.think(k,f.env,a,1,open);A(!a.hunt,'and lets go when it grew');
 a.look=0;a.x+=0;const far=army(f,{kid:k.id,x:h.x+4,y:h.y,count:80});K.think(k,f.env,far,1,open);A(far.hunt!==me.id&&(far.target==='home'||!far.path),'a weak army keeps out of the way of a strong one')}
{const f=fix(),k=f.ks[0];k.style='Aggressive';f.env.armies.length=0;const h=k.capital,a=army(f,{kid:k.id,x:h.x,y:h.y,count:120}),b=army(f,{kid:k.id,x:h.x+1,y:h.y,count:90});A(K.muster(k,f.env,b),'a small army marches to a bigger one');K.think(k,f.env,b,1,open);A.equal(a.count,210,'and they are one host');A(!f.env.armies.includes(b))}
{const f=fix(),k=f.ks[0],p=f.s.places.find(p=>p.kind==='village'&&p.owner==='neutral');f.env.armies.length=0;p.owner='you';p.garrison=10;const a=army(f,{kid:k.id,x:p.x+30,y:p.y,count:150}),alone=K.needFor(p,f.env,a);army(f,{owner:'you',role:undefined,x:p.x,y:p.y,count:200});A(K.needFor(p,f.env,a)>alone+150,'an army standing by counts')}
{const k={id:'k9',relation:-60,beaten:2,lords:[{ruler:true,personality:{M:3}}]},env={time:9999,onEvent(){}};K.weary(k,env,1000);A(k.relation>K.WAR_AT,'a long war without gain ends')}
{const k={id:'k9',relation:0,lords:[{ruler:true,personality:{H:3,B:5,G:3,L:3,M:3,A:3,C:2}}]};A.equal(W.provokable(k,10),null);W.provoke(k,10,{id:'p'});A(k.relation<=K.WAR_AT&&k.provoked.place==='p');A(W.provokable(k,20));A(W.provokable({lords:[{personality:{B:3,C:5,A:2,M:3,H:3}}]},0))}
// ---- battle: with enemies on three sides men do not run
{const s=field('aldmere','vellmark');S.tick(s,.1);const q=1,mine=s.units.filter(u=>u.squad===q);for(const u of mine)Object.assign(u,{x:0,z:0});let i=0;for(const sq of[...new Set(s.units.filter(u=>u.team).map(u=>u.squad))]){const at=[[9,0],[-9,0],[0,-9],[0,9]][i++%4];for(const u of s.units)if(u.squad===sq)Object.assign(u,{x:at[0],z:at[1]})}s.morale[q]=1;S.tick(s,.01);A(s.trapped[q]&&!s.rout[q],'surrounded men stand')}
// ---- advice
A(/Withdraw/.test(W.counsel({mine:50,foe:200}).join()));A(/tired/.test(W.counsel({mine:100,foe:100,foeTired:.9}).join()));A(/Walls/.test(W.counsel({mine:100,foe:100,walls:1.8}).join()));
console.log('warbook: ok');
