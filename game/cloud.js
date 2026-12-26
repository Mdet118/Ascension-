// The way to the owner's Supabase project (help messages, play counts), and the counting itself. Three pages use it: the main menu, the campaign and Endless Waves.
// Counting keeps nobody's name: the device itself knows whether it was here before, and sends only "one more player today", "eight more minutes". The server adds them up by day.
(function(){
'use strict';
const URL_='https://dsfkcxwasvznnuwmkupi.supabase.co/rest/v1/rpc/',KEY='sb_publishable_Q-TJnnPIj3HE4zY1i-sGsQ_o1bjfLoj';   // the public key, made to stand in a web page
const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const home=!window.InApp&&/^(localhost|127\.|\[::1\])/.test(location.hostname),test=()=>window.CloudTest;               // tests and practice at home never reach the project. InApp: the phone app, whose own pages also stand on "localhost" (mobile/native.js)
async function call(fn,body,stay){if(home&&!test())throw Error('at home');const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const r=await fetch((test()||URL_)+fn,{method:'POST',headers:{'content-type':'application/json',apikey:KEY},body:JSON.stringify(body),signal:c.signal,keepalive:!!stay});if(!r.ok)throw Error('cloud '+r.status);const x=await r.text();return x?JSON.parse(x):null}finally{clearTimeout(t)}}
const uuid=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
// ---- what kind of device, in words a player understands
function phone(){const u=navigator.userAgent,m=/iPhone OS (\d+)[_.](\d+)/.exec(u),a=/Android (\d+)/.exec(u);return m?'iPhone, iOS '+m[1]+'.'+m[2]:a?'Android '+a[1]:/iPad/.test(u)||/Macintosh/.test(u)&&navigator.maxTouchPoints>1?'iPad':'computer'}
const kind=()=>{const p=phone();return p.startsWith('iP')?'iphone':p.startsWith('And')?'android':'computer'},installed=()=>!!window.InApp||navigator.standalone===true||matchMedia('(display-mode:standalone)').matches;
const version=()=>(window.__rel||'').replace('?r=','')||new Date(document.lastModified).toISOString().slice(0,16).replace('T',' ');
// ---- counting. s.first: the first day here, s.day: the last day here, s.did: what is counted for this day, s.w: what still has to be sent
const CK='ascension-count',off=()=>get('ascension-count-off',0)===1||navigator.webdriver&&!test(),   // robots are not players
 day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),since=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
const state=()=>Object.assign({first:'',day:'',did:[],w:{},m:0},get(CK,{}));
// sent a moment later, because a phone may close the page without another word
let due=0;const soon=()=>{if(home&&!test())return;clearTimeout(due);due=setTimeout(()=>flush(),1500)};
function add(k,n=1){if(off())return;const s=state();s.w[k]=(s.w[k]||0)+n;put(CK,s);soon()}
function once(k){if(off())return;const s=state(),t=day();if(s.day!==t){s.day=t;s.did=[]}if(s.did.includes(k)){put(CK,s);return}s.did.push(k);s.w[k]=(s.w[k]||0)+1;put(CK,s);soon()}
// a device that played before the counting began is not a new player (looked at before any page writes something)
let had=false;try{had=['ascension-redesign-save','ascension-waves-sum','ascension-record'].some(k=>localStorage.getItem(k))}catch(e){}
let plays=false;function visit(){plays=true;if(off())return;const t=day(),s=state();if(!s.first){s.first=had?day(new Date(Date.now()-864e5)):t;put(CK,s)}
 once('players');once(kind());if(installed())once('installed');const n=since(state().first,t);if(n<=0)once('new');else{once('back1');if(n>=7)once('back7');if(n>=30)once('back30')}}
let busy=false,told=[],bad=[];async function flush(stay){if(off()||busy)return;const s=state(),m=Math.floor(s.m);if(m>0){s.w.minutes=(s.w.minutes||0)+m;s.m-=m}const w=s.w,e=bad.shift();if(!Object.keys(w).length&&!e){put(CK,s);return}s.w={};put(CK,s);busy=true;try{await call('pulse',{p_counts:w,p_error:e||null},stay)}catch(x){const q=state();for(const k in w)q.w[k]=Math.min(500,(q.w[k]||0)+w[k]);put(CK,q)}busy=false}
let touched=Date.now();for(const t of['pointerdown','keydown'])addEventListener(t,()=>{touched=Date.now()},{passive:true,capture:true});
setInterval(()=>{if(!plays||document.hidden||Date.now()-touched>12e4||off())return;const s=state();s.m+=.25;put(CK,s)},15000);
// ---- mistakes in the game, so they can be mended without a player having to write
const short=t=>String(t).replace(/https?:\/\/[^\s)]*\/([^\s/)?]+)[^\s):]*/g,'$1').slice(0,200);let lastError='';
function oops(t){t=short(t);if(!t||/^Script error|ResizeObserver|Load failed|NetworkError|Failed to fetch|at home|aborted/i.test(t))return;lastError=t;if(told.includes(t)||told.length>=5)return;told.push(t);bad.push(t)}
addEventListener('error',e=>{if(e.message)oops(e.message+(e.filename?' ('+e.filename+':'+e.lineno+')':''))});addEventListener('unhandledrejection',e=>{const r=e.reason;oops(r&&r.message||r||'')});
if(!home||test()){setTimeout(()=>flush(),4000);setInterval(()=>flush(),3e5);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush(true)})}
window.Cloud={call,get,put,uuid,phone,installed,version,add,once,visit,flush,off,switch(on){put('ascension-count-off',on?0:1);if(!on)put(CK,{first:state().first})},state,oops,get lastError(){return lastError}}})();
