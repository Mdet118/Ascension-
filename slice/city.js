// City tiles for places, in the same shape as the main game's city (a 12 x 24 tile grid with named buildings),
// and the adapter that turns a city into a battle field: its real walls, gate, towers and buildings become the obstacles.
// Pure code, no screen. The main game's starting city is the template, so a place looks and fights like a city you would build.
(function(root){
'use strict';
const WIDTH=12,ROWS=24;
// '#' wall, 'G' gate, 'T' watchtower, 'h' house, 'w' well, 'g' garden, 'H' hall, 'W' warehouse, 'f' farm, 'B' barracks, 't' forest, 'r' rock, '.' grass
const START=['............','..r..t.t....','..T###G###T.','..#h....h.#.','.r#.......#.','..#..w.g..#.','..#...H...#.','..#..W.g..#.','.r#f....B.#.','..#.......#.','..T###G###T.','...t.t.t.t..','..rrt.......','............','.t.t........','............','...r....t...','............','..t.....rtt.','............','..tt........','............','..tr....t...','............'];
const NAMES={'#':'Wall',G:'Gate',T:'Watchtower',h:'House',w:'Well',g:'Garden',H:'Hall',W:'Warehouse',f:'Farm',B:'Barracks'};
const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=(h^(h>>13))*1274126177|0;return((h^(h>>16))&1023)/1023};
function fromRows(rows){const tiles=[];for(let r=0;r<ROWS;r++)for(let c=0;c<WIDTH;c++){const ch=rows[r][c],t={terrain:ch==='t'?'forest':ch==='r'?'rock':'grass'};if(NAMES[ch])t.building=NAMES[ch];tiles.push(t)}return tiles}
// A place's city by kind: a village has a wooden wall and a few houses; towns, cities and the castle are stone and fuller.
function create(kind,seed=1){const rows=START.map(r=>r.split(''));const set=(r,c,ch)=>{if(rows[r][c]==='.')rows[r][c]=ch};
  if(kind==='village'){rows[7][5]='.';rows[8][8]='.';rows[5][7]='g';set(8,4,'h');set(8,5,'h')}
  if(kind==='town'||kind==='hub'){set(4,3,'h');set(4,8,'h');set(8,4,'h');set(9,3,'h')}
  if(kind==='city'||kind==='castle'){set(4,3,'h');set(4,4,'h');set(4,8,'h');set(8,4,'h');set(8,5,'h');set(9,3,'h');set(9,8,'h');rows[7][6]='B'}
  for(let r=0;r<ROWS;r++)for(let c=0;c<WIDTH;c++)if(rows[r][c]==='.'&&(r>10||r<2||c<2||c>10)){const h=hash(r*7+seed,c*13);if(h>.93)rows[r][c]='t';else if(h<.03)rows[r][c]='r'}
  return{kind,w:WIDTH,rows:ROWS,wood:kind==='village',tiles:fromRows(rows.map(r=>r.join('')))}}
// The battle field is 40 x 24. The city is turned so its south gate faces the attackers coming from the west.
function toLayout(city,W=40,H=24,opts){const up=!!(opts&&opts.upright);if(W===40&&H===24){const f=fieldSize(city,opts);W=f.w;H=f.h}
  // landscape: the city is turned so its south gate faces attackers from the west; upright: drawn as in the main game, north at the top
  const cx=up?W/city.w:W/city.rows,cy=up?H/city.rows:H/city.w,blocks=[],at=(r,c)=>city.tiles[r*city.w+c];
  const rect=up?(r,c)=>({x:c*cx,y:r*cy,w:cx,h:cy}):(r,c)=>({x:(city.rows-1-r)*cx,y:c*cy,w:cx,h:cy});
  const add=(t,r,c,o)=>{const q=rect(r,c),tl=city.tiles[r*city.w+c];blocks.push(Object.assign({t,x:q.x,y:q.y,w:q.w,h:q.h,ti:r*city.w+c,lvl:(tl&&tl.level)||1},o||{}))};
  // walls: join runs of wall tiles into one long, thin wall (thinner than a tile), whatever way the city is drawn
  const done=new Set(),isWall=(r,c)=>r>=0&&c>=0&&r<city.rows&&c<city.w&&at(r,c).building==='Wall'&&!(at(r,c).remaining>0),wt=city.wood?'palisade':'wall',TH=1.1;
  const wallFrom=(r0,c0,r1,c1)=>{const A=rect(r0,c0),B=rect(r1,c1),x0=Math.min(A.x,B.x),y0=Math.min(A.y,B.y),x1=Math.max(A.x+A.w,B.x+B.w),y1=Math.max(A.y+A.h,B.y+B.h),bw=x1-x0,bh=y1-y0;
    if(bw>=bh)blocks.push({t:wt,x:x0,y:y0+(bh-Math.min(bh,TH))/2,w:bw,h:Math.min(bh,TH)});else blocks.push({t:wt,x:x0+(bw-Math.min(bw,TH))/2,y:y0,w:Math.min(bw,TH),h:bh})};
  for(let r=0;r<city.rows;r++)for(let c=0;c<city.w;c++){if(!isWall(r,c)||done.has(r*1000+c))continue;
    let c2=c;while(isWall(r,c2+1)&&!done.has(r*1000+c2+1))c2++;let r2=r;while(isWall(r2+1,c)&&!done.has((r2+1)*1000+c))r2++;
    if(c2>c){for(let k=c;k<=c2;k++)done.add(r*1000+k);wallFrom(r,c,r,c2)}else if(r2>r){for(let k=r;k<=r2;k++)done.add(k*1000+c);wallFrom(r,c,r2,c)}else{done.add(r*1000+c);const q=rect(r,c);blocks.push({t:wt,x:q.x+(q.w-TH)/2,y:q.y+(q.h-TH)/2,w:TH,h:TH})}}
  for(let r=0;r<city.rows;r++)for(let c=0;c<city.w;c++){const t=at(r,c),b=t.building;if(t.remaining>0&&b&&b!=='Wall'){add('site',r,c,{open:true,name:b,left:t.remaining,tgt:t.pending||1});continue}
    if(b==='Watchtower')add('tower',r,c);else if(b==='Platform')add('platform',r,c,{weapon:t.weapon||'bolt'});else if(b==='Gate')add('gate',r,c,{open:true,wear:t.gateWear||0});
    else if(b==='House')add('house',r,c,{x:rect(r,c).x+.1,y:rect(r,c).y+.2,w:cx-.2,h:cy-.4});
    else if(b==='Hall')add('keep',r,c,{x:rect(r,c).x-.6,y:rect(r,c).y-.5,w:cx+1.2,h:cy+1});
    else if(b==='Barracks')add('barracks',r,c);else if(b==='Warehouse')add('warehouse',r,c);
    else if(b==='Well')add('well',r,c,{open:true});else if(b==='Garden')add('garden',r,c,{open:true});else if(b==='Farm')add('farm',r,c,{open:true});
    else if(b&&b!=='Wall')add('work',r,c,{name:b});else if(!b&&t.terrain==='rock')add('rock',r,c);else if(!b&&t.terrain==='forest')add('tree',r,c,{open:true})}
  return blocks}
// which tile is at a field position, for taps (the inverse of the layout above)
function tileAt(city,x,y,W=40,H=24,opts){const up=!!(opts&&opts.upright);if(W===40&&H===24){const f=fieldSize(city,opts);W=f.w;H=f.h}
  let r,c;if(up){c=Math.floor(x/(W/city.w));r=Math.floor(y/(H/city.rows))}else{r=city.rows-1-Math.floor(x/(W/city.rows));c=Math.floor(y/(H/city.w))}
  return r>=0&&c>=0&&r<city.rows&&c<city.w?r*city.w+c:-1}
function fieldSize(city,opts){const long=city.rows*40/24;return opts&&opts.upright?{w:city.w*2,h:long}:{w:long,h:city.w*2}}
// field position of a tile's centre (the inverse of tileAt), for drawing roads and decorations
function tileCenter(city,i,opts){const up=!!(opts&&opts.upright),r=Math.floor(i/city.w),c=i%city.w;
  return up?{x:(c+.5)*2,y:(r+.5)*40/24}:{x:(city.rows-1-r+.5)*40/24,y:(c+.5)*2}}
// Roads, like the main game's local roads: a main street from every gate to the hall (and out of the gate into the country),
// then a lane from each building to the nearest road. Cheapest paths over open ground (forest is slower, rock and buildings
// are in the way). Pure and deterministic: the same city always gets the same roads.
function roads(city){const W=city.w,R=city.rows,N=W*R,T=city.tiles,hall=T.findIndex(t=>t.building==='Hall');if(hall<0)return{paths:[],cells:new Set()};
  const blocked=i=>{const t=T[i];return !!t.building&&t.building!=='Gate'},cost=i=>T[i].terrain==='forest'?3:T[i].terrain==='rock'?6:1;
  const nb=i=>{const r=Math.floor(i/W),c=i%W,o=[];if(r>0)o.push(i-W);if(r<R-1)o.push(i+W);if(c>0)o.push(i-1);if(c<W-1)o.push(i+1);return o};
  const d=new Float64Array(N).fill(Infinity),prev=new Int32Array(N).fill(-1);let touched=[];
  function path(from,isGoal,canEnter,far=Infinity){for(const i of touched){d[i]=Infinity;prev[i]=-1}touched=[from];const open=[[0,from]],less=(a,b)=>a[0]<b[0]||a[0]===b[0]&&a[1]<b[1];d[from]=0;
    const pop=()=>{const top=open[0],x=open.pop();if(open.length){let k=0;for(;;){let c=2*k+1;if(c>=open.length)break;if(c+1<open.length&&less(open[c+1],open[c]))c++;if(!less(open[c],x))break;open[k]=open[c];k=c}open[k]=x}return top},push=x=>{let k=open.push(x)-1;while(k){const p=(k-1)>>1;if(!less(x,open[p]))break;open[k]=open[p];k=p}open[k]=x};
    while(open.length){const[dc,i]=pop();if(dc>d[i])continue;if(dc>far)return null;
      if(i!==from&&isGoal(i)){const out=[];for(let k=i;k!==-1;k=prev[k])out.push(k);return out.reverse()}
      for(const j of nb(i)){if(!canEnter(j))continue;const nd=dc+cost(j)+(Math.floor(j/W)!==Math.floor(i/W)?.01:0);if(nd<d[j]){if(d[j]===Infinity)touched.push(j);d[j]=nd;prev[j]=i;push([nd,j])}}}
    return null}
  const cells=new Set(),paths=[];const gates=T.map((t,i)=>t.building==='Gate'?i:-1).filter(i=>i>=0);
  for(const g of gates){const p=path(g,i=>i===hall,j=>j===hall||!blocked(j));if(p){paths.push({main:true,tiles:p});p.forEach(i=>i!==hall&&cells.add(i))}
    // out of the gate, away from the hall, to the edge of the map (the road into the country)
    const gr=Math.floor(g/W),gq=g%W,vr=gr-Math.floor(hall/W),vq=gq-hall%W,side=Math.abs(vq)>Math.abs(vr),dir=(side?vq:vr)>=0?1:-1,out=[g];for(let k=1;k<=(W>12?14:R);k++){const r=side?gr:gr+dir*k,q=side?gq+dir*k:gq;if(r<0||q<0||r>=R||q>=W)break;const i=r*W+q;if(blocked(i)||cells.has(i))break;out.push(i);cells.add(i)}if(out.length>1)paths.push({main:true,tiles:out})}
  const skip=new Set(W>12?['Wall','Gate','Watchtower','Hall','Platform']:['Wall','Gate','Watchtower','Hall']);
  for(let i=0;i<N;i++){const t=T[i];if(!t.building||skip.has(t.building)||cells.has(i))continue;
    if(nb(i).some(j=>cells.has(j)||j===hall)){const j=nb(i).find(j=>cells.has(j))??hall;paths.push({main:false,tiles:[i,j]});continue}
    const p=path(i,j=>cells.has(j)||nb(j).includes(hall),j=>!blocked(j),W>12?34:Infinity);if(p){paths.push({main:false,tiles:p});p.slice(1).forEach(k=>cells.add(k))}}
  return{paths,cells}}
// ---- your own towns stand on open land: 100 x 100 plots you can build on, the old 12 x 24 town in the middle of it (the keep at 51,51).
// Everything reads the middle as mid(c): 6 in a small town, 51 on open land.
const LAND=102,mid=c=>c.w>>1;
const soft=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),f=x-a,g=y-b,s=f*f*(3-2*f),t=g*g*(3-2*g);return(hash(a,b)*(1-s)+hash(a+1,b)*s)*(1-t)+(hash(a,b+1)*(1-s)+hash(a+1,b+1)*s)*t};
function wide(c,seed=1){if(c.w!==WIDTH)return c;const o=(LAND>>1)-6,old=c.tiles,tiles=[],sd=seed%997;for(let r=0;r<LAND;r++)for(let q=0;q<LAND;q++){const y=r-o,x=q-o;if(x>=0&&y>=0&&x<WIDTH&&y<ROWS){tiles.push(old[y*WIDTH+x]);continue}
    const far=Math.max(Math.abs(r-51),Math.abs(q-51)),lane=q===51||r===51,f=soft(q*.17+sd,r*.17),s=soft(q*.23+40,r*.23+sd+9);tiles.push({terrain:lane?'grass':f>.7&&hash(q+sd,r)<.62?'forest':s>.8&&hash(q,r+sd)<.5?'rock':far>6&&hash(q*3+sd,r*5)>.985?'forest':'grass'})}
  c.w=LAND;c.rows=LAND;c.tiles=tiles;return c}
