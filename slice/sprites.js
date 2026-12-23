// Animated soldier sprites for the slice: the real unit sheets, team-tinted, drawn on a canvas.
(function(root){
'use strict';
const M=()=>root.ascensionPreviewUnitManifest;
const FILE={infantry:'guard',archers:'archer',cavalry:'cavalry'},NAME={infantry:'Guard',archers:'Archer',cavalry:'Cavalry'};
const img={},tinted={};let pending=0,onReady=null;
function load(name){const i=new Image();pending++;i.onload=i.onerror=()=>{if(--pending===0&&onReady)onReady()};i.src=(globalThis.ASCENSION_ART||'art/')+name+'.webp';return i}
function init(cb){onReady=cb;for(const f of Object.values(FILE)){img[f]=load(f);img[f+'-mask']=load(f+'-mask')}}
const TEAM={you:[38,107,230],foe:[217,41,31]};
// Paint the cloth-and-shield mask in the team colour onto a copy of the sheet, once per type and team.
function sheet(type,team){
  const k=type+team;if(tinted[k])return tinted[k];
  if(!img.guard)init(null);const f=FILE[type],base=img[f],mask=img[f+'-mask'];if(!base||!base.complete||!base.naturalWidth)return null;
  const c=document.createElement('canvas');c.width=base.naturalWidth;c.height=base.naturalHeight;const x=c.getContext('2d');x.drawImage(base,0,0);
  if(mask&&mask.complete&&mask.naturalWidth){const t=document.createElement('canvas');t.width=c.width;t.height=c.height;const y=t.getContext('2d');
    y.drawImage(mask,0,0);y.globalCompositeOperation='source-in';const[r,g,b]=TEAM[team];y.fillStyle='rgb('+r+','+g+','+b+')';y.fillRect(0,0,t.width,t.height);
    x.globalAlpha=.85;x.drawImage(t,0,0)}
  return tinted[k]=c;
}
const dirOf=(dx,dy)=>dy>=0?(dx>=0?'SE':'SW'):(dx>=0?'NE':'NW');
// action: idle walk run attack defend hit death. t is seconds since the action began (death holds its last frame).
function draw(ctx,type,team,dx,dy,action,t,x,y,size,skew){
  const m=M(),u=m&&m.units[NAME[type]],s=sheet(type,team);if(!u||!s)return false;
  const dir=dirOf(dx,dy),seq=(u.sequences[dir]||{})[action]||u.sequences[dir].idle,act=m.actions[action]||m.actions.idle;
  let k=Math.floor(t*(skew||1)*act.fps);k=act.loop?k%seq.count:Math.min(seq.count-1,k);
  const n=seq.first+k,cell=m.cell[0],sx=(n%u.columns)*cell,sy=Math.floor(n/u.columns)*cell,px=type==='cavalry'?size*1.18:size;
  ctx.drawImage(s,sx,sy,cell,cell,x-px/2,y-px*(71.25/96),px,px);return true;
}
root.Sprites={init,draw,ready:()=>!!sheet('infantry','you')};
})(typeof globalThis!=='undefined'?globalThis:this);
