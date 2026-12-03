// learn-plc-widgets.js — the labs of the course "Industrial automation: PLCs, Grafcet and ladder" (learn-plc.html).
// Each lab registers itself in RAK.W (labkit.js) and is mounted on <div class="widget" data-widget="plc-…">.
(function () {
  'use strict';
  var K = window.RAK; if (!K) return;
  var L = K.L, f = K.f;
  var R = function (wide, narrow) { return window.innerWidth < 640 ? narrow : wide; };   // canvas ratio: taller on a phone

  // ---------------------------------------------------------------- small helpers
  function ln(x, x1, y1, x2, y2, col, w, dash) { x.strokeStyle = col; x.lineWidth = w || 2; x.setLineDash(dash || []); x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); x.setLineDash([]); }
  function box(x, bx, by, bw, bh, fill, stroke, r) { x.beginPath(); if (x.roundRect) x.roundRect(bx, by, bw, bh, r || 6); else x.rect(bx, by, bw, bh); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 1.5; x.stroke(); } }
  function dot(x, cx, cy, r, fill, stroke) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 1.5; x.stroke(); } }
  // a push button that is ON while held (mouse, touch or keyboard)
  function hold(host, label, cb) {
    var b = K.el('button', { type: 'button', 'class': 'btn sm ghost pl-hold', 'aria-pressed': 'false' }, label); host.appendChild(b);
    var down = false;
    var set = function (v) { if (v === down) return; down = v; b.setAttribute('aria-pressed', String(v)); b.classList.toggle('on', v); if (cb) cb(v); };
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) { /* old browser */ } set(true); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { b.addEventListener(ev, function () { set(false); }); });
    b.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } });
    b.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') set(false); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    return { get: function () { return down; }, el: b };
  }
  function btn(host, label, cb) { var b = K.el('button', { type: 'button', 'class': 'btn sm ghost' }, label); host.appendChild(b); b.addEventListener('click', cb); return b; }
  function row(host) { var d = K.el('div', { 'class': 'pl-btns' }); host.appendChild(d); return d; }
  // an animation loop that runs only while the lab is on screen
  function loop(w, tick) {
    var on = false, last = 0;
    var fr = function (t) { if (!on) return; var dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t; tick(dt); requestAnimationFrame(fr); };
    K.onView(w, function () { if (!on) { on = true; last = 0; requestAnimationFrame(fr); } }, function () { on = false; });
  }
  function fit(cv, draw) { K.redraws.push(function (resize) { if (resize) cv.fit(); draw(); }); }
  // a logic trace on a canvas: pts = [[t, v], …] (v 0/1 or 0..1), drawn between t0 and t1
  function trace(x, pts, t0, t1, X0, X1, yb, h, col, analog) {
    var sx = function (t) { return X0 + (t - t0) / (t1 - t0) * (X1 - X0); };
    x.strokeStyle = col; x.lineWidth = 2; x.beginPath();
    var v = pts.length ? pts[0][1] : 0, started = false;
    for (var i = 0; i < pts.length; i++) {
      var t = Math.max(t0, pts[i][0]), px = sx(t), py = yb - pts[i][1] * h;
      if (pts[i][0] < t0) { v = pts[i][1]; continue; }
      if (!started) { x.moveTo(X0, yb - v * h); started = true; }
      if (analog) x.lineTo(px, py); else { x.lineTo(px, yb - v * h); x.lineTo(px, py); }
      v = pts[i][1];
    }
    if (!started) x.moveTo(X0, yb - v * h);
    x.lineTo(X1, yb - v * h); x.stroke();
  }
  function prune(pts, tmin) { while (pts.length > 2 && pts[1][0] < tmin) pts.shift(); }
  function push(pts, t, v) { if (!pts.length || pts[pts.length - 1][1] !== v) pts.push([t, v]); }

  // ================================================================ 1. the scan cycle
  K.W['plc-scan'] = function (w) {
    var fr = K.frame(w, L('Lab — the scan cycle: read, execute, write', 'Labo — le cycle automate : lire, exécuter, écrire'),
      L('A proximity sensor sees short pulses (a cam, a fast part). The PLC only reads its inputs at the start of each cycle. Make the cycle longer than the pulse and watch pulses get lost.', 'Un capteur de proximité voit des impulsions courtes (une came, une pièce rapide). L\'automate ne lit ses entrées qu\'au début de chaque cycle. Rendez le cycle plus long que l\'impulsion et regardez des impulsions se perdre.'));
    var cv = K.canvas(fr.view, R(0.56, 0.8));
    var sTs = K.slider(fr.ctl, { label: L('Cycle time (scan)', 'Temps de cycle'), min: 1, max: 40, value: 10, unit: ' ms', on: resetStats });
    var sPw = K.slider(fr.ctl, { label: L('Width of a sensor pulse', 'Largeur d\'une impulsion capteur'), min: 2, max: 30, value: 8, unit: ' ms', on: resetStats });
    var spd = K.seg(fr.ctl, L('Speed', 'Vitesse'), [['0.05', '× 1/20'], ['0.2', '× 1/5']], '0.05');
    var read = K.readouts(fr.side);
    var chal = K.challenge(fr.side, L('Pulses of 4 ms: choose a cycle time so that 15 pulses in a row are all seen.', 'Impulsions de 4 ms : choisissez un temps de cycle pour que 15 impulsions de suite soient toutes vues.'));
    var t = 0, nextScan = 0, scanStart = 0, img = 0, out = 0, pending = 0;
    var pulseOn = false, pulseEnd = 0, nextPulse = 20, seen = false, nSent = 0, nSeen = 0, nMiss = 0, streak = 0, lastResp = null, pulseT0 = 0;
    var trI = [[-1e9, 0]], trM = [[-1e9, 0]], trQ = [[-1e9, 0]], scans = [];
    function resetStats() { nSent = nSeen = nMiss = streak = 0; lastResp = null; }
    function step(dt) {
      var Ts = sTs.get(), Pw = sPw.get(), end = t + dt;
      while (t < end) {
        var h = Math.min(0.1, end - t); t += h;
        if (!pulseOn && t >= nextPulse) { pulseOn = true; pulseT0 = t; pulseEnd = t + Pw; seen = false; nSent++; push(trI, t, 1); }
        if (pulseOn && t >= pulseEnd) { pulseOn = false; push(trI, t, 0); if (seen) { nSeen++; streak++; } else { nMiss++; streak = 0; } nextPulse = t + 55 + Math.random() * 37; }
        if (t >= nextScan) {                    // end of a cycle: write the outputs, then read the inputs for the next one
          out = pending; push(trQ, t, out);
          if (out && lastResp === null && seen) lastResp = t - pulseT0;
          img = pulseOn ? 1 : 0; if (img) seen = true;
          push(trM, t, img); pending = img;
          scanStart = t; nextScan = t + Ts; scans.push(t);
        }
      }
      if (!pulseOn && out === 0) lastResp = lastResp;   // keep the last measure
      var tmin = t - 220; prune(trI, tmin); prune(trM, tmin); prune(trQ, tmin); while (scans.length && scans[0] < tmin) scans.shift();
      if (sPw.get() === 4 && streak >= 15) chal(true);
    }
    function draw() {
      var x = cv.x, W = cv.w, H = cv.h, C = K.C; K.clear(cv);
      // the cycle wheel
      var R = Math.min(H * 0.28, W * 0.1), cx = R + 24, cy = H * 0.46;
      var parts = [[0.15, C.b, L('read', 'lire')], [0.7, C.o, L('execute', 'exécuter')], [0.15, C.g, L('write', 'écrire')]], a0 = -Math.PI / 2;
      parts.forEach(function (p, i) { var a1 = a0 + p[0] * Math.PI * 2; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R, a0, a1); x.closePath(); x.fillStyle = p[1]; x.globalAlpha = 0.3; x.fill(); x.globalAlpha = 1; a0 = a1; });
      K.text(cv, L('read', 'lire'), cx + R * 0.35, cy - R - 8, C.b, 11, 'left', true); K.text(cv, L('write', 'écrire'), cx - R * 0.35, cy - R - 8, C.g, 11, 'right', true); K.text(cv, L('execute', 'exécuter'), cx, cy + R * 0.45, C.ink, 11, 'center', true);
      dot(x, cx, cy, R, null, C.axis);
      var ph = ((t - scanStart) / sTs.get()) % 1, ap = -Math.PI / 2 + ph * Math.PI * 2;
      ln(x, cx, cy, cx + Math.cos(ap) * R, cy + Math.sin(ap) * R, C.y, 3);
      K.text(cv, L('cycle', 'cycle') + ' ' + sTs.get() + ' ms', cx, cy + R + 18, C.axis, 11, 'center');
      // the traces
      var X0 = cx + R + 104, X1 = W - 12, t0 = t - 200, rows = [[trI, L('sensor', 'capteur'), C.o], [trM, L('input image', 'image entrée'), C.b], [trQ, L('output', 'sortie'), C.g]];
      var top = 30, rh = (H - top - 12) / 3;
      scans.forEach(function (s) { var px = X0 + (s - t0) / 200 * (X1 - X0); if (px >= X0) ln(x, px, top - 6, px, H - 22, C.grid, 1, [3, 4]); });
      rows.forEach(function (r, i) { var yb = top + rh * (i + 1) - 10; K.text(cv, r[1], X0 - 8, yb - rh * 0.25, C.ink, 11, 'right'); trace(x, r[0], t0, t, X0, X1, yb, rh * 0.55, r[2]); });
      K.text(cv, L('┆ = inputs read', '┆ = lecture des entrées'), X0, 14, C.axis, 10);
      K.text(cv, L('last 200 ms', '200 dernières ms'), X1, 14, C.axis, 10, 'right');
    }
    function show() {
      read([[L('Pulses sent', 'Impulsions envoyées'), nSent], [L('Seen by the PLC', 'Vues par l\'automate'), nSeen, 'ok'], [L('Missed', 'Perdues'), nMiss, nMiss ? 'bad' : ''],
        [L('Seen in a row', 'Vues de suite'), streak], [L('Worst-case response ≈ 2 × cycle', 'Réponse au pire ≈ 2 × cycle'), (2 * sTs.get()) + ' ms']]);
    }
    fit(cv, draw);
    var acc = 0; loop(w, function (dt) { step(dt * 1000 * +spd.get()); draw(); acc += dt; if (acc > 0.2) { acc = 0; show(); } });
    draw(); show();
  };

  // ================================================================ 2. wiring a sensor and a stop button
  K.W['plc-wire'] = function (w) {
    var fr = K.frame(w, L('Lab — wiring: PNP or NPN, sink or source, NC stop', 'Labo — câblage : PNP ou NPN, entrée sink ou source, arrêt NF'),
      L('A 3-wire inductive sensor on input I0.0 and a stop button on I0.1, with a 24 V DC supply. The current only flows through the input when the sensor switches the opposite polarity to the common of the inputs.', 'Un capteur inductif 3 fils sur l\'entrée I0.0 et un bouton d\'arrêt sur I0.1, avec une alimentation 24 V continu. Le courant ne traverse l\'entrée que si le capteur commute la polarité opposée au commun des entrées.'));
    var cv = K.canvas(fr.view, R(0.56, 0.95));
    var sens = K.seg(fr.ctl, L('Sensor', 'Capteur'), [['pnp', 'PNP (+24 V)'], ['npn', 'NPN (0 V)']], 'pnp', draw);
    var com = K.seg(fr.ctl, L('Common 1M of the inputs', 'Commun 1M des entrées'), [['0', L('to 0 V (sink)', 'au 0 V (sink)')], ['24', L('to +24 V (source)', 'au +24 V (source)')]], '0', draw);
    var obj = K.check(fr.ctl, L('Metal part in front of the sensor', 'Pièce métallique devant le capteur'), true, draw);
    var stopT = K.seg(fr.ctl, L('Stop button contact', 'Contact du bouton d\'arrêt'), [['nc', L('NC (normally closed)', 'NF (normalement fermé)')], ['no', L('NO (normally open)', 'NO (normalement ouvert)')]], 'nc', function () { run = true; draw(); });
    var cut = K.check(fr.ctl, L('Cut the wire of the stop button', 'Couper le fil du bouton d\'arrêt'), false, function () { if (cut.checked) cutSeen = true; draw(); });
    var r = row(fr.ctl);
    var bStop = hold(r, L('Press Stop', 'Appuyer sur Arrêt'), function (v) { if (v && stopSeen()) run = false; draw(); });
    btn(r, L('Start the machine', 'Démarrer la machine'), function () { run = true; draw(); });
    var read = K.readouts(fr.side);
    var chal = K.challenge(fr.side, L('Make I0.0 light up with an NPN sensor, then choose the stop wiring that still stops the machine when its wire is cut.', 'Allumez I0.0 avec un capteur NPN, puis choisissez le câblage d\'arrêt qui arrête encore la machine quand son fil est coupé.'));
    var run = true, cutSeen = false, npnOK = false;
    function sensorOn() { return obj.checked; }
    function i0() { var out = sensorOn() ? (sens.get() === 'pnp' ? 24 : 0) : null; if (out === null) return 0; return Math.abs(out - +com.get()) > 12 ? 1 : 0; }
    // the stop input: the signal arrives through the button contact (to +24 V, common at 0 V)
    function i1raw() { if (cut.checked) return 0; var closed = stopT.get() === 'nc' ? !bStop.get() : bStop.get(); return closed ? 1 : 0; }
    function stopSeen() { return stopT.get() === 'nc' ? i1raw() === 0 : i1raw() === 1; }
    function draw() {
      if (stopSeen() && (stopT.get() === 'nc')) run = false;
      var x = cv.x, W = cv.w, H = cv.h, C = K.C; K.clear(cv);
      var yP = 26, yN = H - 22, on0 = i0(), on1 = i1raw();
      ln(x, 20, yP, W - 20, yP, C.r, 3); ln(x, 20, yN, W - 20, yN, C.b, 3);
      K.text(cv, '+24 V', 24, yP - 8, C.r, 12, 'left', true); K.text(cv, '0 V', 24, yN + 16, C.b, 12, 'left', true);
      // sensor
      var sx = W * 0.2, sy = H * 0.42;
      box(x, sx - 34, sy - 26, 68, 52, C.box, C.axis, 8);
      K.text(cv, sens.get().toUpperCase(), sx, sy - 6, C.ink, 13, 'center', true);
      K.text(cv, L('sensor', 'capteur'), sx, sy + 12, C.axis, 10, 'center');
      dot(x, sx + 24, sy - 16, 4, sensorOn() ? C.y : C.grid);
      ln(x, sx - 20, sy - 26, sx - 20, yP, '#a0522d', 3); K.text(cv, 'BN', sx - 26, yP + 16, '#c97a4a', 10, 'right');
      ln(x, sx + 20, sy + 26, sx + 20, yN, C.b, 3); K.text(cv, 'BU', sx + 26, yN - 6, C.b, 10);
      // PLC input block
      var px = W * 0.6, pw = W * 0.35, py = H * 0.28, ph = H * 0.4;
      box(x, px, py, pw, ph, C.box, C.axis, 10);
      K.text(cv, L('PLC inputs', 'Entrées API'), px + pw / 2, py + 16, C.ink, 12, 'center', true);
      var tI0 = px + pw * 0.22, tI1 = px + pw * 0.5, tM = px + pw * 0.8;
      [[tI0, 'I0.0', on0], [tI1, 'I0.1', on1], [tM, '1M', null]].forEach(function (p) {
        dot(x, p[0], py + ph, 6, C.bg, C.ink); K.text(cv, p[1], p[0], py + ph - 12, C.ink, 10, 'center', true);
        if (p[2] !== null) { dot(x, p[0], py + 36, 6, p[2] ? C.g : C.grid, C.axis); }
      });
      // sensor output (black) to I0.0
      var actF = on0 ? C.g : C.mute;
      var bxh = W * 0.4, yw = py + ph + 16;
      x.strokeStyle = actF; x.lineWidth = 3; x.beginPath(); x.moveTo(sx, sy + 26); x.lineTo(sx, yw); x.lineTo(bxh - 8, yw); x.arc(bxh, yw, 8, Math.PI, 0, false); x.lineTo(tI0, yw); x.lineTo(tI0, py + ph + 6); x.stroke();
      K.text(cv, 'BK', sx + 6, sy + 42, C.ink, 10);
      // common
      var comY = com.get() === '0' ? yN : yP;
      ln(x, tM, py + ph + 6, tM, comY, com.get() === '0' ? C.b : C.r, 3);
      // stop button: +24 V → contact → I0.1
      var bx = W * 0.4, by = H * 0.52;
      ln(x, bx, yP, bx, by - 14, C.r, 3);
      var closed = stopT.get() === 'nc' ? !bStop.get() : bStop.get();
      x.strokeStyle = C.ink; x.lineWidth = 3; x.beginPath(); x.moveTo(bx, by - 14); x.lineTo(bx + (closed ? 0 : 12), by + 8); x.stroke();
      dot(x, bx, by - 14, 3, C.ink); dot(x, bx, by + 10, 3, C.ink);
      K.text(cv, stopT.get() === 'nc' ? L('Stop NC', 'Arrêt NF') : L('Stop NO', 'Arrêt NO'), bx + 8, yP + 18, C.ink, 10, 'left', true);
      var wcol = on1 ? C.g : C.mute;
      if (cut.checked) { ln(x, bx, by + 10, bx, by + 24, wcol, 3); ln(x, bx, by + 34, bx, py + ph + 30, C.mute, 3); K.text(cv, '✂', bx + 6, by + 33, C.r, 14); }
      else ln(x, bx, by + 10, bx, py + ph + 30, wcol, 3);
      ln(x, bx, py + ph + 30, tI1, py + ph + 30, cut.checked ? C.mute : wcol, 3); ln(x, tI1, py + ph + 30, tI1, py + ph + 6, cut.checked ? C.mute : wcol, 3);
      // machine
      K.text(cv, run ? L('MOTOR RUNNING', 'MOTEUR EN MARCHE') : L('motor stopped', 'moteur arrêté'), W - 24, py - 12, run ? C.g : C.axis, 12, 'right', true);
      if (sens.get() === 'npn' && on0) npnOK = true;
      if (npnOK && stopT.get() === 'nc' && cutSeen) chal(true);
      read([[L('Voltage across I0.0', 'Tension aux bornes de I0.0'), on0 ? '24 V' : '0 V'], ['I0.0', on0 ? L('1 (LED on)', '1 (LED allumée)') : '0', on0 ? 'ok' : ''], ['I0.1', String(on1)],
        [L('Wire cut detected?', 'Fil coupé détecté ?'), cut.checked ? (stopT.get() === 'nc' ? L('yes: the machine stops', 'oui : la machine s\'arrête') : L('NO: Stop no longer works!', 'NON : l\'arrêt ne marche plus !')) : '—', cut.checked ? (stopT.get() === 'nc' ? 'ok' : 'bad') : '']]);
    }
    fit(cv, draw); draw();
  };

  // ================================================================ 3. the start/stop latching rung
  K.W['plc-ladder'] = function (w) {
    var fr = K.frame(w, L('Lab — the self-holding (latching) rung', 'Labo — le réseau d\'auto-maintien'),
      L('Start S1 (NO) on I0.0, Stop S0 on I0.1, contactor KM1 on Q0.0. Green = the current passes. Press Start, release it: the motor stays on thanks to the KM1 contact in parallel.', 'Marche S1 (NO) sur I0.0, Arrêt S0 sur I0.1, contacteur KM1 sur Q0.0. Vert = le courant passe. Appuyez sur Marche, relâchez : le moteur reste en marche grâce au contact KM1 en parallèle.'));
    var cv = K.canvas(fr.view, R(0.42, 0.7));
    var r = row(fr.ctl);
    var bS = hold(r, L('S1 Start', 'S1 Marche')), bO = hold(r, L('S0 Stop', 'S0 Arrêt'));
    var wired = K.seg(fr.ctl, L('S0 is wired', 'S0 est câblé'), [['nc', L('NC (safe)', 'NF (sûr)')], ['no', 'NO']], 'nc');
    var cont = K.seg(fr.ctl, L('Contact used for S0 in the program', 'Contact utilisé pour S0 dans le programme'), [['no', L('NO  –| |–', 'NO  –| |–')], ['nc', L('NC  –|/|–', 'NF  –|/|–')]], 'no');
    var cut = K.check(fr.ctl, L('Cut the wire of S0', 'Couper le fil de S0'), false);
    var read = K.readouts(fr.side);
    var chal = K.challenge(fr.side, L('Find the pair (wiring, contact) for which Start and Stop work AND a cut wire stops the motor.', 'Trouvez le couple (câblage, contact) pour lequel Marche et Arrêt fonctionnent ET un fil coupé arrête le moteur.'));
    var KM = false, ok1 = false, ok2 = false, ok3 = false, acc = 0, cycles = 0;
    function I01() { if (cut.checked) return 0; return wired.get() === 'nc' ? (bO.get() ? 0 : 1) : (bO.get() ? 1 : 0); }
    function scan() {
      var i0 = bS.get() ? 1 : 0, i1 = I01(), c1 = cont.get() === 'no' ? i1 : 1 - i1, was = KM;
      KM = !!((i0 || KM) && c1); cycles++;
      var good = wired.get() === 'nc' && cont.get() === 'no';
      if (good && was && !KM && bO.get()) ok1 = true;
      if (good && !was && KM && bS.get()) ok2 = true;
      if (good && was && !KM && cut.checked) ok3 = true;
      if (ok1 && ok2 && ok3) chal(true);
      return { i0: i0, i1: i1, c1: c1 };
    }
    var s = scan();
    function draw() {
      var x = cv.x, W = cv.w, H = cv.h, C = K.C; K.clear(cv);
      var L0 = 30, R0 = W - 30, y1 = H * 0.36, y2 = H * 0.72, xa = W * 0.16, xb = W * 0.42, xc = W * 0.75;
      ln(x, L0, 14, L0, H - 14, C.g, 4); ln(x, R0, 14, R0, H - 14, C.axis, 4);
      var on = function (v) { return v ? C.g : C.mute; };
      var pA = s.i0 || KM, pB = pA && s.c1;
      // branch 1: I0.0 ; branch 2: Q0.0
      ln(x, L0, y1, xa - 14, y1, C.g, 3); ln(x, xa + 14, y1, xb - 30, y1, on(s.i0), 3);
      ln(x, L0 + 20, y1, L0 + 20, y2, C.g, 3); ln(x, L0 + 20, y2, xa - 14, y2, C.g, 3); ln(x, xa + 14, y2, xb - 30, y2, on(KM), 3); ln(x, xb - 30, y1, xb - 30, y2, on(pA), 3);
      ln(x, xb - 30, y1, xb - 14, y1, on(pA), 3); ln(x, xb + 14, y1, xc - 22, y1, on(pB), 3); ln(x, xc + 22, y1, R0, y1, on(pB), 3);
      function contact(cx, cy, nc, v, name, addr) {
        ln(x, cx - 14, cy - 14, cx - 14, cy + 14, on(v), 3); ln(x, cx + 14, cy - 14, cx + 14, cy + 14, on(v), 3);
        if (nc) ln(x, cx - 16, cy + 14, cx + 16, cy - 14, C.ink, 2);
        K.text(cv, name, cx, cy - 22, C.ink, 12, 'center', true); K.text(cv, addr, cx, cy + 30, C.axis, 10, 'center');
      }
      contact(xa, y1, false, s.i0, 'S1', 'I0.0'); contact(xa, y2, false, KM, 'KM1', 'Q0.0'); contact(xb, y1, cont.get() === 'nc', s.c1, 'S0', 'I0.1');
      x.strokeStyle = on(pB); x.lineWidth = 3; x.beginPath(); x.arc(xc - 6, y1, 16, Math.PI * 0.7, Math.PI * 1.3); x.stroke(); x.beginPath(); x.arc(xc + 6, y1, 16, -Math.PI * 0.3, Math.PI * 0.3); x.stroke();
      K.text(cv, 'KM1', xc, y1 - 22, C.ink, 12, 'center', true); K.text(cv, 'Q0.0', xc, y1 + 30, C.axis, 10, 'center');
      K.text(cv, KM ? L('motor ON', 'moteur EN MARCHE') : L('motor off', 'moteur arrêté'), xc, y2 + 6, KM ? C.g : C.axis, 13, 'center', true);
      K.text(cv, 'KM1 = (S1 + KM1) · S0', W / 2, H - 8, C.axis, 11, 'center');
    }
    function show() { read([['I0.0 (S1)', String(s.i0)], ['I0.1 (S0)', String(s.i1)], [L('S0 contact passes', 'Contact S0 passant'), s.c1 ? L('yes', 'oui') : L('no', 'non')], ['Q0.0 (KM1)', KM ? '1' : '0', KM ? 'ok' : ''],
      [L('Cycles run', 'Cycles exécutés'), cycles]]); }
    fit(cv, draw);
    loop(w, function (dt) { acc += dt; if (acc >= 0.05) { acc = 0; s = scan(); draw(); show(); } });
    draw(); show();
  };

  // ================================================================ 4. edges, counting and SR / RS
  K.W['plc-edge'] = function (w) {
    var fr = K.frame(w, L('Lab — why we need edges', 'Labo — pourquoi il faut des fronts'),
      L('A bottle passes in front of sensor B1 (cycle time 10 ms). Counter A adds 1 at every cycle where B1 = 1; counter B adds 1 on the rising edge only (R_TRIG, the –|P|– contact). Below, a bistable: compare SR (set wins) and RS (reset wins).', 'Une bouteille passe devant le capteur B1 (cycle de 10 ms). Le compteur A ajoute 1 à chaque cycle où B1 = 1 ; le compteur B ajoute 1 sur le front montant seulement (R_TRIG, le contact –|P|–). En dessous, une bascule : comparez SR (Set prioritaire) et RS (Reset prioritaire).'));
    var cv = K.canvas(fr.view, R(0.5, 0.8));
    var r = row(fr.ctl);
    var bB = hold(r, L('Bottle in front of B1', 'Bouteille devant B1'));
    var auto = K.check(fr.ctl, L('Conveyor running (a bottle every 0.8 s)', 'Convoyeur en marche (une bouteille toutes les 0,8 s)'), false);
    btn(row(fr.ctl), L('Reset the counters', 'Remettre les compteurs à zéro'), function () { cA = cB = 0; });
    var typ = K.seg(fr.ctl, L('Bistable block', 'Bascule'), [['sr', L('SR: set dominant', 'SR : Set prioritaire')], ['rs', L('RS: reset dominant', 'RS : Reset prioritaire')]], 'sr');
    var r2 = row(fr.ctl); var bSet = hold(r2, 'S'), bRes = hold(r2, 'R');
    var read = K.readouts(fr.side);
    var chal = K.challenge(fr.side, L('Let 10 bottles pass: counter B must read exactly 10. How much does counter A read?', 'Laissez passer 10 bouteilles : le compteur B doit afficher exactement 10. Combien affiche le compteur A ?'));
    var t = 0, acc = 0, prev = 0, cA = 0, cB = 0, Q = 0, aT = 0, trI = [[-1e9, 0]], trP = [[-1e9, 0]];
    function scan() {
      t += 10; aT += 10;
      var autoOn = auto.checked && (aT % 800) < 180;
      var I = (bB.get() || autoOn) ? 1 : 0, P = I && !prev ? 1 : 0; prev = I;
      if (I) cA++; if (P) cB++;
      push(trI, t, I); push(trP, t, P); prune(trI, t - 3000); prune(trP, t - 3000);
      var S = bSet.get(), R = bRes.get();
      Q = typ.get() === 'sr' ? (S || (!R && Q) ? 1 : 0) : (!R && (S || Q) ? 1 : 0);
      if (cB === 10 && cA > 10) chal(true);
    }
    function draw() {
      var x = cv.x, W = cv.w, H = cv.h, C = K.C; K.clear(cv);
      var X0 = 110, X1 = W - 16, t0 = t - 3000;
      K.text(cv, 'B1', X0 - 10, H * 0.24, C.ink, 12, 'right', true); trace(x, trI, t0, t, X0, X1, H * 0.3, H * 0.18, C.o);
      K.text(cv, L('edge P', 'front P'), X0 - 10, H * 0.52, C.ink, 12, 'right', true); trace(x, trP, t0, t, X0, X1, H * 0.58, H * 0.18, C.y);
      K.text(cv, L('last 3 s · 1 cycle = 10 ms', '3 dernières s · 1 cycle = 10 ms'), X1, 14, C.axis, 10, 'right');
      var bw = (W - 32 - 70) / 2;
      box(x, 16, H * 0.72, bw, H * 0.24, C.box, C.r, 8); K.text(cv, L('A: no edge', 'A : sans front'), 26, H * 0.80, C.axis, 10); K.text(cv, String(cA), 26, H * 0.92, C.r, 18, 'left', true);
      box(x, 24 + bw, H * 0.72, bw, H * 0.24, C.box, C.g, 8); K.text(cv, L('B: on the edge', 'B : sur le front'), 34 + bw, H * 0.80, C.axis, 10); K.text(cv, String(cB), 34 + bw, H * 0.92, C.g, 18, 'left', true);
      var lx = W - 40; dot(x, lx, H * 0.86, 15, Q ? C.y : C.grid, C.axis); K.text(cv, 'Q', lx, H * 0.86 + 5, Q ? C.bg : C.ink, 12, 'center', true);
      K.text(cv, typ.get().toUpperCase(), lx, H * 0.86 - 22, C.ink, 11, 'center', true);
    }
    function show() { read([[L('Counter A (every cycle)', 'Compteur A (chaque cycle)'), cA, 'bad'], [L('Counter B (rising edges)', 'Compteur B (fronts montants)'), cB, 'ok'], ['S · R', (bSet.get() ? 1 : 0) + ' · ' + (bRes.get() ? 1 : 0)], ['Q', String(Q)]]); }
    fit(cv, draw);
    loop(w, function (dt) { acc += dt * 1000; while (acc >= 10) { acc -= 10; scan(); } draw(); show(); });
    draw(); show();
  };

  // ================================================================ 5. timers TON / TOF / TP
  K.W['plc-timer'] = function (w) {
    var fr = K.frame(w, L('Lab — the three IEC timers', 'Labo — les trois temporisations CEI'),
      L('Hold IN and watch Q and the elapsed time ET. TON delays the switch-on, TOF delays the switch-off, TP gives a pulse of fixed length.', 'Maintenez IN et regardez Q et le temps écoulé ET. TON retarde la mise à 1, TOF retarde la mise à 0, TP donne une impulsion de durée fixe.'));
    var cv = K.canvas(fr.view, R(0.46, 0.75));
    var typ = K.seg(fr.ctl, L('Timer', 'Temporisation'), [['ton', 'TON'], ['tof', 'TOF'], ['tp', 'TP']], 'ton', function () { et = 0; q = 0; });
    var pt = K.slider(fr.ctl, { label: 'PT', min: 0.5, max: 5, step: 0.5, value: 2, fmt: function (v) { return f(v, 1) + ' s'; } });
    var r = row(fr.ctl); var bIn = hold(r, 'IN');
    var read = K.readouts(fr.side);
    var chal = K.challenge(fr.side, L('With TON, tap IN shorter than PT (Q must stay 0: a filter), then hold it longer than PT.', 'Avec TON, appuyez sur IN moins longtemps que PT (Q doit rester à 0 : un filtre), puis maintenez plus longtemps que PT.'));
    var t = 0, et = 0, q = 0, prevIn = 0, tpRun = false, trIn = [[-1e9, 0]], trQ = [[-1e9, 0]], trE = [[-1e9, 0]], short = false, long = false, pressT = 0;
    function step(dt) {
      t += dt; var IN = bIn.get() ? 1 : 0, P = pt.get(), k = typ.get();
      if (k === 'ton') { if (IN) { et = Math.min(P, et + dt); q = et >= P ? 1 : 0; } else { et = 0; q = 0; } }
      else if (k === 'tof') { if (IN) { et = 0; q = 1; } else if (q) { et = Math.min(P, et + dt); if (et >= P) q = 0; } }
      else { if (IN && !prevIn && !tpRun) { tpRun = true; et = 0; } if (tpRun) { et = Math.min(P, et + dt); q = 1; if (et >= P) { tpRun = false; q = 0; } } else if (!IN) et = 0; }
      if (IN && !prevIn) pressT = t;
      if (!IN && prevIn && k === 'ton') { var d = t - pressT; if (d < P && d > 0.1) short = true; }
      if (IN && k === 'ton' && q) long = true;
      if (short && long) chal(true);
      prevIn = IN;
      push(trIn, t, IN); push(trQ, t, q); trE.push([t, et / P]); prune(trIn, t - 12); prune(trQ, t - 12); while (trE.length > 2 && trE[1][0] < t - 12) trE.shift();
    }
    function draw() {
      var x = cv.x, W = cv.w, H = cv.h, C = K.C; K.clear(cv);
      var X0 = 60, X1 = W - 14, t0 = t - 12, rh = (H - 30) / 3;
      [[trIn, 'IN', C.o, false], [trQ, 'Q', C.g, false], [trE, 'ET', C.b, true]].forEach(function (rw, i) {
        var yb = 12 + rh * (i + 1) - 8; K.text(cv, rw[1], X0 - 10, yb - rh * 0.25, C.ink, 13, 'right', true);
        ln(x, X0, yb, X1, yb, C.grid, 1); trace(x, rw[0], t0, t, X0, X1, yb, rh * 0.6, rw[2], rw[3]);
        if (rw[3]) { ln(x, X0, yb - rh * 0.6, X1, yb - rh * 0.6, C.grid, 1, [4, 4]); K.text(cv, 'PT', X1, yb - rh * 0.6 - 4, C.axis, 10, 'right'); }
      });
      for (var s = Math.ceil(t0); s <= t; s++) { var px = X0 + (s - t0) / 12 * (X1 - X0); ln(x, px, H - 18, px, H - 12, C.axis, 1); }
      K.text(cv, L('12 s window, ticks every second', 'fenêtre de 12 s, un trait par seconde'), X0, H - 2, C.axis, 10);
    }
    function show() { read([['IN', bIn.get() ? '1' : '0'], ['Q', String(q), q ? 'ok' : ''], ['ET', f(et, 2) + ' s'], ['PT', f(pt.get(), 1) + ' s']]); }
    fit(cv, draw);
    loop(w, function (dt) { step(dt); draw(); show(); });
    draw(); show();
  };

  // ================================================================ 6. a live Grafcet with an AND divergence
  K.W['plc-grafcet'] = function (w) {
    var fr = K.frame(w, L('Lab — a drilling station in Grafcet', 'Labo — un poste de perçage en Grafcet'),
      L('Press Dcy with a part present. After clamping, an AND divergence starts two branches at the same time: drilling (down, up) and spraying coolant for 4 s. The AND convergence waits for both before unclamping. Active steps are in yellow, a fireable transition in green.', 'Appuyez sur Dcy avec une pièce présente. Après le serrage, une divergence en ET lance deux branches en même temps : le perçage (descente, remontée) et l\'arrosage pendant 4 s. La convergence en ET attend les deux avant de desserrer. Étapes actives en jaune, transition franchissable en vert.'));
    var cv = K.canvas(fr.view, R(0.9, 1.25));
    var part = K.check(fr.ctl, L('Part present (p)', 'Pièce présente (p)'), true);
    var jam = K.check(fr.ctl, L('Fault: the drill is jammed (b1 never reached)', 'Défaut : le foret est bloqué (b1 jamais atteint)'), false);
    var r = row(fr.ctl); var bD = hold(r, 'Dcy');
    var read = K.readouts(fr.side);
    var chal = K.challenge(fr.side, L('Run two complete cycles. Then jam the drill and note which step stays active, and why the coolant branch waits.', 'Faites deux cycles complets. Puis bloquez le foret et notez quelle étape reste active, et pourquoi la branche d\'arrosage attend.'));
    // process: clamp position c (0..1), drill height z (0 top .. 1 bottom), coolant timer
    var X = { 0: 1 }, act = {}, tStep = {}, c = 0, z = 0, cycles = 0, acc = 0;
    var steps = [[0, L('wait', 'attente'), ''], [1, L('clamp', 'serrer'), 'SER'], [2, L('drill down', 'descendre'), 'DESC · ROT'], [3, L('drill up', 'remonter'), 'MONT · ROT'], [4, '', ''], [5, L('coolant', 'arroser'), 'ARR'], [6, '', ''], [7, L('unclamp', 'desserrer'), 'DES']];
    var sens = function () { return { dcy: bD.get(), p: part.checked, s1: c > 0.98, s0: c < 0.02, b1: z > 0.98, h1: z < 0.02, t5: (X[5] && tStep[5] >= 4) }; };
    // transitions: [from steps, to steps, condition, label]
    var TR = [
      [[0], [1], function (s) { return s.dcy && s.p && s.h1 && s.s0; }, 'Dcy · p'],
      [[1], [2, 5], function (s) { return s.s1; }, L('s1 (clamped)', 's1 (serré)')],
      [[2], [3], function (s) { return s.b1; }, 'b1'],
      [[3], [4], function (s) { return s.h1; }, 'h1'],
      [[5], [6], function (s) { return s.t5; }, '4 s/X5'],
      [[4, 6], [7], function () { return true; }, '= 1'],
      [[7], [0], function (s) { return s.s0; }, L('s0 (released)', 's0 (desserré)')]
    ];
    function evolve(dt) {
      Object.keys(X).forEach(function (k) { if (X[k]) tStep[k] = (tStep[k] || 0) + dt; });
      var s = sens(), fire = TR.filter(function (tr) { return tr[0].every(function (k) { return X[k]; }) && tr[2](s); });
      var off = {}, on = {};                       // rules 3 and 4: all fireable transitions fire together
      fire.forEach(function (tr) { tr[0].forEach(function (k) { off[k] = 1; }); tr[1].forEach(function (k) { on[k] = 1; }); if (tr[1][0] === 0) cycles++; });
      Object.keys(off).forEach(function (k) { X[k] = 0; }); Object.keys(on).forEach(function (k) { X[k] = 1; tStep[k] = 0; });   // rule 5: activation wins
      act = { SER: X[1], DESC: X[2], MONT: X[3], ROT: X[2] || X[3], ARR: X[5], DES: X[7] };
      if (act.SER) c = Math.min(1, c + dt / 0.8); if (act.DES) c = Math.max(0, c - dt / 0.8);
      if (act.DESC && !jam.checked) z = Math.min(1, z + dt / 2.2); else if (act.DESC && jam.checked) z = Math.min(0.62, z + dt / 2.2);
      if (act.MONT) z = Math.max(0, z - dt / 1.2);
      if (cycles >= 2 && jam.checked && X[2] && X[6]) chal(true);
    }
    function draw() {
      var x = cv.x, W = cv.w, H = cv.h, C = K.C; K.clear(cv);
      var s = sens(), sw = 38, gx = W * 0.3, bx1 = W * 0.18, bx2 = W * 0.48, dy = H / 10;
      var pos = { 0: [gx, dy * 0.7], 1: [gx, dy * 2.1], 2: [bx1, dy * 3.9], 3: [bx1, dy * 5.3], 4: [bx1, dy * 6.6], 5: [bx2, dy * 3.9], 6: [bx2, dy * 5.3], 7: [gx, dy * 8.3] };
      function stepBox(k) {
        var p = pos[k], st = steps[k], a = X[k];
        box(x, p[0] - sw / 2, p[1] - sw / 2 + 4, sw, sw - 8, a ? C.y : C.box, C.ink, 3);
        if (k === 0) box(x, p[0] - sw / 2 + 4, p[1] - sw / 2 + 8, sw - 8, sw - 16, null, a ? C.bg : C.ink, 2);
        K.text(cv, String(k), p[0], p[1] + 5, a ? C.bg : C.ink, 14, 'center', true);
        if (st[2]) { box(x, p[0] + sw / 2 + 10, p[1] - 11, Math.max(64, st[2].length * 8 + 12), 22, a ? 'rgba(78,209,127,0.2)' : null, C.axis, 3); ln(x, p[0] + sw / 2, p[1], p[0] + sw / 2 + 10, p[1], C.axis, 1.5); K.text(cv, st[2], p[0] + sw / 2 + 16, p[1] + 4, C.ink, 11, 'left', true); }
      }
      function trans(px, py, i) { var tr = TR[i], en = tr[0].every(function (k) { return X[k]; }), ok = en && tr[2](s); ln(x, px - 10, py, px + 10, py, ok ? C.g : C.ink, 3); K.text(cv, tr[3], px + 16, py + 4, ok ? C.g : C.axis, 11); }
      var V = function (x1, y1, y2) { ln(x, x1, y1, x1, y2, C.ink, 1.5); };
      var p = pos;
      V(gx, p[0][1] + 15, p[1][1] - 15); trans(gx, (p[0][1] + p[1][1]) / 2, 0);
      V(gx, p[1][1] + 15, dy * 2.95); trans(gx, dy * 2.8, 1);
      var yd = dy * 3.15; ln(x, bx1 - 10, yd - 2, bx2 + 10, yd - 2, C.ink, 1.5); ln(x, bx1 - 10, yd + 2, bx2 + 10, yd + 2, C.ink, 1.5); V(gx, dy * 2.85, yd - 2);
      V(bx1, yd + 2, p[2][1] - 15); V(bx2, yd + 2, p[5][1] - 15);
      V(bx1, p[2][1] + 15, p[3][1] - 15); trans(bx1, (p[2][1] + p[3][1]) / 2, 2);
      V(bx1, p[3][1] + 15, p[4][1] - 15); trans(bx1, (p[3][1] + p[4][1]) / 2, 3);
      V(bx2, p[5][1] + 15, p[6][1] - 15); trans(bx2, (p[5][1] + p[6][1]) / 2, 4);
      var yc = dy * 7.35; V(bx1, p[4][1] + 15, yc - 2); V(bx2, p[6][1] + 15, yc - 2);
      ln(x, bx1 - 10, yc - 2, bx2 + 10, yc - 2, C.ink, 1.5); ln(x, bx1 - 10, yc + 2, bx2 + 10, yc + 2, C.ink, 1.5);
      V(gx, yc + 2, p[7][1] - 15); trans(gx, yc + 12, 5);
      V(gx, p[7][1] + 15, H - 6); ln(x, gx, H - 6, 18, H - 6, C.ink, 1.5); ln(x, 18, H - 6, 18, 8, C.ink, 1.5); ln(x, 18, 8, gx, 8, C.ink, 1.5); V(gx, 8, p[0][1] - 15);
      trans(gx, (p[7][1] + 15 + H - 6) / 2, 6);
      for (var k = 0; k < 8; k++) stepBox(k);
      // the station, on the right
      var ox = W * 0.8, oy = H * 0.2, ow = W * 0.16;
      box(x, ox - ow / 2, oy + H * 0.44, ow, H * 0.05, C.box, C.axis, 2);
      if (part.checked) box(x, ox - ow * 0.25, oy + H * 0.36, ow * 0.5, H * 0.08, '#b0b8c4', C.axis, 2);
      var jx = ox - ow * 0.25 - 6 - (1 - c) * 18; box(x, jx - 14, oy + H * 0.37, 14, H * 0.06, C.p, C.axis, 2);
      var zy = oy + z * H * 0.16; box(x, ox - 12, oy - H * 0.06 + zy - oy, 24, H * 0.12, C.box, C.axis, 3);
      ln(x, ox, zy + H * 0.06, ox, zy + H * 0.14, act.ROT ? C.o : C.ink, 4);
      if (act.ARR) for (var d = 0; d < 6; d++) dot(x, ox + 16 + d * 3, oy + H * 0.2 + d * 9 + (Date.now() / 60 % 9), 2, C.b);
      K.text(cv, L('station', 'poste'), ox, oy - H * 0.1, C.axis, 11, 'center');
    }
    function show() {
      var s = sens(), act2 = Object.keys(X).filter(function (k) { return X[k]; });
      read([[L('Active steps', 'Étapes actives'), act2.map(function (k) { return 'X' + k; }).join(' ') || '—'], ['s0 · s1', (s.s0 ? 1 : 0) + ' · ' + (s.s1 ? 1 : 0)], ['h1 · b1', (s.h1 ? 1 : 0) + ' · ' + (s.b1 ? 1 : 0)],
        [L('Time in X5', 'Temps dans X5'), X[5] ? f(tStep[5] || 0, 1) + ' s' : '—'], [L('Complete cycles', 'Cycles complets'), cycles, 'ok']]);
    }
    fit(cv, draw);
    loop(w, function (dt) { evolve(dt); acc += dt; draw(); if (acc > 0.15) { acc = 0; show(); } });
    draw(); show();
  };

  // ================================================================ 7. a 4–20 mA sensor and its scaling
  K.W['plc-analog'] = function (w) {
    var fr = K.frame(w, L('Lab — a 4–20 mA pressure transmitter', 'Labo — un transmetteur de pression 4–20 mA'),
      L('A 0–10 bar transmitter on an analog input of a Siemens S7-1200 (SM 1231). The card turns 4…20 mA into 0…27 648; the program scales the raw value back into bar, and watches for a broken wire.', 'Un transmetteur 0–10 bar sur une entrée analogique de Siemens S7-1200 (SM 1231). La carte transforme 4…20 mA en 0…27 648 ; le programme remet la valeur brute en bar, et surveille la rupture de fil.'));
    var cv = K.canvas(fr.view, R(0.46, 0.9));
    var sp = K.slider(fr.ctl, { label: L('Real pressure in the pipe', 'Pression réelle dans le tuyau'), min: 0, max: 12, step: 0.1, value: 6.2, fmt: function (v) { return f(v, 1) + ' bar'; } });
    var cut = K.check(fr.ctl, L('Cut the cable of the transmitter', 'Couper le câble du transmetteur'), false);
    var noise = K.check(fr.ctl, L('Electrical noise (unshielded cable near a drive)', 'Bruit électrique (câble non blindé près d\'un variateur)'), false);
    var read = K.readouts(fr.side);
    var chal = K.challenge(fr.side, L('Set exactly 12.0 mA, then make the program raise the broken-wire alarm.', 'Réglez exactement 12,0 mA, puis faites lever l\'alarme de rupture de fil par le programme.'));
    var g12 = false, gCut = false, hist = [], tt = 0;
    function val() {
      var p = sp.get(), mA = cut.checked ? 0 : Math.min(22.8, 4 + 16 * p / 10);
      if (noise.checked && !cut.checked) mA += (Math.random() - 0.5) * 0.6;
      var raw = cut.checked ? 32767 : Math.round((mA - 4) / 16 * 27648);
      raw = Math.max(-4864, Math.min(32511, raw)); if (cut.checked) raw = 32767;
      var bar = raw / 27648 * 10, st = 'ok';
      if (mA < 3.6) st = 'cut'; else if (mA > 20.5) st = 'over';
      return { p: p, mA: mA, raw: raw, bar: bar, st: st };
    }
    function draw() {
      var v = val(), x = cv.x, W = cv.w, H = cv.h, C = K.C; K.clear(cv);
      // the line 4–20 mA against bar
      var X0 = 50, X1 = W * 0.55, Y0 = H - 30, Y1 = 18, sx = function (b) { return X0 + b / 12 * (X1 - X0); }, sy = function (m) { return Y0 - m / 24 * (Y0 - Y1); };
      ln(x, X0, Y0, X1, Y0, C.axis, 1.5); ln(x, X0, Y0, X0, Y1, C.axis, 1.5);
      [0, 4, 12, 20].forEach(function (m) { ln(x, X0 - 4, sy(m), X1, sy(m), C.grid, 1, [3, 4]); K.text(cv, m + ' mA', X0 - 6, sy(m) + 4, C.axis, 10, 'right'); });
      [0, 5, 10].forEach(function (b) { K.text(cv, b + ' bar', sx(b), Y0 + 16, C.axis, 10, 'center'); });
      ln(x, sx(0), sy(4), sx(10), sy(20), C.b, 2.5); ln(x, sx(10), sy(20), sx(12), sy(22.8), C.r, 2, [4, 3]);
      dot(x, sx(v.p), sy(v.mA), 6, v.st === 'ok' ? C.g : C.r, C.ink);
      ln(x, sx(v.p), sy(v.mA), sx(v.p), Y0, C.mute, 1, [2, 3]);
      // the chain transmitter → card → program
      var cx = W * 0.62, cw = W * 0.34, items = [[L('current', 'courant'), f(v.mA, 2) + ' mA', C.b], [L('raw value %IW96', 'valeur brute %IW96'), String(v.raw), C.p], [L('scaled value', 'valeur mise à l\'échelle'), v.st === 'cut' ? '— —' : f(v.bar, 2) + ' bar', C.g]];
      items.forEach(function (it, i) { var y = 22 + i * (H - 30) / 3.2; box(x, cx, y, cw, (H - 30) / 3.8, C.box, it[2], 8); K.text(cv, it[0], cx + 10, y + 16, C.axis, 10); K.text(cv, it[1], cx + 10, y + 36, C.ink, 16, 'left', true); });
      var alarm = v.st === 'cut' ? L('ALARM: broken wire (< 3.6 mA)', 'ALARME : rupture de fil (< 3,6 mA)') : v.st === 'over' ? L('Warning: over range (> 20.5 mA)', 'Attention : hors plage haute (> 20,5 mA)') : L('signal OK', 'signal OK');
      K.text(cv, alarm, cx + cw / 2, H - 8, v.st === 'ok' ? C.g : C.r, 12, 'center', true);
      if (Math.abs(v.mA - 12) < 0.05 && !noise.checked) g12 = true; if (v.st === 'cut') gCut = true; if (g12 && gCut) chal(true);
      read([[L('Real pressure', 'Pression réelle'), f(v.p, 1) + ' bar'], [L('Loop current', 'Courant de boucle'), f(v.mA, 2) + ' mA'], [L('Raw value', 'Valeur brute'), String(v.raw)], [L('Measured', 'Mesurée'), v.st === 'cut' ? '—' : f(v.bar, 2) + ' bar', v.st === 'ok' ? 'ok' : 'bad'],
        [L('Error', 'Écart'), v.st === 'cut' ? '—' : f(v.bar - v.p, 2) + ' bar']]);
    }
    fit(cv, draw);
    var acc = 0; loop(w, function (dt) { acc += dt; if (acc > (noise.checked ? 0.15 : 0.3)) { acc = 0; draw(); } });
    [sp.row, cut, noise].forEach(function (e) { (e.querySelector ? (e.querySelector('input') || e) : e).addEventListener('input', draw); });
    draw();
  };
})();
