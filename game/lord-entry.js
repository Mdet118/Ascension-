// The simulation and its autosave do not start until the player enters.
(function(){
  const root=document.createElement('main');
  root.id='hall';
  root.innerHTML=`
    <div class="scenery" aria-hidden="true"></div><div class="motes" aria-hidden="true"></div>
    <div class="hall-inner">
      <header><button id="findLord" aria-label="Find a lord" title="Find a lord"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg></button>
        <div class="title">Ascension</div>
        <button id="sound" aria-label="Sound" title="Sound"><svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z"/><path class="wave" d="M15 8Q19 12 15 16M18 4Q26 12 18 20"/><path class="slash" d="M15 9L22 16M15 16L22 9"/></svg></button>
      </header>
      <div class="choices">
        <select id="empireChoice" aria-label="Empire"></select>
        <select id="clanChoice" aria-label="Clan"></select>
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
    <dialog id="library"><div class="dialog-head"><h2 id="sheetTitle"></h2><button id="dismiss" aria-label="Close">×</button></div>
      <input id="query" aria-label="Search all lords" type="search" placeholder="Lord, clan, empire or trait">
      <div id="sheet"></div>
    </dialog>`;
  document.body.append(root);
  const $=id=>root.querySelector('#'+id);
  const playable=Lore.lords,clans=Lore.clans,empires=Lore.empires;
  const byId=(rows,id)=>rows.find(r=>r.id===id);
  const family=l=>byId(clans,l.clan);
  const realm=l=>byId(empires,family(l).empire);
  const options=(select,items)=>select.replaceChildren(...items.map(x=>new Option(x.name,x.id)));
  const key='ascension-redesign-save';
  let stored,raw,blocked=false;
  try{raw=localStorage.getItem(key);stored=JSON.parse(raw);}
  catch(e){blocked=true;}
  const saved=byId(playable,stored?.K?.playerLordId);
  const returning=!!stored;
  let selected=saved||playable[0],current,loading=false,track=false,utterance;
  const dialog=$('library');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const synth=window.speechSynthesis;
  // Use local English voices only. Captions stay visible even without speech services.
  function voices(){
    return synth?.getVoices().filter(v=>v.localService&&/^en(-|_|$)/i.test(v.lang))||[];
  }
  function silence(){
    if(utterance){synth.cancel();utterance=null;}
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
    const list=voices();
    if(!list.length||!window.SpeechSynthesisUtterance) return;
    const u=new SpeechSynthesisUtterance(current.line);
    u.voice=list[current.seed%list.length];
    u.lang=u.voice.lang;
    u.pitch=current.pitch;
    u.rate=current.rate;
    u.volume=Math.min(1,SFX.settings().volume*1.7);
    utterance=u;
    u.onstart=()=>{if(utterance===u)$('portrait').classList.add('talk');};
    u.onend=u.onerror=()=>{if(utterance===u){$('portrait').classList.remove('talk');utterance=null;}};
    synth.speak(u);
  }
  function perform(){
    LordStage.stage($('portrait'),selected,current);
    deliver();
  }
  $('sound').onclick=()=>{
    SFX.mute(!SFX.settings().muted);
    if(SFX.settings().muted){silence();SFX.stop();track=false;}else perform();
    soundUI();
  };
  $('replay').onclick=perform;
  // Enter is also a valid first audio gesture when no lord was previewed.
  let inGame=false,lastScene=null;
  async function resumeScore(){
    if(!SFX.settings().muted&&await SFX.start()&&!document.hidden){
      if(inGame) updateScore();
      else if(!loading) playMusic();
    }
  }
  function updateScore(){
    if(!SFX.cue||!inGame||document.hidden||SFX.settings().muted) return;
    const name=SFX.scene(window.slice);
    if(name!==lastScene&&SFX.cue(name)) lastScene=name;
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
      button.style.cssText='display:block;min-height:44px;margin:6px;padding:8px 14px;background:#382811;color:#ffe8ad;border:1px solid #c9a24a;border-radius:8px';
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
      panel.querySelector('div').after(button);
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
  document.addEventListener('click',()=>{
    if(!SFX.settings().muted&&(!SFX.running?.()||(!inGame&&!track))) resumeScore();
  });
  function choose(lord,preview=true){
    selected=lord;
    current=LordCues.cue(lord);
    const c=family(lord),e=realm(lord);
    $('empireChoice').value=e.id;
    options($('clanChoice'),clans.filter(k=>k.empire===e.id));
    $('clanChoice').value=c.id;
    $('seal').innerHTML=Banners.bannerSVG(c.id,60);
    $('station').textContent=lord.role+' · '+lord.trait+' · '+lord.age;
    $('lordName').textContent=lord.name;
    $('line').textContent='“'+current.line+'”';
    $('skill').textContent=returning?'Goal · '+lord.wants[0]:current.skill+' · '+Commanders.SKILLS[current.skill].text;
    $('kin').replaceChildren();
    for(const peer of playable.filter(p=>p.clan===c.id)){
      const b=document.createElement('button');
      b.setAttribute('aria-label',peer.name);
      b.setAttribute('aria-pressed',String(peer===lord));
      b.innerHTML=Portraits.portraitSVG(peer.id,60);
      b.onclick=()=>{choose(peer);$('kin').children[[...playable.filter(p=>p.clan===peer.clan)].indexOf(peer)].focus({preventScroll:true});};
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
    const i=playable.indexOf(selected);
    choose(playable[(i+direction+playable.length)%playable.length]);
  }
  $('prevLord').onclick=()=>step(-1);
  $('nextLord').onclick=()=>step(1);
  $('empireChoice').onchange=e=>choose(playable.find(l=>family(l).empire===e.target.value));
  $('clanChoice').onchange=e=>choose(playable.find(l=>l.clan===e.target.value));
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
    sheet('Find a lord',true);
    $('query').value='';
    search();
    $('query').focus();
  };
  function search(){
    const q=$('query').value.trim().toLowerCase();
    const results=playable.filter(l=>[l.name,l.trait,l.role,family(l).name,realm(l).name].join(' ').toLowerCase().includes(q));
    const list=$('sheet');
    list.replaceChildren();
    for(const l of results){
      const b=document.createElement('button'),hint=document.createElement('small');
      hint.textContent=family(l).name+' · '+realm(l).name;
      b.append(l.name,hint);
      b.onclick=()=>{dialog.close();choose(l);};
      list.append(b);
    }
    if(!results.length) list.textContent='No match. Try a clan or another name.';
    list.scrollTop=0;
  }
  $('query').oninput=search;
  $('enterGame').onclick=()=>{
    if(loading) return;
    if(saved&&selected!==saved&&!confirm('Change your ruler from '+saved.name+' to '+selected.name+'? Your commanders and progress will stay unchanged.')) return;
    try{
      if(!blocked&&localStorage.getItem(key)!==raw){location.reload();return;}
    }catch(e){blocked=true;}
    loading=true;
    silence();
    if(!SFX.settings().muted) SFX.start().then(updateScore);
    $('enterGame').textContent='Opening the realm…';
    root.inert=true;
    const script=document.createElement('script');
    script.src='game.js';
    script.onload=()=>{
      if(!window.slice){fail();return;}
      if(slice.K.playerLordId!==selected.id){
        LordCues.bind(slice,selected,returning);
        if(!slice.saveGame('lord selection')) slice.toast('Progress could not be saved on this device.');
      }
      const player=byId(playable,slice.K.playerLordId);
      if(player){
        const badge=document.querySelector('#top b');
        badge.textContent=player.name;
        badge.title=family(player).name;
        badge.style.cssText='max-width:22vw;overflow-wrap:anywhere;font-size:13px';
      }
      realmSound();
      root.remove();
      document.body.classList.remove('choosing');
    };
    function fail(){
      stopAudio();
      root.inert=false;
      $('enterGame').textContent='Reload';
      $('enterGame').onclick=()=>location.reload();
      $('local').textContent='The realm could not load. Check your connection.';
    }
    script.onerror=fail;
    document.body.append(script);
  };
  options($('empireChoice'),empires);
  if(!reduced.matches) for(let i=0;i<24;i++){
    const mote=document.createElement('i');
    mote.style.cssText='left:'+((i*37)%100)+'%;animation-delay:-'+(i*.83)+'s;animation-duration:'+(6+i%6)+'s';
    root.querySelector('.motes').append(mote);
  }
  voices();
  soundUI();
  choose(selected,false);
})();
