// The reports list: every message worth reading again, kept with the save. Pure code.
(function(root){
'use strict';
const KEEP=80,KINDS=[['all','All'],['battle','Battles'],['letter','Letters'],['city','City'],['world','World']];
const BY_ICON={'\u{1F3D7}':'city','\u{1F4DC}':'world','\u2694':'world','\u{1F37A}':'city','\u{1F396}':'battle','\u{1F3C6}':'battle','\u{1F525}':'battle','\u{1F6E1}':'battle','\u{1F451}':'letter'};
const kindOf=icon=>BY_ICON[icon]||'world';
function add(k,r,now){const L=k.reports=k.reports||[],last=L[L.length-1];
  if(last&&last.title===(r.title||'')&&last.text===(r.text||'')&&now-last.t<60000){last.t=now;last.n=(last.n||1)+1;last.read=false;return last}     // the same news twice in a minute is one line
  const e={id:(k.reportNo=(k.reportNo||0)+1),t:now,kind:r.kind||'world',icon:r.icon||'',title:r.title||'',text:r.text||''};if(r.place)e.place=r.place;if(r.who)e.who=r.who;L.push(e);while(L.length>KEEP)L.shift();return e}
const list=(k,kind)=>(k.reports||[]).filter(r=>!kind||kind==='all'||r.kind===kind).slice().reverse();
const unread=(k,kind)=>list(k,kind).filter(r=>!r.read).length;
function markRead(k,kind){for(const r of list(k,kind))r.read=true}
function ago(ms){const m=Math.floor(ms/60000);return m<1?'just now':m<60?m+' min ago':m<1440?Math.floor(m/60)+' h ago':Math.floor(m/1440)+' d ago'}
// a battle in numbers. b: the squad battle; side counts from its squads
function battle(b,won,where,extra){const sum=(s,f)=>Math.round(b.squads.filter(q=>q.side===s).reduce((n,q)=>n+f(q),0)),mine=sum('you',q=>q.start),left=sum('you',q=>q.dead?0:q.count),foe=sum('foe',q=>q.start),foeLeft=sum('foe',q=>q.dead?0:q.count);
  return{kind:'battle',icon:won?'\u2694':'\u{1F480}',title:(won?'Victory ':'Defeat ')+where,text:'You: '+mine+' fought, '+(mine-left)+' lost. Enemy: '+foe+' fought, '+(foe-foeLeft)+' lost.'+(extra?' '+extra:'')}}
const API={KEEP,KINDS,kindOf,add,list,unread,markRead,ago,battle};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Reports=API;
})(typeof globalThis!=='undefined'?globalThis:this);
