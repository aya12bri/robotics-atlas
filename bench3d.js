// bench3d.js — the 3D wiring bench of components.html: the parts of the bench as real objects on a workbench mat, wired with
// 3D jumper wires. The top of every part is its detailed drawing (parts-art.js) and the tall components stand out in relief
// (headers, chips, heatsinks, capacitors, transducers, relays, motors, batteries, DIN modules, cylinders...).
// Same use as the 2D bench: drag from a pin to a pin to wire, tap a wire to remove it, drag a part to move it,
// drag the empty mat to turn around, right-drag (or two fingers) to pan, wheel or pinch to zoom.
//   window.RA_B3.mount(element, api)  api: { connect(a, b), remove(i), move(iid, x, y, end), pending(key|null) }
//   window.RA_B3.update(state)        state: { parts, wires, bad: Set, wired: Set, pending, D, colorOf(pin), wireColor(a, b) }
//   window.RA_B3.highlight(keys)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const S = 0.01;                                   // 1 px of the 2D bench = 1 cm in the scene
const AR = window.RA_ART;
const MARGIN = 34;                                // room around a part in its texture (leads, labels, its name tag)

// ------------------------------------------------------------------ the relief of each part
// h: height of the body; col: colour of its sides; bb: the body in the drawing [x, y, w, h] (default: all of it), or bc: a round body [cx, cy, r]
// x3: what stands on it: ['box', x, y, w, d, h, colour, {z0, metal}] or ['cyl', cx, cy, r, h, colour, {z0, metal, glass}]
const SILVER = '#c3c9cf', BLACK = '#1c1d21';
const R3 = {
  uno: { h: 7, col: '#0b5f67', x3: [['box', 20, -8, 38, 30, 24, SILVER, { metal: 1 }], ['box', 132, -6, 34, 26, 22, BLACK], ['box', 88, 120, 26, 130, 9, BLACK], ['cyl', 52, 70, 9, 20, '#1f3e8a'], ['cyl', 74, 70, 9, 20, '#1f3e8a'], ['box', 86, 92, 16, 7, 6, SILVER, { metal: 1 }], ['box', 148, 268, 13, 13, 6, '#d9dde1']] },
  esp32: { h: 7, col: '#0d0e10', x3: [['box', 36, 46, 84, 70, 6, SILVER, { metal: 1 }], ['box', 60, 196, 36, 22, 4, BLACK], ['box', 67, 360, 22, 10, 7, SILVER, { metal: 1 }], ['box', 28, 332, 13, 13, 6, '#d9dde1'], ['box', 115, 332, 13, 13, 6, '#d9dde1']] },
  rpi: { h: 7, col: '#135b2c', x3: [['box', 44, 284, 46, 50, 30, SILVER, { metal: 1 }], ['box', 100, 284, 46, 50, 30, SILVER, { metal: 1 }], ['box', 156, 282, 54, 52, 26, SILVER, { metal: 1 }], ['box', 82, 120, 60, 60, 3, '#b9bec4', { metal: 1 }], ['box', 150, 126, 34, 44, 3, BLACK]] },
  fc: { h: 7, col: '#0d0e10', x3: [['box', 62, 60, 52, 52, 4, BLACK], ['box', 74, 16, 28, 14, 8, '#d9d9d9']] },
  tt: { h: 44, col: '#d9a800', bb: [84, 12, 110, 70], x3: [['box', 52, 24, 38, 46, 40, SILVER, { z0: 2, metal: 1 }], ['cyl', 150, 47, 7, 30, '#f2f2f2']] },
  sg90: { h: 40, col: '#2659b8', bb: [80, 18, 104, 70], x3: [['box', 68, 46, 128, 14, 6, '#2f6fd6', { z0: 24 }], ['cyl', 150, 53, 18, 8, '#255ab0'], ['box', 142, 26, 16, 54, 4, '#f2f2f2', { z0: 48 }]] },
  mg996: { h: 50, col: '#121316', bb: [84, 16, 116, 80], x3: [['box', 72, 48, 140, 16, 6, '#26272c', { z0: 32 }], ['cyl', 160, 56, 22, 8, '#2f3036'], ['box', 151, 24, 18, 64, 4, '#e8ebee', { z0: 58 }]] },
  nema17: { h: 70, col: '#1d1e22', bb: [84, 8, 132, 132], x3: [['cyl', 150, 74, 22, 6, SILVER, { metal: 1 }], ['cyl', 150, 74, 7, 34, '#e6eaee', { metal: 1 }], ['box', 76, 56, 12, 40, 14, BLACK, { z0: 0 }]] },
  bldc: { h: 34, col: '#2a2b30', bc: [116, 56, 50], x3: [['cyl', 116, 56, 22, 8, '#2a2b30'], ['cyl', 116, 56, 8, 22, SILVER, { metal: 1 }], ['box', 4, 46, 14, 20, 10, '#e5c400', { z0: 0 }]] },
  l298n: { h: 7, col: '#8e1b21', x3: [['box', 62, 20, 96, 86, 46, BLACK, { metal: 1 }], ['box', 78, 108, 64, 22, 12, BLACK], ['cyl', 80, 162, 13, 26, '#1d3f86'], ['cyl', 140, 162, 13, 26, '#1d3f86'], ['box', 98, 196, 24, 14, 6, BLACK]] },
  tb6612: { h: 7, col: '#7a1431', x3: [['box', 58, 110, 36, 46, 3, BLACK], ['cyl', 76, 210, 10, 14, '#222']] },
  pca9685: { h: 7, col: '#123c73', x3: [['box', 96, 66, 46, 46, 3, BLACK], ['cyl', 80, 140, 12, 22, '#1d1e22']] },
  a4988: { h: 7, col: '#135b2c', x3: [['box', 46, 50, 58, 50, 20, '#2b2d33', { metal: 1 }], ['box', 64, 116, 18, 18, 5, '#d7dbe0']] },
  esc4: { h: 7, col: '#0d0e10', x3: [[70, 32], [100, 32], [70, 72], [100, 72], [70, 112], [100, 112], [70, 152], [100, 152]].map(([x, y]) => ['box', x, y, 22, 22, 3, BLACK]) },
  relaymod: { h: 7, col: '#123c73', x3: [['box', 50, 20, 76, 64, 40, '#2b6fe0']] },
  lipo2s: { h: 36, col: '#163f86', bb: [6, 10, 150, 84], x3: [['box', 196, 32, 22, 42, 16, '#f2c01a', { z0: 0 }]] },
  lipo4s: { h: 40, col: '#16171a', bb: [6, 10, 160, 92], x3: [['box', 206, 36, 22, 42, 16, '#f2c01a', { z0: 0 }]] },
  aa4: { h: 30, col: '#16171a', bb: [6, 8, 160, 96] },
  psu12: { h: 40, col: '#16171a', bb: [6, 12, 130, 88], x3: [['box', 176, 44, 16, 24, 12, BLACK, { z0: 0 }]] },
  usbbank: { h: 24, col: '#c9ced3', bb: [6, 12, 140, 80] },
  buck: { h: 7, col: '#123c73', x3: [['box', 70, 30, 44, 44, 20, '#2a2b30'], ['cyl', 48, 82, 11, 24, '#1f3e8a'], ['cyl', 142, 82, 11, 24, '#1f3e8a'], ['box', 124, 22, 30, 24, 6, BLACK], ['box', 120, 54, 18, 18, 12, '#2a6fd6']] },
  ams1117: { h: 7, col: '#123c73', x3: [['box', 44, 26, 42, 30, 6, BLACK]] },
  hcsr04: { h: 7, col: '#123c73', x3: [['cyl', 52, 48, 30, 26, SILVER, { metal: 1 }], ['cyl', 168, 48, 30, 26, SILVER, { metal: 1 }], ['box', 102, 22, 16, 7, 5, SILVER, { metal: 1 }]] },
  mpu6050: { h: 7, col: '#123c73', x3: [['box', 48, 42, 30, 30, 3, BLACK]] },
  vl53: { h: 7, col: '#4a1d66', x3: [['box', 54, 34, 26, 16, 4, BLACK]] },
  oled: { h: 7, col: '#0d0e10', x3: [['box', 10, 30, 130, 82, 4, '#0c1020']] },
  gps: { h: 7, col: '#123c73', x3: [['box', 44, 24, 72, 72, 8, '#c9b48a'], ['cyl', 108, 116, 9, 4, SILVER, { metal: 1 }]] },
  tcrt: { h: 7, col: '#123c73', x3: [['box', 100, 26, 18, 18, 10, BLACK], ['box', 100, 48, 18, 18, 10, '#2a6fd6'], ['box', 56, 30, 18, 18, 10, '#2a6fd6']] },
  ld06: { h: 40, col: '#16171a', bc: [118, 70, 58], x3: [['cyl', 118, 70, 50, 14, '#2a2b30']] },
  elrs: { h: 6, col: '#0d0e10', bb: [0, 0, 70, 92], x3: [['box', 108, 42, 40, 8, 8, '#2a2b30', { z0: 0 }]] },
  hc05: { h: 7, col: '#123c73', x3: [['box', 44, 10, 96, 80, 4, '#2f5fb3']] },
  nrf24: { h: 7, col: '#0e3d21', x3: [['box', 56, 60, 34, 34, 3, BLACK]] },
  mcp2515: { h: 7, col: '#123c73', x3: [['box', 60, 40, 52, 24, 7, BLACK], ['box', 60, 96, 52, 22, 7, BLACK], ['box', 72, 74, 16, 7, 6, SILVER, { metal: 1 }]] },
  max485: { h: 7, col: '#123c73', x3: [['box', 64, 44, 40, 28, 7, BLACK]] },
  led: { h: 2, col: '#d23a3f', bb: [14, 50, 44, 6], x3: [['cyl', 36, 36, 22, 30, '#e5484d', { z0: 4, glass: 1 }]] },
  res: { h: 18, col: '#d6b98a', bb: [44, 9, 62, 22] },
  btn: { h: 16, col: '#16171a', bb: [30, 5, 60, 60], x3: [['cyl', 60, 35, 16, 8, '#2a2b30']] },
  cap: { h: 40, col: '#1f3e8a', bb: [14, 6, 52, 84] },
  fuse: { h: 14, col: '#16171a', bb: [48, 10, 64, 40], x3: [['box', 62, 4, 36, 30, 20, '#e5484d', { glass: 1 }]] },
  shifter: { h: 7, col: '#7a1431', x3: [['box', 56, 30, 14, 12, 3, BLACK], ['box', 80, 30, 14, 12, 3, BLACK]] },
  psu24: { h: 64, col: '#cfd3d7', din: 1 },
  plc: { h: 64, col: '#cfd3d7', din: 1, x3: [['box', 26, 60, 120, 56, 3, '#1f2a1f']] },
  indpnp: { h: 30, col: '#9aa3ab', bb: [106, 22, 104, 32], metal: 1, x3: [['box', 208, 24, 18, 28, 26, '#2f6fd6', { z0: 2 }], ['box', 150, 16, 12, 44, 34, '#8f969d', { z0: 0, metal: 1 }], ['box', 166, 16, 12, 44, 34, '#8f969d', { z0: 0, metal: 1 }]] },
  photo: { h: 40, col: '#d9a800', bb: [98, 14, 90, 72], x3: [['box', 178, 24, 20, 52, 34, BLACK, { z0: 0 }]] },
  limit: { h: 40, col: '#a9b0b7', bb: [30, 40, 120, 66], x3: [['box', 70, 22, 40, 22, 30, '#8f969d', { z0: 10 }], ['cyl', 136, 6, 8, 12, '#2a2b30', { z0: 30 }]] },
  pbstart: { h: 26, col: '#16171a', bb: [25, 56, 100, 46], x3: [['cyl', 75, 36, 32, 20, SILVER, { z0: 0, metal: 1 }], ['cyl', 75, 36, 26, 34, '#2e9e4f', { z0: 0 }]] },
  pbstop: { h: 26, col: '#16171a', bb: [25, 56, 100, 46], x3: [['cyl', 75, 36, 32, 20, SILVER, { z0: 0, metal: 1 }], ['cyl', 75, 36, 26, 34, '#d7262b', { z0: 0 }]] },
  estop: { h: 26, col: '#16171a', bb: [30, 84, 100, 44], x3: [['cyl', 80, 50, 46, 18, '#f2c01a', { z0: 0 }], ['cyl', 80, 50, 32, 40, '#d7262b', { z0: 0 }]] },
  lamp: { h: 24, col: '#16171a', bb: [22, 54, 86, 42], x3: [['cyl', 65, 34, 30, 16, SILVER, { z0: 0, metal: 1 }], ['cyl', 65, 34, 24, 30, '#2e9e4f', { z0: 0, glass: 1 }]] },
  irelay: { h: 64, col: '#cfd3d7', din: 1, x3: [['box', 28, 92, 84, 80, 30, '#c9d6e4', { glass: 1 }]] },
  contactor: { h: 70, col: '#cfd3d7', din: 1, x3: [['box', 44, 70, 102, 70, 10, '#d5d9dd']] },
  motor3: { h: 96, col: '#3c5a74', bb: [36, 46, 170, 100], metal: 1, x3: [['box', 66, 6, 114, 46, 110, '#5b7b98', { z0: 0 }], ['box', 200, 56, 34, 80, 86, '#3c5a74', { z0: 6 }], ['cyl', 247, 96, 8, 26, SILVER, { z0: 36, metal: 1 }], ['box', 14, 60, 26, 72, 80, '#2f475c', { z0: 8 }]] },
  air: { h: 50, col: '#a9b0b7', bb: [40, 34, 80, 52], metal: 1, x3: [['cyl', 80, 119, 24, 70, '#cfe3f3', { z0: 0, glass: 1 }], ['cyl', 80, 26, 22, 14, '#e6e8ea', { z0: 40 }], ['box', 10, 46, 30, 28, 40, '#9aa3ab', { z0: 0, metal: 1 }], ['box', 120, 50, 24, 20, 40, '#9aa3ab', { z0: 0, metal: 1 }]] },
  valve: { h: 44, col: '#8f969d', bb: [100, 40, 120, 90], metal: 1, x3: [['box', 30, 30, 72, 76, 66, BLACK, { z0: 0 }]] },
  cyl: { h: 44, col: '#a9b0b7', bb: [20, 30, 196, 48], metal: 1, x3: [['box', 216, 48, 92, 12, 12, '#dfe3e7', { z0: 16, metal: 1 }], ['box', 300, 42, 18, 24, 26, '#8f969d', { z0: 9, metal: 1 }]] }
};

