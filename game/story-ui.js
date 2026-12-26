// Act 1 on the screen: the opening letter, the goal that is always in view, the choice after your first win, the rival, the council and the ending.
// Reads the running game through window.slice once a second and keeps its own state in K.story, which is saved with the kingdom.
(function(){
'use strict';
const G=window.slice,L=window.Lore,{S,K}=G;if(window.__noStory||!G||!L||!window.Story||!window.Goals||!K.playerLordId)return;
const css=document.createElement('style');css.textContent=`
#goal{position:fixed;z-index:7;left:8px;display:none;max-width:min(380px,calc(100vw - var(--maproom,116px)));border:2px solid #8a6a48;border-radius:12px;background:rgba(251,240,212,0.94);color:#4a3222;box-shadow:0 3px 10px rgba(0,0,0,.45);overflow:hidden}
#goal button{display:block;width:100%;min-height:44px;padding:8px 12px;border:0;background:none;color:inherit;font:14px/1.3 AscIcons,system-ui;text-align:left}
#goal .ch{display:block;font-size:12px;font-weight:600;color:#6b5136;margin-bottom:1px}#goal.slim .ch{display:none}#goal b{color:#8a3b16}#goal small{color:#7a6146;font-size:12.5px}#goal i{display:block;height:4px;background:#f6e2b3}#goal i::before{content:'';display:block;height:100%;width:var(--w,0%);background:#e2b84f}
#goalmark{position:fixed;z-index:4;width:0;height:0;pointer-events:none;display:none}
#goalmark::before{content:'';position:absolute;left:-26px;top:-26px;width:52px;height:52px;border:3px solid #8a6a48;border-radius:50%;animation:gm 1.6s ease-out infinite}
#goalmark::after{content:'\\25BC';position:absolute;left:-11px;top:-62px;font-size:22px;color:#b5301f;text-shadow:0 0 3px #fdf6e3,0 0 3px #fdf6e3}
@keyframes gm{from{transform:scale(.55);opacity:1}to{transform:scale(1.25);opacity:0}}
#letter{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(58,36,20,.55);padding:16px}
#letter section{width:min(420px,100%);max-height:calc(100dvh - 32px);overflow:auto;box-sizing:border-box;padding:18px;border:2px solid #8a6a48;border-radius:16px;background:linear-gradient(#fbf0d4,#fbf0d4);color:#4a3222;font:16px/1.5 AscIcons,Georgia,serif;text-align:center}
#letter svg{width:112px;height:auto;border-radius:12px}#letter h2{margin:8px 0 2px;font-size:22px;color:#8a3b16}#letter .who{font:13px AscIcons,system-ui;color:#7a6146}#letter p{margin:10px 0}
#letter .row{display:grid;gap:8px;margin-top:14px}#letter button{min-height:48px;padding:10px 14px;border:2px solid #8a6a48;border-radius:12px;background:#f6e2b3;color:#4a3222;font:600 16px AscIcons,system-ui}
#letter button small{display:block;font-weight:400;font-size:13px;color:#4a3222}#letter button.quiet{background:none;border-color:#cdb283;color:#7a6146}
#letter ul{list-style:none;margin:10px 0;padding:0;text-align:left;font:14px/1.4 AscIcons,system-ui}#letter li{padding:7px 4px;border-bottom:1px solid #cdb283}#letter li b{color:#8a3b16}
@media(prefers-reduced-motion:reduce){#goalmark::before{animation:none}}`;document.head.append(css);
// the whole campaign in three chapters: your clan, your kingdom, all eight
const CH={first:1,choice:1,ambition:1,ambition2:1,reunite:2,crown:2,done:3},chapter=n=>n===1?(/^Head/.test(me.role)?'Make '+clan(me).name+' strong':'Lead '+clan(me).name):n===2?'Win the crown of '+kin().name:'Reunite all eight kingdoms';
const lord=id=>L.lords.find(l=>l.id===id),clan=l=>L.clans.find(c=>c.id===l.clan),empire=id=>L.empires.find(e=>e.id===id),me=lord(K.playerLordId);
if(!me||!Story.kinOf(S))return;                                                 // a game from before lords had homes has no empire to win: it plays on as it was
const esc=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]),place=id=>S.places.find(p=>p.id===id),kin=()=>Story.kinOf(S),say=l=>l.says[(K.story&&K.story.done.length||0)%l.says.length];
const short=l=>l.name,her=e=>e.name.replace(/^The /,'the ');
const goal=document.createElement('div');goal.id='goal';const go=document.createElement('button');go.id='goalgo';goal.append(go,document.createElement('i'));
const mark=document.createElement('div');mark.id='goalmark';document.body.append(mark,goal);
let open=null,queue=[];
// letters nobody waits for (court, favours, plots, mysteries, a rival's taunts) keep a distance from each other and from the story. A raid, your story and answers to what you did come at once.
const POST={gap:180},mayWrite=()=>K.wroteAt==null||S.time<K.wroteAt||S.time-K.wroteAt>=POST.gap;   // GUESS: seconds of play
// one card at a time; the game stands still while you read
function card({who,title,text,list,buttons}){if(!list&&title!=='Your story'&&G.note){const kept=G.note({kind:'letter',icon:'\u{1F4DC}',title,text:(who?who.name+': ':'')+(text||[]).filter(Boolean).join(' ')});if(kept)kept.read=true}   // you are reading it now: it is kept in the reports, but not as unread
  return new Promise(done=>{const run=()=>{if(!list)K.wroteAt=S.time;const speed=S.speed;S.speed=0;open=document.createElement('div');open.id='letter';open.setAttribute('role','dialog');open.setAttribute('aria-label',title);
  const box=document.createElement('section');box.innerHTML=(who?Portraits.portraitSVG(who.id,112):'')+'<h2>'+esc(title)+'</h2>'+(who?'<div class="who">'+(title.includes(who.name)?'':esc(who.name)+' \u00b7 ')+esc(clan(who).name)+'</div>':'')+(text||[]).map(t=>'<p>'+esc(t)+'</p>').join('')+(list?'<ul>'+list.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'');
  const row=document.createElement('div');row.className='row';for(const b of buttons){const e=document.createElement('button');e.innerHTML=esc(b.label)+(b.note?'<small>'+esc(b.note)+'</small>':'');if(b.quiet)e.className='quiet';e.onclick=()=>{open.remove();open=null;S.speed=speed||1;done(b.id);const n=queue.shift();if(n)n()};row.append(e)}
  box.append(row);open.append(box);document.body.append(open);row.firstChild.focus({preventScroll:true})};open?queue.push(run):run()})}
