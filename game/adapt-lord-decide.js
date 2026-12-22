(function(Terrain,Kingdoms,LordDecide){
  "use strict";
  const styles={Aggressive:{B:5,A:5,M:1},Defensive:{C:5,M:5},Expansionist:{A:5,B:4},Economic:{G:5,M:4}};
  function options(S,w,k,truces=[],lord={id:k.id,personality:styles[k.style]}){
    const out=[],list=S.kingdoms.kingdoms;
    if(k.fallen) return out;
    function add(kind,score,why,place,army){
      out.push({kind,kingdom:k.id,place:place?.id,army:army?.id,score,reason:k.style+' · '+why});
    }
    // GUESS style preferences, subject to legality and LordDecide scores.
    const score=(kind,p)=>LordDecide.decide(lord,{kind:'war',place:p?.id,target:p?.owner,world:S})
      .find(x=>x.kind===kind);
    if(k.gold>=Kingdoms.ENVOY_GOLD){
      add('envoy',k.relation<0?3:0,'Improve relations with the player');
      add('economy',k.style==='Economic'?9:1,'Invest available gold in production');
    }
    for(const a of Kingdoms.myArmies(S.armies,k)){
      if(a.held||a.count<=0) continue;
      for(const p of S.places){
        if(p.owner===k.id){
          if(Terrain.reachable(w,a,p)) add('defend',score('defend',p).score+1,'Protect a reachable holding',p,a);
          continue;
        }
        if(a.count<=Kingdoms.defenceOf(p)) continue;
        const other=list.find(x=>x.id===p.owner);
        const neutral=p.owner==='neutral'&&(p.kind==='village'||p.kind==='fort'||p.kind==='town');
        const war=p.owner==='you'?Kingdoms.statusOf(k)==='War':other&&Kingdoms.relBetween(k,other)<=Kingdoms.WAR_AT;
        if(!neutral&&(!war||truces.includes(p.owner))) continue;
        if(!Terrain.reachable(w,a,p)) continue;
        const r=score('attack',p);
        if(neutral) add('expand',k.style==='Expansionist'?10:1,'Reachable free '+(p.kind==='fort'?'castle':p.kind)+' with fewer defenders',p,a);
        else add('attack',r.score,r.reason+' against a weaker garrison',p,a);
      }
    }
    return out.sort((a,b)=>b.score-a.score);
  }
  function decide(...args){return options(...args)[0]??null;}
  const api={options,decide};
  if(typeof window!=="undefined") window.AdaptLord=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./../slice/terrain"):window.Terrain, typeof module!=="undefined"?require("./kingdoms"):window.Kingdoms, typeof module!=="undefined"?require("./lord-decide"):window.LordDecide);
