const assert=require('assert'),P=require('../slice/places.js');
const mk=(kind,x,y,owner)=>P.init({kind,x,y,owner});
// garrisons start full, shrink in battle, and regrow over time (neutral places too)
const v=mk('village',10,10,'neutral');assert.equal(v.garrison,40);
assert(!P.damage(v,30));assert.equal(v.garrison,10);P.tick([v],10);assert(v.garrison>10,'neutral garrison regrows');
P.tick([v],1000);assert.equal(v.garrison,40,'but never past full strength');
// only beating the garrison captures: the new owner starts small and regrows
assert(P.damage(v,100),'garrison beaten');P.capture(v,'you');assert.equal(v.owner,'you');assert.equal(v.garrison,6);assert(v.unrest>0);
P.tick([v],5);assert(v.garrison>6);assert(v.unrest<P.UNREST);P.tick([v],100);assert.equal(v.unrest,0);
// territory: bigger places reach further, and two zones meet in the middle (by reach), softly
const c=mk('castle',0,0,'you'),b=mk('village',20,0,'foe');
assert.equal(P.ownerAt([c,b],1,0),'you');assert.equal(P.ownerAt([c,b],19,0),'foe');
let flip=null;for(let x=1;x<19;x+=.1)if(P.ownerAt([c,b],x,0)==='foe'){flip=x;break}
assert(flip>10&&flip<14,'border sits closer to the smaller place: '+flip);
assert.equal(P.ownerAt([c],60,0),null,'far from everyone is nobody\'s land');
const ids=new Set();for(let x=0;x<20;x+=.05)ids.add(P.ownerAt([c,b],x,0));
let changes=0,prev=P.ownerAt([c,b],0,0);for(let x=.05;x<20;x+=.05){const o=P.ownerAt([c,b],x,0);if(o!==prev)changes++;prev=o}
assert(changes<=2,'one clean border, no flicker');
// supply: 1.5 at home, 0.5 in enemy land, 1 outside any land
assert.equal(P.supplyAt([c,b],'you',2,0),1.5);assert.equal(P.supplyAt([c,b],'you',19,0),.5);assert.equal(P.supplyAt([c],'you',80,0),1);
// determinism: same input, same answer
assert.equal(JSON.stringify(P.influence([c,b],7,3)),JSON.stringify(P.influence([c,b],7,3)));
console.log('slice places tests passed');
