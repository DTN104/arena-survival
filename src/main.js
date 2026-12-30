import { icon } from './icons.js';
import * as THREE from 'three';
import { buildModels } from './models.js';
import { buildElysia } from './elysia.js';
import { setupRoster } from './roster.js';
import { terrain, addSeals, haloTexture, random } from './arena.js';
import { worldAt, bossTurn } from './worlds.js';
import { AudioSys } from './audio.js';

const $ = (s) => document.querySelector(s);
const R = 38, TAU = Math.PI * 2;
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Save ----------
const SAVE_KEY = 'arena-survivor-v1';
const save = { coins: 0, best: 0, bestStage: 0, bestKills: 0, shop: {}, heroes: [], vol: 0.7, shake: 1, noflash: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { /* fresh save */ }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ } };
const sh = (id) => save.shop[id] || 0;

const SHOP = [
  { id: 'hp', name: 'Thể lực', desc: '+15 máu tối đa' },
  { id: 'dmg', name: 'Hỏa lực', desc: '+8% sát thương' },
  { id: 'spd', name: 'Nhanh nhẹn', desc: '+4% tốc độ chạy' },
  { id: 'mag', name: 'Tầm hút', desc: '+15% tầm hút vật phẩm' },
  { id: 'xp', name: 'Học hỏi', desc: '+6% kinh nghiệm' },
];
const SHOP_MAX = 5;

// A world is five stages: four timed ones, then a boss. bestStage counts stages reached, so 0 means never played.
const STAGE_T = 30;
const stageName = (n) => `${Math.floor(n / 5) + 1}-${n % 5 + 1}`;
const isBossStage = (n) => n % 5 === 4;
const stageBonus = (n) => 10 + 2 * n;
const shopCost = (l) => 20 + 20 * l;

const UPG = [
  { id: 'blaster', name: 'Súng xung', max: 6, desc: 'Sát thương +4, bắn nhanh hơn 10%' },
  { id: 'multishot', name: 'Đạn chùm', max: 3, desc: '+1 viên đạn mỗi loạt bắn' },
  { id: 'ricochet', name: 'Đạn nảy', max: 3, desc: 'Đạn nảy thêm 1 lần sang quái khác' },
  { id: 'explosive', name: 'Đạn nổ', max: 3, desc: 'Đạn nổ lan khi trúng, mỗi cấp nổ rộng hơn' },
  { id: 'orbit', name: 'Lưỡi quay', max: 5, desc: 'Thêm lưỡi năng lượng quay quanh người' },
  { id: 'nova', name: 'Sóng xung kích', max: 5, desc: 'Định kỳ nổ sóng đẩy lùi quái xung quanh' },
  { id: 'chain', name: 'Sét chuỗi', max: 5, desc: 'Sét đánh lan qua nhiều quái' },
  { id: 'speed', name: 'Giày gió', max: 5, desc: '+8% tốc độ chạy' },
  { id: 'vital', name: 'Giáp tim', max: 5, desc: '+20 máu tối đa và hồi 20 máu' },
  { id: 'magnet', name: 'Nam châm', max: 4, desc: '+35% tầm hút vật phẩm' },
  { id: 'power', name: 'Lõi năng lượng', max: 5, desc: '+12% sát thương mọi vũ khí' },
  { id: 'haste', name: 'Tụ điện', max: 5, desc: 'Mọi vũ khí hồi chiêu nhanh hơn 8%' },
  { id: 'regen', name: 'Tái tạo', max: 3, desc: '+0.6 máu mỗi giây' },
];

const ET = {
  slime: { hp: 14, spd: 2.3, dmg: 8, r: 0.6, xp: 1, coin: 0.1, col: '#55cf5a' },
  bat: { hp: 8, spd: 4.6, dmg: 6, r: 0.45, xp: 1, coin: 0.1, col: '#7c4ddb', y: 1.1 },
  spit: { hp: 28, spd: 1.9, dmg: 8, r: 0.6, xp: 3, coin: 0.25, col: '#e2473c' },
  golem: { hp: 95, spd: 1.5, dmg: 18, r: 1.0, xp: 6, coin: 0.6, col: '#8a7663', kb: 0.3 },
  boss: { hp: 1400, spd: 2.5, dmg: 28, r: 2.1, xp: 50, coin: 1, col: '#c9202e', kb: 0.1 },
};
for (const k in ET) ET[k].color = new THREE.Color(ET[k].col);

// ---------- Renderer and scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0b1020');
scene.fog = new THREE.Fog('#0b1020', 30, 68);
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.5, 120);

scene.add(new THREE.HemisphereLight(0xabcaff, 0x9965ed, 1.42));
const sun = new THREE.DirectionalLight(0xfff0de, 2.1);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { near: 1, far: 60, left: -26, right: 26, top: 26, bottom: -26 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.03;
sun.shadow.intensity = 0.72;
scene.add(sun, sun.target);
const rimLight = new THREE.DirectionalLight(0x72cbff, 2.3);
rimLight.position.set(-4, 1, -7);
scene.add(rimLight);

const M = buildModels();
const matLit = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8 });
const matGem = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.25, metalness: 0.1 });
const matGlow = new THREE.MeshBasicMaterial({ vertexColors: true });
const matAdd = new THREE.MeshBasicMaterial({
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
});

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(R + 16, 72).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ roughness: 0.95 }),
);
ground.receiveShadow = true;
scene.add(ground);
const { seals, rim } = addSeals(scene, R);
const wall = new THREE.Mesh(
  new THREE.CylinderGeometry(R, R, 3, 96, 1, true),
  new THREE.MeshBasicMaterial({
    color: 0x38e1ff, transparent: true, opacity: 0.1, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }),
);
wall.position.y = 1.5;
scene.add(wall);

// Instanced drawing: game state lives in plain arrays and is copied here every frame.
const WHITE = new THREE.Color(1, 1, 1);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
class Inst {
  constructor(geo, mat, max, shadow = false) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadow;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, WHITE);
    this.max = max;
    this.n = 0;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }
  begin() { this.n = 0; }
  add(x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, col = WHITE, rx = 0, rz = 0) {
    if (this.n >= this.max) return;
    _e.set(rx, ry, rz);
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(sx, sy, sz));
    this.mesh.setMatrixAt(this.n, _m);
    this.mesh.setColorAt(this.n, col);
    this.n++;
  }
  end() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
}

const haloMap = haloTexture();
const glow = new THREE.MeshBasicMaterial({
  map: haloMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
});
const shade = new THREE.MeshBasicMaterial({
  map: haloMap, color: 0x08052b, transparent: true, depthWrite: false, opacity: 0.85,
});