const keep=()=>G.Economy.keepTier?G.Economy.keepTier(K):1;
const reach=p=>G.T.reachable?G.T.reachable(G.w,S.places[0],p):true;

// the two long letters about you and your empire. After "Play now" they come one by one, once the first town is taken
const ABOUT={me:(c)=>({who:me,title:'You are '+me.name,text:[me.story,c.story]}),realm:(c,e)=>({title:her(e).replace(/^t/,'T')+' is broken',text:[e.howItBroke]})};
async function opening(){const st=K.story,c=clan(me),e=empire(c.empire),f=st.friend&&lord(st.friend),t=place(st.target);
  if((window.ASCENSION_QUICK||window.ASCENSION_FILMED)&&t){st.untold=['me','realm'];await card({who:me,title:'Take '+t.name,text:['Chapter 1: '+chapter(1)+'. It begins with one town. '+S.armies.filter(a=>a.owner==='you').reduce((n,a)=>n+a.count,0)+' soldiers wait for your word.','Tap the town, then tap March.'],buttons:[{id:0,label:'Show me '+t.name}]});return look(t)}
  const skip=await card({who:me,title:'You are '+me.name,text:[me.story,c.story],buttons:[{id:0,label:'Go on'},{id:1,label:'Skip the story',quiet:true}]});if(skip)return look(t);
  if(await card({title:her(e).replace(/^t/,'T')+' is broken',text:[e.howItBroke],buttons:[{id:0,label:'Go on'},{id:1,label:'Skip',quiet:true}]}))return look(t);
  if(t){await card({who:f||me,title:f?'A letter from '+f.name:'Your first step',text:[f?'\u201c'+say(f)+'\u201d':'',Story.heldText(L,t)+' '+(st.why==='aim'?'You have sworn to see it in the right hands.':'Whoever takes it will be heard in the council.')+' Your army of '+S.armies.filter(a=>a.owner==='you').reduce((n,a)=>n+a.count,0)+' stands ready at '+S.places[0].name+'.'].filter(Boolean),
      buttons:[{id:0,label:'Show me '+t.name}]})}
  look(t)}
