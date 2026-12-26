// The words for a mouse: what a computer player reads instead of "tap" and "swipe".
const fs=require('fs'),path=require('path'),assert=require('assert'),{words}=require('../game/mouse.js');
const T=[['Tap any place to read about it and send an army. Tap it twice to choose which army. Pinch or wheel to zoom.','Click any place to read about it and send an army. Click it twice to choose which army. Turn the wheel to zoom.'],
['drag to look around, pinch to zoom, tap a building or open ground.','drag to look around, turn the wheel to zoom, click a building or open ground.'],
['He strikes from the left. Swipe left \u2190 to turn his blade','He strikes from the left. Press \u2190 to turn his blade'],
['Now! Lift your thumb','Now! Let go of the button'],['In trouble? Press the big round button','In trouble? Press Space'],
['he thought he heard one last tap and takes a shovel back','he thought he heard one last tap and takes a shovel back'],['tapping carries farther through rock','tapping carries farther through rock'],['The staple holds.','The staple holds.']];
for(const[a,b]of T){assert.equal(words(a),b);assert.equal(words(b),b,'said twice it stays the same')}
// no hint written for a thumb may stay behind: every string in the game's pages, after the swap
const dir=path.join(__dirname,'../game'),left=[];
for(const f of fs.readdirSync(dir,{recursive:true})){if(!/\.(js|html)$/.test(f)||/min\.js|lore|mouse\.js|whats-new|sound-test|lab3d|alliance-talk/.test(f))continue;
 const s=fs.readFileSync(path.join(dir,f),'utf8').replace(/^\s*\/\/.*$/gm,'').replace(/\s\/\/ .*$/gm,'');
 for(const m of s.matchAll(/'((?:[^'\\\n]|\\.)*)'|>([^<>{}\n]{4,})</g)){const t=m[1]||m[2]||'';if(!/[a-z] [a-z]/i.test(t)||/[;=]|return/.test(t))continue;const w=words(t);if(/\b(tap|tapped|swipe|pinch|thumb)\b/i.test(w)||/\bfinger\b/i.test(w))left.push(f+': '+w.slice(0,140))}}
assert.deepEqual(left,[]);
for(const p of['index.html','waves/index.html','siege/index.html','wild3d/index.html'])assert(/mouse\.js\?/.test(fs.readFileSync(path.join(dir,p),'utf8')),p+' loads the words for a mouse');
console.log('mouse words OK');
