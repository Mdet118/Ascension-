// Landmarks: extra places and resource sites (iron deposits, harbors): placement from the seed, claiming, income, raiding.
const T=require('../slice/terrain.js'),L=require('../game/landmarks.js'),Places=require('../slice/places.js');let n=0;
const ok=(c,m)=>{if(!c)throw new Error('FAIL '+m);n++};
const w=T.generate(7,128),castle={x:45,y:71},taken=[castle,{x:76,y:61},{x:25,y:41},{x:97,y:38},{x:74,y:90},{x:54,y:102},{x:110,y:20},{x:20,y:110}];
const a=L.generate(w,T,castle,taken),b=L.generate(w,T,castle,taken);
ok(JSON.stringify(a)===JSON.stringify(b),'same world, same landmarks');
const iron=a.nodes.filter(x=>x.kind==='iron'),harb=a.nodes.filter(x=>x.kind==='harbor');
ok(iron.length>=4&&iron.length<=L.IRON_COUNT,'iron deposits placed ('+iron.length+')');ok(harb.length>=2&&harb.length<=L.HARBOR_COUNT,'harbors placed ('+harb.length+')');
ok(a.places.length>=7,'extra places placed ('+a.places.length+')');
const ids=[...a.nodes,...a.places].map(x=>x.id);ok(new Set(ids).size===ids.length,'ids unique');
ok(JSON.stringify(L.generate(T.generate(11,128),T,castle,taken))!==JSON.stringify(a),'another world differs');
const all=[...a.nodes,...a.places];
for(const o of all){ok(T.cellSpeed(w,o.x,o.y)>0,o.id+' walkable');ok(!!T.findPath(w,castle,{x:o.x,y:o.y}),o.id+' reachable');
  ok(!taken.some(p=>Math.hypot(p.x-o.x,p.y-o.y)<11),o.id+' keeps from taken');ok(Places.KINDS[o.kind]||o.kind==='iron'||o.kind==='harbor',o.id+' kind known')}
for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)ok(Math.hypot(all[i].x-all[j].x,all[i].y-all[j].y)>=10,'no overlap '+all[i].id+' '+all[j].id);
for(const h of harb){let oc=false;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(T.NAMES[w.biome[(h.y+j)*128+h.x+i]]==='ocean')oc=true;ok(oc,h.id+' is at the sea')}
for(const x of iron)ok(['mountain','hills','badlands'].includes(T.NAMES[w.biome[x.y*128+x.x]]),x.id+' in rock country');
for(const c of a.places.filter(p=>p.kind==='camp'))ok(a.places.concat(taken).every(p=>p===c||Math.hypot(p.x-c.x,p.y-c.y)>=11),'camp apart');
// income scales with tier; nothing for neutral
const nd={kind:'iron',tier:3,owner:'you'};ok(L.pays(nd).iron===60,'iron pays 20 x tier');ok(L.rates([nd,{kind:'harbor',tier:1,owner:'you'},{kind:'iron',tier:1,owner:'x'}],'you').gold===12&&L.rates([nd],'you').iron===60,'rates add up for the owner only');
// claiming and raiding
const site={id:'s',kind:'iron',x:10,y:10,tier:1,owner:'neutral',claimT:0},arm=(o,x,y,moving)=>({owner:o,x,y,count:10,path:moving?[1]:null,prog:moving?{done:false}:null});
ok(L.tick([site],[arm('you',30,30)],1).length===0&&site.owner==='neutral','far army claims nothing');
ok(L.tick([site],[arm('you',10.5,10,true)],1).length===0,'a marching army does not claim');
let ch=L.tick([site],[arm('you',10.5,10)],1);ok(ch.length===1&&site.owner==='you','a stopped army claims a neutral site');
ok(L.tick([site],[arm('foe',10,10.5)],5).length===0&&site.owner==='you'&&site.claimT===5,'a raid takes time');
ok(L.tick([site],[arm('foe',10,10.5),arm('you',10,9.5)],30).length===0&&site.owner==='you','both sides there: nobody takes it');
ok(L.tick([site],[],3)&&site.claimT<=5,'raid progress decays when the raider leaves');
site.claimT=0;ch=[];for(let t=0;t<30&&!ch.length;t++)ch=L.tick([site],[arm('foe',10,10.5)],1);ok(ch.length===1&&site.owner==='foe'&&ch[0].from==='you','the raider takes it after the raid time');
ch=L.tick([site],[arm('you',10,10.5)],1);ok(ch.length===0&&site.claimT===1,'taking it back also takes time');
console.log('game-landmarks: '+n+' checks passed (iron '+iron.length+', harbors '+harb.length+', extra places '+a.places.length+')');
