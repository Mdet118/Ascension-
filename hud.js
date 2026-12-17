'use strict';

// Original 24-unit line drawings. Always pair the icon with a text alternative.
const engravings={
  build:'M2 12 12 3l10 9M5 10v11h14V10M10 21v-7h4v7M15 6V3h3v6',
  realm:'M4 21V6h4v4h3V4h2v6h3V6h4v15ZM10 21v-4a2 2 0 0 1 4 0v4M12 4V1l5 1-5 1',
  people:'M8 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8ZM1 21a7 7 0 0 1 14 0ZM15 5a4 4 0 0 1 0 7m2 2a7 7 0 0 1 6 7h-5',
  military:'M12 2 3 5v6q0 7 9 11 9-4 9-11V5ZM12 5v14M6 9h12',
  research:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
  diplomacy:'M3 5l9-2 9 2M12 3v17m-5 1h10M5 5l-4 9h8ZM1 14q4 6 8 0M19 5l-4 9h8ZM15 14q4 6 8 0',
  world:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15M4 10l3-1m10 5 3-1',
  settings:'M10 2h4l1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1 2-1ZM12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z',
  Food:'M4 22 17 9M14 9q0-6 7-7-1 7-7 7ZM11 13Q6 10 10 5q4 4 1 8Zm-4 4q-5-2-2-8 4 3 2 8Zm4-4q5-3 8 1-5 4-8-1Zm-4 4q5-3 8 1-5 4-8-1Z',
  Wood:'M10 18a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 15 15 3q7-2 7 5L9 21M8 14l9-9M5 18h2',
  Stone:'M2 16l3-8 9-5 7 5 1 10-9 3-9-2ZM5 8l8 4 8-4M13 12v9M4 15l4-3',
  Gold:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM12 5l5 7-5 7-5-7Z',
  Mana:'M12 1 5 8l2 10 5 5 5-5 2-10ZM5 8h14M12 1 9 8l3 15 3-15Z',
  Day:'M12 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  pause:'M7 5h3v14H7ZM14 5h3v14h-3Z',
  zin:'M4 12h16M12 4v16',zout:'M4 12h16',
  resetview:'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16ZM12 1v6m0 10v6M1 12h6m10 0h6M11 12h2',
  panmode:'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4m12-8 4 4-4 4',
  overview:'M3 3h18v18H3ZM7 17l3-7 7-3-3 7ZM10 10l4 4',
  journalButton:'M6 18V5a3 3 0 0 1 3-3h10v16a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-2h11v2q0 3 3 3M10 7h6m-6 4h4M19 2q3 0 3 4h-3',
  fieldGuideButton:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM8 9a4 4 0 1 1 6 3q-2 1-2 3m0 2v1',
  close:'M5 5l14 14M19 5 5 19'
};
function engraving(key){
  return '<svg class="engraving" aria-hidden="true" viewBox="0 0 24 24"><path d="'+engravings[key]+'"/></svg>';
}
function iconButton(b,key,label,caption=''){
  b.title=label;
  b.setAttribute('aria-label',label);
  b.innerHTML=engraving(key);
  if(caption)b.append(document.createTextNode(caption));
}
function labelViewButton(){
  const worldOpen=strategic.open,raid=s.realm?.battle;
  const caption=worldOpen?(raid&&raid.at>=0?'City · Raid':'City'):'World';
  const b=$('viewSwitch');
  if(b.textContent!==caption||!b.firstChild?.tagName)
    iconButton(b,worldOpen?'realm':'world',worldOpen?'Return to City':'Show World',caption);
}