// ------------------------------------------------------------------ the table under the parts: four surfaces to choose from
// ink: the colour of what is written on the table (lead names, name tags); halo: the outline around it
const SURF = {
  studio: { bg: '#e9edf2', ink: '#2b3138', halo: '#ffffff', hemi: ['#ffffff', '#b9c3cd', 1.25], sun: 1.55, tile: 1.28, rough: 0.9,
    draw(x) { x.fillStyle = '#f6f7f9'; x.fillRect(0, 0, 512, 512); grid(x, 64, 'rgba(70,90,110,0.16)', 2); grid(x, 16, 'rgba(70,90,110,0.07)', 1); } },
  wood: { bg: '#241a12', ink: '#fff6ea', halo: '#4a2f17', hemi: ['#fff1de', '#3a2a1c', 0.95], sun: 1.9, tile: 3.2, rough: 0.7,
    draw(x) {
      const cols = ['#b98552', '#a8743f', '#c39060', '#ae7b47'];
      for (let p = 0; p < 4; p++) {
        const y0 = p * 128; x.fillStyle = cols[p]; x.fillRect(0, y0, 512, 128);
        for (let i = 0; i < 46; i++) {                                    // the grain: long wavy lines, darker and lighter
          const yy = y0 + 4 + Math.random() * 120, a = 2 + Math.random() * 5, f = 0.004 + Math.random() * 0.01, ph = Math.random() * 6;
          x.strokeStyle = Math.random() < 0.7 ? `rgba(80,45,15,${0.08 + Math.random() * 0.14})` : `rgba(255,225,180,${0.06 + Math.random() * 0.08})`; x.lineWidth = 0.6 + Math.random() * 1.6;
          x.beginPath(); for (let xx = 0; xx <= 512; xx += 8) { const v = yy + Math.sin(xx * f * 6.28 + ph) * a; if (xx) x.lineTo(xx, v); else x.moveTo(xx, v); } x.stroke();
        }
        x.fillStyle = 'rgba(40,22,8,0.55)'; x.fillRect(0, y0, 512, 2);   // the joint between two planks
      }
    } },
  esd: { bg: '#18202a', ink: '#e8eef5', halo: '#22303e', hemi: ['#eef4ff', '#1e2834', 0.95], sun: 1.85, tile: 1.28, rough: 0.85,
    draw(x) { x.fillStyle = '#3a5068'; x.fillRect(0, 0, 512, 512); grid(x, 64, 'rgba(255,255,255,0.13)', 1.5); for (let i = 8; i < 512; i += 16) for (let j = 8; j < 512; j += 16) { x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(i, j, 2, 2); } } },
  green: { bg: '#15211d', ink: '#e8f0ea', halo: '#1f4a3d', hemi: ['#eef6ff', '#1d2a24', 0.9], sun: 1.9, tile: 1.28, rough: 0.95,
    draw(x) { x.fillStyle = '#2c6150'; x.fillRect(0, 0, 512, 512); grid(x, 64, 'rgba(255,255,255,0.10)', 2); grid(x, 16, 'rgba(255,255,255,0.05)', 1); } }
};
function grid(x, step, col, w) { x.strokeStyle = col; x.lineWidth = w; for (let i = 0; i <= 512; i += step) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); } }
let surf = SURF.studio;

