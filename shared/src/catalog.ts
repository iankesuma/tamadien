import type { Category, GameId, QuestFamily } from './types';

export interface TaskSeed { title: string; category: Category; points: number }

// The 32 seed tasks, verbatim from the live getState table in the spec.
export const SEED_TASKS: TaskSeed[] = [
  { title: 'Sholat Subuh tepat waktu', category: 'ibadah', points: 20 },
  { title: "Mengaji 1 halaman Al-Qur'an", category: 'ibadah', points: 20 },
  { title: 'Sedekah hari ini', category: 'ibadah', points: 20 },
  { title: 'Sholat Dzuhur', category: 'ibadah', points: 15 },
  { title: 'Sholat Maghrib', category: 'ibadah', points: 15 },
  { title: 'Sholat Ashar', category: 'ibadah', points: 15 },
  { title: 'Sholat Isya', category: 'ibadah', points: 15 },
  { title: 'Sholat Dhuha', category: 'ibadah', points: 15 },
  { title: 'Murojaah hafalan lama', category: 'ibadah', points: 15 },
  { title: 'Menghafal 1 doa harian baru', category: 'ibadah', points: 15 },
  { title: 'Dzikir pagi / petang', category: 'ibadah', points: 10 },
  { title: 'Menjawab adzan & berdoa sesudahnya', category: 'ibadah', points: 10 },
  { title: 'Berwudhu dengan tertib & benar', category: 'ibadah', points: 10 },

  { title: 'Mengerjakan PR sekolah', category: 'sekolah', points: 20 },
  { title: 'Latihan soal matematika 10 nomor', category: 'sekolah', points: 20 },
  { title: 'Membaca buku cerita 20 menit', category: 'sekolah', points: 15 },
  { title: 'Belajar 30 menit', category: 'sekolah', points: 15 },
  { title: 'Menghafal 5 kosakata Inggris / Arab', category: 'sekolah', points: 15 },
  { title: 'Membaca buku 15 menit', category: 'sekolah', points: 10 },
  { title: 'Menyiapkan tas & buku untuk besok', category: 'sekolah', points: 10 },
  { title: 'Menyiapkan seragam untuk besok', category: 'sekolah', points: 10 },
  { title: 'Merapikan meja belajar', category: 'sekolah', points: 10 },

  { title: 'Menyapu halaman / ruang tamu', category: 'rumah', points: 15 },
  { title: 'Membantu mencuci piring', category: 'rumah', points: 15 },
  { title: 'Melipat pakaian sendiri', category: 'rumah', points: 15 },
  { title: 'Membantu Ayah/Ibu di dapur', category: 'rumah', points: 15 },
  { title: 'Merapikan tempat tidur', category: 'rumah', points: 10 },
  { title: 'Merapikan mainan sendiri', category: 'rumah', points: 10 },
  { title: 'Membuang sampah pada tempatnya', category: 'rumah', points: 10 },
  { title: 'Menyiram tanaman di rumah', category: 'rumah', points: 10 },
  { title: 'Memberi makan hewan peliharaan / ikan', category: 'rumah', points: 10 },
  { title: 'Menyiapkan meja makan untuk keluarga', category: 'rumah', points: 10 },
];

