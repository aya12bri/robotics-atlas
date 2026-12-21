// robots3d.js — the 17 animated robots of the home gallery, as a library: the home page puts them on its pedestals,
// the "Mystery robot" game (mystery.html) shows them as silhouettes. Each robot is a THREE.Group standing at y = 0,
// with an update(t) that moves it (t in seconds).
//   const R = Robots3D.build(THREE, DHArm, { STD, mLink, mOr, mDark, mBlue });
//   R.groups[i] (i = 0 … 16, the order of the home gallery), R.models = [{ i, update }], R.links = materials of the links
(function () {
  'use strict';
  function build(THREE, DHArm, o) {
    const STD = o.STD || [                                           // the 6-axis robot of the home page (its DH table)
      { th: ['q1', (q) => q[0]], d: ['d1', 0.40], a: ['0', 0], al: ['90', 90] }, { th: ['q2 + 90', (q) => q[1] + 90], d: ['0', 0], a: ['a2', 0.45], al: ['0', 0] },
      { th: ['q3 + 90', (q) => q[2] + 90], d: ['0', 0], a: ['0', 0], al: ['90', 90] }, { th: ['q4', (q) => q[3]], d: ['d4', 0.45], a: ['0', 0], al: ['−90', -90] },
      { th: ['q5', (q) => q[4]], d: ['0', 0], a: ['0', 0], al: ['90', 90] }, { th: ['q6', (q) => q[5]], d: ['d6', 0.15], a: ['0', 0], al: ['0', 0] }];
    const mLink = o.mLink, mOr = o.mOr, mDark = o.mDark, mBlue = o.mBlue;
    const galY = 0, D2R_ = Math.PI / 180, models = [], groups = [], galLinks = [];
    const shadowed = (g) => { g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return g; };
    const bx = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    const cy = (r, h, m, seg) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 32), m);
    const pedestal = (i) => { const g = new THREE.Group(); groups[i] = g; return g; };
  // 1. 3-DOF arm (same DH table as its page)
  { const g = pedestal(0), A3 = [
      { th: ['q1', (q) => q[0]], d: ['d', 0.5], a: ['0', 0], al: ['90', 90] }, { th: ['q2', (q) => q[1] + 90], d: ['0', 0], a: ['L1', 1.2], al: ['0', 0] }, { th: ['q3', (q) => q[2]], d: ['0', 0], a: ['L2', 1.05], al: ['0', 0] }];
    const a = DHArm.build(THREE, A3, { link: '#d8d8d8', joint: '#ff9f43', cap: '#222222', lr: 0.07, baseR: 0.45, sizes: [{ r: 0.2, l: 0.3 }, { r: 0.17, l: 0.26 }, { r: 0.14, l: 0.22 }] });
    a.root.scale.setScalar(0.42); a.root.position.y = galY; g.add(shadowed(a.root)); galLinks.push(a.materials.link);
    models.push({ i: 0, update: (t) => a.setPose([70 * Math.sin(t * 0.5), -25 + 25 * Math.sin(t * 0.8), 50 + 35 * Math.sin(t * 1.1)]) }); }
  // 2. Cartesian gantry
  { const g = pedestal(1), top = 1.3; const body = new THREE.Group(); body.position.y = galY; g.add(body);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = bx(0.07, top, 0.07, mDark); p.position.set(sx * 0.6, top / 2, sz * 0.42); body.add(p); }
    for (const sz of [-1, 1]) { const r = bx(1.3, 0.07, 0.07, mLink); r.position.set(0, top, sz * 0.42); body.add(r); }
    const cross = new THREE.Group(); cross.position.y = top; body.add(cross); const beam = bx(0.07, 0.07, 0.95, mLink); cross.add(beam);
    const car = new THREE.Group(); cross.add(car); car.add(bx(0.2, 0.12, 0.2, mOr)); const ram = cy(0.03, 0.9, mLink, 16); car.add(ram);
    const grip = new THREE.Group(); car.add(grip); grip.add(bx(0.14, 0.03, 0.04, mOr)); for (const s of [-1, 1]) { const f = bx(0.02, 0.09, 0.04, mOr); f.position.set(s * 0.06, -0.05, 0); grip.add(f); }
    const wp = bx(0.4, 0.14, 0.3, mBlue); wp.position.set(0.25, 0.07, -0.1); body.add(wp); const base = bx(1.25, 0.04, 0.85, mDark); base.position.y = 0.02; body.add(base); shadowed(body);
    models.push({ i: 1, update: (t) => { cross.position.x = 0.38 * Math.sin(t * 0.7); car.position.z = 0.26 * Math.sin(t * 1.1 + 1); const z = 0.28 + 0.2 * (0.5 + 0.5 * Math.sin(t * 1.6)); ram.scale.y = z / 0.9; ram.position.y = -z / 2 - 0.06; grip.position.y = -z - 0.06; } }); }
  // 3. SCARA
  { const g = pedestal(4), L1 = 0.5, L2 = 0.42, body = new THREE.Group(); body.position.y = galY; g.add(body);
    const col = cy(0.12, 0.6, mLink); col.position.y = 0.3; body.add(col); const sh = new THREE.Group(); sh.position.y = 0.66; body.add(sh);
    const a1 = bx(L1, 0.09, 0.14, mLink); a1.position.x = L1 / 2; sh.add(a1); const j1 = cy(0.09, 0.12, mOr); sh.add(j1);
    const el = new THREE.Group(); el.position.set(L1, 0.08, 0); sh.add(el); const a2 = bx(L2, 0.08, 0.12, mLink); a2.position.x = L2 / 2; el.add(a2); el.add(cy(0.075, 0.1, mOr));
    const qh = cy(0.04, 0.12, mDark); qh.position.set(L2, 0.02, 0); el.add(qh); const quill = cy(0.022, 0.55, mLink, 16); el.add(quill);
    models.push({ i: 4, update: (t) => { sh.rotation.y = 1.1 * Math.sin(t * 0.6); el.rotation.y = 1.3 * Math.sin(t * 0.9 + 1); const z = 0.12 + 0.12 * Math.sin(t * 1.7); quill.position.set(L2, -0.16 - z, 0); } }); shadowed(body); }
  // 4. 6-axis industrial robot
  { const g = pedestal(5); const a = DHArm.build(THREE, STD, { link: '#d8d8d8', joint: '#ff9f43', cap: '#222222', lr: 0.035, baseR: 0.14, sizes: [{ r: 0.09, l: 0.14 }, { r: 0.075, l: 0.12 }, { r: 0.065, l: 0.11 }, { r: 0.055, l: 0.1 }, { r: 0.05, l: 0.09 }, { r: 0.04, l: 0.05 }] });
    a.root.scale.setScalar(1.15); a.root.position.y = galY; g.add(shadowed(a.root)); galLinks.push(a.materials.link);
    models.push({ i: 5, update: (t) => a.setPose([50 * Math.sin(t * 0.5), -45 + 25 * Math.sin(t * 0.7 + 1), -60 + 30 * Math.sin(t * 0.9), 70 * Math.sin(t * 0.8), -50 + 30 * Math.sin(t * 1.1), 90 * Math.sin(t * 1.3)]) }); }
  // 5. collaborative robot (UR5 numbers)
  { const g = pedestal(6), D1 = 0.089159, A2 = -0.425, A3 = -0.39225, D4 = 0.10915, D5 = 0.09465, D6 = 0.0823;
    const UR = [{ th: ['q1', (q) => q[0]], d: ['d', D1], a: ['0', 0], al: ['90', 90] }, { th: ['q2', (q) => q[1]], d: ['0', 0], a: ['a', A2], al: ['0', 0] }, { th: ['q3', (q) => q[2]], d: ['0', 0], a: ['a', A3], al: ['0', 0] },
      { th: ['q4', (q) => q[3]], d: ['d', D4], a: ['0', 0], al: ['90', 90] }, { th: ['q5', (q) => q[4]], d: ['d', D5], a: ['0', 0], al: ['-90', -90] }, { th: ['q6', (q) => q[5]], d: ['d', D6], a: ['0', 0], al: ['0', 0] }];
    const a = DHArm.build(THREE, UR, { link: '#d8d8d8', joint: '#ff9f43', cap: '#222222', lr: 0.045, baseR: 0.1, sizes: [{ r: 0.065, l: 0.12 }, { r: 0.065, l: 0.12 }, { r: 0.058, l: 0.11 }, { r: 0.042, l: 0.09 }, { r: 0.042, l: 0.09 }, { r: 0.042, l: 0.08 }] });
    a.root.scale.setScalar(1.0); a.root.position.y = galY; g.add(shadowed(a.root)); galLinks.push(a.materials.link);
    models.push({ i: 6, update: (t) => a.setPose([60 * Math.sin(t * 0.5), -90 + 25 * Math.sin(t * 0.8), 90 + 30 * Math.sin(t * 0.7 + 1), -90 + 40 * Math.sin(t * 0.9), -90 + 30 * Math.sin(t * 1.1), 120 * Math.sin(t * 1.2)]) }); }
  // 6. Delta robot (the closed-form inverse kinematics of its page)
  { const g = pedestal(8), RB = 0.16, RE = 0.05, L = 0.28, LL = 0.55, W = 0.07, R = RB - RE, PHI = [0, 120, 240].map((d) => d * D2R_), S = 1.3, H = 0.74;
    const body = new THREE.Group(); body.position.y = galY; body.scale.setScalar(S); g.add(body);
    const plate = bx(0.8, 0.03, 0.8, mDark); plate.position.y = H + 0.1; body.add(plate);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = bx(0.03, H + 0.1, 0.03, mDark); p.position.set(sx * 0.37, (H + 0.1) / 2, sz * 0.37); body.add(p); }
    const Wp = (p) => new THREE.Vector3(p[0], H + p[2], -p[1]);
    const rodMesh = (r, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), m); body.add(o); return o; };
    const setRod = (o, a, b) => { const d = b.clone().sub(a), len = d.length(); o.position.copy(a).addScaledVector(d, 0.5); o.scale.set(1, Math.max(len, 1e-5), 1); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
    const legs = [0, 1, 2].map((i) => ({ up: rodMesh(0.016, mLink), cr: rodMesh(0.011, mLink), eb: rodMesh(0.011, mOr), f1: rodMesh(0.008, mDark), f2: rodMesh(0.008, mDark) }));
    for (let i = 0; i < 3; i++) { const m = cy(0.035, 0.11, mOr, 20); m.position.copy(Wp([RB * Math.cos(PHI[i]), RB * Math.sin(PHI[i]), 0])); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Wp([-Math.sin(PHI[i]), Math.cos(PHI[i]), 0]).sub(Wp([0, 0, 0])).normalize()); body.add(m); }
    const eff = cy(RE + 0.012, 0.02, mBlue, 24); body.add(eff);
    const ik = (P) => PHI.map((ph) => { const c = Math.cos(ph), s = Math.sin(ph), x0 = c * P[0] + s * P[1], y0 = -s * P[0] + c * P[1], z0 = P[2]; const A = -2 * L * (x0 - R), B = 2 * L * z0, C = -((x0 - R) ** 2 + y0 * y0 + z0 * z0 + L * L - LL * LL), m = Math.hypot(A, B); if (Math.abs(C) > m) return 0.3;
      const t0 = Math.atan2(B, A), d = Math.acos(C / m), w = (t) => Math.atan2(Math.sin(t), Math.cos(t)); return [w(t0 + d), w(t0 - d)].sort((p, q) => Math.cos(q) - Math.cos(p))[0]; });
    models.push({ i: 8, update: (t) => {
      const P = [0.14 * Math.cos(t * 1.2), 0.14 * Math.sin(t * 1.2), -0.5 + 0.07 * Math.sin(t * 2.4)], th = ik(P);
      for (let i = 0; i < 3; i++) { const c = Math.cos(PHI[i]), s = Math.sin(PHI[i]), ra = [c, s, 0], ta = [-s, c, 0], B = [RB * c, RB * s, 0], rad = RB + L * Math.cos(th[i]), J = [rad * c, rad * s, -L * Math.sin(th[i])];
        const E = [P[0] + RE * c, P[1] + RE * s, P[2]], add = (p, q, k) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k], Ja = add(J, ta, -W / 2), Jb = add(J, ta, W / 2), Ea = add(E, ta, -W / 2), Eb = add(E, ta, W / 2), lg = legs[i];
        setRod(lg.up, Wp(B), Wp(J)); setRod(lg.cr, Wp(Ja), Wp(Jb)); setRod(lg.eb, Wp(Ea), Wp(Eb)); setRod(lg.f1, Wp(Ja), Wp(Ea)); setRod(lg.f2, Wp(Jb), Wp(Eb)); }
      eff.position.copy(Wp(P)); } }); shadowed(body); }
  // 7. Mobile robot, differential drive, drawing its path
  { const g = pedestal(10), bot = new THREE.Group(); bot.position.y = galY; g.add(bot);
    const body = bx(0.46, 0.1, 0.32, mLink); body.position.y = 0.12; const top = cy(0.07, 0.07, mOr, 24); top.position.set(0.1, 0.2, 0); const lid = cy(0.035, 0.03, mDark, 20); lid.position.set(0.1, 0.25, 0);
    const wl = [-1, 1].map((s) => { const w = cy(0.075, 0.05, mDark, 28); w.rotation.x = Math.PI / 2; w.position.set(0, 0.075, s * 0.19); bot.add(w); return w; });
    const caster = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), mDark); caster.position.set(-0.17, 0.035, 0); bot.add(body, top, lid, caster); shadowed(bot);
    const N = 160, pos = new Float32Array(N * 3), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: '#2f6bff' })); trail.position.y = galY + 0.01; g.add(trail);
    let n = 0, last = -1;
    models.push({ i: 10, update: (t) => { const w = t * 0.55, x = 0.46 * Math.sin(w), z = 0.46 * Math.sin(2 * w) * 0.8, dx = 0.46 * Math.cos(w), dz = 0.74 * Math.cos(2 * w) * 0.8;
      bot.position.set(x, galY, z); bot.rotation.y = -Math.atan2(dz, dx); wl.forEach((m, k) => { m.rotation.y = t * 6 * (k ? 1.1 : 0.9); });
      if (Math.floor(t * 30) !== last) { last = Math.floor(t * 30); if (n < N) n++; for (let k = (n - 1) * 3; k >= 3; k--) pos[k] = pos[k - 3]; pos[0] = x; pos[1] = 0; pos[2] = z; tg.attributes.position.needsUpdate = true; tg.setDrawRange(0, n); } } }); }
  // 8. Mecanum wheel
  { const g = pedestal(11), w = new THREE.Group(); w.position.set(0, galY + 0.6, 0); g.add(w); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 16, 56), mDark); w.add(rim);
    const hub = cy(0.12, 0.16, mLink, 28); hub.rotation.x = Math.PI / 2; w.add(hub); for (let k = 0; k < 6; k++) { const sp = bx(0.34, 0.03, 0.03, mLink); sp.position.set(0.19 * Math.cos(k * 1.0472), 0.19 * Math.sin(k * 1.0472), 0); sp.rotation.z = k * 1.0472; w.add(sp); }
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, r = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.15, 4, 12), mOr), tvec = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), dirv = tvec.clone().multiplyScalar(Math.SQRT1_2).add(new THREE.Vector3(0, 0, Math.SQRT1_2));
      r.position.set(0.44 * Math.cos(a), 0.44 * Math.sin(a), 0); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirv); w.add(r); }
    const fork = new THREE.Group(); g.add(fork); fork.position.y = galY; for (const s of [-1, 1]) { const f = bx(0.05, 1.2, 0.05, mDark); f.position.set(0, 0.6, s * 0.14); fork.add(f); } const bar = bx(0.06, 0.06, 0.34, mDark); bar.position.set(0, 1.18, 0); fork.add(bar);
    g.rotation.y = -0.5; shadowed(g); models.push({ i: 11, update: (t) => { w.rotation.z = -t * 0.9; } }); }


  // 3. cylindrical robot (same DH table as its page): a column that turns, a carriage that goes up, an arm that comes out
  { const g = pedestal(2), CY = [{ th: ['q1', (q) => q[0]], d: ['h', 0.3], a: ['0', 0], al: ['0', 0] }, { th: ['-90', -90], d: ['q2', (q) => q[1]], a: ['0', 0], al: ['-90', -90] }, { th: ['0', 0], d: ['q3', (q) => q[2]], a: ['0', 0], al: ['0', 0] }];
    const a = DHArm.build(THREE, CY, { link: '#d8d8d8', joint: '#ff9f43', cap: '#222222', lr: 0.025, baseR: 0.16, sizes: [{ r: 0.08, l: 0.12 }, { r: 0.06, l: 0.1 }, { r: 0.04, l: 0.1 }] });
    const col = cy(0.05, 0.85, mDark, 24); col.position.y = 0.72; const body = new THREE.Group(); body.add(a.root, col); body.position.y = galY; g.add(shadowed(body)); galLinks.push(a.materials.link);
    models.push({ i: 2, update: (t) => a.setPose([-20 + 35 * Math.sin(t * 0.5), 0.45 + 0.25 * Math.sin(t * 0.8), 0.5 + 0.2 * Math.sin(t * 1.1 + 1)]) }); }
  // 4. spherical (polar) robot: two angles and a telescopic arm
  { const g = pedestal(3), SP = [{ th: ['q1', (q) => q[0]], d: ['h', 0.4], a: ['0', 0], al: ['90', 90] }, { th: ['q2', (q) => q[1] + 90], d: ['0', 0], a: ['0', 0], al: ['90', 90] }, { th: ['0', 0], d: ['q3', (q) => q[2]], a: ['0', 0], al: ['0', 0] }];
    const a = DHArm.build(THREE, SP, { link: '#d8d8d8', joint: '#ff9f43', cap: '#222222', lr: 0.025, baseR: 0.16, sizes: [{ r: 0.09, l: 0.14 }, { r: 0.07, l: 0.16 }, { r: 0.045, l: 0.12 }] });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.36, 24), mDark); ped.position.y = 0.2; const body = new THREE.Group(); body.add(a.root, ped); body.position.y = galY; g.add(shadowed(body)); galLinks.push(a.materials.link);
    models.push({ i: 3, update: (t) => a.setPose([70 * Math.sin(t * 0.45), 15 + 25 * Math.sin(t * 0.7), 0.55 + 0.25 * Math.sin(t * 1.0 + 1)]) }); }
  // 8. 7-axis redundant robot (KUKA LBR iiwa geometry): the elbow swivels
  { const g = pedestal(7), IW = [[-90, 0.34], [90, 0], [90, 0.4], [-90, 0], [-90, 0.4], [90, 0], [0, 0.126]].map(([al, d], k) => ({ th: ['q', (q) => q[k]], d: ['d', d], a: ['0', 0], al: ['al', al] }));
    const a = DHArm.build(THREE, IW, { link: '#d8d8d8', joint: '#ff9f43', cap: '#222222', lr: 0.04, baseR: 0.13, sizes: [{ r: 0.075, l: 0.12 }, { r: 0.072, l: 0.13 }, { r: 0.065, l: 0.11 }, { r: 0.065, l: 0.12 }, { r: 0.055, l: 0.1 }, { r: 0.05, l: 0.1 }, { r: 0.04, l: 0.05 }] });
    a.root.position.y = galY; g.add(shadowed(a.root)); galLinks.push(a.materials.link);
    models.push({ i: 7, update: (t) => a.setPose([30 * Math.sin(t * 0.4), 40 + 15 * Math.sin(t * 0.6), 70 * Math.sin(t * 0.7), -80 + 15 * Math.sin(t * 0.9), 40 * Math.sin(t * 0.8 + 1), 60, 90 * Math.sin(t)]) }); }
  // 10. hexapod (Gough-Stewart platform): six legs move a platform
  { const g = pedestal(9), body = new THREE.Group(), D = D2R_, A = [], Bp = []; body.position.y = galY; g.add(body);
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const tb = (k * 120 + s * 12) * D, tp = (k * 120 + s * 45) * D; A.push(new THREE.Vector3(0.5 * Math.cos(tb), 0.05, -0.5 * Math.sin(tb))); Bp.push(new THREE.Vector3(0.3 * Math.cos(tp), 0, -0.3 * Math.sin(tp))); }
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.05, 6), mDark); base.position.y = 0.025; base.rotation.y = Math.PI / 6; body.add(base);
    const plat = new THREE.Group(); body.add(plat); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.035, 6), mOr); top.rotation.y = Math.PI / 6; plat.add(top); const seat = bx(0.22, 0.12, 0.18, mBlue); seat.position.y = 0.08; plat.add(seat);
    const rod = (r, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 14), m); body.add(o); return o; };
    const legs = A.map(() => ({ lo: rod(0.03, mDark), hi: rod(0.017, mLink) }));
    const set = (o, p, q, len) => { const d = q.clone().sub(p), n = d.length(); o.position.copy(p).addScaledVector(d, (len || n) / (2 * n)); o.scale.set(1, len || n, 1); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
    const e = new THREE.Euler(), B = new THREE.Vector3();
    models.push({ i: 9, update: (t) => { plat.position.set(0.06 * Math.sin(t * 0.7), 0.62 + 0.05 * Math.sin(t * 1.1), 0.06 * Math.cos(t * 0.9)); e.set(0.15 * Math.sin(t * 0.8), 0.25 * Math.sin(t * 0.5), 0.15 * Math.cos(t * 0.9)); plat.rotation.copy(e); plat.updateMatrix();
      legs.forEach((l, k) => { B.copy(Bp[k]).applyMatrix4(plat.matrix); set(l.lo, A[k], B, 0.32); set(l.hi, A[k].clone().lerp(B, 0.3), B); }); } }); shadowed(body); }
  // 9. Tracked robot: two tracks with moving cleats, a mast with a lidar
  { const g = pedestal(12), bot = new THREE.Group(); bot.position.y = galY; g.add(bot);
    const body = bx(0.44, 0.12, 0.26, mLink); body.position.y = 0.17; const mast = cy(0.02, 0.16, mDark, 12); mast.position.set(0.12, 0.31, 0); const lid = cy(0.045, 0.04, mOr, 20); lid.position.set(0.12, 0.41, 0); bot.add(body, mast, lid);
    const cleats = [], wheels = [];
    for (const z of [-0.18, 0.18]) { const tr = bx(0.56, 0.12, 0.09, mDark); tr.position.set(0, 0.075, z); bot.add(tr);
      for (const x of [-0.22, 0, 0.22]) { const w = cy(0.05, 0.1, mOr, 20); w.rotation.x = Math.PI / 2; w.position.set(x, 0.075, z); bot.add(w); wheels.push(w); }
      for (let k = 0; k < 9; k++) for (const y of [0.01, 0.14]) { const c = bx(0.025, 0.012, 0.1, mLink); c.position.set(0, y, z); c.userData.k = k; c.userData.top = y > 0.1; bot.add(c); cleats.push(c); } }
    shadowed(bot);
    models.push({ i: 12, update: (t) => { const v = 0.25 * Math.cos(t * 0.6); bot.position.x = 0.25 * Math.sin(t * 0.6); bot.rotation.y = 0.25 * Math.sin(t * 0.3);
      wheels.forEach((w) => { w.rotation.y = -t * 3; }); lid.rotation.y = t * 4;
      cleats.forEach((c) => { const u = (((c.userData.k * 0.062 + (c.userData.top ? -1 : 1) * t * 0.12) % 0.56) + 0.56) % 0.56; c.position.x = u - 0.28; }); } }); }
  // 10. Humanoid walking in place
  { const g = pedestal(13), h = new THREE.Group(); h.position.y = galY; g.add(h);
    const pelvis = bx(0.16, 0.06, 0.1, mDark); pelvis.position.y = 0.52; const torso = bx(0.2, 0.24, 0.12, mLink); torso.position.y = 0.7; const chest = bx(0.12, 0.08, 0.02, mOr); chest.position.set(0, 0.74, 0.065);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 16), mLink); head.position.y = 0.9; const visor = bx(0.1, 0.03, 0.02, mDark); visor.position.set(0, 0.91, 0.06); h.add(pelvis, torso, chest, head, visor);
    const limb = (x, y, l1, l2, r) => { const top = new THREE.Group(); top.position.set(x, y, 0); const a = cy(r, l1, mLink, 14); a.position.y = -l1 / 2; top.add(a); const j = new THREE.Mesh(new THREE.SphereGeometry(r * 1.25, 12, 10), mOr); j.position.y = -l1; top.add(j);
      const low = new THREE.Group(); low.position.y = -l1; top.add(low); const b = cy(r * 0.9, l2, mLink, 14); b.position.y = -l2 / 2; low.add(b); h.add(top); return { top, low }; };
    const L = [limb(-0.05, 0.5, 0.24, 0.24, 0.032), limb(0.05, 0.5, 0.24, 0.24, 0.032)], A = [limb(-0.135, 0.8, 0.17, 0.17, 0.024), limb(0.135, 0.8, 0.17, 0.17, 0.024)];
    const feet = L.map((l) => { const f = bx(0.06, 0.03, 0.12, mDark); f.position.set(0, -0.25, 0.03); l.low.add(f); return f; });
    shadowed(h);
    models.push({ i: 13, update: (t) => { const w = t * 2.2; L.forEach((l, k) => { const ph = w + k * Math.PI; l.top.rotation.x = 0.35 * Math.sin(ph); l.low.rotation.x = Math.max(0, 0.6 * Math.sin(ph + 1.2)); });
      A.forEach((a, k) => { const ph = w + (1 - k) * Math.PI; a.top.rotation.x = 0.4 * Math.sin(ph); a.low.rotation.x = -0.35 - 0.2 * Math.sin(ph); }); h.position.y = galY + 0.012 * Math.abs(Math.sin(w)); torso.rotation.y = 0.08 * Math.sin(w); } }); }
  // 11. Quadruped trotting
  { const g = pedestal(14), q4 = new THREE.Group(); q4.position.y = galY; g.add(q4);
    const body = bx(0.5, 0.1, 0.2, mOr); body.position.y = 0.4; const head = bx(0.1, 0.07, 0.14, mDark); head.position.set(0.28, 0.42, 0); const eye = bx(0.01, 0.03, 0.1, mBlue); eye.position.set(0.335, 0.43, 0); q4.add(body, head, eye);
    const legs = []; for (const [x, z] of [[0.2, 0.12], [0.2, -0.12], [-0.2, 0.12], [-0.2, -0.12]]) { const hip = new THREE.Group(); hip.position.set(x, 0.38, z); const m = cy(0.04, 0.05, mDark, 16); m.rotation.x = Math.PI / 2; hip.add(m);
      const up = cy(0.022, 0.18, mLink, 12); up.position.y = -0.09; hip.add(up); const knee = new THREE.Group(); knee.position.y = -0.18; hip.add(knee); const kj = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), mDark); knee.add(kj);
      const lo = cy(0.016, 0.18, mLink, 12); lo.position.y = -0.09; knee.add(lo); const foot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), mDark); foot.position.y = -0.18; knee.add(foot); q4.add(hip); legs.push({ hip, knee }); }
    shadowed(q4);
    models.push({ i: 14, update: (t) => { const w = t * 4; legs.forEach((l, k) => { const ph = w + ((k === 0 || k === 3) ? 0 : Math.PI); l.hip.rotation.z = -0.45 + 0.3 * Math.sin(ph); l.knee.rotation.z = 0.9 + 0.3 * Math.max(0, Math.cos(ph)); });
      body.position.y = 0.4 + 0.01 * Math.sin(w * 2); q4.rotation.y = 0.3 * Math.sin(t * 0.4); } }); }
  // 12. Drone hovering, propellers spinning
  { const g = pedestal(15), d = new THREE.Group(); d.position.y = galY + 0.45; g.add(d);
    const body = cy(0.09, 0.06, mOr, 24); const cam = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 12), mDark); cam.position.set(0.06, -0.05, 0); d.add(body, cam); const props = [];
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, x = 0.26 * Math.cos(a), z = 0.26 * Math.sin(a); const arm = bx(0.3, 0.02, 0.03, mDark); arm.position.set(x / 2, 0, z / 2); arm.rotation.y = -a; d.add(arm);
      const mot = cy(0.03, 0.05, mLink, 16); mot.position.set(x, 0.02, z); d.add(mot); const pr = bx(0.2, 0.005, 0.025, mBlue); pr.position.set(x, 0.055, z); d.add(pr); props.push(pr);
      const leg = cy(0.008, 0.1, mDark, 8); leg.position.set(x * 0.5, -0.07, z * 0.5); d.add(leg); }
    shadowed(d);
    models.push({ i: 15, update: (t) => { d.position.y = galY + 0.45 + 0.06 * Math.sin(t * 1.3); d.rotation.z = 0.08 * Math.sin(t * 0.9); d.rotation.x = 0.06 * Math.sin(t * 0.7); d.rotation.y = t * 0.3; props.forEach((p, k) => { p.rotation.y = t * (k % 2 ? 25 : -25); }); } }); }
  // 13. Underwater robot (AUV): a torpedo with fins and a propeller
  { const g = pedestal(16), a = new THREE.Group(); a.position.y = galY + 0.35; g.add(a);
    const hull = cy(0.09, 0.62, mOr, 28); hull.rotation.z = Math.PI / 2; const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 16), mLink); nose.position.x = 0.31; nose.scale.x = 1.3;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 24), mLink); tail.rotation.z = Math.PI / 2; tail.position.x = -0.4; a.add(hull, nose, tail);
    const band = cy(0.093, 0.03, mDark, 28); band.rotation.z = Math.PI / 2; band.position.x = 0.12; a.add(band);
    for (let k = 0; k < 4; k++) { const f = bx(0.09, 0.008, 0.12, mDark); f.position.set(-0.38, 0, 0); f.rotation.x = k * Math.PI / 2; f.translateZ(0.08); a.add(f); }
    const prop = new THREE.Group(); prop.position.x = -0.5; for (let k = 0; k < 3; k++) { const b = bx(0.01, 0.12, 0.03, mBlue); b.rotation.x = k * 2.094; b.translateY(0.05); prop.add(b); } a.add(prop);
    shadowed(a);
    models.push({ i: 16, update: (t) => { a.position.y = galY + 0.35 + 0.04 * Math.sin(t * 0.9); a.rotation.y = 0.5 * Math.sin(t * 0.3); a.rotation.z = 0.05 * Math.sin(t * 0.7); prop.rotation.x = t * 12; } }); }
    return { groups, models, links: galLinks };
  }
  window.Robots3D = { build };
})();
