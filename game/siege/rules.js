// The one table of battle rules for campaign fights, used by the 3D battle and by fights nobody watches. Both sides use the same numbers.
// GUESS: every number here is a first tuning, checked by tests/battle-rules.cjs. The standalone siege trial keeps its own older numbers.
(function(root){
'use strict';
const TYPE=['infantry','infantry','cavalry','archers'];                       // by unit kind: swordsmen, axemen, cavalry, archers
const BEATS={infantry:'cavalry',cavalry:'archers',archers:'infantry'},COUNTER=1.3;
const HP=110,MELEE={infantry:24,cavalry:8,archers:9},WALL_MELEE=12,ARROW=16; // an arrow falls once in a four-second volley
const FLANK=1.25,REAR=1.5,CHARGE=2.2,BRACED=.8,ARROW_AT_HORSE=.32,RUN_UP=9;   // a charge needs this much clear running first
const START=80,ROUT=22,WAVER=45,RALLY=42,LOSS=112,SHOCK=9,SHOCK_AT=22,RECOVER=1.6,CALM=4,SAFE=16,SPENT=.4,WAVER_DMG=.85;
const ABILITY={
 'rally':{label:'Rally',say:'Your lord rallies the line',span:0},
 'charge':{label:'Charge!',say:'Your lord calls the charge',span:9,dmg:1.3,speed:1.3},
 'shield':{label:'Shield wall',say:'Shields up',span:11,take:.6},
 'volley':{label:'Volley',say:'Loose! Loose again!',span:0}};
// which ability a commander brings, from his first skill
const abilityOf=skill=>({'Inspiring':'rally','Guard Master':'shield','Shieldwall Captain':'shield','Horse Lord':'charge','Pathfinder':'charge','Bowmaster':'volley','Scout':'volley'})[String(skill||'').replace('~','')]||'rally';
// 1 in front, FLANK from the side, REAR from behind. angle: where the target faces.
function facing(a,b){let d=Math.abs(Math.atan2(a.x-b.x,a.z-b.z)-b.angle)%(2*Math.PI);if(d>Math.PI)d=2*Math.PI-d;return d>2.1?REAR:d>1.15?FLANK:1}
const api={TYPE,BEATS,COUNTER,HP,MELEE,WALL_MELEE,ARROW,FLANK,REAR,CHARGE,BRACED,ARROW_AT_HORSE,RUN_UP,START,ROUT,WAVER,RALLY,LOSS,SHOCK,SHOCK_AT,RECOVER,CALM,SAFE,SPENT,WAVER_DMG,ABILITY,abilityOf,facing};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BattleRules=api;
})(typeof globalThis!=='undefined'?globalThis:this);
