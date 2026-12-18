'use strict';
// Animated soldiers for city battles. Each group is drawn as up to twelve individual figures taken
// from the unit sprite sheets (idle, walk, run, attack, defend, hit and death, four directions).
// Figures turn to face the enemy, walk or run when the group moves, swing when it strikes, and fall
// (and stay on the ground for a while) when the group loses soldiers. Pure drawing: no game rules.
(function(){
const NS='http://www.w3.org/2000/svg';
const maxFigures=12,size=48,corpseLife=9000,maxCorpses=90;
// Twelve places in a loose block: four across, three deep. Row 0 is the front.
const slots=[];
for(let r=0;r<3;r++)for(let c=0;c<4;c++)slots.push({x:(c-1.5)*12+((r%2)?4:-1),y:r*9-9,r});
const frontOrder=[0,1,2,3,4,5,6,7,8,9,10,11];
const figs=new Set(),corpses=[];
let raf=0,last=0,clockMs=0,paused=false;

function manifest(){return globalThis.ascensionPreviewUnitManifest}
function urlFor(type){
  const m=manifest(),u=m?.units?.[type];if(!u||typeof ascensionPreviewURL!=='function')return '';
  return ascensionPreviewURL('units/'+u.image)||'';
}
function maskFor(type){
  const m=manifest(),u=m?.units?.[type];if(!u?.mask||typeof ascensionPreviewURL!=='function')return '';
  return ascensionPreviewURL('units/'+u.mask)||'';
}
// Team colour: the sheets ship a mask of the cloth and shield; paint it blue for defenders, red for raiders.
function tintFilters(){
  if(document.getElementById('ffTints'))return;
  const s=document.createElementNS(NS,'svg');s.id='ffTints';s.setAttribute('width','0');s.setAttribute('height','0');s.style.cssText='position:absolute;width:0;height:0';
  const mk=(id,r,g,b)=>'<filter id="'+id+'" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 '+r+' 0 0 0 0 '+g+' 0 0 0 0 '+b+' 0 0 0 .85 0"/></filter>';
  s.innerHTML='<defs>'+mk('ffTintAlly',.15,.42,.9)+mk('ffTintFoe',.85,.16,.12)+'</defs>';
  document.body.append(s);
}
function available(type){return !!urlFor(type)}
function reduced(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch{return false}}
function sheetRows(u,m){const top=Object.values(u.sequences).flatMap(v=>Object.values(v)).reduce((n,v)=>Math.max(n,v.first+v.count),0);return Math.ceil(top/u.columns)}

// Screen direction to one of the four sheet directions.
function dirOf(dx,dy){return dy>=0?(dx>=0?'SE':'SW'):(dx>=0?'NE':'NW')}

function makeFigure(type,side,slot,order){
  const m=manifest(),u=m.units[type],url=urlFor(type),cell=m.cell[0],cols=u.columns,rows=sheetRows(u,m);
  const wrap=document.createElementNS(NS,'g');wrap.setAttribute('class','ff '+side);wrap.dataset.unit=type;
  const base=document.createElementNS(NS,'ellipse');base.setAttribute('class','ffbase');base.setAttribute('rx',type==='Cavalry'?9:6);base.setAttribute('ry',2.6);base.setAttribute('cy',1);
  const px=type==='Cavalry'?size*1.18:size;
  const frame=document.createElementNS(NS,'svg');frame.setAttribute('x',-px/2);frame.setAttribute('y',-px*(71.25/96));frame.setAttribute('width',px);frame.setAttribute('height',px);
  frame.setAttribute('viewBox','0 0 '+cell+' '+cell);frame.setAttribute('overflow','hidden');
  const img=document.createElementNS(NS,'image');img.setAttribute('href',url);img.setAttribute('width',cols*cell);img.setAttribute('height',rows*cell);
  img.setAttribute('image-rendering','auto');
  frame.append(img);
  const mu=maskFor(type);
  if(mu){tintFilters();const tint=document.createElementNS(NS,'image');tint.setAttribute('href',mu);tint.setAttribute('width',cols*cell);tint.setAttribute('height',rows*cell);
    tint.setAttribute('filter','url(#'+(side==='ally'?'ffTintAlly':'ffTintFoe')+')');tint.setAttribute('class','fftint');frame.append(tint)}
  wrap.append(base,frame);
  const fig={wrap,frame,type,side,slot,dir:side==='ally'?'NE':'SW',action:'idle',t0:Math.random()*2000,start:0,dead:false,deadAt:0,frame0:-1,
    // each soldier swings a little out of step with his neighbours
    skew:.75+Math.random()*.5,order};
  return fig;
}

function setAction(fig,action,now){
  if(fig.action===action||fig.dead)return;
  fig.action=action;fig.start=clockMs;
}

function frameOf(fig){
  const m=manifest(),u=m.units[fig.type],act=m.actions[fig.action]||m.actions.idle;
  const seq=u.sequences[fig.dir]?.[fig.action]||u.sequences[fig.dir]?.idle;if(!seq)return null;
  const t=Math.max(0,clockMs-fig.start+fig.t0*(act.loop?1:0));
  let k=Math.floor(t*fig.skew*act.fps/1000);
  k=act.loop?k%seq.count:Math.min(seq.count-1,k);
  // An attack that is still going on swings again.
  if(fig.action==='attack'&&!act.loop){k=Math.floor(t*fig.skew*act.fps/1000)%(seq.count+3);k=Math.min(seq.count-1,k)}
  return seq.first+k;
}
function paint(fig){
  const m=manifest(),u=m.units[fig.type],n=frameOf(fig);
  if(n==null||n===fig.frame0)return;fig.frame0=n;
  const cell=m.cell[0];
  fig.frame.setAttribute('viewBox',(n%u.columns*cell)+' '+(Math.floor(n/u.columns)*cell)+' '+cell+' '+cell);
}

function loop(now){
  raf=0;const dt=Math.min(120,Math.max(0,now-last));last=now;
  const rate=typeof fightRate==='number'?fightRate:1;
  if(!paused&&!reduced())clockMs+=dt*rate;
  for(const f of [...figs]){
    if(!f.wrap.isConnected){figs.delete(f);continue}
    paint(f);
  }
  // Fallen soldiers lie where they dropped, then fade.
  for(let i=corpses.length-1;i>=0;i--){
    const c=corpses[i],age=performance.now()-c.born;
    if(age>corpseLife){c.fig.wrap.remove();figs.delete(c.fig);corpses.splice(i,1)}
    else if(age>corpseLife-2500)c.fig.wrap.style.opacity=String((corpseLife-age)/2500);
  }
  if(figs.size)raf=requestAnimationFrame(loop);
}
function wake(){if(!raf&&figs.size){last=performance.now();raf=requestAnimationFrame(loop)}}

// Spread the type counts over the figures shown (largest remainder, so the total is exact).
function allocate(units,shown){
  const kinds=Object.keys(units).filter(k=>units[k]>0),total=kinds.reduce((n,k)=>n+units[k],0),out={};
  if(!total||!shown)return out;
  let used=0;const rem=[];
  for(const k of kinds){const raw=shown*units[k]/total,f=Math.floor(raw);out[k]=f;used+=f;rem.push([raw-f,k])}
  rem.sort((a,b)=>b[0]-a[0]);
  for(let i=0;used<shown&&i<rem.length;i++,used++)out[rem[i][1]]++;
  // a type that exists should be seen at least once
  for(const k of kinds)if(!out[k]&&shown>=kinds.length){out[k]=1;const big=kinds.sort((a,b)=>out[b]-out[a])[0];if(big!==k)out[big]--}
  return out;
}

// node: the group's <g>; layer: where corpses go; info describes the group right now.
// info: {side, units, start, action, facing:{dx,dy}, retreating}
function sync(node,layer,info){
  let box=node.querySelector(':scope > g.figs');
  if(!box){box=document.createElementNS(NS,'g');box.setAttribute('class','figs');node.prepend(box);node.figList=[]}
  const list=node.figList||(node.figList=[]);
  const n=Object.values(info.units).reduce((a,b)=>a+b,0);
  const shown=n>0?Math.max(1,Math.min(maxFigures,n,Math.ceil(maxFigures*n/Math.max(n,info.start||n)))):0;
  const want=allocate(info.units,shown);
  // retire soldiers beyond what is wanted (they fall)
  for(const type of new Set([...list.map(f=>f.type),...Object.keys(want)])){
    const mine=list.filter(f=>f.type===type);
    for(let i=mine.length-1;i>=(want[type]||0);i--)fall(node,layer,mine[i],list);
  }
  // add soldiers that are missing
  for(const type of Object.keys(want)){
    if(!available(type))continue;
    let have=list.filter(f=>f.type===type).length;
    while(have<want[type]){
      const used=new Set(list.map(f=>f.slot));
      const prefer=info.side==='ally'?frontOrder:frontOrder.slice().reverse();
      const ranged=type==='Archer'||type==='Mage';
      const pool=ranged?prefer.slice().reverse():prefer;
      const slot=pool.find(i=>!used.has(i));if(slot==null)break;
      const fig=makeFigure(type,info.side,slot);list.push(fig);box.append(fig.wrap);figs.add(fig);have++;
    }
  }
  // face, act, place
  const dirName=dirOf(info.facing.dx,info.facing.dy);
  for(const fig of list){
    fig.dir=dirName;
    const p=slots[fig.slot];
    const sx=info.side==='foe'?-1:1;
    fig.wrap.setAttribute('transform','translate('+(p.x*sx)+' '+(info.side==='ally'?p.y:-p.y)+')');
    fig.wrap.style.opacity=info.routed?'.7':'1';
    setAction(fig,info.action,0);
  }
  // draw back rows first so front soldiers overlap them
  list.sort((a,b)=>(slots[a.slot].y*(info.side==='ally'?1:-1))-(slots[b.slot].y*(info.side==='ally'?1:-1)));
  for(const fig of list)box.append(fig.wrap);
  wake();
  return list.length;
}

function fall(node,layer,fig,list){
  const i=list.indexOf(fig);if(i>=0)list.splice(i,1);
  fig.dead=true;fig.action='death';fig.start=clockMs;fig.t0=0;fig.skew=1;
  // move him to the ground layer, at his place on the field
  const m=node.getCTM?null:null;
  const tr=node.style.transform||'';const mt=/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(tr);
  const gx=mt?Number(mt[1]):0,gy=mt?Number(mt[2]):0;
  const p=(fig.wrap.getAttribute('transform')||'').match(/translate\(([-\d.]+)\s+([-\d.]+)\)/);
  const lx=p?Number(p[1]):0,ly=p?Number(p[2]):0;
  fig.wrap.setAttribute('transform','translate('+(gx+lx)+' '+(gy+ly)+')');
  fig.wrap.style.transition='opacity .6s';
  if(layer){layer.append(fig.wrap);corpses.push({fig,born:performance.now()});
    while(corpses.length>maxCorpses){const c=corpses.shift();c.fig.wrap.remove();figs.delete(c.fig)}}
  else{fig.wrap.remove();figs.delete(fig)}
  wake();
}

function reset(){for(const f of figs)f.wrap.remove();figs.clear();corpses.length=0}
const api={sync,reset,available,dirOf,allocate,maxFigures,slots,get running(){return figs.size}};
globalThis.FightFigures=api;
if(typeof module!=='undefined')module.exports=api;
})();
