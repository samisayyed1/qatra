// Everything you see behind the words. One canvas, four worlds:
//   ledge in front of real Moroccan landscapes (hero, name, shop) · tree · river + bottle of 10,000 drops · table
import * as THREE from '../vendor/three.module.min.js';
import { INK, DOTS } from './brand.js';

const { sin, cos, PI, abs, pow, sqrt, min, max, sign } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const ramp = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

export const DROPS = 10000;          // 500 ml at the metric drop of 0.05 ml
const MID = 1.45;                    // height the camera looks at
const HEX = { gold: '#e6b04a', goldEdge: '#c98a26', night: '#2c3a1c', nightEdge: '#11180b' };

/* ---------- bottle ---------- */
// half-widths measured from the bottle design, [height, half width]
const PROFILE = [[0, .30], [.008, .43], [.02, .487], [.045, .517], [.085, .528], [.4, .528], [1.0, .528], [1.6, .528], [1.812, .528], [1.868, .523], [1.896, .514], [1.924, .499], [1.952, .477], [1.98, .446], [2.008, .406], [2.036, .358], [2.064, .308], [2.092, .261], [2.12, .222], [2.148, .19], [2.176, .165], [2.204, .147], [2.24, .13], [2.288, .117], [2.35, .112], [2.45, .108], [2.55, .103], [2.64, .1]];
function widthAt(y) {
  y = clamp(y, 0, 2.64);
  let i = 1; while (PROFILE[i][0] < y) i++;
  const [y0, a] = PROFILE[i - 1], [y1, b] = PROFILE[i];
  return mix(a, b, (y - y0) / (y1 - y0 || 1));
}
const section = y => {
  const w = widthAt(y), k = clamp((w - .117) / (.528 - .117));
  return { w, d: w <= .117 ? w : .117 + (.3 - .117) * pow(k, .8), n: 2 + .7 * k };
};
const frontZ = (x, y) => { const { w, d, n } = section(y); return d * pow(max(0, 1 - pow(min(1, abs(x) / w), n)), 1 / n); };

function bottleGeometry() {
  const A = 128, ys = [];
  for (let i = 1; i < PROFILE.length; i++) {
    const a = PROFILE[i - 1][0], b = PROFILE[i][0], k = 3;
    for (let j = 0; j < k; j++) ys.push(mix(a, b, j / k));
  }
  ys.push(2.64);
  const pos = [], idx = [], R = ys.length;
  for (const y of ys) {
    const { w, d, n } = section(y);
    for (let j = 0; j <= A; j++) {
      const t = -PI / 2 + j / A * PI * 2, c = cos(t), s = sin(t);
      pos.push(w * sign(c) * pow(abs(c), 2 / n), y, d * sign(s) * pow(abs(s), 2 / n));
    }
  }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < A; j++) {
    const a = i * (A + 1) + j, b = a + A + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal;               // close the seam at the back
  for (let i = 0; i < R; i++) { const a = i * (A + 1), b = a + A; N.setXYZ(a, 0, N.getY(a), -1); N.setXYZ(b, 0, N.getY(b), -1); }
  return g;
}

function labelGeometry() {
  const g = new THREE.PlaneGeometry(1, 1.56, 60, 40), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + .84; p.setXYZ(i, x, y, frontZ(x, y) + .003); }
  g.computeVertexNormals(); return g;
}
function labelTexture(ml, aniso) {
  const c = document.createElement('canvas'), S = 3; c.width = 500 * S; c.height = 780 * S;
  const g = c.getContext('2d'); g.scale(S, S);
  g.fillStyle = '#f5ecd6'; g.save();
  g.translate(590 - 550, 950 - (1712 - 1.62 * 500)); g.fill(new Path2D(INK), 'evenodd'); g.restore();
  const Y = py => py - (1712 - 810);
  g.textBaseline = 'alphabetic';
  const spaced = (t, cx, y, ls) => {
    let w = 0; for (const ch of t) w += g.measureText(ch).width + ls; w -= ls;
    let x = cx - w / 2; g.textAlign = 'left';
    for (const ch of t) { g.fillText(ch, x, y); x += g.measureText(ch).width + ls; }
  };
  g.font = '500 51px Jost, Futura, sans-serif'; spaced('QATRA', 250, Y(1263), 25);
  g.font = '400 32px Jost, Futura, sans-serif';
  spaced('Natives Olivenöl extra', 250, Y(1558), .6); spaced('aus Marokko', 250, Y(1600), .6); spaced(ml, 250, Y(1652), .6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}

const dropProfile = () => { const a = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * PI; a.push(new THREE.Vector2(max(0, .47 * sin(t) * pow(sin(t / 2), 1.5)), -.5 * cos(t))); } return a; };
function dropGeometry() {
  const p = dropProfile().map(v => new THREE.Vector2(v.x, -v.y)).reverse();
  return new THREE.LatheGeometry(p, 48);
}

/* ---------- shaders shared ---------- */
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;

