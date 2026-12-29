import * as THREE from 'three';
import { buildBloom } from './bloom.js';
import { Part, makeMaterial, sin, cos, PI, mix, clamp } from './elysia-mesh.js';

const skin = '#ffe4dd', white = '#fffaff', lilac = '#c9afff', violet = '#8155c4';
const pink = '#ff9ac8', rose = '#bc477e', ice = '#ace8ff';
const sides = [-1,1];

function lock(part, path, base=pink, tip='#ffbde0', rows=20) {
  part.sweep(path,(t,a) => {
    const strand = mix(base,tip,(t-.62)*2.65);
    const edge = Math.abs(sin(a));
    const band = Math.exp(-(((t-.37)*15)**2));
    return mix(mix(strand,rose,edge**4*.52),white,band*.32+Math.max(0,cos(a*5))*.045);
  },rows,14);
}

function flower(part,x,y,z,r) {
  part.oval(x,y,z,r,r,r*.5,violet);
  for (let layer=0; layer<3; layer++) {
    const size = r*(1-layer*.265);
    for (let i=0;i<6;i++) {
      const a = i*PI/3+layer*.7, depth = z+r*(layer*.26+.06);
      const petal = (angle,k,d,w) => [x+size*sin(angle)*k,y-size*cos(angle)*k,depth+d*r,w*size,w*r*.62];
      part.sweep([petal(a-.6,.18,.04,.04),petal(a-.25,.6,.22,.41),
        petal(a,.78,.1,.27),petal(a+.4,.81,.12,.01)],
        (t,u)=>mix(mix(violet,lilac,.22+cos(u)*.5),white,t*.86),7,7);
    }
  }
  part.gem(x,y,z+r*.88,r*.18,r*.25,'#edcfff');
}

function leaf(part,x,y,z,dx,dy,w,c=white) {
  part.sweep([[x,y,z,0,0],[x+dx*.5,y+dy*.45,z+3,w,w*.43],[x+dx,y+dy,z-1,0,0]],
    (t,a)=>mix(lilac,c,0.25+t*.6+cos(3*a)*.3),7,8);
}