// put the place in the middle; at the first step your army is already chosen, so one tap on the place sends it
function look(p,tap){if(!p)return;if(G.atlas)G.leaveAtlas(p.x,p.y,null);if(G.inside)G.leavePlace();const mine=S.armies.find(a=>a.owner==='you');
  // Show goes to the goal; tapped again there, it goes back to your army
  if(tap&&G.W3&&G.W3()&&G.glideTo){const q=G.toScreen(p.x+.5,p.y+.5),c=document.querySelector('canvas'),there=Math.hypot(q[0]/c.width-.5,q[1]/c.height-.5)<.12;if(there&&mine){G.glideTo(mine);G.info('Your army. Tap Show again for '+p.name+'.')}else{G.glideTo(p);if(mine&&!mine.path){S.selected=mine.id;G.info('Tap '+p.name+', then tap March.')}}return}
  G.centerOn(p);if(K.story.step==='first'){const a=S.armies.find(a=>a.owner==='you');if(a){S.selected=a.id;const off=G.frameBoth&&G.frameBoth(a,p);document.getElementById('info').textContent='Your army is ready. Tap '+(off?'Show above, then ':'')+p.name+', then tap March.'}}}

async function choose(){const st=K.story,p=place(st.target),f=st.friend&&lord(st.friend),rec=L.places.find(x=>x.id===Story.loreId(p));if(!p||!f){Story.advance(L,S,K,st);return}
  const lost=/lost seat/.test(rec&&rec.tenure||'')&&rec.tenure.includes(clan(f).name);
  const r=await card({who:f,title:p.name+' is yours',text:['\u201c'+say(f)+'\u201d',lost?clan(f).name+' held '+p.name+' before it was lost. Everyone is waiting to see what you do.':f.name+' asks you to leave '+p.name+' in the care of '+clan(f).name+'.'],
    buttons:[{id:'give',label:'Give it to '+f.name,note:'Your empire warms to you, and '+clan(f).name+' votes with you'},{id:'keep',label:'Keep it for '+clan(me).name,note:'A second place and room for one more army, but your empire cools'}]});
  const k=kin();
  if(r==='give'){for(const a of S.armies)if(a.owner==='you'&&Math.hypot(a.x-p.x,a.y-p.y)<4)a.path=null;S.cities&&(K.cities=K.cities.filter(c=>c!==S.cities[p.id]));p.owner=k.id;p.kingdom=k.id;p.troops=null;p.takenAt=S.time;p.garrison=Math.max(p.garrison,Math.round(p.max*.5));k.relation=Math.min(100,(k.relation||0)+20);st.given=f.id;K.res.gold+=150;
    G.toast(f.name+' will not forget this. +150 gold','\u{1F4DC}');G.rebakeTerritory()}
  else{k.relation=Math.max(-20,(k.relation||0)-15);st.kept=f.id;G.toast('You keep '+p.name+'. '+f.name+' says nothing at all.','\u{1F4DC}')}
  Story.advance(L,S,K,st);announce()}
function announce(){const st=K.story,n=Story.now(L,S,K,st,keep());if(st.step==='ambition'||st.step==='ambition2')card({who:me,title:'Your ambition',text:['\u201c'+st.trial.want+'\u201d',n.title+'.'],buttons:[{id:0,label:'So be it'}]});
  else if(st.step==='reunite'){const e=empire(clan(me).empire),r=Story.reunion(S,e.id);card({who:me,title:'Chapter 2: '+chapter(2),text:[clan(me).name+' follows you now. Next, bring your kingdom together: '+r.need+' of its '+r.all+' towns and castles must be held by you or your fellow clans.','They hold '+r.held+' today.'],buttons:[{id:0,label:'To work'}]})}
  else if(st.step==='crown')card({who:me,title:'The council can meet',text:['The empire is whole again. Six clans will choose who leads it. Win more than half.'],buttons:[{id:0,label:'Good'}]});paint(true)}