// Reuse the scenery batches across stages. Only four ground maps can be cached.
function setupScenery() {
  const maps = new Map();
  let chapter = -1;
  const pyl = new Inst(M.pylon, matLit, 32, true);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * TAU;
    pyl.add(Math.sin(a) * (R + 0.9), 0, Math.cos(a) * (R + 0.9), a);
  }
  pyl.end();
  const outside = [];
  for (const [geo, n] of [[M.rock, 26], [M.tree, 40], [M.crystal, 16]]) {
    const inst = new Inst(geo, matLit, n, true);
    outside.push(inst.mesh);
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), d = R + rand(3.5, 14);
      inst.add(Math.sin(a) * d, 0, Math.cos(a) * d, rand(TAU), rand(0.8, 1.6));
    }
    inst.end();
  }
  const grass = new Inst(M.tuft, matLit, 3000);
  const pebbles = new Inst(M.pebble, matLit, 1400);
  const crystals = new Inst(M.crystal, matGem, 120);
  const pools = new Inst(M.halo, glow, 120);
  for (let i = 0; i < 340; i++) {
    const a = random()*TAU, d = 5.8 + Math.sqrt(random()) * (R-3);
    const x = Math.cos(a)*d, z = Math.sin(a)*d;
    for (let n=0;n<8;n++) {
      grass.add(x+random()*2-1,0,z+random()-0.5,random()*TAU,0.45+random()*0.8);
      if (n%2) pebbles.add(x+random()*2-1,0,z+random()-0.5,random()*TAU,0.45+random()*1.3);
    }
    if (i%3===0) {
      crystals.add(x,0,z,a,0.36+random()*0.27);
      pools.add(x,0.025,z,0,3,1,2);
    }
  }
  grass.end(); pebbles.end(); crystals.end(); pools.end();
  pools.mesh.material = glow.clone();
  grass.mesh.material = matLit.clone();
  return (index) => {
    const nextChapter = Math.floor(index / 5);
    if (chapter === nextChapter) return;
    chapter = nextChapter;
    const world = worldAt(index);
    if (!maps.has(world.id)) maps.set(world.id,terrain(world.id));
    ground.material.map = maps.get(world.id);
    ground.rotation.y = chapter*1.77;
    seals.visible = world.id === 'crystal';
    rim.material.color.set(world.rim);
    wall.material.color.set(world.rim);
    sun.color.set(world.light);
    rimLight.color.set(world.rim);
    scene.fog.color.set(world.sky);
    scene.background.set(world.sky);
    grass.mesh.visible = world.id !== 'lava';
    grass.mesh.material.color.set(world.grass);
    outside[1].geometry = world.id === 'lava' ? M.lava : M.tree;
    outside[2].geometry = crystals.mesh.geometry = M[world.id];
    pools.mesh.material.color.set(world.glow);
    for (const mesh of [grass.mesh,pebbles.mesh,crystals.mesh,pools.mesh,...outside]) mesh.rotation.y = chapter*2.4;
    I.boss.mesh.geometry = M.guardians[world.id];
    for (const [role,geometry] of Object.entries(M.creatures[world.id])) I[role].mesh.geometry = geometry;
  };
}
const setArena = setupScenery();

const I = {
  glow: new Inst(M.halo, glow, 1300),
  shade: new Inst(M.halo, shade, 230),
  wingL: new Inst(M.wing, matLit, 240, true),
  wingR: new Inst(M.creatures.crystal.wingR, matLit, 240, true),
  slime: new Inst(M.slime, matLit, 240, true),
  bat: new Inst(M.bat, matLit, 240, true),
  spit: new Inst(M.spit, matLit, 140, true),
  golem: new Inst(M.golem, matLit, 140, true),
  boss: new Inst(M.guardians.grove, matLit, 4, true),
  warning: new Inst(M.ring, matAdd, 6),
  gem: new Inst(M.gem, matGem, 520),
  coin: new Inst(M.coin, matGem, 160),
  heart: new Inst(M.heart, matGem, 20),
  bolt: new Inst(M.bolt, matGlow, 240),
  ebolt: new Inst(M.ebolt, matGlow, 260),
  blade: new Inst(M.blade, matGlow, 8),
  part: new Inst(M.cube, matGlow, 420),
  zap: new Inst(M.cube, matGlow, 96),
  ring: new Inst(M.ring, matAdd, 24),
};

const player = new THREE.Group();
const pilot = new THREE.Group();
const playerMat = matLit.clone();
const fairy = buildElysia();
const BLOOM = { name: 'Hoa chữa lành', threshold: 50, heal: 15, cooldown: 15 };
const HEROES = [
  { id: 'pilot', name: 'Nova', desc: 'Phi hành gia', unlock: null, model: pilot },
  { id: 'fairy', name: 'Elysia', desc: 'Tiên pha lê', unlock: { stage: 14 }, model: fairy.root, animate: fairy.animate,
    skill: { name: BLOOM.name, desc: `Tự hồi ${BLOOM.heal}% máu tối đa khi còn ${BLOOM.threshold}% máu trở xuống. Hồi chiêu ${BLOOM.cooldown} giây.` } },
];
for (const hero of HEROES) {
  hero.model.name = hero.name;
  player.add(hero.model);
}
const pBody = new THREE.Mesh(M.playerBody, matLit);
const legL = new THREE.Mesh(M.playerLeg, matLit), legR = new THREE.Mesh(M.playerLeg, matLit);
legL.position.set(0.2, 0.6, 0); legR.position.set(-0.2, 0.6, 0);
for (const m of [pBody, legL, legR]) { m.castShadow = true; pilot.add(m); }
scene.add(player);
const marker = new THREE.Mesh(M.marker, new THREE.MeshBasicMaterial({ color: 0x71fcff, toneMapped: false }));
marker.scale.setScalar(1.05);
scene.add(marker);
pBody.material = playerMat;
const roster = setupRoster(renderer, HEROES, save, persist, stage =>
  `${isBossStage(stage) ? 'Hạ trùm' : 'Qua màn'} ${stageName(stage)} để mở`);

// ---------- Audio and input ----------
const audio = new AudioSys();
audio.vol = save.vol;
const keys = new Set();
const stick = { on: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 };

// ---------- State ----------
let S;
let trauma = 0, stopUntil = 0, hurtA = 0, shakeT = 0, intensity = 0;
const cam = { x: 0, z: 0 };

function newRun(mode) {
  // Coins and shop upgrades last for one run only.
  save.coins = 0;
  save.shop = {};
  const maxHp = 100 + 15 * sh('hp');
  S = {
    mode, t: 0, kills: 0, coins: 0, lvl: 1, xp: 0, xpNext: 4, pendingLv: 0,
    up: { blaster: 1 }, lastShot: -1,
    bloomAt: save.hero === 'fairy' ? -Infinity : null,
    p: { x: 0, z: 0, hp: maxHp, maxHp, face: 0, ifr: 0, walk: 0, squash: 0, moving: false },
    enemies: [], bullets: [], eb: [], picks: [], parts: [], rings: [], zaps: [], eruptions: [],
    spawnT: 0.5, cd: { blaster: 0.4, nova: 2, chain: 1 }, orbitA: 0, bossN: 0,
    stage: 0, st: 0, clearing: false, clearT: 0, bossUp: false, banked: 0, prevBest: save.bestStage,
  };
  cam.x = cam.z = 0;
}
const lv = (id) => S.up[id] || 0;
// Difficulty clock: follows the stage, and stops rising while a boss fight drags on.
const diffT = () => S.stage * STAGE_T + Math.min(S.st, STAGE_T);
// Tuning knobs, all in stages. Upgrades multiply each other, so monster health has to grow faster than a straight line
// or a finished build stops being threatened; hits grow too, so that standing in the crowd is never the safe choice.
const DIFF = { hp: 0.2, grow: 1.14, bossHp: 0.15, bossGrow: 1.06, bossDmg: 0.35, escort: 12, dmg: 0.08, ifr: 0.45, spawn0: 0.5, spawnStep: 0.035, spawnMin: 0.12, pack: 0.25 };
const stageF = () => diffT() / STAGE_T;
// Coins move to the spendable balance at every stage end, so they can be spent in the shop that follows.
function bank() { save.coins += S.coins - S.banked; S.banked = S.coins; }
const dmgMul = () => (1 + 0.12 * lv('power')) * (1 + 0.08 * sh('dmg'));
const cdMul = () => Math.pow(0.92, lv('haste'));
const pSpeed = () => 6 * (1 + 0.08 * lv('speed')) * (1 + 0.04 * sh('spd'));
const magnetR = () => 3.3 * (1 + 0.35 * lv('magnet')) * (1 + 0.15 * sh('mag'));

