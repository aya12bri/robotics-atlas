// anatomy.js — 3D anatomy of a robot (6-axis, SCARA or cobot, chosen by <body data-robot="six|scara|cobot">):
// coloured joint rings, an X-ray view of the motors, gearboxes, controller and cables, and a card per axis.
// Texts shown from JavaScript use L(english, french).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const FR = (window.RA && RA.lang) === 'fr', L = (en, fr) => (FR ? fr : en);
const D2R = Math.PI / 180;
const KIND = (document.getElementById('anatView') || document.body).dataset.robot || document.body.dataset.robot || 'six';
const ALLCOL = ['#2f6bff', '#2e9e5b', '#ff9f43', '#8a5cf6', '#ff5a5f', '#1fb5c9'];
const CFG = {
  six: { n: 6, col: ALLCOL, lim: [[-170, 170], [-100, 100], [-60, 140], [-180, 180], [-115, 115], [-180, 180]], home: [0, 30, 40, 0, -90, 0], unit: ['°', '°', '°', '°', '°', '°'],
    playBase: [0, 30, 40, 0, -60, 0], playAmp: [70, 25, 25, 80, 35, 120], cam: [1.9, 1.3, 2.1], target: [0.35, 0.7, 0], special: [4, 0] },
  scara: { n: 4, col: [ALLCOL[0], ALLCOL[1], ALLCOL[3], ALLCOL[5]], lim: [[-130, 130], [-145, 145], [0, 30], [-180, 180]], home: [30, 60, 10, 0], unit: ['°', '°', ' cm', '°'],
    playBase: [30, 60, 15, 0], playAmp: [60, 50, 14, 120], cam: [1.7, 1.4, 1.9], target: [0.45, 0.45, 0], special: [1, 0] },
  cobot: { n: 6, col: ALLCOL, lim: [[-180, 180], [-100, 100], [-150, 150], [-180, 180], [-120, 120], [-180, 180]], home: [0, 30, 40, -90, 90, 0], unit: ['°', '°', '°', '°', '°', '°'],
    playBase: [0, 30, 40, -90, 60, 0], playAmp: [70, 25, 25, 80, 45, 120], cam: [1.0, 0.75, 1.15], target: [0.28, 0.33, 0], special: [4, 0] },
  delta: { n: 5, nq: 3, col: ALLCOL.slice(0, 5), lim: [[-25, 75], [-25, 75], [-25, 75]], home: [25, 25, 25], unit: ['°', '°', '°'], dec: 0,
    playBase: [25, 25, 25], playAmp: [40, 40, 40], cam: [1.35, 0.95, 1.5], target: [0, 0.4, 0], special: [[0, 25], [1, 25], [2, 25]] },
  gantry: { n: 5, nq: 3, col: ALLCOL.slice(0, 5), lim: [[0, 100], [0, 80], [0, 45]], home: [50, 40, 20], unit: [' cm', ' cm', ' cm'], dec: 0,
    playBase: [50, 40, 22], playAmp: [45, 35, 20], cam: [2.3, 1.5, 1.7], target: [0.5, 0.5, -0.4], special: [[0, 100], [1, 80], [2, 45]] },
  wheels: { n: 7, nq: 3, col: [...ALLCOL, '#f1c40f'], lim: [[-12, 12], [-90, 90], [-90, 90]], home: [4, 0, 0], unit: [' rad/s', '°', '°'], dec: 0, grid: 10,
    playBase: [4, 0, 0], playAmp: [8, 70, 70], cam: [0.5, 1.8, 3.9], target: [0, 0.3, 0], special: [[1, 90], [2, 90]] },
  drives: { n: 8, nq: 3, col: ALLCOL.concat(['#f1c40f', '#e67e22']), lim: [[-1, 1], [-1, 1], [-2, 2]], home: [0.4, 0, 0], unit: [' m/s', ' m/s', ' rad/s'], dec: 2, step: 0.05, grid: 30, panel: true,
    playFn: (now) => [0.45, 0.4 * Math.sin(now / 1100), 0.9 * Math.cos(now / 1700)], cam: [1.25, 0.95, 1.4], target: [0, 0.15, 0], special: [[0, 0], [1, 0.5], [2, 0]] },
  stewart: { n: 6, nq: 6, cmd: true, col: ALLCOL, lim: [[-25, 25], [-25, 25], [-20, 20], [-20, 20], [-20, 20], [-25, 25]], home: [0, 0, 0, 0, 0, 0], unit: [' cm', ' cm', ' cm', '°', '°', '°'], dec: 0, grid: 4,
    playFn: (now) => [10 * Math.sin(now / 1300), 10 * Math.sin(now / 1700 + 1), 8 * Math.sin(now / 1100), 12 * Math.sin(now / 900), 12 * Math.sin(now / 1500 + 2), 15 * Math.sin(now / 2100)], cam: [2.0, 1.4, 2.3], target: [0, 0.55, 0], special: [[0, 0], [1, 0], [2, 0], [3, 15], [4, 10], [5, 0]] },
  cable: { n: 6, nq: 4, cmd: true, col: ALLCOL, lim: [[-55, 55], [-35, 35], [-40, 40], [-20, 20]], home: [0, 0, 0, 0], unit: [' cm', ' cm', ' cm', '°'], dec: 0, grid: 4,
    playFn: (now) => [40 * Math.sin(now / 1900), 25 * Math.sin(now / 1300 + 1), 25 * Math.sin(now / 1100), 15 * Math.sin(now / 2300)], cam: [2.3, 1.6, 2.6], target: [0, 0.6, 0], special: [[0, 45], [1, 28], [2, 30], [3, 15]] },
  quadrotor: { n: 6, nq: 4, cmd: true, col: ALLCOL, lim: [[-100, 100], [-25, 25], [-25, 25], [-120, 120]], home: [0, 0, 0, 0], unit: [' %', '°', '°', '°/s'], dec: 0, grid: 40,
    playFn: (now) => [25 * Math.sin(now / 2600), 14 * Math.sin(now / 1500), 14 * Math.cos(now / 1500), 25 * Math.sin(now / 3000)], cam: [0.65, 0.5, 0.75], target: [0, 0.6, 0], special: [[0, 0]] },
  humanoid: { n: 6, nq: 5, cmd: true, col: ALLCOL, lim: [[0, 100], [-60, 60], [-30, 170], [-80, 80], [0, 100]], home: [0, 0, 0, 0, 50], unit: [' %', '°', '°', '°', ' %'], dec: 0, grid: 40,
    playFn: (now) => [35 + 35 * Math.sin(now / 1500), 40 * Math.sin(now / 1900), 75 + 75 * Math.sin(now / 1300), 55 * Math.sin(now / 1700), q[4]], cam: [2.9, 1.3, 2.3], target: [0, 0.85, 0], special: [[0, 0]] },
  quadruped: { n: 6, nq: 4, cmd: true, col: ALLCOL, lim: [[0, 100], [0, 100], [-15, 15], [-15, 15]], home: [50, 60, 0, 0], unit: [' %', ' %', '°', '°'], dec: 0, grid: 40,
    playFn: (now) => [q[0], 55 + 35 * Math.sin(now / 1700), 10 * Math.sin(now / 1300), 9 * Math.cos(now / 1100)], cam: [1.35, 0.8, 1.45], target: [0, 0.38, 0], special: [[0, 0]] },
  auv: { n: 6, nq: 3, cmd: true, col: ALLCOL, lim: [[-100, 100], [-30, 30], [-30, 30]], home: [0, 0, 0], unit: [' %', '°', '°'], dec: 0, grid: 40,
    playFn: (now) => [60, 22 * Math.sin(now / 2600), 14 * Math.sin(now / 1900)], cam: [1.55, 1.0, 1.65], target: [0, 0.6, 0], special: [[0, 70], [1, 25], [2, 0]] },
  tracked: { n: 6, nq: 2, cmd: true, col: ALLCOL, lim: [[-1, 1], [-1, 1]], home: [0.4, 0.4], unit: [' m/s', ' m/s'], dec: 2, step: 0.05, grid: 40,
    playFn: (now) => [0.35 + 0.3 * Math.sin(now / 1300), 0.35 - 0.3 * Math.sin(now / 1300)], cam: [1.1, 0.72, 1.2], target: [0, 0.18, 0], special: [[0, -0.4], [1, 0.4]] },
  mobile: { n: 6, nq: 2, col: ALLCOL, lim: [[-12, 12], [-12, 12]], home: [6, 8], unit: [' rad/s', ' rad/s'], dec: 1, step: 0.5, grid: 30,
    playFn: (now) => [5 + 3.5 * Math.sin(now / 900), 5 - 3.5 * Math.sin(now / 900)], cam: [1.6, 1.2, 1.8], target: [0, 0.15, 0], special: [[0, -5], [1, 5]] }
}[KIND];
const COL = CFG.col, LIM = CFG.lim, N = CFG.n, NQ = CFG.nq || CFG.n;
const DEC = CFG.dec || 0;
// pull the camera back a little so the whole robot sits comfortably in the frame
CFG.cam = CFG.cam.map((c, i) => CFG.target[i] + (c - CFG.target[i]) * 1.22);
const q = CFG.home.slice();

const box = document.getElementById('anatView');
const scene = new THREE.Scene();
if (window.RA && RA.darkParts) RA.darkParts(scene);   // dark mode: black parts shown light grey
scene.background = new THREE.Color('#1d2638');
const camera = new THREE.PerspectiveCamera(42, box.clientWidth / box.clientHeight, 0.1, 50);
camera.position.set(...CFG.cam);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setSize(box.clientWidth, box.clientHeight);
box.appendChild(renderer.domElement);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.target.set(...CFG.target);
orbit.enableDamping = true;
// A photo studio made of a few light panels: the metal and the paint of the robots reflect it (no image file needed).
{
  const studio = new THREE.Scene();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(12, 8, 12), new THREE.MeshStandardMaterial({ color: '#3d4148', side: THREE.BackSide, roughness: 1 })); wall.position.y = 3; studio.add(wall);
  const panel = (w, h, pos, rot, power) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power * 1.02), side: THREE.DoubleSide })); m.position.set(...pos); m.rotation.set(...rot); studio.add(m); };
  panel(6, 4, [0, 6.8, 0], [Math.PI / 2, 0, 0], 3.2); panel(4, 3, [5.8, 3.5, 1], [0, -Math.PI / 2, 0], 2.2); panel(3, 3, [-5.8, 3, -2], [0, Math.PI / 2, 0], 1.2); panel(5, 1.5, [0, 3, 5.8], [0, Math.PI, 0], 1);
  studio.add(new THREE.PointLight('#ffffff', 12, 0, 2));
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(studio, 0.03).texture; pm.dispose();
}
const VIEW_R = Math.hypot(CFG.cam[0] - CFG.target[0], CFG.cam[1] - CFG.target[1], CFG.cam[2] - CFG.target[2]);   // size of what the camera looks at
const hemi = new THREE.HemisphereLight('#ffffff', '#3a3d44', 0.25); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e6', 2.6); scene.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
{ const c = sun.shadow.camera, r = VIEW_R * 0.95; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 0.01; c.far = VIEW_R * 8; c.updateProjectionMatrix(); }
const fill = new THREE.DirectionalLight('#8fb4ff', 0.35); fill.position.set(-3, 2, -3); scene.add(fill);
// the floor: a dark workshop floor that takes the shadows, with a faint grid for the scale
let floor, grid, pad;
const MOVING = ['drives', 'humanoid', 'mobile'].includes(KIND) || (CFG.grid || 4) > 8;
{
  const size = CFG.grid || 4;
  floor = new THREE.Mesh(new THREE.PlaneGeometry(size * 3, size * 3), new THREE.MeshStandardMaterial({ color: '#25282d', roughness: 0.85, metalness: 0, envMapIntensity: 0.35 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.002; floor.receiveShadow = true; floor.userData.floor = true; scene.add(floor);
  pad = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color: '#5b636d', roughness: 0.9, metalness: 0, envMapIntensity: 0.3 }));   // dark grey under the grid (light mode)
  pad.rotation.x = -Math.PI / 2; pad.position.y = -0.001; pad.receiveShadow = true; pad.userData.floor = true; scene.add(pad);
  const gs = Math.min(size, 8);                                 // very long grid lines that pass behind the camera are not drawn: big floors get an 8 m grid that follows the robot
  grid = new THREE.GridHelper(gs, gs * 4, '#5a5f68', '#383c43'); grid.material.transparent = true; grid.material.opacity = 0.5; scene.add(grid);
  [floor, pad].forEach((m) => { m.material.polygonOffset = true; m.material.polygonOffsetFactor = 2; m.material.polygonOffsetUnits = 2; });   // the grid lines always stay on top of the floor (no flicker from far away)
  grid.position.y = 0.002;
  if (size > 8) {                                               // big floors (robots that walk, roll, fly or swim): the same 25 cm tiles everywhere, drawn as a repeated texture
    grid.visible = false;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.clearRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 0, 2, 64);
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(size / 0.25, size / 0.25); tex.anisotropy = 8;
    const tiles = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, color: '#a3acb7', transparent: true, depthWrite: false }));
    tiles.rotation.x = -Math.PI / 2; tiles.position.y = 0.001; tiles.renderOrder = 1; tiles.userData.floor = true; scene.add(tiles); grid.userData.tiles = tiles;
  }
}
// The ground follows the site theme: a dark workshop in dark mode, a light studio floor in light mode (same rule as nav.js).
const isLight = () => (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')) === 'light';
function paintGround() {
  const light = isLight(), g = grid.geometry.attributes.color;
  scene.background.set(light ? '#dfe3e8' : '#1d2638'); pad.visible = light;
  floor.material.color.set(light ? '#cfd4db' : '#242f44'); floor.material.envMapIntensity = light ? 0.6 : 0.35;
  const c1 = new THREE.Color(light ? '#c3cad3' : '#73819a'), c2 = new THREE.Color(light ? '#a3acb7' : '#36435b'), n = g.count;
  for (let i = 0; i < n; i += 4) { const c = (i / 4) === Math.floor(n / 8) ? c1 : c2; for (let k = 0; k < 4 && i + k < n; k++) g.setXYZ(i + k, c.r, c.g, c.b); }   // GridHelper: 4 vertices per line, the centre lines get colour 1
  g.needsUpdate = true; grid.material.opacity = light ? 0.9 : 0.5; if (grid.userData.tiles) { grid.userData.tiles.material.color.set(light ? '#a3acb7' : '#36435b'); grid.userData.tiles.material.opacity = light ? 0.9 : 0.7; }
  hemi.groundColor.set(light ? '#b9c0ca' : '#56637b'); hemi.intensity = light ? 0.45 : 0.55; renderer.toneMappingExposure = light ? 1.0 : 1.18;
  box.classList.toggle('light', light);
}
paintGround();
new MutationObserver(paintGround).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: light)').addEventListener('change', paintGround);

// ------------------------------------------------------------------ materials and helpers
const shells = [];                                           // materials that become transparent in X-ray mode
const shell = (color, extra) => { const m = new THREE.MeshPhysicalMaterial(Object.assign({ color, metalness: 0.25, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.9 }, extra)); shells.push(m); return m; };   // painted or anodised covers
const ORANGE = shell('#ff9a1f', { metalness: 0.05, roughness: 0.55 }), DARK = shell('#2b2f36'), BASE = shell('#3a3f48'); BASE.userData.raKeep = true;   // the base keeps its dark grey in dark mode
const LIGHT = shell('#d3d9e1', { metalness: 0.15, roughness: 0.4 }), BLUE = shell('#2f6bff', { metalness: 0.2, roughness: 0.4 });
const SILVER = new THREE.MeshStandardMaterial({ color: '#c3c9d1', metalness: 0.95, roughness: 0.24 });     // machined steel / aluminium
const MOTOR = new THREE.MeshStandardMaterial({ color: '#3a4250', metalness: 0.75, roughness: 0.38 });
const COPPER = new THREE.MeshStandardMaterial({ color: '#c5772b', metalness: 1, roughness: 0.3 });
const BLACK = new THREE.MeshStandardMaterial({ color: '#131417', roughness: 0.72, metalness: 0.05 });              // rubber and plastic
const TYRE = BLACK.clone(); TYRE.userData.raKeep = true;                                                         // tyres stay black in dark mode

const mesh = (geo, mat, parent, pos, rot) => { const m = new THREE.Mesh(geo, mat); if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); parent.add(m); return m; };
// Real parts have no razor-sharp edges: boxes get rounded edges and cylinders a small chamfer, which catch the light.
function roundedBox(w, h, d) {
  const r = Math.min(0.022, 0.22 * Math.min(w, h, d)), g = new THREE.BoxGeometry(w, h, d, 4, 4, 4), P = g.attributes.position, Nn = g.attributes.normal;
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    n.fromBufferAttribute(P, i); c.set(Math.max(-hx, Math.min(hx, n.x)), Math.max(-hy, Math.min(hy, n.y)), Math.max(-hz, Math.min(hz, n.z)));
    n.sub(c); if (n.lengthSq() < 1e-12) n.fromBufferAttribute(Nn, i); n.normalize();
    P.setXYZ(i, c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); Nn.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}
function chamferCyl(r, h) {
  const c = Math.min(0.012, 0.18 * Math.min(r, h)), pts = [new THREE.Vector2(0, -h / 2), new THREE.Vector2(r - c, -h / 2)];
  for (let k = 1; k <= 3; k++) { const a = k / 4 * Math.PI / 2; pts.push(new THREE.Vector2(r - c + c * Math.sin(a), -h / 2 + c - c * Math.cos(a))); }
  pts.push(new THREE.Vector2(r, -h / 2 + c), new THREE.Vector2(r, h / 2 - c));
  for (let k = 1; k <= 3; k++) { const a = k / 4 * Math.PI / 2; pts.push(new THREE.Vector2(r - c + c * Math.cos(a), h / 2 - c + c * Math.sin(a))); }
  pts.push(new THREE.Vector2(r - c, h / 2), new THREE.Vector2(0, h / 2));
  return new THREE.LatheGeometry(pts, 48);
}
const cyl = (r, h, mat, parent, pos, axis) => mesh(chamferCyl(r, h), mat, parent, pos, axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : null);
const boxm = (w, h, d, mat, parent, pos) => mesh(roundedBox(w, h, d), mat, parent, pos);
const group = (parent, pos) => { const g = new THREE.Group(); if (pos) g.position.set(...pos); parent.add(g); return g; };
const inner = [];                                            // parts only visible in X-ray mode
const xr = (m) => { m.visible = false; inner.push(m); return m; };

// a motor + gearbox pair along an axis, at a position, scaled by s (X-ray only)
function drive(parent, pos, axis, r, s) {
  const g = group(parent, pos); if (axis === 'x') g.rotation.z = Math.PI / 2; else if (axis === 'z') g.rotation.x = Math.PI / 2; if (s) g.scale.setScalar(s);
  xr(cyl(r, 0.14, MOTOR, g, [0, 0.06, 0])); xr(cyl(r * 0.45, 0.05, SILVER, g, [0, 0.16, 0]));
  xr(cyl(r * 1.15, 0.05, SILVER, g, [0, -0.04, 0]));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; xr(mesh(new THREE.BoxGeometry(0.014, 0.05, 0.014), SILVER, g, [Math.cos(a) * r * 1.2, -0.04, Math.sin(a) * r * 1.2])); }
  xr(cyl(r * 0.5, 0.02, COPPER, g, [0, 0.14, 0]));
}
function cable(parent, pts, r) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); return xr(mesh(new THREE.TubeGeometry(c, 24, r || 0.011, 8), BLACK, parent)); }
function controller(parent, pos, rotY) {
  const g = group(parent, pos); g.rotation.y = rotY || 0;
  xr(boxm(0.20, 0.26, 0.012, new THREE.MeshStandardMaterial({ color: '#1f8f4a' }), g, [0, 0, 0]));
  for (let i = 0; i < 9; i++) xr(boxm(0.03 + (i % 3) * 0.01, 0.03, 0.018, i % 2 ? BLACK : SILVER, g, [-0.06 + (i % 3) * 0.06, -0.08 + Math.floor(i / 3) * 0.07, 0.01]));
}

