const P=require('../game/purse'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const W=require('../game/waves/rules')
const p=P.fresh()
for(const cap of [90,150]){
 for(let i=1;i<=cap;i++){
 assert.equal(P.left(p,'noble'),cap-i+1)
 assert.equal(P.draw(p,'noble',()=>.9999).rar==='l',i===cap)
 }
}
let seed=11,rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296),total=0,atCap=0
for(let j=0;j<10000;j++){
 const h=P.fresh()
 for(let n=1;n<=90;n++)if(P.draw(h,'noble',rand).rar==='l'){total+=n;if(n===90)atCap++;break}
}
console.log({mean:total/10000,atCap})
const window={},location={hostname:'localhost'}
vm.runInNewContext(fs.readFileSync(require.resolve('../game/waves/board.js'),'utf8'),{window,location,WavesRules:W})
async function verify(){
 const b=window.WavesBoard
 assert.equal(await b.submit({}),'no ticket')
 assert.equal(await b.submit({run:'test',score:-1,nights:1,secs:0}),'not possible')
 assert.equal(await b.submit({run:'test',score:10,nights:1,secs:70}),'later')
 console.log('Local board ticket, invalid score and offline response passed')
}
verify().catch(e=>{console.error(e);process.exitCode=1})
