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

const sha256Hex = (s: string) => createHash('sha256').update(s).digest('hex');
const hashPin = async (pin: string, salt: string) => sha256Hex(`tamadien:${salt}:${pin}:${salt}`);

const app = express();
app.use(express.json({ limit: '256kb' }));
app.disable('x-powered-by');

app.get('/api/health', (_req, res) => {
  const d = store.load();
  res.json({ ok: true, profiles: d.pet.length, version: '1.0.0', time: Date.now() });
});

app.post('/api/action', async (req, res) => {
  const { action, payload, token } = req.body || {};
  if (typeof action !== 'string') return res.status(400).json({ ok: false, error: 'Aksi tidak valid.' });
  const now = Date.now();
  let sessionValid = false;
  if (typeof token === 'string' && token) {
    const exp = sessions.get(token);
    if (exp && exp > now) sessionValid = true;
    else if (exp) sessions.delete(token);
  }
  const data = store.load();
  let opened: string | null = null;
  const ctx: ActionCtx = {
    data, now, token, sessionValid,
    openSession: () => {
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
  try {
    const result = await runAction(action, payload, ctx);
    // Persist only when the engine produced a result (a failed action may still legitimately write,
    // e.g. PIN failure counters, so we always write on ok or explicit error).
    store.save(data);
    if (opened) (result as any).token = (result as any).token || opened;
    res.json(result);
  } catch (e: any) {
    console.error('[action]', action, e);
    res.status(500).json({ ok: false, error: 'Terjadi kesalahan di server. Coba lagi ya.' });
  }
});

// Serve the built SPA when present (single-origin deployment).
const dist = resolve(__dirname, '../../client/dist');
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(join(dist, 'index.html')));
}

app.listen(PORT, () => {
  console.log(`Tamadien server on http://127.0.0.1:${PORT} (db: ${DB_PATH})`);
});
