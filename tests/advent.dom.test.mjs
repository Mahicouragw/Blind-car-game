/**
 * December Stories on a real screen: tapping an open day must land in a
 * playable voiced story, never on the "declared but not playable" placeholder.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createDom } from './helpers/dom.mjs';

const env = createDom({ speech: true, audio: false });
const { document } = env;

const { bus } = await import('../src/core/bus.js');
const { bootApp } = await import('../src/main.js');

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

function click(labelPrefix) {
  const btn = [...document.querySelectorAll('#screen-host button')].find((b) =>
    b.textContent.trim().startsWith(labelPrefix)
  );
  assert.ok(btn, `button "${labelPrefix}" should be on screen`);
  btn.click();
  return btn;
}

test('december 1st opens a playable voiced story, not a placeholder', () => {
  const app = boot();
  try {
    app.screens.openAdventList();
    assert.equal(app.screens.current.id, 'advent');
    click('December 1');
    assert.equal(app.screens.current.id, 'story');
    const text = document.querySelector('#screen-host').textContent;
    assert.ok(!/not playable yet/.test(text), 'day one must be playable');
    assert.ok(/December the first/.test(text), 'the opening line renders');
    assert.ok(/December 1st\. The Lights Go Up/.test(text), 'the day is labelled, not "Chapter advent01"');
  } finally {
    app.destroy();
  }
});

test('december 1st walks to its ending and returns to the menu', () => {
  const app = boot();
  try {
    app.screens.openAdventList();
    click('December 1');
    let guard = 0;
    while (guard++ < 20) {
      const buttons = [...document.querySelectorAll('#screen-host button')];
      if (buttons.some((b) => /Return to menu/.test(b.textContent))) break;
      const choice = document.querySelector('.story-choices .ui-button-choice');
      if (choice) {
        choice.click();
        continue;
      }
      const cont = buttons.find((b) => b.textContent.trim() === 'Continue');
      if (!cont) break;
      cont.click();
    }
    const buttons = [...document.querySelectorAll('#screen-host button')];
    assert.ok(buttons.some((b) => /Return to menu/.test(b.textContent)), 'day one completes');
    click('Return to menu');
    assert.equal(app.screens.current.id, 'menu');
  } finally {
    app.destroy();
  }
});

test('december 2nd opens a playable voiced story', () => {
  // Opened directly, not through the calendar, so this holds on any date.
  const app = boot();
  try {
    app.screens.openStory('advent02');
    assert.equal(app.screens.current.id, 'story');
    const text = document.querySelector('#screen-host').textContent;
    assert.ok(!/not playable yet/.test(text), 'day two must be playable');
    assert.ok(/Rain drums on the workshop roof/.test(text), 'the opening line renders');
    assert.ok(/December 2nd\. The Cake Tin/.test(text), 'the day is labelled');
  } finally {
    app.destroy();
  }
});

test('december 3rd opens a playable voiced story', () => {
  // Opened directly, not through the calendar, so this holds on any date.
  const app = boot();
  try {
    app.screens.openStory('advent03');
    assert.equal(app.screens.current.id, 'story');
    const text = document.querySelector('#screen-host').textContent;
    assert.ok(!/not playable yet/.test(text), 'day three must be playable');
    assert.ok(/tennis ball and very serious rules/.test(text), 'the opening line renders');
    assert.ok(/December 3rd\. Six Into the Lights/.test(text), 'the day is labelled');
  } finally {
    app.destroy();
  }
});

test('december 4th opens a playable voiced story', () => {
  // Opened directly, not through the calendar, so this holds on any date.
  const app = boot();
  try {
    app.screens.openStory('advent04');
    assert.equal(app.screens.current.id, 'story');
    const text = document.querySelector('#screen-host').textContent;
    assert.ok(!/not playable yet/.test(text), 'day four must be playable');
    assert.ok(/every star it owns/.test(text), 'the opening line renders');
    assert.ok(/December 4th\. Stars Over the Harbour/.test(text), 'the day is labelled');
  } finally {
    app.destroy();
  }
});

test('december 5th opens a playable voiced story', () => {
  // Opened directly, not through the calendar, so this holds on any date.
  const app = boot();
  try {
    app.screens.openStory('advent05');
    assert.equal(app.screens.current.id, 'story');
    const text = document.querySelector('#screen-host').textContent;
    assert.ok(!/not playable yet/.test(text), 'day five must be playable');
    assert.ok(/bends around two corners/.test(text), 'the opening line renders');
    assert.ok(/December 5th\. The Longest Queue/.test(text), 'the day is labelled');
  } finally {
    app.destroy();
  }
});

test('december 6th opens a playable voiced story', () => {
  // Opened directly, not through the calendar, so this holds on any date.
  const app = boot();
  try {
    app.screens.openStory('advent06');
    assert.equal(app.screens.current.id, 'story');
    const text = document.querySelector('#screen-host').textContent;
    assert.ok(!/not playable yet/.test(text), 'day six must be playable');
    assert.ok(/moves one gear slower/.test(text), 'the opening line renders');
    assert.ok(/December 6th\. The Quiet Sunday/.test(text), 'the day is labelled');
  } finally {
    app.destroy();
  }
});

test('december 7th opens a playable voiced story', () => {
  // Opened directly, not through the calendar, so this holds on any date.
  const app = boot();
  try {
    app.screens.openStory('advent07');
    assert.equal(app.screens.current.id, 'story');
    const text = document.querySelector('#screen-host').textContent;
    assert.ok(!/not playable yet/.test(text), 'day seven must be playable');
    assert.ok(/The middle bulb is dead/.test(text), 'the opening line renders');
    assert.ok(/December 7th\. The Spare Bulb/.test(text), 'the day is labelled');
  } finally {
    app.destroy();
  }
});

test('december 8th opens a playable voiced story', () => {
  // Opened directly, not through the calendar, so this holds on any date.
  const app = boot();
  try {
    app.screens.openStory('advent08');
    assert.equal(app.screens.current.id, 'story');
    const text = document.querySelector('#screen-host').textContent;
    assert.ok(!/not playable yet/.test(text), 'day eight must be playable');
    assert.ok(/fingers on a table/.test(text), 'the opening line renders');
    assert.ok(/December 8th\. Rain in December/.test(text), 'the day is labelled');
  } finally {
    app.destroy();
  }
});

test('december 9th opens a playable voiced story', () => {
  // Opened directly, not through the calendar, so this holds on any date.
  const app = boot();
  try {
    app.screens.openStory('advent09');
    assert.equal(app.screens.current.id, 'story');
    const text = document.querySelector('#screen-host').textContent;
    assert.ok(!/not playable yet/.test(text), 'day nine must be playable');
    assert.ok(/smelling of fresh ink/.test(text), 'the opening line renders');
    assert.ok(/December 9th\. The New Calendar/.test(text), 'the day is labelled');
  } finally {
    app.destroy();
  }
});

test('december 10th opens a playable voiced story', () => {
  // Opened directly, not through the calendar, so this holds on any date.
  const app = boot();
  try {
    app.screens.openStory('advent10');
    assert.equal(app.screens.current.id, 'story');
    const text = document.querySelector('#screen-host').textContent;
    assert.ok(!/not playable yet/.test(text), 'day ten must be playable');
    assert.ok(/stretch across the road/.test(text), 'the opening line renders');
    assert.ok(/December 10th\. The Painted Banner/.test(text), 'the day is labelled');
  } finally {
    app.destroy();
  }
});

test('december 11th opens a playable voiced story', () => {
  // Opened directly, not through the calendar, so this holds on any date.
  const app = boot();
  try {
    app.screens.openStory('advent11');
    assert.equal(app.screens.current.id, 'story');
    const text = document.querySelector('#screen-host').textContent;
    assert.ok(!/not playable yet/.test(text), 'day eleven must be playable');
    assert.ok(/needs a ladder/.test(text), 'the opening line renders');
    assert.ok(/December 11th\. The Borrowed Ladder/.test(text), 'the day is labelled');
  } finally {
    app.destroy();
  }
});

test('december 12th opens a playable voiced story', () => {
  // Opened directly, not through the calendar, so this holds on any date.
  const app = boot();
  try {
    app.screens.openStory('advent12');
    assert.equal(app.screens.current.id, 'story');
    const text = document.querySelector('#screen-host').textContent;
    assert.ok(!/not playable yet/.test(text), 'day twelve must be playable');
    assert.ok(/Nobody volunteers/.test(text), 'the opening line renders');
    assert.ok(/December 12th\. The Short Straw/.test(text), 'the day is labelled');
  } finally {
    app.destroy();
  }
});

test('december 13th opens a playable voiced story with chapter art', () => {
  // Opened directly, not through the calendar, so this holds on any date.
  const app = boot();
  try {
    app.screens.openStory('advent13');
    assert.equal(app.screens.current.id, 'story');
    const host = document.querySelector('#screen-host');
    assert.ok(!/not playable yet/.test(host.textContent), 'day thirteen must be playable');
    assert.ok(/dies mid-verse/.test(host.textContent), 'the opening line renders');
    assert.ok(/December 13th\. The Carol Van/.test(host.textContent), 'the day is labelled');
    const art = host.querySelector('img.story-art');
    assert.ok(art && !art.hidden, 'the van art shows from the first scene');
    assert.ok(art.src.includes('advent13-carol-van.png'), 'opening art is the van');
    assert.ok(/fairy-lit carol van/.test(art.alt), 'the art is described for screen readers');
    click('Continue');
    click('Continue');
    click('Continue');
    click('2. ');
    const finale = host.querySelector('img.story-art');
    assert.ok(finale && !finale.hidden, 'finale art shows');
    assert.ok(finale.src.includes('advent13-singalong.png'), 'leading the carol swaps to the singalong art');
  } finally {
    app.destroy();
  }
});

test('december 14th opens with consistent cast art and swaps to the lunch scene', () => {
  const app = boot();
  try {
    app.screens.openStory('advent14');
    const host = document.querySelector('#screen-host');
    assert.ok(/December 14th\. The Half-Day/.test(host.textContent), 'the calendar title renders');
    assert.ok(/promised half-day/.test(host.textContent), 'the opening scene renders');
    const art = host.querySelector('img.story-art');
    assert.ok(art && !art.hidden, 'the opening illustration is visible');
    assert.ok(art.src.includes('advent14-halfday-workshop.png'));
    assert.ok(/Joseph, Leela and Mithin/.test(art.alt), 'the cast is described for screen readers');
    click('Continue');
    click('Continue');
    click('Continue');
    click('2. ');
    const finale = host.querySelector('img.story-art');
    assert.ok(finale.src.includes('advent14-halfday-lunch.png'), 'the alternate route switches to the lunch illustration');
    assert.ok(/Mrs. D’Souza/.test(finale.alt));
  } finally {
    app.destroy();
  }
});

test('december 15th shows the riverside Grand Hall and switches to Nila handoff art', () => {
  const app = boot();
  try {
    app.screens.openStory('advent15');
    const host = document.querySelector('#screen-host');
    assert.ok(/December 15th\. The Pay Packet/.test(host.textContent));
    assert.ok(/riverside Grand Hall/.test(host.textContent));
    let art = host.querySelector('img.story-art');
    assert.ok(art && !art.hidden);
    assert.ok(art.src.includes('advent15-paypacket-hall.png'));
    assert.ok(/high windows/.test(art.alt));
    click('Continue');
    click('Continue');
    click('Continue');
    click('1. ');
    art = host.querySelector('img.story-art');
    assert.ok(art.src.includes('advent15-paypacket-river.png'));
    assert.ok(/hands a sealed pay envelope to Nila/.test(art.alt));
  } finally {
    app.destroy();
  }
});
