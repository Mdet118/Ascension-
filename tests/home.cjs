// Every lord starts in a place of his own (game/home.js): the owner reported that all lords began in one castle.
const assert=require('assert'),L=require('../game/lore.js'),T=require('../slice/terrain.js'),W=require('../game/world-plan.js'),H=require('../game/home.js'),K=require('../game/kingdoms.js');
const Slim=require('../game/rival-lore.js');   // the smaller lore the game really loads
for(const seed of [7,11]){
  const w=T.generate(seed,384),plan=W.layout(seed,384,{w,gap:11,step:2}).places,by=new Map(plan.map(p=>[p.id,p])),R=T.regions(w),h=H.homes(L,plan);
  {const slim=Slim.places,plan2=plan.map(p=>({...slim.find(q=>q.id===p.id),x:p.x,y:p.y}));assert.deepStrictEqual(H.homes(Slim,plan2),h,'the loaded lore gives the same starts')}
  assert.strictEqual(Object.keys(h).length,192,'all 192 lords have a start');
  const heads=new Set(),lands=new Set();
  for(const c of L.clans){const mine=L.lords.filter(l=>l.clan===c.id),head=mine.find(l=>l.isHead);
    assert.strictEqual(new Set(mine.map(l=>h[l.id])).size,mine.length,c.id+': the clan\'s lords start in different places');
    for(const l of mine){const p=by.get(h[l.id]);assert(p,l.id);assert.strictEqual(p.empire,c.empire,l.id+' starts in his own empire');lands.add(R[Math.round(p.y)*384+Math.round(p.x)]);assert(!L.bandits.some(b=>b.id===p.holder),l.id+' does not start in a bandit hold')}
    assert(!heads.has(h[head.id]),head.id+' shares no start with another clan head');heads.add(h[head.id]);
    if(c.id!=='house-varn')assert.strictEqual(h[head.id],c.seat,c.id+' starts at its seat')}
  assert.strictEqual(heads.size,48);assert.strictEqual(lands.size,1,'every start is on the same connected land');
  // every start leaves a world with eight realms, the own one friendly and not holding your home
  for(const l of L.lords){const p=by.get(h[l.id]),G=H.adopt(K.fromPlan(plan),p,l.id),k=G.kingdoms.find(k=>k.kin);
    assert.strictEqual(k.empire,p.empire);assert.strictEqual(G.kingdoms.filter(k=>k.kin).length,1);assert.notStrictEqual(K.statusOf(k),'War');
    assert(!G.places.some(q=>q.x===p.x&&q.y===p.y),l.id+': nobody else holds the home');assert(G.places.some(q=>q.capitalOf===k.id&&q.owner===k.id&&q.x===k.capital.x),l.id+': the empire still has a capital')}}
console.log('home: ok');
