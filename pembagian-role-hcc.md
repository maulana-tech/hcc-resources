# Pembagian Role — Build App HCC

**Status:** Draf v0.1 · **Tanggal:** 18 Agustus 2026
**Asumsi scope:** aplikasi komunitas HCC — profil anggota, event & open recruitment, absensi kegiatan, pengumuman. Ubah bagian ini dulu kalau scope-nya beda, sisanya menyesuaikan.

---

## 1. Ringkasan tim

Total **10 orang**. Pembagian yang diusulkan:

| Role | Kuota | Fokus utama | Output yang dinilai |
|---|---|---|---|
| UI/UX | 3 | Alur, wireframe, desain final, design system | File Figma siap-bangun + spec |
| Frontend | 4 | Semua yang dilihat & disentuh user | Halaman jalan, terhubung API |
| Backend | 3 | Data, auth, API, deploy | Endpoint stabil + dokumentasi |

Dengan 10 orang, tidak ada yang boleh kerja sendirian di satu role — minimal berdua supaya ada yang me-review. Satu orang boleh merangkap dua role, tapi **jangan** satu orang pegang UI/UX + FE + BE untuk fitur yang sama.

---

## 2. Anggota tim

Kolom role sengaja dikosongkan — diisi bareng saat kickoff, bukan ditunjuk sepihak.

