// The leaderboard of Endless Waves. Scores are always kept on this device; the shared board lives in the owner's Supabase project and is reached through three functions only (tools/waves/board.sql).
// The key below is the public one that is made to stand in a web page. It opens nothing but those three functions.
(function(){
'use strict';
const URL_='https://dsfkcxwasvznnuwmkupi.supabase.co/rest/v1/rpc/',KEY='sb_publishable_Q-TJnnPIj3HE4zY1i-sGsQ_o1bjfLoj';
const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const uuid=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
function who(){let i=get('ascension-waves-id','');if(!/^[0-9a-f-]{36}$/.test(i)){i=uuid();put('ascension-waves-id',i)}return i}
const local=!window.InApp&&/^(localhost|127\.|\[::1\])/.test(location.hostname);     // tests and practice at home never reach the shared board
async function call(fn,body){if(local&&!window.WavesOnlineTest)throw Error('at home');const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);try{const r=await fetch((window.WavesOnlineTest||URL_)+fn,{method:'POST',headers:{'content-type':'application/json',apikey:KEY},body:JSON.stringify(body),signal:c.signal});if(!r.ok)throw Error('board '+r.status);return await r.json()}finally{clearTimeout(t)}}
// this device
const mine=()=>get('ascension-waves-board',[]).filter(e=>e&&Number.isFinite(e.score));
function keep(e){const L=mine();L.push(e);L.sort((a,b)=>b.score-a.score||b.nights-a.nights||a.at-b.at);const same=L.filter(x=>(x.board==='full')===(e.board==='full')),other=L.filter(x=>!same.includes(x));put('ascension-waves-board',same.slice(0,20).concat(other.slice(0,20)).sort((a,b)=>b.score-a.score));return same.indexOf(e)+1}
// what all games on this device came to: for the statistics and the accomplishments
const sum=()=>Object.assign({games:0,kills:0,secs:0,far:0,best:0,own:0,giant:0,bones:0,plague:0,rider:0,witch:0,dragon:0},get('ascension-waves-sum',{}));
function count(e,W){const s=sum();s.games++;s.kills+=e.kills;s.secs+=e.secs;s.far=Math.max(s.far,e.nights);s.best=Math.max(s.best,e.score);if(e.own)s.own=Math.max(s.own,e.nights);for(const k of['giant','bones','plague','rider','witch','dragon'])s[k]=(s[k]||0)+(W.slain||{})[k]||0;put('ascension-waves-sum',s)}
// a ticket for a run, asked for when it begins. Without one the score stays on this device
const begin=night=>call('waves_begin',{p_player:who(),p_night:night}).catch(()=>null);
const send=e=>call('waves_submit',{p_run:e.run,p_player:who(),p_name:e.name,p_score:e.score,p_nights:e.nights,p_kills:e.kills,p_secs:e.secs,p_castle:e.castle,p_noble:e.noble,p_board:e.board==='full'?'full':'fair'});
async function submit(e){if(!e.run)return'no ticket';if(!WavesRules.believable(e))return'not possible';try{return await send(e)}catch(x){const L=get('ascension-waves-wait',[]);L.push(e);put('ascension-waves-wait',L.slice(-5));return'later'}}
// scores that could not be sent (no internet) go out the next time
async function retry(){const L=get('ascension-waves-wait',[]);if(!L.length)return;put('ascension-waves-wait',[]);for(const e of L)try{await send(e)}catch(x){const M=get('ascension-waves-wait',[]);M.push(e);put('ascension-waves-wait',M.slice(-5))}}
const top=(week,fair=true)=>call('waves_top',{p_week:!!week,p_player:who(),p_limit:50,p_board:fair?'fair':'full'});
window.WavesBoard={sum,count,mine,keep,begin,submit,retry,top,get,put,who}})();
