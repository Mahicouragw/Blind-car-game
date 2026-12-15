#!/usr/bin/env node
/**
 * Render the December Stories music: gentle, situation-matched beds, one per
 * story as the month unfolds.
 *
 * Same honesty contract as the other render scripts: deterministic, seeded,
 * original, licence-clean by construction. If real studio recordings are
 * supplied later they replace these files one-for-one - the manifest keys
 * stay the same.
 *
 * Output: 22050 Hz 16-bit mono WAV, loop-ready (equal-power crossfaded tail).
 *
 * Usage: node scripts/render-advent-audio.mjs
 */

import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, '..');
const SR = 22050;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function writeWav(samples, path) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return writeFile(path, buf);
}

function normalize(samples, peak = 0.6) {
  let max = 0;
  for (const v of samples) max = Math.max(max, Math.abs(v));
  if (max < 1e-6) return samples;
  const g = peak / max;
  return samples.map((v) => v * g);
}

function countClipped(samples) {
  let n = 0;
  for (const v of samples) if (Math.abs(v) >= 0.999) n++;
  return n;
}

/** Equal-power crossfade of the tail into the head so the file loops cleanly. */
function loopify(samples, fadeSec = 3) {
  const fade = Math.floor(fadeSec * SR);
  const n = samples.length;
  const out = samples.slice();
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    const a = Math.cos((k * Math.PI) / 2);
    const b = Math.sin((k * Math.PI) / 2);
    out[i] = out[i] * b + out[n - fade + i] * a;
  }
  return out.slice(0, n - fade);
}

const NOTE = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98,
};

/** One music-box note: bright strike, long silvery decay. */
function addMusicBox(out, at, freq, gain, decay = 2.2) {
  const start = Math.floor(at * SR);
  const len = Math.floor(decay * 2.2 * SR);
  for (const [ratio, amp] of [[1, 1], [3.98, 0.18], [9.16, 0.06], [11.9, 0.03]]) {
    const f = freq * ratio;
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const env = Math.exp(-t / (decay / (1 + ratio * 0.35)));
      phase += (2 * Math.PI * f) / SR;
      const idx = start + i;
      if (idx >= 0 && idx < out.length) out[idx] += Math.sin(phase) * gain * amp * env;
    }
  }
}

/** Soft low pad chord with a slow swell. */
function addPad(out, at, dur, freqs, gain) {
  const start = Math.floor(at * SR);
  const len = Math.floor(dur * SR);
  let lp = 0;
  // Deterministic spread, not Math.random: the same script must render the same bytes.
  const phases = freqs.map((_, i) => (i / freqs.length) * Math.PI * 2);
  for (let i = 0; i < len; i++) {
    const k = i / len;
    const env = Math.sin(Math.PI * Math.min(1, Math.max(0, k))) ** 0.7;
    let v = 0;
    for (let p = 0; p < freqs.length; p++) {
      phases[p] += (2 * Math.PI * freqs[p]) / SR;
      const saw = (((phases[p] / Math.PI) % 2) + 2) % 2 - 1;
      v += saw;
    }
    v /= freqs.length;
    lp += 0.05 * (v - lp);
    const idx = start + i;
    if (idx >= 0 && idx < out.length) out[idx] += lp * gain * env;
  }
}

/** Felt-soft bass note on the waltz downbeat. */
function addBass(out, at, freq, gain, dur = 0.7) {
  const start = Math.floor(at * SR);
  const len = Math.floor(dur * SR);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    phase += (2 * Math.PI * freq) / SR;
    const env = Math.exp(-t / 0.28) * Math.min(1, i / (0.008 * SR));
    const idx = start + i;
    if (idx >= 0 && idx < out.length) out[idx] += (Math.sin(phase) * 0.8 + Math.sin(phase * 2) * 0.2) * gain * env;
  }
}

/**
 * Day 1 "The Lights Go Up": a slow music-box waltz in C major for a bright
 * December morning in the workshop. An original twelve-bar melody over warm
 * pads, with a felt bass on each downbeat. Deliberately gentle - it sits
 * under dialogue, never over it.
 */
