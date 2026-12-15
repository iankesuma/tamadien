import { BADGES } from './catalog';
import { CHAR_BY_ID, charsOwnedAtLevel, dungeonAtkBonus, themeBonusPct } from './characters';
import type { Data, PetRow, Phase } from './types';
import { CITIES, type City } from './learning';

// ---------- level / phase ----------
export const levelOf = (xp: number) => Math.floor(xp / 100) + 1;

export function phaseOf(level: number): Phase {
  if (level <= 1) return 'Telur';
  if (level <= 4) return 'Bayi';
  if (level <= 9) return 'Remaja';
  return 'Dewasa';
}

export const PHASE_MULT: Record<Phase, number> = { Telur: 0.6, Bayi: 1.4, Remaja: 1.0, Dewasa: 0.85 };
export const PHASE_DUNGEON: Record<Phase, { mult: number; hp: number }> = {
  Telur: { mult: 0, hp: 0 }, Bayi: { mult: 0.6, hp: 40 }, Remaja: { mult: 0.85, hp: 55 }, Dewasa: { mult: 1.15, hp: 70 },
};

export const STAT_KEYS = ['hunger', 'happy', 'health', 'clean'] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export const STAT_LABEL: Record<StatKey, string> = { hunger: 'Kenyang', happy: 'Senang', health: 'Sehat', clean: 'Bersih' };
const DECAY: Record<StatKey, number> = { hunger: 4, happy: 3, health: 2, clean: 3 };
export const DECAY_CAP_HOURS = 10;

export function applyDecay(pet: PetRow, now: number): PetRow {
  const level = levelOf(pet.xp);
  const phase = phaseOf(level);
  const hours = Math.min(DECAY_CAP_HOURS, Math.max(0, (now - pet.stats_updated_at) / 3_600_000));
  if (hours <= 0) return pet;
  const out = { ...pet };
  for (const k of STAT_KEYS) {
    const d = DECAY[k] * PHASE_MULT[phase] * hours;
    out[k] = clamp(Math.round(pet[k] - d));
  }
  out.stats_updated_at = now;
  out.level = level;
  return out;
}

export const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

// ---------- points / log ----------
export function logActivity(d: Data, profileId: string, delta: number, text: string, kind: string, now: number) {
  d.activity_log.push({ id: uid(), profile_id: profileId, delta, text, at: now, kind } as any);
}

export function addPoints(d: Data, pet: PetRow, delta: number, text: string, kind: string, now: number) {
  pet.points += delta;
  if (pet.points < 0) pet.points = 0;
  logActivity(d, pet.id, delta, text, kind, now);
}

export function addXp(d: Data, pet: PetRow, amount: number) {
  const before = levelOf(pet.xp);
  pet.xp += Math.max(0, Math.round(amount));
  pet.level = levelOf(pet.xp);
  return { leveled: pet.level > before, before, after: pet.level };
}

let seq = 0;
export function uid(): string {
  seq = (seq + 1) % 100000;
  return Date.now().toString(36) + '-' + seq.toString(36) + Math.random().toString(36).slice(2, 6);
}

// ---------- settings ----------
export function getSetting(d: Data, key: string, fallback = ''): string {
  return d.settings.find((s) => s.key === key)?.value ?? fallback;
}
export function setSetting(d: Data, key: string, value: string) {
  const row = d.settings.find((s) => s.key === key);
  if (row) row.value = value;
  else d.settings.push({ key, value });
}

// ---------- day helpers (local server date) ----------
export function dayKey(ts = Date.now()): string {
  const t = new Date(ts);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}
export function utcDayKey(ts = Date.now()): string {
  return new Date(ts).toISOString().slice(0, 10);
}
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00') - Date.parse(a + 'T00:00:00')) / 86400000);
}

