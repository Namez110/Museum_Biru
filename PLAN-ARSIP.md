# PLAN-ARSIP: halaman Ruang Arsip

Halaman kedua untuk situs Museum Bunga (dulu Bulan Biru). Dokumen ini lanjutan `PLAN.md`.

> **Status 24 Desember 2026:** Fase A0 sampai A5 selesai. Yang berbeda dari rencana awal:
> - **27 Desember:** halaman dibuka dengan **lemari buku** berisi empat petak kategori. Petak yang dipencet membuka rak 3D yang **hanya berisi buket kategori itu**, masing-masing sekali dan dengan ujung, dimulai dari buket di tengah. Tab SEMUA menampilkan rak lengkap tanpa ujung. Alamatnya `arsip.html#putih`, `#biru`, `#merah-muda`, `#hangat`, dan `#semua`; tanpa hash yang tampil lemari. Tombol kiri atas menjadi KATEGORI saat rak terbuka, dan Esc juga kembali ke lemari.
> - Nama situs menjadi Museum Bunga, jadi nomor inventaris memakai `MB-001` dan baris kedua logo berbunyi RUANG ARSIP.
> - Tautan Ruang Arsip berada di bawah nama situs di kiri atas galeri.
> - Nama latin, `tone`, dan urutan rak mengikuti foto rajut yang dipakai (tabel di bagian 3).
> - `docs/arsip-acuan.png` tidak ada di proyek, jadi tampilan dicek dari angka di bagian 5.
> - Muka bingkai memakai lis miter dan mat putih tipis supaya senada dengan bingkai galeri.
> - Di layar kecil efek tinta diganti lingkaran `clip-path`. Di desktop filternya diperkecil: area `−100, −100, 1100, 1400`, 2 oktaf.

- **Referensi teknis:** `template-vasari.md` (template rak VHS). Mesin gerak, input, easing, cursor, dan urutan buka-tutup mengikuti file itu.
- **Referensi tampilan:** `docs/arsip-acuan.png` (hasil uji geometri, bukan desain final; bunganya hanya bentuk sementara).
- **Urutan prioritas:** PLAN-ARSIP.md → PLAN.md → template. Yang tidak disebut di sini ikut template.
- **Cara kerja:** satu fase, cek "Selesai bila" di browser, laporkan, lalu berhenti dan tunggu persetujuan.

## 1. Konsep

Galeri 3D adalah ruang pamer museum. Halaman ini adalah **ruang penyimpanannya**: rak panjang berisi bingkai koleksi yang disimpan berdiri menyamping. Satu bingkai ditarik keluar dan diputar sampai fotonya menghadap pengunjung.

**Bingkai dari galeri dipakai ulang sebagai muka depan.** Saat halaman dibuka, yang pertama terlihat adalah satu bingkai menghadap depan berisi foto buket. Saat disimpan, yang terlihat hanya sisi tebalnya dengan label nama, seperti punggung buku.

| Template VHS | Ruang Arsip |
|---|---|
| Kotak kaset | Bingkai foto dari galeri |
| Cover film | Bingkai warna b4 berisi foto buket |
| Punggung kaset | Sisi bingkai: potongan foto kecil dan label nama |
| Judul, romaji, kanji | Nama buket, isi, nama latin |
| Tahun | Nomor inventaris |
| Tab dekade | Tab warna bunga |
| "Watch the film" | "Lihat buket", menuju halaman buket yang sudah ada |

## 2. File

```
arsip.html
css/arsip.css
js/arsip.js
css/tokens.css         # warna dan font bersama
template-vasari.md
```

- **Pakai ulang, jangan disalin:** data dari `js/data.js`, foto dari `assets/bouquets/`, token warna, dan font.
- Kalau token warna masih menyatu di `css/style.css`, pindahkan ke `css/tokens.css` dan panggil dari kedua halaman.
- Halaman ini memakai CSS 3D. **Jangan memuat three.js** di sini.
- Abaikan semua URL gambar dan tabel crop di template. Semua gambar berasal dari foto buket sendiri.

## 3. Data tambahan

Tambahkan `latin`, `inv`, dan `tone` ke tiap buket di `data.js`. Buat juga `ARCHIVE_ORDER` untuk urutan rak. **Jangan mengubah urutan data asli**, karena galeri bergantung padanya.

