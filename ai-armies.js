'use strict';
(function(){
// Real armies for the AI. A rival kingdom no longer sends "N raiders": it fields a mixed army whose
// unit types follow its ruler's style, split into groups with jobs (a line, archers behind it,
// riders who hunt them, a reserve) and led by a named commander. This file is pure: it takes the
// numbers in and gives a plan back, so the same raid always produces the same army.

const mix={
  Aggressive:{inf:.38,Cavalry:.38,Archer:.18,Ram:.06},
  Defensive:{inf:.5,Archer:.4,Mage:.1},
  Expansionist:{inf:.47,Archer:.23,Cavalry:.24,Ram:.06},
  Economic:{inf:.33,Archer:.38,Mage:.25,Ram:.04}
};
// Which classes a kingdom can field depends on how far the game has gone.
function available(day){return {Archer:day>=2,Cavalry:day>=4,Mage:day>=30,Guard:day>=6,Ram:day>=12}}
const firstNames=['Aldric','Brenna','Cassian','Dara','Edmund','Fenna','Gareth','Hild','Ivor','Joran','Kestra','Leif','Mara','Osric','Petra','Roland','Sybil','Torin','Una','Wulf'];
const groupMax=30;

function power(k,stats){const t=stats[k];return t.hp*t.damage/(1-t.armor/100)*(1+.15*(t.range-1))}

// count: how many soldiers a plain Raider levy of this size would have. The army is rebuilt with the
// same total fighting power out of the classes this ruler likes, so raids stay as hard as before.
function planArmy({count,style='Aggressive',day=0,seed=0,faction='Raiders',stats,maxGroups=6,headcount=false,groupMax:cap=groupMax}){
  const ok=available(day),infantry=ok.Guard?'Guard':'Raider';
  const share={};
  for(const [k,v] of Object.entries(mix[style]||mix.Aggressive)){
    const cls=k==='inf'?infantry:k;
    if((k==='inf'||ok[cls])&&stats[cls])share[cls]=(share[cls]||0)+v;
  }
  const norm=Object.values(share).reduce((a,b)=>a+b,0);
  const budget=Math.max(1,count)*power('Raider',stats);
  const weighted=Object.keys(share).reduce((n,k)=>n+share[k]/norm*power(k,stats),0);
  // headcount: the army has exactly `count` soldiers (drills); otherwise it matches a raider levy's strength.
  const scale=headcount?Math.max(1,count):budget/weighted;
  const units={};
  for(const k of Object.keys(share))units[k]=Math.max(0,Math.round(share[k]/norm*scale));
  if(!Object.values(units).some(v=>v>0))units[infantry]=1;
  // Groups with jobs.
  const out=[];let id=0;
  const add=(role,name,u)=>{if(Object.values(u).some(v=>v>0)&&out.length<maxGroups)out.push({id:id++,role,name:faction+' '+name,units:u})};
  const split=(role,names,classes)=>{
    const total=classes.reduce((n,k)=>n+(units[k]||0),0);if(!total)return;
    const parts=Math.max(1,Math.ceil(total/cap));
    for(let i=0;i<parts;i++){
      const u={};
      for(const k of classes){const n=units[k]||0,got=Math.floor(n/parts)+(i<n%parts?1:0);if(got)u[k]=got}
      add(role,parts>1?names+' '+(i+1):names,u);
    }
  };
  split('line','Vanguard',[infantry]);
  // A big line keeps its last block back as the reserve.
  const lines=out.filter(g=>g.role==='line');
  if(lines.length>=3)lines[lines.length-1].role='reserve',lines[lines.length-1].name=lines[lines.length-1].name.replace('Vanguard','Reserve');
  split('ranged','Bowmen',['Archer','Mage']);
  split('flank','Riders',['Cavalry']);
  split('siege','Rams',['Ram']);
  // Roles stay valid when a class is missing: no line means everyone just advances.
  const level=Math.min(10,1+Math.floor(day/10)+(style==='Aggressive'?1:0));
  const commander={name:firstNames[(seed*7+3)%firstNames.length],level};
  const mods={damage:.01*level+(style==='Aggressive'?.04:0),armor:style==='Defensive'?4:0};
  return {style,faction,units,groups:out,commander,mods,total:Object.values(units).reduce((a,b)=>a+b,0)};
}

const api={planArmy,mix,available};
if(typeof module!=='undefined')module.exports=api;
if(typeof globalThis!=='undefined')globalThis.AiArmies=api;
})();
