// Words for a computer. The game is written for a thumb ("Tap the town"); with a mouse the same words say click, and name the keys.
// One place for all pages: it reads what is written into the page and swaps the words, so no screen has to know about it. A finger on the screen switches it off.
(function(){
const RULES=[
 [/Tap to rally, drag to pan \u00b7 Pinch to zoom \u00b7 Tap the map to focus/g,'Click to rally, drag to pan \u00b7 Wheel to zoom \u00b7 Click the map to focus'],
 // the duel: arrow keys, or a stroke with the mouse
 [/\bSwipe towards his blade to turn it\. Swipe past his guard to strike\./g,'Use the arrow keys, or drag. Press towards his blade to turn it. Press past his guard to strike.'],
 [/\bSwipe (?:left|right|up|down) ([\u2190-\u2193])/g,'Press $1'],[/\bSwipe three different ways/g,'Press three different arrow keys'],[/\bSwipe any other way/g,'Press any other arrow key'],
 // endless waves
 [/\bPress the big round button/g,'Press Space'],[/You can press it with another finger while you walk\./g,'Press Space for it, also while you walk.'],
 // the wild
 [/\bTouch, then lift\b/g,'Hold the button, then let go'],[/\b([Ll])ift your thumb\b/g,(m,l)=>l==='L'?'Let go of the button':'let go of the button'],[/\bTouch and pull down\b/g,'Hold the button and pull down'],
 [/\bHold your finger down\b/g,'Hold the button down'],[/\bYour finger draws\b/g,'Your mouse draws'],[/\bwith your finger\b/g,'with the mouse'],[/\bwith one finger\b/g,'with the mouse'],
 [/\bPinch or wheel to zoom\b/g,'Turn the wheel to zoom'],[/\bpinch \(?or wheel\)? to zoom\b/g,'turn the wheel to zoom'],[/\bPinch to zoom\b/g,'Turn the wheel to zoom'],[/\bpinch to zoom\b/g,'turn the wheel to zoom'],
 [/\bTap\b/g,'Click'],[/(last |Morse )?\btap\b/g,(m,a)=>a?m:'click'],[/\btaps\b/g,'clicks'],[/\bTaps\b/g,'Clicks'],[/\btapped\b/g,'clicked']];
const ANY=/\b(tap|taps|tapped|swipe|pinch|thumb|finger|touch|big round button)\b/i;
function words(t){if(!t||!ANY.test(t))return t;for(const[a,b]of RULES)t=t.replace(a,b);return t}
const api={words,on:false};if(typeof window==='undefined'){module.exports=api;return}window.MouseWords=api;
if(!matchMedia('(hover:hover) and (pointer:fine)').matches||navigator.webdriver&&!window.ASCENSION_MOUSE&&!/[?&]mouse=test/.test(location.search))return;
const SKIP='script,style,textarea,input,[contenteditable]',ATTR=['aria-label','title'];
function text(n){const p=n.parentElement;if(p&&p.closest(SKIP))return;const a=n.nodeValue,b=words(a);if(a!==b)n.nodeValue=b}
function attrs(e){for(const k of ATTR){const a=e.getAttribute(k),b=a&&words(a);if(a!==b)e.setAttribute(k,b)}}
function all(n){if(n.nodeType===3)return text(n);if(n.nodeType!==1)return;attrs(n);const w=document.createTreeWalker(n,5);while(w.nextNode())w.currentNode.nodeType===3?text(w.currentNode):attrs(w.currentNode)}
const eye=new MutationObserver(L=>{for(const m of L)if(m.type==='characterData')text(m.target);else if(m.type==='attributes')attrs(m.target);else for(const n of m.addedNodes)all(n)});
function start(){all(document.documentElement);eye.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});api.on=true}
start();addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){eye.disconnect();api.on=false}},{capture:true,passive:true});
})();
