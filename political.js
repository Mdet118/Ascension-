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
  const camps=new Set(f?.camps||[]);
  for(const id of camps)player.add(id);
  const sites=new Set(player);
  for(const key of Object.keys(s.generation?.homes||{}))sites.add(Number(key));
  return [...sites].map(id=>{
    const origin=s.generation?.homes?.[id];
    const own=player.has(id)&&origin==null;
    const land=origin!=null?{name:s.factions[origin].name,color:factionColor(origin)}:territory(camps.has(id)?capital:id);
    if(camps.has(id))return {id,own,kind:'Camp',flag:0,staffed:campStaffed(id),...land};
    const kind=id===capital?'Capital':!own?'Seat':f.towns.some(t=>t.id===id)?'Town':'Hub';
    return {id,own,kind,flag:own?0:s.generation.homes[id]+1,...land};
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
  const map=provinceMap(sites);
  const caption=s.conquest?conquestStatus():site.kind==='Camp'?
    (site.staffed?(map?'Garrisoned · Extends influence':'Garrisoned · +10% defense'):'Empty · Station an army'):map?map.sizes[map.owners[sites.indexOf(site)]]+' regions · Stripes contested':count+' mapped '+(count===1?'realm':'realms')+' · Colors show control';
  if($('chartKey').textContent!==caption)$('chartKey').textContent=caption;
  const holder=s.conquest?.land[site.id];
  const ruler=sites.find(o=>o.flag===holder)||site;
  const seal=$('chartSeal'),flag=realmFlag(ruler.flag,ruler.color);
  if(seal.banner!==flag){
    seal.getContext('2d').drawImage(flag,0,0);
    seal.banner=flag;
    seal.setAttribute('aria-label',ruler.name+' flag');
  }
}

function setupPolitical(bar,canvas,cameraAt){
  const v=strategic;
  function focus(id,scale){
    const n=worldWidth();
    const x=id%n+.5,y=Math.floor(id/n)+.5;
    if(scale<=politicalLimit)cameraAt(...atlasPoint(x,y,n),scale);
    else cameraAt(x,y,scale);
  }
  function fit(){
    const pose=politicalFit(canvas);
    cameraAt(pose.x,pose.y,pose.scale,true);
  }
  const toggle=button(bar,'Territories',()=>{
    if(v.scale<=politicalLimit)cameraAt(...atlasPoint(v.x,v.y,worldWidth(),true),54);
    else fit();
  });
  toggle.id='politicalToggle';toggle.className='worldControl';
  const all=button(bar,'Fit World',fit);
  all.id='fitWorld';all.className='worldControl';
  $('worldLayer').insertAdjacentHTML('beforeend',
    '<div id="chartLegend" hidden><div><label><canvas id="chartSeal" width="96" height="64" role="img"></canvas>'+
    '<select id="realmIndex" aria-label="Mapped kingdoms and holdings"></select></label>'+
    '<small id="chartKey"></small></div><button id="chartVisit">Locate</button></div>');
  $('realmIndex').onchange=e=>{
    chart.selected=Number(e.target.value);
    focus(chart.selected,Math.max(16,v.scale));
  };
  chart.locate=id=>{
    if(!v.known.has(id))v.pending=id;
    else {v.pending=null;visitRegion(id)}
    focus(id,54);
  };
  $('chartVisit').onclick=()=>chart.locate(chart.selected);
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
  const province=provincePick(x,y);
  let nearest=province?.id??null,best=province==null?22:Math.max(5,Math.min(11,strategic.scale*.68));
  for(const mark of chart.marks){
    const d=Math.hypot(mark.x-x,mark.y-y);
    if(d<best){best=d;nearest=mark.id}
  }
  if(nearest===null&&province?.frontier!=null)return chart.locate(province.frontier);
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
  if(s.generation?.mapId===fixedWorldId)atlasGeography(c,n,unit);
  else{
    const ink=c.createRadialGradient(size/2,size/2,0,size/2,size/2,size*.72);
    ink.addColorStop(0,'#adae96');ink.addColorStop(1,'#687b71');
    c.fillStyle=ink;c.fillRect(0,0,size,size);
    for(let i=0;i<n*n*4;i++){
      c.fillStyle=i%2?'#faf1cf0d':'#2039340e';
      c.beginPath();c.arc(organicNoise(i,1)*size,organicNoise(i,2)*size,1+organicNoise(i,3)*9,0,2*Math.PI);c.fill();
    }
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
    ctx.fillText(s.conquest?'Control 80% of land to win':s.generation?.mapId===fixedWorldId?'Select a province · Stripes mark contested land':'Select a banner to locate a kingdom',w/2,top-19,w-30);
  }
  ctx.drawImage(chartPaper(n),left,top,side,side);

  const sites=politicalSites();
  const provinces=provinceMap(sites);
  if(provinces)ctx.drawImage(provinces.layer,left,top,side,side);

  chart.marks=[];
  for(const site of sites){
    const {id}=site,[u,t]=atlasPoint(id%n+.5,Math.floor(id/n)+.5,n);
    const x=left+(u-.5)*k,y=top+(t-.5)*k;
    if(x<-k||y<-k||x>w||y>h)continue;
    const owner=s.conquest?.land[id];
    const ruler=owner>=0&&owner!==site.flag?sites.find(o=>o.flag===owner):null;
    chart.marks.push({...site,...(ruler?{flag:owner,color:ruler.color,name:ruler.name}:{}),x:x+k/2,y:y+k/2});
  }
  const marks=chart.marks.sort((a,b)=>Number(b.id===chart.selected)-Number(a.id===chart.selected));
  const r=Math.max(5,Math.min(11,k*.68));
  ctx.imageSmoothingQuality='high';
  ctx.font='bold 12px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const baseWidth=sites.length<=12?Math.max(22,r*3):r*(sites.length<=25?3:2.25);
  layoutRealmBanners(marks,baseWidth,chart.selected);
  // Selected sites get first choice of label and the last coat of paint.
  for(let i=marks.length-1;i>=0;i--){
    const {id,x,y,color,flag,kind,staffed,widthFlag}=marks[i];
    const selected=id===chart.selected;
    if(selected){
      ctx.strokeStyle='#fff3b6';ctx.lineWidth=2;
      ctx.strokeRect(x-widthFlag/2-1,y-widthFlag/3-1,widthFlag+2,widthFlag*2/3+2);
    }
    if(kind==='Camp'&&!staffed)ctx.globalAlpha=.5;
    const banner=realmFlag(flag,color);
    if(widthFlag>=22)paintRealmSite(ctx,x,y,widthFlag,kind,color,banner);
    else ctx.drawImage(banner,x-widthFlag/2,y-widthFlag/3,widthFlag,widthFlag*2/3);
    ctx.globalAlpha=1;
  }
  for(const {x,y,width,text,selected} of realmLabels(ctx,marks,w,h,k,sites.length,chart.selected)){
    ctx.fillStyle='#142323e6';ctx.fillRect(x-width/2,y-9,width,18);
    ctx.fillStyle=selected?'#ffe198':'#f6ecd0';ctx.fillText(text,x,y,124);
  }
  campaignMarkers(ctx,left,top,k,n);
  ctx.restore();
}

// Stay inside the original 3:2 marker so label placement and taps still agree.
function paintRealmSite(c,x,y,width,kind,color,banner){
  c.save();
  c.translate(x,y);
  c.scale(width/30,width/30);
  const ink='#241e1a',stone='#efd6a1',shade='#907458';
  function box(a,b,w,h,fill){
    c.fillStyle=fill;c.fillRect(a,b,w,h);
  }
  function roof(a,b,w,h,fill){
    c.beginPath();c.moveTo(a,b);c.lineTo(a+w/2,b-h);c.lineTo(a+w,b);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  box(-15,7,30,3,ink);
  box(-6,-10,2,18,ink);
  box(-5,-10,1,17,'#e2c582');
  box(-4,-10,19,13,ink);
  c.drawImage(banner,-3,-9,17,11);
  if(kind==='Camp'){
    roof(-15,8,17,14,ink);roof(-13,7,13,10,stone);roof(-9,8,5,7,ink);
  }else if(kind==='Town'||kind==='Hub'){
    const house=(a,b,w)=>{
      box(a,b,w,8-b,ink);box(a+1,b+1,w-2,7-b,stone);
      box(a+w/2-1,5,2,3,ink);
      roof(a-1,b,w+2,6,ink);roof(a,b,w,4,'#be6440');
    };
    if(kind==='Town'){house(-14,1,9);house(-6,3,8)}
    else{
      house(-14,0,13);
      for(const a of [-12,-7])box(a,3,4,5,shade);
      box(-10,3,1,5,ink);box(-5,3,1,5,ink);
    }
  }else{
    box(-14,-1,16,10,ink);box(-13,0,14,8,shade);
    for(const a of [-14,-4]){
      box(a,-4,6,12,ink);box(a+1,-3,4,10,stone);
      box(a+2,-2,2,3,ink);
      if(kind==='Capital'){
        roof(a-1,-4,8,6,ink);roof(a,-4,6,4,color);
      }else for(const dx of [0,4])box(a+dx,-6,2,3,ink);
    }
    box(-8,3,4,6,ink);
  }
  box(3,5,11,2,ink);box(4,5,9,2,color);
  c.restore();
}

function layoutRealmBanners(marks,base,selectedId){
  for(const mark of marks){
    mark.widthFlag=base;
    if(mark.id===selectedId)continue;
    for(const other of marks){
      if(mark===other)continue;
      // Flags have a 3:2 aspect ratio. Keep a small minimum for crowded areas.
      const gap=Math.max(Math.abs(mark.x-other.x),1.5*Math.abs(mark.y-other.y));
      const available=other.id===selectedId?2*gap-base-8:gap-2;
      mark.widthFlag=Math.min(mark.widthFlag,Math.max(10,available));
    }
  }
}

function realmLabels(ctx,marks,w,h,scale,count,selectedId){
  const placed=[];
  for(const mark of marks){
    const {id,kind,name,widthFlag}=mark,selected=id===selectedId;
    if(!selected&&scale<12&&count>25)continue;
    const text=['Camp','Town','Hub'].includes(kind)?kind+' '+id:name;
    const width=Math.min(124,ctx.measureText(text).width)+10;
    if(w<width+4)continue;
    const dx=(width+widthFlag)/2+5,dy=widthFlag/3+14;
    for(const [a,b] of [[0,dy],[0,-dy],[dx,0],[-dx,0]]){
      const x=Math.max(width/2+2,Math.min(w-width/2-2,mark.x+a)),y=mark.y+b;
      if(y<11||y>h-11)continue;
      if(placed.some(p=>Math.abs(p.x-x)<(p.width+width)/2+2&&Math.abs(p.y-y)<20))continue;
      if(marks.some(m=>Math.abs(m.x-x)<(width+m.widthFlag)/2+4&&
        Math.abs(m.y-y)<m.widthFlag/3+13))continue;
      placed.push({x,y,width,text,selected});
      break;
    }
  }
  return placed;
}
