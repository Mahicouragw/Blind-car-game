/**
 * Trailer screen in a real DOM: it mounts over the menu, offers honest
 * transport when sound is unavailable, skips back to the menu, and opens
 * itself after boot only when the production flag asks for it.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createDom } from './helpers/dom.mjs';

const env = createDom({ speech: true, audio: false });
const { document } = env;

const { bus } = await import('../src/core/bus.js');
const { bootApp } = await import('../src/main.js');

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
