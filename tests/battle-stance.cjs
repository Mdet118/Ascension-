// Battle stances (owner request): All engage / All hold, and your squads attack the moment the setup timer ends.
const assert=require('node:assert/strict');const S=require('../slice/squads.js');
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mk=(mode,foeMode)=>{const b=S.create([{type:'infantry',count:100},{type:'archers',count:60}],[{type:'infantry',count:100}],{w:96,h:56},undefined,{youX:20,foeX:76,mode});if(foeMode)S.setMode(b,'foe',foeMode);return b};
const you=b=>b.squads.filter(q=>q.side==='you'),foe=b=>b.squads.filter(q=>q.side==='foe');
const adv=(b,secs)=>{for(let i=0;i<secs*20&&!b.over;i++)S.step(b,.05)};
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++};
// 1. engage: orders are given the moment the timer ends
{const b=mk('engage','hold');adv(b,S.SETUP-.05);ok(you(b).every(q=>!q.attack),'nobody is ordered during setup');adv(b,.2);ok(you(b).every(q=>q.attack),'every squad has a target right after the timer ends');
  ok(you(b).every(q=>q.attack===foe(b)[0].id),'the target is the nearest foe');
  const d0=dist(you(b)[0],foe(b)[0]);adv(b,6);ok(dist(you(b)[0],foe(b)[0])<d0-3,'engaged squads close the gap (held foe stays put)');
  ok(S.modeOf(b,'you')==='engage','mode reads back as engage')}
// 2. free mode (old behaviour): a far squad stays put against a holding foe
{const b=mk('free','hold');adv(b,S.SETUP+8);const q=you(b)[0];ok(Math.abs(q.x-20)<.01&&you(b).every(q=>!q.attack),'free mode: squads wait for orders');ok(S.modeOf(b,'you')==='free','mode reads back as free')}
// 3. hold: the foe walks in, your squads do not move but fire in range
{const b=mk('hold');const p0=you(b).map(q=>[q.x,q.y]);adv(b,S.SETUP+40);you(b).forEach((q,i)=>ok(dist(q,{x:p0[i][0],y:p0[i][1]})<.01,'held squad '+q.id+' did not move'));
  ok(foe(b)[0].count<100||you(b).some(q=>q.count<q.start),'the fight still happens at the held line')}
// 4. setMode mid-fight drops orders; hold then engage again
{const b=mk('engage','hold');adv(b,S.SETUP+2);ok(you(b).some(q=>q.attack),'engaged squads have targets');S.setMode(b,'you','hold');ok(you(b).every(q=>!q.attack&&!q.path&&!q.chase),'hold clears every order');
  const pos=you(b).map(q=>[q.x,q.y]);adv(b,3);you(b).forEach((q,i)=>ok(dist(q,{x:pos[i][0],y:pos[i][1]})<.01,'still holding'));
  S.setMode(b,'you','engage');adv(b,1.2);ok(you(b).every(q=>q.attack),'engage again re-targets at once')}
// 5. an explicit order beats the stance
{const b=mk('engage','hold');adv(b,S.SETUP+.5);const q=you(b)[0];S.setPath(b,q.id,[{x:q.x,y:q.y-8}]);const y0=q.y;adv(b,3);ok(q.y<y0-3,'squad follows its own move order in engage mode')}
// 6. pressing hold during setup keeps everyone still when the timer ends
{const b=mk('engage','hold');adv(b,5);S.setMode(b,'you','hold');adv(b,S.SETUP+3);ok(you(b).every(q=>!q.attack&&Math.abs(q.x-20)<.01),'hold chosen in setup survives the timer')}
// 7. a dead target is replaced
{const b=mk('engage');adv(b,S.SETUP+90);ok(!!b.over,'an engaged battle reaches a result')}
console.log('battle stance tests passed ('+n+' checks)');
