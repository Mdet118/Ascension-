// One skill per squad (game/siege/skills.js): right weapon, fills by fighting, counters, a warning before the other side uses his, drawn marches.
const A=require('node:assert/strict'),S=require('../game/siege/siege'),C=require('../game/siege/campaign'),K=S.Skills,T=['infantry','archers','cavalry'];
function mk(a,b,o={}){let i=0;const groups=[];for(const [team,l] of [[0,a],[1,b]])T.forEach((type,k)=>groups.push({index:i++,team,type,count:l[k],damage:1,armor:1,range:1,siege:1,morale:1,charge:1}));return C.populate(S.field({x:1,y:1,biome:'plains',seed:1}),{groups,support:[],style:o.style,looks:o.looks},S)}
const go=(s,t,f)=>{const end=s.time+t;while(s.time<end&&!s.winner){f&&f(s);S.tick(s,1/30)}},mix=[84,66,50],alive=(s,q)=>s.units.filter(u=>u.squad===q&&u.hp>0).reduce((n,u)=>n+u.weight,0),hp=(s,q)=>s.units.filter(u=>u.squad===q).reduce((n,u)=>n+Math.max(0,u.hp),0);
// the weapon decides
A.equal(K.kindFor(0,'aldmere'),'brace');A.equal(K.kindFor(0,'vellmark'),'wall');A.equal(K.kindFor(1,'aldmere'),'swing');A.equal(K.kindFor(2,'kharaz'),'charge');A.equal(K.kindFor(3,'aldmere'),'volley');A.equal(K.kindFor(3,'saltreach'),'pierce');
// it fills with time, faster in a fight, and works once
{const s=mk(mix,mix);A(!K.use(s,0),'not before the fight');go(s,1);A(!K.ready(s,0));s.skill[0].fill=1;A(K.use(s,0));A.equal(K.on(s,0),'wall');A(!K.use(s,0),'not twice');go(s,K.LIST.wall.span*K.WORD+.1);A.equal(K.on(s,0),null);A(s.skill[0].fill<1);const a=s.skill[1].fill;K.warm(s,1,.2);A(s.skill[1].fill>a||a===1)}
// what each one does, against the same fight without it
const place=(s,q,x,z)=>{for(const u of s.units)if(u.squad===q){u.x=x+u.dx;u.z=z+(u.team?-1:1)*u.rank;u.angle=u.team?0:Math.PI}},only=(s,...qs)=>{for(const u of s.units)if(!qs.includes(u.squad))u.hp=0};
function duel(q,p,skill,foe,gap,t){const s=mk(mix,mix);S.tick(s,.01);only(s,q,p);place(s,q,0,gap/2);place(s,p,0,-gap/2);if(skill){s.skill[q].fill=1;K.use(s,q)}if(foe){if(foe!==true)s.skill[p].kind=foe;s.skill[p].fill=1;K.use(s,p)}go(s,t);return s}
{const bow=mk(mix,mix),q=8,run=w=>{const s=duel(0,q,w,false,26,8);return hp(s,0)};A(run(true)>run(false),'a shield wall stops arrows')}
{const run=w=>{const s=mk(mix,mix);S.tick(s,.01);only(s,0,12);place(s,0,0,20);place(s,12,0,-14);S.stance(s,0,true);if(w){s.skill[0].kind='brace';s.skill[0].fill=1;K.use(s,0)}S.attack(s,12,0);go(s,9);return hp(s,12)/s.capacity[12]-hp(s,0)/s.capacity[0]};A(run(true)<run(false),'braced spears break a charge')}
{const run=w=>{const s=duel(2,10,w,false,30,7);return hp(s,10)};A(run(true)<run(false),'a charge hits harder')}
{const s=duel(1,10,true,'wall',5,3);A.equal(K.on(s,10),null,'axes break a shield wall');A(s.fx.some(f=>f.kind==='shatter'));A(s.units.some(u=>u.thrown),'and throw men back')}
{const s=mk(mix,mix);go(s,1);s.skill[3].fill=1;const c=s.lines[10],before=s.score[1];place(s,10,0,s.lines[3].z-24);S.tick(s,.01);A(K.use(s,3,{x:s.lines[10].x,z:s.lines[10].z}));A.equal(s.rain.length,1);A.equal(s.score[1],before,'arrows need time to fall');go(s,K.FALL+.2);A(s.score[1]<before,'then they hit');
 const t=mk(mix,mix);go(t,1);t.skill[3].fill=1;K.use(t,3,{x:50,z:30});const n=t.score[1];go(t,K.FALL+.2);A.equal(t.rain.length,0);A(t.score[1]>=n-1,'an empty field is an empty field')}
// the other lord uses his too, and always shows it first
{const s=mk(mix,mix,{style:'cunning'});let casts=0,sudden=0,seen={};go(s,90,s=>{for(const q in s.skill){const k=s.skill[q];if(k.team!==1)continue;if(k.cast&&!seen[q]){seen[q]=1;casts++;if(k.cast.at-s.time<.3)sudden++}if(!k.cast)seen[q]=0}});A(casts>=3,'he uses them: '+casts);A.equal(sudden,0,'never without a warning');A(Object.values(s.skill).every(k=>k.team||!k.uses),'yours wait for you')}
// a line you draw
{const s=mk(mix,mix);go(s,.2);const start={...s.lines[2]};A(S.route(s,2,[{x:48,z:40},{x:48,z:0},{x:40,z:-60}],8));let far=0;go(s,22,s=>{const l=s.lines[2];if(l)far=Math.max(far,l.x)});A(far>38,'the horse rides wide: '+Math.round(far));A(!s.ways[2]||s.ways[2].way.length<2,'and comes to its end');const t=mk(mix,mix);go(t,.2);S.route(t,2,[{x:48,z:40},{x:48,z:0}],null);S.stance(t,2,true);A(!t.ways[2],'a new order replaces the line')}
console.log('squad-skills: ok');