// Hijri (Umm al-Qura) date parts
export function hijriParts(ts = Date.now()): { day: number; month: number; year: number; label: string } {
  const d = new Date(ts);
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
    const parts = fmt.formatToParts(d);
    const get = (t: string) => Number((parts.find((p) => p.type === t)?.value || '0').replace(/\D/g, ''));
    const day = get('day'), month = get('month'), year = get('year');
    const MONTHS = ['Muharram', 'Safar', "Rabi'ul Awal", "Rabi'ul Akhir", 'Jumadil Awal', 'Jumadil Akhir',
      'Rajab', "Sya'ban", 'Ramadan', 'Syawal', "Dzulqa'dah", 'Dzulhijjah'];
    return { day, month, year, label: `${day} ${MONTHS[Math.max(0, month - 1)]} ${year} H` };
  } catch {
    return { day: 0, month: 0, year: 0, label: '' };
  }
}

// ---------- streak ----------
// Streak ibadah tahan hari kosong: 2 "penunda" per bulan + mode libur (sakit/mudik).
// Hewan tidak pernah mati karena streak; penunda hanya menjaga angka tetap tumbuh.
export const FREEZE_PER_MONTH = 2;

export function ibadahStreak(d: Data, profileId: string, today = dayKey()): number {
  const days = new Set(
    d.verification_log
      .filter((v) => v.profile_id === profileId && v.approved && (v as any).category === 'ibadah')
      .map((v) => dayKey(v.at)),
  );
  const hFrom = getSetting(d, 'holiday_from', '');
  const hTo = getSetting(d, 'holiday_to', '');
  const inHoliday = (day: string) => !!hFrom && !!hTo && day >= hFrom && day <= hTo;
  const bridged: Record<string, number> = {};
  let streak = 0;
  let cursor = today;
  for (let i = 0; i < 400; i++) {
    if (days.has(cursor)) {
      streak++;
      cursor = shiftDay(cursor, -1);
      continue;
    }
    if (inHoliday(cursor)) {
      cursor = shiftDay(cursor, -1); // hari libur tidak memutus dan tidak menambah
      continue;
    }
    if (i === 0) {
      cursor = shiftDay(cursor, -1); // hari ini belum diisi: belum dianggap putus
      continue;
    }
    const month = cursor.slice(0, 7);
    const used = bridged[month] || 0;
    const total = Object.values(bridged).reduce((a, b) => a + b, 0);
    if (used < FREEZE_PER_MONTH && (streak > 0 || total < FREEZE_PER_MONTH)) {
      bridged[month] = used + 1;
      cursor = shiftDay(cursor, -1);
      continue;
    }
    break;
  }
  return streak;
}
export function shiftDay(day: string, delta: number): string {
  const t = new Date(day + 'T00:00:00');
  t.setDate(t.getDate() + delta);
  return dayKey(t.getTime());
}

// ---------- badges ----------
export interface BadgeState { key: string; name: string; desc: string; target: number; progress: number; unlocked: boolean; date: number | null }

export function badgeMetrics(d: Data, pet: PetRow): Record<string, number> {
  const tasks = d.verification_log.filter((v) => v.profile_id === pet.id && v.approved).length;
  const harvest = d.activity_log.filter((a) => a.profile_id === pet.id && (a as any).kind === 'harvest').length;
  const games = d.activity_log.filter((a) => a.profile_id === pet.id && (a as any).kind === 'game').length;
  const surah = d.memorization.filter((m) => m.profile_id === pet.id && m.kind === 'surah' && m.status === 'hafal').length;
  const asma = d.memorization.filter((m) => m.profile_id === pet.id && m.kind === 'asma' && m.status === 'hafal').length;
  return {
    tasks, harvest, games, surah, asma,
    streak: ibadahStreak(d, pet.id),
    level: levelOf(pet.xp),
    collection: d.owned_characters.filter((o) => o.profile_id === pet.id).length,
  };
}

export function badgeState(d: Data, pet: PetRow): BadgeState[] {
  const m = badgeMetrics(d, pet);
  const seenRaw = getSetting(d, `badges_seen_${pet.id}`, '{}');
  let seen: Record<string, number> = {};
  try { seen = JSON.parse(seenRaw); } catch { seen = {}; }
  return BADGES.map((b) => {
    const progress = Math.min(b.target, m[b.metric] ?? 0);
    const unlocked = progress >= b.target;
    return { key: b.key, name: b.name, desc: b.desc, target: b.target, progress, unlocked, date: unlocked ? seen[b.key] ?? null : null };
  });
}