function makeHead() {
  const h = new Part();
  // Shallow cheeks, a tapered jaw and a raised nose. Only the central face uses
  // the painted expression, fading to skin before the texture reaches the hair.
  h.surface(42,72,(t,a)=>{
    const y = 148+232*t;
    const r = Math.sqrt(1-(2*t-1)**2);
    const x = 113*r*sin(a);
    const nose = 6*Math.exp(-((x/10)**2+((y-331)/12)**2));
    const z = 11 + 108*r*cos(a) + (cos(a)>0 ? nose+19*t**4 : 0);
    const weight = clamp((cos(a)-.24)*4)*clamp((y-201)/25)*clamp((377-y)/8);
    return [x,y,z,skin,weight];
  });
  for (const s of sides) {
    h.sweep([[87*s,316,8,10,8],[116*s,312,6,14,8],[151*s,296,-3,0,0]],
      (t,a)=>mix('#c26c82',skin,.42+sin(a)**2+.32*t),10);
  }
  h.oval(0,241,-19,128,116,110,'#ea79ac');
  // A parted cap of overlapping curved locks runs continuously over the crown.
  for (const s of sides) {
    for (let i=0;i<8;i++) {
      const a = .18+i*.407;
      lock(h,[[0,131,-7,5,5],[45*s*sin(a+.35),130,48*cos(a),27,22],
        [94*s*sin(a+.24),183,99*cos(a),34,27],
        [119*s*sin(a),236-30*Math.max(cos(a),0),114*cos(a)-11,32,23],
        [110*s*sin(a),343-111*Math.max(cos(a),0),106*cos(a)-24,16,13]],
        i>4 ? '#ea70ad' : '#ff98c5','#fb89bf');
    }
    lock(h,[[s*20,146,69,2,3],[s*70,189,100,35,19],[s*104,257,82,25,20],
      [s*102,319,78,17,13],[s*68,347,88,0,0]]);
    lock(h,[[s*82,180,54,0,0],[s*109,240,59,18,20],[s*113,312,49,19,21],
      [s*83,381,64,14,11],[s*50,404,66,0,0]],'#fc84b9','#ffe0f1');
    lock(h,[[s*86,193,45,1,2],[s*118,232,50,16,17],[s*157,258,29,10,11],
      [s*190,244,23,0,0]],'#ff97c9');
    lock(h,[[s*103,212,0,1,1],[s*131,263,7,18,12],[s*171,309,0,11,9],[s*201,298,6,0,0]]);
    lock(h,[[s*96,242,-10,2,2],[s*147,286,-26,16,15],[s*171,356,-26,9,8],
      [s*149,380,-16,0,0]],'#ff89bc');
  }
  lock(h,[[2,146,81,2,2],[-37,171,107,23,16],[-63,236,98,24,18],[-88,284,90,0,0]]);
  lock(h,[[9,147,60,1,1],[45,177,95,28,24],[69,242,101,23,16],[94,286,76,0,0]]);
  lock(h,[[1,140,73,0,1],[14,180,117,22,18],[24,248,124,17,15],[3,305,112,0,0]]);
  lock(h,[[0,140,76,1,1],[-13,182,124,30,19],[-10,255,135,26,15],[-29,304,115,0,0]],'#ffa4ce','#ff96c4');

  // Feather comb on the left and the free-standing silver laurel on the right.
  for (const s of [-1,1]) {
    const x = s<0 ? -145 : -101;
    h.sweep([[-113,195,95,1,1],[x,151,96,15,8],[x+6,s<0?130:89,83,15,7],
      [x-9,s<0?118:29,70,0,0]],(t,a)=>mix(mix(lilac,ice,sin(t*PI)), '#ffa3d5',t**2),16);
  }
  leaf(h,-115,224,83,-54,-32,11);
  leaf(h,-110,213,81,-40,33,10);
  flower(h,-107,202,113,31);
  const arc = t=>[137*cos(t),213-146*sin(t),-8+30*cos(t)];
  h.sweep(Array.from({length:12},(_,i)=>[...arc(i*.166),2,2]),'#f3d8ed',24,6);
  for (let i=0;i<13;i++) {
    const a = i*.143, tilt = a+(i%2 ? -.68 : .54);
    leaf(h,...arc(a),-36*sin(tilt),-36*cos(tilt),8);
  }
  return h;
}

function flowingHair() {
  const h = new Part();
  // Long top layer covers the transition from the crown to the moving hair.
  lock(h,[[0,124,-57,0,0],[0,183,-123,55,13],[0,263,-168,57,24],
    [0,397,-203,48,20],[12,498,-228,36,19],[-6,566,-230,0,0]],'#f887b5','#ffa4d0');
  for (const s of sides) {
    lock(h,[[s*24,137,-57,2,1],[s*53,192,-115,30,21],[s*77,268,-144,29,17],
      [s*84,369,-155,33,18],[s*112,502,-164,26,14],[s*93,564,-176,0,0]],'#ed79ad');

    for (let i=0;i<6;i++) {
      const f = (i+.5)/6;
      lock(h,[[75*f*s,201,-84,4,3],[s*101*f,321,-145+59*f,43,45],
        [s*130*f,433,-167+72*f,49,42],[s*180*f,552,-194+110*f,42,33],
        [s*(190*f-6),628+24*sin(i),-197+91*f,21,27],
        [s*(147*f-5),695-25*f,-165+80*f,0,0]], i%2 ? '#e46daa' : '#ed77ae', '#ad8ae9',24);
    }
    lock(h,[[100*s,278,-51,1,1],[114*s,365,-60,23,19],[154*s,475,-76,33,30],
      [201*s,605,-58,22,19],[166*s,670,-38,0,0]],'#ff8abd','#b6a4f2');
    lock(h,[[104*s,315,-36,3,2],[144*s,416,-50,12,13],[211*s,465,-44,10,12],
      [234*s,529,-25,6,6],[196*s,553,-8,0,0]],'#ffa9cd');
    lock(h,[[109*s,372,-59,1,2],[149*s,495,-52,25,22],[217*s,585,-24,15,14],
      [233*s,646,1,9,9],[207*s,675,10,0,0]],'#fd7fbe','#aee5ff');
  }
  return h;
}

