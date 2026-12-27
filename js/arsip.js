import { SITE_NAME, BOUQUETS, TONES, ARCHIVE_ORDER } from './data.js';

const $ = (sel) => document.querySelector(sel);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const N = ARCHIVE_ORDER.length;
const COPIES = 5;
const COUNT = N * COPIES;
const TILT = -3;
const SLIDE = 'cubic-bezier(.2,.8,.2,1)';
const SHEET = 'cubic-bezier(.76,0,.18,1)';

const mod = (n, m) => ((n % m) + m) % m;
const smooth = (x) => x * x * (3 - 2 * x);
const follow = (k, dt) => (REDUCED.matches ? 1 : 1 - Math.exp(-k * dt));
const TABS = { semua: 'Semua', ...TONES };
const idsOf = (tone) => ARCHIVE_ORDER.filter((id) => tone === 'semua' || BOUQUETS[id].tone === tone);
const middleOf = (ids) => (ids.length - 1) >> 1; // buket yang terbuka pertama, supaya kiri dan kanannya seimbang
const subtitle = (b) => `${b.flowers} / ${b.latin}`;

document.title = `Ruang Arsip · ${SITE_NAME}`;
for (const el of document.querySelectorAll('[data-site-name]')) el.textContent = SITE_NAME;

const shelf = $('.shelf');
const stage = $('.stage');
const ring = $('.ring');
const cursor = $('.cursor');
const detail = $('.detail');
const room = $('#room');
const bookcase = $('.bookcase');
const rack = $('.rack');

/* ---------- Rak ---------- */

/** Sisi label dan muka satu bingkai, dipakai di rak dan di lemari. */
function faces(b) {
  const box = document.createElement('div');
  box.innerHTML = '<div class="sp"><img alt=""><div><b></b><i></i></div></div><div class="cv"><img alt=""></div>';
  const [sp, cv] = box.children;
  sp.firstChild.src = b.thumb;
  cv.firstChild.src = b.image;
  sp.querySelector('b').textContent = b.name;
  sp.querySelector('i').textContent = b.inv;
  for (const img of box.querySelectorAll('img')) img.draggable = false;
  return [sp, cv];
}

const tapes = Array.from({ length: COUNT }, (_, v) => {
  const [sp, cv] = faces(BOUQUETS[ARCHIVE_ORDER[v % N]]);
  const el = document.createElement('div');
  el.className = 'tape';
  el.innerHTML = '<div class="bk"></div><div class="fr"></div>';
  el.prepend(sp, cv);
  stage.append(el);
  return { v, el, sp, cv, lift: 0 };
});
const tapeOf = (node) => tapes.find((t) => t.el === node?.closest?.('.tape'));

let H, W, ws, d, gap, centerY;
function measure() {
  const rect = shelf.getBoundingClientRect();
  H = rect.height - 80; // tinggi .shelf = --H + 80px
  W = rect.width;
  centerY = rect.top + rect.height / 2;
  ws = H * 0.12;
  d = H * 0.77;
  gap = H * 0.03;
  stage.style.setProperty('--ws', `${ws}px`);
  stage.style.setProperty('--d', `${d}px`);
}

/* ---------- Keadaan ---------- */

// "Semua" adalah rak tanpa ujung (60 bingkai); satu kategori hanya berisi buketnya sendiri, masing-masing sekali.
let tone = 'semua';
let ids = ARCHIVE_ORDER;
const endless = () => tone === 'semua';
let s = 0; // posisi rak sekarang, dalam satuan bingkai
let T = 0; // tujuan
let active = null;
let drag = null;
let hovered = null; // elemen di bawah mouse; null saat memakai sentuhan
const mouse = { x: innerWidth / 2, y: innerHeight / 2, cx: innerWidth / 2, cy: innerHeight / 2 };
let tiltX = 0;
let tiltY = 0;
let isOpen = false;
let inRack = false; // false: lemari kategori, true: rak