// joint rings, rotation / sliding axes and anchors for the labels (filled by the models)
const rings = [], axes = [], anchors = [];
function ring(i, parent, pos, axis, r, opt) {
  opt = opt || {};
  const m = new THREE.MeshStandardMaterial({ color: COL[i], emissive: COL[i], emissiveIntensity: 0.35, roughness: 0.4, transparent: true, opacity: 0.85 });
  const t = mesh(new THREE.TorusGeometry(r, 0.0075, 10, 64), m, parent, pos); if (axis === 'x') t.rotation.y = Math.PI / 2; else if (axis === 'y') t.rotation.x = Math.PI / 2;
  rings[i] = t; if (opt.xray) { t.visible = false; t.userData.xray = true; }
  const a = mesh(new THREE.CylinderGeometry(0.004, 0.004, opt.len || 0.9, 8), new THREE.MeshBasicMaterial({ color: COL[i], transparent: true, opacity: 0.9 }), opt.axisParent || parent, opt.axisPos || pos, axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : null);
  a.visible = false; axes[i] = a; if (opt.noAxis) a.userData.none = true;
  const an = new THREE.Object3D(); an.position.set(...pos); parent.add(an); anchors[i] = an;
}

// ------------------------------------------------------------------ model 1: 6-axis industrial robot
function buildSix() {
  const robot = group(scene);
  cyl(0.30, 0.04, BASE, robot, [0, 0.02, 0]); cyl(0.24, 0.1, DARK, robot, [0, 0.09, 0]);
  const g1 = group(robot, [0, 0.14, 0]);                       // J1: rotation about the vertical axis
  cyl(0.22, 0.06, ORANGE, g1, [0, 0.03, 0]);
  mesh(new THREE.CapsuleGeometry(0.15, 0.30, 8, 24), ORANGE, g1, [0.06, 0.32, 0]);
  boxm(0.30, 0.42, 0.30, ORANGE, g1, [0.06, 0.30, 0]);
  const SH = [0.16, 0.56, 0];                                  // shoulder pivot (in g1)
  cyl(0.13, 0.42, DARK, g1, SH, 'z');
  controller(g1, [0, 0.28, 0]);
  drive(g1, [0.1, 0.1, 0], 'y', 0.07);
  cable(g1, [[-0.1, 0.28, 0.06], [0.0, 0.4, 0.1], [0.1, 0.5, 0.08], SH]);
  const g2 = group(g1, SH);                                    // J2: shoulder
  const UA = 0.6;
  mesh(new THREE.CapsuleGeometry(0.095, UA - 0.1, 8, 24), ORANGE, g2, [0, UA / 2, 0]);
  boxm(0.2, UA * 0.92, 0.22, ORANGE, g2, [0, UA / 2, 0]);
  drive(g2, [0, 0.08, 0.17], 'z', 0.07);
  const EL = [0, UA, 0];
  cyl(0.115, 0.34, DARK, g2, EL, 'z');
  cable(g2, [[0, 0.02, -0.05], [0.02, 0.2, 0.0], [0.02, 0.4, -0.04], [0, UA, -0.03]]);
  const g3 = group(g2, EL);                                    // J3: elbow
  const FA = 0.42;
  boxm(FA + 0.12, 0.17, 0.2, ORANGE, g3, [(FA + 0.12) / 2 - 0.06, 0, 0]);
  drive(g3, [0.04, 0.0, 0.16], 'z', 0.06);
  cable(g3, [[0, -0.03, -0.04], [0.15, 0.0, -0.06], [0.3, 0.02, -0.03], [FA, 0, 0]]);
  const g4 = group(g3, [FA, 0, 0]);                            // J4: wrist roll (about the forearm axis)
  cyl(0.088, 0.2, ORANGE, g4, [0.1, 0, 0], 'x'); mesh(new THREE.SphereGeometry(0.088, 24, 16), ORANGE, g4, [0.2, 0, 0]);
  drive(g4, [0.06, 0, 0], 'x', 0.045);
  const g5 = group(g4, [0.2, 0, 0]);                           // J5: wrist pitch
  cyl(0.075, 0.2, DARK, g5, [0, 0, 0], 'z');
  boxm(0.15, 0.13, 0.13, ORANGE, g5, [0.07, 0, 0]);
  drive(g5, [0.03, 0, 0.1], 'z', 0.04);
  const g6 = group(g5, [0.15, 0, 0]);                          // J6: tool rotation
  cyl(0.06, 0.03, SILVER, g6, [0.015, 0, 0], 'x');
  boxm(0.04, 0.16, 0.07, DARK, g6, [0.05, 0, 0]);
  for (const s of [-1, 1]) boxm(0.11, 0.018, 0.045, DARK, g6, [0.125, s * 0.06, 0]);
  drive(g6, [0.02, 0, 0], 'x', 0.03);
  ring(0, robot, [0, 0.14, 0], 'y', 0.33); ring(1, g1, SH, 'z', 0.2); ring(2, g2, EL, 'z', 0.17);
  ring(3, g3, [FA, 0, 0], 'x', 0.115); ring(4, g4, [0.2, 0, 0], 'z', 0.11); ring(5, g5, [0.15, 0, 0], 'x', 0.08);
  return () => { g1.rotation.y = q[0] * D2R; g2.rotation.z = -q[1] * D2R; g3.rotation.z = q[2] * D2R; g4.rotation.x = q[3] * D2R; g5.rotation.z = q[4] * D2R; g6.rotation.x = q[5] * D2R; };
}

// ------------------------------------------------------------------ model 2: SCARA (R-R-P-R)
function buildScara() {
  const robot = group(scene);
  boxm(0.55, 0.06, 0.55, BASE, robot, [0, 0.03, 0]);
  cyl(0.13, 0.54, ORANGE, robot, [0, 0.33, 0]);
  controller(robot, [0, 0.3, 0.0], 0.0);
  const H = 0.6;
  const g1 = group(robot, [0, H, 0]);                          // J1: base rotation
  cyl(0.14, 0.14, DARK, g1, [0, 0, 0]);
  boxm(0.6, 0.1, 0.2, ORANGE, g1, [0.3, 0, 0]); cyl(0.1, 0.1, ORANGE, g1, [0, 0, 0]); cyl(0.1, 0.1, ORANGE, g1, [0.6, 0, 0]);
  drive(g1, [0, -0.0, 0], 'y', 0.06, 0.55);
  cable(g1, [[0.05, 0.0, 0.07], [0.3, 0.01, 0.06], [0.58, 0.02, 0.04]]);
  const g2 = group(g1, [0.6, 0.1, 0]);                         // J2: elbow rotation
  cyl(0.085, 0.12, DARK, g2, [0, 0, 0]);
  boxm(0.5, 0.09, 0.18, ORANGE, g2, [0.25, 0, 0]); cyl(0.09, 0.09, ORANGE, g2, [0.5, 0, 0]);
  drive(g2, [0, 0, 0], 'y', 0.05, 0.5);
  cyl(0.065, 0.2, DARK, g2, [0.5, 0.0, 0]);                    // housing of the quill
  drive(g2, [0.43, 0.1, 0.0], 'y', 0.04, 0.6); drive(g2, [0.57, 0.1, 0.0], 'y', 0.04, 0.6);   // J3 (screw) and J4 motors
  cable(g2, [[0.05, 0.03, 0.06], [0.25, 0.03, 0.05], [0.5, 0.05, 0.04]]);
  const g3 = group(g2, [0.5, -0.3, 0]);                        // J3: vertical slide (the rod moves down)
  cyl(0.022, 0.6, SILVER, g3, [0, 0.3, 0]);
  xr(cyl(0.008, 0.55, COPPER, g3, [0.0, 0.3, 0.0]));            // the screw
  const g4 = group(g3);                                        // J4: tool rotation
  cyl(0.045, 0.02, SILVER, g4, [0, -0.01, 0]);
  boxm(0.14, 0.03, 0.05, DARK, g4, [0, -0.04, 0]);
  for (const s of [-1, 1]) boxm(0.018, 0.07, 0.04, DARK, g4, [s * 0.06, -0.09, 0]);
  ring(0, robot, [0, H, 0], 'y', 0.2); ring(1, g1, [0.6, 0.1, 0], 'y', 0.15);
  ring(2, g2, [0.5, -0.07, 0], 'y', 0.09); ring(3, g3, [0, -0.01, 0], 'y', 0.07);
  return () => { g1.rotation.y = q[0] * D2R; g2.rotation.y = q[1] * D2R; g3.position.y = -0.3 - q[2] / 100; g4.rotation.y = q[3] * D2R; };
}

// ------------------------------------------------------------------ model 3: cobot (UR style, offset wrist)
function buildCobot() {
  const robot = group(scene);
  cyl(0.085, 0.04, BASE, robot, [0, 0.02, 0]);
  const g1 = group(robot, [0, 0.04, 0]);                       // J1: base rotation
  cyl(0.07, 0.1, LIGHT, g1, [0, 0.05, 0]); cyl(0.073, 0.02, BLUE, g1, [0, 0.0, 0]);
  const SH = [0, 0.09, 0];
  cyl(0.065, 0.16, LIGHT, g1, SH, 'z'); cyl(0.068, 0.02, BLUE, g1, [0, 0.09, 0.09], 'z'); cyl(0.068, 0.02, BLUE, g1, [0, 0.09, -0.09], 'z');
  controller(g1, [0, 0.05, 0.0], 0);
  drive(g1, [0, 0.0, 0], 'y', 0.04, 0.5);
  const g2 = group(g1, SH);                                    // J2: shoulder
  const UA = 0.425, OFF = 0.13;
  cyl(0.052, UA, LIGHT, g2, [0, UA / 2, OFF]); cyl(0.056, 0.02, BLUE, g2, [0, 0.0, OFF - 0.02]); 
  boxm(0.06, 0.1, OFF, LIGHT, g2, [0, 0.03, OFF / 2]);
  drive(g2, [0, 0.0, 0.07], 'z', 0.04, 0.6);
  const EL = [0, UA, OFF];
  cyl(0.058, 0.14, LIGHT, g2, EL, 'z'); cyl(0.061, 0.02, BLUE, g2, [0, UA, OFF + 0.07], 'z');
  cable(g2, [[0, 0.02, 0.03], [0.0, 0.2, 0.08], [0.0, UA - 0.05, OFF]], 0.008);
  const g3 = group(g2, EL);                                    // J3: elbow
  const FA = 0.392;
  cyl(0.048, FA, LIGHT, g3, [FA / 2, 0, 0.0], 'x'); cyl(0.051, 0.02, BLUE, g3, [0.0, 0, 0.0], 'x');
  drive(g3, [0.06, 0, 0.0], 'x', 0.035, 0.6);
  cable(g3, [[0, 0, 0.03], [0.15, 0.0, 0.03], [FA, 0, 0.03]], 0.008);
  const g4 = group(g3, [FA, 0, 0]);                            // J4: wrist 1
  cyl(0.045, 0.1, LIGHT, g4, [0, 0, 0], 'z'); cyl(0.048, 0.02, BLUE, g4, [0, 0, 0.05], 'z');
  boxm(0.07, 0.109, 0.07, LIGHT, g4, [0, -0.0545, 0]);
  drive(g4, [0, -0.02, 0.0], 'z', 0.03, 0.5);
  const g5 = group(g4, [0, -0.109, 0]);                        // J5: wrist 2 (axis perpendicular to J4)
  cyl(0.045, 0.1, LIGHT, g5, [0, 0, 0]); cyl(0.048, 0.02, BLUE, g5, [0, -0.05, 0]);
  boxm(0.07, 0.07, 0.095, LIGHT, g5, [0, 0, 0.0475]);
  drive(g5, [0, 0.0, 0.0], 'y', 0.03, 0.5);
  const g6 = group(g5, [0, 0, 0.095]);                         // J6: wrist 3 (tool flange)
  cyl(0.04, 0.05, LIGHT, g6, [0, 0, 0.025], 'z'); cyl(0.043, 0.012, BLUE, g6, [0, 0, 0.056], 'z');
  boxm(0.14, 0.03, 0.03, DARK, g6, [0, 0, 0.075]);
  for (const s of [-1, 1]) boxm(0.018, 0.035, 0.07, DARK, g6, [s * 0.06, 0, 0.11]);
  ring(0, robot, [0, 0.04, 0], 'y', 0.11); ring(1, g1, SH, 'z', 0.12); ring(2, g2, EL, 'z', 0.11);
  ring(3, g3, [FA, 0, 0], 'z', 0.085); ring(4, g4, [0, -0.109, 0], 'y', 0.085); ring(5, g5, [0, 0, 0.095], 'z', 0.075);
  return () => { g1.rotation.y = q[0] * D2R; g2.rotation.z = -q[1] * D2R; g3.rotation.z = q[2] * D2R; g4.rotation.z = q[3] * D2R; g5.rotation.y = q[4] * D2R; g6.rotation.z = q[5] * D2R; };
}

// ------------------------------------------------------------------ model 4: Delta robot (3 arms, parallelograms)
function buildDelta() {
  const RB = 0.16, RE = 0.05, LU = 0.28, LF = 0.55, W = 0.07, H = 0.74;
  const PHI = [0, 120, 240].map((d) => d * D2R);
  const Uv = (i) => new THREE.Vector3(Math.cos(PHI[i]), 0, Math.sin(PHI[i])), Tv = (i) => new THREE.Vector3(-Math.sin(PHI[i]), 0, Math.cos(PHI[i]));
  const robot = group(scene);
  for (let i = 0; i < 3; i++) { const a = PHI[i] + Math.PI / 3; cyl(0.014, H + 0.08, BASE, robot, [0.27 * Math.cos(a), (H + 0.08) / 2, 0.27 * Math.sin(a)]); }
  mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.025, 3), BASE, robot, [0, H + 0.075, 0], [0, -Math.PI / 2 + 0.0, 0]);
  cyl(0.05, 0.03, DARK, robot, [0, H + 0.1, 0]);
  const arms = [], elbowBars = [];
  for (let i = 0; i < 3; i++) {
    const leg = group(robot); leg.rotation.y = -PHI[i];
    cyl(0.048, 0.13, DARK, leg, [RB, H, 0], 'z'); boxm(0.06, 0.07, 0.12, BASE, leg, [RB, H + 0.045, 0]);
    drive(leg, [RB, H, 0], 'z', 0.04, 0.9);
    const arm = group(leg, [RB, H, 0]); arms.push(arm);
    boxm(LU, 0.035, 0.045, ORANGE, arm, [LU / 2, 0, 0]);
    cyl(0.013, W + 0.03, DARK, arm, [LU, 0, 0], 'z');
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.017, 16, 12), SILVER, arm, [LU, 0, s * W / 2]);
    ring(i, leg, [RB, H, 0], 'z', 0.08);
  }
  const rods = []; for (let k = 0; k < 6; k++) rods.push(mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 1, 12), new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.3, roughness: 0.4 }), robot));
  const eff = group(robot);
  mesh(new THREE.CylinderGeometry(RE + 0.02, RE + 0.02, 0.016, 3), ORANGE, eff, [0, 0, 0], [0, -Math.PI / 2, 0]);
  cyl(0.012, 0.05, SILVER, eff, [0, -0.033, 0]); mesh(new THREE.CylinderGeometry(0.014, 0.03, 0.03, 20), BLACK, eff, [0, -0.07, 0]);
  const shaft = xr(cyl(0.01, 1, SILVER, robot, [0, 0, 0]));
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.017, 16, 12), SILVER, eff, Uv(i).clone().multiplyScalar(RE).add(Tv(i).clone().multiplyScalar(s * W / 2)).toArray());
  ring(3, robot, [0, 0, 0], 'y', 0.06, { noAxis: true }); ring(4, eff, [0, 0, 0], 'y', 0.075, { noAxis: true });
  const ringP = rings[3];
  const yAxis = new THREE.Vector3(0, 1, 0);
  const P = new THREE.Vector3(0, H - 0.5, 0), out = { text: '' };
  const place = (m, A, B) => { const d = B.clone().sub(A), len = d.length(); m.position.copy(A).addScaledVector(d, 0.5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(yAxis, d.normalize()); };
  function pose() {
    const E = [], C = [];
    for (let i = 0; i < 3; i++) { const th = q[i] * D2R; arms[i].rotation.z = -th; const e = Uv(i).clone().multiplyScalar(RB + LU * Math.cos(th)); e.y = H - LU * Math.sin(th); E.push(e); C.push(e.clone().addScaledVector(Uv(i), -RE)); }
    // trilateration of the three spheres (centres C, radius LF): the effector is the lower intersection
    const ex = C[1].clone().sub(C[0]), d = ex.length(); ex.normalize();
    const t3 = C[2].clone().sub(C[0]), ii = ex.dot(t3), ey = t3.clone().addScaledVector(ex, -ii), j = ey.length(); ey.normalize();
    const ez = new THREE.Vector3().crossVectors(ex, ey);
    const x = d / 2, y = (ii * ii + j * j) / (2 * j) - (ii / j) * x, zz = LF * LF - x * x - y * y;
    if (zz >= 0) {
      const z = Math.sqrt(zz), a = C[0].clone().addScaledVector(ex, x).addScaledVector(ey, y), p1 = a.clone().addScaledVector(ez, z), p2 = a.clone().addScaledVector(ez, -z);
      P.copy(p1.y < p2.y ? p1 : p2);
    }
    eff.position.copy(P); shaft.visible = xray; place(shaft, new THREE.Vector3(0, H + 0.1, 0), P);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const s = k ? 1 : -1, off = Tv(i).clone().multiplyScalar(s * W / 2); place(rods[i * 2 + k], E[i].clone().add(off), P.clone().addScaledVector(Uv(i), RE).add(off)); }
    const mid = E[0].clone().add(P.clone().addScaledVector(Uv(0), RE)).multiplyScalar(0.5); ringP.position.copy(mid); anchors[3].position.copy(mid); ringP.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), P.clone().addScaledVector(Uv(0), RE).sub(E[0]).normalize());
    out.text = L('effector: x = ', 'effecteur : x = ') + Math.round(P.x * 1000) + ' mm, z = ' + Math.round(P.z * 1000) + ' mm, ' + L('height below the plate = ', 'hauteur sous la plaque = ') + Math.round((H - P.y) * 1000) + ' mm';
  }
  pose.readout = () => out.text;
  return pose;
}