function bodice() {
  const b = new Part();
  b.sweep([[0,350,0,23,21],[0,389,0,22,20],[0,411,0,69,34],[0,454,0,56,43]],skin);
  b.surface(28,52,(t,a)=>{
    const y = 421+116*t;
    const w = 46+10*cos((t-.26)*PI*2);
    const x = w*sin(a), z = (38+8*cos((t-.26)*PI*2))*cos(a);
    return [x,y,z,mix('#af96d8',white,cos(a*8)*.17+.78),clamp((cos(a)-.28)*3)];
  });
  b.sweep([[0,377,0,23,22],[0,390,0,25,24],[0,397,0,31,29]],lilac,4,16);
  for (let i=0;i<8;i++) {
    const a = i*PI/4;
    leaf(b,0,404,40,35*sin(a),23*cos(a),9,'#a3cdfc');
  }
  b.gem(0,408,49,10,13,'#ffcaff');
  b.gem(0,437,51,11,19,'#85cfff');
  b.gem(0,465,51,7,13,'#db62ff');
  flower(b,-36,526,75,19);
  return b;
}

function gown() {
  const g = new Part();
  // A single, two-sided skirt keeps the inner lining flush along every fold.
  g.surface(22,120,(t,a)=>{
    const fold = sin(10*a-1.6*t), front = cos(a);
    const length = 151+160*(1-clamp((front-.24)*1.75))+11*sin(a*4)+14*fold;
    const width = 47+(79+71*(1-clamp(front)))*t+fold*18*t*t;
    const flare = a + .065*sin(10*a-1.6*t)*t*t;
    const x = width*sin(flare), y = 507+length*t, z = width*.82*cos(flare);
    const spectral = mix(mix('#72ccff','#ff9cd9',t*4-2.8),lilac,sin(a*13+t*3)*.28+.3);
    const fabric = front>.45 && sin(a)<-.29 ? spectral : mix('#c1abec',white,.63+.37*fold);
    return [x,y,z,t===1 ? lilac : fabric,-1];
  });
  // Fitted, rippled peplum over the long train.
  g.surface(10,88,(t,a)=>{
    const r = 40+52*t+7*sin(11*a)*t*t;
    return [r*sin(a),498+t*(67+19*sin(a)+8*cos(11*a)),r*.87*cos(a),
      t===1 ? lilac : mix('#bea2ed',white,.6+.39*sin(11*a))];
  });
  for (const s of sides) {
    g.sweep([[s*39,524,43,3,2],[s*81,574,52,14,6],
      [s*147,659,54,21,7],[s*187,689,61,13,5],[s*216,681,52,0,0]],
      (t,a)=>mix('#9671e6',white,Math.abs(sin(a))**4+.16+t*.24),18);
    leaf(g,s*47,539,68,s*58,45,13,'#dab6ff');
    leaf(g,s*37,532,67,s*37,44,10,'#8a63e5');
  }
  // Side flounces curl over the open front of the train.
  for (const s of sides) {
    g.sweep([[s*92,624,57,0,1],[s*106,665,59,17,11],
      [s*91,705,58,19,14],[s*127,726,53,20,10],[s*153,763,50,16,8],
      [s*178,787,46,0,1]],(t,a)=>mix(violet,white,.67+.32*cos(a+10*t)),28);
  }
  return g;
}

