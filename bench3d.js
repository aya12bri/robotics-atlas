// bench3d.js — the 3D wiring bench of components.html: every part of the bench as a modelled object (boards with their chips,
// capacitors, connectors and headers; motors, servos, batteries, sensors with their own cables; DIN-rail modules, buttons,
// pneumatics), lying on a cutting mat on a table, wired with real jumper wires (Dupont plugs on the pins, ferrules in the
// screw terminals, soldered wires on the pads) that pass over the parts. Studio light with soft shadows, and camera presets.
// Same use as the 2D bench: drag from a pin to a pin to wire, tap a wire to remove it, drag a part to move it,
// drag the table to turn around, right-drag or two fingers to pan, wheel or pinch to zoom.
//   window.RA_B3.mount(element, api)  api: { connect(a, b), remove(i), move(iid, x, y), pending(key|null), surface, labels }
//   window.RA_B3.update(state)        state: { parts, wires, bad: Set, wired: Set, pending, D, colorOf(pin), wireColor(a, b), movable, frameKey }
//   window.RA_B3.highlight(keys), setSurface(name), setView(name), screenOf(key)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const S = 0.01;                                   // 1 px of the 2D bench = 0.01 scene unit
const AR = window.RA_ART;
const FR = () => !!(window.RA && window.RA.lang === 'fr');
const MARGIN = 40;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = (x, z, y) => V(x * S, z * S, y * S);    // a point given in bench px: x across, y towards the viewer, z height

// ------------------------------------------------------------------ materials
const mats = new Map();
const mk = (key, f) => { if (!mats.has(key)) mats.set(key, f()); return mats.get(key); };
const M = {
  plastic: (c, r = 0.5) => mk('p' + c + r, () => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.02, envMapIntensity: 0.45 })),
  gloss: (c) => mk('g' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.6 })),
  metal: (c = '#c7ccd2', r = 0.28) => mk('m' + c + r, () => new THREE.MeshStandardMaterial({ color: shade(c, 0.86), roughness: Math.max(r, 0.32), metalness: 0.85, envMapIntensity: 0.75 })),
  gold: () => mk('gold', () => new THREE.MeshStandardMaterial({ color: '#e2b84f', roughness: 0.25, metalness: 1, envMapIntensity: 1.2 })),
  copper: () => mk('cu', () => new THREE.MeshStandardMaterial({ color: '#d0874f', roughness: 0.3, metalness: 1, envMapIntensity: 1.1 })),
  rubber: (c) => mk('r' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0, envMapIntensity: 0.25 })),
  glass: (c, o = 0.55) => mk('gl' + c + o, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.08, metalness: 0, transmission: 0.6, thickness: 0.2, transparent: true, opacity: o, clearcoat: 1, envMapIntensity: 1 })),
  pcb: (c) => mk('pcb' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.3, envMapIntensity: 0.5 })),
  glow: (c) => mk('e' + c, () => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, roughness: 0.4 }))
};
const shade = (hex, f) => { const c = new THREE.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); };

// ------------------------------------------------------------------ geometry helpers (everything given in bench px)
const geoCache = new Map();
const rbox = (w, d, h, r) => { const k = [w, d, h, r].map((v) => Math.round(v * 10)).join(','); if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w * S, h * S, d * S, 3, Math.max(0.0001, Math.min(r, w / 2.1, d / 2.1, h / 2.1)) * S)); return geoCache.get(k); };
function box(g, x, y, w, d, h, z0, m, r = 1.5) { const o = new THREE.Mesh(rbox(w, d, h, r), m); o.position.copy(W(x + w / 2, z0 + h / 2, y + d / 2)); o.castShadow = o.receiveShadow = true; g.add(o); return o; }
function cyl(g, cx, cy, r, h, z0, m, seg = 36, rTop) { const o = new THREE.Mesh(new THREE.CylinderGeometry((rTop === undefined ? r : rTop) * S, r * S, h * S, seg), m); o.position.copy(W(cx, z0 + h / 2, cy)); o.castShadow = o.receiveShadow = true; g.add(o); return o; }
// a cylinder lying along x (axis 'x') or along y (axis 'y'), centred on (cx, cy) at height cz
function lcyl(g, axis, cx, cy, cz, r, len, m, seg = 32) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r * S, r * S, len * S, seg), m); o.rotation[axis === 'x' ? 'z' : 'x'] = Math.PI / 2; o.position.copy(W(cx, cz, cy)); o.castShadow = o.receiveShadow = true; g.add(o); return o; }
function sphere(g, cx, cy, cz, r, m, sy = 1) { const o = new THREE.Mesh(new THREE.SphereGeometry(r * S, 32, 20), m); o.scale.y = sy; o.position.copy(W(cx, cz, cy)); o.castShadow = true; g.add(o); return o; }
function tube(g, pts, r, m, seg) { if (pts.length < 2) return null; const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); const o = new THREE.Mesh(new THREE.TubeGeometry(c, seg || Math.max(16, pts.length * 10), r * S, 10, false), m); o.castShadow = true; g.add(o); return o; }

