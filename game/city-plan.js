// City planning rules (2026-12-21 revamp). Pure code. Where a building may stand, what the spot is worth, what a building does in words,
// harvests you tap to collect, and the posts your lord's family can hold. GUESS: all bonus sizes.
(function(root){
'use strict';
const TABS=[['work','Resources',['Farm','Lumbermill','Quarry','Mine','Warehouse']],['civic','People',['House','Well','Garden','Tavern','Academy']],['war','Defence',['Barracks','Workshop','Wall','Gate','Watchtower','Platform']]];
const COUNTRY=new Set(['Farm','Lumbermill','Quarry','Mine']),FIXED=new Set(['Hall']),DEFENCE=new Set(['Wall','Gate','Watchtower','Platform']);
const IC={food:'\u{1F33E}',wood:'\u{1FAB5}',stone:'\u{1FAA8}',iron:'\u26CF',gold:'\u{1FA99}'};
const row=(c,i)=>Math.floor(i/c.w),col=(c,i)=>i%c.w;
const mid=c=>c.w>>1,wide=c=>c.w>12,off=(c,i)=>Math.max(Math.abs(row(c,i)-mid(c)),Math.abs(col(c,i)-mid(c)));      // the keep stands at mid, mid; off: how far from it
const inTown=(c,i)=>off(c,i)<=3;
const inCountry=(c,i)=>{const r=row(c,i),q=col(c,i);if(wide(c))return off(c,i)>=6&&onLand(c,i);return r>11&&r<c.rows-1&&q>0&&q<c.w-1&&q!==6};     // column 6 is the road out of the south gate
// open land (your own towns): everything may stand anywhere on the 100 x 100 plots. A small town: walls in the square, buildings inside, farms to the south
const onLand=(c,i)=>{const r=row(c,i),q=col(c,i);return r>0&&q>0&&r<c.rows-1&&q<c.w-1};
const inWard=(c,i)=>{if(wide(c))return onLand(c,i);const r=row(c,i),q=col(c,i);return r>0&&r<12&&q>0&&q<12};
function around(c,i){const r=row(c,i),q=col(c,i),o=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)if((x||y)&&r+y>=0&&r+y<c.rows&&q+x>=0&&q+x<c.w)o.push(c.tiles[(r+y)*c.w+q+x]);return o}
// may this building stand here? moving: the tile it comes from counts as empty
function canPlace(c,i,name){const t=c.tiles[i];if(t&&DEFENCE.has(name))return inWard(c,i)&&t.terrain!=='water'&&(!t.building||DEFENCE.has(t.building)&&t.building!==name);if(!t||t.building||t.terrain!=='grass'||FIXED.has(name))return false;if(wide(c))return onLand(c,i);return inTown(c,i)||COUNTRY.has(name)&&inCountry(c,i)}
// what the neighbours give: {bonus, why}
function site(c,i,name){const n=around(c,i),has=b=>n.filter(t=>t.building===b&&!(t.remaining>0)).length,land=k=>n.filter(t=>!t.building&&t.terrain===k).length,out=inCountry(c,i);let bonus=0;const why=[];
  const add=(v,t)=>{if(v>0){bonus+=v;why.push(t)}};
  if(name==='Farm'){add(out?.25:0,'open fields');add(has('Well')?.15:0,'a well nearby')}
  if(name==='Lumbermill')add(Math.min(.5,.25*land('forest')),'forest beside it');
  if(name==='Quarry'||name==='Mine')add(Math.min(.5,.25*land('rock')),'rock beside it');
  if(name==='House'){add(has('Well')?.25:0,'a well nearby');add(has('Garden')?.25:0,'a garden nearby')}
  if(name==='Barracks')add(has('Tavern')?.15:0,'a tavern nearby');
  if(name==='Tavern'||name==='Academy')add(Math.min(.3,.1*has('House')),'houses nearby');
  return{bonus:Math.round(bonus*100)/100,why:why.join(' and ')}}
const each=c=>root.Economy&&root.Economy.built?root.Economy.built(c):c.tiles.map((t,i)=>i);
function refresh(c){each(c).forEach(i=>{const t=c.tiles[i];if(!t.building||FIXED.has(t.building)||DEFENCE.has(t.building))return;const b=site(c,i,t.building).bonus;if(b)t.bonus=b;else delete t.bonus})}
// the spots worth showing: on open land only the ground around the keep (reach), because nobody reads ten thousand marks
const area=(c,reach)=>{if(!wide(c))return c.tiles.map((t,i)=>i);const m=mid(c),o=[];for(let r=Math.max(1,m-reach);r<=Math.min(c.rows-2,m+reach);r++)for(let q=Math.max(1,m-reach);q<=Math.min(c.w-2,m+reach);q++)o.push(r*c.w+q);return o};
const spots=(c,name,reach=13)=>area(c,reach).filter(i=>canPlace(c,i,name)).map(i=>Object.assign({i},site(c,i,name)));
const best=(c,name)=>{const m=mid(c),far=i=>Math.abs(row(c,i)-m)+Math.abs(col(c,i)-m);for(const reach of wide(c)?[9,20,60]:[0]){const s=spots(c,name,reach).filter(s=>!wide(c)||free(c,col(c,s.i),row(c,s.i),name).ok).sort((a,b)=>b.bonus-a.bonus||far(a.i)-far(b.i));if(s.length)return s[0]}return null};
// ---- no squares: a building stands exactly where you put it. q, r are tile numbers with a fraction (whole numbers are the middle of a tile).
// The nearest free tile keeps the books; ox, oz say how far from its middle the building really stands. Too close to something: it slides to the nearest room.
const SIZE={Hall:1.05,Farm:.5,Wall:.27,Gate:.42,Watchtower:.42,Platform:.45},size=n=>SIZE[n]||.44,place=(c,i)=>{const t=c.tiles[i];return[col(c,i)+(t.ox||0),row(c,i)+(t.oz||0)]};
function tryAt(c,q,r,name,from){let i=-1,bd=9;const Q=Math.round(q),R=Math.round(r);for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const a=Q+x,b=R+y;if(a<1||b<1||a>c.w-2||b>c.rows-2)continue;const j=b*c.w+a,d=Math.max(Math.abs(q-a),Math.abs(r-b));if(d<=.8&&d<bd&&(j===from||canPlace(c,j,name))){bd=d;i=j}}
  if(i<0){const j=Math.max(0,Math.min(c.rows-1,R))*c.w+Math.max(0,Math.min(c.w-1,Q)),t=c.tiles[j];return{ok:false,why:t.building||(t.terrain!=='grass'?t.terrain:'taken'),i:j}}
  for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){const a=Q+x,b=R+y;if(a<0||b<0||a>=c.w||b>=c.rows)continue;const j=b*c.w+a,t=c.tiles[j];if(j===from)continue;if(t.building){const p=place(c,j);if(Math.hypot(p[0]-q,p[1]-r)<size(name)+(c.third&&t.building==='Hall'?1.5:size(t.building))-.02)return{ok:false,why:t.building,i}}else if(t.terrain!=='grass'&&Math.hypot(a-q,b-r)<.62)return{ok:false,why:t.terrain,i}}
  return{ok:true,i}}
