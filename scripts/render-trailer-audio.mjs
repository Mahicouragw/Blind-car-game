#!/usr/bin/env node
/**
 * Render the December Stories trailer audio: one epic music arc, one deep
 * cinematic boom, and one sleigh-bell sparkle motif.
 *
 * Same honesty contract as scripts/render-cinematic-audio.mjs: deterministic,
 * seeded, original, licence-clean by construction. If real studio recordings
 * are supplied later they replace these files one-for-one - the manifest keys
 * stay the same.
 *
 * Output: 22050 Hz 16-bit mono WAV.
 *
 * Usage: node scripts/render-trailer-audio.mjs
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

function addTone(out, { freq, freqEnd = null, at, dur, gain, type = 'sine', rand = null }) {
  const start = Math.floor(at * SR);
  const len = Math.floor(dur * SR);
  let phase = 0;
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const k = i / len;
    const f = freqEnd == null ? freq : freq + (freqEnd - freq) * k;
    phase += (2 * Math.PI * f) / SR;
    let v;
    if (type === 'square') v = Math.sign(Math.sin(phase)) * 0.6;
    else if (type === 'saw') v = (((phase / Math.PI) % 2) + 2) % 2 - 1;
    else if (type === 'noise') v = (rand?.() ?? Math.random()) * 2 - 1;
    else v = Math.sin(phase);
    // Gentle attack/decay envelope so stacked layers never click.
    const env = Math.min(1, i / (0.01 * SR)) * Math.min(1, (len - i) / (0.05 * SR));
    const idx = start + i;
    if (idx >= 0 && idx < out.length) {
      if (type === 'saw' || type === 'square') {
        lp += 0.08 * (v - lp); // cheap lowpass: pad, not buzz
        out[idx] += lp * gain * env;
      } else {
        out[idx] += v * gain * env;
      }
    }
  }
}

/** Deep taiko-style drum hit: pitched thump plus skin noise. */
function addTaiko(out, at, gain, base = 82, rand) {
  addTone(out, { freq: base, freqEnd: base * 0.45, at, dur: 0.5, gain: gain * 0.9, rand });
  addTone(out, { freq: 0, at, dur: 0.09, gain: gain * 0.35, type: 'noise', rand });
}

/** Bright metallic bell partial stack with a fast decay. */
function addBell(out, at, freq, gain, dur = 0.7, rand) {
  const partials = [
    [1, 1],
    [2.76, 0.4],
    [5.4, 0.22],
    [8.9, 0.1],
  ];
  for (const [ratio, amp] of partials) {
    addTone(out, { freq: freq * ratio, at, dur: dur / (1 + ratio * 0.25), gain: gain * amp, rand });
  }
}

/**
 * The epic trailer arc, ~52 seconds in D minor. A low pulse with sparse war
 * drums, then driving drums with a rising string pad, then full brass-style
 * stabs under a soaring line, then one huge final hit that resolves into
 * Christmas bells. The trailer's five voice lines sit on top of this.
 */
