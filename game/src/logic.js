/* BRASSWAKE — deterministic rules. No DOM, clocks, or random numbers. */
(function (root) {
  'use strict';

  const SIZE = 8;
  const ORDER = ['scout', 'gunner', 'ram', 'r1', 'r2', 'r3', 'r4'];
  const DIRS = [[-1, 0], [0, -1], [1, 0], [0, 1]];
  const WATER = [
    '0,0', '1,0', '2,0', '3,0', '4,0', '5,0', '6,0', '7,0',
    '0,1', '7,1', '0,2', '7,2', '0,3', '7,3', '0,4', '7,4', '0,5', '7,5',
    '0,6', '1,6', '5,6', '6,6', '7,6', '0,7', '1,7', '5,7', '6,7', '7,7', '5,5',
  ];
  const STONE = ['5,1', '4,4'];

  const key = (x, y) => `${x},${y}`;
  const inside = (x, y) => x >= 0 && x < SIZE && y >= 0 && y < SIZE;
  const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

  function terrain(x, y) {
    if (!inside(x, y)) return 'edge';
    if (WATER.includes(key(x, y))) return 'water';
    return STONE.includes(key(x, y)) ? 'stone' : 'causeway';
  }

  function initialState() {
    const ally = (id, name, x, y, move, range) => ({
      id, name, team: 'ally', x, y, hp: 4, maxHp: 4, move, range,
    });
    const raider = (id, x, y) => ({
      id, name: 'Raider', team: 'raider', x, y, hp: 3, maxHp: 3, move: 2, range: 1,
    });
    return {
      round: 1,
      turn: 0,
      moved: false,
      acted: false,
      done: [],
      result: null,
      units: [
        ally('scout', 'Scout', 3, 2, 4, 1),
        ally('gunner', 'Gunner', 2, 5, 2, 3),
        ally('ram', 'Ram', 4, 3, 3, 1),
        raider('r1', 3, 1),
        raider('r2', 2, 2),
        raider('r3', 2, 4),
        raider('r4', 6, 3),
      ],
      log: ['Round 1. The last crossing must hold.'],
    };
  }

  const unit = (state, id) => state.units.find(entry => entry.id === id);
  const living = (state, team) => state.units.filter(entry => entry.hp > 0 && (!team || entry.team === team));
  const active = state => unit(state, ORDER[state.turn]);
  const at = (state, x, y) => living(state).find(entry => entry.x === x && entry.y === y);
  const passable = (state, x, y) => terrain(x, y) === 'causeway' && !at(state, x, y);

  function counts(state) {
    const allies = living(state, 'ally').length;
    const raiders = living(state, 'raider').length;
    return { allies, raiders, defeated: 4 - raiders };
  }

  function paths(state, mover, limit = mover.move) {
    const found = new Map([[key(mover.x, mover.y), []]]);
    const queue = [{ x: mover.x, y: mover.y }];
    for (let i = 0; i < queue.length; i++) {
      const point = queue[i];
      const path = found.get(key(point.x, point.y));
      if (path.length >= limit) continue;
      for (const [dx, dy] of DIRS) {
        const x = point.x + dx;
        const y = point.y + dy;
        const coordinate = key(x, y);
        if (found.has(coordinate) || !passable(state, x, y)) continue;
        found.set(coordinate, [...path, { x, y }]);
        queue.push({ x, y });
      }
    }
    return found;
  }

  // Supercover ray: cells touched at a corner count as stone cover.
  function lineOfSight(from, to) {
    let x = from.x;
    let y = from.y;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const nx = Math.abs(dx);
    const ny = Math.abs(dy);
    const sx = Math.sign(dx);
    const sy = Math.sign(dy);
    let ix = 0;
    let iy = 0;

    while (ix < nx || iy < ny) {
      const horizontal = (1 + 2 * ix) * ny;
      const vertical = (1 + 2 * iy) * nx;
      if (horizontal === vertical) {
        if (terrain(x + sx, y) === 'stone' || terrain(x, y + sy) === 'stone') return false;
        x += sx;
        y += sy;
        ix++;
        iy++;
      } else if (horizontal < vertical) {
        x += sx;
        ix++;
      } else {
        y += sy;
        iy++;
      }
      if (terrain(x, y) === 'stone') return false;
    }
    return true;
  }

  function targets(state, mode = 'attack', attacker = active(state)) {
    if (!attacker || attacker.hp <= 0) return [];
    const opposingTeam = attacker.team === 'ally' ? 'raider' : 'ally';
    return living(state, opposingTeam).filter(target => {
      if (mode === 'shove') return distance(attacker, target) === 1;
      return distance(attacker, target) <= attacker.range
        && (attacker.id !== 'gunner' || lineOfSight(attacker, target));
    });
  }

  function checkResult(state) {
    const totals = counts(state);
    if (totals.raiders === 0) state.result = 'win';
    else if (totals.allies === 0) state.result = 'lose';
  }

  function note(state, message) {
    state.log.push(message);
    if (state.log.length > 8) state.log.shift();
  }

  function damage(state, target, amount, events) {
    target.hp = Math.max(0, target.hp - amount);
    events.push({ type: 'damage', id: target.id, amount, x: target.x, y: target.y });
    if (!target.hp) events.push({ type: 'death', id: target.id, x: target.x, y: target.y });
    checkResult(state);
  }

  function requireAllyActivation(state) {
    const current = active(state);
    if (state.result || !current || current.hp <= 0 || current.team !== 'ally') {
      throw new Error('No allied activation');
    }
    return current;
  }

  function move(state, x, y) {
    const mover = requireAllyActivation(state);
    if (state.moved) throw new Error('Move already spent');
    const path = paths(state, mover).get(key(x, y));
    if (!path || !path.length) throw new Error('Unreachable destination');

    const event = { type: 'move', id: mover.id, from: { x: mover.x, y: mover.y }, path };
    mover.x = x;
    mover.y = y;
    state.moved = true;
    note(state, `${mover.name} advances ${path.length} tile${path.length === 1 ? '' : 's'}.`);
    return [event];
  }

  function action(state, mode, targetId) {
    const attacker = requireAllyActivation(state);
    const target = unit(state, targetId);
    if (state.acted) throw new Error('Action already spent');
    if (!['attack', 'shove'].includes(mode) || !targets(state, mode, attacker).includes(target)) {
      throw new Error('Illegal target');
    }

    state.acted = true;
    const events = [{
      type: mode,
      id: attacker.id,
      target: target.id,
      from: { x: attacker.x, y: attacker.y },
      to: { x: target.x, y: target.y },
      ranged: attacker.id === 'gunner' && mode === 'attack',
    }];
    if (mode === 'attack') {
      damage(state, target, 2, events);
      note(state, `${attacker.name} strikes ${target.name} for 2.`);
      return events;
    }

    const x = target.x + (target.x - attacker.x);
    const y = target.y + (target.y - attacker.y);
    const destination = terrain(x, y);
    events[0].push = { x, y };
    if (destination === 'water') {
      events.push({ type: 'splash', id: target.id, from: { x: target.x, y: target.y }, x, y, by: attacker.id });
      target.x = x;
      target.y = y;
      damage(state, target, target.hp, events);
      note(state, `${attacker.name} shoves a raider into the channel.`);
      return events;
    }

    const blocked = !passable(state, x, y);
    events[0].blocked = blocked;
    if (blocked) {
      events.push({ type: 'blocked', id: target.id, x: target.x, y: target.y });
    } else {
      events.push({ type: 'push', id: target.id, from: { x: target.x, y: target.y }, x, y });
      target.x = x;
      target.y = y;
    }
    damage(state, target, 1, events);
    note(state, blocked ? 'Shove blocked. Raider takes 1.' : 'Raider pushed back. 1 damage.');
    return events;
  }

  function advance(state) {
    if (state.result) return [];
    state.done.push(ORDER[state.turn]);
    do {
      state.turn++;
      if (state.turn === ORDER.length) {
        state.turn = 0;
        state.round++;
        state.done = [];
        note(state, `Round ${state.round}. Wardens, stand fast.`);
      }
    } while (active(state).hp <= 0);
    state.moved = false;
    state.acted = false;
    return [{ type: 'turn', id: active(state).id, round: state.round }];
  }

  function endTurn(state) {
    requireAllyActivation(state);
    return advance(state);
  }

  function intent(state, raider) {
    return living(state, 'ally')
      .sort((a, b) => distance(raider, a) - distance(raider, b)
        || ORDER.indexOf(a.id) - ORDER.indexOf(b.id))[0] || null;
  }

  function enemyStep(state) {
    const raider = active(state);
    if (state.result || !raider || raider.team !== 'raider' || raider.hp <= 0) {
      throw new Error('No raider activation');
    }

    const events = [];
    const target = intent(state, raider);
    if (distance(raider, target) > 1) {
      const destinations = [...paths(state, raider, 64).entries()]
        .filter(([coordinate]) => {
          const [x, y] = coordinate.split(',').map(Number);
          return distance({ x, y }, target) === 1;
        });
      // BFS insertion order resolves equal paths: west, north, east, south.
      destinations.sort((a, b) => a[1].length - b[1].length);
      if (destinations.length) {
        const path = destinations[0][1].slice(0, 2);
        if (path.length) {
          events.push({ type: 'move', id: raider.id, from: { x: raider.x, y: raider.y }, path });
          Object.assign(raider, path[path.length - 1]);
        }
      }
    }

    const adjacent = targets(state, 'attack', raider);
    const victim = adjacent.includes(target) ? target : adjacent[0];
    if (victim) {
      events.push({ type: 'attack', id: raider.id, target: victim.id,
        from: { x: raider.x, y: raider.y }, to: { x: victim.x, y: victim.y } });
      damage(state, victim, 2, events);
      note(state, `Raider strikes ${victim.name} for 2.`);
    } else {
      note(state, 'Raider advances on the wardens.');
    }
    events.push(...advance(state));
    return events;
  }

  function enemyPhase(state) {
    const events = [];
    while (!state.result && active(state).team === 'raider') {
      events.push(...enemyStep(state));
    }
    return events;
  }

  function apply(state, command) {
    if (command[0] === 'move') return move(state, command[1], command[2]);
    if (command[0] === 'attack' || command[0] === 'shove') return action(state, command[0], command[1]);
    if (command[0] === 'end') return endTurn(state);
    if (command[0] === 'enemy') return enemyPhase(state);
    throw new Error('Unknown command');
  }

  const api = {
    SIZE, ORDER, DIRS, WATER, STONE, key, inside, terrain, distance, initialState,
    unit, living, active, at, counts, paths, lineOfSight, targets, move, action,
    endTurn, intent, enemyStep, enemyPhase, apply,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BrassLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