function renderAdventMorning() {
  const beat = 0.72;
  const bars = 12;
  const total = bars * 3 * beat + 4;
  const out = new Array(Math.floor(total * SR)).fill(0);

  // Bar roots and pad chords: C F C G | C F C G | Am F C G | C F C C.
  const prog = [
    ['C3', ['C3', 'E3', 'G3']], ['F3', ['F3', 'A3', 'C4']], ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'D4']],
    ['C3', ['C3', 'E3', 'G3']], ['F3', ['F3', 'A3', 'C4']], ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'D4']],
    ['A3', ['A3', 'C4', 'E4']], ['F3', ['F3', 'A3', 'C4']], ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'D4']],
  ];
  // One melody note per beat, ending where it begins so the loop breathes.
  const melody = [
    'E5', 'G5', 'A5', 'A5', 'G5', 'E5', 'D5', 'E5', 'G5', 'G5', 'E5', 'D5',
    'E5', 'G5', 'C6', 'A5', 'G5', 'E5', 'D5', 'E5', 'D5', 'B4', 'D5', 'G5',
    'A5', 'G5', 'E5', 'F5', 'E5', 'D5', 'E5', 'D5', 'C5', 'D5', 'B4', 'G4',
  ];
  prog.forEach(([bass, chord], bar) => {
    const t = bar * 3 * beat;
    addBass(out, t, NOTE[bass], 0.16);
    addPad(out, t, 3 * beat + 0.4, chord.map((n) => NOTE[n]), 0.055);
    for (let b = 0; b < 3; b++) {
      const note = melody[bar * 3 + b];
      // Beat one a touch brighter, the melody's high point sings a little.
      const g = note === 'C6' ? 0.22 : b === 0 ? 0.19 : 0.16;
      addMusicBox(out, t + b * beat, NOTE[note], g);
    }
  });
  // A breath of high sparkle where the loop turns over.
  addMusicBox(out, bars * 3 * beat - 1.2, NOTE.E6, 0.1);
  addMusicBox(out, bars * 3 * beat - 0.4, NOTE.G6, 0.08);
  return normalize(loopify(out, 3), 0.45);
}

/**
 * Day 2 "The Cake Tin": rain on the roof, cake on the bench, night settling
 * over the workshop. A slower, lower companion to the morning waltz - eight
 * bars in 4/4, warm low pads under a sparse music-box melody with room to
 * breathe between notes. Gentle enough to sit under dialogue.
 */
function renderAdventEvening() {
  const beat = 0.85;
  const bars = 8;
  const total = bars * 4 * beat + 4;
  const out = new Array(Math.floor(total * SR)).fill(0);
  const LOW = { A2: 110.0, F2: 87.31, C3: 130.81, G2: 98.0 };

  // Bar roots and pad chords: Am F C G | Am F C C.
  const prog = [
    ['A2', ['A3', 'C4', 'E4']], ['F2', ['F3', 'A3', 'C4']],
    ['C3', ['C3', 'E3', 'G3']], ['G2', ['G3', 'B3', 'D4']],
    ['A2', ['A3', 'C4', 'E4']], ['F2', ['F3', 'A3', 'C4']],
    ['C3', ['C3', 'E3', 'G3']], ['C3', ['C3', 'E3', 'G3']],
  ];
  // Sparse melody: two notes a bar, space between, resolving home.
  const melody = [
    ['E5', null, 'A5', null], ['A5', null, 'G5', null],
    ['G5', null, 'E5', null], ['D5', null, 'B4', null],
    ['C6', null, 'A5', null], ['G5', null, 'E5', null],
    ['D5', null, 'E5', null], ['C5', null, null, null],
  ];
  prog.forEach(([bass, chord], bar) => {
    const t = bar * 4 * beat;
    addBass(out, t, LOW[bass], 0.12);
    addPad(out, t, 4 * beat + 0.5, chord.map((n) => NOTE[n]), 0.05);
    melody[bar].forEach((note, b) => {
      if (!note) return;
      addMusicBox(out, t + b * beat, NOTE[note], note === 'C6' ? 0.17 : 0.14);
    });
  });
  // A breath of sparkle where the loop turns over.
  addMusicBox(out, bars * 4 * beat - 1.0, NOTE.E6, 0.08);
  return normalize(loopify(out, 3), 0.4);
}

/**
 * Day 3 "Six Into the Lights": street cricket on a bright December morning.
 * A faster, bouncier companion to the first two beds - eight bright bars in
 * 4/4 with a hopping bass, a playful music-box melody and a soft shaker on
 * the offbeats. Sunny, but still gentle enough to sit under dialogue.
 */
