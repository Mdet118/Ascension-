// Two wishes of the player that hold on every page: less motion, and a lighter picture (faster, cooler, saves battery). Loaded before everything else.
(function(w){'use strict';
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},Q=/prefers-reduced-motion:\s*reduce/;
const real=w.matchMedia&&w.matchMedia.bind(w);
if(real)w.matchMedia=q=>{const m=real(q);return Ease.calm&&Q.test(q)?{matches:true,media:q,onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:m};
const Ease=w.Ease={calm:get('ascension-motion')==='calm',light:get('ascension-picture')==='light',
  setCalm(on){Ease.calm=on;put('ascension-motion',on?'calm':'full');paint()},setLight(on){Ease.light=on;put('ascension-picture',on?'light':'full')},
  // how sharp a battle may be on this phone: 0 full, 1 softer, 2 softest. What worked last time is tried first, one step better
  soft:Math.max(0,Math.min(2,(+get('ascension-battle-soft')||0)-1)),setSoft(n){Ease.soft=n;put('ascension-battle-soft',n)}};
function paint(){document.documentElement.classList.toggle('calm',Ease.calm)}
paint();const s=document.createElement('style');s.textContent='.calm *,.calm *::before,.calm *::after{animation-duration:.001s!important;animation-iteration-count:1!important;transition-duration:.001s!important;scroll-behavior:auto!important}';(document.head||document.documentElement).append(s);
})(window);