const relative = (t) => (endless() ? mod(t.v - s + COUNT / 2, COUNT) - COUNT / 2 : t.slot - s);
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
/** Tujuan dari scroll atau drag. Kategori punya ujung, dengan sedikit kelonggaran saat ditarik. */
const aim = (x) => { T = endless() ? x : clamp(x, -0.4, ids.length - 0.6); };
const slotAt = (x) => (endless() ? mod(Math.round(x), COUNT) : clamp(Math.round(x), 0, ids.length - 1));
const bouquetAt = (x) => BOUQUETS[ids[slotAt(x) % ids.length]];
const tapeAt = (x) => tapes.find((t) => t.slot === slotAt(x));
// Langkah halus: bingkai yang terbuka mendorong tetangganya tanpa lompatan.
const push = (r) => (Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : Math.sign(r) / 2);
const place = (r) => r * (ws + gap) + (d - ws + 2.4 * gap) * push(r);

function drawShelf(dt) {
  const lifted = tapeOf(hovered);
  for (const t of tapes) {
    const r = relative(t);
    const x = place(r);
    const visible = t.slot >= 0 && Math.abs(x) <= W / 2 + 1.5 * d;
    if (visible !== t.visible) {
      t.visible = visible;
      t.el.style.visibility = visible ? '' : 'hidden';
    }
    t.lift += ((t === lifted && Math.abs(r) > 0.5 && !isOpen ? 1 : 0) - t.lift) * follow(12, dt);
    if (!visible) continue;
    const o = smooth(Math.max(0, 1 - Math.abs(r)));
    const y = -o * 0.025 * H - t.lift * 0.045 * H;
    t.el.style.transform = `translate3d(${x}px, ${y}px, ${o * 0.37 * H}px) rotateZ(${TILT * o}deg) rotateX(${tiltX * o}deg) rotateY(${(tiltY - 90) * o}deg)`;
    t.sp.style.setProperty('--shade', o * 0.55);
    t.cv.style.setProperty('--shade', (1 - o) * 0.5);
    t.cv.style.setProperty('--shadow', o * 0.6);
  }
}

/* ---------- Tab dan keterangan ---------- */

/** Isi rak dengan satu kategori. slide: bingkai baru meluncur masuk dari samping. */
function fillShelf(next, slide) {
  const order = Object.keys(TABS);
  const dir = order.indexOf(next) < order.indexOf(tone) ? -1 : 1;
  tone = next;
  ids = idsOf(tone);
  for (const t of tapes) t.slot = endless() ? t.v : t.v < N ? ids.indexOf(ARCHIVE_ORDER[t.v]) : -1;
  T = middleOf(ids) + (endless() ? N * 2 : 0);
  s = slide ? T - (dir * W) / 2 / (ws + gap) : T;
  $('.count').textContent = `${ids.length} koleksi`;
  moveIndicator();
}

const tabs = Object.entries(TABS).map(([key, label]) => {
  const el = document.createElement('button');
  el.className = 'lbl';
  el.textContent = label;
  el.addEventListener('click', () => { location.hash = key; });
  $('.row').append(el);
  return { key, el };
});

function moveIndicator() {
  for (const { key, el } of tabs) {
    const on = key === tone;
    el.classList.toggle('on', on);
    el.setAttribute('aria-pressed', on);
    if (!on) continue;
    $('.indicator').style.width = `${el.offsetWidth}px`;
    $('.indicator').style.transform = `translateX(${el.offsetLeft}px)`;
    $('.tabs').scrollTo({ left: el.offsetLeft - (W - el.offsetWidth) / 2, behavior: REDUCED.matches ? 'auto' : 'smooth' });
  }
}

function swapText(mask, text, dir) {
  const next = Object.assign(document.createElement('span'), { textContent: text });
  if (REDUCED.matches || !mask.children.length) return mask.replaceChildren(next);
  const timing = { duration: 650, easing: SLIDE, fill: 'both' };
  for (const old of mask.children) {
    if (old.leaving) continue;
    old.leaving = true;
    old.animate([{ transform: getComputedStyle(old).transform }, { transform: `translateY(${-dir * 105}%)` }], timing)
      .finished.then(() => old.remove());
  }
  mask.append(next);
  next.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'none' }], timing);
}