// 88 parent task suggestions: Ibadah 34, Sekolah 26, Rumah 28, points 10-30.
export const TASK_SUGGESTIONS: TaskSeed[] = [
  { title: 'Sholat Subuh tepat waktu', category: 'ibadah', points: 20 },
  { title: 'Sholat Dzuhur tepat waktu', category: 'ibadah', points: 15 },
  { title: 'Sholat Ashar tepat waktu', category: 'ibadah', points: 15 },
  { title: 'Sholat Maghrib tepat waktu', category: 'ibadah', points: 15 },
  { title: 'Sholat Isya tepat waktu', category: 'ibadah', points: 15 },
  { title: 'Sholat Dhuha', category: 'ibadah', points: 15 },
  { title: 'Sholat Tahajud', category: 'ibadah', points: 25 },
  { title: 'Sholat Tarawih', category: 'ibadah', points: 25 },
  { title: 'Sholat berjamaah di masjid', category: 'ibadah', points: 20 },
  { title: 'Sholat rawatib', category: 'ibadah', points: 15 },
  { title: 'Mengaji 1 halaman', category: 'ibadah', points: 20 },
  { title: "Tilawah Al-Qur'an 1 lembar", category: 'ibadah', points: 20 },
  { title: "Membaca Al-Qur'an 15 menit", category: 'ibadah', points: 15 },
  { title: 'Hafal 3 ayat baru', category: 'ibadah', points: 25 },
  { title: 'Hafal 1 surah pendek', category: 'ibadah', points: 30 },
  { title: 'Murojaah hafalan lama', category: 'ibadah', points: 15 },
  { title: 'Menghafal 1 doa harian baru', category: 'ibadah', points: 15 },
  { title: 'Dzikir pagi', category: 'ibadah', points: 10 },
  { title: 'Dzikir petang', category: 'ibadah', points: 10 },
  { title: 'Istighfar 100 kali', category: 'ibadah', points: 10 },
  { title: 'Menjawab adzan', category: 'ibadah', points: 10 },
  { title: 'Berwudhu dengan tertib', category: 'ibadah', points: 10 },
  { title: 'Menjaga wudu sepanjang hari', category: 'ibadah', points: 10 },
  { title: 'Sedekah hari ini', category: 'ibadah', points: 20 },
  { title: 'Infaq ke masjid', category: 'ibadah', points: 15 },
  { title: 'Puasa sunnah Senin / Kamis', category: 'ibadah', points: 25 },
  { title: 'Puasa Ramadan', category: 'ibadah', points: 30 },
  { title: 'Sahur', category: 'ibadah', points: 15 },
  { title: 'Berbuka dengan doa', category: 'ibadah', points: 15 },
  { title: 'Mendengarkan kajian', category: 'ibadah', points: 15 },
  { title: 'Membaca buku Islami 20 menit', category: 'ibadah', points: 15 },
  { title: 'Doa sebelum tidur', category: 'ibadah', points: 10 },
  { title: 'Membaca Asmaul Husna 10 nama', category: 'ibadah', points: 10 },
  { title: 'Membantu orang tua', category: 'ibadah', points: 15 },

  { title: 'Mengerjakan PR', category: 'sekolah', points: 20 },
  { title: 'Latihan soal matematika 10 nomor', category: 'sekolah', points: 20 },
  { title: 'Latihan soal Bahasa Indonesia', category: 'sekolah', points: 20 },
  { title: 'Mengerjakan soal IPA 10 nomor', category: 'sekolah', points: 20 },
  { title: 'Belajar 30 menit', category: 'sekolah', points: 15 },
  { title: 'Membaca buku cerita 20 menit', category: 'sekolah', points: 15 },
  { title: 'Membaca buku pelajaran 15 menit', category: 'sekolah', points: 10 },
  { title: 'Latihan membaca 15 menit', category: 'sekolah', points: 10 },
  { title: 'Menghafal 5 kosakata Inggris', category: 'sekolah', points: 15 },
  { title: 'Menghafal 5 kosakata Arab', category: 'sekolah', points: 15 },
  { title: 'Menghafal perkalian', category: 'sekolah', points: 15 },
  { title: 'Menulis 1 halaman', category: 'sekolah', points: 15 },
  { title: 'Latihan menulis tegak bersambung', category: 'sekolah', points: 10 },
  { title: 'Membuat ringkasan pelajaran', category: 'sekolah', points: 15 },
  { title: 'Mengulang pelajaran hari ini', category: 'sekolah', points: 15 },
  { title: 'Menonton video edukasi', category: 'sekolah', points: 15 },
  { title: 'Menyiapkan tas sekolah', category: 'sekolah', points: 10 },
  { title: 'Menyiapkan seragam', category: 'sekolah', points: 10 },
  { title: 'Merapikan meja belajar', category: 'sekolah', points: 10 },
  { title: 'Membawa buku sesuai jadwal', category: 'sekolah', points: 10 },
  { title: 'Menjaga buku tetap rapi', category: 'sekolah', points: 10 },
  { title: 'Mengerjakan tugas kelompok', category: 'sekolah', points: 20 },
  { title: 'Mengerjakan proyek sekolah', category: 'sekolah', points: 30 },
  { title: 'Latihan pidato', category: 'sekolah', points: 20 },
  { title: 'Mengumpulkan tugas tepat waktu', category: 'sekolah', points: 15 },
  { title: 'Bertanya saat tidak paham', category: 'sekolah', points: 10 },

  { title: 'Menyapu halaman', category: 'rumah', points: 15 },
  { title: 'Menyapu ruang tamu', category: 'rumah', points: 15 },
  { title: 'Menyapu kamar', category: 'rumah', points: 10 },
  { title: 'Membantu mencuci piring', category: 'rumah', points: 15 },
  { title: 'Mencuci piring sendiri', category: 'rumah', points: 15 },
  { title: 'Melipat pakaian', category: 'rumah', points: 15 },
  { title: 'Menjemur baju', category: 'rumah', points: 15 },
  { title: 'Mengangkat jemuran', category: 'rumah', points: 10 },
  { title: 'Membantu di dapur', category: 'rumah', points: 15 },
  { title: 'Membantu memasak', category: 'rumah', points: 20 },
  { title: 'Memasak menu sederhana', category: 'rumah', points: 25 },
  { title: 'Merapikan tempat tidur', category: 'rumah', points: 10 },
  { title: 'Merapikan mainan', category: 'rumah', points: 10 },
  { title: 'Merapikan lemari', category: 'rumah', points: 15 },
  { title: 'Merapikan rak buku', category: 'rumah', points: 10 },
  { title: 'Membuang sampah', category: 'rumah', points: 10 },
  { title: 'Membersihkan kamar mandi', category: 'rumah', points: 20 },
  { title: 'Membersihkan jendela', category: 'rumah', points: 15 },
  { title: 'Membersihkan meja makan', category: 'rumah', points: 10 },
  { title: 'Mencuci sepatu', category: 'rumah', points: 15 },
  { title: 'Menyiram tanaman', category: 'rumah', points: 10 },
  { title: 'Menyiram bunga', category: 'rumah', points: 10 },
  { title: 'Memberi makan hewan peliharaan', category: 'rumah', points: 10 },
  { title: 'Menyiapkan meja makan', category: 'rumah', points: 10 },
  { title: 'Menyiapkan air minum keluarga', category: 'rumah', points: 10 },
  { title: 'Membeli kebutuhan dapur', category: 'rumah', points: 20 },
  { title: 'Menjaga adik', category: 'rumah', points: 25 },
  { title: 'Membantu kakek / nenek', category: 'rumah', points: 25 },
];

