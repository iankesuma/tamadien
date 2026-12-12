// Uji balapan (race) pada /api/action: 10 perubahan bersamaan harus semuanya tersimpan.
const BASE = process.env.BASE || 'http://127.0.0.1:8790';
const post = async (action, payload = {}) => {
  const r = await fetch(`${BASE}/api/action`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action, payload }),
  });
  return r.json();
};

let fail = 0;
const ok = (cond, label, extra = '') => {
  if (cond) console.log('  ok  ', label, extra);
  else { fail++; console.log('  FAIL', label, extra); }
};

const created = await post('createpet', { childName: 'Race', petName: 'Uji', characterId: 'b1' });
ok(created.ok, 'profil dibuat', created.ok ? '' : created.error);

const st0 = await post('getstate');
const open = st0.state.tasks.filter((t) => t.status === 'open').slice(0, 10).map((t) => t.id);
ok(open.length === 10, 'sepuluh tugas terbuka tersedia', `ids=${open.length}`);

// 10 penyelesaian dikirim bersamaan: tanpa serialisasi sebagian tulisan akan hilang
const results = await Promise.all(open.map((id) => post('completetask', { taskId: id })));
const good = results.filter((r) => r.ok).length;
ok(good === 10, 'semua penyelesaian diterima', `ok=${good}/10`);

const st = await post('getstate');
const stillOpen = st.state.tasks.filter((t) => open.includes(t.id) && t.status === 'open').length;
const moved = st.state.tasks.filter((t) => open.includes(t.id) && t.status !== 'open').length;
ok(stillOpen === 0, 'tidak ada perubahan yang hilang', `masih terbuka=${stillOpen}`);
ok(moved === 10, 'kesepuluh tugas berpindah status', `berpindah=${moved}`);
ok(st.state.counts.pending >= 1, 'ibadah masuk antrean verifikasi', `pending=${st.state.counts.pending}`);

// health & error handling
const health = await fetch(`${BASE}/api/health`).then((r) => r.json());
ok(health.ok && health.profiles === 1, 'health memakai COUNT', JSON.stringify(health));
const bad = await fetch(`${BASE}/api/action`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{oops' });
ok(bad.status === 400 && (bad.headers.get('content-type') || '').includes('json'), 'JSON rusak -> 400 JSON', bad.status);
const unknown = await fetch(`${BASE}/api/nope`).then((r) => r.json());
ok(unknown.ok === false, 'aksi tak dikenal -> JSON', unknown.error);

console.log(fail === 0 ? '\nRACE TEST PASS' : `\nRACE TEST FAIL (${fail})`);
process.exit(fail === 0 ? 0 : 1);
