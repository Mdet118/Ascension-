const A=require('node:assert/strict'),P=require('../game/purse'),D=require('../game/waves/dynasty-rewards')
async function check(){
 let p=P.fresh()
 A.equal(D.milestone(P,p,10),null)
 const first=D.milestone(P,p,11)
 A.equal(P.nobleOf[first].rar,'l')
 p=P.read(JSON.parse(JSON.stringify(p)))
 A.equal(D.milestone(P,p,12),null)
 const bank={load:()=>p,change:f=>f(p)}
 let calls=0
 const ad=D.offer(bank,async()=>{calls++;return 'earned'},'test')
 A(!await ad('campaign',false));A(!await ad('results',true));A.equal(calls,0)
 A(!await D.offer(bank,async()=>'closed','test')('results',false))
 const start=p.seals
 A.deepEqual(await Promise.all([ad('results',false),ad('results',false)]),[true,false])
 A(!await ad('results',false));A.equal(p.seals,start+2)
 console.log('Milestone and voluntary ad policy passed')
}
check().catch(e=>{console.error(e);process.exitCode=1})
