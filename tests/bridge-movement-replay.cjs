// Bridge-to-Siege: exercise the actual movement loop on a two-region fixture.
// Unit-level JSON replay, not a browser/save-loader integration test.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const source = fs.readFileSync(require('node:path').join(__dirname, '../march.js'), 'utf8');
function section(start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + 1);
  assert.ok(a >= 0 && b > a, 'movement source boundaries must exist');
  return source.slice(a, b);
}
const movement = section('function marchPath(', 'function marchETA(') +
  section('function interceptMarch(', 'function canReplaceCamp(');
const bind = new Function('s', 'fieldArmies', 'forceSize', 'forcePosition',
  'capitalIndex', 'fogEnabled', 'mapSight', 'adjacentRegions', 'worldPassable',
  'say', 'armyNames', 'armyDisplayName', 'conquestName', movement + ';return advanceArmy;');
function fixture() {
  return {tick: 4, frontier: {}, realm: {army: true},
    factions: [{power: 10}],
    conquest: {land: [0, 1], marches: [{key: 1, from: 1, id: 0, eta: 12, duration: 12}]},
    armies: [{id: 1, armyAt: 0, goal: 1, travel: 2, units: {Guard: 10}}]};
}
function step(state, passable = true) {
  const messages = [];
  bind(state, () => state.armies, () => 10, a => a.armyAt, () => 0,
    false, () => new Set([0, 1]), id => id === 0 ? [1] : [0],
    () => passable, message => messages.push(message), ['A'], () => 'A', () => 'R')();
  return messages;
}
const before = fixture();
const replay = JSON.parse(JSON.stringify(before));
assert.deepEqual(step(before), []);
assert.equal(before.armies[0].travel, 3);
assert.equal(before.armies[0].armyAt, 0);
assert.equal(before.conquest.marches[0].eta, 12);
before.tick = 5;
assert.equal(step(before).length, 1);
assert.equal(before.conquest.marches[0].eta, 5);
assert.equal(before.armies[0].armyAt, 0);
assert.equal(before.armies[0].goal, undefined);
assert.equal(before.armies[0].travel, undefined);
assert.deepEqual(step(before), []);
step(replay);
replay.tick = 5;
step(replay);
assert.deepEqual(replay, before);
const blocked = fixture();
assert.deepEqual(step(blocked, false), []);
assert.equal(blocked.armies[0].goal, undefined);
assert.equal(blocked.armies[0].armyAt, 0);
assert.equal(blocked.conquest.marches[0].eta, 12);
const clear = fixture();
clear.conquest.marches = [];
clear.armies[0].travel = 5;
assert.deepEqual(step(clear), []);
assert.equal(clear.armies[0].armyAt, 1);
assert.equal(clear.armies[0].goal, undefined);
console.log('Bridge movement replay: 18 scenario assertions passed');
