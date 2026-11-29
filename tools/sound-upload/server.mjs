#!/usr/bin/env node
/**
 * Real-sound upload station for Blind Car Game.
 *
 * The player records REAL sounds on their phone (footsteps, drum hits,
 * splashes, crowd cheers) and uploads each one to its slot through the page
 * served here. Uploads land in `assets/audio/real/` WITHOUT touching the
 * game's current files; a later wiring pass flips the manifest to the real
 * recordings after the player confirms them.
 *
 * Zero dependencies, plain node:http. Binds 0.0.0.0 for the live preview.
 *
 * Usage: node tools/sound-upload/server.mjs [port]
 */

import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUDIO_MANIFEST } from '../../src/core/audio.js';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, '..', '..');
const REAL_DIR = resolve(ROOT, 'assets/audio/real');
const LOG_PATH = resolve(here, 'uploads.json');
const PORT = Number(process.argv[2] || process.env.PORT || 8137);
// Private page: when UPLOAD_TOKEN is set, every route requires it (query
// ?token= or x-upload-token header). The token is shared with the owner only.
const TOKEN = process.env.UPLOAD_TOKEN || '';
const LOCK_HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Locked</title><style>body{font-family:system-ui;background:#101418;color:#f0f0f0;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}form{text-align:center}input{padding:10px;font-size:1rem;border-radius:8px;border:1px solid #444;margin-right:8px}button{padding:10px 16px;font-size:1rem;border-radius:8px;border:0;background:#2563eb;color:#fff}</style></head><body><form id="f"><h1>🔒 Private upload page</h1><p>This page is for the game owner only.</p><input id="t" type="password" placeholder="Access key" autocomplete="off"><button>Open</button></form><script>document.getElementById('f').onsubmit=e=>{e.preventDefault();location='/?token='+encodeURIComponent(document.getElementById('t').value)}</script></body></html>`;

const ALLOWED_EXT = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.webm']);
const MAX_BYTES = 10 * 1024 * 1024;

const MIME = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.webm': 'audio/webm',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

async function loadSlots() {
  return JSON.parse(await readFile(resolve(here, 'slots.json'), 'utf8'));
}

async function loadLog() {
  try {
    return JSON.parse(await readFile(LOG_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function send(res, code, body, type = 'text/plain; charset=utf-8') {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(body);
  res.writeHead(code, { 'Content-Type': type, 'Content-Length': buf.length });
  res.end(buf);
}

function readBody(req, limit) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('body too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolveBody(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const given = url.searchParams.get('token') || req.headers['x-upload-token'] || '';
    if (TOKEN && given !== TOKEN) {
      if (req.method === 'GET' && url.pathname === '/') {
        send(res, 403, LOCK_HTML, MIME['.html']);
        return;
      }
      send(res, 403, 'locked: owner access only');
      return;
    }

    if (req.method === 'GET' && url.pathname === '/') {
      const html = await readFile(resolve(here, 'index.html'));
      send(res, 200, html, MIME['.html']);
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/slots') {
      const slots = await loadSlots();
      const log = await loadLog();
      const out = [];
      for (const s of slots) {
        const entry = log[s.key] || null;
        let uploaded = null;
        if (entry) {
          try {
            const st = await stat(resolve(REAL_DIR, entry.file));
            uploaded = { file: entry.file, bytes: st.size, at: entry.at };
          } catch {
            uploaded = null;
          }
        }
        out.push({ ...s, uploaded });
      }
      send(res, 200, JSON.stringify(out), MIME['.json']);
      return;
    }

    if (req.method === 'GET' && url.pathname === '/current') {
      const key = url.searchParams.get('key') || '';
      const target = AUDIO_MANIFEST[key];
      if (!target || /^https?:/.test(target)) {
        send(res, 404, 'no local file for that key');
        return;
      }
      try {
        const buf = await readFile(resolve(ROOT, target));
        send(res, 200, buf, MIME[extname(target).toLowerCase()] || 'application/octet-stream');
      } catch {
        send(res, 404, 'current file not found');
      }
      return;
    }

    if (req.method === 'GET' && url.pathname.startsWith('/mine/')) {
      const slots = await loadSlots();
      const log = await loadLog();
      const name = decodeURIComponent(url.pathname.slice('/mine/'.length));
      const known = new Set(Object.values(log).map((e) => e.file));
      const baseNames = new Set(slots.map((s) => s.file.replace(/\.[^.]+$/, '')));
      const base = name.replace(/\.[^.]+$/, '');
      if (!known.has(name) || !baseNames.has(base)) {
        send(res, 404, 'unknown upload');
        return;
      }
      try {
        const buf = await readFile(resolve(REAL_DIR, name));
        send(res, 200, buf, MIME[extname(name).toLowerCase()] || 'application/octet-stream');
      } catch {
        send(res, 404, 'upload not found');
      }
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/upload') {
      const slots = await loadSlots();
      const byKey = new Map(slots.map((s) => [s.key, s]));
      let payload;
      try {
        payload = JSON.parse(await readBody(req, 15 * 1024 * 1024));
      } catch {
        send(res, 400, 'invalid or too-large body (max ~10 MB audio)');
        return;
      }
      const slot = byKey.get(payload.slot);
      if (!slot) {
        send(res, 400, 'unknown slot');
        return;
      }
      const origExt = extname(String(payload.filename || '')).toLowerCase();
      if (!ALLOWED_EXT.has(origExt)) {
        send(res, 400, 'use an audio file: mp3, wav, ogg, m4a or webm');
        return;
      }
      const data = Buffer.from(String(payload.dataBase64 || ''), 'base64');
      if (!data.length || data.length > MAX_BYTES) {
        send(res, 400, 'empty or too-large audio (max 10 MB)');
        return;
      }
      await mkdir(REAL_DIR, { recursive: true });
      const saveAs = slot.file.replace(/\.[^.]+$/, '') + origExt;
      await writeFile(resolve(REAL_DIR, saveAs), data);
      const log = await loadLog();
      log[slot.key] = { file: saveAs, bytes: data.length, at: new Date().toISOString() };
      await writeFile(LOG_PATH, JSON.stringify(log, null, 2));
      send(res, 200, JSON.stringify({ ok: true, file: saveAs, bytes: data.length }), MIME['.json']);
      return;
    }

    send(res, 404, 'not found');
  } catch (err) {
    send(res, 500, `server error: ${err.message}`);
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`sound upload station on http://0.0.0.0:${PORT}/`);
});
