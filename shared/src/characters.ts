// 100 characters (50 putra b1-b50, 50 putri g1-g50) + procedural sprite descriptors.
// Rules from the spec: type by 0-based index within the lane (mod 5: 0=starter, 2/4=level, 1/3=buy),
// rarity: legend idx%17==8, epic idx%5==2, rare even, else common (putri lane uses idx+3).
// Level characters unlock at 2 + (idx % 8).

import type { Rarity } from './types';

export type Arch = 'q' | 'a' | 'b' | 'f' | 's' | 'i' | 't' | 'r' | 'w' | 'n' | 'c' | 'j' | 'o';
export type Ear = 'round' | 'pointy' | 'long' | 'none';
export type Pattern = 'plain' | 'stripe' | 'spot' | 'mask' | 'scale';
export type Tema = 'Penjaga Hutan' | 'Pelangi' | 'Salju' | 'Penjelajah' | 'Samudra'
  | 'Api Baik' | 'Bulan' | 'Bintang' | 'Awan' | 'Bunga';

export const TEMAS: Tema[] = ['Penjaga Hutan', 'Pelangi', 'Salju', 'Penjelajah', 'Samudra',
  'Api Baik', 'Bulan', 'Bintang', 'Awan', 'Bunga'];

// seed, name, animal, theme
const BOYS: [string, string, string][] = [
  ['Kiko', 'Singa', 'Penjaga Hutan'], ['Raka', 'Harimau', 'Pelangi'], ['Bimo', 'Serigala', 'Salju'],
  ['Danu', 'Beruang Cokelat', 'Penjelajah'], ['Fajar', 'Elang', 'Samudra'], ['Gilang', 'Hiu Putih', 'Api Baik'],
  ['Hafiz', 'Buaya', 'Bulan'], ['Ilham', 'Gorila', 'Bintang'], ['Jaka', 'Badak', 'Awan'],
  ['Kresna', 'Burung Hantu', 'Bunga'], ['Lukman', 'Gajah', 'Penjaga Hutan'], ['Miko', 'Jerapah', 'Pelangi'],
  ['Nara', 'Kuda', 'Salju'], ['Omar', 'Macan Tutul', 'Penjelajah'], ['Pandu', 'Rusa', 'Samudra'],
  ['Qasim', 'Banteng', 'Api Baik'], ['Rafi', 'Tupai', 'Bulan'], ['Seno', 'Landak', 'Bintang'],
  ['Tegar', 'Rubah', 'Awan'], ['Umar', 'Kuda Nil', 'Bunga'], ['Vino', 'Zebra', 'Penjaga Hutan'],
  ['Wira', 'Kanguru', 'Pelangi'], ['Yusuf', 'Koala', 'Salju'], ['Zaki', 'Panda Raksasa', 'Penjelajah'],
  ['Arka', 'Monyet', 'Samudra'], ['Bara', 'Orangutan', 'Api Baik'], ['Cakra', 'Cheetah', 'Bulan'],
  ['Dimas', 'Jaguar', 'Bintang'], ['Eko', 'Kucing Hutan', 'Awan'], ['Fikri', 'Musang', 'Bunga'],
  ['Genta', 'Luwak', 'Penjaga Hutan'], ['Hanan', 'Armadillo', 'Pelangi'], ['Irfan', 'Trenggiling', 'Salju'],
  ['Juno', 'Platipus', 'Penjelajah'], ['Kian', 'Wombat', 'Samudra'], ['Lutfi', 'Tapir', 'Api Baik'],
  ['Mahesa', 'Kijang', 'Bulan'], ['Nabil', 'Anoa', 'Bintang'], ['Okta', 'Komodo', 'Awan'],
  ['Prama', 'Biawak', 'Bunga'], ['Rizky', 'Ular Kobra', 'Penjaga Hutan'], ['Satria', 'Ular Sanca', 'Pelangi'],
  ['Taufik', 'Kura-kura Darat', 'Salju'], ['Ulil', 'Bunglon', 'Penjelajah'], ['Vega', 'Tokek', 'Samudra'],
  ['Wisnu', 'Katak Pohon', 'Api Baik'], ['Yoga', 'Salamander', 'Bulan'], ['Zidan', 'Paus Biru', 'Bintang'],
  ['Adit', 'Lumba-lumba', 'Awan'], ['Bagas', 'Singa Laut', 'Bunga'],
];

