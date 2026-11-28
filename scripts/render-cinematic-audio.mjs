#!/usr/bin/env node
/**
 * Render the crafted cinematic audio for chapters 6 and 7.
 *
 * The player asked for situation-matched cinematic sound - river water, night
 * wind, footsteps, a heartbeat, splashes and emotional background music - and
 * for real recordings where reachable. The build sandbox cannot reach sound
 * libraries (only github/npm/pypi), and no reachable host carries verified
 * CC0 recordings of these beds, so this script renders them deterministically
 * from a seeded generator instead: filtered-noise water and wind, physical
 * thump and splash models, and slow synthetic string-style pads.
 *
 * Everything is original, licence-clean by construction, and reproducible:
 * the same seed always renders the same bytes. If real field recordings are
 * supplied later, they replace these files one-for-one with no code change -
 * the manifest keys stay the same.
 *
 * Output: 22050 Hz 16-bit mono WAV. Loops are equal-power crossfaded so they
 * cycle seamlessly.
 *
 * Usage: node scripts/render-cinematic-audio.mjs
 */

import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, '..');
const SR = 22050;

/** Deterministic PRNG so renders are reproducible. */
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
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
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

/** Equal-power crossfade of the tail into the head so the file loops cleanly. */
function loopify(samples, fadeSec = 2) {
  const fade = Math.floor(fadeSec * SR);
  const n = samples.length;
  const out = samples.slice();
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    const a = Math.cos((t * Math.PI) / 2);
    const b = Math.sin((t * Math.PI) / 2);
    out[i] = samples[i] * b + samples[n - fade + i] * a;
  }
  return out.slice(0, n - fade);
}

const note = (midi) => 440 * 2 ** ((midi - 69) / 12);

// ------------------------------------------------------------------ water
function renderRiver() {
  const rand = mulberry32(1234567);
  const secs = 16;
  const n = secs * SR;
  const out = new Array(n).fill(0);
  // Two noise streams: a low wash and a brighter babble over stones.
  let low = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const w = rand() * 2 - 1;
    low += 0.04 * (w - low);
    // Wandering babble: resonant band whose centre drifts like current.
    const drift = 0.25 + 0.2 * Math.sin(2 * Math.PI * 0.07 * t) * Math.sin(2 * Math.PI * 0.043 * t + 1);
    b1 += drift * (w - b1);
    b2 += 0.5 * (b1 - b2);
    const babble = (b1 - b2) * 2.2;
    const swell = 0.75 + 0.25 * Math.sin(2 * Math.PI * 0.11 * t + 0.5);
    out[i] = (low * 1.6 + babble) * swell;
  }
  return normalize(loopify(out, 2.5), 0.55);
}

// ------------------------------------------------------------- night wind
function renderNight() {
  const rand = mulberry32(7654321);
  const secs = 18;
  const n = secs * SR;
  const out = new Array(n).fill(0);
  // Brown-ish wind bed with slow gusts.
  let brown = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const w = rand() * 2 - 1;
    brown = (brown + 0.02 * w) / 1.02;
    const gust = 0.6 + 0.4 * Math.sin(2 * Math.PI * 0.05 * t) * Math.sin(2 * Math.PI * 0.083 * t + 2);
    out[i] = brown * 3.2 * (0.5 + gust);
  }
  // Sparse cricket trains, kept clear of the loop seam.
  const chirp = (at, f, count) => {
    for (let c = 0; c < count; c++) {
      const start = Math.floor((at + c * 0.07) * SR);
      const len = Math.floor(0.035 * SR);
      for (let i = 0; i < len && start + i < n; i++) {
        const env = Math.sin((i / len) * Math.PI) ** 2;
        out[start + i] += Math.sin(2 * Math.PI * f * (i / SR)) * env * 0.12;
      }
    }
  };
  chirp(3.2, 4200, 4);
  chirp(7.8, 3800, 3);
  chirp(11.5, 4400, 5);
  return normalize(loopify(out, 2.5), 0.5);
}

// -------------------------------------------------------------- heartbeat
function renderHeartbeat() {
  const n = Math.floor(2.4 * SR);
  const out = new Array(n).fill(0);
  const thump = (at, amp) => {
    const start = Math.floor(at * SR);
    const len = Math.floor(0.5 * SR);
    for (let i = 0; i < len && start + i < n; i++) {
      const t = i / SR;
      out[start + i] += Math.sin(2 * Math.PI * 55 * t) * Math.exp(-t * 14) * amp;
    }
  };
  thump(0.05, 1.0);
  thump(0.42, 0.7);
  return normalize(out, 0.7);
}