// 12 Ramadan tasks, planted once per Hijri year when month 9 begins.
export const RAMADAN_TASKS: TaskSeed[] = [
  { title: 'Puasa hari ini', category: 'ibadah', points: 30 },
  { title: "I'tikaf / berdiam di masjid", category: 'ibadah', points: 30 },
  { title: 'Sholat Tarawih', category: 'ibadah', points: 25 },
  { title: 'Khatam — target tilawah', category: 'ibadah', points: 25 },
  { title: 'Sedekah untuk tetangga', category: 'ibadah', points: 25 },
  { title: "Tilawah Al-Qur'an", category: 'ibadah', points: 20 },
  { title: 'Sedekah Ramadan', category: 'ibadah', points: 20 },
  { title: 'Berbagi takjil', category: 'ibadah', points: 20 },
  { title: 'Membersihkan masjid', category: 'ibadah', points: 20 },
  { title: 'Sahur tepat waktu', category: 'ibadah', points: 15 },
  { title: 'Berbuka dengan doa', category: 'ibadah', points: 15 },
  { title: 'Membantu hidangan berbuka', category: 'ibadah', points: 15 },
];

// ---- Shop ----
export interface ShopItem {
  key: string; name: string; price: number;
  kind: 'food' | 'care' | 'accessory';
  effects?: Partial<Record<'hunger' | 'happy' | 'health' | 'clean', number>>;
  slot?: 'Kepala' | 'Mata' | 'Leher' | 'Badan';
  rarity?: string; minLevel?: number;
  icon: string;
}