const GIRLS: [string, string, string][] = [
  ['Aisyah', 'Kucing', 'Pelangi'], ['Bella', 'Kelinci', 'Salju'], ['Citra', 'Kupu-kupu', 'Penjelajah'],
  ['Dewi', 'Lebah Madu', 'Samudra'], ['Elsa', 'Capung', 'Api Baik'], ['Farah', 'Kumbang Kepik', 'Bulan'],
  ['Gita', 'Angsa', 'Bintang'], ['Hana', 'Bebek', 'Awan'], ['Intan', 'Penguin', 'Bunga'],
  ['Jasmine', 'Flamingo', 'Penjaga Hutan'], ['Kirana', 'Merak', 'Pelangi'], ['Laila', 'Merpati', 'Salju'],
  ['Maya', 'Kenari', 'Penjelajah'], ['Nadia', 'Kakaktua', 'Samudra'], ['Putri', 'Kolibri', 'Api Baik'],
  ['Rania', 'Puffin', 'Bulan'], ['Salsabila', 'Pelikan', 'Bintang'], ['Tania', 'Bangau', 'Awan'],
  ['Umi', 'Ikan Koi', 'Bunga'], ['Vania', 'Ikan Cupang', 'Penjaga Hutan'], ['Wulan', 'Gurita', 'Pelangi'],
  ['Yasmin', 'Ubur-ubur', 'Salju'], ['Zahra', 'Bintang Laut', 'Penjelajah'], ['Amira', 'Kuda Laut', 'Samudra'],
  ['Balqis', 'Penyu', 'Api Baik'], ['Cahaya', 'Kepiting', 'Bulan'], ['Dina', 'Udang Mantis', 'Bintang'],
  ['Eka', 'Siput Taman', 'Awan'], ['Fitri', 'Hamster', 'Bunga'], ['Ghea', 'Marmut', 'Penjaga Hutan'],
  ['Hilda', 'Ferret', 'Pelangi'], ['Indah', 'Berang-berang', 'Salju'], ['Jihan', 'Rakun', 'Penjelajah'],
  ['Kamila', 'Sigung', 'Samudra'], ['Laras', 'Sugar Glider', 'Api Baik'], ['Melati', 'Chinchilla', 'Bulan'],
  ['Nisa', 'Alpaka', 'Bintang'], ['Olivia', 'Llama', 'Awan'], ['Puspita', 'Unta', 'Bunga'],
  ['Ratna', 'Domba', 'Penjaga Hutan'], ['Sari', 'Kambing Gunung', 'Pelangi'], ['Tiara', 'Sapi Perah', 'Salju'],
  ['Ulya', 'Kerbau', 'Penjelajah'], ['Vera', 'Ayam Hias', 'Samudra'], ['Winda', 'Kalkun', 'Api Baik'],
  ['Yuna', 'Burung Unta', 'Bulan'], ['Zaskia', 'Kiwi', 'Bintang'], ['Aulia', 'Kasuari', 'Awan'],
  ['Bunga', 'Cendrawasih', 'Bunga'], ['Cinta', 'Belalang Sembah', 'Penjaga Hutan'],
];