| Urutan rak | No data | Nama | Nama latin | inv | tone |
|---|---|---|---|---|---|
| 0 | 02 | Surat Pagi | Lilium, Tulipa | MB-002 | putih |
| 1 | 07 | Kabut Tipis | Rosa, Gossypium | MB-007 | putih |
| 2 | 12 | Hari Cerah | Tulipa, Bellis perennis | MB-012 | putih |
| 3 | 03 | Langkah Pelan | Lavandula, Lilium, Rosa | MB-003 | biru |
| 4 | 01 | Bulan Pertama | Lilium | MB-001 | biru |
| 5 | 10 | Jalan Pulang | Flora campuran | MB-010 | biru |
| 6 | 04 | Musim Kembali | Flora campuran | MB-004 | merah-muda |
| 7 | 09 | Rumah Nenek | Tulipa, Bellis perennis | MB-009 | merah-muda |
| 8 | 08 | Teh Sore | Tulipa, Lilium | MB-008 | hangat |
| 9 | 11 | Senja Terakhir | Lilium, Helianthus annuus | MB-011 | hangat |
| 10 | 05 | Matahari Kecil | Helianthus annuus, Rosa | MB-005 | hangat |
| 11 | 06 | Janji Lama | Rosa, Lilium | MB-006 | hangat |

- Buket dengan `tone` sama harus bersebelahan di rak, supaya tab bekerja benar.
- `tone` dan nama latin mengikuti **foto yang benar-benar dipakai**. Contoh: untuk Jalan Pulang, pilih bunga liar yang dominan biru atau ungu, atau pindahkan ke kelompok lain.
- Halaman terbuka di lemari kategori; rak terbuka di buket tengah kategori yang dipilih.

## 4. Warna

Halaman ini memakai sisi "pagi" dari palet.

| Token template | Nilai baru | Untuk |
|---|---|---|
| `--paper` | b1 `#F5FAFE` | latar halaman |
| `--sheet` | b2 `#E1E9F6` | lembar detail |
| `--ink` | b8 `#1C416E` | teks, border, ring cursor |
| `--muted` | b6 `#326AA5` | teks sekunder |
| `--cobalt` | b7 `#2A558A` | logo, indikator tab, tombol, cursor BUKA |
| `--rule` | b8 | garis 1px |

- **Sisi bingkai:** b4. **Bagian belakang:** b5. **Label di sisi:** latar b2 dengan teks b8.
- **Bayangan dan lapisan gelap:** pakai b8 dengan opacity, bukan hitam.
- **Grain kertas:** ubah ke biru keabuan dan turunkan opacity ke sekitar 0.3, supaya foto tidak terlihat kotor.

## 5. Geometri bingkai

Kaset VHS berbentuk sekitar 1:1.95, sedangkan foto buket 3:4. Angka di bawah menggantikan angka template dan sudah diuji di 1440 × 900, 390 × 844, dan 3440 × 1200.

| Nilai | Template | Ruang Arsip |
|---|---|---|
| `H` | `min(46vh, 31vw)` | sama |
| `b`, lebar bingkai | tidak ada | `0.04 H` |
| `ws`, tebal bingkai | `0.169 H` | `0.12 H` |
| `d`, lebar muka | `0.527 H` | `0.77 H` |
| `gap` | `0.03 H` | sama |
| Jarak ekstra di `F(r)` | `1.6 · gap` | `2.4 · gap` |
| `translateZ` saat terbuka | `0.2 H` | **`0.37 H`** |
| `rotateZ` saat terbuka | −4.5° | −3° |
| Jumlah salinan rak | 3 (36 item) | **5 (60 item)** |
| `s` awal | 17 | buket tengah; SEMUA mulai dari 29 |

**Kenapa berubah**
- `translateZ`: muka bingkai lebih lebar, jadi sisi tetangga maju lebih jauh. Dengan 0.2 H, bingkai yang terbuka malah berada di belakang tetangganya.
- Jumlah salinan: bingkai lebih tipis dari kaset, jadi 36 item tidak cukup untuk layar lebar yang pendek. Modulo sekarang 60, dengan rentang −30 sampai +30.

