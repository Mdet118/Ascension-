'use strict';

// This chart is a view of the campaign. Faction land totals have no location
// and therefore cannot be used to draw provinces or fill an entire continent.
const politicalLimit=27;
const chart={selected:null,fitted:false,base:null,source:null,roster:null,marks:[]};

function politicalFit(canvas){
  const n=worldWidth(),w=canvas.clientWidth,h=canvas.clientHeight;
  const wide=w>=520&&w>h;
  const nav=mapFirst()&&matchMedia('(orientation:landscape) and (max-height:500px)').matches?46:0;
  const size=wide?Math.min(w-324,h-nav-20):Math.min(w-20,h-160);
  const scale=Math.max(1,Math.min(politicalLimit, size/n));
  return {scale,x:n/2,y:n/2+nav/(2*scale)};
}

function politicalSites(){
  const f=s.frontier,capital=capitalIndex();
  const player=new Set([capital,...(f?.towns||[]).map(t=>t.id),...(f?.hubs||[])]);
  const sites=new Set(player);
  for(const key of Object.keys(s.generation?.homes||{}))sites.add(Number(key));
  return [...sites].map(id=>{
    const own=player.has(id),land=territory(id);
    const kind=id===capital?'Capital':!own?'Seat':f.towns.some(t=>t.id===id)?'Town':'Hub';
    return {id,own,kind,...land};
  });
}

function refreshPolitical(){
  const sites=politicalSites(),key=JSON.stringify(sites);
  const menu=$('realmIndex');
  if(key!==chart.roster){
    chart.roster=key;
    const choices=sites.map(({id,kind,name})=>new Option(kind==='Seat'||kind==='Capital'?name:name+' · '+kind+' '+id,id));
    menu.replaceChildren(...choices);
  }
  let site=sites.find(o=>o.id===chart.selected);
  if(!site){site=sites[0];chart.selected=site.id}
  if(menu.value!==String(site.id))menu.value=String(site.id);
  const count=1+sites.filter(o=>!o.own).length;
  const caption=count+' mapped '+(count===1?'realm':'realms')+' · Colors show control';
  if($('chartKey').textContent!==caption)$('chartKey').textContent=caption;
  $('chartSeal').style.backgroundColor=site.color;
}

function setupPolitical(bar,canvas,cameraAt){
  const v=strategic;
  function focus(id,scale){
    const n=worldWidth();
    cameraAt(id%n+.5,Math.floor(id/n)+.5,scale);
  }
  function fit(){
    const pose=politicalFit(canvas);
    cameraAt(pose.x,pose.y,pose.scale,true);
  }
  const toggle=button(bar,'Territories',()=>{
    if(v.scale<=politicalLimit)cameraAt(v.x,v.y,54);
    else fit();
  });
  toggle.id='politicalToggle';toggle.className='worldControl';
  const all=button(bar,'Fit World',fit);
  all.id='fitWorld';all.className='worldControl';
  $('worldLayer').insertAdjacentHTML('beforeend',
    '<div id="chartLegend" hidden><div><label><span id="chartSeal"></span>'+
    '<select id="realmIndex" aria-label="Mapped kingdoms and holdings"></select></label>'+
    '<small id="chartKey"></small></div><button id="chartVisit">Locate</button></div>');
  $('realmIndex').onchange=e=>{
    chart.selected=Number(e.target.value);
    focus(chart.selected,Math.max(16,v.scale));
  };
  $('chartVisit').onclick=()=>{
    const id=chart.selected;
    if(!v.known.has(id))v.pending=id;
    else {v.pending=null;visitRegion(id)}
    focus(id,54);
  };
}

function syncPolitical(){
  const v=strategic,active=v.open&&v.scale<=politicalLimit;
  document.body.classList.toggle('political',active);
  $('chartLegend').hidden=!active;
  const toggle=$('politicalToggle');
  if(toggle.getAttribute('aria-pressed')!==String(active)){
    toggle.setAttribute('aria-pressed',String(active));
    toggle.textContent=active?'Terrain':'Territories';
    if(active){
      stopLivingMap();
      livingMapState.scene=null;
    }else if(v.open)startLivingMap();
  }
  if(active)refreshPolitical();
}

function pickPolitical(x,y){
  // Use the closest banner so small phone targets remain selectable. The
  // kingdom index also reaches overlapping sites on densely populated maps.
  let nearest=null,best=22;
  for(const mark of chart.marks){
    const d=Math.hypot(mark.x-x,mark.y-y);
    if(d<best){best=d;nearest=mark.id}
  }
  if(nearest!==null){
    chart.selected=nearest;
    refreshPolitical();
    requestWorldPaint();
  }
}

