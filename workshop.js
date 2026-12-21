// workshop.js — the "Workshop" page (workshop.html): two hands-on experiments with the same robot arm.
//   1. The robot writes your name: the text is drawn in a hidden canvas, thinned to a one-pixel skeleton (Zhang-Suen),
//      cut into strokes, and the arm follows them with its inverse kinematics (base yaw + 2-link planar arm + wrist).
//      Everything the robot computes is shown while it draws: joint angles and speeds, tool position, the inverse
//      kinematics step by step with the real numbers, the angles over time, and the program exported as G-code or CSV.
//      The arm lengths, the drawing speed and the text size can be changed to see their effect (points out of reach).
//   2. Diagnostic · Find the fault: a joint misbehaves (blocked, slipping, wired backwards). Replay the motion,
//      compare the real arm with the planned one (dashed) and click the joint at fault. Three rounds.
// Everything is drawn on 2D canvases with a small perspective camera: no library needed.
// The texts are written here in both languages (the page is "ra-own": nav.js does not translate it).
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
  const DEG = 180 / Math.PI;
  const NF = (d) => new Intl.NumberFormat(FR ? 'fr-FR' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const NF0 = NF(0), NF1 = NF(1), NF3 = NF(3);
  const mm = (m) => NF0.format(m * 1000), deg = (r) => NF1.format(r * DEG) + '°';

  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h3.5v15H7zM13.5 4.5H17v15h-3.5z" fill="currentColor"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/></svg>',
    pen: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/><path d="M14 7l3 3"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>'
  };
  const JC = ['#2f6bff', '#f59e0b', '#16a34a', '#db2777'];          // one colour per joint, everywhere on the page
  const JN = [L('J1 · base', 'J1 · base'), L('J2 · shoulder', 'J2 · épaule'), L('J3 · elbow', 'J3 · coude'), L('J4 · wrist', 'J4 · poignet')];
  const slider = (id, label, min, max, step, val, unit) => `
    <label class="ws-sl"><span>${label}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><output id="${id}Out"></output><small>${unit}</small></label>`;

  // ---------- page shell (the h1 and the lead are already in the page) ----------
  host.insertAdjacentHTML('beforeend', `
    <div class="ws-tabs" role="tablist" aria-label="${L('Experiments', 'Expériences')}">
      <button type="button" role="tab" id="wsTabTrace" aria-controls="wsTrace" aria-selected="true">${L('The robot writes your name', 'Le robot écrit votre prénom')}</button>
      <button type="button" role="tab" id="wsTabDiag" aria-controls="wsDiag" aria-selected="false" tabindex="-1">${L('Find the fault', 'Trouvez la panne')}</button>
    </div>
    <div class="ws-stage" id="wsTrace" role="tabpanel" aria-labelledby="wsTabTrace">
      <div class="ws-top">
        <div class="panel ws-panel">
          <p class="step">${L('WORKSHOP', 'ATELIER')} <span aria-hidden="true">•</span> ${L('TRACING', 'TRACÉ')}</p>
          <h2>${L('The robot writes your name', 'Le robot écrit votre prénom')}</h2>
          <p class="ws-lead" id="wsTraceLead"></p>
          <input class="ws-input" id="wsName" type="text" maxlength="14" autocomplete="off" spellcheck="false" value="Aya" aria-label="${L('First name', 'Prénom')}">
          <div class="ws-btns">
            <button type="button" class="btn" id="wsTracePlay"></button>
            <button type="button" class="btn ghost" id="wsFree" aria-pressed="false">${ICON.pen}<span>${L('Free drawing', 'Dessin libre')}</span></button>
          </div>
          <label class="ws-scrub"><span>${L('Progress', 'Avancement')}</span><input type="range" id="wsScrub" min="0" max="1000" step="1" value="0" aria-label="${L('Progress of the drawing', 'Avancement du dessin')}"><output id="wsTime"></output></label>
          <p class="ws-read" id="wsTraceRead" aria-live="polite"></p>
          <details class="ws-set" open>
            <summary>${L('Robot settings', 'Réglages du robot')}</summary>
            ${slider('wsL1', L('Upper arm L1', 'Bras L1'), 400, 1000, 10, 780, 'mm')}
            ${slider('wsL2', L('Forearm L2', 'Avant-bras L2'), 400, 1000, 10, 800, 'mm')}
            ${slider('wsV', L('Drawing speed', 'Vitesse de tracé'), 100, 1500, 50, 700, 'mm/s')}
            ${slider('wsSize', L('Text size', 'Taille du texte'), 30, 100, 1, 78, L('% of the sheet', '% de la feuille'))}
            <button type="button" class="ws-reset" id="wsReset">${L('Default values', 'Valeurs par défaut')}</button>
          </details>
        </div>
        <div class="ws-view"><canvas id="wsTraceCv" aria-label="${L('Robot arm writing on a sheet of paper, with its joint angles', 'Bras robot qui écrit sur une feuille, avec les angles de ses articulations')}"></canvas></div>
      </div>
      <div class="ws-data">
        <section class="ws-card">
          <h3>${L('Live parameters', 'Paramètres en direct')}</h3>
          <table class="ws-live">
            <thead><tr><th>${L('Joint', 'Articulation')}</th><th>${L('Angle', 'Angle')}</th><th>${L('Speed', 'Vitesse')}</th></tr></thead>
            <tbody>${JN.map((n, i) => `<tr><th><i style="background:${JC[i]}"></i>${n}</th><td id="wsA${i}"></td><td id="wsW${i}"></td></tr>`).join('')}</tbody>
          </table>
          <dl class="ws-kv" id="wsKv"></dl>
        </section>
        <section class="ws-card">
          <h3>${L('The computation, step by step', 'Le calcul, pas à pas')}</h3>
          <p class="ws-note">${L('Inverse kinematics: from the pen position to the four joint angles, for the point being drawn now.', 'Cinématique inverse : de la position du stylo aux quatre angles des articulations, pour le point dessiné en ce moment.')}</p>
          <ol class="ws-calc" id="wsCalc"></ol>
        </section>
        <section class="ws-card ws-wide">
          <h3>${L('Joint angles over time', 'Angles des articulations dans le temps')}</h3>
          <p class="ws-note">${L('Each curve is the setpoint sent to one motor. The shaded bands are the moments the pen touches the paper. Click on the graph to go to that moment.', 'Chaque courbe est la consigne envoyée à un moteur. Les bandes grisées sont les moments où le stylo touche la feuille. Cliquez sur le graphique pour aller à ce moment.')}</p>
          <div class="ws-legend2">${JN.map((n, i) => `<span><i style="background:${JC[i]}"></i>${n}</span>`).join('')}</div>
          <canvas class="ws-plot" id="wsPlot" aria-label="${L('Graph of the four joint angles over time', 'Graphique des quatre angles au cours du temps')}"></canvas>
        </section>
        <section class="ws-card ws-wide">
          <h3>${L('Export the program', 'Exporter le programme')}</h3>
          <p class="ws-note" id="wsExNote"></p>
          <div class="ws-extabs" role="group" aria-label="${L('Format', 'Format')}">
            <button type="button" data-f="gcode" aria-pressed="true">G-code</button>
            <button type="button" data-f="csv" aria-pressed="false">${L('Joint angles (CSV)', 'Angles articulaires (CSV)')}</button>
          </div>
          <textarea class="ws-code" id="wsCode" readonly spellcheck="false" aria-label="${L('Generated program', 'Programme généré')}"></textarea>
          <div class="ws-btns">
            <button type="button" class="btn ghost" id="wsCopy">${ICON.copy}<span>${L('Copy', 'Copier')}</span></button>
            <button type="button" class="btn ghost" id="wsDl">${ICON.down}<span>${L('Download', 'Télécharger')}</span></button>
          </div>
        </section>
      </div>
    </div>
    <div class="ws-stage" id="wsDiag" role="tabpanel" aria-labelledby="wsTabDiag" hidden>
      <div class="ws-top">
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
      </div>
    </div>`);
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
  // scene units are metres: the sheet is about A0 (1150 × 720 mm), the arm is a small industrial arm
  const DEF = { A1: 0.78, A2: 0.8, v: 0.7, size: 78 };
  const TR = {
    cv: $('wsTraceCv'), cam: null, st: null,
    base: v(-0.95, 0.3, 0), dims: { H: 0.55, A1: DEF.A1, A2: DEF.A2, A3: 0.0 },
    PW: 1.15, PD: 0.72, PEN: 0.3, UP: 0.07, VT: 1.5,        // sheet width and depth, pen length below the wrist, pen-up height, travel speed
    vDraw: DEF.v, size: DEF.size,
    strokes: [], path: [], samples: [], bad: [], tPath: 0, playing: false, free: false, drawing: null, user: [], idleTimer: 0, fmt: 'gcode'
  };
  TR.ctx = TR.cv.getContext('2d');
  TR.st = sizer(TR.cv, () => { layoutTrace(); drawTrace(); });
  function layoutTrace() {
    const { w, h } = TR.st;
    TR.cam = camera(v(0.05, -2.5, 1.6), v(-0.22, 0.05, 0.28));
    const narrow = w < 600;
    TR.cam.F = narrow ? Math.min(w * 0.92, h * 1.12) : Math.min(w * 1.05, h * 1.45); TR.cam.cx = w * (narrow ? 0.57 : 0.5); TR.cam.cy = h * (narrow ? 0.47 : 0.5);
  }
  // inverse kinematics: pen tip at (x, y, z) with the pen vertical. Returns the angles and every intermediate value.
  function ikPen(x, y, z) {
    const { base, dims } = TR, { A1, A2, H } = dims, dx = x - base.x, dy = y - base.y, yaw = Math.atan2(dy, dx);
    const r = Math.hypot(dx, dy), zw = z + TR.PEN - H;          // wrist target in the arm plane, from the shoulder
    const d = Math.hypot(r, zw), max = A1 + A2, min = Math.abs(A1 - A2), ok = d <= max - 1e-4 && d >= min + 1e-4;
    const dd = clamp(d, min + 1e-4, max - 1e-4), rr = d ? (r / d) * dd : dd, zz = d ? (zw / d) * dd : 0;
    const c2 = clamp((dd * dd - A1 * A1 - A2 * A2) / (2 * A1 * A2), -1, 1);
    const q2 = -Math.acos(c2);                                         // elbow up
    const q1 = Math.atan2(zz, rr) - Math.atan2(A2 * Math.sin(q2), A1 + A2 * Math.cos(q2));
    return { yaw, q: [q1, q2, -Math.PI / 2 - q1 - q2], dx, dy, r, zw, d, max, min, ok, c2 };   // the wrist keeps the pen pointing down
  }
  const angles = (k) => [k.yaw, k.q[0], k.q[1], k.q[2]];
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
    // fit to the paper (keep the aspect): the text size is a share of the sheet
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    pts.forEach((s) => s.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
    const k = TR.size / 100, sc = Math.min((TR.PW * k) / (x1 - x0 || 1), (TR.PD * k * 0.8) / (y1 - y0 || 1)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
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
    const deg2 = (x, y) => N.reduce((n, [dx, dy]) => n + (on(x + dx, y + dy) ? 1 : 0), 0);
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
      if (pass && deg2(x, y) !== 1) continue;
      const s = walk(x, y); if (s.length > 6) strokes.push(s);
    }
    // simplify and smooth
    const out = [];
    strokes.forEach((s) => {
      const k = []; for (let i = 0; i < s.length; i += 3) k.push(s[i]); if (k[k.length - 1] !== s[s.length - 1]) k.push(s[s.length - 1]);
      out.push(k.map((p, i) => { if (i === 0 || i === k.length - 1) return p; const a = k[i - 1], c = k[i + 1]; return [(a[0] + 2 * p[0] + c[0]) / 4, (a[1] + 2 * p[1] + c[1]) / 4]; }));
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
  const HOME = () => v(-0.2, -0.15, TR.UP);
  // strokes -> one timed path for the pen (pen-up travels between strokes). Each node: p, down (the segment that ends here is drawn), stroke index
  function buildPath() {
    const P = [{ p: HOME(), down: false, s: -1 }], UP = TR.UP;
    TR.strokes.forEach((st, si) => {
      const a = st[0], z = st[st.length - 1];
      P.push({ p: v(a.x, a.y, UP), down: false, s: si }); P.push({ p: v(a.x, a.y, 0), down: false, s: si });
      st.forEach((p, i) => P.push({ p: v(p.x, p.y, 0), down: i > 0, s: si }));
      P.push({ p: v(z.x, z.y, UP), down: false, s: si });
    });
    P.push({ p: HOME(), down: false, s: -1 });
    let t = 0, len = 0; P[0].t = 0; P[0].len = 0;
    for (let i = 1; i < P.length; i++) {
      const d = Math.hypot(P[i].p.x - P[i - 1].p.x, P[i].p.y - P[i - 1].p.y, P[i].p.z - P[i - 1].p.z);
      t += d / (P[i].down ? TR.vDraw : TR.VT); if (P[i].down) len += d; P[i].t = t; P[i].len = len;
    }
    TR.path = P;
  }
  const endT = () => (TR.path.length ? TR.path[TR.path.length - 1].t : 0);
  function seg(t) {   // index i of the segment P[i] -> P[i+1] that contains the time t (binary search)
    const P = TR.path; let a = 0, b = P.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (P[m].t <= t) a = m; else b = m; }
    return a;
  }
  function tipAt(t) {
    const P = TR.path; if (P.length < 2) return { p: HOME(), down: false, i: 0, k: 0 };
    t = clamp(t, 0, endT()); const i = seg(t), a = P[i], b = P[i + 1], k = b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 1;
    return { p: v(lerp(a.p.x, b.p.x, k), lerp(a.p.y, b.p.y, k), lerp(a.p.z, b.p.z, k)), down: b.down, i, k, s: b.s, len: a.len + (b.down ? (b.len - a.len) * k : 0) };
  }
  // the ink on the paper at time t: every drawn segment before t, the last one cut where the pen is
  function inkAt(t) {
    const P = TR.path, ink = []; if (P.length < 2) return ink;
    const tp = tipAt(t); let cur = null;
    for (let i = 1; i <= tp.i + 1 && i < P.length; i++) {
      if (!P[i].down) { cur = null; continue; }
      if (!cur) { cur = [P[i - 1].p]; ink.push(cur); }
      cur.push(i === tp.i + 1 ? tp.p : P[i].p);
    }
    return ink;
  }
  // samples of the four angles over time, for the graph and the speeds; points out of reach; the exported program
  function analyse() {
    const T = endT(), S = 700; TR.samples = [];
    for (let i = 0; i <= S; i++) { const t = (T * i) / S, tp = tipAt(t); TR.samples.push({ t, a: angles(ikPen(tp.p.x, tp.p.y, tp.p.z)), down: tp.down }); }
    TR.bad = []; TR.strokes.forEach((s) => s.forEach((p) => { if (!ikPen(p.x, p.y, 0).ok) TR.bad.push(p); }));
    TR.code = null; writeCode();
  }
  function rebuild(keepProgress) {
    const T0 = endT(), f = T0 ? TR.tPath / T0 : 0;
    buildPath(); analyse();
    TR.tPath = keepProgress ? f * endT() : 0;
  }
  function newDrawing() {
    TR.strokes = TR.free ? TR.user.filter((s) => s.length > 1).map((s) => s.slice()) : textStrokes($('wsName').value);
    rebuild(false);
    if (reduce) { TR.tPath = endT(); TR.playing = false; } else TR.playing = TR.strokes.length > 0;
    if (TR.free) TR.user = [];
    kick();
  }
  function stepTrace(dt) {
    if (!TR.playing) return;
    TR.tPath += dt;
    if (TR.tPath >= endT()) { TR.tPath = endT(); TR.playing = false; }
  }
  function playBtn() {
    const b = $('wsTracePlay'), end = TR.tPath >= endT() - 1e-6;
    b.innerHTML = TR.playing ? `${ICON.pause}<span>${L('Pause', 'Pause')}</span>` : `${ICON.play}<span>${end ? L('Draw again', 'Redessiner') : TR.tPath > 0 ? L('Resume', 'Reprendre') : L('Draw', 'Dessiner')}</span>`;
  }

  // ---------- the scene ----------
  function paperCorners() { const w = TR.PW / 2, d = TR.PD / 2; return [v(-w, -d, 0), v(w, -d, 0), v(w, d, 0), v(-w, d, 0)]; }
  function tag(ctx, x, y, text, color) {   // a small label with the value of an angle
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace'; const w = ctx.measureText(text).width + 14, h = 20;
    ctx.fillStyle = isDark() ? 'rgba(20,22,27,0.88)' : 'rgba(255,255,255,0.92)'; ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 0.5);
  }
  function drawTrace() {
    const { ctx, st, cam } = TR; if (!cam || !st.w) return;
    ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); ctx.clearRect(0, 0, st.w, st.h);
    const tp = tipAt(TR.tPath), tip = TR.path.length ? tp.p : HOME();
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
    // the limit of reach of the pen on the table (the wrist can not be farther than L1 + L2 from the shoulder)
    { const zw = TR.PEN - TR.dims.H, R = Math.sqrt(Math.max(0, (TR.dims.A1 + TR.dims.A2) ** 2 - zw * zw)), b = TR.base;
      ctx.setLineDash([7, 6]); ctx.strokeStyle = 'rgba(220,38,38,0.75)'; ctx.lineWidth = 1.6; ctx.beginPath();
      let lab = null;
      for (let i = 0; i <= 90; i++) { const a = -1.25 + (2.5 * i) / 90, q = proj(cam, v(b.x + R * Math.cos(a), b.y + R * Math.sin(a), 0)); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); if (i === 22) lab = q; }
      ctx.stroke(); ctx.setLineDash([]);
      if (lab) { ctx.font = '600 11px system-ui, sans-serif'; ctx.fillStyle = 'rgba(220,38,38,0.9)'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(L('limit of reach', 'limite d\'atteinte'), lab.x + 6, lab.y + 4); } }
    // what the visitor draws (light), then the ink of the robot, then the points it can not reach
    const line = (s, col, wd) => { if (s.length < 2) return; ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); s.forEach((p, i) => { const q = proj(cam, p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke(); };
    TR.user.forEach((s) => line(s, 'rgba(47,107,255,0.28)', 3));
    if (!TR.free || !TR.user.length) TR.strokes.forEach((s) => line(s, 'rgba(47,107,255,0.10)', 3));        // the planned path, faint
    inkAt(TR.tPath).forEach((s) => line(s, accent, Math.max(2.2, 3.4 * proj(cam, v(0, 0, 0)).s / 600)));
    ctx.fillStyle = '#dc2626'; TR.bad.forEach((p) => { const q = proj(cam, p); ctx.beginPath(); ctx.arc(q.x, q.y, 2.2, 0, Math.PI * 2); ctx.fill(); });
    // the arm
    const k = ikPen(tip.x, tip.y, tip.z), pts = armPoints(TR.base, k.yaw, k.q, TR.dims);
    const penTip = v(tip.x, tip.y, tip.z);
    ctx.fillStyle = 'rgba(15,23,42,0.10)'; [pts[2], pts[3]].forEach((p) => { const q = proj(cam, v(p.x + 0.04, p.y + 0.05, 0)); ctx.beginPath(); ctx.ellipse(q.x, q.y, 0.14 * q.s, 0.05 * q.s, 0, 0, Math.PI * 2); ctx.fill(); });
    const down = v(0, 0, -1), g0 = pts[3], g1 = add(g0, down, 0.13), side = v(Math.cos(k.yaw), Math.sin(k.yaw), 0);
    const hits = drawArm(ctx, cam, pts, k.yaw, { shoulder: 'blue', baseR: 0.2, glow: () => (k.ok ? null : 'rgba(220,38,38,0.28)'), tool: () => {
      cyl(ctx, cam, add(g1, down, -0.02), add(penTip, down, -0.045), 0.022, 'white');          // the pen
      cyl(ctx, cam, add(penTip, down, -0.045), penTip, 0.014, 'pen');
      cyl(ctx, cam, g0, add(g0, down, 0.07), 0.06, 'orange');                                  // the gripper body
      [-1, 1].forEach((sg) => cyl(ctx, cam, add(add(g0, down, 0.06), side, sg * 0.04), add(add(g1, down, 0.01), side, sg * 0.03), 0.018, 'orange'));
    } });
    // the value of each angle next to its joint
    const a = angles(k), b0 = proj(cam, pts[0]);
    tag(ctx, b0.x - 0.34 * b0.s, b0.y + 0.02 * b0.s, `θ1 ${deg(a[0])}`, JC[0]);
    hits.forEach((h, j) => { if (h) tag(ctx, h.x + (j === 0 ? -1 : 1) * (h.R + 44), h.y - h.R - 6, `θ${j + 2} ${deg(a[j + 1])}`, JC[j + 1]); });
    // the pen tip: a cross with its coordinates
    const pt = proj(cam, penTip);
    ctx.strokeStyle = tp.down ? accent : '#64748b'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2); ctx.moveTo(pt.x - 11, pt.y); ctx.lineTo(pt.x + 11, pt.y); ctx.moveTo(pt.x, pt.y - 11); ctx.lineTo(pt.x, pt.y + 11); ctx.stroke();
    updateData(k, tp);
  }

  // ---------- the panels: live values, the computation, the graph ----------
  function updateData(k, tp) {
    const a = angles(k), T = endT(), t = clamp(TR.tPath, 0, T), e = 0.02;
    // speeds by finite difference over 20 ms
    const t0 = Math.max(0, t - e), t1 = Math.min(T, t0 + e), p0 = tipAt(t0).p, p1 = tipAt(t1).p, k0 = ikPen(p0.x, p0.y, p0.z), k1 = ikPen(p1.x, p1.y, p1.z), a0 = angles(k0), a1 = angles(k1), dt = t1 - t0 || 1;
    a.forEach((ang, i) => { $('wsA' + i).textContent = deg(ang); $('wsW' + i).textContent = NF0.format(((a1[i] - a0[i]) / dt) * DEG) + ' °/s'; });
    const vTip = Math.hypot(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z) / dt;
    const nPts = TR.strokes.reduce((n, s) => n + s.length, 0), doneStrokes = tp.s >= 0 ? tp.s + (tp.down ? 1 : 0) : (t >= T && T ? TR.strokes.length : 0);
    const tip = tp.p, rows = [
      [L('Pen tip (x, y, z), base frame', 'Pointe du stylo (x, y, z), repère base'), `${mm(tip.x - TR.base.x)} ; ${mm(tip.y - TR.base.y)} ; ${mm(tip.z)} mm`],
      [L('Pen', 'Stylo'), tp.down ? L('down, drawing', 'posé, il trace') : L('up, moving', 'levé, déplacement')],
      [L('Tool speed', 'Vitesse de la pointe'), `${NF0.format(vTip * 1000)} mm/s`],
      [L('Reach used', 'Allonge utilisée'), `${NF0.format((k.d / k.max) * 100)} %${k.ok ? '' : ' · ' + L('OUT OF REACH', 'HORS D\'ATTEINTE')}`],
      [L('Stroke', 'Trait'), `${Math.min(doneStrokes, TR.strokes.length)} / ${TR.strokes.length}`],
      [L('Ink drawn', 'Encre tracée'), `${mm(tp.len || 0)} / ${mm(TR.path.length ? TR.path[TR.path.length - 1].len : 0)} mm`],
      [L('Target points', 'Points cibles'), `${nPts} · ${L('one inverse kinematics each', 'une cinématique inverse chacun')}`],
      [L('Time', 'Temps'), `${NF1.format(t)} / ${NF1.format(T)} s`]
    ];
    $('wsKv').innerHTML = rows.map(([kk, vv], i) => `<div${i === 3 && !k.ok ? ' class="bad"' : ''}><dt>${kk}</dt><dd>${vv}</dd></div>`).join('');
    $('wsKv').classList.toggle('bad', !k.ok);
    // the computation with the numbers of now
    const { A1, A2, H } = TR.dims, f = (x) => mm(x), q = k.q, P = TR.PEN;
    const okTxt = k.ok ? `<b class="ok">✓ ${L('reachable', 'atteignable')}</b>` : `<b class="no">✗ ${L('out of reach: the arm stretches as far as it can', 'hors d\'atteinte : le bras s\'étire au maximum')}</b>`;
    $('wsCalc').innerHTML = [
      [L('Base', 'Base'), `θ1 = atan2(Δy, Δx) = atan2(${f(k.dy)}, ${f(k.dx)}) = <b style="color:${JC[0]}">${deg(k.yaw)}</b>`],
      [L('Distance on the table', 'Distance sur la table'), `r = √(Δx² + Δy²) = <b>${f(k.r)} mm</b>`],
      [L('Wrist height from the shoulder', 'Hauteur du poignet / épaule'), `z′ = z + ${L('pen', 'stylo')} − H = ${f(tp.p.z)} + ${f(P)} − ${f(H)} = <b>${f(k.zw)} mm</b>`],
      [L('Shoulder to wrist', 'Épaule → poignet'), `d = √(r² + z′²) = <b>${f(k.d)} mm</b> &nbsp;(${f(k.min)} ≤ d ≤ L1 + L2 = ${f(k.max)}) ${okTxt}`],
      [L('Elbow, law of cosines', 'Coude, loi des cosinus'), `cos θ3 = (d² − L1² − L2²) / (2·L1·L2) = ${NF3.format(k.c2)} → θ3 = −acos(…) = <b style="color:${JC[2]}">${deg(q[1])}</b>`],
      [L('Shoulder', 'Épaule'), `θ2 = atan2(z′, r) − atan2(L2·sin θ3, L1 + L2·cos θ3) = <b style="color:${JC[1]}">${deg(q[0])}</b>`],
      [L('Wrist, pen kept vertical', 'Poignet, stylo vertical'), `θ4 = −90° − θ2 − θ3 = <b style="color:${JC[3]}">${deg(q[2])}</b>`]
    ].map(([h, body]) => `<li><span>${h}</span><code>${body}</code></li>`).join('') + `<li class="dims"><span>${L('With', 'Avec')}</span><code>L1 = ${f(A1)} mm, L2 = ${f(A2)} mm, H = ${f(H)} mm, ${L('pen', 'stylo')} = ${f(P)} mm</code></li>`;
    // progress
    const sc = $('wsScrub'); if (document.activeElement !== sc || TR.playing) sc.value = String(T ? Math.round((t / T) * 1000) : 0);
    $('wsTime').textContent = `${NF1.format(t)} s`;
    playBtn(); drawPlot();
  }

  const PL = { cv: $('wsPlot') }; PL.ctx = PL.cv.getContext('2d'); PL.st = sizer(PL.cv, () => drawPlot());
  function drawPlot() {
    const { ctx, st } = PL; if (!st.w) return;
    ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); ctx.clearRect(0, 0, st.w, st.h);
    const S = TR.samples, T = endT(); if (S.length < 2 || !T) return;
    let lo = 1e9, hi = -1e9; S.forEach((s) => s.a.forEach((x) => { lo = Math.min(lo, x * DEG); hi = Math.max(hi, x * DEG); }));
    const pad = (hi - lo) * 0.08 + 2; lo -= pad; hi += pad;
    const ml = 46, mr = 10, mt = 8, mb = 24, W = st.w - ml - mr, Hh = st.h - mt - mb, X = (t) => ml + (t / T) * W, Y = (d) => mt + (1 - (d - lo) / (hi - lo)) * Hh;
    const muted = css('--muted', '#64748b'), grid = isDark() ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
    // pen-down bands
    ctx.fillStyle = isDark() ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
    for (let i = 0; i < S.length - 1; i++) if (S[i + 1].down) ctx.fillRect(X(S[i].t), mt, X(S[i + 1].t) - X(S[i].t) + 0.5, Hh);
    // grid and axes
    ctx.font = '11px ui-monospace, Menlo, monospace'; ctx.fillStyle = muted; ctx.strokeStyle = grid; ctx.lineWidth = 1; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    const stepD = [10, 20, 30, 45, 60, 90].find((s) => (hi - lo) / s <= 6) || 90;
    for (let d = Math.ceil(lo / stepD) * stepD; d <= hi; d += stepD) { ctx.beginPath(); ctx.moveTo(ml, Y(d)); ctx.lineTo(ml + W, Y(d)); ctx.stroke(); ctx.fillText(d + '°', ml - 6, Y(d)); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const stepT = [0.5, 1, 2, 5, 10, 20, 30, 60].find((s) => T / s <= 10) || 60;
    for (let t = 0; t <= T + 1e-9; t += stepT) ctx.fillText(NF(stepT < 1 ? 1 : 0).format(t) + ' s', X(t), mt + Hh + 6);
    // the four curves
    for (let j = 0; j < 4; j++) { ctx.strokeStyle = JC[j]; ctx.lineWidth = 1.8; ctx.beginPath(); S.forEach((s, i) => (i ? ctx.lineTo(X(s.t), Y(s.a[j] * DEG)) : ctx.moveTo(X(s.t), Y(s.a[j] * DEG)))); ctx.stroke(); }
    // now
    const x = X(clamp(TR.tPath, 0, T)); ctx.strokeStyle = css('--text', '#111'); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, mt); ctx.lineTo(x, mt + Hh); ctx.stroke();
    PL.box = { ml, W };
  }
  const plotSeek = (e) => { if (!PL.box) return; const r = PL.cv.getBoundingClientRect(), f = clamp((e.clientX - r.left - PL.box.ml) / PL.box.W, 0, 1); TR.playing = false; TR.tPath = f * endT(); kick(); };
  PL.cv.addEventListener('pointerdown', (e) => { PL.cv.setPointerCapture(e.pointerId); PL.drag = true; plotSeek(e); });
  PL.cv.addEventListener('pointermove', (e) => { if (PL.drag) plotSeek(e); });
  PL.cv.addEventListener('pointerup', () => { PL.drag = false; }); PL.cv.addEventListener('pointercancel', () => { PL.drag = false; });

  // ---------- the exported program ----------
  function writeCode() {
    const P = TR.path, name = TR.free ? L('free drawing', 'dessin libre') : ($('wsName').value || '').trim(), sx = (x) => NF1f(x + TR.PW / 2), sy = (y) => NF1f(y + TR.PD / 2);
    const g = [`; Robotics Atlas · ${L('workshop', 'atelier')} · "${name}"`, `; ${L('units: mm, origin: lower-left corner of the sheet', 'unités : mm, origine : coin inférieur gauche de la feuille')} (${mm(TR.PW)} × ${mm(TR.PD)} mm)`, 'G21 ; mm', 'G90 ; ' + L('absolute coordinates', 'coordonnées absolues'), `G0 Z${NF1f(TR.UP)} ; ${L('pen up', 'stylo levé')}`];
    const F = Math.round(TR.vDraw * 60000);
    TR.strokes.forEach((s, i) => {
      g.push(`; ${L('stroke', 'trait')} ${i + 1} / ${TR.strokes.length}`, `G0 X${sx(s[0].x)} Y${sy(s[0].y)}`, `G1 Z0 F3000 ; ${L('pen down', 'stylo posé')}`);
      s.slice(1).forEach((p, k) => g.push(`G1 X${sx(p.x)} Y${sy(p.y)}${k === 0 ? ' F' + F : ''}`));
      g.push(`G0 Z${NF1f(TR.UP)}`);
    });
    g.push(`G0 X${sx(HOME().x)} Y${sy(HOME().y)} ; ${L('home', 'retour au repos')}`, 'M2 ; ' + L('end of program', 'fin du programme'));
    const c = ['n,t_s,x_mm,y_mm,z_mm,pen,theta1_deg,theta2_deg,theta3_deg,theta4_deg,reachable'];
    P.forEach((n, i) => { const k = ikPen(n.p.x, n.p.y, n.p.z), a = angles(k); c.push([i, n.t.toFixed(3), NF1f(n.p.x - TR.base.x - 0), NF1f(n.p.y - TR.base.y), NF1f(n.p.z), n.down ? 1 : 0, ...a.map((x) => (x * DEG).toFixed(2)), k.ok ? 1 : 0].join(',')); });
    TR.code = { gcode: g.join('\n'), csv: c.join('\n') };
    showCode();
  }
  function NF1f(m) { return (m * 1000).toFixed(1); }   // metres -> mm, dot decimal (machine format)
  function showCode() {
    if (!TR.code) return;
    $('wsCode').value = TR.code[TR.fmt];
    const n = TR.code[TR.fmt].split('\n').length;
    $('wsExNote').textContent = TR.fmt === 'gcode'
      ? L(`${n} lines for a plotter or a CNC with a pen: the robot path in Cartesian coordinates (the controller does the inverse kinematics).`, `${n} lignes pour un traceur ou une CNC avec un stylo : le trajet en coordonnées cartésiennes (c'est le contrôleur qui fait la cinématique inverse).`)
      : L(`${n - 1} points with the four joint angles already computed: what the motors of this arm receive, one line per target point.`, `${n - 1} points avec les quatre angles déjà calculés : ce que reçoivent les moteurs de ce bras, une ligne par point cible.`);
  }
  host.querySelector('.ws-extabs').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; TR.fmt = b.dataset.f;
    host.querySelectorAll('.ws-extabs button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); showCode();
  });
  $('wsCopy').addEventListener('click', async () => {
    const s = $('wsCopy').querySelector('span'), t = s.textContent;
    try { await navigator.clipboard.writeText($('wsCode').value); s.textContent = L('Copied', 'Copié'); } catch (err) { $('wsCode').select(); document.execCommand('copy'); s.textContent = L('Copied', 'Copié'); }
    setTimeout(() => { s.textContent = t; }, 1400);
  });
  $('wsDl').addEventListener('click', () => {
    const base = (TR.free ? 'drawing' : ($('wsName').value || 'name').trim().replace(/[^\p{L}\p{N}_-]+/gu, '_')) || 'name';
    const blob = new Blob([$('wsCode').value], { type: 'text/plain' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `robot-${base}.${TR.fmt === 'gcode' ? 'gcode' : 'csv'}`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  // ---------- the controls ----------
  function report() {
    const r = $('wsTraceRead'); r.className = 'ws-read';
    if (TR.free && !TR.strokes.length) { r.textContent = L('Your turn: draw on the sheet.', 'À vous : dessinez sur la feuille.'); return; }
    if (TR.bad.length) { r.className = 'ws-read no'; r.textContent = L(`${TR.bad.length} points are out of reach (red dots): lengthen L1 or L2, or make the text smaller.`, `${TR.bad.length} points sont hors d'atteinte (points rouges) : allongez L1 ou L2, ou réduisez le texte.`); return; }
    r.textContent = TR.strokes.length ? L('Every point is within reach. Pause, drag the progress bar or click the graph to study one moment.', 'Tous les points sont atteignables. Mettez en pause, faites glisser l\'avancement ou cliquez sur le graphique pour étudier un instant.') : '';
  }
  const leadTxt = () => (TR.free ? L('Draw on the sheet with the mouse or a finger. When you stop, the arm copies your drawing.', 'Dessinez sur la feuille à la souris ou au doigt. Quand vous vous arrêtez, le bras recopie votre dessin.')
    : L('Type a first name: the robot writes it, and every value it computes is shown below while it draws.', 'Entrez un prénom : le robot l\'écrit, et toutes les valeurs qu\'il calcule s\'affichent en dessous pendant qu\'il dessine.'));
  $('wsTraceLead').textContent = leadTxt();
  function onPaper(e) {
    const r = TR.cv.getBoundingClientRect(), p = unprojectToTable(TR.cam, e.clientX - r.left, e.clientY - r.top);
    if (!p) return null;
    return v(clamp(p.x, -TR.PW / 2 + 0.05, TR.PW / 2 - 0.05), clamp(p.y, -TR.PD / 2 + 0.05, TR.PD / 2 - 0.05), 0);
  }
  TR.cv.addEventListener('pointerdown', (e) => {
    if (!TR.free) return; const p = onPaper(e); if (!p) return;
    e.preventDefault(); TR.cv.setPointerCapture(e.pointerId); clearTimeout(TR.idleTimer);
    if (!TR.user.length) { TR.strokes = []; TR.playing = false; rebuild(false); }
    TR.drawing = [p]; TR.user.push(TR.drawing); kick();
  });
  TR.cv.addEventListener('pointermove', (e) => { if (!TR.drawing) return; const p = onPaper(e); if (!p) return; const l = TR.drawing[TR.drawing.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) > 0.012) { TR.drawing.push(p); kick(); } });
  const endDraw = () => { if (!TR.drawing) return; TR.drawing = null; clearTimeout(TR.idleTimer); TR.idleTimer = setTimeout(() => { if (TR.free && TR.user.length) { newDrawing(); report(); } }, 1100); };
  TR.cv.addEventListener('pointerup', endDraw); TR.cv.addEventListener('pointercancel', endDraw);
  function setFree(on) {
    TR.free = on; $('wsFree').setAttribute('aria-pressed', String(on)); $('wsName').disabled = on; $('wsSize').disabled = on;
    TR.cv.classList.toggle('drawable', on); TR.user = []; $('wsTraceLead').textContent = leadTxt();
    if (on) { TR.strokes = []; TR.playing = false; rebuild(false); report(); kick(); } else { newDrawing(); report(); }
  }
  $('wsTracePlay').addEventListener('click', () => {
    if (TR.playing) { TR.playing = false; kick(); return; }
    if (!TR.strokes.length) { if (!TR.free) newDrawing(); report(); return; }
    if (TR.tPath >= endT() - 1e-6) TR.tPath = 0;
    if (reduce) TR.tPath = endT(); else TR.playing = true;
    kick();
  });
  $('wsFree').addEventListener('click', () => setFree(!TR.free));
  { let t = 0; $('wsName').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { newDrawing(); report(); }, 450); }); }
  $('wsName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { newDrawing(); report(); } });
  $('wsScrub').addEventListener('input', () => { TR.playing = false; TR.tPath = (+$('wsScrub').value / 1000) * endT(); kick(); });
  // settings
  const SL = [['wsL1', (x) => { TR.dims.A1 = x / 1000; }, () => TR.dims.A1 * 1000, 'dims'], ['wsL2', (x) => { TR.dims.A2 = x / 1000; }, () => TR.dims.A2 * 1000, 'dims'],
    ['wsV', (x) => { TR.vDraw = x / 1000; }, () => TR.vDraw * 1000, 'time'], ['wsSize', (x) => { TR.size = x; }, () => TR.size, 'text']];
  const outs = () => SL.forEach(([id, , get]) => { $(id + 'Out').textContent = NF0.format(get()); });
  SL.forEach(([id, set, , what]) => {
    let t = 0;
    $(id).addEventListener('input', () => {
      set(+$(id).value); outs();
      if (what === 'text') { clearTimeout(t); t = setTimeout(() => { if (!TR.free) { newDrawing(); report(); } }, 250); return; }
      if (what === 'dims') { analyse(); report(); } else rebuild(true);
      kick();
    });
  });
  $('wsReset').addEventListener('click', () => {
    TR.dims.A1 = DEF.A1; TR.dims.A2 = DEF.A2; TR.vDraw = DEF.v; TR.size = DEF.size;
    $('wsL1').value = DEF.A1 * 1000; $('wsL2').value = DEF.A2 * 1000; $('wsV').value = DEF.v * 1000; $('wsSize').value = DEF.size; outs();
    if (TR.free) { rebuild(true); report(); kick(); } else { newDrawing(); report(); }
  });
  outs();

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
    if (i === 0) layoutTrace(); else layoutDiag();
    if (history.replaceState) history.replaceState(null, '', i === 1 ? '#diagnostic' : location.pathname + location.search);
    kick();
  }
  tabs.forEach((t, k) => t.addEventListener('click', () => show(k)));
  host.querySelector('.ws-tabs').addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); show((active + d + 2) % 2, true); } });

  // ---------- one animation loop, only while something moves ----------
  let raf = 0, last = 0;
  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (active === 0) { stepTrace(dt); drawTrace(); } else { stepDiag(dt); drawDiag(); }
    if ((active === 0 && TR.playing) || (active === 1 && DG.playing)) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  // the theme can change (light / dark): redraw
  new MutationObserver(() => kick()).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
  newDrawing(); report();
  if (location.hash === '#diagnostic') show(1);
})();