function free(c,q,r,name,from){const first=tryAt(c,q,r,name,from),at=(o,x,y)=>Object.assign(o,{q:x,r:y,ox:x-col(c,o.i),oz:y-row(c,o.i)});if(first.ok)return at(first,q,r);for(let d=.12;d<1.05;d+=.12)for(let k=0;k<16;k++){const a=k*Math.PI/8,x=q+Math.cos(a)*d,y=r+Math.sin(a)*d,o=tryAt(c,x,y,name,from);if(o.ok)return at(o,x,y)}return at(first,q,r)}
// what it does, in words, at a tier
function effect(E,k,name,tier,bonus){const m=E.TIER_OUT[tier-1]*(1+(bonus||0)),B=E.BUILDINGS[name]||{};
  if(B.makes)return Object.keys(B.makes).map(r=>'+'+Math.round(B.makes[r]*E.PACE*m)+' '+IC[r]).join(' ')+' an hour';
  if(B.housing)return'Homes for '+Math.round(B.housing*tier*(1+(bonus||0)))+' people';
  if(B.store)return'Stores '+Math.round(B.store*E.TIER_OUT[tier-1]/1000)+'k more';
  if(B.morale)return'+'+(B.morale*tier*100).toFixed(1).replace('.0','')+'% mood';
  return{Workshop:'Builds at '+Math.round(100+25*(tier-1))+'% speed, '+tier*2+' engines in line',Barracks:'Trains '+Math.round((1+.25*(tier-1))*(1+(bonus||0))*100)+'% speed, queue '+tier*20,Academy:(tier>=5?3:tier>=3?2:1)+' research at a time',Tavern:'Commanders to hire',Hall:'Lets other buildings reach tier '+tier+', '+(tier>=4?4:tier>=2?3:2)+' builders',Watchtower:'A high post for archers',Wall:'Stops attackers, carries archers',Gate:'The way in and out',Platform:'Bolt or stone thrower, up to 6 fight'}[name]||''}
