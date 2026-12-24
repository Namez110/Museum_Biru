import * as THREE from 'three';
import { R, RIN } from './camera.js';
import { C, canvasTexture, fillStops } from './room.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const rand = (a, b) => a + Math.random() * (b - a);

function dome() {
  // y kanvas = 0.5 - elevasi / 180°. Horizon di 0.5, puncak dinding luar terlihat sekitar 8°.
  const map = canvasTexture(4, 1024, (ctx) =>
    fillStops(ctx, ctx.createLinearGradient(0, 0, 0, 1024),
      [[0, C.b8], [0.385, C.b8], [0.445, C.b6], [0.475, C.b5], [1, C.b5]], 4, 1024));
  return new THREE.Mesh(
    new THREE.SphereGeometry(60, 48, 32),
    new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
}

// Arah pada langit saat th = 0: maju = -z, kiri = -x.
const skyDirection = (left, elevation) =>
  new THREE.Vector3(-Math.sin(left) * Math.cos(elevation), Math.sin(elevation), -Math.cos(left) * Math.cos(elevation));

function moon() {
  const map = canvasTexture(1024, 1024, (ctx) => {
    ctx.translate(512, 512);
    const halo = ctx.createRadialGradient(0, 0, 150, 0, 0, 512);
    for (const [at, a] of [[0, 0.55], [0.2, 0.26], [0.55, 0.08], [1, 0]]) halo.addColorStop(at, `rgba(225,233,246,${a})`);
    ctx.fillStyle = halo;
    ctx.fillRect(-512, -512, 1024, 1024);
    ctx.fillStyle = C.b1;
    ctx.beginPath();
    ctx.arc(0, 0, 170, 0, TAU);
    ctx.fill();
    ctx.clip();
    for (const [x, y, r] of [[-70, -45, 80], [-10, -85, 55], [60, 10, 70], [25, 55, 60], [-95, 45, 40], [100, -60, 30]]) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(185,205,230,.5)');
      g.addColorStop(0.5, 'rgba(185,205,230,.32)');
      g.addColorStop(1, 'rgba(185,205,230,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const size = 21; // cakram bulan sekitar 7° pada jarak 56
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, depthWrite: false }),
  );
  mesh.position.copy(skyDirection(17 * DEG, 14 * DEG)).multiplyScalar(56);
  mesh.lookAt(0, 0, 0);
  return mesh;
}

function stars() {
  const moonDir = skyDirection(17 * DEG, 14 * DEG);
  const positions = [];
  const colors = [];
  const color = new THREE.Color(C.b1);
  while (positions.length < 400 * 3) {
    const dir = skyDirection(rand(0, TAU), rand(6, 80) * DEG);
    if (dir.angleTo(moonDir) < 7 * DEG) continue;
    dir.multiplyScalar(58);
    positions.push(dir.x, dir.y, dir.z);
    colors.push(color.r, color.g, color.b, rand(0.25, 1));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  return new THREE.Points(geo, new THREE.PointsMaterial({
    size: 2.5, sizeAttenuation: false, vertexColors: true, transparent: true, fog: false, depthWrite: false,
  }));
}

// Serumpun tiga bunga lima kelopak dengan guratan tusuk rajut.
function flowerTexture(petal, stitch) {
  return canvasTexture(256, 256, (ctx) => {
    ctx.lineCap = 'round';
    for (const [x, y, r] of [[70, 100, 36], [188, 122, 32], [128, 52, 42]]) {
      ctx.strokeStyle = C.b5;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(128, 256);
      ctx.quadraticCurveTo(x, 200, x, y);
      ctx.stroke();
      ctx.fillStyle = C.b6;
      ctx.beginPath();
      ctx.ellipse((x + 128) / 2 + 14, 205, 20, 8, -0.7, 0, TAU);
      ctx.fill();

      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((i * TAU) / 5);
        ctx.fillStyle = petal;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.6, r * 0.42, r * 0.56, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = stitch;
        ctx.lineWidth = 2.5;
        for (let j = 0; j < 4; j++) {
          const sy = -r * (0.3 + j * 0.2);
          ctx.beginPath();
          ctx.moveTo(-r * 0.2, sy - r * 0.1);
          ctx.lineTo(0, sy);
          ctx.lineTo(r * 0.2, sy - r * 0.1);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.fillStyle = C.b1;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.24, 0, TAU);
      ctx.fill();
    }
  });
}

function crossedPlanes() {
  const h = 0.5;
  const quad = (ax, az) => [-h * ax, 0, -h * az, h * ax, 0, h * az, h * ax, 1, h * az, -h * ax, 1, -h * az];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...quad(1, 0), ...quad(0, 1)], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  return geo;
}

function flowers(count, time) {
  const group = new THREE.Group();
  const geo = crossedPlanes();
  const dummy = new THREE.Object3D();
  for (const [petal, stitch] of [[C.b3, C.b4], [C.b4, C.b5], [C.b5, C.b6]]) {
    const mat = new THREE.MeshBasicMaterial({ map: flowerTexture(petal, stitch), alphaTest: 0.4, side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float sway = uTime * 1.3 + instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 1.3;
        transformed.x += sin(sway) * 0.07 * position.y;
        transformed.z += cos(sway * 0.8) * 0.05 * position.y;`,
      );
    };
    const mesh = new THREE.InstancedMesh(geo, mat, Math.round(count / 3));
    for (let i = 0; i < mesh.count; i++) {
      // Dibagi menurut keliling, jadi kerapatan di kedua dinding sama.
      const r = Math.random() < 0.415 ? rand(12.25, 12.75) : rand(17.2, 17.9);
      const a = rand(0, TAU);
      const s = rand(0.18, 0.35);
      dummy.position.set(r * Math.cos(a), 0, r * Math.sin(a));
      dummy.rotation.y = rand(0, TAU);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}

function petals(count) {
  const geo = new THREE.CircleGeometry(0.035, 10);
  geo.scale(0.6, 1, 1);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), count);
  mesh.frustumCulled = false;
  const HALF = 7;
  const TOP = 4.6;
  const list = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, new THREE.Color(i % 2 ? C.b2 : C.b3));
    return { x: rand(-HALF, HALF), y: rand(0, TOP), z: rand(-HALF, HALF), fall: rand(0.12, 0.3), spin: rand(0.4, 1.2), phase: rand(0, TAU) };
  });
  const dummy = new THREE.Object3D();
  const wrap = (v, center) => center + THREE.MathUtils.euclideanModulo(v - center + HALF, HALF * 2) - HALF;

  const update = (t, camera) => {
    list.forEach((p, i) => {
      dummy.position.set(
        wrap(p.x + Math.sin(t * 0.5 + p.phase) * 0.4 + t * 0.08, camera.position.x),
        THREE.MathUtils.euclideanModulo(p.y - t * p.fall, TOP),
        wrap(p.z + Math.cos(t * 0.4 + p.phase) * 0.4, camera.position.z),
      );
      dummy.rotation.set(t * p.spin + p.phase, t * p.spin * 0.7, p.phase);
      // Kelopak yang terlalu dekat lensa disembunyikan.
      dummy.scale.setScalar(dummy.position.distanceTo(camera.position) < 1.4 ? 0 : 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return { mesh, update };
}

export function createNature(small) {
  const time = { value: 0 };
  const sky = new THREE.Group();
  sky.add(dome(), moon(), stars());
  sky.children[0].renderOrder = -1;
  const drift = petals(small ? 50 : 120);
  const group = new THREE.Group();
  group.add(sky, flowers(small ? 700 : 1800, time), drift.mesh);

  return {
    group,
    update(dt, camera, th, reduced) {
      sky.position.set(camera.position.x, camera.position.y, camera.position.z);
      sky.rotation.y = -th;
      drift.mesh.visible = !reduced;
      if (reduced) return;
      time.value += dt;
      drift.update(time.value, camera);
    },
  };
}