// ------------------------------------------------------------------ splash
function renderSplash() {
  const rand = mulberry32(999);
  const n = Math.floor(1.4 * SR);
  const out = new Array(n).fill(0);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const w = rand() * 2 - 1;
    // Splash starts bright and darkens as it settles.
    lp += (0.5 * Math.exp(-t * 4) + 0.03) * (w - lp);
    out[i] = (w - lp) * Math.exp(-t * 5) * 0.9;
  }
  // One droplet after the impact.
  const dStart = Math.floor(0.45 * SR);
  const dLen = Math.floor(0.18 * SR);
  for (let i = 0; i < dLen && dStart + i < n; i++) {
    const t = i / SR;
    const f = 900 - (600 * i) / dLen;
    out[dStart + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 18) * 0.25;
  }
  return normalize(out, 0.65);
}

// ------------------------------------------------------------------- pads
function padChord(out, startSec, secs, midis, rand, bright = 900) {
  const start = Math.floor(startSec * SR);
  const len = Math.floor(secs * SR);
  const fade = Math.floor(1.6 * SR);
  // One-pole lowpass state per chord so attacks stay soft.
  let lp = 0;
  const alpha = 1 - Math.exp((-2 * Math.PI * bright) / SR);
  for (let i = 0; i < len && start + i < out.length; i++) {
    const t = i / SR;
    let v = 0;
    for (const m of midis) {
      const f = note(m);
      // Three detuned triangles plus a sub sine: a small string section.
      for (const det of [-4, 0, 5]) {
        const fd = f * 2 ** (det / 1200);
        const ph = (t * fd) % 1;
        v += (Math.abs(ph * 4 - 2) - 1) * 0.16;
      }
      v += Math.sin(2 * Math.PI * (f / 2) * t + 1.3) * 0.22;
    }
    lp += alpha * (v - lp);
    // Raised-cosine edges so chords melt into each other.
    let env = 1;
    if (i < fade) env = 0.5 - 0.5 * Math.cos((i / fade) * Math.PI);
    else if (i > len - fade) env = 0.5 - 0.5 * Math.cos(((len - i) / fade) * Math.PI);
    // Gentle breathing tremolo.
    env *= 0.85 + 0.15 * Math.sin(2 * Math.PI * 0.25 * t);
    out[start + i] += (lp * env) / Math.max(3, midis.length);
  }
}

/** 'River Night': slow minor-to-major pads for chapter 6. Am F C G, 6 s each. */
function renderMusicRiver() {
  const rand = mulberry32(31337);
  const secs = 26;
  const out = new Array(secs * SR).fill(0);
  const chords = [
    [45, 52, 57, 60], // Am
    [41, 48, 53, 57], // F
    [48, 52, 55, 60], // C
    [43, 50, 55, 59], // G
  ];
  chords.forEach((c, i) => padChord(out, i * 6, 7.2, c, rand, 750));
  return normalize(loopify(out, 2.5), 0.5);
}

/** 'Race Day': warm major pads over a soft pulse for chapter 7. C G Am F. */
function renderMusicRaceday() {
  const rand = mulberry32(271828);
  const beat = 0.625; // 96 bpm; 32 beats in 20 s, loops exactly
  const secs = 20;
  const out = new Array(secs * SR).fill(0);
  const chords = [
    [48, 55, 60, 64], // C
    [43, 50, 59, 62], // G
    [45, 52, 57, 60], // Am
    [41, 48, 53, 57], // F
  ];
  chords.forEach((c, i) => padChord(out, i * 5, 6.2, c, rand, 1100));
  // Soft felt-kick pulse with a faint higher tick on the off-beats.
  for (let b = 0; b < 32; b++) {
    const at = Math.floor(b * beat * SR);
    const len = Math.floor(0.3 * SR);
    for (let i = 0; i < len && at + i < out.length; i++) {
      const t = i / SR;
      out[at + i] += Math.sin(2 * Math.PI * 60 * t) * Math.exp(-t * 16) * 0.5;
    }
    if (b % 2 === 1) {
      const tickLen = Math.floor(0.06 * SR);
      for (let i = 0; i < tickLen && at + i < out.length; i++) {
        const t = i / SR;
        out[at + i] += Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t * 90) * 0.06;
      }
    }
  }
  // A slow rising fifth swell per chord: quiet hope, not a fanfare.
  for (let c = 0; c < 4; c++) {
    const start = Math.floor(c * 5 * SR);
    const len = Math.floor(4.4 * SR);
    const f = note([48, 43, 45, 41][c] + 19); // fifth above the root
    for (let i = 0; i < len && start + i < out.length; i++) {
      const env = Math.sin((i / len) * Math.PI) ** 2;
      out[start + i] += Math.sin(2 * Math.PI * f * (i / SR)) * env * 0.05;
    }
  }
  return normalize(out, 0.55);
}