// the old square around the keep, for battles: same tile objects, and at[k] says which tile of the town each one is.
// squeeze: walls that stand farther out are drawn in to the old square, so a battle on the small field still has them
function core(c,squeeze){if(c.w===WIDTH)return c;const m=mid(c),o=m-6,tiles=[],at=[],D=t=>t&&['Wall','Gate','Watchtower','Platform'].includes(t.building);for(let r=0;r<ROWS;r++)for(let q=0;q<WIDTH;q++){const i=(r+o)*c.w+q+o;tiles.push(c.tiles[i]);at.push(i)}
  if(squeeze){let far=0;c.tiles.forEach((t,i)=>{if(D(t))far=Math.max(far,Math.abs(Math.floor(i/c.w)-m),Math.abs(i%c.w-m))});if(far>5){for(let k=0;k<tiles.length;k++)if(D(tiles[k]))tiles[k]={terrain:tiles[k].terrain};const rank={Wall:1,Platform:2,Watchtower:3,Gate:4};
      c.tiles.forEach((t,i)=>{if(!D(t))return;const y=Math.floor(i/c.w)-m,x=i%c.w-m,l=Math.max(Math.abs(x),Math.abs(y));if(l<2)return;const k=(6+Math.round(y/l*4))*WIDTH+6+Math.round(x/l*4),was=tiles[k];if(was.building&&(!D(was)||rank[was.building]>=rank[t.building]))return;tiles[k]=t;at[k]=i})}}
  return Object.assign({},c,{w:WIDTH,rows:ROWS,tiles,at})}
