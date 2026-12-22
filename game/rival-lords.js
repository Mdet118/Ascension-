// Rival lords (individual-lords step 1). Pure code. Gives every rival kingdom a roster of real named lords from the lore
// (game/lore.js, built from docs/lore): the kingdom takes one lore empire, up to four of its clans, and the head of each clan.
// Each lord has the clan's fighting style and his or her own seven-part personality; every rival army is led by one lord, so two
// armies of the same kingdom can act differently. The ruler is the lord whose clan style matches the kingdom's style, so the
// diplomatic style on the Realms panel and the ruler agree. Assignment is deterministic from the world seed and idempotent.
(function(root){
'use strict';
const ROSTER=4;                                                        // lords per kingdom (GUESS: matches the 4 lords per clan)
const SHORT={aldmere:'Aldmere',vellmark:'Vellmark',highcairn:'Highcairn',thornwood:'Thornwood',emberfell:'Emberfell',kharaz:'Kharaz',fenmoor:'Fenmoor',saltreach:'Saltreach'};
function rng(seed){let s=(seed>>>0)||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,R){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const shortName=e=>SHORT[e.id]||e.name.replace(/^The /,'');
const isHead=l=>/^Head/i.test(l.role||'');
// one lord's record as kept on the kingdom (small: the save stores it)
const lordRecord=(l,c)=>({id:l.id,name:l.name,clan:c.id,clanName:c.name,role:l.role,style:c.style,personality:Object.assign({},l.personality)});

// Give every kingdom an empire and a roster. opts: {exclude:[empire ids to skip, e.g. the player's], rename:true to rename kingdoms and their places after the empire}
function assign(L,lore,seed,opts){opts=opts||{};const R=rng((seed|0)*2654435761+11),
  empires=shuffle(lore.empires.filter(e=>!(opts.exclude||[]).includes(e.id)),R),used=new Set();let n=0;
  for(const k of L.kingdoms){if(k.lords&&k.lords.length)continue;
    const e=(k.empire&&lore.empires.find(x=>x.id===k.empire))||empires[n++%empires.length];k.empire=e.id;   // a kingdom from the world plan already is an empire
    const clans=shuffle(lore.clans.filter(c=>c.empire===e.id),R).slice(0,ROSTER);
    const roster=[];for(const c of clans){const ls=lore.lords.filter(l=>l.clan===c.id);const l=ls.find(isHead)||ls[0];if(l)roster.push(lordRecord(l,c))}
    // the ruler leads: first lord whose clan style is the kingdom's style, else the first head
    const ri=Math.max(0,roster.findIndex(l=>l.style===k.style));if(ri>0)roster.unshift(roster.splice(ri,1)[0]);
    roster.forEach((l,i)=>{l.ruler=i===0;l.armyId=null});
    k.lords=roster;
    if(opts.rename){const was=k.name,now=shortName(e);k.name=now;for(const p of(opts.places||[]))if(p.kingdom===k.id&&typeof p.name==='string'&&p.name.startsWith(was))p.name=now+p.name.slice(was.length)}}
  return L}

const lordOf=(k,army)=>army&&army.lord&&k&&k.lords?k.lords.find(l=>l.id===army.lord)||null:null;
const rulerOf=k=>k&&k.lords&&k.lords.length?k.lords[0]:null;
// a lord with no living army of his own (armies: the whole armies list)
function freeLord(k,armies){if(!k.lords)return null;return k.lords.find(l=>!armies.some(a=>a.role==='kingdom'&&a.kid===k.id&&a.lord===l.id))||null}
// "Lady Aveline Merrow" -> "Aveline": a short name for a map label
function firstName(name){const t=String(name||'').split(/\s+/).filter(w=>!/^(Lord|Lady|Sir|Dame|King|Queen|High|Jarl|Sultan|Sultana|Emir|Mistress|Master|Captain|Warden|Keeper|Elder|Priest|Lantern-keeper|Archivist|Reeve|Thane|Baron|Baroness|Count|Countess|Wise|Old|Mother|Father|Brother|Sister|Prince|Princess|Admiral|Commander|Speaker|Emir|Chief|Elder)$/i.test(w));return t[0]||String(name||'')}
const API={ROSTER,assign,lordOf,rulerOf,freeLord,firstName,shortName};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.RivalLords=API;
})(typeof globalThis!=='undefined'?globalThis:this);
