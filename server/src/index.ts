import express from 'express';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runAction, PIN_SESSION_MS, type ActionCtx } from '../../shared/src/actions';
import { SqliteStore } from './db';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const DB_PATH = process.env.TAMADIEN_DB || resolve(__dirname, '../data/tamadien.db');

const store = new SqliteStore(DB_PATH);
const sessions = new Map<string, number>(); // parent token -> expiry
const MAX_SESSIONS = 500;

const sha256Hex = (s: string) => createHash('sha256').update(s).digest('hex');
const hashPin = async (pin: string, salt: string) => sha256Hex(`tamadien:${salt}:${pin}:${salt}`);

const app = express();
app.use(express.json({ limit: '256kb' }));
app.disable('x-powered-by');

// header keamanan dasar
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

// Pembatas laju sederhana per IP: server ini single-user, tetapi tanpa batas
// satu skrip yang macet bisa membanjiri antrean aksi dan mengunci UI.
const buckets = new Map<string, { n: number; reset: number }>();
const RATE_MAX = 200;        // permintaan
const RATE_WINDOW = 10_000;  // per 10 detik
app.use((req, res, next) => {
  if (!req.path.startsWith('/api')) return next();
  if (req.path === '/api/health') return next(); // health tidak dibatasi: dipakai untuk memantau
  const ip = req.socket.remoteAddress || 'local';
  const now = Date.now();
  const b = buckets.get(ip);
  if (!b || now > b.reset) {
    buckets.set(ip, { n: 1, reset: now + RATE_WINDOW });
    if (buckets.size > 2000) buckets.clear();
    return next();
  }
  if (++b.n > RATE_MAX) {
    res.setHeader('Retry-After', String(Math.ceil((b.reset - now) / 1000)));
    return res.status(429).json({ ok: false, error: 'Terlalu banyak permintaan. Coba lagi sebentar.' });
  }
  next();
});

app.get('/api/health', (_req, res) => {
  // COUNT saja: tidak perlu memuat seluruh basis data untuk satu health check
  res.json({ ok: true, profiles: store.count('pet'), version: '1.0.0', time: Date.now() });
});

// Satu aksi pada satu waktu: load -> run -> save harus atomik. Tanpa ini dua permintaan
// yang berjalan bersamaan dapat saling menimpa (last write wins) dan satu perubahan hilang.
let chain: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => undefined);
  return run;
}

app.post('/api/action', async (req, res) => {
  const { action, payload, token } = req.body || {};
  if (typeof action !== 'string') return res.status(400).json({ ok: false, error: 'Aksi tidak valid.' });

  try {
    const out = await serial(async () => {
      const now = Date.now();
      let sessionValid = false;
      if (typeof token === 'string' && token) {
        const exp = sessions.get(token);
        if (exp && exp > now) sessionValid = true;
        else if (exp) sessions.delete(token);
      }
      const data = store.load();
      const before = JSON.stringify(data);
      let opened: string | null = null;
      const ctx: ActionCtx = {
        data, now, token, sessionValid,
        openSession: () => {
          if (sessions.size >= MAX_SESSIONS) {
            for (const [k, v] of sessions) if (v <= now) sessions.delete(k);
          }
          const t = randomBytes(24).toString('hex');
          opened = t;
          sessions.set(t, now + PIN_SESSION_MS);
          return t;
        },
        closeSession: () => { if (typeof token === 'string') sessions.delete(token); },
        hashPin,
        newSalt: () => randomBytes(12).toString('hex'),
        randomToken: () => randomBytes(24).toString('hex'),
        sha256Hex: async (s: string) => sha256Hex(s),
        biometricAvailable: false,
      };
      const result = await runAction(action, payload, ctx);
      // tulis hanya bila data berubah: aksi baca (getstate/getparentstatus) tak lagi menulis DB
      if (JSON.stringify(data) !== before) store.save(data);
      if (opened) (result as any).token = (result as any).token || opened;
      return result;
    });
    res.json(out);
  } catch (e: any) {
    console.error('[action]', action, e);
    res.status(500).json({ ok: false, error: 'Terjadi kesalahan di server. Coba lagi ya.' });
  }
});

app.use('/api', (_req, res) => res.status(404).json({ ok: false, error: 'Aksi tidak dikenal.' }));

// Serve the built SPA when present (single-origin deployment).
const dist = resolve(__dirname, '../../client/dist');
if (existsSync(dist)) {
  app.use('/assets', express.static(join(dist, 'assets'), { maxAge: '1y', immutable: true }));
  app.use(express.static(dist, { index: false }));
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(join(dist, 'index.html'));
  });
}

// JSON rusak / terlalu besar tetap dijawab JSON, bukan halaman error HTML
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const tooLarge = err?.type === 'entity.too.large';
  res.status(tooLarge ? 413 : 400).json({
    ok: false,
    error: tooLarge ? 'Data terlalu besar.' : 'Permintaan tidak valid.',
  });
});

const server = app.listen(PORT, () => {
  console.log(`Tamadien server on http://127.0.0.1:${PORT} (db: ${DB_PATH})`);
});

// buang token kedaluwarsa supaya Map tidak tumbuh terus
const sweep = setInterval(() => {
  const now = Date.now();
  for (const [k, v] of sessions) if (v <= now) sessions.delete(k);
}, 60_000);
sweep.unref?.();

let closing = false;
function shutdown(sig: string) {
  if (closing) return;
  closing = true;
  console.log(`[shutdown] ${sig}`);
  clearInterval(sweep);
  server.close(() => {
    store.checkpoint();
    store.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 3000).unref?.();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