// arch | ears | pattern | body colour
const ANIMAL_SPEC: Record<string, string> = {
  Singa: 'q|round|plain|#d99a3a', Harimau: 'q|round|stripe|#e08a2e', Serigala: 'q|pointy|plain|#8d99a6',
  'Beruang Cokelat': 'q|round|plain|#8b5a2b', Elang: 'b|none|plain|#6b4b2a', 'Hiu Putih': 'f|none|plain|#9fb3c8',
  Buaya: 'q|none|scale|#4f7a3a', Gorila: 'a|round|plain|#5b5b5b', Badak: 'q|round|plain|#8a8f8a',
  'Burung Hantu': 'b|none|mask|#a97c50', Gajah: 'q|round|plain|#9aa4ae', Jerapah: 'q|round|spot|#e2b13c',
  Kuda: 'q|pointy|plain|#a06a3c', 'Macan Tutul': 'q|round|spot|#d9a441', Rusa: 'q|pointy|plain|#b07a4a',
  Banteng: 'q|pointy|plain|#4a3327', Tupai: 'q|round|plain|#b06a35', Landak: 'q|pointy|scale|#7a6a55',
  Rubah: 'q|pointy|plain|#e07a2f', 'Kuda Nil': 'q|round|plain|#7d7f8c', Zebra: 'q|pointy|stripe|#e6e6e6',
  Kanguru: 'q|pointy|plain|#b98a56', Koala: 'q|round|plain|#9aa0a6', 'Panda Raksasa': 'q|round|mask|#f0f0f0',
  Monyet: 'a|round|plain|#a4763f', Orangutan: 'a|round|plain|#c1662f', Cheetah: 'q|round|spot|#e6b93f',
  Jaguar: 'q|round|spot|#d8a63a', 'Kucing Hutan': 'q|pointy|stripe|#b98b52', Musang: 'q|pointy|plain|#8a7a66',
  Luwak: 'q|pointy|plain|#8d7a5a', Armadillo: 'q|pointy|scale|#9c8a6b', Trenggiling: 'q|pointy|scale|#a08c6a',
  Wombat: 'q|round|plain|#9a8466', Tapir: 'q|pointy|plain|#4a4a52', Kijang: 'q|pointy|plain|#c08a4a',
  Anoa: 'q|pointy|plain|#4a3a30', Komodo: 'q|none|scale|#7a6a4a', Biawak: 'q|none|scale|#6a7a4a',
  'Ular Kobra': 's|none|scale|#4e9a4a', 'Ular Sanca': 's|none|scale|#9a8a4a', 'Kura-kura Darat': 't|none|scale|#6a8a4a',
  Bunglon: 'q|none|scale|#5aa85a', Tokek: 'q|none|scale|#8aa86a', Salamander: 'q|none|spot|#d07a3a',
  'Katak Pohon': 'r|none|spot|#4aa84a', 'Paus Biru': 'w|none|plain|#4a6a9a', 'Lumba-lumba': 'w|none|plain|#6a8ab0',
  'Singa Laut': 'q|round|plain|#a08050', Kucing: 'q|pointy|stripe|#e0a050', Kelinci: 'q|long|plain|#e8e0d8',
  'Kupu-kupu': 'i|none|spot|#d07ad0', 'Lebah Madu': 'i|none|stripe|#e0b030', Capung: 'i|none|plain|#4aa0a0',
  'Kumbang Kepik': 'i|none|spot|#d03030', Angsa: 'b|none|plain|#f0f0f0', Bebek: 'b|none|plain|#d8c060',
  Penguin: 'b|none|mask|#2a3a4a', Flamingo: 'b|none|plain|#e88aa0', Merak: 'b|none|spot|#2a7a8a',
  Kenari: 'b|none|plain|#e0c040', Kakaktua: 'b|none|plain|#f0f0f0', Kolibri: 'b|none|plain|#40b0a0',
  Puffin: 'b|none|mask|#3a3a4a', Pelikan: 'b|none|plain|#e8e0d0', Bangau: 'b|none|plain|#e8e8e8',
  'Ikan Koi': 'f|none|spot|#e07a40', 'Ikan Cupang': 'f|none|plain|#6a4ac0', Gurita: 'o|none|plain|#c060a0',
  'Ubur-ubur': 'j|none|plain|#d090c0', 'Bintang Laut': 'j|none|spot|#e08050', 'Kuda Laut': 'f|none|stripe|#d8a040',
  Penyu: 't|none|scale|#5a8a5a', Kepiting: 'c|none|plain|#d04040', 'Udang Mantis': 'c|none|stripe|#7ac0a0',
  'Siput Taman': 'n|none|scale|#b0a070', Hamster: 'q|round|plain|#e0b070', Marmut: 'q|round|plain|#a08060',
  Ferret: 'q|round|mask|#d8c8a8', 'Berang-berang': 'q|round|plain|#7a5a3a', Rakun: 'q|pointy|mask|#9a9a9a',
  Sigung: 'q|pointy|stripe|#3a3a3a', 'Sugar Glider': 'q|round|plain|#a8a0b0', Chinchilla: 'q|round|plain|#b0b0b8',
  Alpaka: 'q|long|plain|#e8dcc8', Llama: 'q|long|plain|#d8c8a8', Unta: 'q|round|plain|#c8a060',
  Domba: 'q|round|plain|#f0f0f0', 'Kambing Gunung': 'q|pointy|plain|#c8b090', 'Sapi Perah': 'q|pointy|spot|#f0f0f0',
  Kerbau: 'q|pointy|plain|#4a4a52', 'Ayam Hias': 'b|none|spot|#c05030', Kalkun: 'b|none|plain|#8a5a3a',
  'Burung Unta': 'b|none|plain|#d8a080', Kiwi: 'b|none|plain|#8a6a4a', Kasuari: 'b|none|plain|#3a3a4a',
  Cendrawasih: 'b|none|spot|#e0b040', 'Belalang Sembah': 'i|none|plain|#6ab040',
};