function renderTrailerMusic() {
  const dur = 52;
  const out = new Array(Math.floor(dur * SR)).fill(0);
  const rand = mulberry32(20251201);
  const D = 73.42; // D2

  // Bed drone: three detuned lows for the whole arc, swelling in sections.
  for (const [mult, g] of [[1, 0.05], [1.5, 0.035], [2.02, 0.03]]) {
    addTone(out, { freq: D * mult, at: 0, dur: dur - 1, gain: g, rand });
  }
  // Section A (0-12s): heartbeat pulse and sparse taiko, quiet.
  for (let b = 0; b < 12; b++) {
    addTone(out, { freq: 55, freqEnd: 40, at: b * 1.0, dur: 0.32, gain: b % 4 === 0 ? 0.3 : 0.18, rand });
    if (b % 4 === 2) addTaiko(out, b * 1.0 + 0.5, 0.25, 98, rand);
  }
  // Section B (12-28s): driving taiko, rising pad, snare-ish noise ticks.
  for (let t = 12; t < 28; t += 0.5) {
    addTaiko(out, t, t % 2 < 0.5 ? 0.4 : 0.28, 82, rand);
    if (t % 1 >= 0.5) addTone(out, { freq: 0, at: t + 0.25, dur: 0.12, gain: 0.1, type: 'noise', rand });
  }
  const padChords = [146.83, 174.61, 196.0, 196.0]; // Dm F Gm Gm, one per 4s
  padChords.forEach((root, i) => {
    for (const [iv, g] of [[1, 0.06], [1.189, 0.05], [1.498, 0.05]]) {
      addTone(out, { freq: root * iv, at: 12 + i * 4, dur: 4.4, gain: g, type: 'saw', rand });
    }
  });
  // Section C (28-44s): full drums, brass stabs, soaring line.
  for (let t = 28; t < 44; t += 0.5) {
    addTaiko(out, t, 0.5, 73.42, rand);
    addTone(out, { freq: 0, at: t + 0.25, dur: 0.14, gain: 0.14, type: 'noise', rand });
  }
  const stabs = [28, 30, 32, 34, 36, 38, 40, 42];
  stabs.forEach((t, i) => {
    const root = [146.83, 146.83, 174.61, 196.0, 174.61, 146.83, 130.81, 146.83][i];
    for (const [iv, g] of [[1, 0.09], [1.189, 0.07], [1.498, 0.08], [2, 0.05]]) {
      addTone(out, { freq: root * iv, at: t, dur: 1.4, gain: g, type: 'square', rand });
    }
  });
  // Soaring hero line over the stabs.
  const line = [293.66, 349.23, 440.0, 392.0, 349.23, 293.66, 329.63, 293.66];
  line.forEach((f, i) => {
    addTone(out, { freq: f, at: 28 + i * 2, dur: 2.1, gain: 0.12, type: 'saw', rand });
    addTone(out, { freq: f * 2, at: 28 + i * 2, dur: 2.1, gain: 0.04, rand });
  });
  // Riser noise into the final hit.
  for (let t = 40; t < 44; t += 0.1) {
    addTone(out, { freq: 0, at: t, dur: 0.2, gain: 0.05 + (t - 40) * 0.06, type: 'noise', rand });
  }
  // Final hit at 44s: sub drop, taiko stack, full chord, then bells resolve.
  addTone(out, { freq: 70, freqEnd: 28, at: 44, dur: 3.0, gain: 0.65, rand });
  addTaiko(out, 44, 0.6, 65, rand);
  addTaiko(out, 44.02, 0.5, 82, rand);
  for (const [iv, g] of [[1, 0.16], [1.189, 0.12], [1.498, 0.14], [2, 0.1], [2.378, 0.06]]) {
    addTone(out, { freq: 146.83 * iv, at: 44, dur: 5.5, gain: g, type: 'saw', rand });
  }
  // Christmas bell resolve: D5 A5 F5 D5, soft and bright.
  [587.33, 440.0, 349.23, 293.66].forEach((f, i) => {
    addBell(out, 45.5 + i * 0.55, f, 0.16, 1.6, rand);
  });
  // Tail: last bell shimmer and silence-friendly fade.
  addBell(out, 48.2, 587.33, 0.1, 2.4, rand);
  const fadeStart = Math.floor(51 * SR);
  for (let i = fadeStart; i < out.length; i++) out[i] *= Math.max(0, 1 - (i - fadeStart) / (out.length - fadeStart));
  return normalize(out, 0.72);
}

/** One deep cinematic boom: sub drop, body thud, brittle top, long tail. */
function renderTrailerBoom() {
  const dur = 3.4;
  const out = new Array(Math.floor(dur * SR)).fill(0);
  const rand = mulberry32(20251202);
  addTone(out, { freq: 68, freqEnd: 26, at: 0, dur: 2.6, gain: 0.8, rand });
  addTaiko(out, 0.01, 0.55, 61, rand);
  addTone(out, { freq: 0, at: 0, dur: 0.25, gain: 0.3, type: 'noise', rand });
  addTone(out, { freq: 1244, freqEnd: 620, at: 0.02, dur: 0.9, gain: 0.08, rand });
  // Echoing tail thump, half a beat later.
  addTone(out, { freq: 55, freqEnd: 30, at: 0.55, dur: 1.6, gain: 0.3, rand });
  return normalize(out, 0.85);
}

/** Sleigh-bell sparkle: galloping jingle clusters with a bright shimmer. */
function renderTrailerBells() {
  const dur = 5.2;
  const out = new Array(Math.floor(dur * SR)).fill(0);
  const rand = mulberry32(20251203);
  const jingle = (at, base, gain) => {
    // A shaken cluster: several bells slightly apart in time and pitch.
    for (let k = 0; k < 5; k++) {
      addBell(out, at + k * 0.045 + rand() * 0.02, base * (0.94 + rand() * 0.12), gain * (0.7 + rand() * 0.5), 0.5, rand);
    }
  };
  // Gallop rhythm, two bars, rising then settling.
  jingle(0.0, 5200, 0.16);
  jingle(0.375, 5600, 0.13);
  jingle(0.75, 5200, 0.16);
  jingle(1.125, 6200, 0.15);
  jingle(1.5, 5600, 0.16);
  jingle(1.875, 6600, 0.13);
  jingle(2.25, 6200, 0.17);
  jingle(2.625, 7000, 0.15);
  // Shimmer tail: soft high bells ringing out.
  addBell(out, 3.2, 6600, 0.1, 1.6, rand);
  addBell(out, 3.5, 7400, 0.08, 1.5, rand);
  addBell(out, 3.9, 8800, 0.06, 1.2, rand);
  return normalize(out, 0.5);
}

const JOBS = [
  ['trailer-epic', 'music/trailer-epic.wav', renderTrailerMusic],
  ['trailer-boom', 'scene/trailer-boom.wav', renderTrailerBoom],
  ['trailer-bells', 'scene/trailer-bells.wav', renderTrailerBells],
];

const report = [];
for (const [name, rel, render] of JOBS) {
  const samples = render();
  const path = resolve(ROOT, 'assets/audio', rel);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, Buffer.from([])); // touch, replaced below
  await writeWav(samples, path);
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  report.push(`${name}: ${(samples.length / SR).toFixed(1)}s, peak ${peak.toFixed(2)}, ${countClipped(samples)} clipped`);
}
console.log(report.join('\n'));
