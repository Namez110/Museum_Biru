import * as THREE from 'three';
import { BOUQUETS, STEP, OUTER_COUNT, INNER_COUNT, outerBouquet, innerBouquet } from './data.js';
import { R, RIN, PY } from './camera.js';

export const C = {
  b1: '#F5FAFE', b2: '#E1E9F6', b3: '#B9CDE6', b4: '#83AED9',
  b5: '#598DC6', b6: '#326AA5', b7: '#2A558A', b8: '#1C416E',
};

const H = 4;
const PW = 1.36;
const PH = (PW * 4) / 3;
const TAU = Math.PI * 2;

export function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function fillStops(ctx, gradient, stops, w, h) {
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

function wall(radius, segments, side, stops) {
  const map = canvasTexture(4, 256, (ctx) => fillStops(ctx, ctx.createLinearGradient(0, 0, 0, 256), stops, 4, 256));
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, H, segments, 1, true),
    new THREE.MeshBasicMaterial({ map, side }),
  );
  mesh.position.y = H / 2;
  return mesh;
}

const WALL_STOPS = [[0, C.b7], [0.6, C.b8], [1, C.b8]];

function floor() {
  const map = canvasTexture(1024, 1024, (ctx) =>
    fillStops(
      ctx,
      ctx.createRadialGradient(512, 512, (512 * RIN) / R, 512, 512, 512),
      [[0, C.b8], [0.2, C.b8], [0.5, C.b7], [0.8, C.b8], [1, C.b8]],
      1024, 1024,
    ));
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(R, 160), new THREE.MeshBasicMaterial({ map }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function glowTexture() {
  return canvasTexture(256, 512, (ctx) => {
    ctx.save();
    ctx.translate(128, 186);
    ctx.scale(1, 1.3);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 128);
    for (const [at, a] of [[0, 0.6], [0.32, 0.37], [0.66, 0.12], [1, 0]]) g.addColorStop(at, `rgba(225,233,246,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(-128, -186, 256, 512);
    ctx.restore();
    ctx.globalCompositeOperation = 'destination-in';
    fillStops(
      ctx,
      ctx.createLinearGradient(0, 0, 0, 512),
      [[0, 'rgba(0,0,0,1)'], [0.4, 'rgba(0,0,0,1)'], [0.7, 'rgba(0,0,0,.16)'], [0.9, 'rgba(0,0,0,0)']],
      256, 512,
    );
  });
}

// Bidang cahaya dan bayangan ditekuk mengikuti lengkung dinding supaya menempel rata.
function curvedPlane(w, h, rr, sign) {
  const geo = new THREE.PlaneGeometry(w, h, 32, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, sign * (rr - Math.sqrt(rr * rr - pos.getX(i) ** 2)));
  return geo;
}

// Profil bingkai dari tepi foto ke luar: [jarak dari foto, tinggi dari dinding].
const PROFILE = [
  [0, 0.05], [0.07, 0.05],                                // mat putih
  [0.075, 0.085], [0.09, 0.085], [0.1, 0.065],            // bibir dalam
  [0.145, 0.085],                                         // jalur motif rajut
  [0.155, 0.115], [0.175, 0.125], [0.195, 0.11], [0.2, -0.08], // punggung dan sisi luar
];
const BRAID = 4; // indeks ruas profil yang memakai motif rajut

/** Bingkai bersudut miter. Material tidak terkena cahaya, jadi terang-gelapnya dihitung per sisi di sini. */
function frameGeometry() {
  const light = new THREE.Vector3(-0.35, 0.75, 0.55).normalize();
  const ramp = [C.b7, C.b6, C.b5, C.b4, C.b3, C.b2].map((c) => new THREE.Color(c));
  const tone = (t) => {
    const x = THREE.MathUtils.clamp(t, 0, 1) * (ramp.length - 1);
    const i = Math.min(Math.floor(x), ramp.length - 2);
    return ramp[i].clone().lerp(ramp[i + 1], x - i);
  };
  const mat = new THREE.Color(C.b1);
  const position = [];
  const color = [];
  const uv = [];
  const sides = [[0, PW, PH], [1, PH, PW], [2, PW, PH], [3, PH, PW]]; // atas, kiri, bawah, kanan
  for (const [turn, length, across] of sides) {
    const angle = (turn * Math.PI) / 2;
    const rotate = (x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 0, 1), angle);
    for (let i = 0; i < PROFILE.length - 1; i++) {
      const [d0, z0] = PROFILE[i];
      const [d1, z1] = PROFILE[i + 1];
      const shade = i === 0 ? mat : tone(rotate(0, z0 - z1, d1 - d0).normalize().dot(light) * 0.75 + 0.3);
      const corner = (side, d, z) => rotate(side * (length / 2 + d), across / 2 + d, z);
      const repeat = Math.round(length / 0.06);
      // Ruas lain menunjuk ke pojok tekstur yang putih polos.
      const uvs = i === BRAID ? [[0, 0], [repeat, 0], [repeat, 1], [0, 1]] : [[0, 1], [0, 1], [0, 1], [0, 1]];
      const quad = [corner(-1, d0, z0), corner(1, d0, z0), corner(1, d1, z1), corner(-1, d1, z1)];
      for (const n of [0, 1, 2, 0, 2, 3]) {
        position.push(quad[n].x, quad[n].y, quad[n].z);
        color.push(shade.r, shade.g, shade.b);
        uv.push(...uvs[n]);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

function braidTexture() {
  const tex = canvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = C.b4;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(14, 14);
    ctx.lineTo(48, 33);
    ctx.lineTo(14, 52);
    ctx.stroke();
  });
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function labelTexture(b) {
  return canvasTexture(640, 260, (ctx) => {
    ctx.fillStyle = C.b1;
    ctx.font = '500 58px Newsreader, Georgia, serif';
    ctx.fillText(b.name, 30, 82, 590);
    ctx.fillStyle = C.b3;
    ctx.font = 'italic 400 50px Newsreader, Georgia, serif';
    ctx.fillText(b.flowers, 30, 150, 590);
    ctx.font = '400 30px "DM Mono", monospace';
    ctx.fillText(`NO. ${b.no} · RAJUTAN`, 30, 215, 590);
  });
}

/** Memuat 12 foto, lalu membangun ruang. Tekstur dan geometri dipakai ulang di 60 bingkai. */
export async function createRoom(maxAnisotropy) {
  const loader = new THREE.TextureLoader();
  const photos = await Promise.all(BOUQUETS.map((b) => loader.loadAsync(b.image)));

  const group = new THREE.Group();
  const outerWall = wall(R, 160, THREE.BackSide, WALL_STOPS);
  const innerWall = wall(RIN, 120, THREE.FrontSide, WALL_STOPS);
  group.add(outerWall, innerWall, floor());

  const overlay = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const glowMat = overlay(glowTexture());
  const shadowMat = overlay(canvasTexture(256, 256, (ctx) =>
    fillStops(ctx, ctx.createRadialGradient(128, 128, 0, 128, 128, 128),
      [[0, 'rgba(0,0,0,.5)'], [0.6, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']], 256, 256)));
  const braid = braidTexture();
  braid.anisotropy = maxAnisotropy;
  const frameMat = new THREE.MeshBasicMaterial({ map: braid, vertexColors: true });
  const photoMats = photos.map((map) => {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = maxAnisotropy;
    return new THREE.MeshBasicMaterial({ map });
  });
  const labelMats = BOUQUETS.map((b) => {
    const map = labelTexture(b);
    map.anisotropy = maxAnisotropy;
    return overlay(map);
  });

  const curved = (w, h) => ({ outer: curvedPlane(w, h, R - 0.02, 1), inner: curvedPlane(w, h, RIN + 0.02, -1) });
  const glowGeo = curved(1.75 * PW, 1.6 * PH);
  const shadowGeo = curved(1.65 * PW, 1.5 * PH);
  const frameGeo = frameGeometry();
  const photoGeo = new THREE.PlaneGeometry(PW, PH);
  const labelGeo = new THREE.PlaneGeometry(0.92, (0.92 * 260) / 640);

  const prints = [];
  const addFrame = (angle, inner, id) => {
    const g = new THREE.Group();
    const wallSide = inner ? 'inner' : 'outer';
    const r = inner ? RIN + 0.02 : R - 0.02;
    const x = r * Math.cos(angle);
    const z = r * Math.sin(angle);
    g.position.set(x, 0, z);
    g.lookAt(inner ? 2 * x : 0, 0, inner ? 2 * z : 0);
    const part = (geo, mat, px, py, pz, order = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(px, py, pz);
      m.renderOrder = order;
      g.add(m);
      return m;
    };
    part(glowGeo[wallSide], glowMat, 0, PY + 0.276 * PH, 0.005, 1);
    part(shadowGeo[wallSide], shadowMat, 0.05, PY - 0.1, 0.01, 2);
    part(frameGeo, frameMat, 0, PY, 0);
    const print = part(photoGeo, photoMats[id], 0, PY, 0.05);
    print.userData = { angle, inner, id };
    prints.push(print);
    part(labelGeo, labelMats[id], -PW / 2 + 0.46, PY - PH / 2 - 0.46, 0.02, 3);
    group.add(g);
  };
  for (let s = 0; s < OUTER_COUNT; s++) addFrame(s * STEP, false, outerBouquet(s));
  for (let k = 0; k < INNER_COUNT; k++) addFrame(((k + 0.5) * TAU) / INNER_COUNT, true, innerBouquet(k));

  return { group, prints, solids: [outerWall, innerWall], printSize: { w: PW, h: PH } };
}