async function council(){const st=K.story,v=Story.votes(L,S,K,st),t=Story.tally(v),list=v.map(x=>'<b>'+(x.yes?'\u2714':'\u2718')+' '+esc(x.name)+'</b> \u00b7 '+esc(x.head)+' '+esc(x.why));
  const r=await card({who:me,title:'The council: '+t.yes+' of '+t.all+' with you',text:[t.passes?'You have the votes. Call them to the table?':'You need '+(Math.floor(t.all/2)+1)+'. Envoys, land, victories and old friends win votes.'],list,buttons:t.passes?[{id:1,label:'Call the vote'},{id:0,label:'Not yet',quiet:true}]:[{id:0,label:'Back to work'}]});
  if(!r)return;const e=empire(clan(me).empire),mins=Math.round((S.time-st.started)/60),k=kin();
  const title=st.goals.find(g=>g.type==='title'&&g.target&&g.target!==me.id),heir=title&&lord(title.target),wins=(K.renownLedger&&K.renownLedger.ids||[]).length;
  st.crowned=S.time;K.crown={empire:e.id,lord:me.id,at:S.time};k.relation=100;Story.advance(L,S,K,st);G.saveGame('crown');
  await card({who:heir||me,title:heir?heir.name+' is crowned':'You lead '+her(e),text:[heir?'You put '+heir.name+' on the throne, and '+her(e)+' follows your word.':'The clans rise. '+her(e).replace(/^t/,'T')+' is whole, and it is yours to lead.',st.given?'You gave away your first conquest, and it came back to you as a crown.':'You kept what you took, and in the end they came to you anyway.',mins+' minutes, '+wins+' victories, '+S.places.filter(p=>p.owner==='you').length+' places.','Seven empires still stand apart.'],buttons:[{id:0,label:'Rule on'}]});paint(true)}

// ---- the rival: a letter early on, then he comes himself; beaten, he returns with more men and a different tone. GUESS timings.
const RAID={intro:240,first:480,again:780,warn:75,max:4};
// what happened between you two: called by the battle code, the court and the realms list. It ends up in his book (grudge.js)
function remember(lordId,kind,place){const st=K.story;if(!st||!st.rival||lordId!==st.rival||!window.Grudge)return false;Grudge.add(st,kind,S.time,place&&place.name||place||null);return true}
function fought(b,won){const id=b.foe&&b.foe.lord||b.host&&b.host.lord,pl=b.defend||b.foe&&b.foe.place;if(!id)return;if(b.duel!=null)remember(id,b.duel?'duel-won':'duel-lost',pl);if(won)remember(id,b.defend?'beat-wall':'beat-field',pl);else if(b.defend)remember(id,'took-mine',pl);
  if(won&&b.foe.place&&!b.defend){const st=K.story,k=S.kingdoms.kingdoms.find(k=>k.id===b.foe.place.kingdom),his=k&&st&&st.rival&&k.empire===clan(lord(st.rival)).empire;if(his)remember(st.rival,(st.grudge?.book||[]).some(e=>e.kind==='took-mine'&&e.place===pl.name)?'retook':'took-his',pl)}}
async function write(r,k){if(!mayWrite())return false;const st=K.story,m=Grudge.letter(st,r.personality,S.time);if(!m)return false;Grudge.sent(st,S.time);
  const text=m.text.map(t=>'\u201c'+t+'\u201d'),B=[{id:'civil',label:'Answer with respect',note:'He calms down a little'},{id:'mock',label:'Mock him',note:'He comes sooner, with more men and less sense'}];
  if(K.res.gold>=Grudge.PRICE&&st.party==null)B.push({id:'pay',label:'Send '+Grudge.PRICE+' gold',note:'He stays away for fifteen minutes'});B.push({id:'none',label:'Do not answer',quiet:true});
  if(m.peace){text.push('\u201cI am tired of this, and you have never lied to me. Shall we end it?\u201d');B.unshift({id:'peace',label:'Make peace',note:'He will never march on you again'})}
  const how=await card({who:r,title:'A letter from '+r.name,text,buttons:B}),out=Grudge.answer(st,how);if(out.gold)K.res.gold-=out.gold;if(out.later)st.nextRaid=Math.max(st.nextRaid,S.time)+out.later;if(out.sooner)st.nextRaid=Math.min(st.nextRaid,S.time+out.sooner);
  if(out.peace){k.relation=Math.max(k.relation||0,25);G.toast(r.name+' lays down the feud','\u{1F91D}')}return true}
