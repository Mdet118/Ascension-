// The till: crowns that are bought in the App Store or on Google Play. It works only inside the apps, once the owner's shop keys stand below; in a browser nobody can pay.
// How it goes: the store takes the money and tells RevenueCat, RevenueCat tells our server (tools/cloud/crown-hook), and only then do the crowns arrive here. A phone that claims to have paid gets nothing.
// No price is written in the game: what a pack costs comes from the store, in the player's own currency. The steps before the first sale: docs/redesign/store/crowns.md
(function(){
'use strict';
const KEYS={ios:'',android:''};                                      // RevenueCat's PUBLIC app keys (appl_..., goog_...). Empty: nothing can be bought
const PACKS=[{id:'crowns_100',n:100},{id:'crowns_550',n:550},{id:'crowns_1200',n:1200},{id:'crowns_2500',n:2500},{id:'crowns_6500',n:6500}],nOf=id=>(PACKS.find(p=>p.id===id)||{}).n||0;
const TK='ascension-till',AB='23456789ABCDEFGHJKMNPQRSTUVWXYZ',ls={get(){try{return JSON.parse(localStorage.getItem(TK))||{}}catch(e){return{}}},put(o){try{localStorage.setItem(TK,JSON.stringify(o))}catch(e){}}};
const cap=()=>window.Capacitor,kind=()=>{const c=cap();try{return c&&c.isNativePlatform&&c.isNativePlatform()?c.getPlatform():''}catch(e){return''}};
const key=()=>(window.TillTest||KEYS)[kind()]||'',ready=()=>!!key();
const native=(plugin,fn,o)=>{const c=cap(),p=c.Plugins&&c.Plugins[plugin];return p&&p[fn]?p[fn](o||{}):c.nativePromise(plugin,fn,o||{})};
const uuid=()=>'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
// the code is the only key to what was bought: twenty letters, made here, kept here, and shown to the player to write down
const make=()=>{const L=[];while(L.length<20)for(const b of crypto.getRandomValues(new Uint8Array(32)))if(b<248&&L.length<20)L.push(AB[b%31]);return L.join('')},clean=t=>String(t||'').toUpperCase().replace(/[^0-9A-Z]/g,'').replace(/O|0/g,'Q').replace(/I|1|L/g,'J'),pretty=c=>c.replace(/(.{5})(?=.)/g,'$1-');
function state(){const s=ls.get();if(!s.device){s.device=uuid();ls.put(s)}return s}
const write=o=>{const s=Object.assign(state(),o);ls.put(s);if(kind()&&s.code)Promise.resolve().then(()=>native('Preferences','set',{key:TK,value:JSON.stringify(s)})).catch(()=>{});return s};
// a phone may empty the browser storage of an app; the code is kept in the phone's own settings too
let begun=null;const begin=()=>begun=begun||(async()=>{if(!kind()||ls.get().code)return;try{const r=await native('Preferences','get',{key:TK}),s=JSON.parse(r.value);if(s&&s.code&&!ls.get().code){ls.put(s);if(s.owns)await sync(true)}}catch(e){}})();
const ask=(fn,o)=>window.Cloud.call(fn,o);
// what the server knows. again: the purse here is empty and shall be filled from the copy that was kept
async function sync(again){const s=state();if(!s.code)return{got:0,back:0};const r=await ask('crown_open',{p_code:s.code,p_device:s.device,p_take:false});if(r.player&&r.player!==s.player)write({player:r.player});if(r.moved){write({moved:1});return{got:0,back:0,moved:1}}
 if(r.sales&&r.sales.length&&!s.owns)write({owns:1});const out=Purse.change(p=>{if(again&&r.purse)Purse.join(p,r.purse);return Purse.credit(p,r.sales)});if(out.got||out.back)keep();return out}
// a copy of the purse for whoever bought something: if the phone is lost, the code brings everything back
let due=0;function keep(){const s=ls.get();if(!s.code||!s.owns||s.moved)return;clearTimeout(due);due=setTimeout(()=>{ask('crown_keep',{p_code:s.code,p_device:s.device,p_purse:Purse.load()}).catch(()=>{})},1500)}
async function restore(text){const c=clean(text),s=state();if(c.length!==20)return'short';if(c===s.code&&!s.moved)return'here';if(s.owns&&!s.moved&&c!==s.code)return'other';const r=await ask('crown_open',{p_code:c,p_device:s.device,p_take:true});if(r.soon)return'soon';if(!r.sales||!r.sales.length)return'none';
 write({code:c,player:r.player,owns:1,moved:0});started=null;Purse.change(p=>{if(r.purse)Purse.join(p,r.purse);Purse.credit(p,r.sales)});keep();return'ok'}
// ---- the shop itself
let started=null,goodsOf={};const start=()=>started=started||(async()=>{await begin();let s=state();if(!s.code)s=write({code:make()});if(!s.player){const r=await ask('crown_open',{p_code:s.code,p_device:s.device,p_take:false});s=write({player:r.player})}await native('Purchases','configure',{apiKey:key(),appUserID:s.player})})().catch(e=>{started=null;throw e});
async function goods(){await start();const r=await native('Purchases','getProducts',{productIdentifiers:PACKS.map(p=>p.id),type:'NON_SUBSCRIPTION'});goodsOf={};for(const g of r.products||[])goodsOf[g.identifier]=g;return PACKS.filter(p=>goodsOf[p.id]).map(p=>({id:p.id,n:p.n,price:goodsOf[p.id].priceString,cost:goodsOf[p.id].price}))}
const nap=t=>new Promise(r=>setTimeout(r,t));let busy=false;
// 'busy', 'cancel', 'moved', 'wait' (paid, the crowns are on their way) or {got}
async function buy(id){if(busy)return'busy';busy=true;try{if(state().moved)return'moved';if(!goodsOf[id])await goods();write({wait:Date.now()});try{await native('Purchases','purchaseStoreProduct',{product:goodsOf[id]})}catch(e){if(e&&(e.userCancelled||e.data&&e.data.userCancelled||String(e.code)==='1')){write({wait:0});return'cancel'}if(e&&String(e.code)==='20')return'wait';write({wait:0});throw e}
 for(const t of window.TillTest?[20,60,120]:[600,1200,2000,3000,4000,6000,8000]){await nap(t);try{const r=await sync();if(r.moved)return'moved';if(r.got){write({wait:0});return r}}catch(e){}}return'wait'}finally{busy=false}}
// when the hall opens: crowns that came late, and refunds. Without a purchase nothing is asked
async function look(){await begin();const s=ls.get();if(!s.code||!s.owns&&!(s.wait>Date.now()-6048e5))return null;try{const r=await sync();if(r.got)write({wait:0});return r}catch(e){return null}}
window.Till={PACKS,nOf,ready,kind,goods,buy,look,keep,restore,clean,code:()=>{const s=ls.get();return s.owns&&!s.moved?pretty(s.code):''},moved:()=>!!ls.get().moved,waits:()=>ls.get().wait>Date.now()-6048e5&&ready(),TK};
})();
