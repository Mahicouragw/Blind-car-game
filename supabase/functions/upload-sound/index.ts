// Owner sound publisher. Authentication is a Supabase Google session for the
// single OWNER_UPLOAD_EMAIL allowlisted in project secrets; no client-side owner key.
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const OWNER_EMAIL = (Deno.env.get('OWNER_UPLOAD_EMAIL') ?? '').trim().toLowerCase();
const BUCKET = 'real-sounds';
const MAX_RAW_BYTES = 4 * 1024 * 1024;
const ALLOWED_SLOTS = new Set([
  'footstep-concrete-0', 'footstep-concrete-1', 'footstep-grass-0', 'footstep-wood-0',
  'cinematic-drums', 'cinematic-impact', 'cinematic-ticks', 'transition-whoosh',
  'water-splash', 'crowd-cheer', 'door-open', 'door-close', 'coins',
  'metal-click', 'paper-place', 'cloth',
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
  if (typeof body.slot !== 'string' || !ALLOWED_SLOTS.has(body.slot)) return json({ error: 'unknown slot' }, 400);

  const ext = String(body.ext || '').toLowerCase();
  if (!MIME[ext]) return json({ error: 'bad format (mp3, wav, ogg, m4a, webm)' }, 400);
  let raw: Uint8Array;
  try {
    raw = decodeBase64(String(body.dataBase64 || ''));
  } catch {
    return json({ error: 'bad audio data' }, 400);
  }
  if (!raw.length || raw.length > MAX_RAW_BYTES) return json({ error: 'audio must be between 1 byte and 4 MB' }, 400);

  const auth = { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY, 'x-upsert': 'true' };
  const path = body.slot + '.' + ext;
  const put = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: { ...auth, 'content-type': MIME[ext] },
    body: raw,
  });
  if (!put.ok) return json({ error: 'storage upload failed' }, 502);

  let manifest: { files: Record<string, { path: string; updatedAt: string }> } = { files: {} };
  try {
    const cur = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/manifest.json`, {
      headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY },
    });
    if (cur.ok) manifest = await cur.json();
  } catch {
    // First upload: no manifest yet.
  }
  if (!manifest || typeof manifest !== 'object' || !manifest.files) manifest = { files: {} };
  manifest.files[body.slot] = { path, updatedAt: new Date().toISOString() };
  await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/manifest.json`, {
    method: 'POST',
    headers: { ...auth, 'content-type': 'application/json' },
    body: JSON.stringify(manifest),
  });
  return json({ ok: true, path });
});
