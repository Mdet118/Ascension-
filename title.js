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

// New campaigns only. Keep the southern half available for expansion.
function premadeTestingCity(world){
  const put=(x,y,building)=>{
    const i=y*cityWidth+x;
    if(world.tiles[i].districtOwner!=null)throw Error('Occupied district');
    world.tiles[i]={terrain:'grass',building};
    if(['House','Farm','Barracks'].includes(building))reserveDistrictPlot(world.tiles,i,cityWidth);
  };
  for(let y=2;y<=10;y++)for(let x=2;x<=10;x++){
    const edgeX=x===2||x===10,edgeY=y===2||y===10;
    put(x,y,edgeX&&edgeY?'Watchtower':edgeY&&x===6?'Gate':edgeX||edgeY?'Wall':null);
  }
  put(6,6,'Hall');
  put(3,3,'House');put(8,3,'House');
  put(3,8,'Farm');put(8,8,'Barracks');
  world.tiles[8*cityWidth+8].level=2; // Eight bunks for the six guards and two recruits.
  put(5,5,'Well');put(7,5,'Garden');put(5,7,'Warehouse');put(7,7,'Garden');
  world.pop=12;
  world.r={wood:100,stone:60,food:120,gold:35};
  const units={Guard:4,Archer:2,Cavalry:0,Mage:0},at=(world.generation.size+1)*world.generation.size/2;
  world.realm={army:6,units,xp:0,style:'Magic',explored:0,relations:0,outposts:0,hard:world.kingdom.difficulty==='Hard',mana:10,ward:0,last:'Your walled town is ready. Muster 8 troops for a resource point and at least 12 for a siege.'};
  const services=Object.entries(units).flatMap(([name,n])=>Array(n).fill(name));
  world.people=Array.from({length:world.pop},(_,id)=>({id,name:'Citizen '+(id+1),trait:['Hardworking','Curious','Brave','Patient','Resourceful'][id%5],age:18+id%35,health:100,mood:80,...(services[id]?{service:services[id]}:{})}));
  world.nextPerson=world.pop;
  world.frontier={position:at,known:[at],towns:[],armies:[
    {id:1,level:1,victories:0,armyAt:at,units:{...units}}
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