function renderAdventPlay() {
  const beat = 0.55;
  const bars = 8;
  const total = bars * 4 * beat + 3;
  const out = new Array(Math.floor(total * SR)).fill(0);
  const rand = mulberry32(20261203);

  const prog = [
    ['C3', ['C3', 'E3', 'G3']], ['C3', ['C3', 'E3', 'G3']],
    ['F3', ['F3', 'A3', 'C4']], ['C3', ['C3', 'E3', 'G3']],
    ['G3', ['G3', 'B3', 'D4']], ['F3', ['F3', 'A3', 'C4']],
    ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'C4']],
  ];
  const melody = [
    ['E5', 'G5', 'A5', 'G5'], ['E5', 'D5', 'C5', null],
    ['F5', 'A5', 'G5', 'F5'], ['E5', 'G5', 'E5', 'D5'],
    ['D5', 'G5', 'B5', 'A5'], ['G5', 'F5', 'E5', 'D5'],
    ['C5', 'E5', 'G5', 'E5'], ['D5', 'B4', 'C5', null],
  ];
  const shaker = (at, gain) => {
    const start = Math.floor(at * SR);
    const len = Math.floor(0.06 * SR);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const v = rand() * 2 - 1;
      lp += 0.5 * (v - lp);
      const hp = v - lp;
      const idx = start + i;
      if (idx >= 0 && idx < out.length) {
        out[idx] += hp * gain * Math.exp(-i / (0.018 * SR));
      }
    }
  };
  prog.forEach(([bass, chord], bar) => {
    const t = bar * 4 * beat;
    addBass(out, t, NOTE[bass], 0.14);
    addBass(out, t + 2 * beat, NOTE[bass] * 1.5, 0.09);
    addPad(out, t, 4 * beat + 0.3, chord.map((n) => NOTE[n]), 0.045);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], 0.13, 1.4);
    });
    for (let b = 0; b < 4; b++) shaker(t + b * beat + beat / 2, 0.05);
  });
  addMusicBox(out, bars * 4 * beat - 0.8, NOTE.G6, 0.07);
  return normalize(loopify(out, 2.5), 0.42);
}

/**
 * Day 4 "Stars Over the Harbour": a power cut, a walk to the water, and a sky
 * full of stars. The quietest bed yet - six slow airy bars with low warm pads
 * under a sparse high melody, plus soft star-twinkles scattered over the top
 * like the sky itself. Made to disappear under night dialogue.
 */
function renderAdventNight() {
  const beat = 0.9;
  const bars = 6;
  const total = bars * 4 * beat + 4;
  const out = new Array(Math.floor(total * SR)).fill(0);
  const rand = mulberry32(20261204);

  const prog = [
    ['C3', ['C3', 'E3', 'G3']], ['A3', ['A3', 'C4', 'E4']],
    ['F3', ['F3', 'A3', 'C4']], ['G3', ['G3', 'B3', 'D4']],
    ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'D4']],
  ];
  const melody = [
    ['G5', null, null, null], ['A5', null, null, 'E6'],
    ['G5', null, 'E5', null], ['D5', null, null, null],
    ['E5', null, 'G5', null], ['C6', null, null, null],
  ];
  prog.forEach(([bass, chord], bar) => {
    const t = bar * 4 * beat;
    addBass(out, t, NOTE[bass], 0.1);
    addPad(out, t, 4 * beat + 0.6, chord.map((n) => NOTE[n]), 0.05);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], 0.13, 2.5);
    });
  });
  // Star twinkles: soft high blips scattered over the whole loop.
  const stars = ['E6', 'G6', 'C6', 'D6', 'A5', 'E6', 'G6', 'B5'];
  for (let k = 0; k < 16; k++) {
    const at = rand() * (bars * 4 * beat);
    addMusicBox(out, at, NOTE[stars[k % stars.length]], 0.045 + rand() * 0.03, 1.0);
  }
  return normalize(loopify(out, 3), 0.38);
}

/**
 * Day 5 "The Longest Queue": shuffling forward outside Ismail's bakery,
 * forty minutes for plum cake. A lilting 6/8 street sway - hopping bass on
 * beats one and four, a cheerful music-box tune and a soft shaker keeping
 * the shuffle honest. Patient, sunny, and quietly funny.
 */
function renderAdventStreet() {
  const beat = 0.5;
  const beats = 6;
  const bars = 8;
  const total = bars * beats * beat + 3;
  const out = new Array(Math.floor(total * SR)).fill(0);
  const rand = mulberry32(20261205);

  const prog = [
    ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'D4']],
    ['A3', ['A3', 'C4', 'E4']], ['F3', ['F3', 'A3', 'C4']],
    ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'D4']],
    ['F3', ['F3', 'A3', 'C4']], ['C3', ['C3', 'E3', 'G3']],
  ];
  const melody = [
    ['E5', null, 'G5', null, 'A5', null], ['G5', null, 'B5', null, 'A5', null],
    ['A5', null, 'G5', null, 'E5', null], ['F5', null, 'E5', null, 'D5', null],
    ['E5', null, 'G5', null, 'C6', null], ['B5', null, 'A5', null, 'G5', null],
    ['A5', null, 'G5', null, 'F5', null], ['E5', null, 'D5', null, 'C5', null],
  ];
  const shaker = (at, gain) => {
    const start = Math.floor(at * SR);
    const len = Math.floor(0.06 * SR);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const v = rand() * 2 - 1;
      lp += 0.5 * (v - lp);
      const hp = v - lp;
      const idx = start + i;
      if (idx >= 0 && idx < out.length) {
        out[idx] += hp * gain * Math.exp(-i / (0.018 * SR));
      }
    }
  };
  prog.forEach(([bass, chord], bar) => {
    const t = bar * beats * beat;
    addBass(out, t, NOTE[bass], 0.13);
    addBass(out, t + 3 * beat, NOTE[bass] * 1.5, 0.08);
    addPad(out, t, beats * beat + 0.3, chord.map((n) => NOTE[n]), 0.045);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], 0.13, 1.4);
    });
    for (let b = 0; b < beats; b++) {
      if (b % 3 !== 0) shaker(t + b * beat + beat / 2, 0.04);
    }
  });
  addMusicBox(out, bars * beats * beat - 0.8, NOTE.G6, 0.07);
  return normalize(loopify(out, 2.5), 0.42);
}

