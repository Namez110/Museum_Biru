# PLAN: Museum Bunga, galeri 3D buket rajut

Dokumen ini adalah rencana kerja untuk Claude Code.

> **Revisi 24 Desember 2026:** temanya menjadi galeri buket **rajut (crochet)**. Harga, pilihan, dan keranjang dihapus, dan semua fase dikerjakan sekaligus. Fase 0 sampai 6 selesai; publikasi (Fase 7) belum. Nama situs berubah dari Bulan Biru menjadi **Museum Bunga**. Halaman kedua, Ruang Arsip, dijelaskan di `PLAN-ARSIP.md`.

- **Referensi teknis:** `template-lanterns.md` (template asli). Kamera, easing, layout, dan responsif mengikuti file itu.
- **Aturan utama:** kalau PLAN.md dan template berbeda, **PLAN.md yang menang**. Yang tidak disebut di sini tetap ikut template.
- **Cara kerja:** cek perubahan di browser dan jalankan `npm run check`. Publikasi menunggu izin.

## 1. Konsep

Pengunjung berjalan di lorong melengkung **tanpa atap** pada malam bulan purnama. Bunga biru kecil tumbuh di kaki kedua dinding, kelopak melayang pelan, dan setiap bingkai berisi foto buket rajut. Suasananya tenang, sedikit melankolis, seperti padang bunga di anime fantasi.

**Dari malam ke pagi.** Galeri memakai sisi gelap palet. Saat satu buket dibuka, halamannya memakai sisi terang palet, seolah pagi datang. Dengan begitu delapan warna palet terpakai semua.

Frieren hanya acuan **suasana**. Jangan memakai karakter, logo, nama, gambar, atau cuplikan dari anime itu.

Nama situs disimpan di konstanta `SITE_NAME` (`js/data.js`). Bila diganti, sesuaikan juga `<title>` dan `og:title` di `index.html`, serta `<title>` di `arsip.html`.

## 2. Teknologi dan struktur

HTML, CSS, dan JavaScript biasa (ES modules) dengan three.js 0.160.0 lewat import map. Tanpa framework dan tanpa build step. Jalankan lewat server lokal (ekstensi Live Server atau `npx serve`), karena ES modules tidak jalan bila `index.html` dibuka langsung dengan klik dua kali.

```
flowers/
├── index.html         # galeri 3D
├── arsip.html         # Ruang Arsip
├── css/
│   ├── tokens.css     # warna dan font bersama
│   ├── style.css
│   └── arsip.css
├── js/
│   ├── main.js        # inisialisasi, input, urutan pembuka
│   ├── data.js        # SITE_NAME, data 12 buket, urutan foto
│   ├── room.js        # dinding, bingkai, label, cahaya
│   ├── nature.js      # langit, bulan, bunga, kelopak
│   ├── camera.js      # jalan, fokus, easing
│   ├── ui.js          # halaman buket, daftar
│   └── arsip.js       # rak, detail
├── foto-bouqet/       # foto asli, tidak dipakai langsung oleh web
├── assets/bouquets/   # 01.webp sampai 12.webp dan thumb/, hasil skrip
├── scripts/
│   ├── prepare-images.mjs   # npm run images
│   └── check.mjs            # npm run check
├── PLAN.md
├── PLAN-ARSIP.md
├── template-lanterns.md
├── template-vasari.md
└── CREDITS.md
```

## 3. Warna

Diambil langsung dari gambar palet. Jangan menambah warna UI di luar delapan ini; warna lain hanya datang dari foto buket.

| Token | Hex | Di galeri (malam) | Di halaman buket (pagi) |
|---|---|---|---|
| `--b1` | `#F5FAFE` | teks utama, bulan | latar halaman |
| `--b2` | `#E1E9F6` | cahaya di atas bingkai | pita "Koleksi lainnya" |
| `--b3` | `#B9CDE6` | teks sekunder, kelopak | garis, mat foto |
| `--b4` | `#83AED9` | bunga, bingkai | ikon, border |
| `--b5` | `#598DC6` | bunga, cahaya di horizon | hiasan saja |
| `--b6` | `#326AA5` | langit bawah | teks sekunder, hover tombol |
| `--b7` | `#2A558A` | dinding | tombol utama |
| `--b8` | `#1C416E` | latar, kabut, lantai, langit atas | teks utama |

**Pasangan teks yang aman** (rasio kontras sudah dihitung, minimum 4.5 untuk teks kecil):

| Teks di atas latar | Rasio |
|---|---|
| b1 di b8 | 9.8 |
| b1 di b7 | 7.2 |
| b3 di b8 | 6.4 |
| b1 di b6 | 5.3 |
| b8 di b1 | 9.8 |
| b8 di b2 | 8.5 |
| b6 di b1 | 5.3 |
| b6 di b2 | 4.6 |

- `--b5` tidak boleh jadi latar teks kecil: b1 di atasnya hanya 3.3 dan b8 hanya 3.0.
- Teks sekunder memakai warna solid di atas, bukan opacity seperti di template.

