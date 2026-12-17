'use strict';
// Incoming-attack warning. The warning is derived from existing raid and siege
// state on every refresh, so it adds nothing to saves. When an attack is
// coming it flashes the screen border, offers a jump to where the attack is
// coming from, and sends citizens home (visual only; production is untouched).

const attackCompass=['north','north-east','east','south-east','south','south-west','west','north-west'];
// dx grows east and dy grows south, as on both the city grid and the world grid.
function attackCompassPoint(dx,dy){
  if(!dx&&!dy)return '';
  const bearing=(Math.atan2(dx,-dy)*180/Math.PI+360)%360;
  return attackCompass[Math.round(bearing/45)%8];
}

// geo = {hall, column(i), row(i), capital, worldWidth, visible(i)}. Returns the
// most urgent threat to the capital or null. Never mutates the world.
function attackAlertState(world,geo){
  if(!world||!geo)return null;
  const visible=geo.visible||(()=>true),found=[];
  const q=world.realm,b=q?.battle;
  // A drill is only practice: no flashing border, no warning, nobody runs home.
  if(b&&!b.done&&!b.drill){
    const at=Number.isInteger(b.at)&&b.at>=0?b.at:null;
    const direction=at!==null&&geo.hall>=0?attackCompassPoint(geo.column(at)-geo.column(geo.hall),geo.row(at)-geo.row(geo.hall)):'';
    const forming=b.round<=(b.musterUntil||0);
    found.push({
      kind:'raid',phase:forming?'forming':'attacking',priority:forming?1:2,direction,shelter:true,
      key:'raid:'+(q.raids??0)+':'+(forming?'forming':'attacking'),
      target:at===null?null:{view:'city',tile:at},
      title:forming?'Raiders gathering!':'Raiders attacking!',
      detail:direction?'The enemy is coming from the '+direction+' of your city.':'The enemy is at your walls.',
      countdown:forming&&Number.isFinite(b.fight?.muster)&&b.fight.muster>0?Math.ceil(b.fight.muster):0
    });
  }
  const war=world.conquest;
  if(war&&Number.isInteger(geo.capital)&&geo.capital>=0&&geo.worldWidth>0){
    const n=geo.worldWidth;
    for(const m of war.marches||[]){
      // Only rival armies bound for the player's capital. Land value 0 is the player.
      if(m.id!==geo.capital||!(m.key>0)||war.land?.[m.id]!==0)continue;
      const assault=m.def===0;
      // An army still hidden by fog of war stays hidden; one at the gates cannot be.
      if(!assault&&!visible(m.from))continue;
      const direction=attackCompassPoint(m.from%n-geo.capital%n,Math.floor(m.from/n)-Math.floor(geo.capital/n));
      const hours=Math.max(0,(m.eta??0)-(world.tick??0));
      const phase=assault?'assault':'marching';
      found.push({
        kind:'siege',phase,priority:assault?3:0,direction,shelter:assault||hours<=6,
        key:'siege:'+m.key+':'+m.from+':'+m.id+':'+phase,
        target:assault?(geo.hall>=0?{view:'city',tile:geo.hall}:null):{view:'world',tile:m.from},
        title:assault?'Your capital is under siege!':'Rival army approaching!',
        detail:assault?'The enemy has reached your gates'+(direction?' from the '+direction:'')+'.'
          :'A rival army is marching'+(direction?' from the '+direction:'')+', arriving in about '+hours+'h.'
      });
    }
  }
  if(!found.length)return null;
  return found.sort((a,c)=>c.priority-a.priority)[0];
}

if(typeof module!=='undefined')module.exports={attackCompassPoint,attackAlertState};

// ---- Browser wiring below. Nothing here runs when the file is required by tests. ----
let attackCurrent=null,attackShownKey=null,attackUI=null;

function attackShelter(){return !!attackCurrent?.shelter}

function attackGeometry(){
  let visible=()=>true;
  if(typeof fogEnabled!=='undefined'&&fogEnabled&&typeof currentSight==='function'){
    const seen=currentSight();visible=i=>seen.has(i);
  }
  return {hall:hallSite(),column:i=>tileColumn(i),row:i=>tileRow(i),capital:capitalIndex(),worldWidth:worldWidth(),visible};
}