/**
 * Day 6 "The Quiet Sunday": the workshop gate stays shut and the whole street
 * moves one gear slower. A slow warm hymn in 4/4 - long low chords, whole-note
 * melody, no shaker, nothing hurrying anywhere. The calmest bed in December,
 * made for naps and slow polishing.
 */
function renderAdventSunday() {
  const beat = 1.0;
  const beats = 4;
  const bars = 6;
  const total = bars * beats * beat + 4;
  const out = new Array(Math.floor(total * SR)).fill(0);

  const prog = [
    ['C3', ['C3', 'E3', 'G3']], ['F3', ['F3', 'A3', 'C4']],
    ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'D4']],
    ['C3', ['C3', 'E3', 'G3']], ['C3', ['C3', 'E3', 'G3']],
  ];
  const melody = [
    ['E5', null, null, null], ['F5', null, null, null],
    ['E5', null, 'D5', null], ['D5', null, null, null],
    ['E5', null, 'G5', null], ['C5', null, null, null],
  ];
  prog.forEach(([bass, chord], bar) => {
    const t = bar * beats * beat;
    addBass(out, t, NOTE[bass], 0.1, 1.2);
    addPad(out, t, beats * beat + 0.8, chord.map((n) => NOTE[n]), 0.05);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], 0.12, 2.8);
    });
  });
  return normalize(loopify(out, 3), 0.38);
}

/**
 * Day 7 "The Spare Bulb": rummaging through the workshop's drawer of spare
 * everything. A curious hopping tune in 4/4 - music-box melody jumping like
 * a torch beam, soft rummage-ticks on the offbeats, and a low bass keeping
 * the search honest. Nosy, hopeful, and quietly funny.
 */
function renderAdventSearch() {
  const beat = 0.45;
  const beats = 4;
  const bars = 8;
  const total = bars * beats * beat + 3;
  const out = new Array(Math.floor(total * SR)).fill(0);
  const rand = mulberry32(20261207);

  const prog = [
    ['C3', ['C3', 'E3', 'G3']], ['F3', ['F3', 'A3', 'C4']],
    ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'D4']],
    ['A3', ['A3', 'C4', 'E4']], ['F3', ['F3', 'A3', 'C4']],
    ['G3', ['G3', 'B3', 'D4']], ['C3', ['C3', 'E3', 'G3']],
  ];
  const melody = [
    ['E5', 'G5', 'E5', 'C5'], ['F5', 'A5', 'F5', 'C5'],
    ['E5', 'G5', 'A5', 'G5'], ['D5', 'G5', 'B5', 'G5'],
    ['A5', 'C6', 'A5', 'E5'], ['F5', 'A5', 'G5', 'E5'],
    ['D5', 'G5', 'B5', 'A5'], ['G5', 'E5', 'D5', 'C5'],
  ];
  const tick = (at, gain) => {
    const start = Math.floor(at * SR);
    const len = Math.floor(0.04 * SR);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const v = rand() * 2 - 1;
      lp += 0.6 * (v - lp);
      const hp = v - lp;
      const idx = start + i;
      if (idx >= 0 && idx < out.length) {
        out[idx] += hp * gain * Math.exp(-i / (0.012 * SR));
      }
    }
  };
  prog.forEach(([bass, chord], bar) => {
    const t = bar * beats * beat;
    addBass(out, t, NOTE[bass], 0.11);
    addPad(out, t, beats * beat + 0.3, chord.map((n) => NOTE[n]), 0.04);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], 0.12, 1.2);
    });
    for (let b = 0; b < beats; b++) {
      if (rand() < 0.6) tick(t + b * beat + beat / 2, 0.035);
    }
  });
  addMusicBox(out, bars * beats * beat - 0.7, NOTE.G6, 0.07);
  return normalize(loopify(out, 2.5), 0.42);
}

/**
 * Day 8 "Rain in December": rain drumming on the workshop roof while the crew
 * shelters inside. Soft minor-key chords in 4/4, a gentle falling melody, and
 * a bed of rain-patter ticks scattered thick like drops on tin. Cosy, grey,
 * and quietly musical.
 */