// ---------- Effects ----------
const addTrauma = (v) => { trauma = Math.min(1, trauma + v); };
// Shake from the player's own weapons. It can fire dozens of times a second, so it only tops up to a low ceiling
// instead of stacking: otherwise ricochet and blast builds pin the camera at full shake.
const weaponTrauma = (v, cap) => { trauma = Math.max(trauma, Math.min(cap, trauma + v)); };
const hitStop = (sec) => { stopUntil = Math.max(stopUntil, performance.now() + sec * 1000); };

function burst(x, y, z, color, n, speed = 5) {
  for (let i = 0; i < n && S.parts.length < 400; i++) {
    const a = rand(TAU), v = rand(0.3, 1) * speed, life = rand(0.25, 0.55);
    S.parts.push({ x, y, z, vx: Math.sin(a) * v, vy: rand(2, 6), vz: Math.cos(a) * v, life, max: life, color, s: rand(0.12, 0.26) });
  }
}
const ring = (x, z, r, color, life = 0.35) => S.rings.push({ x, z, r, color, life, max: life });

const nums = Array.from({ length: 28 }, () => {
  const el = document.createElement('span');
  $('#nums').append(el);
  return { el, life: 0, x: 0, y: 0, z: 0 };
});
let numI = 0;
function pop(x, z, txt, color = '#fff', size = 16, { y = 1.7, life = .6 } = {}) {
  const n = nums[numI++ % nums.length];
  Object.assign(n, { x: x + rand(-0.3, 0.3), z, y, life });
  n.el.textContent = txt;
  n.el.style.color = color;
  n.el.style.fontSize = size + 'px';
  n.el.style.display = 'block';
}

let bannerT = 0;
function banner(txt) {
  $('#banner').textContent = txt;
  $('#banner').classList.add('on');
  bannerT = 2.2;
}

