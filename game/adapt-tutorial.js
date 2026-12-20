(function(Commanders,TutorialScript){
  "use strict";
  function quote(K,name){
    const entry=Commanders.entryOf(name);
    if(!entry||entry[1]!=='Common'||K.tutorialHireUsed||K.hired?.length!==1||
      !Commanders.tavernTier(K)||!Commanders.offers(K).some(o=>o.names.includes(name))) return null;
    const price=Commanders.RARITY.Common.cost;
    const cost=Math.min(price,250); // GUESS
    return {cost,credit:price-cost};
  }
  function hire(K,cmds,name){
    const offer=quote(K,name);
    if(!offer||K.res.gold<offer.cost) return {ok:false};
    const before=K.res.gold;
    K.res.gold+=offer.credit;
    try{
      const r=cmds.dispatch({type:'hire',name});
      if(r.ok) K.tutorialHireUsed=true;
      return r;
    }finally{
      if(!K.tutorialHireUsed) K.res.gold=before;
    }
  }
  function guide(S,state={},event={}){
    const done=new Set(state.completed||[]);
    const skipped=!!state.skipped||event.kind==='skip';
    const triggers={order:'army-selected',move:'army-moved',capture:'place-taken',
      city:'city-opened',build:'tavern-complete',win:'battle-won',hire:'commander-hired'};
    if(!skipped&&event.confirmed&&Object.hasOwn(triggers,event.kind)){
      if(event.kind==='move') done.add('army-selected');
      if(event.kind==='build'&&event.building==='Tavern') done.add('city-opened');
      if(event.kind!=='build'||event.building==='Tavern') done.add(triggers[event.kind]);
    }
    const completed=[...done],step=TutorialScript.next(completed,skipped);
    const army=S.armies.find(a=>a.owner==='you');
    const village=S.places.find(p=>p.kind==='village'&&p.owner==='neutral');
    const home=S.places.find(p=>p.owner==='you'&&p.kind==='castle');
    const foe=S.armies.find(a=>a.owner==='foe'&&a.role==='patrol'&&a.count<army?.count);
    const target=step&&({army,march:village,place:village,city:home,tavern:home,victory:foe,hire:home})[step.unlocks];
    return {state:{completed,skipped},done:!step,target:target?.id??null,
      hint:step&&!target?'No suitable target yet. Wait or skip.':step?.text??''};
  }
  const api={quote,hire,guide};
  if(typeof window!=="undefined") window.AdaptTutorial=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./commanders"):window.Commanders, typeof module!=="undefined"?require("./tutorial-script"):window.TutorialScript);