// Move the original buttons between layouts. There is only one set of handlers.
let miniVisible=true;
function setMini(open){
  $('navigator').hidden=!open;
  $('overview').setAttribute('aria-expanded',String(open));
  if(open)cameraApply();
}
function positionHud(on){
  const nav=$('mainnav'),world=$('viewSwitch'),settings=document.querySelector('[data-panel=settings]');
  const economy=document.querySelector('[data-panel=economy]');
  if(on){
    $('layoutHud').prepend(economy);
    economy.append($('resources'));
    $('clockControls').after(settings);
    nav.append($('researchNav'),$('diplomacyNav'),world);
    if(strategic.open&&activePanel==='build')setWorldView(false);
  }else{
    $('layoutHud').prepend($('resources'));
    nav.append(economy,settings);
    $('mapbar').prepend(world);
    $('mapbar').after($('researchNav'),$('diplomacyNav'));
  }
  setMini(on&&miniVisible&&!strategic.open);
}
function hudSetup(){
  setupArmySheet();setupReports();
  for(const key of ['zin','zout','panmode','resetview','overview','journalButton','fieldGuideButton']){
    const b=$(key);
    iconButton(b,key,b.textContent);
  }
  const research=button($('mainnav'),'',()=>{closePanel();showResearch()});
  research.id='researchNav';
  iconButton(research,'research','Research','Study');
  const diplomacy=button($('mainnav'),'',()=>{
    if(activePanel==='realm'&&$('worldpanel').open){closePanel();return}
    openPanel('realm');
    $('worldpanel').open=true;worldRender();
    $('worldpanel').scrollIntoView({block:'nearest'});
  });
  diplomacy.id='diplomacyNav';
  iconButton(diplomacy,'diplomacy','Diplomacy','Envoys');
  labelViewButton();
  positionHud(false);
  const badge=document.createElement('div');
  badge.id='realmBadge';
  badge.innerHTML=engraving('realm')+'<span></span>';
  $('layoutHud').prepend(badge);
  const mini=$('minimap');
  mini.tabIndex=0;mini.setAttribute('role','group');
  mini.setAttribute('aria-label','City minimap. Arrow keys move the camera. Home recenters.');
  mini.addEventListener('keydown',e=>{
    const offset={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
    if(e.key==='Home'){e.preventDefault();resetCamera()}
    if(!offset)return;
    e.preventDefault();
    camera.x+=offset[0]*$('map').offsetWidth*camera.z/cityWidth;
    camera.y+=offset[1]*$('map').offsetHeight*camera.z/cityRows();
    cameraApply();
  });
}

function addDisclosure(container,title){
  const collapse=button(container,'Collapse',()=>{
    const folded=container.classList.toggle('folded');
    collapse.textContent=folded?'Expand':'Collapse';
    collapse.setAttribute('aria-expanded',String(!folded));
  });
  collapse.className='disclosure';
  collapse.setAttribute('aria-label',title);
  collapse.setAttribute('aria-expanded','true');
  container.classList.remove('folded');
}

function updateStandings(){
  const box=$('campaignStandings');
  if(!box)return;
  box.hidden=!s.conquest;
  if(!box.open||box.hidden)return;
  const rows=campaignStandings(s.conquest,s.factions.length);
  const list=box.lastElementChild;
  const lines=rows.map(({key,land,percent,needed},i)=>{
    const name=key?conquestName(key):'You';
    return (i+1)+'. '+name+' · '+percent.toFixed(1)+'% · '+land+' regions · '+needed+' to win';
  });
  const label='Your rank · '+(rows.findIndex(r=>r.key===0)+1)+' of '+rows.length;
  const value=[label,...lines].join('\n');
  if(list.textContent!==value)list.textContent=value;
}
function setupArmySheet(){
  const ranks=document.createElement('details');
  ranks.id='campaignStandings';
  ranks.innerHTML='<summary>Territory rankings · 80% to win</summary><div style="white-space:pre-line;max-height:40vh;overflow:auto;line-height:1.8"></div>';
  ranks.ontoggle=updateStandings;
  $('muster').before(ranks);
  updateStandings();
  const box=document.createElement('section');
  box.id='armySheet';
  $('muster').before(box);
  const summary=document.createElement('strong');
  summary.id='forceTitle';
  box.append(summary);
  addDisclosure(box,'Army details');
  const detail=document.createElement('p');
  detail.id='forceDetail';box.append(detail);
  button(box,'Manage armies',showArmyManagement);
  button(box,'Next army',()=>{selectNextArmy();syncArmySheet()}).id='nextForce';
  button(box,'Show on World',()=>{
    const a=selectedArmy();
    if(!a)return;
    closePanel();setWorldView(true);
    const id=forcePosition(a),n=worldWidth();
    strategic.x=id%n+.5;strategic.y=Math.floor(id/n)+.5;strategic.pending=null;
    visitRegion(id);
    updateWorldView(true);
  }).id='locateForce';
}
function syncArmySheet(){
  if(!$('armySheet'))return;
  const armies=s.frontier?.armies||[];
  const a=armies.find(unit=>unit.id===strategic.armyId)||armies[0];
  const title=a?armyDisplayName(a)+' · Level '+a.level+' · '+forceSize(a)+'/'+commanderCapacity(a):'Capital reserves';
  const detail=a?Object.entries(a.units).map(([name,n])=>name+' '+n).join(' · ')+
    (a.goal!=null?' · Marching to '+a.goal:forcePosition(a)===capitalIndex()?' · At home':' · Region '+forcePosition(a)):
    'Create a command at the Town Hall to lead your reserves.';
  if($('forceTitle').textContent!==title)$('forceTitle').textContent=title;
  if($('forceDetail').textContent!==detail)$('forceDetail').textContent=detail;
  $('nextForce').hidden=armies.length<2;
  $('locateForce').hidden=!a||!forceSize(a);
}

// Paint only on terrain/building changes. The camera rectangle is a separate
// element that can move without redrawing this small texture.
let lastMini;
function miniTerrain(){
  const key=s.tiles.map(t=>t.building||t.terrain).join('|');
  if(lastMini===key)return;
  lastMini=key;
  const size=16,canvas=document.createElement('canvas');
  canvas.width=cityWidth*size;canvas.height=cityRows()*size;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#899458';ctx.fillRect(0,0,canvas.width,canvas.height);
  for(const [i,t] of s.tiles.entries()){
    const x=tileColumn(i)*size+8,y=tileRow(i)*size+8;
    ctx.save();ctx.translate(x,y);
    for(let j=0;j<5;j++){
      ctx.fillStyle=j%2?'#54603940':'#e6c88733';
      ctx.fillRect((i*7+j*3)%15-8,(i*3+j*7)%15-8,3,3);
    }
    if(t.terrain==='water'||['Road','Wall','Gate'].includes(t.building)){
      const river=t.terrain==='water',road=t.building==='Road';
      ctx.lineCap='round';ctx.lineWidth=river?14:5;
      ctx.strokeStyle=river?'#477c89':road?'#ebd297':'#54493a';
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.1,0);
      for(const n of neighbors(i)){
        const match=river?s.tiles[n].terrain==='water':road?s.tiles[n].building==='Road':walls.includes(s.tiles[n].building);
        if(!match)continue;
        ctx.moveTo(0,0);ctx.lineTo((tileColumn(n)-tileColumn(i))*size,(tileRow(n)-tileRow(i))*size);
      }
      ctx.stroke();
    }else if(t.building){
      ctx.fillStyle='#4d372a';ctx.fillRect(-6,-5,12,12);
      ctx.fillStyle=t.building==='Hall'?'#ffea95':'#dfa66c';ctx.fillRect(-5,-6,10,10);
    }else if(t.terrain==='forest'||t.terrain==='rock'){
      ctx.fillStyle=t.terrain==='forest'?'#334a34':'#595e59';
      ctx.fill(new Path2D('M-9 6L-3-6 0-1 4-8 10 6Z'));
      ctx.fillStyle=t.terrain==='forest'?'#4a683b':'#c2c1ab';
      ctx.fill(new Path2D('M-9 6L-3-6 -5 6ZM-2 6L4-8 2 6Z'));
    }
    ctx.restore();
  }
  $('minimap').style.backgroundImage='url('+canvas.toDataURL()+')';
}

