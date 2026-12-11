export const LOCAL_MODE = (import.meta as any).env?.VITE_LOCAL_MODE === '1';

export interface ApiResult { ok: boolean; error?: string; [k: string]: any }

let parentToken = sessionStorage.getItem('td_parent_token') || '';

export function parentTokenPresent() { return !!parentToken; }

function setToken(t: string) {
  parentToken = t;
  sessionStorage.setItem('td_parent_token', t);
}
export function clearToken() {
  parentToken = '';
  sessionStorage.removeItem('td_parent_token');
}

let localCall: ((action: string, payload: any, token: string) => Promise<ApiResult>) | null = null;

export async function call(action: string, payload: Record<string, any> = {}): Promise<ApiResult> {
  if (LOCAL_MODE) {
    if (!localCall) {
      const mod = await import('./local');
      const init = mod.createLocalCall();
      localCall = await Promise.race([
        init,
        new Promise((_, rej) => setTimeout(() => rej(new Error('Penyimpanan lokal tidak siap. Tutup lalu buka lagi aplikasi.')), 10000)),
      ]) as any;
    }
    const res = await localCall(action, payload, parentToken);
    if (res.token) setToken(res.token);
    if (action === 'endparentsession') clearToken();
    return res;
  }
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const r = await fetch('/api/action', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, payload, token: parentToken }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    const data = (await r.json()) as ApiResult;
    if (data?.token) setToken(data.token);
    if (action === 'endparentsession') clearToken();
    return data;
  } catch (e: any) {
    return { ok: false, error: 'Tidak bisa menghubungi server. Periksa koneksi ya.' };
  }
}
