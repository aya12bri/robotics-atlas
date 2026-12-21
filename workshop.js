// workshop.js — two hands-on modules of the home page, right after "How it works":
//   1. Workshop · Tracing: the robot writes your first name (or a free drawing) with a pen on a sheet of paper.
//      The text is drawn in a hidden canvas, thinned to a one-pixel skeleton (Zhang-Suen), cut into strokes,
//      and the arm follows them with its inverse kinematics (yaw + 2-link planar arm + vertical wrist).
//   2. Diagnostic · Find the fault: a joint misbehaves (blocked, slipping, wired backwards). Replay the motion,
//      compare the real arm with the planned one (dashed) and click the joint at fault. Three rounds.
// Everything is drawn on 2D canvases with a small perspective camera: no library needed.
// The texts are written here in both languages (the section is "ra-own": nav.js does not translate it).
(function () {
  'use strict';
  const host = document.getElementById('workshop-app');
  if (!host) return;
  const FR = ((window.RA && window.RA.lang) || document.documentElement.lang || 'en').slice(0, 2) === 'fr';
  const L = (en, fr) => (FR ? fr : en);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (t) => t * t * (3 - 2 * t);
  const css = (name, fb) => (getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb);
  const isDark = () => { const m = css('--bg', '#e4e4e4').match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i); return !!m && (parseInt(m[1], 16) + parseInt(m[2], 16) + parseInt(m[3], 16)) / 3 < 90; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/></svg>',
    pen: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/><path d="M14 7l3 3"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };

  // ---------- section shell ----------
  host.innerHTML = `
    <div class="ws-head">
      <p class="ws-eyebrow">${L('Your turn', 'À vous de jouer')}</p>
      <h2>${L('Put the theory to work', 'Mettez la théorie en pratique')}</h2>
      <p>${L('Two small experiments with the same arm: make it write, then find what is wrong with it.', 'Deux petites expériences avec le même bras : faites-le écrire, puis trouvez ce qui cloche.')}</p>
    </div>
    <div class="ws-tabs" role="tablist" aria-label="${L('Experiments', 'Expériences')}">
      <button type="button" role="tab" id="wsTabTrace" aria-controls="wsTrace" aria-selected="true">${L('The robot writes your name', 'Le robot écrit votre prénom')}</button>
      <button type="button" role="tab" id="wsTabDiag" aria-controls="wsDiag" aria-selected="false" tabindex="-1">${L('Find the fault', 'Trouvez la panne')}</button>
    </div>
    <div class="ws-stage" id="wsTrace" role="tabpanel" aria-labelledby="wsTabTrace">
      <div class="panel ws-panel">
        <p class="step">${L('WORKSHOP', 'ATELIER')} <span aria-hidden="true">•</span> ${L('TRACING', 'TRACÉ')}</p>
        <h2>${L('The robot writes your name', 'Le robot écrit votre prénom')}</h2>
        <p class="ws-lead" id="wsTraceLead">${L('Type a first name or draw a shape. The arm reproduces your stroke.', 'Entrez un prénom ou dessinez une forme. Le bras reproduit votre tracé.')}</p>
        <input class="ws-input" id="wsName" type="text" maxlength="14" autocomplete="off" spellcheck="false" value="Aya" aria-label="${L('First name', 'Prénom')}">
        <div class="ws-btns">
          <button type="button" class="btn" id="wsTracePlay">${ICON.play}<span>${L('Replay', 'Rejouer')}</span></button>
          <button type="button" class="btn ghost" id="wsFree" aria-pressed="false">${ICON.pen}<span>${L('Free drawing', 'Dessin libre')}</span></button>
        </div>
        <p class="ws-read" id="wsTraceRead" aria-live="polite"></p>
      </div>
      <div class="ws-view"><canvas id="wsTraceCv" aria-label="${L('Robot arm writing on a sheet of paper', 'Bras robot qui écrit sur une feuille')}"></canvas></div>
    </div>
    <div class="ws-stage" id="wsDiag" role="tabpanel" aria-labelledby="wsTabDiag" hidden>
      <div class="panel ws-panel">
        <p class="step">${L('DIAGNOSTIC', 'DIAGNOSTIC')} <span aria-hidden="true">•</span> <span id="wsRound">01 / 03</span></p>
        <h2>${L('Find the fault', 'Trouvez la panne')}</h2>
        <p class="ws-lead" id="wsDiagLead"></p>
        <div class="ws-btns">
          <button type="button" class="btn" id="wsDiagPlay">${ICON.play}<span>${L('Replay', 'Rejouer')}</span></button>
          <button type="button" class="btn ghost" id="wsHint">${ICON.bulb}<span>${L('Hint', 'Indice')}</span></button>
          <button type="button" class="btn ghost" id="wsNext" hidden>${ICON.next}<span></span></button>
        </div>
        <p class="ws-read" id="wsDiagRead" aria-live="polite"></p>
        <div class="ws-pick" id="wsPick" role="group" aria-label="${L('Choose the faulty joint', 'Choisir l\'articulation en panne')}">
          <button type="button" data-j="0">${L('Joint', 'Articulation')} 1</button><button type="button" data-j="1">${L('Joint', 'Articulation')} 2</button><button type="button" data-j="2">${L('Joint', 'Articulation')} 3</button>
        </div>
      </div>
      <div class="ws-view">
        <canvas id="wsDiagCv" aria-label="${L('Robot arm: planned motion and real motion', 'Bras robot : mouvement prévu et mouvement réel')}"></canvas>
        <div class="ws-legend" aria-hidden="true"><span><i class="dash"></i>${L('Planned position', 'Position prévue')}</span><span><i></i>${L('Real position', 'Position réelle')}</span></div>
      </div>
    </div>`;
  const $ = (id) => document.getElementById(id);

  // ---------- small 3D helpers: a camera and a projection onto a 2D canvas ----------
  const v = (x, y, z) => ({ x, y, z });
  const sub = (a, b) => v(a.x - b.x, a.y - b.y, a.z - b.z), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a, b) => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  const norm = (a) => { const n = Math.hypot(a.x, a.y, a.z) || 1; return v(a.x / n, a.y / n, a.z / n); };
  function camera(eye, target) {          // z is up
    const f = norm(sub(target, eye)), r = norm(cross(f, v(0, 0, 1))), u = cross(r, f);
    return { eye, f, r, u, F: 1, cx: 0, cy: 0 };
  }
  function proj(cam, p) {
    const d = sub(p, cam.eye), z = dot(d, cam.f) || 1e-6;
    return { x: cam.cx + (dot(d, cam.r) / z) * cam.F, y: cam.cy - (dot(d, cam.u) / z) * cam.F, s: cam.F / z };
  }
  function unprojectToTable(cam, sx, sy) {   // the point of the plane z = 0 under a screen pixel
    const dx = (sx - cam.cx) / cam.F, dy = -(sy - cam.cy) / cam.F;
    const dir = v(cam.f.x + cam.r.x * dx + cam.u.x * dy, cam.f.y + cam.r.y * dx + cam.u.y * dy, cam.f.z + cam.r.z * dx + cam.u.z * dy);
    if (Math.abs(dir.z) < 1e-6) return null;
    const t = -cam.eye.z / dir.z; if (t <= 0) return null;
    return v(cam.eye.x + dir.x * t, cam.eye.y + dir.y * t, 0);
  }

  // a canvas that follows its box and the pixel ratio
  function sizer(cv, onResize) {
    const st = { w: 0, h: 0, dpr: 1 };
    const fit = () => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      if (!r.width || !r.height) return;
      st.w = r.width; st.h = r.height; st.dpr = dpr; cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      onResize(st);
    };
    new ResizeObserver(fit).observe(cv);          // it also fires once at the start
    return st;
  }

  // ---------- the arm: base yaw, shoulder, elbow, wrist (all angles in radians) ----------
  // Geometry (scene units): column height H, upper arm A1, forearm A2, wrist-to-tip A3.
  const ORANGE = '#f59e0b', ORANGE_D = '#c2740a', BLUE = '#2f6bff';
  function armPoints(base, yaw, q, dims) {   // q = [shoulder, elbow, wrist], measured from the horizontal, relative
    const { H, A1, A2, A3 } = dims, c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (r, z) => v(base.x + c * r, base.y + s * r, base.z + z);
    const a1 = q[0], a2 = a1 + q[1], a3 = a2 + q[2];
    const r1 = A1 * Math.cos(a1), z1 = H + A1 * Math.sin(a1);
    const r2 = r1 + A2 * Math.cos(a2), z2 = z1 + A2 * Math.sin(a2);
    const r3 = r2 + A3 * Math.cos(a3), z3 = z2 + A3 * Math.sin(a3);
    return [P(0, 0), P(0, H), P(r1, z1), P(r2, z2), P(r3, z3)];   // base, shoulder, elbow, wrist, tip
  }
  // a cylinder between two points, drawn as its projected outline (convex hull of its two end circles), shaded across,
  // with the end that faces the camera drawn on top. Everything on the arm is built from it, like in a CAD render.
  function hull(P) {
    P = P.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), lo = [], up = [];
    for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  const MAT = {
    dark: { side: ['#0f1013', '#4a4e57', '#1a1c20', '#0c0d0f'], cap: '#2b2e34' },
    orange: { side: ['#a4540a', '#ffc15a', '#e8890b', '#9a4d07'], cap: '#f39a12' },
    blue: { side: ['#173fae', '#7fa6ff', '#2f6bff', '#1638a0'], cap: '#3b74ff' },
    white: { side: ['#b9c0cc', '#ffffff', '#e6e9ef', '#aeb5c1'], cap: '#f4f6f9' },
    pen: { side: ['#1638a0', '#6f97ff', '#2f6bff', '#1638a0'], cap: '#2f6bff' }
  };
  function cyl(ctx, cam, a, b, r, mat, opts = {}) {
    const ax = norm(sub(b, a)), ref = Math.abs(ax.z) < 0.9 ? v(0, 0, 1) : v(1, 0, 0), u = norm(cross(ax, ref)), w = cross(ax, u), N = 28;
    const ring = (c) => { const out = []; for (let i = 0; i < N; i++) { const t = (i / N) * Math.PI * 2, cs = Math.cos(t) * r, sn = Math.sin(t) * r; out.push(proj(cam, v(c.x + u.x * cs + w.x * sn, c.y + u.y * cs + w.y * sn, c.z + u.z * cs + w.z * sn))); } return out; };
    const ra = ring(a), rb = ring(b), H = hull(ra.concat(rb)), pa = proj(cam, a), pb = proj(cam, b);
    const M = MAT[mat] || MAT.dark;
    let dx = pb.x - pa.x, dy = pb.y - pa.y; const L = Math.hypot(dx, dy), R = r * (pa.s + pb.s) / 2;
    if (L < R * 0.25) { dx = 1; dy = 0; } else { dx /= L; dy /= L; }
    const mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2, nx = -dy, ny = dx;
    const g = ctx.createLinearGradient(mx - nx * R, my - ny * R, mx + nx * R, my + ny * R);
    g.addColorStop(0, M.side[0]); g.addColorStop(0.32, M.side[1]); g.addColorStop(0.6, M.side[2]); g.addColorStop(1, M.side[3]);
    const poly = (Q) => { ctx.beginPath(); Q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); };
    if (opts.glow) { ctx.fillStyle = opts.glow; ctx.beginPath(); ctx.arc(mx, my, R * 1.7, 0, Math.PI * 2); ctx.fill(); }
    poly(H); ctx.fillStyle = g; ctx.fill();
    if (isDark()) { ctx.strokeStyle = 'rgba(190,205,230,0.3)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    // the visible end: the one whose normal points to the camera
    const ea = dot(sub(cam.eye, a), ax) < 0, cap = ea ? ra : rb, cc = ea ? pa : pb;
    poly(cap); ctx.fillStyle = M.cap; ctx.fill();
    if (opts.face) {            // a joint: black face with a thin coloured rim, like a motor cover
      poly(cap.map((p) => ({ x: cc.x + (p.x - cc.x) * 0.8, y: cc.y + (p.y - cc.y) * 0.8 })));
      const fg = ctx.createRadialGradient(cc.x - R * 0.25, cc.y - R * 0.3, R * 0.05, cc.x, cc.y, R * 0.85);
      fg.addColorStop(0, '#3a3d44'); fg.addColorStop(1, '#101114'); ctx.fillStyle = fg; ctx.fill();
    }
    return { x: cc.x, y: cc.y, R, cx: mx, cy: my };
  }
  const add = (a, b, k = 1) => v(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k);
  function drawBase(ctx, cam, base, rad) {
    const Z = (z) => v(base.x, base.y, base.z + z);
    const sh = proj(cam, base); ctx.fillStyle = 'rgba(15,23,42,0.16)'; ctx.beginPath(); ctx.ellipse(sh.x, sh.y + 4, rad * 1.25 * sh.s, rad * 0.5 * sh.s, 0, 0, Math.PI * 2); ctx.fill();
    cyl(ctx, cam, Z(0), Z(0.035), rad * 0.92, 'orange');
    cyl(ctx, cam, Z(0.035), Z(0.075), rad, 'dark');
    cyl(ctx, cam, Z(0.075), Z(0.1), rad * 0.62, 'orange');
    cyl(ctx, cam, Z(0.1), Z(0.12), rad * 0.55, 'dark');
  }
  // the whole arm. pts: base, shoulder, elbow, wrist, tip; n: normal of the arm plane (the axis of the three joints)
  function drawArm(ctx, cam, pts, yaw, o = {}) {
    const n = v(-Math.sin(yaw), Math.cos(yaw), 0), J = (p, r, half, mat, glow) => cyl(ctx, cam, add(p, n, -half), add(p, n, half), r, mat, { face: true, glow });
    drawBase(ctx, cam, pts[0], o.baseR || 0.22);
    cyl(ctx, cam, add(pts[0], v(0, 0, 1), 0.1), pts[1], 0.075, 'dark');
    // links, then the joint drums over their ends (farthest first)
    cyl(ctx, cam, pts[1], pts[2], 0.062, 'dark');
    cyl(ctx, cam, pts[2], pts[3], 0.055, 'dark');
    if (o.tool) o.tool();
    const glow = o.glow || (() => null), list = [[1, 0.115, 0.095, o.shoulder || 'blue'], [2, 0.1, 0.085, 'orange'], [3, 0.085, 0.075, 'orange']];
    const hits = [];
    list.map((j) => ({ j, d: dot(sub(pts[j[0]], cam.eye), cam.f) })).sort((a, b) => b.d - a.d)
      .forEach(({ j }) => { hits[j[0] - 1] = J(pts[j[0]], j[1], j[2], j[3], glow(j[0] - 1)); });
    return hits;
  }
  function badge(ctx, x, y, n, color, fill) {
    ctx.fillStyle = fill || '#fff'; ctx.strokeStyle = color; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = fill ? '#fff' : color; ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), x, y + 0.5);
  }

  // =====================================================================
  // 1. WORKSHOP · TRACING
  // =====================================================================
  const TR = {
    cv: $('wsTraceCv'), cam: null, st: null,
    base: v(-0.95, 0.3, 0), dims: { H: 0.55, A1: 0.78, A2: 0.8, A3: 0.0 },
    PW: 1.15, PD: 0.72, PEN: 0.3,                    // paper width and depth, pen length below the wrist
    strokes: [], path: [], ink: [], tPath: 0, idx: 0, playing: false, free: false, drawing: null, user: [], tip: null, idleTimer: 0
  };
  TR.ctx = TR.cv.getContext('2d');
  TR.st = sizer(TR.cv, () => { layoutTrace(); drawTrace(); });
  function layoutTrace() {
    const { w, h } = TR.st;
    TR.cam = camera(v(0.05, -2.5, 1.6), v(-0.22, 0.05, 0.28));
    TR.cam.F = Math.min(w * (w < 600 ? 1.25 : 1.05), h * 1.45); TR.cam.cx = w * 0.5; TR.cam.cy = h * (w < 600 ? 0.42 : 0.5);
  }
  // inverse kinematics: pen tip at (x, y, z) with the pen vertical
  function ikPen(x, y, z) {
    const { base, dims } = TR, dx = x - base.x, dy = y - base.y, yaw = Math.atan2(dy, dx);
    const r = Math.hypot(dx, dy), zw = z + TR.PEN - dims.H;     // wrist target in the arm plane, from the shoulder
    let d = Math.hypot(r, zw); const max = dims.A1 + dims.A2 - 1e-3; let rr = r, zz = zw;
    if (d > max) { rr = (r / d) * max; zz = (zw / d) * max; d = max; }
    const c2 = clamp((d * d - dims.A1 * dims.A1 - dims.A2 * dims.A2) / (2 * dims.A1 * dims.A2), -1, 1);
    const q2 = -Math.acos(c2);                                       // elbow up
    const q1 = Math.atan2(zz, rr) - Math.atan2(dims.A2 * Math.sin(q2), dims.A1 + dims.A2 * Math.cos(q2));
    return { yaw, q: [q1, q2, -Math.PI / 2 - q1 - q2] };          // the wrist keeps the pen pointing down
  }
  // text -> one-pixel skeleton -> strokes on the paper
  function textStrokes(text) {
    text = (text || '').trim().slice(0, 14); if (!text) return [];
    const W = 900, Hh = 300, c = document.createElement('canvas'); c.width = W; c.height = Hh;
    const g = c.getContext('2d', { willReadFrequently: true });
    const family = '"Segoe Script", "Brush Script MT", "Snell Roundhand", "Lucida Handwriting", "Apple Chancery", cursive';
    let size = 190; g.font = `${size}px ${family}`;
    const mw = g.measureText(text).width; size = Math.min(190, size * (W * 0.9) / (mw || 1)); g.font = `${size}px ${family}`;
    g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, Hh * 0.55);
    const img = g.getImageData(0, 0, W, Hh).data, bin = new Uint8Array(W * Hh);
    let any = false;
    for (let i = 0; i < W * Hh; i++) if (img[i * 4 + 3] > 110) { bin[i] = 1; any = true; }
    if (!any) return [];
    thin(bin, W, Hh);
    const pts = trace(bin, W, Hh);
    // fit to the paper (keep the aspect), with a margin
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    pts.forEach((s) => s.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
    const sc = Math.min((TR.PW * 0.78) / (x1 - x0 || 1), (TR.PD * 0.62) / (y1 - y0 || 1)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return pts.map((s) => s.map(([x, y]) => v((x - cx) * sc, -(y - cy) * sc, 0)));
  }
  function thin(b, W, H) {   // Zhang-Suen thinning
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : b[y * W + x]);
    let changed = true; const del = [];
    while (changed) {
      changed = false;
      for (let pass = 0; pass < 2; pass++) {
        del.length = 0;
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
          if (!b[y * W + x]) continue;
          const p2 = at(x, y - 1), p3 = at(x + 1, y - 1), p4 = at(x + 1, y), p5 = at(x + 1, y + 1), p6 = at(x, y + 1), p7 = at(x - 1, y + 1), p8 = at(x - 1, y), p9 = at(x - 1, y - 1);
          const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9; if (B < 2 || B > 6) continue;
          const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2]; let A = 0; for (let k = 0; k < 8; k++) if (!seq[k] && seq[k + 1]) A++;
          if (A !== 1) continue;
          if (pass === 0 ? (p2 * p4 * p6 || p4 * p6 * p8) : (p2 * p4 * p8 || p2 * p6 * p8)) continue;
          del.push(y * W + x);
        }
        if (del.length) { changed = true; del.forEach((i) => { b[i] = 0; }); }
      }
    }
  }
  function trace(b, W, H) {   // skeleton pixels -> ordered polylines
    const N = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && b[y * W + x] === 1;
    const deg = (x, y) => N.reduce((n, [dx, dy]) => n + (on(x + dx, y + dy) ? 1 : 0), 0);
    const left = []; for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (b[y * W + x]) left.push([x, y]);
    const strokes = [];
    const walk = (sx, sy) => {
      const s = [[sx, sy]]; b[sy * W + sx] = 2; let x = sx, y = sy, pdx = 0, pdy = 0;
      for (;;) {
        let best = null, bs = -9;
        for (const [dx, dy] of N) if (on(x + dx, y + dy)) { const sc = dx * pdx + dy * pdy - (dx && dy ? 0.3 : 0); if (sc > bs) { bs = sc; best = [dx, dy]; } }
        if (!best) break;
        x += best[0]; y += best[1]; pdx = best[0]; pdy = best[1]; b[y * W + x] = 2; s.push([x, y]);
      }
      return s;
    };
    // endpoints first (natural starts), from left to right, then the closed loops
    for (const pass of [1, 0]) for (const [x, y] of left) {
      if (b[y * W + x] !== 1) continue;
      if (pass && deg(x, y) !== 1) continue;
      const s = walk(x, y); if (s.length > 6) strokes.push(s);
    }
    // join strokes that touch, simplify and smooth
    const out = [];
    strokes.forEach((s) => {
      const k = []; for (let i = 0; i < s.length; i += 3) k.push(s[i]); if (k[k.length - 1] !== s[s.length - 1]) k.push(s[s.length - 1]);
      const sm = k.map((p, i) => { if (i === 0 || i === k.length - 1) return p; const a = k[i - 1], c = k[i + 1]; return [(a[0] + 2 * p[0] + c[0]) / 4, (a[1] + 2 * p[1] + c[1]) / 4]; });
      out.push(sm);
    });
    // order: greedy nearest start, from the left
    const ordered = []; let cur = [-1e9, H / 2];
    while (out.length) {
      let bi = 0, bd = 1e18, rev = false;
      out.forEach((s, i) => { const a = s[0], z = s[s.length - 1], da = (a[0] - cur[0]) ** 2 + (a[1] - cur[1]) ** 2, dz = (z[0] - cur[0]) ** 2 + (z[1] - cur[1]) ** 2; if (da < bd) { bd = da; bi = i; rev = false; } if (dz < bd) { bd = dz; bi = i; rev = true; } });
      const s = out.splice(bi, 1)[0]; if (rev) s.reverse(); ordered.push(s); cur = s[s.length - 1];
    }
    return ordered;
  }
  // strokes -> one timed path for the pen (pen-up travels between strokes)
  function buildPath(strokes) {
    const P = [], UP = 0.07, home = v(-0.2, -0.15, UP);
    let prev = home; P.push({ p: home, down: false });
    strokes.forEach((s) => {
      const a = s[0];
      P.push({ p: v(a.x, a.y, UP), down: false }); P.push({ p: v(a.x, a.y, 0), down: false });
      s.forEach((p) => P.push({ p: v(p.x, p.y, 0), down: true }));
      const z = s[s.length - 1]; P.push({ p: v(z.x, z.y, UP), down: false }); prev = z;
    });
    P.push({ p: home, down: false });
    // cumulative time: drawing is slower than travelling
    let t = 0; P[0].t = 0;
    for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i].p.x - P[i - 1].p.x, P[i].p.y - P[i - 1].p.y, P[i].p.z - P[i - 1].p.z); t += d / (P[i].down ? 0.7 : 1.5); P[i].t = t; }
    void prev; return P;
  }
  function tipAt(t) {
    const P = TR.path; if (!P.length) return { p: v(-0.2, -0.15, 0.07), i: 0 };
    while (TR.idx < P.length - 1 && P[TR.idx + 1].t <= t) TR.idx++;
    const a = P[TR.idx], b = P[Math.min(P.length - 1, TR.idx + 1)], k = b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 1;
    return { p: v(lerp(a.p.x, b.p.x, k), lerp(a.p.y, b.p.y, k), lerp(a.p.z, b.p.z, k)), down: b.down, i: TR.idx };
  }
  function playTrace() {
    TR.strokes = TR.free ? TR.user.filter((s) => s.length > 1) : textStrokes($('wsName').value);
    TR.path = buildPath(TR.strokes); TR.ink = []; TR.idx = 0; TR.tPath = 0; TR.playing = true;
    if (reduce) { TR.ink = TR.strokes.map((s) => s.slice()); TR.tPath = TR.path[TR.path.length - 1].t; TR.playing = false; TR.tip = TR.path[TR.path.length - 1].p; }
    const n = TR.strokes.reduce((a, s) => a + s.length, 0);
    $('wsTraceRead').textContent = TR.strokes.length ? L(`${TR.strokes.length} strokes · ${n} target points · one inverse kinematics per point`, `${TR.strokes.length} traits · ${n} points cibles · une cinématique inverse par point`) : (TR.free ? L('Draw on the sheet first.', 'Dessinez d\'abord sur la feuille.') : '');
    if (TR.free) TR.user = [];
    kick();
  }
  function stepTrace(dt) {
    if (!TR.playing) return;
    TR.tPath += dt;
    const end = TR.path[TR.path.length - 1].t; const tp = tipAt(Math.min(TR.tPath, end));
    if (tp.down) { let s = TR.ink[TR.ink.length - 1]; if (!s || !s.live) { s = []; s.live = true; TR.ink.push(s); } s.push(tp.p); }
    else if (TR.ink.length) TR.ink[TR.ink.length - 1].live = false;
    TR.tip = tp.p;
    if (TR.tPath >= end) TR.playing = false;
  }
  function paperCorners() { const w = TR.PW / 2, d = TR.PD / 2; return [v(-w, -d, 0), v(w, -d, 0), v(w, d, 0), v(-w, d, 0)]; }
  function drawTrace() {
    const { ctx, st, cam } = TR; if (!cam || !st.w) return;
    ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); ctx.clearRect(0, 0, st.w, st.h);
    // the paper, its shadow and its corner marks
    const pc = paperCorners().map((p) => proj(cam, p));
    ctx.save(); ctx.shadowColor = 'rgba(15,23,42,0.22)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#fbfbfa'; ctx.beginPath(); pc.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.lineWidth = 1; ctx.stroke();
    const accent = BLUE;
    ctx.strokeStyle = accent; ctx.lineWidth = 1.6;
    const w = TR.PW / 2 - 0.06, d = TR.PD / 2 - 0.06, m = 0.07;
    [[-w, -d, 1, 1], [w, -d, -1, 1], [w, d, -1, -1], [-w, d, 1, -1]].forEach(([x, y, sx, sy]) => {
      const a = proj(cam, v(x + sx * m, y, 0)), b = proj(cam, v(x, y, 0)), c = proj(cam, v(x, y + sy * m, 0));
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    });
    // what the visitor draws (light), then the ink of the robot
    const line = (s, col, wd) => { if (s.length < 2) return; ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); s.forEach((p, i) => { const q = proj(cam, p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke(); };
    TR.user.forEach((s) => line(s, 'rgba(47,107,255,0.28)', 3));
    TR.ink.forEach((s) => line(s, accent, Math.max(2.2, 3.4 * proj(cam, v(0, 0, 0)).s / 600)));
    // the arm
    const tip = TR.tip || v(-0.2, -0.15, 0.07), k = ikPen(tip.x, tip.y, tip.z), pts = armPoints(TR.base, k.yaw, k.q, TR.dims);
    const penTop = v(pts[3].x, pts[3].y, pts[3].z - 0.02), penTip = v(tip.x, tip.y, tip.z);
    // shadow on the table
    ctx.fillStyle = 'rgba(15,23,42,0.10)'; [pts[2], pts[3]].forEach((p) => { const q = proj(cam, v(p.x + 0.04, p.y + 0.05, 0)); ctx.beginPath(); ctx.ellipse(q.x, q.y, 0.14 * q.s, 0.05 * q.s, 0, 0, Math.PI * 2); ctx.fill(); });
    const down = v(0, 0, -1), g0 = pts[3], g1 = add(g0, down, 0.13), nrm = v(-Math.sin(k.yaw), Math.cos(k.yaw), 0), side = v(Math.cos(k.yaw), Math.sin(k.yaw), 0);
    drawArm(ctx, cam, pts, k.yaw, { shoulder: 'blue', baseR: 0.2, tool: () => {
      cyl(ctx, cam, add(g1, down, -0.02), add(penTip, down, -0.045), 0.022, 'white');          // the pen
      cyl(ctx, cam, add(penTip, down, -0.045), penTip, 0.014, 'pen');
      cyl(ctx, cam, g0, add(g0, down, 0.07), 0.06, 'orange');                                  // the gripper body
      [-1, 1].forEach((sg) => cyl(ctx, cam, add(add(g0, down, 0.06), side, sg * 0.04), add(add(g1, down, 0.01), side, sg * 0.03), 0.018, 'orange'));
      void nrm;
    } });
  }
  // free drawing on the sheet
  function onPaper(e) {
    const r = TR.cv.getBoundingClientRect(), p = unprojectToTable(TR.cam, e.clientX - r.left, e.clientY - r.top);
    if (!p) return null;
    return v(clamp(p.x, -TR.PW / 2 + 0.05, TR.PW / 2 - 0.05), clamp(p.y, -TR.PD / 2 + 0.05, TR.PD / 2 - 0.05), 0);
  }
  TR.cv.addEventListener('pointerdown', (e) => {
    if (!TR.free) return; const p = onPaper(e); if (!p) return;
    e.preventDefault(); TR.cv.setPointerCapture(e.pointerId); clearTimeout(TR.idleTimer);
    if (!TR.playing && TR.ink.length && !TR.user.length) TR.ink = [];
    TR.drawing = [p]; TR.user.push(TR.drawing); kick();
  });
  TR.cv.addEventListener('pointermove', (e) => { if (!TR.drawing) return; const p = onPaper(e); if (!p) return; const l = TR.drawing[TR.drawing.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) > 0.012) { TR.drawing.push(p); kick(); } });
  const endDraw = () => { if (!TR.drawing) return; TR.drawing = null; clearTimeout(TR.idleTimer); TR.idleTimer = setTimeout(() => { if (TR.free && TR.user.length) playTrace(); }, 1100); };
  TR.cv.addEventListener('pointerup', endDraw); TR.cv.addEventListener('pointercancel', endDraw);
  function setFree(on) {
    TR.free = on; $('wsFree').setAttribute('aria-pressed', String(on)); $('wsName').disabled = on;
    TR.cv.classList.toggle('drawable', on); TR.user = [];
    $('wsTraceLead').textContent = on ? L('Draw on the sheet with the mouse or a finger. When you stop, the arm copies your drawing.', 'Dessinez sur la feuille à la souris ou au doigt. Quand vous vous arrêtez, le bras recopie votre dessin.') : L('Type a first name or draw a shape. The arm reproduces your stroke.', 'Entrez un prénom ou dessinez une forme. Le bras reproduit votre tracé.');
    if (on) { TR.ink = []; TR.playing = false; TR.path = []; $('wsTraceRead').textContent = L('Your turn: draw on the sheet.', 'À vous : dessinez sur la feuille.'); kick(); } else playTrace();
  }
  $('wsTracePlay').addEventListener('click', () => { if (TR.free && !TR.user.length && TR.strokes.length) { TR.user = TR.strokes.map((s) => s.slice()); } playTrace(); });
  $('wsFree').addEventListener('click', () => setFree(!TR.free));
  { let t = 0; $('wsName').addEventListener('input', () => { clearTimeout(t); t = setTimeout(playTrace, 450); }); }
  $('wsName').addEventListener('keydown', (e) => { if (e.key === 'Enter') playTrace(); });

  // =====================================================================
  // 2. DIAGNOSTIC · FIND THE FAULT
  // =====================================================================
  const FAULTS = [
    { kind: 'stuck', lead: ['A joint is blocked. Replay the motion, then click the joint at fault.', 'Une articulation est bloquée. Rejouez le mouvement, puis cliquez sur l\'articulation en cause.'],
      hint: ['A blocked joint does not turn at all. Careful: if a joint is wrong, every segment after it is shifted too. Compare the angle at each joint, not the position of the tool.', 'Une articulation bloquée ne tourne pas du tout. Attention : si une articulation se trompe, tous les segments après elle sont décalés aussi. Comparez l\'angle à chaque articulation, pas la position de l\'outil.'] },
    { kind: 'slip', lead: ['A gearbox is slipping: one joint only does part of its motion. Find it.', 'Un réducteur patine : une articulation ne fait qu\'une partie de son mouvement. Trouvez-la.'],
      hint: ['The faulty joint turns in the right direction, but not far enough. Look at the angle between two segments, joint by joint, from the base.', 'L\'articulation en panne tourne dans le bon sens, mais pas assez. Regardez l\'angle entre deux segments, articulation par articulation, depuis la base.'] },
    { kind: 'rev', lead: ['After a repair, a motor was wired backwards. Which joint turns the wrong way?', 'Après une réparation, un moteur a été câblé à l\'envers. Quelle articulation tourne dans le mauvais sens ?'],
      hint: ['Watch the motion from the start: one joint leaves its starting angle in the opposite direction of the planned one.', 'Observez le mouvement depuis le début : une articulation quitte son angle de départ dans le sens opposé à celui prévu.'] }
  ];
  const DG = {
    cv: $('wsDiagCv'), st: null, cam: null,
    base: v(0, 0, 0), dims: { H: 0.55, A1: 0.6, A2: 0.62, A3: 0.38 }, yaw: 0.32,
    A: [0.85, -1.25, -0.85], B: [0.38, -0.3, 0.5], round: 0, bad: 0, t: 0, T: 2.4, playing: false, solved: false, score: 0, tries: 0, hits: [], flash: null, picked: null, done: false
  };
  DG.ctx = DG.cv.getContext('2d');
  DG.st = sizer(DG.cv, () => { layoutDiag(); drawDiag(); });
  function layoutDiag() {
    const { w, h } = DG.st;
    DG.cam = camera(v(0.7, -2.6, 1.3), v(0.48, 0.1, 0.74));
    DG.cam.F = Math.min(w * (w < 600 ? 1.2 : 0.95), h * 1.2); DG.cam.cx = w * 0.5; DG.cam.cy = h * (w < 600 ? 0.36 : 0.5);
  }
  const qPlan = (k) => DG.A.map((a, i) => lerp(a, DG.B[i], k));
  function qReal(k) {
    const q = qPlan(k), j = DG.bad, f = FAULTS[DG.round].kind, d = DG.B[j] - DG.A[j];
    if (f === 'stuck') q[j] = DG.A[j];
    else if (f === 'slip') q[j] = DG.A[j] + d * 0.35 * k;
    else q[j] = DG.A[j] - d * k * 0.85;
    return q;
  }
  function newRound(r) {
    DG.round = r; DG.solved = false; DG.picked = null; DG.tries = 0; DG.flash = null;
    let b; do { b = Math.floor(Math.random() * 3); } while (r > 0 && b === DG.bad && Math.random() < 0.7); DG.bad = b;
    $('wsRound').textContent = `0${r + 1} / 0${FAULTS.length}`;
    $('wsDiagLead').textContent = L(...FAULTS[r].lead);
    $('wsDiagRead').textContent = ''; $('wsDiagRead').className = 'ws-read';
    $('wsNext').hidden = true; $('wsHint').hidden = false;
    [...$('wsPick').children].forEach((b2) => { b2.disabled = false; b2.className = ''; });
    playDiag();
  }
  function playDiag() { DG.t = reduce ? DG.T : 0; DG.playing = !reduce; kick(); }
  function stepDiag(dt) { if (!DG.playing) return; DG.t += dt; if (DG.t >= DG.T + 0.6) { DG.t = DG.T + 0.6; DG.playing = false; } }
  function drawDiag() {
    const { ctx, st, cam } = DG; if (!cam || !st.w) return;
    ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); ctx.clearRect(0, 0, st.w, st.h);
    const k = smooth(clamp(DG.t / DG.T, 0, 1));
    const plan = armPoints(DG.base, DG.yaw, qPlan(k), DG.dims), real = armPoints(DG.base, DG.yaw, qReal(k), DG.dims);
    const accent = BLUE;
    // planned path of the tool (dashed, with an arrow at the end)
    ctx.setLineDash([6, 6]); ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const p = proj(cam, armPoints(DG.base, DG.yaw, qPlan(smooth(i / 40)), DG.dims)[4]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
    ctx.stroke(); ctx.setLineDash([]);
    { const a = proj(cam, armPoints(DG.base, DG.yaw, qPlan(smooth(0.96)), DG.dims)[4]), b = proj(cam, armPoints(DG.base, DG.yaw, qPlan(1), DG.dims)[4]), an = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - 12 * Math.cos(an - 0.45), b.y - 12 * Math.sin(an - 0.45)); ctx.lineTo(b.x - 12 * Math.cos(an + 0.45), b.y - 12 * Math.sin(an + 0.45)); ctx.closePath(); ctx.fill(); }
    // shadow and base
    ctx.fillStyle = 'rgba(15,23,42,0.13)'; { const q = proj(cam, v(real[2].x, real[2].y + 0.05, 0)); ctx.beginPath(); ctx.ellipse(q.x, q.y, 0.25 * q.s, 0.06 * q.s, 0, 0, Math.PI * 2); ctx.fill(); }
    const glow = (j) => (DG.flash && DG.flash.j === j ? (DG.flash.ok ? 'rgba(22,163,74,0.35)' : 'rgba(220,38,38,0.3)') : null);
    const hits = drawArm(ctx, cam, real, DG.yaw, { shoulder: 'blue', baseR: 0.26, glow, tool: () => {
      const d = norm(sub(real[4], real[3])), n = v(-Math.sin(DG.yaw), Math.cos(DG.yaw), 0), pr = cross(n, d), g1 = add(real[3], d, 0.2);
      [-1, 1].forEach((sg) => cyl(ctx, cam, add(g1, pr, sg * 0.035), add(add(real[4], pr, sg * 0.03), d, 0), 0.016, 'dark'));   // the fingers
      cyl(ctx, cam, real[3], g1, 0.065, 'orange');                                                                          // the gripper body
    } });
    // the planned arm (ghost, dashed) on top
    const ghost = (a, b, w) => { const pa = proj(cam, a), pb = proj(cam, b), lw = w * (pa.s + pb.s) / 2, an = Math.atan2(pb.y - pa.y, pb.x - pa.x), nx = -Math.sin(an) * lw / 2, ny = Math.cos(an) * lw / 2;
      ctx.fillStyle = 'rgba(47,107,255,0.16)'; ctx.beginPath(); ctx.moveTo(pa.x + nx, pa.y + ny); ctx.lineTo(pb.x + nx, pb.y + ny); ctx.lineTo(pb.x - nx, pb.y - ny); ctx.lineTo(pa.x - nx, pa.y - ny); ctx.closePath(); ctx.fill();
      ctx.setLineDash([5, 5]); ctx.strokeStyle = accent; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(pa.x + nx, pa.y + ny); ctx.lineTo(pb.x + nx, pb.y + ny); ctx.moveTo(pa.x - nx, pa.y - ny); ctx.lineTo(pb.x - nx, pb.y - ny); ctx.stroke(); ctx.setLineDash([]); };
    const gj = (p, r) => { const q = proj(cam, p); ctx.fillStyle = 'rgba(47,107,255,0.16)'; ctx.setLineDash([5, 5]); ctx.strokeStyle = accent; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(q.x, q.y, r * q.s, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); };
    if (Math.abs(plan[4].x - real[4].x) + Math.abs(plan[4].z - real[4].z) > 0.01) {
      ghost(plan[1], plan[2], 0.124); ghost(plan[2], plan[3], 0.11); ghost(plan[3], plan[4], 0.12);
      gj(plan[2], 0.1); gj(plan[3], 0.085);
      const tp = proj(cam, plan[4]), t3 = proj(cam, plan[3]), an = Math.atan2(tp.y - t3.y, tp.x - t3.x);   // a gripper outline at the planned tool
      ctx.setLineDash([4, 4]); ctx.strokeStyle = accent; ctx.lineWidth = 1.6; ctx.save(); ctx.translate(tp.x, tp.y); ctx.rotate(an);
      ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(10, -12); ctx.lineTo(10, -5); ctx.lineTo(4, -5); ctx.moveTo(-4, 12); ctx.lineTo(10, 12); ctx.lineTo(10, 5); ctx.lineTo(4, 5); ctx.moveTo(-4, -12); ctx.lineTo(-4, 12); ctx.stroke(); ctx.restore(); ctx.setLineDash([]);
    }
    // numbered badges on the real joints
    hits.forEach((h, j) => {
      const ok = DG.solved && j === DG.bad, wrong = DG.picked != null && DG.picked.includes(j) && j !== DG.bad;
      badge(ctx, h.x + h.R * 0.75, h.y - h.R * 0.75, j + 1, ok ? '#16a34a' : wrong ? '#dc2626' : BLUE, ok ? '#16a34a' : wrong ? '#dc2626' : null);
    });
    DG.hits = hits;
    if (DG.done) {
      ctx.fillStyle = 'rgba(255,255,255,0.0)';
    }
  }
  function pick(j) {
    if (DG.solved || DG.done) return;
    const names = [L('Joint 1 (shoulder)', 'L\'articulation 1 (épaule)'), L('Joint 2 (elbow)', 'L\'articulation 2 (coude)'), L('Joint 3 (wrist)', 'L\'articulation 3 (poignet)')];
    const why = { stuck: L('it stays at its starting angle while the others move.', 'elle reste à son angle de départ pendant que les autres bougent.'), slip: L('it only does about a third of its motion: the gearbox slips.', 'elle ne fait qu\'environ un tiers de son mouvement : le réducteur patine.'), rev: L('it turns the other way: the motor phases are swapped.', 'elle tourne dans l\'autre sens : les phases du moteur sont inversées.') }[FAULTS[DG.round].kind];
    const btn = $('wsPick').children[j], read = $('wsDiagRead');
    DG.flash = { j, ok: j === DG.bad }; DG.picked = (DG.picked || []).concat(j); DG.tries++;
    if (j === DG.bad) {
      DG.solved = true; if (DG.tries === 1) DG.score++;
      btn.className = 'ok';
      read.className = 'ws-read ok'; read.textContent = `${L('Well found!', 'Bien trouvé !')} ${FR ? names[j] : names[j]} ${L('is at fault:', 'est en cause :')} ${why}`;
      $('wsHint').hidden = true; const nx = $('wsNext'); nx.hidden = false;
      nx.querySelector('span').textContent = DG.round < FAULTS.length - 1 ? L('Next fault', 'Panne suivante') : L('See my score', 'Voir mon score');
      nx.focus({ preventScroll: true });
    } else {
      btn.className = 'no'; btn.disabled = true;
      read.className = 'ws-read no'; read.textContent = `${L('Not this one:', 'Pas celle-ci :')} ${names[j]} ${L('follows its setpoint. The segments after a faulty joint are shifted, but their angles are right.', 'suit bien sa consigne. Les segments après une articulation en panne sont décalés, mais leurs angles sont justes.')}`;
      DG.cv.classList.remove('shake'); void DG.cv.offsetWidth; DG.cv.classList.add('shake');
    }
    kick();
  }
  DG.cv.addEventListener('click', (e) => {
    const r = DG.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = -1, bd = 1e9; DG.hits.forEach((h, j) => { const d = Math.hypot(h.x - x, h.y - y); if (d < Math.max(30, h.R * 1.5) && d < bd) { bd = d; best = j; } });
    if (best >= 0) pick(best);
  });
  DG.cv.addEventListener('pointermove', (e) => {
    const r = DG.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    DG.cv.style.cursor = !DG.solved && DG.hits.some((h) => Math.hypot(h.x - x, h.y - y) < Math.max(30, h.R * 1.5)) ? 'pointer' : '';
  });
  $('wsPick').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(+b.dataset.j); });
  $('wsDiagPlay').addEventListener('click', () => { if (DG.done) { DG.done = false; DG.score = 0; newRound(0); } else playDiag(); });
  $('wsHint').addEventListener('click', () => { const r = $('wsDiagRead'); r.className = 'ws-read hint'; r.textContent = L(...FAULTS[DG.round].hint); });
  $('wsNext').addEventListener('click', () => {
    if (DG.round < FAULTS.length - 1) { newRound(DG.round + 1); return; }
    DG.done = true; $('wsNext').hidden = true; $('wsHint').hidden = true;
    $('wsDiagLead').textContent = L(`Diagnosis complete: ${DG.score} / ${FAULTS.length} found at the first try.`, `Diagnostic terminé : ${DG.score} / ${FAULTS.length} trouvées du premier coup.`);
    $('wsDiagRead').className = 'ws-read'; $('wsDiagRead').textContent = L('Press Replay for three new faults.', 'Appuyez sur Rejouer pour trois nouvelles pannes.');
  });

  // ---------- tabs ----------
  const tabs = [$('wsTabTrace'), $('wsTabDiag')], panes = [$('wsTrace'), $('wsDiag')];
  let active = 0;
  function show(i, focus) {
    active = i;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; panes[k].hidden = k !== i; });
    if (focus) tabs[i].focus();
    if (i === 1 && !DG.started) { DG.started = true; newRound(0); }
    if (i === 0) { layoutTrace(); } else layoutDiag();
    kick();
  }
  tabs.forEach((t, k) => t.addEventListener('click', () => show(k)));
  host.querySelector('.ws-tabs').addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); show((active + d + 2) % 2, true); } });
  if (location.hash === '#diagnostic') show(1);

  // ---------- one animation loop, only while the section is on screen ----------
  let raf = 0, last = 0, onScreen = false;
  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (active === 0) { stepTrace(dt); drawTrace(); } else { stepDiag(dt); drawDiag(); }
    if (onScreen && (TR.playing || DG.playing)) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  new IntersectionObserver((en) => { onScreen = en[0].isIntersecting; if (onScreen) kick(); }, { threshold: 0.05 }).observe(host);
  playTrace();
})();