//---------------------------------------------------------------- cinematic
/** Airy whoosh for chapter and scene transitions. */
function renderWhoosh() {
  const rand = mulberry32(4242);
  const secs = 1.6;
  const n = Math.floor(secs * SR);
  const out = new Array(n).fill(0);
  let lp = 0;
  let hp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const w = rand() * 2 - 1;
    // Band centre sweeps up and past like air rushing by.
    const cutoff = 300 + 3200 * (t < 0.55 ? t / 0.55 : 1 - (t - 0.55) / 0.45);
    const alpha = 1 - Math.exp((-2 * Math.PI * cutoff) / SR);
    lp += alpha * (w - lp);
    hp += 0.02 * (w - hp);
    const env = Math.sin(t * Math.PI) ** 1.5;
    out[i] = (lp - hp * 0.4) * env * 1.4;
  }
  return normalize(out, 0.6);
}

/** Five-second tension riser: pitch and noise climbing toward a decision. */
function renderRiser() {
  const rand = mulberry32(777);
  const secs = 5;
  const n = Math.floor(secs * SR);
  const out = new Array(n).fill(0);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const time = i / SR;
    // Climbing tone cluster with shimmer.
    const f = 90 + 620 * t ** 1.6;
    let v = Math.sin(2 * Math.PI * f * time) * 0.5;
    v += Math.sin(2 * Math.PI * f * 1.5 * time + 0.7) * 0.25;
    v += Math.sin(2 * Math.PI * f * 2.02 * time + 1.9) * 0.12;
    // Rising noise wash through an opening filter.
    const w = rand() * 2 - 1;
    const alpha = 1 - Math.exp((-2 * Math.PI * (400 + 5000 * t)) / SR);
    lp += alpha * (w - lp);
    const env = t ** 1.4 * (1 - Math.max(0, t - 0.96) / 0.04);
    out[i] = (v + lp * 0.8) * env * 0.5;
  }
  return normalize(out, 0.62);
}

/** Deep braam hit for epic turns: low brass-style stack with weight. */
function renderBraam() {
  const secs = 2.8;
  const n = Math.floor(secs * SR);
  const out = new Array(n).fill(0);
  let lp = 0;
  const alpha = 1 - Math.exp((-2 * Math.PI * 320) / SR);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let v = 0;
    for (const [f, a] of [[55, 0.5], [82.4, 0.32], [110.2, 0.22], [164.8, 0.1]]) {
      const ph = (t * f) % 1;
      v += (ph < 0.5 ? ph * 4 - 1 : 3 - ph * 4) * a; // soft saw
    }
    lp += alpha * (v - lp);
    const attack = Math.min(1, t / 0.25);
    const dec = Math.exp(-Math.max(0, t - 0.25) * 1.8);
    out[i] = Math.tanh(lp * 1.6) * attack * dec;
  }
  return normalize(out, 0.68);
}

/** Soft downlifter for heavy landings: a falling tone that settles. */
function renderDown() {
  const rand = mulberry32(31313);
  const secs = 2.2;
  const n = Math.floor(secs * SR);
  const out = new Array(n).fill(0);
  let lp = 0;
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const time = i / SR;
    const f = 420 * (1 - t) ** 2 + 70;
    phase += (2 * Math.PI * f) / SR;
    const w = rand() * 2 - 1;
    const alpha = 1 - Math.exp((-2 * Math.PI * (3000 * (1 - t) + 200)) / SR);
    lp += alpha * (w - lp);
    const env = Math.sin(Math.min(1, t * 1.15) * Math.PI);
    out[i] = (Math.sin(phase) * 0.6 + lp * 0.25) * env * 0.7;
  }
  return normalize(out, 0.6);
}

/** Deep cinematic impact: one massive boom for shocking reveals. */
function renderImpact() {
  const rand = mulberry32(90210);
  const secs = 2.4;
  const n = Math.floor(secs * SR);
  const out = new Array(n).fill(0);
  let lp = 0;
  const alpha = 1 - Math.exp((-2 * Math.PI * 900) / SR);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    // Sub thump sweeping 110 Hz down to 32 Hz under a noise crack.
    const f = 32 + 78 * Math.exp(-t * 6);
    phase += (2 * Math.PI * f) / SR;
    const w = rand() * 2 - 1;
    lp += alpha * (w - lp);
    out[i] = Math.sin(phase) * Math.exp(-t * 2.4) + lp * Math.exp(-t * 9) * 0.7;
  }
  return normalize(out, 0.7);
}

