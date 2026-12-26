// Optional campaign extension. Everything persistent lives in K, which saveData serializes.
(function(root){
'use strict'
const lore=typeof module!=='undefined'?require('./lore'):root.Lore
const kin=typeof module!=='undefined'?require('./dynasty'):root.Dynasty
const original=kin.create(lore.lords)
function eligible(G,l){
 const me=G.K.playerLordId||G.you()?.id
 if(!original.people.has(l.id)||kin.age(original,l.id)<18)return false
 return !original.people.has(me)||kin.propose(original,me,l.id)
}
function options(G){
 const {S,K}=G
 return S.kingdoms.kingdoms.filter(k=>!k.kin&&!k.rebellion&&!k.fallen&&!!k.met).map(k=>{
 const lord=(k.lords||[]).find(l=>eligible(G,l)&&!l.ruler&&!(K.ancestors||[]).includes(l.id)&&l.id!==K.playerLordId&&l.name!==K.lineage?.leader&&!S.armies.some(a=>a.lord===l.id))
 return {k,lord}
 }).filter(x=>x.lord)
}
function state(G){
 const {K,S}=G
 if(!K.lineage){
 const leader=G.you()?.name||K.commanders?.[0]?.name||'Founder'
 const id=K.playerLordId||G.you()?.id
 K.lineage={born:S.time,age:original.people.has(id)?kin.age(original,id):35,leader,log:[],heir:null,claim:null}
 }
 return K.lineage
}
function year(G){return Math.floor(Math.max(0,G.S.time-state(G).born)/480)}
function record(d,text){d.log=[text,...d.log].slice(0,30)}
function blocked(G){return !!(G.battle||G.offer||G.contact)}
function marry(G,A,id){
 const d=state(G),{S,K}=G,x=options(G).find(x=>x.k.id===id)
 if(blocked(G)||!x||d.spouse||x.k.met===false)return false
 const {k,lord}=x
 if(!A.on(k)&&!A.seal(S,K,k,S.time).ok)return false
 d.spouse={id:lord.id,name:lord.name,realm:k.id,clan:lord.clan}
 k.al.trust=Math.min(100,k.al.trust+10)
 record(d,d.leader+' married '+lord.name+' of '+k.name+'. Alliance trust rose by 10.')
 return true
}
function holdings(G){return G.S.places.filter(p=>p.owner==='you'&&p!==G.S.places[0]&&!p.capitalOf&&['village','town','fort'].includes(p.kind))}
function appoint(G,id){
 const d=state(G),p=holdings(G).find(p=>p.id===id)
 if(blocked(G)||!p||!d.spouse||d.claim||d.heir)return false
 d.heir={name:d.spouse.name,seat:id}
 record(d,d.heir.name+' is sworn successor and holds '+p.name+' in trust.')
 return true
}
function dispute(G,A){
 const d=state(G),{S,K}=G
 if(blocked(G)||!d.heir||d.claim)return false
 const p=holdings(G).find(p=>p.id===d.heir.seat)
 const k=S.kingdoms.kingdoms.find(k=>k.id===d.spouse.realm)
 if(!p||!k||!A.on(k)||!k.capital||!S.places.some(q=>q.owner===k.id))return false
 d.claim={seat:p.id,due:S.time+120,realm:k.id}
 record(d,'The council stripped '+d.heir.name+' of succession. Pay 60 gold within two minutes or face a claimant army at '+p.name+'.')
 d.heir=null
 return true
}
// The sponsor lends its roads. Only a captured seat becomes a new realm.
function separate(G,k,p,c,d){
 const L=G.S.kingdoms,member=k.lords.find(l=>l.id===d.spouse.id)
 if(!member||k.lords.length<2)return false
 const id='claim-'+c.army
 if(L.kingdoms.some(x=>x.id===id))return false
 const rebel={id,num:L.kingdoms.length+1,empire:k.empire,name:member.clanName||member.name,
  color:'#9b3742',style:k.style,alignment:k.alignment,gold:60,power:20,relation:-60,
  armyId:null,rearmAt:G.S.time+90,nextThink:G.S.time+10,fallen:false,met:true,rebellion:true,
  capital:{x:p.x,y:p.y},lords:[{...member,ruler:true,armyId:null}]}
 k.lords=k.lords.filter(l=>l!==member)
 L.kingdoms.push(rebel);G.Kingdoms.initRelations(L)
 p.owner=p.kingdom=id;p.capitalOf=id;p.claimSeat=true
 const a=G.S.armies.find(x=>x.id===c.army)
 if(a){a.kid=id;a.target=null;a.path=null;a.prog=null;a.grudge=false;a.home={id:p.id,x:p.x,y:p.y};rebel.armyId=a.id}
 d.spouse=null
 return true
}
function tick(G,A,pay=false){
 const d=state(G),c=d.claim,{S,K}=G
 if(!c||blocked(G))return false
 const p=S.places.find(p=>p.id===c.seat),k=S.kingdoms.kingdoms.find(k=>k.id===c.realm)
 function end(msg){record(d,msg);d.claim=null;return true}
 if(c.army){
 if(k&&p&&p.owner===k.id&&separate(G,k,p,c,d))return end(p.name+' has become an independent claimant seat. Retake it on the map.')
 const march=S.armies.find(a=>a.id===c.army)
 if(march&&(march.target===c.seat||march.held))return false
 return end(p?.owner==='you'?'The claimant failed. Your banner still flies.':'The seat fell to foreign hands.')
 }
 if(!p||p.owner!=='you'||!k||k.fallen||!A.on(k))return end('The claim lapsed after the balance of power changed.')
 if(S.time<c.due){
 if(!pay||K.res.gold<60)return false
 K.res.gold-=60;d.heir={name:d.spouse.name,seat:p.id}
 return end('The council restored the succession for 60 gold.')
 }
 const lord=k.lords.find(l=>l.id===d.spouse.id)
 if(!lord||S.armies.some(a=>a.lord===lord.id))return end('The claimant could not muster a second host.')
 const host=G.Kingdoms.raidParty(G.kingEnv(),k,lord,p,Math.max(40,Math.min(350,Math.round((p.garrison||40)*1.2))),90)
 if(!host)return end('The passes are closed. The claimant withdrew.')
 A.part(S,K,k,true);k.relation=-60;c.army=host.id
 record(d,lord.name+' marches on '+p.name+' with '+host.count+' soldiers. Reinforce the seat on the map.')
 return true
}
function inherit(G){
 const d=state(G)
 if(blocked(G)||d.claim||!d.heir||!holdings(G).some(p=>p.id===d.heir.seat))return false
 const old=d.leader,sp=d.spouse,K=G.K
 if(!sp||G.S.armies.some(a=>a.lord===sp.id&&a.owner!=='you'))return false
 const realm=G.S.kingdoms.kingdoms.find(k=>k.id===sp.realm)
 const next=realm?.lords.find(l=>l.id===sp.id)
 if(!next||next.ruler||realm.lords.length<2)return false
 const prior=K.playerLordId||G.you()?.id
 const cm=K.commanders?.find(c=>prior&&c.lord===prior)||K.commanders?.[0]
 if(cm){cm.name=next.name;cm.lord=next.id}
 if(prior)K.ancestors=[...new Set([...(K.ancestors||[]),prior])]
 K.playerLordId=sp.id;d.sovereign=sp.id
 realm.lords=realm.lords.filter(l=>l!==next)
 for(const post of Object.keys(K.posts||{}))if([sp.id,prior].includes(K.posts[post]))delete K.posts[post]
 d.leader=d.heir.name;d.age=kin.age(original,sp.id)+Math.floor(G.S.time/480);d.born=G.S.time
 d.heir=null;d.spouse=null
 record(d,d.leader+' succeeded '+old+'. Holdings and treasury remained with the house.')
 return true
}
const api={inherit,state,options,year,marry,holdings,appoint,dispute,tick,blocked}
if(typeof module!=='undefined'){module.exports=api;return}
const G=root.slice,A=root.Alliance
if(!G||!A)return
const originalYou=G.you.bind(G)
if(!G.K.playerLordId&&originalYou()){
 const ruler=originalYou()
 G.K.playerLordId=ruler.id
 const cm=G.K.commanders?.[0]
 if(cm){cm.lord=ruler.id;cm.name=ruler.name}
}
state(G)
G.you=()=>G.K.lineage?.sovereign?{id:G.K.lineage.sovereign,name:G.K.lineage.leader}:originalYou()
function restoreSeats(){
 for(const p of G.S.places)if(p.claimSeat&&p.owner!==p.capitalOf){
 delete p.claimSeat;delete p.capitalOf
 }
}
const tag=(parent,type,label,cls='')=>{
 const e=document.createElement(type);e.className=cls;e.textContent=label;parent.append(e);return e
}
// Frame interval sample for device QA. Never export device data.
let sample=null
function measure(){
 court.close()
 const intervals=[]
 let last
 function step(t){
 if(document.hidden){sample=null;return}
 if(last)intervals.push(t-last)
 last=t
 if(intervals.length<300)return requestAnimationFrame(step)
 intervals.sort((a,b)=>a-b)
 sample='300 frames · median '+intervals[149].toFixed(1)+' ms · p95 '+intervals[284].toFixed(1)+' ms · '+intervals.filter(x=>x>34).length+' over 34 ms'
 G.toast('Frame report ready in Dynasty')
 }
 requestAnimationFrame(step)
}
const open=tag(document.body,'button','♛ Dynasty','dyn-open')
const court=tag(document.body,'dialog','','dyn-court')
function show(message=''){
 const {K,S}=G,d=state(G)
 court.replaceChildren()
 tag(court,'button','Return to map','dyn-exit').onclick=()=>court.close()
 tag(court,'small','YEAR '+(1+year(G))+'   /   '+Math.floor(K.res.gold)+' GOLD')
 tag(court,'h2',d.leader)
 root.dynastyRoom(tag(court,'canvas',''),d.age+year(G),d.leader)
 tag(court,'p','Age '+(d.age+year(G))+' · '+(d.spouse?'Married to '+d.spouse.name:'Unwed'))
 if(message)tag(court,'strong',message)
 function action(label,fn,disabled=false){
 const b=tag(court,'button',label);b.disabled=disabled
 b.onclick=()=>{const ok=fn();show(ok?(G.saveGame('dynasty')?'Recorded in the chronicle.':'Unsaved. Check storage before leaving.'):'Conditions changed. Review the council.')}
 }
 if(!d.spouse){
 tag(court,'h3','Choose a marriage alliance')
 tag(court,'p','Meet a realm and win its support. Existing allies waive the wedding cost. Marriage adds 10 trust.')
 for(const k of S.kingdoms.kingdoms)if(!k.kin&&!k.fallen)G.metKingdom(k)
 if(!options(G).length)tag(court,'p','Scout a foreign realm to reveal its available nobles.')
 for(const {k,lord} of options(G)){
 const why=k.met===false?'Meet first':A.on(k)?null:A.canSeal(S,K,k)
 action(k.name+' · '+lord.name+' — '+(why||(A.on(k)?'Allied':A.R.SEAL+' gold')),()=>marry(G,A,k.id),!!why)
 }
 }else if(d.claim){
 const c=d.claim
 tag(court,'h3',c.army?'Claimant army on the march':'Succession crisis')
 if(!c.army)action('Restore heir · 60 gold · '+Math.ceil(c.due-S.time)+'s',()=>tick(G,A,true),K.res.gold<60)
 }else if(d.heir){
 tag(court,'p','Heir · '+d.heir.name+' inherits your command, '+Math.floor(K.res.gold)+' gold and '+S.places.filter(p=>p.owner==='you').length+' holdings. An heir leading a foreign army must return first.')
 if(holdings(G).some(p=>p.id===d.heir.seat)){
 action('Pass the house title',()=>confirm('Pass command and the crown? Your successor keeps the army, treasury and land. The former ruler retires.')&&inherit(G))
 }else action('Vacate lost seat',()=>{d.heir=null;return true})
 action('Disinherit and risk war',()=>confirm('Pay 60 gold in 120 campaign seconds to reverse this. If the claimant wins, the seat becomes independent. Continue?')&&dispute(G,A))
 }else{
 tag(court,'h3','Name your spouse as successor')
 tag(court,'p','Select a held village, town or fort as the ancestral seat.')
 for(const p of holdings(G))action(p.name,()=>appoint(G,p.id))
 }
 tag(court,'h3','House chronicle')
 d.log.forEach(m=>tag(court,'p',m))
 tag(court,'h3','Device check')
 tag(court,'p',sample||'Sample animation frame intervals while moving across the map.')
 tag(court,'button','Measure 300 frames').onclick=measure
 if(!court.open)court.showModal()
}
open.onclick=()=>show()
setInterval(()=>{
 restoreSeats()
 open.hidden=blocked(G)||!!G.inside
 if(open.hidden&&court.open)court.close()
 if(G.K.lineage?.claim&&tick(G,A)){G.saveGame('claim');G.toast(state(G).log[0]);if(court.open)show()}
},500)
})(globalThis)
