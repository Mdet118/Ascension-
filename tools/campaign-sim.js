// A sensible player in the rules alone: how fast does a town grow, and when do the stores run over? node tools/campaign-sim.js [hours]
const E=require('../game/economy'),Sim=require('../sim-core.js'),City=require('../slice/city.js');
const Court=require('../game/court');
const WANT={Farm:6,Lumbermill:5,Quarry:5,Mine:5,House:10,Warehouse:3,Barracks:2,Academy:1,Tavern:1,Well:4,Garden:4,Workshop:1},MAKE=['Farm','Lumbermill','Quarry','Mine'];
function run(hours=20,o={}){const k=E.newKingdom(),c=City.create('castle',7);c.id='home';k.cities.push(c);for(const t of c.tiles)if(t.building)t.level=1;const cmd=Sim.createCommands(()=>k);E.install(cmd);const d=q=>cmd.dispatch({city:'home',...q}).ok,rows=[],want={...WANT};for(const m of MAKE)want[m]=Math.round(want[m]*(o.more||1));const first={},full=[];let fullT=0;
  for(let t=0;t<hours*3600;t+=10){E.tick(k,10);if(t%(o.collect||600)===0)c.tiles.forEach((b,i)=>{if(b.building&&b.basket>=60)d({type:'collect',tile:i})});
    const B=c.tiles.map((b,i)=>({b,i})).filter(x=>x.b.building&&E.BUILDINGS[x.b.building]),n=x=>B.filter(y=>y.b.building===x).length;
    const miss=Object.keys(want).filter(x=>n(x)<want[x]).sort((a,b)=>n(a)/want[a]-n(b)/want[b]);for(const m of miss){const i=c.tiles.findIndex(b=>!b.building&&b.terrain==='grass');if(i<0||d({type:'build',name:m,tile:i}))break}
    const hall=B.find(x=>x.b.building==='Hall');if(hall)d({type:'upgrade',tile:hall.i});if(miss.length<4)for(const x of B.sort((a,b)=>(a.b.level||1)-(b.b.level||1)))if(d({type:'upgrade',tile:x.i}))break;
    const cap0=E.storage(k);if(!o.slow&&['wood','stone'].some(r=>k.res[r]>cap0*.5))for(const x of B)if(x.b.remaining>0&&d({type:'hurry',tile:x.i}))break;
    for(const r of['Engineering','Commerce','Agriculture','Masonry','Forestry','Mining','Civics','Weaponry','Armor','Archery','Drill'])if(d({type:'research',tech:r}))break;
    if(t%600===0&&k.res.gold>600&&k.res.iron>200)d({type:'train',troop:'infantry',count:10});
    Court.workTick(k,t);if(t%60===0){k.mods=Court.mods(k,t,0);k.mods.food=Math.max(1,k.mods.food)}if(!o.noWorks){const w=Court.WORKS.slice().sort((a,b)=>Court.workStep(k,a.id)-Court.workStep(k,b.id))[0];if(Object.entries(Court.workCost(k,w.id)).every(([r,n])=>k.res[r]>n*1.3))Court.startWork(k,w.id,t,E.keepTier(k))}
    const cap=E.storage(k),f=['food','wood','stone','iron'].filter(r=>k.res[r]>=cap*.98).length;if(f>=3)fullT+=10;const kt=E.keepTier(k);if(!first[kt])first[kt]=+(t/3600).toFixed(2);if(t%3600===0)rows.push({h:t/3600,keep:kt,cap,...Object.fromEntries(Object.entries(k.res).map(([a,v])=>[a,Math.round(v)])),men:E.soldierCount(k),eng:k.tech.Engineering||0,busy:E.busyBuilders(k)+'/'+E.builders(k)})}
  return{first,rows,full:fullT/hours/3600}}
module.exports={run};if(require.main===module){const r=run(+process.argv[2]||12,{more:+process.argv[3]||1});console.table(r.rows);console.log('keep tier reached at hour',r.first,'share of the time three stores are full',r.full.toFixed(2))}