// ------------------------------------------------------------------ model 5: differential-drive mobile robot
function buildMobile() {
  const R = 0.07, TR = 0.40;
  const robot = group(scene), body = group(robot);
  boxm(0.46, 0.07, 0.32, ORANGE, body, [0, 0.105, 0]); boxm(0.40, 0.02, 0.30, DARK, body, [0, 0.15, 0]); boxm(0.02, 0.05, 0.30, DARK, body, [0.24, 0.1, 0]);
  cyl(0.012, 0.07, DARK, body, [0.05, 0.195, 0]);
  const lid = group(body, [0.05, 0.24, 0]); cyl(0.045, 0.045, DARK, lid, [0, 0, 0]); cyl(0.047, 0.012, SILVER, lid, [0, 0.015, 0]); boxm(0.02, 0.02, 0.03, ORANGE, lid, [0.04, 0, 0]);
  xr(boxm(0.20, 0.05, 0.16, new THREE.MeshStandardMaterial({ color: '#2a6fd6' }), body, [-0.05, 0.09, 0]));
  xr(boxm(0.18, 0.012, 0.12, new THREE.MeshStandardMaterial({ color: '#1f8f4a' }), body, [0.09, 0.138, 0]));
  for (let i = 0; i < 6; i++) xr(boxm(0.03, 0.014, 0.025, i % 2 ? BLACK : SILVER, body, [0.04 + (i % 3) * 0.05, 0.146, -0.03 + Math.floor(i / 3) * 0.06]));
  for (const s of [-1, 1]) { drive(body, [0, 0.085, s * 0.115], 'z', 0.03, 0.8); xr(cyl(0.028, 0.008, SILVER, body, [0, 0.085, s * 0.07], 'z')); }
  cable(body, [[-0.1, 0.1, 0.0], [0.0, 0.13, 0.05], [0.1, 0.14, 0.04]], 0.006); cable(body, [[0.05, 0.14, 0.0], [0.05, 0.19, 0.0], [0.05, 0.23, 0.0]], 0.006);
  const mkWheel = (z) => { const g = group(robot, [0, R, z]); cyl(R, 0.04, TYRE, g, [0, 0, 0], 'z'); cyl(0.045, 0.044, SILVER, g, [0, 0, 0], 'z');
    for (let k = 0; k < 5; k++) { const sp = boxm(0.07, 0.012, 0.046, DARK, g, [0, 0, 0]); sp.rotation.z = k * Math.PI / 5; } return g; };
  const wl = mkWheel(-TR / 2), wr = mkWheel(TR / 2);
  mesh(new THREE.SphereGeometry(0.035, 20, 16), SILVER, robot, [-0.19, 0.035, 0]); cyl(0.012, 0.04, DARK, robot, [-0.19, 0.07, 0]);
  ring(0, robot, [0, R, -TR / 2], 'z', 0.1); ring(1, robot, [0, R, TR / 2], 'z', 0.1);
  ring(2, robot, [-0.19, 0.04, 0], 'y', 0.06, { noAxis: true }); ring(3, body, [0.05, 0.24, 0], 'y', 0.075, { noAxis: true });
  ring(4, body, [-0.05, 0.09, 0], 'y', 0.13, { noAxis: true, xray: true }); ring(5, body, [0.09, 0.138, 0], 'y', 0.11, { noAxis: true, xray: true });
  const trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ff9f43' })); scene.add(trail);
  const pts = []; let acc = 0;
  const st = { x: 0, z: 0, th: 0, wl: 0, wr: 0 };
  const info = { text: '' };
  const prev = new THREE.Vector3();
  function pose() { robot.position.set(st.x, 0, st.z); robot.rotation.y = st.th; wl.rotation.z = -st.wl; wr.rotation.z = -st.wr; }
  pose.tick = (dt) => {
    const wL = q[0], wR = q[1], v = R * (wL + wR) / 2, om = R * (wR - wL) / TR;
    st.wl += wL * dt; st.wr += wR * dt; prev.copy(robot.position);
    st.th += om * dt; st.x += v * Math.cos(st.th) * dt; st.z -= v * Math.sin(st.th) * dt;
    pose(); lid.rotation.y += 6 * dt;
    const dp = robot.position.clone().sub(prev); camera.position.add(dp); orbit.target.add(dp);
    acc += dt; if (acc > 0.05 && (Math.abs(v) > 1e-3 || Math.abs(om) > 1e-3)) { acc = 0; pts.push(st.x, 0.004, st.z); if (pts.length > 3 * 1500) pts.splice(0, 3); trail.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); trail.geometry.computeBoundingSphere(); }
    const rad = Math.abs(wR - wL) < 1e-6 ? '∞' : (TR / 2 * (wL + wR) / (wR - wL)).toFixed(2) + ' m';
    info.text = 'v = ' + v.toFixed(2) + ' m/s, ω = ' + om.toFixed(2) + ' rad/s, ' + L('turning radius = ', 'rayon de virage = ') + rad;
  };
  pose.reset = () => { st.x = st.z = st.th = 0; pts.length = 0; trail.geometry.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); pose(); };
  pose.readout = () => info.text;
  return pose;
}

// ------------------------------------------------------------------ model 6: Cartesian gantry (P-P-P)
function buildGantry() {
  const ZH = 0.95, XA = -0.1, XB = 1.1, ZA = 0.05, ZB = -0.85;           // frame height, rail ends, rail positions (scene z = -y)
  const robot = group(scene);
  for (const x of [XA, XB]) for (const z of [ZA, ZB]) { cyl(0.025, ZH, BASE, robot, [x, ZH / 2, z]); boxm(0.14, 0.02, 0.14, DARK, robot, [x, 0.01, z]); }
  for (const z of [ZA, ZB]) { boxm(XB - XA + 0.05, 0.05, 0.05, BASE, robot, [(XA + XB) / 2, ZH, z]); xr(boxm(XB - XA, 0.006, 0.012, BLACK, robot, [(XA + XB) / 2, ZH + 0.03, z + (z > -0.4 ? -0.015 : 0.015)])); }
  boxm(0.5, 0.55, 0.3, DARK, robot, [XB + 0.4, 0.275, ZB + 0.15]);       // the controller cabinet
  xr(boxm(0.2, 0.26, 0.012, new THREE.MeshStandardMaterial({ color: '#1f8f4a' }), robot, [XB + 0.4, 0.3, ZB + 0.31]));
  drive(robot, [XA - 0.06, ZH, ZA], 'x', 0.04, 0.9);
  cable(robot, [[XB + 0.2, 0.3, ZB + 0.1], [XB + 0.1, 0.1, ZB + 0.05], [XB, ZH - 0.2, ZB + 0.02], [XB, ZH + 0.02, ZB + 0.02]], 0.007);
  const gX = group(robot, [0.5, ZH, 0]);                                 // J1: the bridge moves along X
  for (const z of [ZA, ZB]) { boxm(0.1, 0.09, 0.09, ORANGE, gX, [0, 0, z]); xr(boxm(0.1, 0.02, 0.02, SILVER, gX, [0, 0.055, z])); }
  const BL = ZA - ZB;
  boxm(0.07, 0.09, BL, ORANGE, gX, [0, -0.02, (ZA + ZB) / 2]);
  drive(gX, [0, 0.07, ZB + 0.1], 'z', 0.04, 0.9);
  xr(boxm(0.012, 0.006, BL, BLACK, gX, [0, 0.03, (ZA + ZB) / 2]));
  const gY = group(gX, [0, -0.02, -0.4]);                                // J2: the carriage moves along the bridge
  boxm(0.17, 0.1, 0.14, DARK, gY, [0, -0.07, 0]);
  drive(gY, [0.0, 0.06, 0.0], 'y', 0.04, 0.8);
  cable(gY, [[0.07, 0.0, -0.03], [0.2, 0.0, -0.1], [0.28, -0.05, -0.3]], 0.006);
  const gZ = group(gY, [0, 0.02 - 0.2, 0]);                                    // J3: the vertical axis moves down
  cyl(0.026, 0.55, SILVER, gZ, [0, 0.275, 0]);
  xr(cyl(0.01, 0.5, COPPER, gZ, [0, 0.275, 0]));                          // the ball screw
  cyl(0.04, 0.03, DARK, gZ, [0, -0.015, 0]);
  boxm(0.14, 0.03, 0.05, DARK, gZ, [0, -0.045, 0]);
  for (const s of [-1, 1]) boxm(0.018, 0.1, 0.04, DARK, gZ, [s * 0.06, -0.1, 0]);
  ring(0, gX, [0, 0, ZA], 'x', 0.07, { axisParent: robot, axisPos: [0.5, ZH, ZA], len: 1.3 });
  ring(1, gY, [0, -0.02, 0], 'z', 0.09, { axisParent: gX, axisPos: [0, -0.02, -0.4], len: 1.1 });
  ring(2, gY, [0, -0.17, 0], 'y', 0.05, { axisParent: gY, axisPos: [0, -0.5, 0], len: 0.85 });
  ring(3, robot, [XA, 0.25, ZA], 'y', 0.07, { noAxis: true }); ring(4, gZ, [0, -0.08, 0], 'y', 0.09, { noAxis: true });
  const info = { text: '' };
  function pose() {
    gX.position.x = q[0] / 100; gY.position.z = -q[1] / 100; gZ.position.y = 0.02 - q[2] / 100;
    info.text = L('tool: x = ', 'outil : x = ') + Math.round(q[0]) + ' cm, y = ' + Math.round(q[1]) + ' cm, ' + L('height above the floor = ', 'hauteur au-dessus du sol = ') + Math.round((ZH - 0.15 - q[2] / 100) * 100) + ' cm';
  }
  pose.readout = () => info.text;
  return pose;
}


// ------------------------------------------------------------------ model 7: a showroom of seven wheel types
function buildWheels() {
  const R = 0.15, W = 0.06, SP = 0.78, X0 = -3 * SP;
  const slot = (k) => { const g = group(scene, k < 4 ? [(k - 1.5) * 0.78, 0, 0.5] : [(k - 5) * 0.78, 0, -0.5]); boxm(0.64, 0.01, 0.4, DARK, g, [0, 0.005, 0]); return g; };
  const spinners = [], trackers = [];
  const tire = (parent, pos, r, w, noMotor) => {
    const g = group(parent, pos);
    cyl(r, w, TYRE, g, [0, 0, 0], 'z'); cyl(r * 0.68, w * 1.05, SILVER, g, [0, 0, 0], 'z'); cyl(r * 0.28, w * 1.2, ORANGE, g, [0, 0, 0], 'z');
    for (let i = 0; i < 5; i++) { const sp = boxm(r * 1.3, r * 0.13, w * 1.14, ORANGE, g, [0, 0, 0]); sp.rotation.z = i * Math.PI / 5; }
    xr(mesh(new THREE.TorusGeometry(r * 0.3, 0.008, 8, 24), SILVER, g, [0, 0, w * 0.58]));          // bearing
    if (!noMotor) { const m = group(g); m.rotation.x = Math.PI / 2; xr(cyl(r * 0.22, w * 1.5, MOTOR, m, [0, 0, 0])); xr(cyl(r * 0.12, w * 1.9, COPPER, m, [0, 0, 0])); }   // hub motor (a castor has none)
    return g;
  };
  const fork = (parent, r, w, h) => { for (const s of [-1, 1]) boxm(0.012, h, r * 0.5, DARK, parent, [0, r + (h - r) / 2, s * (w / 2 + 0.014)]); boxm(r * 0.5, 0.012, w + 0.05, DARK, parent, [0, r + (h - r) + 0.006, 0]); };
  const plate = (parent, y) => boxm(0.34, 0.025, 0.3, BASE, parent, [0, y, 0]);
  // 0: fixed wheel
  const s0 = slot(0); const w0 = tire(s0, [0, R, 0], R, W); fork(s0, R, W, R * 2 + 0.1); plate(s0, R * 2 + 0.12); spinners.push(w0);
  ring(0, s0, [0, R, 0], 'z', R + 0.05, { noAxis: true });
  // 1: castor
  // a real swivel castor: mounting plate, swivel bearing on a vertical axis, and a fork whose legs go down and back
  // to the axle, so the wheel sits behind the axis (the offset) and trails behind
  const s1 = slot(1), CR = 0.1, CW = 0.05, CE = 0.07, CH = 0.3, CZ = CW / 2 + 0.018;
  boxm(0.3, 0.025, 0.3, BASE, s1, [0, CH + 0.1, 0]);                                   // robot plate
  boxm(0.13, 0.012, 0.13, SILVER, s1, [0, CH + 0.08, 0]);                              // castor mounting plate
  for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) cyl(0.008, 0.012, DARK, s1, [x * 0.05, CH + 0.09, z * 0.05]);
  cyl(0.055, 0.01, SILVER, s1, [0, CH + 0.068, 0]);                                    // upper race
  xr(mesh(new THREE.TorusGeometry(0.045, 0.006, 8, 28), ORANGE, s1, [0, CH + 0.06, 0], [Math.PI / 2, 0, 0]));   // balls of the swivel bearing
  cyl(0.012, 0.05, ORANGE, s1, [0, CH + 0.06, 0]);                                     // kingpin
  const sw1 = group(s1, [0, 0, 0]);
  cyl(0.055, 0.01, SILVER, sw1, [0, CH + 0.052, 0]);                                   // lower race (turns)
  cyl(0.055, 0.012, DARK, sw1, [0, CH + 0.04, 0]);                                     // fork crown
  const ftop = [0, CH + 0.035], fbot = [-CE, CR], fl = Math.hypot(ftop[0] - fbot[0], ftop[1] - fbot[1]), fa = Math.atan2(ftop[1] - fbot[1], ftop[0] - fbot[0]);
  for (const s of [-1, 1]) {
    boxm(fl, 0.035, 0.01, DARK, sw1, [(ftop[0] + fbot[0]) / 2, (ftop[1] + fbot[1]) / 2, s * CZ]).rotation.z = fa;   // slanted fork leg
    cyl(0.022, 0.01, DARK, sw1, [-CE, CR, s * CZ], 'z');                               // round end around the axle
    cyl(0.011, 0.01, SILVER, sw1, [-CE, CR, s * (CZ + 0.01)], 'z');                    // axle nut
  }
  cyl(0.006, CZ * 2 + 0.02, SILVER, sw1, [-CE, CR, 0], 'z');                           // axle
  const w1 = tire(sw1, [-CE, CR, 0], CR, CW, true); spinners.push(w1);
  ring(1, s1, [0, CH + 0.06, 0], 'y', 0.08, { len: 0.55, axisPos: [0, 0.2, 0] });
  // 2: steered drive wheel
  const s2 = slot(2); boxm(0.3, 0.025, 0.3, BASE, s2, [0, 0.62, 0]); cyl(0.07, 0.08, BLUE, s2, [0, 0.69, 0]);
  xr(cyl(0.05, 0.12, MOTOR, s2, [0, 0.74, 0])); xr(cyl(0.065, 0.015, SILVER, s2, [0, 0.62, 0]));
  const sw2 = group(s2, [0, 0, 0]); const w2 = tire(sw2, [0, R, 0], R, W); fork(sw2, R, W, R * 2 + 0.1); boxm(0.06, 0.2, 0.06, DARK, sw2, [0, 0.5, 0]); cyl(0.04, 0.05, ORANGE, sw2, [0, 0.52, 0]); spinners.push(w2);
  ring(2, s2, [0, 0.6, 0], 'y', 0.1, { len: 0.7, axisPos: [0, 0.4, 0] });
  // 3, 4: omni and mecanum wheels (free rollers around the rim)
  const rollerWheel = (k, tilt) => {
    const sl = slot(k), g = group(sl, [0, R, 0]), N = 12;
    cyl(R * 0.72, W * 1.1, SILVER, g, [0, 0, 0], 'z'); cyl(R * 0.25, W * 1.3, ORANGE, g, [0, 0, 0], 'z');
    const Y = new THREE.Vector3(0, 1, 0), rolls = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, tg = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), ax = tilt ? tg.clone().multiplyScalar(Math.cos(Math.PI / 4)).add(new THREE.Vector3(0, 0, Math.sin(Math.PI / 4))).normalize() : tg;
      const r = mesh(new THREE.CapsuleGeometry(0.027, tilt ? 0.05 : 0.035, 6, 14), TYRE, g, [Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86, 0]); r.quaternion.setFromUnitVectors(Y, ax); rolls.push(r);
      xr(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 8), SILVER, g, [Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86, 0])).quaternion.setFromUnitVectors(Y, ax);
    }
    const m = group(g); m.rotation.x = Math.PI / 2; xr(cyl(R * 0.2, W * 1.6, MOTOR, m, [0, 0, 0]));
    fork(sl, R, W, R * 2 + 0.1); plate(sl, R * 2 + 0.12); spinners.push(g); return sl;
  };
  const s3 = rollerWheel(3, false), s4 = rollerWheel(4, true);
  ring(3, s3, [0, R, 0], 'z', R + 0.05, { noAxis: true }); ring(4, s4, [0, R, 0], 'z', R + 0.05, { noAxis: true });
  // 5: ball wheel
  const s5 = slot(5), tc = document.createElement('canvas'); tc.width = 256; tc.height = 128; const t = tc.getContext('2d'); t.fillStyle = '#d8d8d8'; t.fillRect(0, 0, 256, 128); t.fillStyle = '#ff9a1f'; for (let i = 0; i < 8; i++) t.fillRect(i * 32, 0, 14, 128);
  const tex = new THREE.CanvasTexture(tc), ball = new THREE.Mesh(new THREE.SphereGeometry(R * 0.95, 40, 28), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.1 })); ball.position.y = R + 0.01; s5.add(ball); spinners.push(ball);
  mesh(new THREE.TorusGeometry(R * 0.8, 0.03, 10, 40), DARK, s5, [0, R * 1.5, 0], [Math.PI / 2, 0, 0]); plate(s5, R * 2 + 0.2); cyl(0.025, 0.2, DARK, s5, [0, R * 2 + 0.1, 0]);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.3, rol = cyl(0.04, 0.045, ORANGE, s5, [Math.cos(a) * R * 0.78, R * 1.42, Math.sin(a) * R * 0.78]); rol.rotation.set(0, -a, Math.PI / 2.6); xr(cyl(0.03, 0.08, MOTOR, s5, [Math.cos(a) * R * 1.05, R * 1.7, Math.sin(a) * R * 1.05])); }
  ring(5, s5, [0, R, 0], 'z', R + 0.05, { noAxis: true });
  // 6: track
  const s6 = slot(6), TL = 0.34, TR = 0.1, Pn = 2 * TL + 2 * Math.PI * TR, NB = 30, belt = [];
  for (const sx of [-1, 1]) { cyl(TR * 0.82, 0.14, SILVER, s6, [sx * TL / 2, TR + 0.01, 0], 'z'); cyl(TR * 0.4, 0.16, ORANGE, s6, [sx * TL / 2, TR + 0.01, 0], 'z'); }
  for (let k = -1; k <= 1; k++) cyl(0.04, 0.12, DARK, s6, [k * TL / 2.2, 0.05, 0], 'z');
  for (let i = 0; i < NB; i++) { const b = boxm(0.045, 0.014, 0.16, i % 2 ? TYRE : DARK, s6, [0, 0, 0]); belt.push(b); }
  const place = (off) => belt.forEach((b, i) => { let u = ((i * Pn / NB) + off) % Pn; if (u < 0) u += Pn; let x, y, a; const cy = TR + 0.01;
    if (u < TL) { x = TL / 2 - u; y = cy - TR; a = 0; } else if (u < TL + Math.PI * TR) { const tt = (u - TL) / TR; x = -TL / 2 - Math.sin(tt) * TR; y = cy - Math.cos(tt) * TR; a = tt; }
    else if (u < 2 * TL + Math.PI * TR) { x = -TL / 2 + (u - TL - Math.PI * TR); y = cy + TR; a = Math.PI; } else { const tt = (u - 2 * TL - Math.PI * TR) / TR; x = TL / 2 + Math.sin(tt) * TR; y = cy + Math.cos(tt) * TR; a = Math.PI + tt; }
    b.position.set(x, y, 0); b.rotation.z = a; });
  place(0); trackers.push({ place, P: Pn }); boxm(0.46, 0.04, 0.22, BASE, s6, [0, 0.27, 0]);
  xr(cyl(TR * 0.3, 0.12, MOTOR, s6, [TL / 2, TR + 0.01, 0.0], 'z'));
  ring(6, s6, [0, TR + 0.01, 0], 'z', 0.2, { noAxis: true });
  const st = { a: 0, trk: 0 }, castorWheel = w1;
  function pose() {
    sw1.rotation.y = q[1] * D2R; sw2.rotation.y = q[2] * D2R;
    spinners.forEach((g) => { g.rotation.z = -st.a; }); ball.rotation.z = -st.a; ball.rotation.y = 0;
    trackers.forEach((tk) => tk.place(st.trk));
  }
  pose.tick = (dt) => { st.a += q[0] * dt; st.trk += q[0] * 0.1 * dt; pose(); };
  return pose;
}


