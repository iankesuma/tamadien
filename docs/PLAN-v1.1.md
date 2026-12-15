# Audit Penuh & Rencana Pengembangan Tamadien

Tanggal: 15 Desember 2026 · commit dasar `b58ed46` · cakupan: front end, back end, mesin aturan, keamanan, rilis.

---

## 1. Ringkasan audit

**Status: sehat.** 41 aksi mesin berjalan, 121 assert lulus, tidak ada 500 pada 246 permintaan buruk,
tidak ada data hilang pada 10 aksi paralel, dan bundel offline (isi APK) menyelesaikan loop inti:
onboarding → tugas → verifikasi PIN → poin naik (50 → 70) → bertahan setelah reload.

### Yang diperbaiki pada audit ini

| # | Masalah | Bukti | Perbaikan |
|---|---|---|---|
| 1 | `claimgamereward` memakai `durationMs` dari klien | poin game bisa diklaim tanpa main | durasi dihitung server dari `sess.created_at`; `game` diambil dari sesi |
| 2 | Express 4.21.2 | 4 kerentanan (3 high) | 4.22.3, `npm audit --omit=dev` = 0 |
| 3 | Tidak ada ErrorBoundary | satu error render = layar putih permanen | boundary akar + boundary per tab (remount lewat `key={tab}`) |
| 4 | API tanpa batas laju | skrip macet membanjiri antrean `serial()` | 200 req/10 dtk per IP, `/api/health` dikecualikan, pulih otomatis |
| 5 | `VerificationRow` tanpa `category` | tsc server gagal + `as any` | tipe dibetulkan, `as any` dihapus |
| 6 | SQLite tanpa `busy_timeout`, 3 index kurang | tulis bisa gagal saat bersamaan; lookup token full-scan | `busy_timeout=5000`, `synchronous=NORMAL`, index `game_sessions(token_hash)`, `daily_quests(profile_id,day)`, `memorization(profile_id)` |
| 7 | Body limit 256 KB | margin berlebih untuk snapshot 31 KB | 96 KB (payload 400 KB tetap 413) |
| 8 | Tombol lantai 30×26 px | terlalu kecil untuk jari anak | 38×34 px |

### Temuan yang **tidak** diperbaiki (sengaja, masuk rencana)

| Temuan | Alasan ditunda |
|---|---|
| State global lewat satu React Context berisi snapshot penuh | setiap aksi me-render ulang 7 tab; perbaikannya menyentuh semua layar → v1.1 |
| PIN 4 digit di-hash SHA-256 + salt | 10.000 kemungkinan; PBKDF2 tidak menyelamatkan PIN 4 digit. Yang bekerja: throttle 5 percobaan + kunci 1 menit (sudah ada). Naikkan ke PBKDF2-600k + getar/hold 2 dtk di v1.2 |
| `localStorage` satu-satunya penyimpanan di APK | OS bisa membersihkan storage WebView → cermin ke `@capacitor/preferences` di v1.1 |
| Tidak ada backup/restore | risiko "ganti HP = hilang semua" → v1.1 |
| Back button Android keluar aplikasi dari tab mana pun | perlu `@capacitor/app` listener → v1.1 |
| Tanpa pengingat otomatis | butuh `@capacitor/local-notifications` → v1.2 |

---

## 2. Fitur yang masih kurang (riset 2025–2026)

Diurutkan menurut dampak retensi/kesediaan orang tua, bukan menurut kemudahan.

