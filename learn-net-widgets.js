// learn-net-widgets.js — the labs of the course "Industrial networks: PROFIBUS, PROFINET, switching and OPC UA" (learn-netind.html).
// Each lab registers itself in RAK.W (labkit.js) and is mounted on <div class="widget" data-widget="net-…">.
(function () {
  'use strict';
  var K = window.RAK; if (!K) return;
  var L = K.L, f = K.f;
  var R = function (wide, narrow) { return window.innerWidth < 640 ? narrow : wide; };

  function ln(x, x1, y1, x2, y2, col, w, dash) { x.strokeStyle = col; x.lineWidth = w || 2; x.setLineDash(dash || []); x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); x.setLineDash([]); }
  function box(x, bx, by, bw, bh, fill, stroke, r) { x.beginPath(); if (x.roundRect) x.roundRect(bx, by, bw, bh, r || 6); else x.rect(bx, by, bw, bh); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 1.5; x.stroke(); } }
  function dot(x, cx, cy, r, fill, stroke) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 1.5; x.stroke(); } }
  function btn(host, label, cb) { var b = K.el('button', { type: 'button', 'class': 'btn sm ghost' }, label); host.appendChild(b); b.addEventListener('click', cb); return b; }
  function row(host) { var d = K.el('div', { 'class': 'pl-btns' }); host.appendChild(d); return d; }
  function loop(w, tick) {
    var on = false, last = 0;
    var fr = function (t) { if (!on) return; var dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t; tick(dt); requestAnimationFrame(fr); };
    K.onView(w, function () { if (!on) { on = true; last = 0; requestAnimationFrame(fr); } }, function () { on = false; });
  }
  function fit(cv, draw) { K.redraws.push(function (resize) { if (resize) cv.fit(); draw(); }); }

  // ================================================================ 1. PROFIBUS DP: polling, speed and cable length
  K.W['net-profibus'] = function (w) {
    var fr = K.frame(w, L('Lab — a PROFIBUS DP segment', 'Labo — un segment PROFIBUS DP'),
      L('One DP master (the PLC) polls its slaves one after the other: a request with the outputs, an answer with the inputs. Choose the speed, the cable length and the number of slaves, and watch the bus cycle time.', 'Un maître DP (l\'automate) interroge ses esclaves l\'un après l\'autre : une requête avec les sorties, une réponse avec les entrées. Choisissez la vitesse, la longueur du câble et le nombre d\'esclaves, et regardez le temps de cycle du bus.'));
    var cv = K.canvas(fr.view, R(0.5, 0.85));
    var RATES = [['93.75', '93.75 k', 1200], ['187.5', '187.5 k', 1000], ['500', '500 k', 400], ['1500', '1.5 M', 200], ['12000', '12 M', 100]];
    var rate = K.seg(fr.ctl, L('Speed (bit/s)', 'Vitesse (bit/s)'), RATES.map(function (r) { return [r[0], r[1]]; }), '1500', draw);
    var sLen = K.slider(fr.ctl, { label: L('Cable length of the segment', 'Longueur du câble du segment'), min: 20, max: 1200, step: 10, value: 150, unit: ' m', on: draw });
    var sN = K.slider(fr.ctl, { label: L('Number of slaves', 'Nombre d\'esclaves'), min: 1, max: 30, value: 6, on: draw });
    var sB = K.slider(fr.ctl, { label: L('I/O bytes per slave (each way)', 'Octets d\'E/S par esclave (dans chaque sens)'), min: 1, max: 32, value: 8, on: draw });
    var term = K.check(fr.ctl, L('Terminating resistor ON at both ends', 'Résistance de terminaison sur ON aux deux bouts'), true, draw);
    var read = K.readouts(fr.side);
    var chal = K.challenge(fr.side, L('10 slaves of 8 bytes on 300 m of cable: find the speed that works AND gives a bus cycle under 10 ms.', '10 esclaves de 8 octets sur 300 m de câble : trouvez la vitesse qui marche ET donne un cycle bus de moins de 10 ms.'));
    var t = 0, cur = 0, errs = 0, polls = 0;
    function calc() {
      var r = RATES.filter(function (q) { return q[0] === rate.get(); })[0], kb = +r[0] * 1000, n = sN.get(), by = sB.get();
      var bits = ((9 + by) * 2 * 11 + 120);                       // request + response telegrams (11 bits per byte) + idle and slave reaction times
      var tSlave = bits / kb, cyc = tSlave * n;
      var tooLong = sLen.get() > r[2], ok = !tooLong && term.checked;
      return { r: r, tSlave: tSlave, cyc: cyc, tooLong: tooLong, ok: ok, n: n };
    }
    function draw() {
      var c = calc(), x = cv.x, W = cv.w, H = cv.h, C = K.C; K.clear(cv);
      var yb = H * 0.42, x0 = 70, x1 = W - 20;
      ln(x, x0, yb, x1, yb, '#8b5cf6', 5);                        // the violet PROFIBUS cable
      K.text(cv, f(sLen.get(), 0) + ' m', (x0 + x1) / 2, yb + 22, C.axis, 11, 'center');
      box(x, 8, yb - 26, 56, 52, C.box, C.b, 6); K.text(cv, L('master', 'maître'), 36, yb - 4, C.ink, 11, 'center', true); K.text(cv, 'PLC', 36, yb + 12, C.axis, 10, 'center');
      [x0, x1].forEach(function (px) { box(x, px - 7, yb - 12, 14, 24, term.checked ? C.y : C.grid, C.axis, 2); });
      var n = c.n, show = Math.min(n, 10);
      for (var i = 0; i < show; i++) {
        var px = x0 + 30 + i * (x1 - x0 - 60) / Math.max(1, show - 1 || 1), sel = (cur % n) === i, fail = !c.ok && ((i * 7 + Math.floor(t * 3)) % 3 === 0);
        ln(x, px, yb, px, yb + 38, C.axis, 1.5);
        box(x, px - 15, yb + 38, 30, 30, sel ? (fail ? C.r : C.g) : C.box, C.axis, 4);
        K.text(cv, String(i + 3), px, yb + 58, sel ? C.bg : C.ink, 11, 'center', true);
      }
      if (n > show) K.text(cv, '+' + (n - show), x1, yb + 84, C.axis, 11, 'right');
      // the telegrams of the current slave
      var ph = (t % Math.max(c.tSlave, 1e-4)) / c.tSlave, sx = cur % n < show ? x0 + 30 + (cur % n) * (x1 - x0 - 60) / Math.max(1, show - 1 || 1) : x1;
      var mx = ph < 0.5 ? 36 + (sx - 36) * ph * 2 : sx - (sx - 36) * (ph - 0.5) * 2;
      dot(x, mx, yb - 14, 6, ph < 0.5 ? C.o : C.b);
      K.text(cv, ph < 0.5 ? L('request (outputs)', 'requête (sorties)') : L('response (inputs)', 'réponse (entrées)'), mx, yb - 26, ph < 0.5 ? C.o : C.b, 10, 'center');
      K.text(cv, L('address', 'adresse'), 10, yb + 58, C.axis, 10);
      var msg = c.tooLong ? L('Cable too long for this speed: frames are corrupted', 'Câble trop long pour cette vitesse : trames corrompues') : !term.checked ? L('No termination: reflections, random errors', 'Pas de terminaison : réflexions, erreurs au hasard') : L('Segment OK', 'Segment OK');
      K.text(cv, msg, W / 2, 18, c.ok ? C.g : C.r, 12, 'center', true);
      read([[L('Max length at this speed', 'Longueur max à cette vitesse'), c.r[2] + ' m', c.tooLong ? 'bad' : 'ok'], [L('Time per slave', 'Temps par esclave'), f(c.tSlave * 1000, 2) + ' ms'], [L('Bus cycle', 'Cycle bus'), f(c.cyc * 1000, 1) + ' ms', c.ok ? '' : 'bad'], [L('Polls with errors', 'Échanges en erreur'), errs + ' / ' + polls]]);
      if (c.ok && sN.get() === 10 && sB.get() === 8 && sLen.get() >= 300 && c.cyc < 0.01) chal(true);
    }
    var acc = 0;
    fit(cv, draw);
    loop(w, function (dt) { var c = calc(), slow = Math.max(c.tSlave * 400, 0.35); t += dt / slow * c.tSlave; acc += dt; if (acc > slow) { acc = 0; cur++; polls++; if (!c.ok && Math.random() < 0.4) errs++; } draw(); });
    draw();
  };

  // ================================================================ 2. an Ethernet switch: MAC table, flooding, VLAN
  K.W['net-switch'] = function (w) {
    var fr = K.frame(w, L('Lab — inside an Ethernet switch', 'Labo — dans un switch Ethernet'),
      L('Five devices on a managed switch. Send frames and watch the switch learn which MAC address is behind which port. An unknown destination or a broadcast is copied to every port (flooding). Then split the network into two VLANs.', 'Cinq équipements sur un switch administrable. Envoyez des trames et regardez le switch apprendre quelle adresse MAC est derrière quel port. Une destination inconnue ou un broadcast est copié sur tous les ports (inondation). Puis séparez le réseau en deux VLAN.'));
    var cv = K.canvas(fr.view, R(0.55, 0.95));
    var DEV = [[L('PLC', 'Automate'), '00:1B:1B:A1:00:01'], ['HMI', '00:0E:8C:B2:00:02'], [L('Drive', 'Variateur'), '00:30:DE:C3:00:03'], ['Robot', '00:03:1D:D4:00:04'], ['PC', '3C:52:82:E5:00:05']];
    var opts = DEV.map(function (d, i) { return [String(i), d[0]]; });
    var src = K.seg(fr.ctl, L('From', 'De'), opts, '0'), dst = K.seg(fr.ctl, L('To', 'Vers'), opts.concat([['b', 'broadcast']]), '2');
    var r = row(fr.ctl);
    btn(r, L('Send a frame', 'Envoyer une trame'), send);
    btn(r, L('Power-cycle the switch', 'Redémarrer le switch'), function () { table = {}; draw(); });
    var vlan = K.check(fr.ctl, L('VLAN: PC alone in VLAN 20 (office), others in VLAN 10 (machine)', 'VLAN : le PC seul en VLAN 20 (bureau), les autres en VLAN 10 (machine)'), false, function () { table = {}; draw(); });
    var read = K.readouts(fr.side);
    var chal = K.challenge(fr.side, L('Fill the MAC table with all five devices, then turn the VLANs on and show that a broadcast from the PC no longer reaches the PLC.', 'Remplissez la table MAC avec les cinq équipements, puis activez les VLAN et montrez qu\'un broadcast du PC n\'atteint plus l\'automate.'));
    var table = {}, anims = [], nFlood = 0, nSent = 0, gotFull = false, pcIsolated = false, last = '';
    function vl(i) { return vlan.checked && i === 4 ? 20 : 10; }
    function pos(i, W, H) { var n = DEV.length, a = Math.PI * (0.15 + 0.7 * i / (n - 1)); return [W / 2 - Math.cos(a) * W * 0.4, H * 0.86 - Math.sin(a) * H * 0.62]; }
    function send() {
      var s = +src.get(), d = dst.get(); if (d !== 'b' && +d === s) { last = L('Source and destination are the same.', 'La source et la destination sont les mêmes.'); draw(); return; }
      nSent++; table[DEV[s][1]] = s;                                    // learn the source
      var outs = [], known = d !== 'b' && table[DEV[+d][1]] !== undefined;
      if (known) { if (vl(+d) === vl(s)) outs = [+d]; }
      else { for (var i = 0; i < DEV.length; i++) if (i !== s && vl(i) === vl(s)) outs.push(i); nFlood++; }
      anims.push({ s: s, outs: outs, t: 0, bc: d === 'b' });
      last = d === 'b' ? L('Broadcast: copied to every port of the same VLAN.', 'Broadcast : copié sur tous les ports du même VLAN.') : known ? (outs.length ? L('Destination known: sent to one port only.', 'Destination connue : envoyée sur un seul port.') : L('Different VLAN: the switch drops it.', 'VLAN différent : le switch la jette.')) : L('Destination unknown: flooded to every port (except the source).', 'Destination inconnue : inondée sur tous les ports (sauf la source).');
      if (Object.keys(table).length === 5) gotFull = true;
      if (gotFull && vlan.checked && s === 4 && d === 'b' && outs.indexOf(0) < 0) pcIsolated = true;
      if (gotFull && pcIsolated) chal(true);
    }
    function draw() {
      var x = cv.x, W = cv.w, H = cv.h, C = K.C; K.clear(cv);
      var sw = [W / 2, H * 0.8];
      box(x, sw[0] - 76, sw[1] - 22, 152, 46, C.box, C.b, 6); K.text(cv, L('managed switch', 'switch administrable'), sw[0], sw[1] + 17, C.ink, 11, 'center', true);
      DEV.forEach(function (d, i) {
        var p = pos(i, W, H), port = [sw[0] - 56 + i * 28, sw[1] - 22], col = vl(i) === 20 ? C.p : C.g;
        ln(x, p[0], p[1] + 18, port[0], port[1], vlan.checked ? col : C.axis, 2);
        dot(x, port[0], port[1], 4, C.ink); K.text(cv, 'P' + (i + 1), port[0], port[1] + 16, C.axis, 9, 'center');
        box(x, p[0] - 34, p[1] - 18, 68, 36, C.box, vlan.checked ? col : C.axis, 6);
        K.text(cv, d[0], p[0], p[1] - 2, C.ink, 12, 'center', true); K.text(cv, d[1].slice(-5), p[0], p[1] + 12, C.axis, 9, 'center');
      });
      anims.forEach(function (a) {
        var p = pos(a.s, W, H), port0 = [sw[0] - 56 + a.s * 28, sw[1] - 22];
        if (a.t < 0.5) { var k = a.t * 2; dot(x, p[0] + (port0[0] - p[0]) * k, p[1] + 18 + (port0[1] - p[1] - 18) * k, 6, a.bc ? C.y : C.o); }
        else a.outs.forEach(function (o) { var q = pos(o, W, H), po = [sw[0] - 56 + o * 28, sw[1] - 22], k = (a.t - 0.5) * 2; dot(x, po[0] + (q[0] - po[0]) * k, po[1] + (q[1] + 18 - po[1]) * k, 6, a.bc ? C.y : C.o); });
      });
      if (last) K.text(cv, last, W / 2, 16, C.ink, 11, 'center');
      var rows = [[L('MAC table', 'Table MAC'), Object.keys(table).length + ' / 5']];
      Object.keys(table).forEach(function (m) { rows.push([m, 'P' + (table[m] + 1) + ' · ' + DEV[table[m]][0]]); });
      rows.push([L('Frames sent / flooded', 'Trames envoyées / inondées'), nSent + ' / ' + nFlood]);
      read(rows);
    }
    fit(cv, draw);
    loop(w, function (dt) { if (!anims.length) return; anims.forEach(function (a) { a.t += dt / 1.2; }); anims = anims.filter(function (a) { return a.t < 1; }); draw(); });
    draw();
  };

  // ================================================================ 3. PROFINET: cyclic exchange, update time, watchdog
  K.W['net-profinet'] = function (w) {
    var fr = K.frame(w, L('Lab — PROFINET cyclic data and the watchdog', 'Labo — les données cycliques PROFINET et le chien de garde'),
      L('An S7-1500 (IO controller) and an ET 200SP (IO device) that drives a conveyor exchange frames every update time. If no frame arrives for update time × watchdog factor, the device puts its outputs in a safe state and the controller reports a device failure.', 'Un S7-1500 (contrôleur IO) et un ET 200SP (périphérique IO) qui commande un convoyeur échangent des trames à chaque temps de rafraîchissement. Si aucune trame n\'arrive pendant temps de rafraîchissement × facteur de chien de garde, le périphérique met ses sorties en état sûr et le contrôleur signale une défaillance.'));
    var cv = K.canvas(fr.view, R(0.5, 0.85));
    var UP = [['1', '1 ms'], ['2', '2 ms'], ['4', '4 ms'], ['8', '8 ms'], ['16', '16 ms'], ['32', '32 ms']];
    var up = K.seg(fr.ctl, L('Update time', 'Temps de rafraîchissement'), UP, '4');
    var wf = K.slider(fr.ctl, { label: L('Watchdog factor (accepted cycles without data)', 'Facteur chien de garde (cycles acceptés sans données)'), min: 3, max: 20, value: 3 });
    var sD = K.slider(fr.ctl, { label: L('Devices on the network', 'Périphériques sur le réseau'), min: 1, max: 128, value: 12 });
    var nameOk = K.check(fr.ctl, L('Device name in the PLC = name in the device ("conveyor-1")', 'Nom dans l\'automate = nom dans le périphérique (« convoyeur-1 »)'), true, restart);
    var r = row(fr.ctl);
    var bCut = btn(r, L('Unplug the cable', 'Débrancher le câble'), function () { cut = !cut; bCut.textContent = cut ? L('Plug it back', 'Rebrancher') : L('Unplug the cable', 'Débrancher le câble'); if (cut) { tCut = t; stopAt = null; } else restart(); });
    var read = K.readouts(fr.side);
    var chal = K.challenge(fr.side, L('Set the network so that, after the cable is pulled, the conveyor stops in less than 20 ms — with a watchdog factor of at least 3.', 'Réglez le réseau pour qu\'après l\'arrachement du câble, le convoyeur s\'arrête en moins de 20 ms — avec un facteur de chien de garde d\'au moins 3.'));
    var t = 0, cut = false, tCut = 0, lastRx = 0, failed = false, stopAt = null, frames = [], nextTx = 0, belt = 0;
    function restart() { failed = !nameOk.checked; lastRx = t; stopAt = null; draw(); }
    function step(dt) {
      t += dt; var U = +up.get() / 1000;
      if (t >= nextTx) { nextTx = t + U; if (!failed && nameOk.checked) { frames.push({ t: t, dir: 0 }); frames.push({ t: t + U / 2, dir: 1 }); } }
      if (!cut && !failed && nameOk.checked) lastRx = t;
      var wd = U * wf.get();
      if (!failed && (cut || !nameOk.checked) && t - lastRx > wd) { failed = true; stopAt = t - tCut; }
      if (!failed) belt += dt * 0.6;
      frames = frames.filter(function (q) { return t - q.t < 0.08; });
      if (stopAt !== null && stopAt < 0.02 && wf.get() >= 3) chal(true);
    }
    function draw() {
      var x = cv.x, W = cv.w, H = cv.h, C = K.C; K.clear(cv);
      var y = H * 0.4, xa = 70, xb = W - 110;
      box(x, 10, y - 30, 104, 60, C.box, C.b, 6); K.text(cv, 'S7-1500', 62, y - 6, C.ink, 12, 'center', true); K.text(cv, L('IO controller', 'contrôleur IO'), 62, y + 12, C.axis, 10, 'center');
      box(x, W - 120, y - 30, 110, 60, C.box, failed ? C.r : C.g, 6); K.text(cv, 'ET 200SP', W - 65, y - 6, C.ink, 12, 'center', true); K.text(cv, failed ? 'BF' : L('IO device', 'périphérique IO'), W - 65, y + 12, failed ? C.r : C.axis, 10, 'center', failed);
      var mid = (114 + W - 120) / 2;
      if (cut) { ln(x, 114, y, mid - 14, y, C.g, 3); ln(x, mid + 14, y + 10, W - 120, y, C.mute, 3); K.text(cv, '✂', mid, y + 5, C.r, 16, 'center'); }
      else ln(x, 114, y, W - 120, y, C.g, 3);
      var span = 0.06;
      frames.forEach(function (q) { var k = (t - q.t) / span; if (k < 0 || k > 1) return; var px = q.dir === 0 ? 114 + k * (W - 234) : W - 120 - k * (W - 234); if (cut && ((q.dir === 0 && px > mid) || (q.dir === 1 && px < mid))) return; box(x, px - 7, y - (q.dir ? -6 : 12), 14, 8, q.dir ? C.b : C.o, null, 2); });
      K.text(cv, L('outputs →', 'sorties →'), xa + 50, y - 18, C.o, 10, 'left'); K.text(cv, L('← inputs', '← entrées'), xb - 10, y + 26, C.b, 10, 'right');
      // the conveyor
      var cy = H * 0.8; box(x, W * 0.2, cy - 8, W * 0.6, 16, C.box, C.axis, 8);
      for (var i = 0; i < 12; i++) { var px2 = W * 0.2 + ((i * 0.05 + belt * 0.1) % 0.6) * W; ln(x, px2, cy - 8, px2, cy + 8, C.grid, 2); }
      box(x, W * 0.2 + ((belt * 0.12) % 0.55) * W, cy - 30, 34, 22, C.o, null, 3);
      K.text(cv, failed ? L('outputs in safe state: conveyor stopped', 'sorties en état sûr : convoyeur arrêté') : L('conveyor running', 'convoyeur en marche'), W / 2, H - 6, failed ? C.r : C.g, 11, 'center', true);
      if (!nameOk.checked) K.text(cv, L('DCP: no device called "conveyor-1" — no IP, no data', 'DCP : aucun appareil nommé « convoyeur-1 » — pas d\'IP, pas de données'), W / 2, 16, C.r, 11, 'center', true);
      var U = +up.get(), wd = U * wf.get(), load = sD.get() * 84 * 8 / (U / 1000) / 1e8 * 100;   // one direction, 100 Mbit/s full duplex
      read([[L('Watchdog time', 'Temps de chien de garde'), f(wd, 0) + ' ms'], [L('Time since last frame', 'Temps depuis la dernière trame'), f(Math.min(999, (t - lastRx) * 1000), 0) + ' ms'],
        [L('Stopped after the cut', 'Arrêt après la coupure'), stopAt === null ? '—' : f(stopAt * 1000, 0) + ' ms', stopAt === null ? '' : (stopAt < 0.02 ? 'ok' : 'bad')],
        [L('Cyclic load at 100 Mbit/s', 'Charge cyclique à 100 Mbit/s'), f(load, 1) + ' %', load > 50 ? 'bad' : ''], [L('State', 'État'), failed ? L('device failure (OB86)', 'défaillance (OB86)') : L('data exchange', 'échange de données'), failed ? 'bad' : 'ok']]);
    }
    fit(cv, draw);
    loop(w, function (dt) { var sub = dt * 0.05, n = 10; for (var i = 0; i < n; i++) step(sub / n); draw(); });   // slowed 20 times
    draw();
  };

  // ================================================================ 4. a ring with MRP
  K.W['net-ring'] = function (w) {
    var fr = K.frame(w, L('Lab — line or ring: cut a cable', 'Labo — ligne ou anneau : coupez un câble'),
      L('Six devices with built-in 2-port switches. In a line, a cut cable loses everything behind it. In a ring with MRP, the manager keeps one port blocked; when a link breaks it opens that port and the ring heals, in at most 200 ms.', 'Six appareils avec un switch 2 ports intégré. En ligne, un câble coupé perd tout ce qui est derrière. En anneau avec MRP, le gestionnaire garde un port bloqué ; quand un lien casse il ouvre ce port et l\'anneau se reconstruit, en 200 ms au plus.'));
    var cv = K.canvas(fr.view, R(0.55, 0.95));
    var topo = K.seg(fr.ctl, L('Topology', 'Topologie'), [['line', L('line', 'ligne')], ['ring', L('ring with MRP', 'anneau avec MRP')]], 'line', reset);
    var link = K.seg(fr.ctl, L('Link to cut', 'Lien à couper'), [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6']], '3');
    var r = row(fr.ctl);
    btn(r, L('Cut', 'Couper'), function () { var k = +link.get(); if (cuts.indexOf(k) < 0) { cuts.push(k); if (topo.get() === 'ring') healT = 0.2; } draw(); });
    btn(r, L('Repair all', 'Tout réparer'), reset);
    var sWd = K.slider(fr.ctl, { label: L('PROFINET watchdog of the devices', 'Chien de garde PROFINET des appareils'), min: 6, max: 400, step: 2, value: 12, unit: ' ms', on: draw });
    var read = K.readouts(fr.side);
    var chal = K.challenge(fr.side, L('In a ring, cut link 3 without any device failing: the watchdog must be longer than the ring recovery time.', 'En anneau, coupez le lien 3 sans qu\'aucun appareil ne tombe en défaut : le chien de garde doit être plus long que le temps de reconstruction de l\'anneau.'));
    var cuts = [], healT = 0;
    function reset() { cuts = []; healT = 0; draw(); }
    // nodes 0 = PLC (MRP manager), 1..6 = devices; links k = 1..6 between node k-1 and k; link 7 (ring only) closes 6 → 0
    function reach() {
      var n = 7, adj = []; for (var i = 0; i < n; i++) adj.push([]);
      for (var k = 1; k <= 6; k++) if (cuts.indexOf(k) < 0) { adj[k - 1].push(k); adj[k].push(k - 1); }
      var ringActive = topo.get() === 'ring' && cuts.length > 0 && healT <= 0;
      if (ringActive) { adj[6].push(0); adj[0].push(6); }
      var seen = [true], st = [0]; while (st.length) { var a = st.pop(); adj[a].forEach(function (b) { if (!seen[b]) { seen[b] = true; st.push(b); } }); }
      return seen;
    }
    function draw() {
      var x = cv.x, W = cv.w, H = cv.h, C = K.C; K.clear(cv);
      var seen = reach(), pts = [];
      for (var i = 0; i < 7; i++) { var a = -Math.PI / 2 + i * Math.PI * 2 / 7; pts.push([W / 2 + Math.cos(a) * W * 0.32, H * 0.52 + Math.sin(a) * H * 0.36]); }
      for (var k = 1; k <= 7; k++) {
        if (k === 7 && topo.get() !== 'ring') continue;
        var p = pts[k - 1], q = pts[k % 7], isCut = cuts.indexOf(k) >= 0, blocked = k === 7 && (cuts.length === 0 || healT > 0);
        ln(x, p[0], p[1], q[0], q[1], isCut ? C.r : blocked ? C.mute : C.g, 3, blocked ? [6, 5] : null);
        var mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, ox = mx - W / 2, oy = my - H * 0.52, on = Math.hypot(ox, oy) || 1; ox /= on; oy /= on;
        if (isCut) K.text(cv, '✂', mx, my + 5, C.r, 16, 'center'); else if (k < 7) K.text(cv, String(k), mx + ox * 13, my + oy * 13 + 4, C.axis, 10, 'center');
        if (k === 7) K.text(cv, blocked ? L('blocked port', 'port bloqué') : L('opened', 'ouvert'), mx - ox * 18, my - oy * 18 + 4, blocked ? C.axis : C.g, 10, 'center');
      }
      pts.forEach(function (p, i) {
        var ok = seen[i];
        box(x, p[0] - 30, p[1] - 15, 60, 30, C.box, ok ? C.g : C.r, 6);
        K.text(cv, i === 0 ? 'PLC' : 'D' + i, p[0], p[1] + 4, ok ? C.ink : C.r, 12, 'center', true);
        if (i === 0 && topo.get() === 'ring') K.text(cv, 'MRM', p[0], p[1] - 20, C.axis, 10, 'center');
      });
      if (healT > 0) K.text(cv, L('MRP reconfiguration…', 'Reconfiguration MRP…'), W / 2, 16, C.y, 12, 'center', true);
      var trip = topo.get() === 'ring' && cuts.length > 0 && sWd.get() < 200;
      read([[L('Devices reachable', 'Appareils joignables'), (6 - countLost()) + ' / 6', countLost() ? 'bad' : 'ok'], [L('Ring recovery time (max)', 'Reconstruction de l\'anneau (max)'), topo.get() === 'ring' ? '200 ms' : '—'],
        [L('Devices failed during recovery', 'Défaillances pendant la reconstruction'), topo.get() === 'ring' && cuts.length ? (trip ? L('yes: watchdog < 200 ms', 'oui : chien de garde < 200 ms') : L('none', 'aucune')) : '—', trip ? 'bad' : '']]);
      if (topo.get() === 'ring' && cuts.length === 1 && cuts[0] === 3 && !trip && healT <= 0) chal(true);
    }
    function countLost() { var s = reach(), n = 0; for (var i = 1; i < 7; i++) if (!s[i]) n++; return n; }
    fit(cv, draw);
    loop(w, function (dt) { if (healT > 0) { healT -= dt * 0.25; draw(); } });
    draw();
  };

  // ================================================================ 5. an OPC UA client: browse, read, subscribe
  K.W['net-opcua'] = function (w) {
    var fr = K.frame(w, L('Lab — an OPC UA client on a filling line', 'Labo — un client OPC UA sur une ligne de remplissage'),
      L('The PLC runs an OPC UA server (opc.tcp://192.168.0.10:4840). Browse its address space, click a variable to subscribe to it, and tune the sampling interval, the publishing interval and the deadband: the dots are the notifications the client really receives.', 'L\'automate fait tourner un serveur OPC UA (opc.tcp://192.168.0.10:4840). Parcourez son espace d\'adressage, cliquez sur une variable pour vous y abonner, et réglez l\'intervalle d\'échantillonnage, l\'intervalle de publication et la bande morte : les points sont les notifications que le client reçoit vraiment.'));
    var tree = K.el('div', { 'class': 'ua-tree', role: 'tree' }); fr.view.appendChild(tree);
    var cv = K.canvas(fr.view, R(0.36, 0.6));
    var sec = K.seg(fr.ctl, L('Security mode', 'Mode de sécurité'), [['none', 'None'], ['sign', 'Sign'], ['enc', 'SignAndEncrypt']], 'enc', function () { draw(); });
    var sS = K.slider(fr.ctl, { label: L('Sampling interval', 'Intervalle d\'échantillonnage'), min: 100, max: 2000, step: 100, value: 500, unit: ' ms' });
    var sP = K.slider(fr.ctl, { label: L('Publishing interval', 'Intervalle de publication'), min: 100, max: 5000, step: 100, value: 1000, unit: ' ms' });
    var sDb = K.slider(fr.ctl, { label: L('Deadband (absolute)', 'Bande morte (absolue)'), min: 0, max: 20, step: 0.5, value: 0, fmt: function (v) { return f(v, 1); } });
    var read = K.readouts(fr.side);
    var chal = K.challenge(fr.side, L('Subscribe to the tank level and get fewer than 15 notifications a minute while still seeing every change of more than 2 %.', 'Abonnez-vous au niveau de la cuve et recevez moins de 15 notifications par minute tout en voyant chaque variation de plus de 2 %.'));
    var NODES = [
      { id: 'Objects', name: 'Objects', d: 0, cls: 'Object' },
      { id: 'Line1', name: 'FillingLine1', d: 1, cls: 'Object' },
      { id: 'Tank', name: 'Tank_T101', d: 2, cls: 'Object' },
      { id: 'Level', name: 'Level', d: 3, cls: 'Variable', type: 'Double', unit: '%', gen: function (t) { return 55 + 25 * Math.sin(t / 9) + 3 * Math.sin(t * 1.7); }, lo: 0, hi: 100 },
      { id: 'Temp', name: 'Temperature', d: 3, cls: 'Variable', type: 'Double', unit: '°C', gen: function (t) { return 21 + 0.6 * Math.sin(t / 5) + 0.15 * Math.sin(t * 3.1); }, lo: 19, hi: 23 },
      { id: 'Pump', name: 'Pump_P101', d: 2, cls: 'Object' },
      { id: 'Speed', name: 'Speed', d: 3, cls: 'Variable', type: 'Double', unit: 'rpm', gen: function (t) { return (Math.floor(t / 12) % 2 ? 1450 : 900) + 8 * Math.sin(t * 2); }, lo: 0, hi: 1600 },
      { id: 'Run', name: 'Running', d: 3, cls: 'Variable', type: 'Boolean', unit: '', gen: function (t) { return Math.floor(t / 7) % 3 ? 1 : 0; }, lo: -0.2, hi: 1.2 },
      { id: 'Start', name: 'Start()', d: 3, cls: 'Method' },
      { id: 'Count', name: 'BottlesFilled', d: 2, cls: 'Variable', type: 'UInt32', unit: '', gen: function (t) { return Math.floor(t * 1.3); }, lo: 0, hi: 400 }
    ];
    var sel = NODES[3], t = 0, lastS = -1, lastP = 0, lastVal = null, pending = null, notes = [], series = [], nCount = [];
    tree.innerHTML = NODES.map(function (n) {
      var ic = n.cls === 'Object' ? '▣' : n.cls === 'Method' ? 'ƒ' : '◆';
      return '<button type="button" role="treeitem" class="ua-node ua-' + n.cls.toLowerCase() + '" data-id="' + n.id + '" style="padding-left:' + (0.5 + n.d * 1.1) + 'rem">' + ic + ' ' + n.name + (n.type ? ' <small>' + n.type + '</small>' : '') + '</button>';
    }).join('');
    function mark() { [].forEach.call(tree.querySelectorAll('.ua-node'), function (b) { b.classList.toggle('on', b.dataset.id === sel.id); }); }
    tree.addEventListener('click', function (e) { var b = e.target.closest('.ua-node'); if (!b) return; var n = NODES.filter(function (q) { return q.id === b.dataset.id; })[0]; if (n.cls !== 'Variable') { info = n.cls === 'Method' ? L('A method: the client calls it (Call service), e.g. to start the pump.', 'Une méthode : le client l\'appelle (service Call), par ex. pour démarrer la pompe.') : L('An object: it groups variables and methods. Browse inside it.', 'Un objet : il regroupe des variables et des méthodes. Parcourez-le.'); draw(); return; } sel = n; info = ''; notes = []; series = []; nCount = []; lastVal = null; pending = null; mark(); draw(); });
    var info = '';
    function step(dt) {
      t += dt;
      var S = sS.get() / 1000, P = sP.get() / 1000, db = sDb.get();
      if (t - lastS >= S) {                                             // sampling in the server
        lastS = t; var v = sel.gen(t);
        if (lastVal === null || Math.abs(v - lastVal) > db || (sel.type === 'Boolean' && v !== lastVal)) { pending = { t: t, v: v }; lastVal = v; }
      }
      if (t - lastP >= P) { lastP = t; if (pending) { notes.push({ t: t, v: pending.v }); nCount.push(t); pending = null; } }   // publishing: one notification message
      series.push([t, sel.gen(t)]);
      while (series.length && series[0][0] < t - 30) series.shift(); while (notes.length && notes[0].t < t - 30) notes.shift(); while (nCount.length && nCount[0] < t - 60) nCount.shift();
      var perMin = t > 60 ? nCount.length : nCount.length * 60 / Math.max(t, 1);
      if (sel.id === 'Level' && db <= 2 && db > 0 && perMin < 15 && t > 20) chal(true);
    }
    function draw() {
      var x = cv.x, W = cv.w, H = cv.h, C = K.C; K.clear(cv);
      var X0 = 46, X1 = W - 10, Y0 = H - 20, Y1 = 26, t0 = t - 30;
      var sx = function (tt) { return X0 + (tt - t0) / 30 * (X1 - X0); }, sy = function (v) { return Y0 - (v - sel.lo) / (sel.hi - sel.lo) * (Y0 - Y1); };
      ln(x, X0, Y0, X1, Y0, C.axis, 1); ln(x, X0, Y0, X0, Y1, C.axis, 1);
      K.text(cv, 'ns=3;s="' + (sel.id === 'Level' || sel.id === 'Temp' ? 'Tank_T101' : sel.id === 'Count' ? 'FillingLine1' : 'Pump_P101') + '"."' + sel.name + '"', X0, 14, C.ink, 11, 'left', true);
      K.text(cv, L('server value', 'valeur serveur'), X1, 14, C.mute, 10, 'right');
      x.strokeStyle = C.mute; x.lineWidth = 1.5; x.beginPath(); series.forEach(function (p, i) { var px = sx(p[0]), py = sy(p[1]); if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.stroke();
      x.strokeStyle = C.b; x.lineWidth = 2; x.beginPath(); var prev = null;
      notes.forEach(function (n) { var px = sx(n.t), py = sy(n.v); if (prev === null) x.moveTo(px, py); else { x.lineTo(px, prev); x.lineTo(px, py); } prev = py; }); if (prev !== null) x.lineTo(X1, prev); x.stroke();
      notes.forEach(function (n) { dot(x, sx(n.t), sy(n.v), 3.5, C.b); });
      K.text(cv, f(sel.hi, 0), X0 - 4, Y1 + 4, C.axis, 9, 'right'); K.text(cv, f(Math.round(sel.lo) || 0, 0), X0 - 4, Y0, C.axis, 9, 'right'); K.text(cv, L('last 30 s', '30 dernières s'), X1, H - 4, C.axis, 9, 'right');
      if (info) K.text(cv, info, X0 + 4, H - 4, C.y, 10);
      var perMin = t > 60 ? nCount.length : Math.round(nCount.length * 60 / Math.max(t, 1));
      var cur = notes.length ? notes[notes.length - 1].v : null;
      read([[L('Subscribed to', 'Abonné à'), sel.name], [L('Value in the client', 'Valeur dans le client'), cur === null ? '—' : f(cur, sel.type === 'Double' ? 1 : 0) + ' ' + sel.unit], [L('Notifications / min', 'Notifications / min'), String(perMin)],
        [L('Security', 'Sécurité'), sec.get() === 'none' ? L('none: anyone can read and write!', 'aucune : n\'importe qui peut lire et écrire !') : sec.get() === 'sign' ? L('signed (not secret)', 'signé (pas secret)') : L('signed and encrypted', 'signé et chiffré'), sec.get() === 'none' ? 'bad' : 'ok']]);
    }
    mark(); fit(cv, draw);
    loop(w, function (dt) { step(dt); draw(); });
    draw();
  };
})();