// ---- the family: other lords of your clan hold posts in the keep. Who fits is read from their personality in the lore.
const POSTS={steward:{label:'Steward',does:'faster building',trait:'L',word:'loyalty'},treasurer:{label:'Treasurer',does:'more tax',trait:'G',word:'love of gold'},marshal:{label:'Marshal',does:'faster training',trait:'B',word:'boldness'},reeve:{label:'Reeve',does:'bigger harvests',trait:'H',word:'honour'}};
const fit=(post,person)=>Math.round((.05+.05*((person.personality||{})[POSTS[post].trait]||1))*100)/100;
// the tiles between two spots in one row or column, for drawing a wall with two taps
function line(c,a,b){const ra=row(c,a),rb=row(c,b),qa=col(c,a),qb=col(c,b),o=[];if(ra===rb)for(let q=Math.min(qa,qb);q<=Math.max(qa,qb);q++)o.push(ra*c.w+q);else if(qa===qb)for(let r=Math.min(ra,rb);r<=Math.max(ra,rb);r++)o.push(r*c.w+qa);else o.push(b);return o}
// what an attacker would find: open sides, gates, towers, platforms
function report(c){const b=n=>c.tiles.filter(t=>t.building===n&&!(t.remaining>0)).length,m=mid(c),at=(r,q)=>{const t=c.tiles[r*c.w+q];return !!t&&q>=0&&q<c.w&&DEFENCE.has(t.building)},far=wide(c)?m-1:5,open=[];for(const[n,y,x]of[['north',-1,0],['east',0,1],['south',1,0],['west',0,-1]]){let g=0;for(let k=-4;k<=4;k++){let hit=false;for(let d=2;d<=far&&!hit;d++)hit=at(m+y*d+(y?0:k),m+x*d+(x?0:k));if(!hit)g++}if(g)open.push(n)}return{walls:b('Wall'),gates:b('Gate'),towers:b('Watchtower'),platforms:b('Platform'),open}}
function setPost(k,post,person){k.posts=k.posts||{};if(!POSTS[post])return false;for(const p in k.posts)if(person&&k.posts[p].id===person.id)delete k.posts[p];if(person)k.posts[post]={id:person.id,name:person.name,v:fit(post,person)};else delete k.posts[post];return true}
const API={free,place,size,mid,wide,onLand,TABS,COUNTRY,FIXED,DEFENCE,inWard,line,report,IC,POSTS,inTown,inCountry,canPlace,site,refresh,spots,best,effect,fit,setPost};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.CityPlan=API;
})(typeof globalThis!=='undefined'?globalThis:this);