// ---------- Enemies ----------
function spawnPos() {
  const p = S.p;
  let x = 0, z = 0;
  for (let i = 0; i < 8; i++) {
    const a = rand(TAU), d = rand(16, 21);
    x = p.x + Math.sin(a) * d; z = p.z + Math.cos(a) * d;
    const len = Math.hypot(x, z);
    if (len > R - 1) { x *= (R - 1) / len; z *= (R - 1) / len; }
    if (Math.hypot(x - p.x, z - p.z) > 11) break;
  }
  return [x, z];
}
function spawn(type, x, z) {
  const d = ET[type];
  const s = stageF();
  const hp = d.hp * (type === 'boss' ? (1 + DIFF.bossHp * s) * DIFF.bossGrow ** Math.max(0, s - 4) * S.bossN : (1 + DIFF.hp * s) * DIFF.grow ** s);
  S.enemies.push({ type, x, z, hp, max: hp, flash: 0, kx: 0, kz: 0, t: rand(10), atk: rand(1.5, 3), sum: 5, orb: 0, scale: 0.1, face: 0 });
}
function pickType() {
  const t = diffT(), m = t / 60;
  const w = [['slime', 6], ['bat', t > 30 ? 3 : 0], ['spit', t > 75 ? 1.5 : 0], ['golem', t > 120 ? 0.7 + m * 0.12 : 0]];
  let r = rand(w.reduce((a, b) => a + b[1], 0));
  for (const [t, v] of w) { if ((r -= v) < 0) return t; }
  return 'slime';
}
function nearest(x, z, maxD, skip) {
  let best = null, bd = maxD * maxD;
  for (const e of S.enemies) {
    if (skip && skip.includes(e)) continue;
    const d = (e.x - x) ** 2 + (e.z - z) ** 2;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

function damage(e, dmg, kx = 0, kz = 0) {
  if (e.hp <= 0) return;
  dmg *= dmgMul();
  e.hp -= dmg;
  e.flash = 0.09;
  const boss = e.type === 'boss', kb = ET[e.type].kb ?? 1;
  e.kx += kx * kb; e.kz += kz * kb;
  pop(e.x, e.z, Math.round(dmg), dmg >= 40 ? '#ffd166' : '#fff', dmg >= 40 ? 20 : 15);
  audio.play('hit');
  if (e.hp > 0) return;
  const d = ET[e.type];
  S.kills++;
  audio.play('kill');
  burst(e.x, 0.6 + (d.y || 0), e.z, d.color, boss ? 60 : 7, boss ? 10 : 5);
  if (boss) addTrauma(0.9); else weaponTrauma(0.04, 0.2);
  if (boss) {
    S.eruptions.length = 0;
    hitStop(0.12);
    audio.play('bossDie');
    banner('HẠ TRÙM!');
    ring(e.x, e.z, 9, new THREE.Color(2, 1.2, 0.3), 0.6);
    for (let i = 0; i < 20; i++) drop('coin', e.x + rand(-3, 3), e.z + rand(-3, 3), 1);
    for (let i = 0; i < 6; i++) drop('gem', e.x + rand(-2.5, 2.5), e.z + rand(-2.5, 2.5), 20);
    drop('heart', e.x, e.z, 1);
    return;
  }
  drop('gem', e.x, e.z, d.xp);
  if (Math.random() < d.coin) drop('coin', e.x + rand(-0.5, 0.5), e.z + rand(-0.5, 0.5), 1);
  if (Math.random() < (e.type === 'golem' ? 0.08 : 0.012)) drop('heart', e.x, e.z, 1);
}
function drop(type, x, z, v) {
  if (type === 'gem' && S.picks.length > 480) {
    const g = S.picks.find((k) => k.type === 'gem');
    if (g) { g.v += v; return; }
  }
  S.picks.push({ type, x, z, v, t: rand(TAU), pull: false });
}
function explode(x, z, rad, dmg) {
  for (const e of S.enemies) {
    const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz);
    if (d < rad + ET[e.type].r) damage(e, dmg, (dx / (d || 1)) * 5, (dz / (d || 1)) * 5);
  }
  ring(x, z, rad, new THREE.Color(2.2, 1.0, 0.25), 0.28);
  burst(x, 0.6, z, new THREE.Color(2, 1.1, 0.3), 6, 6);
  audio.play('boom');
  weaponTrauma(0.08, 0.28);
}

// Boss hits scale per boss, not per stage: the first boss meets a level-10 player and must stay beatable.
function hurtPlayer(dmg, boss = false) {
  const p = S.p;
  if (p.ifr > 0 || S.mode !== 'play') return;
  p.hp -= Math.round(dmg * (boss ? 1 + DIFF.bossDmg * (S.bossN - 1) : 1 + DIFF.dmg * S.stage));
  p.ifr = DIFF.ifr;
  p.squash = 1;
  hurtA = 1;
  addTrauma(0.45);
  hitStop(0.05);
  audio.play('hurt');
  burst(p.x, 1, p.z, new THREE.Color(2, 0.3, 0.4), 10, 6);
  if (p.hp <= 0) { p.hp = 0; gameOver(); }
}

// ---------- Simulation ----------
function tryBloom() {
  const p = S.p;
  if (S.bloomAt === null || S.t - S.bloomAt < BLOOM.cooldown || S.clearing || S.mode !== 'play') return;
  if (p.hp <= 0 || p.hp * 100 > p.maxHp * BLOOM.threshold) return;
  const amount = Math.round(p.maxHp * BLOOM.heal / 100);
  p.hp = Math.min(p.maxHp, p.hp + amount);
  S.bloomAt = S.t;
  pop(p.x, p.z, `+${amount}`, '#94ffcf', 26, { y: 4.1, life: 1.35 });
  audio.play('heal');
}

function update(dt) {
  const p = S.p;
  S.t += dt;

  // Player movement
  let mx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  let mz = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
  if (stick.on) { mx = stick.x; mz = stick.y; }
  const ml = Math.hypot(mx, mz);
  p.moving = ml > 0.15;
  if (p.moving) {
    const k = Math.min(1, ml) / ml;
    p.x += mx * k * pSpeed() * dt; p.z += mz * k * pSpeed() * dt;
    p.walk += dt * 13;
    const pl = Math.hypot(p.x, p.z);
    if (pl > R - 0.9) { p.x *= (R - 0.9) / pl; p.z *= (R - 0.9) / pl; }
  }
  p.ifr -= dt;
  p.squash = Math.max(0, p.squash - dt * 5);
  if (lv('regen')) p.hp = Math.min(p.maxHp, p.hp + 0.6 * lv('regen') * dt);
  const target = nearest(p.x, p.z, 13);
  const wantFace = target ? Math.atan2(target.x - p.x, target.z - p.z) : p.moving ? Math.atan2(mx, mz) : p.face;
  let df = ((wantFace - p.face + Math.PI) % TAU + TAU) % TAU - Math.PI;
  p.face += df * Math.min(1, dt * 14);

  // Stage flow and spawning
  S.st += dt;
  if (S.clearing) {
    // Wait for the loot to fly in and for any level-up it triggers before opening the shop.
    if ((S.clearT -= dt) <= 0 && !S.pendingLv) { openStageClear(); return; }
  } else {
    S.spawnT -= dt;
    const bossStage = isBossStage(S.stage);
    // A boss brings only a small escort: a full horde soaks up the shots and turns the fight into an endless farm.
    if (S.spawnT <= 0 && S.enemies.length < (bossStage ? 10 + DIFF.escort * Math.floor(S.stage / 5) : 220)) {
      const s = stageF();
      S.spawnT = Math.max(DIFF.spawnMin, DIFF.spawn0 - s * DIFF.spawnStep);
      // The fraction is a chance of one more, so the pack grows smoothly instead of jumping at certain stages.
      for (let i = 0, n = Math.floor(1 + s * DIFF.pack + Math.random()); i < n; i++) spawn(pickType(), ...spawnPos());
    }
    if (bossStage && !S.bossUp && S.st >= 1.5) {
      S.bossUp = true;
      S.bossN++;
      spawn('boss', ...spawnPos());
      $('#banner').classList.remove('on');
      audio.play('boss');
      addTrauma(0.5);
    }
    if (bossStage ? S.bossUp && !S.enemies.some((e) => e.type === 'boss') : S.st >= STAGE_T) endStage();
  }

  // Weapons
  S.cd.blaster -= dt;
  if (S.cd.blaster <= 0 && target) {
    const L = lv('blaster'), n = 1 + lv('multishot');
    const base = Math.atan2(target.x - p.x, target.z - p.z);
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * 0.17;
      S.bullets.push({ x: p.x + Math.sin(a) * 0.9, z: p.z + Math.cos(a) * 0.9, vx: Math.sin(a) * 22, vz: Math.cos(a) * 22,
        life: 1.1, dmg: 10 + 4 * (L - 1), bounce: lv('ricochet'), hit: [] });
    }
    S.cd.blaster = 0.48 * Math.pow(0.9, L - 1) * cdMul();
    S.lastShot = S.t;
    audio.play('shoot');
  }
  if (lv('orbit')) {
    S.orbitA += dt * 2.8;
    const n = lv('orbit') + 1, od = 9 + 3 * lv('orbit');
    for (let k = 0; k < n; k++) {
      const a = S.orbitA + (k / n) * TAU, bx = p.x + Math.sin(a) * 2.7, bz = p.z + Math.cos(a) * 2.7;
      for (const e of S.enemies) {
        if (e.orb > 0) continue;
        const dx = e.x - bx, dz = e.z - bz;
        if (dx * dx + dz * dz < (ET[e.type].r + 0.55) ** 2) {
          e.orb = 0.35;
          damage(e, od, Math.sin(a) * 4, Math.cos(a) * 4);
          audio.play('blade');
        }
      }
    }
  }
  if (lv('nova')) {
    S.cd.nova -= dt;
    if (S.cd.nova <= 0) {
      const L = lv('nova'), rad = 3.6 + 0.5 * L;
      S.cd.nova = (4.2 - 0.4 * L) * cdMul();
      for (const e of S.enemies) {
        const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) || 1;
        if (d < rad + ET[e.type].r) damage(e, 16 + 8 * L, (dx / d) * 11, (dz / d) * 11);
      }
      ring(p.x, p.z, rad, new THREE.Color(0.4, 1.6, 2.4), 0.4);
      audio.play('nova');
      weaponTrauma(0.14, 0.35);
    }
  }
  if (lv('chain')) {
    S.cd.chain -= dt;
    if (S.cd.chain <= 0) {
      const L = lv('chain');
      S.cd.chain = (2.3 - 0.2 * L) * cdMul();
      const hit = [];
      let from = { x: p.x, z: p.z }, e = nearest(p.x, p.z, 11);
      while (e && hit.length < 2 + L) {
        hit.push(e);
        S.zaps.push({ ax: from.x, az: from.z, bx: e.x, bz: e.z, o1: rand(-0.6, 0.6), o2: rand(-0.6, 0.6), life: 0.14 });
        from = { x: e.x, z: e.z };
        e = nearest(from.x, from.z, 6, hit);
      }
      for (const h of hit) damage(h, 14 + 6 * L);
      if (hit.length) { audio.play('zap'); S.cd.chain = Math.max(S.cd.chain, 0.2); } else S.cd.chain = 0.2;
    }
  }

  // Player bullets
  const xr = lv('explosive');
  for (let i = S.bullets.length - 1; i >= 0; i--) {
    const b = S.bullets[i];
    b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
    let dead = b.life <= 0;
    for (const e of S.enemies) {
      if (dead) break;
      if (e.hp <= 0 || b.hit.includes(e)) continue;
      const dx = e.x - b.x, dz = e.z - b.z;
      if (dx * dx + dz * dz > (ET[e.type].r + 0.3) ** 2) continue;
      b.hit.push(e);
      damage(e, b.dmg, b.vx * 0.12, b.vz * 0.12);
      if (xr) explode(b.x, b.z, 1.3 + 0.5 * xr, b.dmg * 0.6);
      const next = b.bounce > 0 && nearest(b.x, b.z, 9, b.hit);
      if (next) {
        b.bounce--;
        const a = Math.atan2(next.x - b.x, next.z - b.z);
        b.vx = Math.sin(a) * 22; b.vz = Math.cos(a) * 22; b.life = 0.8;
      } else dead = true;
    }
    if (dead) S.bullets.splice(i, 1);
  }

  // Enemies
  const speedUp = 1 + Math.min(0.5, diffT() / 600);
  for (const e of S.enemies) {
    const d = ET[e.type];
    const dx = p.x - e.x, dz = p.z - e.z, dist = Math.hypot(dx, dz) || 1;
    e.t += dt; e.flash -= dt; e.orb -= dt;
    e.scale = Math.min(1, e.scale + dt * 4);
    e.face = Math.atan2(dx, dz);
    let sp = d.spd * speedUp;
    if (e.type === 'spit') {
      if (dist < 6) sp *= -0.6; else if (dist < 9) sp = 0;
      e.atk -= dt;
      if (e.atk <= 0 && dist < 14) {
        e.atk = 2.6;
        S.eb.push({ x: e.x, z: e.z, vx: (dx / dist) * 7, vz: (dz / dist) * 7, life: 4, dmg: 9 });
      }
    } else if (e.type === 'boss' && e.hp > 0) {
      bossTurn(S,e,dt,spawn,audio);
      const id = worldAt(S.stage).id;
      if (id === 'grove' && e.volley) sp = 0;
      if (id === 'ice' && dist < 10) {
        e.x += Math.cos(e.face)*sp*dt;
        e.z -= Math.sin(e.face)*sp*dt;
        sp *= .3;
      }
    }
    e.x += ((dx / dist) * sp + e.kx) * dt; e.z += ((dz / dist) * sp + e.kz) * dt;
    const damp = Math.exp(-8 * dt);
    e.kx *= damp; e.kz *= damp;
    const el = Math.hypot(e.x, e.z);
    if (el > R - 0.5) { e.x *= (R - 0.5) / el; e.z *= (R - 0.5) / el; }
    if (dist < d.r + 0.5) hurtPlayer(d.dmg, e.type === 'boss');
  }
  // Keep the crowd from stacking into one point.
  const E = S.enemies;
  for (let i = 0; i < E.length; i++) {
    const a = E[i], ra = ET[a.type].r;
    for (let j = i + 1; j < E.length; j++) {
      const b = E[j], dx = b.x - a.x, dz = b.z - a.z, min = ra + ET[b.type].r;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), push = ((min - d) / d) * 0.5;
      const wa = a.type === 'boss' ? 0 : b.type === 'boss' ? 2 : 1, wb = 2 - wa;
      a.x -= dx * push * wa; a.z -= dz * push * wa;
      b.x += dx * push * wb; b.z += dz * push * wb;
    }
  }
  if (S.enemies.some((e) => e.hp <= 0)) S.enemies = S.enemies.filter((e) => e.hp > 0);

  for (let i = S.eruptions.length-1; i >= 0; i--) {
    const zone = S.eruptions[i];
    if ((zone.delay -= dt) > 0) continue;
    S.eruptions.splice(i,1);
    if (Math.hypot(zone.x-p.x,zone.z-p.z) <= zone.r) hurtPlayer(18, true);
    burst(zone.x,.6,zone.z,EMBER,18,5);
    ring(zone.x,zone.z,zone.r,EMBER,.3);
  }

  // Enemy bullets
  for (let i = S.eb.length - 1; i >= 0; i--) {
    const b = S.eb[i];
    b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
    const hit = (b.x - p.x) ** 2 + (b.z - p.z) ** 2 < 0.45;
    if (hit) hurtPlayer(b.dmg, !!b.kind);
    if (hit || b.life <= 0 || Math.hypot(b.x, b.z) > R) S.eb.splice(i, 1);
  }

  // Pickups
  const mr2 = magnetR() ** 2;
  for (let i = S.picks.length - 1; i >= 0; i--) {
    const k = S.picks[i];
    k.t += dt;
    const dx = p.x - k.x, dz = p.z - k.z, d2 = dx * dx + dz * dz;
    if (d2 < mr2) k.pull = true;
    if (k.pull) {
      const d = Math.sqrt(d2) || 1, v = Math.min(d, (k.fast ? 60 : pSpeed() + 9) * dt);
      k.x += (dx / d) * v; k.z += (dz / d) * v;
    }
    if (d2 > 0.6) continue;
    S.picks.splice(i, 1);
    if (k.type === 'gem') {
      S.xp += k.v * (1 + 0.06 * sh('xp'));
      audio.gem();
      while (S.xp >= S.xpNext) {
        S.xp -= S.xpNext; S.lvl++; S.pendingLv++;
        S.xpNext = 3 + S.lvl * 3 + Math.floor(S.lvl * S.lvl * 0.35);
      }
    } else if (k.type === 'coin') { S.coins += k.v; audio.play('coin'); } else {
      p.hp = Math.min(p.maxHp, p.hp + 25);
      pop(p.x, p.z, '+25', '#7dff9a', 20);
      audio.play('heal');
    }
  }

  // Let collected hearts heal first so they can save the skill for later.
  tryBloom();

  // Short-lived effects
  for (let i = S.parts.length - 1; i >= 0; i--) {
    const q = S.parts[i];
    q.vy -= 18 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    if (q.y < 0.08) { q.y = 0.08; q.vy *= -0.4; q.vx *= 0.6; q.vz *= 0.6; }
    if ((q.life -= dt) <= 0) S.parts.splice(i, 1);
  }
  for (let i = S.rings.length - 1; i >= 0; i--) if ((S.rings[i].life -= dt) <= 0) S.rings.splice(i, 1);
  for (let i = S.zaps.length - 1; i >= 0; i--) if ((S.zaps[i].life -= dt) <= 0) S.zaps.splice(i, 1);

  if (S.pendingLv > 0 && S.mode === 'play') openLevelUp();
}

