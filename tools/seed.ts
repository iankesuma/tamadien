// Seeds a demo profile that mirrors the documented live snapshot (level 5,87 / 151 poin / 10 menunggu).
import { SqliteStore } from '../server/src/db';
import { runAction, type ActionCtx } from '../shared/src/actions';
import { createHash, randomBytes } from 'node:crypto';
import { uid } from '../shared/src/rules';

const sha256Hex = (s: string) => createHash('sha256').update(s).digest('hex');
const store = new SqliteStore(process.env.TAMADIEN_DB || 'server/data/dev.db');
let token: string | undefined;
let sessionValid = false;

const ctx = (data: any, now = Date.now()): ActionCtx => ({
  data, now, token, sessionValid,
  openSession: () => { token = randomBytes(8).toString('hex'); sessionValid = true; return token; },
  closeSession: () => { sessionValid = false; token = undefined; },
  hashPin: async (pin, salt) => sha256Hex(`tamadien:${salt}:${pin}:${salt}`),
  newSalt: () => randomBytes(8).toString('hex'),
  randomToken: () => randomBytes(16).toString('hex'),
  sha256Hex: async (s) => sha256Hex(s),
  biometricAvailable: false,
});

async function act(action: string, payload: any = {}) {
  const data = store.load();
  const c = ctx(data);
  const r = await runAction(action, payload, c);
  if (r.ok) store.save(c.data);
  return r as any;
}

const run = async () => {
  if (!store.load().pet.length) {
    await act('createpet', { childName: 'Ea', petName: 'Rizky', characterId: 'b41' });
  }
  await act('setuppin', { pin: '1234' });

  // level 5,87 with 151 points
  let d = store.load();
  const pet = d.pet[0];
  pet.xp = 487; pet.level = 5; pet.points = 151; pet.hunger = 72; pet.happy = 84; pet.health = 90; pet.clean = 68;
  pet.stats_updated_at = Date.now();
  store.save(d);
  await act('getstate'); // unlocks level characters

  // 10 pending + 12 approved tasks
  d = store.load();
  const ibadah = d.tasks.filter((t) => t.category === 'ibadah');
  const sekolah = d.tasks.filter((t) => t.category === 'sekolah');
  const rumah = d.tasks.filter((t) => t.category === 'rumah');
  for (const t of [...ibadah.slice(0, 8), ...rumah.slice(0, 2)]) {
    t.status = 'pending'; t.completed_at = Date.now();
  }
  for (const t of [...sekolah.slice(0, 5), ...rumah.slice(2, 7), ...ibadah.slice(8)]) {
    t.status = 'done'; t.completed_at = Date.now() - 86400000; t.last_completed_day = null;
  }
  // verification log history + streak
  for (let i = 0; i < 6; i++) {
    d.verification_log.push({
      id: uid(), profile_id: pet.id, task_id: ibadah[i]?.id || 'x', task_title: ibadah[i]?.title || 'Tugas',
      approved: 1, points: 15, at: Date.now() - i * 86400000, category: 'ibadah',
    } as any);
  }
  // garden: 6 kurma ready
  for (let i = 0; i < 6; i++) {
    const g = d.garden.find((x) => x.plot === i)!;
    g.crop = 'kurma'; g.watered = 1; g.planted_at = Date.now() - 900000;
  }
  // memorization
  for (const ref of ['112', '113', '114']) {
    const m = d.memorization.find((x) => x.kind === 'surah' && x.ref === ref);
    if (m) m.status = 'hafal';
  }
  for (let i = 1; i <= 12; i++) {
    const m = d.memorization.find((x) => x.kind === 'asma' && x.ref === String(i));
    if (m) m.status = 'hafal';
  }
  // inventory: food + accessories + house items
  const items = [
    ['wortel', 3], ['susu', 2], ['kue', 1], ['sabun', 2], ['bola', 2], ['kurma', 1],
    ['peci', 1], ['kacamata', 1], ['h_sofa', 1], ['h_rakbuku', 1], ['h_lampugantung', 1],
    ['h_kasur', 1], ['h_sajadah', 1], ['h_lentera', 1],
  ] as [string, number][];
  for (const [key, qty] of items) {
    const row = d.inventory.find((i) => i.item_key === key);
    if (row) row.qty = qty; else d.inventory.push({ id: uid(), profile_id: pet.id, item_key: key, qty });
  }
  pet.equipped = { Kepala: 'peci', Mata: 'kacamata' };
  // activity log
  const texts: [number, string, string][] = [
    [20, "Mengaji 1 halaman Al-Qur'an (+20)", 'task'],
    [45, 'Panen Pohon Kurma (+45)', 'harvest'],
    [12, 'Mini-game Ketapel Bintang (+12)', 'game'],
    [-60, 'Beli Peci Hitam (-60)', 'buy'],
    [20, 'Disetujui: Sedekah hari ini (+20)', 'approve'],
  ];
  texts.forEach(([delta, text, kind], i) => {
    d.activity_log.push({ id: uid(), profile_id: pet.id, delta, text, at: Date.now() - i * 3600000, kind } as any);
  });
  store.save(d);
  const st = await act('getstate');
  console.log('seeded', {
    profiles: st.state.profiles.length,
    points: st.state.pet.points,
    level: st.state.pet.level,
    owned: st.state.owned.length,
    pending: st.state.counts.pending,
    quests: st.state.quests.map((q: any) => q.label),
    badges: st.state.badges.filter((b: any) => b.unlocked).length,
    gardenReady: st.state.counts.gardenReady,
  });
};

run().then(() => process.exit(0));
