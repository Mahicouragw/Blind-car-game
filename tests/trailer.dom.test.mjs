/**
 * Trailer screen in a real DOM: it mounts over the menu, offers honest
 * transport when sound is unavailable, skips back to the menu, and opens
 * itself after boot only when the production flag asks for it.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createDom } from './helpers/dom.mjs';

const env = createDom({ speech: true, audio: false });
const { document, window } = env;

const { bus } = await import('../src/core/bus.js');
const { bootApp } = await import('../src/main.js');
const { buildTrailerScreen } = await import('../src/ui/trailerScreen.js');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function newStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

function boot(opts = {}) {
  bus.clear();
  return bootApp({
    welcomeDelay: 100000,
    storage: newStorage(),
    canvas: document.getElementById('scene'),
    host: document.getElementById('screen-host'),
    overlay: document.getElementById('race-overlay'),
    liveRegion: document.getElementById('live-region'),
    gestureLayer: document.getElementById('gesture-layer'),
    ...opts,
  });
}

function labels() {
  return [...document.querySelectorAll('#screen-host button')].map((b) => b.textContent.trim());
}

function click(label) {
  const btn = [...document.querySelectorAll('#screen-host button')].find((b) =>
    b.textContent.trim().startsWith(label)
  );
  assert.ok(btn, `button "${label}" should be on screen, saw: ${labels().join(' | ')}`);
  btn.click();
  return btn;
}

async function waitFor(fn, ms = 2000) {
  const end = Date.now() + ms;
  for (;;) {
    const got = fn();
    if (got) return got;
    if (Date.now() > end) throw new Error('timed out waiting for the trailer');
    await sleep(25);
  }
}

test('the menu offers the trailer without disturbing the boot menu', () => {
  const app = boot();
  try {
    assert.equal(app.screens.current.id, 'menu');
    assert.ok(labels().join(' | ').includes('Play trailer'), 'the menu needs a Play trailer button');
  } finally {
    app.destroy();
  }
});

test('the trailer mounts over the menu with transport buttons', async () => {
  const app = boot();
  try {
    app.screens.openTrailer({ autoplay: false });
    assert.equal(app.screens.current.id, 'trailer');
    const text = labels().join(' | ');
    for (const expected of ['Pause trailer', 'Replay trailer', 'Skip trailer']) {
      assert.ok(text.includes(expected), `transport is missing "${expected}": ${text}`);
    }
    assert.ok(document.querySelector('.trailer-caption'), 'the caption line must exist');
    assert.ok(document.querySelector('.trailer-progress'), 'the progress bar must exist');
  } finally {
    app.destroy();
  }
});

test('with no sound available the trailer says so instead of failing silently', async () => {
  const app = boot();
  try {
    app.screens.openTrailer({ autoplay: true });
    const status = await waitFor(() => {
      const s = document.querySelector('.trailer-status');
      return s && /cannot play sound|Tap Play/.test(s.textContent) ? s : null;
    });
    assert.ok(status, 'the blocked state must explain itself');
  } finally {
    app.destroy();
  }
});

test('skipping the trailer returns to the menu underneath', () => {
  const app = boot();
  try {
    app.screens.openTrailer({ autoplay: false });
    assert.equal(app.screens.current.id, 'trailer');
    click('Skip trailer');
    assert.equal(app.screens.current.id, 'menu');
  } finally {
    app.destroy();
  }
});

test('the production game starts without an autoplaying trailer', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /bootApp\(\{ trailerAutoplay: false \}\)/);
  const app = boot({ trailerAutoplay: false, welcomeDelay: 10 });
  try {
    await sleep(50);
    assert.equal(app.screens.current.id, 'menu');
  } finally {
    app.destroy();
  }
});

test('the trailer opens itself after boot when the production flag is set', async () => {
  const app = boot({ trailerAutoplay: true, trailerDelay: 50 });
  try {
    assert.equal(app.screens.current.id, 'menu', 'boot still lands on the menu first');
    await waitFor(() => (app.screens.current.id === 'trailer' ? true : null));
  } finally {
    app.destroy();
  }
});

test('without the flag the trailer never opens itself', async () => {
  const app = boot();
  try {
    await sleep(150);
    assert.equal(app.screens.current.id, 'menu');
  } finally {
    app.destroy();
  }
});

/** A phone-like audio stub: unlock hangs until the first gesture frees it. */
function hangingAudio() {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  return {
    release,
    audio: {
      available: true,
      unlock: () => gate,
      ensureLoaded: async () => null,
      music: { play: async () => false, stop: () => {} },
      play: () => false,
      stopAll: () => {},
      context: null,
    },
  };
}

function stubScreens() {
  return { back() {}, openAdventList() {} };
}

test('a hung unlock cannot trap the trailer in silence', async () => {
  // The gate is never released: the pre-gesture browser, where resume() never
  // settles. The trailer must time out into its honest Tap Play state.
  const { audio } = hangingAudio();
  const screen = buildTrailerScreen({ screens: stubScreens(), speech: {}, audio, autoplay: true, onDone() {} });
  try {
    screen.onMount();
    const status = await waitFor(() => {
      const s = screen.element.querySelector('.trailer-status');
      return s && /Tap Play/.test(s.textContent) ? s : null;
    }, 4000);
    assert.ok(status, 'the timeout must fall into the honest Tap Play state');
  } finally {
    screen.destroy();
  }
});

test('the first tap frees a waiting trailer', async () => {
  const { audio, release } = hangingAudio();
  // The browser frees suspended audio on gesture; the test plays that role.
  window.addEventListener('pointerdown', () => release(true), { once: true });
  const screen = buildTrailerScreen({ screens: stubScreens(), speech: {}, audio, autoplay: true, onDone() {} });
  try {
    screen.onMount();
    await sleep(200);
    window.document.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
    const status = await waitFor(() => {
      const s = screen.element.querySelector('.trailer-status');
      return s && /Tap Play/.test(s.textContent) ? s : null;
    }, 4000);
    assert.ok(status, 'the tap must drive the trailer out of Loading');
  } finally {
    screen.destroy();
  }
});

test('a missing clip is read aloud instead of playing silence', async () => {
  // Unlocked audio, but the recording itself will not play (a failed download
  // on a slow connection): the device voice reads the caption, so a blind
  // player still hears the trailer.
  const said = [];
  const audio = {
    available: true,
    ready: true,
    unlock: async () => true,
    ensureLoaded: async () => null,
    music: { play: async () => false, stop: () => {} },
    play: () => false,
    stopAll: () => {},
    context: null,
  };
  const speech = { say: (text) => { said.push(text); } };
  const screen = buildTrailerScreen({ screens: stubScreens(), speech, audio, autoplay: true, onDone() {} });
  try {
    screen.onMount();
    await waitFor(() => (said.length > 0 ? true : null), 4000);
    assert.match(said[0], /December/, 'the opening caption is read aloud');
  } finally {
    screen.destroy();
  }
});