export const SHOP_ITEMS: ShopItem[] = [
  { key: 'wortel', name: 'Wortel Manis', price: 8, kind: 'food', effects: { hunger: 18, health: 4 }, icon: 'carrot' },
  { key: 'susu', name: 'Susu Segar', price: 10, kind: 'food', effects: { hunger: 25, health: 5 }, icon: 'milk' },
  { key: 'kue', name: 'Kue Madu', price: 12, kind: 'food', effects: { hunger: 15, happy: 12 }, icon: 'cake' },
  { key: 'ikan', name: 'Ikan Panggang', price: 15, kind: 'food', effects: { hunger: 35 }, icon: 'fish' },
  { key: 'kurma', name: 'Kurma Ajwa', price: 20, kind: 'food', effects: { hunger: 30, health: 10, happy: 5 }, icon: 'dates' },
  { key: 'sabun', name: 'Sabun Wangi', price: 10, kind: 'care', effects: { clean: 40 }, icon: 'soap' },
  { key: 'bola', name: 'Bola Main', price: 12, kind: 'care', effects: { happy: 30 }, icon: 'ball' },
  { key: 'vitamin', name: 'Vitamin Ceria', price: 18, kind: 'care', effects: { health: 30 }, icon: 'pill' },

  { key: 'peci', name: 'Peci Hitam', price: 60, kind: 'accessory', slot: 'Kepala', icon: 'peci' },
  { key: 'kerudung', name: 'Kerudung Bunga', price: 60, kind: 'accessory', slot: 'Kepala', icon: 'hijab' },
  { key: 'topi', name: 'Topi Petani', price: 45, kind: 'accessory', slot: 'Kepala', icon: 'hat' },
  { key: 'kacamata', name: 'Kacamata Pintar', price: 50, kind: 'accessory', slot: 'Mata', icon: 'glasses' },
  { key: 'syal', name: 'Syal Rajut', price: 40, kind: 'accessory', slot: 'Leher', icon: 'scarf' },
  { key: 'kalung', name: 'Kalung Bintang', price: 55, kind: 'accessory', slot: 'Leher', icon: 'necklace' },
  { key: 'jubah', name: 'Jubah Petualang', price: 90, kind: 'accessory', slot: 'Badan', rarity: 'Legendary', minLevel: 5, icon: 'robe' },
  { key: 'rompi', name: 'Rompi Nelayan', price: 70, kind: 'accessory', slot: 'Badan', rarity: 'Legendary', minLevel: 5, icon: 'vest' },
];
export const ACCESSORIES = SHOP_ITEMS.filter((i) => i.kind === 'accessory');
export const CONSUMABLES = SHOP_ITEMS.filter((i) => i.kind !== 'accessory');
export const ITEM_BY_KEY = new Map(SHOP_ITEMS.map((i) => [i.key, i]));
export const EGG_PRICE = 150;