// ------------------------------------------------------------------ the drawings of the parts become textures
const texCache = new Map();
function svgTexture(key, w, h, markup, onReady) {
  if (texCache.has(key)) return texCache.get(key);
  const vx = -MARGIN, vy = -MARGIN, vw = w + 2 * MARGIN, vh = h + 2 * MARGIN + 30, k = Math.min(3.2, 2048 / Math.max(vw, vh));
  const canvas = document.createElement('canvas'); canvas.width = Math.round(vw * k); canvas.height = Math.round(vh * k);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="${vx} ${vy} ${vw} ${vh}"><style>text{font-family:'IBM Plex Mono',ui-monospace,Menlo,Consolas,monospace}</style>${markup}</svg>`;
  const img = new Image();
  img.onload = () => { canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height); tex.needsUpdate = true; onReady(); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const t = { tex, vx, vy, vw, vh }; texCache.set(key, t); return t;
}
const partName = (P) => String(Array.isArray(P.n) ? P.n[FR() ? 1 : 0] : P.n).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// a flat rectangle of a texture at height z, showing exactly the same rectangle of the drawing
function decal(g, T, x, y, w, d, z, m) {
  const geo = new THREE.PlaneGeometry(w * S, d * S); geo.rotateX(-Math.PI / 2);
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const px = pos.getX(i) / S + x + w / 2, py = pos.getZ(i) / S + y + d / 2; uv.setXY(i, (px - T.vx) / T.vw, 1 - (py - T.vy) / T.vh); }
  const o = new THREE.Mesh(geo, m); o.position.copy(W(x + w / 2, z, y + d / 2)); o.receiveShadow = true; g.add(o); return o;
}
const topMat = (T) => mk('top' + T.tex.uuid, () => new THREE.MeshStandardMaterial({ map: T.tex, roughness: 0.55, metalness: 0.0, transparent: true, alphaTest: 0.05, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 0.4 }));
const floorMat = (T) => mk('flo' + T.tex.uuid, () => new THREE.MeshBasicMaterial({ map: T.tex, transparent: true, alphaTest: 0.05, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
// a soft contact shadow under a part
let blobTex = null;
function blob(g, x, y, w, d) {
  if (!blobTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d');
    const gr = k.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    k.fillStyle = gr; k.fillRect(0, 0, 128, 128); blobTex = new THREE.CanvasTexture(c);
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry((w + 50) * S, (d + 50) * S), mk('blob', () => new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.55 })));
  o.rotation.x = -Math.PI / 2; o.position.copy(W(x + w / 2, 0.6, y + d / 2)); o.renderOrder = 1; g.add(o);
}

// ------------------------------------------------------------------ the parts, modelled
// Each model: build(ctx) adds its meshes and returns { foot: [[x, y, w, d, top], ...] (the space it takes; the first is its base,
// where its pins stand), exits: { pin: [x, y, z] } (where its own cables leave the body) }.
// ctx: { g, T (texture of its drawing), top (material), P, geo, h0 }
// ---------------- the elements of a printed circuit board
const F = {
  ic(c, x, y, w, d, h, legs) {
    box(c.g, x, y, w, d, h, c.h0, M.plastic('#17181b', 0.38), 0.8); decal(c.g, c.T, x + 0.5, y + 0.5, w - 1, d - 1, c.h0 + h + 0.15, c.top);
    const leg = M.metal('#d4d8dc', 0.3);
    if (legs === 'dip') { const vert = d > w, n = Math.floor((vert ? d : w) / 10); for (let i = 0; i < n; i++) { const t = 6 + i * 10; if (vert) { box(c.g, x - 4, y + t - 1.5, 5, 3, 3, c.h0 + 1, leg, 0.4); box(c.g, x + w - 1, y + t - 1.5, 5, 3, 3, c.h0 + 1, leg, 0.4); } else { box(c.g, x + t - 1.5, y - 4, 3, 5, 3, c.h0 + 1, leg, 0.4); box(c.g, x + t - 1.5, y + d - 1, 3, 5, 3, c.h0 + 1, leg, 0.4); } } }
    if (legs === 'qfp') { for (let i = 0; i < Math.floor(w / 6) - 1; i++) { box(c.g, x + 5 + i * 6, y - 3, 2.2, 4, 1.4, c.h0 + 0.4, leg, 0.3); box(c.g, x + 5 + i * 6, y + d - 1, 2.2, 4, 1.4, c.h0 + 0.4, leg, 0.3); } for (let i = 0; i < Math.floor(d / 6) - 1; i++) { box(c.g, x - 3, y + 5 + i * 6, 4, 2.2, 1.4, c.h0 + 0.4, leg, 0.3); box(c.g, x + w - 1, y + 5 + i * 6, 4, 2.2, 1.4, c.h0 + 0.4, leg, 0.3); } }
    return [x, y, w, d, c.h0 + h];
  },
  ecap(c, cx, cy, r, h, col) {                                     // electrolytic capacitor: coloured sleeve, stripe, silver top with its vent cross
    cyl(c.g, cx, cy, r, h - 2, c.h0, M.gloss(col || '#1f3e8a'), 40);
    cyl(c.g, cx, cy, r * 0.97, 2.4, c.h0 + h - 2.4, M.metal('#cfd4d9', 0.35), 40);
    box(c.g, cx - r * 0.55, cy - 0.7, r * 1.1, 1.4, 0.6, c.h0 + h, M.plastic('#8a9097'), 0.2); box(c.g, cx - 0.7, cy - r * 0.55, 1.4, r * 1.1, 0.6, c.h0 + h, M.plastic('#8a9097'), 0.2);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(r * S * 1.005, r * S * 1.005, (h - 4) * S, 12, 1, true, Math.PI * 0.85, Math.PI * 0.3), M.plastic('#cfd4d9', 0.5)); st.position.copy(W(cx, c.h0 + h / 2 - 1, cy)); c.g.add(st);
    return [cx - r, cy - r, 2 * r, 2 * r, c.h0 + h];
  },
  usb(c, x, y, w, d, h) { box(c.g, x, y, w, d, h, c.h0, M.metal('#bcc2c8', 0.3), 1.5); box(c.g, x + 4, y - 0.5, w - 8, 3, h - 8, c.h0 + 4, M.plastic('#2b2e33'), 0.5); return [x, y, w, d, c.h0 + h]; },
  jack(c, x, y, w, d, h) { box(c.g, x, y, w, d, h, c.h0, M.plastic('#141416', 0.45), 2); lcyl(c.g, 'y', x + w / 2, y - 1, c.h0 + h / 2, 7, 4, M.plastic('#2b2c30')); lcyl(c.g, 'y', x + w / 2, y - 2, c.h0 + h / 2, 2.4, 3, M.metal()); return [x, y, w, d, c.h0 + h]; },
  fins(c, x, y, w, d, h) {                                         // a black anodised heatsink with its fins
    const m = M.metal('#25272c', 0.45); box(c.g, x, y, w, d, 6, c.h0, m, 1);
    const n = Math.floor(w / 7); for (let i = 0; i < n; i++) box(c.g, x + 2 + i * (w - 4) / n, y, 3.2, d, h, c.h0, m, 0.8);
    return [x, y, w, d, c.h0 + h];
  },
  relay(c, x, y, w, d, h, col) { box(c.g, x, y, w, d, h, c.h0, M.gloss(col || '#2b6fe0'), 3); decal(c.g, c.T, x + 1, y + 1, w - 2, d - 2, c.h0 + h + 0.2, c.top); return [x, y, w, d, c.h0 + h]; },
  xtal(c, x, y, w, d) { box(c.g, x, y, w, d, 7, c.h0, M.metal('#d3d8dd', 0.25), 3.4); return [x, y, w, d, c.h0 + 7]; },
  trans(c, cx, cy, r, h) {                                         // ultrasonic transducer: silver can, black mesh on top
    cyl(c.g, cx, cy, r, h, c.h0, M.metal('#c9ced3', 0.3), 48); cyl(c.g, cx, cy, r * 0.86, 0.8, c.h0 + h, M.rubber('#1d1e22'), 48);
    for (let i = -3; i <= 3; i++) box(c.g, cx - r * 0.8, cy + i * r * 0.22 - 0.6, r * 1.6, 1.2, 0.6, c.h0 + h + 0.8, M.metal('#555a60', 0.5), 0.2);
    return [cx - r, cy - r, 2 * r, 2 * r, c.h0 + h];
  },
  pot(c, x, y, s, col) { box(c.g, x, y, s, s, 10, c.h0, M.plastic(col || '#2a6fd6'), 1.5); cyl(c.g, x + s / 2, y + s / 2, s * 0.32, 3, c.h0 + 10, M.metal('#e7c45c', 0.3)); box(c.g, x + s / 2 - 0.8, y + s * 0.25, 1.6, s * 0.5, 0.8, c.h0 + 13, M.plastic('#6b5313'), 0.2); return [x, y, s, s, c.h0 + 13]; },
  tact(c, x, y, s) { box(c.g, x, y, s, s, 4, c.h0, M.metal('#cfd4d9', 0.35), 1); cyl(c.g, x + s / 2, y + s / 2, s * 0.3, 4, c.h0 + 4, M.plastic('#1d1e22', 0.4)); return [x, y, s, s, c.h0 + 8]; },
  ind(c, x, y, w, d, h) { box(c.g, x, y, w, d, h, c.h0, M.plastic('#2a2b30', 0.55), 3); decal(c.g, c.T, x + 1, y + 1, w - 2, d - 2, c.h0 + h + 0.2, c.top); return [x, y, w, d, c.h0 + h]; },
  can(c, x, y, w, d, h) { box(c.g, x, y, w, d, h, c.h0, M.metal('#cfd4d9', 0.32), 1.2); decal(c.g, c.T, x + 1, y + 1, w - 2, d - 2, c.h0 + h + 0.15, c.top); return [x, y, w, d, c.h0 + h]; },
  smd(c, x, y, w, d, h, col) { box(c.g, x, y, w, d, h, c.h0, M.plastic(col), 0.6); decal(c.g, c.T, x + 0.5, y + 0.5, w - 1, d - 1, c.h0 + h + 0.15, c.top); return [x, y, w, d, c.h0 + h]; }
};
// a board: the circuit (glossy solder mask), its drawing on top, then its components
function board(col, feats, o = {}) {
  return (c) => {
    const { w, h } = c.geo, t = o.t || 9; c.h0 = t;
    box(c.g, 0, 0, w, h, t, 0, M.pcb(shade(col, 0.82)), Math.min(6, o.r || 5));
    decal(c.g, c.T, 0.4, 0.4, w - 0.8, h - 0.8, t + 0.12, c.top);
    const foot = [[0, 0, w, h, t]];
    feats.forEach(([k, ...a]) => { const f = F[k](c, ...a); if (f) foot.push(f); });
    return { foot, base: t, female: !!o.female };
  };
}
// a DIN-rail module: the rail, a housing lower at the terminal rows and higher in the middle (its front)
function din(o = {}) {
  return (c) => {
    const { w, h } = c.geo, lo = 46, hi = o.hi || 72, m = o.metal ? M.metal(o.col, 0.45) : M.plastic(o.col || '#c3c8cd', 0.48);
    box(c.g, -14, h / 2 - 17, w + 28, 34, 7, 0, M.metal('#b6bcc2', 0.35), 1);
    box(c.g, 0, 0, w, h, lo, 0, m, 5); decal(c.g, c.T, 0.5, 0.5, w - 1, h - 1, lo + 0.15, c.top);
    const pins = Object.values(c.geo.pins), tb = pins.some((p) => p.d === 't' || p.d === 'b'), lr = pins.some((p) => p.d === 'l' || p.d === 'r');
    const ix = lr ? 30 : 8, iy = tb ? (o.band || 32) : 8, hw = w - 2 * ix, hd = h - 2 * iy;
    if (hw > 20 && hd > 20) { box(c.g, ix, iy, hw, hd, hi, 0, m, 6); decal(c.g, c.T, ix + 0.5, iy + 0.5, hw - 1, hd - 1, hi + 0.15, c.top); }
    (o.extra || []).forEach((f) => f(c));
    return { foot: [[0, 0, w, h, lo], [ix, iy, hw, hd, hi]], base: lo };
  };
}
function servo(c, col, [x, y, w, d], h, translucent) {
  const body = translucent ? M.glass(col, 0.92) : M.plastic(col, 0.42);
  box(c.g, x, y, w, d, h, 0, body, 4); decal(c.g, c.T, x + 1, y + 1, w - 2, d - 2, h + 0.2, c.top);
  box(c.g, x - 12, y + d / 2 - 7, w + 24, 14, 5, h * 0.62, body, 2);
  [x - 6, x + w + 6].forEach((hx) => cyl(c.g, hx, y + d / 2, 3, 6, h * 0.62 - 0.5, M.plastic('#111'), 12));
  const cx = x + w * 0.67, cy = y + d / 2;
  cyl(c.g, cx, cy, 17, 8, h, body, 32); cyl(c.g, cx, cy, 5, 8, h + 8, M.plastic('#f2f2f2', 0.4), 16);
  box(c.g, cx - 8, y + 6, 16, d - 12, 4, h + 12, M.plastic('#f6f6f6', 0.4), 6); cyl(c.g, cx, cy, 10, 5, h + 12, M.plastic('#f6f6f6', 0.4), 24);
  return { foot: [[x - 12, y, w + 24, d, h + 16]], exits: { GND: [x + 2, y + d / 2 - 6, 10], 'V+': [x + 2, y + d / 2, 10], SIG: [x + 2, y + d / 2 + 6, 10] } };
}
function lipo(c, [x, y, w, d], h, col, [xx, xy]) {
  box(c.g, x, y, w, d, h, 0, M.gloss(col), 10); decal(c.g, c.T, x + 2, y + 2, w - 4, d - 4, h + 0.25, c.top);
  box(c.g, xx, xy, 22, 42, 16, 0, M.plastic('#f2c01a', 0.4), 3);
  tube(c.g, [W(x + w, 16, xy + 12), W(x + w + 18, 14, xy + 12), W(xx, 8, xy + 10)], 4.6, M.gloss('#d7262b'));
  tube(c.g, [W(x + w, 16, xy + 28), W(x + w + 18, 14, xy + 30), W(xx, 8, xy + 32)], 4.6, M.gloss('#202124'));
  tube(c.g, [W(x + w, 20, y + d - 10), W(x + w + 14, 8, y + d + 4), W(x + w + 26, 4, y + d + 10)], 2, M.plastic('#f2f2f2'));
  box(c.g, x + w + 22, y + d + 4, 16, 10, 7, 0, M.plastic('#f2f2f2', 0.4), 2);
  return { foot: [[x, y, w, d, h], [xx, xy, 22, 42, 16]] };
}
function prox(c, face) {                                           // an M12 proximity sensor: threaded barrel, two nuts, its cable
  const al = M.metal('#c3c9cf', 0.3);
  tube(c.g, [W(108, 14, 38), W(86, 10, 38), W(64, 6, 38)], 5, M.rubber('#3a3c42'));
  lcyl(c.g, 'x', 158, 38, 16, 16, 104, al, 32);
  for (let i = 0; i < 20; i++) lcyl(c.g, 'x', 110 + i * 5, 38, 16, 16.6, 1.2, M.metal('#9aa3ab', 0.4), 32);
  lcyl(c.g, 'x', 156, 38, 16, 22, 12, M.metal('#8f969d', 0.35), 6); lcyl(c.g, 'x', 172, 38, 16, 22, 12, M.metal('#8f969d', 0.35), 6);
  lcyl(c.g, 'x', 216, 38, 16, 15, 14, M.plastic(face, 0.45)); sphere(c.g, 110, 38, 26, 3.5, M.glow('#ffb020'));
  return { foot: [[104, 16, 122, 44, 32]], exits: { BN: [64, 34, 6], BU: [64, 38, 6], BK: [64, 42, 6] } };
}
function pushb(c, col) {
  box(c.g, 25, 56, 100, 46, 26, 0, M.plastic('#1d1e22', 0.5), 4); decal(c.g, c.T, 26, 57, 98, 44, 26.2, c.top);
  cyl(c.g, 75, 36, 32, 8, 0, M.metal('#cfd4d9', 0.22), 48); cyl(c.g, 75, 36, 26, 18, 6, M.gloss(col), 48); sphere(c.g, 75, 36, 24, 25, M.gloss(col), 0.12);
  return { foot: [[25, 56, 100, 46, 26], [43, 4, 64, 64, 28]] };
}
const MODELS = {
  uno: board('#0f7d87', [['usb', 20, -8, 38, 30, 26], ['jack', 132, -6, 34, 26, 22], ['ic', 88, 120, 26, 130, 9, 'dip'], ['ecap', 52, 70, 9, 22], ['ecap', 74, 70, 9, 22], ['xtal', 86, 92, 16, 7], ['tact', 148, 268, 13], ['smd', 72, 150, 14, 10, 3, '#222']], { female: true }),
  esp32: board('#1b1c20', [['can', 36, 46, 84, 70, 7], ['ic', 60, 196, 36, 22, 3, 'qfp'], ['usb', 67, 360, 22, 14, 7], ['tact', 28, 332, 13], ['tact', 115, 332, 13], ['smd', 58, 262, 40, 14, 3, '#1c1d21']]),
  rpi: board('#1e7a3e', [['usb', 44, 284, 46, 50, 32], ['usb', 100, 284, 46, 50, 32], ['usb', 156, 282, 54, 52, 28], ['can', 82, 120, 60, 60, 3], ['ic', 150, 126, 34, 44, 3], ['usb', 40, 14, 34, 18, 8], ['usb', 84, 16, 26, 14, 7], ['usb', 118, 16, 26, 14, 7]]),
  fc: board('#17181c', [['ic', 62, 60, 52, 52, 4, 'qfp'], ['ic', 66, 128, 18, 18, 2], ['usb', 77, 164, 22, 12, 7], ['smd', 74, 16, 28, 14, 8, '#d9d9d9']], { r: 9 }),
  l298n: board('#c62a31', [['fins', 62, 18, 96, 86, 52], ['ic', 78, 108, 64, 22, 12], ['ecap', 80, 162, 13, 28], ['ecap', 140, 162, 13, 28], ['ic', 98, 196, 24, 14, 6]]),
  tb6612: board('#b01f47', [['ic', 58, 110, 36, 46, 3, 'qfp'], ['ecap', 76, 210, 10, 16, '#222']]),
  pca9685: board('#1e5aa8', [['ic', 96, 66, 46, 46, 3, 'qfp'], ['ecap', 80, 140, 12, 24, '#1d1e22']]),
  a4988: board('#1f7a3e', [['fins', 46, 50, 58, 50, 22], ['pot', 64, 116, 18, '#d7dbe0']]),
  esc4: board('#17181c', [[70, 32], [100, 32], [70, 72], [100, 72], [70, 112], [100, 112], [70, 152], [100, 152]].map(([x, y]) => ['ic', x, y, 22, 22, 3]).concat([['ic', 48, 186, 36, 14, 3]]), { r: 9 }),
  relaymod: board('#1e5aa8', [['relay', 50, 20, 76, 64, 46], ['ic', 60, 92, 18, 12, 3]]),
  buck: board('#1e5aa8', [['ind', 70, 30, 44, 44, 22], ['ecap', 48, 82, 11, 26], ['ecap', 142, 82, 11, 26], ['ic', 124, 22, 30, 24, 7], ['pot', 120, 54, 18]]),
  ams1117: board('#1e5aa8', [['ic', 44, 26, 42, 30, 6], ['smd', 52, 18, 26, 10, 3, '#cfd3d6']]),
  hcsr04: board('#1e5aa8', [['trans', 52, 48, 30, 30], ['trans', 168, 48, 30, 30], ['xtal', 102, 22, 16, 7]]),
  mpu6050: board('#1e5aa8', [['ic', 48, 42, 30, 30, 3, 'qfp']]),
  vl53: board('#6a2c91', [['smd', 54, 34, 26, 16, 4, '#1c1d21']]),
  oled: board('#1a1b1f', [['smd', 10, 30, 130, 82, 4, '#0c1020']]),
  gps: board('#1e5aa8', [['smd', 44, 24, 72, 72, 10, '#c9b48a'], ['can', 52, 104, 34, 22, 3], ['smd', 99, 107, 18, 18, 4, '#cfd3d6']]),
  tcrt: board('#1e5aa8', [['smd', 100, 26, 18, 18, 12, '#1c1d21'], ['smd', 100, 48, 18, 18, 12, '#2a6fd6'], ['pot', 56, 30, 18], ['ic', 54, 58, 22, 12, 3]]),
  hc05: board('#1e5aa8', [['smd', 44, 10, 96, 80, 4, '#2f5fb3']]),
  nrf24: board('#14532d', [['ic', 56, 60, 34, 34, 3, 'qfp'], ['xtal', 60, 108, 16, 7]]),
  mcp2515: board('#1e5aa8', [['ic', 60, 40, 52, 24, 7, 'dip'], ['ic', 60, 96, 52, 22, 7, 'dip'], ['xtal', 72, 74, 16, 7]]),
  max485: board('#1e5aa8', [['ic', 64, 44, 40, 28, 7, 'dip']]),
  shifter: board('#b01f47', [['ic', 56, 30, 14, 12, 2], ['ic', 80, 30, 14, 12, 2]]),
  elrs(c) { c.h0 = 7; box(c.g, 0, 0, 70, 92, 7, 0, M.pcb('#17181c'), 4); decal(c.g, c.T, 0.4, 0.4, 69, 91, 7.12, c.top); F.ic(c, 20, 26, 30, 30, 3, 'qfp'); tube(c.g, [W(34, 9, 69), W(60, 9, 66), W(90, 8, 50), W(108, 6, 46)], 2.2, M.rubber('#1d1e22')); box(c.g, 108, 42, 40, 8, 7, 0, M.rubber('#2a2b30'), 3.5); return { foot: [[0, 0, 70, 92, 7]], base: 7 }; },
  // ---------------- motors
  tt(c) {
    box(c.g, 84, 12, 110, 70, 46, 0, M.plastic('#f2c01a', 0.45), 6); decal(c.g, c.T, 85, 13, 108, 68, 46.2, c.top);
    lcyl(c.g, 'x', 70, 47, 24, 22, 40, M.metal('#c3c9cf', 0.3)); lcyl(c.g, 'x', 48, 47, 24, 16, 6, M.plastic('#2b2c30')); lcyl(c.g, 'x', 44, 47, 24, 4, 6, M.metal());
    lcyl(c.g, 'y', 150, 47, 24, 7, 104, M.plastic('#f6f6f2', 0.4), 6);
    return { foot: [[84, 12, 110, 70, 46], [48, 25, 44, 44, 46]], exits: { 'M+': [50, 40, 30], 'M-': [50, 54, 18] } };
  },
  sg90: (c) => servo(c, '#2f6fd6', [80, 18, 104, 70], 40, true),
  mg996: (c) => servo(c, '#1c1d21', [84, 16, 116, 80], 48, false),
  nema17(c) {
    const al = M.metal('#a9b0b7', 0.4), blk = M.plastic('#1c1d21', 0.4);
    box(c.g, 84, 8, 132, 132, 16, 0, al, 8); box(c.g, 86, 10, 128, 128, 40, 16, blk, 6); box(c.g, 84, 8, 132, 132, 16, 56, al, 8);
    [[98, 22], [202, 22], [98, 126], [202, 126]].forEach(([x, y]) => cyl(c.g, x, y, 5, 1, 72, M.plastic('#111'), 16));
    cyl(c.g, 150, 74, 22, 4, 72, al, 48); cyl(c.g, 150, 74, 5, 44, 76, M.metal('#e2e6ea', 0.2), 24); box(c.g, 146, 69, 3, 10, 30, 90, M.metal('#e2e6ea', 0.2), 0.5);
    box(c.g, 72, 56, 14, 40, 18, 14, M.plastic('#f2f2f2', 0.5), 2);
    return { foot: [[84, 8, 132, 132, 72], [146, 70, 8, 8, 120]], exits: { 'A+': [74, 62, 22], 'A-': [74, 70, 22], 'B+': [74, 78, 22], 'B-': [74, 86, 22] } };
  },
  bldc(c) {
    cyl(c.g, 116, 56, 48, 8, 0, M.metal('#2a2b30', 0.35), 48);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; box(c.g, 116 + Math.cos(a) * 38 - 5, 56 + Math.sin(a) * 38 - 5, 10, 10, 10, 8, M.copper(), 1); }
    cyl(c.g, 116, 56, 46, 24, 14, M.metal('#2f3036', 0.35), 48); decal(c.g, c.T, 72, 12, 88, 88, 38.2, c.top);
    cyl(c.g, 116, 56, 7, 22, 38, M.metal('#d9dde1', 0.2), 20); cyl(c.g, 116, 56, 10, 6, 52, M.metal('#2a2b30', 0.35), 6);
    return { foot: [[66, 6, 100, 100, 60]], exits: { PHASES: [70, 56, 8] } };
  },
  // ---------------- power
  lipo2s: (c) => lipo(c, [6, 10, 150, 84], 34, '#1d4ea3', [196, 32]),
  lipo4s: (c) => lipo(c, [6, 10, 160, 92], 40, '#1d1e22', [206, 36]),
  aa4(c) {
    box(c.g, 6, 8, 160, 96, 14, 0, M.plastic('#1d1e22', 0.6), 4);
    for (let i = 0; i < 4; i++) { const x = 30 + i * 38; lcyl(c.g, 'y', x, 56, 28, 15, 70, M.gloss(i % 2 ? '#2e9e4f' : '#2b8a46'), 32); lcyl(c.g, 'y', x, 20, 28, 15, 6, M.metal()); lcyl(c.g, 'y', x, 16, 28, 5, 4, M.metal()); }
    return { foot: [[6, 8, 160, 96, 44]], exits: { '+': [166, 40, 8], '−': [166, 72, 8] } };
  },
  psu12(c) {
    box(c.g, 6, 12, 130, 88, 40, 0, M.plastic('#1d1e22', 0.55), 10); decal(c.g, c.T, 7, 13, 128, 86, 40.2, c.top);
    tube(c.g, [W(136, 14, 56), W(156, 10, 58), W(176, 8, 56)], 4, M.rubber('#1d1e22')); box(c.g, 176, 46, 16, 20, 14, 0, M.plastic('#1d1e22', 0.5), 3);
    return { foot: [[6, 12, 130, 88, 40]], exits: { '+12V': [192, 52, 7], '0V': [192, 60, 7] } };
  },
  usbbank(c) { box(c.g, 6, 12, 140, 80, 24, 0, M.gloss('#e9ecef'), 12); decal(c.g, c.T, 8, 14, 136, 76, 24.2, c.top); box(c.g, 146, 42, 14, 20, 10, 6, M.metal(), 1.5); return { foot: [[6, 12, 140, 80, 24]], exits: { '5V': [160, 48, 11], GND: [160, 56, 11] } }; },
  // ---------------- a sensor with a body of its own
  ld06(c) {
    cyl(c.g, 118, 70, 58, 22, 0, M.plastic('#1d1e22', 0.5), 48); cyl(c.g, 118, 70, 48, 4, 22, M.plastic('#2a2b30', 0.4), 48);
    cyl(c.g, 118, 70, 44, 18, 26, M.gloss('#121316'), 48); cyl(c.g, 118, 70, 45, 6, 32, M.glass('#3b1f1f', 0.8), 48); cyl(c.g, 118, 70, 40, 2, 44, M.plastic('#2a2b30', 0.4), 48);
    box(c.g, 52, 62, 12, 18, 10, 0, M.plastic('#f2f2f2', 0.5), 2);
    return { foot: [[60, 12, 116, 116, 46]], exits: { '5V': [54, 64, 6], GND: [54, 71, 6], TX: [54, 78, 6] } };
  },
  // ---------------- basic parts
  led(c) {
    cyl(c.g, 36, 36, 23, 4, 0, M.glass('#e5484d', 0.85), 40); cyl(c.g, 36, 36, 20, 24, 4, M.glass('#ff5a5f', 0.7), 40); sphere(c.g, 36, 36, 28, 20, M.glass('#ff5a5f', 0.7), 1);
    cyl(c.g, 36, 36, 5, 16, 6, M.metal('#cfd4d9'), 12);
    const leg = M.metal('#cfd4d9', 0.3);
    tube(c.g, [W(28, 3, 50), W(27, 2, 80), W(25, 2, 108)], 1.4, leg); tube(c.g, [W(46, 3, 50), W(47, 2, 76), W(47, 2, 94)], 1.4, leg);
    return { foot: [[13, 13, 46, 46, 48]] };
  },
  res(c) {
    const leg = M.metal('#cfd4d9', 0.3); lcyl(c.g, 'x', 75, 20, 10, 1.4, 150, leg, 10);
    lcyl(c.g, 'x', 75, 20, 10, 10, 56, M.plastic('#e3c99b', 0.5), 24); lcyl(c.g, 'x', 47, 20, 10, 11, 6, M.plastic('#e3c99b', 0.5), 24); lcyl(c.g, 'x', 103, 20, 10, 11, 6, M.plastic('#e3c99b', 0.5), 24);
    [[57, '#e5484d'], [67, '#e5484d'], [77, '#7a4a24'], [95, '#c9a64b']].forEach(([x, col]) => lcyl(c.g, 'x', x, 20, 10, 10.3, 4, M.plastic(col, 0.5), 24));
    return { foot: [[44, 9, 62, 22, 21]] };
  },
  btn(c) { box(c.g, 30, 5, 60, 60, 14, 0, M.plastic('#1d1e22', 0.5), 3); box(c.g, 34, 9, 52, 52, 2, 14, M.metal('#cfd4d9', 0.35), 2); cyl(c.g, 60, 35, 16, 10, 16, M.plastic('#2a2b30', 0.45), 32); const leg = M.metal('#cfd4d9'); lcyl(c.g, 'x', 15, 35, 4, 1.4, 30, leg, 8); lcyl(c.g, 'x', 105, 35, 4, 1.4, 30, leg, 8); return { foot: [[30, 5, 60, 60, 26]] }; },
  cap(c) {
    lcyl(c.g, 'y', 40, 48, 27, 26, 80, M.gloss('#1f3e8a'), 40); lcyl(c.g, 'y', 40, 7, 27, 25, 2, M.metal('#cfd4d9'), 40);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(26.3 * S, 26.3 * S, 78 * S, 16, 1, true, -0.5, 1), M.plastic('#cfd4d9', 0.5)); st.rotation.x = Math.PI / 2; st.position.copy(W(40, 27, 48)); c.g.add(st);
    const leg = M.metal('#cfd4d9'); tube(c.g, [W(30, 4, 88), W(30, 2, 104), W(30, 2, 118)], 1.4, leg); tube(c.g, [W(50, 4, 88), W(50, 2, 100), W(50, 2, 106)], 1.4, leg);
    return { foot: [[14, 6, 52, 84, 54]] };
  },
  fuse(c) { box(c.g, 48, 10, 64, 40, 14, 0, M.plastic('#1d1e22', 0.5), 4); box(c.g, 62, 6, 36, 30, 22, 8, M.glass('#ff3b3b', 0.85), 2); decal(c.g, c.T, 62, 6, 36, 30, 30.2, c.top); return { foot: [[48, 6, 64, 44, 30]], exits: { IN: [48, 30, 7], OUT: [112, 30, 7] } }; },
  // ---------------- industrial
  psu24: din({ hi: 70, col: '#596067' }),
  plc: din({ hi: 76, col: '#3b4046', band: 40, extra: [(c) => { box(c.g, 26, 60, 120, 56, 3, 76, M.plastic('#1f2a1f', 0.4), 2); decal(c.g, c.T, 27, 61, 118, 54, 79.2, c.top); }] }),
  logo: din({ hi: 70, col: '#dfe2e5', band: 44 }), s71200: din({ hi: 80, col: '#3b4046', band: 44 }), m221: din({ hi: 74, col: '#eceef0', band: 44 }), micro850: din({ hi: 74, col: '#34383d', band: 44 }),
  vfd: din({ hi: 120, col: '#2a2d31', band: 50 }), hmi: din({ hi: 34, col: '#1d1f23' }), ethsw: din({ hi: 62, col: '#4a5159' }), iolink: din({ hi: 36, col: '#2b2f33' }), safety: din({ hi: 62, col: '#f2c01a' }),
  cp2e: din({ hi: 76, col: '#3c4146', band: 44 }), olr: din({ hi: 56, col: '#5c636a' }), vmr: din({ hi: 60, col: '#e6e8ea' }),
  float(c) { box(c.g, 14, 18, 34, 54, 24, 0, M.plastic('#4b5258', 0.5), 3); tube(c.g, [W(48, 10, 45), W(76, 8, 45), W(104, 10, 45)], 3, M.rubber('#2a2b30')); sphere(c.g, 138, 45, 16, 20, M.plastic('#f2f4f6', 0.35), 0.8); decal(c.g, c.T, 15, 19, 32, 52, 24.2, c.top); return { foot: [[14, 18, 34, 54, 24], [104, 18, 70, 54, 30]] }; },
  pswitch(c) { box(c.g, 25, 70, 100, 56, 30, 0, M.metal('#b9c0c7', 0.4), 6); decal(c.g, c.T, 26, 71, 98, 54, 30.2, c.top); cyl(c.g, 75, 38, 32, 14, 0, M.metal('#cfd4d9', 0.3), 40); cyl(c.g, 75, 38, 27, 1, 14, M.plastic('#ffffff', 0.4), 40); return { foot: [[25, 70, 100, 56, 30], [43, 6, 64, 64, 50]] }; },
  lampr(c) {
    box(c.g, 22, 54, 86, 42, 24, 0, M.plastic('#1d1e22', 0.5), 4); decal(c.g, c.T, 23, 55, 84, 40, 24.2, c.top);
    cyl(c.g, 65, 34, 30, 6, 0, M.metal('#cfd4d9', 0.25), 48); cyl(c.g, 65, 34, 24, 14, 6, M.glass('#d7262b', 0.8), 48); sphere(c.g, 65, 34, 20, 24, M.glow('#ff4d4d'), 0.35);
    return { foot: [[22, 54, 86, 42, 24], [35, 4, 60, 60, 30]] };
  },
  irelay: din({ hi: 56, col: '#5c636a', extra: [(c) => { box(c.g, 28, 92, 84, 80, 34, 56, M.glass('#c9d6e4', 0.45), 4); box(c.g, 38, 102, 64, 56, 26, 58, M.plastic('#2a2b30', 0.5), 3); decal(c.g, c.T, 39, 103, 62, 54, 84.2, c.top); }] }),
  contactor: din({ hi: 84, col: '#5c636a' }),
  indpnp: (c) => prox(c, '#2f6fd6'), indnpn: (c) => prox(c, '#3a3c42'),
  photo(c) {
    tube(c.g, [W(100, 10, 50), W(80, 8, 50), W(60, 6, 50)], 4.5, M.rubber('#2a2b30'));
    box(c.g, 98, 14, 90, 72, 40, 0, M.plastic('#f2c01a', 0.45), 6); decal(c.g, c.T, 99, 15, 78, 70, 40.2, c.top);
    box(c.g, 178, 24, 20, 52, 36, 2, M.plastic('#1d1e22', 0.4), 3); lcyl(c.g, 'x', 199, 38, 20, 7, 3, M.glass('#ff4d4d', 0.85)); lcyl(c.g, 'x', 199, 62, 20, 7, 3, M.glass('#3a3c42', 0.9));
    return { foot: [[98, 14, 100, 72, 40]], exits: { BN: [60, 46, 6], BU: [60, 50, 6], BK: [60, 54, 6] } };
  },
  limit(c) {
    box(c.g, 30, 40, 120, 66, 40, 0, M.metal('#a9b0b7', 0.4), 6); decal(c.g, c.T, 31, 41, 118, 64, 40.2, c.top);
    box(c.g, 72, 24, 36, 22, 34, 6, M.metal('#8f969d', 0.4), 3);
    const arm = box(c.g, 86, 4, 52, 8, 6, 34, M.metal('#6b737b', 0.4), 2); arm.rotation.y = 0.5; arm.position.copy(W(112, 37, 18));
    lcyl(c.g, 'y', 136, 6, 37, 9, 8, M.rubber('#2a2b30'));
    return { foot: [[30, 40, 120, 66, 40], [72, 2, 76, 44, 46]] };
  },
  pbstart: (c) => pushb(c, '#2e9e4f'), pbstop: (c) => pushb(c, '#d7262b'),
  estop(c) {
    box(c.g, 30, 84, 100, 44, 26, 0, M.plastic('#1d1e22', 0.5), 4); decal(c.g, c.T, 31, 85, 98, 42, 26.2, c.top);
    cyl(c.g, 80, 50, 46, 8, 0, M.plastic('#f2c01a', 0.45), 48); cyl(c.g, 80, 50, 22, 18, 8, M.plastic('#2a2b30', 0.5), 32);
    cyl(c.g, 80, 50, 34, 10, 22, M.gloss('#c4161c'), 48); sphere(c.g, 80, 50, 31, 34, M.gloss('#d7262b'), 0.42);
    return { foot: [[30, 84, 100, 44, 26], [34, 4, 92, 92, 46]] };
  },
  lamp(c) {
    box(c.g, 22, 54, 86, 42, 24, 0, M.plastic('#1d1e22', 0.5), 4); decal(c.g, c.T, 23, 55, 84, 40, 24.2, c.top);
    cyl(c.g, 65, 34, 30, 6, 0, M.metal('#cfd4d9', 0.25), 48); cyl(c.g, 65, 34, 24, 14, 6, M.glass('#2e9e4f', 0.8), 48); sphere(c.g, 65, 34, 20, 24, M.glow('#38c96a'), 0.35);
    return { foot: [[22, 54, 86, 42, 24], [35, 4, 60, 60, 30]] };
  },
  motor3(c) {
    const body = M.metal('#4b6b88', 0.5), dark = M.metal('#3c5a74', 0.5);
    lcyl(c.g, 'x', 121, 96, 52, 48, 170, body, 40);
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = 49; const fin = box(c.g, 36, 96, 170, 4, 9, 0, dark, 1); fin.position.copy(W(121, 52 + Math.sin(a) * rr, 96 + Math.cos(a) * rr)); fin.rotation.x = -a; }
    lcyl(c.g, 'x', 30, 96, 52, 44, 22, dark, 40); lcyl(c.g, 'x', 212, 96, 52, 40, 14, dark, 40); lcyl(c.g, 'x', 240, 96, 52, 8, 44, M.metal('#d9dde1', 0.2), 20);
    box(c.g, 50, 60, 30, 72, 10, 0, dark, 2); box(c.g, 162, 60, 30, 72, 10, 0, dark, 2);
    box(c.g, 66, 6, 114, 56, 104, 0, M.metal('#5b7b98', 0.45), 5); decal(c.g, c.T, 67, 7, 112, 54, 104.2, c.top);
    return { foot: [[66, 6, 114, 56, 104], [30, 44, 236, 104, 104]], base: 104 };
  },
  air(c) {
    const al = M.metal('#8d959d', 0.4);
    box(c.g, 40, 34, 80, 52, 50, 0, al, 5); decal(c.g, c.T, 41, 35, 78, 50, 50.2, c.top);
    box(c.g, 10, 46, 30, 28, 40, 4, al, 3); box(c.g, 120, 50, 24, 20, 36, 6, al, 3);
    cyl(c.g, 80, 119, 24, 44, 0, M.glass('#cfe6f5', 0.5), 40); cyl(c.g, 80, 119, 21, 14, 0, M.glass('#8fbfe3', 0.6), 40); cyl(c.g, 80, 26, 22, 8, 50, M.metal('#e6e8ea', 0.3), 40); decal(c.g, c.T, 58, 4, 44, 44, 58.3, c.top);
    return { foot: [[10, 4, 134, 140, 58]], base: 0 };
  },
  valve(c) {
    box(c.g, 100, 40, 120, 90, 44, 0, M.metal('#7d868f', 0.4), 4); decal(c.g, c.T, 101, 41, 118, 88, 44.2, c.top);
    box(c.g, 30, 30, 72, 76, 66, 0, M.plastic('#1d1e22', 0.5), 6); box(c.g, 40, 40, 52, 56, 18, 66, M.plastic('#5b6472', 0.45), 4); decal(c.g, c.T, 31, 31, 70, 74, 84.3, c.top);
    cyl(c.g, 84, 92, 5, 6, 66, M.plastic('#f2c01a'));
    return { foot: [[100, 40, 120, 90, 44], [30, 30, 72, 76, 84]], base: 0 };
  },
  cyl(c) {
    const al = M.metal('#c3c9cf', 0.3);
    lcyl(c.g, 'x', 118, 54, 28, 24, 168, M.metal('#d4d9de', 0.25), 40);
    box(c.g, 20, 30, 18, 48, 54, 0, M.metal('#8f969d', 0.35), 3); box(c.g, 198, 30, 18, 48, 54, 0, M.metal('#8f969d', 0.35), 3);
    [[34, 4], [34, 52], [74, 4], [74, 52]].forEach(([y, z]) => lcyl(c.g, 'x', 118, y, z, 2, 180, al, 10));
    lcyl(c.g, 'x', 258, 54, 28, 6, 84, M.metal('#e8ecef', 0.15), 24); box(c.g, 300, 42, 18, 24, 24, 16, M.metal('#8f969d', 0.35), 2);
    return { foot: [[20, 30, 298, 48, 56]], base: 0 };
  }
};

// ------------------------------------------------------------------ the table, the mat and the light
const SURF = {
  studio: { bg: ['#eef1f4', '#c9cfd6'], floor: (k) => { k.fillStyle = '#b7bec6'; k.fillRect(0, 0, 512, 512); for (let i = 0; i < 2000; i++) { k.fillStyle = `rgba(0,0,0,${Math.random() * 0.04})`; k.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); } }, tile: 4, mat: { col: '#e3e7eb', line: 'rgba(40,55,70,0.12)', major: 'rgba(40,55,70,0.32)', ink: '#20262c', halo: '#ffffff' } },
  wood: { bg: ['#3a2c20', '#1c140e'], floor: woodGrain, tile: 3.4, mat: { col: '#2b6a55', line: 'rgba(255,255,255,0.12)', major: 'rgba(255,255,255,0.3)', ink: '#eef6f1', halo: '#1e4a3c' } },
  esd: { bg: ['#d9dee4', '#b9c1ca'], floor: (k) => { k.fillStyle = '#c9ced4'; k.fillRect(0, 0, 512, 512); for (let i = 0; i < 2500; i++) { k.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; k.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); } }, tile: 4, mat: { col: '#3c5d7d', line: 'rgba(255,255,255,0.1)', major: 'rgba(255,255,255,0.26)', ink: '#eef3f8', halo: '#2a4561', snap: true } },
  clean: { bg: ['#ffffff', '#e8ebef'], floor: (k) => { k.fillStyle = '#f7f8fa'; k.fillRect(0, 0, 512, 512); k.strokeStyle = 'rgba(80,100,120,0.10)'; k.lineWidth = 2; for (let i = 0; i <= 512; i += 64) { k.beginPath(); k.moveTo(i, 0); k.lineTo(i, 512); k.stroke(); k.beginPath(); k.moveTo(0, i); k.lineTo(512, i); k.stroke(); } }, tile: 1.28, mat: null, ink: '#2b3138', halo: '#ffffff' }
};
function woodGrain(k) {
  const cols = ['#b98552', '#a8743f', '#c39060', '#ae7b47'];
  for (let p = 0; p < 4; p++) {
    const y0 = p * 128; k.fillStyle = cols[p]; k.fillRect(0, y0, 512, 128);
    for (let i = 0; i < 46; i++) {
      const yy = y0 + 4 + Math.random() * 120, a = 2 + Math.random() * 5, f = 0.004 + Math.random() * 0.01, ph = Math.random() * 6;
      k.strokeStyle = Math.random() < 0.7 ? `rgba(80,45,15,${0.08 + Math.random() * 0.14})` : `rgba(255,225,180,${0.06 + Math.random() * 0.08})`; k.lineWidth = 0.6 + Math.random() * 1.6;
      k.beginPath(); for (let xx = 0; xx <= 512; xx += 8) { const v = yy + Math.sin(xx * f * 6.28 + ph) * a; if (xx) k.lineTo(xx, v); else k.moveTo(xx, v); } k.stroke();
    }
    k.fillStyle = 'rgba(40,22,8,0.55)'; k.fillRect(0, y0, 512, 2);
  }
}
let surf = SURF.studio;
const ink = () => (surf.mat ? surf.mat : surf);

// ------------------------------------------------------------------ the scene
let renderer, scene, camera, controls, host, api, root, floor, matObj = null, matKey = '', need = false, state = null, framed = '', ui;
const hits = [], wireMeshes = [], bodies = [];
let lastPins = {}, feet = [], bounds = null, view = '34';
let hoverKey = null, hl = new Set(), hlTimer = 0;

function mount(el, a) {
  host = el; api = a;
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  host.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#fff', 30, 70);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.03).texture;
  camera = new THREE.PerspectiveCamera(30, 1, 0.05, 300);
  // studio light: a warm key with soft shadows, a cool fill, a rim from behind, and the sky
  scene.add(new THREE.HemisphereLight('#ffffff', '#7c8690', 0.42));
  const key = new THREE.DirectionalLight('#fff3e0', 1.55); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 9; key.shadow.blurSamples = 20; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.015;
  Object.assign(key.shadow.camera, { near: 1, far: 50 });
  const fill = new THREE.DirectionalLight('#dbe8ff', 0.45), rim = new THREE.DirectionalLight('#ffffff', 0.6);
  scene.add(key, key.target, fill, fill.target, rim, rim.target); scene.userData.lights = { key, fill, rim };
  floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, envMapIntensity: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.045; floor.receiveShadow = true; scene.add(floor);
  root = new THREE.Group(); scene.add(root);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.1; controls.maxPolarAngle = Math.PI * 0.46; controls.minDistance = 1.5; controls.maxDistance = 45; controls.zoomSpeed = 1.1;
  controls.addEventListener('change', render);
  renderer.domElement.addEventListener('pointerdown', onDown, true);   // before the controls: a pin, a wire or a part takes the gesture
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerup', onUp);
  renderer.domElement.addEventListener('pointerleave', () => { if (hoverKey) { hoverKey = null; if (state) update(state); } });
  renderer.domElement.style.touchAction = 'none';
  // the view buttons, over the scene
  const lab = a.labels || {};
  ui = document.createElement('div'); ui.className = 'cp-b3ui';
  ui.innerHTML = [['34', lab['34'] || '3/4'], ['top', lab.top || 'Top'], ['front', lab.front || 'Front'], ['fit', lab.fit || 'Fit']].map(([k, t]) => `<button type="button" data-v3="${k}">${t}</button>`).join('');
  ui.addEventListener('click', (e) => { const b = e.target.closest('[data-v3]'); if (b) setView(b.dataset.v3 === 'fit' ? view : b.dataset.v3); });
  host.appendChild(ui);
  setSurface(a.surface || 'studio', true);
  new ResizeObserver(resize).observe(host); resize();
  sparks.init();
  (function loop(t) { requestAnimationFrame(loop); if (!host.offsetParent) return;                               // hidden (2D view): nothing to draw
    const moving = tween(), sp = sparks.step(t || 0), an = anims.step(); if (controls.update() || need || moving || sp || an) { need = false; renderer.render(scene, camera); } })(0);
}
function render() { need = true; }
function resize() { const w = host.clientWidth || 800, h = host.clientHeight || 500; renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; camera.aspect = w / h; camera.updateProjectionMatrix(); render(); }
function gradient(a, b) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const k = c.getContext('2d'); const g = k.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, a); g.addColorStop(1, b); k.fillStyle = g; k.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function setSurface(name, quiet) {
  surf = SURF[name] || SURF.studio;
  const c = document.createElement('canvas'); c.width = c.height = 512; surf.floor(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(240 / surf.tile, 240 / surf.tile);
  if (floor.material.map) floor.material.map.dispose(); floor.material.map = t; floor.material.needsUpdate = true;
  if (scene.background && scene.background.dispose) scene.background.dispose();
  scene.background = gradient(surf.bg[0], surf.bg[1]); scene.fog.color.set(surf.bg[1]);
  matKey = '';
  if (!quiet && state) update(state);
}
// the cutting mat: a real slab with rounded corners, a grid, rulers along two edges and a name printed in a corner
function buildMat(x0, y0, w, d) {
  const m = surf.mat, key = [surf.bg[0], x0, y0, w, d].join(',');
  if (key === matKey) return; matKey = key;
  if (matObj) { scene.remove(matObj); matObj.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map && o.material.map !== blobTex) o.material.map.dispose(); }); matObj = null; }
  if (!m) return;
  const g = new THREE.Group(), k = Math.min(2, 2048 / Math.max(w, d)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(d * k);
  const x = c.getContext('2d'); x.scale(k, k); x.fillStyle = m.col; x.fillRect(0, 0, w, d);
  for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`; x.fillRect(Math.random() * w, Math.random() * d, 2, 2); }
  const grid = (step, col, lw) => { x.strokeStyle = col; x.lineWidth = lw; for (let i = 40; i <= w - 40; i += step) { x.beginPath(); x.moveTo(i, 40); x.lineTo(i, d - 40); x.stroke(); } for (let j = 40; j <= d - 40; j += step) { x.beginPath(); x.moveTo(40, j); x.lineTo(w - 40, j); x.stroke(); } };
  grid(16, m.line, 0.8); grid(80, m.major, 1.4);
  x.strokeStyle = m.major; x.lineWidth = 2; x.strokeRect(40, 40, w - 80, d - 80);
  x.fillStyle = m.major; x.font = '600 11px "IBM Plex Mono", monospace'; x.textAlign = 'center';
  for (let i = 40, n = 0; i <= w - 40; i += 16, n++) { const L = n % 5 === 0 ? 12 : 6; x.fillRect(i - 0.6, 40 - L - 4, 1.2, L); if (n % 5 === 0) x.fillText(String(n), i, 18); }
  x.textAlign = 'right'; for (let j = 40, n = 0; j <= d - 40; j += 16, n++) { const L = n % 5 === 0 ? 12 : 6; x.fillRect(40 - L - 4, j - 0.6, L, 1.2); if (n % 5 === 0) x.fillText(String(n), 22, j + 4); }
  x.textAlign = 'left'; x.font = '700 13px "IBM Plex Sans", sans-serif'; x.fillText('ROBOTICS ATLAS · WORKBENCH', 46, d - 16);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const slab = new THREE.Mesh(new RoundedBoxGeometry(w * S, 3 * S, d * S, 3, 1.5 * S), M.rubber(shade(m.col, 0.85))); slab.position.copy(W(x0 + w / 2, -2.2, y0 + d / 2)); slab.receiveShadow = true; g.add(slab);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0, envMapIntensity: 0.25 })); top.rotation.x = -Math.PI / 2; top.position.copy(W(x0 + w / 2, 0, y0 + d / 2)); top.receiveShadow = true; g.add(top);
  if (m.snap) cyl(g, x0 + w - 30, y0 + 30, 9, 3, 0, M.metal('#cfd4d9', 0.25), 24);
  scene.add(g); matObj = g;
}

