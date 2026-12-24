// The one table of battle rules for campaign fights, used by the 3D battle and by fights nobody watches. Both sides use the same numbers.
// GUESS: every number here is a first tuning, checked by tests/battle-rules.cjs. The standalone siege trial keeps its own older numbers.
(function(root){
'use strict';
const TYPE=['infantry','infantry','cavalry','archers'];                       // by unit kind: swordsmen, axemen, cavalry, archers
const BEATS={infantry:'cavalry',cavalry:'archers',archers:'infantry'},COUNTER=1.3;
const HP=110,MELEE={infantry:24,cavalry:8,archers:9},WALL_MELEE=12,ARROW=16; // an arrow falls once in a four-second volley
const FLANK=1.25,REAR=1.5,CHARGE=2.2,BRACED=.8,ARROW_AT_HORSE=.32,RUN_UP=9;   // a charge needs this much clear running first
const STRIDE=.75;                                                                // everybody on a campaign battlefield moves a quarter slower (owner, 2026-12-22)
const PACE=.22,ARROW_PACE=.4,SIEGE_PACE=.5;                                                                  // open battles: blows hurt half as much, so there is time to see and to order
const START=80,ROUT=22,WAVER=45,RALLY=42,RALLY_AT=56,PANIC=26,LOSS=112,SHOCK=9,SHOCK_AT=22,RECOVER=1.6,CALM=4,SAFE=16,SPENT=.4,WAVER_DMG=.85;
const CLOSE=17,DESPERATE=1.15;                                                // enemies on three sides this close: no way out, so they fight harder and never run
const ABILITY={
 'rally':{label:'Rally',say:'Your lord rallies the line',span:0},
 'charge':{label:'Charge!',say:'Your lord calls the charge',span:9,dmg:1.3,speed:1.3},
 'shield':{label:'Shield wall',say:'Shields up',span:11,take:.6},
 'volley':{label:'Volley',say:'Loose! Loose again!',span:0}};
// which ability a commander brings, from his first skill
const abilityOf=skill=>({'Inspiring':'rally','Guard Master':'shield','Shieldwall Captain':'shield','Horse Lord':'charge','Pathfinder':'charge','Bowmaster':'volley','Scout':'volley'})[String(skill||'').replace('~','')]||'rally';
// The land changes a fight in the open, the same for both sides: arrow = arrow damage, charge = the horse charge, speed = how fast men move.
const GROUND={forest:{arrow:.7,charge:.65,speed:1,say:'Woods: arrows and horse charges are weaker'},swamp:{arrow:1,charge:.55,speed:.85,say:'Bog: slow going, weak charges'},hills:{arrow:1.12,charge:.85,speed:.95,say:'Hills: archers see far'},mountain:{arrow:1.15,charge:.6,speed:.9,say:'Rocks: bad for horses, good for archers'},snow:{arrow:.95,charge:.85,speed:.88,say:'Snow: everyone is slow'},tundra:{arrow:1,charge:.9,speed:.93,say:'Frozen ground: a little slower'},desert:{arrow:1.05,charge:1.05,speed:.95,say:'Open sand: good for archers and horses'},river:{arrow:1.05,charge:.75,speed:.92,say:'Wet ground: charges bog down'},plains:{arrow:1,charge:1.1,speed:1,say:'Open field: horses charge hardest here'},badlands:{arrow:1.05,charge:.8,speed:.97,say:'Broken ground: poor charges'}};
// 1 in front, FLANK from the side, REAR from behind. angle: where the target faces.
function facing(a,b){let d=Math.abs(Math.atan2(a.x-b.x,a.z-b.z)-b.angle)%(2*Math.PI);if(d>Math.PI)d=2*Math.PI-d;return d>2.1?REAR:d>1.15?FLANK:1}
const api={STRIDE,SIEGE_PACE,PACE,ARROW_PACE,CLOSE,DESPERATE,TYPE,BEATS,COUNTER,HP,MELEE,WALL_MELEE,ARROW,FLANK,REAR,CHARGE,BRACED,ARROW_AT_HORSE,RUN_UP,START,ROUT,WAVER,RALLY,RALLY_AT,PANIC,LOSS,SHOCK,SHOCK_AT,RECOVER,CALM,SAFE,SPENT,WAVER_DMG,ABILITY,GROUND,abilityOf,facing};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BattleRules=api;
})(typeof globalThis!=='undefined'?globalThis:this);