| # | Nama | GitHub | Role | PIC area |
|---|---|---|---|---|
| 1 | Rama | [@jnnsyah](https://github.com/jnnsyah) | — | — |
| 2 | Xavier | [@christianxavierVibecode](https://github.com/christianxavierVibecode) | — | — |
| 3 | Akmal | [@muhammadfadilakmalhafizzyf-lang](https://github.com/muhammadfadilakmalhafizzyf-lang) | — | — |
| 4 | Hidayah | [@hitoforce](https://github.com/hitoforce) | — | — |
| 5 | Jepri | [@Emzyjeppp](https://github.com/Emzyjeppp) | — | — |
| 6 | Indah | [@Indah135](https://github.com/Indah135) | — | — |
| 7 | Sofia | [@sofiyahauliah24-lab](https://github.com/sofiyahauliah24-lab) | — | — |
| 8 | Diyan | [@diyantoro](https://github.com/diyantoro) | — | — |
| 9 | Melia | [@MeliaFransiskaSung](https://github.com/MeliaFransiskaSung) | — | — |
| 10 | Piping | [@finkyyy](https://github.com/finkyyy) | — | — |

**Sebelum fase 0 dimulai, pastikan semua sudah:**
- Diundang ke organisasi GitHub HCC dan menerima undangannya
- Punya akses ke file Figma (UI/UX: edit, sisanya: view + comment)
- Menyalakan 2FA di GitHub — wajib kalau repo-nya menyimpan env produksi
- Menulis namanya di kolom role di atas

---

## 3. UI/UX

**Yang dikerjakan**
- User flow tiap fitur (daftar → verifikasi → masuk dashboard, dst.)
- Wireframe low-fi untuk validasi alur sebelum masuk visual
- Desain hi-fi mobile-first, lalu turunan desktop
- Design system: warna, tipografi, spacing, komponen (mengikuti `hcc-style-guide.html`)
- Empty state, loading state, error state, dan state "data cuma 1 baris" — tiga ini yang paling sering lupa
- Copywriting UI: label tombol, pesan error, teks kosong

**Yang TIDAK dikerjakan**
- Menentukan struktur database
- Menentukan animasi yang belum jelas cara implementasinya (tanya FE dulu)

**Deliverable**
- File Figma dengan halaman terpisah: `Flow`, `Wireframe`, `Design`, `Components`
- Nama layer & komponen rapi — FE membaca ini, bukan menebak
- Spec spacing dan ukuran font, atau minimal token yang sudah tersambung

**Selesai kalau**
- Semua state tiap layar sudah ada (kosong, loading, error, penuh)
- Sudah dicek di lebar 360px
- FE sudah baca dan tidak ada pertanyaan tersisa

---

## 4. Frontend

**Yang dikerjakan**
- Setup project, routing, struktur folder
- Bangun komponen dari design system, bukan copy-paste style per halaman
- Integrasi API: fetching, loading, error handling, retry
- Validasi form sisi klien (sisi server tetap wajib, itu BE)
- Autentikasi sisi klien: simpan token, guard route, redirect
- Responsif + aksesibilitas dasar: fokus keyboard, alt text, kontras
- Optimasi: lazy load, ukuran gambar, jangan fetch di dalam loop

**Yang TIDAK dikerjakan**
- Mengarang desain sendiri saat spec kurang → tanya UI/UX, jangan improvisasi diam-diam
- Menyimpan aturan bisnis di frontend (harga, kuota, hak akses)

**Deliverable**
- Halaman jalan di data asli, bukan data dummy hardcode
- Komponen bisa dipakai ulang minimal di dua tempat

**Selesai kalau**
- Jalan di Chrome + Safari mobile
- Tidak ada error di console
- Loading dan error state kelihatan, bukan layar putih
- Sudah dites dengan koneksi lambat (throttle 3G)

---

## 5. Backend

**Yang dikerjakan**
- Skema database dan relasinya
- REST/GraphQL endpoint + dokumentasi (minimal Postman collection atau file `.http`)
- Autentikasi & otorisasi: siapa boleh lihat/ubah apa
- Validasi input di server — semua input dianggap tidak dipercaya
- Upload file (foto profil, bukti pembayaran) + batas ukuran & tipe
- Notifikasi: email/WA blast untuk pengumuman
- Deploy, backup database, env & secret management
- Logging error yang bisa dibaca saat produksi bermasalah

**Yang TIDAK dikerjakan**
- Menentukan bentuk tampilan
- Mengirim data mentah database apa adanya tanpa dipikir bentuknya untuk FE

**Deliverable**
- Endpoint terdokumentasi: method, path, body, response sukses, response error
- Seed data untuk FE ngoding tanpa nunggu data asli
- Environment staging terpisah dari produksi

**Selesai kalau**
- Endpoint dites dengan input salah dan tetap balas error yang rapi, bukan 500
- Tidak ada data sensitif di response (password hash, token orang lain)
- FE sudah pakai dan tidak ada yang perlu ditambal

---

## 6. Wilayah abu-abu — putuskan sekarang, bukan pas ribut

| Perkara | Pemilik keputusan | Catatan |
|---|---|---|
| Teks pesan error yang dilihat user | UI/UX | BE kirim kode error, FE terjemahkan ke teks UI/UX |
| Format tanggal & angka | UI/UX | BE kirim ISO 8601, FE yang format |
| Aturan validasi (panjang minimal, format NIM) | BE | FE menyalin aturan yang sama untuk feedback cepat |
| Pagination: berapa item per halaman | BE | UI/UX menyesuaikan desain, bukan sebaliknya |
| Nama field di response API | BE | Disepakati bareng FE sebelum ditulis |
| Kapan pakai modal vs halaman baru | UI/UX | |
| Ukuran & kompresi gambar upload | BE | FE tampilkan batasnya ke user |
| Urutan default sebuah daftar | UI/UX | BE menyediakan parameter sort |

---

## 7. Titik serah-terima

```
UI/UX  ──flow disetujui──▶  BE mulai rancang skema
UI/UX  ──desain + komponen──▶  FE mulai bangun UI
BE     ──kontrak API (dokumen, boleh belum jadi)──▶  FE mulai integrasi
BE     ──endpoint + seed data──▶  FE ganti mock ke API asli
FE     ──halaman jalan──▶  UI/UX review visual
```

**Aturan penting:** BE mengirim *kontrak API* lebih dulu, sebelum endpoint-nya jadi. FE ngoding pakai mock sesuai kontrak. Ini yang menghapus antrean "FE nunggu BE".

---

## 8. Fase kerja

| Fase | Durasi | UI/UX | Frontend | Backend |
|---|---|---|---|---|
| 0 — Sepakat | 1 minggu | Flow + wireframe | Setup project, pilih stack | Skema DB, kontrak API |
| 1 — Fondasi | 2 minggu | Design system + 3 layar inti | Komponen dasar, auth UI | Auth, user, deploy staging |
| 2 — Fitur inti | 3 minggu | Sisa layar | Event, pendaftaran, profil | Endpoint fitur inti |
| 3 — Lengkapi | 2 minggu | Review + revisi | Integrasi penuh, responsif | Notifikasi, upload, laporan |
| 4 — Rapikan | 1 minggu | QA visual | Perbaikan bug, performa | Backup, monitoring, rilis |

---

## 9. Kesepakatan bersama

**Siap dikerjakan (Definition of Ready)**
- Desainnya ada, kontrak API-nya ada, kriteria selesainya tertulis

**Selesai (Definition of Done)**
- Jalan di staging, sudah dicoba orang lain selain yang mengerjakan, tidak memecahkan fitur yang sudah ada

**Ritual**
- Standup 15 menit, 3× seminggu — apa kemarin, apa hari ini, macet di mana
- Demo tiap akhir fase ke pengurus HCC
- Semua keputusan teknis ditulis di repo, bukan cuma di grup WA

**Aturan yang tidak dinegosiasikan**
- Tidak ada push langsung ke `main`, semua lewat branch + review
- Secret tidak pernah masuk repo
- Yang mengubah kontrak API wajib memberi tahu FE di hari yang sama
