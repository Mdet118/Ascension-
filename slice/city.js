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
function toLayout(city,W=40,H=24){const cx=W/city.rows,cy=H/city.w,blocks=[],at=(r,c)=>city.tiles[r*city.w+c],rect=(r,c)=>({x:(city.rows-1-r)*cx,y:c*cy,w:cx,h:cy});
  const add=(t,r,c,o)=>{const q=rect(r,c),tl=city.tiles[r*city.w+c];blocks.push(Object.assign({t,x:q.x,y:q.y,w:q.w,h:q.h,ti:r*city.w+c,lvl:(tl&&tl.level)||1},o||{}))};
  // walls: join runs of wall tiles into long thin walls (they are thinner than a tile)
  const done=new Set(),isWall=(r,c)=>r>=0&&c>=0&&r<city.rows&&c<city.w&&at(r,c).building==='Wall'&&!at(r,c).remaining;
  for(let r=0;r<city.rows;r++)for(let c=0;c<city.w;c++){if(!isWall(r,c)||done.has(r*100+c))continue;
    let c2=c;while(isWall(r,c2+1)&&!done.has(r*100+c2+1))c2++;let r2=r;while(isWall(r2+1,c)&&!done.has((r2+1)*100+c))r2++;
    if(c2>c){for(let k=c;k<=c2;k++)done.add(r*100+k);const q0=rect(r,c),th=Math.min(cx,1.1);blocks.push({t:city.wood?'palisade':'wall',x:q0.x+(cx-th)/2,y:q0.y,w:th,h:(c2-c+1)*cy})}      // runs along a row: a vertical wall on the field
    else if(r2>r){for(let k=r;k<=r2;k++)done.add(k*100+c);const q0=rect(r2,c),th=Math.min(cy,1.1);blocks.push({t:city.wood?'palisade':'wall',x:q0.x,y:q0.y+(cy-th)/2,w:(r2-r+1)*cx,h:th})}  // runs along a column: a horizontal wall
    else{done.add(r*100+c);const q0=rect(r,c);blocks.push({t:city.wood?'palisade':'wall',x:q0.x+(cx-1.1)/2,y:q0.y+(cy-1.1)/2,w:1.1,h:1.1})}}
  for(let r=0;r<city.rows;r++)for(let c=0;c<city.w;c++){const t=at(r,c),b=t.building;if(t.remaining>0&&b&&b!=='Wall'){add('site',r,c,{open:true,name:b,left:t.remaining});continue}
    if(b==='Watchtower')add('tower',r,c);else if(b==='Gate')add('gate',r,c,{open:true});
    else if(b==='House')add('house',r,c,{x:rect(r,c).x+.1,y:rect(r,c).y+.2,w:cx-.2,h:cy-.4});
    else if(b==='Hall')add('keep',r,c,{x:rect(r,c).x-.6,y:rect(r,c).y-.5,w:cx+1.2,h:cy+1});
    else if(b==='Barracks')add('barracks',r,c);else if(b==='Warehouse')add('warehouse',r,c);
    else if(b==='Well')add('well',r,c,{open:true});else if(b==='Garden')add('garden',r,c,{open:true});else if(b==='Farm')add('farm',r,c,{open:true});
    else if(b&&b!=='Wall')add('work',r,c,{name:b});else if(!b&&t.terrain==='rock')add('rock',r,c);else if(!b&&t.terrain==='forest')add('tree',r,c,{open:true})}
  return blocks}
const City={WIDTH,ROWS,START,create,toLayout};
if(typeof module!=='undefined'&&module.exports)module.exports=City;else root.City=City;
})(typeof globalThis!=='undefined'?globalThis:this);