// ---------- Drawing ----------
const HOT = new THREE.Color(4, 4, 4), WARM = new THREE.Color(1.7, 1.7, 1.7);
const GEMS = [new THREE.Color(0.3, 1.5, 1.9), new THREE.Color(0.4, 1.8, 0.5), new THREE.Color(1.8, 0.4, 1.7), new THREE.Color(2, 1.5, 0.3)];
const C_BOLT = new THREE.Color(0.45, 2.8, 4), C_EBOLT = new THREE.Color(2.2, 0.35, 1.2);
const C_BLADE = new THREE.Color(0.5, 1.9, 2.3), C_ZAP = new THREE.Color(1.4, 1.9, 2.6);
const CYAN = new THREE.Color('#12cfff'), PINK = new THREE.Color('#ff1574'), GOLD = new THREE.Color('#ffaf15');
const LILAC = new THREE.Color('#be77ff'), STAR = new THREE.Color(3,1.6,0.42);
const EMBER = new THREE.Color(2.5,.29,.04);
const _v = new THREE.Vector3();

function draw(real) {
  setArena(S.stage);
  const p = S.p;
  const isFairy = fairy.root.visible;
  if (isFairy) fairy.animate(S.t, p.moving, Math.max(0, 1 - (S.t-S.lastShot)*5) ** 2,
    { bloomAge: S.t - S.bloomAt, noflash: save.noflash });

  player.position.set(p.x, p.moving ? Math.abs(Math.sin(p.walk)) * 0.08 : 0, p.z);
  player.rotation.y = p.face;
  const sq = p.squash * 0.25;
  player.scale.set(1.15 * (1 + sq), 1.15 * (1 - sq), 1.15 * (1 + sq));
  legL.rotation.x = p.moving ? Math.sin(p.walk) * 0.7 : 0;
  legR.rotation.x = p.moving ? -Math.sin(p.walk) * 0.7 : 0;
  const tint = save.noflash ? 0.3 : 1;
  fairy.material.uniforms.hurt.value = p.ifr > 0 ? tint : 0;
  playerMat.emissive.setHex(p.ifr > 0 ? 0x9f3042 : 0x000000);
  playerMat.emissiveIntensity = tint;
  marker.position.set(p.x,0.045,p.z);
  marker.material.color.setHex(p.ifr > 0 ? 0xff597b : isFairy ? 0xfcb2ff : 0x71fcff);

  for (const k in I) I[k].begin();
  for (const zone of S.eruptions) {
    const {x,z,r,delay} = zone;
    I.warning.add(x,.08,z,0,r,1,r,EMBER);
    const inner = r*(1-delay/1.25);
    I.warning.add(x,.09,z,0,inner,1,inner,STAR);
    I.glow.add(x,.07,z,0,2*r,1,2*r,PINK);
  }
  I.shade.add(p.x,0.025,p.z,0,2.2,1,1.8);
  I.glow.add(p.x,0.035,p.z,0,3.3,1,3.3,_c.copy(isFairy ? LILAC : CYAN).multiplyScalar(0.27));
  const flashCol = save.noflash ? WARM : HOT;
  for (const e of S.enemies) {
    const s = e.scale, col = e.flash > 0 ? flashCol : WHITE;
    const diameter = s * ET[e.type].r * 3.4;
    I.shade.add(e.x,0.028,e.z,0,diameter,1,diameter);
    if (e.type === 'slime') {
      const w = Math.sin(e.t * 8) * 0.12;
      I.slime.add(e.x, 0, e.z, e.face, s * (1 - w * 0.6), s * (1 + w), s * (1 - w * 0.6), col);
    } else if (e.type === 'bat') {
      const y = 1.1 + Math.sin(e.t*9)*0.18, flap = Math.sin(e.t*18)*0.8;
      const x = Math.cos(e.face)*s*0.24, z = -Math.sin(e.face)*s*0.24;
      I.bat.add(e.x,y,e.z,e.face,s,s,s,col);
      I.wingL.add(e.x+x,y,e.z+z,e.face,s,s,s,col,0,flap);
      I.wingR.add(e.x-x,y,e.z-z,e.face,s,s,s,col,0,-flap);
    } else if (e.type === 'golem') {
      I.golem.add(e.x, Math.abs(Math.sin(e.t * 4)) * 0.1, e.z, e.face + Math.sin(e.t * 4) * 0.12, s, s, s, col);
    } else if (e.type === 'boss') {
      const w = Math.sin(e.t * 3) * 0.04;
      I.boss.add(e.x, Math.abs(Math.sin(e.t * 3)) * 0.2, e.z, e.face, s * (1 + w), s * (1 - w), s * (1 + w), col);
    } else {
      const w = e.atk < 0.4 ? 0.25 : Math.sin(e.t * 5) * 0.05;
      I.spit.add(e.x, 0, e.z, e.face, s * (1 + w), s * (1 - w), s * (1 + w), col);
    }
  }
  for (const k of S.picks) {
    const y = 0.5 + Math.sin(k.t * 3) * 0.12;
    const tint = k.type === 'coin' ? GOLD : k.type === 'heart' ? PINK : CYAN;
    I.glow.add(k.x,0.06,k.z,0,1.45,1,1.45,_c.copy(tint).multiplyScalar(0.46));
    if (k.type === 'gem') {
      const c = k.v >= 20 ? 3 : k.v >= 5 ? 2 : k.v >= 3 ? 1 : 0;
      I.gem.add(k.x, y, k.z, k.t * 2, 1.15 + c * 0.2, undefined, undefined, GEMS[c]);
    } else if (k.type === 'coin') I.coin.add(k.x, y, k.z, k.t * 3, 1);
    else I.heart.add(k.x, y + 0.1, k.z, k.t * 2, 1.3 + Math.sin(k.t * 6) * 0.12);
  }
  for (const b of S.bullets) {
    const a = Math.atan2(b.vx,b.vz);
    I.bolt.add(b.x,0.9,b.z,a,1,1,1,isFairy ? STAR : C_BOLT);
    I.glow.add(b.x-b.vx*0.017,0.88,b.z-b.vz*0.017,a,0.78,1,2.25,isFairy ? LILAC : CYAN);
  }
  for (const b of S.eb) {
    const thorn = b.kind === 'grove' || b.kind === 'ice';
    const ember = b.kind === 'lava';
    I.ebolt.add(b.x,.8,b.z,Math.atan2(b.vx,b.vz),thorn ? .8 : 1,1,thorn ? 1.8 : 1,ember ? STAR : C_EBOLT);
    I.glow.add(b.x,.79,b.z,0,1.8,1,1.8,ember ? EMBER : PINK);
  }
  if (lv('orbit')) {
    const n = lv('orbit') + 1;
    for (let k = 0; k < n; k++) {
      const a = S.orbitA + (k / n) * TAU;
      const x = p.x+Math.sin(a)*2.7, z = p.z+Math.cos(a)*2.7;
      I.blade.add(x,0.9,z,-S.orbitA*5,1.2,1.2,1.2,C_BLADE);
      I.glow.add(x,0.88,z,0,1.8,1,1.8,CYAN);
    }
  }
  for (const q of S.parts) {
    const s = q.s * (q.life / q.max);
    I.part.add(q.x, q.y, q.z, q.life * 9, s, s, s, q.color, q.life * 7);
  }
  for (const z of S.zaps) {
    const dx = z.bx - z.ax, dz = z.bz - z.az, len = Math.hypot(dx, dz) || 1, nx = dz / len, nz = -dx / len;
    const pts = [[z.ax, z.az], [z.ax + dx / 3 + nx * z.o1, z.az + dz / 3 + nz * z.o1],
      [z.ax + (dx * 2) / 3 + nx * z.o2, z.az + (dz * 2) / 3 + nz * z.o2], [z.bx, z.bz]];
    for (let i = 0; i < 3; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      I.zap.add((x0 + x1) / 2, 1.1, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), 0.14, 0.14, Math.hypot(x1 - x0, z1 - z0), C_ZAP);
    }
  }
  for (const r of S.rings) {
    const k = 1 - r.life / r.max, rad = r.r * (0.25 + 0.75 * Math.sqrt(k));
    I.ring.add(r.x, 0.12, r.z, 0, rad, 1, rad, _c.copy(r.color).multiplyScalar(1 - k));
  }
  for (const k in I) I[k].end();

  // Camera follows the player. Shake decays on real time.
  trauma = Math.max(0, trauma - real * 1.4);
  shakeT += real * 34;
  const shake = trauma * trauma * save.shake * 0.7;
  const f = Math.min(1, real * 7);
  cam.x += (p.x - cam.x) * f; cam.z += (p.z - cam.z) * f;
  // Give portrait players more warning when enemies approach from the sides.
  const distance = clamp(0.8 / camera.aspect, 1, 1.35);
  camera.position.set(cam.x + Math.sin(shakeT * 1.7) * shake, 15 * distance, cam.z + 10 * distance + Math.sin(shakeT * 2.3) * shake);
  camera.lookAt(cam.x, 0.8, cam.z);
  sun.position.set(cam.x + 9, 16, cam.z + 7);
  sun.target.position.set(cam.x, 0, cam.z);

  // DOM effects
  const W = window.innerWidth, H = window.innerHeight;
  for (const n of nums) {
    if (n.life <= 0) continue;
    n.life -= real; n.y += real * 1.6;
    if (n.life <= 0) { n.el.style.display = 'none'; continue; }
    _v.set(n.x, n.y, n.z).project(camera);
    n.el.style.transform = `translate(${((_v.x * 0.5 + 0.5) * W).toFixed(0)}px,${((-_v.y * 0.5 + 0.5) * H).toFixed(0)}px) translate(-50%,-50%)`;
    n.el.style.opacity = Math.min(1, n.life * 4);
  }
  hurtA = Math.max(0, hurtA - real * 2.5);
  $('#hurt').style.opacity = hurtA * (save.noflash ? 0.35 : 1);
  if (bannerT > 0 && (bannerT -= real) <= 0) $('#banner').classList.remove('on');

  intensity += (clamp(S.mode === 'play' ? S.enemies.length / 70 + (S.enemies.some((e) => e.type === 'boss') ? 0.5 : 0) : 0, 0, 1) - intensity) * Math.min(1, real * 1.5);
  audio.intensity = intensity;
  renderer.render(scene, camera);
}

