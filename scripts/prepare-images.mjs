// Memotong foto di foto-bouqet/ ke rasio 3:4 dan menyimpannya sebagai assets/bouquets/NN.webp.
// Urutan baris = nomor buket. left, top, width = titik potong dalam piksel foto asli (tinggi = width × 4/3).
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const PHOTOS = [
  { file: 'download (5).jpg', left: 0, top: 75, width: 675 },
  { file: 'download (1).jpg', left: 0, top: 0, width: 735 },
  { file: 'Blush Lily Dream Handmade Bouquet 🌸🤍.jpg', left: 23, top: 0, width: 689 },
  { file: 'Bó hoa len tone hồng pastel.jpg', left: 8, top: 84, width: 720 },
  { file: 'download (2).jpg', left: 0, top: 0, width: 735 },
  { file: 'tangkai pipa bersilang berkelimpahan bunga💐.jpg', left: 22, top: 0, width: 690 },
  { file: 'imm obsesseddd.jpg', left: 21, top: 0, width: 714 },
  { file: 'download (6).jpg', left: 8, top: 0, width: 721 },
  { file: 'download (3).jpg', left: 0, top: 0, width: 736 },
  { file: 'commons-crocheted-flowers-irene-b.jpg', left: 207, top: 0, width: 1536 },
  { file: 'commons-crochet-bouquet.jpg', left: 0, top: 340, width: 899 },
  { file: 'download (4).jpg', left: 0, top: 110, width: 564 },
];

const path = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
await mkdir(path('assets/bouquets/thumb'), { recursive: true });

for (const [i, { file, left, top, width }] of PHOTOS.entries()) {
  const name = `${String(i + 1).padStart(2, '0')}.webp`;
  const out = `assets/bouquets/${name}`;
  const info = await sharp(path(`foto-bouqet/${file}`))
    .rotate()
    .extract({ left, top, width, height: Math.floor((width * 4) / 3) })
    .resize({ width: 900, height: 1200, fit: 'cover', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(path(out));
  // Versi kecil untuk sisi bingkai di Ruang Arsip.
  await sharp(path(out)).resize({ width: 200 }).webp({ quality: 80 }).toFile(path(`assets/bouquets/thumb/${name}`));
  console.log(out, `${info.width}×${info.height}`, `${Math.round(info.size / 1024)} KB`, '←', file);
}
