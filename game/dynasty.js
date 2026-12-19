(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const year=360;
  function create(lords){
    const people=new Map(),heads=new Map();
    for(const l of lords){
      people.set(l.id,{id:l.id,clan:l.clan,born:-year*l.age,parents:[],
        family:new Set((l.bonds||[]).filter(b=>b.kind==='family').map(b=>b.lord))});
      if(l.isHead) heads.set(l.clan,l.id);
    }
    for(const p of people.values()) for(const id of p.family) people.get(id)?.family.add(p.id);
    return {people,heads,day:0};
  }
  function advance(s,days=1){
    if(!Number.isSafeInteger(days)||days<0) throw Error('Invalid days');
    s.day+=days;
  }
  const age=(s,id)=>Math.floor((s.day-s.people.get(id).born)/year);
  function propose(s,a,b){
    const p=s.people.get(a),q=s.people.get(b);
    if(!p||!q||p.clan===q.clan||p.dead||q.dead||p.spouse||q.spouse||age(s,a)<18||age(s,b)<18) return false;
    const kin=new Set([a]);
    for(const id of kin) for(const k of s.people.get(id)?.family||[]) kin.add(k);
    return !kin.has(b);
  }
  function marry(s,a,b){
    if(!propose(s,a,b)) return false;
    s.people.get(a).spouse=b;
    s.people.get(b).spouse=a;
    return true;
  }
  function child(s,a,id){
    const p=s.people.get(a),q=s.people.get(p?.spouse);
    if(!q||p.dead||q.dead||!id||s.people.has(id)) throw Error('Invalid birth');
    const parents=[a,q.id];
    s.people.set(id,{id,clan:p.clan,born:s.day,parents,family:new Set(parents)});
    for(const x of [p,q]) x.family.add(id);
  }
  function death(s,id){
    const p=s.people.get(id);
    if(!p||p.dead) return null;
    p.dead=true;
    if(p.spouse) delete s.people.get(p.spouse).spouse;
    if(s.heads.get(p.clan)!==id) return null;
    s.heads.delete(p.clan);
    const tier=x=>x.parents.includes(id)?0:(p.family.has(x.id)||p.parents.some(id=>x.parents.includes(id)))?1:2;
    const heir=[...s.people.values()].filter(x=>!x.dead&&x.clan===p.clan&&!x.inherited)
      .sort((a,b)=>tier(a)-tier(b)||a.born-b.born||(a.id<b.id?-1:1))[0];
    if(!heir) return null;
    heir.inherited=true;
    s.heads.set(p.clan,heir.id);
    return heir.id;
  }
  const api={create,advance,age,propose,marry,child,death};
  if(typeof window!=='undefined') window.Dynasty=api;
  if(typeof module!=='undefined') module.exports=api;
})();

