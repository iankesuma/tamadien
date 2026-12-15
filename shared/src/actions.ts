import {
  ACCESSORIES, CONSUMABLES, DAILY_GAME_CAP, EGG_PRICE, GAME_BY_ID, GAME_CLAIM_COOLDOWN_MS,
  GAME_TOKEN_TTL_MS, HOME_BY_KEY, HOME_ITEMS, ITEM_BY_KEY, PLOTS, QUEST_BY_KEY, RAMADAN_TASKS,
  SEEDS, SEED_BY_KEY, SEED_TASKS, SHOP_ITEMS,
} from './catalog';
import { BUY_CHARS, CHAR_BY_ID, CHARACTERS, STARTERS, themeBonusPct, type Character } from './characters';
import { ASMAUL_HUSNA, JUZ_AMMA } from './learning';
import type { ActionErr, ActionResult, Category, Data, GameId, PetRow, TaskRow } from './types';
import {
  addPoints, addXp, applyDecay, badgeState, bumpQuest, clamp, dayKey, effectiveGrowMs, ensureDailyQuests,
  getSetting, hijriParts, ibadahStreak, levelOf, lariPoints, logActivity, newBadges, phaseOf, PHASE_DUNGEON,
  questsForDay, setSetting, shiftDay, syncLevelCharacters, uid, utcDayKey,
} from './rules';

export interface Session { token: string; expires: number }
export interface ActionCtx {
  data: Data;
  now: number;
  token?: string;
  sessionValid: boolean;
  openSession: () => string;      // returns a fresh parent token (15 min)
  closeSession: () => void;
  hashPin: (pin: string, salt: string) => Promise<string>;
  newSalt: () => string;
  randomToken: () => string;
  sha256Hex: (s: string) => Promise<string>;
  biometricAvailable: boolean;
}

const ACTIONS = new Set([
  'getstate', 'getparentstatus', 'createpet', 'createprofile', 'switchprofile', 'renamepet', 'renameprofile',
  'resetpet', 'completetask', 'addtask', 'deletetask', 'approvetask', 'rejecttask', 'getverificationhistory',
  'getparentdashboard', 'setverifysettings',  'claimquestreward', 'startgamesession', 'claimgamereward', 'setplayrules', 'setholiday',
  'buyitem', 'useitem', 'equipitem', 'movehomeitem', 'buycharacter', 'buyegg', 'plantcrop', 'watercrop',
  'harvestcrop', 'careegg', 'sleep', 'markprogress', 'setuppin', 'verifypin', 'changepin',
  'endparentsession', 'startbiometricregister', 'finishbiometricregister', 'startbiometriclogin',
  'finishbiometriclogin', 'removebiometric', 'setprefs',
]);

export const ACTION_NAMES = [...ACTIONS];

const err = (error: string): ActionErr => ({ ok: false, error });
const PIN_SESSION_MS = 15 * 60 * 1000;

function activePet(d: Data): PetRow | null {
  const id = getSetting(d, 'active_profile', '');
  return d.pet.find((p) => p.id === id) || d.pet[0] || null;
}
function requirePet(d: Data): PetRow | ActionErr {
  const p = activePet(d);
  return p || err('Belum ada profil. Buat profil dulu ya.');
}
const isObj = (x: any) => x && typeof x === 'object';

// ---------- aturan main (kunci game & batas menit) ----------
function approvedToday(d: Data, profileId: string, today: string): boolean {
  return d.verification_log.some((v) => v.profile_id === profileId && v.approved && dayKey(v.at) === today);
}
function playMinutes(d: Data, profileId: string, day: string): number {
  return Math.max(0, Number(getSetting(d, `play_min:${day}:${profileId}`, '0')) || 0);
}
function gamesLocked(d: Data, pet: PetRow, now: number): boolean {
  if (getSetting(d, 'lock_games', '0') !== '1') return false;
  return !approvedToday(d, pet.id, dayKey(now));
}

function verificationRequired(d: Data, category: Category): boolean {
  if (category === 'ibadah') return true;
  if (category === 'sekolah') return getSetting(d, 'verify_school', '0') === '1';
  return getSetting(d, 'verify_home', '0') === '1';
}

function taskRows(d: Data, profileId: string): TaskRow[] {
  return d.tasks.filter((t) => t.profile_id === profileId);
}

// Recurring tasks come back the next local day; pending ones stay pending.
function resetRecurring(d: Data, pet: PetRow, today: string) {
  for (const t of taskRows(d, pet.id)) {
    if (t.recurring && t.status === 'done' && t.last_completed_day !== today) {
      t.status = 'open';
      t.completed_at = null;
    }
  }
}

function pendingCount(d: Data) {
  return d.tasks.filter((t) => t.status === 'pending').length;
}

function homeFloors(d: Data, profileId: string): Record<string, number> {
  try { return JSON.parse(getSetting(d, `home_floors_${profileId}`, '{}')); } catch { return {}; }
}
function setHomeFloor(d: Data, profileId: string, key: string, floor: number) {
  const map = homeFloors(d, profileId);
  map[key] = floor;
  setSetting(d, `home_floors_${profileId}`, JSON.stringify(map));
}

function ensureDefaults(d: Data, pet: PetRow) {
  if (!d.garden.some((g) => g.profile_id === pet.id)) {
    for (let i = 0; i < PLOTS; i++) d.garden.push({ profile_id: pet.id, plot: i, crop: null, planted_at: null, watered: 0 });
  }
  if (!d.memorization.some((m) => m.profile_id === pet.id)) {
    for (const s of JUZ_AMMA) d.memorization.push({ profile_id: pet.id, kind: 'surah', ref: String(s.no), status: 'belum' });
    for (const a of ASMAUL_HUSNA) d.memorization.push({ profile_id: pet.id, kind: 'asma', ref: String(a.no), status: 'belum' });
  }
  syncLevelCharacters(d, pet);
}

