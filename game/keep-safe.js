// Keeps a kingdom from getting lost. Safari may clear what a website stored after a week without a visit; a game on the Home Screen is safe from that.
// So: ask the browser to keep the data, explain the Home Screen once, and offer a copy as a file now and then. No save is ever changed here.
(function(){
'use strict';
const G=window.slice;if(!G)return;const{K}=G,KEY='ascension-safe',DAY=864e5,h=location.search.includes('safe=test');
let d={};try{d=JSON.parse(localStorage.getItem(KEY))||{}}catch{}d.play=d.play||0;const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(d))}catch{}};
const ua=navigator.userAgent,apple=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1,app=()=>!!window.InApp||navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
let kept=null;const ask=async()=>{try{const s=navigator.storage;if(!s||!s.persist)return;kept=await s.persisted()||await s.persist()}catch{}};ask();
// the copy: through the phone's own share sheet where it takes files ("Save to Files"), else as a download
async function file(){const done=()=>{d.file=Date.now();keep()};if(window.InApp){const t=G.saveText&&G.saveText();if(!t)return'There is nothing to save yet.';if(!await InApp.save(t))return'';done();return'The copy is saved.'}if(apple&&navigator.canShare&&G.saveText){const t=G.saveText();if(t){try{const f=new File([t],'ascension-save-'+new Date().toISOString().slice(0,10)+'.json',{type:'application/json'});if(navigator.canShare({files:[f]})){await navigator.share({files:[f]});done();return'The copy is saved.'}}catch(e){if(e&&e.name==='AbortError')return''}}}
 if(!G.exportSave())return'There is nothing to save yet.';done();return'The copy is in your downloads.'}
const card=o=>window.StoryUI&&StoryUI.card?StoryUI.card(o):Promise.resolve(null);
const STEPS=['Tap the <b>Share</b> button of your browser, then <b>Add to Home Screen</b>.','Open Ascension from your Home Screen.','Tap <b>Load a saved game</b> and choose the file. Play there from now on.'];
async function advice(){d.told=Date.now();keep();const r=await card({title:'Keep your kingdom safe',text:['Your browser may clear this game if you do not play for a week. On your Home Screen it stays, and it opens like an app.','First take a copy of your kingdom with you.'],list:STEPS,buttons:[{id:1,label:'Save a copy to a file'},{id:0,label:'Later',quiet:true}]});if(r!==1)return;const t=await file();if(t)await card({title:'Now to your Home Screen',text:[t],list:STEPS,buttons:[{id:0,label:'Good'}]})}
async function remind(){d.asked=Date.now();keep();const r=await card({title:'Save a copy?',text:['It has been a while since you saved a copy of your kingdom. With a copy you can always go back, even on another phone.'],list:['It takes two taps, and your game goes on.'],buttons:[{id:1,label:'Save a copy to a file'},{id:0,label:'Not now',quiet:true}]});if(r===1){const t=await file();if(t)G.toast(t,'\u{1F4BE}')}}
const idle=()=>!G.battle&&!G.offer&&!G.contact&&!G.atlas&&!G.place&&!(window.TownScreens&&TownScreens.on)&&G.panel.style.display!=='block'&&!document.getElementById('letter')&&!document.getElementById('away')&&!document.getElementById('fb')&&!document.hidden;
const wins=()=>(K.renownLedger&&K.renownLedger.ids||[]).length,STEP=5;
setInterval(()=>{if(document.hidden)return;d.play+=STEP;keep();if(navigator.webdriver&&!h)return;if(!idle()||window.StoryUI&&StoryUI.mayWrite&&!StoryUI.mayWrite()&&!h)return;
 if(apple&&!app()&&!d.told&&(wins()>0||d.play>900)&&K.story&&K.story.step!=='choice')return void advice();
 const last=Math.max(d.file||0,d.asked||0,d.told||0,d.since||(d.since=Date.now()));if(d.play>2400&&Date.now()-last>(app()||kept?21:7)*DAY)remind()},STEP*1000);
window.KeepSafe={file,advice,remind,app,get kept(){return kept},state:d,line(){return window.InApp?'Your kingdom is kept in the app.':app()?'You play from your Home Screen, so your kingdom is safe there.':apple?'Your browser may clear this game after a week without a visit. On your Home Screen it stays.':kept?'Your browser keeps this game for good.':'Your game lives in this browser. Clearing its data also clears the game.'}};
})();
