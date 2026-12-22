// Owner sound and music publisher. Auth is a Google session for the single
// OWNER_UPLOAD_EMAIL allowlisted in project secrets; no client-side owner key.
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const OWNER_EMAIL = (Deno.env.get('OWNER_UPLOAD_EMAIL') ?? '').trim().toLowerCase();
const BUCKET = 'real-sounds';
const MAX_SOUND_BYTES = 4 * 1024 * 1024;
const MAX_MUSIC_BYTES = 12 * 1024 * 1024;
const MAX_TRACKS_PER_MOOD = 10;
const ALLOWED_SLOTS = new Set([
  'footstep-concrete-0', 'footstep-concrete-1', 'footstep-grass-0', 'footstep-wood-0',
  'cinematic-drums', 'cinematic-impact', 'cinematic-ticks', 'transition-whoosh',
  'water-splash', 'crowd-cheer', 'door-open', 'door-close', 'coins',
  'metal-click', 'paper-place', 'cloth',
]);
const ALLOWED_MOODS = new Set([
  'warm', 'romantic', 'dramatic', 'cinematic', 'epic-victory',
  'success', 'sad', 'fighting', 'racing',
]);
const MIME: Record<string, string> = {
  mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', webm: 'audio/webm',
};
const ALLOWED_ORIGIN = 'https://mahicouragw.github.io';
const cors = {
  'access-control-allow-origin': ALLOWED_ORIGIN,
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'authorization, apikey, content-type',
  'vary': 'Origin',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, 'content-type': 'application/json' },
});

function decodeBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function authorizedOwner(req: Request): Promise<boolean> {
  if (!OWNER_EMAIL || !SUPABASE_ANON_KEY) return false;
  const authorization = req.headers.get('authorization') ?? '';
  if (!authorization.startsWith('Bearer ')) return false;
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: authorization },
  });
  if (!response.ok) return false;
  const user = await response.json();
  return typeof user.email === 'string'
    && user.email.trim().toLowerCase() === OWNER_EMAIL
    && Boolean(user.email_confirmed_at);
}

const storageAuth = () => ({
  apikey: SERVICE_KEY,
  Authorization: 'Bearer ' + SERVICE_KEY,
  'x-upsert': 'true',
});

async function readManifest(path: string, fallback: Record<string, unknown>) {
  try {
    const cur = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
      headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY },
    });
    if (cur.ok) return await cur.json();
  } catch {
    // First upload: no manifest yet.
  }
  return fallback;
}

async function writeManifest(path: string, value: unknown): Promise<boolean> {
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: { ...storageAuth(), 'content-type': 'application/json' },
    body: JSON.stringify(value),
  });
  return response.ok;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.headers.get('origin') && req.headers.get('origin') !== ALLOWED_ORIGIN) {
    return json({ error: 'origin not allowed' }, 403);
  }
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'invalid JSON' }, 400);
  }
  let isOwner = false;
  try {
    isOwner = await authorizedOwner(req);
  } catch {
    return json({ error: 'sign-in could not be verified; please sign in again' }, 401);
  }
  if (!isOwner) return json({ error: 'sign in with the authorized Google account' }, 403);

  const isMusic = body.type === 'music';
  const musicMood = isMusic && typeof body.mood === 'string' ? body.mood : '';
  const soundSlot = typeof body.slot === 'string' ? body.slot : '';
  if (isMusic ? !ALLOWED_MOODS.has(musicMood) : (!soundSlot || !ALLOWED_SLOTS.has(soundSlot))) {
    return json({ error: isMusic ? 'unknown music mood' : 'unknown sound slot' }, 400);
  }

  const ext = String(body.ext || '').toLowerCase();
  if (!MIME[ext]) return json({ error: 'bad format (mp3, wav, ogg, m4a, webm)' }, 400);
  let raw: Uint8Array;
  try {
    raw = decodeBase64(String(body.dataBase64 || ''));
  } catch {
    return json({ error: 'bad audio data' }, 400);
  }
  const maxBytes = isMusic ? MAX_MUSIC_BYTES : MAX_SOUND_BYTES;
  if (!raw.length || raw.length > maxBytes) {
    return json({ error: `audio must be between 1 byte and ${isMusic ? '12' : '4'} MB` }, 400);
  }

  if (isMusic) {
    const manifestPath = 'music-manifest.json';
    const manifest = await readManifest(manifestPath, { playlists: {} }) as {
      playlists?: Record<string, Array<{ id: string; path: string; title: string; updatedAt: string }>>;
    };
    if (!manifest.playlists || typeof manifest.playlists !== 'object') manifest.playlists = {};
    const playlist = Array.isArray(manifest.playlists[musicMood]) ? manifest.playlists[musicMood] : [];
    if (playlist.length >= MAX_TRACKS_PER_MOOD) {
      return json({ error: `This playlist already has ${MAX_TRACKS_PER_MOOD} tracks. Remove one before adding another.` }, 409);
    }

    const id = crypto.randomUUID();
    const title = String(body.title || 'Untitled music track')
      .replace(/[\\/\u0000-\u001f<>]/g, '')
      .trim()
      .slice(0, 100) || 'Untitled music track';
    const path = `music/${musicMood}/${id}.${ext}`;
    const put = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
      method: 'POST',
      headers: { ...storageAuth(), 'content-type': MIME[ext] },
      body: raw,
    });
    if (!put.ok) return json({ error: 'music upload failed' }, 502);

    const entry = { id, path, title, updatedAt: new Date().toISOString() };
    manifest.playlists[musicMood] = [...playlist, entry];
    if (!await writeManifest(manifestPath, manifest)) {
      await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
        method: 'DELETE',
        headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY },
      }).catch(() => {});
      return json({ error: 'music uploaded but playlist could not be published; please retry' }, 502);
    }
    return json({ ok: true, type: 'music', mood: musicMood, track: entry });
  }

  const path = soundSlot + '.' + ext;
  const put = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: { ...storageAuth(), 'content-type': MIME[ext] },
    body: raw,
  });
  if (!put.ok) return json({ error: 'storage upload failed' }, 502);

  const manifest = await readManifest('manifest.json', { files: {} }) as {
    files?: Record<string, { path: string; updatedAt: string }>;
  };
  if (!manifest.files || typeof manifest.files !== 'object') manifest.files = {};
  manifest.files[soundSlot] = { path, updatedAt: new Date().toISOString() };
  if (!await writeManifest('manifest.json', manifest)) {
    return json({ error: 'sound uploaded but manifest could not be published; please retry' }, 502);
  }
  return json({ ok: true, type: 'sound', path });
});
