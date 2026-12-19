'use strict';
// UI state is independent of the world, saves and the simulation clock.
const panels=[
  ['build','Build'],['realm','Kingdom'],['people','Citizens'],
  ['military','Army'],['economy','Economy'],['settings','Settings']
];
const sheets=['journal','fieldGuide'];
let activePanel=null,placing=false,classicPreview=false;
const mapFirst=()=>document.body.classList.contains('map-first');

function openPanel(id){
  if(id!==null&&!panels.some(([key])=>key===id)&&!sheets.includes(id))return;
  if(id==='build'||id==='fieldGuide')setWorldView(false);
  activePanel=id;
  for(const [key] of panels)$('panel-'+key).hidden=key!==id;
  for(const b of document.querySelectorAll('[data-panel]')){
    const shown=b.dataset.panel===id;
    b.classList.toggle('active',shown);
    b.setAttribute('aria-expanded',String(shown));
  }
  if(mapFirst()){
    for(const key of sheets){
      $(key).open=id===key;
      $(key+'Button').setAttribute('aria-expanded',String(id===key));
    }
    document.body.classList.toggle('sheet-open',id!==null);
  }
  if(id==='military')syncArmySheet();
  if(id==='people')$('citizens').open=true;
  for(const [key] of panels){const close=$('panel-'+key).querySelector('.sheet-close');if(close)close.hidden=!mapFirst();}
  if(id==='journal')journalRows();
  refreshCatalog(netRates);
}
function closePanel(){openPanel(null)}
function togglePanel(id){openPanel(activePanel===id?null:id)}
function armTool(){
  setWorldView(false);
  placing=true;
  document.body.classList.add('city-placement-active');
  $('finishBuild').textContent=selected+' · Done';
  $('finishBuild').hidden=false;
}
function disarmTool(){
  placing=false;
  document.body.classList.remove('city-placement-active');
  clearPlan();
  setPan(false);
  $('finishBuild').hidden=true;
  $('map').querySelector('.inspected')?.classList.remove('inspected');
}
// The game runs in real time. Faster clocks exist only in free testing mode.
function speedsAllowed(){return typeof TEST_UNLIMITED!=='undefined'&&TEST_UNLIMITED}
function syncSpeedButtons(){
  const allowed=speedsAllowed();
  for(const b of document.querySelectorAll('#controls button,#clockControls button,#townClock button')){
    const rate=Number(b.dataset.speed??b.dataset.rate??(/^(\d)×$/.exec(b.textContent)||[])[1]);
    if(rate>1)b.hidden=!allowed;
  }
}
function setSpeed(value){simCommands.dispatch({type:'setSpeed',value},{tick:s.tick})}
function applySpeed(value){
  if(value>1&&!speedsAllowed())value=1;
  speed=value;
  updateGuide();crewSpeed();syncHud();
  $('map').classList.toggle('still',!speed);
  for(const a of $('battleoverlay').getAnimations({subtree:true}))a.playbackRate=speed;
  say(speed?'Speed '+speed+'×':'Paused');
}
function syncHud(){
  const hud=$('layoutHud');
  if(!hud)return;
  const name=$('realmBadge')?.lastChild;
  if(name&&name.textContent!==(s.kingdom?.name||'Ascension'))name.textContent=s.kingdom?.name||'Ascension';
  if(activePanel==='military')syncArmySheet();
  syncDetails();
  const values=[s.r.food,s.r.wood,s.r.stone,s.r.gold,realm().mana,s.pop,1+Math.floor(s.tick/24)];
  for(const [i,node] of Array.from($('resources').children).entries()){
    const value=i<5?resourceLabel(values[i]):String(values[i]);
    const text=String(value);
    if(node.dataset.amount===text)continue;
    node.dataset.amount=text;
    node.setAttribute('aria-label',node.title+' '+text);
    node.lastChild.nodeValue=(i===6?'Day ':'')+(Number(value)>=10000?Intl.NumberFormat('en',{notation:'compact'}).format(value):text);
  }
  syncSpeedButtons();
  for(const b of hud.querySelectorAll('[data-speed]')){
    const on=Number(b.dataset.speed)===speed;
    b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
  }
  const time=speed?speed+'×':'Paused';
  if($('timeLabel').textContent!==time)$('timeLabel').textContent=time;
}
let lastView;
function rememberCamera(){
  const v=$('viewport'),m=$('map');
  lastView={width:v.clientWidth,height:v.clientHeight,size:m.offsetWidth};
}
function resetCamera(centerHall=false){
  const v=$('viewport'),m=$('map');
  camera.z=1;
  camera.x=mapFirst()?(v.clientWidth-m.offsetWidth)/2:0;
  camera.y=mapFirst()?(v.clientHeight-m.offsetHeight)/2:0;
  if(centerHall && mapFirst()){
    camera.x=v.clientWidth/2-(tileColumn(hallSite())+.5)*m.offsetWidth/cityWidth;
    camera.y=v.clientHeight/2-(tileRow(hallSite())+.5)*m.offsetHeight/cityRows();
  }
  cameraApply();
}
function resizeCamera(){
  const v=$('viewport'),m=$('map');
  if(lastView?.size){
    const ratio=m.offsetWidth/lastView.size;
    camera.x=v.clientWidth/2-(lastView.width/2-camera.x)*ratio;
    camera.y=v.clientHeight/2-(lastView.height/2-camera.y)*ratio;
  }
  cameraApply();
}
function setLayout(on){
  if(mapFirst()===on)return;
  const previous=activePanel;
  if(on)classicPreview=$('previewMode').checked;
  if(!on&&!classicPreview)cancelSite();
  $('previewMode').checked=on||classicPreview;
  $('previewMode').disabled=on;
  document.body.classList.toggle('map-first',on);
  positionHud(on);
  $('layoutToggle').textContent=on?'Classic layout':'Map-first preview';
  $('layoutToggle').setAttribute('aria-pressed',String(on));
  if(on){
    closePanel();
    window.scrollTo(0,0);
    say(placing?selected+' selected. Tap Done to inspect.':'Tap to inspect, drag to pan or choose Build.');
  }else{
    document.body.classList.remove('sheet-open');
    openPanel(panels.some(([key])=>key===previous)?previous:'build');
  }
  if(camera.z===1&&camera.x===0&&camera.y===0)resetCamera();
  else resizeCamera();
  syncHud();
}
function mainNav(){
  const nav=$('mainnav');
  nav.insertAdjacentHTML('afterend','<div id="panel-military" class="gamepanel" hidden><h3>Military</h3></div>');
  $('panel-military').append($('muster'));
  for(const [key,title] of panels){const p=$('panel-'+key),close=button(p,'Close '+title,()=>{closePanel();document.querySelector('[data-panel="'+key+'"]')?.focus({preventScroll:true})});iconButton(close,'close','Close '+title);close.className='sheet-close';close.hidden=true;p.prepend(close)}
  for(const [key,title] of panels){
    const b=button(nav,'',()=>mapFirst()?togglePanel(key):openPanel(key));
    iconButton(b,key==='economy'?'Gold':key,title,title);
    b.dataset.panel=key;b.setAttribute('aria-controls','panel-'+key);
  }
  $('stats').insertAdjacentHTML('afterend',
    '<div id="layoutHud"><div id="resources"></div><button id="layoutToggle">Map-first preview</button>'+
    '<div id="clockControls" role="group" aria-label="Simulation speed"><span id="timeLabel"></span></div></div>');
  for(const name of ['Food','Wood','Stone','Gold','Mana','Population','Day']){
    const item=document.createElement('span');
    item.title=name;
    item.innerHTML=engraving(name==='Population'?'people':name);
    item.append(document.createTextNode(''));$('resources').append(item);
  }
  for(const value of [0,1,3,6]){
    const b=button($('clockControls'),value?value+'×':'Pause',()=>setSpeed(value));
    if(!value)iconButton(b,'pause','Pause');
    b.dataset.speed=value;
  }
  $('layoutToggle').onclick=()=>setLayout(!mapFirst());
  const classic=button($('panel-settings'),'Use Classic layout',()=>setLayout(false));
  classic.id='classicLayout';$('panel-settings').prepend(classic);
  const done=button($('mapbar'),'Done',()=>{disarmTool();say('Tap to inspect or drag to move.');});
  done.id='finishBuild';done.hidden=true;
  for(const key of sheets){
    const b=button($('mapbar'),key==='journal'?'Log':'Guide',()=>togglePanel(key));
    b.id=key+'Button';b.setAttribute('aria-controls',key);
    $(key).querySelector('summary').addEventListener('click',ev=>{
      if(mapFirst()){ev.preventDefault();togglePanel(key)}
    });
  }
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'&&!document.querySelector('dialog[open]')&&mapFirst()){
      if(activePanel)closePanel();else disarmTool();
    }
  });
  new ResizeObserver(resizeCamera).observe($('viewport'));
  new ResizeObserver(([entry])=>{
    document.querySelector('main').style.setProperty('--bar-height',Math.ceil(entry.contentRect.height)+'px');
  }).observe($('mapbar'));
  openPanel('build');
  syncHud();
}