// ------------------------------------------------------------------ model 8: eight drive configurations (one robot shown at a time)
function buildDrives() {
  const R = 0.07, W = 0.04, D = D2R;
  const root = group(scene), cfgs = [], st = { x: 0, z: 0, th: 0 }, info = { text: '' };
  const wheelObjs = [];
  function mkWheel(parent, x, y, head, kind, o) {
    o = o || {};
    const pivot = group(parent, [x, 0, -y]), steer = group(pivot), hd = group(steer); hd.rotation.y = head * D;
    const spin = group(hd, [0, R, 0]);
    if (kind === 'fixed') { cyl(R, W, TYRE, spin, [0, 0, 0], 'z'); cyl(R * 0.68, W * 1.05, SILVER, spin, [0, 0, 0], 'z'); cyl(R * 0.28, W * 1.2, ORANGE, spin, [0, 0, 0], 'z');
      for (let i = 0; i < 5; i++) { const sp = boxm(R * 1.3, R * 0.13, W * 1.14, ORANGE, spin, [0, 0, 0]); sp.rotation.z = i * Math.PI / 5; } }
    else {
      cyl(R * 0.72, W * 1.1, SILVER, spin, [0, 0, 0], 'z'); cyl(R * 0.25, W * 1.3, ORANGE, spin, [0, 0, 0], 'z');
      const Y = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, tg = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), ax = kind === 'mecanum' ? tg.clone().multiplyScalar(Math.SQRT1_2).add(new THREE.Vector3(0, 0, Math.SQRT1_2 * (o.tilt || 1))).normalize() : tg;
        const r = mesh(new THREE.CapsuleGeometry(0.02, kind === 'mecanum' ? 0.035 : 0.025, 6, 12), TYRE, spin, [Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86, 0]); r.quaternion.setFromUnitVectors(Y, ax); }
    }
    for (const sd of [-1, 1]) boxm(0.01, 0.12, 0.05, DARK, hd, [0, R + 0.06, sd * (W / 2 + 0.012)]);
    const m = group(spin); m.rotation.x = Math.PI / 2; xr(cyl(R * 0.22, W * 1.5, MOTOR, m, [0, 0, 0])); xr(cyl(R * 0.12, W * 1.9, COPPER, m, [0, 0, 0]));
    if (o.steered) { cyl(0.035, 0.05, BLUE, hd, [0, 0.2, 0]); xr(cyl(0.025, 0.07, MOTOR, hd, [0, 0.2, 0])); xr(cyl(0.04, 0.012, SILVER, hd, [0, 0.16, 0])); }
    const w = { pivot, steer, spin, a: 0, speed: 0, delta: 0, target: 0, x, y, head, kind, steered: !!o.steered };
    wheelObjs.push(w); return w;
  }
  const deco = (g, size, pos) => { boxm(size[0], 0.05, size[1], ORANGE, g, [pos[0], 0.17, pos[1]]); boxm(size[0] * 0.8, 0.015, size[1] * 0.8, DARK, g, [pos[0], 0.2, pos[1]]); cone(g, pos[0] + size[0] / 2 + 0.01); xr(boxm(0.2, 0.045, 0.14, new THREE.MeshStandardMaterial({ color: '#2a6fd6' }), g, [pos[0] - 0.04, 0.14, pos[1]])); };
  const cone = (g, x) => { const c = mesh(new THREE.ConeGeometry(0.04, 0.09, 16), BLUE, g, [x, 0.17, 0], [0, 0, -Math.PI / 2]); return c; };
  const vel = (w, vx, vy, om) => [vx - om * w.y, vy + om * w.x];
  const along = (w, vw) => { const h = w.head * D; return vw[0] * Math.cos(h) + vw[1] * Math.sin(h); };
  const steerCmd = (w, vw) => { let sp = Math.hypot(vw[0], vw[1]); if (sp < 1e-3) return [w.delta, 0]; let dl = Math.atan2(vw[1], vw[0]) / D; if (Math.abs(dl) > 90) { dl -= Math.sign(dl) * 180; sp = -sp; } return [dl, sp]; };
  const msg = (en, fr) => L(en, fr);
  const defs = [
    // 0 differential
    () => { const g = group(root); deco(g, [0.5, 0.32], [-0.02, 0]); mesh(new THREE.SphereGeometry(0.03, 16, 12), SILVER, g, [-0.25, 0.03, 0]);
      const wl = mkWheel(g, 0, 0.2, 0, 'fixed'), wr = mkWheel(g, 0, -0.2, 0, 'fixed');
      return { g, wheels: [wl, wr], run: (vx, vy, om) => { const n = []; if (Math.abs(vy) > 1e-3) n.push(msg('vy ignored: it cannot slide sideways.', 'vy ignoré : il ne peut pas glisser de côté.')); wl.speed = along(wl, vel(wl, vx, 0, om)) / R; wr.speed = along(wr, vel(wr, vx, 0, om)) / R; return { tw: [vx, 0, om], notes: n }; } }; },
    // 1 tricycle
    () => { const g = group(root); deco(g, [0.62, 0.32], [0.12, 0]); const rl = mkWheel(g, 0, 0.2, 0, 'fixed'), rr = mkWheel(g, 0, -0.2, 0, 'fixed'), f = mkWheel(g, 0.45, 0, 0, 'fixed', { steered: true });
      return { g, wheels: [rl, rr, f], run: (vx, vy, om) => { const n = []; if (Math.abs(vy) > 1e-3) n.push(msg('vy ignored: no sideways motion.', 'vy ignoré : pas de mouvement latéral.')); [rl, rr].forEach((w) => { w.speed = along(w, vel(w, vx, 0, om)) / R; }); const c = steerCmd(f, vel(f, vx, 0, om)); f.target = c[0]; f.speed = c[1] / R; return { tw: [vx, 0, om], notes: n }; } }; },
    // 2 Ackermann car
    () => { const g = group(root); deco(g, [0.74, 0.34], [0.2, 0]); const rl = mkWheel(g, 0, 0.2, 0, 'fixed'), rr = mkWheel(g, 0, -0.2, 0, 'fixed'), fl = mkWheel(g, 0.5, 0.2, 0, 'fixed', { steered: true }), fr = mkWheel(g, 0.5, -0.2, 0, 'fixed', { steered: true });
      return { g, wheels: [rl, rr, fl, fr], run: (vx, vy, om) => { const n = []; if (Math.abs(vy) > 1e-3) n.push(msg('vy ignored: no sideways motion.', 'vy ignoré : pas de mouvement latéral.'));
        if (Math.abs(vx) < 0.02) { if (Math.abs(om) > 1e-3) n.push(msg('A car cannot turn on the spot: it needs to move forward.', 'Une voiture ne peut pas tourner sur place : il faut avancer.')); om = 0; }
        else { let k = 0; while (k++ < 40 && [fl, fr].some((w) => Math.abs(steerCmd(w, vel(w, vx, 0, om))[0]) > 35)) { om *= 0.9; n[0] = msg('Steering limited to ±35°: the turn is reduced.', 'Braquage limité à ±35° : le virage est réduit.'); } }
        [rl, rr].forEach((w) => { w.speed = along(w, vel(w, vx, 0, om)) / R; }); [fl, fr].forEach((w) => { const c = steerCmd(w, vel(w, vx, 0, om)); w.target = c[0]; w.speed = c[1] / R; }); return { tw: [vx, 0, om], notes: n }; } }; },
    // 3 synchro drive
    () => { const g = group(root); cyl(0.3, 0.05, ORANGE, g, [0, 0.17, 0]); cyl(0.26, 0.015, DARK, g, [0, 0.2, 0]); cone(g, 0.3); xr(boxm(0.2, 0.045, 0.14, new THREE.MeshStandardMaterial({ color: '#2a6fd6' }), g, [0, 0.14, 0]));
      const ws = [90, 210, 330].map((a) => mkWheel(g, 0.2 * Math.cos(a * D), 0.2 * Math.sin(a * D), 0, 'fixed', { steered: true }));
      return { g, wheels: ws, run: (vx, vy, om) => { const n = []; if (Math.abs(om) > 1e-3) n.push(msg('ω ignored here: the body keeps its heading (a turret turns it separately).', 'ω ignoré ici : le corps garde son cap (une tourelle le fait tourner séparément).')); const c = steerCmd(ws[0], [vx, vy]); ws.forEach((w) => { w.target = c[0]; w.speed = c[1] / R; }); return { tw: [vx, vy, 0], notes: n }; } }; },
    // 4 kiwi, 3 omni wheels
    () => { const g = group(root); cyl(0.29, 0.05, ORANGE, g, [0, 0.17, 0]); cyl(0.25, 0.015, DARK, g, [0, 0.2, 0]); cone(g, 0.29); xr(boxm(0.2, 0.045, 0.14, new THREE.MeshStandardMaterial({ color: '#2a6fd6' }), g, [0, 0.14, 0]));
      const ws = [90, 210, 330].map((a) => mkWheel(g, 0.25 * Math.cos(a * D), 0.25 * Math.sin(a * D), a + 90, 'omni'));
      return { g, wheels: ws, run: (vx, vy, om) => { ws.forEach((w) => { w.speed = along(w, vel(w, vx, vy, om)) / R; }); return { tw: [vx, vy, om], notes: [] }; } }; },
    // 5 mecanum
    () => { const g = group(root); deco(g, [0.5, 0.32], [0, 0]); const k = 0.22 + 0.2;
      const fl = mkWheel(g, 0.22, 0.2, 0, 'mecanum', { tilt: 1 }), fr = mkWheel(g, 0.22, -0.2, 0, 'mecanum', { tilt: -1 }), rl = mkWheel(g, -0.22, 0.2, 0, 'mecanum', { tilt: -1 }), rr = mkWheel(g, -0.22, -0.2, 0, 'mecanum', { tilt: 1 });
      return { g, wheels: [fl, fr, rl, rr], run: (vx, vy, om) => { fl.speed = (vx - vy - k * om) / R; fr.speed = (vx + vy + k * om) / R; rl.speed = (vx + vy - k * om) / R; rr.speed = (vx - vy + k * om) / R; return { tw: [vx, vy, om], notes: [] }; } }; },
    // 6 swerve
    () => { const g = group(root); deco(g, [0.5, 0.32], [0, 0]); const ws = [[0.22, 0.2], [0.22, -0.2], [-0.22, 0.2], [-0.22, -0.2]].map((p) => mkWheel(g, p[0], p[1], 0, 'fixed', { steered: true }));
      return { g, wheels: ws, run: (vx, vy, om) => { ws.forEach((w) => { const c = steerCmd(w, vel(w, vx, vy, om)); w.target = c[0]; w.speed = c[1] / R; }); return { tw: [vx, vy, om], notes: [] }; } }; },
    // 7 skid-steer with tracks
    () => { const g = group(root); deco(g, [0.62, 0.34], [0, 0]); const tracks = [];
      for (const side of [1, -1]) { const t = group(g, [0, 0, -side * 0.2]), TL = 0.34, TR = 0.09, Pn = 2 * TL + 2 * Math.PI * TR, belt = [], cy = TR + 0.01;
        for (const sx of [-1, 1]) { cyl(TR * 0.82, 0.1, SILVER, t, [sx * TL / 2, cy, 0], 'z'); cyl(TR * 0.4, 0.12, ORANGE, t, [sx * TL / 2, cy, 0], 'z'); }
        for (let i = 0; i < 30; i++) belt.push(boxm(0.045, 0.014, 0.12, i % 2 ? TYRE : DARK, t, [0, 0, 0]));
        xr(cyl(TR * 0.3, 0.1, MOTOR, t, [TL / 2, cy, 0.0], 'z'));
        const tr = { off: 0, speed: 0, side, place: () => belt.forEach((b, i) => { let u = ((i * Pn / 30) + tr.off) % Pn; if (u < 0) u += Pn; let x, y, a;
          if (u < TL) { x = TL / 2 - u; y = cy - TR; a = 0; } else if (u < TL + Math.PI * TR) { const q2 = (u - TL) / TR; x = -TL / 2 - Math.sin(q2) * TR; y = cy - Math.cos(q2) * TR; a = q2; } else if (u < 2 * TL + Math.PI * TR) { x = -TL / 2 + (u - TL - Math.PI * TR); y = cy + TR; a = Math.PI; } else { const q2 = (u - 2 * TL - Math.PI * TR) / TR; x = TL / 2 + Math.sin(q2) * TR; y = cy + Math.cos(q2) * TR; a = Math.PI + q2; }
          b.position.set(x, y, 0); b.rotation.z = a; }) }; tr.place(); tracks.push(tr); }
      return { g, wheels: [], tracks, run: (vx, vy, om) => { const n = []; if (Math.abs(vy) > 1e-3) n.push(msg('vy ignored: it can only slip, not slide freely.', 'vy ignoré : il ne peut que déraper, pas glisser librement.')); tracks.forEach((t) => { t.speed = vx - om * 0.2 * t.side; }); return { tw: [vx, 0, om], notes: n }; } }; }
  ];
  defs.forEach((d, i) => { const c = d(); c.g.visible = false; cfgs.push(c); });
  const trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ff9f43' })); scene.add(trail);
  const pts = []; let acc = 0, cur = 0; const prev = new THREE.Vector3();
  function pose() { root.position.set(st.x, 0, st.z); root.rotation.y = st.th; }
  pose.onSelect = (i) => { if (i < 0) return; cur = i; cfgs.forEach((c, k) => { c.g.visible = k === i; }); };
  pose.tick = (dt) => {
    const c = cfgs[cur], r = c.run(q[0], q[1], q[2]), tw = r.tw;
    c.wheels.forEach((w) => { w.delta += (w.target - w.delta) * Math.min(1, dt * 10); w.steer.rotation.y = w.delta * D; w.a += w.speed * dt; w.spin.rotation.z = -w.a; });
    (c.tracks || []).forEach((t) => { t.off += t.speed * dt; t.place(); });
    prev.copy(root.position); st.th += tw[2] * dt; st.x += (tw[0] * Math.cos(st.th) - tw[1] * Math.sin(st.th)) * dt; st.z -= (tw[0] * Math.sin(st.th) + tw[1] * Math.cos(st.th)) * dt; pose();
    const dp = root.position.clone().sub(prev); camera.position.add(dp); orbit.target.add(dp);
    acc += dt; if (acc > 0.05 && (Math.hypot(tw[0], tw[1]) > 1e-3 || Math.abs(tw[2]) > 1e-3)) { acc = 0; pts.push(st.x, 0.004, st.z); if (pts.length > 4500) pts.splice(0, 3); trail.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); trail.geometry.computeBoundingSphere(); }
    const lines = c.wheels.map((w, i) => L('wheel ', 'roue ') + (i + 1) + ': ' + w.speed.toFixed(1) + ' rad/s' + (w.steered ? ', ' + L('steering ', 'orientation ') + w.delta.toFixed(0) + '°' : ''));
    (c.tracks || []).forEach((t, i) => lines.push(L(i ? 'right track: ' : 'left track: ', i ? 'chenille droite : ' : 'chenille gauche : ') + t.speed.toFixed(2) + ' m/s'));
    info.text = lines.concat(r.notes).join('\n');
  };
  pose.reset = () => { st.x = st.z = st.th = 0; pts.length = 0; trail.geometry.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); cfgs.forEach((c) => c.wheels.forEach((w) => { w.a = 0; w.delta = 0; w.target = 0; })); pose(); };
  pose.readout = () => info.text;
  cfgs[0].g.visible = true;
  return pose;
}


// ------------------------------------------------------------------ model 9: Stewart platform (hexapod)
function buildStewart() {
  const Rb = 0.5, Rp = 0.3, A = 15 * D2R, C = 15 * D2R, H0 = 0.8, BY = 0.12, LMIN = 0.55, LMAX = 0.95;
  const bAng = [-A, A, 120 * D2R - A, 120 * D2R + A, 240 * D2R - A, 240 * D2R + A];
  const pAng = [-60 * D2R + C, 60 * D2R - C, 60 * D2R + C, 180 * D2R - C, 180 * D2R + C, 300 * D2R - C];
  const pt = (R, a, y) => new THREE.Vector3(R * Math.cos(a), y, -R * Math.sin(a));
  const Bp = bAng.map((a) => pt(Rb, a, BY)), Pl = pAng.map((a) => pt(Rp, a, 0));
  const root = group(scene), top = group(root, [0, H0, 0]);
  cyl(0.6, 0.06, BASE, root, [0, 0.03, 0]); cyl(0.5, 0.012, DARK, root, [0, 0.066, 0]);
  Bp.forEach((b) => { cyl(0.02, BY - 0.06, DARK, root, [b.x, 0.06 + (BY - 0.06) / 2, b.z]); mesh(new THREE.SphereGeometry(0.032, 16, 12), SILVER, root, [b.x, b.y, b.z]); });
  cyl(Rp + 0.07, 0.035, ORANGE, top, [0, 0, 0]); boxm(0.42, 0.2, 0.34, BLUE, top, [0, 0.12, 0]); boxm(0.3, 0.02, 0.26, DARK, top, [0, 0.235, 0]);
  Pl.forEach((p) => mesh(new THREE.SphereGeometry(0.03, 16, 12), SILVER, top, [p.x, p.y, p.z]));
  const unit = (geo, mat, vis) => { const m = new THREE.Mesh(geo, mat); root.add(m); if (vis === false) xr(m); return m; };
  const legs = Bp.map(() => {
    const rodMat = new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.6, roughness: 0.3 });
    return { sleeve: unit(new THREE.CylinderGeometry(0.034, 0.034, 1, 20), DARK), rod: unit(new THREE.CylinderGeometry(0.02, 0.02, 1, 14), rodMat), rodMat,
      motor: unit(new THREE.CylinderGeometry(0.045, 0.045, 1, 16), MOTOR, false), screw: unit(new THREE.CylinderGeometry(0.01, 0.01, 1, 10), COPPER, false) };
  });
  ring(0, root, [0, 0.07, 0], 'y', 0.64, { noAxis: true }); ring(1, root, [0, 0.4, 0], 'y', 0.07, { noAxis: true }); ring(2, root, Bp[0].toArray(), 'y', 0.075, { noAxis: true });
  ring(3, top, Pl[0].toArray(), 'y', 0.075, { noAxis: true }); ring(4, top, [0, 0, 0], 'y', Rp + 0.12, { noAxis: true }); ring(5, top, [0, 0.12, 0], 'y', 0.33, { noAxis: true });
  const Y = new THREE.Vector3(0, 1, 0), info = { text: '' }, q4 = new THREE.Quaternion(), Pw = Bp.map(() => new THREE.Vector3());
  const place = (m, a, b) => { const d = b.clone().sub(a), len = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, Math.max(len, 1e-4), 1); m.quaternion.setFromUnitVectors(Y, d.normalize()); };
  function pose() {
    const T = new THREE.Vector3(q[0] / 100, H0 + q[2] / 100, -q[1] / 100);
    q4.setFromEuler(new THREE.Euler(q[3] * D2R, q[5] * D2R, q[4] * D2R, 'YZX')); top.position.copy(T); top.quaternion.copy(q4);
    let bad = 0; const lens = [];
    for (let k = 0; k < 6; k++) {
      const P = Pl[k].clone().applyQuaternion(q4).add(T); Pw[k].copy(P); const B = Bp[k], d = P.clone().sub(B), len = d.length(), dir = d.clone().normalize(); lens.push(len);
      const out = len < LMIN || len > LMAX; if (out) bad++;
      legs[k].rodMat.color.set(out ? '#ff6b6b' : '#cfd6df'); legs[k].rodMat.emissive.set(out ? '#ff2d2d' : '#000000');
      const sl = Math.min(0.55, len * 0.6), s1 = B.clone().addScaledVector(dir, sl);
      place(legs[k].sleeve, B, s1); place(legs[k].rod, B.clone().addScaledVector(dir, sl * 0.9), P); place(legs[k].screw, B, B.clone().addScaledVector(dir, sl * 0.95)); place(legs[k].motor, B.clone().addScaledVector(dir, -0.04), B.clone().addScaledVector(dir, 0.12));
    }
    const mid = Bp[0].clone().add(Pw[0]).multiplyScalar(0.5); rings[1].position.copy(mid); anchors[1].position.copy(mid); rings[1].quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), Pw[0].clone().sub(Bp[0]).normalize());
    const t = (a) => a.map((l) => Math.round(l * 1000)).join('  ');
    info.text = L('leg lengths (mm): ', 'longueurs des vérins (mm) : ') + t(lens.slice(0, 3)) + '\n' + '                   ' + t(lens.slice(3)) + (bad ? '\n' + L('⚠ ' + bad + ' leg(s) out of stroke (' + Math.round(LMIN * 1000) + '–' + Math.round(LMAX * 1000) + ' mm): the pose is not reachable', '⚠ ' + bad + ' vérin(s) hors course (' + Math.round(LMIN * 1000) + '–' + Math.round(LMAX * 1000) + ' mm) : la pose n\'est pas atteignable') : '');
  }
  pose.readout = () => info.text;
  return pose;
}


