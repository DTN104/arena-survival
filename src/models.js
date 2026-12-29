// Low-poly models built from primitives and merged into one vertex-coloured geometry each.
import * as THREE from 'three';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
const oct = (r) => new THREE.OctahedronGeometry(r);

// parts: [geometry, colour, position?, rotation?, scale?]
export function merge(parts) {
  const pos = [], nor = [], col = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const c = new THREE.Color(), P = new THREE.Vector3(), S = new THREE.Vector3();
  for (const [geo, color, p = [0, 0, 0], r = [0, 0, 0], s = 1] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const sc = Array.isArray(s) ? s : [s, s, s];
    m.compose(P.set(...p), q.setFromEuler(e.set(...r)), S.set(...sc));
    g.applyMatrix4(m);
    c.set(color);
    const a = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < a.length; i += 3) {
      pos.push(a[i], a[i + 1], a[i + 2]);
      nor.push(n[i], n[i + 1], n[i + 2]);
      col.push(c.r, c.g, c.b);
    }
    g.dispose();
    geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

const both = (fn) => [fn(1), fn(-1)];

export function buildModels() {
  const M = {};

  // All creatures face +Z.
  M.slime = merge([
    [ico(0.61, 2), '#83de1a', [0, 0.41, 0], [0,0,0], [1, 0.84, 0.96]],
    [ico(0.57), '#55ac24', [0, 0.19, 0], [0,0,0], [1.12, 0.38, 1]],
    ...both(s => [ico(0.18), '#a9eb31', [0.5*s, 0.18, 0.16], [0,0,0], [1, 0.77, 1]]),
    [ico(0.13), '#eaffac', [-0.18, 0.88, 0.14], [0,0,0.4], [1.2, 0.3, 0.7]],
    [ico(0.06), '#f9ffd2', [-0.34, 0.8, 0.06]],
    ...both(s => [ico(0.18), '#211332', [0.2*s, 0.66, 0.44], [-0.45,0,0.38*s], [1,0.84,0.56]]),
    ...both(s => [ico(0.15), '#ffffd8', [0.2*s, 0.68, 0.47], [-0.45,0,0.38*s], [1,0.8,0.56]]),
    ...both(s => [ico(0.07), '#211332', [0.16*s, 0.71, 0.53]]),
    ...both(s => [box(0.34, 0.055, 0.07), '#37203f', [0.19*s, 0.79, 0.49], [-0.6,0,0.47*s]]),
    [ico(0.18), '#360e3a', [0, 0.4, 0.56], [0,0,0], [1,0.77,0.6]],
    ...both(s => [cone(0.046,0.12,4), 'white', [0.095*s,0.43,0.65], [Math.PI,0,0]]),
  ]);

  M.bat = merge([
    [ico(0.4), '#6133b5'],
    ...both(s => [cone(0.18, 0.48, 4), '#ae4fff', [0.24*s, 0.32, -0.05], [0,0,-0.35*s]]),
    ...both(s => [ico(0.13), '#ff1774', [0.16*s, 0.16, 0.31], [-0.5,0,s*0.38], [1,0.65,0.75]]),
    ...both(s => [cone(0.052, 0.16, 4), 'white', [0.1*s, -0.1, 0.37], [Math.PI,0,0]]),
  ]);
  // Wings pivot at the shoulders, independently of the body.
  M.wing = merge([
    [cone(0.42, 1.04, 4), '#7738de', [0.44,0,0], [0,0,-1.57], [0.22,1,1]],
    [cone(0.34, 0.54, 4), '#9a49ea', [0.46,0,-0.18], [-1.57,0,0], [1,1,0.2]],
    [box(0.63,0.105,0.11), '#492091', [0.26,0.04,0.31], [0,0.28,0]],
    [cone(0.1,0.68,4), '#492091', [0.75,0.04,0.14], [0,0.42,-1.57]],
  ]);
  M.spit = merge([
    [cyl(0.28, 0.38, 0.62, 8), '#efe4cc', [0, 0.31, 0]],
    [ico(0.64, 1), '#e2473c', [0, 0.78, 0], [0, 0, 0], [1, 0.6, 1]],
    [ico(0.13, 0), '#ffffff', [0.3, 1.02, 0.25]],
    [ico(0.1, 0), '#ffffff', [-0.32, 0.98, 0.1]],
    [ico(0.12, 0), '#ffffff', [0.05, 1.08, -0.3]],
    [ico(0.09, 0), '#ffffff', [-0.15, 1.12, 0.3]],
    ...both((s) => [ico(0.06, 0), '#10131f', [0.12 * s, 0.42, 0.3]]),
    [ico(0.1, 0), '#3a1420', [0, 0.24, 0.33]],
  ]);

  const auraGold = new THREE.Color(5, 1, 0.06);
  M.golem = merge([
    ...both((s) => [box(0.42, 0.5, 0.48), '#3c355d', [0.36 * s, 0.25, 0]]),
    [box(1.3, 1.0, 0.9), '#64639b', [0, 1.0, 0]],
    [box(0.62, 0.5, 0.56), '#797abd', [0, 1.75, 0.02]],
    ...both((s) => [box(0.42, 1.1, 0.46), '#3c355d', [0.9 * s, 0.95, 0.05]]),
    ...both((s) => [box(0.52, 0.42, 0.56), '#555188', [0.9 * s, 0.3, 0.1]]),
    ...both((s) => [box(0.15, 0.1, 0.06), auraGold, [0.15 * s, 1.8, 0.3]]),
    [oct(0.24), auraGold, [0, 1.05, 0.46]],
    [ico(0.3, 0), '#2cc6aa', [-0.5, 1.56, -0.1], [0, 0, 0], [1, 0.5, 1]],
    [ico(0.2, 0), '#2cc6aa', [0.52, 1.52, 0.2], [0, 0, 0], [1, 0.5, 1]],
  ]);

  M.boss = merge([
    [ico(1.8, 1), '#8f1d2c', [0, 1.9, 0], [0, 0, 0], [1, 0.92, 1]],
    [ico(1.2, 1), '#b8404a', [0, 1.5, 0.75], [0, 0, 0], [1, 0.8, 0.8]],
    ...both((s) => [cone(0.36, 1.5, 5), '#f2e2c4', [1.15 * s, 3.5, 0], [0, 0, -0.55 * s]]),
    [ico(0.56, 1), '#fff6d8', [0, 2.5, 1.42]],
    [ico(0.32, 0), '#ffcf33', [0, 2.5, 1.86]],
    [ico(0.17, 0), '#120a10', [0, 2.5, 2.1]],
    ...[-0.75, -0.38, 0, 0.38, 0.75].map((x) =>
      [cone(0.14, 0.42, 4), '#ffffff', [x, 1.5, 1.62 - Math.abs(x) * 0.25], [Math.PI, 0, 0]]),
    ...[-0.6, 0, 0.6].map((x) => [cone(0.3, 0.9, 5), '#5c0f1b', [x, 3.3, -0.9], [-0.6, 0, 0]]),
    ...both((s) => [box(0.6, 0.6, 1.5), '#6e1622', [1.95 * s, 1.5, 0.5], [0, -0.3 * s, 0]]),
    ...both((s) => [cone(0.2, 0.6, 4), '#f2e2c4', [2.2 * s, 1.5, 1.5], [Math.PI / 2, 0, 0]]),
    ...both((s) => [cyl(0.5, 0.6, 0.6, 6), '#5c0f1b', [0.8 * s, 0.3, 0]]),
  ]);

  const suit = '#fffbff', trim = '#ff630c', joint = '#232044', lens = '#071033';
  const aqua = new THREE.Color(0, 1.1, 2.9);
  M.playerBody = merge([
    [cyl(0.33,0.4,0.63,10), suit, [0,0.88,0]],
    [cyl(0.42,0.42,0.15,10), joint, [0,0.64,0]],
    [box(0.18,0.13,0.09), trim, [0,0.64,0.41]],
    [box(0.56,0.6,0.32), joint, [0,0.96,-0.4]],
    [box(0.4,0.11,0.05), aqua, [0,1,-0.57]],
    ...both(s => [ico(0.225), trim, [s*0.46,1.05,0]]),
    [ico(0.19), joint, [-0.54,0.77,0.14]],
    [cyl(0.46,0.41,0.18,12), trim, [0,1.19,0]],
    [box(0.28,0.09,0.83), trim, [-0.21,1.2,-0.71], [0.18,0.32,0.1]],
    [box(0.18,0.08,0.65), '#ff9611', [-0.33,1.22,-0.58], [0.1,0.7,0]],
    // Rounded helmet, racing stripe and raised faceplate.
    [ico(0.61,3), suit, [0,1.77,0]],
    [cyl(0.616,0.616,0.21,32), trim, [0,1.77,0], [0,0,Math.PI/2]],
    ...both(s => [cyl(0.2,0.2,0.12,12), trim, [0.6*s,1.76,0], [0,0,1.57]]),
    ...both(s => [cyl(0.13,0.13,0.14,12), joint, [0.6*s,1.76,0], [0,0,1.57]]),
    [ico(0.56,3), lens, [0,1.91,0.265], [-0.5,0,0], [1,0.8,0.72]],
    ...both(s => [ico(0.078,2), aqua, [0.19*s,2.1,0.59], [-0.53,0,0], [1,2.35,0.85]]),
    [cyl(0.025,0.035,0.61), joint, [0.49,2.12,-0.23], [-0.28,0,-0.18]],
    [ico(0.096), '#ff9914', [0.545,2.42,-0.32]],
    // Pulse blaster
    [ico(0.18), joint, [0.48,0.91,0.29]],
    [box(0.35,0.32,0.76), suit, [0.45,1,0.69]],
    [box(0.24,0.1,0.5), joint, [0.45,1.18,0.67]],
    [box(0.14,0.05,0.34), aqua, [0.45,1.24,0.67]],
    [cyl(0.22,0.22,0.21), joint, [0.45,1,1.08], [1.57,0,0]],
    [cyl(0.15,0.15,0.12), aqua, [0.45,1,1.17], [1.57,0,0]],
  ]);
  M.playerLeg = merge([
    [cyl(0.14,0.15,0.47), joint, [0,-0.2,0]],
    [cyl(0.17,0.18,0.15), trim, [0,-0.29,0]],
    [box(0.31,0.2,0.46), suit, [0,-0.44,0.06]],
    [box(0.33,0.09,0.47), joint, [0,-0.55,0.06]],
  ]);

  // Pickups and projectiles are tinted per instance, so they stay white here.
  M.gem = merge([[oct(0.28), '#ffffff', [0, 0, 0], [0, 0, 0], [0.7, 1, 0.7]]]);
  M.coin = merge([
    [cyl(0.26, 0.26, 0.07, 10), '#ffc933', [0, 0, 0], [Math.PI / 2, 0, 0]],
    [cyl(0.15, 0.15, 0.1, 6), '#ffe680', [0, 0, 0], [Math.PI / 2, 0, 0]],
  ]);
  M.heart = merge([
    ...both((s) => [ico(0.2, 1), '#ff3355', [0.15 * s, 0.1, 0]]),
    [cone(0.31, 0.42, 4), '#ff3355', [0, -0.2, 0], [Math.PI, Math.PI / 4, 0], [1, 1, 0.6]],
  ]);
  M.bolt = merge([[oct(0.18), '#ffffff', [0, 0, 0], [0, 0, 0], [0.6, 0.6, 2.4]]]);
  M.ebolt = merge([[ico(0.24, 0), '#ffffff']]);
  M.blade = merge([
    [oct(0.2), '#ffffff'],
    ...[0, 1, 2].map((i) => {
      const a = (i * Math.PI * 2) / 3;
      return [cone(0.13, 0.55, 4), '#ffffff', [Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36],
        [Math.PI / 2, 0, -a], [1, 1, 0.3]];
    }),
  ]);
  M.halo = new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  M.marker = new THREE.RingGeometry(0.965,1,64).rotateX(-Math.PI/2);
  M.cube = box(1, 1, 1);
  M.ring = new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2);

  // Scenery
  M.pylon = merge([
    [cyl(0.5, 0.7, 0.5, 6), '#2b3550', [0, 0.25, 0]],
    [cyl(0.3, 0.4, 1.8, 6), '#3a4666', [0, 1.3, 0]],
    [oct(0.42), '#38e1ff', [0, 2.7, 0], [0, 0, 0], [0.7, 1.3, 0.7]],
  ]);
  M.rock = merge([
    [ico(1, 0), '#4a5670', [0, 0.5, 0], [0.3, 0.5, 0.1], [1.2, 0.8, 1]],
    [ico(0.6, 0), '#59668a', [0.9, 0.3, 0.3], [1, 0.2, 0.4]],
    [ico(0.4, 0), '#3d4860', [-0.8, 0.2, -0.5], [0.4, 1, 0.2]],
  ]);
  M.tree = merge([
    [cyl(0.18, 0.26, 1.0, 6), '#5b4636', [0, 0.5, 0]],
    [cone(1.1, 1.5, 6), '#1f7a5c', [0, 1.6, 0]],
    [cone(0.85, 1.3, 6), '#27916c', [0, 2.4, 0]],
    [cone(0.55, 1.1, 6), '#35aa80', [0, 3.2, 0]],
  ]);
  M.crystal = merge([
    [oct(0.5), '#b06bff', [0, 0.9, 0], [0, 0, 0.1], [0.6, 2, 0.6]],
    [oct(0.35), '#d09bff', [0.5, 0.5, 0.2], [0.2, 0, -0.5], [0.6, 1.7, 0.6]],
    [oct(0.3), '#8f4be0', [-0.4, 0.4, -0.2], [-0.3, 0, 0.5], [0.6, 1.6, 0.6]],
  ]);
  M.tuft = merge([
    [cone(0.06, 0.4, 3), '#297ca1', [0, 0.2, 0], [0, 0, 0.2]],
    [cone(0.06, 0.5, 3), '#34caba', [0.1, 0.25, 0.05], [0.1, 0, -0.2]],
    [cone(0.05, 0.32, 3), '#4460b4', [-0.1, 0.16, 0.08], [-0.2, 0, 0.3]],
  ]);
  M.pebble = merge([[ico(0.16, 0), '#545983', [0, 0.05, 0], [0, 0, 0], [1, 0.5, 1]]]);
  return M;
}
