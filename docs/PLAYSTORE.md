# Rencana & Checklist Rilis Play Store — Tamadien 1.1.0

Status teknis: **siap unggah** (AAB bertanda tangan, targetSdk 36, kebijakan privasi daring, aset listing lengkap).
Yang tersisa hanya langkah akun di Play Console yang harus dilakukan pemilik akun.

---

## 1. Rencana (fase)

| Fase | Isi | Status |
|---|---|---|
| A. Audit & perbaikan | Bug mesin/server/UI, render HD, fluiditas | selesai |
| B. Kesiapan teknis | targetSdk 36, AAB + upload key, verifikasi artefak | selesai |
| C. Kepatuhan | kebijakan privasi daring, Data safety, rating, audience | selesai (dokumen + halaman) |
| D. Aset & teks listing | ikon 512, feature 1024×500, 8 tangkapan layar, judul/deskripsi | selesai |
| E. Akun & unggah | akun Play, verifikasi, unggah AAB, isi formulir | **butuh pemilik akun** |
| F. Uji tertutup | 12 tester × 14 hari (akun personal) lalu produksi | **butuh pemilik akun** |

## 2. Langkah yang hanya bisa dilakukan pemilik akun

1. **Akun Play Console** — US$25 sekali bayar. Pilih jenis akun:
   - **Personal**: wajib closed test 12 tester aktif 14 hari berturut-turut sebelum bisa produksi, plus verifikasi perangkat lewat aplikasi Play Console di HP.
   - **Organisasi** (PT Almabrur Nadia Insani): tanpa gate pengujian, tetapi perlu **D-U-N-S** (gratis, bisa 30 hari), dokumen badan usaha, dan situs yang mencantumkan nama badan usaha. Nama legal harus sama persis di registry, pajak, profil pembayaran, D&B, dan situs.
2. **Registrasi nama paket** `id.tamadien.app` untuk verifikasi pengembang. Sejak 30 September 2026 penegakannya berlaku di Indonesia: paket yang tidak terdaftar oleh pengembang terverifikasi tidak bisa dipasang di perangkat bersertifikat Android 8+.
3. **Unggah AAB** `Tamadien-1.0.0-release.aab` ke jalur Internal testing → Closed testing → Production. Play App Signing: aktifkan, simpan upload key.
4. **Isi App content**: Privacy policy, Data safety, Content rating (IARC), Target audience, Ads, App access. Jawaban siap-pakai ada di bagian 5–8.
5. **Unggah aset** dari folder `Documents/Tamadien/playstore/`.
6. **Uji tertutup** dengan 12 tester (akun personal), lalu ajukan produksi.

> **Jangan** menaruh tautan ke halaman pembayaran di dalam aplikasi: aplikasi ini tidak punya pembelian, dan tautan ke checkout luar adalah pelanggaran kebijakan.

## 3. Teks listing (siap salin)

**Nama aplikasi (≤30):**
```
Tamadien — Telurnya Iman
```

**Deskripsi singkat (≤80):**
```
Hewan peliharaan tumbuh dari amal harian anak yang diverifikasi orang tua.
```

**Deskripsi lengkap (≤4000):**
```
Tamadien adalah teman tumbuh untuk anak: sebutir telur yang menetas dan berkembang menjadi hewan peliharaan — bukan dari waktu yang dihabiskan di layar, tetapi dari amal yang benar-benar dilakukan anak hari itu.

CARA KERJANYA
Anak menyelesaikan tugas harian: sholat tepat waktu, mengaji, membantu orang tua, belajar, merapikan kamar. Tugas ibadah masuk ke antrean verifikasi; Ayah atau Bunda menyetujui lewat Mode Orang Tua (PIN 4–6 angka), lalu Poin Berkah masuk dan hewan peliharaan tumbuh.

YANG ADA DI DALAMNYA
• 100 karakter hewan: 50 jantan (b1–b50) dan 50 betina (g1–g50), 10 tema, 3 tingkat kelangkaan, dan Telur Kejutan.
• 4 fase pertumbuhan: Telur, Bayi, Remaja, Dewasa — tiap fase punya pengali hadiah sendiri.
• 9 mini-game: Ketapel Bintang, Memancing, Dungeon Pixel, Lari Cepat, Tangkap Bintang Jatuh, Memori, Hijaiyah, Tupai, Ular Tangga.
• 3 lantai rumah yang bisa diisi furnitur, 24 isi rumah, dan 8 aksesoris karakter.
• Kebun 6 petak: tanam, siram, panen.
• 23 lencana, dan setiap perayaan naik level.
• Belajar: Juz Amma 37 surah, 30 doa harian, 99 Asmaul Husna, tata cara wudu dan sholat, huruf hijaiyah.
• Jadwal sholat untuk 33 kota di Indonesia, lengkap dengan tanggal Hijriah dan mode Ramadan.
• Beberapa profil anak dalam satu perangkat (maksimal 4).

UNTUK ORANG TUA
• Verifikasi tugas per kategori (ibadah, sekolah, rumah) dengan saklar.
• Dashboard 7 hari: poin, tugas selesai, kebiasaan, dan riwayat keputusan.
• Kelola tugas dan tambah tugas sendiri, atur suara & saklar verifikasi, kelola profil, dan reset hewan tanpa menghapus poin.
• Semua pengaturan penting di balik PIN orang tua.
• Kunci mini-game sampai ada tugas yang diverifikasi orang tua, plus batas menit main harian.
• Mode libur (sakit/mudik): streak tidak putus dan tugas tidak dihitung.
• Rapor mingguan siap dibagikan ke WhatsApp dan berkas cadangan yang bisa dipulihkan saat ganti HP.


AMAN DAN TANPA IKLAN
• Tanpa iklan, tanpa pembelian di dalam aplikasi, tanpa analitik, tanpa akun daring.
• 100% bisa dipakai offline. Data hanya tersimpan di perangkat.
• Tidak meminta lokasi, kamera, mikrofon, atau kontak.

Tumbuhkan kebiasaan baik satu amal setiap hari.
```

