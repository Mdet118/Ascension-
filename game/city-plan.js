// City planning rules (2026-12-21 revamp). Pure code. Where a building may stand, what the spot is worth, what a building does in words,
// harvests you tap to collect, and the posts your lord's family can hold. GUESS: all bonus sizes.
(function(root){
'use strict';
const TABS=[['work','Resources',['Farm','Lumbermill','Quarry','Mine','Warehouse']],['civic','People',['House','Well','Garden','Tavern','Academy']],['war','Defence',['Barracks','Wall','Gate','Watchtower','Platform']]];
const COUNTRY=new Set(['Farm','Lumbermill','Quarry','Mine']),FIXED=new Set(['Hall']),DEFENCE=new Set(['Wall','Gate','Watchtower','Platform']);
const IC={food:'\u{1F33E}',wood:'\u{1FAB5}',stone:'\u{1FAA8}',iron:'\u26CF',gold:'\u{1FA99}'};
const row=(c,i)=>Math.floor(i/c.w),col=(c,i)=>i%c.w;
const inTown=(c,i)=>{const r=row(c,i),q=col(c,i);return r>2&&r<10&&q>2&&q<10};
const inCountry=(c,i)=>{const r=row(c,i),q=col(c,i);return r>11&&r<c.rows-1&&q>0&&q<c.w-1&&q!==6};     // column 6 is the road out of the south gate
// walls and towers may stand anywhere in the town square, on its edge line too
const inWard=(c,i)=>{const r=row(c,i),q=col(c,i);return r>0&&r<12&&q>0&&q<12};     // one ring more than the old square, so two walls fit
function around(c,i){const r=row(c,i),q=col(c,i),o=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)if((x||y)&&r+y>=0&&r+y<c.rows&&q+x>=0&&q+x<c.w)o.push(c.tiles[(r+y)*c.w+q+x]);return o}
// may this building stand here? moving: the tile it comes from counts as empty
function canPlace(c,i,name){const t=c.tiles[i];if(t&&DEFENCE.has(name))return inWard(c,i)&&t.terrain!=='water'&&(!t.building||DEFENCE.has(t.building)&&t.building!==name);if(!t||t.building||t.terrain!=='grass'||FIXED.has(name))return false;return inTown(c,i)||COUNTRY.has(name)&&inCountry(c,i)}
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
function refresh(c){c.tiles.forEach((t,i)=>{if(!t.building||FIXED.has(t.building)||DEFENCE.has(t.building))return;const b=site(c,i,t.building).bonus;if(b)t.bonus=b;else delete t.bonus})}
const spots=(c,name)=>c.tiles.map((t,i)=>i).filter(i=>canPlace(c,i,name)).map(i=>Object.assign({i},site(c,i,name)));
const best=(c,name)=>spots(c,name).sort((a,b)=>b.bonus-a.bonus||Math.abs(row(c,a.i)-6)+Math.abs(col(c,a.i)-6)-Math.abs(row(c,b.i)-6)-Math.abs(col(c,b.i)-6))[0]||null;
// what it does, in words, at a tier
function effect(E,k,name,tier,bonus){const m=E.TIER_OUT[tier-1]*(1+(bonus||0)),B=E.BUILDINGS[name]||{};
  if(B.makes)return Object.keys(B.makes).map(r=>'+'+Math.round(B.makes[r]*E.PACE*m)+' '+IC[r]).join(' ')+' an hour';
  if(B.housing)return'Homes for '+Math.round(B.housing*tier*(1+(bonus||0)))+' people';
  if(B.store)return'Stores '+Math.round(B.store*E.TIER_OUT[tier-1]/1000)+'k more';
  if(B.morale)return'+'+(B.morale*tier*100).toFixed(1).replace('.0','')+'% happiness';
  return{Barracks:'Trains '+Math.round((1+.25*(tier-1))*(1+(bonus||0))*100)+'% speed, queue '+tier*20,Academy:(tier>=5?3:tier>=3?2:1)+' research at a time',Tavern:'Commanders to hire',Hall:'Lets other buildings reach tier '+tier+', '+(tier>=4?4:tier>=2?3:2)+' builders',Watchtower:'A high post for archers',Wall:'Stops attackers, carries archers',Gate:'The way in and out',Platform:'Bolt or stone thrower, up to 4 fight'}[name]||''}
// ---- the family: other lords of your clan hold posts in the keep. Who fits is read from their personality in the lore.
const POSTS={steward:{label:'Steward',does:'faster building',trait:'L',word:'loyalty'},treasurer:{label:'Treasurer',does:'more tax',trait:'G',word:'love of gold'},marshal:{label:'Marshal',does:'faster training',trait:'B',word:'boldness'},reeve:{label:'Reeve',does:'bigger harvests',trait:'H',word:'honour'}};
const fit=(post,person)=>Math.round((.05+.05*((person.personality||{})[POSTS[post].trait]||1))*100)/100;
// the tiles between two spots in one row or column, for drawing a wall with two taps
function line(c,a,b){const ra=row(c,a),rb=row(c,b),qa=col(c,a),qb=col(c,b),o=[];if(ra===rb)for(let q=Math.min(qa,qb);q<=Math.max(qa,qb);q++)o.push(ra*c.w+q);else if(qa===qb)for(let r=Math.min(ra,rb);r<=Math.max(ra,rb);r++)o.push(r*c.w+qa);else o.push(b);return o}
// what an attacker would find: open sides, gates, towers, platforms
function report(c){const b=n=>c.tiles.filter(t=>t.building===n&&!(t.remaining>0)).length,at=(r,q)=>DEFENCE.has(c.tiles[r*c.w+q].building),open=[];for(const[n,f]of[['north',k=>at(2,k)],['east',k=>at(k,10)],['south',k=>at(10,k)],['west',k=>at(k,2)]]){let g=0;for(let k=2;k<=10;k++)if(!f(k))g++;if(g)open.push(n)}return{walls:b('Wall'),gates:b('Gate'),towers:b('Watchtower'),platforms:b('Platform'),open}}
function setPost(k,post,person){k.posts=k.posts||{};if(!POSTS[post])return false;for(const p in k.posts)if(person&&k.posts[p].id===person.id)delete k.posts[p];if(person)k.posts[post]={id:person.id,name:person.name,v:fit(post,person)};else delete k.posts[post];return true}
const API={TABS,COUNTRY,FIXED,DEFENCE,inWard,line,report,IC,POSTS,inTown,inCountry,canPlace,site,refresh,spots,best,effect,fit,setPost};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.CityPlan=API;
})(typeof globalThis!=='undefined'?globalThis:this);
