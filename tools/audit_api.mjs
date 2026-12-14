// Audit API: setiap aksi dipanggil dengan payload buruk (kosong, tipe salah, angka negatif,
// string raksasa) — server harus selalu menjawab JSON, tidak crash, tidak 500.
const BASE = process.argv[2] || 'http://127.0.0.1:8791';
const ACTIONS = `getstate getparentstatus createpet createprofile switchprofile renamepet renameprofile resetpet
completetask addtask deletetask approvetask rejecttask getverificationhistory getparentdashboard setverifysettings
claimquestreward startgamesession claimgamereward buyitem useitem equipitem movehomeitem buycharacter buyegg
plantcrop watercrop harvestcrop careegg sleep markprogress setuppin verifypin changepin endparentsession setprefs
startbiometricregister startbiometriclogin finishbiometricregister finishbiometriclogin removebiometric`.split(/\s+/).filter(Boolean);

const cases = [
  ['kosong', {}],
  ['null', null],
  ['tipe salah', { taskId: 123, pin: [], amount: 'banyak', points: -9999 }],
  ['string raksasa', { title: 'A'.repeat(5000), pin: '9'.repeat(500), name: '<script>alert(1)</script>' }],
  ['id acak', { taskId: 'tidak-ada', characterId: 'zzz', itemKey: 'x', plot: 999, crop: 'bukan', pin: '0000' }],
  ['unicode', { title: '🧪 ñ 中文', name: "O'Brien; DROP TABLE pet;--" }],
];

const results = [];
async function post(action, payload) {
  const t = Date.now();
  const r = await fetch(`${BASE}/api/action`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action, payload }),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* bukan JSON */ }
  return { status: r.status, ms: Date.now() - t, json, text };
}

let bad = 0, slow = [];
for (const action of ACTIONS) {
  for (const [label, payload] of cases) {
    const res = await post(action, payload);
    const isJson = !!res.json;
    const is5xx = res.status >= 500;
    const crash = is5xx || !isJson;
    if (crash) {
      bad++;
      results.push(`${action} [${label}] -> HTTP ${res.status} ${isJson ? '' : 'NON-JSON'} ${res.text.slice(0, 90)}`);
    }
    if (res.ms > 400) slow.push(`${action}[${label}]=${res.ms}ms`);
  }
}
console.log(`aksi diuji: ${ACTIONS.length} x ${cases.length} payload = ${ACTIONS.length * cases.length} permintaan`);
console.log(bad === 0 ? 'TIDAK ADA 500 / NON-JSON' : `MASALAH: ${bad}`);
results.slice(0, 10).forEach((r) => console.log('  ', r));
console.log('lambat (>400ms):', slow.length ? slow.slice(0, 5).join(', ') : 'tidak ada');

// health + rate limit + payload besar
const h = await fetch(`${BASE}/api/health`).then((r) => r.json()).catch(() => null);
console.log('health:', JSON.stringify(h));

let codes = {};
for (let i = 0; i < 140; i++) {
  const r = await fetch(`${BASE}/api/action`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'getstate', payload: {} }),
  });
  codes[r.status] = (codes[r.status] || 0) + 1;
}
console.log('140 aksi berturut-turut:', JSON.stringify(codes), codes[429] ? '(rate limit aktif)' : '(rate limit TIDAK aktif)');
console.log('health saat kena limit:', await fetch(`${BASE}/api/health`).then((r) => r.status));

await new Promise((r) => setTimeout(r, 10_500));
const after = await fetch(`${BASE}/api/action`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ action: 'getstate', payload: {} }),
});
console.log('setelah 10,5 dtk:', after.status, '(harus 200 = pulih)');

const big = await fetch(`${BASE}/api/action`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ action: 'getstate', payload: { x: 'a'.repeat(400_000) } }),
}).then(async (r) => `${r.status} ${(await r.text()).slice(0, 60)}`).catch((e) => 'ERR ' + e.message);
console.log('payload 400KB:', big);

const finalState = await fetch(`${BASE}/api/action`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ action: 'getstate', payload: {} }),
}).then((r) => r.json());
console.log('state akhir:', finalState.ok
  ? `ok, pet=${finalState.state.pet ? 1 : 0}, tasks=${(finalState.state.tasks || []).length}`
  : JSON.stringify(finalState));