function attackAlertUI(){
  if(attackUI)return attackUI;
  const flash=document.createElement('div');flash.id='attackFlash';flash.setAttribute('aria-hidden','true');
  const box=document.createElement('div');box.id='attackAlert';box.setAttribute('role','alert');box.hidden=true;
  const title=document.createElement('strong'),detail=document.createElement('span'),actions=document.createElement('div');
  actions.className='actions';
  const show=document.createElement('button'),close=document.createElement('button');
  show.type=close.type='button';show.textContent='Show me';close.textContent='Dismiss';close.className='secondary';
  show.onclick=showAttack;close.onclick=()=>{box.hidden=true};
  actions.append(show,close);box.append(title,detail,actions);
  document.body.append(flash,box);
  return attackUI={flash,box,title,detail,show};
}

function showAttack(){
  const target=attackCurrent?.target;if(!target)return;
  if(target.view==='city'){
    if(typeof battleEnter==='function'&&realm().battle?.fight){battleEnter();document.getElementById('attackAlert').hidden=true;return}
    setWorldView(false);
    const v=$('viewport'),m=$('map');
    camera.z=Math.max(2,camera.z);
    camera.x=v.clientWidth/2-(tileColumn(target.tile)+.5)*m.offsetWidth*camera.z/cityWidth;
    camera.y=v.clientHeight/2-(tileRow(target.tile)+.5)*m.offsetHeight*camera.z/cityRows();
    cameraApply();
  }else{
    setWorldView(true);
    const n=worldWidth();
    Object.assign(strategic,{x:target.tile%n+.5,y:Math.floor(target.tile/n)+.5});
    if(typeof chart!=='undefined')chart.selected=target.tile;
    updateWorldView(true);
  }
  attackAlertUI().box.hidden=true;
}

// Called from stats() after every tick or load. Must never break the game loop.
function updateAttackAlert(){
  let state=null;
  try{state=attackAlertState(s,attackGeometry())}catch{state=null}
  attackCurrent=state;
  const ui=attackAlertUI();
  document.body.classList.toggle('under-attack',!!state);
  if(!state){attackShownKey=null;ui.box.hidden=true;return}
  if(state.key!==attackShownKey){
    attackShownKey=state.key;
    ui.title.textContent=state.title;ui.detail.textContent=state.detail;
    ui.show.hidden=!state.target;ui.box.hidden=false;
    // Restart the flash for each new warning; a steady red border remains while the threat lasts.
    ui.flash.classList.remove('flash');void ui.flash.offsetWidth;ui.flash.classList.add('flash');
  }
  // While the raiders form up, say how long until the fight starts.
  if(state.countdown>0)ui.detail.textContent=state.detail+' Battle starts in '+Math.floor(state.countdown/60)+':'+String(state.countdown%60).padStart(2,'0')+'.';
  else if(state.key===attackShownKey)ui.detail.textContent=state.detail;
}

// Visual only: run a citizen from their work spot to their home, then they stay indoors.
function shelterFigure(figure,route,id){
  figure.classList.add('sheltering');
  const last=route.length-1;
  if(quietMotion.matches||last<1){figure.style.transform=crewPosition(route.at(-1));figure.style.opacity='0';return}
  const frames=route.map((tile,k)=>({transform:crewPosition(tile),opacity:1,offset:.9*k/last}));
  frames.push({transform:crewPosition(route.at(-1)),opacity:0,offset:1});
  figure.animate(frames,{duration:Math.max(1200,420*last),delay:(id%5)*140,fill:'both',easing:'linear'});
  [...figure.querySelectorAll('.citizen-leg')].forEach((leg,phase)=>{
    leg.style.transformOrigin=(phase?'36px':'29px')+' 40px';
    leg.animate([{transform:'rotate(-14deg)'},{transform:'rotate(14deg)'}],
      {duration:220,iterations:Infinity,direction:'alternate',easing:'ease-in-out',delay:phase?-220:0});
  });
}