export interface Character {
  id: string; nama: string; hewan: string; tema: Tema; lane: 'b' | 'g'; idx: number;
  type: 'starter' | 'level' | 'beli'; level: number; rarity: Rarity; price: number;
  arch: Arch; ears: Ear; pattern: Pattern; color: string;
}

export const PRICE: Record<Rarity, number> = { Biasa: 100, Langka: 250, Epik: 500, Legenda: 1000 };

const rarityOf = (n: number): Rarity =>
  n % 17 === 8 ? 'Legenda' : n % 5 === 2 ? 'Epik' : n % 2 === 0 ? 'Langka' : 'Biasa';

function build(lane: 'b' | 'g', rows: [string, string, string][]): Character[] {
  return rows.map(([nama, hewan, tema], idx) => {
    const m = idx % 5;
    const type: Character['type'] = m === 0 ? 'starter' : m === 2 || m === 4 ? 'level' : 'beli';
    const rarity = rarityOf(lane === 'g' ? idx + 3 : idx);
    const spec = (ANIMAL_SPEC[hewan] || 'q|round|plain|#b08a5a').split('|');
    return {
      id: `${lane}${idx + 1}`, nama, hewan, tema: tema as Tema, lane, idx,
      type,
      level: type === 'level' ? 2 + (idx % 8) : 0,
      rarity,
      price: type === 'beli' ? PRICE[rarity] : 0,
      arch: spec[0] as Arch, ears: spec[1] as Ear, pattern: spec[2] as Pattern, color: spec[3],
    };
  });
}

export const CHARACTERS: Character[] = [...build('b', BOYS), ...build('g', GIRLS)];
export const CHAR_BY_ID = new Map(CHARACTERS.map((c) => [c.id, c]));
export const STARTERS = CHARACTERS.filter((c) => c.type === 'starter');
export const LEVEL_CHARS = CHARACTERS.filter((c) => c.type === 'level');
export const BUY_CHARS = CHARACTERS.filter((c) => c.type === 'beli');
export const EGG_POOL = BUY_CHARS;

export function charsOwnedAtLevel(level: number): Character[] {
  return LEVEL_CHARS.filter((c) => c.level <= level);
}

// Theme bonus: what the theme boosts and its base percentage by rarity.
export const THEME_BONUS: Record<Tema, { target: string; label: string }> = {
  'Penjaga Hutan': { target: 'garden', label: 'Kebun (mempercepat tumbuh)' },
  Pelangi: { target: 'tasks', label: 'Semua tugas (setengah nilai, minimum 5%)' },
  Salju: { target: 'care', label: 'Perawatan' },
  Penjelajah: { target: 'dungeon', label: 'Dungeon (+serangan)' },
  Samudra: { target: 'mancing', label: 'Memancing' },
  'Api Baik': { target: 'ketapel', label: 'Ketapel' },
  Bulan: { target: 'ibadah', label: 'Tugas ibadah' },
  Bintang: { target: 'sekolah', label: 'Tugas sekolah' },
  Awan: { target: 'rumah', label: 'Tugas rumah' },
  Bunga: { target: 'food', label: 'Makanan' },
};

export const RARITY_PCT: Record<Rarity, number> = { Biasa: 10, Langka: 15, Epik: 20, Legenda: 30 };

export function themeBonusPct(c: Character | undefined, target: string): number {
  if (!c) return 0;
  const t = THEME_BONUS[c.tema];
  if (!t || t.target !== target) return 0;
  let pct = RARITY_PCT[c.rarity];
  if (c.tema === 'Pelangi') pct = Math.max(5, Math.floor(pct / 2)); // 5 / 8 / 10 / 15
  return pct;
}

export function dungeonAtkBonus(c: Character | undefined): number {
  if (!c || c.tema !== 'Penjelajah') return 0;
  return { Biasa: 2, Langka: 3, Epik: 5, Legenda: 8 }[c.rarity];
}
