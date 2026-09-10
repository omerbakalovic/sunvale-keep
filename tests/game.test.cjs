const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

// Run the real game logic without starting the renderer or exposing debug APIs in production.
function game(level = 0) {
  const nodes = new Map();
  const document = { activeElement: null, getElementById: node };
  function node(id) {
    if (!nodes.has(id)) {
      const classes = new Set();
      nodes.set(id, {
        width: 1280, height: 720, style: {}, dataset: {}, textContent: '', innerHTML: '', disabled: false,
        classList: {
          add: (...names) => names.forEach(name => classes.add(name)),
          remove: (...names) => names.forEach(name => classes.delete(name)),
          contains: name => classes.has(name),
          toggle: (name, force) => { const on = force ?? !classes.has(name); on ? classes.add(name) : classes.delete(name); return on; }
        },
        setAttribute(name, value) { this[name] = value; },
        getContext: () => ({}),
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
        querySelector: selector => node(id + selector), querySelectorAll: () => [],
        addEventListener() {}, focus() { document.activeElement = this; }
      });
    }
    return nodes.get(id);
  }
  const context = vm.createContext({ document, Image: class {}, Math, performance: { now: () => 0 },
    localStorage: { getItem: () => null, setItem() {} }, setTimeout: () => 0, clearTimeout() {},
    window: { AudioContext: class { state = 'running'; } }
  });
  const source = readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');
  const bootstrap = /  configureLevel\(activeLevelIndex\);resetState\(\);bindEvents\(\);renderCampaign\(\);updateBest\(\);requestAnimationFrame\(loop\);/;
  assert.match(source, bootstrap);
  vm.runInContext(source.replace(bootstrap, `
    soundEnabled = false;
    configureLevel(${level}); resetState();
    globalThis.game = { get state() { return state; }, slots, ui,
      startWave, update, updateHud, updateTowers, resetState, togglePause, handlePointerDown };
  `), context);
  return context.game;
}

test('preparation waits indefinitely; first wave is manual and gives no repeatable gold bonus', () => {
  const g = game(); g.state.started = true;
  const coins = g.state.coins;
  g.update(60);
  assert.equal(g.state.preparing, true);
  assert.equal(g.state.waveActive, false);
  assert.equal(g.state.elapsed, 0);
  g.startWave();
  assert.equal(g.state.preparing, false);
  assert.equal(g.state.waveActive, true);
  assert.equal(g.state.coins, coins);
  g.startWave();
  assert.equal(g.state.coins, coins);
});

test('later waves retain automatic countdown and proportional early gold', () => {
  const g = game(); g.state.started = true; g.state.preparing = false; g.state.waveIndex = 1;
  g.state.intermission = 7.5;
  const coins = g.state.coins;
  g.startWave(); assert.equal(g.state.coins, coins + 15);
  const automatic = game(); automatic.state.started = true; automatic.state.preparing = false;
  automatic.state.intermission = .01;
  automatic.update(.02);
  assert.equal(automatic.state.waveActive, true);
  assert.equal(automatic.state.coins, 260);
});

test('air priority switches away from a ground target and falls back when no air target is in range', () => {
  const g = game(1);
  const slot = g.slots[7];
  slot.tower = { type: 'archer', level: 1, cooldown: 10, anim: 0, targetPriority: 'air' };
  const ground = { type: 'sprout', x: slot.x + 15, y: slot.y, distance: 600, routeId: 0 };
  const air = { type: 'harpy', x: slot.x + 50, y: slot.y, distance: 400, routeId: 0 };
  g.state.enemies = [ground, air]; slot.tower.target = ground;
  g.updateTowers(.01); assert.equal(slot.tower.target, air);
  air.x = slot.x + 1000;
  g.updateTowers(.01); assert.equal(slot.tower.target, ground);
  air.x = slot.x + 50; slot.tower.type = 'bomb'; slot.tower.target = null;
  g.updateTowers(.01); assert.equal(slot.tower.target, ground);
});

test('wave progress includes enemies waiting to spawn and those still alive', () => {
  const g = game(); g.state.started = true; g.startWave();
  g.updateHud(); assert.equal(g.ui.waveProgress['aria-valuenow'], '0');
  g.state.spawnQueue = [{ type: 'sprout' }, { wait: .75 }];
  g.state.enemies = [{ type: 'sprout' }, { type: 'sprout', dead: true }];
  g.updateHud();
  assert.match(g.ui.wavePreview.textContent, /1 na mapi · 1 dolazi · 2 preostalo/);
  assert.equal(g.ui.waveProgress['aria-valuenow'], '86');
});

test('pause freezes the battle and restart returns to preparation', () => {
  const g = game(); g.state.started = true; g.startWave(); g.togglePause(true);
  const queueLength = g.state.spawnQueue.length;
  g.update(5);
  assert.equal(g.state.spawnQueue.length, queueLength);
  assert.equal(g.ui.startWave.disabled, true);
  g.togglePause(false); assert.equal(g.state.paused, false);
  g.resetState(); assert.equal(g.state.preparing, true); assert.equal(g.state.waveIndex, 0);
});

test('an enemy on a build pad cannot steal the build click', () => {
  const g = game(1); g.state.started = true;
  const slot = g.slots[7];
  g.state.enemies = [{ type: 'sprout', x: slot.x, y: slot.y, radius: 14, hp: 60, maxHp: 60 }];
  g.handlePointerDown({ clientX: slot.x, clientY: slot.y, pointerType: 'mouse', button: 0, preventDefault() {} });
  assert.equal(g.state.selectedSlot, slot);
  assert.equal(g.state.inspectedEnemy, null);
});
