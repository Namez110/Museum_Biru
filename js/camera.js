import { STEP } from './data.js';

export const R = 18;
export const RIN = 12.2;
export const PY = 1.95;

const GLIDE = 950;
const INTRO = 1400;
const easeOut = (p) => (t) => 1 - (1 - t) ** p;
const cubic = easeOut(3);
const EASE = { th: easeOut(4), yaw: easeOut(2), r: cubic, y: cubic, pitch: cubic };
const expoOut = (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));
const lerp = (a, b, t) => a + (b - a) * t;

/** Kamera berjalan di ring. Pose = { th, r, yaw, y, pitch }; maju berarti th mengecil. */
export function createWalker(camera, { reduced }) {
  let portrait = false;
  let pose;
  let target = 0;
  let glide = null;
  let focused = null; // { angle, inner, id }

  const offset = () => (portrait ? 0.14 + 0.9 * STEP : 0.14);
  const walkPose = (th) =>
    portrait
      ? { th, r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 }
      : { th, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
  const focusPose = ({ angle, inner }) => {
    const d = portrait ? 3.4 : 4.26;
    // Ambil salinan sudut yang terdekat supaya kamera lewat jalan pendek.
    const th = pose.th + Math.atan2(Math.sin(angle - pose.th), Math.cos(angle - pose.th));
    return {
      th,
      r: inner ? RIN + d : R - d,
      yaw: inner ? -Math.PI / 2 : Math.PI / 2,
      y: PY - (portrait ? 0.35 : 0.52),
      pitch: 0,
    };
  };

  const startGlide = (to, ms, ease, onDone) => {
    glide = { from: { ...pose }, to, ms: reduced() ? 0 : ms, t: 0, ease, onDone };
  };

  const apply = () => {
    const { th, r, yaw, y, pitch } = pose;
    const c = Math.cos(th);
    const s = Math.sin(th);
    camera.position.set(r * c, y, r * s);
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    camera.lookAt(r * c + cy * s + sy * c, y + pitch, r * s - cy * c + sy * s);
  };

  return {
    get th() { return pose.th; },
    get focused() { return focused; },
    get gliding() { return glide !== null; },

    resize(width, height, isPortraitSmall) {
      camera.aspect = width / height;
      camera.fov = width >= height ? 56 : 70;
      camera.updateProjectionMatrix();
      const changed = portrait !== isPortraitSmall;
      portrait = isPortraitSmall;
      if (!pose) {
        target = offset();
        pose = walkPose(target);
      } else if (changed && !glide) {
        pose = focused ? focusPose(focused) : walkPose(pose.th);
      }
      apply();
    },

    intro() {
      const to = walkPose(target);
      pose = { ...to, th: to.th + 0.16, r: to.r - 0.35 };
      startGlide(to, INTRO, () => expoOut);
    },

    walkBy(delta) { target += delta; },
    get target() { return target; },
    set target(v) { target = v; },

    snap(dir) {
      const d = offset();
      target = (Math.round((target - d) / STEP) - dir) * STEP + d;
    },

    /** Sudut bingkai dinding luar yang sedang berada tepat di depan. */
    aheadSlot() {
      const s = Math.round((target - offset()) / STEP);
      return ((s % 36) + 36) % 36;
    },

    focus(frame, onDone) {
      focused = frame;
      startGlide(focusPose(frame), GLIDE, (k) => EASE[k], onDone);
    },

    stepBack() {
      focused = null;
      target = pose.th + offset();
      startGlide(walkPose(target), GLIDE, (k) => EASE[k]);
    },

    update(dt) {
      if (glide) {
        const g = glide;
        g.t += dt * 1000;
        const t = g.ms ? Math.min(1, g.t / g.ms) : 1;
        for (const k in pose) pose[k] = lerp(g.from[k], g.to[k], g.ease(k)(t));
        if (t === 1) {
          glide = null;
          g.onDone?.();
        }
      } else if (!focused) {
        pose.th = reduced() ? target : pose.th + (target - pose.th) * (1 - Math.exp(-dt / 0.36));
      }
      apply();
    },
  };
}