function renderAdventRain() {
  const beat = 0.55;
  const beats = 4;
  const bars = 8;
  const total = bars * beats * beat + 3;
  const out = new Array(Math.floor(total * SR)).fill(0);
  const rand = mulberry32(20261208);

  const prog = [
    ['A3', ['A3', 'C4', 'E4']], ['F3', ['F3', 'A3', 'C4']],
    ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'D4']],
    ['A3', ['A3', 'C4', 'E4']], ['F3', ['F3', 'A3', 'C4']],
    ['G3', ['G3', 'B3', 'D4']], ['A3', ['A3', 'C4', 'E4']],
  ];
  const melody = [
    ['A5', null, 'G5', null], ['F5', null, 'E5', null],
    ['E5', null, 'D5', null], ['D5', null, 'B4', null],
    ['C5', null, 'D5', null], ['F5', null, 'E5', null],
    ['D5', null, 'B4', null], ['A4', null, null, null],
  ];
  const drop = (at, gain) => {
    const start = Math.floor(at * SR);
    const len = Math.floor(0.03 * SR);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const v = rand() * 2 - 1;
      lp += 0.7 * (v - lp);
      const hp = v - lp;
      const idx = start + i;
      if (idx >= 0 && idx < out.length) {
        out[idx] += hp * gain * Math.exp(-i / (0.008 * SR));
      }
    }
  };
  prog.forEach(([bass, chord], bar) => {
    const t = bar * beats * beat;
    addBass(out, t, NOTE[bass], 0.09);
    addPad(out, t, beats * beat + 0.3, chord.map((n) => NOTE[n]), 0.045);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], 0.11, 1.8);
    });
  });
  const rainLen = Math.floor(bars * beats * beat * SR);
  for (let i = 0; i < rainLen; i += Math.floor(SR * 0.045)) {
    if (rand() < 0.75) drop(i / SR, 0.02 + rand() * 0.02);
  }
  return normalize(loopify(out, 2.5), 0.4);
}

/**
 * Day 9 "The New Calendar": fresh ink, blank squares, a whole year waiting.
 * A bright hopeful tune in 3/4 - waltzing bass, rising music-box melody, and
 * soft page-turn swishes between phrases. Crisp, forward-looking, full of
 * promise.
 */
function renderAdventPages() {
  const beat = 0.5;
  const beats = 3;
  const bars = 9;
  const total = bars * beats * beat + 3;
  const out = new Array(Math.floor(total * SR)).fill(0);
  const rand = mulberry32(20261209);

  const prog = [
    ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'D4']],
    ['A3', ['A3', 'C4', 'E4']], ['F3', ['F3', 'A3', 'C4']],
    ['C3', ['C3', 'E3', 'G3']], ['F3', ['F3', 'A3', 'C4']],
    ['G3', ['G3', 'B3', 'D4']], ['C3', ['C3', 'E3', 'G3']],
    ['C3', ['C3', 'E3', 'G3']],
  ];
  const melody = [
    ['E5', 'G5', 'C6'], ['B5', 'G5', 'D5'],
    ['A5', 'C6', 'E6'], ['A5', 'F5', 'C5'],
    ['E5', 'G5', 'A5'], ['F5', 'A5', 'C6'],
    ['B5', 'G5', 'D6'], ['C6', 'G5', 'E5'],
    ['C5', null, null],
  ];
  const swish = (at, gain) => {
    const start = Math.floor(at * SR);
    const len = Math.floor(0.25 * SR);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const v = rand() * 2 - 1;
      lp += 0.15 * (v - lp);
      const idx = start + i;
      if (idx >= 0 && idx < out.length) {
        const k = i / len;
        out[idx] += lp * gain * Math.sin(Math.PI * k);
      }
    }
  };
  prog.forEach(([bass, chord], bar) => {
    const t = bar * beats * beat;
    addBass(out, t, NOTE[bass], 0.11);
    addPad(out, t, beats * beat + 0.3, chord.map((n) => NOTE[n]), 0.04);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], 0.12, 1.6);
    });
    if (bar % 3 === 2) swish(t + beats * beat - 0.3, 0.05);
  });
  return normalize(loopify(out, 2.5), 0.42);
}

/**
 * Day 10 "The Painted Banner": the whole street out painting one long banner.
 * A jaunty 2/4 parade - oom-pah bass, a whistling-bright tune, and a snappy
 * little drum keeping the painters in step. Colourful, communal, and proud.
 */