function setActive(b, dir) {
  active = b;
  swapText($('.title'), b.name, dir);
  swapText($('.sub'), subtitle(b), dir);
  swapText($('.inv'), b.inv, dir);
}

/* ---------- Detail ---------- */

const BLOBS = [[285, 440, 0], [646, 800, 120], [475, 160, 220], [171, 1013, 300], [759, 333, 360], [494, 1147, 420], [437, 627, 180]];
const circles = BLOBS.map(([cx, cy]) => {
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('cx', cx);
  c.setAttribute('cy', cy);
  $('#blobs').append(c);
  return c;
});
const art = $('#d-art');
let inkRun = 0;

function revealPhoto() {
  const run = ++inkRun;
  art.removeAttribute('mask');
  if (REDUCED.matches) return;
  if (matchMedia('(max-width: 767px)').matches) {
    // Filter tinta berat untuk ponsel, jadi di layar kecil cukup lingkaran yang membesar.
    $('.poster svg').animate([{ clipPath: 'circle(0% at 40% 40%)' }, { clipPath: 'circle(110% at 40% 40%)' }],
      { delay: 520, duration: 1250, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'backwards' });
    return;
  }
  for (const c of circles) c.setAttribute('r', 0);
  art.setAttribute('mask', 'url(#ink-mask)');
  const start = performance.now() + 520;
  const step = (now) => {
    if (run !== inkRun) return;
    circles.forEach((c, i) => {
      const p = Math.min(1, Math.max(0, (now - start - BLOBS[i][2]) / 1250));
      c.setAttribute('r', 1150 * (1 - (1 - p) ** 3));
    });
    // Mask dilepas setelah selesai supaya foto tajam dan scroll ringan.
    if (now - start > 1700) art.removeAttribute('mask');
    else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function fillDetail(b) {
  $('#d-sub').textContent = subtitle(b);
  $('#d-title').textContent = b.name;
  $('#d-meta').textContent = `${b.inv} / ${TONES[b.tone]}`;
  $('#d-description').textContent = b.description;
  $('#d-link').href = `index.html#buket/${b.no}`;
  $('#d-image').setAttribute('href', b.image);
  $('#d-alt').textContent = b.alt;
  $('#d-credit-line').hidden = !b.credit;
  $('#d-credit').textContent = '';
  if (b.credit) {
    const a = Object.assign(document.createElement('a'), { href: b.credit.url, target: '_blank', rel: 'noopener', textContent: `${b.credit.by}, ${b.credit.license}` });
    $('#d-credit').append('Foto oleh ', a);
  }
}

/** Bentuk lembar saat masih seukuran muka bingkai yang terbuka. */
function sheetAtFrame() {
  const r = tapeAt(T).cv.getBoundingClientRect();
  detail.style.transformOrigin = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
  return {
    clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 3px)`,
    transform: `rotate(${TILT}deg)`,
  };
}
const SHEET_FULL = { clipPath: 'inset(0px 0px 0px 0px round 0px)', transform: 'rotate(0deg)' };
let sheet = null;

function openDetail() {
  if (isOpen || sheet || !inRack) return;
  T = Math.round(T);
  s = T;
  drawShelf(0);
  isOpen = true;
  fillDetail(bouquetAt(T));
  detail.classList.add('shown');
  detail.scrollTop = 0;
  room.inert = true;
  $('.close').focus({ preventScroll: true });

  const quick = REDUCED.matches;
  sheet = detail.animate([sheetAtFrame(), SHEET_FULL], { duration: quick ? 1 : 1050, easing: SHEET, fill: 'both' });
  const opening = sheet;
  opening.finished.then(() => {
    opening.cancel();
    if (sheet === opening) sheet = null;
  }, () => {});
  [...detail.querySelectorAll('.text .mask:not([hidden]) > span')].forEach((el, i) =>
    el.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }],
      { duration: quick ? 1 : 900, delay: quick ? 0 : 620 + i * 75, easing: SLIDE, fill: 'backwards' }));
  revealPhoto();
}

function closeDetail() {
  if (!isOpen) return;
  isOpen = false;
  // Bila ditutup saat masih membuka, lanjut dari bentuk terakhir.
  const now = getComputedStyle(detail);
  const from = sheet ? { clipPath: now.clipPath, transform: now.transform } : SHEET_FULL;
  sheet?.cancel();
  sheet = detail.animate([from, sheetAtFrame()], { duration: REDUCED.matches ? 1 : 850, easing: SHEET, fill: 'both' });
  const closing = sheet;
  closing.finished.then(() => {
    detail.classList.remove('shown');
    for (const a of detail.getAnimations({ subtree: true })) a.cancel();
    inkRun++;
    sheet = null;
    room.inert = false;
    shelf.focus({ preventScroll: true });
  });
}

/* ---------- Lemari kategori ---------- */

const bays = Object.fromEntries(Object.entries(TONES).map(([key, label]) => {
  const items = idsOf(key).map((id) => BOUQUETS[id]);
  const el = Object.assign(document.createElement('a'), { className: 'bay', href: `#${key}`, draggable: false });
  el.innerHTML = '<span class="row-books" aria-hidden="true"></span><span class="board"><b></b><span class="lbl"></span></span>';
  el.firstChild.append(...items.map((b) => faces(b)[0]), faces(items[middleOf(items)])[1]);
  el.firstChild.insertAdjacentHTML('beforeend', '<svg><use href="#vase"/></svg>');
  el.querySelector('.board b').textContent = label;
  el.querySelector('.board .lbl').textContent = `${items.length} koleksi`;
  $('.case').append(el);
  return [key, el];
}));

