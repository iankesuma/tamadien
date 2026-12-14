import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { emptyData, type Data, type Store } from '../../shared/src/types';

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
PRAGMA synchronous = NORMAL;
CREATE TABLE IF NOT EXISTS pet (
  id TEXT PRIMARY KEY, child_name TEXT NOT NULL, name TEXT NOT NULL, character_id TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1, xp INTEGER NOT NULL DEFAULT 0, points INTEGER NOT NULL DEFAULT 50,
  hunger INTEGER NOT NULL DEFAULT 80, happy INTEGER NOT NULL DEFAULT 80, health INTEGER NOT NULL DEFAULT 90,
  clean INTEGER NOT NULL DEFAULT 80, equipped TEXT NOT NULL DEFAULT '{}',
  stats_updated_at INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, title TEXT NOT NULL, category TEXT NOT NULL,
  points INTEGER NOT NULL, status TEXT NOT NULL, recurring INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, completed_at INTEGER, last_completed_day TEXT
);
CREATE TABLE IF NOT EXISTS inventory (
  id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, item_key TEXT NOT NULL, qty INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS garden (
  profile_id TEXT NOT NULL, plot INTEGER NOT NULL, crop TEXT, planted_at INTEGER, watered INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_id, plot)
);
CREATE TABLE IF NOT EXISTS owned_characters (
  profile_id TEXT NOT NULL, character_id TEXT NOT NULL, obtained_at INTEGER NOT NULL,
  PRIMARY KEY (profile_id, character_id)
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS verification_log (
  id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, task_id TEXT NOT NULL, task_title TEXT NOT NULL,
  approved INTEGER NOT NULL, points INTEGER NOT NULL, at INTEGER NOT NULL, category TEXT
);
CREATE TABLE IF NOT EXISTS webauthn_credentials (
  id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, credential_id TEXT NOT NULL, public_key TEXT NOT NULL,
  counter INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS activity_log (
  id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, delta INTEGER NOT NULL, text TEXT NOT NULL,
  at INTEGER NOT NULL, kind TEXT NOT NULL DEFAULT 'misc'
);
CREATE TABLE IF NOT EXISTS game_sessions (
  token_hash TEXT PRIMARY KEY, game TEXT NOT NULL, profile_id TEXT NOT NULL, created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL, claimed INTEGER NOT NULL DEFAULT 0, raw_score INTEGER
);
CREATE TABLE IF NOT EXISTS memorization (
  profile_id TEXT NOT NULL, kind TEXT NOT NULL, ref TEXT NOT NULL, status TEXT NOT NULL,
  PRIMARY KEY (profile_id, kind, ref)
);
CREATE TABLE IF NOT EXISTS daily_quests (
  profile_id TEXT NOT NULL, day TEXT NOT NULL, quest TEXT NOT NULL, progress INTEGER NOT NULL DEFAULT 0,
  claimed INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (profile_id, day, quest)
);
CREATE INDEX IF NOT EXISTS idx_tasks_profile ON tasks(profile_id);
CREATE INDEX IF NOT EXISTS idx_activity_profile ON activity_log(profile_id, at);
CREATE INDEX IF NOT EXISTS idx_verif_profile ON verification_log(profile_id, at);
CREATE INDEX IF NOT EXISTS idx_session_token ON game_sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_quests_profile ON daily_quests(profile_id, day);
CREATE INDEX IF NOT EXISTS idx_memo_profile ON memorization(profile_id);
`;

const TABLES: Record<string, string[]> = {
  pet: ['id', 'child_name', 'name', 'character_id', 'level', 'xp', 'points', 'hunger', 'happy', 'health', 'clean', 'equipped', 'stats_updated_at', 'created_at'],
  tasks: ['id', 'profile_id', 'title', 'category', 'points', 'status', 'recurring', 'created_at', 'completed_at', 'last_completed_day'],
  inventory: ['id', 'profile_id', 'item_key', 'qty'],
  garden: ['profile_id', 'plot', 'crop', 'planted_at', 'watered'],
  owned_characters: ['profile_id', 'character_id', 'obtained_at'],
  settings: ['key', 'value'],
  verification_log: ['id', 'profile_id', 'task_id', 'task_title', 'approved', 'points', 'at', 'category'],
  webauthn_credentials: ['id', 'profile_id', 'credential_id', 'public_key', 'counter', 'created_at'],
  activity_log: ['id', 'profile_id', 'delta', 'text', 'at', 'kind'],
  game_sessions: ['token_hash', 'game', 'profile_id', 'created_at', 'expires_at', 'claimed', 'raw_score'],
  memorization: ['profile_id', 'kind', 'ref', 'status'],
  daily_quests: ['profile_id', 'day', 'quest', 'progress', 'claimed'],
};

const PKS: Record<string, string[]> = {
  pet: ['id'], tasks: ['id'], inventory: ['id'], garden: ['profile_id', 'plot'],
  owned_characters: ['profile_id', 'character_id'], settings: ['key'], verification_log: ['id'],
  webauthn_credentials: ['id'], activity_log: ['id'], game_sessions: ['token_hash'],
  memorization: ['profile_id', 'kind', 'ref'], daily_quests: ['profile_id', 'day', 'quest'],
};

export class SqliteStore implements Store {
  db: DatabaseSync;

  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(SCHEMA);
    this.seedSnap(this.load());
  }

  load(): Data {
    const d = emptyData();
    for (const [table, cols] of Object.entries(TABLES)) {
      const rows = this.db.prepare(`SELECT ${cols.join(',')} FROM ${table}`).all() as any[];
      if (table === 'pet') {
        d.pet = rows.map((r) => ({ ...r, equipped: safeJson(r.equipped) }));
      } else {
        (d as any)[table] = rows;
      }
    }
    return d;
  }

  // Sidik jari baris terakhir yang ditulis, per tabel|PK. Dipakai untuk menyimpan
  // hanya baris yang berubah (bukan DELETE + INSERT seluruh tabel tiap aksi).
  private snap = new Map<string, string>();

  private rowSig(values: any[]) {
    return JSON.stringify(values);
  }

  private seedSnap(d: Data) {
    this.snap.clear();
    for (const [table, cols] of Object.entries(TABLES)) {
      const keys = PKS[table];
      for (const row of ((d as any)[table] || []) as any[]) {
        const key = `${table}|${keys.map((k) => row[k]).join('\u0001')}`;
        this.snap.set(key, this.rowSig(cols.map((c) => row[c])));
      }
    }
  }

  save(d: Data) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      for (const table of Object.keys(TABLES)) {
        const cols = TABLES[table];
        const keys = PKS[table];
        const rows = (((d as any)[table] || []) as any[]);
        const incoming = new Map<string, any[]>();

        for (const row of rows) {
          const values = cols.map((c) => {
            const v = row[c];
            if (v === undefined) return null;
            if (typeof v === 'object' && v !== null) return JSON.stringify(v);
            if (typeof v === 'boolean') return v ? 1 : 0;
            return v as any;
          });
          const pk = keys.map((k) => row[k]).join('\u0001');
          incoming.set(pk, values);
        }

        // hapus baris yang hilang
        const where = keys.map((k) => `${k} = ?`).join(' AND ');
        const del = this.db.prepare(`DELETE FROM ${table} WHERE ${where}`);
        const prefix = `${table}|`;
        for (const key of [...this.snap.keys()]) {
          if (!key.startsWith(prefix)) continue;
          const pk = key.slice(prefix.length);
          if (!incoming.has(pk)) {
            del.run(...(pk.split('\u0001') as any[]));
            this.snap.delete(key);
          }
        }

        // tulis baris baru/berubah
        const upd = cols.filter((c) => !keys.includes(c));
        const sql =
          `INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})` +
          (upd.length ? ` ON CONFLICT(${keys.join(',')}) DO UPDATE SET ${upd.map((c) => `${c} = excluded.${c}`).join(', ')}` : ` ON CONFLICT(${keys.join(',')}) DO NOTHING`);
        const upsert = this.db.prepare(sql);
        for (const [pk, values] of incoming) {
          const sig = this.rowSig(values);
          const key = `${table}|${pk}`;
          if (this.snap.get(key) === sig) continue;
          upsert.run(...(values as any[]));
          this.snap.set(key, sig);
        }
      }
      this.db.exec('COMMIT');
    } catch (e) {
      this.db.exec('ROLLBACK');
      this.snap.clear();
      throw e;
    }
  }

  count(table: string) {
    try {
      const row = this.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as any;
      return Number(row?.n || 0);
    } catch {
      return 0;
    }
  }

  checkpoint() {
    try { this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch { /* ignore */ }
  }

  close() { this.db.close(); }
}

function safeJson(s: string): any {
  try { return JSON.parse(s || '{}'); } catch { return {}; }
}