function addProfile(d: Data, now: number, childName: string, petName: string, characterId: string): PetRow | ActionErr {
  if (d.pet.length >= 4) return err('Maksimal 4 profil anak.');
  const ch = CHAR_BY_ID.get(characterId);
  if (!ch || ch.type !== 'starter') return err('Pilih karakter starter dulu ya.');
  const pet: PetRow = {
    id: uid(), child_name: childName.slice(0, 24) || 'Anak', name: petName.slice(0, 20) || ch.nama,
    character_id: ch.id, level: 1, xp: 0, points: 50, hunger: 80, happy: 80, health: 90, clean: 80,
    equipped: {}, stats_updated_at: now, created_at: now,
  };
  d.pet.push(pet);
  // All 20 starters belong to the child from the beginning; the chosen one is the active pet.
  for (const st of STARTERS) {
    d.owned_characters.push({ profile_id: pet.id, character_id: st.id, obtained_at: now });
  }
  for (const t of SEED_TASKS) {
    d.tasks.push({
      id: uid(), profile_id: pet.id, title: t.title, category: t.category, points: t.points,
      status: 'open', recurring: 1, created_at: now, completed_at: null, last_completed_day: null,
    });
  }
  ensureDefaults(d, pet);
  // Badges already earned at creation (e.g. 10 collection from the 20 starters) are marked as seen,
  // so a brand-new profile does not open with a celebration modal.
  const initialUnlocked = badgeState(d, pet).filter((b) => b.unlocked).map((b) => b.key);
  if (initialUnlocked.length) {
    setSetting(d, `badges_seen_${pet.id}`, JSON.stringify(Object.fromEntries(initialUnlocked.map((k) => [k, now]))));
  }
  logActivity(d, pet.id, 0, `Profil ${childName} dibuat bersama ${ch.nama} si ${ch.hewan}`, 'profile', now);
  d.activity_log.push({ id: uid(), profile_id: pet.id, delta: 50, text: 'Bonus karakter 50 Poin Berkah', at: now, kind: 'bonus' } as any);
  setSetting(d, 'active_profile', pet.id);
  return pet;
}

function plantRamadanIfNeeded(d: Data, pet: PetRow, now: number) {
  const h = hijriParts(now);
  if (h.month !== 9) return;
  const key = `ramadan_${pet.id}_${h.year}`;
  if (getSetting(d, key, '') === '1') return;
  for (const t of RAMADAN_TASKS) {
    d.tasks.push({
      id: uid(), profile_id: pet.id, title: `[Ramadan] ${t.title}`, category: t.category, points: t.points,
      status: 'open', recurring: 1, created_at: now, completed_at: null, last_completed_day: null,
    });
  }
  setSetting(d, key, '1');
  logActivity(d, pet.id, 0, 'Mode Ramadan aktif — 12 tugas Ramadan ditanam', 'ramadan', now);
}

function ensureQuests(d: Data, pet: PetRow, now: number) {
  const rows = ensureDailyQuests(d, pet, dayKey(now), now);
  return rows.map((r) => {
    const def = QUEST_BY_KEY.get(r.quest);
    return { key: r.quest, label: def?.label || r.quest, target: def?.target || 1, reward: def?.reward || 0, family: def?.family, progress: r.progress, claimed: !!r.claimed, ready: !!def && r.progress >= def.target && !r.claimed };
  });
}

function stateFor(d: Data, pet: PetRow, now: number) {
  resetRecurring(d, pet, dayKey(now));
  ensureDefaults(d, pet);
  plantRamadanIfNeeded(d, pet, now);
  const ch = CHAR_BY_ID.get(pet.character_id);
  const quests = ensureQuests(d, pet, now);
  const badges = badgeState(d, pet);
  const act = d.activity_log.filter((a) => a.profile_id === pet.id).sort((a, b) => b.at - a.at).slice(0, 30);
  const mem = d.memorization.filter((m) => m.profile_id === pet.id);
  const h = hijriParts(now);
  const garden = d.garden.filter((g) => g.profile_id === pet.id).sort((a, b) => a.plot - b.plot);
  const floors = homeFloors(d, pet.id);
  const owned = d.owned_characters.filter((o) => o.profile_id === pet.id).map((o) => o.character_id);
  const level = levelOf(pet.xp);
  return {
    serverNow: now,
    pet: { ...pet, level, phase: phaseOf(level), xpIntoLevel: pet.xp % 100, character: ch || null },
    profiles: d.pet.map((p) => ({
      id: p.id, child_name: p.child_name, name: p.name, character_id: p.character_id, level: levelOf(p.xp),
      xp: p.xp, points: p.points, phase: phaseOf(levelOf(p.xp)),
    })),
    tasks: taskRows(d, pet.id).map((t) => ({ ...t, needsVerification: verificationRequired(d, t.category) })),
    inventory: d.inventory.filter((i) => i.profile_id === pet.id),
    garden: garden.map((g) => {
      const seed = g.crop ? SEED_BY_KEY.get(g.crop) : null;
      const growMs = seed ? effectiveGrowMs(seed.growSeconds, pet) : 0;
      const ready = !!(g.crop && g.watered && g.planted_at && now - g.planted_at >= growMs);
      const progress = g.crop && g.planted_at ? Math.min(1, (now - g.planted_at) / growMs) : 0;
      return { ...g, seed: seed ? { key: seed.key, name: seed.name, reward: seed.reward } : null, ready, progress, growMs };
    }),
    owned,
    badges,
    newBadges: newBadges(d, pet),
    quests,
    activity: act,
    memorization: {
      surahTotal: JUZ_AMMA.length,
      surahHafal: mem.filter((m) => m.kind === 'surah' && m.status === 'hafal').length,
      surahRows: mem.filter((m) => m.kind === 'surah'),
      asmaTotal: ASMAUL_HUSNA.length,
      asmaHafal: mem.filter((m) => m.kind === 'asma' && m.status === 'hafal').length,
      asmaRows: mem.filter((m) => m.kind === 'asma'),
    },
    hijri: h,
    streak: ibadahStreak(d, pet.id, dayKey(now)),
    settings: {
      city: getSetting(d, 'city', 'Jakarta'),
      volBgm: Number(getSetting(d, 'vol_bgm', '0.5')),
      volSfx: Number(getSetting(d, 'vol_sfx', '0.9')),
      verifySchool: getSetting(d, 'verify_school', '0') === '1',
      verifyHome: getSetting(d, 'verify_home', '0') === '1',
      activeProfile: pet.id,
      lockGames: getSetting(d, 'lock_games', '0') === '1',
      playLimitMin: Math.max(0, Number(getSetting(d, 'play_limit_min', '0')) || 0),
      playMinutes: playMinutes(d, pet.id, dayKey(now)),
      gamesLocked: gamesLocked(d, pet, now),
      holidayFrom: getSetting(d, 'holiday_from', ''),
      holidayTo: getSetting(d, 'holiday_to', ''),
    },
    homeFloors: floors,
    counts: {
      pending: d.tasks.filter((t) => t.profile_id === pet.id && t.status === 'pending').length,
      gardenReady: garden.filter((g) => g.crop && g.watered && g.planted_at && now - g.planted_at >= effectiveGrowMs(SEED_BY_KEY.get(g.crop)!.growSeconds, pet)).length,
      openTasks: d.tasks.filter((t) => t.profile_id === pet.id && t.status === 'open').length,
      totalTasks: d.tasks.filter((t) => t.profile_id === pet.id).length,
    },
    parent: {
      pinSet: !!getSetting(d, 'pin_hash', ''),
      biometricRegistered: d.webauthn_credentials.length > 0,
      biometricAvailable: false,
      sessionActive: false,
    },
  };
}