function rivalTick(){const st=K.story;if(!st.rival||open||G.battle||G.offer||G.contact||document.hidden)return;const r=lord(st.rival),t=S.time-st.started,k=S.kingdoms.kingdoms.find(k=>k.empire===clan(r).empire);if(!k||k.fallen)return;
  if((K.captives||[]).some(c=>c.id===r.id)){if(st.party)st.party=null;st.held=true;return}if(st.held){st.held=false;st.nextRaid=S.time+RAID.again}   // he sits in your tower: no raids and no letters
  if(st.met&&!st.party&&window.Grudge){const n=S.places.filter(p=>p.owner==='you'&&p.kind!=='camp').length;if(n>=6&&!st.grew){st.grew=true;remember(r.id,'grew')}if(st.crowned&&!st.toldCrown){st.toldCrown=true;remember(r.id,'crowned')}write(r,k);if(open)return}
  if(!st.met&&t>RAID.intro&&st.step!=='first'&&mayWrite()||!st.met&&t>RAID.first-90){st.met=true;st.nextRaid=S.time+Math.max(120,RAID.first-t);k.met=true;
    card({who:r,title:'A rival',text:['\u201c'+say(r)+'\u201d',(st.rivalWhy?short(r)+': '+st.rivalWhy+'. ':'')+r.name+' of '+her(empire(clan(r).empire))+' has heard your name and does not like it. Expect a visit.'],buttons:[{id:0,label:'Let them come'}]});return}
  const party=st.party&&S.armies.find(a=>a.id===st.party);
  if(st.party&&!party){st.beaten=(st.beaten||0)+1;st.party=null;st.nextRaid=S.time+RAID.again;                    // his army is gone
    card({who:r,title:short(r)+' is beaten',text:[r.personality.C>=4?'\u201cYou fight like a book I have now read. We will meet again.\u201d':r.personality.M>=4?'\u201cYou spared more of my men than I would have asked. I will remember that too.\u201d':'\u201cCount your dead tonight. Next time I bring more.\u201d'],buttons:[{id:0,label:'We will be ready'}]});return}
  if(st.party&&party&&party.target!==st.aim&&!party.held){party.grudge=false;st.party=null;st.nextRaid=S.time+RAID.again;return}   // he did what he came for and goes home as an ordinary army
  if(st.met&&!st.party&&st.raids<(window.Grudge?Grudge.raids(st,RAID.max):RAID.max)&&S.time>st.nextRaid&&!Kingdoms.pactActive(k)&&Kingdoms.statusOf(k)!=='Ally'){
    const mine=S.places.filter(p=>p.owner==='you'&&p.kind!=='camp'),aim=mine.slice(1).sort((a,b)=>a.garrison-b.garrison)[0]||mine[0];if(!aim)return;
    const men=Math.max(70,Math.min(280,(window.Grudge?n=>Grudge.men(st,n):Math.round)(Kingdoms.defenceOf(aim)*(.75+.2*st.raids)+25*st.raids))),a=Kingdoms.raidParty(G.kingEnv(),k,{id:r.id,name:r.name,style:clan(r).style},aim,men,RAID.warn);if(!a){st.nextRaid=S.time+120;return}
    st.party=a.id;st.aim=aim.id;st.raids++;k.relation=Math.min(k.relation||0,Kingdoms.WAR_AT-5);
    card({who:r,title:short(r)+(st.raids>1?' is back':' is coming'),text:[(window.Grudge&&Grudge.furious(st)?'He is '+Grudge.mood(st.grudge)+': he will look for you in the fight. ':'')+men+' soldiers march on '+aim.name+'. They will be there in about '+RAID.warn+' seconds.','Bring your army home to stand with the garrison, or meet them on the road.'],buttons:[{id:0,label:'Show me '+aim.name}]}).then(()=>{if(G.inside)G.leavePlace();G.panel.style.display='none';G.centerOn(aim)})}}
// ---- the goal that is always in view
let last='';
function paint(force){const st=K.story;if(!st)return;const n=st.step==='done'&&window.ReunionUI&&ReunionUI.goal()||Story.now(L,S,K,st,keep()),busy=G.battle||G.inside||G.atlas||G.offer||G.contact;goal.style.display=busy||!n.title?'none':'block';goal.style.top=(document.getElementById('top').getBoundingClientRect().bottom+8)+'px';
  const key=n.title+n.have+n.ready+(st.step==='done'?n.text:'');if(key!==last||force){last=key;const p=n.place&&place(n.place);go.innerHTML='<span class="ch">Chapter '+CH[st.step]+' \u00b7 '+esc(chapter(CH[st.step]))+'</span><b>'+esc(n.title)+'</b><br><small>'+(st.step==='crown'?(n.have+' of '+(n.need*2-2)+' clans with you'):n.need>1&&st.step!=='done'?Math.min(n.have,n.need)+' of '+n.need+(st.trial&&st.trial.kind==='renown'?' \u00b7 win battles to earn it':''):n.text||'')+(p||st.step==='crown'||st.step==='done'?' \u00b7 <u>'+(st.step==='crown'?'See the votes':'Show')+'</u>':'')+'</small>';goal.lastChild.style.setProperty('--w',(n.need?100*Math.min(1,n.have/n.need):0)+'%')}
  {const t=document.getElementById('toasts');if(t&&goal.style.display==='block')t.style.top=(goal.getBoundingClientRect().bottom+8)+'px'}   // messages go under the goal, not over it
  return n}