// ---------- HUD and screens ----------
const hud = {};
function setTxt(id, v) { if (hud[id] !== v) { hud[id] = v; $(id).textContent = v; } }
function setBar(id, v) { v = clamp(v, 0, 1).toFixed(3); if (hud[id] !== v) { hud[id] = v; $(id + ' > i').style.transform = `scaleX(${v})`; } }
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function updateHud() {
  const p = S.p;
  setBar('#hp', p.hp / p.maxHp);
  setTxt('#hpTxt', `${Math.ceil(p.hp)} / ${p.maxHp}`);
  if (S.bloomAt !== null) {
    const elapsed = S.t - S.bloomAt;
    setBar('#bloomBar', elapsed / BLOOM.cooldown);
    setTxt('#bloomTime', elapsed >= BLOOM.cooldown ? 'Sẵn sàng' : `${Math.ceil(BLOOM.cooldown - elapsed)}s`);
  }
  setBar('#xp', S.xp / S.xpNext);
  setTxt('#lvl', `Cấp ${S.lvl}`);
  setTxt('#timer', `${stageName(S.stage)} · ${isBossStage(S.stage) ? 'TRÙM' : fmt(Math.ceil(Math.max(0, STAGE_T - S.st)))}`);
  setTxt('#kills', S.kills);
  setTxt('#coins', save.coins + S.coins - S.banked);
  const boss = S.enemies.find((e) => e.type === 'boss');
  $('#bossWrap').classList.toggle('on', !!boss);
  if (boss) {
    setTxt('#bossWrap span', worldAt(S.stage).boss);
    setBar('#boss', boss.hp / boss.max);
  }
}
function renderIcons() {
  $('#bloom').hidden = S.bloomAt === null;
  setTxt('#bloomName', BLOOM.name);
  $('#icons').innerHTML = UPG.filter((u) => lv(u.id)).map((u) => `<b title="${u.name}">${icon(u.id)}${lv(u.id)}</b>`).join('');
}
function show(id) {
  for (const o of ['menu', 'levelup', 'stageClear']) $('#' + o).classList.toggle('on', o === id);
  $('#hud').classList.toggle('on', S.mode !== 'title' && S.mode !== 'over');
}

