// The book of war. How each empire fights, and how a lord thinks before he marches. The ideas are Sun Tzu's (The Art of War, translated by Lionel Giles
// in 1910, free for everybody; which chapter each one comes from is in docs/redesign/ART-OF-WAR.md), put in our own words. Pure rules: no screen, no clock. GUESS: all numbers.
(function(root){
'use strict';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// ---- every empire has a strength and a price for it, the same for you and for the others. Numbers are factors: damage, armor, range, pace, charge, morale;
// brace: how well foot stands against a charge (smaller is better); terror: how much an arrow shakes the men it hits
const DOCTRINE={
 aldmere:{name:'Wall of spears',plus:'Spearmen stop a cavalry charge and stand firm',minus:'Archers hit a little softer',infantry:{armor:1.18,brace:.6},archers:{damage:.95}},
 vellmark:{name:'Axes first',plus:'Foot soldiers run at you and strike harder',minus:'Their archers are poor',infantry:{damage:1.11,pace:1.1},archers:{damage:.92}},
 highcairn:{name:'Hill bows',plus:'Archers shoot farther than anybody',minus:'Their arrows are lighter and cavalry is weak',archers:{range:1.15,damage:.955},cavalry:{damage:.85}},
 thornwood:{name:'Quick and quiet',plus:'Foot and archers move faster, and are at home in the woods',minus:'Foot soldiers wear little armour',infantry:{pace:1.12,armor:.9},archers:{pace:1.12,damage:.98},home:'forest'},
 emberfell:{name:'Iron men',plus:'Foot soldiers wear the best armour there is',minus:'They march slowly into a fight',infantry:{armor:1.285,pace:.9},archers:{damage:.97}},
 kharaz:{name:'Riders of the sand',plus:'Cavalry is faster and charges harder',minus:'Foot soldiers strike softer',cavalry:{pace:1.18,charge:1.2,damage:1.42,armor:1.2},infantry:{damage:.97},home:'desert'},
 fenmoor:{name:'Poisoned arrows',plus:'Their arrows break men\u2019s courage, and bog does not slow them',minus:'The arrows kill fewer, and cavalry is weak',archers:{terror:1.3,damage:.965},cavalry:{armor:.9},home:'swamp'},
 saltreach:{name:'Crossbows',plus:'Bolts hit much harder',minus:'They reach less far',archers:{damage:1.25,range:.93},cavalry:{damage:.97}}};
const NONE={};
function mods(empire,type,biome){const d=DOCTRINE[empire];if(!d)return NONE;const o=Object.assign({},d[type]);if(d.home&&d.home===biome){o.damage=(o.damage||1)*1.06;o.morale=(o.morale||1)*1.06;if(biome==='swamp')o.pace=(o.pace||1)*1.17}return o}
// what a realm likes to train, on top of its ruler's taste
const LEAN={aldmere:[.03,-.03,0],vellmark:[.04,-.02,-.02],highcairn:[0,.03,-.03],thornwood:[.01,.02,-.03],emberfell:[.05,-.02,-.03],kharaz:[-.02,-.01,.03],fenmoor:[.01,.02,-.03],saltreach:[-.01,.02,-.01]};
function lean(mix,empire){const l=LEAN[empire];if(!l)return mix;const o={infantry:Math.max(.1,mix.infantry+l[0]),archers:Math.max(.05,mix.archers+l[1]),cavalry:Math.max(0,mix.cavalry+l[2])},s=o.infantry+o.archers+o.cavalry;for(const k in o)o[k]/=s;return o}
// ---- the five faults of a general (chapter 8): what a lord does wrong, and what you can make of it. p: the seven scores from the lore
const FAULTS={rash:{name:'reckless',use:'He attacks when he should not. Provoke him and wait behind your best walls'},temper:{name:'quick to anger',use:'An insult brings him out. Let him come to you'},
 timid:{name:'afraid to lose',use:'He waits too long. Bring archers and make him come forward'},proud:{name:'proud',use:'He will not strike a town that has a treaty. Peace is cheap with him'},soft:{name:'spares his men',use:'He turns back early. Hurt him once and he goes home'}};
function faultOf(p){if(!p)return null;const{H=3,B=3,M=3,A=3,C=3}=p;return B>=4&&C<=3?'rash':A>=4&&M<=2?'temper':B<=2?'timid':M>=5?'soft':H>=5?'proud':null}
const hot=p=>['rash','temper'].includes(faultOf(p));
// ---- tired men: marching wears an army out, standing still rests it, a town rests it twice as fast (chapter 7: be at rest while he toils)
const TIRE=220,REST=90;
function march(a,dt,moving){const t=a.tired||0;a.tired=Math.max(0,Math.min(1,moving?t+dt/TIRE*(a.rush?1.8:1):t-dt/REST*(a.in?2:1)))}
const heart=a=>1-.2*((a&&a.tired)||0),strengthOf=a=>Math.max(0,a.count||0)*(1-.16*(a.tired||0)),tiredWord=a=>!a||!(a.tired>.35)?'':a.tired>.7?'worn out':'tired';
// ---- counting before the battle (chapters 1 and 3). ratio: how many of ours for each of theirs
const MARGIN={rash:1,temper:1.05,timid:1.45,soft:1.35};
const marginOf=p=>MARGIN[faultOf(p)]||1.15;
// who can come to help a place in time: armies on its side within a short march
const HELP=13;
function relief(p,env,army){let n=0;for(const a of env.armies||[]){if(a===army||a.held||a.trade)continue;const theirs=p.owner==='you'?a.owner==='you':a.role==='kingdom'&&a.kid===p.owner;if(theirs&&dist(a,p)<=HELP)n+=strengthOf(a)*(dist(a,p)<3.2?1:.7)}return n}
const WORTH={castle:46,town:36,fort:32,hub:30,city:36,village:17};
// how good a target is: worth much, held by few, near to us and far from the enemy's armies (chapter 6: go where he is not)
function value(p,need,army,env){const ratio=strengthOf(army)/Math.max(1,need),d=dist(army,p);let v=(WORTH[p.kind]||12)*(p.capitalOf?1.5:1)/(18+d)*Math.min(2.2,ratio);if(p.owner==='you'||p.kingdom){let far=60;for(const a of env.armies||[]){const theirs=p.owner==='you'?a.owner==='you'&&!a.in:a.role==='kingdom'&&a.kid===p.owner;if(theirs)far=Math.min(far,dist(a,p))}v*=.75+far/120}return v}
// ---- advice before a fight, in one or two short lines
const GROUND_SAY={forest:'Woods: arrows and charges lose their force.',swamp:'Bog: slow going, weak charges.',hills:'Hills: archers see far.',mountain:'Rocks: bad for horses, good for archers.',snow:'Snow slows everybody.',tundra:'Frozen ground slows a march.',desert:'Open sand: good for horses.',plains:'Open ground: horses go where they like.'};
// how the two sides compare: 1 is even, 2 means you are twice as strong. Walls and tired legs count
const ratio=o=>(o.mine*(1-.16*(o.myTired||0)))/Math.max(1,o.foe*(o.walls||1)*(1-.16*(o.foeTired||0)));
function verdict(o){const r=ratio(o);return r>=1.8?['good','You are much stronger']:r>=1.15?['good','You are stronger']:r>=.87?['even','An even fight']:r>=.6?['bad','This is risky']:['bad','They are far too strong']}
function counsel(o){const r=ratio(o),L=[];
 L.push(o.defending?(r>=1.2?'You are stronger behind your walls. Let them wear themselves out.':r>=.6?'Hold the wall and the gate. They need more men than you.':'They are many. Strike at one squad at a time, and call for help.')
  :o.walls>1&&r<1.3?'Walls eat men. Come back with more, or look for a weaker place.':o.walls>1?(r>=3?'You have far more men. Break the gate and walk in.':'You are stronger. Send one group at the gate and keep the archers behind them.'):r>=5?'Five to one: go straight at them.':r>=2?'Two to one: hold them in front and send the horse round.':r>=1.15?'You are a little stronger. Fight, but keep the archers safe.':r>=.87?'An even fight. Whoever flanks first wins it.':r>=.6?'They are stronger. Avoid this fight if you can.':'Far too many. Withdraw and live.');
 if((o.myTired||0)>.35&&(o.myTired||0)>(o.foeTired||0)+.15)L.push('Your men are tired and will break sooner. Rest them first.');else if((o.foeTired||0)>.35&&(o.foeTired||0)>(o.myTired||0)+.15)L.push('They are tired from the road. Strike now.');
 else if(o.fault&&FAULTS[o.fault])L.push('Their lord is '+FAULTS[o.fault].name+'.');else if(!(o.walls>1)&&GROUND_SAY[o.biome])L.push(GROUND_SAY[o.biome]);return L}
// ---- an insult with a purpose (chapter 1: if he is quick to anger, irritate him)
const PROVOKE={gold:30,relation:18,lasts:420,wait:900};
function provokable(k,time){if(!k||k.fallen||k.kin)return'Not them.';const l=(k.lords||[]).find(l=>l.ruler)||(k.lords||[])[0];if(!(k.lords||[]).some(l=>hot(l.personality)))return'Their lords are too cool-headed for that.';if(k.provoked&&time<k.provoked.next)return'They will not fall for it again so soon.';return null}
function provoke(k,time,place){k.provoked={until:time+PROVOKE.lasts,next:time+PROVOKE.wait,place:place.id};k.relation=Math.max(-100,Math.min(-31,(k.relation||0)-PROVOKE.relation));return k.provoked}
const API={DOCTRINE,mods,lean,FAULTS,faultOf,hot,march,heart,strengthOf,tiredWord,marginOf,relief,value,ratio,verdict,counsel,PROVOKE,provokable,provoke,HELP};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Warbook=API;
})(typeof globalThis!=='undefined'?globalThis:this);
