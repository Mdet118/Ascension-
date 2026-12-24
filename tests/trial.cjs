// The rules of the trial games: net, falcon, beast
const R=require('../game/trial/rules.js'),ok=(n,b)=>{if(!b){console.log('FAIL '+n);process.exitCode=1}else console.log('PASS '+n)};
ok('a longer pull throws further',R.aim(0,.2).z<R.aim(0,.1).z);ok('pull left, throw right',R.aim(-.1,.1).x>0);ok('no pull stays on land',!R.aim(0,0).wet);ok('the far shore can be reached',R.aim(0,.3).z<=-R.LAKE.rz+1);
ok('a wider net holds more',R.netSize(2)>R.netSize(0));ok('the net takes what lies under it',R.caught([{x:0,z:0},{x:9,z:0}],0,0,3).length===1);
const h=R.haul(Array(10).fill('perch'));ok('ten fish give a net back and pay more',h.back===1&&h.gold===45);const p=R.haul(Array(8).fill('perch'),true);ok('a pike lets half out',p.n===4&&!p.back);ok('the pike lets the best ones out',!R.haul(['carp','perch'],true).kept.includes('carp'));
ok('lined up and near is gold',R.lock(.1,20)===2&&R.lock(.5,20)===1&&R.lock(.1,90)===0);ok('a chain pays more, up to three',R.chainPay('mallard',2)===10&&R.chainPay('mallard',9)===15);
const at={x:0,z:0,dir:0};ok('swipe hits in front only',R.red({...at,kind:'swipe'},{x:5,z:0})&&!R.red({...at,kind:'swipe'},{x:-5,z:0}));ok('slam hits all round',R.red({...at,kind:'slam'},{x:-5,z:0})&&!R.red({...at,kind:'slam'},{x:9,z:0}));ok('a charge hits its lane only',R.red({...at,kind:'charge'},{x:15,z:1})&&!R.red({...at,kind:'charge'},{x:15,z:4}));ok('rocks hit where they fall',R.red({...at,kind:'rocks',at:[{x:4,z:4}]},{x:5,z:4})&&!R.red({...at,kind:'rocks',at:[{x:4,z:4}]},{x:9,z:4}));
let same=0,early=0;for(const d of[3,14])for(let r=0;r<1;r+=.05)for(const last of['swipe','slam','charge','rocks']){if(R.nextAttack(d,true,last,r)===last)same++;if(R.nextAttack(d,false,last,r)==='rocks')early++}ok('rocks only when it rages',early===0);ok('it never does the same twice when it rages',same===0);
// there is time to get out of every red area, from its middle, at riding speed
const go=R.BEAR.ride;ok('every attack can be dodged',R.ATT.slam.r/go<R.ATT.slam.wind&&R.ATT.charge.half/go<R.ATT.charge.wind&&R.ATT.rocks.r/go<R.ATT.rocks.wind&&8.5*Math.sin(.95)/go<R.ATT.swipe.wind);
ok('stars',R.stars('net',50)===2&&R.stars('beast',3)===3);
ok('a flight always ends',R.moreTime(1)<R.FAL.more&&R.moreTime(60)<=.3);