/** Countdown ticks: five wooden ticks and a low final thump (the lights). */
function renderTicks() {
  const rand = mulberry32(555);
  const secs = 6.4;
  const n = Math.floor(secs * SR);
  const out = new Array(n).fill(0);
  const tick = (at, f, amp) => {
    const start = Math.floor(at * SR);
    const len = Math.floor(0.3 * SR);
    for (let i = 0; i < len && start + i < n; i++) {
      const t = i / SR;
      out[start + i] +=
        Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 55) * amp +
        (rand() * 2 - 1) * Math.exp(-t * 200) * amp * 0.3;
    }
  };
  for (let k = 0; k < 5; k++) tick(0.4 + k * 1.0, 1900, 0.8);
  // The lights go out: one low thump.
  const thStart = Math.floor(5.5 * SR);
  const thLen = Math.floor(0.8 * SR);
  for (let i = 0; i < thLen && thStart + i < n; i++) {
    const t = i / SR;
    out[thStart + i] += Math.sin(2 * Math.PI * 68 * t) * Math.exp(-t * 7) * 1.0;
  }
  return normalize(out, 0.6);
}

/** Triumph swell: a warm major-stack rise for victories. */
function renderTriumph() {
  const rand = mulberry32(42424);
  const secs = 4.5;
  const out = new Array(Math.floor(secs * SR)).fill(0);
  padChord(out, 0, 4.5, [48, 55, 60, 64, 67], rand, 1400);
  // Rising shimmer above the top note.
  for (let i = 0; i < out.length; i++) {
    const t = i / out.length;
    const env = Math.sin(t * Math.PI) ** 2;
    out[i] += Math.sin(2 * Math.PI * note(91) * (i / SR)) * env * 0.05;
    out[i] += Math.sin(2 * Math.PI * note(79) * (i / SR) + 0.8) * env * t * 0.04;
  }
  return normalize(out, 0.6);
}

/** War drums: deep taiko-style hits building toward the last lap. */
function renderDrums() {
  const rand = mulberry32(808);
  const secs = 3.8;
  const n = Math.floor(secs * SR);
  const out = new Array(n).fill(0);
  const hit = (at, amp) => {
    const start = Math.floor(at * SR);
    const len = Math.floor(0.7 * SR);
    let phase = 0;
    for (let i = 0; i < len && start + i < n; i++) {
      const t = i / SR;
      const f = 55 + 105 * Math.exp(-t * 10);
      phase += (2 * Math.PI * f) / SR;
      out[start + i] +=
        Math.sin(phase) * Math.exp(-t * 5) * amp +
        (rand() * 2 - 1) * Math.exp(-t * 45) * amp * 0.25;
    }
  };
  hit(0.0, 0.8);
  hit(0.55, 0.7);
  hit(1.1, 0.8);
  hit(1.65, 0.7);
  hit(2.2, 0.75);
  hit(2.55, 0.65);
  hit(2.9, 0.9);
  hit(3.3, 1.0);
  return normalize(out, 0.65);
}

const JOBS = [
  ['river-ambience', 'scene/river-ambience.wav', renderRiver],
  ['night-ambience', 'scene/night-ambience.wav', renderNight],
  ['heartbeat', 'scene/heartbeat.wav', renderHeartbeat],
  ['water-splash', 'scene/water-splash.wav', renderSplash],
  ['music-story-river', 'music/story-river.wav', renderMusicRiver],
  ['music-story-raceday', 'music/story-raceday.wav', renderMusicRaceday],
  ['transition-whoosh', 'scene/transition-whoosh.wav', renderWhoosh],
  ['cinematic-riser', 'scene/cinematic-riser.wav', renderRiser],
  ['cinematic-braam', 'scene/cinematic-braam.wav', renderBraam],
  ['cinematic-down', 'scene/cinematic-down.wav', renderDown],
  ['cinematic-impact', 'scene/cinematic-impact.wav', renderImpact],
  ['cinematic-ticks', 'scene/cinematic-ticks.wav', renderTicks],
  ['cinematic-triumph', 'scene/cinematic-triumph.wav', renderTriumph],
  ['cinematic-drums', 'scene/cinematic-drums.wav', renderDrums],
];

const only = new Set(process.argv.slice(2));
for (const [name, rel, render] of JOBS) {
  if (only.size && !only.has(name)) continue;
  const dest = resolve(ROOT, 'assets/audio', rel);
  await mkdir(dirname(dest), { recursive: true });
  const samples = render();
  await writeWav(samples, dest);
  console.log(`${rel}: ${(samples.length / SR).toFixed(1)}s`);
}
console.log('done');