function renderShop() {
  $('#best').textContent = save.bestStage ? stageName(save.bestStage - 1) : '—';
  $('#best').parentElement.title = `Màn xa nhất · ${save.bestKills} hạ gục`;
  $('#shop').innerHTML = `<header>${icon('coin')} ${save.coins} xu</header>` +
    SHOP.map((it) => {
      const l = sh(it.id), max = l >= SHOP_MAX, cost = shopCost(l);
      return `<div class="item">${icon(it.id)}
        <span class="n">${it.name}<small>${it.desc}</small>
          <span class="pips" aria-label="Cấp ${l} trên ${SHOP_MAX}">${'<i class="lit"></i>'.repeat(l)}${'<i></i>'.repeat(SHOP_MAX-l)}</span></span>
        <button data-buy="${it.id}" ${max || save.coins < cost ? 'disabled' : ''}>${max ? 'TỐI ĐA' : icon('coin') + cost}</button></div>`;
    }).join('');
}
$('#shop').addEventListener('click', (ev) => {
  const id = ev.target.closest('[data-buy]')?.dataset.buy;
  if (!id) return;
  const cost = shopCost(sh(id));
  if (S.mode !== 'shop' || sh(id) >= SHOP_MAX || save.coins < cost) return;
  save.coins -= cost;
  save.shop[id] = sh(id) + 1;
  // Max health is fixed when a run starts, so a mid-run purchase has to be applied by hand.
  if (id === 'hp') { S.p.maxHp += 15; S.p.hp += 15; }
  persist();
  audio.play('coin');
  updateHud();
  renderShop();
});

function start() {
  if (S.mode !== 'title' && S.mode !== 'over') return;
  audio.init();
  audio.setPaused(false);
  newRun('play');
  for (const n of nums) { n.life = 0; n.el.style.display = 'none'; }
  bannerT = 0;
  $('#banner').classList.remove('on');
  trauma = 0; hurtA = 0; stopUntil = 0;
  save.bestStage = Math.max(save.bestStage, 1);
  persist();
  updateHud();
  renderIcons();
  show(null);
  banner(`MÀN ${stageName(0)} · ${worldAt(0).name.toUpperCase()}`);
}

function endStage() {
  S.clearing = true;
  S.clearT = 1.5;
  for (const e of S.enemies) burst(e.x, 0.6 + (ET[e.type].y || 0), e.z, ET[e.type].color, 5);
  S.enemies.length = 0;
  S.eb.length = 0;
  S.eruptions.length = 0;
  for (const k of S.picks) k.pull = k.fast = true;
  S.p.ifr = Math.max(S.p.ifr, 2);
  if (!isBossStage(S.stage)) banner(`QUA MÀN ${stageName(S.stage)}`);
}
function openStageClear() {
  const p = S.p, bonus = stageBonus(S.stage), heal = Math.min(p.maxHp - p.hp, Math.round(p.maxHp * 0.15));
  S.coins += bonus;
  bank();
  p.hp += heal;
  const unlocked = roster.unlockStage(S.stage);
  persist();
  S.mode = 'shop';
  audio.play('level');
  $('#clearSub').textContent = `Thưởng +${bonus} xu${heal > 0 ? ` · hồi ${Math.round(heal)} máu` : ''}`;
  $('#clearTitle').textContent = `Qua màn ${stageName(S.stage)}`;
  const notice = $('#unlockNotice');
  notice.hidden = !unlocked.length;
  notice.textContent = unlocked.length ? `Mở khóa nhân vật mới: ${unlocked.join(', ')}` : '';
  const next = S.stage + 1;
  const hint = isBossStage(next) ? ' · Trùm' : next % 5 === 0 ? ' · ' + worldAt(next).name : '';
  $('#next').lastElementChild.textContent = `Màn ${stageName(next)}${hint}`;
  renderShop();
  updateHud();
  show('stageClear');
  $('#next').focus();
}
function nextStage() {
  if (S.mode !== 'shop') return;
  S.stage++;
  S.st = 0; S.clearing = false; S.bossUp = false; S.spawnT = 0.8;
  S.p.ifr = Math.max(S.p.ifr, 1);
  save.bestStage = Math.max(save.bestStage, S.stage + 1);
  persist();
  S.mode = 'play';
  updateHud();
  show(null);
  banner(`MÀN ${stageName(S.stage)}` + (S.stage % 5 === 0 ? ' · ' + worldAt(S.stage).name.toUpperCase() : ''));
}