let reveal = null;
const insetOf = (el) => {
  const r = el.getBoundingClientRect();
  return `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px)`;
};

/** Tampilan mengikuti hash (#biru, #hangat, #semua, ...), jadi tombol kembali browser ikut bekerja. */
function route(animated) {
  const key = location.hash.slice(1);
  const toRack = Object.hasOwn(TABS, key);
  if (isOpen) closeDetail();
  if (toRack && inRack) return fillShelf(key, true);
  if (toRack === inRack) return;
  inRack = toRack;
  if (toRack) {
    fillShelf(key, false);
    document.body.classList.add('in-rack');
    drawShelf(0);
  } else {
    $('.count').textContent = `${N} koleksi`;
  }
  bookcase.inert = toRack;
  rack.inert = !toRack;
  $('.back').textContent = toRack ? '← Kategori' : '← Galeri';
  $('.back').href = toRack ? '#' : 'index.html';

  const bay = bays[bouquetAt(T).tone];
  const settle = () => { if (!inRack) document.body.classList.remove('in-rack'); };
  reveal?.cancel();
  reveal = null;
  if (!animated) return settle();
  bay.scrollIntoView({ block: 'nearest' });
  (toRack ? shelf : bay).focus({ preventScroll: true });
  if (REDUCED.matches) return settle();
  const shapes = [{ clipPath: insetOf(bay) }, { clipPath: 'inset(0px 0px 0px 0px)' }];
  const run = rack.animate(toRack ? shapes : shapes.reverse(), { duration: 800, easing: SHEET, fill: 'both' });
  reveal = run;
  run.finished.then(() => {
    settle();
    run.cancel();
    reveal = null;
  }, () => {});
}
addEventListener('hashchange', () => route(true));

/* ---------- Masukan ---------- */

const step = (dir) => { T = endless() ? Math.round(T) + dir : mod(Math.round(T) + dir, ids.length); };
$('.prev').addEventListener('click', () => step(-1));
$('.next').addEventListener('click', () => step(1));
ring.addEventListener('click', openDetail);
$('.close').addEventListener('click', closeDetail);

addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isOpen) return closeDetail();
  if (!inRack || isOpen || sheet || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'ArrowLeft') step(-1);
  else if (e.key === 'ArrowRight') step(1);
  else if (e.key === 'Escape') location.hash = '';
  else if (e.key === 'Enter' && !e.repeat && (e.target === document.body || e.target === shelf)) openDetail();
  else return;
  e.preventDefault();
});