function gameAwardBest(d: Data, pet: PetRow, game: GameId, score: number, minSeconds: number, now: number): { award: number; reason?: string } {
  const def = GAME_BY_ID.get(game);
  if (!def) return { award: 0, reason: 'Game tidak dikenal' };
  let award: number;
  if (game === 'lari') award = lariPoints(score);
  else award = Math.min(Math.max(0, Math.round(score)), def.cap);
  // theme bonus only for mancing & ketapel
  if (game === 'mancing' || game === 'ketapel') {
    const pct = themeBonusPct(CHAR_BY_ID.get(pet.character_id), game);
    award = Math.round(award * (1 + pct / 100));
  }
  award = Math.min(award, def.cap);
  const usedToday = d.activity_log
    .filter((a) => a.profile_id === pet.id && (a as any).kind === 'game' && utcDayKey(a.at) === utcDayKey(now) && a.delta > 0)
    .reduce((s, a) => s + a.delta, 0);
  const remaining = Math.max(0, DAILY_GAME_CAP - usedToday);
  return { award: Math.min(award, remaining), reason: remaining <= 0 ? 'Cap 150 poin per hari sudah tercapai' : undefined };
}

export async function runAction(action: string, payload: any, ctx: ActionCtx): Promise<ActionResult> {
  const d = ctx.data;
  const now = ctx.now;
  const p = isObj(payload) ? payload : {};
  const parent = () => ctx.sessionValid;
  const needParent = (): ActionErr | null => (ctx.sessionValid ? null : err('Aksi ini butuh Mode Orang Tua. Masukkan PIN dulu ya.'));

  if (!ACTIONS.has(action)) return err(`Aksi tidak dikenal: ${action}`);

  switch (action) {
    case 'getstate': {
      const pet = activePet(d);
      if (!pet) return { ok: true, state: { pet: null, profiles: d.pet, parent: { pinSet: !!getSetting(d, 'pin_hash', ''), biometricRegistered: d.webauthn_credentials.length > 0, biometricAvailable: ctx.biometricAvailable } } };
      for (let i = 0; i < d.pet.length; i++) d.pet[i] = applyDecay(d.pet[i], now);
      const cur = activePet(d)!;
      // welcome back after > 24 h without opening
      const lastOpen = Number(getSetting(d, `last_open_${cur.id}`, '0'));
      if (lastOpen && now - lastOpen > 24 * 3600 * 1000) {
        addPoints(d, cur, 15, 'Sambutan kembali — sudah lama tidak bertemu', 'welcome', now);
        cur.happy = clamp(cur.happy + 10);
        const inv = d.inventory.find((i) => i.profile_id === cur.id && i.item_key === 'susu');
        if (inv) inv.qty += 1; else d.inventory.push({ id: uid(), profile_id: cur.id, item_key: 'susu', qty: 1 });
      }
      setSetting(d, `last_open_${cur.id}`, String(now));
      const st = stateFor(d, cur, now);
      st.parent.biometricAvailable = ctx.biometricAvailable;
      st.parent.sessionActive = ctx.sessionValid;
      return { ok: true, state: st };
    }
    case 'getparentstatus': {
      return {
        ok: true, status: {
          pinSet: !!getSetting(d, 'pin_hash', ''),
          biometricRegistered: d.webauthn_credentials.length > 0,
          biometricAvailable: ctx.biometricAvailable,
          verifySchool: getSetting(d, 'verify_school', '0') === '1',
          verifyHome: getSetting(d, 'verify_home', '0') === '1',
          pending: pendingCount(d), sessionActive: ctx.sessionValid,
        },
      };
    }
    case 'createpet': {
      if (d.pet.length > 0) return err('Profil sudah ada. Tambah profil lewat Mode Orang Tua.');
      const pet = addProfile(d, now, String(p.childName || '').trim(), String(p.petName || '').trim(), String(p.characterId || ''));
      if ('ok' in (pet as any)) return pet as any;
      return { ok: true, state: stateFor(d, pet as PetRow, now) };
    }
    case 'createprofile': {
      const gate = needParent(); if (gate) return gate;
      const pet = addProfile(d, now, String(p.childName || '').trim(), String(p.petName || '').trim(), String(p.characterId || ''));
      if ('ok' in (pet as any)) return pet as any;
      return { ok: true, petId: (pet as PetRow).id };
    }
    case 'switchprofile': {
      const id = String(p.profileId || '');
      if (!d.pet.some((x) => x.id === id)) return err('Profil tidak ditemukan.');
      setSetting(d, 'active_profile', id);
      const pet = d.pet.find((x) => x.id === id)!;
      return { ok: true, state: stateFor(d, pet, now) };
    }
    case 'renamepet': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const name = String(p.name || '').trim().slice(0, 20);
      if (name.length < 1) return err('Nama hewan tidak boleh kosong.');
      (pet as PetRow).name = name;
      logActivity(d, (pet as PetRow).id, 0, `Nama hewan diganti menjadi ${name}`, 'rename', now);
      return { ok: true, state: stateFor(d, pet as PetRow, now) };
    }
    case 'renameprofile': {
      const gate = needParent(); if (gate) return gate;
      const pet = d.pet.find((x) => x.id === String(p.profileId || '')) || activePet(d);
      if (!pet) return err('Profil tidak ditemukan.');
      if (p.childName) pet.child_name = String(p.childName).trim().slice(0, 24) || pet.child_name;
      if (p.petName) pet.name = String(p.petName).trim().slice(0, 20) || pet.name;
      return { ok: true };
    }
    case 'resetpet': {
      const gate = needParent(); if (gate) return gate;
      const pet = d.pet.find((x) => x.id === String(p.profileId || '')) || activePet(d);
      if (!pet) return err('Profil tidak ditemukan.');
      const chosen = p.characterId ? CHAR_BY_ID.get(String(p.characterId)) : null;
      if (chosen && chosen.type !== 'starter') return err('Pilih karakter starter.');
      pet.xp = 0; pet.level = 1; pet.equipped = {}; pet.character_id = chosen ? chosen.id : '';
      pet.hunger = 80; pet.happy = 80; pet.health = 90; pet.clean = 80; pet.stats_updated_at = now;
      if (chosen) {
        if (!d.owned_characters.some((o) => o.profile_id === pet.id && o.character_id === chosen.id)) {
          d.owned_characters.push({ profile_id: pet.id, character_id: chosen.id, obtained_at: now });
        }
        pet.name = chosen.nama;
      }
      logActivity(d, pet.id, 0, chosen ? `Hewan baru dipilih: ${chosen.nama} si ${chosen.hewan}` : 'Hewan direset — pilih starter baru', 'reset', now);
      return { ok: true, state: chosen ? stateFor(d, pet, now) : { pet: null } };
    }
    case 'completetask': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const task = d.tasks.find((t) => t.id === String(p.taskId || '') && t.profile_id === (pet as PetRow).id);
      if (!task) return err('Tugas tidak ditemukan.');
      if (task.status !== 'open') return err('Tugas ini sudah ditandai selesai.');
      const needs = verificationRequired(d, task.category);
      if (needs) {
        task.status = 'pending';
        task.completed_at = now;
        logActivity(d, (pet as PetRow).id, 0, `${task.title} — menunggu verifikasi Ayah/Bunda`, 'task', now);
        bumpQuest(d, pet as PetRow, 'task', 1, dayKey(now), now);
        return { ok: true, pending: true, state: stateFor(d, pet as PetRow, now) };
      }
      task.status = 'done';
      task.completed_at = now;
      task.last_completed_day = dayKey(now);
      addPoints(d, pet as PetRow, task.points, `${task.title} (+${task.points})`, 'task', now);
      (pet as PetRow).happy = clamp((pet as PetRow).happy + 3);
      bumpQuest(d, pet as PetRow, 'task', 1, dayKey(now), now);
      return { ok: true, pending: false, points: task.points, state: stateFor(d, pet as PetRow, now) };
    }
    case 'addtask': {
      const gate = needParent(); if (gate) return gate;
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const title = String(p.title || '').trim().slice(0, 90);
      const points = Math.round(Number(p.points) || 0);
      const category = String(p.category || 'ibadah') as Category;
      if (!title) return err('Nama tugas tidak boleh kosong.');
      if (points < 1 || points > 200) return err('Poin tugas harus 1–200.');
      if (!['ibadah', 'sekolah', 'rumah'].includes(category)) return err('Kategori tidak dikenal.');
      d.tasks.push({ id: uid(), profile_id: (pet as PetRow).id, title, category, points, status: 'open', recurring: 1, created_at: now, completed_at: null, last_completed_day: null });
      return { ok: true, state: stateFor(d, pet as PetRow, now) };
    }
    case 'deletetask': {
      const gate = needParent(); if (gate) return gate;
      const idx = d.tasks.findIndex((t) => t.id === String(p.taskId || ''));
      if (idx < 0) return err('Tugas tidak ditemukan.');
      if (d.tasks[idx].status === 'done') return err('Tugas yang sudah disetujui tidak bisa dihapus.');
      d.tasks.splice(idx, 1);
      const pet = activePet(d);
      return { ok: true, state: pet ? stateFor(d, pet, now) : undefined };
    }
    case 'approvetask':
    case 'rejecttask': {
      const gate = needParent(); if (gate) return gate;
      const task = d.tasks.find((t) => t.id === String(p.taskId || ''));
      if (!task) return err('Tugas tidak ditemukan.');
      if (task.status !== 'pending') return err('Tugas ini tidak sedang menunggu verifikasi.');
      const pet = d.pet.find((x) => x.id === task.profile_id);
      if (!pet) return err('Profil tidak ditemukan.');
      const approved = action === 'approvetask';
      d.verification_log.push({
        id: uid(), profile_id: pet.id, task_id: task.id, task_title: task.title,
        approved: approved ? 1 : 0, points: approved ? task.points : 0, at: now, category: task.category,
      });
      if (approved) {
        task.status = 'done';
        task.last_completed_day = dayKey(now);
        addPoints(d, pet, task.points, `Disetujui: ${task.title} (+${task.points})`, 'approve', now);
        pet.happy = clamp(pet.happy + 3);
      } else {
        task.status = 'open';
        task.completed_at = null;
        logActivity(d, pet.id, 0, `Ditolak: ${task.title}`, 'reject', now);
      }
      return { ok: true, state: activePet(d)?.id === pet.id ? stateFor(d, pet, now) : undefined };
    }
    case 'getverificationhistory': {
      const gate = needParent(); if (gate) return gate;
      return {
        ok: true,
        history: d.verification_log.slice(-80).reverse().map((v) => ({ ...v, child: d.pet.find((x) => x.id === v.profile_id)?.child_name || '' })),
      };
    }
    case 'getparentdashboard': {
      const gate = needParent(); if (gate) return gate;
      const today = dayKey(now);
      const days = Array.from({ length: 7 }, (_, i) => shiftDay(today, -6 + i));
      const start7 = Date.parse(days[0] + 'T00:00:00');
      const rows = d.pet.map((pet) => {
        const perDay = days.map((day) => d.activity_log
          .filter((a) => a.profile_id === pet.id && dayKey(a.at) === day && a.delta > 0)
          .reduce((s, a) => s + a.delta, 0));
        const mem = d.memorization.filter((m) => m.profile_id === pet.id);
        const last = d.activity_log.filter((a) => a.profile_id === pet.id).sort((a, b) => b.at - a.at)[0];
        const ver7 = d.verification_log.filter((v) => v.profile_id === pet.id && v.approved && v.at >= start7);
        const byCat: Record<string, number> = { ibadah: 0, sekolah: 0, rumah: 0 };
        ver7.forEach((v) => { const c = (v as any).category || 'ibadah'; if (c in byCat) byCat[c] += 1; });
        const bestIdx = perDay.reduce((bi, x, i) => (x > perDay[bi] ? i : bi), 0);
        return {
          id: pet.id, child_name: pet.child_name, name: pet.name, points: pet.points, level: levelOf(pet.xp),
          phase: phaseOf(levelOf(pet.xp)), character: CHAR_BY_ID.get(pet.character_id) || null,
          perDay, days, tasksDone: d.verification_log.filter((v) => v.profile_id === pet.id && v.approved).length,
          pending: d.tasks.filter((t) => t.profile_id === pet.id && t.status === 'pending').length,
          surahHafal: mem.filter((m) => m.kind === 'surah' && m.status === 'hafal').length,
          asmaHafal: mem.filter((m) => m.kind === 'asma' && m.status === 'hafal').length,
          streak: ibadahStreak(d, pet.id), lastActivity: last ? { text: last.text, at: last.at } : null,
          badges: badgeState(d, pet).filter((b) => b.unlocked).length,
          tasks7: ver7.length, byCat, bestDay: { day: days[bestIdx], points: perDay[bestIdx] || 0 },
        };
      });
      return {
        ok: true,
        dashboard: {
          days, profiles: rows,
          rules: {
            lockGames: getSetting(d, 'lock_games', '0') === '1',
            playLimitMin: Math.max(0, Number(getSetting(d, 'play_limit_min', '0')) || 0),
            holidayFrom: getSetting(d, 'holiday_from', ''),
            holidayTo: getSetting(d, 'holiday_to', ''),
          },
        },
      };
    }
    case 'setverifysettings': {
      const gate = needParent(); if (gate) return gate;
      if (typeof p.school === 'boolean') setSetting(d, 'verify_school', p.school ? '1' : '0');
      if (typeof p.home === 'boolean') setSetting(d, 'verify_home', p.home ? '1' : '0');
      return { ok: true, verifySchool: getSetting(d, 'verify_school', '0') === '1', verifyHome: getSetting(d, 'verify_home', '0') === '1' };
    }
    case 'setplayrules': {
      const gate = needParent(); if (gate) return gate;
      if (typeof p.lockGames === 'boolean') setSetting(d, 'lock_games', p.lockGames ? '1' : '0');
      if (p.playLimitMin !== undefined) {
        const n = Math.max(0, Math.min(180, Math.round(Number(p.playLimitMin) || 0)));
        setSetting(d, 'play_limit_min', String(n));
      }
      return {
        ok: true,
        lockGames: getSetting(d, 'lock_games', '0') === '1',
        playLimitMin: Math.max(0, Number(getSetting(d, 'play_limit_min', '0')) || 0),
      };
    }
    case 'setholiday': {
      const gate = needParent(); if (gate) return gate;
      const from = String(p.from || '').trim();
      const to = String(p.to || '').trim();
      if (!from && !to) {
        setSetting(d, 'holiday_from', '');
        setSetting(d, 'holiday_to', '');
        return { ok: true, holidayFrom: '', holidayTo: '' };
      }
      const re = /^\d{4}-\d{2}-\d{2}$/;
      if (!re.test(from) || !re.test(to)) return err('Tanggal harus format YYYY-MM-DD.');
      if (to < from) return err('Tanggal selesai harus setelah tanggal mulai.');
      const days = Math.round((Date.parse(to + 'T00:00:00') - Date.parse(from + 'T00:00:00')) / 86400000);
      if (!Number.isFinite(days) || days > 60) return err('Mode libur maksimal 60 hari.');
      setSetting(d, 'holiday_from', from);
      setSetting(d, 'holiday_to', to);
      return { ok: true, holidayFrom: from, holidayTo: to };
    }
    case 'claimquestreward': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const q = String(p.quest || '');
      const rows = ensureDailyQuests(d, pet as PetRow, dayKey(now), now);
      const row = rows.find((r) => r.quest === q);
      const def = QUEST_BY_KEY.get(q);
      if (!row || !def) return err('Quest tidak ditemukan hari ini.');
      if (row.claimed) return err('Hadiah quest ini sudah diklaim.');
      if (row.progress < def.target) return err('Quest belum selesai.');
      row.claimed = 1;
      addPoints(d, pet as PetRow, def.reward, `Quest harian: ${def.label} (+${def.reward})`, 'quest', now);
      addXp(d, pet as PetRow, def.reward);
      (pet as PetRow).happy = clamp((pet as PetRow).happy + 3);
      return { ok: true, reward: def.reward, state: stateFor(d, pet as PetRow, now) };
    }
    case 'startgamesession': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const game = String(p.game || '') as GameId;
      const def = GAME_BY_ID.get(game);
      if (!def) return err('Mini-game tidak dikenal.');
      const phase = phaseOf(levelOf((pet as PetRow).xp));
      if (def.eggLocked && phase === 'Telur') return err('Game ini terbuka setelah telur menetas (level 2).');
      if (gamesLocked(d, pet as PetRow, now)) {
        return err('Main terbuka setelah Ayah/Bunda memverifikasi minimal satu tugas hari ini.');
      }
      const limit = Math.max(0, Number(getSetting(d, 'play_limit_min', '0')) || 0);
      const used = playMinutes(d, (pet as PetRow).id, dayKey(now));
      if (limit > 0 && used >= limit) return err(`Batas main hari ini (${limit} menit) sudah habis. Besok lagi ya.`);
      const token = ctx.randomToken();
      const hash = await ctx.sha256Hex(token);
      d.game_sessions = d.game_sessions.filter((s) => s.expires_at > now - 3600_000);
      d.game_sessions.push({ token_hash: hash, game, profile_id: (pet as PetRow).id, created_at: now, expires_at: now + GAME_TOKEN_TTL_MS, claimed: 0, raw_score: null });
      return { ok: true, token, game, minSeconds: def.minSeconds, cap: def.cap };
    }
    case 'claimgamereward': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const token = String(p.token || '');
      const hash = await ctx.sha256Hex(token);
      const sess = d.game_sessions.find((s) => s.token_hash === hash);
      if (!sess || sess.claimed || sess.expires_at < now) {
        return err('Sesi permainan tidak valid atau sudah dipakai. Mulai game dari awal ya.');
      }
      // game diambil dari sesi (bukan dari klien) supaya tidak bisa dipalsukan
      const game = sess.game as GameId;
      const def = GAME_BY_ID.get(game);
      if (!def) return err('Mini-game tidak dikenal.');
      // durasi dihitung server: klien tidak bisa mengaku main 30 detik padahal baru mulai
      const elapsed = Math.max(0, now - Number(sess.created_at || now));
      if (elapsed < def.minSeconds * 1000) {
        const need = Math.ceil((def.minSeconds * 1000 - elapsed) / 1000);
        return err(`Main dulu ${need} detik lagi ya.`);
      }
      // catat menit bermain untuk batas harian
      const mins = Math.max(0, Math.round(elapsed / 60000));
      if (mins > 0) {
        const day = dayKey(now);
        setSetting(d, `play_min:${day}:${(pet as PetRow).id}`, String(playMinutes(d, (pet as PetRow).id, day) + mins));
      }
      const lastClaim = d.activity_log.filter((a) => a.profile_id === (pet as PetRow).id && (a as any).kind === 'game').sort((a, b) => b.at - a.at)[0];
      if (lastClaim && now - lastClaim.at < GAME_CLAIM_COOLDOWN_MS) {
        return err(`Tunggu ${Math.ceil((GAME_CLAIM_COOLDOWN_MS - (now - lastClaim.at)) / 1000)} detik sebelum klaim lagi.`);
      }
      const score = Math.max(0, Number(p.score) || 0);
      const { award, reason } = gameAwardBest(d, pet as PetRow, game, score, def.minSeconds, now);
      sess.claimed = 1;
      sess.raw_score = score;
      if (award > 0) {
        addPoints(d, pet as PetRow, award, `Mini-game ${def.name} (+${award})`, 'game', now);
        addXp(d, pet as PetRow, award);
      } else {
        logActivity(d, (pet as PetRow).id, 0, `Mini-game ${def.name} selesai tanpa poin${reason ? ' — ' + reason : ''}`, 'game', now);
      }
      (pet as PetRow).happy = clamp((pet as PetRow).happy + 5);
      bumpQuest(d, pet as PetRow, 'game', 1, dayKey(now), now);
      return { ok: true, award, capped: award < Math.min(score, def.cap), reason, state: stateFor(d, pet as PetRow, now) };
    }
    case 'buyitem': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const key = String(p.key || '');
      const item = ITEM_BY_KEY.get(key);
      const home = HOME_BY_KEY.get(key);
      if (!item && !home) return err('Item tidak ditemukan.');
      const profile = pet as PetRow;
      const price = item ? item.price : home!.price;
      const owned = d.inventory.find((i) => i.profile_id === profile.id && i.item_key === key);
      if (item && item.kind !== 'accessory' && false) return err('Item tidak ditemukan.');
      if ((item && item.kind === 'accessory') || home) {
        if (owned && owned.qty > 0) return err('Item ini sudah dimiliki.');
      }
      if (item?.minLevel && levelOf(profile.xp) < item.minLevel) return err('Item Legendary terbuka mulai fase Remaja (level 5).');
      if (profile.points < price) return err(`Poin tidak cukup. Butuh ${price}⭐, punya ${profile.points}⭐.`);
      addPoints(d, profile, -price, `Beli ${item?.name || home!.name} (-${price})`, 'buy', now);
      if (owned) owned.qty += 1;
      else d.inventory.push({ id: uid(), profile_id: profile.id, item_key: key, qty: 1 });
      if (home) setHomeFloor(d, profile.id, key, home.floor);
      return { ok: true, state: stateFor(d, profile, now) };
    }
    case 'useitem': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const profile = pet as PetRow;
      if (phaseOf(levelOf(profile.xp)) === 'Telur') return err('Telur belum bisa memakai item. Rawat telurnya dulu ya.');
      const key = String(p.key || '');
      const item = ITEM_BY_KEY.get(key);
      if (!item || item.kind === 'accessory' || !item.effects) return err('Item tidak bisa dipakai.');
      const inv = d.inventory.find((i) => i.profile_id === profile.id && i.item_key === key);
      if (!inv || inv.qty < 1) return err('Item tidak ada di tas.');
      const target = item.kind === 'food' ? 'food' : 'care';
      const pct = themeBonusPct(CHAR_BY_ID.get(profile.character_id), target);
      for (const k of Object.keys(item.effects) as (keyof typeof item.effects)[]) {
        const amount = Math.round((item.effects[k] as number) * (1 + pct / 100));
        (profile as any)[k] = clamp((profile as any)[k] + amount);
      }
      inv.qty -= 1;
      logActivity(d, profile.id, 0, `Memakai ${item.name}`, 'care', now);
      bumpQuest(d, profile, 'care', 1, dayKey(now), now);
      return { ok: true, state: stateFor(d, profile, now) };
    }
    case 'equipitem': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const profile = pet as PetRow;
      const key = String(p.key || '');
      const item = ITEM_BY_KEY.get(key);
      if (!item || item.kind !== 'accessory' || !item.slot) return err('Aksesori tidak ditemukan.');
      const inv = d.inventory.find((i) => i.profile_id === profile.id && i.item_key === key);
      if (!inv || inv.qty < 1) return err('Aksesori belum dimiliki.');
      if (item.minLevel && levelOf(profile.xp) < item.minLevel) return err('Aksesoris Legendary terbuka mulai fase Remaja (level 5).');
      const equipped = { ...(profile.equipped || {}) } as Record<string, string>;
      if (equipped[item.slot] === key) delete equipped[item.slot];
      else equipped[item.slot] = key;
      profile.equipped = equipped;
      return { ok: true, equipped, state: stateFor(d, profile, now) };
    }
    case 'movehomeitem': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const profile = pet as PetRow;
      const key = String(p.key || '');
      const home = HOME_BY_KEY.get(key);
      const floor = Math.round(Number(p.floor));
      if (!home) return err('Isi rumah tidak ditemukan.');
      if (![1, 2, 3].includes(floor)) return err('Lantai harus 1–3.');
      if (home.permanent) return err('Barang ini menempel permanen dan tidak bisa dipindah.');
      if (!d.inventory.some((i) => i.profile_id === profile.id && i.item_key === key && i.qty > 0)) return err('Barang belum dimiliki.');
      setHomeFloor(d, profile.id, key, floor);
      return { ok: true, floor, state: stateFor(d, profile, now) };
    }
    case 'buycharacter': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const profile = pet as PetRow;
      const ch = CHAR_BY_ID.get(String(p.characterId || ''));
      if (!ch) return err('Karakter tidak ditemukan.');
      if (ch.type !== 'beli') return err('Karakter ini tidak dijual — terbuka dari level atau starter.');
      if (d.owned_characters.some((o) => o.profile_id === profile.id && o.character_id === ch.id)) return err('Karakter sudah ada di koleksi.');
      if (profile.points < ch.price) return err(`Poin tidak cukup. Butuh ${ch.price}⭐.`);
      addPoints(d, profile, -ch.price, `Koleksi karakter ${ch.nama} (-${ch.price})`, 'buy', now);
      d.owned_characters.push({ profile_id: profile.id, character_id: ch.id, obtained_at: now });
      return { ok: true, character: ch, state: stateFor(d, profile, now) };
    }
    case 'buyegg': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const profile = pet as PetRow;
      if (profile.points < EGG_PRICE) return err(`Telur Kejutan butuh ${EGG_PRICE}⭐.`);
      const owned = new Set(d.owned_characters.filter((o) => o.profile_id === profile.id).map((o) => o.character_id));
      const pool = BUY_CHARS.filter((c) => !owned.has(c.id));
      if (!pool.length) return err('Semua karakter tipe beli sudah kamu miliki.');
      const ch = pool[Math.floor(Math.random() * pool.length)];
      addPoints(d, profile, -EGG_PRICE, `Telur Kejutan (-${EGG_PRICE})`, 'buy', now);
      d.owned_characters.push({ profile_id: profile.id, character_id: ch.id, obtained_at: now });
      logActivity(d, profile.id, 0, `Telur Kejutan menetas: ${ch.nama} si ${ch.hewan} (${ch.rarity})`, 'character', now);
      return { ok: true, character: ch, state: stateFor(d, profile, now) };
    }
    case 'plantcrop': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const profile = pet as PetRow;
      const plot = Math.round(Number(p.plot));
      const seed = SEED_BY_KEY.get(String(p.seed || ''));
      const row = d.garden.find((g) => g.profile_id === profile.id && g.plot === plot);
      if (!row) return err('Petak tidak ditemukan.');
      if (row.crop) return err('Petak ini sudah ditanami.');
      if (!seed) return err('Benih tidak dikenal.');
      if (profile.points < seed.price) return err(`Poin tidak cukup. Benih ${seed.name} butuh ${seed.price}⭐.`);
      addPoints(d, profile, -seed.price, `Tanam ${seed.name} (-${seed.price})`, 'buy', now);
      row.crop = seed.key; row.planted_at = now; row.watered = 0;
      bumpQuest(d, profile, 'plant', 1, dayKey(now), now);
      return { ok: true, state: stateFor(d, profile, now) };
    }
    case 'watercrop': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const profile = pet as PetRow;
      const row = d.garden.find((g) => g.profile_id === profile.id && g.plot === Math.round(Number(p.plot)));
      if (!row || !row.crop) return err('Belum ada tanaman di petak ini.');
      if (row.watered) return err('Tanaman ini sudah disiram.');
      row.watered = 1;
      row.planted_at = now; // growth clock starts once watered
      logActivity(d, profile.id, 0, 'Menyiram tanaman', 'garden', now);
      return { ok: true, state: stateFor(d, profile, now) };
    }
    case 'harvestcrop': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const profile = pet as PetRow;
      const plot = Math.round(Number(p.plot));
      const row = d.garden.find((g) => g.profile_id === profile.id && g.plot === plot);
      if (!row || !row.crop) return err('Belum ada tanaman di petak ini.');
      const seed = SEED_BY_KEY.get(row.crop)!;
      if (!row.watered) return err('Siram dulu ya, biar tumbuh.');
      const growMs = effectiveGrowMs(seed.growSeconds, profile);
      if (!row.planted_at || now - row.planted_at < growMs) return err('Tanaman belum matang.');
      addPoints(d, profile, seed.reward, `Panen ${seed.name} (+${seed.reward})`, 'harvest', now);
      addXp(d, profile, seed.reward);
      if (seed.bonusItem) {
        const inv = d.inventory.find((i) => i.profile_id === profile.id && i.item_key === seed.bonusItem);
        if (inv) inv.qty += 1; else d.inventory.push({ id: uid(), profile_id: profile.id, item_key: seed.bonusItem!, qty: 1 });
      }
      row.crop = null; row.planted_at = null; row.watered = 0;
      bumpQuest(d, profile, 'harvest', 1, dayKey(now), now);
      return { ok: true, reward: seed.reward, state: stateFor(d, profile, now) };
    }
    case 'careegg': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const profile = pet as PetRow;
      if (phaseOf(levelOf(profile.xp)) !== 'Telur') return err('Rawat telur hanya saat fase Telur.');
      const last = Number(getSetting(d, `careegg_${profile.id}`, '0'));
      if (now - last < 30_000) return err(`Tunggu ${Math.ceil((30_000 - (now - last)) / 1000)} detik lagi ya.`);
      const kind = String(p.kind || 'hangat');
      if (kind === 'hangat') profile.health = clamp(profile.health + 15);
      else if (kind === 'usap') profile.happy = clamp(profile.happy + 15);
      else profile.clean = clamp(profile.clean + 15);
      setSetting(d, `careegg_${profile.id}`, String(now));
      logActivity(d, profile.id, 0, `Merawat telur: ${kind}`, 'care', now);
      bumpQuest(d, profile, 'care', 1, dayKey(now), now);
      return { ok: true, state: stateFor(d, profile, now) };
    }
    case 'sleep': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const profile = pet as PetRow;
      profile.health = clamp(profile.health + 25);
      profile.happy = clamp(profile.happy + 5);
      profile.hunger = clamp(profile.hunger - 5);
      logActivity(d, profile.id, 0, 'Tidur siang — sehat pulih', 'care', now);
      bumpQuest(d, profile, 'care', 1, dayKey(now), now);
      return { ok: true, state: stateFor(d, profile, now) };
    }
    case 'markprogress': {
      const pet = requirePet(d); if ('ok' in (pet as any)) return pet as any;
      const profile = pet as PetRow;
      const kind = p.kind === 'asma' ? 'asma' : 'surah';
      const ref = String(p.ref || '');
      const status = ['belum', 'sedang', 'hafal'].includes(String(p.status)) ? String(p.status) : 'belum';
      const row = d.memorization.find((m) => m.profile_id === profile.id && m.kind === kind && m.ref === ref);
      if (!row) return err('Data hafalan tidak ditemukan.');
      const wasHafal = row.status === 'hafal';
      if ((status === 'hafal' || wasHafal) && !ctx.sessionValid) {
        return err('Status Hafal wajib diverifikasi Ayah/Bunda. Masuk Mode Orang Tua dulu ya.');
      }
      row.status = status as any;
      bumpQuest(d, profile, 'learn', 1, dayKey(now), now);
      return { ok: true, status, state: stateFor(d, profile, now) };
    }
    case 'setuppin': {
      if (getSetting(d, 'pin_hash', '')) {
        const gate = needParent(); if (gate) return gate;
      }
      const pin = String(p.pin || '');
      if (!/^\d{4,6}$/.test(pin)) return err('PIN harus 4–6 digit angka.');
      const salt = ctx.newSalt();
      setSetting(d, 'pin_salt', salt);
      setSetting(d, 'pin_hash', await ctx.hashPin(pin, salt));
      setSetting(d, 'pin_fail', '0');
      return { ok: true, token: ctx.openSession() };
    }
    case 'verifypin': {
      const hash = getSetting(d, 'pin_hash', '');
      if (!hash) return err('PIN belum dibuat. Buat PIN dulu ya.');
      const lockUntil = Number(getSetting(d, 'pin_lock_until', '0'));
      if (lockUntil > now) return err(`Terkunci. Coba lagi dalam ${Math.ceil((lockUntil - now) / 60000)} menit.`);
      const pin = String(p.pin || '');
      const calc = await ctx.hashPin(pin, getSetting(d, 'pin_salt', ''));
      if (calc !== hash) {
        const fails = Number(getSetting(d, 'pin_fail', '0')) + 1;
        setSetting(d, 'pin_fail', String(fails));
        const escalate = fails >= 15 ? 15 : fails >= 10 ? 5 : fails >= 5 ? 1 : 0;
        if (escalate) setSetting(d, 'pin_lock_until', String(now + escalate * 60000));
        return err(escalate ? `PIN salah. Terkunci ${escalate} menit.` : `PIN salah. Sisa ${Math.max(0, 5 - fails)} percobaan.`);
      }
      setSetting(d, 'pin_fail', '0');
      setSetting(d, 'pin_lock_until', '0');
      return { ok: true, token: ctx.openSession() };
    }
    case 'changepin': {
      const gate = needParent(); if (gate) return gate;
      const calc = await ctx.hashPin(String(p.oldPin || ''), getSetting(d, 'pin_salt', ''));
      if (calc !== getSetting(d, 'pin_hash', '')) return err('PIN lama salah.');
      const pin = String(p.newPin || '');
      if (!/^\d{4,6}$/.test(pin)) return err('PIN baru harus 4–6 digit angka.');
      const salt = ctx.newSalt();
      setSetting(d, 'pin_salt', salt);
      setSetting(d, 'pin_hash', await ctx.hashPin(pin, salt));
      return { ok: true };
    }
    case 'endparentsession': {
      ctx.closeSession();
      return { ok: true };
    }
    case 'setprefs': {
      if (p.city) setSetting(d, 'city', String(p.city).slice(0, 40));
      if (typeof p.volBgm === 'number') setSetting(d, 'vol_bgm', String(Math.max(0, Math.min(1, p.volBgm))));
      if (typeof p.volSfx === 'number') setSetting(d, 'vol_sfx', String(Math.max(0, Math.min(1, p.volSfx))));
      if (Array.isArray(p.badgesSeen)) {
        const pet = activePet(d);
        if (pet) {
          let seen: Record<string, number> = {};
          try { seen = JSON.parse(getSetting(d, `badges_seen_${pet.id}`, '{}')); } catch { seen = {}; }
          for (const k of p.badgesSeen) seen[String(k)] = now;
          setSetting(d, `badges_seen_${pet.id}`, JSON.stringify(seen));
        }
      }
      return { ok: true };
    }
    // ---- WebAuthn: optional; the shipped builds gate with PIN ----
    case 'startbiometricregister':
    case 'startbiometriclogin':
    case 'finishbiometricregister':
    case 'finishbiometriclogin': {
      if (!ctx.biometricAvailable) return err('Biometrik belum tersedia di perangkat ini. Pakai PIN ya.');
      const gate = action === 'finishbiometricregister' ? needParent() : null;
      if (gate) return gate;
      return err('Pendaftaran biometrik belum diaktifkan pada build ini.');
    }
    case 'removebiometric': {
      const gate = needParent(); if (gate) return gate;
      d.webauthn_credentials = d.webauthn_credentials.filter((c) => false);
      return { ok: true };
    }
    default:
      return err('Aksi tidak dikenal.');
  }
}

export { PIN_SESSION_MS, activePet, stateFor };
