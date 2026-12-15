# Audit Kesiapan Play Store — Tamadien

## Status artefak terbaru (v1.1.0)

| Item | Nilai |
|---|---|
| AAB | `Tamadien-1.1.0-release.aab` · 3.326.660 B · sha256 `816a9724…1bdeb12` |
| versionCode / versionName | **2 / 1.1.0** |
| targetSdk / compileSdk | 36 / 36 (Android 16) |
| Tanda tangan | `CN=Ian Kesuma, O=AmalQuest, C=ID` (upload key) |
| Bundel web | byte-identik dengan `client/dist` (9 berkas, termasuk chunk plugin Capacitor) |
| Plugin native | `@capacitor/app` (back button), `@capacitor/preferences` (cermin penyimpanan) |
| CI | run `49428994446` success · "versi 1.1.0 (code 2)" |

Fitur baru yang ikut terkirim: backup/restore ber-PIN, cermin native, streak freeze + mode libur,
kunci mini-game + batas menit, rapor mingguan + kartu share, migrasi skema `v1→v2`, tombol back Android.

Tanggal: 12 Desember 2026 · artefak: run CI `49036128119` (success) · commit `feat(parent): hapus semua data + panel privasi`

**Kesimpulan: SIAP SECARA TEKNIS. Publikasi tetap tertahan oleh langkah akun (Play Console, verifikasi,
registrasi nama paket) yang hanya bisa dilakukan pemilik akun.**

---

## 1. Gate teknis (harus lulus sebelum unggah)

| # | Syarat Play | Bukti | Status |
|---|---|---|---|
| 1 | Unggah **AAB**, bukan APK | `out/Tamadien-1.0.0-release.aab` 3.310.939 B, 460 entri, sha256 `318d77ca…c2b802d`; isi `BundleConfig.pb`, `base/manifest`, `base/dex` (2), `base/assets/public`; **bundel web byte-identik dengan build lokal yang diuji** (`index-DQ8LMz3l.js`, `local-CvIYN274.js`, `index-CSqOB3Qz.css`) | LULUS |
| 2 | `targetSdk` 36 (Android 16) | `aapt2 dump badging` → `targetSdkVersion:'36'`, `compileSdkVersion='36'`; CI gagal bila bukan 36 | LULUS |
| 3 | Ditandatangani kunci rilis (bukan debug) | cert APK & AAB: `CN=Ian Kesuma, O=AmalQuest, C=ID`; CI menolak `CN=Android Debug` | LULUS |
| 4 | Play App Signing siap | upload key PKCS12 alias `amalquest`; arsip di `Documents/AmalQuest/keys` | LULUS (aktivasi saat unggah) |
| 5 | Versi konsisten | `versionCode 1`, `versionName 1.0.0`, label `Tamadien` | LULUS |
| 6 | Ukuran di bawah batas | 3,3 MB (batas AAB 150 MB) | LULUS |
| 7 | Tidak ada native lib → syarat 16 KB terpenuhi | `base/dex` hanya 2 entri, tanpa `lib/` | LULUS |
| 8 | Izin minimum | `INTERNET` + `id.tamadien.app.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` (izin internal AndroidX) | LULUS |
| 9 | Tidak `debuggable` di release | tidak ada `application-debuggable` di badging | LULUS |
| 10 | `allowBackup=false` | `AndroidManifest.xml` | LULUS |
| 11 | Portrait lock + splash + adaptive icon | `screenOrientation=portrait`, `mipmap-anydpi-v26/ic_launcher.xml` terbaca badging | LULUS |

## 2. Kepatuhan konten & kebijakan