// ------------------------------------------------------------------ cable robot: 8 cables, 8 winches, a light platform in a large frame
function buildCable() {
  const AX = 0.85, AZ = 0.55, H = 1.25, Y0 = 0.6, BX = 0.09, BY = 0.045, BZ = 0.065, DR = 0.032;
  const C4 = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const root = group(scene), plat = group(root, [0, Y0, 0]);
  // the frame: four posts, beams at the top and at the bottom
  const Y = new THREE.Vector3(0, 1, 0), V3 = (a) => new THREE.Vector3(...a);
  const place = (m, a, b) => { const d = b.clone().sub(a), len = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, Math.max(len, 1e-4), 1); m.quaternion.setFromUnitVectors(Y, d.normalize()); };
  const beam = (a, b, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 14), BASE); root.add(m); place(m, V3(a), V3(b)); };
  C4.forEach(([sx, sz], i) => { const [tx, tz] = C4[(i + 1) % 4]; beam([sx * AX, 0, sz * AZ], [sx * AX, H + 0.06, sz * AZ], 0.025);
    beam([sx * AX, H + 0.06, sz * AZ], [tx * AX, H + 0.06, tz * AZ], 0.022); beam([sx * AX, 0.02, sz * AZ], [tx * AX, 0.02, tz * AZ], 0.018); });
  // eight winches (housing, X-ray: motor and gearbox inside), eight pulleys, eight cables
  const pul = [], att = [], drumTop = [], cab = [];
  C4.forEach(([sx, sz]) => { for (const hi of [1, 0]) {
    const p = new THREE.Vector3(sx * AX, hi ? H : 0.08, sz * AZ); pul.push(p);
    const pm = cyl(0.034, 0.02, DARK, root, p.toArray(), 'z'); pm.userData.k = 1;
    att.push(new THREE.Vector3(sx * BX, hi ? BY : -BY, -sz * BZ));
    const w = group(root, [sx * (AX + (hi ? 0.06 : 0.12)), 0.075, sz * (AZ + (hi ? 0.12 : 0.06))]); w.rotation.y = hi ? (sx > 0 ? 0 : Math.PI) : (sz > 0 ? -Math.PI / 2 : Math.PI / 2);
    boxm(0.13, 0.11, 0.1, BLUE, w, [-0.07, 0, 0]); drive(w, [-0.08, 0, 0], 'x', 0.035, 0.5);
    cyl(DR, 0.06, SILVER, w, [0.03, 0, 0], 'x'); cyl(DR + 0.012, 0.006, DARK, w, [0.0, 0, 0], 'x'); cyl(DR + 0.012, 0.006, DARK, w, [0.06, 0, 0], 'x');
    boxm(0.2, 0.012, 0.12, DARK, w, [-0.04, -0.07, 0]);
    w.updateMatrixWorld(true); drumTop.push(w.localToWorld(new THREE.Vector3(0.03, DR, 0)));
    const mk = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 1, 8), BLACK); root.add(m); return m; };
    cab.push([mk(), mk()]);
  } });
  // the platform and its payload (a camera under it), the controller cabinet (X-ray: its board)
  boxm(BX * 2, BY * 2, BZ * 2, ORANGE, plat, [0, 0, 0]);
  const cam = group(plat, [0, -BY - 0.05, 0]); boxm(0.07, 0.05, 0.08, DARK, cam, [0, 0, 0]); cyl(0.022, 0.03, BLACK, cam, [0.05, 0, 0], 'x');
  cyl(0.012, 0.03, SILVER, plat, [0, -BY - 0.015, 0]);
  const cabinet = group(root, [-AX - 0.42, 0, 0.1]); boxm(0.32, 0.7, 0.24, LIGHT, cabinet, [0, 0.35, 0]); controller(cabinet, [0, 0.4, 0], Math.PI / 2);
  // the rings of the six cards
  ring(0, root, [AX, 0.03, AZ], 'y', 0.09, { noAxis: true });
  ring(1, root, [AX + 0.06, 0.075, AZ + 0.12], 'x', 0.08, { noAxis: true });
  ring(2, root, pul[0].toArray(), 'z', 0.06, { noAxis: true });
  ring(3, root, [AX / 2, (H + Y0) / 2, AZ / 2], 'y', 0.05, { noAxis: true });
  ring(4, plat, [0, 0, 0], 'y', 0.15, { noAxis: true });
  ring(5, plat, [0, -BY - 0.05, 0], 'y', 0.07, { noAxis: true });
  const info = { text: '' }, L0 = [];
  function pose() {
    const T = new THREE.Vector3(q[0] / 100, Y0 + q[2] / 100, -q[1] / 100); plat.position.copy(T); plat.rotation.set(0, q[3] * D2R, 0); plat.updateMatrixWorld(true);
    const lens = [];
    for (let i = 0; i < 8; i++) { const b = plat.localToWorld(att[i].clone()); place(cab[i][0], pul[i], b); place(cab[i][1], drumTop[i], pul[i]); lens.push(pul[i].distanceTo(b)); }
    if (!L0.length) lens.forEach((l) => L0.push(l));
    const mid = pul[0].clone().add(plat.localToWorld(att[0].clone())).multiplyScalar(0.5); rings[3].position.copy(mid); anchors[3].position.copy(mid);
    const t = (a) => a.map((l) => Math.round(l * 1000)).join('  ');
    info.text = L('cable lengths (mm): ', 'longueurs des câbles (mm) : ') + t(lens.slice(0, 4)) + '\n' + '                   ' + t(lens.slice(4)) + '\n' +
      L('winch 1: ', 'treuil 1 : ') + ((lens[0] - L0[0]) / (2 * Math.PI * DR)).toFixed(2) + L(' turns from home', ' tours depuis le départ');
  }
  pose.readout = () => info.text;
  return pose;
}

// ------------------------------------------------------------------ model 10: quadrotor (flies: rigid-body dynamics + attitude controller + mixer)
function buildQuadrotor() {
  const M = 1.2, G = 9.81, ARM = 0.17, KM = 0.02, TMAX = 6, IX = 0.012, IY = 0.022, IZ = 0.012, LEG = 0.1;
  const a = ARM / Math.SQRT2;
  const motors = [{ x: a, z: a, s: 1 }, { x: a, z: -a, s: -1 }, { x: -a, z: a, s: -1 }, { x: -a, z: -a, s: 1 }];   // front right, front left, rear right, rear left
  const drone = group(scene, [0, 0.6, 0]);
  boxm(0.14, 0.05, 0.14, ORANGE, drone, [0, 0, 0]); boxm(0.1, 0.02, 0.1, DARK, drone, [0, 0.035, 0]);
  const props = [], discs = [];
  motors.forEach((m, i) => {
    const ang = Math.atan2(-m.z, m.x), len = ARM;
    const arm = boxm(len, 0.018, 0.03, DARK, drone, [m.x / 2, 0, m.z / 2]); arm.rotation.y = ang;
    cyl(0.024, 0.035, DARK, drone, [m.x, 0.02, m.z]); cyl(0.012, 0.01, SILVER, drone, [m.x, 0.045, m.z]);
    xr(cyl(0.02, 0.03, COPPER, drone, [m.x, 0.02, m.z])); xr(cyl(0.011, 0.04, MOTOR, drone, [m.x, 0.02, m.z]));
    xr(boxm(0.05, 0.01, 0.02, new THREE.MeshStandardMaterial({ color: '#1f8f4a' }), drone, [m.x * 0.5, 0.015, m.z * 0.5])).rotation.y = ang;   // ESC
    const pg = group(drone, [m.x, 0.055, m.z]);
    const bl = boxm(0.21, 0.004, 0.022, m.s > 0 ? BLUE : BLACK, pg, [0, 0, 0]); bl.rotation.y = 0.3;
    const d = mesh(new THREE.CircleGeometry(0.105, 32), new THREE.MeshBasicMaterial({ color: m.s > 0 ? '#2f6bff' : '#cfd6df', transparent: true, opacity: 0.16, side: THREE.DoubleSide }), pg, [0, 0.003, 0], [-Math.PI / 2, 0, 0]);
    props.push({ g: pg, a: 0 }); discs.push(d);
    cyl(0.006, LEG, DARK, drone, [m.x * 0.6, -LEG / 2 - 0.02, m.z * 0.6]);
  });
  mesh(new THREE.SphereGeometry(0.03, 16, 12), BLACK, drone, [0.08, -0.04, 0]); boxm(0.04, 0.03, 0.05, DARK, drone, [0.075, -0.02, 0]);                 // camera on its gimbal
  xr(boxm(0.1, 0.03, 0.06, new THREE.MeshStandardMaterial({ color: '#2a6fd6' }), drone, [-0.01, -0.035, 0]));                                              // battery
  xr(boxm(0.045, 0.006, 0.045, new THREE.MeshStandardMaterial({ color: '#1f8f4a' }), drone, [0.02, 0.005, 0])); xr(boxm(0.012, 0.008, 0.012, BLACK, drone, [0.02, 0.012, 0]));   // flight controller + IMU
  cyl(0.025, 0.01, SILVER, drone, [-0.04, 0.055, 0]); cyl(0.003, 0.05, DARK, drone, [-0.06, 0.07, 0]);                                                  // GPS puck and antenna
  ring(0, drone, [ARM / Math.SQRT2, 0.055, ARM / Math.SQRT2], 'y', 0.12, { noAxis: true }); ring(1, drone, [0, 0, 0], 'y', 0.2, { noAxis: true });
  ring(2, drone, [0.02, 0.01, 0], 'y', 0.06, { noAxis: true, xray: true }); ring(3, drone, [-a * 0.5, 0.015, -a * 0.5], 'y', 0.05, { noAxis: true, xray: true });
  ring(4, drone, [-0.01, -0.035, 0], 'y', 0.09, { noAxis: true, xray: true }); ring(5, drone, [0.08, -0.04, 0], 'y', 0.06, { noAxis: true });
  // ---- rigid body state
  const st = { p: new THREE.Vector3(0, 0.6, 0), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), yaw: 0, fail: false, T: [0, 0, 0, 0] };
  const info = { text: '' }, prev = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
  const inv = new THREE.Quaternion(), tmp = new THREE.Vector3();
  function step(h) {
    // attitude set-point: yaw (integrated rate) · roll about the forward axis · pitch about the side axis
    st.yaw += q[3] * D2R * h;
    qa.setFromAxisAngle(Y, st.yaw); qb.setFromAxisAngle(new THREE.Vector3(1, 0, 0), q[1] * D2R); qc.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -q[2] * D2R);
    const qd = qa.clone().multiply(qb).multiply(qc);
    const qe = qd.clone().multiply(inv.copy(st.q).invert()); if (qe.w < 0) { qe.x = -qe.x; qe.y = -qe.y; qe.z = -qe.z; qe.w = -qe.w; }
    const werr = new THREE.Vector3(qe.x, qe.y, qe.z).multiplyScalar(2).applyQuaternion(inv.copy(st.q).invert());   // error in body axes
    const tau = new THREE.Vector3(4.8 * werr.x - 0.43 * st.w.x, 0.05 * (q[3] * D2R - st.w.y) * 1.0, 4.8 * werr.z - 0.43 * st.w.z);
    const up = Y.clone().applyQuaternion(st.q).y, Tc = M * G * (1 + 0.6 * q[0] / 100) / Math.max(0.5, up);
    for (let i = 0; i < 4; i++) { const m = motors[i]; let T = Tc / 4 + (-m.z * tau.x) / (4 * a * a) + (m.x * tau.z) / (4 * a * a) + m.s * tau.y / (4 * KM); if (st.fail && i === 0) T = 0; st.T[i] = Math.min(TMAX, Math.max(0, T)); }
    // forces and torques
    let F = 0, tx = 0, ty = 0, tz = 0; for (let i = 0; i < 4; i++) { const T = st.T[i], m = motors[i]; F += T; tx += -m.z * T; tz += m.x * T; ty += m.s * KM * T; }
    const acc = Y.clone().multiplyScalar(F / M).applyQuaternion(st.q).add(new THREE.Vector3(0, -G, 0)).addScaledVector(st.v, -0.5);
    st.v.addScaledVector(acc, h); st.p.addScaledVector(st.v, h);
    const wv = st.w, dw = new THREE.Vector3((tx - (IZ - IY) * wv.y * wv.z) / IX, (ty - (IX - IZ) * wv.z * wv.x) / IY, (tz - (IY - IX) * wv.x * wv.y) / IZ);
    st.w.addScaledVector(dw, h).multiplyScalar(1 - 0.02 * h * 60);
    const dq = new THREE.Quaternion(st.w.x * h * 0.5, st.w.y * h * 0.5, st.w.z * h * 0.5, 1).normalize(); st.q.multiply(dq).normalize();
    if (st.p.y < LEG + 0.02) { st.p.y = LEG + 0.02; if (st.v.y < 0) st.v.y = 0; st.v.x *= 0.9; st.v.z *= 0.9; }
    if (Math.abs(st.p.x) > 18 || Math.abs(st.p.z) > 18) st.v.set(0, 0, 0);
  }
  function pose() { drone.position.copy(st.p); drone.quaternion.copy(st.q); }
  pose.tick = (dt) => {
    prev.copy(st.p); const n = 4, h = Math.min(dt, 0.04) / n; for (let k = 0; k < n; k++) step(h); pose();
    props.forEach((pr, i) => { pr.a += (3 + 40 * Math.sqrt(st.T[i] / TMAX)) * dt * motors[i].s; pr.g.rotation.y = pr.a; discs[i].material.opacity = 0.08 + 0.12 * Math.sqrt(st.T[i] / TMAX); });
    const dp = st.p.clone().sub(prev); camera.position.add(dp); orbit.target.add(dp);
    const eul = new THREE.Euler().setFromQuaternion(st.q, 'YZX'), tilt = Math.acos(Math.min(1, Y.clone().applyQuaternion(st.q).y)) / D2R;
    info.text = L('altitude ', 'altitude ') + (st.p.y - LEG - 0.02).toFixed(2) + ' m, ' + L('speed ', 'vitesse ') + Math.hypot(st.v.x, st.v.z).toFixed(1) + ' m/s, ' + L('tilt ', 'inclinaison ') + tilt.toFixed(0) + '°\n' + L('motors: ', 'moteurs : ') + st.T.map((T, i) => 'M' + (i + 1) + ' ' + Math.round(100 * T / TMAX) + '%').join('  ') + (st.fail ? '\n' + L('⚠ motor 1 has failed: the drone cannot hold its attitude', '⚠ le moteur 1 est en panne : le drone ne peut plus tenir son attitude') : '') + (st.p.y <= LEG + 0.03 ? '\n' + L('on the ground', 'au sol') : '');
  };
  pose.special = () => { st.fail = !st.fail; };
  pose.reset = () => { st.p.set(0, 0.6, 0); st.v.set(0, 0, 0); st.w.set(0, 0, 0); st.q.identity(); st.yaw = 0; st.fail = false; pose(); };
  pose.readout = () => info.text;
  return pose;
}