let wheelTimer;
addEventListener('wheel', (e) => {
  if (!inRack || isOpen || sheet || e.ctrlKey) return;
  const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  aim(T + ((e.deltaMode === 1 ? delta * 33 : delta) / (ws + gap)) * 0.5);
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => { T = Math.round(T); }, 160);
}, { passive: true });

let dragged = false; // drag tidak boleh terhitung sebagai klik
shelf.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  dragged = false;
  clearTimeout(wheelTimer);
  drag = { x: e.clientX, from: T };
});
shelf.addEventListener('pointermove', (e) => {
  if (!drag || !e.isPrimary) return;
  const dx = e.clientX - drag.x;
  if (!dragged && Math.abs(dx) > 5) {
    dragged = true;
    shelf.setPointerCapture(e.pointerId);
  }
  if (dragged) aim(drag.from - dx / (ws + gap));
});
const endDrag = (e) => {
  if (!drag || !e.isPrimary) return;
  drag = null;
  T = Math.round(T);
};
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);
shelf.addEventListener('click', (e) => {
  const t = tapeOf(e.target);
  if (dragged || !t) return;
  const r = relative(t);
  if (Math.abs(r) < 0.5) openDetail();
  else T = Math.round(s + r);
});

addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') { hovered = null; return; }
  if (!document.documentElement.classList.contains('custom-cursor')) {
    document.documentElement.classList.add('custom-cursor');
    mouse.cx = e.clientX;
    mouse.cy = e.clientY;
  }
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  hovered = e.target;
});

/* ---------- Putaran gerak ---------- */

function drawCursor(dt) {
  mouse.cx += (mouse.x - mouse.cx) * follow(16, dt);
  mouse.cy += (mouse.y - mouse.cy) * follow(16, dt);
  cursor.style.transform = `translate3d(${mouse.cx}px, ${mouse.cy}px, 0)`;
  const t = isOpen ? null : tapeOf(hovered);
  const front = t && Math.abs(relative(t)) < 0.5;
  cursor.classList.toggle('open', Boolean((front && hovered.closest('.cv')) || (!inRack && hovered?.closest?.('.bay'))));
  cursor.classList.toggle('spine', Boolean(t && !front));
  cursor.classList.toggle('btn', Boolean(hovered?.closest?.('button, a')));
}

function drawTilt(dt) {
  const nx = (mouse.x - W / 2) / (0.55 * d);
  const ny = (mouse.y - centerY) / (H / 2);
  const onCover = hovered && !isOpen && Math.abs(nx) < 1 && Math.abs(ny) < 1.1 && Math.abs(T - s) < 0.3;
  const toY = onCover ? nx * 9 : hovered ? ((mouse.x - W / 2) / W) * 5 : 0;
  tiltY += (toY - tiltY) * follow(7, dt);
  tiltX += ((onCover ? -ny * 6 : 0) - tiltX) * follow(7, dt);
}

function drawRing() {
  const scale = isOpen || sheet ? 0 : smooth(Math.max(0, 1 - Math.abs(T - s) * 3));
  ring.style.left = `${W / 2 - 0.5 * d - 6}px`;
  ring.style.top = `${centerY + 0.36 * H}px`;
  ring.style.transform = `scale(${scale})`;
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
  last = now;
  s += (T - s) * follow(dragged && drag ? 18 : 5.2, dt);
  if (Math.abs(T - s) < 1e-4) s = T;
  const b = bouquetAt(s);
  if (b !== active) setActive(b, Math.sign(T - s) || 1);
  if (document.body.classList.contains('in-rack')) {
    drawTilt(dt);
    drawShelf(dt);
    drawRing();
  }
  drawCursor(dt);
}

measure();
addEventListener('resize', () => { measure(); moveIndicator(); });
fillShelf('semua', false);
setActive(bouquetAt(T), 1);
rack.inert = true;
route(false);
document.fonts.ready.then(moveIndicator); // lebar tab berubah setelah font dimuat
requestAnimationFrame(frame);