// ------------------------------------------------------------------ textures: the drawing of each part, rendered once
const texCache = new Map();
function artTexture(P, label, onReady) {
  const ck = P.id + '|' + surf.ink;
  if (texCache.has(ck)) return texCache.get(ck);
  const g = AR.geom(P), vx = -MARGIN, vy = -MARGIN, vw = g.w + 2 * MARGIN, vh = g.h + 2 * MARGIN + 26;
  const k = Math.min(3, 2048 / Math.max(vw, vh));
  const canvas = document.createElement('canvas'); canvas.width = Math.round(vw * k); canvas.height = Math.round(vh * k);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const name = String(Array.isArray(P.n) ? P.n[(window.RA && RA.lang === 'fr') ? 1 : 0] : P.n).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="${vx} ${vy} ${vw} ${vh}"><style>text{font-family:'IBM Plex Mono',ui-monospace,Menlo,Consolas,monospace}</style>`
    + AR.svg(P, label).replace(/#e8f0ea/g, surf.ink) + `<text x="${g.w / 2}" y="${g.h + 24}" font-size="13" font-weight="700" text-anchor="middle" fill="${surf.ink}" stroke="${surf.halo}" stroke-width="3" paint-order="stroke" style="font-family:'IBM Plex Sans',system-ui,sans-serif">${name}</text></svg>`;
  const img = new Image();
  img.onload = () => { const c = canvas.getContext('2d'); c.drawImage(img, 0, 0, canvas.width, canvas.height); tex.needsUpdate = true; onReady(); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const t = { tex, vx, vy, vw, vh };
  texCache.set(ck, t); return t;
}
// a flat shape lying on the bench, its UVs taken from the drawing so it shows exactly that part of it
function decal(shape, T, y, mat) {
  const geo = new THREE.ShapeGeometry(shape, 24);
  const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getY(i); uv[i * 2] = (x - T.vx) / T.vw; uv[i * 2 + 1] = 1 - (z - T.vy) / T.vh; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.rotateX(Math.PI / 2);                                         // the shape's y becomes the bench's z (towards the viewer)
  geo.scale(S, 1, S); geo.translate(0, y * S, 0);
  return new THREE.Mesh(geo, mat);
}
const rectShape = (x, y, w, h) => { const s = new THREE.Shape(); s.moveTo(x, y); s.lineTo(x + w, y); s.lineTo(x + w, y + h); s.lineTo(x, y + h); s.lineTo(x, y); return s; };
const circShape = (cx, cy, r) => { const s = new THREE.Shape(); s.absarc(cx, cy, r, 0, Math.PI * 2, false); return s; };

// ------------------------------------------------------------------ materials
const matCache = new Map();
function mat(col, o) {
  o = o || {};
  const key = col + JSON.stringify(o);
  if (matCache.has(key)) return matCache.get(key);
  const m = o.glass ? new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.15, metalness: 0, transmission: 0.35, transparent: true, opacity: 0.85, clearcoat: 1 })
    : new THREE.MeshStandardMaterial({ color: col, roughness: o.metal ? 0.3 : 0.55, metalness: o.metal ? 0.8 : 0.05, envMapIntensity: o.metal ? 0.9 : 0.35 });
  matCache.set(key, m); return m;
}

// ------------------------------------------------------------------ the scene
let renderer, scene, camera, controls, host, api, root, mat3, need = false, state = null, framed = '';
const hits = [], wireMeshes = [], bodies = [];
let lastPins = {};
let hoverKey = null, hl = new Set(), hlTimer = 0;

function mount(el, a) {
  host = el; api = a;
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  scene.background = new THREE.Color(); scene.fog = new THREE.Fog('#000', 26, 62);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  camera = new THREE.PerspectiveCamera(38, 1, 0.05, 200);
  const hemi = new THREE.HemisphereLight(); scene.add(hemi); scene.userData.hemi = hemi;
  const sun = new THREE.DirectionalLight('#fff4e2', 1.9); sun.position.set(-6, 14, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
  scene.add(sun); scene.add(sun.target); scene.userData.sun = sun;
  // the table: its surface is painted by setSurface
  mat3 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, envMapIntensity: 0.15 }));
  mat3.rotation.x = -Math.PI / 2; mat3.receiveShadow = true; scene.add(mat3);
  setSurface(a.surface || 'studio', true);
  root = new THREE.Group(); scene.add(root);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.12; controls.maxPolarAngle = Math.PI * 0.47; controls.minDistance = 2; controls.maxDistance = 40;
  controls.addEventListener('change', render);
  renderer.domElement.addEventListener('pointerdown', onDown, true);   // before the controls: a pin or a part takes the gesture
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerup', onUp);
  renderer.domElement.addEventListener('pointerleave', () => { if (hoverKey) { hoverKey = null; render(); } });
  renderer.domElement.style.touchAction = 'none';
  new ResizeObserver(resize).observe(host); resize();
  (function loop() { requestAnimationFrame(loop); if (controls.update() || need) { need = false; renderer.render(scene, camera); } })();
}
function render() { need = true; }
function setSurface(name, quiet) {
  surf = SURF[name] || SURF.studio;
  const c = document.createElement('canvas'); c.width = c.height = 512; surf.draw(c.getContext('2d'));
  const gt = new THREE.CanvasTexture(c); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8;
  if (mat3.material.map) mat3.material.map.dispose();
  mat3.material.map = gt; mat3.material.roughness = surf.rough; mat3.material.needsUpdate = true;
  scene.background.set(surf.bg); scene.fog.color.set(surf.bg);
  const hm = scene.userData.hemi; hm.color.set(surf.hemi[0]); hm.groundColor.set(surf.hemi[1]); hm.intensity = surf.hemi[2];
  scene.userData.sun.intensity = surf.sun;
  if (!quiet && state) update(state);
}
function resize() {
  const w = host.clientWidth || 800, h = host.clientHeight || 500;
  renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
  camera.aspect = w / h; camera.updateProjectionMatrix(); render();
}

// ------------------------------------------------------------------ build the bench from the state
function anchorOf(st, pin, body, inside) {                           // the point where a wire plugs in, above the pin
  const top = inside ? body : 0;
  return { hdr: top + 30, hdr3: top + 30, pad: top + 3, pad3: top + 3, scr: top + 20, term: top + 6, lead: 5, lead3: 5, leg: 3, xt60: 9, fit: (inside ? body : 0) + 12 }[st] || top + 4;
}
function update(st) {
  state = st;
  root.clear(); hits.length = 0; wireMeshes.length = 0; bodies.length = 0;
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  const label = (P) => (id) => { const q = P.pins.find((o) => o.id === id); return P.label && P.label[id] ? (Array.isArray(P.label[id]) ? P.label[id][(window.RA && RA.lang === 'fr') ? 1 : 0] : P.label[id]) : id; };
  const pinWorld = {};
  st.parts.forEach((p) => {
    const P = st.D.byId[p.pid]; if (!P) return;
    const g = AR.geom(P), r3 = R3[P.id] || { h: 7, col: '#333' }, T = artTexture(P, label(P), render);
    minX = Math.min(minX, p.x - MARGIN); minY = Math.min(minY, p.y - MARGIN); maxX = Math.max(maxX, p.x + g.w + MARGIN); maxY = Math.max(maxY, p.y + g.h + MARGIN + 30);
    const grp = new THREE.Group(); grp.position.set(p.x * S, 0, p.y * S); grp.userData.iid = p.iid; root.add(grp);
    const top = new THREE.MeshStandardMaterial({ map: T.tex, roughness: 0.48, metalness: 0.05, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, envMapIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -1 });
    const flat = new THREE.MeshStandardMaterial({ map: T.tex, roughness: 0.8, transparent: true, alphaTest: 0.04, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide, envMapIntensity: 0.2 });
    // the drawing lying on the mat: the leads, the labels and the name tag around the body
    const floor = decal(rectShape(T.vx, T.vy, T.vw, T.vh), T, 0.4, flat); floor.receiveShadow = true; floor.renderOrder = 1; grp.add(floor);
    // the body
    const h = r3.h, sideM = mat(r3.col, { metal: r3.metal });
    let body;
    if (r3.bc) {
      const [cx, cy, rr] = r3.bc;
      body = new THREE.Mesh(new THREE.CylinderGeometry(rr * S, rr * S, h * S, 48), sideM); body.position.set(cx * S, h * S / 2, cy * S);
      grp.add(decal(rectShape(cx - rr, cy - rr, 2 * rr, 2 * rr), T, h + 0.2, top));   // the drawing is transparent outside the round body
    } else {
      const [bx, by, bw, bh] = r3.bb || [0, 0, g.w, g.h];
      const rad = Math.min(r3.din ? 6 : 4, bw / 4, bh / 4, h / 2.2) * S;
      body = new THREE.Mesh(new RoundedBoxGeometry(bw * S, h * S, bh * S, 3, rad), sideM); body.position.set((bx + bw / 2) * S, h * S / 2, (by + bh / 2) * S);
      grp.add(decal(rectShape(bx + 0.6, by + 0.6, bw - 1.2, bh - 1.2), T, h + 0.2, top));
      if (r3.din) { const rail = new THREE.Mesh(new THREE.BoxGeometry((bw + 30) * S, 8 * S, 34 * S), mat('#a7adb3', { metal: 1 })); rail.position.set((bx + bw / 2) * S, 4 * S, (by + bh / 2) * S); rail.receiveShadow = true; grp.add(rail); }
    }
    body.castShadow = body.receiveShadow = true; body.userData.iid = p.iid; grp.add(body); bodies.push(body);
    // what stands on it
    (r3.x3 || []).forEach(([kind, a, b, c2, d, e, col, o]) => {
      o = o || {};
      const z0 = o.z0 !== undefined ? o.z0 : h;
      let m;
      if (kind === 'box') {
        const [x0, y0, w0, d0, h0] = [a, b, c2, d, e];
        m = new THREE.Mesh(new RoundedBoxGeometry(w0 * S, h0 * S, d0 * S, 2, Math.min(2.5, w0 / 5, d0 / 5, h0 / 2.2) * S), mat(col, o));
        m.position.set((x0 + w0 / 2) * S, (z0 + h0 / 2) * S, (y0 + d0 / 2) * S);
        if (!o.glass) grp.add(decal(rectShape(x0 + 0.8, y0 + 0.8, w0 - 1.6, d0 - 1.6), T, z0 + h0 + 0.2, top));
      }
      if (m) { m.castShadow = true; m.receiveShadow = true; m.userData.iid = p.iid; grp.add(m); bodies.push(m); }
    });
    (r3.x3 || []).filter((x3) => x3[0] === 'cyl').forEach(([, cx, cy, rr, h0, col, o]) => {
      o = o || {};
      const z0 = o.z0 !== undefined ? o.z0 : h;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rr * S, rr * S, h0 * S, 40), mat(col, o));
      m.position.set(cx * S, (z0 + h0 / 2) * S, cy * S); m.castShadow = true; m.receiveShadow = true; m.userData.iid = p.iid; grp.add(m); bodies.push(m);
      if (!o.glass) grp.add(decal(rectShape(cx - rr * 0.7, cy - rr * 0.7, rr * 1.4, rr * 1.4), T, z0 + h0 + 0.2, top));
      else { const dome = new THREE.Mesh(new THREE.SphereGeometry(rr * S, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(col, o)); dome.position.set(cx * S, (z0 + h0) * S, cy * S); dome.castShadow = true; grp.add(dome); }
    });
    // the pins: real headers, screw terminals and connectors, with an invisible target to grab them
    const [bx, by, bw, bh] = r3.bc ? [r3.bc[0] - r3.bc[2], r3.bc[1] - r3.bc[2], 2 * r3.bc[2], 2 * r3.bc[2]] : (r3.bb || [0, 0, g.w, g.h]);
    P.pins.forEach((q) => {
      const pp = g.pins[q.id];
      // the height under the pin: the body, or what stands on it (the terminal box of a motor...)
      let top = pp.x >= bx - 1 && pp.x <= bx + bw + 1 && pp.y >= by - 1 && pp.y <= by + bh + 1 ? h : 0;
      (r3.x3 || []).forEach(([k3, x0, y0, w0, d0, h0, , o3]) => { if (k3 === 'box' && pp.x >= x0 - 1 && pp.x <= x0 + w0 + 1 && pp.y >= y0 - 1 && pp.y <= y0 + d0 + 1) top = Math.max(top, ((o3 && o3.z0 !== undefined) ? o3.z0 : h) + h0); });
      const inside = top > 0, base = top, ay = anchorOf(pp.st, q, top, inside);
      if (pp.st === 'hdr' || pp.st === 'hdr3') {
        const hb = new THREE.Mesh(new THREE.BoxGeometry(12 * S, 12 * S, 12 * S), mat('#111214')); hb.position.set(pp.x * S, (base + 6) * S, pp.y * S); hb.castShadow = true; grp.add(hb);
        const pin = new THREE.Mesh(new THREE.BoxGeometry(2.6 * S, 18 * S, 2.6 * S), mat('#d9b44a', { metal: 1 })); pin.position.set(pp.x * S, (base + 20) * S, pp.y * S); pin.castShadow = true; grp.add(pin);
      } else if (pp.st === 'scr') {
        const tb = new THREE.Mesh(new RoundedBoxGeometry(18 * S, 18 * S, 22 * S, 2, 2 * S), mat(pp.col || '#2a67c9')); tb.position.set(pp.x * S, (base + 9) * S, pp.y * S); tb.castShadow = true; grp.add(tb);
        const sc = new THREE.Mesh(new THREE.CylinderGeometry(5 * S, 5 * S, 3 * S, 20), mat(SILVER, { metal: 1 })); sc.position.set(pp.x * S, (base + 19) * S, pp.y * S); grp.add(sc);
      } else if (pp.st === 'term') {
        const sc = new THREE.Mesh(new THREE.CylinderGeometry(6 * S, 6 * S, 4 * S, 20), mat(SILVER, { metal: 1 })); sc.position.set(pp.x * S, (base + 2) * S, pp.y * S); grp.add(sc);
      } else if (pp.st === 'lead' || pp.st === 'lead3') {
        const hs = new THREE.Mesh(new RoundedBoxGeometry(12 * S, 8 * S, 9 * S, 2, 1.5 * S), mat('#1d1e22')); hs.position.set((pp.x + (pp.d === 'r' ? -5 : 5)) * S, 4 * S, pp.y * S); hs.castShadow = true; grp.add(hs);
      } else if (pp.st === 'fit') {
        const ft = new THREE.Mesh(new THREE.CylinderGeometry(8 * S, 8 * S, 10 * S, 24), mat('#0ea5e9')); ft.position.set(pp.x * S, (base + 5) * S, pp.y * S); ft.castShadow = true; grp.add(ft);
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(5 * S, 5 * S, 10.4 * S, 24), mat('#e6f4fb')); ring.position.copy(ft.position); grp.add(ring);
      }
      const key = p.iid + '.' + q.id;
      const hit = new THREE.Mesh(new THREE.SphereGeometry(11 * S, 12, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hit.position.set(pp.x * S, ay * S, pp.y * S); hit.userData.key = key; grp.add(hit); hits.push(hit);
      pinWorld[key] = { pos: new THREE.Vector3((p.x + pp.x) * S, ay * S, (p.y + pp.y) * S), d: pp.d, q };
      // a coloured ring when the pin is used, red when it is wrong, yellow when it is selected
      const ringCol = st.bad.has(key) ? '#ff4d5e' : (st.pending === key || hl.has(key)) ? '#ffd60a' : hoverKey === key ? '#ffffff' : st.wired.has(key) ? st.colorOf(q) : null;
      if (ringCol) { const rg = new THREE.Mesh(new THREE.TorusGeometry(9 * S, 1.8 * S, 8, 28), new THREE.MeshBasicMaterial({ color: ringCol, toneMapped: false })); rg.rotation.x = Math.PI / 2; rg.position.set(pp.x * S, (ay + (pp.st === 'hdr' ? -12 : 1)) * S, pp.y * S); grp.add(rg); }
    });
  });
  lastPins = pinWorld;
  // the jumper wires: a soft arc from pin to pin, with a black plug at each end
  const DIRV = { l: [-1, 0], r: [1, 0], t: [0, -1], b: [0, 1] };
  st.wires.forEach((w, i) => {
    const A = pinWorld[w[0]], B = pinWorld[w[1]]; if (!A || !B) return;
    const col = st.wireColor(A.q, B.q), bad = st.bad.has(w[0]) || st.bad.has(w[1]);
    const da = DIRV[A.d] || [1, 0], db = DIRV[B.d] || [1, 0], dist = A.pos.distanceTo(B.pos);
    const lift = Math.min(1.3, 0.25 + dist * 0.12), out = Math.min(0.5, 0.18 + dist * 0.05);
    const pA1 = A.pos.clone().add(new THREE.Vector3(da[0] * out * 0.6, 0.18, da[1] * out * 0.6));
    const pB1 = B.pos.clone().add(new THREE.Vector3(db[0] * out * 0.6, 0.18, db[1] * out * 0.6));
    const mid = A.pos.clone().lerp(B.pos, 0.5); mid.y = Math.max(A.pos.y, B.pos.y) + lift;
    const curve = new THREE.CatmullRomCurve3([A.pos.clone().add(new THREE.Vector3(0, 0.06, 0)), pA1, mid, pB1, B.pos.clone().add(new THREE.Vector3(0, 0.06, 0))], false, 'centripetal');
    const air = A.q.k === 'air' || B.q.k === 'air', mains = A.q.k === 'mains' || B.q.k === 'mains';
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, (air ? 3.6 : mains ? 3.4 : 2.3) * S, 10, false),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: air ? 0.2 : 0.4, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.35, envMapIntensity: 0.5, transparent: air, opacity: air ? 0.8 : 1, emissive: bad ? '#ff1f3a' : '#000', emissiveIntensity: bad ? 0.35 : 0 }));
    tube.castShadow = true; tube.userData.wire = i; root.add(tube); wireMeshes.push(tube);
    if (!air) [A, B].forEach((E) => { const plug = new THREE.Mesh(new RoundedBoxGeometry(6.5 * S, 14 * S, 6.5 * S, 2, 1.2 * S), mat('#16171a')); plug.position.copy(E.pos).add(new THREE.Vector3(0, 0.07, 0)); plug.castShadow = true; plug.userData.wire = i; root.add(plug); wireMeshes.push(plug); });
  });
  // the mat under everything, the shadow camera on the bench, and a first view that shows it all
  const cx = (minX + maxX) / 2 * S, cz = (minY + maxY) / 2 * S, sw = (maxX - minX) * S + 3, sd = (maxY - minY) * S + 3;
  mat3.scale.set(sw + 40, sd + 40, 1);   // a big mat: its edge stays out of sight mat3.position.set(cx, 0, cz);
  mat3.material.map.repeat.set(mat3.scale.x / surf.tile, mat3.scale.y / surf.tile);
  const sun = scene.userData.sun; sun.target.position.set(cx, 0, cz); sun.position.set(cx - 6, 14, cz + 8);
  const half = Math.max(sw, sd) / 2 + 1; Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half }); sun.shadow.camera.updateProjectionMatrix();
  const frameKey = st.frameKey || '';
  if (frameKey !== framed) {
    framed = frameKey;
    const span = Math.max((sw - 3) * 0.92, (sd - 3) * 1.3) * Math.max(1, 1.45 / camera.aspect);   // the parts fill the view; a tall phone screen needs the camera further back
    controls.target.set(cx, 0, cz + 0.4);
    camera.position.set(cx, span * 0.78, cz + span * 0.66);
    camera.lookAt(cx, 0, cz); controls.update();
  }
  root.updateMatrixWorld(true);                                     // the pins can be picked at once, before the next frame
  render();
}
function highlight(keys) {
  hl = new Set(keys); clearTimeout(hlTimer); if (state) update(state);
  hlTimer = setTimeout(() => { hl = new Set(); if (state) update(state); }, 2200);
}

// ------------------------------------------------------------------ pointer: wire, unwire, move, or turn the view
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let mode = null, startKey = null, startXY = null, moved = false, temp = null, drag = null;
// the pin under the pointer: of all the pins the ray touches, the one whose centre is closest to the ray
const pickPin = (e) => {
  const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
  let best = null, bd = 1e9; ray.intersectObjects(hits, false).forEach((h) => { const d = ray.ray.distanceSqToPoint(h.object.getWorldPosition(new THREE.Vector3())); if (d < bd) { bd = d; best = h; } });
  return best;
};
const pick = (e, list) => { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObjects(list, false)[0]; };
const onPlane = (e, y) => { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); const p = new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), p) ? p : null; };
function onDown(e) {
  if (e.button !== 0 || !state) return;
  moved = false; startXY = [e.clientX, e.clientY];
  const h = pickPin(e);
  if (h) { mode = 'wire'; startKey = h.object.userData.key; controls.enabled = false; renderer.domElement.setPointerCapture(e.pointerId); return; }
  const w = pick(e, wireMeshes), b = pick(e, bodies);
  if (w && (!b || w.distance <= b.distance)) { mode = 'unwire'; controls.enabled = false; startKey = w.object.userData.wire; return; }
  if (b && state.movable) {
    const iid = b.object.userData.iid, p = state.parts.find((o) => o.iid === iid), at = onPlane(e, 0);
    if (p && at) { mode = 'move'; drag = { p, dx: at.x / S - p.x, dy: at.z / S - p.y }; controls.enabled = false; renderer.domElement.setPointerCapture(e.pointerId); renderer.domElement.style.cursor = 'grabbing'; return; }
  }
  mode = 'orbit';
}
function onMove(e) {
  if (startXY && Math.hypot(e.clientX - startXY[0], e.clientY - startXY[1]) > 4) moved = true;
  if (mode === 'wire') {
    const a = hits.find((o) => o.userData.key === startKey); if (!a) return;
    const A = a.getWorldPosition(new THREE.Vector3()), B = onPlane(e, A.y) || A;
    if (!temp) { temp = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: '#ffd60a', dashSize: 0.08, gapSize: 0.05, depthTest: false })); temp.renderOrder = 10; scene.add(temp); }
    temp.geometry.setFromPoints([A, B]); temp.computeLineDistances(); render(); return;
  }
  if (mode === 'move' && drag) {
    const at = onPlane(e, 0); if (!at) return;
    drag.p.x = Math.round(at.x / S - drag.dx); drag.p.y = Math.round(at.z / S - drag.dy);
    if (!drag.raf) drag.raf = requestAnimationFrame(() => { if (drag) { drag.raf = 0; update(state); } });   // the wires follow the part
    return;
  }
  if (!mode) {
    const h = pickPin(e), k = h ? h.object.userData.key : null;
    const w = !k && pick(e, wireMeshes), b = !k && !w && state && state.movable && pick(e, bodies);
    renderer.domElement.style.cursor = k ? 'crosshair' : w ? 'pointer' : b ? 'grab' : 'default';
    if (k !== hoverKey) { hoverKey = k; if (state) update(state); }
  }
}
function onUp(e) {
  const m = mode; mode = null; controls.enabled = true;
  if (temp) { scene.remove(temp); temp.geometry.dispose(); temp = null; render(); }
  if (m === 'wire') {
    const h = pickPin(e), to = h && h.object.userData.key;
    if (to && to !== startKey) api.connect(startKey, to);
    else if (!moved) { if (state.pending && state.pending !== startKey) api.connect(state.pending, startKey); else api.pending(state.pending === startKey ? null : startKey); }
  } else if (m === 'unwire') { if (!moved) api.remove(startKey); }
  else if (m === 'move' && drag) { api.move(drag.p.iid, drag.p.x, drag.p.y, true); drag = null; renderer.domElement.style.cursor = 'grab'; }
  else if (m === 'orbit' && !moved && state && state.pending) api.pending(null);
  startXY = null;
}

// where a pin is on the screen (used by the tests of the page, and handy to point at a pin)
function screenOf(key) {
  const p = lastPins[key]; if (!p) return null;
  const v = p.pos.clone().project(camera), r = renderer.domElement.getBoundingClientRect();
  return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
}
window.RA_B3 = { mount, update, highlight, screenOf, setSurface, SURFACES: Object.keys(SURF) };
window.dispatchEvent(new Event('ra-b3-ready'));
