(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const steps=[
    ['army-selected','ready','army','Tap your blue army. Your first commander is already with it.'],
    ['army-moved','army','march','Tap open ground near the village. Watch your banner move.'],
    ['place-taken','march','place','March onto the marked village. Stay until your banner flies.'],
    ['city-opened','place','city','Tap your home castle to enter it.'],
    ['tavern-complete','city','tavern','Choose an open plot and build a Tavern.'],
    ['battle-won','tavern','victory','Return to the map. Select your army and tap the weaker patrol. Win the fight.'],
    ['commander-hired','victory','hire','Open the Tavern in your castle. Check the price and hire a commander.']
  ].map(([trigger,requires,unlocks,text])=>({trigger,requires,unlocks,text,highlight:'c',skip:'already-done-or-opt-out'}));
  function next(completed,optOut=false){
    return optOut?null:steps.find(s=>!completed.includes(s.trigger))||null;
  }
  const api={steps,next};
  if(typeof window!=='undefined') window.TutorialScript=api;
  if(typeof module!=='undefined') module.exports=api;
})();