// ------------------------------------------------------------------ the pins: header, terminal, pad, plug... and where a wire goes in
const UP = V(0, 1, 0), DIR = { l: V(-1, 0, 0), r: V(1, 0, 0), t: V(0, 0, -1), b: V(0, 0, 1) };
function pinModel(c, pp, base, female) {
  const g = c.g, out = DIR[pp.d] || V(1, 0, 0), x = pp.x, y = pp.y;
  const r = { hit: null, start: null, dir: UP.clone(), plug: 'dupF', top: base };
  if (pp.st === 'hdr' || pp.st === 'hdr3') {
    if (female) { box(g, x - 9, y - 9, 18, 18, 46, base, M.plastic('#141416', 0.45), 1.2); box(g, x - 3, y - 3, 6, 6, 0.4, base + 46, M.plastic('#000'), 0.3); r.hit = W(x, base + 46, y); r.plug = 'dupM'; r.top = base + 46; }
    else { box(g, x - 8.5, y - 8.5, 17, 17, 16, base, M.plastic('#141416', 0.45), 1.2); box(g, x - 2, y - 2, 4, 4, 34, base + 12, M.gold(), 0.4); r.hit = W(x, base + 44, y); r.top = base + 16; }
  } else if (pp.st === 'pad' || pp.st === 'pad3') {
    cyl(g, x, y, pp.big ? 8 : 6, 0.8, base, M.gold(), 20); r.hit = W(x, base + 2, y); r.top = base + 1; r.plug = 'solder'; r.dir = out.clone().multiplyScalar(0.7).add(UP).normalize();
  } else if (pp.st === 'scr') {
    const cx = x - out.x * 4, cy = y - out.z * 4;
    box(g, cx - 10, cy - 11, 20, 22, 24, base, M.plastic(pp.col || '#2a67c9', 0.45), 2);
    cyl(g, cx, cy, 5.2, 2, base + 24, M.metal('#cfd4d9', 0.3), 20); box(g, cx - 4.5, cy - 0.7, 9, 1.4, 0.6, base + 26, M.plastic('#555'), 0.2);
    box(g, x + out.x * 5 - 4, y + out.z * 5 - 4, 8, 8, 8, base + 5, M.plastic('#000'), 1);
    r.hit = W(cx, base + 26, cy); r.start = W(x + out.x * 8, base + 9, y + out.z * 8); r.dir = out.clone(); r.plug = 'ferrule'; r.top = base + 24;
  } else if (pp.st === 'term') {
    cyl(g, x, y, 7, 2.5, base, M.metal('#d0d5da', 0.3), 24); box(g, x - 5, y - 0.8, 10, 1.6, 0.7, base + 2.5, M.plastic('#555'), 0.2);
    r.hit = W(x, base + 4, y); r.start = W(x, base + 3, y); r.plug = 'ferrule'; r.top = base + 3;
  } else if (pp.st === 'lead' || pp.st === 'lead3') {
    const len = 30, hx = x - out.x * len / 2, hy = y - out.z * len / 2, alongX = Math.abs(out.x) > 0.5;
    box(g, hx - (alongX ? len / 2 : 7), hy - (alongX ? 7 : len / 2), alongX ? len : 14, alongX ? 14 : len, 14, 0, M.plastic(pp.st === 'lead3' ? '#e5c400' : '#1d1e22', 0.4), 1.6);
    r.hit = W(x, 8, y); r.start = W(x, 8, y); r.dir = out.clone(); r.plug = 'dupH'; r.top = 14; r.back = [x - out.x * len, y - out.z * len, 7];
  } else if (pp.st === 'leg') {
    r.hit = W(x, 3, y); r.start = W(x, 3, y); r.dir = out.clone(); r.plug = 'clip'; r.top = 3;
  } else if (pp.st === 'xt60') {
    box(g, x - 13, y - 7, 13, 14, 15, 0, M.plastic('#f2c01a', 0.4), 2); cyl(g, x - 4, y, 2.4, 1, 15, M.gold(), 12);
    r.hit = W(x, 8, y); r.start = W(x, 8, y); r.dir = out.clone(); r.plug = 'xt60'; r.top = 15;
  } else if (pp.st === 'fit') {
    cyl(g, x, y, 8.5, 12, base, M.plastic('#0ea5e9', 0.4), 28); cyl(g, x, y, 6, 2, base + 12, M.plastic('#e6f4fb', 0.4), 28); cyl(g, x, y, 3.6, 0.5, base + 14, M.plastic('#2a2b30'), 20);
    r.hit = W(x, base + 14, y); r.plug = 'air'; r.top = base + 14;
  } else { cyl(g, x, y, 4, 1, base, M.gold(), 12); r.hit = W(x, base + 2, y); r.top = base + 1; }
  if (!r.start) r.start = r.hit.clone();
  return r;
}
// the end of a jumper wire, plugged on a pin; returns the point and direction where the cable itself starts
function plugAt(g, A, col) {
  const p = A.start.clone(), d = A.dir;
  const put = (geo, m, pos, quat) => { const o = new THREE.Mesh(geo, m); o.position.copy(pos); if (quat) o.quaternion.copy(quat); o.castShadow = true; g.add(o); return o; };
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d);
  const ahead = (n) => p.clone().add(d.clone().multiplyScalar(n * S));
  if (A.plug === 'dupF') { put(rbox(17, 17, 64, 1.5), M.gloss('#18191c'), V(p.x, (A.top + 32) * S, p.z)); return { p: V(p.x, (A.top + 64) * S, p.z), d: UP.clone() }; }
  if (A.plug === 'dupM') { put(rbox(16, 16, 56, 1.5), M.gloss('#18191c'), V(p.x, (A.top + 28) * S, p.z)); return { p: V(p.x, (A.top + 56) * S, p.z), d: UP.clone() }; }
  if (A.plug === 'dupH') { put(rbox(15, 15, 44, 1.5), M.gloss('#18191c'), ahead(22), q); return { p: ahead(44), d: d.clone() }; }
  if (A.plug === 'xt60') { put(rbox(16, 14, 26, 2), M.plastic('#f2c01a', 0.4), ahead(13), q); return { p: ahead(26), d: d.clone() }; }
  if (A.plug === 'clip') { put(new THREE.CylinderGeometry(5 * S, 4 * S, 26 * S, 16), M.gloss(col), ahead(13).add(V(0, 3 * S, 0)), q); return { p: ahead(26).add(V(0, 3 * S, 0)), d: d.clone() }; }
  if (A.plug === 'ferrule') { put(new THREE.CylinderGeometry(2.6 * S, 2.6 * S, 12 * S, 12), M.metal('#d6dade', 0.3), ahead(6), q); put(new THREE.CylinderGeometry(5.5 * S, 4 * S, 12 * S, 16), M.plastic(col, 0.4), ahead(17), q); return { p: ahead(23), d: d.clone() }; }
  if (A.plug === 'solder') { const s = new THREE.Mesh(new THREE.SphereGeometry(6 * S, 16, 10), M.metal('#d8dde2', 0.2)); s.scale.y = 0.45; s.position.copy(p); g.add(s); return { p: p.clone(), d: d.clone() }; }
  return { p: p.clone(), d: d.clone() };
}
// the highest thing under the straight line between two points of the bench (so that a wire passes over it)
function heightAlong(a, b) {
  let h = 0;
  for (let i = 1; i < 12; i++) {
    const t = i / 12, x = (a.x + (b.x - a.x) * t) / S, y = (a.z + (b.z - a.z) * t) / S;
    feet.forEach(([x0, y0, w, d, top]) => { if (x > x0 - 14 && x < x0 + w + 14 && y > y0 - 14 && y < y0 + d + 14) h = Math.max(h, top); });
  }
  return h * S;
}

