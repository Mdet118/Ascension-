// Development reward policy. An ad provider must confirm completion, not just close.
(function(root){
'use strict'
function milestone(P,p,night){
 if(!Number.isInteger(night)||night<11||p.paid.legend10)return null
 const next=P.NOBLES.find(n=>n.rar==='l'&&!p.nobles[n.id])
 if(!next)return null
 const gift=P.add(p,'noble',next.id)
 p.paid.legend10=1
 return gift.id
}
function offer(P,provider,day){
 let pending=false
 return async function(phase,ranked){
 if(phase!=='results'||ranked||pending||!provider||P.load().paid['bonus:'+day])return false
 pending=true
 try{
 if(await provider()!=='earned')return false
 return P.change(p=>{
 if(p.paid['bonus:'+day])return false
 p.paid['bonus:'+day]=1;p.seals+=2;return true
 })
 }catch{return false}finally{pending=false}
 }
}
const api={milestone,offer}
if(typeof module!=='undefined')module.exports=api
else root.DynastyRewards=api
})(globalThis)