## 4. Font

| Font | Dipakai untuk |
|---|---|
| **Forum** 400 | headline, nama buket, judul bagian; menggantikan Oswald |
| **Newsreader** 400, 500, italic 400 | logo, navigasi, deskripsi, label di dinding |
| **DM Mono** 400, 500 | petunjuk, warna, teks mikro |

Semua dari Google Fonts, subset latin, `font-display: swap`. Forum tidak condensed, jadi hapus `scaleX(0.855)` dan mulai dari 150u. Ukur lebar headline di 1440 × 900, lalu kecilkan bila link di kanannya terpotong. Forum hanya punya satu ketebalan, jadi jangan pakai bold.

## 5. Dua belas buket rajut

Template memakai 9 gambar. Di sini dipakai 12 supaya pas dibagi ke 36 bingkai dinding luar.

| No | Nama | Isi |
|---|---|---|
| 01 | Bulan Pertama | Lili biru dan putih |
| 02 | Surat Pagi | Lili putih, tulip |
| 03 | Langkah Pelan | Lavender, lili, mawar |
| 04 | Musim Kembali | Bunga musim semi pastel |
| 05 | Matahari Kecil | Bunga matahari, mawar |
| 06 | Janji Lama | Mawar merah, lili putih |
| 07 | Kabut Tipis | Mawar putih dan biru |
| 08 | Teh Sore | Tulip dan lili kuning |
| 09 | Rumah Nenek | Kucing, tulip, daisy |
| 10 | Jalan Pulang | Bunga kecil warna-warni |
| 11 | Senja Terakhir | Lili jingga, matahari |
| 12 | Hari Cerah | Teman kecil, tulip, daisy |

Nama dan isi mengikuti fotonya. Data tiap buket di `data.js`: `name, flowers, latin, tone, contents, colors, alt, description`, dan `credit` bila lisensinya mewajibkan. Jenis benang tidak dicantumkan karena tidak bisa dipastikan dari foto.

**Aturan foto**
- Buket utuh, posisi tegak, tanpa logo atau watermark. Idealnya minimal 900 × 1200 px.
- Catat pembuat, link, dan lisensi setiap foto di `CREDITS.md`.
- Untuk mengganti foto: simpan di `foto-bouqet/`, ubah nama file dan titik potongnya di `scripts/prepare-images.mjs`, jalankan `npm run images`, lalu sesuaikan teks di `data.js`. Hasilnya WebP 3:4 di bawah 200 KB.

## 6. Perubahan pada ruang 3D

Radius ring, model kamera, jumlah bingkai (36 luar, 24 dalam), dan `PY = 1.95` tetap seperti template.

| Bagian | Template | Museum Bunga |
|---|---|---|
| Tinggi dinding | 6.2 | **4.0**, supaya langit terlihat |
| Plafon | bidang gelap | **dihapus**, diganti langit |
| Dinding | abu arang | b8 dari bawah sampai 40% tinggi, lalu gradasi ke b7 di atas |
| Latar dan kabut | `#26232C` | b8, jarak 10 sampai 46 |
| Lantai | abu | b8 → b7, jalur di tengah lebih terang |
| Cahaya bingkai | oranye lilin | b2, seperti sinar bulan, alpha puncak sekitar 0.6 |
| Bingkai | emas `#B8893E`, kotak polos | lis museum bersudut miter b2 sampai b7, jalur motif rajut, mat putih b1. Halaman buket dan daftar memakai bingkai senada (`.frame` di CSS) |
| Gambar | potongan dari satu sheet | 12 file terpisah, `PH = PW × 4/3` |
| Isi label | seniman, judul, tahun | nama buket, isi (italic), `NO. 01 · RAJUTAN` |
| Fokus di ponsel tegak | jarak 5.2, y `PY − 1.05` | jarak **3.4**, y `PY − 0.35`, judul disembunyikan supaya buket lebih besar |

**Urutan foto**
- Dinding luar: `s mod 12`.
- Dinding dalam: `(floor(1.5k + 0.75) + 6) mod 12`. Rumus ini membuat foto yang sama tidak pernah berhadapan.

**Langit dan bulan**
- Kubah bola radius 60, sisi dalam, tanpa kabut. Gradasi b8 di atas, b6 lalu b5 di horizon.
- Sekitar 400 bintang kecil b1 dengan opacity bervariasi.
- Bulan b1 dengan halo b2, elevasi 14°, sekitar 17° di kiri arah jalan. Langit berputar mengikuti `th` kamera (bukan `yaw`), jadi bulan selalu terlihat saat berjalan dan bergeser wajar saat menoleh ke bingkai.

**Bunga di kaki dinding**
- `InstancedMesh` dari dua bidang bersilang. Tekstur bunga lima kelopak dengan guratan tusuk rajut digambar sendiri di canvas, dengan tiga variasi warna b3, b4, b5.
- Posisi di radius 12.25 sampai 12.75 dan 17.2 sampai 17.9. Tinggi maksimal **0.35** supaya tidak menutupi label.
- Jumlah sekitar 1.800 di desktop dan 700 di layar kecil. Goyangan halus lewat vertex shader.

