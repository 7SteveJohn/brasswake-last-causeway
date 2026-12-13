(function (root) {
  'use strict';

  const L = root.BrassLogic;
  const R = root.BrassRender;
  const Shots = root.BrassShots;
  const canvas = document.getElementById('battlefield');
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  let state;
  let model = { targetMode: null, inspected: null, hover: null, splash: null };
  let locked = false;
  let animationIds = [];

  function paint() {
    R.render(canvas, state, model);
  }

  function clearAnimation() {
    for (const id of animationIds) {
      clearTimeout(id);
      cancelAnimationFrame(id);
    }
    animationIds = [];
  }

  function reset() {
    clearAnimation();
    locked = false;
    model = {
      targetMode: shot ? 'attack' : null,
      inspected: null,
      hover: null,
      splash: null,
      shot,
      event: null,
    };
    if (shot) {
      const replay = Shots.replay(shot);
      state = replay.state;
      model.splash = replay.splash;
      model.inspected = L.active(state);
      window.__shotReady = false;
      paint();
      window.__shotReady = true;
      return;
    }
    state = L.initialState();
    model.inspected = L.active(state);
    paint();
  }

  function pulse(events) {
    if (!events || !events.length) {
      paint();
      return;
    }
    locked = true;
    let index = 0;

    function animateNext() {
      if (index >= events.length) {
        locked = false;
        model.event = null;
        model.progress = 0;
        model.splash = null;
        paint();
        return;
      }

      const event = events[index++];
      const duration = event.type === 'move' ? 520
        : ['attack', 'damage', 'splash'].includes(event.type) ? 440 : 220;
      model.event = event;
      if (event.type === 'splash') model.splash = event;
      const started = performance.now();

      function frame(now) {
        model.progress = Math.min(1, (now - started) / duration);
        paint();
        if (model.progress < 1) {
          animationIds.push(requestAnimationFrame(frame));
        } else {
          animationIds.push(setTimeout(animateNext, 95));
        }
      }
      animationIds.push(requestAnimationFrame(frame));
    }
    animateNext();
  }

  function command(action) {
    if (locked || state.result) return;
    try {
      model.targetMode = null;
      let events = L.apply(state, action);
      if (action[0] === 'end' && !state.result
          && L.active(state) && L.active(state).team === 'raider') {
        events = events.concat(L.enemyPhase(state));
      }
      model.inspected = L.active(state);
      pulse(events);
    } catch (error) {
      state.log.push(error.message);
      if (state.log.length > 8) state.log.shift();
      paint();
    }
  }

  function pointerPosition(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * canvas.width / bounds.width,
      y: (event.clientY - bounds.top) * canvas.height / bounds.height,
    };
  }

  function boardCell(event) {
    const point = pointerPosition(event);
    const column = Math.floor((point.x - 40) / 75);
    const row = Math.floor((point.y - 104) / 75);
    if (column < 0 || column >= L.SIZE || row < 0 || row >= L.SIZE) return null;
    return { x: column, y: row };
  }

  function activatePanelButton(event) {
    const { x, y } = pointerPosition(event);
    if (x < 744 || x >= 1236 || y < 340 || y >= 385) return false;
    const index = Math.floor((x - 744) / 166);
    if (index === 0) model.targetMode = 'attack';
    if (index === 1) model.targetMode = 'shove';
    if (index === 2) command(['end']);
    paint();
    return true;
  }

  canvas.addEventListener('mousemove', event => {
    model.hover = boardCell(event);
    paint();
  });
  canvas.addEventListener('mouseleave', () => {
    model.hover = null;
    paint();
  });

  canvas.addEventListener('click', event => {
    if (locked) return;
    if (activatePanelButton(event)) return;
    const cell = boardCell(event);
    if (!cell) {
      const point = pointerPosition(event);
      if (state.result && point.x > 760 && point.y > 440 && point.y < 650) reset();
      return;
    }

    const clicked = L.at(state, cell.x, cell.y);
    if (clicked) {
      model.inspected = clicked;
      const current = L.active(state);
      if (model.targetMode && clicked.team === 'raider' && current
          && L.targets(state, model.targetMode, current).includes(clicked)) {
        command([model.targetMode, clicked.id]);
      } else {
        paint();
      }
      return;
    }

    const current = L.active(state);
    if (!model.targetMode && current?.team === 'ally'
        && L.paths(state, current).has(L.key(cell.x, cell.y))) {
      command(['move', cell.x, cell.y]);
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'r') {
      reset();
      return;
    }
    if (locked || state.result) return;
    if (event.key === 'Escape') {
      model.targetMode = null;
      paint();
    } else if (event.key === '1') {
      model.targetMode = 'attack';
      paint();
    } else if (event.key === '2') {
      model.targetMode = 'shove';
      paint();
    } else if (event.key === 'Enter') {
      command(['end']);
    }
  });

  document.getElementById('restart').addEventListener('click', event => {
    event.stopPropagation();
    reset();
  });
  reset();
})(window);