// the layout of that square with every block still naming the tile of the real town
function field(c,opts){const k=core(c,true),L=toLayout(k,40,24,opts);if(k.at)for(const b of L)if(b.ti!=null)b.ti=k.at[b.ti];return L}
// ---- saves: open land is mostly grass, so runs of the same ground become a few letters and only tiles with something on them are written out
const CODE={grass:'g',forest:'f',rock:'r',water:'w'},BACK={g:'grass',f:'forest',r:'rock',w:'water'};
function pack(c){if(c.w===WIDTH)return c;let s='',last='',n=0;const b={},end=()=>{if(n)s+=last+(n>1?n:'')};c.tiles.forEach((t,i)=>{const k=CODE[t.terrain]||'g';if(k===last)n++;else{end();last=k;n=1}for(const x in t)if(x!=='terrain'){b[i]=t;break}});end();const o=Object.assign({},c,{land:s,built:b});delete o.tiles;return o}
function unpack(c){if(!c||c.tiles||typeof c.land!=='string')return c;const tiles=[];for(const m of c.land.matchAll(/([gfrw])(\d*)/g))for(let k=+(m[2]||1);k>0&&tiles.length<c.w*c.rows;k--)tiles.push({terrain:BACK[m[1]]});for(const i in c.built)if(tiles[i])tiles[i]=c.built[i];c.tiles=tiles;delete c.land;delete c.built;return c}
const City={LAND,mid,wide,core,field,pack,unpack,WIDTH,ROWS,START,create,toLayout,tileAt,fieldSize,tileCenter,roads};
if(typeof module!=='undefined'&&module.exports)module.exports=City;else root.City=City;
})(typeof globalThis!=='undefined'?globalThis:this);
