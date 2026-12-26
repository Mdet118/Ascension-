// Only in the phone apps (make-www.mjs puts it into the pages): what a browser does by itself and an app must be told.
(function(){
'use strict';
const C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform())return;
const P=n=>C.registerPlugin(n),App=P('App'),Files=P('Filesystem'),Share=P('Share');P('Preferences');P('Purchases');
window.InApp={platform:C.getPlatform(),
 // a copy of the kingdom, through the phone's own share sheet ("Save to Files", a mail to yourself)
 async save(text){const name='ascension-save-'+new Date().toISOString().slice(0,10)+'.json';try{const f=await Files.writeFile({path:name,data:text,directory:'CACHE',encoding:'utf8'});await Share.share({title:name,files:[f.uri]});return true}catch(e){return false}}};
// the back button of Android: closes what is open, goes one step back, and at the very beginning puts the app away. It never ends a game
const seen=e=>e&&!e.hidden&&e.getClientRects().length>0,q=s=>[...document.querySelectorAll(s)].find(seen);
App.addListener('backButton',()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();if(d){d.close();return}
 if(window.Waves){const b=q('#pause,#back');if(b){b.click();return}App.minimizeApp();return}
 const b=q('#hubBack');if(b){b.click();return}const h=q('.hb-tabs');if(h){const t=q('#tab-play');if(t&&!t.hasAttribute('aria-current')){t.click();return}App.minimizeApp();return}
 let used=false;const e=new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}),was=document.body.innerHTML.length;document.dispatchEvent(e);used=document.body.innerHTML.length!==was||e.defaultPrevented;const x=window.slice&&slice.panel;if(!used&&x&&x.style.display==='block'){x.style.display='none';used=true}if(!used)App.minimizeApp()});
})();