export async function createScene(canvas, { still }) {
  await Promise.all([document.fonts.load('500 51px Jost'), document.fonts.load('400 32px Jost', 'ö')]).catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .88;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = false;
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 60);
  const time = { value: 0 };

  /* photographs: the size follows the screen, so phones never load the 4K files */
  const px = max(innerWidth, screen.width || 0) * min(2, devicePixelRatio || 1), upright = innerWidth / innerHeight < .95, big4k = px > 2300;
  const loader = new THREE.TextureLoader();
  const load = (file, repeat) => new Promise(ok => loader.load('img/' + file + '.webp', t => {
    t.anisotropy = aniso; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; ok(t);
  }, undefined, () => { console.warn('image missing', file); ok(null); }));
  const plain = new THREE.DataTexture(new Uint8Array([96, 104, 74, 255]), 1, 1); plain.needsUpdate = true;
  const shots = { hero: plain, tree: plain, shop: plain };
  const [heroT, stoneT, stoneN] = await Promise.all([load(upright ? 'plain-tall' : big4k ? 'hills-4k' : 'hills'), load('stone', true), load('stone-n', true)]);
  if (heroT) shots.hero = heroT;

  /* reflections: a dark studio for the night chapters, and the landscape itself for the daylight ones */
  const makeEnv = photo => {
    const s = new THREE.Scene(), box = (c, i, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); };
    s.background = new THREE.Color(photo ? '#1d2417' : '#2a2010');
    box('#fff3d6', photo ? 8 : 9, 5.2, 1.5, 4.2, .9, 8, .9); box(photo ? '#dfe8f2' : '#ffe2a8', 2.2, -6, 1, 1.5, .4, 7, 1.6);
    box(photo ? '#dbe6f0' : '#fff0cc', photo ? 2 : 3, 0, 7, 1, 6, .2, 4); box(photo ? '#b48a50' : '#c98a2e', photo ? .6 : .9, 0, -4, 0, 14, .2, 14);
    if (photo) { const t = photo.clone(); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; for (const [x, z, r] of [[0, 9, PI], [-9, 0, PI / 2], [9, -2, -PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(18, 11), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(.75, .75, .75), side: THREE.DoubleSide })); m.position.set(x, 2, z); m.rotation.y = r; s.add(m); } }
    else box('#e0a340', .8, 0, 1, -7, 14, 9, .2);
    const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, .02).texture; pm.dispose(); return t;
  };
  const envNight = makeEnv(null), envDay = heroT ? makeEnv(heroT) : envNight; scene.environment = envDay;
  const key = new THREE.DirectionalLight('#fff5e2', 3.0); key.position.set(3.6, 5.6, 5.4); key.target.position.set(0, 1.2, -.4);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 18 });
  const amb = new THREE.HemisphereLight('#f4f3ea', '#a98a56', 1.05);
  const rim = new THREE.DirectionalLight('#ffd27a', 0); rim.position.set(-4, 3, -3);
  scene.add(key, key.target, amb, rim);

  /* ---------- background ---------- */
  const bgU = { a: { value: new THREE.Vector3() }, b: { value: new THREE.Vector3() }, c: { value: new THREE.Vector2(.5, .5) }, asp: { value: 1 }, tPic: { value: shots.hero }, uPic: { value: 1 }, uIA: { value: 1.5 }, uZoom: { value: 1 }, uFocus: { value: new THREE.Vector2(.5, .5) }, uShade: { value: new THREE.Vector3() }, uPar: { value: new THREE.Vector2() } };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: bgU, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
    // uShade darkens the photograph where the words sit: x from the left, y from the bottom, z from the top
    fragmentShader: `varying vec2 u;uniform vec3 a,b,uShade;uniform vec2 c,uFocus,uPar;uniform float asp,uPic,uIA,uZoom;uniform sampler2D tPic;${NOISE}
    void main(){float d=length((u-c)*vec2(asp,1.));vec3 k=mix(a,b,smoothstep(0.,1.05,d));
      if(uPic>0.){vec2 z=(asp>uIA?vec2(1.,uIA/asp):vec2(asp/uIA,1.))/uZoom;vec2 lo=z*.5,mid=clamp(uFocus+uPar,lo,1.-lo);vec3 p=texture2D(tPic,mid+(u-.5)*z).rgb;
        float s=uShade.x*(1.-smoothstep(.0,.72,u.x))+uShade.y*(1.-smoothstep(.12,.66,u.y))+uShade.z*smoothstep(.5,1.,u.y);
        p=mix(p,p*vec3(.13,.16,.09)+vec3(.012,.018,.006),clamp(s,0.,.9));k=mix(k,p,uPic);}
      k+=(h21(gl_FragCoord.xy)-.5)/160.;gl_FragColor=vec4(k,1.);}` }));
  bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);
  const rgb = h => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
  const C = Object.fromEntries(Object.entries(HEX).map(([k, v]) => [k, rgb(v)]));

  /* ---------- wall with the horseshoe arch ---------- */
  const leafMap = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = g.strokeStyle = '#fff';
    const branch = (x, y, a, n, L) => {
      for (let i = 0; i < n; i++) {
        const nx = x + cos(a) * L * .42, ny = y + sin(a) * L * .42;
        g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        for (const s of [-1, 1]) { g.save(); g.translate(nx, ny); g.rotate(a + s * (.75 + rnd() * .25)); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .45, -L * .17, L, 0); g.quadraticCurveTo(L * .45, L * .17, 0, 0); g.fill(); g.restore(); }
        x = nx; y = ny; a += .06 + (rnd() - .5) * .16; L *= .965;
      }
    };
    branch(500, 20, 2.55, 9, 74); branch(505, 150, 2.75, 8, 70); branch(420, -10, 2.1, 7, 66); branch(512, 300, 2.9, 5, 60);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  })();
  const leafAmt = { value: 1 };
  // a sandstone ledge, photographed stone, with the shade of an olive branch moving over it
  const wall = new THREE.Group(); scene.add(wall);
  {
    const m = new THREE.MeshStandardMaterial({ map: stoneT, normalMap: stoneN, color: stoneT ? '#e8d8c2' : '#c9a468', roughness: .94, envMapIntensity: .35, normalScale: new THREE.Vector2(1.5, 1.5) });
    if (stoneT) stoneT.colorSpace = THREE.SRGBColorSpace;
    m.onBeforeCompile = s => {
      s.uniforms.tLeaf = { value: leafMap }; s.uniforms.uTime = time; s.uniforms.uLeaf = leafAmt;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform sampler2D tLeaf;uniform float uTime,uLeaf;
        float leaf(vec2 q){float s=0.;for(int i=0;i<7;i++){float a=float(i)*.898;s+=texture2D(tLeaf,q+vec2(cos(a),sin(a))*.013).r;}return s/7.;}`)
        .replace('#include <opaque_fragment>', `
        {vec2 lp=vW.xz*vec2(1.,-1.);vec2 q=(lp-vec2(-1.1,-1.9))/vec2(4.2);
        float s1=leaf(q+vec2(sin(uTime*.6+q.y*3.)*.008,cos(uTime*.45+q.x*2.)*.007));
        float s2=leaf(q*.82+vec2(.16,.2)+vec2(sin(uTime*.5+1.7)*.012,sin(uTime*.38)*.01));
        outgoingLight*=mix(vec3(1.),vec3(.46,.42,.4),clamp(s1*.62+s2*.42,0.,.8)*uLeaf);}
        #include <opaque_fragment>`);
    };
    // the back edge is broken like cut stone, not ruled
    const W0 = 26, g = new THREE.PlaneGeometry(W0, 9, 520, 60); g.rotateX(-PI / 2); g.translate(0, 0, 3.4);
    const p = g.attributes.position, uv = g.attributes.uv, n1 = x => sin(x * 1.7 + 1) * .5 + sin(x * 4.3) * .3 + sin(x * 11.1 + 2) * .16 + sin(x * 27.7) * .08;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), z = p.getZ(i); const e = clamp((-.72 - z) / .38), back = e * e;
      z += back * n1(x) * .07; const y = -back * (.17 + .05 * n1(x * 1.9 + 4)) + n1(x * .9 + z * 2.3) * .008 * clamp((abs(x) + abs(z) - 1.1) * 2);
      p.setXYZ(i, x, y, z); uv.setXY(i, x / 3.1, -z / 3.1);
    }
    g.computeVertexNormals(); const top = new THREE.Mesh(g, m); top.receiveShadow = true; top.castShadow = false; wall.add(top);
  }

  /* ---------- bottle ---------- */
  const glow = { value: 0 }, small = { value: 1 }, bGeo = bottleGeometry(), lGeo = labelGeometry(), dGeo = dropGeometry();
  const oil = (extra = {}) => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#b8730c', roughness: .1, metalness: .1, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.1, ...extra });
    m.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      {vec3 V=normalize(vViewPosition);float f=pow(1.-max(dot(normal,V),0.),2.);float through=pow(max(dot(normal,normalize(vec3(-.45,-.75,.35))),0.),1.6);
      outgoingLight+=vec3(1.,.58,.07)*through*.8+vec3(.8,.42,.03)*.10;outgoingLight*=mix(vec3(1.),vec3(.72,.42,.12),f*.7);}
      #include <opaque_fragment>`);
    };
    return m;
  };
  const goldMat = oil();
  const capMat = new THREE.MeshStandardMaterial({ color: '#dba23a', metalness: 1, roughness: .26, envMapIntensity: 1.25 });
  const capGeo = new THREE.LatheGeometry([[0, 2.845], [.105, 2.845], [.118, 2.838], [.123, 2.822], [.123, 2.662], [.1205, 2.656], [.123, 2.65], [.124, 2.618], [.1, 2.618]].reverse().map(p => new THREE.Vector2(...p)), 72);
  function makeBottle(ml) {
    const g = new THREE.Group();
    const glass = new THREE.MeshPhysicalMaterial({ color: '#1c2912', roughness: .17, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .95, transparent: true });
    glass.onBeforeCompile = s => {
      s.uniforms.uGlow = glow;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY=position.y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;uniform float uGlow;')
        .replace('#include <opaque_fragment>', `
        {vec3 V=normalize(vViewPosition);float nv=max(dot(normal,V),0.);
        float side=smoothstep(-.9,.95,normal.x);outgoingLight+=vec3(.085,.125,.03)*side*side*pow(nv,.6);
        float lvl=smoothstep(2.3,2.15,vY);float core=pow(1.-nv,1.5);
        outgoingLight+=(vec3(.62,.36,.04)*(.18+.6*core)+vec3(.12,.2,.02)*nv)*uGlow*lvl;}
        #include <opaque_fragment>`);
    };
    const body = new THREE.Mesh(bGeo, glass); body.castShadow = true; body.renderOrder = 2;
    const labM = new THREE.MeshStandardMaterial({ map: labelTexture(ml, aniso), transparent: true, roughness: .5, envMapIntensity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    labM.onBeforeCompile = s => { s.uniforms.uSmall = small; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSmall;').replace('#include <map_fragment>', '#include <map_fragment>\nif(vMapUv.y<.6)diffuseColor.a*=uSmall;'); };
    const lab = new THREE.Mesh(lGeo, labM); lab.renderOrder = 3;
    const cap = new THREE.Mesh(capGeo, capMat.clone()); cap.material.transparent = true; cap.castShadow = true; cap.renderOrder = 2;
    g.add(body, lab, cap);
    const dots = DOTS.map(([u, v]) => {
      const x = (590 + u - 800) / 500, y = (1712 - (950 + v + 18.3)) / 500, d = new THREE.Mesh(dGeo, goldMat);
      d.renderOrder = 4; d.userData.home = new THREE.Vector3(x, y, frontZ(x, y) + .004); g.add(d); return d;
    });
    return { g, glass, lab, cap, dots };
  }
  const homeDots = b => b.dots.forEach(d => { d.position.copy(d.userData.home); d.scale.set(.0745, .0745, .02); d.rotation.set(0, d.userData.home.x * .5, 0); });
  const big = makeBottle('500 ml'), mini = makeBottle('250 ml');
  homeDots(big); homeDots(mini); scene.add(big.g, mini.g);

  /* ---------- the olive branch ---------- */
  const tree = new THREE.Group(); scene.add(tree);
  {
    const wood = new THREE.MeshStandardMaterial({ color: '#6d5a35', roughness: .9 });
    const leafG = new THREE.PlaneGeometry(1, 1, 10, 2); { const p = leafG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + .5, v = p.getY(i) * 2, w = .115 * pow(sin(PI * pow(x, .85)), .8); p.setXYZ(i, x, v * (w || 0), abs(v) * .035 * sin(PI * x) - .16 * x * x); } leafG.computeVertexNormals(); }
    const leafM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: .5, clearcoat: .35, clearcoatRoughness: .4, envMapIntensity: .6 });
    leafM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=gl_FrontFacing?vec3(.105,.165,.04):vec3(.33,.38,.2);'); };
    const leaves = [], olives = [], up = new THREE.Vector3(0, 1, 0);
    const twig = (pts, r, n, L, oliveN) => {
      const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), t = new THREE.Mesh(new THREE.TubeGeometry(c, 40, r, 8), wood); t.castShadow = true; tree.add(t);
      for (let i = 0; i < n; i++) {
        const u = .06 + .94 * i / (n - 1), P = c.getPoint(u), T = c.getTangent(u);
        for (const s of (i === n - 1 ? [0] : [-1, 1])) {
          const side = new THREE.Vector3().crossVectors(T, new THREE.Vector3(0, 0, 1)).normalize().multiplyScalar(s);
          const dir = T.clone().multiplyScalar(.75).add(side).add(new THREE.Vector3(0, -.12, (rnd() - .5) * 1.1)).normalize();
          const X = dir, Z = new THREE.Vector3(rnd() * .8 - .4, .6, 1).projectOnPlane(X).normalize(), Y = new THREE.Vector3().crossVectors(Z, X);
          const l = L * (.8 + rnd() * .4), m = new THREE.Matrix4().makeBasis(X, Y, Z).scale(new THREE.Vector3(l, l, l)).setPosition(P);
          leaves.push([m, .8 + rnd() * .5]);
        }
      }
      for (let i = 0; i < oliveN; i++) { const u = .18 + .7 * (i + rnd() * .6) / oliveN, P = c.getPoint(u); olives.push([P.x + (rnd() - .5) * .16, P.y - .24 - rnd() * .12, P.z + (rnd() - .3) * .3, .9 + rnd() * .25, rnd(), P]); }
    };
    twig([[3.6, 2.1, -.3], [2.3, 1.55, -.1], [1.1, 1.18, 0], [.1, .98, .05], [-.9, .62, .1]], .028, 15, .72, 6);
    twig([[2.3, 1.55, -.1], [1.8, 1.05, .2], [1.35, .45, .35], [1.15, -.2, .4]], .017, 9, .62, 4);
    twig([[1.1, 1.18, 0], [.6, 1.5, -.25], [-.1, 1.72, -.4], [-.8, 1.7, -.5]], .017, 9, .62, 3);
    twig([[3.3, 1.95, -.3], [2.9, 1.2, -.5], [2.6, .2, -.6], [2.55, -.7, -.6]], .02, 11, .7, 4);
    olives.push([0, .62, .1, 1.18, .18, new THREE.Vector3(.02, .98, .05)]);
    const LI = new THREE.InstancedMesh(leafG, leafM, leaves.length); leaves.forEach(([m, k], i) => { LI.setMatrixAt(i, m); LI.setColorAt(i, new THREE.Color(k, k, k)); }); LI.castShadow = LI.receiveShadow = true; LI.frustumCulled = false; tree.add(LI);
    const oM = new THREE.MeshPhysicalMaterial({ roughness: .32, clearcoat: .8, clearcoatRoughness: .25, envMapIntensity: .8 }), OI = new THREE.InstancedMesh(new THREE.SphereGeometry(.125, 40, 30), oM, olives.length);
    const pal = ['#8d9a35', '#7c8a2c', '#9a9a3a', '#6a4a3c', '#43283a'], q = new THREE.Quaternion(); OI.castShadow = OI.receiveShadow = true; OI.frustumCulled = false;
    olives.forEach(([x, y, z, s, k, P], i) => {
      OI.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), (k - .5) * .4), new THREE.Vector3(s, s * 1.3, s))); OI.setColorAt(i, new THREE.Color(pal[Math.floor(k * 4.99)]));
      const st = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(P, new THREE.Vector3((P.x + x) / 2 + .03, (P.y + y) / 2 + .1, z), new THREE.Vector3(x, y + .15 * s, z)), 8, .008, 6), wood); tree.add(st);
    });
    tree.add(OI);
  }
  const bead = new THREE.Mesh(dGeo, goldMat); scene.add(bead);

  /* ---------- ten thousand drops ---------- */
  const N = DROPS, tgt = [];
  while (tgt.length < N) {
    const y = .05 + rnd() * 2.32, x = (rnd() * 2 - 1) * .528, z = (rnd() * 2 - 1) * .3, { w, d, n } = section(y), k = .93;
    if (pow(abs(x) / (w * k), n) + pow(abs(z) / (d * k), n) < 1) tgt.push([x, y, z]);
  }
  tgt.sort((a, b) => a[1] - b[1]);
  const pG = new THREE.BufferGeometry(), pr = new Float32Array(N * 4), ord = new Float32Array(N);
  for (let i = 0; i < N; i++) { pr.set([rnd(), rnd(), rnd(), rnd()], i * 4); ord[i] = i / N; }
  pG.setAttribute('position', new THREE.Float32BufferAttribute(tgt.flat(), 3)); pG.setAttribute('r', new THREE.BufferAttribute(pr, 4)); pG.setAttribute('o', new THREE.BufferAttribute(ord, 1));
  const pU = { uTime: time, uFill: { value: 0 }, uOpen: { value: 0 }, uPx: { value: 1 }, uFade: { value: 1 }, uW: { value: 1 } };
  const swarm = new THREE.Points(pG, new THREE.ShaderMaterial({
    uniforms: pU, transparent: true,
    vertexShader: `attribute vec4 r;attribute float o;uniform float uTime,uFill,uOpen,uPx,uW;varying float vS,vK;
    void main(){
      float u=fract(r.x+uTime*(.018+.016*r.y));float x=(u-.5)*13.;
      float g=(r.z+r.w-1.);float wide=.34+.3*sin(x*.7+1.)+.12*x*x*.06;
      vec3 riv=vec3(x,1.45+sin(x*.62+uTime*.22)*.62+sin(x*1.5-uTime*.3)*.16+g*wide*1.5,(r.y-.5)*3.2*(.6+wide)+sin(x*.8)*.8);
      riv.y+=.05*sin(uTime*1.3+r.w*40.);
      riv=mix(vec3(0.,1.45,0.)+(vec3(r.xyz)-.5)*.15,riv,1.-pow(1.-uOpen,2.+r.w*2.));
      float k=clamp((uFill*1.16-o)/.16,0.,1.);
      vec3 mouth=vec3((r.xy-.5)*.09,2.62).xzy;vec3 above=mouth+vec3((r.z-.5)*.5,1.0+r.w*.7,(r.y-.5)*.4);
      float a=smoothstep(0.,.55,k),b=smoothstep(.45,.74,k),c=smoothstep(.72,1.,k);
      vec3 p=mix(riv,above,a);p=mix(p,mouth,b);p=mix(p,position,c*c);
      vK=k;vS=.55+.75*r.w;
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
      gl_PointSize=uPx*mix(.066*vS,.062,c)/-mv.z;}`,
    fragmentShader: `varying float vS,vK;uniform float uFade;
    void main(){vec2 q=gl_PointCoord*2.-1.;q.y=-q.y;float t=(q.y+.34)/1.3;float w=t>0.?.64*sqrt(max(0.,1.-t*t))*(1.-t*.62):.64*sqrt(max(0.,1.-pow((q.y+.34)/.64,2.)));
      if(q.y>.96||q.y<-.98||abs(q.x)>w)discard;float nx=q.x/w;vec3 n=normalize(vec3(nx,t>0.?t*.7:(q.y+.34)/.64,sqrt(max(0.,1.-nx*nx))+.05));
      float th=pow(max(dot(n,normalize(vec3(-.5,-.75,.35))),0.),1.4);float sp=pow(max(dot(n,normalize(vec3(.45,.6,.75))),0.),36.);
      vec3 c=mix(vec3(.50,.27,.03),vec3(.89,.60,.13),n.z*.75+.15);c+=vec3(1.,.72,.25)*th*.45+sp*vec3(1.,.95,.8);
      gl_FragColor=vec4(c,uFade);}` }));
  swarm.frustumCulled = false; swarm.renderOrder = 1; scene.add(swarm);

  /* ---------- the table, seen from above ---------- */
  const over = new THREE.Scene(), ocam = new THREE.Camera(), R = 8;
  const ripples = Array.from({ length: R }, () => new THREE.Vector3(0, 0, -99)); let ri = 0;
  const tU = { uTime: time, uRes: { value: new THREE.Vector2(1, 1) }, uC: { value: new THREE.Vector2(0, 0) }, uS: { value: 1 }, uOpen: { value: 0 }, uRip: { value: ripples }, tLeaf: { value: leafMap }, tWood: { value: plain }, uWood: { value: 0 }, uAsp: { value: 1 }, uTallK: { value: 1 }, uWordsX: { value: 1 }, uWordsY: { value: 0 } };
  const table = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: tU, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D tWood;uniform float uWood,uAsp,uTallK,uWordsX,uWordsY;varying vec2 u;uniform float uTime,uS,uOpen;uniform vec2 uRes,uC;uniform vec3 uRip[${R}];uniform sampler2D tLeaf;${NOISE}
    #define PI 3.14159265
    vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
    float wave(vec2 p){float h=.0016*sin(p.x*7.+uTime*.9)+.0014*sin(p.y*8.-uTime*.7+p.x*3.);
      for(int i=0;i<${R};i++){float t=uTime-uRip[i].z;if(t<0.||t>5.)continue;float d=length(p-uRip[i].xy);float f=t*.42;
        h+=.02*sin((d-f)*46.)*exp(-pow((d-f)*7.,2.))*exp(-t*1.05)*smoothstep(0.,.08,t);}return h;}
    float star(vec2 p,float r){float d=-1.;p=abs(p);d=max(p.x,p.y)-r;vec2 q=abs(rot(p,PI/4.));return min(d,max(q.x,q.y)-r);}
    float arch(vec2 p){float c=length((p-vec2(0.,.12))*vec2(1.,.98))-.24;float b=max(abs(p.x)-.185,abs(p.y+.17)-.2);return min(c,b);}
    void main(){
      vec2 px=u*uRes*.5/min(uRes.x,uRes.y)*2.;vec2 p=(px-uC)/uS;float r=length(p),a=atan(p.y,p.x);float e=2.5/min(uRes.x,uRes.y)/uS;
      // plaster table top
      float n1=fbm(px*vec2(1.2,1.9)+4.),n2=fbm(px*vec2(6.,14.));vec3 col=mix(vec3(.30,.22,.15),texture2D(tWood,vec2(px.x,px.y)*.42+vec2(.31,.5)).rgb*vec3(.92,.80,.66),uWood)*(.86+.2*n1);col*=1.-.52*uWordsX*(1.-smoothstep(-.95,.15,px.x/uAsp))-.6*uWordsY*(1.-smoothstep(-.55,.15,px.y/uTallK));
      vec2 sp=p-vec2(-.09,-.13);col*=mix(vec3(.47,.36,.22),vec3(1.),smoothstep(.86,1.2,length(sp)));
      float lf=0.;for(int i=0;i<7;i++){float t=float(i)*.898;lf+=texture2D(tLeaf,(px+vec2(1.05,1.0))*vec2(.34,.45)+vec2(cos(t),sin(t))*.012+vec2(sin(uTime*.5)*.006,cos(uTime*.4)*.006)).r/7.;}
      col*=mix(vec3(1.),vec3(.62,.52,.38),lf*.75);
      // glazed bowl
      vec3 green=vec3(.115,.185,.075),cream=vec3(.95,.90,.78);
      if(r<1.+e){
        float lit=dot(normalize(p+1e-5),normalize(vec2(.62,.75)));
        vec3 g=green*(1.05+.2*fbm(p*5.));
        float k=16.;float s=PI*2./k;float am=mod(a+s*.5,s)-s*.5;vec2 l=vec2(cos(am),sin(am))*r;
        float st=star(l-vec2(.895,0.),.045);g=mix(g,cream,smoothstep(e,-e,st));g=mix(g,vec3(.83,.55,.13),smoothstep(e,-e,star(l-vec2(.895,0.),.021)));
        float am2=mod(a,s)-s*.5;vec2 l2=vec2(cos(am2),sin(am2))*r;float di=abs(l2.x-.895)+abs(l2.y)*1.1-.032;g=mix(g,cream,smoothstep(e,-e,di)*.9);
        g=mix(g,cream,smoothstep(e,-e,abs(r-.97)-.005)+smoothstep(e,-e,abs(r-.82)-.004));
        float bev=(r-.9)/.1;g*=1.+.32*lit*bev;g+=vec3(1.,.95,.82)*pow(max(lit,0.),26.)*exp(-pow((r-.945)*38.,2.))*.75;
        col=mix(col,g,smoothstep(1.+e,1.-e,r));
        // oil
        if(r<.79+e){
          vec2 d=vec2(.004,0.);float h=wave(p);vec2 gr=vec2(wave(p+d)-h,wave(p+d.yx)-h)/d.x;
          vec2 q=p+gr*.10;float rr=length(q)/.79;
          vec3 o=mix(vec3(.93,.66,.12),vec3(.60,.35,.035),smoothstep(.15,1.05,rr));
          float s8=star(q,.235);float s8b=abs(star(q,.33))-.006;float ro=min(abs(length(q)-.56)-.005,s8b);
          o=mix(o,o*vec3(.60,.62,.42),smoothstep(e*3.,-e*3.,s8)*.55);o=mix(o,o*vec3(.6,.6,.4),smoothstep(e*3.,-e*3.,ro)*.6);
          o=mix(o,o*vec3(1.25,1.2,1.0),smoothstep(e*3.,-e*3.,star(q,.10))*.7);
          // the window: a horseshoe arch of light on the surface
          vec2 w=(p-vec2(.30,.27))+gr*.42;w=rot(w,.18);float ar=arch(w*1.25);float bars=min(abs(w.x),abs(w.y-.02))-.007;
          float win=smoothstep(.02,-.02,ar)*smoothstep(-.004,.008,bars);o=mix(o,vec3(1.,.95,.76),win*.62);
          o+=vec3(1.,.9,.6)*pow(max(0.,dot(normalize(vec3(-gr*2.2,1.)),normalize(vec3(.5,.6,.72)))),40.)*.35;
          o+=vec3(.5,.36,.08)*dot(gr,vec2(.6,.75))*.8;
          o*=1.-.45*smoothstep(.62,.80,length(p-vec2(-.035,-.045)))*(1.-lit*.5-.2);
          col=mix(col,o,smoothstep(.79+e,.79-e,r));
          col+=vec3(1.,.8,.35)*smoothstep(.012,0.,abs(r-.783))*.28*max(-lit,0.);
        }}
      col+=(h21(gl_FragCoord.xy)-.5)/140.;
      float open=uOpen*4.2;float al=smoothstep(open+.004,open-.004,length(px-uC)+.02*sin(a*5.+uOpen*9.)*(1.-uOpen));
      if(uOpen<=0.03)al=0.;gl_FragColor=vec4(col,al);}` }));
  table.frustumCulled = false; over.add(table);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { a: bgU.a, b: bgU.b, c: bgU.c, asp: bgU.asp, k: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 a,b;uniform vec2 c;uniform float asp,k;void main(){float d=length((u-c)*vec2(asp,1.));gl_FragColor=vec4(mix(a,b,smoothstep(0.,1.05,d)),k);}' }));
  veil.frustumCulled = false; veil.renderOrder = 2; over.add(veil);

  /* ---------- camera path: [chapter time, distance, look-at height, shift x, shift y] ---------- */
  const WIDE = [[0, 7.7, 1.56, .2, 0], [.25, 7.6, 1.56, .2, 0], [1.0, 4.3, 1.36, .2, 0], [1.5, 4.0, 1.36, .19, 0], [1.88, 3.2, 1.40, .06, 0], [1.881, 7, MID, .17, 0], [2.6, 6.6, MID, .17, 0], [3.0, 8, MID, 0, 0], [3.1, 9.4, MID, 0, -.23], [3.32, 9.4, MID, 0, -.23], [3.5, 7.9, 1.66, -.2, 0], [3.8, 7.4, 1.5, -.2, 0], [4.1, 6.7, 1.45, -.2, 0], [4.8, 6.1, 1.5, -.19, 0], [5.4, 6.1, 1.5, -.19, 0], [5.401, 8.6, 1.58, -.19, 0], [6.0, 8.0, 1.5, -.19, 0], [7, 7.7, 1.5, -.19, 0]];
  // On upright screens the picture is fitted to the space the words leave free.
  // room = { hero, name, tree, fill, glass, table, shop }, each [top, bottom] in px.
  let TALL = WIDE, bowl = null, panel = 1;
  function fit(room) {
    panel = room.panel;
    const V = 2 * Math.tan(14 * PI / 180);
    const f = (lo, hi, wide, [t, b], least = 170) => { b = max(b, t + least); const d = max((hi - lo) / (b - t) * H, wide * H / W) / V; return [d, (lo + hi) / 2, 0, (t + b) / 2 / H - .5]; };
    const hero = f(-.04, 3.16, 2.62, room.hero), name = f(.93, 1.9, .98, room.name, 130), fill = f(-.05, 3.0, 1.5, room.fill), glass = f(-.03, 2.88, 1.3, room.glass), shop = f(-.12, 2.98, 2.5, room.shop);
    const tr = f(MID + .1, MID + 1.55, 1.9, room.tree), dropY = MID, tree = [tr[0], dropY, 0, tr[3] + (tr[1] - dropY) / (tr[0] * V)];
    TALL = [[0, ...hero], [.2, ...hero], [.85, ...name], [1.5, ...name], [1.88, 3.4, 1.4, 0, 0], [1.881, ...tree], [2.6, ...tree], [3.0, 9, MID, 0, -.12], [3.3, 9, MID, 0, -.24], [3.5, ...fill], [3.8, ...fill], [4.1, ...glass], [5.4, ...glass], [5.401, ...shop], [7, ...shop]];
    const [t, b] = [room.table[0], max(room.table[1], room.table[0] + 170)]; bowl = { s: min(W * .84, (b - t) * .97) / min(W, H), y: 1 - (t + b) / H };
  }
  function view(T, K) { let i = 1; while (i < K.length - 1 && K[i][0] < T) i++; const a = K[i - 1], b = K[i], t = ramp(T, a[0], b[0]); return a.map((v, j) => mix(v, b[j], t)); }

  let W = 1, H = 1, dpr = 1, tall = false, choice = 0, pick = 0; const mouse = new THREE.Vector2(), m2 = new THREE.Vector2();
  function resize() { W = innerWidth; H = canvas.clientHeight || innerHeight; tall = W / H < .95; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); cam.aspect = W / H; pU.uPx.value = H * dpr / (2 * Math.tan(14 * PI / 180)); tU.uRes.value.set(W * dpr, H * dpr); bgU.asp.value = W / H; }
  dpr = min(devicePixelRatio || 1, 1.75); resize(); addEventListener('resize', resize);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse.set(e.clientX / W * 2 - 1, e.clientY / H * 2 - 1); }, { passive: true });

  const v3 = new THREE.Vector3(), LINE = [[.36, .62], [.12, .62], [-.12, .62], [-.36, .62]];
  const tone = (a, b, t) => { bgU.a.value.lerpVectors(C.gold, C.night, t); bgU.b.value.lerpVectors(C.goldEdge, C.nightEdge, t); };
  let last = performance.now(), slow = 0, nextAuto = 0;

  function frame(T, now) {
    const dt = min(.05, (now - last) / 1000); last = now; if (!still) time.value += dt; const t = time.value;
    m2.lerp(mouse, still ? 0 : 1 - pow(.02, dt));
    // adapt resolution on slower devices
    if (dt > .03) slow++; else slow = max(0, slow - .5); if (slow > 45 && dpr > 1) { dpr = max(1, dpr - .25); slow = 0; resize(); }

    const inWall = T < 1.88 || T >= 5.4, inTree = T >= 1.88 && T < 3.05, inDark = T >= 2.88 && T < 5.4, shop = T >= 5.4;
    const [, d0, ty, s0, sy] = view(T, tall ? TALL : WIDE);
    // wide layout on squarer screens (a tablet on its side): fit to the width, and stay clear of the shop panel
    const narrow = tall ? 1 : min(1, W / H / 1.6), dist = d0 / narrow, sx = shop && !tall ? min(s0, panel - .67) : s0;
    const sway = inWall || inDark ? 1 : .5;
    cam.position.set(m2.x * .16 * sway, ty + .1 - m2.y * .08, dist); cam.lookAt(0, ty, 0);
    cam.setViewOffset(W, H, -sx * W, -sy * H, W, H); cam.updateProjectionMatrix();

    /* wall */
    wall.visible = inWall; bg.visible = true; scene.environment = inDark && T > 2.9 ? envNight : envDay;
    {
      const k = T < 1.88 ? 'hero' : T < 5.4 ? 'tree' : 'shop', pic = shots[k], im = pic.image; bgU.tPic.value = pic; bgU.uIA.value = im.width / im.height;
      bgU.uPic.value = T < 5.4 ? 1 - ramp(T, 2.78, 2.96) : 1;
      const near = ramp(T, 0, 1.1); // the landscape comes a little closer as you walk in
      bgU.uZoom.value = k === 'hero' ? 1.04 + .16 * near : k === 'tree' ? 1.06 + .06 * ramp(T, 1.9, 2.8) : 1.05;
      const [fx, fy] = tall ? { hero: [.56, .5], tree: [.3, .52], shop: [.56, .46] }[k] : { hero: [.5, .5], tree: [.4, .5], shop: [.5, .55] }[k]; bgU.uFocus.value.set(fx, fy);
      const [l, b, tp] = tall ? { hero: [0, .3, .34], tree: [0, 1, .25], shop: [0, 0, .3] }[k] : { hero: [.74, 0, .42], tree: [.84, .25, .4], shop: [0, 0, .4] }[k]; bgU.uShade.value.set(l, b, tp);
      bgU.uPar.value.set(m2.x * .006, -m2.y * .004);
    }
    amb.intensity = inWall ? 1.05 : mix(1.1, .35, ramp(T, 2.75, 3)); key.intensity = inWall ? 3 : mix(3, 1.9, ramp(T, 2.75, 3)); rim.intensity = inDark ? 3.2 : 0;
    const dark = ramp(T, 2.78, 2.96); tone(0, 0, dark);
    bgU.c.value.set(.5 + sx, inDark ? .55 : .62 - sy);

    /* bottle */
    const shell = T < 3.3 ? 0 : mix(ramp(T, 3.36, 3.46) * .2, 1, ramp(T, 3.76, 3.95));
    big.g.visible = inWall || (inDark && shell > 0);
    const op = inWall ? 1 : shell; big.glass.opacity = op; big.cap.material.opacity = inWall ? 1 : ramp(T, 3.78, 3.92); big.cap.visible = big.cap.material.opacity > 0; big.cap.position.y = inWall ? 0 : (1 - ramp(T, 3.78, 3.96)) * .8; big.lab.material.opacity = inWall ? 1 : ramp(T, 3.8, 3.98); big.glass.depthWrite = op > .98;
    const dotsOn = inWall || T > 3.9; big.dots.forEach(d => d.visible = dotsOn);
    glow.value = inWall ? 0 : ramp(T, 3.9, 4.25) * (.26 + .08 * sin(T * 9));
    if (!shop) { big.g.position.set(0, 0, 0); big.g.scale.setScalar(1); }
    big.g.rotation.y = inDark ? sin((T - 4) * 2.6) * .3 * ramp(T, 3.95, 4.15) + m2.x * .1 : (m2.x * .12 + (still ? 0 : sin(t * .35) * .03)) * (1 - ramp(T, .5, 1) * .7);
    key.position.x = inDark ? mix(3.6, 3.6 * cos((T - 4) * 3.4), ramp(T, 4, 4.2)) : 3.6;

    /* the four dots lift off the label */
    if (inWall && !shop) {
      const lift = ramp(T, 1.0, 1.5), fly = ramp(T, 1.56, 1.88);
      big.dots.forEach((d, i) => {
        const l = ramp(lift, i * .09, .73 + i * .09), h = d.userData.home;
        v3.set(LINE[i][0] * (tall ? .76 : 1), 1.29 + LINE[i][1] * (tall ? .74 : .98) + sin(t * 1.2 + i) * .012 * l, .78);
        d.position.lerpVectors(h, v3, l); d.position.z += sin(l * PI) * .25;
        const s = mix(.0745, .2, l); d.scale.set(s, s, mix(.02, s, l)); d.rotation.y = h.x * .5 * (1 - l) + l * t * .4;
        if (i === 0 && fly > 0) { d.position.lerp(v3.set(0, 1.40, 1.7), fly); d.scale.setScalar(mix(.2, 3.4, fly * fly)); }
      });
    } else homeDots(big);

    /* shop: two bottles side by side, the chosen one steps forward */
    mini.g.visible = shop;
    if (shop) {
      pick = still ? choice : mix(pick, choice, 1 - pow(.004, dt)); const S = .8, a = pick, gap = tall ? .5 : .56;
      big.g.position.set(-gap + .08 * a, 0, mix(.35, -.35, a)); mini.g.position.set(gap + .06 - .08 * (1 - a), 0, mix(-.3, .5, a)); mini.g.scale.setScalar(S); big.g.scale.setScalar(.98);
      big.g.rotation.y = mix(.12, .3, a) + m2.x * .1; mini.g.rotation.y = mix(-.32, -.12, a) + m2.x * .1;
    }
    small.value = tall && !shop ? 1 - ramp(T, .4, .8) * (1 - ramp(T, 1.88, 2)) : 1;
    leafAmt.value = mix(1, .7, ramp(T, .6, 1));

    /* tree */
    const fall = ramp(T, 2.6, 3.0);
    tree.visible = inTree && T < 3; tree.position.set(tall ? .1 : 0, MID + fall * 5.4, 0); tree.rotation.z = still ? 0 : sin(t * .7) * .012;
    bead.visible = inTree;
    if (bead.visible) {
      const grow = ramp(T, 1.9, 2.55), hang = MID + (tall ? 0 : 0) + .455, s = mix(.08, .4, grow) * (1 - ramp(T, 2.96, 3.05)), st = 1 + .25 * sin(fall * PI);
      bead.scale.set(s / sqrt(st), s * st, s / sqrt(st)); bead.position.set(tree.position.x * (1 - fall), mix(hang - s * .47, MID, fall), .34 * (1 - fall)); bead.rotation.y = t * .3;
      bead.rotation.z = tree.rotation.z * (1 - fall);
    }

    /* swarm */
    swarm.visible = T > 2.94 && T < 4.1; const fill = clamp((T - 3.44) / .33);
    pU.uOpen.value = ramp(T, 2.95, 3.2); pU.uFill.value = fill; pU.uFade.value = 1; swarm.material.transparent = false;

    /* overlays */
    const vk = T < 1.88 ? ramp(T, 1.74, 1.87) : 1 - ramp(T, 1.88, 1.98); veil.material.uniforms.k.value = T < 2 ? vk : 0; veil.visible = T > 1.7 && T < 2;
    const open = T < 5.4 ? ramp(T, 4.8, 5.0) : 1 - ramp(T, 5.8, 5.95); table.visible = T > 4.8 && T < 5.95; tU.uOpen.value = open;
    if (table.visible) {
      const asp = W / min(W, H), ah = H / min(W, H); const up = tall && bowl; tU.uS.value = up ? bowl.s : .74 * narrow; tU.uC.value.set(up ? 0 : asp * .44, up ? ah * bowl.y : 0); tU.uAsp.value = asp; tU.uTallK.value = ah; tU.uWordsX.value = tall ? 0 : 1; tU.uWordsY.value = tall ? 1 : 0;
      if (!still && T > 4.95 && T < 5.85 && t > nextAuto) { splash((rnd() - .5) * .7, (rnd() - .5) * .7); nextAuto = t + 3.2; }
    }
    renderer.clear(); renderer.render(scene, cam); if (table.visible || veil.visible) renderer.render(over, ocam);
    return { count: Math.round(fill * N) };
  }
  function splash(x, y) { ripples[ri].set(x, y, time.value); ri = (ri + 1) % R; nextAuto = time.value + 4; }
  // a tap on the bowl: returns true if it landed in the oil
  function tap(cx, cy) {
    const m = min(W, H), x = ((cx / W * 2 - 1) * W / m - tU.uC.value.x) / tU.uS.value, y = ((1 - cy / H * 2) * H / m - tU.uC.value.y) / tU.uS.value;
    if (Math.hypot(x, y) > .78) return false; splash(x, y); return true;
  }
  // the later photographs load once the first picture is up
  Promise.all([load(upright ? 'slope' : big4k ? 'slope-4k' : 'slope'), upright ? heroT : load(big4k ? 'plain-4k' : 'plain'), load('wood', true)]).then(([a, b, w]) => {
    if (a) shots.tree = a; if (b) shots.shop = b; if (w) { tU.tWood.value = w; tU.uWood.value = 1; } for (const t of [a, b, w]) if (t) renderer.initTexture(t);
  });
  return { frame, tap, fit, drip: () => splash((rnd() - .5) * .5, (rnd() - .5) * .5), choose: i => { choice = i; } };
}
