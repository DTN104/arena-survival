import * as THREE from 'three';
import { icon } from './icons.js';

// Only the menu can open this dialog. Borrow the game canvas and the actual
// meshes while the arena is idle, so previews need no second WebGL context.
export function setupRoster(renderer, heroes, save, persist, unlockHint) {
  const dialog = document.querySelector('#roster');
  const preview = document.querySelector('#preview');
  const choices = dialog.querySelector('#heroes');
  const select = dialog.querySelector('#selectHero');
  const skill = dialog.querySelector('#heroSkill');
  const rotate = dialog.querySelector('#autoRotate');
  const canvas = renderer.domElement;
  const stage = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20,1,2,20);
  camera.position.set(0,1.98,8.95);
  camera.lookAt(0,1.37,0);
  const key = new THREE.DirectionalLight(0xfff0dd, 2.05);
  key.position.set(3,5,5);
  const rim = new THREE.DirectionalLight(0x63dfff, 2.9);
  rim.position.set(-3,2,-4);
  stage.add(key, rim, new THREE.HemisphereLight(0xf2ecff,0xe18ec9,1.7));
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.86,0.91,0.065,64),
    new THREE.MeshStandardMaterial({ color: 0x372268 }));
  pedestal.position.y = -0.06;
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.86,0.008,8,72),
    new THREE.MeshBasicMaterial({ color: 0xe5bcff, toneMapped: false }));
  rimRing.rotation.x = Math.PI/2;
  stage.add(pedestal,rimRing);

  const pixelRatio = renderer.getPixelRatio();
  const starter = heroes.find(hero => hero.unlock === null);
  const parent = starter.model.parent;
  const isOpen = hero => hero.unlock === null || save.heroes.includes(hero.id);

  // Old saves only recorded the selected hero. Reaching a stage isn't a clear.
  if (!Array.isArray(save.heroes)) save.heroes = [];
  const available = heroes.filter(isOpen).map(hero => hero.id);
  const selected = available.includes(save.hero) ? save.hero : starter.id;
  if (save.hero !== selected || available.length !== save.heroes.length ||
      available.some((id, i) => save.heroes[i] !== id)) {
    save.heroes = available;
    save.hero = selected;
    persist();
  }

  let current, dragId = null, lastX = 0, angle = 0, time = 0, spinning = false;
  function setSpin(on) {
    spinning = on;
    rotate.setAttribute('aria-pressed', String(on));
  }

  const buttons = heroes.map(hero => {
    const button = document.createElement('button');
    button.dataset.hero = hero.id;
    button.addEventListener('click', () => previewHero(hero));
    choices.append(button);
    return button;
  });

  function renderChoices() {
    heroes.forEach((hero, i) => {
      const locked = !isOpen(hero);
      buttons[i].classList.toggle('locked', locked);
      buttons[i].innerHTML = `<span>${locked ? icon('lock') : ''}${hero.name}</span>
        <small>${locked ? unlockHint(hero.unlock.stage) : hero.desc}</small>`;
    });
  }

  function previewHero(hero) {
    current = hero;
    angle = 0;
    heroes.forEach((entry, i) => {
      entry.model.visible = entry === hero;
      buttons[i].setAttribute('aria-pressed', String(entry === hero));
    });
    select.disabled = !isOpen(hero);
    select.textContent = select.disabled ? 'Chưa mở khóa' : 'Chọn';
    skill.hidden = !hero.skill;
    if (hero.skill) {
      skill.querySelector('b').textContent = hero.skill.name;
      skill.querySelector('span').textContent = hero.skill.desc;
    }
    resize();
  }

  function restoreSelection() {
    previewHero(heroes.find(hero => hero.id === save.hero));
    document.querySelector('#heroName').textContent = 'Nhân vật · ' + current.name;
  }
  renderChoices();
  restoreSelection();

  // The stage-clear handler persists these IDs together with the stage rewards.
  function unlockStage(stageIndex) {
    const earned = heroes.filter(hero => hero.unlock?.stage === stageIndex && !isOpen(hero));
    if (earned.length) {
      save.heroes.push(...earned.map(hero => hero.id));
      renderChoices();
    }
    return earned.map(hero => hero.name);
  }

  function resize() {
    if (!dialog.open) return;
    const w = preview.clientWidth, h = preview.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h);
  }
  window.addEventListener('resize', resize);
  document.querySelector('#characters').addEventListener('click', () => {
    angle = 0;
    for (const hero of heroes) stage.add(hero.model);
    preview.append(canvas);
    dialog.showModal();
    resize();
    renderer.setPixelRatio(2);
  });
  rotate.addEventListener('click', () => setSpin(!spinning));
  dialog.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    setSpin(false);
    angle += (e.key === 'ArrowRight' ? 1 : -1) * Math.PI / 12;
  });
  canvas.addEventListener('pointerdown', e => {
    if (!dialog.open || dragId !== null) return;
    setSpin(false);
    canvas.setPointerCapture(e.pointerId);
    dragId = e.pointerId;
    lastX = e.clientX;
  });
  canvas.addEventListener('pointermove', e => {
    if (dragId !== e.pointerId) return;
    angle += (e.clientX-lastX) * Math.PI*2 / preview.clientWidth;
    lastX = e.clientX;
  });
  canvas.addEventListener('lostpointercapture', () => { dragId = null; });
  select.addEventListener('click', () => {
    if (!isOpen(current)) return;
    save.hero = current.id;
    persist();
    dialog.close();
  });
  dialog.addEventListener('close', () => {
    restoreSelection();
    setSpin(false);
    dragId = null;
    for (const { model } of heroes) {
      model.rotation.y = 0;
      parent.add(model);
    }
    document.body.prepend(canvas);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(innerWidth,innerHeight);
  });

  function drawPreview(dt) {
    if (!dialog.open) return;
    time += dt;
    if (spinning) angle += dt * Math.PI / 4;
    current.model.rotation.y = angle;
    current.animate?.(time,false,0,{ preview: true, noflash: save.noflash });
    renderer.render(stage,camera);
  }
  return { drawPreview, unlockStage };
}