function renderAdventParade() {
  const beat = 0.42;
  const beats = 4;
  const bars = 8;
  const total = bars * beats * beat + 3;
  const out = new Array(Math.floor(total * SR)).fill(0);
  const rand = mulberry32(20261210);

  const prog = [
    ['C3', ['C3', 'E3', 'G3']], ['C3', ['C3', 'E3', 'G3']],
    ['G3', ['G3', 'B3', 'D4']], ['G3', ['G3', 'B3', 'D4']],
    ['F3', ['F3', 'A3', 'C4']], ['C3', ['C3', 'E3', 'G3']],
    ['G3', ['G3', 'B3', 'D4']], ['C3', ['C3', 'E3', 'G3']],
  ];
  const melody = [
    ['E5', 'G5', 'C6', 'G5'], ['A5', 'G5', 'E5', 'D5'],
    ['D5', 'G5', 'B5', 'G5'], ['A5', 'G5', 'D5', 'B4'],
    ['C5', 'F5', 'A5', 'F5'], ['E5', 'G5', 'C6', 'G5'],
    ['B5', 'G5', 'D5', 'G5'], ['C5', 'E5', 'G5', 'C6'],
  ];
  const drum = (at, gain, tone) => {
    const start = Math.floor(at * SR);
    const len = Math.floor(0.12 * SR);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      phase += (2 * Math.PI * tone * (1 - i / (len * 2))) / SR;
      const idx = start + i;
      if (idx >= 0 && idx < out.length) {
        out[idx] += Math.sin(phase) * gain * Math.exp(-i / (0.03 * SR));
      }
    }
  };
  prog.forEach(([bass, chord], bar) => {
    const t = bar * beats * beat;
    for (let b = 0; b < beats; b++) {
      addBass(out, t + b * beat, b % 2 === 0 ? NOTE[bass] : NOTE[bass] * 1.5, 0.09);
      drum(t + b * beat, b % 2 === 0 ? 0.11 : 0.07, b % 2 === 0 ? 150 : 110);
    }
    addPad(out, t, beats * beat + 0.2, chord.map((n) => NOTE[n]), 0.035);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], 0.11, 1.1);
    });
  });
  return normalize(loopify(out, 2.5), 0.42);
}

/**
 * Day 11 "The Borrowed Ladder": rung by rung up to hang the banner high.
 * A climbing tune in 4/4 - the melody steps upward bar by bar like feet on
 * rungs, with soft wooden knocks marking each step. Upward, careful, and
 * quietly triumphant at the top.
 */
function renderAdventClimb() {
  const beat = 0.48;
  const beats = 4;
  const bars = 8;
  const total = bars * beats * beat + 3;
  const out = new Array(Math.floor(total * SR)).fill(0);
  const rand = mulberry32(20261211);

  const prog = [
    ['C3', ['C3', 'E3', 'G3']], ['D3', ['D3', 'F3', 'A3']],
    ['E3', ['E3', 'G3', 'B3']], ['F3', ['F3', 'A3', 'C4']],
    ['G3', ['G3', 'B3', 'D4']], ['A3', ['A3', 'C4', 'E4']],
    ['G3', ['G3', 'B3', 'D4']], ['C3', ['C3', 'E3', 'G3']],
  ];
  const melody = [
    ['C5', 'D5', 'E5', 'G5'], ['D5', 'F5', 'A5', 'F5'],
    ['E5', 'G5', 'B5', 'G5'], ['F5', 'A5', 'C6', 'A5'],
    ['G5', 'B5', 'D6', 'B5'], ['A5', 'C6', 'E6', 'C6'],
    ['B5', 'G5', 'D5', 'G5'], ['C6', 'G5', 'E5', 'C5'],
  ];
  const knock = (at, gain) => {
    const start = Math.floor(at * SR);
    const len = Math.floor(0.09 * SR);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      phase += (2 * Math.PI * 180 * (1 - i / (len * 3))) / SR;
      const idx = start + i;
      if (idx >= 0 && idx < out.length) {
        out[idx] += (Math.sin(phase) * 0.7 + (rand() * 2 - 1) * 0.1) * gain * Math.exp(-i / (0.02 * SR));
      }
    }
  };
  prog.forEach(([bass, chord], bar) => {
    const t = bar * beats * beat;
    addBass(out, t, NOTE[bass], 0.1);
    addPad(out, t, beats * beat + 0.3, chord.map((n) => NOTE[n]), 0.038);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], 0.12, 1.4);
    });
    for (let b = 0; b < beats; b += 2) knock(t + b * beat, 0.06);
  });
  addMusicBox(out, bars * beats * beat - 0.7, NOTE.G6, 0.07);
  return normalize(loopify(out, 2.5), 0.42);
}

/**
 * Day 12 "The Short Straw": three straws in a fist, one short, nobody
 * breathing. A tiptoeing tune in 5/4 - plucked low notes, a melody that
 * hesitates then dares, and a held breath of silence before each phrase
 * lands. Tense, funny, and over in a heartbeat.
 */
