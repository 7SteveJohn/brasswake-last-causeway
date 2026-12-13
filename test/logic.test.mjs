import test from 'node:test';
import assert from 'node:assert/strict';
import L from '../game/src/logic.js';

test('the fixed chart contains only two stone blocks and a non-walkable waterway', () => {
  assert.equal(L.STONE.length, 2);
  assert.equal(L.terrain(5, 1), 'stone');
  assert.equal(L.terrain(4, 4), 'stone');
  assert.equal(L.terrain(3, 0), 'water');
  assert.equal(L.terrain(3, 2), 'causeway');
});

test('movement finds legal paths around water, stone, and occupied units', () => {
  const state = L.initialState();
  const scout = L.active(state);
  const moves = L.paths(state, scout);
  assert.ok(moves.has('3,3'));
  assert.ok(!moves.has('5,1'));
  assert.ok(!moves.has('3,1'));

  const event = L.move(state, 3, 3)[0];
  assert.equal(event.path.length, 1);
  assert.deepEqual([scout.x, scout.y], [3, 3]);
  assert.throws(() => L.move(state, 4, 3), /Move already spent/);
});

test('attacks enforce range and stone blocks Gunner line of sight', () => {
  const state = L.initialState();
  const gunner = L.unit(state, 'gunner');
  gunner.x = 3;
  gunner.y = 5;
  const raider = L.unit(state, 'r4');

  raider.x = 4;
  raider.y = 3;
  assert.ok(!L.targets(state, 'attack', gunner).includes(raider));
  raider.x = 3;
  raider.y = 3;
  assert.ok(L.targets(state, 'attack', gunner).includes(raider));
  raider.x = 3;
  raider.y = 1;
  assert.ok(!L.targets(state, 'attack', gunner).includes(raider));
});

test('shove into water defeats immediately; blocked shove damages and holds position', () => {
  const state = L.initialState();
  L.unit(state, 'r1').y = 1;
  const splash = L.action(state, 'shove', 'r1');
  assert.ok(splash.some(event => event.type === 'splash'));
  assert.equal(L.unit(state, 'r1').hp, 0);
  assert.equal(L.counts(state).defeated, 1);

  const blocked = L.initialState();
  L.unit(blocked, 'scout').x = 2;
  L.unit(blocked, 'scout').y = 2;
  L.unit(blocked, 'r1').x = 3;
  L.unit(blocked, 'r1').y = 2;
  L.unit(blocked, 'ram').x = 4;
  L.unit(blocked, 'ram').y = 2;
  const feedback = L.action(blocked, 'shove', 'r1');
  assert.ok(feedback.some(event => event.type === 'blocked'));
  assert.deepEqual([L.unit(blocked, 'r1').x, L.unit(blocked, 'r1').y], [3, 2]);
  assert.equal(L.unit(blocked, 'r1').hp, 2);
});

test('fixed turn order skips dead slots and completes rounds deterministically', () => {
  const state = L.initialState();
  L.unit(state, 'r1').hp = 0;
  assert.equal(L.active(state).id, 'scout');
  L.endTurn(state);
  L.endTurn(state);
  L.endTurn(state);
  assert.equal(L.active(state).id, 'r2');
  assert.equal(state.round, 1);
  L.enemyStep(state);
  assert.equal(L.active(state).id, 'r3');
});

test('intent tie breaks by ally turn order and enemy phase is deterministic', () => {
  const state = L.initialState();
  const raider = L.unit(state, 'r4');
  raider.x = 3;
  raider.y = 3;
  L.unit(state, 'scout').x = 2;
  L.unit(state, 'scout').y = 3;
  L.unit(state, 'gunner').x = 4;
  L.unit(state, 'gunner').y = 3;
  assert.equal(L.intent(state, raider).id, 'scout');

  const first = L.initialState();
  const second = L.initialState();
  first.turn = 3;
  second.turn = 3;
  assert.deepEqual(L.enemyStep(first), L.enemyStep(second));
  assert.deepEqual(first, second);
});

test('victory, defeat, and restart state are explicit', () => {
  const victory = L.initialState();
  L.action(victory, 'shove', 'r1');
  for (const id of ['r2', 'r3', 'r4']) L.unit(victory, id).hp = 0;
  L.unit(victory, 'r2').hp = 1;
  victory.acted = false;
  L.action(victory, 'attack', 'r2');
  assert.equal(victory.result, 'win');

  const defeat = L.initialState();
  L.unit(defeat, 'gunner').hp = 0;
  L.unit(defeat, 'ram').hp = 0;
  L.unit(defeat, 'scout').hp = 2;
  L.unit(defeat, 'r1').x = 3;
  L.unit(defeat, 'r1').y = 3;
  defeat.turn = 3;
  L.enemyStep(defeat);
  assert.equal(defeat.result, 'lose');

  const restarted = L.initialState();
  assert.equal(restarted.round, 1);
  assert.equal(restarted.result, null);
  assert.equal(L.active(restarted).id, 'scout');
});

test('a full legal deterministic game reaches a terminal result', () => {
  const state = L.initialState();
  let activations = 0;
  while (!state.result && activations++ < 80) {
    const current = L.active(state);
    if (current.team === 'raider') {
      L.enemyStep(state);
      continue;
    }

    const attack = L.targets(state, 'attack', current)[0];
    const shove = L.targets(state, 'shove', current)[0];
    if (attack) {
      L.action(state, 'attack', attack.id);
    } else if (shove) {
      L.action(state, 'shove', shove.id);
    } else {
      let best = null;
      for (const enemy of L.living(state, 'raider')) {
        for (const [coordinate, path] of L.paths(state, current)) {
          const [x, y] = coordinate.split(',').map(Number);
          const score = L.distance({ x, y }, enemy) + path.length / 100;
          if (!best || score < best.score) best = { x, y, score };
        }
      }
      if (best && (best.x !== current.x || best.y !== current.y)) L.move(state, best.x, best.y);
      const target = L.targets(state, 'attack', current)[0] || L.targets(state, 'shove', current)[0];
      if (target) {
        const mode = L.targets(state, 'attack', current).includes(target) ? 'attack' : 'shove';
        L.action(state, mode, target.id);
      }
    }

    if (!state.result) L.endTurn(state);
    if (!state.result && L.active(state).team === 'raider') L.enemyPhase(state);
  }
  assert.ok(state.result, 'game should terminate within 80 activations');
  assert.ok(['win', 'lose'].includes(state.result));
});
