// Scouts for the redesign (owner request, 2026-12-19: "armies should have option to send scout").
// Pure code (no screen, no clock of its own): a selected army can send a small mounted party to a spot on the map.
// The party rides out fast, sees far through the fog on the way, turns round at the spot and rides back to its army,
// where its riders rejoin. A hostile army that catches it (close enough) kills it. Numbers marked GUESS are first guesses.
(function(root){
'use strict';
const SIZE=5;            // GUESS: riders taken from the army (cavalry first, then archers, then infantry)
const MIN_LEFT=10;       // GUESS: the army must keep at least this many soldiers
const SPEED=2.4;         // GUESS: times the base march speed (scouts are light riders and ignore the army's commander)
const SIGHT=9;           // GUESS: sight radius in cells, before the high-ground bonus (an army sees 10)
const CATCH=1.6;         // GUESS: a hostile army this close (cells) catches and kills the party
const REPATH=3;          // seconds between re-routes on the way back (the army may have moved)
const HOME=1.6;          // cells: close enough to the army to rejoin it

function state(){return{list:[]}}
function outOf(st,armyId){return st.list.find(s=>s.army===armyId)||null}

// why an army cannot send a scout now, or '' if it can
function cannot(st,army){if(!army||army.owner!=='you')return'pick one of your armies';if(outOf(st,army.id))return'this army already has a scout out';
  if((army.count||0)-SIZE<MIN_LEFT)return'the army needs at least '+(SIZE+MIN_LEFT)+' soldiers to spare '+SIZE+' scouts';return''}

// take SIZE riders from an army's troop types, cavalry first; returns what was taken
function take(army){const t=army.troops||{},got={infantry:0,archers:0,cavalry:0};let need=SIZE;
  for(const k of['cavalry','archers','infantry']){const n=Math.min(need,Math.max(0,Math.floor(t[k]||0)));if(n>0){t[k]-=n;got[k]+=n;need-=n}}
  if(need>0)got.infantry+=need;            // an army without a troop breakdown: count only
  army.count-=SIZE;return got}
function giveBack(army,got){army.troops=army.troops||{infantry:0,archers:0,cavalry:0};for(const k in got)army.troops[k]=(army.troops[k]||0)+got[k];army.count+=SIZE}

// send a scout from an army toward a spot. env: {T,w,makeId}. Returns {ok,scout,reason}
function launch(st,army,to,env){const why=cannot(st,army);if(why)return{ok:false,reason:why};
  const path=env.T.findPath(env.w,{x:Math.round(army.x),y:Math.round(army.y)},{x:Math.round(to.x),y:Math.round(to.y)},false,{snapTo:true});
  if(!path||path.length<2)return{ok:false,reason:'no way there over land'};path[0]={x:army.x,y:army.y};
  const sc={id:env.makeId('scout'),army:army.id,x:army.x,y:army.y,to:{x:path[path.length-1].x,y:path[path.length-1].y},phase:'out',path,prog:{seg:0,f:0,done:false},troops:take(army),since:0};
  st.list.push(sc);return{ok:true,scout:sc}}

// advance every scout by dt seconds. env: {T,w,armies,hostile:a=>bool,base}. Returns events [{type:'turned'|'back'|'killed'|'lost',scout,by}]
function tick(st,env,dt){const ev=[];
  for(const sc of st.list.slice()){const home=env.armies.find(a=>a.id===sc.army);
    const foe=env.armies.find(a=>a.id!==sc.army&&env.hostile(a)&&(a.count||0)>0&&Math.hypot(a.x-sc.x,a.y-sc.y)<CATCH);
    if(foe){st.list.splice(st.list.indexOf(sc),1);ev.push({type:'killed',scout:sc,by:foe});continue}
    if(!home){st.list.splice(st.list.indexOf(sc),1);ev.push({type:'lost',scout:sc});continue}   // its army is gone: the riders scatter
    if(sc.phase==='back'&&Math.hypot(home.x-sc.x,home.y-sc.y)<HOME){giveBack(home,sc.troops);st.list.splice(st.list.indexOf(sc),1);ev.push({type:'back',scout:sc});continue}
    sc.since+=dt;
    if(sc.phase==='back'&&(sc.since>=REPATH||!sc.path||sc.prog.done)){sc.since=0;const p=env.T.findPath(env.w,{x:Math.round(sc.x),y:Math.round(sc.y)},{x:Math.round(home.x),y:Math.round(home.y)},false,{snapTo:true});
      if(p&&p.length>=2){p[0]={x:sc.x,y:sc.y};sc.path=p;sc.prog={seg:0,f:0,done:false}}else{sc.x+=(home.x-sc.x)*Math.min(1,dt*2);sc.y+=(home.y-sc.y)*Math.min(1,dt*2)}}  // already beside it, or cut off: close in directly
    if(sc.path&&!sc.prog.done){const r=env.T.advance(env.w,sc.path,sc.prog,dt,env.base*SPEED);sc.prog=r;sc.x=r.x;sc.y=r.y}
    if(sc.phase==='out'&&sc.prog.done){sc.phase='back';sc.path=null;sc.since=REPATH;ev.push({type:'turned',scout:sc})}}
  return ev}

// sight sources for the fog: {x,y,base} (the game applies the high-ground bonus)
function sight(st){return st.list.map(s=>({x:s.x,y:s.y,base:SIGHT}))}

// saves: plain objects; drop anything malformed
function restore(data){const st=state();if(data&&Array.isArray(data.list))for(const s of data.list)if(s&&typeof s.x==='number'&&typeof s.y==='number'&&s.army&&s.troops)st.list.push(s);return st}

const Scouts={SIZE,MIN_LEFT,SPEED,SIGHT,CATCH,state,outOf,cannot,take,giveBack,launch,tick,sight,restore};
if(typeof module!=='undefined'&&module.exports)module.exports=Scouts;else root.Scouts=Scouts;
})(typeof globalThis!=='undefined'?globalThis:this);