// ------------------------------------------------------------------ model 11: humanoid (walks: gait generator + 2-link leg inverse kinematics + balance)
function buildHumanoid() {
  const L1 = 0.43, L2 = 0.43, AH = 0.09, HIPZ = 0.1, FX = 0.05, UA = 0.28, FA = 0.26;
  const root = group(scene);
  const mat = new THREE.MeshStandardMaterial({ color: '#1f8f4a' });
  const pelvis = group(root, [0, 0.9, 0]);
  boxm(0.16, 0.13, 0.3, LIGHT, pelvis, [0, 0, 0]); boxm(0.1, 0.06, 0.2, DARK, pelvis, [-0.03, -0.04, 0]);
  xr(boxm(0.05, 0.015, 0.05, mat, pelvis, [0, 0.02, 0])); xr(boxm(0.014, 0.01, 0.014, BLACK, pelvis, [0, 0.032, 0]));   // IMU board
  const waist = group(pelvis, [0, 0.07, 0]);                               // waist: twist (yaw) and lean (pitch)
  cyl(0.09, 0.07, DARK, waist, [0, 0.01, 0]);
  const torso = group(waist, [0, 0.0, 0]);
  const chest = boxm(0.21, 0.4, 0.34, LIGHT, torso, [0, 0.25, 0]); boxm(0.215, 0.1, 0.345, BLUE, torso, [0.0, 0.36, 0]);
  boxm(0.02, 0.12, 0.2, DARK, torso, [0.11, 0.28, 0]);                                                     // chest plate
  xr(boxm(0.1, 0.22, 0.24, new THREE.MeshStandardMaterial({ color: '#2a6fd6' }), torso, [-0.02, 0.2, 0]));   // battery
  const brd = group(torso, [0.07, 0.28, 0]); brd.rotation.y = Math.PI / 2;
  xr(boxm(0.22, 0.2, 0.012, mat, brd, [0, 0, 0])); for (let i = 0; i < 6; i++) xr(boxm(0.035, 0.03, 0.018, i % 2 ? BLACK : SILVER, brd, [-0.07 + (i % 3) * 0.07, -0.05 + Math.floor(i / 3) * 0.08, 0.012]));   // computer
  drive(waist, [0, -0.03, 0], 'y', 0.05, 0.8);
  cable(torso, [[-0.02, 0.1, 0.05], [-0.03, 0.2, 0.0], [-0.02, 0.35, -0.04], [0, 0.48, 0]]);
  // ---- head
  const head = group(torso, [0, 0.52, 0]); cyl(0.04, 0.06, DARK, torso, [0, 0.48, 0]);
  boxm(0.17, 0.2, 0.17, LIGHT, head, [0, 0.1, 0]); boxm(0.04, 0.09, 0.15, BLACK, head, [0.08, 0.11, 0]);       // visor
  for (const s of [-1, 1]) { cyl(0.018, 0.02, SILVER, head, [0.095, 0.12, s * 0.04], 'x'); cyl(0.008, 0.02, BLUE, head, [0.105, 0.12, s * 0.04], 'x'); }   // stereo cameras
  boxm(0.02, 0.012, 0.08, DARK, head, [0.09, 0.05, 0]); cyl(0.012, 0.03, DARK, head, [0, 0.22, 0]);              // microphones and lidar puck
  drive(head, [0, -0.03, 0], 'y', 0.03, 0.7);
  // ---- arms
  const arms = [1, -1].map((s) => {
    const sh = group(torso, [0, 0.4, s * 0.22]); cyl(0.065, 0.1, DARK, sh, [0, 0, 0], 'z');
    mesh(new THREE.CapsuleGeometry(0.045, UA - 0.05, 8, 16), LIGHT, sh, [0, -UA / 2, 0]);
    drive(sh, [0, 0, s * 0.02], 'z', 0.04, 0.75);
    const el = group(sh, [0, -UA, 0]); cyl(0.05, 0.09, DARK, el, [0, 0, 0], 'z');
    mesh(new THREE.CapsuleGeometry(0.04, FA - 0.05, 8, 16), LIGHT, el, [0, -FA / 2, 0]);
    drive(el, [0, 0, s * 0.01], 'z', 0.035, 0.7);
    for (let k = 0; k < 3; k++) xr(cyl(0.012, 0.1, MOTOR, el, [0.012, -0.1 - k * 0.04, (k - 1) * 0.018]));        // finger motors in the forearm
    const hand = group(el, [0, -FA, 0]); boxm(0.035, 0.09, 0.08, DARK, hand, [0, -0.045, 0]);
    for (let k = 0; k < 4; k++) boxm(0.018, 0.07, 0.014, SILVER, hand, [0, -0.125, (k - 1.5) * 0.02]);
    const th = boxm(0.016, 0.055, 0.014, SILVER, hand, [0.03, -0.06, s * 0.0]); th.rotation.z = -0.5;
    cable(el, [[0, -0.01, 0.0], [0.01, -0.1, 0.01], [0.01, -0.18, 0.0], [0.0, -FA, 0.0]], 0.006);
    return { sh, el, hand, s };
  });
  // ---- legs
  const legs = [1, -1].map((s) => {
    const hip = group(pelvis, [0, -0.04, s * HIPZ]); cyl(0.06, 0.1, DARK, hip, [0, 0, 0], 'z'); mesh(new THREE.SphereGeometry(0.055, 16, 12), DARK, hip, [0, 0, 0]);
    mesh(new THREE.CapsuleGeometry(0.06, L1 - 0.1, 8, 16), LIGHT, hip, [0, -L1 / 2, 0]);
    drive(hip, [0, 0.02, 0], 'z', 0.05, 0.8); drive(hip, [0, 0.02, 0], 'x', 0.05, 0.7); drive(hip, [0, 0.0, 0], 'y', 0.05, 0.7);
    const kn = group(hip, [0, -L1, 0]); cyl(0.065, 0.11, DARK, kn, [0, 0, 0], 'z');
    mesh(new THREE.CapsuleGeometry(0.052, L2 - 0.1, 8, 16), LIGHT, kn, [0, -L2 / 2, 0]);
    drive(kn, [0, 0, s * 0.01], 'z', 0.05, 0.8); xr(cyl(0.01, 0.3, SILVER, hip, [-0.05, -L1 / 2, 0])); xr(cyl(0.016, 0.16, MOTOR, hip, [-0.05, -0.1, 0]));
    const an = group(kn, [0, -L2, 0]); cyl(0.045, 0.1, DARK, an, [0, 0, 0], 'z');
    for (const dz of [-1, 1]) { xr(cyl(0.008, 0.2, SILVER, kn, [-0.03, -L2 + 0.12, dz * 0.03])); xr(cyl(0.014, 0.1, MOTOR, kn, [-0.03, -L2 + 0.26, dz * 0.03])); }   // ankle actuators
    boxm(0.26, 0.05, 0.11, BLUE, an, [FX, -0.065, 0]); boxm(0.1, 0.03, 0.1, DARK, an, [0.12, -0.085, 0]);
    return { hip, kn, an, s };
  });
  // joint rings for the six cards
  ring(0, legs[0].kn, [0, 0, 0], 'z', 0.1, { len: 0.5 });
  ring(1, waist, [0, 0.0, 0], 'y', 0.2, { len: 0.5 });
  ring(2, arms[0].sh, [0, 0, 0], 'z', 0.09, { len: 0.5 });
  ring(3, arms[0].hand, [0, -0.05, 0], 'z', 0.07, { len: 0.3 });
  ring(4, head, [0, 0.1, 0], 'y', 0.13, { len: 0.5 });
  ring(5, torso, [0, 0.22, 0], 'y', 0.26, { noAxis: true, xray: true });
  // ---- centre of mass: weighted points on the model
  const pts = [[pelvis, 10], [chest, 22], [head, 5], [arms[0].sh, 4], [arms[1].sh, 4], [arms[0].el, 2.5], [arms[1].el, 2.5], [arms[0].hand, 1], [arms[1].hand, 1], [legs[0].hip, 7], [legs[1].hip, 7], [legs[0].kn, 4], [legs[1].kn, 4], [legs[0].an, 1.5], [legs[1].an, 1.5]];
  const wp = new THREE.Vector3(), com = new THREE.Vector3(), TM = pts.reduce((a, p) => a + p[1], 0);
  function centreOfMass() { root.updateMatrixWorld(true); com.set(0, 0, 0); pts.forEach(([o, m]) => { o.getWorldPosition(wp); com.addScaledVector(wp, m); }); return com.divideScalar(TM); }
  // ---- state
  const st = { phase: 0, wk: 0, walk: false, px: 0, speed: 0, foot: [0, 0], knee: [0, 0], hipA: [0, 0], onGround: [true, true] };
  const info = { text: '' };
  function leg2(lg, ax, ay) {                                                  // ankle target (ax, ay) relative to the hip, in the sagittal plane
    const d = Math.min(Math.hypot(ax, ay), L1 + L2 - 1e-4);
    const k = Math.PI - Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))));
    const a1 = Math.atan2(ax, -ay) + Math.atan2(L2 * Math.sin(k), L1 + L2 * Math.cos(k));
    lg.hip.rotation.z = a1; lg.kn.rotation.z = -k; lg.an.rotation.z = k - a1;
    return [a1, k];
  }
  function place() {
    const c = q[0] / 100, w = st.wk, S = (0.12 + 0.12 * q[4] / 100) * w;
    const Hh = 0.93 - 0.4 * c - 0.012 * w * Math.cos(4 * Math.PI * st.phase);        // hip height, a little lower when crouching, a small bob when walking
    pelvis.position.y = Hh + 0.04;
    const swing = Math.sin(2 * Math.PI * st.phase) * w;
    waist.rotation.set(0, -(q[1] * D2R) - 0.12 * swing, -(0.5 * c + 0.06 * w));          // twist (right = positive) and forward lean
    head.rotation.y = -(q[3] * D2R) + (q[1] * D2R) + 0.12 * swing;                       // the head turns relative to the room, not to the chest
    arms.forEach((a, i) => {
      const sw = (i === 0 ? -1 : 1) * 0.55 * swing;                                     // arms swing against the legs
      a.sh.rotation.z = q[2] * D2R + sw; a.el.rotation.z = 0.2 + 0.3 * w + Math.max(0, sw) * 0.6;
    });
    const solve = (px) => {
      pelvis.position.x = px;
      legs.forEach((lg, i) => {
        const ph = (st.phase + (i === 0 ? 0 : 0.5)) % 1; let ax, lift = 0;
        if (ph < 0.5) ax = S - 2 * S * (ph / 0.5);                                       // stance: the foot goes backwards under the body
        else { const u = (ph - 0.5) / 0.5; ax = -S + 2 * S * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI)); lift = 0.07 * w * Math.sin(Math.PI * u); }   // swing: the foot goes forwards in the air
        const r = leg2(lg, ax - px, -(Hh - AH - lift)); st.hipA[i] = r[0]; st.knee[i] = r[1]; st.foot[i] = ax; st.onGround[i] = lift < 0.005;
      });
    };
    solve(0);
    for (let it = 0; it < 3 && w < 0.999; it++) {                                        // standing: move the hips so that the centre of mass is over the feet
      const cx = centreOfMass().x - root.position.x;
      st.px += ((FX - cx) * (1 - w)) * 0.9; st.px = Math.max(-0.4, Math.min(0.4, st.px)); solve(st.px * (1 - w));
    }
    if (w >= 0.999) solve(0);
  }
  let prevx = 0;
  function pose() { place(); }
  pose.tick = (dt) => {
    const target = st.walk ? 1 : 0; st.wk += Math.sign(target - st.wk) * Math.min(Math.abs(target - st.wk), dt * 1.5);
    const T = 1.5 - 0.8 * q[4] / 100, S = (0.12 + 0.12 * q[4] / 100) * st.wk;
    if (st.wk > 0.001) st.phase = (st.phase + dt / T) % 1;
    st.speed = 4 * S / T; root.position.x += st.speed * dt;
    place();
    const dx = root.position.x - prevx; prevx = root.position.x; camera.position.x += dx; orbit.target.x += dx;
    const c = centreOfMass(), cx = c.x - root.position.x;
    const grounded = st.onGround.map((g, i) => g ? st.foot[i] : null).filter((v) => v !== null);
    const lo = Math.min(...grounded) - 0.08, hi = Math.max(...grounded) + 0.18;
    const inside = grounded.length && cx >= lo && cx <= hi;
    info.text = L('speed ', 'vitesse ') + st.speed.toFixed(2) + ' m/s, ' + L('hip height ', 'hauteur des hanches ') + (pelvis.position.y - 0.04).toFixed(2) + ' m, ' + L('knee ', 'genou ') + Math.round(Math.max(...st.knee) / D2R) + '°\n' +
      (st.wk > 0.5 ? L('walking: the centre of mass leaves the feet, balance is a controlled fall', 'marche : le centre de masse sort des pieds, l\'équilibre est une chute contrôlée') :
        L('standing: centre of mass ', 'debout : centre de masse ') + (inside ? L('inside the feet ✓', 'dans la surface des pieds ✓') : L('outside the feet ✗: the robot would fall', 'hors des pieds ✗ : le robot tomberait')));
  };
  pose.special = () => { st.walk = !st.walk; };
  pose.reset = () => { st.walk = false; st.wk = 0; st.phase = 0; st.px = 0; root.position.x = 0; prevx = 0; place(); };
  pose.readout = () => info.text;
  return pose;
}

// ------------------------------------------------------------------ model 12: quadruped (trots: diagonal gait + 3-joint leg inverse kinematics)
function buildQuadruped() {
  const L1 = 0.3, L2 = 0.3, HX = 0.36, HZ = 0.13, OFF = 0.055, FR = 0.035;
  const root = group(scene), body = group(root, [0, 0.55, 0]);
  const green = new THREE.MeshStandardMaterial({ color: '#1f8f4a' });
  boxm(0.96, 0.16, 0.28, ORANGE, body, [0, 0, 0]); boxm(0.78, 0.03, 0.18, DARK, body, [0, 0.093, 0]);            // body shell and top rails
  for (const sx of [-1, 1]) {                                                                                     // front and back: stereo depth cameras
    boxm(0.05, 0.11, 0.22, BLACK, body, [sx * 0.49, -0.005, 0]);
    for (const sz of [-1, 1]) cyl(0.016, 0.02, SILVER, body, [sx * 0.515, 0.01, sz * 0.06], 'x');
  }
  for (const sz of [-1, 1]) { boxm(0.16, 0.07, 0.02, BLACK, body, [0, 0, sz * 0.145]); cyl(0.014, 0.015, SILVER, body, [0.03, 0, sz * 0.156], 'z'); cyl(0.014, 0.015, SILVER, body, [-0.03, 0, sz * 0.156], 'z'); }   // side cameras
  xr(boxm(0.46, 0.08, 0.16, new THREE.MeshStandardMaterial({ color: '#2a6fd6' }), body, [-0.02, -0.02, 0]));     // battery
  const brd = group(body, [0.12, 0.05, 0]); brd.rotation.x = -Math.PI / 2; xr(boxm(0.22, 0.14, 0.012, green, brd, [0, 0, 0]));
  for (let i = 0; i < 6; i++) xr(boxm(0.035, 0.03, 0.018, i % 2 ? BLACK : SILVER, brd, [-0.07 + (i % 3) * 0.07, -0.035 + Math.floor(i / 3) * 0.06, 0.012]));   // computer
  xr(boxm(0.04, 0.012, 0.04, green, body, [0.0, 0.05, 0.07])); xr(boxm(0.012, 0.008, 0.012, BLACK, body, [0.0, 0.058, 0.07]));   // IMU
  const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz], i) => {
    const abd = group(body, [sx * HX, -0.05, sz * HZ]); cyl(0.05, 0.1, DARK, abd, [0, 0, 0], 'x');                  // hip abduction (turns about x)
    const hip = group(abd, [0, 0, sz * OFF]); cyl(0.06, 0.08, DARK, hip, [0, 0, 0], 'z');                           // hip flexion (about z)
    boxm(0.075, L1, 0.06, LIGHT, hip, [0, -L1 / 2, 0]);
    const kn = group(hip, [0, -L1, 0]); cyl(0.036, 0.075, DARK, kn, [0, 0, 0], 'z');
    boxm(0.04, L2 - 0.02, 0.04, DARK, kn, [0, -L2 / 2, 0]);
    mesh(new THREE.SphereGeometry(FR, 16, 12), BLACK, kn, [0, -L2, 0]);                                              // rubber foot (contact sensor)
    drive(abd, [0, 0, 0], 'x', 0.045, 0.6); drive(hip, [0, 0, sz * 0.035], 'z', 0.05, 0.65); xr(cyl(0.04, 0.08, MOTOR, hip, [0.0, 0, -sz * 0.03], 'z'));   // three motors in the hip
    xr(cyl(0.007, L1, SILVER, hip, [-0.03, -L1 / 2, 0]));                                                          // the knee is pulled by a rod from the hip
    return { abd, hip, kn, sx, sz, ph: i === 0 || i === 3 ? 0 : 0.5 };
  });
  ring(0, legs[0].hip, [0, 0, 0], 'z', 0.085, { len: 0.4 });
  ring(1, legs[0].kn, [0, 0, 0], 'z', 0.06, { len: 0.3 });
  ring(2, legs[0].kn, [0, -L2, 0], 'z', 0.055, { noAxis: true });
  ring(3, body, [0.5, 0, 0], 'x', 0.12, { noAxis: true });
  ring(4, body, [0, 0, 0], 'y', 0.3, { noAxis: true, xray: true });
  ring(5, legs[0].abd, [0, 0, 0], 'x', 0.075, { len: 0.4 });
  const st = { on: false, wk: 0, phase: 0, contact: [true, true, true, true] }, info = { text: '' }, P = new THREE.Vector3();
  function legIK(lg, fx, lift, H) {                                    // put the foot at (fx forward of the hip, on the ground + lift) in the room
    body.updateMatrixWorld(true);
    P.set(root.position.x + lg.sx * HX + fx, FR + lift, lg.sz * (HZ + OFF)); lg.abd.worldToLocal(P);
    const dz = P.z - lg.sz * OFF, g = Math.atan2(dz, -P.y); lg.abd.rotation.x = -g;   // abduction: the leg plane passes through the foot
    const ay = -Math.hypot(P.y, dz), ax = P.x, d = Math.min(Math.hypot(ax, ay), L1 + L2 - 1e-4);
    const k = Math.PI - Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))));
    lg.hip.rotation.z = Math.atan2(ax, -ay) - Math.atan2(L2 * Math.sin(k), L1 + L2 * Math.cos(k)); lg.kn.rotation.z = k;   // the knee points backwards, like most quadrupeds
  }
  function place() {
    const w = st.wk, H = 0.38 + 0.2 * q[1] / 100, S = (0.05 + 0.1 * q[0] / 100) * w;
    body.position.y = H + 0.05 + 0.008 * w * Math.cos(4 * Math.PI * st.phase);
    body.rotation.set(q[3] * D2R, 0, q[2] * D2R);
    legs.forEach((lg, i) => {
      const ph = (st.phase + lg.ph) % 1; let fx, lift = 0;
      if (ph < 0.5) fx = S - 2 * S * (ph / 0.5);                                           // stance: the foot moves backwards under the body
      else { const u = (ph - 0.5) / 0.5; fx = -S + 2 * S * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI)); lift = 0.08 * w * Math.sin(Math.PI * u); }   // swing: forwards in the air
      st.contact[i] = lift < 0.004; legIK(lg, fx, lift, H);
    });
  }
  let prevx = 0;
  function pose() { place(); }
  pose.tick = (dt) => {
    st.wk += Math.sign((st.on ? 1 : 0) - st.wk) * Math.min(Math.abs((st.on ? 1 : 0) - st.wk), dt * 1.5);
    const T = 0.62 - 0.22 * q[0] / 100, S = (0.05 + 0.1 * q[0] / 100) * st.wk;
    if (st.wk > 0.001) st.phase = (st.phase + dt / T) % 1;
    const v = 4 * S / T * (q[0] > 0 ? 1 : 0); root.position.x += v * dt; place();
    const dx = root.position.x - prevx; prevx = root.position.x; camera.position.x += dx; orbit.target.x += dx;
    const n = st.contact.filter(Boolean).length;
    info.text = L('speed ', 'vitesse ') + v.toFixed(2) + ' m/s, ' + L('body height ', 'hauteur du corps ') + (body.position.y - 0.05).toFixed(2) + ' m, ' + L('feet on the ground: ', 'pieds au sol : ') + n + ' / 4\n' +
      (st.wk > 0.5 ? L('trot: the two diagonal pairs of legs step in turn', 'trot : les deux paires de pattes en diagonale avancent à tour de rôle') : L('standing on 4 feet: very stable; tilt the body with the sliders', 'debout sur 4 pattes : très stable ; inclinez le corps avec les curseurs'));
  };
  pose.special = () => { st.on = !st.on; };
  pose.reset = () => { st.on = false; st.wk = 0; st.phase = 0; root.position.x = 0; prevx = 0; place(); };
  pose.readout = () => info.text;
  return pose;
}

