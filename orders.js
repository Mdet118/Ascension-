'use strict';

// One army and one active raid. The destination is a stable capital index.
function canMarch(from,to){
  return Number.isInteger(to)&&!!s.tiles[to]&&s.tiles[to].terrain!=='water'&&
    (!walls.includes(s.tiles[to].building)||s.tiles[to].building==='Gate')&&
    (from===to||route(from,to,true).length>1);
}

function canSurround(q,b){
  if(q.order!=='Surround'||Object.values(localRaidTroops()).reduce((a,n)=>a+n,0)<2||b.at<0)return false;
  const adjacent=neighbors(b.at);
  return raidContact(b)&&
    adjacent.filter(i=>s.tiles[i].terrain!=='water'&&!walls.includes(s.tiles[i].building)).length>=2;
}

function setupOrders(){
  const menu=$('armyMenu');
  const actions=[['Attack','Intercept'],['Surround','Surround'],['Hold','Hold'],
    ['Move','Move'],['Defend Hall','Defend Hall']];
  for(const [name,order] of actions){
    const control=button($('armyActions'),name,()=>{
      if(!menu.open||!realm().army)return;
      if(order==='Move'&&!canMarch(armyOrigin(),menu.site)){refreshOrders();return}
      menu.close();
      if(order==='Move')realm().destination=menu.site;
      setArmyOrder(order);
      say(name+' · '+(realm().battle&&!realm().battle.done?'Next round':'Next raid'));
    });
    control.dataset.order=order;
  }
  $('dismissOrders').onclick=()=>menu.close();
  menu.addEventListener('click',e=>{if(e.target===menu)menu.close()});
}

function armyOrigin(){
  const b=realm().battle;
  return b&&!b.done?b.home:hallSite();
}

function refreshOrders(){
  const menu=$('armyMenu');
  if(!menu.open)return;
  const q=realm(),live=q.battle&&!q.battle.done,site=menu.site;
  const reachable=canMarch(armyOrigin(),site);
  const hint=!q.army?'Recruit troops in Military first.':
    !reachable?'Move unavailable here. Choose reachable land.':
    q.army<2?'Surround needs at least two troops.':'Attack pursues raiders. Surround slows them on contact.';
  const text=q.army+' troops · '+(live?'Next round':'Next raid')+' · '+(site%cityWidth+1)+', '+(tileRow(site)+1)+'\n'+hint;
  if($('armyHint').textContent!==text)$('armyHint').textContent=text;
  for(const b of $('armyActions').children){
    const order=b.dataset.order;
    b.disabled=!q.army||(order==='Move'&&!reachable)||(order==='Surround'&&q.army<2);
    b.setAttribute('aria-pressed',String((q.order||'Intercept')===order));
  }
}

function holdForOrders(g,view){
  if(g.start<0||placing||plan.length||pendingSite!==null)return;
  g.hold=setTimeout(()=>{
    if(gesture!==g||g.moving||strategic.open||document.querySelector('dialog[open]'))return;
    g.command=true;
    const menu=$('armyMenu');
    menu.site=g.start;
    const r=view.getBoundingClientRect();
    menu.showModal();
    refreshOrders();
    menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-6,r.left+g.x-menu.offsetWidth/2))+'px';
    menu.style.top=Math.max(6,Math.min(innerHeight-menu.offsetHeight-6,r.top+g.y-menu.offsetHeight/2))+'px';
  },500);
}