// ---- House furniture: 24 items, once bought, permanent, hits its own floor ----
export interface HomeItem { key: string; name: string; price: number; floor: 1 | 2 | 3; permanent?: boolean; icon: string }
export const HOME_ITEMS: HomeItem[] = [
  { key: 'h_tanaman', name: 'Tanaman Hias', price: 40, floor: 1, icon: 'plant' },
  { key: 'h_jam', name: 'Jam Dinding', price: 45, floor: 1, icon: 'clock' },
  { key: 'h_karpet', name: 'Karpet Motif', price: 50, floor: 1, icon: 'rug' },
  { key: 'h_kursi', name: 'Kursi Santai', price: 55, floor: 1, icon: 'chair' },
  { key: 'h_lampugantung', name: 'Lampu Gantung', price: 60, floor: 1, permanent: true, icon: 'lamp' },
  { key: 'h_meja', name: 'Meja Kayu', price: 70, floor: 1, icon: 'table' },
  { key: 'h_rakbuku', name: 'Rak Buku', price: 80, floor: 1, icon: 'shelf' },
  { key: 'h_lukisan', name: 'Lukisan Kaligrafi', price: 90, floor: 1, icon: 'frame' },
  { key: 'h_sofa', name: 'Sofa Empuk', price: 120, floor: 1, icon: 'sofa' },
  { key: 'h_akuarium', name: 'Akuarium Ikan', price: 130, floor: 1, icon: 'aquarium' },
  { key: 'h_tv', name: 'Televisi', price: 150, floor: 1, icon: 'tv' },

  { key: 'h_lampumeja', name: 'Lampu Meja', price: 45, floor: 2, icon: 'desklamp' },
  { key: 'h_karpetbulu', name: 'Karpet Bulu', price: 55, floor: 2, icon: 'rug' },
  { key: 'h_baju', name: 'Baju Pajangan', price: 65, floor: 2, icon: 'shirt' },
  { key: 'h_rakmainan', name: 'Rak Mainan', price: 75, floor: 2, icon: 'toys' },
  { key: 'h_mejabelajar', name: 'Meja Belajar', price: 85, floor: 2, icon: 'desk' },
  { key: 'h_lemari', name: 'Lemari Baju', price: 100, floor: 2, icon: 'wardrobe' },
  { key: 'h_kasur', name: 'Kasur Empuk', price: 110, floor: 2, permanent: true, icon: 'bed' },

  { key: 'h_bantal', name: 'Bantal Lesehan', price: 40, floor: 3, icon: 'cushion' },
  { key: 'h_tanamangantung', name: 'Tanaman Gantung', price: 45, floor: 3, icon: 'plant' },
  { key: 'h_lentera', name: 'Lentera Gantung', price: 60, floor: 3, permanent: true, icon: 'lantern' },
  { key: 'h_sajadah', name: 'Sajadah Indah', price: 70, floor: 3, icon: 'prayer' },
  { key: 'h_rakquran', name: "Rak Al-Qur'an", price: 80, floor: 3, icon: 'quran' },
  { key: 'h_teleskop', name: 'Teleskop Bintang', price: 140, floor: 3, icon: 'telescope' },
];
export const HOME_BY_KEY = new Map(HOME_ITEMS.map((i) => [i.key, i]));

// ---- Garden ----
export interface Seed { key: string; name: string; price: number; growSeconds: number; reward: number; bonusItem?: string }
export const SEEDS: Seed[] = [
  { key: 'wortel', name: 'Wortel', price: 5, growSeconds: 60, reward: 8, bonusItem: 'wortel' },
  { key: 'tomat', name: 'Tomat', price: 8, growSeconds: 120, reward: 12 },
  { key: 'jagung', name: 'Jagung', price: 12, growSeconds: 240, reward: 18 },
  { key: 'semangka', name: 'Semangka', price: 20, growSeconds: 420, reward: 30 },
  { key: 'kurma', name: 'Pohon Kurma', price: 30, growSeconds: 600, reward: 45, bonusItem: 'kurma' },
];
export const SEED_BY_KEY = new Map(SEEDS.map((s) => [s.key, s]));
export const PLOTS = 6;