// ------------------------------------------------------------------ build the bench from the state
function update(st) {
  state = st;
  root.clear(); hits.length = 0; wireMeshes.length = 0; bodies.length = 0; feet = [];
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  const pinWorld = {}, lang = FR() ? 1 : 0;
  st.parts.forEach((p) => {
    const P = st.D.byId[p.pid]; if (!P) return;
    const geo = AR.geom(P), label = (id) => { const l = P.label && P.label[id]; return l ? (Array.isArray(l) ? l[lang] : l) : id; };
    minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x + geo.w); maxY = Math.max(maxY, p.y + geo.h + 30);
    const g = new THREE.Group(); g.position.set(p.x * S, 0, p.y * S); g.userData.iid = p.iid; root.add(g);
    const T = svgTexture(P.id + '|art', geo.w, geo.h, AR.svg(P, label), render);
    const L = svgTexture(P.id + '|lab|' + ink().ink + lang, geo.w, geo.h, AR.svgLabels(P, label).replace(/#e8f0ea/g, ink().ink)
      + `<text x="${geo.w / 2}" y="${geo.h + 26}" font-size="13" font-weight="700" text-anchor="middle" fill="${ink().ink}" stroke="${ink().halo}" stroke-width="3" paint-order="stroke" style="font-family:'IBM Plex Sans',system-ui,sans-serif">${partName(P)}</text>`, render);
    const c = { g, T, top: topMat(T), P, geo, h0: 0 };
    const model = (MODELS[P.id] || board('#3a3d44', []))(c);
    const myFeet = model.foot || [[0, 0, geo.w, geo.h, 10]];
    myFeet.forEach(([x, y, w, d, top]) => feet.push([p.x + x, p.y + y, w, d, top]));
    const fb = myFeet.reduce((a, f) => [Math.min(a[0], f[0]), Math.min(a[1], f[1]), Math.max(a[2], f[0] + f[2]), Math.max(a[3], f[1] + f[3])], [1e9, 1e9, -1e9, -1e9]);
    blob(g, fb[0], fb[1], fb[2] - fb[0], fb[3] - fb[1]);
    decal(g, L, L.vx, L.vy, L.vw, L.vh, 0.5, floorMat(L)).renderOrder = 2;
    g.traverse((o) => { if (o.isMesh && o.castShadow) { o.userData.iid = p.iid; bodies.push(o); } });
    // the pins: they stand on the base of the part (its board, its housing...) when they are over it, else on the table
    const [bx, by, bw, bd] = myFeet[0], baseH = model.base !== undefined ? model.base : myFeet[0][4];
    P.pins.forEach((q) => {
      const pp = geo.pins[q.id], on = pp.x >= bx - 1 && pp.x <= bx + bw + 1 && pp.y >= by - 1 && pp.y <= by + bd + 1;
      const A = pinModel(c, pp, on ? baseH : 0, model.female);
      // the part's own cable, from its body to this pin
      const ex = model.exits && model.exits[q.id];
      if (ex) {
        const end = A.back || [pp.x, pp.y, pp.st === 'leg' ? 2 : 7], col = pp.col || '#202124';
        if (pp.st === 'lead3') [-1, 0, 1].forEach((k) => tube(g, [W(ex[0], ex[2], ex[1] + k * 6), W((ex[0] + end[0]) / 2, 5, (ex[1] + end[1]) / 2 + k * 4), W(end[0], end[2], end[1] + k * 3)], 2.6, M.gloss(k ? '#202124' : '#2a2b30')));
        else tube(g, [W(ex[0], ex[2], ex[1]), W(ex[0] + (end[0] - ex[0]) * 0.35, Math.max(4, ex[2] * 0.6), ex[1] + (end[1] - ex[1]) * 0.25), W(ex[0] + (end[0] - ex[0]) * 0.75, 4, ex[1] + (end[1] - ex[1]) * 0.8), W(end[0], end[2], end[1])], 3, M.gloss(col));
      }
      const key = p.iid + '.' + q.id;
      const hit = new THREE.Mesh(new THREE.SphereGeometry(10 * S, 12, 8), mk('hit', () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })));
      hit.position.copy(A.hit); hit.userData.key = key; g.add(hit); hits.push(hit);
      const off = V(p.x * S, 0, p.y * S);
      pinWorld[key] = { A: Object.assign({}, A, { start: A.start.clone().add(off), hit: A.hit.clone().add(off) }), q };
      const ringCol = st.bad.has(key) ? '#ff3b4e' : (st.pending === key || hl.has(key)) ? '#ffc400' : hoverKey === key ? '#ffffff' : null;
      if (ringCol) { const rg = new THREE.Mesh(new THREE.TorusGeometry(11 * S, 2 * S, 10, 32), new THREE.MeshBasicMaterial({ color: ringCol, toneMapped: false })); rg.rotation.x = Math.PI / 2; rg.position.copy(A.hit).add(V(0, 0.02, 0)); g.add(rg); }
    });
  });
  lastPins = pinWorld;
  anims.build(st);
  sparks.sites(st.bad, pinWorld);
  // the jumper wires: a plug at each end, a cable that rises from it, passes over the parts and comes down on the other side
  st.wires.forEach((w, i) => {
    const A = pinWorld[w[0]], B = pinWorld[w[1]]; if (!A || !B) return;
    const col = st.wireColor(A.q, B.q), bad = st.bad.has(w[0]) || st.bad.has(w[1]);
    const air = A.q.k === 'air' || B.q.k === 'air', mains = A.q.k === 'mains' || B.q.k === 'mains';
    const g = new THREE.Group(); root.add(g);
    const a = plugAt(g, A.A, col), b = plugAt(g, B.A, col);
    const dist = a.p.distanceTo(b.p), over = heightAlong(a.p, b.p);
    const lift = Math.max(a.p.y, b.p.y, over + 0.18) + 0.06 + Math.min(0.55, dist * 0.05);
    const k = Math.min(0.45, 0.14 + dist * 0.06);
    const a1 = a.p.clone().add(a.d.clone().multiplyScalar(k)), b1 = b.p.clone().add(b.d.clone().multiplyScalar(k));
    a1.y = Math.max(a1.y, a.p.y + 0.04); b1.y = Math.max(b1.y, b.p.y + 0.04);
    const mid = a.p.clone().lerp(b.p, 0.5); mid.y = lift;
    if (w[2]) { mid.set(w[2].x * S, Math.max(0.03, (w[2].h !== undefined ? w[2].h : lift / S) * S), w[2].y * S); }
    const q1 = a1.clone().lerp(mid, 0.5); q1.y = Math.max(q1.y, (a1.y + lift) / 2 + 0.05);
    const q2 = b1.clone().lerp(mid, 0.5); q2.y = Math.max(q2.y, (b1.y + lift) / 2 + 0.05);
    const curve = new THREE.CatmullRomCurve3([a.p, a1, q1, mid, q2, b1, b.p], false, 'centripetal', 0.5);
    const r = air ? 4.2 : mains ? 4.6 : 3.4;
    const m = air ? M.glass('#38bdf8', 0.82) : new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.42, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.3, envMapIntensity: 0.55, emissive: bad ? '#ff1030' : '#000', emissiveIntensity: bad ? 0.45 : 0 });
    const t = new THREE.Mesh(new THREE.TubeGeometry(curve, 90, r * S, 12, false), m); t.castShadow = true; g.add(t);
    t.userData.mid = mid.clone();
    g.traverse((o) => { if (o.isMesh) { o.userData.wire = i; wireMeshes.push(o); } });
  });
  // the mat under the parts, the shadows, and the first view
  bounds = { x0: minX, y0: minY, x1: maxX, y1: maxY };
  const mx0 = Math.floor((minX - 70) / 80) * 80, my0 = Math.floor((minY - 60) / 80) * 80, mw = Math.ceil((maxX + 70 - mx0) / 80) * 80, md = Math.ceil((maxY + 60 - my0) / 80) * 80;
  buildMat(mx0, my0, mw, md);
  const cx = (minX + maxX) / 2 * S, cz = (minY + maxY) / 2 * S, half = Math.max(maxX - minX, maxY - minY) * S / 2 + 2.5;
  const { key, fill, rim } = scene.userData.lights;
  key.target.position.set(cx, 0, cz); key.position.set(cx - 5, 12, cz + 7); fill.target.position.set(cx, 0, cz); fill.position.set(cx + 8, 6, cz + 6); rim.target.position.set(cx, 0, cz); rim.position.set(cx + 3, 7, cz - 9);
  Object.assign(key.shadow.camera, { left: -half, right: half, top: half, bottom: -half }); key.shadow.camera.updateProjectionMatrix();
  if ((st.frameKey || '') !== framed) { framed = st.frameKey || ''; setView(view, true); }
  root.updateMatrixWorld(true);                                     // the pins can be picked at once, before the next frame
  render();
}

