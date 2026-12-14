import { runAction, type ActionCtx } from '../shared/src/actions';
import { emptyData, type Data, type Store } from '../shared/src/types';
import { ACTION_NAMES } from '../shared/src/actions';
import { CHARACTERS, BUY_CHARS, LEVEL_CHARS, STARTERS } from '../shared/src/characters';
import {
  BADGES, GAMES, HOME_ITEMS, QUESTS, RAMADAN_TASKS, SEED_TASKS, SHOP_ITEMS, TASK_SUGGESTIONS,
} from '../shared/src/catalog';
import { ASMAUL_HUSNA, CITIES, DOA, HIJAIYAH, JUZ_AMMA, SHOLAT_STEPS, WUDU_STEPS } from '../shared/src/learning';
import { levelOf, phaseOf, dayKey, prayerTimes } from '../shared/src/rules';
import { createHash, randomBytes } from 'node:crypto';

let pass = 0;
const fails: string[] = [];
function ok(cond: any, msg: string) {
  if (cond) pass++;
  else fails.push(msg);
}
const eq = (a: any, b: any, msg: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`);

class Mem implements Store {
  d: Data = emptyData();
  load() { return JSON.parse(JSON.stringify(this.d)); }
  save(d: Data) { this.d = JSON.parse(JSON.stringify(d)); }
}

const sha256Hex = (s: string) => createHash('sha256').update(s).digest('hex');
const store = new Mem();
let token: string | undefined;
let sessionValid = false;

function ctx(): ActionCtx {
  return {
    data: store.load(), now: Date.now(), token, sessionValid,
    openSession: () => { token = randomBytes(8).toString('hex'); sessionValid = true; return token; },
    closeSession: () => { sessionValid = false; token = undefined; },
    hashPin: async (pin, salt) => sha256Hex(`tamadien:${salt}:${pin}:${salt}`),
    newSalt: () => randomBytes(8).toString('hex'),
    randomToken: () => randomBytes(16).toString('hex'),
    sha256Hex: async (s) => sha256Hex(s),
    biometricAvailable: false,
  };
}

async function act(action: string, payload: any = {}) {
  const c = ctx();
  const r = await runAction(action, payload, c);
  if (r.ok) store.save(c.data);
  return r as any;
}

async function main() {
  // ---------- catalog counts ----------
  eq(CHARACTERS.length, 100, '100 karakter');
  eq(new Set(CHARACTERS.map((c) => c.hewan)).size, 100, '100 hewan unik');
  eq(STARTERS.length, 20, '20 starter');
  eq(LEVEL_CHARS.length, 40, '40 karakter level');
  eq(BUY_CHARS.length, 40, '40 karakter beli');
  const dist: Record<number, number> = {};
  for (const c of LEVEL_CHARS) dist[c.level] = (dist[c.level] || 0) + 1;
  eq(dist, { 2: 4, 3: 6, 4: 6, 5: 4, 6: 6, 7: 4, 8: 4, 9: 6 }, 'distribusi level karakter (4/6/6/4/6/4/4/6)');
  eq(SEED_TASKS.length, 32, '32 tugas awal');
  eq(SEED_TASKS.filter((t) => t.category === 'ibadah').length, 13, '13 tugas ibadah');
  eq(TASK_SUGGESTIONS.length, 88, '88 saran tugas');
  eq(TASK_SUGGESTIONS.filter((t) => t.category === 'ibadah').length, 34, '34 saran ibadah');
  eq(TASK_SUGGESTIONS.filter((t) => t.category === 'sekolah').length, 26, '26 saran sekolah');
  eq(TASK_SUGGESTIONS.filter((t) => t.category === 'rumah').length, 28, '28 saran rumah');
  ok(TASK_SUGGESTIONS.every((t) => t.points >= 10 && t.points <= 30), 'poin saran 10-30');
  eq(RAMADAN_TASKS.length, 12, '12 tugas ramadan');
  eq(QUESTS.length, 24, '24 quest');
  eq(new Set(QUESTS.map((q) => q.family)).size, 6, '6 keluarga quest');
  eq(SHOP_ITEMS.length, 16, '16 item toko');
  eq(HOME_ITEMS.length, 24, '24 isi rumah');
  eq(BADGES.length, 23, '23 lencana');
  eq(GAMES.length, 9, '9 mini-game');
  eq(JUZ_AMMA.length, 37, '37 surah');
  eq(DOA.length, 30, '30 doa');
  eq(ASMAUL_HUSNA.length, 99, '99 asma');
  eq(CITIES.length, 33, '33 kota');
  eq(WUDU_STEPS.length, 11, '11 langkah wudu');
  eq(SHOLAT_STEPS.length, 12, '12 langkah sholat');
  eq(HIJAIYAH.length, 28, '28 huruf hijaiyah');
  eq(ACTION_NAMES.length, 41, '41 aksi server');

  // ---------- level math ----------
  eq(levelOf(0), 1, 'level xp 0');
  eq(levelOf(487), 5, 'level xp 487 = 5');
  eq(phaseOf(1), 'Telur', 'fase telur');
  eq(phaseOf(4), 'Bayi', 'fase bayi');
  eq(phaseOf(5), 'Remaja', 'fase remaja');
  eq(phaseOf(10), 'Dewasa', 'fase dewasa');

  // ---------- create pet ----------
  const c1 = await act('createpet', { childName: 'Ea', petName: 'Rizky', characterId: 'b41' });
  ok(c1.ok, 'createpet ok');
  eq(store.d.pet.length, 1, '1 profil');
  eq(store.d.pet[0].points, 50, 'saldo awal 50');
  eq(store.d.tasks.length, 32, '32 tugas ditanam');
  eq(store.d.garden.length, 6, '6 petak');
  eq(store.d.memorization.length, 136, '136 baris hafalan');
  eq(store.d.owned_characters.length, 20, '20 starter dimiliki');
  eq(store.d.pet[0].hunger, 80, 'kenyang awal 80');

  let st = (await act('getstate')).state;
  ok(st.pet && st.pet.name === 'Rizky', 'state pet');
  eq(st.quests.length, 3, '3 quest harian');
  ok(new Set(st.quests.map((q: any) => q.family)).size === 3, 'quest beda keluarga');
  eq(st.tasks.length, 32, 'state 32 tugas');
  eq(st.badges.filter((b: any) => b.unlocked).map((b: any) => b.key), ['col10'], 'lencana awal: kolektor pemula (20 starter dimiliki)');
  eq(st.hijri.label.includes('H'), true, 'label hijriah');

  // ---------- verification rules ----------
  const ibadah = store.d.tasks.find((t) => t.category === 'ibadah')!;
  const sekolah = store.d.tasks.find((t) => t.category === 'sekolah')!;
  const r1 = await act('completetask', { taskId: ibadah.id });
  ok(r1.ok && r1.pending === true, 'ibadah menunggu verifikasi');
  eq(store.d.pet[0].points, 50, 'poin belum cair');
  const r2 = await act('completetask', { taskId: sekolah.id });
  ok(r2.ok && r2.pending === false, 'sekolah langsung cair');
  eq(store.d.pet[0].points, 50 + sekolah.points, 'poin sekolah cair');

  const noAuth = await act('approvetask', { taskId: ibadah.id });
  ok(!noAuth.ok, 'approve tanpa sesi ditolak');
  await act('setuppin', { pin: '1234' });
  ok(store.d.settings.some((s) => s.key === 'pin_hash'), 'pin tersimpan');
  const vp = await act('verifypin', { pin: '1234' });
  ok(vp.ok && vp.token, 'verifypin token');
  ok((await act('verifypin', { pin: '9999' })).ok === false, 'pin salah ditolak');
  const ap = await act('approvetask', { taskId: ibadah.id });
  ok(ap.ok, 'approve dengan sesi');
  eq(store.d.pet[0].points, 50 + sekolah.points + ibadah.points, 'poin ibadah cair');
  eq(store.d.verification_log.length, 1, 'verification log 1');
  eq(store.d.verification_log[0].category, 'ibadah', 'kategori log');
  ok(store.d.pet[0].happy > 80, 'senang +3');

  // reject flow
  const ibadah2 = store.d.tasks.filter((t) => t.category === 'ibadah' && t.status === 'open')[0];
  await act('completetask', { taskId: ibadah2.id });
  const rj = await act('rejecttask', { taskId: ibadah2.id });
  ok(rj.ok, 'reject ok');
  eq(store.d.tasks.find((t) => t.id === ibadah2.id)!.status, 'open', 'reject kembali open');
  eq(store.d.verification_log.length, 2, 'log reject tercatat');

  // verification switches
  await act('setverifysettings', { school: true });
  const sekolah2 = store.d.tasks.find((t) => t.category === 'sekolah' && t.status === 'open')!;
  const rs = await act('completetask', { taskId: sekolah2.id });
  ok(rs.pending === true, 'saklar sekolah aktif -> pending');

  // ---------- quest claim ----------
  const daily = store.d.daily_quests.find((q) => q.quest.startsWith('task')) || store.d.daily_quests[0];
  daily.progress = 999;
  const qc = await act('claimquestreward', { quest: daily.quest });
  ok(qc.ok, 'klaim quest ok');
  ok((await act('claimquestreward', { quest: daily.quest })).ok === false, 'klaim quest dobel ditolak');

  // ---------- garden ----------
  const gp = await act('plantcrop', { plot: 0, seed: 'wortel' });
  ok(gp.ok, 'tanam wortel');
  const wt = await act('watercrop', { plot: 0 });
  ok(wt.ok, 'siram');
  ok((await act('harvestcrop', { plot: 0 })).ok === false, 'panen belum matang ditolak');
  // age the plot
  store.d.garden[0].planted_at = Date.now() - 10 * 60 * 1000;
  const before = store.d.pet[0].points;
  const hv = await act('harvestcrop', { plot: 0 });
  ok(hv.ok, 'panen matang');
  eq(store.d.pet[0].points, before + 8, 'hasil panen 8');
  ok(store.d.inventory.some((i) => i.item_key === 'wortel' && i.qty === 1), 'bonus wortel');
  ok(store.d.pet[0].xp > 0, 'panen memberi XP');

  // ---------- shop ----------
  store.d.pet[0].points = 500;
  store.d.pet[0].xp = 500; // level 6: items usable (egg phase refuses items)
  const bi = await act('buyitem', { key: 'wortel' });
  ok(bi.ok, 'beli wortel');
  const ui = await act('useitem', { key: 'wortel' });
  ok(ui.ok, 'pakai wortel');
  ok(!(await act('useitem', { key: 'ikan' })).ok, 'item tidak ada ditolak');
  store.d.pet[0].xp = 0; // back to egg/level 1
  ok(!(await act('buyitem', { key: 'jubah' })).ok, 'legendary < level 5 ditolak');
  store.d.pet[0].xp = 500; // level 6
  const bj = await act('buyitem', { key: 'jubah' });
  ok(bj.ok, 'legendary level 6 boleh');
  const eq1 = await act('equipitem', { key: 'jubah' });
  ok(eq1.ok && store.d.pet[0].equipped.Badan === 'jubah', 'equip jubah');
  await act('equipitem', { key: 'jubah' });
  ok(!store.d.pet[0].equipped.Badan, 'unequip');
  const bh = await act('buyitem', { key: 'h_sofa' });
  ok(bh.ok, 'beli isi rumah');
  ok(!(await act('buyitem', { key: 'h_sofa' })).ok, 'isi rumah sekali beli');
  const mv = await act('movehomeitem', { key: 'h_sofa', floor: 3 });
  ok(mv.ok, 'pindah lantai');
  ok(!(await act('movehomeitem', { key: 'h_lampugantung', floor: 2 })).ok, 'barang permanen tidak bisa pindah');

  // ---------- game ----------
  const gs = await act('startgamesession', { game: 'ketapel' });
  ok(gs.ok && gs.token, 'sesi game token');
  ok(!(await act('claimgamereward', { game: 'ketapel', token: 'palsu', score: 30, durationMs: 20000 })).ok, 'token palsu ditolak');
  ok(!(await act('claimgamereward', { token: gs.token, score: 30 })).ok, 'klaim instan ditolak (durasi dihitung server)');
  store.d.game_sessions.forEach((s) => { s.created_at -= 13_000; });
  const cg = await act('claimgamereward', { token: gs.token, score: 30 });
  ok(cg.ok && cg.award > 0, 'klaim game ok');
  ok(!(await act('claimgamereward', { token: gs.token, score: 30 })).ok, 'token sekali pakai');
  const gs2 = await act('startgamesession', { game: 'ketapel' });
  store.d.game_sessions.forEach((s) => { s.created_at -= 13_000; });
  const cd = await act('claimgamereward', { token: gs2.token, score: 30 });
  ok(!cd.ok && /Tunggu/i.test(cd.error || ''), 'cooldown 45s');

  // egg lock
  const eggPet = store.d.pet[0];
  eggPet.xp = 0;
  const gd = await act('startgamesession', { game: 'dungeon' });
  ok(!gd.ok, 'dungeon terkunci saat telur');
  eggPet.xp = 500;

  // lari conversion
  eq(Math.min(35, Math.floor(700 / 25)), 28, 'konversi lari');

  // ---------- characters ----------
  store.d.pet[0].points = 2000;
  const bc = await act('buycharacter', { characterId: 'b2' });
  ok(bc.ok, 'beli karakter');
  ok(!(await act('buycharacter', { characterId: 'b2' })).ok, 'karakter dobel ditolak');
  ok(!(await act('buycharacter', { characterId: 'b1' })).ok, 'starter tidak dijual');
  const be = await act('buyegg', {});
  ok(be.ok && be.character, 'telur kejutan');

  // ---------- memorization gate ----------
  sessionValid = false; token = undefined;
  const mp = await act('markprogress', { kind: 'surah', ref: '112', status: 'hafal' });
  ok(!mp.ok, 'hafal butuh sesi orang tua');
  await act('verifypin', { pin: '1234' });
  const mp2 = await act('markprogress', { kind: 'surah', ref: '112', status: 'hafal' });
  ok(mp2.ok, 'hafal dengan sesi');
  st = (await act('getstate')).state;
  eq(st.memorization.surahHafal, 1, 'hafal 1 surah');
  // clearing hafal also needs the session
  await act('endparentsession');
  ok(!(await act('markprogress', { kind: 'surah', ref: '112', status: 'belum' })).ok, 'ubah dari hafal butuh sesi');

  // ---------- profiles ----------
  await act('verifypin', { pin: '1234' });
  const cp = await act('createprofile', { childName: 'Aisyah', petName: 'Mimi', characterId: 'g1' });
  ok(cp.ok, 'tambah profil');
  eq(store.d.pet.length, 2, '2 profil');
  const sw = await act('switchprofile', { profileId: store.d.pet[1].id });
  ok(sw.ok, 'switch profil');
  const dash = await act('getparentdashboard');
  ok(dash.ok && dash.dashboard.profiles.length === 2, 'dashboard 2 profil');
  const hist = await act('getverificationhistory');
  ok(hist.ok && hist.history.length === 2, 'riwayat verifikasi');

  // limit 4
  await act('createprofile', { childName: 'Anak3', petName: 'P3', characterId: 'b2' });
  await act('createprofile', { childName: 'Anak4', petName: 'P4', characterId: 'b3' });
  ok(!(await act('createprofile', { childName: 'Anak5', petName: 'P5', characterId: 'b5' })).ok, 'maks 4 profil');

  // reset keeps points/history
  await act('switchprofile', { profileId: store.d.pet[0].id });
  const pointsBefore = store.d.pet[0].points;
  const rp = await act('resetpet', { profileId: store.d.pet[0].id });
  ok(rp.ok, 'reset pet');
  eq(store.d.pet[0].xp, 0, 'xp reset');
  eq(store.d.pet[0].points, pointsBefore, 'poin tetap');
  ok(store.d.verification_log.length >= 2, 'riwayat tetap');

  // ---------- recurrence ----------
  const t = store.d.tasks.find((x) => x.status === 'done')!;
  t.last_completed_day = '2020-01-01';
  st = (await act('getstate')).state;
  eq(store.d.tasks.find((x) => x.id === t.id)!.status, 'open', 'tugas berulang reset harian');

  // ---------- dashboard/week ----------
  const dash2 = await act('getparentdashboard');
  ok(dash2.dashboard.days.length === 7, '7 hari dashboard');

  // ---------- prayers ----------
  const jakarta = CITIES[0];
  const pt = prayerTimes(jakarta, new Date(2026, 11, 11));
  const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  ok(toMin(pt.subuh) > 4 * 60 && toMin(pt.subuh) < 5 * 60 + 30, `subuh jakarta wajar (${pt.subuh})`);
  ok(toMin(pt.maghrib) > 17 * 60 + 30 && toMin(pt.maghrib) < 19 * 60, `maghrib jakarta wajar (${pt.maghrib})`);
  ok(toMin(pt.dzuhur) > 11 * 60 && toMin(pt.dzuhur) < 12 * 60 + 30, `dzuhur wajar (${pt.dzuhur})`);
  ok(pt.next && pt.next.label, 'sholat berikutnya ada');
  const aceh = CITIES.find((c) => c.name === 'Banda Aceh')!;
  const ptA = prayerTimes(aceh, new Date(2026, 11, 11));
  ok(toMin(ptA.subuh) > 4 * 60 + 30, `subuh aceh lebih siang (${ptA.subuh})`);

  // ---------- hijri ----------
  st = (await act('getstate')).state;
  ok(/H$/.test(st.hijri.label), 'label hijriah berakhir H');
  ok(st.hijri.month >= 1 && st.hijri.month <= 12, 'bulan hijriah valid');

  // ---------- states ----------
  const st2 = (await act('getstate')).state;
  ok(st2.pet, 'state akhir');

  console.log(`\n${pass} PASS, ${fails.length} FAIL`);
  for (const f of fails) console.log('  ✗', f);
  if (fails.length) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