function renderAdventLots() {
  const beat = 0.42;
  const beats = 5;
  const bars = 8;
  const total = bars * beats * beat + 3;
  const out = new Array(Math.floor(total * SR)).fill(0);

  const prog = [
    ['C3', ['C3', 'E3', 'G3']], ['A3', ['A3', 'C4', 'E4']],
    ['F3', ['F3', 'A3', 'C4']], ['G3', ['G3', 'B3', 'D4']],
    ['C3', ['C3', 'E3', 'G3']], ['A3', ['A3', 'C4', 'E4']],
    ['F3', ['F3', 'A3', 'C4']], ['C3', ['C3', 'E3', 'G3']],
  ];
  const melody = [
    ['E5', null, 'G5', null, 'A5'], [null, 'A5', null, 'G5', null],
    ['F5', null, 'A5', null, 'G5'], [null, 'G5', null, 'B5', null],
    ['C6', null, 'B5', null, 'A5'], [null, 'A5', null, 'E5', null],
    ['F5', null, 'E5', null, 'D5'], [null, 'C5', null, null, null],
  ];
  prog.forEach(([bass, chord], bar) => {
    const t = bar * beats * beat;
    addBass(out, t, NOTE[bass], 0.1);
    addBass(out, t + 3 * beat, NOTE[bass] * 1.5, 0.07);
    addPad(out, t, beats * beat + 0.3, chord.map((n) => NOTE[n]), 0.035);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], 0.12, 1.3);
    });
  });
  addMusicBox(out, bars * beats * beat - 0.8, NOTE.G6, 0.07);
  return normalize(loopify(out, 2.5), 0.42);
}

/**
 * Day 13 "The Carol Van": a fairy-lit van rolling through dusk with a choir
 * aboard. A rolling 4/4 carol - rocking bass, a singable stepwise tune, and
 * sleigh-bell ticks on every beat. Warm, rolling, made for singing along.
 */
function renderAdventCarol() {
  const beat = 0.46;
  const beats = 4;
  const bars = 8;
  const total = bars * beats * beat + 3;
  const out = new Array(Math.floor(total * SR)).fill(0);
  const rand = mulberry32(20261213);

  const prog = [
    ['C3', ['C3', 'E3', 'G3']], ['F3', ['F3', 'A3', 'C4']],
    ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'D4']],
    ['A3', ['A3', 'C4', 'E4']], ['F3', ['F3', 'A3', 'C4']],
    ['G3', ['G3', 'B3', 'D4']], ['C3', ['C3', 'E3', 'G3']],
  ];
  const melody = [
    ['E5', 'F5', 'G5', 'A5'], ['A5', 'G5', 'F5', 'E5'],
    ['F5', 'E5', 'D5', 'E5'], ['D5', 'B4', 'D5', 'G5'],
    ['A5', 'G5', 'A5', 'C6'], ['A5', 'F5', 'A5', 'G5'],
    ['F5', 'G5', 'A5', 'B5'], ['C6', 'G5', 'E5', 'C5'],
  ];
  const bell = (at, gain) => {
    const start = Math.floor(at * SR);
    const len = Math.floor(0.09 * SR);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      phase += (2 * Math.PI * 4200) / SR;
      const idx = start + i;
      if (idx >= 0 && idx < out.length) {
        out[idx] += Math.sin(phase) * gain * Math.exp(-i / (0.02 * SR));
      }
    }
  };
  prog.forEach(([bass, chord], bar) => {
    const t = bar * beats * beat;
    addBass(out, t, NOTE[bass], 0.1);
    addBass(out, t + 2 * beat, NOTE[bass] * 1.5, 0.07);
    addPad(out, t, beats * beat + 0.3, chord.map((n) => NOTE[n]), 0.04);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], 0.12, 1.5);
    });
    for (let b = 0; b < beats; b++) bell(t + b * beat, 0.028);
  });
  addMusicBox(out, bars * beats * beat - 0.8, NOTE.G6, 0.07);
  return normalize(loopify(out, 2.5), 0.42);
}

/**
 * Day 14 "The Half-Day": a light, unhurried workshop waltz as the crew
 * finishes one last repair before noon. Warm pads and a sparse, rising
 * music-box phrase keep the bed hopeful without crowding the voices.
 */
