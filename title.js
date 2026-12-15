'use strict';

function raidDifficulty(q){
  return q.hard?'Hard':s.kingdom?.difficulty||'Normal';
}

function applyKingdom(){
  const testing=s.kingdom?.testing??defaultTesting;
  if(TEST_UNLIMITED!==testing){
    TEST_UNLIMITED=TEST_RECRUIT=testing;
    $('muster').replaceChildren();
    tools();
    describeTool(selected);
  }
  $('kingdomBanner').textContent=s.kingdom?.name||'';
  document.body.style.setProperty('--banner',s.kingdom?.color||'#e4b75b');
}

// Temporary owner-requested starting city. Remove this call to restore the
// original four-citizen start. Never mutate a loaded save.
function premadeTestingCity(world){
  const w=cityWidth,h=cityRows(world),put=(x,y,building,level=1)=>{
    const i=y*w+x;if(i===cityHall&&building!=='Hall')throw Error('Hall overlap');
    world.tiles[i]={terrain:'grass',building,...(level>1?{level}:{})};
  };
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)world.tiles[y*w+x]={terrain:'grass',building:null};
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    if(x===1||x===w-2||y===1||y===h-2){
      put(x,y,(x===6&&(y===1||y===h-2))||(y===12&&(x===1||x===w-2))?'Gate':(x===1||x===w-2)&&(y===1||y===h-2)?'Watchtower':'Wall',2);
    }
  }
  put(6,6,'Hall',3);
  // Demonstrate actual four-cell zones instead of dense individual buildings.
  function zone(x,y,type,level){
    const i=y*w+x,cells=districtPlotCells(i,w,world.tiles.length);
    if(cells.length!==4||cells.some(j=>world.tiles[j].building||world.tiles[j].districtOwner!=null||battlefieldEdge(j,world.tiles.length,w)))throw Error('Testing zone overlap');
    put(x,y,type,level);reserveDistrictPlot(world.tiles,i,w);
  }
  for(const y of [2,4,8,10])for(const x of [2,7])zone(x,y,'House',3);
  for(const x of [2,7])zone(x,13,'Barracks',3);
  for(const y of [16,18,20])for(const x of [2,7])zone(x,y,'Farm',3);
  // Leave the central lane and several cross streets open.
  const slots=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>i+lo).flatMap(y=>[5,y%2===0?4:9].map(x=>[x,y])).filter(([x,y])=>![6,7,12,15].includes(y)&&!world.tiles[y*w+x].building&&world.tiles[y*w+x].districtOwner==null);
  function addServices(cells,plan){
    for(const [type,n,level] of plan)for(let j=0;j<n;j++){
      const cell=cells.shift();if(!cell)throw Error('Testing district full');put(...cell,type,level);
    }
  }
  addServices(slots(2,11),[['Well',2,1],['Garden',2,1],['Inn',2,2],['Clinic',2,1]]);
  addServices(slots(8,21),[['Stable',1,2],['Forge',1,2],['Academy',1,2],['Mage Tower',1,2],['Temple',1,2],['Scout Post',1,1],['Trade Post',2,2],['Warehouse',2,2],['Lumbermill',2,2],['Quarry',2,2],['Mine',2,2]]);
  world.pop=112;world.r={wood:1200,stone:1200,food:1500,gold:1000};
  const units={Guard:10,Archer:8,Cavalry:4,Mage:2},at=(world.generation.size+1)*world.generation.size/2;
  world.realm={army:24,units,xp:0,style:'Magic',explored:0,relations:0,outposts:0,hard:world.kingdom.difficulty==='Hard',mana:100,ward:0,last:'Testing city ready.'};
  const services=Object.entries(units).flatMap(([name,n])=>Array(n).fill(name));
  world.people=Array.from({length:world.pop},(_,id)=>({id,name:'Citizen '+(id+1),trait:['Hardworking','Curious','Brave','Patient','Resourceful'][id%5],age:18+id%35,health:100,mood:80,...(services[id]?{service:services[id]}:{})}));
  world.nextPerson=world.pop;
  world.frontier={position:at,known:[at],towns:[],armies:[
    {id:1,level:2,victories:0,armyAt:at,units:{Guard:5,Archer:3,Cavalry:2,Mage:0}},
    {id:2,level:2,victories:0,armyAt:at,units:{Guard:3,Archer:3,Cavalry:1,Mage:1}},
    {id:3,level:2,victories:0,armyAt:at,units:{Guard:2,Archer:2,Cavalry:1,Mage:1}}
  ]};
  return world;
}

