import * as THREE from 'three';

// Paint once and reuse the same flower and rising motes in the arena and roster.
function texture(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.translate(size / 2, size / 2);
  paint(ctx);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function flower(ctx) {
  const halo = ctx.createRadialGradient(0,0,44,0,0,255);
  halo.addColorStop(0, '#ac56ff00');
  halo.addColorStop(.6, '#eb43a767');
  halo.addColorStop(1, '#d160ff00');
  ctx.fillStyle = halo;
  ctx.fillRect(-256,-256,512,512);
  ctx.shadowColor = '#ff5cb5';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = '#ffb3ed';
  for (const r of [192,204]) {
    ctx.lineWidth = r === 192 ? 2 : 5;
    ctx.beginPath();
    ctx.arc(0,0,r,0,2*Math.PI);
    ctx.stroke();
  }
  const petal = ctx.createLinearGradient(0,-55,0,-228);
  petal.addColorStop(0,'#ab48ff00');
  petal.addColorStop(.72,'#ff5cab99');
  petal.addColorStop(1,'#fff7ef');
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffe8ff';
  for (let i=0; i<8; i++) {
    ctx.rotate(Math.PI/4);
    ctx.fillStyle = petal;
    ctx.beginPath();
    ctx.moveTo(0,-52);
    ctx.bezierCurveTo(-90,-115,-36,-163,0,-229);
    ctx.bezierCurveTo(36,-163,90,-115,0,-52);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff9da';
    ctx.fill(new Path2D('M0 -118 L7 -148 L0 -185 L-7 -148 Z M0 -240 l5 -6 -5 -7 -5 7 Z'));
    ctx.rotate(Math.PI/8);
    ctx.fill(new Path2D('M0 -161 Q3 -199 22 -204 Q3 -209 0 -232 Q-3 -209 -22 -204 Q-3 -199 0 -161'));
    ctx.rotate(-Math.PI/8);
  }
}

export function buildBloom() {
  const root = new THREE.Group();
  root.name = 'Healing Bloom';
  root.visible = false;
  const seal = new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({ map: texture(512,flower), transparent: true,
      toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  root.add(seal);
  const motes = ['M-6 -24 H6 V-6 H24 V6 H6 V24 H-6 V6 H-24 V-6 H-6 Z',
    'M0 -30 Q2 -3 19 0 Q2 3 0 30 Q-2 3 -19 0 Q-2 -3 0 -30'].map((path,i) =>
    new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false,
      map: texture(64, ctx => {
        ctx.shadowColor = i ? '#ff69bb' : '#30ffa0';
        ctx.shadowBlur = 9;
        ctx.fillStyle = i ? '#ffdefa' : '#9affd6';
        ctx.fill(new Path2D(path));
      }) }));
  for (let i=0; i<15; i++) root.add(new THREE.Sprite(motes[i%3 ? 1 : 0]));

  function animate(age, preview, noflash) {
    root.visible = age < 2;
    if (!root.visible) return 0;
    const open = 1 - Math.pow(1 - Math.min(1,age/.55),3);
    const fade = Math.min(1,(2-age)/.65);
    const strength = open * fade;
    seal.scale.setScalar((preview ? 2.1 : 5.4)*(.38+.62*open));
    seal.rotation.y = age*.48;
    seal.material.opacity = strength*(noflash ? .38 : .92);
    for (const m of motes) m.opacity = strength*(noflash ? .55 : 1);
    for (let i=0; i<15; i++) {
      const sprite = root.children[i+1];
      const phase = (age*.63+i*.37)%1;
      const a = i*2.4 + age*.85;
      const r = (preview ? .94 : 1.85)*(.65+.35*open+.12*Math.sin(a*3));
      sprite.position.set(r*Math.cos(a),.16+phase*2.55,r*Math.sin(a));
      sprite.scale.setScalar(Math.sin(phase*Math.PI)*(preview ? .2 : .48)*(i%3 ? .72 : 1));
    }
    return strength;
  }
  return {root,animate};
}
