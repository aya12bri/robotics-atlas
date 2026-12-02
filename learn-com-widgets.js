// learn-com-widgets.js — the labs of the course "Robot communication: UART, I²C, SPI, CAN and Modbus" (learn-comms.html). Uses labkit.js (RAK).
// Every bus is drawn like on a logic analyser: the real wires, bit after bit, with the fields under them. Step through a frame
// one bit (or one field) at a time, or play it.
//   com-bits    one character: its bits, sent in parallel (8 wires) or in series (1 wire); time per bit at a given baud rate
//   com-uart    a UART frame (start, data LSB first, parity, stop), TTL and RS-232 levels, a receiver with the wrong baud rate
//   com-i2c     an I²C transaction with an IMU (write, read with repeated start, wrong address → NACK), pull-up and rise time
//   com-spi     an SPI exchange (CS, SCLK, MOSI, MISO): the four modes, and what a mode mismatch does to the data
//   com-can     a CAN frame with its stuff bits and CAN_H / CAN_L, and the bitwise arbitration of two nodes
//   com-modbus  a Modbus RTU request to a motor drive and its answer: bytes, CRC-16, and the RS-485 line bit by bit
//   com-crc     flip bits of a message: what parity, checksum and CRC detect
//   com-choose  distance, speed, number of devices, noise: which bus fits
(function () {
  'use strict';
  var K = window.RAK; if (!K) return;
  var L = K.L, f = K.f, el = K.el, W = K.W;
  var hex = function (v, n) { return '0x' + (v >>> 0).toString(16).toUpperCase().padStart(n || 2, '0'); };
  var hx = function (v, n) { return (v >>> 0).toString(16).toUpperCase().padStart(n || 2, '0'); };
  var bin = function (v, n) { return (v >>> 0).toString(2).padStart(n, '0'); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  // ---------------------------------------------------------------- a step waveform: [[t, v], …] (v holds until the next point)
  function stepAt(pts, t) { var v = pts.length ? pts[0][1] : 0; for (var i = 0; i < pts.length && pts[i][0] <= t; i++) v = pts[i][1]; return v; }
  function Wave(v0) { var p = [[-1e9, v0]]; return { pts: p, set: function (t, v) { if (p[p.length - 1][1] !== v) p.push([t, v]); }, at: function (t) { return stepAt(p, t); } }; }
  // the edges of a waveform: [{ t, from, to }]
  function edges(w) { var out = []; for (var i = 1; i < w.pts.length; i++) out.push({ t: w.pts[i][0], from: w.pts[i - 1][1], to: w.pts[i][1] }); return out; }
  // an open-drain line (I²C): falls at once, rises with the time constant tau (same unit as t)
  function rcAt(w, tau) {
    tau = Math.max(tau, 1e-6);
    return function (t) {
      var v0 = w.pts[0][1], ts = -1e9, tg = w.pts[0][1];
      var val = function (tt) { return tg === 0 ? 0 : 1 - (1 - v0) * Math.exp(-(tt - ts) / tau); };
      for (var i = 1; i < w.pts.length && w.pts[i][0] <= t; i++) { v0 = val(w.pts[i][0]); ts = w.pts[i][0]; tg = w.pts[i][1]; }
      return val(t);
    };
  }

  var narrow = function () { return window.innerWidth < 640; };   // a phone
  // a canvas that gets taller on a phone (the traces need height more than width there)
  function laCanvas(host, ratio, label) {
    var cv = K.canvas(host, ratio, label);
    cv.fit = function () { var w = Math.max(240, cv.c.clientWidth || host.clientWidth || 600), h = Math.round(w * (narrow() ? Math.min(0.95, ratio * 1.7) : ratio)), d = window.devicePixelRatio || 1; cv.c.width = Math.round(w * d); cv.c.height = Math.round(h * d); cv.c.style.height = h + 'px'; cv.x.setTransform(d, 0, 0, d, 0, 0); cv.w = w; cv.h = h; };
    cv.fit(); return cv;
  }

  // ---------------------------------------------------------------- the logic analyser
  // m = { T, traces: [{ name, col, at(t) → value, y0, y1, ana }], fields: [{ t0, t1, label, col, row, dim }], marks: [{ t, tr, col }], grid: [t…] }
  // view = { a, b, cur, hi: { t0, t1 } }
  function drawLA(cv, m, view) {
    var x = cv.x, C = K.C, LW = narrow() ? 60 : 78, R = cv.w - 10, rows = m.rows || 1, FH = 20, top = 8, bot = cv.h - 32 - rows * (FH + 3);
    var n = m.traces.length, TH = (bot - top) / n, a = view.a, b = view.b;
    var X = function (t) { return LW + (t - a) / (b - a) * (R - LW); };
    K.clear(cv);
    // the current step
    if (view.hi) { x.fillStyle = C.y; x.globalAlpha = 0.13; x.fillRect(X(view.hi.t0), top, X(view.hi.t1) - X(view.hi.t0), bot + rows * (FH + 3) - top); x.globalAlpha = 1; }
    // bit grid
    x.strokeStyle = C.grid; x.lineWidth = 1; x.setLineDash([2, 4]);
    (m.grid || []).forEach(function (t) { if (t < a || t > b) return; x.beginPath(); x.moveTo(X(t), top); x.lineTo(X(t), bot); x.stroke(); });
    x.setLineDash([]);
    m.traces.forEach(function (tr, k) {
      var y0 = top + k * TH, hiY = y0 + TH * 0.18, loY = y0 + TH * 0.82;
      var lo = tr.y0 === undefined ? 0 : tr.y0, hi = tr.y1 === undefined ? 1 : tr.y1;
      var Y = function (v) { return loY - (v - lo) / (hi - lo) * (loY - hiY); };
      K.text(cv, tr.name, 6, y0 + TH / 2 + 4, tr.col, narrow() ? 10 : 12, 'left', true);
      if (tr.ref) tr.ref.forEach(function (r) { x.strokeStyle = C.grid; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(LW, Y(r[0])); x.lineTo(R, Y(r[0])); x.stroke(); x.setLineDash([]); if (r[1]) K.text(cv, r[1], R - 2, Y(r[0]) - 3, C.mute, 10, 'right'); });
      x.strokeStyle = C.grid; x.beginPath(); x.moveTo(LW, y0 + TH - 1); x.lineTo(R, y0 + TH - 1); x.stroke();
      // the wave, sampled once per pixel (edges stay sharp: two points at each pixel)
      var cur = view.cur === undefined ? b : view.cur, px, t, v, step = (b - a) / (R - LW);
      [[a, Math.min(cur, b), 1], [Math.max(cur, a), b, 0.22]].forEach(function (part) {
        if (part[1] <= part[0]) return;
        x.globalAlpha = part[2]; x.strokeStyle = tr.col; x.lineWidth = 2; x.beginPath();
        var first = true, prev;
        for (t = part[0]; t <= part[1] + 1e-9; t += step) {
          v = tr.at(t); px = X(t);
          if (first) { x.moveTo(px, Y(v)); first = false; } else { if (!tr.ana && v !== prev) x.lineTo(px, Y(prev)); x.lineTo(px, Y(v)); }
          prev = v;
        }
        x.stroke(); x.globalAlpha = 1;
      });
      (m.marks || []).forEach(function (mk) { if (mk.tr !== k || mk.t < a || mk.t > b || mk.t > cur + 1e-9) return; x.fillStyle = mk.col; x.beginPath(); x.arc(X(mk.t), Y(tr.at(mk.t)), 4, 0, 7); x.fill(); });
    });
    // the fields under the traces
    (m.fields || []).forEach(function (fd) {
      var x0 = Math.max(X(fd.t0), LW), x1 = Math.min(X(fd.t1), R); if (x1 <= x0 + 1) return;
      var y = bot + 3 + (fd.row || 0) * (FH + 3), past = fd.t0 < (view.cur === undefined ? b : view.cur) - 1e-9;
      x.globalAlpha = past ? 0.3 : 0.1; x.fillStyle = fd.col; x.fillRect(x0 + 0.5, y, x1 - x0 - 1, FH); x.globalAlpha = past ? 1 : 0.45;
      x.strokeStyle = fd.col; x.lineWidth = 1; x.strokeRect(x0 + 0.5, y, x1 - x0 - 1, FH);
      x.font = '600 11px "IBM Plex Mono", ui-monospace, monospace'; var s = fd.label;
      if (x.measureText(s).width > x1 - x0 - 4 && fd.short) s = fd.short;
      if (x.measureText(s).width <= x1 - x0 - 4) K.text(cv, s, (x0 + x1) / 2, y + 14, C.ink, 11, 'center', true);
      x.globalAlpha = 1;
    });
    // time axis
    if (m.axis) K.text(cv, m.axis, R, cv.h - 18, C.axis, 10, 'right');
    if (view.b - view.a < m.T - 1e-6) { K.text(cv, narrow() ? L('◀ zoomed · All = whole frame ▶', '◀ zoom · Tout = trame entière ▶') : L('◀ zoomed: “All” shows the whole frame ▶', '◀ zoom : « Tout » montre toute la trame ▶'), narrow() ? 6 : LW, cv.h - 4, C.mute, 10, 'left'); }
  }

  // ---------------------------------------------------------------- the player: step through the bits or the fields, play, show all
  // o = { host, cv, note, model(), win, onStep(step) }; model().steps / model().fsteps = [{ t0, t1, text }]
  function Player(o) {
    var bar = el('div', { 'class': 'la-btns' }), i = -1, gran = 'bit', timer = 0, M;
    var mk = function (lab, title) { var b = el('button', { type: 'button', 'class': 'btn sm ghost', title: title, 'aria-label': title }, lab); bar.appendChild(b); return b; };
    var bFirst = mk('⏮', L('First step', 'Première étape')), bPrev = mk('◀', L('Previous step', 'Étape précédente')), bNext = mk('▶', L('Next step', 'Étape suivante')),
      bPlay = mk(L('Play', 'Lecture'), L('Play the frame', 'Jouer la trame')), bAll = mk(L('All', 'Tout'), L('Show the whole frame', 'Montrer toute la trame'));
    o.host.appendChild(bar);
    var granSeg = o.gran ? K.seg(o.host, L('Step by', 'Avancer par'), [['bit', L('bit', 'bit')], ['field', L('field', 'champ')]], 'bit', function (v) { gran = v; i = -1; draw(); }) : null;
    var list = function () { return gran === 'field' && M.fsteps ? M.fsteps : M.steps; };
    function draw() {
      M = o.model(); var S = list(); if (i >= S.length) i = S.length - 1;
      var view;
      if (i < 0) { view = { a: 0, b: M.T }; o.note.innerHTML = o.idle ? o.idle() : L('Press ▶ to send the frame one step at a time, or Play.', 'Appuyez sur ▶ pour envoyer la trame une étape à la fois, ou sur Lecture.'); }
      else {
        var s = S[i], win = Math.min(M.T, (o.win || M.T) * (narrow() ? 0.55 : 1)), c = (s.t0 + s.t1) / 2, a = clamp(c - win / 2, 0, Math.max(0, M.T - win));
        if (s.t1 - s.t0 > win) a = clamp(s.t0 - 0.5, 0, Math.max(0, M.T - win));
        view = { a: a, b: a + win, cur: s.t1, hi: s };
        o.note.innerHTML = '<b>' + (i + 1) + ' / ' + S.length + '</b> · ' + s.text;
      }
      drawLA(o.cv, M, view); if (o.onStep) o.onStep(i, M);
    }
    var stop = function () { clearInterval(timer); timer = 0; bPlay.textContent = L('Play', 'Lecture'); };
    bFirst.addEventListener('click', function () { stop(); i = 0; draw(); });
    bPrev.addEventListener('click', function () { stop(); i = Math.max(0, i - 1); draw(); });
    bNext.addEventListener('click', function () { stop(); i = Math.min(list().length - 1, i + 1); draw(); });
    bAll.addEventListener('click', function () { stop(); i = -1; draw(); });
    bPlay.addEventListener('click', function () {
      if (timer) { stop(); return; }
      if (i >= list().length - 1) i = -1;
      bPlay.textContent = L('Pause', 'Pause');
      timer = setInterval(function () { if (i >= list().length - 1) { stop(); return; } i++; draw(); }, gran === 'field' ? 900 : (o.speed || 420));
    });
    K.redraws.push(function (rs) { if (rs) o.cv.fit(); draw(); });
    return { draw: draw, reset: function () { stop(); i = -1; draw(); } };
  }

  // a text box (with a label) for a few characters or hex bytes
  function textIn(host, label, value, max, on) {
    var id = 'tw' + Math.random().toString(36).slice(2, 8), w = el('div', { 'class': 'tw-sl tw-txt' });
    w.innerHTML = '<label for="' + id + '">' + label + '</label><input id="' + id + '" type="text" spellcheck="false" autocomplete="off" maxlength="' + max + '" value="' + value + '">';
    host.appendChild(w); var i = w.querySelector('input'); i.addEventListener('input', on);
    return { get: function () { return i.value; }, set: function (v) { i.value = v; } };
  }
  var codeOf = function (ch) { var c = ch.charCodeAt(0); return c > 255 ? 63 : c; };   // '?' for characters outside one byte
  var show = function (c) { return c >= 32 && c < 127 ? '‘' + String.fromCharCode(c) + '’' : hex(c); };

  // ---------------------------------------------------------------- UART framing (also used by Modbus): bits of one character
  // returns [{ v, kind: 'start'|'data'|'par'|'stop', k }]
  function uartBits(c, nb, par, stops) {
    var b = [{ v: 0, kind: 'start' }], ones = 0;
    for (var k = 0; k < nb; k++) { var v = (c >> k) & 1; ones += v; b.push({ v: v, kind: 'data', k: k }); }
    if (par === 'E') b.push({ v: ones & 1, kind: 'par' }); else if (par === 'O') b.push({ v: (ones & 1) ^ 1, kind: 'par' });
    for (k = 0; k < stops; k++) b.push({ v: 1, kind: 'stop', k: k });
    return b;
  }

  // ================================================================ com-bits
  W['com-bits'] = function (w) {
    var F = K.frame(w, L('Lab: a character becomes bits', 'Labo : un caractère devient des bits'), L('Type one character. Its ASCII code is a byte of 8 bits. In parallel, 8 wires carry the 8 bits at once; in series, one wire carries them one after the other, at the baud rate.', 'Tapez un caractère. Son code ASCII est un octet de 8 bits. En parallèle, 8 fils portent les 8 bits en même temps ; en série, un seul fil les porte l\'un après l\'autre, au débit en bauds.'));
    var cv = laCanvas(F.view, 0.52, L('The bits of one character on the wires', 'Les bits d\'un caractère sur les fils'));
    var note = K.note(F.view, '');
    var ch = textIn(F.ctl, L('Character', 'Caractère'), 'A', 1, function () { P.reset(); });
    var mode = K.seg(F.ctl, L('Link', 'Liaison'), [['ser', L('serial (1 wire)', 'série (1 fil)')], ['par', L('parallel (8 wires)', 'parallèle (8 fils)')]], 'ser', function () { P.reset(); });
    var baud = K.seg(F.ctl, L('Baud rate (bits per second)', 'Débit (bits par seconde)'), [['9600', '9600'], ['115200', '115 200'], ['1000000', '1 000 000']], '9600', function () { P.reset(); });
    var out = K.readouts(F.side);
    function model() {
      var c = codeOf(ch.get() || ' '), par = mode.get() === 'par', tr = [], steps = [], fields = [], grid = [];
      if (par) {
        for (var k = 7; k >= 0; k--) (function (k) { var wv = Wave(0); wv.set(1, (c >> k) & 1); wv.set(2, 0); tr.push({ name: 'D' + k, col: k === 7 || k === 0 ? K.C.o : K.C.b, at: wv.at }); })(k);
        var clk = Wave(0); clk.set(1.4, 1); clk.set(1.8, 0); tr.push({ name: L('strobe', 'validation'), col: K.C.g, at: clk.at });
        steps.push({ t0: 0, t1: 1, text: L('Idle: all wires LOW.', 'Repos : tous les fils à 0.') });
        steps.push({ t0: 1, t1: 2, text: L('All 8 bits appear <b>at the same time</b>, one per wire; a strobe tells the receiver “read now”. Fast, but 8 + 1 wires, and over a long cable the bits arrive at slightly different times (skew).', 'Les 8 bits apparaissent <b>en même temps</b>, un par fil ; un signal de validation dit au récepteur « lis maintenant ». Rapide, mais 8 + 1 fils, et sur un long câble les bits arrivent à des instants un peu différents (décalage).') });
        fields.push({ t0: 1, t1: 2, label: bin(c, 8) + ' = ' + hex(c), col: K.C.o });
        return { T: 3, traces: tr, steps: steps, fields: fields, grid: [1, 2], axis: L('time', 'temps') };
      }
      var s = Wave(1), t = 1;
      steps.push({ t0: 0, t1: 1, text: L('Idle: the line rests HIGH (1). Nothing is sent.', 'Repos : la ligne reste HAUTE (1). Rien n\'est envoyé.') });
      for (var j = 0; j < 8; j++, t++) {
        var v = (c >> j) & 1; s.set(t, v); grid.push(t);
        fields.push({ t0: t, t1: t + 1, label: 'b' + j + '=' + v, short: String(v), col: j === 0 ? K.C.o : K.C.b });
        steps.push({ t0: t, t1: t + 1, text: L('Bit b' + j + ' (weight 2<sup>' + j + '</sup> = ' + (1 << j) + ') is <b>' + v + '</b>. Most serial links send the <b>least significant bit first</b>.', 'Bit b' + j + ' (poids 2<sup>' + j + '</sup> = ' + (1 << j) + ') vaut <b>' + v + '</b>. La plupart des liaisons série envoient le <b>bit de poids faible en premier</b>.') });
      }
      s.set(t, 1); grid.push(t);
      steps.push({ t0: t, t1: t + 1, text: L('Done: 8 bits on one wire, one after the other. The receiver rebuilds ', 'Terminé : 8 bits sur un seul fil, l\'un après l\'autre. Le récepteur reconstruit ') + bin(c, 8) + ' = ' + c + ' = ' + show(c) + '.' });
      return { T: t + 1, traces: [{ name: 'TX', col: K.C.o, at: s.at }], steps: steps, fields: fields, grid: grid, axis: L('time → (1 square = 1 bit)', 'temps → (1 case = 1 bit)') };
    }
    var P = Player({ host: F.ctl, cv: cv, note: note, model: model, onStep: function () {
      var c = codeOf(ch.get() || ' '), B = +baud.get(), tb = 1 / B;
      out([[L('Character', 'Caractère'), show(c)], [L('ASCII code', 'Code ASCII'), c + ' = ' + hex(c)], [L('Binary (b7 … b0)', 'Binaire (b7 … b0)'), bin(c, 8)],
        [L('Time of one bit 1 / baud', 'Durée d\'un bit 1 / débit'), tb >= 1e-4 ? f(tb * 1e6, 1) + ' µs' : f(tb * 1e6, 2) + ' µs'],
        [L('One character (8 bits)', 'Un caractère (8 bits)'), f(8 * tb * 1e6, 1) + ' µs'],
        [L('Wires needed', 'Fils nécessaires'), mode.get() === 'par' ? L('8 data + 1 strobe + ground', '8 données + 1 validation + masse') : L('1 signal + ground', '1 signal + masse')]]);
    } });
    P.draw();
  };

  // ================================================================ com-uart
  W['com-uart'] = function (w) {
    var F = K.frame(w, L('Lab: a UART frame, bit by bit', 'Labo : une trame UART, bit par bit'), L('Type a short message. Each character is framed by a start bit (0) and a stop bit (1); the data go out least significant bit first. The receiver has no clock wire: it times the bits itself from the falling edge of the start bit and samples each bit in its middle (the dots). Give the receiver a wrong baud rate and watch the dots drift.', 'Tapez un court message. Chaque caractère est encadré par un bit de start (0) et un bit de stop (1) ; les données partent bit de poids faible en premier. Le récepteur n\'a pas de fil d\'horloge : il chronomètre lui-même les bits depuis le front descendant du start et lit chaque bit en son milieu (les points). Donnez au récepteur un mauvais débit et regardez les points glisser.'));
    var cv = laCanvas(F.view, 0.5, L('UART line with the sample points of the receiver', 'Ligne UART avec les points de lecture du récepteur'));
    var note = K.note(F.view, '');
    var msg = textIn(F.ctl, L('Message (1 to 4 characters)', 'Message (1 à 4 caractères)'), 'Hi', 4, function () { P.reset(); });
    var fmt = K.seg(F.ctl, L('Format', 'Format'), [['8N1', '8N1'], ['8E1', '8E1'], ['8O1', '8O1'], ['7E1', '7E1'], ['8N2', '8N2']], '8N1', function () { P.reset(); });
    var err = K.slider(F.ctl, { label: L('Receiver baud error', 'Erreur de débit du récepteur'), min: -12, max: 12, step: 1, value: 0, unit: ' %', on: function () { P.draw(); } });
    var lv = K.check(F.ctl, L('Also show the RS-232 cable (±12 V, inverted)', 'Montrer aussi le câble RS-232 (±12 V, inversé)'), false, function () { P.draw(); });
    var out = K.readouts(F.side);
    var chal = K.challenge(F.side, L('Find the largest receiver error (in %) that still decodes “Hi” in 8N1 without error, then explain why ≈ 5 % is the usual limit for the two ends together.', 'Trouvez la plus grande erreur du récepteur (en %) qui décode encore « Hi » en 8N1 sans erreur, puis expliquez pourquoi ≈ 5 % est la limite habituelle pour les deux bouts ensemble.'));
    var best = 0;
    function model() {
      var F0 = fmt.get(), nb = +F0[0], par = F0[1], st = +F0[2], txt = msg.get() || ' ', wv = Wave(1), t = 1.5, steps = [], fields = [], grid = [], frames = [];
      steps.push({ t0: 0, t1: 1.5, text: L('Idle: a UART line rests HIGH. A line stuck LOW for a long time means a “break” or a cut wire.', 'Repos : une ligne UART reste HAUTE. Une ligne bloquée BASSE longtemps veut dire un « break » ou un fil coupé.') });
      for (var j = 0; j < txt.length; j++) {
        var c = codeOf(txt[j]) & ((1 << nb) - 1), bits = uartBits(c, nb, par, st), t0 = t;
        bits.forEach(function (b) {
          wv.set(t, b.v); grid.push(t);
          var lab, tx;
          if (b.kind === 'start') { lab = 'S'; tx = L('<b>Start bit</b> = 0: the line falls. The receiver detects this falling edge and starts its own timer: it will read every bit in its middle.', '<b>Bit de start</b> = 0 : la ligne descend. Le récepteur détecte ce front descendant et lance son propre chronomètre : il lira chaque bit en son milieu.'); }
          else if (b.kind === 'data') { lab = 'D' + b.k; tx = L('Data bit D' + b.k + ' (weight ' + (1 << b.k) + ') = <b>' + b.v + '</b>' + (b.k === 0 ? ': UART sends the least significant bit first.' : '.'), 'Bit de donnée D' + b.k + ' (poids ' + (1 << b.k) + ') = <b>' + b.v + '</b>' + (b.k === 0 ? ' : l\'UART envoie le bit de poids faible en premier.' : '.')); }
          else if (b.kind === 'par') { lab = 'P'; tx = L('<b>Parity bit</b> = ' + b.v + ': it makes the number of 1s ' + (par === 'E' ? 'even' : 'odd') + '. One flipped bit breaks the rule and the receiver sees it.', '<b>Bit de parité</b> = ' + b.v + ' : il rend le nombre de 1 ' + (par === 'E' ? 'pair' : 'impair') + '. Un bit inversé casse la règle et le récepteur le voit.'); }
          else { lab = 'Sp'; tx = L('<b>Stop bit</b> = 1: the line goes back HIGH, so that the next start bit makes a new falling edge. If the receiver reads 0 here: <i>framing error</i>.', '<b>Bit de stop</b> = 1 : la ligne remonte, pour que le prochain start fasse un nouveau front descendant. Si le récepteur lit 0 ici : <i>erreur de trame</i>.'); }
          fields.push({ t0: t, t1: t + 1, label: lab + '=' + b.v, short: lab, col: b.kind === 'data' ? K.C.b : b.kind === 'par' ? K.C.p : K.C.o, row: 0 });
          steps.push({ t0: t, t1: t + 1, text: show(c) + ' · ' + tx });
          t += 1;
        });
        fields.push({ t0: t0, t1: t, label: show(c) + ' = ' + hex(c) + ' = ' + bin(c, nb), short: show(c), col: K.C.g, row: 1 });
        frames.push({ t0: t0, t1: t, c: c });
      }
      grid.push(t); wv.set(t, 1);
      var T = t + 1.5;
      // the receiver: its bit time is 1 / (1 + e); it waits for a falling edge, then samples in the middle of each of its bits
      var e = err.get() / 100, tb = 1 / (1 + e), E = edges(wv).filter(function (d) { return d.from === 1 && d.to === 0; }), marks = [], rx = [], tcur = 0, nbits = 1 + nb + (par === 'N' ? 0 : 1) + st;
      for (var q = 0; q < 40; q++) {
        var fe = null; for (var z = 0; z < E.length; z++) if (E[z].t >= tcur - 1e-9) { fe = E[z]; break; }
        if (!fe) break;
        var vals = [], ok = true;
        for (var k = 0; k < nbits; k++) { var ts = fe.t + (k + 0.5) * tb; if (ts > T) { ok = false; break; } var v = wv.at(ts); vals.push(v); marks.push({ t: ts, tr: 0, col: K.C.y }); }
        if (!ok) break;
        var code = 0; for (k = 0; k < nb; k++) code |= vals[1 + k] << k;
        var ones = 0; for (k = 0; k < nb; k++) ones += vals[1 + k];
        var perr = par === 'E' ? ((ones + vals[1 + nb]) & 1) === 1 : par === 'O' ? ((ones + vals[1 + nb]) & 1) === 0 : false;
        var ferr = vals[nbits - 1] === 0;
        rx.push({ c: code, perr: perr, ferr: ferr });
        tcur = fe.t + (nbits - 0.5) * tb;                     // after the middle of the stop bit, it looks for the next falling edge
      }
      var tr = [{ name: 'TX (TTL)', col: K.C.o, at: wv.at, ref: [[1, '3.3 V'], [0, '0 V']] }];
      if (lv.checked) tr.push({ name: 'RS-232', col: K.C.p, at: function (t) { return wv.at(t) ? -12 : 12; }, y0: -14, y1: 14, ana: false, ref: [[12, '+12 V = 0'], [-12, '−12 V = 1']] });
      return { T: T, traces: tr, steps: steps, fields: fields, grid: grid, rows: 2, marks: marks, rx: rx, frames: frames, axis: L('time → (1 square = 1 bit)', 'temps → (1 case = 1 bit)') };
    }
    var P = Player({ host: F.ctl, cv: cv, note: note, model: model, win: 14, speed: 380, onStep: function (i, M) {
      var sent = M.frames.map(function (fr) { return show(fr.c); }).join(' '), got = M.rx.map(function (r) { return show(r.c); }).join(' '), bad = M.rx.filter(function (r) { return r.perr || r.ferr; }).length;
      var same = M.rx.length === M.frames.length && M.rx.every(function (r, k) { return r.c === M.frames[k].c && !r.perr && !r.ferr; });
      var F0 = fmt.get(), nbits = 1 + +F0[0] + (F0[1] === 'N' ? 0 : 1) + +F0[2];
      out([[L('Bits per character', 'Bits par caractère'), String(nbits)], [L('Useful share', 'Part utile'), f(100 * +F0[0] / nbits, 0) + ' %'],
        [L('At 115 200 baud', 'À 115 200 bauds'), f(115200 / nbits, 0) + ' ' + L('char/s', 'car/s')],
        [L('Sent', 'Envoyé'), sent], [L('Received', 'Reçu'), got || '—', same ? 'ok' : 'bad'],
        [L('Parity or framing errors', 'Erreurs de parité ou de trame'), String(bad), bad ? 'bad' : 'ok'],
        [L('Drift at the last bit', 'Glissement au dernier bit'), f(Math.abs(err.get()) * (nbits - 0.5) / 100, 2) + ' ' + L('bit', 'bit')]]);
      if (same && F0 === '8N1' && (msg.get() === 'Hi') && Math.abs(err.get()) >= 4) best = Math.max(best, Math.abs(err.get()));
      chal(best >= 4);
    } });
    P.draw();
  };

  // ================================================================ com-i2c
  W['com-i2c'] = function (w) {
    var F = K.frame(w, L('Lab: talking to an IMU over I²C', 'Labo : parler à une IMU en I²C'), L('An IMU (address 0x68) sits on the bus. The master drives SCL; SDA is shared: blue fields are driven by the master, green ones by the IMU. SDA only changes while SCL is LOW; it is read when SCL is HIGH (the dots). The pull-up resistor and the capacitance of the wires set how fast the lines rise.', 'Une IMU (adresse 0x68) est sur le bus. Le maître pilote SCL ; SDA est partagée : les champs bleus sont pilotés par le maître, les verts par l\'IMU. SDA ne change que quand SCL est BAS ; elle est lue quand SCL est HAUT (les points). La résistance de tirage et la capacité des fils fixent la vitesse de montée des lignes.'));
    var cv = laCanvas(F.view, 0.46, L('SDA and SCL of an I²C transaction', 'SDA et SCL d\'une transaction I²C'));
    var note = K.note(F.view, '');
    var op = K.seg(F.ctl, L('Transaction', 'Transaction'), [['who', L('read WHO_AM_I (0x75)', 'lire WHO_AM_I (0x75)')], ['wr', L('write PWR_MGMT_1 (0x6B) = 0x00', 'écrire PWR_MGMT_1 (0x6B) = 0x00')]], 'who', function () { P.reset(); });
    var ad = K.seg(F.ctl, L('Address used by the master', 'Adresse utilisée par le maître'), [['104', '0x68'], ['105', L('0x69 (wrong)', '0x69 (fausse)')]], '104', function () { P.reset(); });
    var fq = K.seg(F.ctl, L('Clock', 'Horloge'), [['100', L('100 kHz (standard)', '100 kHz (standard)')], ['400', L('400 kHz (fast)', '400 kHz (rapide)')]], '100', function () { P.draw(); });
    var rp = K.slider(F.ctl, { label: L('Pull-up resistor R', 'Résistance de tirage R'), min: 0, max: 20, value: 10, map: function (v) { return [330, 470, 680, 820, 1000, 1200, 1500, 1800, 2200, 2700, 3300, 3900, 4700, 5600, 6800, 8200, 10000, 15000, 22000, 33000, 47000][v]; }, fmt: function (v) { return v >= 1000 ? f(v / 1000, 1) + ' kΩ' : v + ' Ω'; }, on: function () { P.draw(); } });
    var cb = K.slider(F.ctl, { label: L('Bus capacitance C (wires + chips)', 'Capacité du bus C (fils + puces)'), min: 20, max: 400, step: 10, value: 100, unit: ' pF', on: function () { P.draw(); } });
    var out = K.readouts(F.side);
    var chal = K.challenge(F.side, L('At 400 kHz with C = 200 pF, choose a pull-up that respects both limits: rise time ≤ 300 ns and current ≤ 3 mA.', 'À 400 kHz avec C = 200 pF, choisissez une résistance de tirage qui respecte les deux limites : temps de montée ≤ 300 ns et courant ≤ 3 mA.'));
    var REGS = { 0x75: 0x68, 0x6B: 0x40 };
    function model() {
      var sda = Wave(1), scl = Wave(1), t = 0.5, steps = [], fields = [], grid = [], marks = [], who = op.get() === 'who', addr = +ad.get(), present = addr === 0x68;
      var tau = rp.get() * cb.get() * 1e-12 * +fq.get() * 1e3;       // R C in bit periods
      steps.push({ t0: 0, t1: 0.5, text: L('Idle: both lines are HIGH, pulled up by the resistors. Nobody drives them.', 'Repos : les deux lignes sont HAUTES, tirées par les résistances. Personne ne les pilote.') });
      var start = function (rep) {
        var t0 = t;
        if (rep) { sda.set(t + 0.1, 1); scl.set(t + 0.4, 1); sda.set(t + 0.7, 0); scl.set(t + 1, 0); t += 1; }
        else { sda.set(t + 0.2, 0); scl.set(t + 0.5, 0); t += 0.5; }
        fields.push({ t0: t0, t1: t, label: rep ? 'Sr' : 'S', col: K.C.r, row: 0 });
        steps.push({ t0: t0, t1: t, text: rep ? L('<b>Repeated START</b>: SDA falls again while SCL is HIGH. The master keeps the bus and turns around to read, without a STOP.', '<b>START répété</b> : SDA redescend pendant que SCL est HAUT. Le maître garde le bus et se retourne pour lire, sans STOP.') : L('<b>START</b>: SDA falls <i>while SCL is HIGH</i>. This is forbidden for data, so every chip knows: a transaction begins.', '<b>START</b> : SDA descend <i>pendant que SCL est HAUT</i>. C\'est interdit pour les données, donc chaque puce sait : une transaction commence.') });
      };
      var bit = function (v) { grid.push(t); sda.set(t + 0.08, v); scl.set(t + 0.5, 1); scl.set(t + 1, 0); marks.push({ t: t + 0.75, tr: 0, col: K.C.y }); t += 1; };
      var byte = function (val, by, lab, txtFn) {
        for (var k = 7; k >= 0; k--) { var v = (val >> k) & 1, t0 = t; bit(v); fields.push({ t0: t0, t1: t, label: String(v), col: by === 'm' ? K.C.b : K.C.g, row: 0 }); steps.push({ t0: t0, t1: t, text: txtFn(k, v) }); }
        fields.push({ t0: t - 8, t1: t, label: lab, col: by === 'm' ? K.C.b : K.C.g, row: 1 });
      };
      var ack = function (ok, by, txt) { var t0 = t; bit(ok ? 0 : 1); fields.push({ t0: t0, t1: t, label: ok ? 'A' : 'N', col: ok ? (by === 'm' ? K.C.b : K.C.g) : K.C.r, row: 0 }); fields.push({ t0: t0, t1: t, label: ok ? 'ACK' : 'NACK', short: ok ? 'A' : 'N', col: ok ? (by === 'm' ? K.C.b : K.C.g) : K.C.r, row: 1 }); steps.push({ t0: t0, t1: t, text: txt }); };
      var stop = function () { var t0 = t; grid.push(t); sda.set(t + 0.08, 0); scl.set(t + 0.4, 1); sda.set(t + 0.75, 1); t += 1; fields.push({ t0: t0, t1: t, label: 'P', col: K.C.r, row: 0 }); steps.push({ t0: t0, t1: t, text: L('<b>STOP</b>: SDA rises <i>while SCL is HIGH</i>. The bus is free again.', '<b>STOP</b> : SDA monte <i>pendant que SCL est HAUT</i>. Le bus est de nouveau libre.') }); };
      var aTxt = function (rw) { return function (k, v) { return L('Address bit A' + (k - 1) + ' = <b>' + v + '</b> (7-bit address ' + hex(addr) + ', most significant bit first).', 'Bit d\'adresse A' + (k - 1) + ' = <b>' + v + '</b> (adresse 7 bits ' + hex(addr) + ', bit de poids fort en premier).'); }; };
      var addrByte = function (rw) { byte((addr << 1) | rw, 'm', hex(addr) + (rw ? ' R' : ' W'), function (k, v) { return k > 0 ? aTxt(rw)(k, v) : L('<b>R/W bit</b> = ' + v + ': ' + (v ? 'the master wants to <b>read</b>.' : 'the master wants to <b>write</b>.') + ' Address and R/W fill one byte: ' + hex((addr << 1) | rw) + '.', '<b>Bit R/W</b> = ' + v + ' : ' + (v ? 'le maître veut <b>lire</b>.' : 'le maître veut <b>écrire</b>.') + ' Adresse et R/W remplissent un octet : ' + hex((addr << 1) | rw) + '.'); }); };
      start(false); addrByte(0);
      if (!present) {
        ack(false, 's', L('<b>NACK</b>: nobody has address ' + hex(addr) + ', so nobody pulls SDA LOW: it stays HIGH (1). The master stops. In code: Wire.endTransmission() returns 2.', '<b>NACK</b> : personne n\'a l\'adresse ' + hex(addr) + ', donc personne ne tire SDA à 0 : elle reste HAUTE (1). Le maître s\'arrête. En code : Wire.endTransmission() renvoie 2.'));
        stop();
      } else {
        ack(true, 's', L('<b>ACK</b> from the IMU: during the 9th clock it pulls SDA LOW. “I am here, go on.”', '<b>ACK</b> de l\'IMU : pendant le 9e coup d\'horloge elle tire SDA à 0. « Je suis là, continue. »'));
        var reg = who ? 0x75 : 0x6B;
        byte(reg, 'm', L('reg ', 'reg ') + hex(reg), function (k, v) { return L('Register number bit ' + k + ' = <b>' + v + '</b>: the master tells the IMU which register (' + hex(reg) + ' = ' + (who ? 'WHO_AM_I' : 'PWR_MGMT_1') + ').', 'Bit ' + k + ' du numéro de registre = <b>' + v + '</b> : le maître dit à l\'IMU quel registre (' + hex(reg) + ' = ' + (who ? 'WHO_AM_I' : 'PWR_MGMT_1') + ').'); });
        ack(true, 's', L('ACK: the IMU has stored the register number.', 'ACK : l\'IMU a mémorisé le numéro de registre.'));
        if (who) {
          start(true); addrByte(1);
          ack(true, 's', L('ACK: the IMU is ready to send.', 'ACK : l\'IMU est prête à envoyer.'));
          var d = REGS[0x75];
          byte(d, 's', L('data ', 'donnée ') + hex(d), function (k, v) { return L('Now <b>the IMU drives SDA</b>: bit ' + k + ' of WHO_AM_I = <b>' + v + '</b>. The master still makes the clock.', 'Maintenant <b>l\'IMU pilote SDA</b> : bit ' + k + ' de WHO_AM_I = <b>' + v + '</b>. Le maître fait toujours l\'horloge.'); });
          var t0 = t; bit(1); fields.push({ t0: t0, t1: t, label: 'N', col: K.C.b, row: 0 }); fields.push({ t0: t0, t1: t, label: 'NACK', short: 'N', col: K.C.b, row: 1 });
          steps.push({ t0: t0, t1: t, text: L('The master answers <b>NACK</b> (SDA left HIGH): “that was the last byte I want”. The IMU releases SDA.', 'Le maître répond <b>NACK</b> (SDA laissée HAUTE) : « c\'était le dernier octet que je veux ». L\'IMU relâche SDA.') });
        } else {
          byte(0x00, 'm', L('data 0x00', 'donnée 0x00'), function (k, v) { return L('Data bit ' + k + ' = <b>' + v + '</b>: writing 0x00 in PWR_MGMT_1 wakes the IMU up (it starts in sleep mode).', 'Bit de donnée ' + k + ' = <b>' + v + '</b> : écrire 0x00 dans PWR_MGMT_1 réveille l\'IMU (elle démarre en veille).'); });
          ack(true, 's', L('ACK: the IMU has written the register.', 'ACK : l\'IMU a écrit le registre.'));
        }
        stop();
      }
      var T = t + 0.5;
      return { T: T, tau: tau, traces: [{ name: 'SDA', col: K.C.b, at: rcAt(sda, tau), ana: true }, { name: 'SCL', col: K.C.o, at: rcAt(scl, tau), ana: true }], steps: steps, fields: fields, grid: grid, rows: 2, marks: marks, axis: L('time → (1 square = 1 clock period)', 'temps → (1 case = 1 période d\'horloge)') };
    }
    var P = Player({ host: F.ctl, cv: cv, note: note, model: model, win: 12, speed: 330, onStep: function (i, M) {
      var R = rp.get(), C = cb.get() * 1e-12, trs = 0.8473 * R * C * 1e9, lim = +fq.get() === 400 ? 300 : 1000, I = (3.3 - 0.4) / R * 1000;
      out([[L('Clock period', 'Période d\'horloge'), f(1000 / +fq.get(), 1) + ' µs'], [L('Time constant R C', 'Constante de temps R C'), f(R * C * 1e9, 0) + ' ns'],
        [L('Rise time 0.85 R C (30 → 70 %)', 'Temps de montée 0,85 R C (30 → 70 %)'), f(trs, 0) + ' ns', trs <= lim ? 'ok' : 'bad'], [L('Limit at this speed', 'Limite à cette vitesse'), '≤ ' + lim + ' ns'],
        [L('Current when LOW (3.3 V − 0.4 V) / R', 'Courant à l\'état bas (3,3 V − 0,4 V) / R'), f(I, 2) + ' mA', I <= 3 ? 'ok' : 'bad'], [L('Limit (standard and fast mode)', 'Limite (mode standard et rapide)'), '≤ 3 mA'],
        [L('Answer of the IMU', 'Réponse de l\'IMU'), +ad.get() !== 0x68 ? L('none (NACK)', 'aucune (NACK)') : op.get() === 'who' ? hex(0x68) + ' ✓' : 'ACK ✓']]);
      chal(+fq.get() === 400 && cb.get() === 200 && trs <= 300 && I <= 3);
    } });
    P.draw();
  };

  // ================================================================ com-spi
  W['com-spi'] = function (w) {
    var F = K.frame(w, L('Lab: an SPI exchange and its four modes', 'Labo : un échange SPI et ses quatre modes'), L('SPI is a pair of shift registers in a ring: at each clock pulse the master sends one bit on MOSI and receives one on MISO, at the same time. CPOL sets the idle level of the clock, CPHA the edge where the data are read (dots). Master and device must use the same mode.', 'Le SPI est une paire de registres à décalage en anneau : à chaque coup d\'horloge le maître envoie un bit sur MOSI et en reçoit un sur MISO, en même temps. CPOL fixe le niveau de repos de l\'horloge, CPHA le front où les données sont lues (points). Maître et composant doivent utiliser le même mode.'));
    var cv = laCanvas(F.view, 0.55, L('CS, SCLK, MOSI and MISO of one SPI byte', 'CS, SCLK, MOSI et MISO d\'un octet SPI'));
    var note = K.note(F.view, '');
    var MODES = [['0', L('mode 0', 'mode 0')], ['1', L('mode 1', 'mode 1')], ['2', L('mode 2', 'mode 2')], ['3', L('mode 3', 'mode 3')]];
    var mm = K.seg(F.ctl, L('Master mode (CPOL, CPHA)', 'Mode du maître (CPOL, CPHA)'), MODES, '0', function () { P.reset(); });
    var sm = K.seg(F.ctl, L('Device mode (from its datasheet)', 'Mode du composant (dans sa fiche technique)'), MODES, '0', function () { P.reset(); });
    var mo = K.slider(F.ctl, { label: L('Byte sent by the master (MOSI)', 'Octet envoyé par le maître (MOSI)'), min: 0, max: 255, value: 0xA5, fmt: function (v) { return hex(v) + ' = ' + bin(v, 8); }, on: function () { P.reset(); } });
    var mi = K.slider(F.ctl, { label: L('Byte sent by the device (MISO)', 'Octet envoyé par le composant (MISO)'), min: 0, max: 255, value: 0x3C, fmt: function (v) { return hex(v) + ' = ' + bin(v, 8); }, on: function () { P.reset(); } });
    var out = K.readouts(F.side);
    var chal = K.challenge(F.side, L('Set the master to mode 1 and the device to mode 0: which side reads a wrong byte, and why? Then fix it.', 'Mettez le maître en mode 1 et le composant en mode 0 : quel côté lit un octet faux, et pourquoi ? Puis corrigez.'));
    var seen = false;
    // shift a byte out (MSB first) on the shift edges of a mode; sample on its sample edges
    function roles(E, mode) { var cpol = mode >> 1, cpha = mode & 1; var lead = E.filter(function (e) { return e.from === cpol; }), trail = E.filter(function (e) { return e.from !== cpol; }); return cpha ? { shift: lead, sample: trail } : { shift: trail, sample: lead }; }
    function shiftOut(byte, csT, E, mode) {
      var wv = Wave(1), r = roles(E, mode), j = (mode & 1) ? -1 : 0, cpha = mode & 1;
      if (!cpha) wv.set(csT + 0.05, (byte >> 7) & 1);
      r.shift.forEach(function (e) { j++; if (j >= 0 && j < 8) wv.set(e.t + 0.05, (byte >> (7 - j)) & 1); else if (j >= 8) wv.set(e.t + 0.05, 1); });
      return wv;
    }
    function sampleIn(line, E, mode) { var r = roles(E, mode), v = 0, pts = []; r.sample.slice(0, 8).forEach(function (e) { var b = line.at(e.t); v = (v << 1) | b; pts.push(e.t); }); return { v: v & 255, pts: pts }; }
    function model() {
      var M = +mm.get(), S = +sm.get(), cpol = M >> 1, cpha = M & 1, cs = Wave(1), clk = Wave(cpol), steps = [], fields = [], grid = [];
      cs.set(0.5, 0);
      for (var k = 0; k < 8; k++) { var t = 1 + k; grid.push(t); if (cpha) { clk.set(t, 1 - cpol); clk.set(t + 0.5, cpol); } else { clk.set(t + 0.5, 1 - cpol); clk.set(t + 1, cpol); } }
      cs.set(9.5, 1);
      var E = edges(clk), mosi = shiftOut(mo.get(), 0.5, E, M), miso = shiftOut(mi.get(), 0.5, E, S);
      var gotM = sampleIn(miso, E, M), gotS = sampleIn(mosi, E, S), marks = [];
      gotM.pts.forEach(function (t) { marks.push({ t: t, tr: 3, col: K.C.y }); }); gotS.pts.forEach(function (t) { marks.push({ t: t, tr: 2, col: K.C.g }); });
      steps.push({ t0: 0, t1: 0.5, text: L('Idle: CS is HIGH (device not selected), SCLK rests at its CPOL level = ' + cpol + '.', 'Repos : CS est HAUT (composant non sélectionné), SCLK reste à son niveau CPOL = ' + cpol + '.') });
      steps.push({ t0: 0.5, t1: 1, text: L('<b>CS falls</b>: this device is selected (each device has its own CS). ' + (cpha ? 'With CPHA = 1 the first bit is put out at the first clock edge.' : 'With CPHA = 0 the first bit must already be on the wire before the first edge.'), '<b>CS descend</b> : ce composant est sélectionné (chaque composant a son propre CS). ' + (cpha ? 'Avec CPHA = 1 le premier bit est sorti au premier front d\'horloge.' : 'Avec CPHA = 0 le premier bit doit déjà être sur le fil avant le premier front.')) });
      for (k = 0; k < 8; k++) {
        var b1 = (mo.get() >> (7 - k)) & 1, b2 = (mi.get() >> (7 - k)) & 1;
        fields.push({ t0: 1 + k, t1: 2 + k, label: 'b' + (7 - k) + ' ' + b1 + '/' + b2, short: String(7 - k), col: K.C.b, row: 0 });
        steps.push({ t0: 1 + k, t1: 2 + k, text: L('Clock pulse ' + (k + 1) + ': the master puts bit b' + (7 - k) + ' = <b>' + b1 + '</b> on MOSI and the device puts b' + (7 - k) + ' = <b>' + b2 + '</b> on MISO. Both are read on the ' + (cpha ? 'second (trailing)' : 'first (leading)') + ' edge of the pulse: ' + ((cpol ^ cpha) ? 'falling' : 'rising') + ' edge in mode ' + M + '.', 'Coup d\'horloge ' + (k + 1) + ' : le maître met le bit b' + (7 - k) + ' = <b>' + b1 + '</b> sur MOSI et le composant met b' + (7 - k) + ' = <b>' + b2 + '</b> sur MISO. Les deux sont lus sur le ' + (cpha ? 'second front (arrière)' : 'premier front (avant)') + ' de l\'impulsion : front ' + ((cpol ^ cpha) ? 'descendant' : 'montant') + ' en mode ' + M + '.') });
      }
      steps.push({ t0: 9, t1: 10.5, text: L('<b>CS rises</b>: end of the exchange. 8 bits went each way in 8 clock pulses: the master read ' + hex(gotM.v) + ', the device read ' + hex(gotS.v) + '.', '<b>CS remonte</b> : fin de l\'échange. 8 bits sont passés dans chaque sens en 8 coups d\'horloge : le maître a lu ' + hex(gotM.v) + ', le composant a lu ' + hex(gotS.v) + '.') });
      fields.push({ t0: 1, t1: 9, label: 'MOSI ' + hex(mo.get()) + ' → · ← MISO ' + hex(mi.get()), short: hex(mo.get()) + '/' + hex(mi.get()), col: K.C.g, row: 1 });
      return { T: 10.5, traces: [{ name: 'CS', col: K.C.r, at: cs.at }, { name: 'SCLK', col: K.C.o, at: clk.at }, { name: 'MOSI', col: K.C.b, at: mosi.at }, { name: 'MISO', col: K.C.g, at: miso.at }], steps: steps, fields: fields, grid: grid, rows: 2, marks: marks, gotM: gotM.v, gotS: gotS.v, axis: L('time → (1 square = 1 clock period)', 'temps → (1 case = 1 période d\'horloge)') };
    }
    var P = Player({ host: F.ctl, cv: cv, note: note, model: model, speed: 650, onStep: function (i, M) {
      var okM = M.gotM === mi.get(), okS = M.gotS === mo.get(), m0 = +mm.get();
      out([[L('Master mode: CPOL, CPHA', 'Mode du maître : CPOL, CPHA'), (m0 >> 1) + ', ' + (m0 & 1)], [L('Read on the edge', 'Lu sur le front'), ((m0 >> 1) ^ (m0 & 1)) ? L('falling', 'descendant') : L('rising', 'montant')],
        [L('Device received', 'Le composant a reçu'), hex(M.gotS) + ' (' + L('sent ', 'envoyé ') + hex(mo.get()) + ')', okS ? 'ok' : 'bad'], [L('Master received', 'Le maître a reçu'), hex(M.gotM) + ' (' + L('sent ', 'envoyé ') + hex(mi.get()) + ')', okM ? 'ok' : 'bad'],
        [L('At 10 MHz, one byte takes', 'À 10 MHz, un octet prend'), '0.8 µs']]);
      if (+mm.get() === 1 && +sm.get() === 0 && (!okM || !okS)) seen = true;
      chal(seen && okM && okS && +mm.get() === +sm.get());
    } });
    P.draw();
  };

  // ================================================================ com-can
  function crc15(bits) { var crc = 0; bits.forEach(function (b) { var nx = b ^ ((crc >> 14) & 1); crc = (crc << 1) & 0x7FFF; if (nx) crc ^= 0x4599; }); return crc; }
  // the bits of a standard data frame, with the field of each bit; stuff bits are added from SOF to the end of the CRC
  function canFrame(id, data) {
    var raw = [], push = function (v, n, fl, k) { for (var i = n - 1; i >= 0; i--) raw.push({ v: (v >> i) & 1, f: fl, k: k === undefined ? i : k }); };
    push(0, 1, 'SOF'); push(id, 11, 'ID'); push(0, 1, 'RTR'); push(0, 1, 'IDE'); push(0, 1, 'r0'); push(data.length, 4, 'DLC');
    data.forEach(function (d, j) { push(d, 8, 'D' + j); });
    var crc = crc15(raw.map(function (b) { return b.v; })); push(crc, 15, 'CRC');
    var out = [], run = 0, last = -1;
    raw.forEach(function (b) {
      out.push(b); if (b.v === last) run++; else { run = 1; last = b.v; }
      if (run === 5) { out.push({ v: 1 - last, f: 'stuff', k: 0 }); last = 1 - last; run = 1; }
    });
    out.push({ v: 1, f: 'CRCdel' }); out.push({ v: 0, f: 'ACK' }); out.push({ v: 1, f: 'ACKdel' });
    for (var i = 0; i < 7; i++) out.push({ v: 1, f: 'EOF' });
    return { bits: out, crc: crc, raw: raw.length };
  }
  W['com-can'] = function (w) {
    var F = K.frame(w, L('Lab: a CAN frame and the arbitration', 'Labo : une trame CAN et l\'arbitrage'), L('CAN sends each bit as a difference between two wires: dominant (0) = CAN_H 3.5 V and CAN_L 1.5 V; recessive (1) = both at 2.5 V. After five equal bits the sender adds one opposite stuff bit (red) so that the receivers keep their timing. In “Arbitration”, two nodes start at the same time: a dominant 0 always wins on the wire.', 'Le CAN envoie chaque bit comme une différence entre deux fils : dominant (0) = CAN_H 3,5 V et CAN_L 1,5 V ; récessif (1) = les deux à 2,5 V. Après cinq bits égaux l\'émetteur ajoute un bit de bourrage opposé (rouge) pour que les récepteurs gardent leur cadence. En « Arbitrage », deux nœuds commencent en même temps : un 0 dominant gagne toujours sur le fil.'));
    var cv = laCanvas(F.view, 0.52, L('A CAN frame on CAN_H and CAN_L', 'Une trame CAN sur CAN_H et CAN_L'));
    var note = K.note(F.view, '');
    var view = K.seg(F.ctl, L('Show', 'Montrer'), [['frame', L('a frame', 'une trame')], ['arb', L('arbitration', 'arbitrage')]], 'frame', function () { P.reset(); });
    var idA = textIn(F.ctl, L('Identifier (hex, 000 to 7FF)', 'Identifiant (hex, 000 à 7FF)'), '123', 3, function () { P.reset(); });
    var dat = textIn(F.ctl, L('Data bytes (hex, 0 to 8 bytes)', 'Octets de données (hex, 0 à 8 octets)'), '05 DC', 23, function () { P.reset(); });
    var idB = textIn(F.ctl, L('Arbitration: identifier of node B (hex)', 'Arbitrage : identifiant du nœud B (hex)'), '121', 3, function () { P.reset(); });
    var out = K.readouts(F.side);
    var chal = K.challenge(F.side, L('Find data bytes that force at least three stuff bits, and in Arbitration find which of 0x0F0 and 0x0EF wins, and at which ID bit.', 'Trouvez des octets qui forcent au moins trois bits de bourrage, et en Arbitrage trouvez qui gagne entre 0x0F0 et 0x0EF, et à quel bit de l\'ID.'));
    var gotStuff = false, gotArb = false;
    var parseId = function (s) { var v = parseInt(s, 16); return isFinite(v) ? v & 0x7FF : 0; };
    var parseData = function () { return (dat.get().match(/[0-9a-fA-F]{1,2}/g) || []).slice(0, 8).map(function (h) { return parseInt(h, 16); }); };
    var FC = function (fl) { return fl === 'ID' ? K.C.o : fl[0] === 'D' && fl !== 'DLC' ? K.C.b : fl === 'CRC' ? K.C.p : fl === 'stuff' ? K.C.r : fl === 'ACK' ? K.C.g : K.C.mute; };
    var FTXT = {
      SOF: L('<b>Start of frame</b>: one dominant bit. Every node synchronises on this falling edge.', '<b>Début de trame</b> : un bit dominant. Chaque nœud se synchronise sur ce front.'),
      ID: L('<b>Identifier</b> (11 bits, MSB first): it says <i>what</i> the message is (e.g. “speed of motor 3”) and sets its priority: the lower, the more urgent.', '<b>Identifiant</b> (11 bits, poids fort en premier) : il dit <i>ce qu\'est</i> le message (ex. « vitesse du moteur 3 ») et fixe sa priorité : plus il est petit, plus il est urgent.'),
      RTR: L('<b>RTR</b> = 0: a data frame (1 would be a request for data).', '<b>RTR</b> = 0 : une trame de données (1 serait une demande de données).'),
      IDE: L('<b>IDE</b> = 0: standard 11-bit identifier (1 = extended 29-bit).', '<b>IDE</b> = 0 : identifiant standard de 11 bits (1 = étendu à 29 bits).'),
      r0: L('<b>r0</b>: reserved bit, dominant.', '<b>r0</b> : bit réservé, dominant.'),
      DLC: L('<b>DLC</b>: the number of data bytes, 0 to 8.', '<b>DLC</b> : le nombre d\'octets de données, de 0 à 8.'),
      stuff: L('<b>Stuff bit</b>: five equal bits in a row, so the sender adds one opposite bit. The receivers remove it. It gives an edge at least every 6 bits to keep the clocks aligned.', '<b>Bit de bourrage</b> : cinq bits égaux de suite, donc l\'émetteur ajoute un bit opposé. Les récepteurs l\'enlèvent. Il garantit un front au moins tous les 6 bits pour garder les horloges alignées.'),
      CRC: L('<b>CRC</b> (15 bits): computed from all the bits before it. The receivers compute it again: a difference means a corrupted frame.', '<b>CRC</b> (15 bits) : calculé à partir de tous les bits avant lui. Les récepteurs le recalculent : une différence veut dire une trame abîmée.'),
      CRCdel: L('<b>CRC delimiter</b>: one recessive bit.', '<b>Délimiteur de CRC</b> : un bit récessif.'),
      ACK: L('<b>ACK slot</b>: the sender leaves it recessive, and <i>every</i> node that received the frame correctly pulls it dominant. A 0 here means “at least one node got it”.', '<b>Créneau ACK</b> : l\'émetteur le laisse récessif, et <i>chaque</i> nœud qui a bien reçu la trame le tire en dominant. Un 0 ici veut dire « au moins un nœud l\'a reçue ».'),
      ACKdel: L('<b>ACK delimiter</b>: one recessive bit.', '<b>Délimiteur d\'ACK</b> : un bit récessif.'),
      EOF: L('<b>End of frame</b>: seven recessive bits. Then 3 bits of pause, and the bus is free.', '<b>Fin de trame</b> : sept bits récessifs. Puis 3 bits de pause, et le bus est libre.')
    };
    function model() {
      var steps = [], fields = [], grid = [], fsteps = [];
      if (view.get() === 'arb') {
        var a = parseId(idA.get()), b = parseId(idB.get()), A = Wave(1), B = Wave(1), BUS = Wave(1), t = 1, aOn = true, bOn = true, winner = null, at = -1;
        var bitsA = [0].concat(Array.from({ length: 11 }, function (_, i) { return (a >> (10 - i)) & 1; })).concat([0]), bitsB = [0].concat(Array.from({ length: 11 }, function (_, i) { return (b >> (10 - i)) & 1; })).concat([0]);
        steps.push({ t0: 0, t1: 1, text: L('The bus is free (recessive). Nodes A and B both want to send, and start at the same time.', 'Le bus est libre (récessif). Les nœuds A et B veulent tous les deux émettre, et commencent en même temps.') });
        for (var k = 0; k < 13; k++, t++) {
          var va = aOn ? bitsA[k] : 1, vb = bOn ? bitsB[k] : 1, bus = va & vb; A.set(t, va); B.set(t, vb); BUS.set(t, bus); grid.push(t);
          var name = k === 0 ? 'SOF' : k === 12 ? 'RTR' : 'ID' + (11 - k), txt;
          if (!aOn || !bOn) txt = L(name + ': only ' + (aOn ? 'A' : 'B') + ' is still sending; the other one listens and will try again after this frame.', name + ' : seul ' + (aOn ? 'A' : 'B') + ' émet encore ; l\'autre écoute et réessaiera après cette trame.');
          else if (va === vb) txt = L(name + ': both send ' + va + ', the bus reads ' + bus + '. Nobody has lost yet.', name + ' : les deux envoient ' + va + ', le bus lit ' + bus + '. Personne n\'a encore perdu.');
          else { var los = va ? 'A' : 'B'; winner = va ? 'B' : 'A'; at = k; txt = L(name + ': ' + los + ' sends 1 (recessive) but reads 0 on the bus: ' + los + ' has lost and stops at once. ' + winner + ' goes on, its frame is not damaged: no time is lost.', name + ' : ' + los + ' envoie 1 (récessif) mais lit 0 sur le bus : ' + los + ' a perdu et s\'arrête aussitôt. ' + winner + ' continue, sa trame n\'est pas abîmée : aucun temps perdu.'); if (va) aOn = false; else bOn = false; }
          fields.push({ t0: t, t1: t + 1, label: name, short: k === 0 ? 'S' : String(11 - k), col: k === at ? K.C.r : k === 0 ? K.C.mute : K.C.o, row: 0 });
          steps.push({ t0: t, t1: t + 1, text: txt });
        }
        A.set(t, 1); B.set(t, 1); BUS.set(t, 1);
        if (!winner) steps.push({ t0: t, t1: t + 1, text: a === b ? L('Same identifier: neither loses, both frames collide later (in the data): two nodes must never use the same ID.', 'Même identifiant : aucun ne perd, les deux trames se heurtent plus loin (dans les données) : deux nœuds ne doivent jamais utiliser le même ID.') : '' });
        var T = t + 1;
        fields.push({ t0: 2, t1: 13, label: 'A ' + hex(a, 3) + ' · B ' + hex(b, 3), short: 'ID', col: K.C.o, row: 1 });
        return { T: T, arb: { a: a, b: b, winner: winner, at: at }, traces: [{ name: L('node A', 'nœud A'), col: K.C.b, at: A.at }, { name: L('node B', 'nœud B'), col: K.C.g, at: B.at }, { name: L('bus', 'bus'), col: K.C.o, at: BUS.at }], steps: steps.filter(function (s) { return s.text; }), fields: fields, grid: grid, rows: 2, axis: L('0 = dominant wins, 1 = recessive', '0 = dominant gagne, 1 = récessif') };
      }
      var id = parseId(idA.get()), data = parseData(), fr = canFrame(id, data), wv = Wave(1), t0 = 1, cur = null, nst = 0;
      steps.push({ t0: 0, t1: 1, text: L('Bus idle: recessive, CAN_H = CAN_L = 2.5 V (difference 0 V).', 'Bus au repos : récessif, CAN_H = CAN_L = 2,5 V (différence 0 V).') });
      fr.bits.forEach(function (b, i) {
        var t = t0 + i; wv.set(t, b.v); grid.push(t);
        if (b.f === 'stuff') nst++;
        fields.push({ t0: t, t1: t + 1, label: b.f === 'stuff' ? 's' : String(b.v), col: b.f === 'stuff' ? K.C.r : FC(b.f), row: 0 });
        var key = b.f[0] === 'D' && b.f !== 'DLC' ? 'D' : b.f;
        steps.push({ t0: t, t1: t + 1, text: (b.f === 'stuff' ? '' : '<b>' + (b.v ? L('recessive 1', 'récessif 1') : L('dominant 0', 'dominant 0')) + '</b> · ') + (key === 'D' ? L('<b>Data byte ' + b.f.slice(1) + '</b> = ' + hex(data[+b.f.slice(1)]) + ', bit ' + b.k + ' (MSB first).', '<b>Octet de données ' + b.f.slice(1) + '</b> = ' + hex(data[+b.f.slice(1)]) + ', bit ' + b.k + ' (poids fort en premier).') : FTXT[b.f]) });
        if (b.f !== 'stuff') { if (cur && cur.f === b.f) cur.t1 = t + 1; else { cur = { f: b.f, t0: t, t1: t + 1 }; fsteps.push(cur); } }
      });
      fsteps.forEach(function (s) { var lab = s.f === 'CRCdel' || s.f === 'ACKdel' ? 'del' : s.f; fields.push({ t0: s.t0, t1: s.t1, label: lab === 'ID' ? 'ID ' + hex(id, 3) : lab, short: lab.slice(0, 3), col: FC(s.f), row: 1 }); s.text = (s.f[0] === 'D' && s.f !== 'DLC' ? L('<b>Data byte ' + s.f.slice(1) + '</b> = ' + hex(data[+s.f.slice(1)]) + ': the payload, up to 8 bytes (64 in CAN FD).', '<b>Octet de données ' + s.f.slice(1) + '</b> = ' + hex(data[+s.f.slice(1)]) + ' : la charge utile, jusqu\'à 8 octets (64 en CAN FD).') : FTXT[s.f]) + (s.f === 'CRC' ? ' = ' + hex(fr.crc, 4) : ''); });
      var T = t0 + fr.bits.length + 1;
      var tr = [{ name: 'CAN_H', col: K.C.o, at: function (t) { return wv.at(t) ? 2.5 : 3.5; }, y0: 1, y1: 4, ref: [[2.5, '2.5 V']] }, { name: 'CAN_L', col: K.C.b, at: function (t) { return wv.at(t) ? 2.5 : 1.5; }, y0: 1, y1: 4, ref: [[2.5, '']] }, { name: L('logic', 'logique'), col: K.C.g, at: wv.at }];
      return { T: T, frame: fr, nst: nst, data: data, id: id, traces: tr, steps: steps, fsteps: fsteps, fields: fields, grid: grid, rows: 2, axis: L('time → (1 square = 1 bit)', 'temps → (1 case = 1 bit)') };
    }
    var P = Player({ host: F.ctl, cv: cv, note: note, model: model, win: 26, gran: true, speed: 260, onStep: function (i, M) {
      if (M.arb) {
        var A = M.arb;
        out([[L('Node A', 'Nœud A'), hex(A.a, 3) + ' = ' + bin(A.a, 11)], [L('Node B', 'Nœud B'), hex(A.b, 3) + ' = ' + bin(A.b, 11)], [L('Winner', 'Gagnant'), A.winner ? A.winner + ' (' + L('lower ID', 'ID plus petit') + ')' : '—', A.winner ? 'ok' : 'bad'], [L('Decided at', 'Décidé au'), A.at > 0 ? 'ID' + (11 - A.at) : '—']]);
        var lo = Math.min(A.a, A.b), hi = Math.max(A.a, A.b); if (lo === 0x0EF && hi === 0x0F0 && A.winner) gotArb = true;
      } else {
        var bits = M.frame.bits.length;
        out([[L('Identifier', 'Identifiant'), hex(M.id, 3) + ' = ' + M.id], [L('Data bytes', 'Octets de données'), M.data.length ? M.data.map(function (d) { return hx(d); }).join(' ') : L('none', 'aucun')], [L('CRC-15', 'CRC-15'), hex(M.frame.crc, 4)],
          [L('Stuff bits', 'Bits de bourrage'), String(M.nst)], [L('Bits on the wire (without the 3-bit pause)', 'Bits sur le fil (sans la pause de 3 bits)'), String(bits)],
          [L('At 500 kbit/s', 'À 500 kbit/s'), f(bits * 2, 0) + ' µs'], [L('Useful share', 'Part utile'), f(100 * M.data.length * 8 / bits, 0) + ' %']]);
        if (M.nst >= 3) gotStuff = true;
      }
      chal(gotStuff && gotArb);
    } });
    P.draw();
  };

  // ================================================================ com-modbus
  function crc16(bytes) { var crc = 0xFFFF; bytes.forEach(function (b) { crc ^= b; for (var i = 0; i < 8; i++) crc = crc & 1 ? (crc >>> 1) ^ 0xA001 : crc >>> 1; }); return crc; }
  W['com-modbus'] = function (w) {
    var F = K.frame(w, L('Lab: Modbus RTU with a motor drive', 'Labo : Modbus RTU avec un variateur'), L('A motor drive is slave number 3 on an RS-485 bus. Build the request of the master: the bytes appear with their CRC-16, then the answer of the drive. Underneath, the same bytes on the wire A−B, bit by bit (UART frames, 8E1).', 'Un variateur est l\'esclave numéro 3 sur un bus RS-485. Construisez la requête du maître : les octets apparaissent avec leur CRC-16, puis la réponse du variateur. Dessous, les mêmes octets sur le fil A−B, bit par bit (trames UART, 8E1).'));
    var cv = laCanvas(F.view, 0.36, L('The RS-485 line A−B during the request and the answer', 'La ligne RS-485 A−B pendant la requête et la réponse'));
    var note = K.note(F.view, '');
    var tbl = el('div', { 'class': 'mb-bytes' }); F.view.appendChild(tbl);
    var fn = K.seg(F.ctl, L('Function', 'Fonction'), [['3', L('03 read registers', '03 lire des registres')], ['6', L('06 write one register', '06 écrire un registre')]], '3', function () { P.reset(); });
    var sl = K.seg(F.ctl, L('Slave address', 'Adresse de l\'esclave'), [['3', '3'], ['4', L('4 (absent)', '4 (absent)')]], '3', function () { P.reset(); });
    var reg = K.slider(F.ctl, { label: L('Register (0 = speed set-point)', 'Registre (0 = consigne de vitesse)'), min: 0, max: 9, value: 0, on: function () { P.reset(); } });
    var qty = K.slider(F.ctl, { label: L('Quantity to read (function 03)', 'Nombre à lire (fonction 03)'), min: 1, max: 4, value: 2, on: function () { P.reset(); } });
    var val = K.slider(F.ctl, { label: L('Value to write (function 06)', 'Valeur à écrire (fonction 06)'), min: 0, max: 3000, step: 50, value: 1500, on: function () { P.reset(); } });
    var out = K.readouts(F.side);
    var chal = K.challenge(F.side, L('Read the actual speed and the current in one request, then ask for register 9 and read the exception code.', 'Lisez la vitesse réelle et le courant en une requête, puis demandez le registre 9 et lisez le code d\'exception.'));
    var doneA = false, doneB = false;
    var REG = [[1500, L('speed set-point (rpm)', 'consigne de vitesse (tr/min)')], [1497, L('actual speed (rpm)', 'vitesse réelle (tr/min)')], [235, L('current (× 0.01 A)', 'courant (× 0,01 A)')], [41, L('temperature (°C)', 'température (°C)')], [0x0001, L('status word (bit 0 = running)', 'mot d\'état (bit 0 = en marche)')]];
    var NAMES = { req: L('request', 'requête'), resp: L('answer', 'réponse') };
    function frames() {
      var f0 = +fn.get(), s = +sl.get(), r = reg.get(), q = qty.get(), v = val.get(), req = [], lab = [];
      var add = function (arr, labs, b, l) { arr.push(b & 255); labs.push(l); };
      add(req, lab, s, L('slave', 'esclave')); add(req, lab, f0, L('function', 'fonction'));
      add(req, lab, r >> 8, L('reg Hi', 'reg Hi')); add(req, lab, r, L('reg Lo', 'reg Lo'));
      if (f0 === 3) { add(req, lab, q >> 8, L('qty Hi', 'nb Hi')); add(req, lab, q, L('qty Lo', 'nb Lo')); } else { add(req, lab, v >> 8, L('value Hi', 'valeur Hi')); add(req, lab, v, L('value Lo', 'valeur Lo')); }
      var c = crc16(req); add(req, lab, c & 255, 'CRC Lo'); add(req, lab, c >> 8, 'CRC Hi');
      var rsp = [], rl = [], exc = null;
      if (s === 3) {
        add(rsp, rl, s, L('slave', 'esclave'));
        var bad = f0 === 3 ? r + q > REG.length : r >= REG.length;
        if (bad) { exc = 2; add(rsp, rl, f0 | 0x80, L('function + 0x80', 'fonction + 0x80')); add(rsp, rl, 2, L('exception 02', 'exception 02')); }
        else if (f0 === 3) { add(rsp, rl, f0, L('function', 'fonction')); add(rsp, rl, 2 * q, L('byte count', 'nb d\'octets')); for (var k = 0; k < q; k++) { add(rsp, rl, REG[r + k][0] >> 8, 'R' + (r + k) + ' Hi'); add(rsp, rl, REG[r + k][0], 'R' + (r + k) + ' Lo'); } }
        else { for (k = 1; k < 6; k++) add(rsp, rl, req[k], lab[k]); }
        var c2 = crc16(rsp); add(rsp, rl, c2 & 255, 'CRC Lo'); add(rsp, rl, c2 >> 8, 'CRC Hi');
      }
      return { req: req, lab: lab, rsp: rsp, rl: rl, exc: exc, crc: c };
    }
    function model() {
      var Fm = frames(), wv = Wave(1), t = 1, steps = [], fsteps = [], fields = [], grid = [];
      var send = function (bytes, labs, who) {
        bytes.forEach(function (b, j) {
          var t0 = t, bits = uartBits(b, 8, 'E', 1);
          bits.forEach(function (bt) { wv.set(t, bt.v); grid.push(t); t++; });
          fields.push({ t0: t0, t1: t, label: labs[j] + ' ' + hx(b), short: hx(b), col: who === 'req' ? K.C.b : K.C.g, row: 0 });
          fsteps.push({ t0: t0, t1: t, who: who, j: j, text: NAMES[who] + ' · ' + L('byte ', 'octet ') + (j + 1) + ' <b>' + labs[j] + ' = ' + hex(b) + '</b> · ' + L('on the wire: start, 8 data bits LSB first, even parity, stop = 11 bits.', 'sur le fil : start, 8 bits de données poids faible en premier, parité paire, stop = 11 bits.') });
        });
      };
      send(Fm.req, Fm.lab, 'req'); var tq = t;
      fields.push({ t0: 1, t1: tq, label: L('request of the master', 'requête du maître'), col: K.C.b, row: 1 });
      wv.set(t, 1); t += 38;                                  // 3.5 characters of silence = end of the frame
      fsteps.push({ t0: tq, t1: t, text: Fm.rsp.length ? L('<b>Silence of 3.5 characters</b>: this pause marks the end of the request. The drive checks the CRC, then answers.', '<b>Silence de 3,5 caractères</b> : cette pause marque la fin de la requête. Le variateur vérifie le CRC, puis répond.') : L('<b>No answer</b>: no slave has address 4. After a timeout (often 100 ms to 1 s) the master tries again or reports an error.', '<b>Pas de réponse</b> : aucun esclave n\'a l\'adresse 4. Après un délai (souvent 100 ms à 1 s) le maître réessaie ou signale une erreur.') });
      fields.push({ t0: tq, t1: t, label: Fm.rsp.length ? '≥ 3.5 char' : L('timeout…', 'délai…'), col: K.C.mute, row: 1 });
      if (Fm.rsp.length) { var t1 = t; send(Fm.rsp, Fm.rl, 'resp'); fields.push({ t0: t1, t1: t, label: Fm.exc ? L('exception answer', 'réponse d\'exception') : L('answer of the drive', 'réponse du variateur'), col: K.C.g, row: 1 }); }
      var T = t + 2;
      return { T: T, Fm: Fm, traces: [{ name: 'A − B', col: K.C.o, at: function (tt) { return wv.at(tt) ? 2 : -2; }, y0: -3, y1: 3, ref: [[0, '0 V'], [2, '+2 V = 1'], [-2, '−2 V = 0']] }], steps: fsteps, fields: fields, grid: grid, rows: 2, axis: L('time → (1 square = 1 bit)', 'temps → (1 case = 1 bit)') };
    }
    function table(Fm, step) {
      var cell = function (b, l, who, j) { var on = step && step.who === who && step.j === j; return '<span class="mbb ' + who + (on ? ' on' : '') + '"><b>' + hx(b) + '</b><small>' + l + '</small></span>'; };
      tbl.innerHTML = '<div class="mbrow"><em>' + L('Request', 'Requête') + '</em>' + Fm.req.map(function (b, j) { return cell(b, Fm.lab[j], 'req', j); }).join('') + '</div>' +
        '<div class="mbrow"><em>' + L('Answer', 'Réponse') + '</em>' + (Fm.rsp.length ? Fm.rsp.map(function (b, j) { return cell(b, Fm.rl[j], 'resp', j); }).join('') : '<span class="mbnone">' + L('— nothing (timeout)', '— rien (délai dépassé)') + '</span>') + '</div>';
    }
    var P = Player({ host: F.ctl, cv: cv, note: note, model: model, win: 44, speed: 900, idle: function () { return L('Press ▶ to send the frames one byte at a time, or Play.', 'Appuyez sur ▶ pour envoyer les trames un octet à la fois, ou sur Lecture.'); }, onStep: function (i, M) {
      var Fm = M.Fm, f0 = +fn.get(); table(Fm, i >= 0 ? M.steps[i] : null);
      var rows = [[L('Request', 'Requête'), Fm.req.length + ' ' + L('bytes', 'octets') + ' = ' + Fm.req.length * 11 + ' bits'], [L('CRC-16 (sent low byte first)', 'CRC-16 (envoyé octet bas d\'abord)'), hex(Fm.crc, 4)]];
      if (!Fm.rsp.length) rows.push([L('Answer', 'Réponse'), L('none: timeout', 'aucune : délai dépassé'), 'bad']);
      else if (Fm.exc) rows.push([L('Answer', 'Réponse'), L('exception 02: illegal data address', 'exception 02 : adresse de donnée illégale'), 'bad']);
      else if (f0 === 3) { for (var k = 0; k < qty.get(); k++) rows.push(['R' + (reg.get() + k) + ' · ' + REG[reg.get() + k][1], String(REG[reg.get() + k][0]), 'ok']); }
      else rows.push([L('Answer', 'Réponse'), L('echo of the request: written ✓', 'écho de la requête : écrit ✓'), 'ok']);
      rows.push([L('At 19 200 baud, request + answer', 'À 19 200 bauds, requête + réponse'), f((Fm.req.length + Fm.rsp.length + 3.5) * 11 / 19.2, 1) + ' ms']);
      out(rows);
      if (f0 === 3 && +sl.get() === 3 && reg.get() === 1 && qty.get() === 2) doneA = true;
      if (Fm.exc === 2) doneB = true;
      chal(doneA && doneB);
    } });
    P.draw();
  };

  // ================================================================ com-crc
  function crc8(bytes) { var c = 0; bytes.forEach(function (b) { c ^= b; for (var i = 0; i < 8; i++) c = c & 0x80 ? ((c << 1) ^ 0x07) & 255 : (c << 1) & 255; }); return c; }
  W['com-crc'] = function (w) {
    var F = K.frame(w, L('Lab: which errors are detected?', 'Labo : quelles erreurs sont détectées ?'), L('The sender computes three codes from the 4 bytes of the message: a parity bit per byte, an 8-bit checksum (sum of the bytes), and a CRC-8. Click bits to flip them, as noise would; the receiver computes the codes again and compares.', 'L\'émetteur calcule trois codes à partir des 4 octets du message : un bit de parité par octet, une somme de contrôle sur 8 bits (somme des octets), et un CRC-8. Cliquez sur des bits pour les inverser, comme le ferait le bruit ; le récepteur recalcule les codes et compare.'));
    var grid = el('div', { 'class': 'crc-grid' }); F.view.appendChild(grid);
    var MSG = [0x05, 0xDC, 0x01, 0x2C], rx = MSG.slice(), pb;   // pb: the parity bit that travels with each received byte
    var bar = el('div', { 'class': 'la-btns' }); F.ctl.appendChild(bar);
    var mk = function (lab, fn) { var b = el('button', { type: 'button', 'class': 'btn sm ghost' }, lab); b.addEventListener('click', function () { fn(); draw(); }); bar.appendChild(b); };
    mk(L('Reset', 'Effacer'), function () { rx = MSG.slice(); pb = MSG.map(par); });
    mk(L('1 random bit', '1 bit au hasard'), function () { var k = Math.floor(Math.random() * 32); rx[k >> 3] ^= 1 << (k & 7); });
    mk(L('2 bits in one byte', '2 bits dans un octet'), function () { rx[1] ^= 0x12; });
    mk(L('Swap two bytes', 'Échanger deux octets'), function () { var t = rx[0]; rx[0] = rx[1]; rx[1] = t; t = pb[0]; pb[0] = pb[1]; pb[1] = t; });   // each parity bit travels with its byte
    mk(L('Burst of 5 bits', 'Rafale de 5 bits'), function () { rx[2] ^= 0xF8; });
    var out = K.readouts(F.side);
    var chal = K.challenge(F.side, L('Find an error that the parity misses, one that the checksum misses, and check that the CRC catches both.', 'Trouvez une erreur que la parité rate, une que la somme rate, et vérifiez que le CRC attrape les deux.'));
    var missP = false, missS = false;
    var par = function (b) { var n = 0; for (var i = 0; i < 8; i++) n += (b >> i) & 1; return n & 1; };
    var sum = function (a) { return a.reduce(function (s, b) { return (s + b) & 255; }, 0); };
    pb = MSG.map(par);
    function draw() {
      grid.innerHTML = '<div class="crc-row crc-h"><span>' + L('byte', 'octet') + '</span>' + [7, 6, 5, 4, 3, 2, 1, 0].map(function (k) { return '<span>b' + k + '</span>'; }).join('') + '<span>' + L('parity', 'parité') + '</span></div>' +
        rx.map(function (b, j) { return '<div class="crc-row"><span>' + (j + 1) + ' · ' + hx(b) + '</span>' + [7, 6, 5, 4, 3, 2, 1, 0].map(function (k) { var v = (b >> k) & 1, ch = ((b ^ MSG[j]) >> k) & 1; return '<button type="button" class="crc-b' + (ch ? ' flip' : '') + '" data-j="' + j + '" data-k="' + k + '" aria-label="' + L('flip bit ', 'inverser le bit ') + k + ' ' + L('of byte ', 'de l\'octet ') + (j + 1) + '">' + v + '</button>'; }).join('') + '<span class="' + (par(b) !== pb[j] ? 'bad' : '') + '">' + pb[j] + ' → ' + par(b) + '</span></div>'; }).join('');
      var nflip = 0; rx.forEach(function (b, j) { for (var k = 0; k < 8; k++) nflip += ((b ^ MSG[j]) >> k) & 1; });
      var changed = rx.some(function (b, j) { return b !== MSG[j]; });
      var dP = rx.some(function (b, j) { return par(b) !== pb[j]; }), dS = sum(rx) !== sum(MSG), dC = crc8(rx) !== crc8(MSG);
      var st = function (d) { return !changed ? '—' : d ? L('detected ✓', 'détectée ✓') : L('MISSED ✗', 'RATÉE ✗'); };
      out([[L('Bits flipped', 'Bits inversés'), String(nflip)], [L('Parity per byte', 'Parité par octet'), st(dP), changed ? (dP ? 'ok' : 'bad') : ''],
        [L('Checksum ', 'Somme ') + hex(sum(MSG)) + ' → ' + hex(sum(rx)), st(dS), changed ? (dS ? 'ok' : 'bad') : ''], ['CRC-8 ' + hex(crc8(MSG)) + ' → ' + hex(crc8(rx)), st(dC), changed ? (dC ? 'ok' : 'bad') : '']]);
      if (changed && !dP && dC) missP = true; if (changed && !dS && dC) missS = true;
      chal(missP && missS);
    }
    grid.addEventListener('click', function (e) { var b = e.target.closest('.crc-b'); if (!b) return; rx[+b.dataset.j] ^= 1 << +b.dataset.k; draw(); });
    draw();
  };

  // ================================================================ com-choose
  W['com-choose'] = function (w) {
    var F = K.frame(w, L('Lab: which bus for this link?', 'Labo : quel bus pour cette liaison ?'), L('Describe the link: how far, how fast, how many devices, how noisy. Each bus is checked against its usual limits (orders of magnitude, not guarantees: the datasheets decide).', 'Décrivez la liaison : quelle distance, quel débit, combien de composants, quel bruit. Chaque bus est comparé à ses limites habituelles (des ordres de grandeur, pas des garanties : les fiches techniques décident).'));
    var tbl = el('div', { 'class': 'cmp-wrap' }); F.view.appendChild(tbl);
    var dist = K.slider(F.ctl, { label: L('Distance', 'Distance'), min: 0, max: 30, value: 6, map: function (v) { return Math.round(Math.pow(10, -1 + v / 10) * 100) / 100; }, fmt: function (v) { return v < 1 ? f(v * 100, 0) + ' cm' : f(v, v < 10 ? 1 : 0) + ' m'; }, on: function () { draw(); } });
    var rate = K.slider(F.ctl, { label: L('Data rate needed', 'Débit nécessaire'), min: 0, max: 30, value: 12, map: function (v) { return Math.round(Math.pow(10, v / 10)); }, fmt: function (v) { return v >= 1000 ? f(v / 1000, v >= 10000 ? 0 : 1) + ' Mbit/s' : v + ' kbit/s'; }, on: function () { draw(); } });
    var nd = K.slider(F.ctl, { label: L('Devices on the link', 'Composants sur la liaison'), min: 2, max: 40, value: 2, on: function () { draw(); } });
    var env = K.seg(F.ctl, L('Environment', 'Environnement'), [['lab', L('on a board, quiet', 'sur une carte, calme')], ['ind', L('motors, cables, factory', 'moteurs, câbles, usine')]], 'lab', function () { draw(); });
    var BUS = [
      { n: 'UART (TTL)', d: 2, r: function () { return 1000; }, nd: 2, noise: false, use: L('board ↔ computer, GPS, debug', 'carte ↔ ordinateur, GPS, débogage') },
      { n: 'I²C', d: 1, r: function () { return 1000; }, nd: 112, noise: false, use: L('IMU, sensors, small displays', 'IMU, capteurs, petits écrans') },
      { n: 'SPI', d: 0.3, r: function () { return 50000; }, nd: 6, noise: false, use: L('encoders, fast ADC, displays, SD card', 'codeurs, convertisseurs A/N rapides, écrans, carte SD') },
      { n: 'CAN', d: 1000, r: function (L0) { return Math.min(1000, 50000 / L0); }, nd: 110, noise: true, use: L('motor drives, batteries, cars, legged robots', 'variateurs, batteries, voitures, robots à pattes') },
      { n: 'RS-485 / Modbus RTU', d: 1200, r: function (L0) { return Math.min(10000, 120000 / L0); }, nd: 32, noise: true, use: L('drives, PLCs, industrial sensors', 'variateurs, automates, capteurs industriels') },
      { n: 'Ethernet / EtherCAT', d: 100, r: function () { return 100000; }, nd: 1000, noise: true, use: L('robot arms, cameras, PLCs (Modbus TCP)', 'bras robots, caméras, automates (Modbus TCP)') }
    ];
    function draw() {
      var D = dist.get(), R = rate.get(), N = nd.get(), noisy = env.get() === 'ind', ok = 0;
      var rows = BUS.map(function (b) {
        var why = [], rm = b.r(D);
        if (D > b.d) why.push(L('too far (≈ ', 'trop loin (≈ ') + (b.d < 1 ? b.d * 100 + ' cm' : b.d + ' m') + ' max)');
        if (R > rm) why.push(L('too slow here (≈ ', 'trop lent ici (≈ ') + (rm >= 1000 ? f(rm / 1000, 1) + ' Mbit/s' : f(rm, 0) + ' kbit/s') + ')');
        if (N > b.nd) why.push(L('too many devices (', 'trop de composants (') + b.nd + ' max)');
        if (noisy && !b.noise) why.push(L('not made for noise', 'pas fait pour le bruit'));
        if (!why.length) ok++;
        return '<tr><td class="left"><b>' + b.n + '</b></td><td class="left ' + (why.length ? 'bad' : 'good') + '">' + (why.length ? '✗ ' + why.join(', ') : '✓ ' + L('fits', 'convient')) + '<br><small style="color:var(--muted)">' + b.use + '</small></td></tr>';
      });
      tbl.innerHTML = '<table class="dh"><tr><th class="left">' + L('Bus', 'Bus') + '</th><th class="left">' + L('For this link · typical use in a robot', 'Pour cette liaison · usage typique dans un robot') + '</th></tr>' + rows.join('') + '</table>' + (ok ? '' : '<p class="tw-note">' + L('Nothing fits: split the link (a local bus near the sensors, a field bus between the boards), or move the electronics closer.', 'Rien ne convient : découpez la liaison (un bus local près des capteurs, un bus de terrain entre les cartes), ou rapprochez l\'électronique.') + '</p>');
    }
    draw();
  };
})();