function foundKingdom(initial){
  const world=fresh($('seed').value,Number($('worldSize').value),Number($('kingdoms').value));
  world.kingdom={
    name:$('kingdomName').value.trim()||'Dawnmere',
    color:$('bannerColor').value,
    difficulty:$('difficulty').value,
    testing:$('devMode').checked
  };
  // The guide teaches construction. The premade city already meets its goals.
  const guide=$('startGuide').checked;
  enterWorld(guide?world:premadeTestingCity(world),initial,guide);
}

function enterWorld(next,initial,guide=false,sourceRaw=null){
  if(!replaceSettlement(next,initial,sourceRaw))return false;
  if(initial){
    $('newHint').before($('worldFields'));
    $('titleScreen').close();
    setLayout($('startMap').checked);
    window.scrollTo(0,0);
  }
  resetCamera(guide);
  if(guide){
    startTutorial();
    if(mapFirst())openPanel('fieldGuide');
    else{
      $('fieldGuide').open=true;
      $('fieldGuide').scrollIntoView({block:'center'});
    }
  }
  return true;
}

function titlePage(id){
  for(const section of $('titleCard').querySelectorAll('section'))section.hidden=section.id!==id;
  $('titleBack').hidden=id==='titleHome';
  $('titleScreen').classList.toggle('inside',id!=='titleHome');
  $('titleScreen').scrollTop=0;
  if(id==='titleHome')$('titleNew').focus({preventScroll:true});
  else $('titleBack').focus({preventScroll:true});
}

function titleLoads(){
  const list=$('saveChoices');
  list.replaceChildren();
  const choices=Array.from($('slot').options,o=>[o.value,o.text]);
  choices.push([autoKey,'Autosave'],[recoveryKey,'Recovery']);
  let available=0;
  for(const [key,label] of choices){
    const option=button(list,label,()=>{
      try{
        const raw=localStorage.getItem(key),next=decodeSave(raw);
        if(!enterWorld(next,true,false,raw))throw Error();
        if(key!==autoKey&&key!==recoveryKey)$('slot').value=key;
        else confirmManualSave=true;
        archiveInfo();
      }catch{
        $('loadMessage').textContent='Could not open this save. Try another copy.';
      }
    });
    option.disabled=true;
    try{
      const raw=localStorage.getItem(key);
      if(raw===null){option.append(' · Empty');continue}
      const save=decodeSave(raw);
      option.append(' · '+(save.kingdom?.name||'Legacy kingdom')+' · Day '+(1+Math.floor(save.tick/24)));
      option.disabled=false;
      available++;
    }catch{option.append(' · Unreadable')}
  }
  $('loadMessage').textContent=available?'':'No readable saves in this browser. Start a new game or import a file from Settings in play.';
  titlePage('titleSaves');
}

function setupTitle(){
  const banner=document.createElement('div');
  banner.id='kingdomBanner';
  $('panel-realm').prepend(banner);
  $('devMode').checked=defaultTesting;
  $('startMap').checked=true;
  $('setupFields').append($('worldFields'));
  const autosave=$('interval').parentElement;
  const original=document.createComment('Autosave control');
  autosave.before(original);
  $('titleNew').onclick=()=>titlePage('titleSetup');
  $('titleLoad').onclick=titleLoads;
  $('titleOptions').onclick=()=>{
    $('titleAuto').append(autosave);
    titlePage('titlePreferences');
  };
  $('titleCredits').onclick=()=>titlePage('titleAbout');
  $('titleHelp').onclick=()=>titlePage('titleInstructions');
  function back(){
    original.after(autosave);
    titlePage('titleHome');
  }
  $('titleScreen').oncancel=e=>{e.preventDefault();back()};
  $('titleBack').onclick=back;
  $('worldForm').onsubmit=e=>{e.preventDefault();foundKingdom(true)};
  $('titleScreen').showModal();
}
