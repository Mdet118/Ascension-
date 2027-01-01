// Three tasks of the day: one in Endless Waves, one in the campaign, one from either. They are the same for everybody on that day and pay crowns on the first page.
// No clock is shown and nothing is lost by a day off. Pure rules first; the day is handed in. What was done is counted in one small key.
(function(root){
'use strict';
const KEY='ascension-day',PAY=8,ALL=6;                       // GUESS: crowns for each task, and for all three. They come on top of the daily limit in purse.js
const T=(id,where,what,n,text)=>({id,where,what,n,text}),TASKS=[
 T('w-nights','waves','night',3,'Hold 3 nights in Endless Waves'),T('w-kills','waves','kill',250,'Slay 250 zombies'),T('w-boss','waves','boss',1,'Slay a boss'),T('w-far','waves','deep',4,'Reach night 4 in one game'),T('w-champ','waves','champ',2,'Hold 2 nights with a champion or your own Lord'),T('w-many','waves','kill',500,'Slay 500 zombies'),
 T('c-battle','campaign','battle',1,'Win a battle in the campaign'),T('c-build','campaign','build',3,'Build 3 things in your town'),T('c-collect','campaign','collect',5,'Collect 5 harvests'),T('c-train','campaign','train',40,'Train 40 soldiers'),T('c-upgrade','campaign','upgrade',2,'Improve 2 buildings'),T('c-battles','campaign','battle',2,'Win 2 battles in the campaign')];
const seed=d=>{let h=2166136261;for(const c of String(d))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0},pick=(L,s)=>L[s%L.length];
// what stands on the list on day d ('2027-01-01'). Never twice the same thing to count
function list(d){const s=seed(d),a=pick(TASKS.filter(t=>t.where==='waves'),s),b=pick(TASKS.filter(t=>t.where==='campaign'),s>>>5),L=TASKS.filter(t=>t.what!==a.what&&t.what!==b.what);return[a,b,pick(L,s>>>11)]}
const whole=v=>{const n=Math.floor(+v||0);return n>0&&n<1e7?n:0};
function read(r,d){const o={d,n:{},paid:{}};if(r&&typeof r==='object'&&r.d===d){for(const k in r.n||{})if(/^[a-z]{2,8}$/.test(k))o.n[k]=whole(r.n[k]);for(const k in r.paid||{})if(r.paid[k])o.paid[k]=1}return o}
// most things add up; 'deep' keeps the best
function did(s,what,n){if(what==='deep')s.n.deep=Math.max(s.n.deep||0,whole(n));else s.n[what]=(s.n[what]||0)+whole(n);return s}
const state=s=>list(s.d).map(t=>({...t,have:Math.min(t.n,s.n[t.what]||0),done:(s.n[t.what]||0)>=t.n,paid:!!s.paid[t.id]}));
// pays what is done and not yet paid; gives the crowns
function claim(s){let c=0;const L=state(s);for(const t of L)if(t.done&&!t.paid){s.paid[t.id]=1;c+=PAY}if(!s.paid.all&&L.every(t=>s.paid[t.id])){s.paid.all=1;c+=ALL}return c}
const API={KEY,PAY,ALL,TASKS,list,read,did,state,claim};
if(typeof module!=='undefined'&&module.exports){module.exports=API;return}
const today=()=>{const t=new Date();return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
const load=()=>{let r=null;try{r=JSON.parse(localStorage.getItem(KEY))}catch(e){}return read(r,today())},save=s=>{try{localStorage.setItem(KEY,JSON.stringify(s));return true}catch(e){return false}};
// count something; tells the texts of the tasks that were finished by it
function note(what,n=1){const s=load(),was=state(s);did(s,what,n);save(s);return state(s).filter((t,i)=>t.done&&!was[i].done).map(t=>t.text)}
function watch(G){if(!G||!G.kcmds||G.kcmds.daily)return;G.kcmds.daily=1;const go=G.kcmds.dispatch;G.kcmds.dispatch=function(c,...q){const r=go.call(this,c,...q);if(r&&r.ok&&c){const w={build:'build',collect:'collect',upgrade:'upgrade',train:'train'}[c.type];if(w)for(const t of note(w,w==='train'?c.count:1))G.toast('Task of the day done: '+t,'\u{1F396}')}return r}}
Object.assign(API,{load,save,note,watch,take(){const s=load(),c=claim(s);if(!c||!root.Purse)return 0;if(!save(s))return 0;root.Purse.change(p=>{p.crowns+=c;return c});return c}});
root.Daily=API;
})(typeof window==='undefined'?globalThis:window);