| # | Syarat | Bukti | Status |
|---|---|---|---|
| 12 | Kebijakan privasi yang bisa dibuka di incognito | https://iankesuma.github.io/tamadien/privacy.html → HTTP 200, tanpa cookie/login | LULUS |
| 13 | Kebijakan privasi sesuai perilaku aplikasi | tidak ada request jaringan: bundel `dist` hanya memuat namespace XML + tautan dokumentasi React; tidak ada `fetch`/XHR ke host luar; tidak ada tautan keluar | LULUS |
| 14 | Penghapusan data oleh pengguna | tombol **Hapus semua data di perangkat** di Mode Orang Tua (PIN) — diuji, teks panel tampil | LULUS |
| 15 | Tanpa iklan / ID iklan | tidak ada SDK iklan, `AD_ID` tidak ada di manifest | LULUS |
| 16 | Tanpa pembelian dalam aplikasi | tidak ada Play Billing, tidak ada tautan checkout | LULUS |
| 17 | Child-directed / Families | tanpa lokasi/kamera/mikrofon/kontak, tanpa iklan, tanpa tautan keluar, pengaturan di balik PIN, kebijakan privasi daring | LULUS |
| 18 | Data safety konsisten | jawaban "tidak mengumpulkan/membagikan data" cocok dengan manifest + bundel | LULUS |
| 19 | Ikon 512 | `icon-512.png` 512×512 RGBA, 2,5 KB | LULUS |
| 20 | Feature graphic 1024×500 | `feature-1024x500.png` RGB, 28,4 KB, tanpa alfa | LULUS |
| 21 | 2–8 tangkapan layar, sisi 320–3840, rasio ≤2,3 | 8 berkas 1080×2160 (rasio 2,0), 256–832 KB | LULUS |
| 22 | Teks listing | judul 24/30, deskripsi singkat 76/80, deskripsi lengkap di `docs/PLAYSTORE.md` | LULUS |
| 23 | Minimum functionality (risiko "WebView wrapper") | mesin 41 aksi, 100 karakter, 9 mini-game, modul belajar, semuanya bundel offline; catatan reviewer menjelaskannya | LULUS dengan catatan |
| 24 | Klaim listing sesuai fitur | "atur jadwal tidur malam" dan "mode tidur" dihapus karena fitur itu tidak ada; diganti klaim yang terverifikasi (suara, saklar verifikasi) | DIPERBAIKI |
| 25 | Panel privasi di dalam aplikasi | "Tentang & Privasi" di Mode Orang Tua: versi, ringkasan, URL kebijakan, email kontak | DITAMBAH |

## 3. Kualitas teknis (bukan syarat Play, tapi penentu crash & rating)

| Aspek | Kondisi |
|---|---|
| Mesin permainan | `npm test` **121 PASS / 0 FAIL** |
| API server | `tools/race_test.mjs` **9/9 PASS** (10 aksi paralel tanpa kehilangan data; JSON rusak → 400 JSON) |
| Render | sprite vektor SVG, tajam di DPR 1–4; tanpa `image-rendering` pada SVG |
| Tata letak | 7 tab tanpa overflow di 360 px dan 390 px; target sentuh ≥34 px; safe-area iOS/Android |
| Offline | mode lokal: snapshot JSON di localStorage, guard boot 10 dtk + tombol reset |

## 4. Blocker yang tersisa (hanya pemilik akun)

1. **Akun Play Console** US$25 + verifikasi identitas; pilih personal (uji tertutup 12 tester × 14 hari) atau organisasi (butuh D-U-N-S).
2. **Registrasi nama paket `id.tamadien.app`** di verifikasi pengembang Google — wajib di Indonesia sejak 30 September 2026.
3. **Unggah AAB** + aktifkan Play App Signing, lalu isi App content (privasi, Data safety, content rating, target audience, ads, app access).
4. **Uji di perangkat fisik** minimal satu kali (Play juga menjalankan pre-launch report) sebelum produksi.

## 5. Risiko yang perlu dipantau

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Belum diuji di HP fisik | bila WebView menolak localStorage, aplikasi menampilkan layar "Gagal memuat" | uji sideload APK di 1–2 HP sebelum unggah; guard + tombol reset sudah ada |
| Reviewer menganggap aplikasi "hanya WebView" | penolakan minimum functionality | catatan reviewer menyebut isi bundel offline & fitur native (splash, ikon adaptif, portrait) |
| Izin `INTERNET` padahal offline | pertanyaan reviewer | dinyatakan di catatan: hanya untuk memuat berkas WebView lokal |
| Kunci unggah sama dengan aplikasi AmalQuest | bila kunci bocor, dua aplikasi terdampak | simpan p12 di dua tempat; pertimbangkan kunci khusus per aplikasi |
| Anak menekan tombol back saat bermain | keluar dari aplikasi | wajar untuk aplikasi anak; dapat ditambah konfirmasi keluar di versi berikutnya |

## 6. Putusan

- **Teknis: lulus.** AAB bertanda tangan, targetSdk 36, izin minimum, kebijakan privasi daring, aset & teks listing lengkap, deklarasi kepatuhan siap.
- **Publikasi: belum bisa dari sisi saya.** Yang tersisa adalah akun, verifikasi, registrasi paket, isi formulir Play Console, dan uji perangkat — semuanya memerlukan akses pemilik akun.
- Perkiraan waktu setelah AAB diunggah: review aplikasi baru 1–7 hari (akun organisasi), atau 14 hari uji tertutup + review (akun personal).
