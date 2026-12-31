// Army management helpers (game/army-manage.js): names, proportional take, split plan, hand-over.
const assert=require('node:assert/strict');const M=require('../game/army-manage.js');let n=0;const ok=(c,m)=>{assert(c,m);n++};
ok(M.cleanName('  The   Iron <b>Host</b>  ')==='The Iron Host','tags stripped, spaces collapsed');ok(M.cleanName('a < b > c')==='a c'||M.cleanName('a < b > c')==='a  c'.replace('  ',' '),'stray brackets harmless');
ok(M.cleanName('<script>')===''&&!/[<>]/.test(M.cleanName('1<2>3 <i')),'brackets removed');ok(M.cleanName('x'.repeat(60)).length===M.NAME_MAX,'cut to max');
ok(M.cleanName(null)===''&&M.cleanName(5)===''&&M.cleanName('\n\t')==='','non-strings and blanks give none');
ok(M.nameOf({name:'Wolves'},{name:'Aldric Vane'},0)==='Wolves','custom name wins');
ok(M.nameOf({},{name:'Aldric Vane'},0)==='Aldric\u2019s army','commander first name');
ok(M.nameOf({},null,2)==='Army 3','numbered fallback');ok(M.nameOf({name:'   '},null,0)==='Army 1','blank custom name falls back');
// shareOf: exact totals, proportional, never over, input untouched, deterministic, over many random armies
let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;
for(let i=0;i<5000;i++){const t={infantry:Math.floor(rnd()*300),archers:Math.floor(rnd()*300),cavalry:Math.floor(rnd()*300)},tot=M.sum(t),want=Math.floor(rnd()*(tot+40)),copy=JSON.stringify(t),r=M.shareOf(t,want);
  ok(M.sum(r)===Math.min(tot,want),'sum exact');ok(JSON.stringify(t)===copy,'input unchanged');for(const k of M.TYPES)ok(r[k]>=0&&r[k]<=t[k],'within what exists');
  if(tot>=60&&want>0&&want<=tot){for(const k of M.TYPES)ok(Math.abs(r[k]-t[k]*want/tot)<1.0001,'proportional within 1')}
  ok(JSON.stringify(M.shareOf(t,want))===JSON.stringify(r),'deterministic')}
ok(M.sum(M.shareOf({infantry:0,archers:0,cavalry:0},5))===0,'empty army gives nothing');ok(M.sum(M.shareOf({infantry:3},-4))===0,'negative gives nothing');
ok(M.sum(M.shareOf({infantry:3.9,archers:'x'},2))===2,'fractions and junk tolerated');
// split plan
{const p=M.splitPlan({infantry:60,archers:40,cavalry:20},20,1);ok(p.ok&&p.leave===60&&M.sum(p.take)===60,'half leaves');
 const q=M.splitPlan({infantry:30,archers:5,cavalry:0},20,1);ok(!q.ok&&/at least 20/.test(q.reason),'too small refused with the reason');
 ok(M.splitPlan({infantry:41},20,1).leave===20,'odd army: the smaller half leaves')}
// hand-over respects room
{const h=M.handOver({infantry:50,archers:50,cavalry:0},180,200,100);ok(h.move===20&&M.sum(h.take)===20,'limited by room');
 ok(M.handOver({infantry:10},0,200,50).move===10,'limited by what the giver has');ok(M.handOver({infantry:10},200,200,5).move===0,'full receiver takes none');ok(M.handOver({infantry:10},0,200,-3).move===0,'negative is nothing')}
// veterans: weak enemies teach little or nothing, recruits water an army down, losses do not
ok(M.vetGain(100,90)===1&&M.vetGain(100,40)===.5&&M.vetGain(100,10)===0&&M.vetGain(0,5)===1,'a victory counts by how strong the enemy was');
ok(M.vetMix(4,100,200)===2&&M.vetMix(4,100,60)===4&&M.vetMix(0,1,9)===0&&M.vetMix(5,100,110)<5,'recruits water it down, losses do not');
console.log('army-manage OK ('+n+' checks)');