function setupReports(){
  const level=document.createElement('select');
  level.id='eventLevel';level.setAttribute('aria-label','Event priority');
  for(const [label,key] of [['All priorities',''],['Alerts','alert'],['Reports','report']])
    level.add(new Option(label,key));
  level.onchange=journalRows;
  $('eventKind').after(level);
}
function eventPriority(event){
  return event.kind==='Raids'||/shortage|starv|breach|lost|fell to/i.test(event.message)?'alert':'report';
}

function commandSnapshot(){
  return JSON.stringify([s.realm.units,s.frontier.armies,s.frontier.band?.round>0]);
}
function professionDetail([name,resource,amount]){
  const workers=s.people.filter(p=>p.post===name&&!p.service&&p.job!=='Builder').length;
  return workers+' workers across the kingdom · Base output per worker '+amount+' '+resource+' per tick.';
}
function syncDetails(){
  const roster=$('commanderDialog');
  if(roster?.open&&roster.dataset.snapshot!==commandSnapshot()){
    const buttons=Array.from(roster.querySelectorAll('button'));
    const focus=buttons.indexOf(document.activeElement),scroll=roster.scrollTop;
    showArmyManagement();
    if(focus>=0)roster.querySelectorAll('button')[focus]?.focus({preventScroll:true});
    roster.scrollTop=scroll;
  }
  const d=$('buildingOverview');
  if(!d?.open)return;
  const i=Number(d.dataset.site),t=s.tiles[i];
  if(!t?.building)return d.close();
  if(d.dataset.queued==='true'){
    if(!t.remaining){
      const folded=d.classList.contains('folded');
      showBuilding(i,d.dataset.quick==='true');
      if(folded)d.querySelector('.disclosure')?.click();
      return;
    }
    $('buildingState').textContent=buildingPurpose(t.building)+' · '+t.remaining+' work ticks remaining.';
  }
  if($('professionDetail')){
    const text=professionDetail(production.find(r=>r[0]===t.building));
    if($('professionDetail').textContent!==text)$('professionDetail').textContent=text;
  }
}
