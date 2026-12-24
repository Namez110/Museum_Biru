// Cek cepat data dan aset: npm run check
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { BOUQUETS, TONES, ARCHIVE_ORDER, OUTER_COUNT, INNER_COUNT, outerBouquet, innerBouquet } from '../js/data.js';

assert.equal(BOUQUETS.length, 12);
for (const b of BOUQUETS) {
  for (const key of ['name', 'flowers', 'latin', 'colors', 'alt', 'description']) assert.ok(b[key], `${b.no}: ${key} kosong`);
  assert.ok(b.contents.length, `${b.no}: contents kosong`);
  const file = fileURLToPath(new URL(`../${b.image}`, import.meta.url));
  assert.ok(statSync(file).size < 200 * 1024, `${b.image} lebih dari 200 KB`);
  const { width, height } = await sharp(file).metadata();
  assert.ok(Math.abs(width / height - 0.75) < 0.005, `${b.image} bukan 3:4`);
  assert.ok(statSync(fileURLToPath(new URL(`../${b.thumb}`, import.meta.url))).size, `${b.thumb} tidak ada`);
}

// Rak arsip: tiap buket sekali, dan tiap warna membentuk satu kelompok utuh.
assert.deepEqual([...ARCHIVE_ORDER].sort((a, b) => a - b), BOUQUETS.map((b) => b.id));
const groups = ARCHIVE_ORDER.map((id) => BOUQUETS[id].tone).filter((t, i, all) => t !== all[i - 1]);
assert.deepEqual(groups, Object.keys(TONES), 'urutan tone di rak tidak sesuai tab');

for (let k = 0; k < INNER_COUNT; k++) {
  const across = ((k + 0.5) / INNER_COUNT) * OUTER_COUNT;
  for (const s of [Math.floor(across), Math.ceil(across) % OUTER_COUNT]) {
    assert.notEqual(innerBouquet(k), outerBouquet(s), `foto sama berhadapan di k=${k}, s=${s}`);
  }
}
console.log('Semua cek lolos.');
