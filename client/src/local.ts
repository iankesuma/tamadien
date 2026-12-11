import { runAction, PIN_SESSION_MS, type ActionCtx } from '../../shared/src/actions';
import { emptyData, type Data } from '../../shared/src/types';
import { sha256Hex } from '../../shared/src/hash';

// Offline persistence for the APK build: the same engine (41 actions) runs inside the WebView and the
// whole relational snapshot is stored as one JSON document in localStorage.
const KEY = 'tamadien_db_v1';

function readRaw(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyData();
    return { ...emptyData(), ...JSON.parse(raw) };
  } catch {
    return emptyData();
  }
}

function persist(data: Data) {
  const write = () => localStorage.setItem(KEY, JSON.stringify(data));
  try {
    write();
  } catch {
    // quota guard: trim the oldest journal rows, then retry once
    data.activity_log = data.activity_log.slice(-300);
    data.verification_log = data.verification_log.slice(-300);
    data.game_sessions = data.game_sessions.slice(-20);
    try { write(); } catch { /* keep working in memory */ }
  }
}

export async function createLocalCall() {
  const data: Data = readRaw();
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
}