| P | Fitur | Effort | Alasan (bukti) |
|---|---|---|---|
| 1 | **Laporan mingguan orang tua + kartu siap-share WhatsApp** | S | Pembeli aplikasi ini orang tua; dashboard 7 hari tinggal dikemas jadi "rapor mingguan". Churn kategori kids education 7,4%/bulan; pemicu #1 "anak kehilangan minat" 36% |
| 2 | **Streak freeze + mode libur** (hewan tidak pernah mati/mundur fase) | S | Kehilangan streak 40 hari adalah alasan klasik berhenti (Duolingo menambah Streak Freeze karena itu); Habitica dikritik karena menghukum |
| 3 | **Pengingat lokal**: waktu sholat, tugas, dan "ada 3 tugas menunggu PIN" ke orang tua | M | Uji acak JMIR 2023: notifikasi harian menaikkan pembukaan app. Wajib panduan autostart Xiaomi/Oppo/Vivo (dontkillmyapp) |
| 4 | **Widget layar utama** (status hari ini, streak, sholat berikutnya, tombol selesai) | M | Android Developers 2026: retensi +25% untuk pengguna widget; Duolingo memakai widget "streak terancam" |
| 5 | **Kunci tab Main sampai tugas diverifikasi + batas menit main** | S | Tanpa ini verifikasi PIN jadi formalitas, dan screen time adalah pemicu churn #4 (14%) |
| 6 | **Backup & restore** (file `.tamadien` ber-PIN, auto-backup Drive AppDataFolder) | M | "Kehilangan semua data" adalah pemicu uninstall langsung; app ini tanpa akun, jadi tidak ada salinan lain |
| 7 | **Kustomisasi tugas + 50–100 template per usia** | M | Kategori churn #2 "anak melewati level konten" 24%; rutinitas berubah saat masuk SD |
| 8 | **Target hafalan + papan murojaah** (ziyadah/tilawah/murojaah, penanda "lama tak diulang") | M | Fitur paling dicari orang tua Muslim; Tahfizh Kids & ngaji.ai (500rb+ unduhan) menjual ini |
| 9 | **Baca-nyaring** untuk tugas/menu (TTS offline atau VO) | M | Anak 5–6 tahun belum bisa baca; Joon menjadikan read-aloud fitur inti |
| 10 | **Kartu pencapaian & album pertumbuhan karakter** untuk share | S | Distribusi di Indonesia lewat WA/status; Educa Studio (Kabi) tumbuh 1 jt+ unduhan dengan konten visual |
| 11 | **Mode Ramadan & event musiman** | M | Adjust: install game naik 24% saat Ramadan, 27% sekitar Idul Fitri |
| 12 | **Cerita islami harian** (teks + audio, 1/hari) | L | Kabi 25 kisah nabi 1 jt+ unduhan; menyerang pemicu churn #1 tanpa mengubah mekanik |
| 13 | **Multi-device satu keluarga** (kode keluarga / ekspor-impor ber-PIN) | L | Realita 1 HP bergantian; Joon & KUDOZ memakai kode penautan |
| 14 | **Paket audio murottal offline** per surah | L | Pasar sinyal lemah; Tahfizh Kids justru butuh koneksi — celah pembeda |

**Yang sebaiknya TIDAK ditambahkan:** leaderboard publik/teman, chat, AI tanya-jawab agama.
Tanpa akun tidak ada moderasi; kebijakan Families membatasi interaksi anonim anak, dan orang tua
Indonesia masih waspada pada AI untuk anak.

---

## 3. Praktik kode terbaik — status di proyek ini

| Area | Rekomendasi | Status |
|---|---|---|
| Store React | satu store + `useSyncExternalStore` + selector per tab, `getSnapshot` stabil | **BELUM** — sekarang Context snapshot penuh (v1.1) |
| Transisi | dispatch store di luar `startTransition`; `useTransition` hanya untuk ganti tab/filter | belum relevan (belum pakai transisi) |
| Error | boundary per tab + `onUncaughtError` di `createRoot` | **SEBAGIAN** — boundary per tab sudah; callback root belum |
| Canvas | `requestAnimationFrame` + state di `useRef`, commit ke store hanya saat skor/level | **SUDAH** (mini-game pakai rAF) |
| Penyimpanan | `localStorage` untuk boot sinkron + cermin `@capacitor/preferences` | **BELUM** (v1.1) |
| Migrasi | `schemaVersion` + `migrate()` murni dipakai server & WebView, backup snapshot terakhir | **BELUM** (v1.1) |
| WebView dibunuh OS | flush saat `visibilitychange`/`pagehide`, `actionSeq` idempoten | flush ada; `actionSeq` belum |
| Android 15/16 | `viewport-fit=cover` + `env(safe-area-inset-*)`, back button ditangani | safe-area **SUDAH**; back button **BELUM** |
| node:sqlite | `timeout`/`busy_timeout`, `BEGIN IMMEDIATE`, `wal_checkpoint` saat shutdown | **SUDAH** (busy_timeout ditambahkan audit ini) |
| Skema | `STRICT` tables, `PRAGMA user_version` migrasi berurutan | **BELUM** (tabel longgar; belum perlu sampai skema berubah) |
| Express | limit kecil, validasi bentuk payload sebelum mesin, tolak snapshot dari klien | limit 96 KB **SUDAH**; validasi bentuk **SEBAGIAN** (mesin menolak tipe salah, tapi belum ada skema eksplisit) |
| PIN | PBKDF2-SHA256 + salt per perangkat + throttle | throttle **SUDAH**; PBKDF2 **BELUM** |
| Privasi | data anak di perangkat, tanpa SDK iklan/analitik, tombol hapus semua data | **SUDAH** |
| Tes | property-based fuzz untuk `runAction` + golden fixture migrasi | **BELUM** (121 assert manual + audit 246 permintaan) |
| A11y | target sentuh besar, teks ≥18px, kontras, reduced-motion | **SEBAGIAN** — reduced-motion ada; audit target sentuh: 0 tombol <28px |