**Empat sisi yang digambar.** Semuanya memakai `backface-visibility: hidden`.

1. **Sisi label `.sp`**: `translateZ(d/2)`. Potongan foto di atas (tinggi 16%), lalu label vertikal berisi nama (Newsreader 15px) dan nomor inventaris (DM Mono).
2. **Muka `.cv`**: `rotateY(90deg) translateZ(ws/2)`. Latar b4, foto di dalam `inset: b` dengan `object-fit: cover`.
3. **Belakang `.bk`**: `rotateY(-90deg) translateZ(ws/2)`, polos b5. Template tidak punya sisi ini, dan tanpanya bingkai di sebelah kanan terlihat pipih.
4. **Sisi jauh `.fr`**: `rotateY(180deg) translateZ(d/2)`, polos b5, terlihat sekilas saat bingkai miring mengikuti cursor.

**Bayangan** hanya untuk bingkai yang terbuka: opacity-nya `o × 0.6`. Kalau dipasang tetap, semua bingkai di rak ikut berbayang.

## 6. Teks dan layout

| Bagian | Isi |
|---|---|
| Kiri atas | di lemari: **GALERI**, menuju `index.html`. Di rak: **KATEGORI**, kembali ke lemari |
| Tengah atas | logo `SITE_NAME` (Forum 22px), di bawahnya RUANG ARSIP (Newsreader 500, 11px, uppercase) |
| Kanan atas | 12 KOLEKSI |
| Tab | SEMUA, PUTIH, BIRU & UNGU, MERAH MUDA, HANGAT |
| Keterangan | nama buket (Forum 31px), lalu isi / nama latin, lalu nomor inventaris |
| Footer | kiri `© SITE_NAME`, kanan link ke `CREDITS.md` atau halaman kredit foto |
| Cursor di atas muka bingkai | **BUKA** |

- **Font:** ikuti PLAN.md. Forum menggantikan Newsreader untuk judul, dan Newsreader 500 menggantikan Inter Tight untuk label. Noto Sans JP dan Noto Serif SC tidak dipakai.
- **Ukuran teks minimal 11px**, termasuk yang di template 9 sampai 10.5px. Area klik minimal 24px.
- **Keterangan** mulai di `50% + H/2 + 38px` (template 30px), karena sudut bingkai turun sedikit lebih rendah.
- **Tombol bulat** di kiri bawah bingkai memakai ikon panah serong, bukan ikon play.
- Tab yang menyala adalah isi rak yang sedang tampil, termasuk SEMUA.
- Tambahkan menu **ARSIP** di navigasi galeri.

## 7. Halaman detail

Alurnya sama dengan template: lembar kertas tumbuh dari bingkai, teks naik per baris, foto meresap seperti tinta. Putaran awal lembar adalah −3°, sama dengan bingkainya.

**Kolom kiri, berurutan**
1. Isi / nama latin
2. Nama buket (Forum, `clamp(44px, 5.4vw, 84px)`)
3. `MB-001 / BIRU & UNGU`
4. Deskripsi dari `data.js`
5. Kredit foto, italic: "Foto oleh [nama]", dari field `credit`. Sembunyikan bila kosong
6. Tombol **LIHAT BUKET**, menuju `index.html#buket/01`

Tidak ada harga, karena situs ini galeri murni.

**Rute baru di galeri:** saat `index.html` dibuka dengan `#buket/NN`, langsung tampilkan halaman buket itu tanpa animasi pembuka. Nomor yang tidak valid menampilkan galeri biasa.

**Foto dan efek tinta.** SVG `viewBox="0 0 900 1200"`, foto memenuhi seluruh bidang dengan garis bingkai b4. Lingkaran mask disesuaikan dari template:

| Titik | cx | cy | Jeda (ms) |
|---|---|---|---|
| 1 | 285 | 440 | 0 |
| 2 | 646 | 800 | 120 |
| 3 | 475 | 160 | 220 |
| 4 | 171 | 1013 | 300 |
| 5 | 759 | 333 | 360 |
| 6 | 494 | 1147 | 420 |
| 7 | 437 | 627 | 180 |

