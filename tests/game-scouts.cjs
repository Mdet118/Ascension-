// Scouts (game/scouts.js): an army sends a small party that rides out fast, turns at the spot, rides back and rejoins;
// it takes riders cavalry-first, refuses when the army is too small or already has a scout out, and dies if a hostile army catches it.
const assert=require('node:assert/strict');
const T=require('../slice/terrain.js'),Sc=require('../game/scouts.js');
const w=T.generate(7,128);let n=0,ids=0;const ok=(c,m)=>{assert(c,m);n++};
const env=(armies,hostile)=>({T,w,armies,hostile:hostile||(a=>a.owner==='foe'),base:.9,makeId:k=>k+'-'+(++ids)});
// a land spot and a target 20 cells away on the same land
let start=null,goal=null;for(let i=0;i<128*128&&!goal;i++){const x=i%128,y=(i/128)|0;if(T.cellSpeed(w,x,y)>=1&&x>20&&y>40){const p=T.findPath(w,{x,y},{x:x+20,y},false,{snapTo:true});if(p&&p.length>2){start={x,y};goal={x:x+20,y}}}}
ok(start&&goal,'found a walkable test route');
const army=()=>({id:'army-1',owner:'you',x:start.x,y:start.y,count:60,troops:{infantry:30,archers:20,cavalry:10}});
// refusals
{const st=Sc.state();ok(Sc.cannot(st,{owner:'you',count:14,id:'a'})!=='','too small an army cannot spare scouts');ok(Sc.cannot(st,{owner:'foe',count:99,id:'b'})!=='','only your armies');
 const a=army();ok(Sc.launch(st,a,goal,env([a])).ok,'launch works');ok(!Sc.launch(st,a,goal,env([a])).ok,'one scout per army at a time');ok(Sc.cannot(st,a).includes('already'),'reason says already out')}
// riders come from cavalry first; count drops by SIZE; a full trip returns them
{const st=Sc.state(),a=army(),E=env([a]);const r=Sc.launch(st,a,goal,E);
 ok(r.ok&&a.count===60-Sc.SIZE&&a.troops.cavalry===10-Sc.SIZE&&a.troops.infantry===30,'cavalry first, count drops by SIZE');
 let turned=false,back=false,t=0,maxD=0;for(;t<600&&!back;t+=.1){for(const e of Sc.tick(st,E,.1)){if(e.type==='turned')turned=true;if(e.type==='back')back=true}if(st.list[0])maxD=Math.max(maxD,Math.hypot(st.list[0].x-a.x,st.list[0].y-a.y))}
 ok(turned,'the scout reaches the spot and turns');ok(maxD>15,'it really rode out (max '+maxD.toFixed(1)+' cells)');ok(back,'it comes back');
 ok(a.count===60&&a.troops.cavalry===10&&st.list.length===0,'riders rejoin and the scout is gone');
 // faster than the army: an army at base speed would need the plain travel time; a scout's round trip is well under 2x that
 const tt=T.travelTime(w,T.findPath(w,start,goal,false,{snapTo:true}),.9).seconds;ok(t<tt*2*.6,'round trip '+t.toFixed(0)+'s beats the army one way x2 ('+(tt*2).toFixed(0)+'s)')}
// the army moves while the scout is out: it still finds it
{const st=Sc.state(),a=army(),E=env([a]);Sc.launch(st,a,goal,E);let back=false;for(let t=0;t<900&&!back;t+=.1){if(t>5&&t<15)a.x=Math.max(1,a.x-.05);for(const e of Sc.tick(st,E,.1))if(e.type==='back')back=true}
 ok(back&&a.count===60,'finds its army after it moved')}
// a hostile army in the way kills it, an ally does not; an army that is gone loses its scout
{const st=Sc.state(),a=army(),foe={id:'f',owner:'foe',x:goal.x,y:goal.y,count:30},E=env([a,foe]);Sc.launch(st,a,goal,E);let ev=[];for(let t=0;t<600&&st.list.length;t+=.1)ev=ev.concat(Sc.tick(st,E,.1));
 ok(ev.some(e=>e.type==='killed'&&e.by===foe)&&a.count===60-Sc.SIZE,'caught by a hostile army: the riders are lost')}
{const st=Sc.state(),a=army(),al={id:'k',owner:'k1',x:goal.x,y:goal.y,count:30},E=env([a,al],x=>false);Sc.launch(st,a,goal,E);let back=false;for(let t=0;t<900&&!back;t+=.1)for(const e of Sc.tick(st,E,.1))if(e.type==='back')back=true;
 ok(back&&a.count===60,'an ally does not stop it')}
{const st=Sc.state(),a=army(),arms=[a],E=env(arms);Sc.launch(st,a,goal,E);arms.length=0;const ev=Sc.tick(st,E,.1);ok(ev[0]&&ev[0].type==='lost'&&st.list.length===0,'army gone: the scout is lost')}
// sight and saves
{const st=Sc.state(),a=army();Sc.launch(st,a,goal,env([a]));ok(Sc.sight(st)[0].base===Sc.SIGHT,'scouts are fog sight sources');
 const back=Sc.restore(JSON.parse(JSON.stringify(st)));ok(back.list.length===1&&back.list[0].troops.cavalry===Sc.SIZE,'save round trip');ok(Sc.restore({list:[{x:'bad'}]}).list.length===0&&Sc.restore(null).list.length===0,'bad save data is dropped')}
// an army without a troop breakdown
{const a={id:'z',owner:'you',x:start.x,y:start.y,count:40};const got=Sc.take(a);ok(a.count===35&&got.infantry===5,'count-only army');Sc.giveBack(a,got);ok(a.count===40,'give back')}
console.log('game-scouts: '+n+' checks passed');