// ---- Daily quests: 24 across 6 families ----
export interface QuestDef { key: string; family: QuestFamily; target: number; reward: number; label: string }
export const QUESTS: QuestDef[] = [
  { key: 'care2', family: 'care', target: 2, reward: 6, label: 'Rawat pet 2 kali' },
  { key: 'care3', family: 'care', target: 3, reward: 8, label: 'Rawat pet 3 kali' },
  { key: 'care4', family: 'care', target: 4, reward: 10, label: 'Rawat pet 4 kali' },
  { key: 'care5', family: 'care', target: 5, reward: 12, label: 'Rawat pet 5 kali' },

  { key: 'game1', family: 'game', target: 1, reward: 8, label: 'Main mini-game 1 kali' },
  { key: 'game2', family: 'game', target: 2, reward: 12, label: 'Main mini-game 2 kali' },
  { key: 'game3', family: 'game', target: 3, reward: 16, label: 'Main mini-game 3 kali' },
  { key: 'game4', family: 'game', target: 4, reward: 20, label: 'Main mini-game 4 kali' },

  { key: 'task1', family: 'task', target: 1, reward: 6, label: 'Tandai selesai 1 tugas' },
  { key: 'task2', family: 'task', target: 2, reward: 10, label: 'Tandai selesai 2 tugas' },
  { key: 'task3', family: 'task', target: 3, reward: 12, label: 'Tandai selesai 3 tugas' },
  { key: 'task4', family: 'task', target: 4, reward: 14, label: 'Tandai selesai 4 tugas' },
  { key: 'task5', family: 'task', target: 5, reward: 16, label: 'Tandai selesai 5 tugas' },

  { key: 'harvest1', family: 'harvest', target: 1, reward: 8, label: 'Panen 1 tanaman' },
  { key: 'harvest2', family: 'harvest', target: 2, reward: 12, label: 'Panen 2 tanaman' },
  { key: 'harvest3', family: 'harvest', target: 3, reward: 16, label: 'Panen 3 tanaman' },

  { key: 'plant1', family: 'plant', target: 1, reward: 6, label: 'Tanam 1 benih' },
  { key: 'plant2', family: 'plant', target: 2, reward: 8, label: 'Tanam 2 benih' },
  { key: 'plant3', family: 'plant', target: 3, reward: 10, label: 'Tanam 3 benih' },
  { key: 'plant4', family: 'plant', target: 4, reward: 12, label: 'Tanam 4 benih di kebun' },

  { key: 'learn1', family: 'learn', target: 1, reward: 8, label: 'Tandai 1 progres belajar' },
  { key: 'learn2', family: 'learn', target: 2, reward: 12, label: 'Tandai 2 progres belajar' },
  { key: 'learn3', family: 'learn', target: 3, reward: 16, label: 'Tandai 3 progres belajar' },
  { key: 'learn4', family: 'learn', target: 4, reward: 20, label: 'Tandai 4 progres belajar' },
];
export const QUEST_BY_KEY = new Map(QUESTS.map((q) => [q.key, q]));

