// City tab data (game/city-tabs.js) against the real economy module and a real castle city.
const Sim=require('../sim-core.js'),E=require('../game/economy.js'),City=require('../slice/city.js'),C=require('../game/city-tabs.js');let n=0;
const ok=(c,m)=>{if(!c)throw new Error('FAIL '+m);n++};
function setup(){const k=E.newKingdom();const c=City.create('castle',7);c.id='place-1';k.cities.push(c);for(const t of c.tiles)if(t.building)t.level=1;const cmds=Sim.createCommands(()=>k);E.install(cmds);return{k,cmds,c}}
{const{k,cmds,c}=setup();
 // economy rows
 let rows=C.economyRows(E,k);ok(rows.length===5&&rows.map(r=>r.res).join()===E.RES.join(),'one row per resource');
 for(const r of rows){ok(r.stock===Math.floor(k.res[r.res]),'stock matches');ok(Math.abs(r.rate-E.rates(k)[r.res])<1e-9,'rate matches the economy')}
 ok(rows.find(r=>r.res==='gold').cap===null&&rows.find(r=>r.res==='food').cap===E.storage(k),'gold uncapped, others capped');
 { const f=rows.find(r=>r.res==='food');if(f.rate>0)ok(f.status==='rising'&&Math.abs(f.etaSec-(f.cap-f.stock)/f.rate*3600)<1e-6,'eta to full is exact') }
 k.res.wood=E.storage(k);rows=C.economyRows(E,k);const w=rows.find(r=>r.res==='wood');ok(w.fill===1&&(w.status==='full'||w.rate<0),'a full store is reported');
 k.reserve.infantry=1e6;rows=C.economyRows(E,k);const fd=rows.find(r=>r.res==='food');ok(fd.rate<0&&fd.etaSec>0&&['running out','falling'].includes(fd.status),'huge upkeep makes food fall with an eta');
 k.res.food=0;ok(C.economyRows(E,k).find(r=>r.res==='food').status==='empty','empty store reported');
}
{const{k}=setup();
 // citizens
 let z=C.citizens(E,k);ok(z.pop<=z.cap&&z.cap===E.housing(k)+10&&z.housing===E.housing(k),'population within capacity');
 ok(z.moodPct===Math.round(E.morale(k)*100)&&['Cheerful','Content','Uneasy','Unhappy','Angry'].includes(z.moodWord),'mood matches the economy');
 k.tax=.9;z=C.citizens(E,k);ok(z.taxPenalty>.25&&z.advice.some(a=>/tax/i.test(a)),'high tax gets advice');
 k.tax=.2;const calm=C.citizens(E,k);ok(calm.taxPenalty===0&&calm.moodPct>z.moodPct,'lower tax raises mood');
 k.pop=1e9;ok(C.citizens(E,k).pop===E.housing(k)+10&&C.citizens(E,k).advice.some(a=>/Houses/.test(a)),'full homes advise building houses');
 ok(C.moodWord(1.1)==='Cheerful'&&C.moodWord(.5)==='Unhappy'&&C.moodWord(0)==='Angry','mood words');
}
{const{k,cmds,c}=setup();
 // build queue and catalog
 ok(C.buildQueue(E,k).items.length===0&&C.buildQueue(E,k).builders===E.builders(k),'nothing building at the start');
 const free=c.tiles.findIndex(t=>!t.building&&t.terrain==='grass');cmds.dispatch({type:'build',city:'place-1',tile:free,name:'Quarry'});
 const free2=c.tiles.findIndex((t,i)=>i!==free&&!t.building&&t.terrain==='grass');cmds.dispatch({type:'build',city:'place-1',tile:free2,name:'Farm'});
 let q=C.buildQueue(E,k);ok(q.items.length===2&&q.busy===2&&q.items[0].remaining<=q.items[1].remaining,'queue sorted by time left');
 ok(q.items.some(i=>i.name==='Quarry')&&q.items.every(i=>i.tier===1&&!i.upgrade),'queue lists the sites');
 const cat=C.catalog(E,k);ok(!cat.some(x=>x.name==='Hall')&&cat.length===Object.keys(E.BUILDINGS).length-1,'catalog skips the keep');
 const qr=cat.find(x=>x.name==='Quarry');ok(qr.going===1&&qr.done===0,'catalog counts sites');
 k.res.wood=0;const farm=C.catalog(E,k).find(x=>x.name==='Farm');ok(!farm.affordable&&/more wood/.test(farm.lack),'unaffordable explains what is missing');
 k.res.wood=1e5;ok(C.catalog(E,k).find(x=>x.name==='Farm').affordable,'affordable when paid for');
 E.tick(k,1e5);q=C.buildQueue(E,k);ok(q.items.length===0,'queue empties when built');ok(C.catalog(E,k).find(x=>x.name==='Quarry').done===1,'catalog counts finished');
}
{const{k}=setup();
 // army
 let a=C.army(E,k);ok(a.total===E.soldierCount(k)&&a.queue.length===0&&a.cap===E.queueCap(k),'army summary');
 k.reserve={infantry:30,archers:10,cavalry:0};k.fielded=100;a=C.army(E,k);ok(a.total===140&&a.fielded===100&&Math.abs(a.upkeep.food-35)<1e-9&&Math.abs(a.upkeep.gold-16.8)<1e-9,'upkeep matches the economy constants');
 k.training=[{type:'infantry',count:5,per:20,prog:5}];ok(C.army(E,k).queue[0].count===5&&C.army(E,k).queue[0].left>=0,'queue has time left');
}
{const{k,cmds,c}=setup();k.res.wood=1e4;k.res.stone=1e4;let b=C.badges(E,k);ok(b.build.level==='info'&&Number(b.build.text)===E.builders(k),'idle builders with something affordable get a badge');
 const f=c.tiles.findIndex(t=>!t.building&&t.terrain==='grass');cmds.dispatch({type:'build',city:'place-1',tile:f,name:'House'});b=C.badges(E,k);ok(Number(b.build.text)===E.builders(k)-1,'busy builders are not counted');
 k.res.wood=0;k.res.stone=0;k.res.iron=0;k.res.gold=0;ok(C.badges(E,k).build.text==='','nothing affordable, no build badge');
 k.res.food=0;k.reserve.infantry=5000;ok(C.badges(E,k).economy.level==='warn'&&C.badges(E,k).army.level==='warn','starving army warns on economy and army');
 k.res.food=1e3;k.reserve.infantry=0;k.tax=.1;k.pop=0;ok(C.badges(E,k).citizens.text===''||C.badges(E,k).citizens.level==='warn','citizen badge is valid');
 k.training=[{type:'infantry',count:3,per:20,prog:0}];k.unpaid=0;k.res.food=1e3;k.res.gold=1e3;ok(C.badges(E,k).army.text==='3'&&C.badges(E,k).army.level==='info','training shows its count');}
{const{k,cmds,c}=setup();
 // badges: idle builders with something affordable, low mood or full homes, unpaid army, queued soldiers, running out
 let b=C.badges(E,k);ok(b.build.level==='info'&&b.build.text===String(E.builders(k)),'idle builders badge counts them');
 const free=c.tiles.findIndex(t=>!t.building&&t.terrain==='grass');cmds.dispatch({type:'build',city:'place-1',tile:free,name:'Quarry'});
 ok(C.badges(E,k).build.text===String(E.builders(k)-1),'one busy builder leaves one fewer idle');
 k.res.wood=0;k.res.stone=0;k.res.gold=0;k.res.iron=0;ok(C.badges(E,k).build.text==='','nothing affordable: no build badge');
 k.res.wood=500;k.tax=.95;ok(C.badges(E,k).citizens.level==='warn'&&C.badges(E,k).citizens.text==='!','low mood warns');k.tax=.2;
 k.pop=1e9;ok(C.badges(E,k).citizens.level==='warn','full homes warn');k.pop=undefined;
 k.training=[{type:'infantry',count:7,per:20,prog:0}];ok(C.badges(E,k).army.text==='7'&&C.badges(E,k).army.level==='info','queued soldiers badge');
 k.unpaid=5;ok(C.badges(E,k).army.level==='warn','unpaid soldiers warn');k.unpaid=0;k.training=[];
 k.reserve.infantry=1e6;k.res.food=1;ok(C.badges(E,k).economy.level==='warn','food about to run out warns');
 ok(Object.keys(C.badges(E,k)).join()==='build,citizens,army,economy,kingdom','every tab has a badge slot');
}
ok(C.TABS.length===5&&C.TABS.map(t=>t[0]).join()==='build,citizens,army,economy,kingdom','five tabs in order');
{const R=require('../game/renown.js'),r0=C.renownInfo(R,{});
 ok(r0.title==='Knight'&&r0.points===0&&r0.next==='Baron'&&r0.need===60,'no ledger: Knight, 60 to Baron');
 const r1=C.renownInfo(R,{renownLedger:{points:60,ids:[]}});ok(r1.title==='Baron'&&r1.next==='Count'&&r1.need===120,'60 points is a Baron, 120 to Count');
 const r2=C.renownInfo(R,{renownLedger:{points:5000,ids:[]}});ok(r2.title==='King'&&r2.next===null&&r2.need===0,'top rank has no next');
 ok(C.renownInfo(R,{renownLedger:{points:-9,ids:[]}}).points===0,'negative points clamp to 0')}
console.log('city-tabs OK ('+n+' checks)');
