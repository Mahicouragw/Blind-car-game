import test from 'node:test';
import assert from 'node:assert/strict';
import { createDom } from './helpers/dom.mjs';
const env = createDom({ speech: true, audio: false });
const { window, document } = env;
// Enable the real phone Pointer Events input family in this DOM harness.
window.PointerEvent = window.Event;
const { bootApp } = await import('../src/main.js');
// The entry module auto-boots once. Remove that adapter before manual boots;
// clearing its bus listeners alone would leave two DOM adapters emitting.
window.vettaru?.destroy();
const { bus } = await import('../src/core/bus.js');
const { coerceSave, SAVE_KEY } = await import('../src/core/save.js');
const apps = [];
function storage() {
  const map = new Map(); return { getItem: k => map.get(k) ?? null, setItem: (k,v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
}
function boot(coins = 0) {
  bus.clear(); const store = storage();
  store.setItem(SAVE_KEY, JSON.stringify(coerceSave({ coins }).save));
  const app = bootApp({ storage: store, welcomeDelay: 100000 }); apps.push(app); return { app, store };
}
function pick(app, name) {
  const screen = app.screens.current;
  const i = screen.focusItems.findIndex(b => b.label === name);
  assert.ok(i >= 0, `${name} exists`); screen.focusRing.focusAt(i, { silent: true });
}
function start(app, area = 'ground') {
  app.screens.openEasyWorld(area);
  const screen = app.screens.current;
  assert.equal(screen.isMenu, true);
  bus.emit('gesture:doubleTap', { zone: { role: 'menu' } });
  assert.equal(screen.playing, true); return screen;
}

test('all three easy areas are reachable without a GPU and before any tutorial gate', () => {
  const { app } = boot();
  const labels = app.screens.current.focusItems.map(b => b.label);
  for (const label of ['Easy Racing Ground', 'Forest Adventure', 'City Walk']) assert.ok(labels.includes(label));
  for (const area of ['ground','forest','city']) {
    assert.doesNotThrow(() => app.screens.openEasyWorld(area));
    assert.equal(app.screens.current.id, area);
    assert.ok(app.screens.current.summary.includes('Down-left'));
  }
  app.destroy();
});

test('fuel-out menu selects Petrol; tap ANYWHERE keeps Petrol, double tap refills', () => {
  const { app, store } = boot(12); const screen = start(app);
  screen.world.state.fuel = 0.001; screen.tick(0.1);
  assert.equal(screen.isMenu, true); assert.equal(screen.focusRing.current.label, 'Petrol');
  const wrong = screen.focusItems.find(b => b.label === 'Main menu').element;
  bus.emit('gesture:tap', { zone: { role: 'menu', element: wrong } });
  assert.equal(screen.focusRing.current.label, 'Petrol'); assert.equal(app.screens.current.id, 'ground');
  bus.emit('gesture:doubleTap', { zone: { role: 'menu', element: wrong } });
  assert.equal(screen.world.state.fuel, 100); assert.equal(app.gameState.save.coins, 7);
  assert.equal(JSON.parse(store.getItem(SAVE_KEY)).coins, 7);
  assert.equal(app.screens.current.id, 'ground', 'the wrong item under the finger must never open');
  app.destroy();
});

test('swipe changes the cursor, a tap over another item does not change or activate it', () => {
  const { app } = boot(); app.screens.openEasyWorld('city');
  const screen = app.screens.current; pick(app, 'Buy healing potion');
  bus.emit('gesture:swipe', { direction: 'right', dx: 100, dy: 0, zone: { role: 'menu' } });
  assert.equal(screen.focusRing.current.label, 'Buy city coin shop');
  bus.emit('gesture:tap', { zone: { role: 'menu', element: screen.focusItems[0].element } });
  assert.equal(screen.focusRing.current.label, 'Buy city coin shop');
  assert.equal(app.gameState.save.easyWorld.shopOwned, false);
  app.destroy();
});

test('full pointer pipeline: a slow steering swipe does not stop easy cruise', () => {
  const { app } = boot(); const screen = start(app);
  const r = app.pointerBus.recognizer; let clock = 0; r.setClock(() => clock);
  r.pointerDown(1, 100, 100, screen.zone); clock = 400; r.tick();
  r.pointerMove(1, 180, 100); clock = 600; r.pointerUp(1, 220, 100);
  assert.equal(screen.world.state.speed, 12);
  assert.equal(screen.world.state.queuedTurn, 'right'); app.destroy();
});

test('full pointer pipeline: tap stops; a 3+ second hold accelerates and keeps moving', () => {
  const { app } = boot(); const screen = start(app);
  const r = app.pointerBus.recognizer; let clock = 0; r.setClock(() => clock);
  r.pointerDown(1, 100, 100, screen.zone); clock = 80; r.pointerUp(1, 100, 100);
  assert.equal(screen.world.state.speed, 0);
  clock = 700; r.tick(); r.pointerDown(1, 100, 100, screen.zone);
  clock = 3900; r.tick(); r.pointerUp(1, 100, 100);
  assert.equal(screen.world.state.speed, 20); screen.tick(0.1);
  assert.ok(screen.world.state.distance > 0); app.destroy();
});

test('full pointer pipeline: forest triple tap heals, not a menu action or sit', () => {
  const { app, store } = boot(); const screen = start(app, 'forest');
  screen.world.state.health = 50;
  const r = app.pointerBus.recognizer; let clock = 0; r.setClock(() => clock);
  for (let i = 0; i < 3; i++) {
    r.pointerDown(1, 100, 100, screen.zone); clock += 50; r.pointerUp(1,100,100); clock += 100; r.tick();
  }
  clock += 700; r.tick();
  assert.equal(screen.world.state.health, 100); assert.equal(screen.world.state.seated, false);
  assert.equal(app.gameState.save.easyWorld.potions, 2);
  assert.equal(JSON.parse(store.getItem(SAVE_KEY)).easyWorld.potions, 2);
  assert.equal(app.screens.current.id, 'forest'); app.destroy();
});

test('down-left opens an in-game menu; up-left closes it; back from play leaves', () => {
  const { app } = boot(); const screen = start(app, 'forest');
  bus.emit('gesture:swipe', { direction: 'down', dx: -80, dy: 100, zone: screen.zone });
  assert.equal(screen.isMenu, true);
  bus.emit('gesture:swipe', { direction: 'up', dx: -80, dy: -100, zone: { role: 'menu' } });
  assert.equal(screen.playing, true);
  bus.emit('key:back', {}); assert.equal(app.screens.current.id, 'menu'); app.destroy();
});

test('city shop transactions persist, forest and existing races remain linked', () => {
  const { app, store } = boot(40); app.screens.openEasyWorld('city');
  pick(app, 'Buy city coin shop'); bus.emit('gesture:doubleTap', { zone: { role: 'menu' } });
  assert.equal(app.gameState.save.coins, 15); assert.equal(app.gameState.save.easyWorld.shopOwned, true);
  pick(app, 'Buy healing potion'); bus.emit('gesture:doubleTap', { zone: { role: 'menu' } });
  assert.equal(app.gameState.save.coins, 12); assert.equal(app.gameState.save.easyWorld.potions, 4);
  assert.equal(JSON.parse(store.getItem(SAVE_KEY)).easyWorld.shopOwned, true);
  pick(app, 'Visit Forest Adventure'); bus.emit('gesture:doubleTap', { zone: { role: 'menu' } });
  assert.equal(app.screens.current.id, 'forest'); assert.equal(app.screens.current.world.inventory.potions, 4);
  app.screens.openEasyWorld('city'); pick(app, 'Enter a racing event');
  bus.emit('gesture:doubleTap', { zone: { role: 'menu' } });
  assert.equal(app.screens.current.id, 'levels'); app.destroy();
});

test('Exit and background stop all audio; foregrounding Exit never starts menu music', () => {
  const { app } = boot(); const tracks = [];
  app.audio.music.play = async name => { tracks.push(name); return true; };
  let stops = 0; const original = app.audio.stopAll.bind(app.audio);
  app.audio.stopAll = () => { stops++; original(); };
  app.screens.gotoMenu(); assert.ok(tracks.length > 0); tracks.length = 0;
  app.screens.openExit(); assert.equal(tracks.length, 0); assert.ok(stops > 0);
  window.dispatchEvent(new window.Event('pagehide'));
  assert.equal(app.audio.play('ui-click'), false);
  window.dispatchEvent(new window.Event('pageshow'));
  assert.equal(tracks.length, 0); app.destroy();
});

test('background freezes play, return opens a safe menu, wallet survives pagehide save', () => {
  const { app, store } = boot(); const screen = start(app);
  window.dispatchEvent(new window.Event('pagehide'));
  const d = screen.world.state.distance; screen.tick(0.25); assert.equal(screen.world.state.distance, d);
  window.dispatchEvent(new window.Event('pageshow')); assert.equal(screen.isMenu, true);
  screen.closeMenu(); screen.world.state.nextCoinAt = 0; screen.tick(0.1);
  assert.equal(app.gameState.save.coins, 1);
  assert.equal(JSON.parse(store.getItem(SAVE_KEY)).coins, 1); app.destroy();
});

test.after(() => { for (const app of apps) app.destroy(); env.dispose(); });

test('stationary single taps resolve from the running input clock, with no further touch', async () => {
  const { app } = boot(); const screen = start(app, 'forest');
  let taps = 0; const original = screen.world.tap;
  screen.world.tap = () => { taps++; original(); };
  const r = app.pointerBus.recognizer;
  r.pointerDown(1, 100, 100, screen.zone); r.pointerUp(1, 100, 100);
  assert.equal(taps, 0);
  await new Promise(resolve => setTimeout(resolve, 750));
  assert.equal(taps, 1, 'the idle input clock must settle a delayed single tap');
  app.destroy();
});


test('PHONE DOM sequence including pointerleave: attack, sit, heal, menu activation', () => {
  const { app } = boot(10); const screen = start(app, 'forest');
  const layer = document.getElementById('gesture-layer');
  const recognizer = app.pointerBus.recognizer;
  let clock = 0; recognizer.setClock(() => clock);
  function sample(type, x = 100) {
    const e = new window.Event(type, { bubbles: true, cancelable: true });
    for (const [k,v] of Object.entries({ pointerId:1, pointerType:'touch', isPrimary:true, clientX:x, clientY:100, button:0 })) Object.defineProperty(e,k,{value:v});
    layer.dispatchEvent(e);
  }
  function tap() { sample('pointerdown'); clock+=50; sample('pointerup'); sample('lostpointercapture'); sample('pointerout'); sample('pointerleave'); }
  function resolve() { clock+=700; recognizer.tick(); }
  screen.world.state.monster = { side:'left',health:50 };
  tap(); resolve(); assert.equal(screen.world.state.monster.health,25);
  assert.match(screen.element.querySelector('.easy-action').textContent,/Sword strike/);
  tap(); clock+=120; tap(); resolve(); assert.equal(screen.world.state.seated,true);
  assert.match(screen.element.querySelector('.easy-action').textContent,/Seated/);
  screen.world.state.health=50;
  tap(); clock+=120; tap(); clock+=120; tap(); resolve();
  assert.equal(screen.world.state.health,100); assert.equal(app.gameState.save.easyWorld.potions,2);
  assert.match(screen.element.querySelector('.easy-action').textContent,/Healed/);
  screen.openMenu(); pick(app,'Visit City Walk');
  app.pointerBus.reset(); tap(); clock+=120; tap(); resolve();
  assert.equal(app.screens.current.id,'city');
  app.destroy();
});

test('monster loot persists coins, XP, level and healing drops to the shared save', () => {
  const { app, store } = boot(); const screen = start(app,'forest');
  app.gameState.save.xp=110;
  for(let i=0;i<3;i++) {
    screen.world.state.monster={side:'right',health:25};
    screen.handleGesture('tap');
  }
  assert.equal(app.gameState.save.xp,185); assert.equal(app.gameState.save.level,2);
  assert.equal(app.gameState.save.easyWorld.potions,4);
  const restored=coerceSave(JSON.parse(store.getItem(SAVE_KEY))).save;
  assert.equal(restored.xp,185); assert.equal(restored.level,2);
  assert.equal(restored.easyWorld.potions,4); assert.ok(restored.coins>=15);
  app.destroy();
});

test('local sound controls independently change, clamp, announce and persist both volumes', () => {
  const {app,store}=boot(); app.screens.openEasyWorld('ground'); const s=app.screens.current;
  assert.equal(app.gameState.settings.musicVolume,0.2); assert.equal(app.gameState.settings.sfxVolume,0.7);
  const activate=label=>{pick(app,label);bus.emit('gesture:doubleTap',{zone:{role:'menu'}});};
  activate('Increase sound effects volume');
  assert.equal(app.gameState.settings.sfxVolume,0.75); assert.equal(app.gameState.settings.musicVolume,0.2);
  activate('Decrease music volume');
  assert.equal(app.gameState.settings.musicVolume,0.15); assert.equal(app.gameState.settings.sfxVolume,0.75);
  assert.match(window.speechSynthesis.spoken.join(' '),/music volume 15 percent/i);
  assert.equal(JSON.parse(store.getItem(SAVE_KEY)).settings.musicVolume,0.15);
  for(let i=0;i<25;i++)activate('Increase sound effects volume'); assert.equal(app.gameState.settings.sfxVolume,1);
  for(let i=0;i<25;i++)activate('Decrease music volume'); assert.equal(app.gameState.settings.musicVolume,0);
  assert.equal(s.isMenu,true); app.destroy();
});

test('multi-road junction stops safely; a swipe resumes the auto-driving route', () => {
  const {app}=boot(10); const s=start(app); s.world.state.remaining=1; s.tick(0.1);
  assert.equal(s.playing,true); assert.equal(s.isMenu,false); assert.equal(s.world.state.speed,0);
  assert.equal(s.world.state.waitingAtJunction,true);
  assert.match(window.speechSynthesis.spoken.join(' '),/Junction. Stopped safely. Junction now. Choose left, straight, or right/);
  s.world.swipe('up'); s.tick(0.1);
  assert.equal(s.playing,true); assert.equal(s.world.state.waitingAtJunction,false);
  assert.equal(s.world.state.speed,12); assert.equal(s.world.state.leg,2);
  assert.equal(app.gameState.save.coins,10); app.destroy();
});

test('keyboard C selects straight at an Easy Racing Ground junction', () => {
  const {app}=boot(); const s=start(app);
  bus.emit('key:down',{action:'chooseStraight',code:'KeyC'});
  assert.equal(s.world.state.queuedTurn,'straight');
  assert.match(window.speechSynthesis.spoken.join(' '),/Straight selected/);
  app.destroy();
});

test('PHONE horn: second press held >1s, release never stops or accelerates; single tap still brakes', () => {
  const {app}=boot(); const s=start(app); let starts=0,stops=0;
  app.audio.horn.start=()=>{starts++;return true;}; app.audio.horn.stop=()=>{stops++;};
  const r=app.pointerBus.recognizer; let clock=0;r.setClock(()=>clock);
  r.pointerDown(1,100,100,s.zone);clock+=50;r.pointerUp(1,100,100);
  assert.equal(s.world.state.speed,0,'first contact retains immediate safety braking');
  clock+=100;r.pointerDown(1,100,100,s.zone);
  assert.equal(s.world.state.speed,12,'compound second press restores cruise');
  clock+=950;r.tick();assert.equal(starts,0);
  clock+=100;r.tick();assert.equal(starts,1);assert.equal(s.world.state.holding,false);
  s.tick(0.1);assert.equal(s.world.state.speed,12);
  clock+=2500;r.tick();s.tick(0.25);assert.equal(s.world.state.speed,12,'horn is not >3s acceleration');
  r.pointerUp(1,100,100);assert.equal(s.world.state.speed,12,'horn release does not apply 1–2s stop');
  assert.ok(stops>0);clock+=700;r.tick();
  r.pointerDown(1,100,100,s.zone);clock+=50;r.pointerUp(1,100,100);
  assert.equal(s.world.state.speed,0,'independent single tap stops');app.destroy();
});

test('horn cancellation and pagehide stop the recorded loop, without accelerating on return', () => {
  const {app}=boot();const s=start(app);let stops=0;
  app.audio.horn.start=()=>true;app.audio.horn.stop=()=>{stops++;};
  const r=app.pointerBus.recognizer;let clock=0;r.setClock(()=>clock);
  r.pointerDown(1,100,100,s.zone);clock+=50;r.pointerUp(1,100,100);clock+=100;
  r.pointerDown(1,100,100,s.zone);clock+=1100;r.tick();
  const before=stops;r.pointerCancel(1);assert.ok(stops>before);
  window.dispatchEvent(new window.Event('pagehide'));const d=s.world.state.distance;s.tick(0.25);
  assert.equal(s.world.state.distance,d);
  window.dispatchEvent(new window.Event('pageshow'));assert.equal(s.isMenu,true);
  assert.equal(s.world.state.holding,false);app.destroy();
});

test('city shop entry through the real pointer pipeline: swipe the side, tap to confirm', () => {
  const { app } = boot(10); const screen = start(app, 'city');
  screen.world.state.distance = 21; screen.world.state.maxDistance = 21; screen.world.state.nextCoinAt = 100;
  screen.world.pressStart(); screen.tick(0.1); screen.world.pressEnd(100);
  assert.equal(screen.world.state.pendingShop, 'potion');
  const r = app.pointerBus.recognizer; let clock = 0; r.setClock(() => clock);
  // Swipe LEFT toward the shop: down, drag left, lift.
  r.pointerDown(1, 300, 400, screen.zone); clock += 100;
  r.pointerMove(1, 220, 400); clock += 100;
  r.pointerUp(1, 200, 400); r.tick();
  assert.equal(screen.world.state.confirmShop, 'potion');
  // Tap to confirm (a delayed-tap zone: resolve the window first).
  r.pointerDown(1, 100, 100, screen.zone); clock += 50; r.pointerUp(1, 100, 100);
  clock += 700; r.tick();
  assert.equal(screen.world.state.inShop, 'potion');
  assert.match(screen.element.querySelector('.easy-action').textContent, /Entering the potion shop/);
  app.destroy();
});

test('keyboard S walks backward when standing still, and toggles back', () => {
  const { app } = boot(); const screen = start(app, 'forest');
  assert.equal(screen.world.state.backward, false);
  screen.handleKey('down', { action: 'brake' });
  assert.equal(screen.world.state.backward, true);
  assert.match(screen.element.querySelector('.easy-action').textContent, /Walking backward/);
  screen.handleKey('down', { action: 'accelerate' });
  screen.tick(1); // cannot go back past the start
  assert.equal(screen.world.state.distance, 0);
  assert.equal(screen.world.state.speed, 0);
  screen.handleKey('down', { action: 'brake' });
  assert.equal(screen.world.state.backward, false, 'S toggles back to forward');
  app.destroy();
});

test('walking through the gates travels for real: city to forest and back', () => {
  const { app } = boot(); const screen = start(app, 'city');
  screen.world.state.distance = 134; screen.world.state.maxDistance = 134;
  screen.handleGesture('swipe', { direction: 'up' });
  assert.equal(app.screens.current.id, 'forest');
  assert.match(screen.element.querySelector('.easy-action').textContent, /North Gate road/);
  bus.emit('gesture:doubleTap', { zone: { role: 'menu' } });
  const forest = app.screens.current;
  assert.equal(forest.playing, true);
  forest.handleGesture('swipe', { direction: 'up' });
  assert.equal(app.screens.current.id, 'city');
  app.destroy();
});

test('forest fights switch to the fighting playlist and restore it after', () => {
  const { app } = boot(); const screen = start(app, 'forest');
  const tracks = [];
  const off = bus.on('scene:music', (p) => tracks.push(p.track));
  screen.world.state.distance = 23.8; screen.world.state.maxDistance = 23.8; screen.world.state.nextCoinAt = 100000;
  screen.world.pressStart(); screen.tick(0.5);
  assert.ok(screen.world.state.monster, 'a creature spawns');
  assert.equal(tracks[tracks.length - 1], 'music-mood-fighting');
  screen.world.state.monster.health = 25; screen.handleGesture('tap', {});
  screen.tick(0.1);
  assert.equal(screen.world.state.monster, null);
  assert.equal(tracks[tracks.length - 1], 'music-story-family');
  off(); app.destroy();
});

test('the Christmas fair opens directly and its gate returns to the city', () => {
  const { app } = boot(); app.screens.openEasyWorld('christmas');
  const screen = app.screens.current;
  assert.equal(screen.title, 'Christmas Bolt Fair');
  bus.emit('gesture:doubleTap', { zone: { role: 'menu' } });
  assert.equal(screen.playing, true);
  assert.match(screen.world.describe(), /Starlight walk: 0 of 160 metres/);
  screen.world.state.distance = 2;
  screen.handleGesture('swipe', { direction: 'up' });
  assert.equal(app.screens.current.id, 'city');
  app.destroy();
});