**Kategori:** Education · **Tag:** Education, Parenting
**Email kontak:** siliankesuma01@gmail.com
**Situs web:** https://github.com/iankesuma/tamadien
**Kebijakan privasi:** https://iankesuma.github.io/tamadien/privacy.html

## 4. Aset listing (sudah dibuat)

| Aset | Berkas | Spesifikasi |
|---|---|---|
| Ikon | `playstore/icon-512.png` | 512×512, PNG 32-bit (RGBA), 2 KB |
| Feature graphic | `playstore/feature-1024x500.png` | 1024×500, PNG 24-bit tanpa alfa, 28 KB |
| Tangkapan layar | `playstore/01…08-*.png` | 1080×2160 (rasio 2,0), PNG 24-bit, 8 buah |

Folder: `C:\Users\lenovo\Documents\Tamadien\playstore\`
Isi tangkapan layar: beranda, tugas, karakter + lencana, galeri 100 karakter, mini-game, kebun, jadwal sholat, toko.

## 5. Data safety (jawaban)

- Apakah aplikasi mengumpulkan atau membagikan data pengguna? **Tidak.**
- Data dikumpulkan/dibagikan: **tidak ada** (tanpa analitik, tanpa SDK iklan, tanpa crash reporter).
- Data dienkripsi saat transit: **tidak berlaku** (tidak ada transmisi).
- Pengguna dapat meminta penghapusan data: **ya, di perangkat** — tombol *Reset data lokal* dan menghapus aplikasi.
- Izin khusus: `INTERNET` hanya untuk memuat berkas WebView yang dibundel; tidak ada data yang dikirim. `allowBackup=false`.
- ID iklan: **tidak dipakai**.
- Catatan untuk reviewer: aplikasi berjalan sepenuhnya offline; mesin permainan dan data 12 tabel ada di dalam APK/AAB.

## 6. Content rating (IARC)

- Kategori: **Game / Educational**.
- Kekerasan: tidak ada · Darah: tidak ada · Bahasa kasar: tidak ada · Nudity: tidak ada.
- Judol, alkohol, rokok, narkoba: tidak ada.
- Interaksi pengguna / berbagi lokasi / pembelian digital: **tidak ada**.
- Iklan: **tidak ada**.
- Perkiraan hasil: **Semua usia / 3+**.

## 7. Target audience & Families

- Target: **anak (5–12) dengan pendampingan orang tua** → deklarasi *child-directed*.
- Konsekuensi Families yang sudah dipenuhi: tanpa iklan, tanpa ID iklan, tanpa lokasi, tanpa tautan keluar, tanpa pembelian, pengaturan & data di balik PIN orang tua, kebijakan privasi daring.
- Jangan menambahkan iklan/analitik di kemudian hari tanpa meninjau ulang deklarasi ini.

## 8. Catatan untuk reviewer

```
Tamadien adalah aplikasi edukasi offline untuk anak. Seluruh isi (100 karakter, 9 mini-game,
modul belajar, mesin aturan 41 aksi, dan basis data 12 tabel) dibundel di dalam aplikasi dan
berjalan tanpa jaringan. Tidak ada akun, iklan, pembelian, atau tautan keluar. Mode Orang Tua
dibuka dengan PIN lokal yang dapat dibuat sendiri oleh reviewer saat pertama membuka menu tersebut
(tidak ada akun, tidak ada kredensial dari kami); di dalamnya orang tua memverifikasi tugas, melihat
dashboard, mengubah pengaturan, dan menghapus seluruh data. Izin INTERNET hanya diperlukan WebView Android
untuk memuat berkas aplikasi dari origin lokal.
```

## 9. Teknis rilis

- Paket: `id.tamadien.app` (permanen — tidak bisa diganti setelah rilis pertama).
- `versionCode 1`, `versionName 1.0.0`, `minSdk 23`, `targetSdk 36`, `compileSdk 36`, AGP 8.9.2.
- AAB: `Tamadien-1.0.0-release.aab` (dibangun CI, ditandatangani upload key PKCS12).
- Upload key: `Documents/AmalQuest/keys/amalquest-release.p12`, alias `amalquest` — **simpan di dua tempat**; kehilangan kunci ini memutus jalur pembaruan.
- Tidak ada pustaka native → syarat halaman memori 16 KB otomatis terpenuhi.
- Struktur AAB diverifikasi di CI: `BundleConfig.pb`, `base/manifest/AndroidManifest.xml`, `base/assets/public/**` termasuk chunk mesin offline.

## 10. Checklist sebelum menekan "Send for review"

- [ ] Akun Play terverifikasi, pembayaran selesai
- [ ] Nama paket `id.tamadien.app` terdaftar di verifikasi pengembang
- [ ] AAB terunggah, Play App Signing aktif, upload key diarsipkan
- [ ] Kebijakan privasi terbuka di mode incognito
- [ ] Data safety terisi sesuai bagian 5
- [ ] Content rating selesai (IARC)
- [ ] Target audience: anak, sesuai Families
- [ ] Ikon 512, feature graphic, ≥4 tangkapan layar terunggah
- [ ] Judul, deskripsi singkat, deskripsi lengkap terisi
- [ ] Uji tertutup 12 tester × 14 hari (akun personal) selesai
- [ ] Catatan reviewer terisi
