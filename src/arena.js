import * as THREE from 'three';

function texture(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// Seeded so the stonework and foliage are stable across games and screen sizes.
let seed = 1821;
export function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

export function groundTexture() {
  const size = 1536;
  const map = texture(size, g => {
    g.fillStyle = '#202041';
    g.fillRect(0,0,size,size);
    for (let row = 0; row < 16; row++) {
      const y = row * 96;
      let x = 0;
      while (x < size) {
        const w = Math.min(size - x, 64 * (1 + Math.floor(random()*3)));
        const v = Math.floor(random()*13);
        const corner = () => 2 + random()*10;
        const stone = new Path2D();
        stone.moveTo(x+corner(), y+1);
        stone.lineTo(x+w-corner(), y+1);
        stone.lineTo(x+w-1, y+corner());
        stone.lineTo(x+w-1, y+96-corner());
        stone.lineTo(x+w-corner(), y+94);
        stone.lineTo(x+corner(), y+94);
        stone.lineTo(x+1, y+96-corner());
        stone.lineTo(x+1, y+corner());
        stone.closePath();
        g.save();
        g.clip(stone);
        g.fillStyle = `rgb(${49+v},${55+v},${90+v})`;
        g.fill(stone);
        g.translate(0,2);
        g.strokeStyle = '#899deb52';
        g.lineWidth = 4;
        g.stroke(stone);
        g.translate(0,-5);
        g.strokeStyle = '#171e4166';
        g.stroke(stone);
        g.fillStyle = '#a1baff0a';
        g.beginPath();
        g.moveTo(x,y); g.lineTo(x+w,y); g.lineTo(x,y+random()*96);
        g.fill();
        if (random()<0.22) {
          const p = x + w*random();
          g.beginPath();
          g.moveTo(p,y); g.lineTo(p+16,y+21); g.lineTo(p+11,y+29); g.lineTo(p+27,y+48);
          g.lineWidth = 2;
          g.stroke();
        }
        g.restore();
        x += w;
      }
    }
    // Overlapping translucent patches of moss, with wrapped edges.
    for (let i=0;i<80;i++) {
      const x=random()*size, y=random()*size, radius=50+random()*200;
      for (const dx of [-size,0,size]) for (const dy of [-size,0,size]) {
        const a=x+dx, b=y+dy;
        if (a+radius<0 || b+radius<0 || a-radius>size || b-radius>size) continue;
        const wash=g.createRadialGradient(a,b,0,a,b,radius);
        wash.addColorStop(0,['#0e938b73','#30287787','#15224a91'][i%3]);
        wash.addColorStop(1,'transparent');
        g.fillStyle=wash;
        g.fillRect(a-radius,b-radius,2*radius,2*radius);
      }
    }
    for(let i=0;i<22000;i++) {
      g.fillStyle = i%2 ? '#97cbfb13' : '#11153722';
      g.fillRect(random()*size,random()*size,random()*5,random()*3);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4,4);
  map.anisotropy = 4;
  return map;
}

export function haloTexture() {
  return texture(64, g => {
    const light = g.createRadialGradient(32,32,0,32,32,32);
    light.addColorStop(0,'white');
    light.addColorStop(0.24,'#ffffffaa');
    light.addColorStop(0.55,'#ffffff40');
    light.addColorStop(1,'#ffffff00');
    g.fillStyle = light;
    g.fillRect(0,0,64,64);
  });
}

export function addSeals(scene, radius) {
  const tau = Math.PI*2;
  const map = texture(1024, g => {
    g.translate(512,512);
    g.strokeStyle = '#7badff';
    g.fillStyle = '#65ebff';
    const ring = (r, width, start=0, end=tau) => {
      g.lineWidth = width;
      g.beginPath();
      g.arc(0,0,r,start,end);
      g.stroke();
    };
    ring(464,3); ring(390,6); ring(375,2); ring(176,5); ring(115,2);
    for(let i=0;i<8;i++) {
      g.rotate(tau/8);
      ring(475,9,0.06,tau/8-0.06);
      ring(186,3,0.15,tau/8-0.15);
      g.beginPath();
      g.moveTo(-36,174); g.lineTo(0,350); g.lineTo(36,174);
      g.stroke();
      g.beginPath();
      g.moveTo(-20,428); g.lineTo(0,390); g.lineTo(20,428); g.lineTo(0,466);
      g.fill();
      for(let j=1;j<10;j++) {
        g.save();
        g.rotate(j*tau/80);
        g.fillRect(-2,416,4,j%5===0?32:15);
        g.restore();
      }
    }
  });
  const seals = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({ map, transparent:true, opacity:0.31, depthWrite:false, blending: THREE.AdditiveBlending }), 13);
  const m = new THREE.Matrix4();
  for(let i=0;i<13;i++) {
    const a = i*tau/12, d = i ? (i%2 ? 15 : 28) : 0;
    const size = i ? (i%2 ? 6 : 10) : 13;
    seals.setMatrixAt(i,m.makeScale(size,1,size).setPosition(Math.cos(a)*d,0.015,Math.sin(a)*d));
  }
  scene.add(seals);
  const rim = new THREE.Mesh(new THREE.RingGeometry(radius-0.14,radius,160).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({ color: '#60ebff', toneMapped: false }));
  rim.position.y = 0.03;
  scene.add(rim);
}
