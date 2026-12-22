// Act 1 (game/story.js): every lord gets a first place to win, a friend, a rival, checkable ambitions, and a road to the crown.
const assert=require('assert'),L=require('../game/lore'),G=require('../game/goals'),St=require('../game/story'),H=require('../game/home'),K=require('../game/kingdoms'),P=require('../slice/places'),T=require('../slice/terrain'),W=require('../game/world-plan');
const w=T.generate(7,384),plan=W.layout(7,384,{w,gap:11,step:2}).places;
function world(l){const home=H.homeOf(L,plan,l.id),A=H.adopt(K.fromPlan(plan),home,l.id),S={time:0,places:[{id:'place-1',kind:'castle',x:home.x,y:home.y,owner:'you',name:home.name,empire:home.empire}].concat(A.places),kingdoms:{kingdoms:A.kingdoms},sites:[],armies:[]};S.places.forEach(P.init);
  return{S,K:{res:{gold:300},renownLedger:{points:0,ids:[]},playerLordId:l.id}}}
const kinds={};let far=0;
for(const l of L.lords){const {S,K:k}=world(l),st=St.begin(L,G.goalsFor(l.id),S,k,l.id);assert(st&&st.step==='first',l.id+' has a first place to win');
  const p=S.places.find(p=>p.id===st.target),e=L.clans.find(c=>c.id===l.clan).empire;assert(p.owner==='neutral'&&p.empire===e&&p.promised===l.id);far=Math.max(far,Math.hypot(p.x-S.places[0].x,p.y-S.places[0].y));
  assert(p.max<=100,l.id+': a first army can win it');assert(st.friend&&L.lords.find(x=>x.id===st.friend).clan!==l.clan,l.id+' has a friend');
  const r=L.lords.find(x=>x.id===st.rival);assert(r&&L.clans.find(c=>c.id===r.clan).empire!==e,l.id+' has a rival in another empire');
  // win it, decide, then walk through the ambitions: each has words, a number and is not already done for free
  p.owner='you';assert(St.now(L,S,k,st,1).done);St.advance(L,S,k,st);assert.equal(st.step,'choice');St.advance(L,S,k,st);
  while(st.step.startsWith('ambition')){const n=St.now(L,S,k,st,1);assert(n.title.length>5&&n.need>0,l.id);assert(!n.done,l.id+': "'+st.trial.want+'" ('+st.trial.kind+') is not done before it starts');kinds[st.trial.kind]=(kinds[st.trial.kind]||0)+1;St.advance(L,S,k,st)}
  assert.equal(st.step,'reunite');assert(!St.now(L,S,k,st,1).done)}
{const ul={id:'lore-ulfstad',name:'Ulfstad'};assert(St.heldText(L,ul)==='Ulfstad is in the hands of Jarl Skadi Ironbrow.',St.heldText(L,ul));assert(St.heldText(L,{id:'lore-varnholt',name:'Varnholt'}).includes('Varnholt is in the hands of the Ravenhost'))}
console.log('ambitions by kind',kinds,'farthest first goal',Math.round(far),'cells');assert(far<75);
// Aveline's story is the one in the lore
{const {S,K:k}=world(L.lords.find(l=>l.id==='aveline-merrow')),st=St.begin(L,G.goalsFor('aveline-merrow'),S,k,'aveline-merrow');assert.equal(S.places.find(p=>p.id===st.target).name,'Varnholt');assert.equal(st.friend,'ulric-varn');
  st.step='reunite';for(const p of S.places)if(p.empire==='aldmere')p.owner='you';assert(St.now(L,S,k,st,1).done);St.advance(L,S,k,st);assert.equal(st.step,'crown');
  const cold=St.tally(St.votes(L,S,k,{lord:'aveline-merrow'}));S.kingdoms.kingdoms.find(x=>x.kin).relation=0;for(const p of S.places.slice(1))if(p.empire==='aldmere')p.owner='neutral';
  const none=St.votes(L,S,k,{lord:'aveline-merrow'}),gift=St.votes(L,S,k,{lord:'aveline-merrow',given:'ulric-varn'});assert(!St.tally(none).passes,'a stranger does not win');assert(gift.find(v=>v.clan==='house-varn').score>none.find(v=>v.clan==='house-varn').score);assert(cold.passes,'a whole empire in your hands does')}
// a promised place is left alone by the other realms
{const {S}=world(L.lords[0]),k=S.kingdoms.kingdoms.find(x=>x.kin),t=S.places.find(p=>p.owner==='neutral'&&p.empire==='aldmere');const env={places:S.places,armies:[],kingdoms:S.kingdoms.kingdoms,time:2000,isHeld:p=>p.owner==='you'},a={x:t.x,y:t.y+3,count:200,style:'Expansionist'};
  assert.equal(K.pickTarget(k,env,a),t);t.promised='x';assert.notEqual(K.pickTarget(k,env,a),t)}
console.log('story: ok');