// ------------------------------------------------------------------ the camera: presets and a smooth move between them
let tw = null;
function setView(name, now) {
  view = name || '34';
  if (!bounds) return;
  if (ui) ui.querySelectorAll('[data-v3]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v3 === view ? 'true' : 'false'));
  const cx = (bounds.x0 + bounds.x1) / 2 * S, cz = (bounds.y0 + bounds.y1) / 2 * S, w = (bounds.x1 - bounds.x0) * S, d = (bounds.y1 - bounds.y0) * S;
  // the whole bench fits in the view, whatever the angle: the sphere around it fits in the narrower field of the camera
  const vf = camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect), R = Math.hypot(w, d) / 2 + 0.35;
  const fit = R / Math.sin(Math.min(vf, hf) / 2);
  const P = { '34': [38, -18, 0.79], top: [88, 0, 0.76], front: [16, 0, 0.8] }[view] || [38, -18, 0.79];
  const el = P[0] * Math.PI / 180, az = P[1] * Math.PI / 180, dist = fit * (camera.aspect >= 1.2 ? P[2] : 0.98);   // closer on a wide screen; a narrow one needs all of its field
  const target = V(cx, 0.1, cz);
  const pos = V(target.x + Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, target.z + Math.cos(az) * Math.cos(el) * dist);
  if (now) { camera.position.copy(pos); controls.target.copy(target); controls.update(); render(); return; }
  tw = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: pos, q1: target };
}
function tween() {
  if (!tw) return false;
  const k = Math.min(1, (performance.now() - tw.t0) / 550), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  camera.position.lerpVectors(tw.p0, tw.p1, e); controls.target.lerpVectors(tw.q0, tw.q1, e);
  if (k >= 1) tw = null;
  return true;
}
function highlight(keys) {
  hl = new Set(keys); clearTimeout(hlTimer); if (state) update(state);
  hlTimer = setTimeout(() => { hl = new Set(); if (state) update(state); }, 2200);
}

