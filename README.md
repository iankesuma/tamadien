# Tamadien — Telurnya Iman

Aplikasi tamagotchi Islami untuk anak: **Poin Berkah** dari tugas sekolah, pekerjaan rumah, dan ibadah yang
diverifikasi orang tua, dipakai untuk merawat hewan peliharaan pixel-art.

Repositori ini adalah implementasi penuh dari dokumen *Dokumentasi Logika & Aset Tamadien — Versi Space*
(56 halaman): React SPA + server TypeScript + database relasional 12 tabel, plus build Android (Capacitor)
yang menjalankan mesin permainan yang sama secara offline.

## Isi

| Bagian | Teknologi |
|---|---|
| `shared/` | Sumber kebenaran angka: 100 karakter, 32 tugas awal, 88 saran tugas, 12 tugas Ramadan, 24 quest harian, 16 item toko, 24 isi rumah, 5 benih, 23 lencana, 9 mini-game, 41 aksi server, aturan level/stat/ekonomi, jadwal sholat |
| `server/` | Express + `node:sqlite`, 12 tabel relasional, `/api/action` (41 aksi), sesi orang tua 15 menit |
| `client/` | React 18 + Vite, 7 tab + Mode Orang Tua, sprite pixel prosedural, 43 SFX WebAudio + 2 BGM |
| `client/android/` | Capacitor 7, APK offline (mesin permainan berjalan di perangkat dengan IndexedDB) |
| `tests/` | 121 asersi aturan permainan (katalog, ekonomi, verifikasi, quest, kebun, game, hafalan, PIN) |

## Menjalankan (fullstack)

```bash
npm install
npm run dev:server     # http://127.0.0.1:8787 (SQLite: server/data/tamadien.db)
npm run dev:client     # http://127.0.0.1:5173 (proxy /api)
```

Build produksi (satu origin, server menyajikan SPA):

```bash
npm run build && npm start   # http://127.0.0.1:8787
```

## Uji

```bash
npm test
```

## APK

`.github/workflows/build-apk.yml` membangun APK di CI: tes mesin → build web mode lokal → `cap sync` →
Gradle debug + release (jika keystore tersedia) → verifikasi isi APK → rilis GitHub `v1.0.0-apk`.

Build APK lokal (butuh JDK 21 + Android SDK):

```bash
cd client
VITE_LOCAL_MODE=1 npx vite build
npx cap sync android
cd android && ./gradlew assembleDebug
```

## Catatan kesetaraan dengan dokumen

- 41 aksi server: 40 aksi dari Lampiran B + `setprefs` (kota jadwal sholat, volume, lencana terlihat) —
  daftar di dokumen berisi 40 baris walau disebut 41.
- WebAuthn/sidik jari: jalur PIN lengkap (hash + salt, lockout eskalatif, sesi 15 menit). Biometrik
  dikembalikan sebagai "belum tersedia" dan UI menyembunyikannya — sama seperti pemetaan APK di dokumen.
- APK offline memakai hari lokal untuk cap game dan quest (server memakai UTC untuk cap); jaminan
  kriptografis token sesi mini-game tidak bisa identik tanpa server.
- Seluruh sprite, ikon, dan suara dihasilkan kode (prosedural), bukan file aset dari Space.
