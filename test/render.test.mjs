import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import L from '../game/src/logic.js';
import Shots from '../game/src/shots.js';

function fakeContext() {
  const context = {};
  const calls = [];
  const methods = [
    'save', 'restore', 'translate', 'scale', 'fillRect', 'strokeRect', 'beginPath', 'arc', 'fill', 'stroke',
    'moveTo', 'lineTo', 'closePath', 'setLineDash', 'bezierCurveTo', 'quadraticCurveTo', 'ellipse',
    'roundRect', 'rect', 'clip', 'fillText',
  ];
  for (const method of methods) {
    context[method] = (...args) => calls.push([method, ...args]);
  }
  context.measureText = () => ({ width: 0 });
  return {
    calls,
    context: new Proxy(context, {
      set(target, property, value) {
        target[property] = value;
        return true;
      },
    }),
  };
}

test('renderer paints all captures and a normal state on a recording canvas', async () => {
  const source = await readFile(new URL('../game/src/render.js', import.meta.url), 'utf8');
  const recording = fakeContext();
  const context = recording.context;
  const canvas = { width: 1280, height: 720, getContext: () => context };
  const sandbox = { BrassLogic: L, console, Math, URLSearchParams, globalThis: null };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(source, sandbox, { filename: 'render.js' });

  for (const name of Object.keys(Shots.lists)) {
    const replay = Shots.replay(name);
    assert.doesNotThrow(() => sandbox.BrassRender.render(canvas, replay.state, {
      shot: name,
      splash: replay.splash,
      targetMode: 'attack',
      inspected: L.active(replay.state),
    }), name);
  }
  assert.doesNotThrow(() => sandbox.BrassRender.render(canvas, L.initialState(), {}), 'normal state');
  assert.ok(recording.calls.length > 1000, 'board drawing should issue a substantial set of canvas commands');
  assert.ok(recording.calls.some(([method, label]) => method === 'fillText'
    && label === 'BRASSWAKE: THE LAST CAUSEWAY'));
});
