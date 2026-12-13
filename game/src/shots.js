/* Every screenshot is a legal game replayed from initial deployment. */
(function (root) {
  'use strict';

  const L = typeof module !== 'undefined' && module.exports
    ? require('./logic.js')
    : root.BrassLogic;

  const opening = [
    ['shove', 'r1'],
    ['end'],
  ];
  const roundOne = [
    ['attack', 'r3'],
    ['end'],
    ['move', 2, 3],
    ['attack', 'r2'],
    ['end'],
    ['enemy'],
  ];
  const roundTwo = [
    ['attack', 'r2'],
    ['move', 4, 2],
    ['end'],
    ['attack', 'r3'],
    ['move', 2, 4],
    ['end'],
    ['move', 3, 3],
    ['attack', 'r4'],
    ['end'],
    ['enemy'],
  ];

  const lists = {
    deploy: [],
    shove: opening,
    last: [...opening, ...roundOne, ...roundTwo],
    win: [...opening, ...roundOne, ...roundTwo, ['attack', 'r4']],
  };

  function replay(name) {
    if (!lists[name]) throw new Error('Unknown shot');
    const state = L.initialState();
    const history = [];
    let splash = null;
    for (const command of lists[name]) {
      const events = L.apply(state, command);
      history.push({ command: [...command], events });
      splash = events.find(event => event.type === 'splash') || splash;
    }
    return { state, history, splash: name === 'shove' ? splash : null };
  }

  const api = { lists, replay };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BrassShots = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
