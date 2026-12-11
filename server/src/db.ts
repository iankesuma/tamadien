import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { emptyData, type Data, type Store } from '../../shared/src/types';

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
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

export class SqliteStore implements Store {
  db: DatabaseSync;

  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(SCHEMA);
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

  save(d: Data) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      for (const table of Object.keys(TABLES)) {
        this.db.exec(`DELETE FROM ${table}`);
        const cols = TABLES[table];
        const rows = (d as any)[table] as any[];
        if (!rows?.length) continue;
        const stmt = this.db.prepare(
          `INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
        );
        for (const row of rows) {
          const values = cols.map((c) => {
            const v = row[c];
            if (v === undefined) return null;
            if (typeof v === 'object' && v !== null) return JSON.stringify(v);
            if (typeof v === 'boolean') return v ? 1 : 0;
            return v as any;
          });
          stmt.run(...(values as any[]));
        }
      }
      this.db.exec('COMMIT');
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }

  close() { this.db.close(); }
}

function safeJson(s: string): any {
  try { return JSON.parse(s || '{}'); } catch { return {}; }
}