// Cache a paper relief of public Crownlands geography. Do not sample a
// legacy world's hidden procedural terrain, troop positions or deposits.
function chartPaper(n){
  if(chart.source===s.generation&&chart.base)return chart.base;
  const paper=document.createElement('canvas'),unit=18;
  paper.width=paper.height=n*unit;
  const c=paper.getContext('2d'),size=paper.width;
  const ink=c.createRadialGradient(size/2,size/2,0,size/2,size/2,size*.72);
  ink.addColorStop(0,'#adae96');ink.addColorStop(1,'#687b71');
  c.fillStyle=ink;c.fillRect(0,0,size,size);
  for(let i=0;i<n*n*4;i++){
    c.fillStyle=i%2?'#faf1cf0d':'#2039340e';
    c.beginPath();c.arc(organicNoise(i,1)*size,organicNoise(i,2)*size,1+organicNoise(i,3)*9,0,2*Math.PI);c.fill();
  }
  if(s.generation?.mapId===fixedWorldId){
    s.generation.cells.forEach((biome,id)=>{
      const x=id%n*unit,y=Math.floor(id/n)*unit;
      if(['River','Ocean','Bridge','Lake'].includes(biome)){
        c.fillStyle='#305b68';c.fillRect(x,y,unit,unit);
        c.fillStyle='#84b9ba66';c.fillRect(x+3,y+4+organicNoise(id,4)*10,9,1);
        if(biome==='Bridge'){c.fillStyle='#e3ca91';c.fillRect(x,y+7,unit,4)}
      }else if(biome==='Mountains'){
        artPoly(c,[[x-3,y+16],[x+9,y+1],[x+21,y+16]],'#526056');
        artPoly(c,[[x-3,y+16],[x+9,y+1],[x+7,y+13]],'#e1d9be');
      }else if(biome==='Forest'){
        for(let i=0;i<4;i++){
          const a=x+organicNoise(id,i)*16,b=y+organicNoise(i,id)*14;
          artPoly(c,[[a-3,b+5],[a,b-4],[a+3,b+5]],'#3b5744a0');
        }
      }
    });
  }
  chart.source=s.generation;chart.base=paper;
  return paper;
}

function paintPolitical(ctx,w,h){
  const v=strategic,n=worldWidth(),k=v.scale,side=n*k;
  const left=w/2-v.x*k,top=h/2-v.y*k;
  ctx.save();
  const sea=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.68);
  sea.addColorStop(0,'#294f56');sea.addColorStop(1,'#0c202a');
  ctx.fillStyle=sea;ctx.fillRect(0,0,w,h);
  if(chart.fitted&&top>126){
    ctx.textAlign='center';ctx.fillStyle='#e4c889';
    ctx.font='bold 20px Georgia, serif';
    ctx.fillText(s.generation?.mapId===fixedWorldId?'The Crownlands':'The Frontier',w/2,top-43);
    ctx.fillStyle='#c2d4cb';ctx.font='14px Georgia, serif';
    ctx.fillText('Select a banner to locate a kingdom',w/2,top-19);
  }
  ctx.drawImage(chartPaper(n),left,top,side,side);
  ctx.strokeStyle='#d9bb79';ctx.lineWidth=1;ctx.strokeRect(left-2,top-2,side+4,side+4);
  const sites=politicalSites();
  const colors=new Map(sites.map(o=>[o.id,o.own?-1:s.generation.homes[o.id]]));
  const labels=[];
  chart.marks=[];
  for(const site of sites){
    const {id,color}=site,x=left+id%n*k,y=top+Math.floor(id/n)*k;
    if(x<-k||y<-k||x>w||y>h)continue;
    ctx.fillStyle=color;ctx.fillRect(x,y,k,k);
    ctx.strokeStyle='#26231b';ctx.lineWidth=1.4;ctx.beginPath();
    const col=id%n;
    for(const [next,a,b,c,d] of [[id-n,0,0,1,0],[id+n,0,1,1,1],
        [col?id-1:null,0,0,0,1],[col<n-1?id+1:null,1,0,1,1]]){
      if(colors.get(next)===colors.get(id))continue;
      ctx.moveTo(x+a*k,y+b*k);ctx.lineTo(x+c*k,y+d*k);
    }
    ctx.stroke();
    chart.marks.push({...site,x:x+k/2,y:y+k/2});
  }
  const marks=chart.marks.sort((a,b)=>Number(b.id===chart.selected)-Number(a.id===chart.selected));
  const r=Math.max(5,Math.min(11,k*.68));
  ctx.font='bold 12px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const {id,x,y,name,color,own,kind} of marks){
    const selected=id===chart.selected;
    if(selected){
      ctx.strokeStyle='#fff3b6';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r+4,0,2*Math.PI);ctx.stroke();
    }
    artPoly(ctx,[[x-r,y-r],[x+r,y-r],[x+r*.8,y+r*.4],[x,y+r],[x-r*.8,y+r*.4]],color,'#1b2422',1.6);
    ctx.fillStyle=own?'#fff6ce':'#2b2522';
    if(own){
      artPoly(ctx,[[-.6,-.42],[-.23,-.1],[0,-.57],[.23,-.1],[.6,-.42],[.4,.32],[-.4,.32]]
        .map(([a,b])=>[x+r*a,y+r*b]),ctx.fillStyle);
    }else if(id%2){
      artPoly(ctx,[[x,y-r*.65],[x+r*.46,y],[x,y+r*.55],[x-r*.46,y]],ctx.fillStyle);
    }else{
      ctx.fillRect(x-r*.47,y-r*.37,r*.94,r*.24);
      ctx.fillRect(x-r*.13,y-r*.58,r*.26,r*1.1);
    }
    if(!selected&&k<12&&sites.length>25)continue;
    const text=kind==='Town'||kind==='Hub'?kind+' '+id:name;
    const width=Math.min(124,ctx.measureText(text).width)+10,ty=y+r+13;
    if(x-width/2<0||x+width/2>w||ty+9>h)continue;
    if(labels.some(l=>Math.abs(l.x-x)<(l.width+width)/2&&Math.abs(l.ty-ty)<18)||
       marks.some(m=>m.id!==id&&Math.abs(m.x-x)<width/2+r&&Math.abs(m.y-ty)<r+8))continue;
    labels.push({x,ty,width});
    ctx.fillStyle='#142323e6';ctx.fillRect(x-width/2,ty-9,width,18);
    ctx.fillStyle=selected?'#ffe198':'#f6ecd0';ctx.fillText(text,x,ty,124);
  }
  ctx.restore();
}