go.onclick=()=>{const st=K.story;if(open)return;if(st.step==='done'&&window.ReunionUI&&ReunionUI.goal())return ReunionUI.view();if(st.step==='crown')return council();const n=Story.now(L,S,K,st,keep()),p=n.place&&place(n.place);if(p)return look(p,true);
  card({who:me,title:'Your story',text:n.text?[n.text]:[],list:steps(),buttons:[{id:0,label:'Back'}]})};
function rivalLine(){const st=K.story,g=st.grudge;if(!st.met||!st.rival)return[];const r=lord(st.rival);return['<b>\u2694 '+esc(r.name)+'</b> \u00b7 '+esc(g&&window.Grudge?Grudge.mood(g):'your rival')+(st.beaten?' \u00b7 beaten '+st.beaten+(st.beaten>1?' times':' time'):'')]}
function steps(){const st=K.story,at=Story.STEPS.indexOf(st.step),names=['Win your first town','Decide its fate','Your ambition','Your greater ambition','Bring your kingdom together','Win the council vote'],line=(t,i)=>(i<at?'\u2714 ':i===at?'<b>\u25B6 ':'\u00b7 ')+t+(i===at?'</b>':''),head=n=>'<b style="font:700 18px Almendra,AscIcons,serif">'+n+'. '+esc(chapter(n))+'</b>';return[head(1),...names.slice(0,4).map(line),head(2),...names.slice(4).map((t,i)=>line(t,i+4)),head(3),line('Seven more crowns, by the sword or by friendship',6)].concat(rivalLine())}
const road=()=>card({who:me,title:'Your road to the crown',list:steps(),buttons:[{id:0,label:'Back'}]});
// follow the marked place on the screen
(function track(){const st=K.story,n=st&&Story.now(L,S,K,st,1),p=n&&n.place&&place(n.place);if(!p||G.battle||G.inside||G.atlas||G.offer||G.contact||open){mark.style.display='none'}else{const [x,y]=G.toScreen(p.x+.5,p.y+.5).map(v=>v/devicePixelRatio),top=document.getElementById('top').getBoundingClientRect().bottom;if(x<0||y<top+40||x>innerWidth||y>innerHeight)mark.style.display='none';else{mark.style.display='block';mark.style.transform='translate('+x+'px,'+y+'px)'}}requestAnimationFrame(track)})();
function tick(){const st=K.story;if(!st||open)return;if(G.battle||G.offer||G.contact){paint();return}
  const n=paint();
  if(st.step==='first'){const p=place(st.target);if(!p||n.lost){st.target=null;const f=Story.firstTarget(L,me,st.goals,S,reach);if(f){st.target=f.p.id;f.p.promised=me.id}else{st.step='choice';Story.advance(L,S,K,st);announce()}return}
    if(n.done){delete p.promised;if(p.fullMax){p.max=p.fullMax;delete p.fullMax}Story.advance(L,S,K,st);choose()}return}
  if(st.step==='choice'){choose();return}
  if(st.untold&&st.untold.length&&st.step!=='first'&&mayWrite()&&!G.inside&&G.panel.style.display!=='block'){const k=st.untold.shift(),c=clan(me);if(!st.untold.length)delete st.untold;card({...ABOUT[k](c,empire(c.empire)),buttons:[{id:0,label:'Go on'}]});return}
  if(n.done&&st.step!=='done'){const was=n.title;K.res.gold+=100;K.res.wood+=250;K.res.stone+=250;Story.advance(L,S,K,st);G.toast('Done: '+was+'. +100 gold, +250 wood, +250 stone','\u{1F451}');announce();return}
  rivalTick()}
if(!K.story){K.story=Story.begin(L,Goals.goalsFor(me.id),S,K,me.id,reach);if(!K.story)return;if(K.story.step!=='first'){K.story.step='choice';Story.advance(L,S,K,K.story)}if(S.time<60)opening()}
paint(true);setInterval(tick,1000);
window.StoryUI={road,chapter,POST,mayWrite,remember,fought,council,opening,choose,rivalTick,RAID,tick,card,get open(){return !!open}};
})();
