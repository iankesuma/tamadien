import { emptyData, type Data } from './types';

// Versi bentuk data. Naikkan setiap kali struktur tabel berubah dan tambahkan
// langkah migrasi vN -> vN+1 di MIGRATIONS. Fungsi ini murni: dipakai server,
// build offline, dan impor berkas backup.
export const SCHEMA_VERSION = 2;

const TABLES = [
  'pet', 'tasks', 'inventory', 'garden', 'owned_characters', 'settings',
  'verification_log', 'webauthn_credentials', 'activity_log', 'game_sessions',
  'memorization', 'daily_quests',
] as const;

type Step = (d: any) => any;

// v1 -> v2: kolom category pada verification_log, kind pada activity_log,
// dan tanda versi di pengaturan.
const MIGRATIONS: Record<number, Step> = {
  1: (d) => {
    d.verification_log = (d.verification_log || []).map((v: any) => ({ ...v, category: v.category || 'ibadah' }));
    d.activity_log = (d.activity_log || []).map((a: any) => ({ ...a, kind: a.kind || 'misc' }));
    return d;
  },
};

function normalize(raw: any): any {
  const base: any = emptyData();
  const out: any = { ...base };
  for (const t of TABLES) out[t] = Array.isArray(raw?.[t]) ? raw[t].filter((x: any) => x && typeof x === 'object') : base[t];
  return out;
}

function versionOf(d: any): number {
  const row = (d.settings || []).find((s: any) => s.key === 'schema_version');
  const n = Number(row?.value);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function stamp(d: any): any {
  const row = (d.settings || []).find((s: any) => s.key === 'schema_version');
  if (row) row.value = String(SCHEMA_VERSION);
  else d.settings.push({ key: 'schema_version', value: String(SCHEMA_VERSION) });
  return d;
}

/** Migrasi snapshot apa pun ke bentuk terbaru. Tidak pernah melempar error. */
export function migrate(raw: unknown): Data {
  let d = normalize(raw);
  try {
    let v = versionOf(d);
    while (v < SCHEMA_VERSION) {
      const step = MIGRATIONS[v];
      if (step) d = normalize(step(d));
      v++;
    }
    // batas wajar: maksimal 4 profil anak, agar impor berkas asing tidak meledak
    if (d.pet.length > 4) d.pet = d.pet.slice(0, 4);
    d = stamp(d);
  } catch {
    return stamp(normalize({}));
  }
  return d as Data;
}

export interface BackupFile {
  app: 'tamadien';
  schema: number;
  exportedAt: number;
  child: string;
  data: Data;
}

/** Berkas backup: JSON tunggal yang bisa dikirim lewat WhatsApp/Drive. */
export function exportSnapshot(d: Data, now = Date.now()): BackupFile {
  const pet = d.pet[0];
  return { app: 'tamadien', schema: SCHEMA_VERSION, exportedAt: now, child: pet?.child_name || '', data: d };
}

export type ImportResult = { ok: true; data: Data; child: string } | { ok: false; error: string };

/** Baca berkas backup dari teks. Menolak berkas asing, menerima format lama. */
export function importSnapshot(text: string): ImportResult {
  let obj: any;
  try {
    obj = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Berkas tidak terbaca (bukan JSON).' };
  }
  const payload = obj && obj.data ? obj.data : obj; // terima berkas baru (berpembungkus) maupun format lama
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.pet)) {
    return { ok: false, error: 'Bukan berkas cadangan Tamadien.' };
  }
  if (obj.app && obj.app !== 'tamadien') return { ok: false, error: 'Berkas milik aplikasi lain.' };
  const data = migrate(payload);
  if (!data.pet.length) return { ok: false, error: 'Berkas tidak berisi profil anak.' };
  return { ok: true, data, child: data.pet[0]?.child_name || '' };
}