// ------------------------------------------------------------------ model 13: autonomous underwater vehicle (AUV): propeller, 4 fins, sensors
function buildAUV() {
  const R = 0.13, LH = 1.25, root = group(scene), hull = group(root, [0, 0.62, 0]);
  const green = new THREE.MeshStandardMaterial({ color: '#1f8f4a' });
  const body = group(hull);
  mesh(new THREE.CylinderGeometry(R, R, LH, 48), ORANGE, body, [0, 0, 0], [0, 0, Math.PI / 2]);
  mesh(new THREE.SphereGeometry(R, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), LIGHT, body, [LH / 2, 0, 0], [0, 0, -Math.PI / 2]);   // nose
  mesh(new THREE.CylinderGeometry(R, 0.045, 0.36, 48), LIGHT, body, [-LH / 2 - 0.18, 0, 0], [0, 0, -Math.PI / 2]);               // tail cone
  for (const x of [-0.35, 0.1, 0.45]) cyl(R * 1.01, 0.03, DARK, body, [x, 0, 0], 'x');                                             // section joints
  cyl(0.05, 0.012, BLACK, body, [LH / 2 + R - 0.004, 0, 0], 'x'); cyl(0.03, 0.014, BLUE, body, [LH / 2 + R, 0, 0], 'x');            // nose camera
  for (const sz of [-1, 1]) boxm(0.5, 0.05, 0.012, DARK, body, [0.05, -0.04, sz * (R + 0.004)]);                                  // side-scan sonar
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cyl(0.022, 0.03, BLACK, body, [0.32 + dx * 0.035, -R + 0.006, dz * 0.035]);   // DVL: four sonar beams to the sea floor
  const mast = group(body, [-0.3, R, 0]); cyl(0.015, 0.16, DARK, mast, [0, 0.08, 0]); boxm(0.05, 0.025, 0.03, LIGHT, mast, [0, 0.17, 0]); mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshStandardMaterial({ color: '#ffd24a', emissive: '#ffb300', emissiveIntensity: 0.8 }), mast, [0, 0.19, 0]);   // antenna and strobe
  // inside (X-ray): the pressure hull, the battery, the computer, the motor, buoyancy foam
  xr(mesh(new THREE.CylinderGeometry(R * 0.86, R * 0.86, 0.5, 32, 1, true), SILVER, body, [0.05, 0, 0], [0, 0, Math.PI / 2]));
  for (let i = 0; i < 4; i++) xr(boxm(0.1, 0.1, 0.12, new THREE.MeshStandardMaterial({ color: '#2a6fd6' }), body, [-0.15 + i * 0.12, -0.01, 0]));
  const brd = group(body, [0.4, 0.04, 0]); brd.rotation.x = -Math.PI / 2; xr(boxm(0.16, 0.12, 0.012, green, brd, [0, 0, 0]));
  for (let i = 0; i < 4; i++) xr(boxm(0.03, 0.03, 0.018, i % 2 ? BLACK : SILVER, brd, [-0.04 + (i % 2) * 0.08, -0.03 + Math.floor(i / 2) * 0.06, 0.012]));
  xr(boxm(0.03, 0.012, 0.03, green, body, [0.55, -0.03, 0]));                                                                       // IMU
  xr(cyl(0.05, 0.12, MOTOR, body, [-LH / 2 - 0.12, 0, 0], 'x')); xr(cyl(0.01, 0.2, SILVER, body, [-LH / 2 - 0.25, 0, 0], 'x'));     // thruster motor and shaft
  xr(boxm(0.18, 0.05, 0.16, new THREE.MeshStandardMaterial({ color: '#e8d27a', roughness: 0.9 }), body, [0.62, 0.05, 0]));           // syntactic foam (buoyancy)
  cable(body, [[0.4, 0.03, 0], [0.2, 0.05, 0.03], [-0.2, 0.05, 0.02], [-LH / 2 - 0.1, 0, 0]], 0.008);
  // propeller in a duct
  const prop = group(body, [-LH / 2 - 0.39, 0, 0]);
  mesh(new THREE.TorusGeometry(0.1, 0.012, 10, 40), DARK, body, [-LH / 2 - 0.39, 0, 0], [0, Math.PI / 2, 0]);
  cyl(0.025, 0.05, SILVER, prop, [0, 0, 0], 'x');
  for (let i = 0; i < 3; i++) { const b = boxm(0.012, 0.085, 0.03, ORANGE, prop, [0, 0, 0]); b.position.set(0, Math.cos(i * 2.094) * 0.05, Math.sin(i * 2.094) * 0.05); b.rotation.x = -i * 2.094; b.rotation.y = 0.5; }
  // four control fins: rudders (top, bottom) and elevators (left, right)
  const fins = [];
  for (const [ax, sy, sz] of [['y', 1, 0], ['y', -1, 0], ['z', 0, 1], ['z', 0, -1]]) {
    const f = group(body, [-LH / 2 - 0.14, sy * 0.07, sz * 0.07]);
    const plate = boxm(0.11, ax === 'y' ? 0.12 : 0.012, ax === 'y' ? 0.012 : 0.12, DARK, f, [-0.02, sy * 0.06, sz * 0.06]);
    fins.push({ f, ax });
  }
  ring(0, body, [-LH / 2 - 0.39, 0, 0], 'x', 0.13, { len: 0.6 });
  ring(1, fins[0].f, [0, 0.06, 0], 'y', 0.07, { len: 0.4 });
  ring(2, body, [0.05, 0, 0], 'x', R + 0.03, { noAxis: true });
  ring(3, body, [0.32, -R, 0], 'y', 0.07, { noAxis: true });
  ring(4, body, [0.05, 0, 0], 'x', R * 0.8, { noAxis: true, xray: true });
  ring(5, mast, [0, 0.17, 0], 'y', 0.05, { noAxis: true });
  const st = { spin: 0, yaw: 0, pitch: 0, x: 0, z: 0, y: 0.62 }, info = { text: '' };
  function pose() { fins.forEach(({ f, ax }) => { if (ax === 'y') f.rotation.y = q[1] * D2R; else f.rotation.z = -q[2] * D2R; }); }
  const prev = hull.position.clone();
  pose.tick = (dt) => {
    pose();
    const v = 0.5 * q[0] / 100;                                                              // speed through the water (m/s)
    st.spin += q[0] / 100 * 30 * dt; prop.rotation.x = st.spin;
    st.yaw += -v * 1.6 * Math.sin(q[1] * D2R) * dt;                                           // the rudders turn the vehicle (only when it moves)
    const pt = Math.max(-0.5, Math.min(0.5, -1.2 * Math.sin(q[2] * D2R) * Math.sign(v || 1)));  // the elevators set the pitch: nose down to dive
    st.pitch += (pt * Math.min(1, Math.abs(v) * 3) - st.pitch) * Math.min(1, dt * 1.5);
    hull.rotation.set(0, st.yaw, st.pitch);
    st.x += Math.cos(st.yaw) * v * dt; st.z -= Math.sin(st.yaw) * v * dt; st.y = Math.max(0.3, Math.min(1.4, st.y + Math.sin(st.pitch) * v * dt));
    hull.position.set(st.x, st.y, st.z);
    const d = hull.position.clone().sub(prev); prev.copy(hull.position); camera.position.add(d); orbit.target.add(d);
    info.text = L('speed ', 'vitesse ') + Math.abs(v).toFixed(2) + ' m/s, ' + L('heading ', 'cap ') + Math.round(((-st.yaw / D2R) % 360 + 360) % 360) + '°, ' + L('pitch ', 'assiette ') + Math.round(-st.pitch / D2R) + '°, ' + L('depth ', 'profondeur ') + (25 + (1.4 - st.y) * 20).toFixed(1) + ' m\n' +
      (Math.abs(v) < 0.02 ? L('stopped: the fins do nothing without speed', 'à l\'arrêt : les gouvernes n\'agissent pas sans vitesse') : st.pitch > 0.08 ? L('nose down: it dives', 'nez vers le bas : il plonge') : st.pitch < -0.08 ? L('nose up: it climbs', 'nez vers le haut : il remonte') : L('level flight under water', 'route à profondeur constante'));
  };
  pose.reset = () => { st.spin = st.yaw = st.pitch = st.x = st.z = 0; st.y = 0.62; hull.position.set(0, 0.62, 0); hull.rotation.set(0, 0, 0); prev.copy(hull.position); };
  pose.readout = () => info.text;
  return pose;
}

// ------------------------------------------------------------------ model 14: tracked robot (skid steering: two tracks, each driven by its own motor)
function buildTracked() {
  const TL = 0.62, TR = 0.1, TW = 0.13, B = 0.5;                   // distance between the sprockets, their radius, track width, distance between the two tracks
  const robot = group(scene), body = group(robot);
  boxm(0.66, 0.16, B - TW - 0.03, ORANGE, body, [0, 0.21, 0]); boxm(0.6, 0.025, B - TW - 0.06, DARK, body, [0, 0.3, 0]);
  boxm(0.04, 0.1, 0.2, BLACK, body, [0.34, 0.22, 0]); for (const z of [-0.05, 0.05]) cyl(0.018, 0.02, SILVER, body, [0.36, 0.23, z], 'x');   // front stereo camera
  const lid = group(body, [0.12, 0.36, 0]); cyl(0.05, 0.05, DARK, lid, [0, 0, 0]); cyl(0.052, 0.012, SILVER, lid, [0, 0.018, 0]); cyl(0.012, 0.05, DARK, body, [0.12, 0.32, 0]);   // lidar on a short mast
  const ant = group(body, [-0.26, 0.31, 0.1]); cyl(0.008, 0.26, DARK, ant, [0, 0.13, 0]); mesh(new THREE.SphereGeometry(0.014, 10, 8), BLACK, ant, [0, 0.27, 0]);   // radio antenna
  for (const z of [-1, 1]) boxm(0.05, 0.03, 0.03, new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffd24a', emissiveIntensity: 0.7 }), body, [0.335, 0.27, z * 0.12]);   // headlights
  xr(boxm(0.32, 0.07, 0.24, new THREE.MeshStandardMaterial({ color: '#2a6fd6' }), body, [-0.05, 0.19, 0]));                             // battery
  const brd = group(body, [0.17, 0.27, 0]); brd.rotation.x = -Math.PI / 2; xr(boxm(0.16, 0.14, 0.012, new THREE.MeshStandardMaterial({ color: '#1f8f4a' }), brd, [0, 0, 0]));
  for (let i = 0; i < 4; i++) xr(boxm(0.03, 0.03, 0.018, i % 2 ? BLACK : SILVER, brd, [-0.04 + (i % 2) * 0.08, -0.03 + Math.floor(i / 2) * 0.06, 0.012]));   // computer
  cable(body, [[-0.05, 0.23, 0.05], [0.05, 0.26, 0.05], [0.12, 0.3, 0.0]], 0.006);
  const tracks = [-1, 1].map((s) => {
    const g = group(robot, [0, 0, s * B / 2]), cy0 = TR + 0.005;
    const spr = [], belt = [], P = 2 * TL + 2 * Math.PI * TR, NB = 44;
    for (const x of [-TL / 2, TL / 2]) { const w = group(g, [x, cy0, 0]); cyl(TR * 0.86, TW * 0.9, DARK, w, [0, 0, 0], 'z'); cyl(TR * 0.35, TW * 1.02, SILVER, w, [0, 0, 0], 'z');
      for (let k = 0; k < 10; k++) { const t = boxm(0.025, 0.02, TW * 0.92, DARK, w, [Math.cos(k * 0.628) * TR * 0.86, Math.sin(k * 0.628) * TR * 0.86, 0]); t.rotation.z = k * 0.628; } spr.push(w); }   // sprocket (rear, driven) and idler (front)
    for (const x of [-0.16, 0, 0.16]) cyl(0.045, TW * 0.8, BLACK, g, [x, 0.05, 0], 'z');                                                 // road wheels
    for (let i = 0; i < NB; i++) { const b = boxm(0.04, 0.014, TW, TYRE, g, [0, 0, 0]); boxm(0.012, 0.02, TW * 0.9, TYRE, b, [0, -0.012, 0]); belt.push(b); }   // track pads with their grousers
    drive(body, [-TL / 2, cy0, s * (B / 2 - TW / 2 - 0.05)], 'z', 0.035, 0.85);                                                          // motor + gearbox at the rear sprocket
    const place = (off) => belt.forEach((b, i) => {
      let u = ((i * P / NB) + off) % P; if (u < 0) u += P; let x, y, a;
      if (u < TL) { x = TL / 2 - u; y = cy0 - TR; a = 0; } else if (u < TL + Math.PI * TR) { const t = (u - TL) / TR; x = -TL / 2 - Math.sin(t) * TR; y = cy0 - Math.cos(t) * TR; a = -t; }
      else if (u < 2 * TL + Math.PI * TR) { x = -TL / 2 + (u - TL - Math.PI * TR); y = cy0 + TR; a = Math.PI; } else { const t = (u - 2 * TL - Math.PI * TR) / TR; x = TL / 2 + Math.sin(t) * TR; y = cy0 + Math.cos(t) * TR; a = Math.PI - t; }
      b.position.set(x, y, 0); b.rotation.z = a; });
    place(0); return { g, spr, place, run: 0 };
  });
  ring(0, tracks[1].g, [0, TR + 0.005, 0], 'x', 0.12, { noAxis: true });
  ring(1, tracks[0].spr[0], [0, 0, 0], 'z', TR + 0.03, { len: 0.5 });
  ring(2, tracks[1].g, [0, 0.05, 0], 'z', 0.07, { noAxis: true });
  ring(3, body, [0.12, 0.36, 0], 'y', 0.08, { noAxis: true });
  ring(4, body, [-0.05, 0.19, 0], 'y', 0.2, { noAxis: true, xray: true });
  ring(5, ant, [0, 0.2, 0], 'y', 0.04, { noAxis: true });
  const trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ff9f43' })); scene.add(trail);
  const pts = []; let acc = 0;
  const st = { x: 0, z: 0, th: 0 }, info = { text: '' }, prev = new THREE.Vector3();
  function pose() { robot.position.set(st.x, 0, st.z); robot.rotation.y = st.th; }
  pose.tick = (dt) => {
    const vL = q[0], vR = q[1], v = (vL + vR) / 2, om = 0.8 * (vR - vL) / B;       // skid steering: the tracks slip when it turns, so it turns less than two wheels would (0.8)
    prev.copy(robot.position); st.th += om * dt; st.x += v * Math.cos(st.th) * dt; st.z -= v * Math.sin(st.th) * dt; pose();
    [vL, vR].forEach((sp, i) => { const t = tracks[i === 0 ? 0 : 1]; t.run += sp * dt; t.place(-t.run); t.spr.forEach((w) => { w.rotation.z = -t.run / TR; }); });
    lid.rotation.y += 6 * dt;
    const dp = robot.position.clone().sub(prev); camera.position.add(dp); orbit.target.add(dp);
    acc += dt; if (acc > 0.05 && (Math.abs(v) > 1e-3 || Math.abs(om) > 1e-3)) { acc = 0; pts.push(st.x, 0.004, st.z); if (pts.length > 3 * 1500) pts.splice(0, 3); trail.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); }
    info.text = 'v = ' + v.toFixed(2) + ' m/s, ω = ' + om.toFixed(2) + ' rad/s\n' + (Math.abs(vL - vR) < 0.01 ? L('both tracks at the same speed: it goes straight', 'les deux chenilles à la même vitesse : il va tout droit') : Math.abs(vL + vR) < 0.01 ? L('tracks in opposite directions: it turns on the spot, the tracks slide sideways', 'chenilles en sens opposés : il tourne sur place, les chenilles glissent de côté') : L('one track faster than the other: it turns, with some slip', 'une chenille plus rapide que l\'autre : il tourne, en glissant un peu'));
  };
  pose.reset = () => { st.x = st.z = st.th = 0; pts.length = 0; trail.geometry.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); pose(); };
  pose.readout = () => info.text;
  return pose;
}

const pose = { six: buildSix, scara: buildScara, cobot: buildCobot, delta: buildDelta, mobile: buildMobile, gantry: buildGantry, wheels: buildWheels, drives: buildDrives, stewart: buildStewart, cable: buildCable, quadrotor: buildQuadrotor, humanoid: buildHumanoid, quadruped: buildQuadruped, auv: buildAUV, tracked: buildTracked }[KIND]();

scene.traverse((o) => { if (o.isMesh && !o.userData.floor && !o.material.isMeshBasicMaterial) { o.castShadow = true; o.receiveShadow = true; } });
// ------------------------------------------------------------------ reference frame
// Robotics convention: Z up, X and Y on the floor (right-handed). three.js has Y up, so X = x, Y = −z, Z = y.
const FRAME = [['X', '#ff4d4d', new THREE.Vector3(1, 0, 0)], ['Y', '#3ddc84', new THREE.Vector3(0, 0, -1)], ['Z', '#4d8dff', new THREE.Vector3(0, 1, 0)]];
// its size follows the robot: about a third of the model's largest dimension
const modelBox = new THREE.Box3(); scene.traverse((o) => { if (o.isMesh && o.castShadow && o.visible) modelBox.expandByObject(o); });
const modelSize = modelBox.isEmpty() ? VIEW_R * 0.5 : Math.max(modelBox.max.x - modelBox.min.x, modelBox.max.y - modelBox.min.y, modelBox.max.z - modelBox.min.z);
const frameLen = Math.min(VIEW_R * 0.3, Math.max(0.1, modelSize * 0.38)), frame = new THREE.Group(); frame.renderOrder = 10; scene.add(frame);
const THUMB = /[?&]thumb\b/.test(location.search); let thumbFit = THUMB; if (THUMB) frame.visible = false;   // ?thumb: a clean, well-framed picture of the robot for the home page tiles (tools/thumbs-anatomy.mjs)   // ?thumb: a clean picture of the robot, for the home page tiles (tools/thumbs-anatomy.mjs)
// drawn on top of the model, so the frame stays visible even where it starts inside the base
const frameMat = (col) => new THREE.MeshBasicMaterial({ color: col, depthTest: false, depthWrite: false, transparent: true, opacity: 0.95 });
const frameTags = FRAME.map(([name, col, dir]) => {
  const len = name === 'Z' ? frameLen * 1.15 : frameLen;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(len * 0.02, len * 0.02, len * 0.82, 12), frameMat(col)); shaft.renderOrder = 10;
  const head = new THREE.Mesh(new THREE.ConeGeometry(len * 0.06, len * 0.18, 16), frameMat(col)); head.renderOrder = 10;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  shaft.quaternion.copy(q); shaft.position.copy(dir).multiplyScalar(len * 0.41); head.quaternion.copy(q); head.position.copy(dir).multiplyScalar(len * 0.91);
  frame.add(shaft, head);
  const tip = dir.clone().multiplyScalar(len * 1.08), t = document.createElement('span'); t.className = 'anframe'; t.style.color = col; t.innerHTML = name + '<sub>0</sub>'; box.appendChild(t);
  return { tip, t };
});
{ const o = new THREE.Mesh(new THREE.SphereGeometry(frameLen * 0.045, 16, 12), frameMat('#e8eef5')); o.renderOrder = 10; frame.add(o); }
// the gizmo: the same three axes, turning with the camera, in the bottom-right corner
const gizmo = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); gizmo.setAttribute('class', 'angizmo'); gizmo.setAttribute('viewBox', '-50 -50 100 100'); gizmo.setAttribute('aria-hidden', 'true'); box.appendChild(gizmo);
const gq = new THREE.Quaternion(), gv = new THREE.Vector3();
function drawFrame(w, h) {
  frameTags.forEach(({ tip, t }) => { gv.copy(tip).project(camera); const x = (gv.x * 0.5 + 0.5) * w, y = (-gv.y * 0.5 + 0.5) * h, R = lens.on && lens.x >= 0 ? lensSize() / 2 + 8 : -1; const off = gv.z > 1 || (Math.abs(x - lens.x) < R && Math.abs(y - lens.y) < R); t.style.display = off ? 'none' : ''; if (!off) { t.style.left = x + 'px'; t.style.top = y + 'px'; } });
  gq.copy(camera.quaternion).invert();
  const ax = FRAME.map(([name, col, dir]) => { gv.copy(dir).applyQuaternion(gq); return { name, col, x: gv.x * 34, y: -gv.y * 34, z: gv.z }; }).sort((a, b) => a.z - b.z);
  gizmo.innerHTML = '<circle r="46" class="bg"/>' + ax.map((a) => '<line x1="0" y1="0" x2="' + a.x.toFixed(1) + '" y2="' + a.y.toFixed(1) + '" stroke="' + a.col + '" stroke-width="3.5" stroke-linecap="round" opacity="' + (a.z < -0.2 ? 0.45 : 1) + '"/><circle cx="' + a.x.toFixed(1) + '" cy="' + a.y.toFixed(1) + '" r="8" fill="' + a.col + '"/><text x="' + a.x.toFixed(1) + '" y="' + (a.y + 3.5).toFixed(1) + '">' + a.name + '</text>').join('');
}

