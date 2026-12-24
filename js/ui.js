import { BOUQUETS, SITE_NAME } from './data.js';

const $ = (sel) => document.querySelector(sel);

/** Kotak foto di layar, tanpa mat putih (border) di sekelilingnya. */
const photoRect = (img) => {
  const r = img.getBoundingClientRect();
  return { left: r.left + img.clientLeft, top: r.top + img.clientTop, width: img.clientWidth, height: img.clientHeight };
};

/** Halaman buket, daftar, dan navigasi. Tidak bergantung pada WebGL. */
export function createUI({ reduced, onGallery }) {
  const page = $('#page');
  const list = $('#list');
  const pageImage = $('#page-image');
  let view = 'gallery';
  let lastId = null;
  let detailsTimer;
  let flyer = null;

  document.title = SITE_NAME;
  for (const el of document.querySelectorAll('[data-site-name]')) {
    SITE_NAME.split(' ').forEach((word, i) => {
      const b = document.createElement(el.closest('h1') ? 'b' : 'span');
      b.style.fontWeight = 'inherit';
      b.textContent = word;
      el.append(i ? ' ' : '', b);
    });
  }

  const card = (b) => {
    const el = document.createElement('button');
    el.className = 'card';
    const img = Object.assign(document.createElement('img'), { src: b.image, alt: b.alt, loading: 'lazy', width: 900, height: 1200 });
    const name = Object.assign(document.createElement('b'), { textContent: b.name });
    const flowers = Object.assign(document.createElement('i'), { textContent: b.flowers });
    const frame = Object.assign(document.createElement('span'), { className: 'frame' });
    frame.append(img);
    el.append(frame, name, flowers);
    el.addEventListener('click', () => openBouquet(b.id, photoRect(img)));
    return el;
  };
  list.querySelector('.cards').append(...BOUQUETS.map(card));

  function setView(next) {
    view = next;
    page.classList.toggle('open', view === 'page');
    list.classList.toggle('open', view === 'list');
    document.body.classList.toggle('day', view !== 'gallery');
    document.body.classList.toggle('view-page', view === 'page');
    for (const el of document.querySelectorAll('.toggle button, .nav nav button')) {
      const on = el.dataset.go === view;
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', on);
    }
    clearTimeout(detailsTimer);
    flyer?.remove();
    flyer = null;
    pageImage.style.visibility = '';
    if (view !== 'page') history.replaceState(null, '', location.pathname + location.search);
  }

  function fly(src, from) {
    const to = photoRect(pageImage);
    const el = Object.assign(document.createElement('img'), { src, alt: '', className: 'flyer' });
    Object.assign(el.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` });
    document.body.append(el);
    flyer = el;
    pageImage.style.visibility = 'hidden';
    const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
    el.animate([{ transform: start }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.25,.75,.25,1)' })
      .finished.then(() => {
        el.remove();
        if (flyer !== el) return; // sudah digantikan navigasi lain
        flyer = null;
        pageImage.style.visibility = '';
      }, () => {});
  }

  function openBouquet(id, fromRect, instant = reduced()) {
    const b = BOUQUETS[id];
    lastId = id;
    setView('page');
    history.replaceState(null, '', `#buket/${b.no}`);
    page.scrollTop = 0;

    pageImage.src = b.image;
    pageImage.alt = b.alt;
    $('#page-no').textContent = `NO. ${b.no} / ${BOUQUETS.length}`;
    $('#page-title').textContent = b.name;
    $('#page-flowers').textContent = b.flowers;
    $('#page-description').textContent = b.description;
    $('#page-colors').textContent = b.colors;
    $('#page-contents').replaceChildren(...b.contents.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
    const credit = $('#page-credit');
    credit.textContent = '';
    if (b.credit) {
      const a = Object.assign(document.createElement('a'), { href: b.credit.url, target: '_blank', rel: 'noopener', textContent: `${b.credit.by}, ${b.credit.license}` });
      credit.append('Foto: ', a, ' (dipotong)');
    }
    const next = [1, 2, 3, 4].map((n) => BOUQUETS[(id + n) % BOUQUETS.length]);
    page.querySelector('.band .cards').replaceChildren(...next.map(card));

    if (!instant) {
      page.classList.add('pending');
      detailsTimer = setTimeout(() => page.classList.remove('pending'), 1000);
      if (fromRect) fly(b.image, fromRect);
    } else {
      page.classList.remove('pending');
    }
    $('#page-title').focus({ preventScroll: true });
  }

  function openList() {
    if (view === 'list') return;
    setView('list');
    $('#list-title').focus({ preventScroll: true });
  }

  function openGallery() {
    if (document.body.classList.contains('no3d')) return openList();
    if (view === 'gallery') return;
    setView('gallery');
    $('#gallery').focus({ preventScroll: true });
    onGallery(lastId);
    lastId = null;
  }

  for (const el of document.querySelectorAll('[data-go]')) {
    el.addEventListener('click', () => (el.dataset.go === 'list' ? openList() : openGallery()));
  }
  for (const btn of page.querySelectorAll('.accordion button')) {
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open);
      document.getElementById(btn.getAttribute('aria-controls')).classList.toggle('open', open);
    });
  }
  setView('gallery');

  return {
    get view() { return view; },
    openBouquet,
    openList,
    openGallery,
    withoutGallery() {
      document.body.classList.add('no3d');
      page.querySelector('.primary').textContent = 'Kembali ke koleksi';
      if (view === 'gallery') openList();
    },
  };
}