export function newBadges(d: Data, pet: PetRow): BadgeState[] {
  const seenRaw = getSetting(d, `badges_seen_${pet.id}`, '{}');
  let seen: Record<string, number> = {};
  try { seen = JSON.parse(seenRaw); } catch { seen = {}; }
  return badgeState(d, pet).filter((b) => b.unlocked && !seen[b.key]);
}

// ---------- collection unlock by level ----------
export function syncLevelCharacters(d: Data, pet: PetRow) {
  const level = levelOf(pet.xp);
  const owned = new Set(d.owned_characters.filter((o) => o.profile_id === pet.id).map((o) => o.character_id));
  for (const c of charsOwnedAtLevel(level)) {
    if (!owned.has(c.id)) {
      d.owned_characters.push({ profile_id: pet.id, character_id: c.id, obtained_at: Date.now() });
    }
  }
}

// ---------- daily quests ----------
export function hashStr(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
export function mulberry32(a: number) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Deterministic 3 quests/day, max one per family, eligibility-filtered for the garden.
export function questsForDay(profileId: string, day: string, hasCrop: boolean, allFullNoReady: boolean): string[] {
  const rnd = mulberry32(hashStr(profileId + '|' + day));
  const families = ['care', 'game', 'task', 'harvest', 'plant', 'learn'];
  // Fisher-Yates with the seeded rng
  for (let i = families.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [families[i], families[j]] = [families[j], families[i]];
  }
  const tiers: Record<string, number[]> = {
    care: [2, 3, 4, 5], game: [1, 2, 3, 4], task: [1, 2, 3, 4, 5], harvest: [1, 2, 3], plant: [1, 2, 3, 4], learn: [1, 2, 3, 4],
  };
  const out: string[] = [];
  for (const f of families) {
    if (out.length >= 3) break;
    if (f === 'harvest' && !hasCrop) continue;
    if (f === 'plant' && allFullNoReady) continue;
    const list = tiers[f];
    const tier = list[Math.floor(rnd() * list.length)];
    out.push(`${f}${tier}`);
  }
  return out;
}

export function ensureDailyQuests(d: Data, pet: PetRow, day = dayKey(), now = Date.now()) {
  const rows = d.daily_quests.filter((q) => q.profile_id === pet.id && q.day === day);
  if (rows.length) return rows;
  const crops = d.garden.filter((g) => g.profile_id === pet.id && g.crop);
  const allFull = crops.length >= 6;
  const anyReady = crops.some((g) => {
    const seed = SEED_MAP.get(g.crop!);
    return seed && g.watered && g.planted_at && now - g.planted_at >= effectiveGrowMs(seed.growSeconds, pet);
  });
  const keys = questsForDay(pet.id, day, crops.length > 0, allFull && !anyReady);
  for (const k of keys) d.daily_quests.push({ profile_id: pet.id, day, quest: k, progress: 0, claimed: 0 });
  return d.daily_quests.filter((q) => q.profile_id === pet.id && q.day === day);
}

export function bumpQuest(d: Data, pet: PetRow, family: string, amount = 1, day = dayKey(), now = Date.now()) {
  const rows = ensureDailyQuests(d, pet, day, now);
  for (const row of rows) {
    const def = QUEST_MAP.get(row.quest);
    if (def && def.family === family && !row.claimed) {
      row.progress = Math.min(def.target, row.progress + amount);
    }
  }
}

import { QUEST_BY_KEY, SEED_BY_KEY } from './catalog';
export const QUEST_MAP = QUEST_BY_KEY;
export const SEED_MAP = SEED_BY_KEY;

export function effectiveGrowMs(growSeconds: number, pet: PetRow): number {
  const bonus = themeBonusPct(CHAR_BY_ID.get(pet.character_id), 'garden');
  return (growSeconds * 1000) / (1 + bonus / 100);
}

// ---------- game conversion ----------
export const lariPoints = (raw: number) => Math.min(35, Math.floor(raw / 25));

// ---------- prayer times (PrayTimes, Kemenag RI params) ----------
const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const fixAngle = (a: number) => ((a % 360) + 360) % 360;
const fixHour = (a: number) => ((a % 24) + 24) % 24;
const sin = (d: number) => Math.sin(d * D2R);
const cos = (d: number) => Math.cos(d * D2R);
const tan = (d: number) => Math.tan(d * D2R);
const asin = (x: number) => R2D * Math.asin(x);
const acos = (x: number) => R2D * Math.acos(Math.min(1, Math.max(-1, x)));
const atan2 = (y: number, x: number) => R2D * Math.atan2(y, x);

function julian(y: number, m: number, d: number): number {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

function sunPosition(jd: number) {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * sin(g) + 0.02 * sin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = fixHour(atan2(cos(e) * sin(L), cos(L)) / 15);
  const eqt = q / 15 - RA;
  const decl = asin(sin(e) * sin(L));
  return { decl, eqt };
}

export interface PrayerTimes {
  imsak: string; subuh: string; terbit: string; dzuhur: string; ashar: string; maghrib: string; isya: string;
  minutes: Record<string, number>; next: { key: string; label: string; time: string; inMinutes: number } | null;
}

const PRAYER_LABEL: Record<string, string> = { subuh: 'Subuh', dzuhur: 'Dzuhur', ashar: 'Ashar', maghrib: 'Maghrib', isya: 'Isya' };

export function prayerTimes(city: City, date = new Date()): PrayerTimes {
  const { lat, lng, tz } = city;
  const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  const { decl, eqt } = sunPosition(jd);
  const midDay = fixHour(12 - eqt);
  const T = (angle: number, ccw: boolean) => {
    const t = (1 / 15) * acos((-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat)));
    return midDay + (ccw ? -t : t);
  };
  const asrAngle = -Math.atan(1 / (1 + tan(Math.abs(lat - decl)))) * R2D;
  const base: Record<string, number> = {
    imsak: T(20, true) - 10 / 60,
    subuh: T(20, true),
    terbit: T(0.833, true),
    dzuhur: midDay + 1 / 60,
    ashar: T(asrAngle, false),
    maghrib: T(0.833, false),
    isya: T(18, false),
  };
  const minutes: Record<string, number> = {};
  for (const k of Object.keys(base)) minutes[k] = fixHour(base[k] + tz - lng / 15) * 60 + 2; // ihtiyath +2 min
  const fmt = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.round(m) % 60 === 60 ? 0 : Math.round(m) % 60).padStart(2, '0')}`;
  const out: any = {};
  for (const k of Object.keys(minutes)) out[k] = fmt(minutes[k]);

  // next prayer in the city's local time
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const cityLocal = new Date(utc + tz * 3600000);
  const nowMin = cityLocal.getHours() * 60 + cityLocal.getMinutes() + cityLocal.getSeconds() / 60;
  let next: PrayerTimes['next'] = null;
  for (const key of ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']) {
    let m = minutes[key];
    let diff = m - nowMin;
    if (diff < 0) diff += 24 * 60;
    if (!next || diff < next.inMinutes) next = { key, label: PRAYER_LABEL[key], time: fmt(m), inMinutes: Math.round(diff) };
  }
  return { ...out, minutes, next };
}

export const cityByName = (name: string) => CITIES.find((c) => c.name === name) || CITIES[0];

export function nearestCity(lat: number, lng: number): City {
  let best = CITIES[0], bd = Infinity;
  for (const c of CITIES) {
    const d = (c.lat - lat) ** 2 + (c.lng - lng) ** 2;
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}

// ---------- misc ----------
export function dungeonPlayerAtk(pet: PetRow, rng: () => number): number {
  const phase = phaseOf(levelOf(pet.xp));
  const base = 8 + Math.floor(rng() * 6);
  return Math.round(base * PHASE_DUNGEON[phase].mult) + dungeonAtkBonus(CHAR_BY_ID.get(pet.character_id));
}