// ------------------------------------------------------------------ interface
let sel = -1, xray = false, spin = false, play = false, t0 = 0, last = 0;
const cards = [].slice.call(document.querySelectorAll(CFG.panel ? '.ancfg' : (CFG.cmd ? '.ancard:not(#anCmd)' : '.ancard')));
const tags = CFG.panel ? [] : cards.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'antag'; const lab = c.querySelector('.ann').textContent; b.textContent = lab; b.style.background = COL[i]; b.setAttribute('aria-label', lab); b.addEventListener('click', () => select(i === sel ? -1 : i)); box.appendChild(b); return b; });
const mkSlider = (s, i, host) => { s.min = LIM[i][0]; s.max = LIM[i][1]; s.step = CFG.step || 1; s.value = q[i]; const o = host.querySelector('output'); const show = () => { o.textContent = q[i].toFixed(DEC) + CFG.unit[i]; }; show(); s.addEventListener('input', () => { q[i] = +s.value; show(); pose(); if (!CFG.panel && !CFG.cmd) select(i); play = false; syncBtn(); }); s._show = show; return s; };
const sliders = (CFG.panel || CFG.cmd) ? [].slice.call(document.querySelectorAll('#anCmd input[type=range]')).map((s, i) => mkSlider(s, i, s.parentNode)) : cards.map((c, i) => { const s = c.querySelector('input[type=range]'); if (!s) { c.classList.add('info'); return null; } return mkSlider(s, i, c); });
cards.forEach((c, i) => c.querySelector('.anhead').addEventListener('click', () => select(CFG.panel ? i : (i === sel ? -1 : i))));
const readout = document.createElement('div'); readout.className = 'anout'; box.appendChild(readout);
// The callouts: half of the cards on each side of the model (wide screens), each tied to its part by a leader line.
const anat = box.parentNode, HALF = Math.ceil(cards.length / 2), WIDE = matchMedia('(min-width: 1000px)');
anat.style.setProperty('--rows', HALF);
let hover = -1;
cards.forEach((c, i) => {
  const left = i < HALF; c.dataset.side = left ? 'left' : 'right'; c.style.gridRow = (left ? i : i - HALF) + 1;
  if (CFG.panel) return;
  const on = () => { hover = i; light(); }, off = () => { if (hover === i) { hover = -1; light(); } };
  c.addEventListener('pointerenter', on); c.addEventListener('pointerleave', off);
  c.querySelector('.anhead').addEventListener('focus', on); c.querySelector('.anhead').addEventListener('blur', off);
});
tags.forEach((t, i) => { t.style.setProperty('--c', COL[i]); t.addEventListener('pointerenter', () => { hover = i; light(); }); t.addEventListener('pointerleave', () => { if (hover === i) { hover = -1; light(); } }); });
// Hovering previews a part (its card, its tag and its ring glow); a click holds it (touch screens have no hover).
function light() {
  const lit = hover >= 0 ? hover : sel;
  cards.forEach((c, k) => c.classList.toggle('lit', !CFG.panel && k === hover)); tags.forEach((t, k) => t.classList.toggle('lit', k === hover));
  // only the ring of the joint you point at (or have selected) is shown, so the rings never hide the robot
  rings.forEach((r, k) => { r.material.emissiveIntensity = k === lit ? 1.2 : 0.35; r.scale.setScalar(k === lit ? 1.08 : 1); r.visible = k === lit && (!r.userData.xray || xray); });
}
function select(i) {
  sel = i;
  cards.forEach((c, k) => c.classList.toggle('on', k === i)); tags.forEach((t, k) => t.classList.toggle('on', k === i));
  light();
  axes.forEach((a, k) => { a.visible = k === i && !a.userData.none; });
  if (!WIDE.matches && i >= 0 && cards[i]) { const row = cards[i].parentNode; row.scrollTo({ left: cards[i].offsetLeft - row.offsetLeft - 12, behavior: 'smooth' }); }
  if (i >= 0 && rings[i] && rings[i].userData.xray && !xray) setXray(true);
  if (pose.onSelect) pose.onSelect(i);
}
const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------------ preset views and full screen
// The views are given in the robotics frame (Z up): 3D = the starting view, Top = from +Z, Front = from +X, Side = from +Y.
const ICON = {
  iso: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9"/>',
  top: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  front: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M12 8l2.5 4L12 16l-2.5-4z"/>',
  side: '<path d="M7 4h6v6h4v10h-4v-6H7z"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  exit: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  loupe: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M8 10.5h5M10.5 8v5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>'
};
const svgIcon = (k) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + ICON[k] + '</svg>';
const VIEWS = [['iso', L('3D view', 'Vue 3D')], ['top', L('Top', 'Dessus')], ['front', L('Front', 'Face')], ['side', L('Side', 'Côté')]];
const viewBar = document.createElement('div'); viewBar.className = 'anviews'; viewBar.setAttribute('role', 'group'); viewBar.setAttribute('aria-label', L('Camera views', 'Vues de la caméra'));
let fly = null;
function setView(k) {
  const t = new THREE.Vector3(...CFG.target), d = new THREE.Vector3(...CFG.cam).sub(t).length(), to = t.clone();
  if (k === 'iso') to.set(...CFG.cam);
  else if (k === 'top') to.add(new THREE.Vector3(0, d, 0.0005 * d));                   // a hair off the vertical, so the controls keep X0 to the right
  else if (k === 'front') to.add(new THREE.Vector3(d, 0, 0));
  else to.add(new THREE.Vector3(0, 0, -d));
  fly = { from: camera.position.clone(), to, tFrom: orbit.target.clone(), tTo: t, t0: performance.now() };
  spin = false; syncBtn();
  [].forEach.call(viewBar.children, (b) => { const on = b.dataset.view === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
VIEWS.forEach(([k, label], n) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.view = k; b.className = n ? '' : 'on'; b.setAttribute('aria-pressed', !n); b.innerHTML = svgIcon(k) + '<span>' + label + '</span>'; b.addEventListener('click', () => setView(k)); viewBar.appendChild(b); });
box.appendChild(viewBar);
renderer.domElement.addEventListener('pointerdown', () => { fly = null; [].forEach.call(viewBar.children, (b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', false); }); });
function flyStep(now) {
  if (!fly) return;
  const u = Math.min(1, (now - fly.t0) / 650), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  camera.position.lerpVectors(fly.from, fly.to, e); orbit.target.lerpVectors(fly.tFrom, fly.tTo, e);
  if (u >= 1) fly = null;
}
const fullBtn = document.createElement('button'); fullBtn.type = 'button'; fullBtn.className = 'anfull';
const syncFull = () => { const on = document.fullscreenElement === box; fullBtn.innerHTML = svgIcon(on ? 'exit' : 'full'); fullBtn.setAttribute('aria-label', on ? L('Exit full screen', 'Quitter le plein écran') : L('Full screen', 'Plein écran')); fullBtn.title = fullBtn.getAttribute('aria-label'); };
if (box.requestFullscreen) {
  fullBtn.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen().catch(() => {}); });
  document.addEventListener('fullscreenchange', () => { syncFull(); resize(); });
  syncFull(); box.appendChild(fullBtn);
}
// ------------------------------------------------------------------ the loupe and the zoom buttons
// Loupe: a square lens follows the pointer (mouse or finger) and shows the part under it ×2 to ×8 (wheel or +/− change it);
// a click (tap) in loupe mode brings the camera closer to the part you clicked. It works the same in X-ray mode.
const lensEl = document.createElement('div'); lensEl.className = 'anlens'; lensEl.setAttribute('aria-hidden', 'true');
const lensTag = document.createElement('span'); lensEl.appendChild(lensTag); box.appendChild(lensEl);
const lens = { on: false, x: -1, y: -1, z: 3, down: null };
const lensHint = document.createElement('div'); lensHint.className = 'anlenshint';
lensHint.textContent = matchMedia('(pointer: coarse)').matches ? L('Slide your finger over a part · tap to move closer · +/− = stronger', 'Glissez le doigt sur une pièce · touchez pour vous rapprocher · +/− = plus fort') : L('Point at a part · wheel = stronger · click to move closer · Esc to leave', 'Pointez une pièce · molette = plus fort · clic pour vous rapprocher · Échap pour quitter');
box.appendChild(lensHint);
const loupeBtn = document.createElement('button'); loupeBtn.type = 'button'; loupeBtn.className = 'anfull anloupe'; loupeBtn.innerHTML = svgIcon('loupe');
loupeBtn.setAttribute('aria-pressed', 'false'); loupeBtn.setAttribute('aria-label', L('Magnifying glass', 'Loupe')); loupeBtn.title = L('Magnifying glass: point at a part to see it bigger (wheel = stronger), click to move closer', 'Loupe : pointez une pièce pour la voir en grand (molette = plus fort), cliquez pour vous rapprocher');
const zoomBox = document.createElement('div'); zoomBox.className = 'anzoom';
const zoomBy = (k) => { fly = null; camera.position.sub(orbit.target).multiplyScalar(k).add(orbit.target); };
[['plus', L('Zoom in', 'Agrandir'), 0.8], ['minus', L('Zoom out', 'Réduire'), 1.25]].forEach(([ic, lab, k]) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'anfull'; b.innerHTML = svgIcon(ic); b.setAttribute('aria-label', lab); b.title = lab;
  b.addEventListener('click', () => { if (lens.on) { lens.z = Math.max(2, Math.min(8, lens.z * (k < 1 ? 1.25 : 0.8))); showLens(); } else zoomBy(k); });
  zoomBox.appendChild(b);
});
box.appendChild(loupeBtn); box.appendChild(zoomBox);
function lensSize() { return Math.round(Math.min(240, box.clientWidth * 0.42, box.clientHeight * 0.55)); }
function showLens() {
  const S = lensSize(), vis = lens.on && lens.x >= 0;
  lensEl.style.display = vis ? 'block' : 'none';
  if (!vis) return;
  lensEl.style.width = lensEl.style.height = S + 'px'; lensEl.style.left = (lens.x - S / 2) + 'px'; lensEl.style.top = (lens.y - S / 2) + 'px';
  lensTag.textContent = '×' + (Math.round(lens.z * 10) / 10).toString().replace('.', FR ? ',' : '.');
}
function setLoupe(on) {
  lens.on = on; orbit.enabled = !on; box.classList.toggle('loupe', on); lensHint.style.display = on ? 'block' : 'none';
  loupeBtn.classList.toggle('on', on); loupeBtn.setAttribute('aria-pressed', on);
  if (on && lens.x < 0) { lens.x = box.clientWidth / 2; lens.y = box.clientHeight / 2; }
  if (on) { spin = false; syncBtn(); }
  showLens();
}
loupeBtn.addEventListener('click', () => setLoupe(!lens.on));
const cv = renderer.domElement, ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointermove', (e) => { if (!lens.on) return; [lens.x, lens.y] = at(e); showLens(); });
cv.addEventListener('pointerdown', (e) => { if (!lens.on) return; [lens.x, lens.y] = at(e); lens.down = [lens.x, lens.y]; showLens(); });
cv.addEventListener('pointerup', (e) => {
  if (!lens.on || !lens.down) return;
  const [x, y] = at(e), moved = Math.hypot(x - lens.down[0], y - lens.down[1]); lens.down = null;
  if (moved > 6) return;                                         // a drag only moves the lens; a click goes closer to the part
  ndc.set(x / cv.clientWidth * 2 - 1, -(y / cv.clientHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(scene.children, true).filter((h) => h.object.visible && h.object.isMesh && !h.object.userData.floor);
  const hit = hits.find((h) => !(h.object.material && h.object.material.transparent && h.object.material.opacity < 0.3)) || hits[0];   // in X-ray: a part inside first, else the shell
  if (!hit) return;
  const to = hit.point.clone(), d = Math.max(VIEW_R * 0.18, camera.position.distanceTo(orbit.target) * 0.55);
  fly = { from: camera.position.clone(), to: to.clone().add(camera.position.clone().sub(orbit.target).normalize().multiplyScalar(d)), tFrom: orbit.target.clone(), tTo: to, t0: performance.now() };
});
cv.addEventListener('wheel', (e) => { if (!lens.on) return; e.preventDefault(); lens.z = Math.max(2, Math.min(8, lens.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); showLens(); }, { passive: false });
cv.addEventListener('pointerleave', (e) => { if (lens.on && e.pointerType === 'mouse') { lens.x = -1; showLens(); } });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && lens.on) setLoupe(false); });
// draws the magnified square over the normal picture, with the same camera looking at a smaller piece of the screen
function drawLens(w, h) {
  if (!lens.on || lens.x < 0) return;
  const S = lensSize(), s = S / lens.z, x0 = lens.x - S / 2, y0 = lens.y - S / 2;
  camera.setViewOffset(w, h, lens.x - s / 2, lens.y - s / 2, s, s);
  renderer.setScissorTest(true); renderer.setScissor(x0, h - y0 - S, S, S); renderer.setViewport(x0, h - y0 - S, S, S);
  renderer.render(scene, camera);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); camera.clearViewOffset();
}
function setXray(on) {
  xray = on; shells.forEach((m) => { m.transparent = on; m.opacity = on ? 0.16 : 1; m.depthWrite = !on; m.needsUpdate = true; });
  scene.traverse((o) => { if (o.isMesh && shells.indexOf(o.material) >= 0) o.castShadow = !on; });
  inner.forEach((m) => { m.visible = on; }); light();
  $('anXray').classList.toggle('on', on); $('anXray').setAttribute('aria-pressed', on);
}
function syncBtn() { $('anPlay').classList.toggle('on', play); $('anPlay').setAttribute('aria-pressed', play); $('anSpin').classList.toggle('on', spin); $('anSpin').setAttribute('aria-pressed', spin); }
function setQ(i, v) { q[i] = v; if (sliders[i]) { sliders[i].value = v; sliders[i]._show(); } }
$('anXray').addEventListener('click', () => setXray(!xray));
$('anSpin').addEventListener('click', () => { spin = !spin; syncBtn(); });
$('anPlay').addEventListener('click', () => { play = !play; t0 = performance.now(); if (play && sel < 0 && !CFG.playFn && !CFG.panel && !CFG.cmd) select(0); syncBtn(); });
$('anReset').addEventListener('click', () => { CFG.home.forEach((v, i) => setQ(i, v)); if (pose.reset) pose.reset(); pose(); play = false; syncBtn(); camera.position.set(...CFG.cam); orbit.target.set(...CFG.target); });
$('anWrist').addEventListener('click', () => { if (pose.special) { pose.special(); return; } const sp = Array.isArray(CFG.special[0]) ? CFG.special : [CFG.special]; sp.forEach(([i, v]) => setQ(i, v)); pose(); if (!CFG.panel && !CFG.cmd) select(sp[0][0]); play = false; syncBtn(); });

// numbered tags sit on their part; when several land close together on screen they are pushed apart and joined to their part by a thin line
const leaders = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
leaders.setAttribute('style', 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none');
box.insertBefore(leaders, box.firstChild);
const TAG_GAP = 30, TAG_R = 11;
function layoutTags(w, h) {
  const at = [], pos = [];
  anchors.forEach((a, i) => {
    if (!tags[i]) return;
    a.getWorldPosition(v); v.project(camera);
    const hidden = v.z > 1 || (rings[i] && rings[i].userData.xray && !xray && sel !== i);
    tags[i].style.display = hidden ? 'none' : '';
    if (hidden) return;
    at[i] = { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
  });
  const ids = at.map((p, i) => (p ? i : -1)).filter((i) => i >= 0);
  if (!ids.length) { leaders.innerHTML = ''; drawCallouts(ids, pos); return; }
  // each small tag is moved out of the model, away from the middle of the tags, and an arrow points back at its part
  const cx = ids.reduce((t, i) => t + at[i].x, 0) / ids.length, cy = ids.reduce((t, i) => t + at[i].y, 0) / ids.length;
  const reach = WIDE.matches ? 0 : Math.max(38, Math.min(64, w * 0.11));   // wide: the tag sits on its part and the card's leader points at it
  ids.forEach((i, k) => {
    let dx = at[i].x - cx, dy = at[i].y - cy, d = Math.hypot(dx, dy);
    if (d < 4) { const ang = -Math.PI / 2 + k * 2.4; dx = Math.cos(ang); dy = Math.sin(ang); d = 1; }
    pos[i] = { x: at[i].x + dx / d * reach, y: at[i].y + dy / d * reach };
  });
  for (let it = 0; it < 30; it++) {
    ids.forEach((i) => ids.forEach((j) => {
      if (j <= i) return;
      let dx = pos[j].x - pos[i].x, dy = pos[j].y - pos[i].y, d = Math.hypot(dx, dy);
      if (d >= TAG_GAP) return;
      if (d < 0.01) { const ang = i * 2.4 + j; dx = Math.cos(ang); dy = Math.sin(ang); d = 1; }
      const push = (TAG_GAP - d) / 2 / d;
      pos[i].x -= dx * push; pos[i].y -= dy * push; pos[j].x += dx * push; pos[j].y += dy * push;
    }));
    ids.forEach((i) => { pos[i].x = Math.min(w - 16, Math.max(16, pos[i].x)); pos[i].y = Math.min(h - 16, Math.max(16, pos[i].y)); });
  }
  let svg = '';
  ids.forEach((i) => {
    tags[i].style.left = pos[i].x + 'px'; tags[i].style.top = pos[i].y + 'px';
    if (lens.on && lens.x >= 0) { const S = lensSize() / 2 + 12; tags[i].style.visibility = Math.abs(pos[i].x - lens.x) < S && Math.abs(pos[i].y - lens.y) < S ? 'hidden' : ''; } else tags[i].style.visibility = '';
    const dx = at[i].x - pos[i].x, dy = at[i].y - pos[i].y, d = Math.hypot(dx, dy);
    if (d < TAG_R + 6) return;
    const ux = dx / d, uy = dy / d, x1 = pos[i].x + ux * TAG_R, y1 = pos[i].y + uy * TAG_R, x2 = at[i].x, y2 = at[i].y, hx = x2 - ux * 9, hy = y2 - uy * 9, c = COL[i], sw = sel === i ? 2.6 : 1.6;
    svg += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + hx + '" y2="' + hy + '" stroke="' + c + '" stroke-width="' + sw + '"/><polygon points="' + x2 + ',' + y2 + ' ' + (hx - uy * 4.5) + ',' + (hy + ux * 4.5) + ' ' + (hx + uy * 4.5) + ',' + (hy - ux * 4.5) + '" fill="' + c + '" stroke="#fff" stroke-width="0.8"/>';
  });
  leaders.innerHTML = svg;
  drawCallouts(ids, pos);
}
// Dashed leaders from each card to its tag: leave the card from the side that faces the model, step out, then run straight to the tag.
const callouts = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); callouts.setAttribute('class', 'ancall'); callouts.setAttribute('aria-hidden', 'true'); anat.appendChild(callouts);
function drawCallouts(ids, pos) {
  if (!WIDE.matches || !ids.length) { if (callouts.firstChild) callouts.innerHTML = ''; return; }
  const A = anat.getBoundingClientRect(), V = box.getBoundingClientRect(), ox = V.left - A.left, oy = V.top - A.top, lit = hover >= 0 ? hover : sel;
  let d = '';
  ids.forEach((i) => {
    const r = cards[i].getBoundingClientRect(), left = cards[i].dataset.side === 'left';
    const ax = (left ? r.right : r.left) - A.left, ay = r.top - A.top + Math.min(r.height / 2, 24), ex = ax + (left ? 18 : -18);
    d += '<path d="M' + ax.toFixed(1) + ' ' + ay.toFixed(1) + 'L' + ex.toFixed(1) + ' ' + ay.toFixed(1) + 'L' + (ox + pos[i].x).toFixed(1) + ' ' + (oy + pos[i].y).toFixed(1) + '" stroke="' + COL[i] + '"' + (i === lit ? ' class="lit"' : '') + '/>';
  });
  callouts.innerHTML = d;
}

function resize() { const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe(box);
const v = new THREE.Vector3();
let onScreen = true;                                          // nothing is drawn while the viewer is off the screen or in a closed tab
if ('IntersectionObserver' in window) new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; }).observe(box);
function loop(now) {
  requestAnimationFrame(loop);
  if (!onScreen || document.hidden) { last = now; return; }
  const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
  if (play) {
    if (CFG.playFn) CFG.playFn(now).forEach((val, i) => setQ(i, val));
    else if (sel >= 0 && sel < NQ) setQ(sel, CFG.playBase[sel] + CFG.playAmp[sel] * Math.sin((now - t0) / 700));
  }
  if (pose.tick) pose.tick(dt); else if (play) pose();
  if (pose.readout) readout.textContent = pose.readout();
  if (MOVING) {                                                  // robots that drive or walk: the floor follows them in 1 m steps, so they never leave the grid
    const gx = Math.round(orbit.target.x), gz = Math.round(orbit.target.z);
    [floor, pad, grid].forEach((o) => { o.position.x = gx; o.position.z = gz; });
  }
  if (thumbFit) {                                               // a closer view for the small robots
    thumbFit = false; const z = { mobile: 0.5, drives: 0.5, wheels: 0.8, quadrotor: 0.8, auv: 0.85, tracked: 0.75 }[KIND] || 1; camera.position.sub(orbit.target).multiplyScalar(z).add(orbit.target);
  }
  flyStep(now);
  orbit.autoRotate = spin; orbit.autoRotateSpeed = 1.2; orbit.update();
  sun.target.position.copy(orbit.target); sun.position.set(orbit.target.x + VIEW_R * 1.2, orbit.target.y + VIEW_R * 2.4, orbit.target.z + VIEW_R * 0.9);
  renderer.render(scene, camera);
  const w = box.clientWidth, h = box.clientHeight;
  drawLens(w, h);
  if (!arranged) arrange();
  layoutTags(w, h);
  drawFrame(w, h);
}
// Once, from the starting view: each card goes to the side its part is on, and the cards of a side are stacked in the
// order of their parts from top to bottom, so that the leaders do not cross.
let arranged = false;
function arrange() {
  arranged = true;
  if (CFG.panel || anchors.length < cards.length) return;
  const pt = cards.map((c, i) => { anchors[i].getWorldPosition(v); v.project(camera); return { i, x: v.x, y: -v.y }; });
  const byX = pt.slice().sort((a, b) => a.x - b.x), sides = [byX.slice(0, HALF), byX.slice(HALF)];
  sides.forEach((side, k) => side.sort((a, b) => a.y - b.y).forEach((o, row) => { cards[o.i].dataset.side = k ? 'right' : 'left'; cards[o.i].style.gridRow = row + 1; }));
}
pose(); select(CFG.panel ? 0 : -1); requestAnimationFrame(loop);
window.RA_ANATOMY = { q, select, setXray, pose, setLoupe };
