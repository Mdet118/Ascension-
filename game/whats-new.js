// What's new: the updates of the game, newest first, for the Reports list. Pure data and two small rules.
// go: 'wild' adds a button that leads to it (fresh.js).
// EVERY RELEASE a player can notice: add one entry on top with the next number. Plain words, three to six short lines, no file names.
(function(root){
'use strict';
const NEWS=[
{n:15,day:'2026-12-24',icon:'\u{1F3F0}',title:'A new main menu',lines:['The game now opens in a hub: campaign, endless waves, multiplayer and store.','Accomplishments shows every creature you found and every honor you earned.','Statistics counts your battles, lands, catches and time.','Tips and tricks help with towns, battles, sieges and the wild.','Your campaign waits under Continue. Game has a button back to the main menu.']},
{n:14,day:'2026-12-24',icon:'\u2694',title:'Send armies with one tap',lines:['Tap any place or army on the map to read about it.','The card shows who goes, how long it takes and your chances. Nothing moves until you tap March.','Tap a place twice to see all your armies, and send the one you want.','Changed your mind? Tap Call back.','It works on the world map too.']},
{n:13,day:'2026-12-24',icon:'\u{1F985}',title:'Net, falcon and the great beast',go:'wild',lines:['Fishing and hunting are new, in 3D, and each round takes under a minute.','Throw the net: pull back, aim ahead of the fish and let go.','Fly your falcon: lift your thumb to dive when the ring turns gold. Your hounds bring home bigger game.','A great beast attacks your farms now and then. Ride out and slay it to win the bearskin cloak.','Buy a wider net, a faster falcon and a better spear.','The Book of the Wild now has 19 kinds.']},
{n:12,day:'2026-12-24',icon:'\u{1F91D}',title:'The Round Table',lines:['Tap Realms: seven lords around you, and who loves or hates whom.','Write to a lord in your own words. He writes back.','Seal an alliance. His enemies will like you less.','Allies ask you for help. Help earns favours: soldiers, an attack or a guard.','Called soldiers are real. Bring them home alive.']},
{n:11,day:'2026-12-24',icon:'\u{1F9FA}',title:'Into the wild',go:'wild',lines:['Tap Fish and hunt on the map. Your army marches to the nearest water or forest.','Sell your catch where they pay best, or feed your people with it.','Fill the Book of the Wild: 16 kinds, two of them legends.','Meet travelers, merchants and beggars on the road.','Find old maps and dig up treasure.','Climb lookout towers and build fishing huts.']},
{n:10,day:'2026-12-24',icon:'\u{1F451}',title:'Nobles with real voices',lines:['All 192 nobles speak with a voice of their own, made to fit their age, realm and temper.','The music steps back while a noble speaks.','Hear them under Change lord. Tap the words to hear them again.']},
{n:9,day:'2026-12-24',icon:'\u2728',title:'See what changed',lines:['This page: every update of the game, newest first. A small number on Reports tells you when there is something new.']},
{n:8,day:'2026-12-24',icon:'\u2694',title:'Battles that listen to you',lines:['Time slows down while you give an order.','A hit from behind brings panic, so go around the enemy.','Squads with ladders climb the wall and open the gate from inside.','Star forts are hard, but no longer hopeless.','Your first march is quicker, and the first town has no moat.']},
{n:7,day:'2026-12-23',icon:'\u{1F3F0}',title:'Every town has its own wall',lines:['22 wall layouts: circles, stars, moats, and a third wall at the hardest places.','Dig a moat and build a wall around your own keep.','Realms strengthen their towns as time goes on.']},
{n:6,day:'2026-12-23',icon:'\u{1F3AF}',title:'Spies at the gate',lines:['Send a spy to a town to saw its gates, drain its moat or cut the ropes of its throwers.','A caught spy puts the town on its guard.']},
{n:5,day:'2026-12-23',icon:'\u{1F6E1}',title:'One Army screen',lines:['Armies, training and commanders are together under three tabs.','Join two armies into one.','Every march tells you when it arrives.','Build catapults and ballistas in town and take them along.','Tap one of your towns to enter it.']},
{n:4,day:'2026-12-23',icon:'\u{1F525}',title:'Night, fire and a rival',lines:['Archers shoot burning arrows at night.','Fire raids, hungry armies and turned spies.','A rival who remembers what you did to him.','Letters that can wait come at most every three minutes.']},
{n:3,day:'2026-12-22',icon:'\u{1F451}',title:'Lords on the field',lines:['Lords fight in battles and sieges, and meet in duels of skill.','Squads have skills that fit their weapons.','Rival realms are smarter, and each one fights in its own way.','New music for every scene.']},
{n:2,day:'2026-12-22',icon:'\u{1F528}',title:'Build it your way',lines:['100 x 100 of open land, without squares.','Draw your own walls. Your battles use them.','Clear trees and rocks to make room.','Trade routes between towns.']},
{n:1,day:'2026-12-21',icon:'\u{1F4DC}',title:'Towns, quests and reports',lines:['A new look for building in town.','Quest lines to follow, one lesson at a time.','Reports keep your battles, letters and news.']}];
const latest=NEWS[0].n;
// how many updates this game has not shown yet. A game that has just begun has nothing to catch up on.
const unseen=k=>k&&k.newsSeen!=null?NEWS.filter(e=>e.n>k.newsSeen).length:0;
function begin(k,time){if(k.newsSeen==null)k.newsSeen=time<60?latest:latest-2;return k.newsSeen}     // an older save: only the last two count as new
const see=k=>{k.newsSeen=latest};
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const date=d=>{const[y,m,x]=d.split('-').map(Number);return MONTHS[m-1]+' '+x+', '+y};
const API={NEWS,latest,unseen,begin,see,date};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.WhatsNew=API;
})(typeof globalThis!=='undefined'?globalThis:this);