Radius akhir 1150, `baseFrequency` 0.007, `scale` 190, area mask `−300, −300, 1500, 1800`. Setelah animasi selesai, **lepas mask dan filternya**, supaya foto tajam dan scroll tetap ringan.

## 8. Fase pengerjaan

### Fase A0: Persiapan
Baca kode yang sudah ada, sesuaikan nama file dan fungsi di plan ini dengan kenyataannya, lalu tambah data dan kerangka `arsip.html`.
**Selesai bila:** halaman terbuka tanpa error, memakai data dan token yang sama, dan galeri tetap berjalan seperti sebelumnya.

### Fase A1: Rak diam
Empat sisi bingkai, posisi, Bulan Pertama terbuka di tengah.
**Selesai bila:** tampilannya sesuai `docs/arsip-acuan.png`, bingkai terbuka ada di depan tetangganya, dan rak penuh sampai tepi di 1440 dan 3440 px.

### Fase A2: Gerak
Klik, scroll, drag, panah, keyboard, tab, dan pergantian keterangan.
**Selesai bila:** rak berputar tanpa ujung, setiap gerakan berhenti tepat di satu bingkai, dan drag tidak ikut terhitung sebagai klik.

### Fase A3: Sentuhan
Cursor, miring mengikuti cursor, hover naik, tombol bulat, grain.
**Selesai bila:** cursor berubah menjadi BUKA hanya di atas muka bingkai, dan tidak ada cursor khusus di layar sentuh.

### Fase A4: Detail
Lembar tumbuh, teks naik, efek tinta, tutup, tombol LIHAT BUKET, rute `#buket/NN`.
**Selesai bila:** lembar tumbuh tepat dari posisi bingkai dan kembali ke sana, dan tombolnya membuka buket yang benar.

### Fase A5: Responsif dan aksesibilitas
Uji 360, 768, 1440, 1920 px, dan ponsel landscape.
- Di bawah 768px, label sisi hanya berisi nama, 11px, satu baris. Nomor inventaris disembunyikan karena tidak muat.
- Bila tab tidak muat satu baris, barisannya bisa digeser ke samping.
- Di layar pendek (tinggi 500px ke bawah), kecilkan `H` ke `38vh` dan sembunyikan footer.
- Fokus masuk ke tombol tutup saat detail dibuka, tertahan di dalam dialog, dan kembali ke bingkai saat ditutup.
- `prefers-reduced-motion` mengikuti template.

**Selesai bila:** tidak ada teks yang bertumpuk, dan semua fungsi bisa dipakai lewat keyboard.

## 9. Hal yang rawan salah

- Jangan memberi `overflow: hidden`, `filter`, atau `opacity` di bawah 1 pada elemen yang memakai `preserve-3d`. Efek 3D-nya akan jadi datar.
- `z-index` tidak menentukan urutan di dalam ruang 3D. Yang menentukan adalah `translateZ`.
- 60 bingkai memakai 12 foto yang sama. Untuk potongan kecil di sisi label, buat versi kecil lewat `prepare-images.mjs` (`assets/bouquets/thumb/`, lebar 200px).
- Kursor bawaan disembunyikan hanya setelah JavaScript berjalan, supaya halaman tetap bisa dipakai bila skrip gagal dimuat.
- Efek tinta cukup berat. Bila tersendat di ponsel, ganti dengan lingkaran `clip-path` biasa di layar kecil.

## 10. Prompt untuk Claude Code

**Prompt pertama**
```
Baca PLAN.md, PLAN-ARSIP.md, dan docs/template-vasari.md sampai selesai, lalu
lihat docs/arsip-acuan.png. Prioritasnya: PLAN-ARSIP.md, PLAN.md, template.
Periksa kode yang sudah ada, sebutkan bagian plan yang tidak cocok dengan kode
itu, lalu kerjakan Fase A0 saja. Jangan mengubah tampilan galeri. Setelah
selesai, cek kriteria "Selesai bila", laporkan hasilnya, dan berhenti.
```

**Prompt tiap fase berikutnya**
```
Fase sebelumnya oke. Lanjut Fase A[nomor] sesuai PLAN-ARSIP.md. Jangan mengubah
bagian lain yang sudah jalan. Uji di browser, laporkan hasil kriteria
"Selesai bila", lalu berhenti.
```
