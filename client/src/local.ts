import { runAction, PIN_SESSION_MS, type ActionCtx } from '../../shared/src/actions';
import { emptyData, type Data } from '../../shared/src/types';
import { sha256Hex } from '../../shared/src/hash';
import { exportSnapshot, importSnapshot, migrate } from '../../shared/src/persist';

// Offline persistence for the APK build: the same engine (43 actions) runs inside the WebView and the
// whole relational snapshot is stored as one JSON document in localStorage, mirrored to native
// Preferences so the OS clearing WebView storage does not wipe the child's progress.
const KEY = 'tamadien_db_v1';

let prefs: typeof import('@capacitor/preferences') | null = null;

async function getPrefs() {
  if (!prefs) {
    try { prefs = await import('@capacitor/preferences'); } catch { prefs = null; }
  }
  return prefs;
}

async function loadData(): Promise<Data> {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch { /* rusak: lanjut ke cermin */ }
  try {
    const p = await getPrefs();
    const { value } = (await p?.Preferences.get({ key: KEY })) || { value: null };
    if (value) {
      const data = migrate(JSON.parse(value));
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ }
      return data;
    }
  } catch { /* ignore */ }
  return migrate({});
}

function persist(data: Data) {
  const text = JSON.stringify(data);
  try {
    localStorage.setItem(KEY, text);
  } catch {
    // kuota penuh: buang jejak lama lalu coba sekali lagi
    data.activity_log = data.activity_log.slice(-300);
    data.verification_log = data.verification_log.slice(-300);
    data.game_sessions = data.game_sessions.slice(-20);
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* tetap jalan di memori */ }
  }
  // cermin native (tidak menunggu): kalau localStorage dibersihkan OS, data masih ada
  getPrefs().then((p) => p?.Preferences.set({ key: KEY, value: text })).catch(() => undefined);
}

export async function createLocalCall() {
  const data: Data = await loadData();
  let token: string | null = null;
  let tokenExp = 0;

  return async function call(action: string, payload: Record<string, any>, current: string): Promise<any> {
    const now = Date.now();
    const valid = !!current && current === token && tokenExp > now;
    const ctx: ActionCtx = {
      data,
      now,
      token: current,
      sessionValid: valid,
      openSession: () => {
        token = Array.from(crypto.getRandomValues(new Uint8Array(16))).map((b) => b.toString(16).padStart(2, '0')).join('');
        tokenExp = now + PIN_SESSION_MS;
        return token;
      },
      closeSession: () => { token = null; tokenExp = 0; },
      hashPin: async (pin: string, salt: string) => sha256Hex(`tamadien:${salt}:${pin}:${salt}`),
      newSalt: () => Array.from(crypto.getRandomValues(new Uint8Array(8))).map((b) => b.toString(16).padStart(2, '0')).join(''),
      randomToken: () => Array.from(crypto.getRandomValues(new Uint8Array(24))).map((b) => b.toString(16).padStart(2, '0')).join(''),
      sha256Hex: async (s: string) => sha256Hex(s),
      biometricAvailable: false,
    };
    const res = await runAction(action, payload, ctx);
    persist(data);
    if (valid && tokenExp <= now) token = null;
    return res;
  };
}

export async function resetLocalData() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  try { localStorage.removeItem('tamadien_last_error'); } catch { /* ignore */ }
  try {
    const p = await getPrefs();
    await p?.Preferences.remove({ key: KEY });
  } catch { /* ignore */ }
}

/** Berkas cadangan untuk dibagikan lewat WhatsApp/Drive. */
export function backupText(data: Data): { text: string; child: string } {
  const file = exportSnapshot(data, Date.now());
  return { text: JSON.stringify(file), child: file.child };
}

/** Impor berkas cadangan: menimpa data lokal setelah dipanggil. */
export async function restoreBackup(text: string): Promise<{ ok: boolean; child?: string; error?: string }> {
  const res = importSnapshot(text);
  if (!res.ok) return { ok: false, error: (res as { ok: false; error: string }).error };
  persist(res.data);
  try { localStorage.setItem('tamadien_restored_at', String(Date.now())); } catch { /* ignore */ }
  return { ok: true, child: res.child };
}

export { emptyData };
