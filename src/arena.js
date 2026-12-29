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
  return { seals, rim };
}

// Shared vertices make the broken ice and basalt plates tile without seams.
function plates(g, size, hot) {
  const count = hot ? 10 : 7, step = size/count;
  const points = Array.from({length:count*count}, () => [random()-.5,random()-.5,random(),random()]);
  const cell = (x,y) => points[((y+count)%count)*count+(x+count)%count];
  function point(x,y) {
    const [u,v] = cell(x,y);
    return [(x+.55*u)*step,(y+.55*v)*step];
  }
  g.fillStyle = hot ? '#451c2c' : '#285785';
  g.fillRect(0,0,size,size);
  for (let j=-1;j<=count;j++) for (let i=-1;i<=count;i++) {
    const corners = [point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
    const path = new Path2D();
    for (const [x,y] of corners) path.lineTo(x,y);
    path.closePath();
    const v = Math.floor(cell(i,j)[2]*19);
    g.fillStyle = hot ? `rgb(${74+v},${48+v},${55+v})` : `rgb(${58+v},${116+v},${158+v})`;
    g.fill(path);
    g.save();
    g.clip(path);
    g.lineWidth = hot ? 15 : 10;
    g.strokeStyle = hot ? '#24162499' : '#81cfea55';
    g.stroke(path);
    g.lineWidth = hot ? 6 : 3;
    g.strokeStyle = hot ? '#2e1b28' : '#c2efffaf';
    g.stroke(path);
    g.beginPath();
    g.moveTo(...corners[0]);
    g.lineTo(...corners[1]);
    g.lineTo(...corners[3]);
    g.fillStyle = hot ? '#ffaa8111' : '#b7faff21';
    g.fill();
    g.restore();
    if (hot && cell(i,j)[3]<.32) {
      g.save();
      g.beginPath();
      g.moveTo(...corners[0]);
      g.lineTo(...corners[1]);
      g.lineTo(...corners[2]);
      g.shadowColor = '#ff3000';
      g.shadowBlur = 24;
      g.strokeStyle = '#fa4618';
      g.lineWidth = 9;
      g.stroke();
      g.strokeStyle = '#ffaf45';
      g.lineWidth = 3;
      g.stroke();
      g.restore();
    }
  }
}

function meadow(g,size) {
  g.fillStyle = '#205c47';
  g.fillRect(0,0,size,size);
  for (let i=0;i<4900;i++) {
    const x = random()*size, y = random()*size;
    g.fillStyle = ['#83b74d22','#17594e33','#0e453332'][i%3];
    g.beginPath();
    g.ellipse(x,y,4+random()*41,5+random()*24,random()*3,0,Math.PI*2);
    g.fill();
  }
  // Leave gaps between the stepping stones, so they read as scenery.
  for (let i=0;i<15;i++) {
    const y = i*size/15, x = size*.5 + Math.sin(i*2*Math.PI/15)*size*.15;
    for (let j=-1;j<=1;j+=2) {
      if (random()<.21) continue;
      const stone = new Path2D();
      stone.ellipse(x+j*size*.24+random()*55,y+35,18+random()*32,13+random()*10,random()-.5,0,Math.PI*2);
      g.fillStyle = '#113f34aa';
      g.fill(stone);
      g.save();
      g.translate(0,-5);
      g.fillStyle = i%2 ? '#587866' : '#4f735b';
      g.fill(stone);
      g.restore();
    }
  }
  for (let i=0;i<940;i++) {
    const x = random()*size, y = random()*size;
    g.strokeStyle = i%2 ? '#b4d45c42' : '#12392955';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x-6,y-random()*7); g.lineTo(x,y); g.lineTo(x+4,y-4-random()*7);
    g.stroke();
  }
  for (let i=0;i<64;i++) {
    const x = random()*size, y = random()*size;
    g.fillStyle = ['#ffd558b3','#ff99aeae','#ffffdd99'][i%3];
    for (let n=0;n<5;n++) {
      g.beginPath();
      g.ellipse(x+random()*42,y+random()*27,3,1.8,random()*3,0,Math.PI*2);
      g.fill();
    }
  }
}

export function terrain(id) {
  if (id === 'crystal') return groundTexture();
  const size = 1024;
  const map = texture(size, g => {
    if (id === 'grove') meadow(g,size);
    else plates(g,size,id === 'lava');
    for (let i=0;i<16000;i++) {
      g.fillStyle = i%2 ? '#ffefdd18' : '#07152922';
      g.fillRect(random()*size, random()*size, random()*5,random()*3);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5,5);
  map.anisotropy = 4;
  return map;
}