**Kelopak melayang**
- Sekitar 120 di desktop dan 50 di layar kecil, warna b2 dan b3, jatuh pelan di sekitar kamera dan muncul lagi dari atas.
- Aturan template "nothing moves on its own" tidak berlaku untuk kelopak dan bunga. Dinding serta bingkai tetap diam.

## 7. Perubahan pada UI

Seluruh teks berbahasa Indonesia.

| Bagian | Isi |
|---|---|
| Navigasi | logo dengan tautan **Ruang Arsip** di bawahnya, **Galeri**, **Koleksi**. Hapus pencarian, USD, Auctions, akun, dan hati karena tidak punya fungsi |
| Kicker | KAMU SEDANG BERJALAN DI |
| Headline | MUSEUM BUNGA |
| Link | LIHAT KOLEKSI → |
| Petunjuk | Scroll atau geser untuk berjalan / Klik buket untuk mendekat |
| Petunjuk saat fokus | Klik buket untuk membuka / Esc untuk mundur (layar sentuh: Geser untuk mundur) |
| Pill | BUKA BUKET |
| Toggle | GALERI / KOLEKSI |

**Halaman buket**
- Nama, isi, cerita, warna, dan tombol **Kembali ke galeri**.
- Accordion: Isi Buket, Cara Merawat, Tentang Proyek Ini.
- Baris "Koleksi lainnya": empat buket berikutnya.
- Kredit fotografer di bawah foto bila ada.
- Tidak ada harga, pilihan, kartu ucapan, atau keranjang.

## 8. Fase pengerjaan

### Fase 0: Persiapan
Struktur folder, import map, token warna, font, `data.js`, skrip gambar.
**Selesai bila:** halaman terbuka di server lokal tanpa error konsol, dan 12 foto terbentuk.

### Fase 1: Lorong dan kamera
Dinding, lantai, 60 bingkai, label, scroll, drag, panah, keyboard.
**Selesai bila:** bisa berjalan satu putaran penuh tanpa celah, scroll ke bawah berarti maju, dan foto yang sama tidak berhadapan.

### Fase 2: Suasana
Langit, bintang, bulan, cahaya bingkai, bunga, kelopak.
**Selesai bila:** bulan terlihat di tampilan awal, bunga tidak menutupi label, dan gerakan tetap mulus. Ambil screenshot 1440 × 900 untuk disetujui.

### Fase 3: UI galeri dan fokus
Navigasi, headline, petunjuk, toggle, pill, glide ke bingkai, animasi pembuka.
**Selesai bila:** klik bingkai mana pun memusatkan buket dalam 0.95 detik, dan Esc mengembalikan kamera tanpa lompatan.

### Fase 4: Halaman buket dan daftar
Transisi foto terbang, accordion, daftar 12 buket.
**Selesai bila:** foto mendarat tepat di posisinya, perubahan malam ke pagi terasa halus, dan tombol kembali berakhir di depan buket terakhir.

### Fase 5: Keranjang
Dihapus, karena situs ini galeri murni.

### Fase 6: Foto asli, responsif, dan aksesibilitas
Pasang foto, atur titik potong, uji 360, 768, 1440, dan 1920 px, serta ponsel landscape.
**Selesai bila:** tidak ada yang terpotong atau bertumpuk, semua fungsi bisa dipakai dengan keyboard, fokus terlihat, foto punya `alt`, dan `prefers-reduced-motion` mematikan kelopak, goyangan bunga, dan glide.

### Fase 7: Publikasi
Lengkapi sumber foto di `CREDITS.md`, kompres aset, favicon, meta description, gambar preview, lalu GitHub Pages.
**Selesai bila:** situs terbuka di ponsel lewat link publik. Pakai path relatif, karena GitHub Pages menaruh situs di subfolder.

## 9. Hal yang rawan salah

- Set `colorSpace = SRGBColorSpace` pada tekstur foto. Tanpa itu warnanya pucat.
- Gambar label setelah `document.fonts.ready`. Kalau tidak, font cadangan yang tercetak di dinding.
- Buat 12 tekstur foto dan 12 tekstur label saja, lalu pakai ulang di 60 bingkai.
- Batasi pixel ratio ke 2. Hentikan render saat halaman buket atau daftar menutupi galeri, dan saat tab tidak aktif.
- Bila WebGL tidak tersedia, langsung tampilkan daftar.
- Template memakai `--add-hover` tanpa mendefinisikannya. Di sini hover tombol utama memakai b6.

## 10. Prompt untuk Claude Code

**Prompt untuk revisi tampilan** (lampirkan screenshot)
```
Di screenshot ini, [bagian] terlihat [masalahnya]. Yang saya mau [hasilnya].
Perbaiki bagian itu saja, dan perbarui PLAN.md kalau nilainya berubah.
```
