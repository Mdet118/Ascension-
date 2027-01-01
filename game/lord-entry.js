// The simulation and its autosave do not start until the player enters.
(function(){
  const root=document.createElement('main');
  root.id='hall';
  root.innerHTML=`
    <div class="scenery" aria-hidden="true"></div><div class="motes" aria-hidden="true"></div>
    <section id="landing">
      <div class="wordmark">
        <svg aria-hidden="true" viewBox="0 0 240 40"><path d="M0 26H94M146 26H240M86 22l4 4-4 4-4-4zM154 22l4 4-4 4-4-4z"/>
          <path d="M102 12l11 9 7-16 7 16 11-9-5 17h-26zM107 33h26"/></svg>
        <h1>Ascension</h1>
        <div class="subtitle">The Crown endures</div>
      </div>
      <div id="actions"></div>
    </section>
    <header id="nav">
      <button id="back" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 4L7 12L15 20"/></svg></button>
      <div id="steps"></div>
      <button id="sound" aria-label="Sound" title="Sound"><svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z"/><path class="wave" d="M15 8Q19 12 15 16M18 4Q26 12 18 20"/><path class="slash" d="M15 9L22 16M15 16L22 9"/></svg></button>
    </header>
    <section id="picker" hidden>
      <div id="context"></div>
      <h2 id="question" tabindex="-1"></h2>
      <div id="banners"></div>
    </section>
    <div class="hall-inner" id="lords" hidden>
      <div class="choices"><div id="lineage"></div>
        <button id="findLord" aria-label="Search this clan"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg></button>
      </div>
      <section class="stage">
        <button id="prevLord" aria-label="Previous lord">‹</button>
        <div class="arch"><div id="portrait"></div><div id="seal"></div></div>
        <button id="nextLord" aria-label="Next lord">›</button>
      </section>
      <section class="story" aria-live="polite">
        <div id="station"></div><h1 id="lordName"></h1>
        <button id="replay" aria-label="Replay lord's line"><span id="line"></span><svg viewBox="0 0 24 24"><path d="M4 10V14M8 6V18M12 2V22M16 6V18M20 9V15"/></svg></button>
        <button id="dossier"><span id="skill"></span> <span class="more">View story ›</span></button>
      </section>
      <section class="family">
        <div class="rule"><span id="prompt">Choose your lord</span></div>
        <div id="kin"></div>
      </section>
      <footer>
        <button id="enterGame"></button>
        <div id="local"></div>
      </footer>
    </div>
    <section id="hub" hidden></section>
    <dialog id="library"><div class="dialog-head"><h2 id="sheetTitle"></h2><button id="dismiss" aria-label="Close">×</button></div>
      <input id="query" aria-label="Search this clan" type="search" placeholder="Name, role or trait">
      <div id="sheet"></div>
    </dialog>`;
  document.body.append(root);
  const $=id=>root.querySelector('#'+id);
  const playable=Lore.lords,clans=Lore.clans,empires=Lore.empires;
  const byId=(rows,id)=>rows.find(r=>r.id===id);
  const family=l=>byId(clans,l.clan);
  const realm=l=>byId(empires,family(l).empire);

  const key='ascension-redesign-save';
  let stored,raw,blocked=false;
  const pending=key+'-replacement';
  try{
    raw=localStorage.getItem(key);
    // A closed tab during a confirmed replacement must not lose the last campaign.
    if(!raw&&localStorage.getItem(pending)){
      raw=localStorage.getItem(pending);
      localStorage.setItem(key,raw);
    }
    localStorage.removeItem(pending);
    try{stored=JSON.parse(raw);}
    catch(e){
      // A damaged save: set it aside and go on from the copy the game keeps (keepCopy in game.js).
      const copy=localStorage.getItem(key+'-copy');
      stored=JSON.parse(copy);
      if(!stored)throw e;
      localStorage.setItem(key+'-unreadable',raw);
      localStorage.setItem(key,copy);
      raw=copy;
    }
  }
  catch(e){blocked=true;}
  const saved=byId(playable,stored?.K?.playerLordId);
  let returning=!!stored;
  let kingdom,clan,page,profile='';
  const profileKey='ascension-profile-name',playerKey='ascension-player';
  // who plays here: '' until someone chose on the first screen, then 'guest' or 'name'. inside: this visit is already past the first screen
  let player='',inside=false;
  try{profile=localStorage.getItem(profileKey)||'';player=localStorage.getItem(playerKey)||(profile?'name':'');}catch{}
  try{inside=sessionStorage.getItem('ascension-in')==='1';}catch{}
  function step1(who){
    player=who;inside=true;
    try{localStorage.setItem(playerKey,who);}catch{}
    try{sessionStorage.setItem('ascension-in','1');}catch{}
    show('campaign');
  }
  const roster=()=>playable.filter(l=>l.clan===clan.id);
  let selected=saved||playable[0],current,loading=false,track=false;
  const dialog=$('library');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // Every noble has a recorded voice of his own (lord-voices.js, tools/voice). The words stay visible, so nothing is lost without sound.
  function silence(){
    SFX.quiet?.();
    $('portrait').classList.remove('talk');
  }
  async function playMusic(){
    if(SFX.settings().muted||track) return;
    if(await SFX.start()&&!track&&!loading&&!document.hidden&&!SFX.settings().muted){
      track=SFX.cue ? SFX.cue('menu') : SFX.loop('map',616);
    }
  }
  function soundUI(){
    const muted=SFX.settings().muted;
    $('sound').setAttribute('aria-pressed',String(!muted));
    $('sound').title=muted?'Enable sound':'Mute sound';
  }
  function deliver(){
    silence();
    if(SFX.settings().muted) return;
    playMusic();
    const who=selected,[at,seconds]=window.LordVoices?.[who.id]||[];
    if(!seconds) return;
    SFX.speak(who.clan,at,seconds,()=>{if(selected===who)$('portrait').classList.add('talk');},()=>$('portrait').classList.remove('talk'));
  }
  function perform(){
    LordStage.stage($('portrait'),selected,current);
    deliver();
  }
  $('sound').onclick=()=>{
    SFX.mute(!SFX.settings().muted);
    if(SFX.settings().muted){silence();SFX.stop();track=false;}else if(page==='lord') perform();else playMusic();
    soundUI();
  };
  $('replay').onclick=perform;
  // Enter is also a valid first audio gesture when no lord was previewed.
  let inGame=false,lastScene=null,tried=0,lastFight=null;
  async function resumeScore(){
    if(!SFX.settings().muted&&await SFX.start()&&!document.hidden){
      if(inGame) updateScore();
      else if(!loading) playMusic();
    }
  }
  function updateScore(){
    if(!SFX.cue||!inGame||document.hidden||SFX.settings().muted) return;
    const name=SFX.scene(window.slice);
    // A battle you just watched ends with its own piece; the map or town follows by itself.
    const fight=window.slice?.battle;
    if(lastFight&&!fight&&lastFight.over){SFX.cue(lastFight.over.winner==='you'?'victory':'defeat');}
    lastFight=fight||null;
    SFX.tick?.();
    // Ask again every few seconds when a track did not arrive (a slow or lost connection).
    const silent=SFX.settings().playing!==name&&!/victory|defeat/.test(SFX.settings().playing)&&Date.now()-tried>5000;
    if((name!==lastScene||silent)&&SFX.cue(name)){lastScene=name;tried=Date.now();}
  }
  function realmSound(){
    inGame=true;
    if(!SFX.cue){ SFX.stop(); return; }
    updateScore();
    setInterval(updateScore,350);
    const panel=document.getElementById('tilepanel');
    if(!panel) return;
    // The game rebuilds this panel whenever a setting changes.
    new MutationObserver(()=>{
      if(panel.querySelector('b')?.textContent!=='Game'||document.getElementById('realmSound')) return;
      const button=document.createElement('button');
      button.id='realmSound';
      button.style.cssText='display:block;min-height:44px;margin:6px;padding:8px 14px;background:#fbf0d4;color:#8a3b16;border:1px solid #8a6a48;border-radius:8px';
      function label(){
        button.textContent=SFX.settings().muted?'Enable sound':'Mute sound';
      }
      button.onclick=()=>{
        SFX.mute(!SFX.settings().muted);
        if(SFX.settings().muted) stopAudio();
        else resumeScore();
        label();
      };
      label();
      const spot=panel.querySelector('[data-part=sound]');if(spot) spot.append(button);else panel.querySelector('div').after(button);
    }).observe(panel,{childList:true});
  }
  function stopAudio(){silence();SFX.stop();track=false;lastScene=null;}
  function visibility(){
    if(document.hidden) stopAudio();
    else if(SFX.ready?.()) resumeScore();
  }
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',stopAudio);
  window.addEventListener('pageshow',e=>{if(e.persisted) visibility();});
  // Some mobile browsers require another gesture after interruption.
  for(const gesture of ['click','touchend','pointerup']) document.addEventListener(gesture,()=>{
    if(!SFX.settings().muted&&(!SFX.running?.()||(!inGame&&!track))) resumeScore();
  });
  function choose(lord,preview=true){
    selected=lord;
    current=LordCues.cue(lord);
    const c=family(lord),e=realm(lord);
    $('lineage').textContent=e.name+' · '+c.name;
    $('seal').innerHTML=Banners.bannerSVG(c.id,60);
    $('station').textContent=lord.role+' · '+lord.trait+' · '+lord.age;
    $('lordName').textContent=lord.name;
    $('line').textContent='“'+current.line+'”';
    $('skill').textContent=returning?'Goal · '+lord.wants[0]:current.skill+' · '+Commanders.SKILLS[current.skill].text;
    $('kin').replaceChildren();
    for(const peer of roster()){
      const b=document.createElement('button');
      b.setAttribute('aria-label',peer.name);
      b.setAttribute('aria-pressed',String(peer===lord));
      b.innerHTML=Portraits.portraitSVG(peer.id,60);
      b.onclick=()=>{choose(peer);$('kin').children[roster().indexOf(peer)].focus({preventScroll:true});};
      $('kin').append(b);
    }
    $('enterGame').textContent=!returning?'Begin campaign':saved===lord?'Continue campaign':saved?'Switch lord & continue':'Choose lord & continue';
    $('local').textContent=blocked?'Storage unavailable · Progress may not save':returning?
      (saved?'Saved lord · '+saved.name:'Existing kingdom · Your commanders stay unchanged'):'Single player · Saved on this device';
    $('prompt').textContent='Choose your lord';
    if(preview) perform();
    else LordStage.stage($('portrait'),lord,current);
  }
  function step(direction){
    const peers=roster();
    choose(peers[(peers.indexOf(selected)+direction+peers.length)%peers.length]);
  }
  $('prevLord').onclick=()=>step(-1);
  $('nextLord').onclick=()=>step(1);
  // one tap to a good first lord; the story letters then come while you play (story-ui.js)
  let quick=false;
  const FIRST={empire:'aldmere',clan:'house-merrow'};
  function playNow(){
    kingdom=byId(empires,FIRST.empire);clan=byId(clans,FIRST.clan);prepareArt(kingdom);
    returning=false;quick=true;window.ASCENSION_QUICK=true;selected=roster()[0];enter();
  }
  // a copy made with "Save to a file", for a new phone or a fresh Home Screen app. Only offered where no game is stored
  function loadFile(note){
    const input=document.createElement('input');
    input.type='file';input.accept='.json,application/json';
    input.onchange=async()=>{
      const text=await input.files[0]?.text().catch(()=>'');
      if(!text) return;
      let d;try{d=JSON.parse(text);}catch{}
      if(!(d&&d.v&&d.N&&d.K?.res&&Array.isArray(d.S?.places)&&d.S.places[0]?.kind==='castle')){note.textContent='That file is not a saved game.';return;}
      try{if(localStorage.getItem(key)) return location.reload();localStorage.setItem(key,text);}catch{note.textContent='There is no room to store it on this device.';return;}
      location.reload();
    };
    input.click();
  }
  function action(label,id,fn){
    const button=document.createElement('button');
    button.id=id;
    button.textContent=label;
    button.onclick=fn;
    $('actions').append(button);
    return button;
  }
  function show(next){
    silence();
    page=next;
    root.dataset.page=next;
    root.scrollTop=0;
    const home=next==='title'||next==='campaign';
    $('hub').hidden=next!=='campaign';
    $('nav').hidden=next==='campaign';
    $('landing').hidden=next!=='title';
    $('picker').hidden=home||next==='lord';
    $('lords').hidden=next!=='lord';
    $('back').hidden=next==='title';
    $('steps').replaceChildren();
    if(!home) for(const name of ['kingdom','clan','lord']){
      const part=document.createElement('span');
      part.textContent=name;
      if(next===name) part.setAttribute('aria-current','step');
      $('steps').append(part);
    }
    if(next==='campaign'){hub();return;}
    if(home){
      $('actions').replaceChildren();
      const known=player==='name'&&profile?profile:player?'guest':'';
      if(known){
        action(known==='guest'?'Play as guest':'Play as '+profile,'guest',()=>step1(player));
        action(known==='guest'?'Log in':'Switch player','login',()=>{if(known==='guest') login();else{player='';show('title');}});
      }else{
        action('Play as guest','guest',()=>step1('guest'));
        action('Log in','login',login);
      }
      const note=document.createElement('small');
      note.textContent=blocked?'Storage unavailable \u00b7 Progress may not save':'Your game is saved on this device';
      $('actions').append(note);
      return;
    }
    if(next==='lord'){
      choose(returning&&saved?.clan===clan.id?saved:roster()[0],false);
      $('prevLord').focus({preventScroll:true});
      return;
    }
    const first=next==='kingdom';
    $('context').textContent=first?(returning?'Saved campaign':'New campaign'):kingdom.name;
    $('question').textContent=first?'Choose your kingdom':'Choose your clan';
    $('question').focus({preventScroll:true});
    $('banners').replaceChildren();
    for(const item of first?empires:clans.filter(c=>c.empire===kingdom.id)){
      const b=document.createElement('button');
      b.dataset.id=item.id;
      b.innerHTML=Banners.bannerSVG(item.id,54);
      const text=document.createElement('span'),sub=document.createElement('small');
      text.textContent=item.name;
      sub.textContent=first?item.fightingStyle+(window.Warbook&&Warbook.DOCTRINE[item.id]?'. '+Warbook.DOCTRINE[item.id].plus:''):item.style+' · '+byId(Lore.places,item.seat).name;
      text.append(sub);
      if(item.id===(first?FIRST.empire:FIRST.clan)){const tag=document.createElement('em');tag.className='easy';tag.textContent='Good for your first game';text.append(tag);}
      b.append(text);
      b.onclick=()=>{
        if(first){kingdom=item;prepareArt(item);clan=null;show('clan');}
        else{clan=item;show('lord');}
      };
      $('banners').append(b);
    }
  }
  // No server yet: a name on this device. Real accounts come with multiplayer.
  function login(){
    sheet('Log in',false);
    const form=document.createElement('form');
    form.innerHTML='<p>Choose the name you want to play as. Your name and your kingdom are kept on this device. Online accounts come with multiplayer.</p><input required maxlength="24" placeholder="Your name" aria-label="Your name" autocomplete="nickname"><button>Log in</button>';
    const input=form.querySelector('input');
    input.value=profile;
    form.onsubmit=e=>{
      e.preventDefault();
      const name=input.value.trim();
      if(!name){input.value='';input.reportValidity();return;}
      try{localStorage.setItem(profileKey,name);}
      catch{form.querySelector('p').textContent='Your name cannot be saved here. Close this and play as a guest.';return;}
      profile=name;dialog.close();step1('name');
    };
    $('sheet').append(form);
    input.focus();
  }
  function hub(){
    const house=saved&&family(saved);
    Hub.open($('hub'),{
      waves:q=>{try{sessionStorage.setItem('ascension-in','1');}catch{}location.href=(window.InApp?'waves/index.html':'waves/')+(q||'');},
      stored,record:null,name:player==='name'?profile:'',lord:saved?.name||'',house:house?.name||'',
      crest:Banners.bannerSVG(house?.id||FIRST.clan,40),realm:house?realm(saved).id:'',canLoad:!stored&&!blocked,
      go:()=>{returning=true;if(!saved){show('kingdom');return;}selected=saved;enter();},
      fresh:()=>{returning=false;show('kingdom');},quick:playNow,change:()=>{returning=true;show('kingdom');},load:loadFile,login,
      out:()=>{try{sessionStorage.removeItem('ascension-in');localStorage.removeItem(playerKey);}catch{}player='';inside=false;show('title');},
      muted:()=>SFX.settings().muted,sound:()=>$('sound').onclick()
    });
  }
  $('back').onclick=()=>show({campaign:'title',kingdom:'campaign',clan:'kingdom',lord:'clan'}[page]);
  root.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!dialog.open&&!$('back').hidden) $('back').click();
  });
  let touch;
  root.querySelector('.arch').addEventListener('pointerdown',e=>{touch=e;});
  root.querySelector('.arch').addEventListener('pointerup',e=>{
    if(touch&&touch.pointerId===e.pointerId&&Math.abs(touch.clientX-e.clientX)>50&&Math.abs(touch.clientY-e.clientY)<45)
      step(touch.clientX>e.clientX?1:-1);
    touch=null;
  });
  $('dismiss').onclick=()=>dialog.close();
  function sheet(title,search){
    silence();
    playMusic();
    $('sheetTitle').textContent=title;
    $('query').hidden=!search;
    $('sheet').replaceChildren();
    dialog.showModal();
  }
  $('dossier').onclick=()=>{
    sheet(selected.name,false);
    const c=family(selected);
    function paragraph(label,value){
      const p=document.createElement('p'),b=document.createElement('strong');
      b.textContent=label;
      p.append(b,value);
      $('sheet').append(p);
    }
    paragraph(c.name,realm(selected).name+' · '+byId(Lore.places,c.seat).name);
    paragraph('Personal goal',selected.wants[0]);
    if(!returning) paragraph('Starting skill',current.skill+' · '+Commanders.SKILLS[current.skill].text);
    paragraph('History',selected.biography||selected.story);
    paragraph('Ties',selected.ties);
  };
  $('findLord').onclick=()=>{
    sheet(clan.name,true);
    $('query').value='';
    search();
    $('query').focus();
  };
  function search(){
    const q=$('query').value.trim().toLowerCase();
    const results=roster().filter(l=>[l.name,l.trait,l.role].join(' ').toLowerCase().includes(q));
    const list=$('sheet');
    list.replaceChildren();
    for(const l of results){
      const b=document.createElement('button'),hint=document.createElement('small');
      hint.textContent=family(l).name+' · '+realm(l).name;
      b.append(l.name,hint);
      b.onclick=()=>{dialog.close();choose(l);};
      list.append(b);
    }
    if(!results.length) list.textContent='No match in this clan.';
    list.scrollTop=0;
  }
  $('query').oninput=search;
  // Load just the chosen realm while the player browses its clans.
  let painting;
  function prepareArt(empire){
    const url='look/realms/'+(empire.id||'aldmere')+'.webp';
    if(painting?.dataset.src===url) return;
    // the realm is a pencil drawing first, and the colour washes over it
    painting=document.createElement('div');
    painting.className='arrival-art';
    painting.dataset.src=url;
    for(const [name,src] of [['pen',url.replace('.webp','pen.webp')],['wash',url]]){
      const img=new Image();
      img.alt='';
      img.className=name;
      img.onload=()=>img.classList.add('in');
      img.onerror=()=>{img.hidden=true;};
      img.setAttribute('src',src);
      painting.append(img);
    }
  }
  if(saved) prepareArt(realm(saved));
  function opening(){
    const empire=realm(selected);
    prepareArt(empire);
    const overlay=document.createElement('section');
    overlay.id='realmArrival';
    overlay.setAttribute('role','status');
    overlay.innerHTML=`
      <div class="arrival-copy">
        <div class="arrival-label"></div>
        <h1></h1>
        <div class="arrival-track" aria-hidden="true"></div>
        <strong></strong>
        <p></p>
      </div>`;
    overlay.prepend(painting);
    overlay.querySelector('.arrival-label').textContent=returning?'Returning to':'Entering';
    overlay.querySelector('h1').textContent=empire.name;
    const touch=matchMedia('(pointer: coarse)').matches;
    const tips=[
      ['Marching orders',touch?'Tap a place, then tap March. Tap it twice to choose which army goes.':'Click a place, then click March. Click it twice to choose which army goes.'],
      ['Scouting','Select an army and choose Scout to see beyond the mist.'],
      ['World atlas',touch?'Pinch to zoom all the way out and see the kingdoms.':'Scroll out past the world map to see the kingdoms.'],
      ['Planning a route','Drag from your army to draw a route around danger.'],
      ['Finding home','In the world atlas, choose Capital to return to your castle.'],
      ['Moving the map','Drag from open ground to look around without moving your army.']
    ];
    const counter='ascension-next-tip';
    let index=0;
    try{index=Number(localStorage.getItem(counter))>>>0;}catch{}
    function nextTip(){
      const [title,body]=tips[index%tips.length];
      overlay.querySelector('strong').textContent=title;
      overlay.querySelector('p').textContent=body;
      index=(index+1)%tips.length;
      try{localStorage.setItem(counter,String(index));}catch{}
    }
    nextTip();
    const rotation=setInterval(nextTip,6500);
    document.body.append(overlay);
    if(returning) overlay.classList.add('back');
    const began=performance.now();
    // a new ruler sees the drawing take its colour before the gates open; someone coming back is not kept waiting
    return now=>{
      const leave=()=>{clearInterval(rotation);overlay.classList.add('gone');setTimeout(()=>overlay.remove(),450);};
      if(now===true){clearInterval(rotation);overlay.remove();return;}
      // the old flat map never shows for a moment while the land is still being built
      const land=()=>{
        try{return slice.W3()||!window.World3D||World3D.state()==='no'||localStorage.getItem('ascension-map')==='flat';}catch{return true;}
      };
      const quick=returning||matchMedia('(prefers-reduced-motion: reduce)').matches;
      const wash=overlay.querySelector('.wash');
      let seen=0;
      const wait=setInterval(()=>{
        const time=performance.now();
        if(!seen&&(land()||time-began>45000)){seen=time;overlay.classList.add('ready');}   // the drawing waits through the building, then the colour comes
        if(seen&&(quick||wash?.hidden||(wash?.classList.contains('in')&&time-seen>1900)||time-seen>4000)){clearInterval(wait);leave();}
      },100);
    };
  }
  $('enterGame').onclick=enter;
  function enter(){
    if(loading) return;
    if(returning&&saved&&selected!==saved&&!confirm('Change your ruler from '+saved.name+' to '+selected.name+'? Your commanders and progress will stay unchanged.')) return;
    try{
      if(!blocked&&localStorage.getItem(key)!==raw){location.reload();return;}
      if(window.Cloud) Cloud.once('campaign');
    }catch(e){blocked=true;}
    if(!returning&&stored){
      if(!confirm('Replace the campaign saved on this device? This will start a new game.')) return;
      try{
        if(localStorage.getItem(key)!==raw){location.reload();return;}
        window.Hub?.retire(stored,saved?.name);
        localStorage.setItem(pending,raw);
        localStorage.removeItem(key);
      }catch{
        $('local').textContent='Unable to protect the old save. Free some storage and try again.';
        return;
      }
    }
    loading=true;
    silence();
    if(!SFX.settings().muted) SFX.start().then(updateScore);
    const launch=quick?$('playNow'):page==='campaign'?$('continueGame'):$('enterGame');
    launch.textContent='Opening the realm…';
    root.inert=true;
    // a new campaign begins with the film (opening.js); it can always be skipped. A browser driven by a test does not watch it unless it asks to
    if(!returning&&!(navigator.webdriver&&!window.ASCENSION_FILM)) film().then(reign,reign);
    else reign();
    function film(){
      const part=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src+'?r=20270101b';s.onload=ok;s.onerror=no;document.head.append(s);});
      return Promise.all([part('film-lines.js'),part('opening.js')]).then(()=>{
        window.ASCENSION_FILMED=true;
        return Opening.play({lord:selected,clan:family(selected),empire:realm(selected)});
      });
    }
    function reign(){
    const finishOpening=opening();
    window.ASCENSION_LORD=selected.id;   // decides the starting place of a new game; a saved game keeps its own
    const script=document.createElement('script');
    const release='?r=20270101b';   // change with every release: browsers keep files for ten minutes
    window.__rel=release;
    script.src='game.js'+release;
    script.onload=()=>{
      if(!window.slice){fail();return;}
      if(window.Daily)Daily.watch(slice);
      for(const file of ['siege/rules','siege/field','siege/hero','siege/veterans','siege/skills','siege/defense','siege/settlement','siege/siege','siege/campaign','goals','story','grudge','story-ui','quest-lines','quest-ui','gl3','look/look','town3d','weather','look/beasts','storymap','court','court-ui','reunion','reunion-ui','quests','deeds','lands','art-monsters','moot','realm-life','units','art-units','warband','army-sheet','fort','builder','trade','trade-ui','feedback','firebrand','letters','pressure','comrades','town-screens','army-screen','dialogue','alliance','alliance-talk','alliance-screen','realm-book','raids','send-army','keep-safe','wilds-ui','fresh']){const part=document.createElement('script');part.async=false;part.src=file+'.js'+release;document.head.append(part);}
      if(slice.K.playerLordId!==selected.id){
        LordCues.bind(slice,selected,returning);
        if(!slice.saveGame('lord selection')) slice.toast('Progress could not be saved on this device.');
        else if(!returning&&stored){
          try{localStorage.removeItem(pending);}catch{}
        }
      }
      const player=byId(playable,slice.K.playerLordId);
      if(player){
        const badge=document.querySelector('#top b');
        badge.textContent=player.name.replace(/^(Lady|Lord|Sir|Dame|Master|Mistress|Mother|Elder|Admiral|King|Queen|Khan|Emir|Sheikh|Sultana|Vizier|High Priest) /,'');
        badge.title=family(player).name;
        badge.style.cssText='max-width:22vw;overflow-wrap:anywhere;font-size:13px';
      }
      // game.js queued its first map draw before this callback.
      requestAnimationFrame(()=>{
        realmSound();
        root.remove();
        document.body.classList.remove('choosing');
        finishOpening();
      });
    };
    function fail(){
      finishOpening(true);
      stopAudio();
      root.inert=false;
      if(!returning&&stored){
        try{if(!localStorage.getItem(key)) localStorage.setItem(key,raw);localStorage.removeItem(pending);}catch{}
      }
      launch.textContent='Reload';
      launch.onclick=()=>location.reload();
      $('local').textContent='The realm could not load. Check your connection.';
      const dim=root.querySelector('#hub .dim');if(dim) dim.textContent='The game could not load. Check your connection.';
    }
    script.onerror=fail;
    // Paint once before synchronous world generation, even on a warm cache.
    requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.append(script)));
    }
  };

  if(!reduced.matches) for(let i=0;i<24;i++){
    const mote=document.createElement('i');
    mote.style.cssText='left:'+((i*37)%100)+'%;animation-delay:-'+(i*.83)+'s;animation-duration:'+(6+i%6)+'s';
    root.querySelector('.motes').append(mote);
  }
  soundUI();
  show(inside&&player?'campaign':'title');
})();
// play without a connection (game/sw.js); only on the real site, so local tests always read fresh files
if(!window.InApp&&'serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
