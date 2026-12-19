// Rows are directed. Unwritten pairs have zero baseline and no allocated memory.
(function(){
  const bases={family:40,friend:24,rival:-25,enemy:-50}; // GUESS
  // GUESS: change, salient trait, direction of trait effect
  const effects={
    'fought-beside':[12,'L',1], 'saved-army':[28,'L',1],
    'broke-promise':[-32,'H',1], 'raided-my-village':[-30,'M',-1],
    'took-place-i-wanted':[-16,'A',1], gift:[10,'G',1],
    'voted-with-me':[8,'L',1], 'voted-against-me':[-8,'A',1],
    'spared-prisoner':[12,'M',1], 'executed-prisoner':[-20,'M',1],
    'insulted-in-council':[-14,'H',1]
  };
  const neutral={H:3,L:3,A:3,G:3,M:3}; // GUESS for players
  function create(lore){
    const traits=new Map(),base=new Map();
    for(const p of [...lore.lords,...(lore.freeLeaders||[])]){
      traits.set(p.id,p.personality);
      const row=new Map();
      for(const b of p.bonds||[]){
        const value=bases[b.kind];
        if(Math.abs(value)>Math.abs(row.get(b.lord)||0)) row.set(b.lord,value);
      }
      base.set(p.id,row);
    }
    return {traits,base,memory:new Map()};
  }
  const baseline=(s,a,b)=>s.base.get(a)?.get(b)??0;
  function opinion(s,a,b){
    const base=baseline(s,a,b);
    // Rivalry can soften to its written floor but cannot turn into friendship.
    return Math.max(-100,Math.min(base<0?base:100,base+(s.memory.get(a)?.get(b)||0)));
  }
  function event(s,who,about,kind,ctx={}){
    if(!Object.hasOwn(effects,kind)) throw new RangeError(kind);
    if(who===about) return 0;
    const [change,key,sign]=effects[kind],p=s.traits.get(who)||neutral;
    const scale=ctx.scale??1;
    if(!Number.isFinite(scale)||scale<0) throw new RangeError('Invalid event scale');
    const delta=change*scale*(1+sign*(p[key]-3)*0.15); // GUESS
    const base=baseline(s,who,about);
    const next=Math.max(-100,Math.min(base<0?base:100,opinion(s,who,about)+delta));
    if(!s.memory.has(who)) s.memory.set(who,new Map());
    s.memory.get(who).set(about,next-base);
    return next;
  }
  function tick(s,days){
    if(!Number.isFinite(days)||days<0) throw new RangeError('Invalid days');
    if(!days) return;
    for(const [id,row] of s.memory){
      const p=s.traits.get(id)||neutral;
      // GUESS: long grudges for honourable, unforgiving holders.
      const harm=2**(-days/(60+15*(p.H-p.M))),good=2**(-days/60);
      for(const [other,d] of row){
        const value=d*(d<0?harm:good);
        if(Math.abs(value)<0.01) row.delete(other);
        else row.set(other,value);
      }
      if(!row.size) s.memory.delete(id);
    }
  }
  function rank(s,a,n,sign){
    const candidates=new Set([...(s.base.get(a)?.keys()||[]),...(s.memory.get(a)?.keys()||[])]);
    return [...candidates].map(id=>({id,value:opinion(s,a,id)})).filter(x=>sign*x.value>0)
      .sort((x,y)=>sign*(y.value-x.value)||(x.id<y.id?-1:1)).slice(0,n);
  }
  const save=s=>JSON.parse(JSON.stringify(s,(_,v)=>v instanceof Map?[...v]:v));
  const rows=data=>new Map(data.map(([id,row])=>[id,new Map(row)]));
  function load(data){
    const {traits,base,memory}=typeof data==='string'?JSON.parse(data):data;
    return {traits:new Map(traits),base:rows(base),memory:rows(memory)};
  }
  const api={create,event,opinion,tick,topFriends:(s,a,n)=>rank(s,a,n,1),
    topEnemies:(s,a,n)=>rank(s,a,n,-1),save,load};
  if(typeof window!=='undefined') window.Opinions=api;
  if(typeof module!=='undefined') module.exports=api;
})();