function gameOver(quit = false) {
  if (S.mode === 'over') return;
  S.mode = 'over';
  playerMat.emissive.setHex(0);
  fairy.material.uniforms.hurt.value = 0;
  legL.rotation.x = legR.rotation.x = 0;
  const record = S.stage > 0 && S.stage + 1 > S.prevBest;
  bank();
  save.best = Math.max(save.best, S.t);
  save.bestKills = Math.max(save.bestKills, S.kills);
  persist();
  audio.intensity = intensity = 0;
  audio.play('over');
  $('#menu h1').style.display = 'none';
  $('#results').hidden = false;
  $('#results h2').textContent = quit ? 'Đã bỏ lượt' : 'Bạn đã gục ngã';
  $('#stats').innerHTML = `<div><b>${stageName(S.stage)}</b><small>Màn</small></div><div><b>${S.kills}</b><small>Hạ gục</small></div>
    <div><b>${S.lvl}</b><small>Cấp</small></div><div><b>+${S.coins}</b><small>Xu</small></div>`;
  $('#record').textContent = record ? '★ KỶ LỤC MỚI ★' : `Kỷ lục: màn ${stageName(save.bestStage - 1)}`;
  $('#start').lastElementChild.textContent = 'Chơi lại';
  renderShop();
  show('menu');
}

let choices = [];
function openLevelUp() {
  const pool = UPG.filter((u) => lv(u.id) < u.max);
  if (!pool.length) { S.pendingLv = 0; S.p.hp = Math.min(S.p.maxHp, S.p.hp + 30); return; }
  choices = [];
  while (choices.length < 3 && pool.length) choices.push(pool.splice(Math.floor(rand(pool.length)), 1)[0]);
  S.mode = 'levelup';
  audio.play('level');
  $('#levelup .sub').textContent = `Cấp ${S.lvl - S.pendingLv + 1}`;
  $('#cards').innerHTML = choices.map((u, i) => `<button class="card" data-i="${i}">
    ${icon(u.id)}<div class="nm">${u.name}</div>
    <div class="lv">${lv(u.id) ? `Cấp ${lv(u.id)} → ${lv(u.id) + 1}` : 'MỚI'}</div>
    <div class="ds">${u.desc}</div><div class="key">Phím ${i + 1}</div></button>`).join('');
  show('levelup');
}
function choose(i) {
  const u = choices[i];
  if (S.mode !== 'levelup' || !u) return;
  choices = [];
  S.up[u.id] = lv(u.id) + 1;
  if (u.id === 'vital') { S.p.maxHp += 20; S.p.hp = Math.min(S.p.maxHp, S.p.hp + 20); }
  audio.play('pick');
  renderIcons();
  S.pendingLv--;
  S.mode = 'play';
  S.p.ifr = Math.max(S.p.ifr, 0.5);
  if (S.pendingLv > 0) openLevelUp(); else show(null);
}
$('#cards').addEventListener('click', (ev) => {
  const c = ev.target.closest('.card');
  if (c) choose(+c.dataset.i);
});

const pause = $('#pause');
function openSettings(inGame) {
  pause.classList.toggle('options', !inGame);
  $('#pause h2').textContent = inGame ? 'Tạm dừng' : 'Cài đặt';
  pause.showModal();
}
function setPause(on) {
  if (on && S.mode === 'play') {
    S.mode = 'pause';
    audio.setPaused(true);
    openSettings(true);
  } else if (!on && S.mode === 'pause') {
    pause.close();
    S.mode = 'play';
    audio.setPaused(false);
  }
}
pause.addEventListener('close', () => { if (!pause.open) setPause(false); });
// A closed dialog hands focus back to the button that opened it; on the menu, send it to Play so Enter starts a run.
const focusStart = () => { if (S.mode === 'title' || S.mode === 'over') $('#start').focus(); };
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('close', focusStart));
document.querySelectorAll('dialog .close').forEach(btn => {
  btn.addEventListener('click', () => { btn.closest('dialog').close(); focusStart(); });
});
$('#next').addEventListener('click', nextStage);
$('#helpBtn').addEventListener('click', () => $('#guide').showModal());
$('#options').addEventListener('click', () => openSettings(false));
$('#start').addEventListener('click', start);
$('#pauseBtn').addEventListener('click', () => setPause(true));
$('#resume').addEventListener('click', () => setPause(false));
$('#quit').addEventListener('click', () => { if (S.mode === 'pause') { pause.close(); audio.setPaused(false); gameOver(true); } });
$('#vol').value = save.vol; $('#shake').value = save.shake; $('#noflash').checked = save.noflash;
$('#vol').addEventListener('input', (e) => { save.vol = +e.target.value; audio.setVol(save.vol); persist(); });
$('#shake').addEventListener('input', (e) => { save.shake = +e.target.value; persist(); });
$('#noflash').addEventListener('change', (e) => { save.noflash = e.target.checked; persist(); });

window.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) {
    if (e.code === 'KeyP' && !e.repeat) setPause(false);
    return;
  }
  if (e.target.closest?.('button') && (e.code === 'Enter' || e.code === 'Space')) return;
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    // Don't let the opening Escape also dismiss the native dialog.
    e.preventDefault();
    setPause(true);
  }
  else if (e.code === 'Enter' && (S.mode === 'title' || S.mode === 'over')) start();
  else if (e.code === 'Enter' && S.mode === 'shop') nextStage();
  else if (S.mode === 'levelup' && /^(Digit|Numpad)[1-3]$/.test(e.code)) choose(+e.code.slice(-1) - 1);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); stick.on = false; $('#stick').style.display = 'none'; });
document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true); });

const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => {
  if (S.mode !== 'play' || stick.on) return;
  Object.assign(stick, { on: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
  canvas.setPointerCapture(e.pointerId);
  const el = $('#stick');
  el.style.display = 'block'; el.style.left = e.clientX + 'px'; el.style.top = e.clientY + 'px';
  el.firstElementChild.style.transform = '';
});
canvas.addEventListener('pointermove', (e) => {
  if (!stick.on || e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
  const d = Math.hypot(dx, dy), max = 50;
  if (d > max) { dx *= max / d; dy *= max / d; }
  stick.x = dx / max; stick.y = dy / max;
  $('#stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
});
const endStick = (e) => {
  if (e.pointerId !== stick.id) return;
  stick.on = false;
  $('#stick').style.display = 'none';
};
canvas.addEventListener('pointerup', endStick);
canvas.addEventListener('pointercancel', endStick);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  if (!$('#roster').open) renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- Boot ----------
newRun('title');
$('#start').disabled = false;
renderShop();
show('menu');

const timer = new THREE.Timer();
timer.connect(document);
renderer.setAnimationLoop(() => {
  timer.update();
  const real = clamp(timer.getDelta(), 0, 0.05);
  if (S.mode === 'title' || S.mode === 'over') return roster.drawPreview(real);
  const dt = performance.now() < stopUntil ? real * 0.05 : real;
  if (S.mode === 'play') { update(dt); updateHud(); }
  if (S.mode !== 'over') draw(real);
});

// Read-only handle for automated playtests and console debugging.
window.__game = { DIFF, get S() { return S; }, get trauma() { return trauma; }, save, renderer, scene, audio };
