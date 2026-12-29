import * as THREE from 'three';

// Coordinates follow the front view on the character sheet. Each joint gets
// one indexed mesh, with the rings of each surface welded at the seam.
export const { sin, cos, PI } = Math;
export const clamp = t => Math.min(1, Math.max(0, t));
const colors = new Map();
function color(c) {
  if (c.isColor) return c;
  if (!colors.has(c)) colors.set(c, new THREE.Color(c));
  return colors.get(c);
}
export const mix = (a,b,t) => color(a).clone().lerp(color(b),clamp(t));

export function makeMaterial() {
  const sheet = new THREE.TextureLoader().load(new URL('../assets/elysia.webp', import.meta.url).href);
  sheet.colorSpace = THREE.SRGBColorSpace;
  sheet.anisotropy = 4;
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { sheet: { value: sheet }, hurt: { value: 0 } },
    vertexShader: `
      attribute vec3 tint;
      attribute float paint;
      varying vec3 base, n;
      varying vec2 st;
      varying float weight;
      void main() {
        n = normalize(normalMatrix * normal);
        base = tint;
        weight = paint;
        st = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D sheet;
      uniform float hurt;
      varying vec3 base, n;
      varying vec2 st;
      varying float weight;
      void main() {
        vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
        float light = dot(normal,normalize(vec3(-0.42,0.73,0.55)));
        float edge = pow(1. - abs(normal.z),3.);
        vec3 shade = mix(vec3(.58,.46,.72),vec3(1.08,1.02,1.04),smoothstep(-.52,.38,light));
        vec3 shaded = base * shade + vec3(.16,.12,.2) * edge;
        vec3 rgb = mix(shaded,texture2D(sheet,st).rgb,max(weight,0.));
        // Negative paint marks the gown. Its back faces have a violet lining.
        if (weight < 0. && !gl_FrontFacing) {
          rgb = vec3(.16,.035,.43) * shade + vec3(.13,.05,.25)*edge;
        }
        rgb += vec3(.42,.025,.09)*hurt;
        gl_FragColor = vec4(rgb,1.);
        #include <colorspace_fragment>
      }`,
  });
}

// Catmull-Rom interpolation for center, width and depth of a swept section.
function sample(points,t) {
  const u = clamp(t)*(points.length-1), i = Math.min(Math.floor(u),points.length-2), f = u-i;
  const a = points[Math.max(i-1,0)], b = points[i], c = points[i+1], d = points[Math.min(i+2,points.length-1)];
  return b.map((v,j) => v + 0.5*f*(c[j]-a[j] + f*(2*a[j]-5*v+4*c[j]-d[j] + f*(3*(v-c[j])+d[j]-a[j]))));
}

export class Part {
  pos = [];
  tint = [];
  paint = [];
  uv = [];
  triangles = [];

  surface(rows, sides, point) {
    const start = this.pos.length/3;
    for (let i=0; i<=rows; i++) {
      const t = i/rows;
      for (let j=0; j<sides; j++) {
        const a = j*2*PI/sides;
        const [x,y,z,c,paint=0] = point(t,a);
        this.pos.push(x,910-y,z);
        this.tint.push(...color(c).toArray());
        this.uv.push((440+x)/1536,1-y/1024);
        this.paint.push(paint);
        if (i===rows) continue;
        const p = start+i*sides+j, q = start+i*sides+(j+1)%sides;
        this.triangles.push(p,p+sides,q, q,p+sides,q+sides);
      }
    }
  }

  // Closed elliptical rings along a curve, tapering to points for hair and leaves.
  sweep(path, pigment, rows=12, sides=10) {
    let section, dx, dy;
    this.surface(rows,sides,(t,a) => {
      if (a===0) {
        section = sample(path,t);
        const lo = sample(path,t-.001), hi = sample(path,t+.001);
        const len = Math.hypot(hi[0]-lo[0],hi[1]-lo[1]) || 1;
        dx = (hi[0]-lo[0])/len;
        dy = (hi[1]-lo[1])/len;
      }
      const [cx,cy,cz,w,h] = section;
      const u = sin(a)*Math.max(0.04,w);
      const c = typeof pigment==='function' ? pigment(t,a) : pigment;
      return [cx+dy*u,cy-dx*u,cz+Math.max(0.04,h)*cos(a),c];
    });
  }

  oval(x,y,z,w,h,d,c) {
    this.surface(8,12,(t,a) => [x+w*sin(PI*t)*sin(a),y-h*cos(PI*t),z+d*sin(PI*t)*cos(a),c]);
  }

  gem(x,y,z,w,h,c) {
    this.surface(2,6,(t,a) => [x+w*sin(PI*t)*sin(a),y+h*(t*2-1),z+w*sin(PI*t)*cos(a),
      t===0 ? '#fffaff' : t===1 ? '#8341dc' : a===0 ? c : '#e2bafd']);
  }

  mesh(material, parent, name, x=0,y=910,z=0) {
    const g = new THREE.BufferGeometry();
    for (const [key,data,size] of [['position',this.pos,3],['tint',this.tint,3],['uv',this.uv,2],['paint',this.paint,1]]) {
      g.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
    }
    g.setIndex(this.triangles);
    g.translate(-x,y-910,-z);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g,material);
    mesh.name = name;
    mesh.position.set(x,910-y,z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }
}