// ---- Badges: 23, computed from existing data, no new table, no point reward ----
export interface BadgeDef { key: string; name: string; desc: string; target: number; metric: string }
export const BADGES: BadgeDef[] = [
  { key: 'first_task', name: 'Langkah Pertama', desc: 'Selesaikan 1 tugas yang disetujui Ayah/Bunda', target: 1, metric: 'tasks' },
  { key: 'task25', name: 'Rajin Beramal', desc: 'Selesaikan 25 tugas yang disetujui Ayah/Bunda', target: 25, metric: 'tasks' },
  { key: 'task100', name: 'Bintang Tugas', desc: 'Selesaikan 100 tugas yang disetujui Ayah/Bunda', target: 100, metric: 'tasks' },
  { key: 'streak3', name: 'Tiga Hari Istiqamah', desc: 'Streak ibadah 3 hari berturut-turut', target: 3, metric: 'streak' },
  { key: 'streak7', name: 'Seminggu Istiqamah', desc: 'Streak ibadah 7 hari berturut-turut', target: 7, metric: 'streak' },
  { key: 'streak30', name: 'Sebulan Istiqamah', desc: 'Streak ibadah 30 hari berturut-turut', target: 30, metric: 'streak' },
  { key: 'surah1', name: 'Hafalan Pertama', desc: 'Hafalkan 1 surah Juz Amma', target: 1, metric: 'surah' },
  { key: 'surah10', name: 'Penjaga Ayat', desc: 'Hafalkan 10 surah Juz Amma', target: 10, metric: 'surah' },
  { key: 'surah37', name: 'Penjaga Juz Amma', desc: 'Hafalkan 37 surah Juz Amma', target: 37, metric: 'surah' },
  { key: 'asma10', name: 'Mengenal Nama-Nya', desc: 'Hafalkan 10 Asmaul Husna', target: 10, metric: 'asma' },
  { key: 'asma50', name: 'Sahabat Asmaul Husna', desc: 'Hafalkan 50 Asmaul Husna', target: 50, metric: 'asma' },
  { key: 'asma99', name: 'Pengenal Asmaul Husna', desc: 'Hafalkan 99 Asmaul Husna', target: 99, metric: 'asma' },
  { key: 'harvest1', name: 'Panen Pertama', desc: 'Panen 1 tanaman di kebun', target: 1, metric: 'harvest' },
  { key: 'harvest20', name: 'Petani Berkah', desc: 'Panen 20 tanaman di kebun', target: 20, metric: 'harvest' },
  { key: 'game1', name: 'Pemain Ceria', desc: 'Selesaikan 1 mini-game', target: 1, metric: 'games' },
  { key: 'game25', name: 'Juara Bermain', desc: 'Selesaikan 25 mini-game', target: 25, metric: 'games' },
  { key: 'level5', name: 'Makin Kuat', desc: 'Capai Level 5', target: 5, metric: 'level' },
  { key: 'level10', name: 'Pahlawan Tumbuh', desc: 'Capai Level 10', target: 10, metric: 'level' },
  { key: 'level20', name: 'Legenda Hidup', desc: 'Capai Level 20', target: 20, metric: 'level' },
  { key: 'col10', name: 'Kolektor Pemula', desc: 'Kumpulkan 10 karakter', target: 10, metric: 'collection' },
  { key: 'col40', name: 'Kolektor Hebat', desc: 'Kumpulkan 40 karakter', target: 40, metric: 'collection' },
  { key: 'col100', name: 'Kolektor Sempurna', desc: 'Kumpulkan 100 karakter', target: 100, metric: 'collection' },
  { key: 'adult', name: 'Wujud Dewasa', desc: 'Capai fase Dewasa (Level 10)', target: 10, metric: 'level' },
];

// ---- Mini-games ----
export interface GameDef { id: GameId; name: string; cap: number; minSeconds: number; eggLocked: boolean; blurb: string }
export const GAMES: GameDef[] = [
  { id: 'ketapel', name: 'Ketapel Bintang', cap: 30, minSeconds: 10, eggLocked: false, blurb: 'Bidik bintang dengan ketapel' },
  { id: 'mancing', name: 'Memancing', cap: 30, minSeconds: 15, eggLocked: false, blurb: 'Tunggu gigitan, tarik ikan' },
  { id: 'dungeon', name: 'Dungeon Berkah', cap: 45, minSeconds: 20, eggLocked: true, blurb: 'Kalahkan 4 monster malas' },
  { id: 'lari', name: 'Lari Berkah', cap: 35, minSeconds: 15, eggLocked: true, blurb: 'Lari 3 jalur, kumpulkan bintang' },
  { id: 'tangkap', name: 'Tangkap Bintang Jatuh', cap: 30, minSeconds: 20, eggLocked: false, blurb: 'Tangkap bintang 30 detik' },
  { id: 'memori', name: 'Memori Berkah', cap: 30, minSeconds: 20, eggLocked: false, blurb: 'Cocokkan 6 pasang kartu' },
  { id: 'hijaiyah', name: 'Tebak Hijaiyah', cap: 30, minSeconds: 15, eggLocked: false, blurb: 'Tebak 10 huruf hijaiyah' },
  { id: 'tupai', name: 'Tupai Sembunyi', cap: 30, minSeconds: 20, eggLocked: false, blurb: 'Tangkap tupai 30 detik' },
  { id: 'ular', name: 'Ular Bintang', cap: 30, minSeconds: 15, eggLocked: false, blurb: 'Ular makan bintang' },
];
export const GAME_BY_ID = new Map(GAMES.map((g) => [g.id, g]));
export const DAILY_GAME_CAP = 150;
export const GAME_TOKEN_TTL_MS = 10 * 60 * 1000;
export const GAME_CLAIM_COOLDOWN_MS = 45 * 1000;
