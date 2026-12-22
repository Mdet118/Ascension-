(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const effects=['food','gold','morale','wood','population','garrison','renown'];
  const catalogue=[
    ['plague','winter','town',2,'Open infirmaries',{gold:-20},'Quarantine',{morale:-3}],
    ['fire','summer','town',3,'Pull down roofs',{wood:-12},'Fight the flames',{garrison:-2}],
    ['flood','spring','river',3,'Raise banks',{wood:-10},'Abandon stores',{food:-25}],
    ['drought','summer','dry',3,'Buy water',{gold:-12},'Ration grain',{food:-16,morale:-1}],
    ['bandit uprising','winter','village',2,'Send guards',{garrison:-3,renown:1},'Pay ransom',{gold:-18}],
    ['good harvest','autumn','village',4,'Fill stores',{food:40},'Hold a feast',{morale:6}],
    ['travelling bard','spring','castle',2,'Offer lodging',{gold:-4,renown:2},'Hear a song',{morale:1}],
    ['comet omen','autumn','castle',1,'Call a vigil',{morale:3},'Fund observers',{gold:-5,renown:3}]
  ].map(([kind,season,tag,weight,a,x,b,y])=>({kind,season,tag,weight,
    choices:[{label:a,effects:x},{label:b,effects:y}]}));
  function weights(place,season){
    const raw=catalogue.map(e=>e.weight*(e.season===season?2:1)*
      (place.kind===e.tag||place.tags?.includes(e.tag)?2:1));
    const sum=raw.reduce((a,b)=>a+b);
    return raw.map(w=>w/sum);
  }
  function draw(lastDay,place,day,season,rng){
    if(lastDay.get(place.id)>=day) return null;
    let roll=rng();
    const index=weights(place,season).findIndex(w=>(roll-=w)<0);
    lastDay.set(place.id,day);
    return catalogue[index<0?catalogue.length-1:index];
  }
  const api={catalogue,effects,weights,draw};
  if(typeof window!=='undefined') window.Events=api;
  if(typeof module!=='undefined') module.exports=api;
})();