---

## 4. Rencana rilis

### v1.1 — "Tahan kehilangan & retensi" — **SELESAI** (rilis 1.1.0, versionCode 2)

Sudah dikirim: backup/restore ber-PIN + cermin `@capacitor/preferences`, streak freeze 2/bulan + mode libur,
kunci Main sampai ada verifikasi + batas menit, rapor mingguan + kartu share, `schemaVersion` + `migrate()`,
back button Android (tutup modal → Beranda → keluar), ErrorBoundary per tab.
**Belum:** store selector `useSyncExternalStore` (masih Context penuh) — dikerjakan di v1.2.

1. **Backup/restore** file `.tamadien` (ekspor-impor ber-PIN) + cermin `@capacitor/preferences`.
2. **Streak freeze** (2/bulan otomatis) + mode libur; pastikan hewan tidak pernah mundur fase.
3. **Kunci Main** sampai minimal 1 tugas diverifikasi (saklar di Mode Orang Tua) + batas menit main.
4. **Laporan mingguan** di Mode Orang Tua + kartu gambar siap-share.
5. **Store selector** (`useSyncExternalStore`) agar aksi tidak me-render 7 tab.
6. **Back button** Android: tutup modal → tab 0 → keluar.
7. `schemaVersion` + `migrate()` murni di `shared/src/persist.ts`.

**Kriteria selesai:** 121 → ≥150 assert; audit API 246 permintaan tetap 0 kegagalan; ukuran state per aksi tidak naik >10%;
uji di 1 HP fisik (Xiaomi/Oppo) untuk backup, back button, dan mati-listrik saat menulis.

### v1.2 — "Kebiasaan" (±3 minggu)

8. Pengingat lokal (sholat + antrean verifikasi) dengan panduan autostart per merek.
9. Widget layar utama (Glance) — status hari ini + tombol selesai.
10. Target hafalan + papan murojaah; verifikasi setoran oleh orang tua.
11. Kustomisasi tugas + template per usia.
12. PBKDF2 PIN + hold 2 detik sebelum gate.

### v2.0 — "Konten" (±6 minggu)

13. Mode Ramadan & event musiman.
14. Cerita islami harian (teks + audio).
15. Baca-nyaring / TTS offline.
16. Multi-device (kode keluarga) dan/atau paket audio offline berbayar.

### Metrik keberhasilan

- D7 retention anak (buka app hari ke-7) — target naik dari baseline.
- Rasio tugas selesai → diverifikasi dalam 24 jam (bottleneck orang tua).
- Jumlah tugas per anak per minggu (bukti variasi konten).
- Crash-free sessions (Play vitals) ≥99,5%.

---

## 5. Risiko utama

1. **Kebosanan** (36% churn): 100 karakter + 9 game bisa habis 3–6 minggu → konten baru harus dipasok tiap rilis, bukan sekali.
2. **Bottleneck verifikasi orang tua**: kalau orang tua tidak sempat memverifikasi, anak tidak melihat kemajuan → pengingat + laporan mingguan adalah fitur inti, bukan pelengkap.
3. **Notifikasi mati senyap** di Xiaomi/Oppo/Vivo (autostart) → tanpa panduan, fitur pengingat dikeluhkan "tidak jalan".
4. **Kehilangan data** tanpa akun → backup harus rilis sebelum fitur besar lain.
5. **Mekanik menghukum** (streak putus/mati) membuat anak menghindar → pertahankan "tumbuh", bukan "mati".

---

## 6. Urutan kerja yang saya sarankan

**Backup/restore + cermin Preferences → streak freeze → kunci Main → laporan mingguan → store selector → back button.**
Enam langkah pertama memberi dampak retensi dan keamanan data paling besar dengan risiko teknis paling kecil,
dan semuanya bisa diverifikasi otomatis sebelum APK berikutnya dibangun.

---

### Lampiran: alat audit yang sekarang ada di repo

| Alat | Fungsi |
|---|---|
| `tools/audit_static.py` | tsc semua paket, tes, TODO, hitung `any`, console, a11y kasar, izin, pragma DB, `npm audit`, ukuran bundel |
| `tools/audit_api.mjs <base>` | 41 aksi × 6 payload buruk, rate limit, pemulihan, 413, state akhir |
| `tools/race_test.mjs` | 10 aksi paralel tanpa kehilangan data |
| `tools/verify_aab_bundle.py` | buktikan isi AAB byte-identik dengan `client/dist` |