function renderAdventHalfDay() {
  const beat = 0.62;
  const beats = 3;
  const bars = 8;
  const total = bars * beats * beat + 3;
  const out = new Array(Math.floor(total * SR)).fill(0);
  const prog = [
    ['C3', ['C3', 'E3', 'G3']], ['F3', ['F3', 'A3', 'C4']],
    ['A3', ['A3', 'C4', 'E4']], ['G3', ['G3', 'B3', 'D4']],
    ['C3', ['C3', 'E3', 'G3']], ['F3', ['F3', 'A3', 'C4']],
    ['G3', ['G3', 'B3', 'D4']], ['C3', ['C3', 'E3', 'G3']],
  ];
  const melody = [
    ['E5', null, 'G5'], ['A5', null, 'G5'],
    ['E5', null, 'C6'], ['B5', null, 'G5'],
    ['E5', null, 'G5'], ['A5', null, 'F5'],
    ['D5', null, 'B4'], ['C5', null, null],
  ];
  prog.forEach(([bass, chord], bar) => {
    const t = bar * beats * beat;
    addBass(out, t, NOTE[bass], 0.09, 0.9);
    addPad(out, t, beats * beat + 0.35, chord.map((n) => NOTE[n]), 0.038);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], note === 'C6' ? 0.14 : 0.11, 1.6);
    });
  });
  addMusicBox(out, bars * beats * beat - 0.7, NOTE.E6, 0.055, 1.2);
  return normalize(loopify(out, 2.5), 0.36);
}

/**
 * Day 15 "The Pay Packet": a slow river-side waltz for a tall, warm hall.
 * Open chords and a soft music-box line leave ample space for the Grand Hall
 * voice treatment; no foley or synthetic sound-effect layers are used.
 */
function renderAdventPayPacket() {
  const beat = 0.68;
  const beats = 3;
  const bars = 8;
  const total = bars * beats * beat + 3;
  const out = new Array(Math.floor(total * SR)).fill(0);
  const prog = [
    ['A3', ['A3', 'C4', 'E4']], ['F3', ['F3', 'A3', 'C4']],
    ['C3', ['C3', 'E3', 'G3']], ['G3', ['G3', 'B3', 'D4']],
    ['A3', ['A3', 'C4', 'E4']], ['F3', ['F3', 'A3', 'C4']],
    ['G3', ['G3', 'B3', 'D4']], ['C3', ['C3', 'E3', 'G3']],
  ];
  const melody = [
    ['E5', null, 'A5'], ['G5', null, 'F5'],
    ['E5', null, 'G5'], ['D5', null, 'B4'],
    ['C6', null, 'A5'], ['G5', null, 'E5'],
    ['D5', null, 'B4'], ['C5', null, null],
  ];
  prog.forEach(([bass, chord], bar) => {
    const t = bar * beats * beat;
    addBass(out, t, NOTE[bass], 0.075, 1.1);
    addPad(out, t, beats * beat + 0.45, chord.map((n) => NOTE[n]), 0.032);
    melody[bar].forEach((note, b) => {
      if (note) addMusicBox(out, t + b * beat, NOTE[note], note === 'C6' ? 0.10 : 0.085, 2.0);
    });
  });
  addMusicBox(out, bars * beats * beat - 0.9, NOTE.E6, 0.04, 1.5);
  return normalize(loopify(out, 2.5), 0.32);
}

const JOBS = [
  ['advent-morning', 'music/advent-morning.wav', renderAdventMorning],
  ['advent-evening', 'music/advent-evening.wav', renderAdventEvening],
  ['advent-play', 'music/advent-play.wav', renderAdventPlay],
  ['advent-night', 'music/advent-night.wav', renderAdventNight],
  ['advent-street', 'music/advent-street.wav', renderAdventStreet],
  ['advent-sunday', 'music/advent-sunday.wav', renderAdventSunday],
  ['advent-search', 'music/advent-search.wav', renderAdventSearch],
  ['advent-rain', 'music/advent-rain.wav', renderAdventRain],
  ['advent-pages', 'music/advent-pages.wav', renderAdventPages],
  ['advent-parade', 'music/advent-parade.wav', renderAdventParade],
  ['advent-climb', 'music/advent-climb.wav', renderAdventClimb],
  ['advent-lots', 'music/advent-lots.wav', renderAdventLots],
  ['advent-carol', 'music/advent-carol.wav', renderAdventCarol],
  ['advent-halfday', 'music/advent-halfday.wav', renderAdventHalfDay],
  ['advent-paypacket', 'music/advent-paypacket.wav', renderAdventPayPacket],
];

// Render only named beds when requested, so extending the calendar never
// rewrites the previously approved and mixed tracks.
const requested = new Set(process.argv.slice(2));
const jobs = requested.size ? JOBS.filter(([name]) => requested.has(name)) : JOBS;
if (requested.size && jobs.length !== requested.size) {
  throw new Error(`Unknown advent music job: ${[...requested].filter((name) => !JOBS.some(([job]) => job === name)).join(', ')}`);
}

const report = [];
for (const [name, rel, render] of jobs) {
  const samples = render();
  const path = resolve(ROOT, 'assets/audio', rel);
  await mkdir(dirname(path), { recursive: true });
  await writeWav(samples, path);
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  report.push(`${name}: ${(samples.length / SR).toFixed(1)}s, peak ${peak.toFixed(2)}, ${countClipped(samples)} clipped`);
}
console.log(report.join('\n'));
