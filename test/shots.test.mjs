import test from 'node:test';
import assert from 'node:assert/strict';
import L from '../game/src/logic.js';
import Shots from '../game/src/shots.js';

const expected = {
  deploy: { round: 1, allies: 3, raiders: 4, defeated: 0, active: 'scout', hp: [4, 4, 4, 3, 3, 3, 3] },
  shove: { round: 1, allies: 3, raiders: 3, defeated: 1, active: 'gunner', hp: [4, 4, 4, 0, 3, 3, 3] },
  last: { round: 3, allies: 2, raiders: 1, defeated: 3, active: 'gunner', hp: [0, 2, 4, 0, 0, 0, 1] },
  win: { round: 3, allies: 2, raiders: 0, defeated: 4, active: 'gunner', hp: [0, 2, 4, 0, 0, 0, 0] },
};

test('all shot frames are reached from initial state through legal commands', () => {
  for (const name of Object.keys(expected)) {
    const { state, history, splash } = Shots.replay(name);
    const totals = L.counts(state);
    const want = expected[name];
    assert.equal(state.round, want.round, name);
    assert.equal(totals.allies, want.allies, name);
    assert.equal(totals.raiders, want.raiders, name);
    assert.equal(totals.defeated, want.defeated, name);
    assert.equal(L.active(state).id, want.active, name);
    assert.deepEqual(state.units.map(unit => unit.hp), want.hp, name);
    assert.ok(history.length >= Shots.lists[name].length);

    if (name === 'deploy') {
      assert.ok(L.paths(state, L.active(state)).size > 1);
      assert.ok(L.targets(state, 'attack', L.active(state)).length > 0);
    }
    if (name === 'shove') {
      assert.equal(splash.type, 'splash');
      assert.ok(history.some(entry => entry.command[0] === 'shove'));
      assert.deepEqual(state.done, ['scout']);
      assert.ok(L.paths(state, L.active(state)).size > 1);
      assert.ok(L.targets(state, 'attack', L.active(state)).length > 0);
    }
    if (name === 'last') {
      const lastRaider = L.unit(state, 'r4');
      assert.equal(lastRaider.hp, 1);
      assert.equal(L.terrain(4, 4), 'stone');
      assert.equal(L.intent(state, lastRaider).id, 'ram');
      assert.ok(L.targets(state, 'attack', L.active(state)).includes(lastRaider));
      assert.equal(L.distance(lastRaider, { x: 4, y: 4 }), 1);

      const damage = history.flatMap(entry => entry.events)
        .filter(event => event.type === 'damage');
      assert.equal(damage.filter(event => event.id === 'scout').length, 2);
      assert.equal(damage.filter(event => event.id === 'gunner').length, 1);
      assert.equal(damage.filter(event => event.id === 'r4').length, 1);
    }
    if (name === 'win') {
      assert.equal(state.result, 'win');
      assert.equal(history.at(-1).events.find(event => event.type === 'damage').amount, 2);
    }
  }
});

test('shot action lists include the expected round transitions and final shot', () => {
  assert.deepEqual(Shots.lists.deploy, []);
  assert.deepEqual(Shots.lists.shove, [['shove', 'r1'], ['end']]);
  assert.ok(Shots.lists.last.some(command => command[0] === 'enemy'));
  assert.deepEqual(Shots.lists.win.at(-1), ['attack', 'r4']);
});

test('print a compact summary table for capture states', () => {
  const rows = Object.keys(expected).map(name => {
    const state = Shots.replay(name).state;
    const totals = L.counts(state);
    return {
      shot: name,
      round: state.round,
      allies: totals.allies,
      raiders: totals.raiders,
      defeated: totals.defeated,
      selected: L.active(state).id,
      hp: state.units.map(unit => `${unit.id}:${unit.hp}`).join(' '),
    };
  });
  console.table(rows);
});
