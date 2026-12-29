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

  M.guardians = {};
  M.guardians.crystal = merge([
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

  // A carnivorous bloom with two overlapping whorls of petals.
  M.guardians.grove = merge([
    [ico(1.45),'#145344',[0,1.1,0]],
    ...Array.from({length:10},(_,i) => {
      const a = i*Math.PI/5;
      return [ico(1),'#7ec832',[Math.sin(a)*1.35,.55,Math.cos(a)*1.35],[0,a,0],[.57,.46,1.24]];
    }),
    ...Array.from({length:12},(_,i) => {
      const a = i*Math.PI/6, r = i%2 ? 1.47 : 1.28;
      return [ico(1),i%2 ? '#df2566' : '#ff6798',[Math.sin(a)*r,2.25+Math.cos(a)*.97,.38-Math.cos(a)*.97],
        [-Math.PI/4,0,-a],[.68,1.18,.46]];
    }),
    [ico(1.3,2),'#47173f',[0,2.64,.85]],
    ...both(s=>[ico(.43),'#ffde42',[s*.52,3.39,1.63],[-.78,0,s*.34],[1,.48,.45]]),
    ...both(s=>[cone(.18,.7),'#fff4c2',[s*.63,2.68,1.94],[2.55,0,0]]),
    ...[-1,0,1].map(s=>[oct(.38),'#ffd256',[s*.56,3.99,0],[0,0,-s*.5],[.8,s ? 1.3 : 2,.8]]),
  ]);

  const ember = new THREE.Color(3.7,.45,.03);
  M.guardians.lava = merge([
    [ico(1.62,0),'#352538',[0,1.85,0]],
    [oct(.76),ember,[0,2.08,1.2]],
    [box(1.92,1.46,1.62),'#502c33',[0,3.08,.12]],
    [box(1.62,.17,.72),ember,[0,3.55,.68]],
    ...both(s=>[cone(.48,1.56,5),'#ff772d',[s*.86,4,-.1],[0,0,-s*.6]]),
    ...both(s=>[box(.88,.32,.72),'#221935',[s*.48,3.77,.71],[0,0,s*.29]]),
    ...both(s=>[ico(1.03,0),'#633640',[s*1.62,2.52,-.18]]),
    ...both(s=>[cone(.42,1.42,5),'#ff9b29',[s*1.84,3.18,-.29],[0,0,-s*.44]]),
    ...both(s=>[cyl(.62,.68,1.46),ember,[s*1.82,1.68,.64]]),
    ...both(s=>[box(1.36,1.26,1.61),'#342139',[s*1.86,1,1],[0,.13*s,0]]),
    ...both(s=>[box(1.18,.22,1.67),ember,[s*1.86,1,1],[0,.13*s,0]]),
    ...both(s=>[box(1,1.1,1.22),'#452835',[s*.66,.55,0]]),
  ]);

  M.guardians.ice = merge([
    [ico(1),'#246ada',[0,1.65,0],[0,0,0],[1,.96,1.65]],
    ...[-1,0,1].map(s=>[oct(.72),'#69deff',[s*.44,1.25,-1.5],[1.24,0,-s*.34],[.44,2,.55]]),
    ...both(s=>[ico(.94),'#2944a0',[s*1.22,1.86,-.2],[0,0,s*.38],[1.22,.52,1.14]]),
    ...both(s=>Array.from({length:5},(_,i)=>[oct(.69),['#659bff','#8beeff','#e0ffff'][i%3],
      [s*(2.28-i*.24),2.67-i*.16,.52-i*.54],[-.23,0,-s*(1+i*.13)],[.53,2.07-i*.16,.51]])).flat(),
    [ico(.97),'#90efff',[0,2.44,1.01]],
    ...both(s=>[oct(.49),'#2285e2',[s*.42,3.17,.53],[-.72,0,-s*.42],[.48,2,.57]]),
    ...both(s=>[ico(.23),'#212047',[s*.47,2.95,1.63],[-.7,0,s*.48],[1,.64,.72]]),
    [cone(.4,1,5),'#ffbf39',[0,2.53,2.04],[1.6,0,0]],
    [oct(.26),'#e72680',[0,3.31,1.26]],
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
  M.grove = merge([
    ...[-1,0,1].map(s=>[ico(.45,0),'#7fb528',[s*.44,.22,0],[0,0,s*.5],[1,.6,1]]),
    ...Array.from({length:6},(_,i)=>[ico(.25),'#ff8eaa',[Math.sin(i*1.047)*.34,.63,Math.cos(i*1.047)*.34]]),
    [ico(.26),'#ffdc50',[0,.77,0]],
  ]);
  M.lava = merge([
    ...[-1,0,1].map(s=>[cyl(.34,.43,s ? .65 : 1.22,6),'#43273a',[s*.49,s ? .32 : .61,s*.2]]),
    [cyl(.29,.32,.08,6),ember,[0,1.25,0]],
    ...both(s=>[oct(.12),ember,[s*.52,.79,s*.26]]),
  ]);
  M.ice = merge([
    ...[-1,0,1].map(s=>[oct(.5),s ? '#58caff' : '#bcffff',[s*.45,.48,s*.12],[0,0,-s*.51],[.65,s ? 1.55 : 2.6,.73]]),
  ]);
  M.tuft = merge([
    [cone(0.06, 0.4, 3), '#297ca1', [0, 0.2, 0], [0, 0, 0.2]],
    [cone(0.06, 0.5, 3), '#34caba', [0.1, 0.25, 0.05], [0.1, 0, -0.2]],
    [cone(0.05, 0.32, 3), '#4460b4', [-0.1, 0.16, 0.08], [-0.2, 0, 0.3]],
  ]);
  M.pebble = merge([[ico(0.16, 0), '#545983', [0, 0.05, 0], [0, 0, 0], [1, 0.5, 1]]]);
  M.creatures = buildCreatures(M);
  return M;
}

// Share the combat roles and animation pivots while changing silhouettes by chapter.
function buildCreatures(M) {
  const dark = '#24142f', ivory = '#fff8da', flame = new THREE.Color(3.8,.56,.04);
  const glare = (x,y,z,r,color=dark) => both(s=>
    [ico(r,0),color,[s*x,y,z],[-.69,0,s*.44],[1.12,.72,.7]]);
  const feet = color => both(s=>[ico(.21,0),color,[s*.26,.14,.15],[0,0,0],[1,.67,1.35]]);
  const horn = (x,y,z,r,h,color) => both(s=>[cone(r,h,5),color,[s*x,y,z],[0,0,-s*.54]]);
  const grove = {
    // Radish, bee, snapdragon and walking tree stump.
    slime: merge([
      ...feet('#691838'),
      [ico(.56),'#f03653',[0,.54,0]],
      ...both(s=>[ico(.34,0),'#acdf22',[s*.21,1.17,0],[0,0,-s*.82],[.55,1.32,.48]]),
      ...glare(.21,.91,.35,.15,ivory),...glare(.18,.96,.42,.075),
      [ico(.095),dark,[0,.69,.52]],
      ...both(s=>[cone(.053,.16,4),ivory,[s*.09,.67,.56],[2.65,0,0]]),
    ]),
    bat: merge([
      [ico(.41),'#ffb914',[0,0,0],[0,0,0],[1,.89,1.3]],
      [cyl(.36,.36,.17),dark,[0,0,-.2],[1.57,0,0]],
      [cone(.15,.32,5),dark,[0,0,-.58],[-1.57,0,0]],
      ...horn(.14,.35,.04,.06,.38,dark),...glare(.16,.22,.34,.12),
    ]),
    wingL: merge([
      [ico(.36),'#b7f4ff',[.38,0,.09],[0,-.36,0],[1.5,.18,.75]],
      [ico(.25),'#8cddfb',[.28,0,-.24],[0,.46,0],[1.41,.17,.67]],
    ]),
    spit: merge([
      [cyl(.13,.21,.92),'#438623',[0,.46,0]],
      ...both(s=>[ico(.4,0),'#a3d726',[s*.33,.27,0],[0,0,s*.58],[1.17,.43,.65]]),
      ...Array.from({length:8},(_,i)=>[ico(.25),i%2?'#ff715d':'#ffcc22',
        [.48*Math.sin(i*.785),1+.38*Math.cos(i*.785),-.31*Math.cos(i*.785)]]),
      [ico(.42),'#932556',[0,1,.15]],
      [cyl(.24,.18,.52),'#ff7e38',[0,1.03,.56],[1.25,0,0]],
      [cyl(.16,.16,.06),dark,[0,1.12,.82],[1.25,0,0]],
      ...glare(.16,1.32,.39,.085,ivory),
    ]),
    golem: merge([
      ...both(s=>[cyl(.29,.4,.58),'#542e30',[s*.4,.29,0]]),
      [cyl(.75,.87,1.45,9),'#86452a',[0,1.08,0]],
      [cyl(.62,.62,.09,9),'#ffca75',[0,1.81,0]],
      [cyl(.39,.39,.1,9),'#b47139',[0,1.82,0]],
      ...both(s=>[ico(.46,0),'#5b3430',[s*.94,.82,.18],[0,0,0],[.86,1.52,1]]),
      ...both(s=>[ico(.43,0),'#83c121',[s*.64,1.73,-.13]]),
      ...glare(.27,1.49,.7,.2,flame),
      [oct(.29),'#a7ec44',[0,.89,.82]],
    ]),
  };
  const lava = {
    // Coal imp, fire drake, volcanic vent and armoured basalt guard.
    slime: merge([
      ...feet('#8b2336'), [ico(.58),'#392337',[0,.52,0]],
      ...horn(.44,1.02,0,.19,.64,'#ff9762'),...glare(.21,.88,.38,.158,flame),
      [oct(.17),flame,[0,.62,.54]],
      [cone(.31,.72),'#ff461c',[0,1.1,-.18],[-.4,0,0]],
    ]),
    bat: merge([
      [ico(.43),'#cd2832'],...horn(.27,.36,0,.12,.48,ivory),
      ...glare(.17,.25,.29,.12,flame),
      [oct(.23),flame,[0,-.09,-.48],[1.3,0,0],[.6,1.95,.6]],
    ]),
    wingL: merge([
      [cone(.49,1.13,4),'#ff570d',[.45,0,0],[0,0,-1.57],[.17,1,1]],
      [box(.99,.1,.1),dark,[.41,.04,.24],[0,.38,0]],
      [cone(.18,.54,4),'#b21530',[.57,0,-.18],[-1.57,0,0],[1,1,.27]],
    ]),
    spit: merge([
      [cyl(.32,.64,.8,7),'#693149',[0,.4,0]],
      [cyl(.39,.31,.2,7),flame,[0,.86,0]],
      [cyl(.54,.4,.33,7),'#341e31',[0,1.1,0]],
      [cyl(.4,.39,.09),flame,[0,1.26,0]],
      [ico(.17),'#ffdb45',[0,1.57,0]],...glare(.16,.56,.4,.12,flame),
    ]),
    golem: merge([
      ...both(s=>[box(.62,.64,.76),dark,[s*.39,.33,0]]),
      [ico(.93,0),'#5f3240',[0,1.08,0]],
      [box(.94,.71,.92),dark,[0,1.71,0]],
      [box(.81,.17,.96),flame,[0,1.84,0]],...horn(.45,2,0,.17,.7,'#ff6e22'),
      ...both(s=>[ico(.49,0),'#ff4e22',[s*.89,1.29,0]]),
      ...both(s=>[box(.63,.8,.86),dark,[s*.91,.79,.14]]),
      [oct(.37),flame,[0,1.13,.76]],
    ]),
  };
  const ice = {
    // Penguin, snow owl, snow caster and tusked frost beast.
    slime: merge([
      ...feet('#ff9922'), [ico(.56),'#252856',[0,.62,0],[0,0,0],[1,1.17,1]],
      [ico(.42),ivory,[0,.55,.22]],
      ...both(s=>[ico(.22),'#ffffff',[s*.19,.99,.35]]),
      ...glare(.16,1.11,.49,.1),
      [cone(.15,.36,4),'#ff8a15',[0,.91,.66],[1.38,0,0]],
      ...both(s=>[ico(.28),'#233575',[s*.51,.57,0],[0,0,s*.35],[.49,1.35,.65]]),
    ]),
    bat: merge([
      [ico(.44),'#efffff'],...horn(.27,.32,0,.16,.41,'#767ed7'),
      ...glare(.18,.24,.28,.2,'#362779'),...glare(.17,.31,.38,.095,'#ffd942'),
      [oct(.11),'#ff8129',[0,.11,.44]],
    ]),
    wingL: merge(Array.from({length:4},(_,i)=>
      [oct(.33),i%2?'#8ea9ff':'#ecffff',[.54-i*.071,0,.23-i*.18],[0,.2*i,-1.57],[.22,1.75-i*.23,.53]])),
    spit: merge([
      [ico(.62),'#c1eeff',[0,.48,0]], [ico(.49),'#ffffff',[0,1.22,0]],
      [cyl(.54,.51,.15),'#da1754',[0,.9,0]],
      [cyl(.45,.45,.11),'#302365',[0,1.59,0]], [cyl(.3,.33,.39),'#4a3284',[0,1.79,0]],
      ...glare(.18,1.42,.39,.088),[cone(.12,.44),'#ff7b1f',[0,1.22,.63],[1.41,0,0]],
    ]),
    golem: merge([
      ...both(s=>[cyl(.31,.35,.64),'#544699',[s*.4,.32,0]]),
      [ico(.99),'#d9faff',[0,1.16,0]],
      ...both(s=>[ico(.54),'#98c3ff',[s*.86,1,0],[0,0,0],[.85,1.39,1]]),
      [ico(.65),'#284984',[0,1.58,.38]],...horn(.64,2,0,.29,.89,'#6e66be'),
      ...glare(.22,1.98,.79,.15,'#ff548a'),
      ...both(s=>[cone(.16,.63),ivory,[s*.33,1.38,.97],[.26,0,-.2*s]]),
    ]),
  };
  const crystal = { slime:M.slime, bat:M.bat, wingL:M.wing, spit:M.spit, golem:M.golem };
  for (const set of [grove,lava,ice,crystal]) set.wingR = set.wingL.clone().rotateZ(Math.PI);
  return { grove, lava, ice, crystal };
}
