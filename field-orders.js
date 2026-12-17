'use strict';

// The modal owns no simulation state. Recheck live conditions before dispatch.
function setupFieldOrders(){
  document.body.insertAdjacentHTML('beforeend',
    '<dialog id="fieldOrders" aria-labelledby="fieldTitle">'+
    '<strong id="fieldTitle"></strong><p id="fieldTarget"></p>'+
    '<div id="fieldActions"></div><p id="fieldHint" role="status"></p>'+
    '<button id="fieldCancel">Cancel</button></dialog>');
  const menu=$('fieldOrders');
  // A touch that began on the canvas can synthesize a click on a button
  // that appeared under the finger. Require a fresh press or keyboard action.
  let pressed=null;
  menu.addEventListener('pointerdown',e=>{pressed=e.target.closest('button')});
  menu.addEventListener('click',e=>{
    if(e.detail&&e.target.closest('button')!==pressed){
      e.preventDefault();e.stopImmediatePropagation();
    }
    pressed=null;
  },true);
  $('fieldCancel').onclick=()=>menu.close();
  return {close:()=>menu.close(),open(id){
    const world=s,army=selectedArmy(),band=s.frontier.band;
    const hostile=band?.id===id&&(!fogEnabled||isRegionVisible(id));
    const seen=!fogEnabled||s.frontier.known.includes(id);
    const actions=$('fieldActions'),hint=$('fieldHint');
    actions.replaceChildren();
    $('fieldTitle').textContent=forceSize(army)?armyDisplayName(army)+' · '+forceSize(army)+' troops':'No troops selected';
    $('fieldTarget').textContent='Region '+id+' · '+(hostile?'Bandits · '+band.hp+' HP':seen?s.generation?.cells[id]||'Land':'Unexplored');
    const home=capitalIndex(),at=forcePosition(army),busy=marchBusy(army);
    const engaged=!!band?.round&&engagedArmy()===army;
    const eta=seen&&worldPassable(id)&&!busy&&!hostile?marchETA(id,army):null;
    const canReturn=forceSize(army)&&(engaged||!busy)&&!!marchPath(home,army);
    const help=[];
    function action(name,available,run){
      const control=button(actions,name,()=>{
        if(!menu.open)return;
        if(s!==world||!strategic.open||army!==selectedArmy()||!run()){
          for(const b of actions.children)b.disabled=true;
          hint.textContent='Conditions changed. Cancel and choose a new order.';return;
        }
        menu.close();updateWorldView(true);
      });
      control.disabled=!available;
      control.dataset.field=name;
      if(['Line','Wedge','Square'].includes(name)){
        control.setAttribute('aria-pressed',String(!available));
        if(!available)control.textContent='✓ '+name;
      }else if(!available&&['Hold','Retreat','Move','Patrol'].includes(name)){
        control.hidden=true;
      }
    }
    if(hostile&&!band.round){
      const reason=banditBlock();
      const support=surroundSupport(id,army);
      const attack=surround=>s.frontier.band===band&&band.id===id&&!band.round&&engageBandits(id,surround);
      action('Attack',!reason,()=>attack(false));
      action('Surround',!reason&&support,()=>attack(true));
      help.push(reason||((TEST_UNLIMITED?'Free in test mode':'3 food')+' · '+(support?
        'Surround adds 2 damage while supported.':'Station a second army beside the bandits to surround.')));
    }else{
      const move=patrol=>{
        if((s.frontier.band?.id===id&&(!fogEnabled||isRegionVisible(id)))||forcePosition(army)===id)return false;
        return orderMarch(id,army,patrol);
      };
      action('Move',eta>0,()=>move(false));
      action('Patrol',eta>0,()=>move(true));
      if(s.conquest&&army&&!busy){
        const visible=fogEnabled?currentSight():mapSight();
        for(let key=1;key<=s.factions.length;key++){
          const track=rivalTrack(key,visible);
          if(!track||(id!==track.from&&id!==track.to))continue;
          const route=marchPath(pursuitGoal(army,track),army);
          action('Pursue '+conquestName(key),!!route?.length,()=>pursueRival(army,key));
          help.push('Tracks visible movement. Stops if sight is lost.');
        }
      }
      if(eta>0)help.push(journeyLabel(eta)+' to arrive. Patrol repeats until redirected.');
      else if(!busy)help.push(at===id?'Hold a destination on the map to patrol.':'No known land route.');
    }
    function stopOrReturn(retreat){
      if(engaged){
        if(s.frontier.band!==band||!band.round||engagedArmy()!==army)return false;
        withdrawBandits(band);
      }
      return orderMarch(retreat?home:forcePosition(army),army);
    }
    action('Hold',engaged||(!busy&&army?.goal!=null),()=>stopOrReturn(false));
    action('Retreat',canReturn&&(at!==home||engaged||army.goal!=null),()=>stopOrReturn(true));
    if(forceSize(army)&&!busy){
      for(const stance of ['Line','Wedge','Square']){
        action(stance,(army.formation||'Line')!==stance,()=>{
          if(marchBusy(army))return false;
          army.formation=stance;return true;
        });
      }
      help.push('Line keeps mixed ranks. Wedge boosts attack. Square boosts defense.');
    }
    if(engaged)help.push('Hold withdraws here. Retreat returns to the capital.');
    else if(!forceSize(army))help.push('Assign troops in Army first.');
    else if(busy)help.push('Army unavailable.');
    else if(army.goal!=null)help.push(army.patrolFrom!=null?'Patrolling · Hold to stop.':'Hold stops here.');
    hint.textContent=help.join(' ');
    pressed=null;menu.showModal();
  }};
}
