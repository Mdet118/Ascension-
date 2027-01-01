(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const mix={muted:false,master:0.8,ui:0.5,battle:0.75,economy:0.6,orders:0.65,music:0.35};
  const groups={
   ui:{tap:'tap select open close back confirm cancel zoom panEnd atlas locate fitWorld capital fog setSpeed pause resume save load newGame settings mute volume guest kingdom clan lord research setTax scout inspect enterCity leaveCity skip collect move demolish'},
   orders:{march:'move halt drawPath reroute patrol withdraw retreat reinforce sendScout rush',
   horn:'assign formArmy leadArmy declareWar rally muster startBattle intercept siege defend'},
   economy:{coin:'hire trade envoy pay tribute raid loot buy sell',
   building:'works build upgrade hurry train forge constructionDone researchDone trainingDone repair tavernRefresh clear clearStop'},
   battle:{sword:'attack duel melee flank block',arrows:'volley',charge:'charge',
   impact:'gateHit wallHit breach',victory:'victory capture',defeat:'defeat rout'}
  };
  const actions={};
  for(const [group,table] of Object.entries(groups)) for(const [sound,list] of Object.entries(table))
    for(const action of list.split(' ')) actions[action]={group,sound};
  function cue(action,settings={}){
    const config={...mix,...settings};
    if(!Object.hasOwn(actions,action)||config.muted) return null;
    const {group,sound}=actions[action];
    return {sound,group,gain:Math.max(0,Math.min(1,config.master*config[group]))};
  }
  const api={actions,mix,cue};
  if(typeof window!=='undefined') window.SoundMap=api;
  if(typeof module!=='undefined') module.exports=api;
})();

