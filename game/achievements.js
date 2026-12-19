(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const catalogue=[
    ['town-taken','First town'],['siege-won','Through the gates'],['empire-owned','One banner'],
    ['winter-survived','First thaw'],['unanimous-vote','Of one mind'],['army-moved','On the march'],
    ['village-taken','Village keys'],['castle-taken','Keep the keep'],['battle-won','First victory'],
    ['commander-hired','A steady hand'],['commander-assigned','Orders signed'],['farm-built','First furrow'],
    ['wall-built','Stone by stone'],['gate-built','Bar the gate'],['tavern-built','Open doors'],
    ['research-complete','A lesson learnt'],['army-trained','Ready ranks'],['caravan-arrived','Safe passage'],
    ['caravan-defended','Guard the wagons'],['scout-returned','Eyes abroad'],['ruin-cleared','Under the dust'],
    ['den-cleared','A quieter night'],['bandits-beaten','Roads reopened'],['peace-signed','Swords down'],
    ['alliance-signed','Joined shields'],['truce-signed','A pause in arms'],['trade-pact-signed','Open markets'],
    ['tribute-received','The first payment'],['pact-honoured','Word kept'],['siege-defended','Still standing'],
    ['relief-arrived','Just in time'],['flank-landed','From the side'],['retreat-survived','Live to return'],
    ['archer-victory','True aim'],['cavalry-charge','Hoofbeats'],['shieldwall-held','Shoulder to shoulder'],
    ['gate-breached','Splintered oak'],['wall-scaled','Over the top'],['wounded-healed','Back on foot'],
    ['veteran-promoted','Seasoned'],['elite-promoted','Proven steel'],['gear-equipped','Fitted for battle'],
    ['quest-complete','Promise fulfilled'],['feud-settled','Old debts settled'],['escort-complete','Home safe'],
    ['message-delivered','Seal intact'],['clue-found','A loose thread'],['lord-spared','Mercy given'],
    ['spy-returned','Quiet footsteps'],['famine-ended','Bread again'],['fire-contained','Last ember'],
    ['harvest-feast','Long tables'],['profitable-trade','In the black'],['title-earned','A new title'],
    ['heir-succeeded','The line continues'],['clan-led','At the head'],['council-convened','Take a seat'],
    ['motion-passed','Carry the vote'],['ruler-elected','Chosen by peers'],['campaign-won','Ascension']
  ].map(([event,title])=>({id:'award-'+event,title,event}));
  function evaluate({events,earned=[]}){
    const seen=new Set(events),prior=new Set(earned);
    return catalogue.filter(x=>seen.has(x.event)&&!prior.has(x.id));
  }
  const api={catalogue,evaluate};
  if(typeof window!=='undefined') window.Achievements=api;
  if(typeof module!=='undefined') module.exports=api;
})();

