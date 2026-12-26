// A robot for the test builds: goes through the screens and writes what it finds into the log of the phone. Never part of a build for players.
(function(){
'use strict';
localStorage.setItem('ascension-count-off','1');                     // a robot is not a player
const say=(ok,t)=>console.log('WALK '+(ok?'PASS ':'FAIL ')+t),nap=t=>new Promise(r=>setTimeout(r,t)),$=s=>document.querySelector(s),shot=async n=>{console.log('WALK SHOT '+n);await nap(6000)};
addEventListener('error',e=>say(false,'error '+(e.message||(e.target&&e.target.src)||'?')),true);addEventListener('unhandledrejection',e=>say(false,'promise '+(e.reason&&e.reason.message||e.reason)));
const until=async(f,t,ms=60000)=>{const a=Date.now();while(Date.now()-a<ms){try{if(f()){say(true,t);return true}}catch(e){}await nap(200)}say(false,t);return false};
const step=+sessionStorage.getItem('walk')||0;
async function hub(){
 await until(()=>$('#guest')||$('.hb-tabs'),'the first screen');say(!!window.InApp,'the app knows that it is one: '+(window.InApp&&InApp.platform));await nap(2500);await shot('title');if($('#guest'))$('#guest').click();await until(()=>$('.hb-tabs'),'the main menu');await nap(1500);await shot('menu');
 const C=Capacitor;await C.nativePromise('Preferences','set',{key:'walk',value:'yes'});say((await C.nativePromise('Preferences','get',{key:'walk'})).value==='yes','the phone keeps a small note');
 try{const r=await C.nativePromise('Purchases','isConfigured',{});say(r.isConfigured===false,'the shop part is built in, and asleep')}catch(e){say(false,'shop part '+e.message)}say(!Till.ready(),'nothing can be bought without the owner\u2019s keys');
 try{const r=await Cloud.call('crown_open',{p_code:'WALKWALKWALKWALKWALK',p_device:'00000000-0000-4000-8000-000000000001'});say(r&&Array.isArray(r.sales),'the server answers the app')}catch(e){say(false,'server '+e.message)}
 Purse.change(p=>{p.met=1;p.crowns=3000;p.looks={'skin-dragon':1,'wings-dragon':1,'aura-ember':1,'castle-dragon':1};for(const k in p.looks)Purse.use(p,Purse.lookOf[k].kind,k)});$('#tab-lords').click();await until(()=>$('.dais.live'),'the noble stands there in 3D',240000);await nap(2500);await shot('hall');$('#hall-store').click();await nap(2500);await shot('store');$('#hallCrowns').click();await until(()=>document.querySelectorAll('.chest').length===5,'the crown page');await nap(1500);await shot('crowns');
 sessionStorage.setItem('walk','1');$('#tab-play').click();await until(()=>$('#hubWaves'),'back to the menu');$('#hubWaves').click()}
async function waves(){sessionStorage.setItem('walk','2');await until(()=>window.Waves,'Endless Waves opens',240000);await nap(4000);await shot('waves');$('#begin').click();await nap(16000);say(Waves.W.phase==='night','the night runs');await shot('night');location.href='../index.html#choose'}
async function campaign(){sessionStorage.setItem('walk','3');await until(()=>$('.hb-tabs')||$('#guest'),'home again from Endless Waves');if($('#guest'))$('#guest').click();await until(()=>$('#playNow'),'the campaign card');$('#playNow').click();await until(()=>$('#filmSkip'),'the opening film');$('#filmSkip').click();await until(()=>window.slice&&!$('#hall'),'the campaign starts',240000);await nap(12000);await shot('campaign');say(slice.saveGame?slice.saveGame('walk')!==false:true,'and is saved');console.log('WALK END')}
const go=()=>{if(window.WavesRules||/waves\//.test(location.pathname))waves();else if(step===0)hub();else if(step>=2&&step<3)campaign()};if(document.readyState==='complete')go();else addEventListener('load',go);
})();
