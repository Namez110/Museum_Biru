import { BOUQUETS } from './data.js';
import { createUI } from './ui.js';

const SMALL = matchMedia('(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => REDUCED.matches;
const $ = (sel) => document.querySelector(sel);

// index.html#buket/NN langsung membuka halaman buket. Dibaca sebelum createUI, yang membersihkan hash.
const linked = BOUQUETS.find((b) => location.hash === `#buket/${b.no}`);

let enterGallery = () => {};
const ui = createUI({ reduced, onGallery: (id) => enterGallery(id) });

const HINTS = {
  walk: ['Scroll atau geser untuk berjalan', 'Klik buket untuk mendekat'],
  focus: ['Klik buket untuk membuka', matchMedia('(hover: none)').matches ? 'Geser untuk mundur' : 'Esc untuk mundur'],
};
const setHint = (key) => {
  document.body.classList.toggle('focused', key === 'focus');
  HINTS[key].forEach((text, i) => { $(`#hint${i + 1}`).textContent = text; });
};
setHint('walk');
if (linked) ui.openBouquet(linked.id, null, true);

function revealText() {
  document.body.classList.remove('loading');
  if (reduced() || linked) return;
  const timing = (i) => ({ delay: 250 + i * 60, duration: 1000, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
  const lines = [...document.querySelectorAll('.line > span')];
  lines.forEach((el, i) => el.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], timing(i)));
  document.querySelectorAll('.nav button, .nav a').forEach((el, i) =>
    el.animate([{ opacity: 0 }, { opacity: 1 }], timing(lines.length + i)));
}

// Label dinding digambar di canvas, jadi font harus dimuat eksplisit. Batas 4 detik bila jaringan lambat.
const fontsReady = Promise.race([
  Promise.all(['500 58px Newsreader', 'italic 400 50px Newsreader', '400 30px "DM Mono"', '400 150px Forum']
    .map((f) => document.fonts.load(f))).catch(() => {}),
  new Promise((done) => setTimeout(done, 4000)),
]);

async function startGallery() {
  const THREE = await import('three');
  const gallery = $('#gallery');
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  const [{ createRoom, C }, { createNature }, { createWalker }] = await Promise.all([
    import('./room.js'), import('./nature.js'), import('./camera.js'),
  ]);
  await fontsReady;
  const room = await createRoom(renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.b8);
  scene.fog = new THREE.Fog(C.b8, 10, 46);
  const nature = createNature(SMALL.matches);
  scene.add(room.group, nature.group);
  const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 100);
  const walker = createWalker(camera, { reduced });
  gallery.prepend(renderer.domElement);

  const pill = $('.pill');
  const status = $('#status');
  const raycaster = new THREE.Raycaster();
  const targets = [...room.prints, ...room.solids];
  const printOf = (frame) => room.prints.find((p) => p.userData === frame);

  const hitAt = (x, y) => {
    const rect = gallery.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2), camera);
    const frame = raycaster.intersectObjects(targets, false)[0]?.object.userData;
    return frame?.angle === undefined ? null : frame;
  };

  const screenRect = (frame) => {
    const { w, h } = room.printSize;
    const mesh = printOf(frame);
    const rect = gallery.getBoundingClientRect();
    const xs = [];
    const ys = [];
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const v = mesh.localToWorld(new THREE.Vector3((sx * w) / 2, (sy * h) / 2, 0)).project(camera);
      xs.push(rect.left + ((v.x + 1) / 2) * rect.width);
      ys.push(rect.top + ((1 - v.y) / 2) * rect.height);
    }
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
  };

  const showPill = (x, y) => {
    pill.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    pill.classList.add('show');
  };
  const hidePill = () => pill.classList.remove('show');
  let mouse = null; // posisi mouse terakhir; null saat memakai sentuhan atau keyboard

  const hover = () => {
    const frame = mouse && hitAt(mouse.x, mouse.y);
    gallery.classList.toggle('over', Boolean(frame));
    if (!walker.focused || walker.gliding) return hidePill();
    if (mouse) return frame === walker.focused ? showPill(mouse.x, mouse.y) : hidePill();
    const r = screenRect(walker.focused);
    showPill(r.left + r.width / 2, r.top + r.height * 0.55);
  };

  const focusFrame = (frame) => {
    hidePill();
    setHint('focus');
    const b = BOUQUETS[frame.id];
    status.textContent = `${b.name}. ${b.flowers}.`;
    walker.focus(frame, hover);
  };
  const stepBack = () => {
    hidePill();
    setHint('walk');
    walker.stepBack();
  };
  const open = () => {
    hidePill();
    ui.openBouquet(walker.focused.id, screenRect(walker.focused));
  };
  const activate = (frame) => {
    if (!frame) return walker.focused && stepBack();
    if (frame !== walker.focused) return focusFrame(frame);
    if (!walker.gliding) open();
  };
  const walk = (dir) => (walker.focused ? stepBack() : walker.snap(dir));

  enterGallery = (id) => {
    mouse = null;
    if (id === null) return;
    const distance = (p) => Math.abs(Math.atan2(Math.sin(p.userData.angle - walker.th), Math.cos(p.userData.angle - walker.th)));
    const copies = room.prints.filter((p) => !p.userData.inner && p.userData.id === id);
    focusFrame(copies.sort((a, b) => distance(a) - distance(b))[0].userData);
  };

  // Scroll
  gallery.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (walker.focused) return stepBack();
    walker.walkBy(-(e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY) * 0.0016);
  }, { passive: false });

  // Geser dan klik
  let drag = null;
  gallery.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, from: walker.target, moved: false };
    gallery.setPointerCapture(e.pointerId);
  });
  gallery.addEventListener('pointermove', (e) => {
    if (!e.isPrimary) return;
    mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null;
    if (!drag) return hover();
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      gallery.classList.add('dragging');
      if (walker.focused) {
        stepBack();
        drag.from = walker.target;
      }
    }
    if (drag.moved) walker.target = drag.from + (Math.abs(dx) > Math.abs(dy) ? dx : dy) * (SMALL.matches ? 0.0042 : 0.0022);
  });
  const endDrag = (e) => {
    if (!drag || !e.isPrimary) return;
    const clicked = !drag.moved && e.type === 'pointerup';
    drag = null;
    gallery.classList.remove('dragging');
    if (clicked) activate(hitAt(e.clientX, e.clientY));
  };
  gallery.addEventListener('pointerup', endDrag);
  gallery.addEventListener('pointercancel', endDrag);
  gallery.addEventListener('pointerleave', () => { if (mouse) { mouse = { x: -1, y: -1 }; hover(); } });

  for (const btn of document.querySelectorAll('[data-walk]')) {
    btn.addEventListener('click', () => walk(Number(btn.dataset.walk)));
  }

  addEventListener('keydown', (e) => {
    if (ui.view !== 'gallery' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') walk(1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') walk(-1);
    else if (e.key === 'Escape' && walker.focused) stepBack();
    else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && (e.target === gallery || e.target === document.body)) {
      mouse = null;
      activate(walker.focused ?? room.prints[walker.aheadSlot()].userData);
    } else return;
    e.preventDefault();
  });

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = gallery;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    walker.resize(w, h, SMALL.matches && h > w);
    camera.updateMatrixWorld();
    hover();
  };
  addEventListener('resize', resize);
  resize();

  // Render berhenti saat halaman lain menutupi galeri; requestAnimationFrame sudah berhenti di tab tidak aktif.
  let last = performance.now();
  if (!linked) walker.intro();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (ui.view !== 'gallery') return;
    walker.update(dt);
    nature.update(dt, camera, walker.th, reduced());
    renderer.render(scene, camera);
  };
  requestAnimationFrame(frame);

  const veil = $('#veil');
  if (reduced() || linked) veil.remove();
  else veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' }).finished.then(() => veil.remove());
}

addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.view !== 'gallery') {
    e.stopImmediatePropagation();
    ui.openGallery();
  }
});

fontsReady.then(revealText);
startGallery().catch((err) => {
  // Tanpa WebGL (atau three.js gagal dimuat), semua buket tetap bisa dilihat lewat daftar.
  console.warn('Galeri 3D tidak tersedia, menampilkan daftar.', err);
  ui.withoutGallery();
});