function arm(s) {
  const a = new Part();
  a.sweep([[s*56,415,1,2,2],[s*69,438,1,21,21],[s*91,490,4,16,15],
    [s*109,522,10,14,14],[s*137,579,34,10,11],[s*149,602,39,10,7]],skin,22);
  a.oval(s*151,607,42,13,17,9,skin);
  for (let i=0;i<4;i++) {
    const x=144+i*5;
    a.sweep([[x*s,608,43,4,5],[(x+6)*s,625,47,3.8,4],[(x+5)*s,639-Math.abs(i-2)*4,52,1,1]],skin,5,6);
  }
  a.sweep([[s*146,601,48,5,5],[s*136,611,50,5,5],[s*133,621,51,2,2]],skin,5,6);
  a.sweep([[s*73,447,4,19,19],[s*83,463,4,22,22],[s*99,487,4,28,26]],
    (t,u)=>mix(white,lilac,.5*t+.2*sin(7*u)),8,20);
  for (const [x,y,dx,dy,w] of [[77,463,34,-54,11],[79,463,70,18,12],[80,468,47,39,12],[135,579,-2,-31,6],[135,579,24,-9,7]]) {
    leaf(a,x*s,y,27+(x>100?14:0),s*dx,dy,w);
  }
  a.gem(s*79,465,35,9,12,'#bc8bf8');
  a.sweep([[s*134,572,32,13,14],[s*140,583,36,14,15]],white,3,14);
  a.gem(s*138,578,51,6,8,'#cd8bf5');
  return a;
}

function leg(s) {
  const l = new Part();
  l.sweep([[s*36,560,0,28,26],[s*40,642,0,32,30],[s*41,712,1,24,24],
    [s*41,751,-6,25,22],[s*35,834,-10,16,15]],skin,20,16);
  l.sweep([[s*35,812,-9,18,18],[s*32,854,-4,18,18],[s*30,885,14,23,34],
    [s*29,903,23,16,26],[s*29,910,25,1,1]],(t,a)=>mix(white,lilac,.19+.28*sin(a*5)+t*.2),14,18);
  for (const d of sides) {
    leaf(l,s*35,846,14,d*32,-39,9);
    leaf(l,s*30,871,37,d*16,-27,6);
  }
  l.gem(s*35,844,20,7,11,'#e177ff');
  l.gem(s*30,882,49,6,10,'#ff96ce');
  return l;
}

export function buildElysia() {
  const root = new THREE.Group();
  root.scale.setScalar(1/341);
  const material = makeMaterial();
  const attach = (part,name,...pivot) => part.mesh(material,root,name,...pivot);
  const head = attach(makeHead(),'Head',0,290,0);
  const hair = attach(flowingHair(),'Hair',0,277,-89);
  const dress = attach(gown(),'Train',0,510,0);
  attach(bodice(),'Bodice');
  const arms = sides.map(s=>attach(arm(s),'Arm '+s,s*62,428,0));
  const legs = sides.map(s=>attach(leg(s),'Leg '+s,s*37,560,0));
  let glide = 0, lastTime = 0;
  const bloom = buildBloom();
  bloom.root.scale.setScalar(341);
  root.add(bloom.root);
  function animate(time,moving,recoil,{preview=false,bloomAge=Infinity,noflash=false}={}) {
    const dt = Math.max(0,time-lastTime);
    lastTime = time;
    glide = preview ? 0 : glide + (Number(moving)-glide)*(1-Math.exp(-12*dt));
    const wave = sin(time*2.7);
    const cast = bloom.animate(preview ? time % 5 : bloomAge, preview, noflash);
    root.position.y = .103+.039*wave+.14*cast;
    bloom.root.position.y = 341*((preview ? .01 : .06)-root.position.y);
    bloom.root.rotation.y = -(root.rotation.y + (root.parent?.rotation.y || 0));
    head.rotation.x = (preview ? -.035 : -.64)+wave*.022;
    head.rotation.z = sin(time*1.8)*.028;
    hair.rotation.x = .045 + .055*sin(time*2.7-.65) + .21*glide;
    hair.rotation.z = .05*sin(time*1.8-.5);
    dress.rotation.x = .03*sin(time*2.7-.9) + .13*glide;
    dress.rotation.y = .045*sin(time*2.1);
    for (let i=0;i<2;i++) {
      const s=sides[i];
      arms[i].rotation.x = .35*glide-.07;
      arms[i].rotation.z = s*(.028+wave*.044+.85*cast);
      legs[i].rotation.x = .045+s*.043+glide*(.395+s*sin(time*8)*.28);
    }
    arms[1].rotation.x -= recoil*1.05;
    arms[1].rotation.z += recoil*.25;
  }
  return {root,animate,material};
}
