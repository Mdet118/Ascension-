'use strict';
// The battle HUD: a top bar with both sides' strength, a deployment banner, a tray of group
// cards with orders, and a results card. It floats over the full-screen city while a fight runs.

const hudKinds={Guard:'🛡',Archer:'🏹',Cavalry:'🐎',Mage:'✦',Raider:'⚔',Ram:'🐏'};
let hudCards={};   // group id -> its card button, so taps are not lost when the numbers update
let hudMuster0=0;  // longest muster seen, for the countdown bar
let hudShown=null; // the fight the HUD was last built for

function hudEl(tag,cls,parent,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;if(parent)parent.append(e);return e}
function hudClock(t){t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function hudHP(g,f){
  const start=f.startUnits[g.id]||g.units,hp0=Object.keys(start).reduce((t,k)=>t+(start[k]||0)*unitStats[k].hp,0)||1;
  return Math.max(0,Math.min(1,Object.values(g.pool).reduce((t,v)=>t+v,0)/hp0));
}
function hudSide(f,side){
  const gs=f.groups.filter(g=>g.side===side);
  const now=gs.reduce((n,g)=>n+Object.values(g.pool).reduce((x,y)=>x+y,0),0);
  const was=gs.reduce((n,g)=>n+Object.keys(f.startUnits[g.id]||g.units).reduce((t,k)=>t+((f.startUnits[g.id]||g.units)[k]||0)*unitStats[k].hp,0),0)||1;
  return {count:gs.reduce((n,g)=>n+GroupBattle.groupCount(g),0),start:gs.reduce((n,g)=>n+Object.values(f.startUnits[g.id]||g.units).reduce((x,y)=>x+y,0),0),share:Math.max(0,Math.min(1,now/was))};
}

// A drill takes over the screen at once. A real raid only does when you choose to defend.
function battleEnter(){const b=realm().battle;if(!b?.fight)return;b.hud=true;battleHud();fightCenter()}
function battleLeave(){const b=realm().battle;if(b)b.hud=false;battleHud();if(typeof resetCamera==='function')resetCamera()}
function battleHudOn(b){return !!(b?.fight&&(b.drill||b.hud))}
function battleHudBuild(){
  const h=hudEl('div','',document.body);h.id='battleHud';
  const top=hudEl('div','bh-top',h);
  for(const side of ['ally','foe']){
    const s=hudEl('div','bh-side '+side,top);s.dataset.side=side;
    hudEl('span','ico',s,side==='ally'?'🛡':'⚔');hudEl('b','n',s,'0');
    hudEl('span','lab',s,side==='ally'?'Defenders':'Raiders');
    const bar=hudEl('i','bar',s);hudEl('u','',bar);
    if(side==='ally')top.insertBefore(hudEl('div','bh-mid'),s.nextSibling);
  }
  const mid=top.querySelector('.bh-mid');hudEl('div','bh-phase',mid);hudEl('div','bh-clock',mid);
  const str=hudEl('div','bh-strength',h);str.setAttribute('role','img');hudEl('i','a',str);hudEl('i','f',str);hudEl('em','',str);
  const row=hudEl('div','bh-row',h),speed=hudEl('div','bh-speed',row);speed.setAttribute('role','group');speed.setAttribute('aria-label','Battle speed');
  const chunky=(parent,cls,icon,label)=>{const b=hudEl('button','chunk '+cls,parent);hudEl('span','ic',b,icon);hudEl('small','',b,label);return b};
  const exit=chunky(row,'bh-exit','◀','Leave');exit.id='bhExit';exit.setAttribute('aria-label','Leave drill');
  exit.onclick=()=>{realm().battle=null;realm().last='Drill ended.';battleRender();stats()};
  const back=chunky(row,'','◀','Back');back.id='bhBack';back.setAttribute('aria-label','Back to city');back.onclick=battleLeave;
  row.append(speed);
  for(const [icon,label,rate,aria] of [['❚❚','Pause',0,'Pause'],['▶','Normal',1,'Normal speed'],['▶▶','×2',2,'Double speed'],['½','Slow',.5,'Half speed']]){
    const b=chunky(speed,'',icon,label);b.dataset.rate=rate;b.setAttribute('aria-label',aria);
    b.onclick=()=>{fightRate=rate;battleHud()};
  }
  const banner=hudEl('div','bh-banner',h);banner.hidden=true;
  const cd=hudEl('div','bh-count',banner);hudEl('small','',cd,'Battle starts in');hudEl('b','',cd,'0:00');hudEl('i','',cd).append(document.createElement('u'));
  hudEl('span','',banner);
  const go=hudEl('button','',banner,'Start battle');go.id='bhStart';go.onclick=()=>{const b=realm().battle;if(b?.fight)b.fight.muster=0;battleHud()};
  const bottom=hudEl('div','bh-bottom',h);
  const all=hudEl('div','bh-orders bh-all',bottom);
  for(const [label,key] of [['All hold','hold'],['All advance','advance'],['All fall back','back']]){
    const b=hudEl('button','',all,label);b.dataset.all=key;b.onclick=()=>fightCommandAll(key);
  }
  const rally=hudEl('button','',all,'Rally');rally.id='bhRally';rally.onclick=()=>fightRally();
  const orders=hudEl('div','bh-orders',bottom);orders.hidden=true;
  hudEl('b','',orders);
  for(const [label,key] of [['Hold','hold'],['Advance','advance'],['Fall back','back'],['Send in','release'],['Loose','form:loose'],['Shield wall','form:shield'],['Wedge','form:wedge']]){
    const b=hudEl('button','',orders,label);b.dataset.order=key;b.onclick=()=>fightCommand(key);
  }
  hudEl('div','bh-tray',bottom).setAttribute('role','group');
  const res=hudEl('div','bh-result',h);res.hidden=true;
  return h;
}

function battleHud(){
  const b=realm().battle,f=b?.fight;
  let h=document.getElementById('battleHud');
  if(!f)climbCache=null;
  if(!battleHudOn(b)){document.body.classList.remove('battle-mode');if(h)h.querySelector('.bh-result').hidden=true;hudShown=null;if(!f)fightPick=null;return}
  if(!h)h=battleHudBuild();
  if(hudShown!==f){hudShown=f;hudMuster0=f.muster||0;hudCards={};h.querySelector('.bh-tray').replaceChildren();if(!document.body.classList.contains('battle-mode')){document.body.classList.add('battle-mode');requestAnimationFrame(()=>{fightCenter()})}}
  document.body.classList.add('battle-mode');
  // Top bar
  for(const side of ['ally','foe']){
    const el=h.querySelector('.bh-side.'+side),s=hudSide(f,side);
    el.querySelector('.n').textContent=s.count;
    if(side==='foe'&&f.foeArmy){const wait=f.groups.filter(g=>g.side==='foe'&&g.pending).reduce((n,g)=>n+GroupBattle.groupCount(g),0);el.querySelector('.lab').textContent=f.foeArmy.faction+(wait?' · +'+wait+' coming':'');el.title=f.foeArmy.faction+' · Commander '+f.foeArmy.commander.name+' (level '+f.foeArmy.commander.level+')'}
    el.querySelector('u').style.width=Math.round(s.share*100)+'%';
    el.setAttribute('aria-label',(side==='ally'?'Defenders':'Raiders')+': '+s.count+' soldiers, '+Math.round(s.share*100)+' percent health');
  }
  const mustering=f.muster>0&&!b.done;
  h.querySelector('.bh-phase').textContent=b.done?'Battle over':mustering?'Deploy':(b.drill?'Drill':'Battle');
  h.querySelector('.bh-clock').textContent=b.done?hudClock(f.step):mustering?hudClock(f.muster):hudClock(f.step);
  for(const x of h.querySelectorAll('.bh-speed button')){const on=Number(x.dataset.rate)===fightRate;x.setAttribute('aria-pressed',String(on))}
  h.querySelector('.bh-speed').hidden=!!b.done;
  h.querySelector('#bhBack').hidden=!!b.drill||!!b.done;
  const exit=h.querySelector('#bhExit');exit.hidden=!(b.drill&&!b.done);
  // Deployment banner
  const ban=h.querySelector('.bh-banner');ban.hidden=!mustering;
  if(mustering){
    ban.querySelector('span').textContent='Raiders forming up. Tap a group, then a green tile to place it.';
    const cd=ban.querySelector('.bh-count'),total=Math.max(hudMuster0,f.muster,1);
    cd.querySelector('b').textContent=hudClock(f.muster);
    cd.querySelector('u').style.width=Math.round(100*Math.max(0,Math.min(1,1-f.muster/total)))+'%';
    cd.classList.toggle('soon',f.muster<=5);
  }
  // Strength bar between the two sides
  {const a=hudSide(f,'ally'),o=hudSide(f,'foe'),tot=(a.share*a.start+o.share*o.start)||1,pa=Math.round(100*a.share*a.start/tot);
   const sb=h.querySelector('.bh-strength');sb.querySelector('.a').style.width=pa+'%';sb.querySelector('.f').style.width=(100-pa)+'%';sb.querySelector('em').style.left=pa+'%';
   sb.setAttribute('aria-label','Strength: defenders '+pa+' percent, raiders '+(100-pa)+' percent')}
  // Group cards
  const tray=h.querySelector('.bh-tray'),seen=new Set();
  for(const g of f.groups.filter(x=>x.side==='ally')){
    seen.add(g.id);
    let c=hudCards[g.id];
    if(!c){
      c=hudEl('button','card',tray);hudCards[g.id]=c;c.onclick=()=>pickGroup(g.id);
      for(const k of ['nm','ct','kinds','bar','od'])hudEl(k==='bar'?'i':'span',k,c);hudEl('u','',c.querySelector('.bar'));
    }
    const n=GroupBattle.groupCount(g),out=!n||g.routed;
    const spot=(f.walls||[]).includes(g.at)&&!g.pending;
    c.classList.toggle('sel',fightPick===g.id);c.classList.toggle('out',out);c.classList.toggle('shaken',!out&&GroupBattle.moraleOf(g)<GroupBattle.shakenBelow);c.dataset.form=g.form||'loose';c.setAttribute('aria-pressed',String(fightPick===g.id));
    c.querySelector('.nm').textContent=g.name.replace(/^.* · /,'')||g.name;
    c.querySelector('.ct').textContent=n;
    c.querySelector('.kinds').textContent=Object.keys(g.units).filter(k=>g.units[k]>0).map(k=>hudKinds[k]+g.units[k]).join(' ');
    c.querySelector('u').style.width=Math.round(hudHP(g,f)*100)+'%';
    c.querySelector('.od').textContent=g.pending?'Reserve':out?(g.routed?'Routed':'Fallen'):GroupBattle.moraleOf(g)<GroupBattle.shakenBelow?'Shaken':spot?'On wall':({hold:'Holding',move:'Moving',attack:'Attacking'})[g.order.kind]||'';
    c.setAttribute('aria-label',g.name+': '+n+' soldiers, '+Math.round(hudHP(g,f)*100)+' percent health');
  }
  for(const id of Object.keys(hudCards))if(!seen.has(Number(id))){hudCards[id].remove();delete hudCards[id]}
  const allRow=h.querySelector('.bh-all');allRow.hidden=!!b.done||mustering;
  const rb=h.querySelector('#bhRally'),ready=rallyReady(f);
  rb.disabled=!ready;rb.classList.toggle('on',!!f.rally&&f.step<f.rally.until);
  rb.textContent=f.rally&&f.step<f.rally.until?'Rallying':ready?'Rally':'Rally '+Math.max(0,(f.rallyAt||0)-f.step)+'s';
  // Orders for the picked group
  const orders=h.querySelector('.bh-orders:not(.bh-all)'),g=f.groups.find(x=>x.id===fightPick&&x.side==='ally');
  orders.hidden=!g||!!b.done;
  if(g){orders.querySelector('b').textContent=g.name.replace(/^.* · /,'')||g.name;
    for(const x of orders.querySelectorAll('button')){x.hidden=g.pending?x.dataset.order!=='release':x.dataset.order==='release';
      if(x.dataset.order.startsWith('form:'))x.setAttribute('aria-pressed',String((g.form||'loose')===x.dataset.order.slice(5)))}}
  h.querySelector('.bh-bottom').hidden=false;
  battleResult(h,b,f);
}

function battleResult(h,b,f){
  const r=h.querySelector('.bh-result');
  if(!b.done){r.hidden=true;return}
  const win=f.result==='victory';
  const foe=hudSide(f,'foe'),ally=hudSide(f,'ally');
  r.hidden=false;r.className='bh-result '+(win?'win':'lose');
  const lostSoldiers=Math.max(0,ally.start-ally.count);
  r.innerHTML='';
  const card=hudEl('div','',r);
  if(b.drill)hudEl('span','tag',card,'DRILL');
  hudEl('h2','',card,win?'Victory':'Defeat');
  if(f.foeArmy)hudEl('p','',card,f.foeArmy.faction+' · Commander '+f.foeArmy.commander.name+' · level '+f.foeArmy.commander.level);
  hudEl('p','',card,b.drill?'Nothing was lost. This was only a test.':win?'The raid is repelled.':'The defenses were breached.');
  const tbl=hudEl('div','bh-loss',card);
  for(const [name,s,ico] of [['Defenders',ally,'🛡'],['Raiders',foe,'⚔']]){
    const col=hudEl('div','col',tbl);hudEl('h3','',col,ico+' '+name);
    for(const [k,v] of [['Started',s.start],['Lost',Math.max(0,s.start-s.count)],['Left',s.count]]){const r=hudEl('p','',col);hudEl('span','',r,k);hudEl('b','',r,v)}
  }
  const dl=hudEl('dl','',card);
  for(const [k,v] of [['Time',hudClock(f.step)],...(b.wounded?[['Wounded, recovered',b.wounded]]:[]),['Raiders felled',Math.max(0,foe.start-foe.count)+' of '+foe.start],['Defenders lost',lostSoldiers+' of '+ally.start],
    ...(b.drill?[]:win?[['Reward','+20 XP']]:[])]){hudEl('dt','',dl,k);hudEl('dd','',dl,v)}
  const ok=hudEl('button','',card,'Continue');ok.id='bhContinue';
  ok.onclick=()=>{realm().battle=null;battleRender();stats()};
  ok.focus?.();
}
