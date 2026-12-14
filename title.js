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

function foundKingdom(initial){
  const world=fresh($('seed').value,Number($('worldSize').value),Number($('kingdoms').value));
  world.kingdom={
    name:$('kingdomName').value.trim()||'Dawnmere',
    color:$('bannerColor').value,
    difficulty:$('difficulty').value,
    testing:$('devMode').checked
  };
  enterWorld(world,initial,$('startGuide').checked);
}

function enterWorld(next,initial,guide=false,sourceRaw=null){
  if(!replaceSettlement(next,initial,sourceRaw))return false;
  if(initial){
    $('newHint').before($('worldFields'));
    $('titleScreen').close();
    setLayout($('startMap').checked);
    window.scrollTo(0,0);
  }
  resetCamera();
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
  $('startMap').checked=matchMedia('(pointer: coarse), (max-width: 600px)').matches;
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