// ------------------------------------------------------------------ pointer: wire, unwire, move, or turn the view
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let mode = null, startKey = null, startXY = null, moved = false, temp = null, drag = null, bendH = 0.4, bendRaf = 0, lastBend = null;
const aim = (e) => { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); };
// the pin under the pointer: of all the pins the ray touches, the one whose centre is closest to the ray
const pickPin = (e) => { aim(e); let best = null, bd = 1e9; ray.intersectObjects(hits, false).forEach((h) => { const d = ray.ray.distanceSqToPoint(h.object.getWorldPosition(V(0, 0, 0))); if (d < bd) { bd = d; best = h; } }); return best; };
const pick = (e, list) => { aim(e); return ray.intersectObjects(list, false)[0]; };
const onPlane = (e, y) => { aim(e); const p = V(0, 0, 0); return ray.ray.intersectPlane(new THREE.Plane(UP, -y), p) ? p : null; };
function onDown(e) {
  if (e.button !== 0 || !state) return;
  tw = null; moved = false; startXY = [e.clientX, e.clientY];
  const h = pickPin(e);
  if (h) { mode = 'wire'; startKey = h.object.userData.key; controls.enabled = false; renderer.domElement.setPointerCapture(e.pointerId); return; }
  const w = pick(e, wireMeshes), b = pick(e, bodies);
  if (w && (!b || w.distance <= b.distance + 0.02)) { mode = 'unwire'; controls.enabled = false; startKey = w.object.userData.wire; const tm = wireMeshes.find((o) => o.userData.wire === startKey && o.userData.mid); bendH = tm ? tm.userData.mid.y : 0.4; renderer.domElement.setPointerCapture(e.pointerId); return; }
  if (b && state.running && state.io && api.press && api.press(b.object.userData.iid)) { mode = null; startXY = null; return; }
  if (b && state.movable) {
    const iid = b.object.userData.iid, p = state.parts.find((o) => o.iid === iid), at = onPlane(e, 0);
    if (p && at) { mode = 'move'; drag = { p, dx: at.x / S - p.x, dy: at.z / S - p.y }; controls.enabled = false; renderer.domElement.setPointerCapture(e.pointerId); renderer.domElement.style.cursor = 'grabbing'; return; }
  }
  mode = 'orbit';
}
function onMove(e) {
  if (startXY && Math.hypot(e.clientX - startXY[0], e.clientY - startXY[1]) > 4) moved = true;
  if (mode === 'wire') {
    const a = lastPins[startKey]; if (!a) return;
    const A = a.A.hit, B = onPlane(e, A.y) || A;
    if (!temp) { temp = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: '#ffb400', dashSize: 0.08, gapSize: 0.05, depthTest: false })); temp.renderOrder = 10; scene.add(temp); }
    temp.geometry.setFromPoints([A, B]); temp.computeLineDistances(); render(); return;
  }
  if ((mode === 'unwire' || mode === 'bend') && moved) {         // dragging a wire bends it: its middle follows the pointer
    mode = 'bend'; const at = onPlane(e, bendH); if (!at) return;
    const pt = { x: Math.round(at.x / S), y: Math.round(at.z / S), h: Math.round(bendH / S) };
    if (!bendRaf) bendRaf = requestAnimationFrame(() => { bendRaf = 0; api.bend(startKey, pt, false); });
    lastBend = pt; return;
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
  else if (m === 'bend') { if (lastBend) api.bend(startKey, lastBend, true); lastBend = null; }
  else if (m === 'move' && drag) { api.move(drag.p.iid, drag.p.x, drag.p.y, true); drag = null; renderer.domElement.style.cursor = 'grab'; }
  else if (m === 'orbit' && !moved && state && state.pending) api.pending(null);
  startXY = null;
}
// where a pin is on the screen (used by the tests of the page)
function screenOf(key) {
  const p = lastPins[key]; if (!p) return null;
  const v = p.A.hit.clone().project(camera), r = renderer.domElement.getBoundingClientRect();
  return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
}
// ------------------------------------------------------------------ sparks: a wrong connection crackles
// When a pin becomes wrong (a short circuit, 5 V on a 3.3 V pin...), a burst of sparks jumps from it with a flash of light;
// as long as it stays wrong, it crackles now and then. Each spark is a short glowing streak that falls, bounces on the
// table and cools from white to orange to red. Nothing moves for visitors who ask for reduced motion: the red ring stays.
const sparks = (() => {
  const N = 700, still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N);
  let glow, lines, heads, lpos, lcol, hpos, hcol, light, glowTex, sitesNow = [], prev = new Set(), next = new Map(), last = 0, alive = 0, flash = 0;
  function tex() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d');
    const g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,220,140,0.9)'); g.addColorStop(1, 'rgba(255,120,20,0)');
    k.fillStyle = g; k.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  }
  function init() {
    glowTex = tex();
    lpos = new Float32Array(N * 6); lcol = new Float32Array(N * 6); hpos = new Float32Array(N * 3); hcol = new Float32Array(N * 3);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lpos, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lcol, 3));
    lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hpos, 3)); hg.setAttribute('color', new THREE.BufferAttribute(hcol, 3));
    heads = new THREE.Points(hg, new THREE.PointsMaterial({ size: 0.15, map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    lines.frustumCulled = heads.frustumCulled = false; lines.renderOrder = heads.renderOrder = 20;
    light = new THREE.PointLight('#ffb347', 0, 3.5, 2);
    glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffd27a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false, opacity: 0 }));
    glow.renderOrder = 21; scene.add(lines, heads, light, glow);
  }
  function burst(p, n, power) {
    for (let k = 0, i = 0; k < n && i < N; i++) {
      if (life[i] > 0) continue;
      const a = Math.random() * Math.PI * 2, up = 0.35 + Math.random() * 0.9, sp = power * (0.55 + Math.random() * 0.9);
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y + 0.02; pos[i * 3 + 2] = p.z;
      vel[i * 3] = Math.cos(a) * sp * (1 - up * 0.4); vel[i * 3 + 1] = sp * up * 1.3; vel[i * 3 + 2] = Math.sin(a) * sp * (1 - up * 0.4);
      max[i] = life[i] = 0.35 + Math.random() * 0.75; k++;
    }
    light.position.copy(p).add(V(0, 0.15, 0)); glow.position.copy(p).add(V(0, 0.05, 0)); flash = Math.max(flash, power * 1.6); alive = 1;
  }
  // the wrong pins of the bench: a big burst for the new ones, crackles for the others
  function sites(bad, pins) {
    if (!lines) return;
    sitesNow = [...bad].filter((k) => pins[k]).map((k) => ({ k, p: pins[k].A.hit.clone() }));
    const now = performance.now();
    sitesNow.forEach(({ k, p }) => { if (!prev.has(k)) { if (!still) burst(p, 110, 3.2); next.set(k, now + 700 + Math.random() * 900); } });
    prev = new Set(sitesNow.map((s) => s.k));
    [...next.keys()].forEach((k) => { if (!prev.has(k)) next.delete(k); });
  }
  function step(t) {
    if (!lines || still) return false;
    const now = performance.now(), dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    sitesNow.forEach(({ k, p }) => { if (now > (next.get(k) || 0)) { burst(p, 18 + (Math.random() * 22 | 0), 1.8 + Math.random() * 0.9); next.set(k, now + 500 + Math.random() * 1500); } });
    if (!alive && flash <= 0) { if (light.intensity) { light.intensity = 0; glow.material.opacity = 0; return true; } return false; }
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (life[i] <= 0) { lpos.fill(0, i * 6, i * 6 + 6); hpos.fill(0, i * 3, i * 3 + 3); lcol.fill(0, i * 6, i * 6 + 6); hcol.fill(0, i * 3, i * 3 + 3); continue; }
      n++; life[i] -= dt;
      vel[i * 3 + 1] -= 5.5 * dt; const drag = 1 - 1.6 * dt; vel[i * 3] *= drag; vel[i * 3 + 2] *= drag;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      if (pos[i * 3 + 1] < 0.004) { pos[i * 3 + 1] = 0.004; vel[i * 3 + 1] *= -0.35; vel[i * 3] *= 0.6; vel[i * 3 + 2] *= 0.6; }
      const f = Math.max(0, life[i] / max[i]);                     // 1 = just born (white hot) → 0 = dead (dark red)
      const r = 1, g = Math.min(1, 0.25 + f * 0.95), b = Math.max(0, f * f * 0.9), a = Math.min(1, f * 1.6);
      const tail = 0.05;                                           // the streak: from where it was a moment ago to where it is
      lpos.set([pos[i * 3] - vel[i * 3] * tail, pos[i * 3 + 1] - vel[i * 3 + 1] * tail, pos[i * 3 + 2] - vel[i * 3 + 2] * tail, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], i * 6);
      lcol.set([r * a * 0.5, g * a * 0.4, b * a * 0.3, r * a, g * a, b * a], i * 6);
      hpos.set([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], i * 3); hcol.set([r * a, g * a, b * a], i * 3);
    }
    alive = n > 0;
    flash = Math.max(0, flash - dt * 7); light.intensity = flash * 1.6 * (0.7 + Math.random() * 0.6);
    const gs = 0.25 + flash * 0.22; glow.scale.set(gs, gs, 1); glow.material.opacity = Math.min(1, flash * 0.45);
    lines.geometry.attributes.position.needsUpdate = lines.geometry.attributes.color.needsUpdate = true;
    heads.geometry.attributes.position.needsUpdate = heads.geometry.attributes.color.needsUpdate = true;
    return true;
  }
  return { init, sites, step, burst: (p, n, pw) => { if (lines && !still) burst(p, n, pw); } };
})();
// ------------------------------------------------------------------ the simulation: what each part does when the circuit works
// Positions are in the px of the part's drawing (x across, y towards the viewer, z height), like the models.
const anims = (() => {
  let list = [];
  // the PLC exercises give the state of the inputs and outputs (st.io); without it (robot exercises) everything runs
  const io = () => state && state.io, Q = (k) => !io() || !!io()[k], held = (iid) => !!(io() && io().pressed && io().pressed.has(iid));
  const keep = {};                                                  // eased values that survive a rebuild of the scene
  const ease = (k, target, dt, speed) => { const v = keep[k] === undefined ? target : keep[k]; keep[k] = v + (target - v) * Math.min(1, dt * speed); return keep[k]; };
  const dot = (g, x, y, z, r, on) => { const m = sphere(g, x, y, z, r, glowM(on)); return m; };
  const ring = (g, x, y, z, r) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r * S, 3 * S, 10, 40), glowM('#ffd60a')); o.rotation.x = Math.PI / 2; o.position.copy(W(x, z, y)); g.add(o); return o; };
  const glowM = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, toneMapped: false });
  const DEF = {
    led: (g) => { const o = sphere(g, 36, 36, 30, 21, glowM('#ff3a3a')); const l = new THREE.PointLight('#ff4040', 0, 1.6, 2); l.position.copy(W(36, 40, 36)); g.add(l); return (t) => { const on = Math.floor(t * 2) % 2 === 0; o.visible = on; l.intensity = on ? 2.2 : 0; }; },
    lamp: (g) => { const o = sphere(g, 65, 34, 22, 21, glowM('#4dff88'), 0.4); const l = new THREE.PointLight('#4dff88', 1.6, 1.6, 2); l.position.copy(W(65, 40, 34)); g.add(l); return () => { const on = Q('Q0'); o.visible = on; l.intensity = on ? 1.6 : 0; }; },
    tt: (g) => {                                                    // a wheel on the shaft, turning
      const w = new THREE.Group(); w.position.copy(W(150, 30, 110)); g.add(w);
      const tyre = new THREE.Mesh(new THREE.CylinderGeometry(30 * S, 30 * S, 18 * S, 32), M.rubber('#1d1e22')); tyre.rotation.x = Math.PI / 2; tyre.castShadow = true; w.add(tyre);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(20 * S, 20 * S, 19 * S, 24), M.plastic('#f2c01a', 0.45)); hub.rotation.x = Math.PI / 2; w.add(hub);
      for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(38 * S, 6 * S, 20 * S), M.plastic('#d9a800')); sp.rotation.z = i * Math.PI / 3; w.add(sp); }
      return (t) => { w.rotation.z = -t * 9; };
    },
    bldc: (g) => { const p = new THREE.Group(); p.position.copy(W(116, 62, 56)); g.add(p); [0, Math.PI].forEach((a) => { const b = new THREE.Mesh(new THREE.BoxGeometry(80 * S, 2 * S, 14 * S), M.plastic('#e8eaed', 0.4)); b.position.x = Math.cos(a) * 40 * S; b.rotation.x = 0.25 * (a ? -1 : 1); b.castShadow = true; p.add(b); }); return (t) => { p.rotation.y = t * 38; }; },
    nema17: (g) => { const p = new THREE.Group(); p.position.copy(W(150, 112, 74)); g.add(p); const f = new THREE.Mesh(new THREE.BoxGeometry(46 * S, 6 * S, 8 * S), M.plastic('#e5484d', 0.4)); f.position.x = 20 * S; p.add(f); return (t) => { const k = t % 4; p.rotation.y = -(k < 2 ? Math.floor(k * 25) : Math.floor((4 - k) * 25)) * Math.PI / 25; }; },
    sg90: (g) => servoArm(g, [80, 18, 104, 70], 40), mg996: (g) => servoArm(g, [84, 16, 116, 80], 48),
    cyl: (g) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(6 * S, 6 * S, 70 * S, 20), M.metal('#e8ecef', 0.15)); r.rotation.z = Math.PI / 2; g.add(r); const tip = new THREE.Mesh(rbox(18, 24, 24, 2), M.metal('#8f969d', 0.35)); g.add(tip); return (t, dt) => { const e = (io() ? ease(g.userData.iid + 'cyl', Q('Q0') ? 1 : 0, dt, 4) : (1 - Math.cos(t * Math.PI * 0.7)) / 2) * 80; r.position.copy(W(300 + e / 2 - 0, 28, 54)); r.scale.y = Math.max(0.01, e / 70); tip.position.copy(W(309 + e, 28, 54)); }; },
    motor3: (g) => { const k = new THREE.Mesh(new THREE.BoxGeometry(10 * S, 26 * S, 4 * S), M.plastic('#e5484d')); const p = new THREE.Group(); p.position.copy(W(262, 52, 96)); p.add(k); g.add(p); return (t, dt) => { const sp = ease(g.userData.iid + 'sp', Q('Q0') ? 1 : 0, dt, 1.5); keep[g.userData.iid + 'a'] = (keep[g.userData.iid + 'a'] || 0) + dt * 20 * sp; p.rotation.x = keep[g.userData.iid + 'a']; }; },
    plc: (g) => { const L = []; for (let k = 0; k < 4; k++) { L.push(['I' + k, dot(g, 144 + k * 38, 32, 47, 5, '#3ddc84')]); L.push(['Q' + k, dot(g, 88 + k * 38, 178, 47, 5, '#ffb020')]); } return () => L.forEach(([n, m]) => { m.visible = !!(io() && io()[n]); }); },
    contactor: (g) => { const m = box(g, 82, 92, 26, 14, 8, 84, glowM('#3ddc84'), 2); return () => { const on = Q('Q0'); m.visible = on; }; },
    valve: (g) => { const m = dot(g, 84, 92, 74, 6, '#ffb020'); return () => { m.visible = Q('Q0'); }; },
    indpnp: (g) => { const led = dot(g, 110, 38, 27, 5, '#ffb020'); const part = box(g, 236, 14, 40, 48, 30, 2, M.metal('#b9c0c7', 0.3), 3); return (t, dt) => { const on = !!(io() && io().I0); led.visible = on; part.position.x = ease(g.userData.iid + 'p', on ? 256 : 330, dt, 6) * S; part.visible = part.position.x < 3.2; }; },
    pbstart: (g) => { const r = ring(g, 75, 36, 32, 34); return () => { r.visible = held(g.userData.iid); }; },
    pbstop: (g) => { const r = ring(g, 75, 36, 32, 34); return () => { r.visible = held(g.userData.iid); }; },
    estop: (g) => { const r = ring(g, 80, 50, 40, 48); return () => { r.visible = held(g.userData.iid); }; },
    hcsr04: (g) => { const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(20 * S, 1.2 * S, 8, 32, Math.PI), new THREE.MeshBasicMaterial({ color: '#5ad1ff', transparent: true, toneMapped: false })); r.position.copy(W(110, 40, -10)); g.add(r); return r; }); return (t) => rings.forEach((r, i) => { const k = (t * 1.2 + i / 3) % 1; r.scale.setScalar(0.5 + k * 3); r.position.z = (-10 - k * 90) * S; r.material.opacity = 1 - k; r.rotation.x = Math.PI / 2; r.rotation.z = Math.PI; }); }
  };
  function servoArm(g, [x, y, w, d], h) {
    const p = new THREE.Group(); p.position.copy(W(x + w * 0.67, h + 18, y + d / 2)); g.add(p);
    const a = new THREE.Mesh(rbox(70, 12, 5, 4), M.plastic('#e5484d', 0.4)); a.position.x = 30 * S; a.castShadow = true; p.add(a);
    return (t) => { p.rotation.y = Math.sin(t * 1.6) * 1.3; };
  }
  let t0 = 0, last = 0;
  function build(st) {
    list = [];
    if (!st.running) return;
    root.children.forEach((g) => { const p = st.parts.find((o) => o.iid === g.userData.iid); if (p && DEF[p.pid]) list.push(DEF[p.pid](g)); });
    list.forEach((f) => f((performance.now() - (t0 || performance.now())) / 1000, 0.016));
    if (!t0) t0 = performance.now();
  }
  function step() {
    if (!list.length) { t0 = 0; return false; }
    const now = performance.now(), t = (now - t0) / 1000, dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    list.forEach((f) => f(t, dt)); return true;
  }
  return { build, step };
})();
// a big burst of sparks on every wrong pin (when a simulation fails)
function boom() { Object.keys(lastPins).forEach((k) => { if (state && state.bad.has(k)) sparks.burst(lastPins[k].A.hit.clone(), 160, 3.6); }); }
// the screen point of the middle of a wire (for the tests of the page)
function wireScreen(i) { const t = wireMeshes.find((o) => o.userData.wire === i && o.userData.mid); if (!t) return null; const v = t.userData.mid.clone().project(camera), r = renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }
window.RA_B3 = { mount, update, highlight, screenOf, wireScreen, setSurface, setView, boom, SURFACES: Object.keys(SURF) };
window.dispatchEvent(new Event('ra-b3-ready'));
