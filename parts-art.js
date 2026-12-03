// parts-art.js — the realistic top views of the components of components-data.js, for the wiring bench and the part sheets.
// Each part is drawn as it looks on a workbench: the printed circuit with its headers, chips and connectors, the motors and
// sensors with their coloured leads, the batteries with their XT60, the DIN-rail modules with their screw terminals, the
// pneumatic parts with their push-in fittings. Every pin sits where it really is, and the wires leave it in the right direction.
//   RA_ART.geom(P)  → { w, h, pins: { id: { x, y, d: 'l'|'r'|'t'|'b', st } } }
//   RA_ART.svg(P, label) → the SVG markup of the part (without the clickable pins), label(pin) gives the printed pin name
(function (G) {
  const n = (v) => Math.round(v * 10) / 10;
  const R = (x, y, w, h, f, rx, ex) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${rx ? ` rx="${rx}"` : ''} fill="${f}"${ex ? ' ' + ex : ''}/>`;
  const C = (x, y, r, f, ex) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${ex ? ' ' + ex : ''}/>`;
  const P = (d, f, ex) => `<path d="${d}" fill="${f}"${ex ? ' ' + ex : ''}/>`;
  const S = (d, s, w, ex) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round"${ex ? ' ' + ex : ''}/>`;
  const X = (x, y, s, size, f, a, wgt, ex) => {                    // one class attribute only: the drawing must stay valid XML (it becomes a 3D texture)
    let cls = 'ar-t'; ex = (ex || '').replace(/\s*class="([^"]*)"/, (m, c) => { cls += ' ' + c; return ''; }).trim();
    return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${f}"${a ? ` text-anchor="${a}"` : ''}${wgt ? ` font-weight="${wgt}"` : ''} class="${cls}"${ex ? ' ' + ex : ''}>${String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
  };
  const SHADE = 'fill="#000" opacity="0.18"';
  // ------------------------------------------------------------------ small parts that come back often
  const pcb = (w, h, col, o) => {                                    // a printed circuit board: shadow, board, edge, mounting holes
    o = o || {};
    let s = R(3, 4, w, h, '#000', o.rx || 7, 'opacity="0.25"') + R(0, 0, w, h, col, o.rx || 7) + R(0, 0, w, h, 'none', o.rx || 7, 'stroke="#000" stroke-opacity="0.35" stroke-width="1.5"');
    s += R(2, 2, w - 4, h * 0.45, '#fff', (o.rx || 7) - 2, 'opacity="0.05"');
    (o.holes || []).forEach(([x, y]) => { s += C(x, y, 5.5, '#c9a64b') + C(x, y, 3.2, '#1a1a1a'); });
    return s;
  };
  const chip = (x, y, w, h, t, o) => {                              // a black IC, with legs if it is a DIP or a QFP
    o = o || {};
    let s = '';
    if (o.legs === 'dip') for (let i = 0; i < Math.floor(h / 9); i++) { s += R(x - 4, y + 5 + i * 9, 4, 4, '#cfd3d6') + R(x + w, y + 5 + i * 9, 4, 4, '#cfd3d6'); }
    if (o.legs === 'qfp') for (let i = 0; i < Math.floor(w / 6) - 1; i++) { s += R(x + 5 + i * 6, y - 3, 2.4, 3, '#cfd3d6') + R(x + 5 + i * 6, y + h, 2.4, 3, '#cfd3d6'); }
    if (o.legs === 'qfp') for (let i = 0; i < Math.floor(h / 6) - 1; i++) { s += R(x - 3, y + 5 + i * 6, 3, 2.4, '#cfd3d6') + R(x + w, y + 5 + i * 6, 3, 2.4, '#cfd3d6'); }
    s += R(x, y, w, h, o.col || '#1c1d21', 2) + R(x + 1, y + 1, w - 2, 2, '#fff', 0, 'opacity="0.08"');
    if (o.dot !== false) s += C(x + 5, y + 5, 1.8, '#3a3b40');
    if (t) s += X(x + w / 2, y + h / 2 + 3, t, o.fs || 7.5, '#9aa0a8', 'middle', 600, o.rot ? `transform="rotate(-90 ${n(x + w / 2)} ${n(y + h / 2)})"` : '');
    return s;
  };
  const smd = (x, y, c) => R(x, y, 7, 3.5, c || '#8a6d3b', 0.5) + R(x, y, 1.5, 3.5, '#cfd3d6') + R(x + 5.5, y, 1.5, 3.5, '#cfd3d6');
  const ledSmd = (x, y, c) => R(x, y, 6, 3.5, '#eee', 0.5) + R(x + 1.5, y + 0.6, 3, 2.3, c);
  const usbB = (x, y) => R(x, y, 38, 30, '#b9c0c7', 2) + R(x + 4, y + 4, 30, 22, '#8d959d', 1) + R(x + 10, y + 9, 18, 12, '#e9edf0', 1);
  const microUsb = (x, y) => R(x, y, 22, 10, '#c3c9cf', 2) + R(x + 3, y + 3, 16, 4, '#5d646b', 1);
  const jack = (x, y) => R(x, y, 34, 26, '#141416', 3) + C(x + 17, y + 13, 7, '#2b2c30') + C(x + 17, y + 13, 2.5, '#9aa0a8');
  const crystal = (x, y) => R(x, y, 16, 7, '#c8cdd2', 3.5) + R(x + 1, y + 1, 14, 2, '#fff', 1, 'opacity="0.4"');
  const tactile = (x, y) => R(x, y, 13, 13, '#d9dde1', 1.5) + C(x + 6.5, y + 6.5, 4, '#1d1e22');
  const elcap = (x, y, r, col) => C(x, y, r, col || '#1f3e8a') + P(`M${x} ${y - r} A${r} ${r} 0 0 1 ${x + r * 0.7} ${y - r * 0.7} L${x} ${y} Z`, '#c8cdd2', 'opacity="0.8"') + C(x, y, r * 0.55, '#000', 'opacity="0.15"') + S(`M${x - r * 0.4} ${y}h${r * 0.8}M${x} ${y - r * 0.4}v${r * 0.8}`, '#cfd3d6', 1);
  const pot = (x, y, col) => R(x, y, 18, 18, col || '#2a6fd6', 2) + C(x + 9, y + 9, 6.5, '#f2d16b') + S(`M${x + 9} ${y + 4}v10`, '#8a6d1a', 2);
  const heatsink = (x, y, w, h, col) => { let s = R(x, y, w, h, col || '#202226', 2); for (let i = 0; i < Math.floor(w / 7); i++) s += R(x + 3 + i * 7, y + 3, 3, h - 6, '#3a3d44', 1); return s; };
  const screwT = (x, y, w, h, col) => R(x, y, w, h, col || '#2a67c9', 2) + R(x + 1, y + 1, w - 2, 3, '#fff', 1, 'opacity="0.15"');
  const screw = (x, y, r) => C(x, y, r || 5, '#b9c0c7') + C(x, y, (r || 5) - 1.3, '#d9dee3') + S(`M${x - (r || 5) * 0.55} ${y}h${(r || 5) * 1.1}M${x} ${y - (r || 5) * 0.55}v${(r || 5) * 1.1}`, '#6b737b', 1.4);
  const silk = (x, y, t, size, a, ex) => X(x, y, t, size || 9, '#f4f6f8', a, 600, ex);
  const wireTo = (x1, y1, x2, y2, col, w) => { const dx = Math.max(20, Math.abs(x2 - x1) * 0.5); return S(`M${x1} ${y1} C${x1 + (x2 < x1 ? -dx : dx)} ${y1} ${x2 + (x2 < x1 ? dx : -dx)} ${y2} ${x2} ${y2}`, '#0b0b0b', (w || 3.6) + 1.6, 'opacity="0.55"') + S(`M${x1} ${y1} C${x1 + (x2 < x1 ? -dx : dx)} ${y1} ${x2 + (x2 < x1 ? dx : -dx)} ${y2} ${x2} ${y2}`, col, w || 3.6); };
  const wireV = (x1, y1, x2, y2, col, w) => { const dy = Math.max(16, Math.abs(y2 - y1) * 0.5); const d = `M${x1} ${y1} C${x1} ${y1 + (y2 < y1 ? -dy : dy)} ${x2} ${y2 + (y2 < y1 ? dy : -dy)} ${x2} ${y2}`; return S(d, '#0b0b0b', (w || 3.6) + 1.6, 'opacity="0.55"') + S(d, col, w || 3.6); };
  const LEAD = { red: '#d7262b', black: '#202124', brown: '#7a4a24', orange: '#f08c1a', yellow: '#f2c01a', green: '#2e9e4f', blue: '#2563eb', white: '#eceff1', grey: '#8a9199', purple: '#8b5cf6' };
  const dinBody = (w, h, col, o) => {                               // a DIN-rail module: grey housing, the rail behind, a front label
    o = o || {};
    let s = R(-10, h / 2 - 9, w + 20, 18, '#a7adb3', 1) + R(-10, h / 2 - 9, w + 20, 3, '#d5d9dd') + R(-10, h / 2 + 6, w + 20, 3, '#80868c');
    s += R(3, 4, w, h, '#000', 6, 'opacity="0.25"') + R(0, 0, w, h, col || '#e6e8ea', 6) + R(0, 0, w, h, 'none', 6, 'stroke="#8f969d" stroke-width="1.5"');
    s += R(6, 6, w - 12, 18, '#000', 3, 'opacity="0.06"');
    return s;
  };

  // ------------------------------------------------------------------ the drawing of every part
  // edges: the pins along each side (l, r, t, b), in order; st: the look of the pins of that side
  //   'hdr' header pin on a PCB, 'scr' screw terminal, 'lead' end of a coloured wire, 'pad' solder pad, 'term' industrial terminal, 'fit' air fitting
  // y0/x0: where the first pin is, p: the pitch. Pins not placed fall back on the side written in the data.
  const ART = {};
  const ioLeds = (x, y, n, p, on, col) => [...Array(n)].map((_, i) => R(x + i * p, y, p - 4, 10, '#22262a', 2) + C(x + i * p + (p - 4) / 2, y + 5, 2.6, i < on ? (col || '#40c057') : '#5c636b')).join('');
  const strip = (w, h, col) => R(6, 4, w - 12, 40, col || '#cfd3d7', 3) + R(6, h - 44, w - 12, 40, col || '#cfd3d7', 3);
  ART.uno = { w: 196, h: 310, edges: { l: { ids: ['VIN', '5V', '3V3', 'GND', 'GND2'], y0: 92, st: 'hdr' }, l2: { side: 'l', ids: ['A0', 'A4', 'A5'], y0: 222, st: 'hdr' }, r: { ids: ['D13', 'D12', 'D11', 'D10', 'D9', 'D6', 'D5', 'D3', 'D2', 'D1', 'D0'], y0: 70, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#0f7d87', { holes: [[16, 300 - 18], [w - 16, 40], [w - 16, 300 - 30], [40, 14]] }) + usbB(20, -8) + jack(w - 64, -6) + chip(88, 120, 26, 130, 'ATMEGA328P', { legs: 'dip', rot: true, fs: 8 }) + crystal(86, 92) + tactile(w - 48, 268) + elcap(52, 70, 9) + elcap(74, 70, 9)
      + silk(w / 2 + 2, 280, 'UNO', 18, 'middle') + silk(w / 2 + 2, 293, 'ARDUINO', 8, 'middle') + ledSmd(w - 46, 248, '#ffd43b') + ledSmd(w - 46, 256, '#40c057') + silk(32, 214, 'ANALOG', 7, 'start') + silk(32, 84, 'POWER', 7, 'start') + silk(w - 30, 62, 'DIGITAL', 7, 'end') + smd(40, 150) + smd(40, 160) },
  ART.esp32 = { w: 156, h: 372, edges: { l: { ids: ['VIN', '3V3', 'GND', 'GND2', 'G34'], y0: 150, st: 'hdr' }, r: { ids: ['G4', 'G5', 'G13', 'G14', 'G16', 'G17', 'G18', 'G19', 'G21', 'G22', 'G23', 'G25', 'G26', 'G27'], y0: 66, p: 19, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#18191d') + R(32, 10, 92, 110, '#0f1012', 3) + P('M38 16 h80 v22 h-8 v-14 h-8 v14 h-8 v-14 h-8 v14 h-8 v-14 h-8 v14 h-8 v-14 h-8 v14 h-8 v-14 h-8 v14 h-8 z', '#c9a64b', 'opacity="0.85"')
      + R(36, 46, 84, 70, '#c7ccd2', 3) + R(38, 48, 80, 66, '#dde1e5', 2) + X(78, 78, 'ESP32-WROOM-32', 7.2, '#55595f', 'middle', 700) + X(78, 90, 'Wi-Fi  BT', 6.5, '#6c7177', 'middle', 600) + chip(60, 196, 36, 22, 'CP2102', { legs: 'qfp', fs: 6.5 })
      + microUsb(w / 2 - 11, h - 12) + tactile(28, h - 40) + tactile(w - 41, h - 40) + silk(34, h - 44, 'EN', 7, 'middle') + silk(w - 34, h - 44, 'BOOT', 7, 'middle') + ledSmd(w / 2 - 3, 240, '#ff4d4d') + chip(58, 262, 40, 14, 'AMS1117', { fs: 6 }) + silk(w / 2, 300, 'ESP32', 15, 'middle') + silk(w / 2, 313, 'DEVKIT V1', 7.5, 'middle') },
  ART.rpi = { w: 250, h: 330, edges: { l: { ids: ['5V', '3V3', 'GND', 'GND2'], y0: 120, st: 'hdr' }, r: { ids: ['GPIO2', 'GPIO3', 'GPIO14', 'GPIO15', 'GPIO10', 'GPIO9', 'GPIO11', 'GPIO8', 'GPIO18', 'GPIO12', 'GPIO17', 'GPIO27'], y0: 60, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#1e7a3e', { holes: [[16, 16], [16, h - 16], [w - 16, 16], [w - 16, h - 16]] }) + R(w - 34, 44, 18, 250, '#151515', 2) + chip(82, 120, 60, 60, 'BCM2712', { col: '#b9bec4', fs: 8, dot: false }) + R(84, 122, 56, 56, 'none', 2, 'stroke="#8a9096"')
      + chip(150, 126, 34, 44, 'RAM', { fs: 7 }) + R(44, h - 46, 46, 50, '#c1c7cd', 3) + R(100, h - 46, 46, 50, '#c1c7cd', 3) + R(156, h - 48, 54, 52, '#c1c7cd', 3) + R(162, h - 40, 42, 30, '#8a9299', 2)
      + R(40, 20, 34, 14, '#c1c7cd', 2) + R(84, 20, 26, 12, '#c1c7cd', 2) + R(118, 20, 26, 12, '#c1c7cd', 2) + R(76, 206, 80, 20, '#e8eaec', 2) + X(116, 220, 'Raspberry Pi 5', 9, '#1e7a3e', 'middle', 700) + silk(w - 25, 36, 'GPIO', 7, 'middle') },
  ART.fc = { w: 176, h: 176, edges: { l: { ids: ['VBAT', 'GND', '5V', 'GND2', 'RX1', 'TX1'], y0: 34, p: 22, st: 'pad' }, r: { ids: ['M1', 'M2', 'M3', 'M4'], y0: 52, p: 24, st: 'pad' } },
    body: (w, h) => pcb(w, h, '#17181c', { rx: 10, holes: [[16, 16], [w - 16, 16], [16, h - 16], [w - 16, h - 16]] }) + chip(62, 60, 52, 52, 'STM32F405', { legs: 'qfp', fs: 7 }) + chip(66, 128, 18, 18, 'IMU', { fs: 6 }) + chip(96, 128, 14, 14, '', {}) + R(74, 16, 28, 14, '#d9d9d9', 2) + microUsb(77, h - 12)
      + ledSmd(118, 30, '#40c057') + ledSmd(128, 30, '#4dabf7') + silk(w / 2, 46, 'F405', 9, 'middle') },
  // ---------------- motors
  ART.tt = { w: 200, h: 96, edges: { l: { ids: ['M+', 'M-'], y0: 36, p: 24, st: 'lead', col: { 'M+': LEAD.red, 'M-': LEAD.black } } },
    body: () => R(84, 12, 110, 70, '#f2c01a', 8) + R(84, 12, 110, 70, 'none', 8, 'stroke="#b38a00" stroke-width="1.5"') + C(150, 47, 13, '#f7f7f7') + R(146, 34, 8, 26, '#e3e3e3') + R(84, 12, 110, 8, '#fff', 4, 'opacity="0.25"')
      + R(52, 24, 38, 46, '#c3c9cf', 10) + R(52, 24, 38, 8, '#e6eaee', 4) + R(46, 38, 8, 18, '#a1a8af', 2) + wireTo(52, 40, 0, 36, LEAD.red) + wireTo(52, 54, 0, 60, LEAD.black) },
  ART.sg90 = { w: 196, h: 104, edges: { l: { ids: ['GND', 'V+', 'SIG'], y0: 32, p: 20, st: 'lead', col: { GND: LEAD.brown, 'V+': LEAD.red, SIG: LEAD.orange } } },
    body: () => R(80, 18, 104, 70, '#2f6fd6', 6) + R(68, 46, 128, 14, '#2f6fd6', 3) + C(74, 53, 3, '#1a3f80') + C(190, 53, 3, '#1a3f80') + C(150, 53, 18, '#255ab0') + C(150, 53, 11, '#f2f2f2') + R(142, 26, 16, 54, '#f2f2f2', 7) + C(150, 53, 3, '#9aa0a8')
      + X(104, 62, 'SG90', 11, '#d6e4ff', 'middle', 700) + wireTo(84, 34, 0, 32, LEAD.brown) + wireTo(84, 44, 0, 52, LEAD.red) + wireTo(84, 54, 0, 72, LEAD.orange) },
  ART.mg996 = { w: 210, h: 112, edges: { l: { ids: ['GND', 'V+', 'SIG'], y0: 34, p: 22, st: 'lead', col: { GND: LEAD.brown, 'V+': LEAD.red, SIG: LEAD.orange } } },
    body: () => R(84, 16, 116, 80, '#1c1d21', 6) + R(72, 48, 140, 16, '#26272c', 3) + C(78, 56, 3.5, '#000') + C(206, 56, 3.5, '#000') + C(160, 56, 22, '#2f3036') + C(160, 56, 13, '#d7dbe0') + R(151, 24, 18, 64, '#e8ebee', 8) + C(160, 56, 4, '#9aa0a8')
      + X(112, 52, 'MG996R', 10, '#e7c75b', 'middle', 700) + X(112, 66, 'TowerPro', 7, '#9aa0a8', 'middle') + wireTo(88, 38, 0, 34, LEAD.brown) + wireTo(88, 50, 0, 56, LEAD.red) + wireTo(88, 62, 0, 78, LEAD.orange) },
  ART.nema17 = { w: 220, h: 150, edges: { l: { ids: ['A+', 'A-', 'B+', 'B-'], y0: 42, p: 22, st: 'lead', col: { 'A+': LEAD.black, 'A-': LEAD.green, 'B+': LEAD.red, 'B-': LEAD.blue } } },
    body: () => R(84, 8, 132, 132, '#2a2b30', 10) + R(92, 16, 116, 116, '#3a3c42', 8) + [[98, 22], [202, 22], [98, 126], [202, 126]].map(([x, y]) => C(x, y, 5, '#16171a')).join('') + C(150, 74, 30, '#c3c9cf') + C(150, 74, 22, '#9aa3ab') + C(150, 74, 7, '#e6eaee') + R(147, 67, 6, 14, '#9aa3ab')
      + X(150, 128, 'NEMA 17', 9, '#c3c9cf', 'middle', 700) + R(76, 56, 12, 40, '#1d1e22', 2) + wireTo(78, 62, 0, 42, LEAD.black) + wireTo(78, 70, 0, 64, LEAD.green) + wireTo(78, 78, 0, 86, LEAD.red) + wireTo(78, 86, 0, 108, LEAD.blue) },
  ART.bldc = { w: 170, h: 112, edges: { l: { ids: ['PHASES'], y0: 56, st: 'lead3' } },
    body: () => C(116, 56, 50, '#1f2024') + C(116, 56, 44, '#c03b3b') + [...Array(12)].map((_, i) => { const a = i * Math.PI / 6; return R(116 + Math.cos(a) * 30 - 3, 56 + Math.sin(a) * 30 - 3, 6, 6, '#d38b2f', 1); }).join('') + C(116, 56, 22, '#2a2b30') + C(116, 56, 8, '#c3c9cf') + C(116, 56, 3, '#555')
      + wireTo(70, 46, 16, 50, LEAD.black, 3) + wireTo(68, 56, 16, 56, LEAD.black, 3) + wireTo(70, 66, 16, 62, LEAD.black, 3) + R(4, 46, 14, 20, '#e5c400', 2) },
  // ---------------- drivers
  ART.l298n = { w: 220, h: 246, edges: { l: { ids: ['12V', 'GND', '5V'], y0: 40, p: 24, st: 'scr', col: '#2a67c9' }, l2: { side: 'l', ids: ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'], y0: 124, p: 20, st: 'hdr' }, r: { ids: ['OUT1', 'OUT2'], y0: 40, p: 24, st: 'scr', col: '#2a67c9' }, r2: { side: 'r', ids: ['OUT3', 'OUT4'], y0: 186, p: 24, st: 'scr', col: '#2a67c9' } },
    body: (w, h) => pcb(w, h, '#c62a31', { holes: [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]] }) + heatsink(62, 20, 96, 86) + chip(78, 108, 64, 22, 'L298N', { fs: 8 }) + elcap(80, 162, 13, '#1d3f86') + elcap(140, 162, 13, '#1d3f86') + chip(98, 196, 24, 14, '78M05', { fs: 6 })
      + ledSmd(160, 200, '#ff4d4d') + silk(110, 236, 'L298N DRIVER', 8, 'middle') + R(30, 108, 10, 14, '#111', 1) + R(30, 188, 10, 14, '#111', 1) },
  ART.tb6612 = { w: 150, h: 270, edges: { l: { ids: ['VM', 'VCC', 'GND', 'STBY', 'PWMA', 'AIN1', 'AIN2', 'PWMB', 'BIN1', 'BIN2'], y0: 40, p: 21, st: 'hdr' }, r: { ids: ['AO1', 'AO2', 'BO1', 'BO2'], y0: 90, p: 24, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#b01f47') + chip(58, 110, 36, 46, 'TB6612', { legs: 'qfp', fs: 6.5 }) + smd(60, 176) + smd(80, 176) + elcap(76, 210, 10, '#222') + silk(w / 2, 30, 'TB6612FNG', 8, 'middle') },
  ART.pca9685 = { w: 250, h: 170, edges: { l: { ids: ['VCC', 'GND', 'SDA', 'SCL'], y0: 52, p: 20, st: 'hdr' }, t: { ids: ['V+'], x0: 60, st: 'scr', col: '#2a67c9' }, r: { ids: ['PWM0', 'PWM1', 'PWM2', 'PWM3'], y0: 52, p: 26, st: 'hdr3' } },
    body: (w, h) => pcb(w, h, '#1e5aa8', { holes: [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]] }) + chip(96, 66, 46, 46, 'PCA9685', { legs: 'qfp', fs: 7 }) + elcap(80, 140, 12, '#1d1e22') + silk(124, 152, '16-CH PWM', 8, 'middle') + ledSmd(160, 130, '#ff4d4d') },
  ART.a4988 = { w: 150, h: 170, edges: { l: { ids: ['VMOT', 'GND', 'VDD', 'GND2', 'STEP', 'DIR'], y0: 36, p: 20, st: 'hdr' }, r: { ids: ['1A', '1B', '2A', '2B'], y0: 56, p: 20, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#1f7a3e') + heatsink(46, 50, 58, 50, '#2b2d33') + pot(64, 116, '#d7dbe0') + silk(w / 2, 26, 'A4988', 9, 'middle') + smd(50, 146) + smd(84, 146) },
  ART.esc4 = { w: 186, h: 206, edges: { l: { ids: ['BAT+', 'BAT-'], y0: 34, p: 26, st: 'pad', big: true }, l2: { side: 'l', ids: ['S1', 'S2', 'S3', 'S4', 'GND'], y0: 100, p: 20, st: 'pad' }, r: { ids: ['M1', 'M2', 'M3', 'M4'], y0: 40, p: 40, st: 'pad3' } },
    body: (w, h) => pcb(w, h, '#17181c', { rx: 10, holes: [[16, 16], [w - 16, 16], [16, h - 16], [w - 16, h - 16]] }) + [0, 1, 2, 3].map((i) => chip(70, 32 + i * 40, 22, 22, '', { dot: false }) + chip(100, 32 + i * 40, 22, 22, '', { dot: false })).join('') + chip(48, 186, 36, 14, 'MCU', { fs: 6 }) + silk(110, 196, '4IN1 45A', 8, 'middle') },
  ART.relaymod = { w: 190, h: 120, edges: { l: { ids: ['VCC', 'GND', 'IN'], y0: 40, p: 20, st: 'hdr' }, r: { ids: ['COM', 'NO'], y0: 44, p: 26, st: 'scr', col: '#2a67c9' } },
    body: (w, h) => pcb(w, h, '#1e5aa8') + R(50, 20, 76, 64, '#2b6fe0', 3) + R(50, 20, 76, 10, '#fff', 3, 'opacity="0.15"') + X(88, 50, 'SRD-05VDC', 7.5, '#e9f0ff', 'middle', 700) + X(88, 62, '10A 30VDC', 6.5, '#e9f0ff', 'middle') + ledSmd(30, 96, '#ff4d4d') + chip(60, 92, 18, 12, '', {}) + silk(88, 112, 'RELAY', 8, 'middle') },
  // ---------------- power
  ART.lipo2s = { w: 230, h: 104, edges: { r: { ids: ['+', '−'], y0: 42, p: 22, st: 'xt60' } },
    body: () => R(6, 10, 150, 84, '#1d4ea3', 8) + R(6, 10, 150, 84, 'none', 8, 'stroke="#0e2f6b" stroke-width="1.5"') + R(14, 18, 134, 20, '#fff', 4, 'opacity="0.1"') + X(80, 50, 'LiPo 2S', 15, '#fff', 'middle', 800) + X(80, 66, '7.4V 2200mAh', 9, '#d9e6ff', 'middle', 600) + X(80, 80, '30C', 9, '#f2c01a', 'middle', 700)
      + wireTo(156, 44, 196, 42, LEAD.red, 4.5) + wireTo(156, 60, 196, 64, LEAD.black, 4.5) + R(196, 32, 22, 42, '#f2c01a', 3) + wireTo(156, 80, 176, 96, LEAD.white, 2) },
  ART.lipo4s = { w: 240, h: 112, edges: { r: { ids: ['+', '−'], y0: 46, p: 22, st: 'xt60' } },
    body: () => R(6, 10, 160, 92, '#1d1e22', 8) + R(6, 34, 160, 44, '#f2c01a', 0) + R(6, 10, 160, 92, 'none', 8, 'stroke="#000" stroke-width="1.5"') + X(86, 56, 'LiPo 4S', 15, '#1d1e22', 'middle', 800) + X(86, 72, '14.8V 1300mAh 75C', 8.5, '#1d1e22', 'middle', 600)
      + wireTo(166, 48, 206, 46, LEAD.red, 4.5) + wireTo(166, 64, 206, 68, LEAD.black, 4.5) + R(206, 36, 22, 42, '#f2c01a', 3) + wireTo(166, 88, 186, 104, LEAD.white, 2) },
  ART.aa4 = { w: 230, h: 112, edges: { r: { ids: ['+', '−'], y0: 46, p: 22, st: 'lead', col: { '+': LEAD.red, '−': LEAD.black } } },
    body: () => R(6, 8, 160, 96, '#1d1e22', 6) + [0, 1, 2, 3].map((i) => R(14 + i * 38, 16, 32, 80, i % 2 ? '#2e9e4f' : '#2e9e4f', 15) + R(14 + i * 38, 16, 32, 14, '#c3c9cf', 6) + R(14 + i * 38, 82, 32, 14, '#1d1e22', 6) + X(30 + i * 38, 60, 'AA', 9, '#fff', 'middle', 700)).join('')
      + wireTo(166, 40, 230, 46, LEAD.red) + wireTo(166, 72, 230, 68, LEAD.black) },
  ART.psu12 = { w: 220, h: 112, edges: { r: { ids: ['+12V', '0V'], y0: 46, p: 22, st: 'lead', col: { '+12V': LEAD.red, '0V': LEAD.black } } },
    body: () => R(6, 12, 130, 88, '#1d1e22', 10) + R(14, 20, 114, 30, '#2a2b30', 4) + X(70, 40, '12V ⎓ 3A', 12, '#e6e8ea', 'middle', 700) + X(70, 70, 'AC 100-240V', 8, '#9aa0a8', 'middle') + C(118, 84, 4, '#40c057') + wireTo(136, 56, 180, 56, LEAD.black, 6) + R(176, 44, 16, 24, '#1d1e22', 3)
      + wireTo(192, 52, 220, 46, LEAD.red) + wireTo(192, 60, 220, 68, LEAD.black) },
  ART.usbbank = { w: 220, h: 104, edges: { r: { ids: ['5V', 'GND'], y0: 42, p: 22, st: 'lead', col: { '5V': LEAD.red, GND: LEAD.black } } },
    body: () => R(6, 12, 140, 80, '#d9dde1', 16) + R(10, 16, 132, 72, '#eceff1', 14) + [0, 1, 2, 3].map((i) => C(40 + i * 12, 70, 3, i < 3 ? '#4dabf7' : '#c3c9cf')).join('') + X(76, 48, '10 000 mAh', 11, '#55595f', 'middle', 700) + R(140, 40, 10, 24, '#9aa0a8', 2)
      + wireTo(150, 48, 220, 42, LEAD.red) + wireTo(150, 56, 220, 64, LEAD.black) },
  ART.buck = { w: 190, h: 110, edges: { l: { ids: ['IN+', 'IN-'], y0: 42, p: 26, st: 'pad' }, r: { ids: ['OUT+', 'OUT-'], y0: 42, p: 26, st: 'pad' } },
    body: (w, h) => pcb(w, h, '#1e5aa8') + R(70, 30, 44, 44, '#2a2b30', 6) + C(92, 52, 14, '#4a4c52') + X(92, 56, '33µH', 7, '#cfd3d6', 'middle') + elcap(48, 82, 11) + elcap(142, 82, 11) + chip(124, 22, 30, 24, 'LM2596', { fs: 6 }) + pot(120, 54, '#2a6fd6') + silk(w / 2, 102, 'DC-DC STEP DOWN', 7, 'middle') },
  ART.ams1117 = { w: 130, h: 90, edges: { l: { ids: ['VIN', 'GND'], y0: 36, p: 22, st: 'hdr' }, r: { ids: ['VOUT'], y0: 47, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#1e5aa8') + R(44, 26, 42, 30, '#1c1d21', 2) + R(52, 18, 26, 10, '#cfd3d6', 1) + X(65, 45, '1117', 7, '#9aa0a8', 'middle', 600) + elcap(56, 72, 7, '#c2a34a') + silk(w / 2, 82, '3.3V', 8, 'middle') },
  // ---------------- sensors
  ART.hcsr04 = { w: 220, h: 118, edges: { b: { ids: ['VCC', 'TRIG', 'ECHO', 'GND'], x0: 56, p: 36, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#1e5aa8', { holes: [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]] }) + [52, 168].map((x) => C(x, 48, 34, '#c3c9cf') + C(x, 48, 30, '#a1a8af') + C(x, 48, 26, '#2a2b30') + [...Array(5)].map((_, i) => S(`M${x - 22} ${36 + i * 6}h44`, '#444', 1.2)).join('')).join('') + crystal(102, 22) + X(110, 60, 'HC-SR04', 8, '#f4f6f8', 'middle', 700) },
  ART.mpu6050 = { w: 120, h: 120, edges: { l: { ids: ['VCC', 'GND', 'SCL', 'SDA'], y0: 32, p: 20, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#1e5aa8', { holes: [[w - 14, 14], [w - 14, h - 14]] }) + chip(48, 42, 30, 30, 'MPU', { legs: 'qfp', fs: 7 }) + S(`M86 96 h22 M97 85 v22`, '#f4f6f8', 1.6) + P('M108 96 l-5 -3 v6 z M97 85 l-3 5 h6 z', '#f4f6f8') + silk(64, 108, 'GY-521', 8, 'middle') + smd(36, 86) + ledSmd(56, 88, '#ff4d4d') },
  ART.vl53 = { w: 110, h: 100, edges: { l: { ids: ['VIN', 'GND', 'SCL', 'SDA'], y0: 24, p: 18, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#6a2c91') + R(54, 34, 26, 16, '#1c1d21', 3) + C(61, 42, 3.5, '#4a3a6a') + C(73, 42, 3.5, '#2a2b30') + silk(66, 86, 'VL53L0X', 8, 'middle') },
  ART.oled = { w: 150, h: 126, edges: { t: { ids: ['VCC', 'GND', 'SCL', 'SDA'], x0: 30, p: 30, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#1a1b1f', { holes: [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]] }) + R(10, 30, w - 20, 82, '#0c1020', 3) + R(14, 36, w - 28, 62, '#05070d', 1) + X(w / 2, 52, 'ROBOTICS', 9, '#fcd34d', 'middle', 700) + X(w / 2, 70, 'ATLAS', 13, '#38bdf8', 'middle', 800) + X(w / 2, 88, 'bat 7.9V  ok', 7.5, '#38bdf8', 'middle') },
  ART.gps = { w: 140, h: 140, edges: { l: { ids: ['VCC', 'GND', 'TX', 'RX'], y0: 40, p: 20, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#1e5aa8') + R(44, 24, 72, 72, '#c9b48a', 4) + R(54, 34, 52, 52, '#b79f70', 3) + C(80, 60, 6, '#d9d9d9') + chip(52, 104, 34, 22, 'NEO-6M', { fs: 6.5, col: '#c3c9cf' }) + C(108, 116, 9, '#c3c9cf') + silk(110, 134, 'GPS', 7, 'middle') },
  ART.tcrt = { w: 140, h: 90, edges: { l: { ids: ['VCC', 'GND', 'D0'], y0: 26, p: 20, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#1e5aa8') + R(100, 26, 18, 18, '#1c1d21', 3) + R(100, 48, 18, 18, '#2a6fd6', 3) + C(109, 35, 5, '#333') + C(109, 57, 5, '#7aa8ff') + pot(56, 30, '#2a6fd6') + chip(54, 58, 22, 12, 'LM393', { fs: 5.5 }) + ledSmd(40, 76, '#ff4d4d') + ledSmd(52, 76, '#40c057') },
  ART.ld06 = { w: 180, h: 140, edges: { l: { ids: ['5V', 'GND', 'TX'], y0: 50, p: 20, st: 'lead', col: { '5V': LEAD.red, GND: LEAD.black, TX: LEAD.yellow } } },
    body: () => C(118, 70, 58, '#1d1e22') + C(118, 70, 50, '#2a2b30') + C(118, 70, 36, '#121316') + P('M118 34 a36 36 0 0 1 30 16 l-30 20 z', '#3b1f1f', 'opacity="0.8"') + C(118, 70, 12, '#2a2b30') + X(118, 124, 'LD06', 9, '#9aa0a8', 'middle', 700)
      + R(52, 62, 12, 18, '#f2f2f2', 2) + wireTo(56, 64, 0, 50, LEAD.red, 3) + wireTo(56, 71, 0, 70, LEAD.black, 3) + wireTo(56, 78, 0, 90, LEAD.yellow, 3) },
  // ---------------- communication
  ART.elrs = { w: 150, h: 92, edges: { l: { ids: ['5V', 'GND', 'TX', 'RX'], y0: 20, p: 18, st: 'pad' } },
    body: (w, h) => pcb(70, h, '#17181c') + chip(20, 26, 30, 30, 'ESP8285', { fs: 5.5, legs: 'qfp' }) + R(20, 64, 14, 10, '#c3c9cf', 2) + S('M34 69 C 70 69, 80 46, 140 46', '#1d1e22', 2.6) + R(108, 42, 40, 8, '#2a2b30', 4) + ledSmd(44, 66, '#4dabf7') + X(105, 80, 'ELRS 2.4G', 8, '#9aa0a8', 'middle', 700, 'class="ar-mat"') },
  ART.hc05 = { w: 150, h: 120, edges: { l: { ids: ['VCC', 'GND', 'TXD', 'RXD'], y0: 36, p: 20, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#1e5aa8') + R(44, 10, 96, 80, '#2f5fb3', 3) + P('M52 16 h80 v12 h-8 v-6 h-8 v6 h-8 v-6 h-8 v6 h-8 v-6 h-8 v6 h-8 v-6 h-8 v6 h-8 z', '#c9a64b') + chip(70, 40, 36, 28, 'BC417', { fs: 6.5 }) + ledSmd(50, 100, '#ff4d4d') + silk(100, 108, 'HC-05', 9, 'middle') },
  ART.nrf24 = { w: 160, h: 170, edges: { l: { ids: ['VCC', 'GND', 'CE', 'CSN', 'SCK', 'MOSI', 'MISO'], y0: 34, p: 20, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#14532d') + chip(56, 60, 34, 34, 'nRF24L01+', { legs: 'qfp', fs: 5.5 }) + crystal(60, 108) + P('M108 20 h40 v8 h-30 v10 h30 v8 h-30 v10 h30 v8 h-30 v10 h30 v8 h-30 v10 h30 v8 h-40 z', '#c9a64b', 'opacity="0.85"') },
  ART.mcp2515 = { w: 200, h: 170, edges: { l: { ids: ['VCC', 'GND', 'CS', 'SO', 'SI', 'SCK'], y0: 34, p: 20, st: 'hdr' }, r: { ids: ['CANH', 'CANL'], y0: 64, p: 26, st: 'scr', col: '#2a8f4f' } },
    body: (w, h) => pcb(w, h, '#1e5aa8', { holes: [[w - 14, 14], [w - 14, h - 14]] }) + chip(60, 40, 52, 24, 'MCP2515', { legs: 'dip', fs: 7 }) + chip(60, 96, 52, 22, 'TJA1050', { legs: 'dip', fs: 7 }) + crystal(72, 74) + R(140, 120, 10, 14, '#111', 1) + silk(100, 156, 'CAN BUS', 8, 'middle') },
  ART.max485 = { w: 170, h: 130, edges: { l: { ids: ['VCC', 'GND', 'RO', 'DI', 'DE/RE'], y0: 26, p: 20, st: 'hdr' }, r: { ids: ['A', 'B'], y0: 50, p: 26, st: 'scr', col: '#2a67c9' } },
    body: (w, h) => pcb(w, h, '#1e5aa8') + chip(64, 44, 40, 28, 'MAX485', { legs: 'dip', fs: 6.5 }) + smd(70, 90) + smd(88, 90) + silk(84, 118, 'RS-485', 8, 'middle') },
  // ---------------- basic parts (on the mat)
  ART.led = { w: 70, h: 110, edges: { b: { ids: ['A', 'K'], x0: 25, p: 22, st: 'leg' } },
    body: () => C(36, 36, 22, '#e5484d', 'opacity="0.9"') + C(36, 36, 22, 'none', 'stroke="#9b1c20" stroke-width="2"') + C(30, 30, 7, '#fff', 'opacity="0.45"') + P('M14 50 h44 v6 h-44 z', '#d23a3f') + S('M28 56 V110', '#b9c0c7', 2.5) + S('M46 56 V96', '#b9c0c7', 2.5) + X(14, 104, '+', 12, '#e8f0ea', 'middle', 700, 'class="ar-mat"') },
  ART.res = { w: 150, h: 40, edges: { l: { ids: ['1'], y0: 20, st: 'leg' }, r: { ids: ['2'], y0: 20, st: 'leg' } },
    body: () => S('M0 20 H150', '#b9c0c7', 2.5) + R(44, 9, 62, 22, '#e3c99b', 10) + R(54, 9, 5, 22, '#e5484d') + R(64, 9, 5, 22, '#e5484d') + R(74, 9, 5, 22, '#7a4a24') + R(92, 9, 5, 22, '#c9a64b') },
  ART.btn = { w: 120, h: 70, edges: { l: { ids: ['1'], y0: 35, st: 'leg' }, r: { ids: ['2'], y0: 35, st: 'leg' } },
    body: () => S('M0 35 H30 M90 35 H120', '#b9c0c7', 2.5) + R(30, 5, 60, 60, '#1d1e22', 5) + C(60, 35, 19, '#3a3c42') + C(60, 35, 16, '#2a2b30') + [[36, 11], [84, 11], [36, 59], [84, 59]].map(([x, y]) => C(x, y, 3, '#555')).join('') },
  ART.cap = { w: 80, h: 120, edges: { b: { ids: ['+', '−'], x0: 30, p: 20, st: 'leg' } },
    body: () => R(14, 6, 52, 84, '#1f3e8a', 8) + R(50, 6, 16, 84, '#c3c9cf', 0, 'opacity="0.85"') + R(14, 6, 52, 84, 'none', 8, 'stroke="#0e2556" stroke-width="1.5"') + X(56, 30, '−', 14, '#1f3e8a', 'middle', 800) + X(56, 54, '−', 14, '#1f3e8a', 'middle', 800) + X(34, 50, '1000µF', 7, '#fff', 'middle', 700, 'transform="rotate(-90 34 50)"') + X(34, 82, '35V', 7, '#fff', 'middle', 700)
      + S('M30 90 V120', '#b9c0c7', 2.5) + S('M50 90 V108', '#b9c0c7', 2.5) },
  ART.fuse = { w: 160, h: 60, edges: { l: { ids: ['IN'], y0: 30, st: 'lead', col: { IN: LEAD.red } }, r: { ids: ['OUT'], y0: 30, st: 'lead', col: { OUT: LEAD.red } } },
    body: () => wireTo(0, 30, 50, 30, LEAD.red, 4) + wireTo(110, 30, 160, 30, LEAD.red, 4) + R(48, 10, 64, 40, '#1d1e22', 6) + R(62, 4, 36, 30, '#e5484d', 3) + X(80, 24, '10', 11, '#fff', 'middle', 800) },
  ART.shifter = { w: 150, h: 110, edges: { l: { ids: ['LV', 'GND', 'LV1', 'LV2'], y0: 26, p: 20, st: 'hdr' }, r: { ids: ['HV', 'GND2', 'HV1', 'HV2'], y0: 26, p: 20, st: 'hdr' } },
    body: (w, h) => pcb(w, h, '#b01f47') + chip(56, 30, 14, 12, '', {}) + chip(80, 30, 14, 12, '', {}) + smd(52, 60) + smd(70, 60) + smd(88, 60) + silk(w / 2, 92, 'LV  ⇄  HV', 9, 'middle') },
  // ---------------- industrial (DIN rail and field devices)
  ART.psu24 = { w: 170, h: 180, edges: { r: { ids: ['+V', '0V'], y0: 120, p: 30, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#596067') + R(18, 30, 134, 70, '#4c5359', 4) + [...Array(9)].map((_, i) => R(24 + i * 14, 36, 6, 58, '#3a4045', 2)).join('') + X(30, 124, 'DC OK', 8, '#f2f4f6', 'start', 700) + C(22, 121, 4, '#40c057') + X(30, 150, '24V ⎓ 2.5A', 11, '#f2f4f6', 'start', 800) + X(30, 166, 'L  N  ⏚', 8, '#d5d9dd', 'start', 600) + pot(110, 112, '#d5d9dd') },
  ART.plc = { w: 290, h: 210, edges: { t: { ids: ['L+', 'M', '1M', 'I0', 'I1', 'I2', 'I3'], x0: 30, p: 38, st: 'term' }, b: { ids: ['Q0', 'Q1', 'Q2', 'Q3'], x0: 88, p: 38, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#3b4046') + R(6, 4, w - 12, 38, '#cfd3d7', 3) + R(6, h - 42, w - 12, 38, '#cfd3d7', 3) + R(26, 60, 120, 56, '#1f2a1f', 4) + R(30, 64, 112, 48, '#a7c59a', 2) + X(86, 84, 'RUN', 12, '#1f2a1f', 'middle', 800) + X(86, 102, 'I0 I1 Q0 ...', 8, '#1f2a1f', 'middle', 600)
      + [0, 1, 2, 3].map((i) => R(170 + i * 24, 64, 18, 14, '#2c3035', 3) + C(179 + i * 24, 71, 3, i < 2 ? '#40c057' : '#5c636b')).join('') + X(216, 98, 'PLC  24V DC', 11, '#eef1f4', 'middle', 800) + X(216, 112, '4 DI · 4 DO', 8, '#aab1b8', 'middle', 600)
      + R(26, 128, 100, 24, '#24282c', 3) + X(76, 144, 'ETH  Modbus', 8, '#cfd3d6', 'middle', 600) },
  ART.indpnp = { w: 230, h: 76, edges: { l: { ids: ['BN', 'BU', 'BK'], y0: 18, p: 20, st: 'lead', col: { BN: LEAD.brown, BU: LEAD.blue, BK: LEAD.black } } },
    body: () => wireTo(110, 38, 58, 38, '#3a3c42', 9) + wireTo(62, 34, 0, 18, LEAD.brown, 3) + wireTo(62, 38, 0, 38, LEAD.blue, 3) + wireTo(62, 42, 0, 58, LEAD.black, 3)
      + R(106, 22, 104, 32, '#b9c0c7', 4) + [...Array(18)].map((_, i) => R(112 + i * 5, 22, 2, 32, '#9aa3ab')).join('') + R(150, 16, 12, 44, '#8f969d', 2) + R(166, 16, 12, 44, '#8f969d', 2) + R(208, 24, 18, 28, '#2f6fd6', 4) + C(116, 38, 3.5, '#ffb020') + X(160, 72, 'M12  PNP  NO', 8, '#e8f0ea', 'middle', 700, 'class="ar-mat"') },
  ART.indnpn = { w: ART.indpnp.w, h: ART.indpnp.h, edges: ART.indpnp.edges, body: (w, h) => ART.indpnp.body(w, h).replace('M12  PNP  NO', 'M12  NPN  NO').replace(/#2f6fd6/g, '#3a3c42') },
  ART.photo = { w: 210, h: 100, edges: { l: { ids: ['BN', 'BU', 'BK'], y0: 30, p: 20, st: 'lead', col: { BN: LEAD.brown, BU: LEAD.blue, BK: LEAD.black } } },
    body: () => wireTo(100, 50, 56, 50, '#3a3c42', 9) + wireTo(60, 46, 0, 30, LEAD.brown, 3) + wireTo(60, 50, 0, 50, LEAD.blue, 3) + wireTo(60, 54, 0, 70, LEAD.black, 3)
      + R(98, 14, 90, 72, '#f2c01a', 8) + R(178, 24, 20, 52, '#1d1e22', 4) + C(188, 38, 6, '#e5484d', 'opacity="0.8"') + C(188, 62, 6, '#3a3c42') + C(116, 30, 3, '#ff8c00') + C(128, 30, 3, '#40c057') + X(140, 66, 'PNP', 10, '#1d1e22', 'middle', 800) },
  ART.limit = { w: 180, h: 110, edges: { l: { ids: ['13'], y0: 80, st: 'term' }, r: { ids: ['14'], y0: 80, st: 'term' } },
    body: () => R(30, 40, 120, 66, '#c3c9cf', 6) + R(34, 44, 112, 58, '#d5d9dd', 4) + R(70, 22, 40, 22, '#8f969d', 3) + S('M90 30 L132 6', '#6b737b', 5) + C(136, 6, 8, '#2a2b30') + C(90, 30, 5, '#555') + X(90, 76, '13 – 14 NO', 9, '#2a2b30', 'middle', 700) },
  ART.pbstart = { w: 150, h: 110, edges: { l: { ids: ['13'], y0: 78, st: 'term' }, r: { ids: ['14'], y0: 78, st: 'term' } },
    body: () => R(25, 56, 100, 46, '#2a2b30', 5) + R(29, 60, 92, 38, '#3a3c42', 3) + C(75, 36, 32, '#b9c0c7') + C(75, 36, 26, '#2e9e4f') + C(68, 29, 8, '#fff', 'opacity="0.3"') + X(75, 41, 'I', 16, '#e8f8ee', 'middle', 800) + X(75, 92, 'NO 13-14', 8, '#cfd3d6', 'middle', 700) },
  ART.pbstop = { w: 150, h: 110, edges: { l: { ids: ['11'], y0: 78, st: 'term' }, r: { ids: ['12'], y0: 78, st: 'term' } },
    body: () => R(25, 56, 100, 46, '#2a2b30', 5) + R(29, 60, 92, 38, '#3a3c42', 3) + C(75, 36, 32, '#b9c0c7') + C(75, 36, 26, '#d7262b') + C(68, 29, 8, '#fff', 'opacity="0.3"') + X(75, 41, 'O', 16, '#ffe8e8', 'middle', 800) + X(75, 92, 'NC 11-12', 8, '#cfd3d6', 'middle', 700) },
  ART.estop = { w: 160, h: 130, edges: { l: { ids: ['11'], y0: 104, st: 'term' }, r: { ids: ['12'], y0: 104, st: 'term' } },
    body: () => R(30, 84, 100, 44, '#2a2b30', 5) + C(80, 50, 46, '#f2c01a') + C(80, 50, 46, 'none', 'stroke="#c99a00" stroke-width="2"') + C(80, 50, 32, '#a51d22') + C(80, 50, 28, '#d7262b') + C(70, 40, 10, '#fff', 'opacity="0.28"') + X(80, 116, 'NC 11-12', 8, '#cfd3d6', 'middle', 700) },
  ART.lamp = { w: 130, h: 100, edges: { l: { ids: ['X1'], y0: 74, st: 'term' }, r: { ids: ['X2'], y0: 74, st: 'term' } },
    body: () => R(22, 54, 86, 42, '#2a2b30', 5) + C(65, 34, 30, '#b9c0c7') + C(65, 34, 24, '#2e9e4f', 'opacity="0.9"') + C(65, 34, 16, '#7be495', 'opacity="0.55"') + C(58, 27, 6, '#fff', 'opacity="0.4"') + X(65, 88, '24V', 8, '#cfd3d6', 'middle', 700) },
  ART.irelay = { w: 140, h: 190, edges: { l: { ids: ['A1', 'A2'], y0: 40, p: 30, st: 'term' }, r: { ids: ['11', '14'], y0: 40, p: 30, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#5c636a') + R(28, 92, 84, 80, '#c9d6e4', 6, 'opacity="0.85"') + R(36, 100, 68, 54, '#2a2b30', 3) + X(70, 124, '24VDC', 9, '#cfd3d6', 'middle', 700) + X(70, 138, '6A', 8, '#cfd3d6', 'middle') + C(70, 164, 4, '#ffb020') },
  ART.contactor = { w: 190, h: 230, edges: { l: { ids: ['A1', 'A2'], y0: 40, p: 30, st: 'term' }, l2: { side: 'l', ids: ['13', '14'], y0: 150, p: 30, st: 'term' }, b: { ids: ['2T1', '4T2', '6T3'], x0: 50, p: 45, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#5c636a') + [50, 95, 140].map((x) => screw(x, 18, 6)).join('') + X(95, 40, '1L1  3L2  5L3', 8, '#d5d9dd', 'middle', 700) + R(44, 70, 102, 70, '#4b5258', 6) + R(80, 86, 30, 30, '#2a2b30', 3) + X(95, 160, 'KM1', 14, '#f2f4f6', 'middle', 800) + X(95, 176, '9A AC-3', 8, '#c3c8cd', 'middle', 600) },
  ART.motor3 = { w: 260, h: 170, edges: { t: { ids: ['U', 'V', 'W'], x0: 84, p: 34, st: 'term' } },
    body: () => R(36, 46, 170, 100, '#4b6b88', 12) + [...Array(11)].map((_, i) => R(46 + i * 14, 46, 6, 100, '#3c5a74', 2)).join('') + R(200, 56, 34, 80, '#3c5a74', 6) + R(234, 88, 26, 16, '#c3c9cf', 3) + R(14, 60, 26, 72, '#2f475c', 6)
      + R(66, 6, 114, 46, '#5b7b98', 6) + R(72, 12, 102, 34, '#2a2b30', 3) + X(122, 162, '3~ 400V 0.75 kW', 9, '#e8f0ea', 'middle', 700, 'class="ar-mat"') },
  ART.air = { w: 150, h: 170, edges: { r: { ids: ['OUT'], y0: 60, st: 'fit' } },
    body: () => R(10, 46, 30, 28, '#9aa3ab', 4) + R(40, 34, 80, 52, '#c3c9cf', 6) + C(80, 26, 22, '#e6e8ea') + C(80, 26, 18, '#fff') + S('M80 26 L92 18', '#e5484d', 2.5) + C(80, 26, 3, '#2a2b30') + X(80, 42, 'bar', 6, '#6b737b', 'middle')
      + R(56, 86, 48, 66, '#cfe3f3', 10, 'opacity="0.9"') + R(56, 120, 48, 32, '#9ec5e6', 8, 'opacity="0.8"') + R(120, 50, 24, 20, '#9aa3ab', 3) + X(80, 166, '6 bar', 9, '#e8f0ea', 'middle', 700, 'class="ar-mat"') },
  ART.valve = { w: 230, h: 150, edges: { l: { ids: ['COIL+', 'COIL-'], y0: 40, p: 28, st: 'term' }, b: { ids: ['P'], x0: 150, st: 'fit' }, t: { ids: ['A', 'B'], x0: 130, p: 44, st: 'fit' }, r: { ids: ['R/S'], y0: 60, st: 'fit' } },
    body: () => R(100, 40, 120, 90, '#9aa3ab', 6) + R(104, 44, 112, 82, '#b9c0c7', 4) + X(160, 92, '5/2', 16, '#2a2b30', 'middle', 800) + X(160, 110, '24V DC', 8, '#4b5157', 'middle', 700)
      + R(30, 30, 72, 76, '#1d1e22', 6) + R(36, 36, 60, 64, '#2a2b30', 4) + C(66, 68, 6, '#ffb020') + X(66, 54, 'SOL', 9, '#cfd3d6', 'middle', 700) },
  // ---------------- real PLCs and the devices around them (drawn after the real housings, colours and markings simplified)
  ART.logo = { w: 300, h: 230, edges: { t: { ids: ['L+', 'M', 'I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7', 'I8'], x0: 28, p: 27, st: 'term' }, b: { ids: ['Q1', 'Q2', 'Q3', 'Q4'], x0: 60, p: 60, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#dfe2e5') + strip(w, h, '#c3c8cd') + R(30, 62, 150, 70, '#3a3f44', 5) + R(36, 68, 138, 58, '#9fc0d6', 3) + X(105, 92, 'I: 1 0 0 0 0 0 0 0', 9, '#1d2a33', 'middle', 700) + X(105, 110, 'Q: 1 0 0 0', 9, '#1d2a33', 'middle', 700)
      + [[200, 74], [236, 74], [200, 108], [236, 108]].map(([x, y]) => R(x, y, 28, 22, '#5c636b', 4)).join('') + X(150, 158, 'SIEMENS', 13, '#009999', 'middle', 900) + X(150, 172, 'LOGO! 8  24CE', 9, '#3a3f44', 'middle', 700) },
  ART.s71200 = { w: 400, h: 240, edges: { t: { ids: ['L+', 'M', '1M', 'I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5', 'I0.6', 'I0.7'], x0: 28, p: 34, st: 'term' }, b: { ids: ['3L+', '3M', 'Q0.0', 'Q0.1', 'Q0.2', 'Q0.3', 'Q0.4', 'Q0.5'], x0: 28, p: 34, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#3b4046') + strip(w, h, '#5a6067') + R(22, 58, 96, 62, '#2c3035', 4) + [['RUN/STOP', '#40c057'], ['ERROR', '#5c636b'], ['MAINT', '#5c636b']].map(([t, c], i) => C(34, 72 + i * 18, 4, c) + X(44, 75 + i * 18, t, 8, '#cfd3d6', 'start', 700)).join('')
      + ioLeds(140, 62, 8, 22, 1) + ioLeds(140, 82, 6, 22, 1, '#40c057') + X(320, 100, 'DI a / DQ a', 8, '#aab1b8', 'middle', 600) + X(200, 140, 'SIEMENS', 15, '#e8ecef', 'middle', 900) + X(200, 158, 'SIMATIC S7-1200  CPU 1212C', 10, '#cfd3d6', 'middle', 700) + X(200, 172, 'DC/DC/DC', 9, '#aab1b8', 'middle', 700)
      + R(300, 120, 46, 30, '#24282c', 3) + R(306, 126, 34, 20, '#3a8f3a', 2) + X(323, 162, 'X1 P1 PROFINET', 7, '#aab1b8', 'middle', 600) },
  ART.m221 = { w: 390, h: 240, edges: { t: { ids: ['24V', '0V', 'COM0', 'I0', 'I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7', 'I8'], x0: 26, p: 31, st: 'term' }, b: { ids: ['V0+', 'V0-', 'Q0', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6'], x0: 26, p: 31, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#eceef0') + strip(w, h, '#c3c8cd') + R(20, 60, 120, 64, '#d5d9dd', 4) + [['PWR', '#40c057'], ['RUN', '#40c057'], ['ERR', '#5c636b'], ['SD', '#5c636b']].map(([t, c], i) => C(34 + (i % 2) * 56, 76 + Math.floor(i / 2) * 22, 4, c) + X(44 + (i % 2) * 56, 79 + Math.floor(i / 2) * 22, t, 8, '#3a3f44', 'start', 700)).join('')
      + ioLeds(160, 62, 9, 20, 1) + ioLeds(160, 82, 7, 20, 1) + X(200, 146, 'Schneider', 15, '#3dcd58', 'middle', 900) + X(200, 162, 'Modicon M221', 11, '#3a3f44', 'middle', 800) + X(200, 176, 'TM221CE16T', 9, '#6b737b', 'middle', 700)
      + R(310, 120, 46, 30, '#9aa3ab', 3) + R(316, 126, 34, 20, '#3a3f44', 2) + X(333, 162, 'ETH  SL1', 7, '#6b737b', 'middle', 600) },
  ART.micro850 = { w: 580, h: 240, edges: { t: { ids: ['+24V', '0V', 'COM0', 'COM1', 'I-00', 'I-01', 'I-02', 'I-03', 'I-04', 'I-05', 'I-06', 'I-07', 'I-08', 'I-09', 'I-10', 'I-11', 'I-12', 'I-13'], x0: 30, p: 30, st: 'term' }, b: { ids: ['+CM0', '-CM0', 'O-00', 'O-01', 'O-02', 'O-03', 'O-04', 'O-05', 'O-06', 'O-07', 'O-08', 'O-09'], x0: 30, p: 30, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#34383d') + strip(w, h, '#5a6067') + [0, 1].map((i) => R(30 + i * 120, 60, 108, 70, '#25282c', 4) + X(84 + i * 120, 100, 'plug-in', 9, '#6b737b', 'middle', 600)).join('') + ioLeds(290, 62, 14, 18, 1) + ioLeds(290, 82, 10, 18, 1, '#ffb020')
      + X(400, 132, 'Allen-Bradley', 16, '#e5484d', 'middle', 900) + X(400, 150, 'Micro850', 12, '#e8ecef', 'middle', 800) + X(400, 165, '2080-LC50-24QBB', 9, '#aab1b8', 'middle', 700) + R(500, 108, 46, 30, '#24282c', 3) + R(506, 114, 34, 20, '#c3c8cd', 2) + X(523, 150, 'EtherNet/IP', 7, '#aab1b8', 'middle', 600) },
  ART.vfd = { w: 220, h: 300, edges: { l: { ids: ['DI1', 'COM'], y0: 150, p: 32, st: 'term' }, b: { ids: ['U', 'V', 'W'], x0: 60, p: 50, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#2a2d31') + R(20, 18, w - 40, 30, '#3a3e43', 4) + X(w / 2, 38, 'L1   L2   L3', 9, '#aab1b8', 'middle', 700) + R(50, 62, 120, 60, '#16181a', 5) + R(58, 70, 104, 30, '#2f6fd6', 2) + X(110, 90, '50.0 Hz', 13, '#e8f0ff', 'middle', 800) + C(110, 110, 7, '#5c636b')
      + X(110, 146, 'VARIABLE', 10, '#e8ecef', 'middle', 800) + X(110, 160, 'SPEED DRIVE', 10, '#e8ecef', 'middle', 800) + X(110, 176, '0.75 kW  400V 3~', 8, '#aab1b8', 'middle', 600) + X(110, 236, '⚡ 15 min', 9, '#f2c01a', 'middle', 800) + [...Array(6)].map((_, i) => R(150, 196 + i * 6, 50, 3, '#1d1f22', 1)).join('') },
  ART.hmi = { w: 270, h: 200, edges: { l: { ids: ['L+', 'M'], y0: 80, p: 34, st: 'term' } },
    body: (w, h) => R(3, 4, w, h, '#000', 10, 'opacity="0.25"') + R(0, 0, w, h, '#1d1f23', 10) + R(36, 16, 218, 150, '#0e1013', 4) + R(42, 22, 206, 138, '#e8eef4', 2) + R(42, 22, 206, 18, '#1f6fd6') + X(52, 35, 'Line 1 — AUTO', 9, '#fff', 'start', 700)
      + R(52, 50, 80, 30, '#2e9e4f', 4) + X(92, 70, 'START', 10, '#fff', 'middle', 800) + R(52, 88, 80, 30, '#d7262b', 4) + X(92, 108, 'STOP', 10, '#fff', 'middle', 800) + X(190, 66, '1 482', 18, '#1d1f23', 'middle', 900) + X(190, 82, 'pcs', 8, '#5c636b', 'middle', 600) + R(150, 96, 84, 12, '#d5dbe1', 3) + R(150, 96, 60, 12, '#3b82f6', 3) + X(150, 186, 'HMI 7"', 9, '#aab1b8', 'middle', 700) },
  ART.ethsw = { w: 160, h: 190, edges: { l: { ids: ['L+', 'M'], y0: 40, p: 30, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#4a5159') + [...Array(5)].map((_, i) => R(60, 60 + i * 22, 30, 18, '#1d1f22', 2) + R(64, 64 + i * 22, 22, 10, '#c3c8cd', 1) + C(100, 69 + i * 22, 3, i < 3 ? '#40c057' : '#5c636b')).join('') + X(80, 182, 'ETH SWITCH', 9, '#e8ecef', 'middle', 800) },
  ART.iolink = { w: 160, h: 280, edges: { l: { ids: ['L+', 'M'], y0: 40, p: 30, st: 'term' } },
    body: (w, h) => R(3, 4, w, h, '#000', 8, 'opacity="0.25"') + R(0, 0, w, h, '#2b2f33', 8) + [...Array(8)].map((_, i) => { const x = 70 + (i % 2) * 52, y = 100 + Math.floor(i / 2) * 42; return C(x, y, 15, '#b9c0c7') + C(x, y, 11, '#1d1f22') + C(x, y, 3, '#d9b44a') + C(x + 18, y - 14, 3, i < 3 ? '#40c057' : '#5c636b'); }).join('') + X(96, 30, 'IO-Link', 12, '#f2c01a', 'middle', 900) + X(96, 46, 'MASTER  8×M12', 8, '#aab1b8', 'middle', 700) + X(96, 270, 'PROFINET', 8, '#aab1b8', 'middle', 700) },
  ART.safety = { w: 140, h: 200, edges: { l: { ids: ['A1', 'A2'], y0: 40, p: 30, st: 'term' }, r: { ids: ['13', '14'], y0: 40, p: 30, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#f2c01a') + R(26, 96, 88, 82, '#e0b000', 6) + [['POWER', '#40c057'], ['CH.1', '#40c057'], ['CH.2', '#40c057']].map(([t, c], i) => C(40, 112 + i * 18, 4, c) + X(50, 115 + i * 18, t, 8, '#1d1e22', 'start', 700)).join('') + X(70, 192, 'SAFETY RELAY', 8, '#1d1e22', 'middle', 900) },
  ART.cp2e = { w: 400, h: 240, edges: { t: { ids: ['+24V', '0V', 'COM', '0.00', '0.01', '0.02', '0.03', '0.04', '0.05', '0.06', '0.07'], x0: 30, p: 34, st: 'term' }, b: { ids: ['+V', '-V', '100.00', '100.01', '100.02', '100.03', '100.04', '100.05'], x0: 34, p: 40, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#3c4146') + strip(w, h, '#5a6067') + R(24, 60, 110, 62, '#2c3035', 4) + [['POWER', '#40c057'], ['RUN', '#40c057'], ['ERR/ALM', '#5c636b']].map(([t, c], i) => C(36, 74 + i * 18, 4, c) + X(46, 77 + i * 18, t, 8, '#cfd3d6', 'start', 700)).join('')
      + ioLeds(160, 62, 8, 22, 1) + ioLeds(160, 82, 6, 22, 1, '#ffb020') + X(200, 140, 'OMRON', 17, '#1f6fd6', 'middle', 900) + X(200, 158, 'SYSMAC CP2E', 10, '#e8ecef', 'middle', 800) + X(200, 172, 'N14DT1-D', 9, '#aab1b8', 'middle', 700)
      + R(310, 118, 46, 30, '#24282c', 3) + R(316, 124, 34, 20, '#c3c8cd', 2) + X(333, 160, 'Ethernet', 7, '#aab1b8', 'middle', 600) },
  ART.float = { w: 180, h: 90, edges: { l: { ids: ['1', '2'], y0: 30, p: 30, st: 'term' } },
    body: () => R(14, 18, 34, 54, '#4b5258', 4) + wireTo(48, 45, 104, 45, '#2a2b30', 6) + P('M104 45 C104 22 128 14 150 22 C176 32 176 58 150 68 C128 76 104 68 104 45 Z', '#f2f4f6') + P('M104 45 C104 22 128 14 150 22 C176 32 176 58 150 68 C128 76 104 68 104 45 Z', 'none', 'stroke="#8f969d" stroke-width="2"') + X(140, 50, '≈', 16, '#2f6fd6', 'middle', 900) + X(31, 86, 'FLOAT', 7, '#e8f0ea', 'middle', 700, 'class="ar-mat"') },
  ART.pswitch = { w: 150, h: 130, edges: { l: { ids: ['1'], y0: 100, st: 'term' }, r: { ids: ['2'], y0: 100, st: 'term' } },
    body: () => R(25, 70, 100, 56, '#c3c9cf', 6) + R(29, 74, 92, 48, '#d5d9dd', 4) + C(75, 38, 32, '#e6e8ea') + C(75, 38, 27, '#fff') + S('M75 38 L92 26', '#e5484d', 3) + C(75, 38, 3, '#2a2b30') + X(75, 58, 'bar', 7, '#6b737b', 'middle', 600) + X(75, 96, '6 ↔ 8 bar', 9, '#2a2b30', 'middle', 800) },
  ART.olr = { w: 140, h: 120, edges: { l: { ids: ['95'], y0: 86, st: 'term' }, r: { ids: ['96'], y0: 86, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#5c636a') + R(26, 18, 88, 44, '#4b5258', 4) + C(50, 40, 12, '#2f6fd6') + S('M50 40 L58 32', '#fff', 2) + R(78, 30, 26, 18, '#d7262b', 3) + X(91, 43, 'RESET', 5, '#fff', 'middle', 800) + X(70, 112, 'F1  95-96 NC', 8, '#e8ecef', 'middle', 800) },
  ART.vmr = { w: 130, h: 150, edges: { l: { ids: ['11'], y0: 110, st: 'term' }, r: { ids: ['14'], y0: 110, st: 'term' } },
    body: (w, h) => dinBody(w, h, '#e6e8ea') + R(20, 14, 90, 30, '#c3c8cd', 3) + X(65, 33, 'L1 L2 L3', 8, '#3a3f44', 'middle', 700) + C(40, 62, 4, '#40c057') + X(50, 65, 'U OK', 8, '#3a3f44', 'start', 700) + C(40, 80, 4, '#ffb020') + X(50, 83, 'R', 8, '#3a3f44', 'start', 700) + X(65, 140, 'U 3~ 11-14', 8, '#3a3f44', 'middle', 800) },
  ART.lampr = { w: ART.lamp ? 130 : 130, h: 100, edges: { l: { ids: ['X1'], y0: 74, st: 'term' }, r: { ids: ['X2'], y0: 74, st: 'term' } }, body: (w, h) => ART.lamp.body(w, h).replace(/#2e9e4f/g, '#d7262b').replace(/#7be495/g, '#ff9a9a') },
  ART.cyl = { w: 320, h: 96, edges: { t: { ids: ['1', '2'], x0: 40, p: 170, st: 'fit' } },
    body: () => R(20, 30, 196, 48, '#c3c9cf', 6) + R(20, 30, 196, 10, '#e6eaee', 4) + R(20, 30, 16, 48, '#8f969d', 3) + R(200, 30, 16, 48, '#8f969d', 3) + R(216, 48, 92, 12, '#dfe3e7', 3) + R(300, 42, 18, 24, '#8f969d', 3) + X(118, 62, 'Ø25 × 100', 10, '#4b5157', 'middle', 700) }
  ;

  // ------------------------------------------------------------------ geometry: where every pin is
  const cache = {};
  function geom(Pt) {
    if (cache[Pt.id]) return cache[Pt.id];
    const A = ART[Pt.id] || { w: 180, h: 60 + Pt.pins.length * 20, edges: {}, body: (w, h) => pcb(w, h, '#3a3d44') };
    const pins = {};
    Object.entries(A.edges).forEach(([key, e]) => {
      const side = e.side || key, p = e.p || (side === 't' || side === 'b' ? 34 : 20);
      e.ids.forEach((id, i) => {
        const along = (side === 't' || side === 'b' ? e.x0 : e.y0) + i * p;
        const inset = ['hdr', 'hdr3', 'pad', 'pad3', 'scr', 'term'].includes(e.st) ? 10 : 0;
        const x = side === 'l' ? inset : side === 'r' ? A.w - inset : along, y = side === 't' ? inset : side === 'b' ? A.h - inset : along;
        pins[id] = { x, y, d: side, st: e.st, col: e.col && typeof e.col === 'object' ? e.col[id] : e.col, big: e.big };
      });
    });
    // pins the drawing does not place: along their side, under the others
    const rest = Pt.pins.filter((q) => !pins[q.id]);
    rest.forEach((q, i) => { pins[q.id] = { x: q.side === 'l' ? 10 : A.w - 10, y: A.h + 14 + i * 20, d: q.side, st: 'hdr' }; });
    return (cache[Pt.id] = { w: A.w, h: A.h + (rest.length ? rest.length * 20 + 10 : 0), pins, A });
  }
  // ------------------------------------------------------------------ the pins drawn on the part, and their printed names
  function pinArt(g, id, lab) {
    const { x, y, d, st, col, big } = g.pins[id];
    let s = '';
    const lx = d === 'l' ? x + 13 : d === 'r' ? x - 13 : x, ly = d === 't' ? y + 22 : d === 'b' ? y - 15 : y + 3.5, la = d === 'l' ? 'start' : d === 'r' ? 'end' : 'middle';
    if (st === 'hdr' || st === 'hdr3') {
      s += R(x - 6, y - 6, 12, 12, '#111214', 1.5) + R(x - 2.6, y - 2.6, 5.2, 5.2, '#d9b44a', 0.8);
      if (st === 'hdr3') s += R(x - 26, y - 6, 12, 12, '#111214', 1.5) + R(x - 22.6, y - 2.6, 5.2, 5.2, '#d9b44a') + R(x - 16, y - 6, 12, 12, '#111214', 1.5) + R(x - 12.6, y - 2.6, 5.2, 5.2, '#d9b44a');
      s += silk(st === 'hdr3' ? lx - 22 : lx, ly, lab, 8.5, la);
    } else if (st === 'pad' || st === 'pad3') {
      s += C(x, y, big ? 8 : 6, '#d9b44a') + C(x, y, big ? 4 : 2.6, '#b08a2a');
      s += silk(lx + (d === 'l' ? 2 : -2), ly, lab, 8.5, la);
    } else if (st === 'scr') {
      s += screwT(x - 9, y - 11, 18, 22, col) + screw(x, y, 5.2) + silk(lx + (d === 'l' ? 4 : -4), ly, lab, 8.5, la);
    } else if (st === 'term') {
      s += R(x - 10, y - 10, 20, 20, '#cfd3d7', 3) + screw(x, y, 6.2);
      s += X(d === 'l' ? x + 15 : d === 'r' ? x - 15 : x, d === 't' ? y + 24 : d === 'b' ? y - 15 : y + 3.5, lab, 9, '#2a2b30', la, 800);
    } else if (st === 'lead' || st === 'lead3') {
      s += R(x - (d === 'r' ? 10 : 0), y - 4, 10, 8, '#1d1e22', 1.5) + R(x + (d === 'r' ? 0 : -3), y - 1.4, 3, 2.8, '#c9a64b');
      s += X(d === 'l' ? x + 4 : x - 4, y - 8, lab, 8.5, '#e8f0ea', d === 'l' ? 'start' : 'end', 700, 'class="ar-mat"');
    } else if (st === 'leg') {
      s += C(x, y, 3, '#c9a64b');
      s += X(d === 'b' ? x : d === 'l' ? x + 4 : x - 4, d === 'b' ? y + 16 : y - 9, lab, 8.5, '#e8f0ea', d === 'b' ? 'middle' : d === 'l' ? 'start' : 'end', 700, 'class="ar-mat"');
    } else if (st === 'xt60') {
      s += R(x - 12, y - 6, 12, 12, '#f2c01a', 2) + C(x - 5, y, 3, '#c9a64b');
      s += X(x - 16, y + 4, lab, 10, '#1d1e22', 'end', 800);
    } else if (st === 'fit') {
      s += C(x, y, 8, '#0ea5e9') + C(x, y, 5, '#e6f4fb') + C(x, y, 2.5, '#5b6472');
      s += X(d === 'l' ? x + 13 : d === 'r' ? x - 13 : x + 12, d === 't' ? y + 22 : d === 'b' ? y - 13 : y + 3.5, lab, 9, '#1d1e22', d === 'r' ? 'end' : 'start', 800);
    } else s += C(x, y, 4, '#d9b44a');
    return s;
  }
  function svg(Pt, label) {
    const g = geom(Pt);
    let s = g.A.body(g.A.w, g.A.h);
    // the strip of plastic behind a row of header pins
    const strips = {};
    Object.entries(g.pins).forEach(([id, p]) => { if (p.st === 'hdr' && (p.d === 'l' || p.d === 'r')) { const k = p.d + p.x; (strips[k] = strips[k] || []).push(p); } });
    Object.values(strips).forEach((ps) => { const ys = ps.map((p) => p.y); s += R(ps[0].x - 6.5, Math.min(...ys) - 9, 13, Math.max(...ys) - Math.min(...ys) + 18, '#0c0c0e', 2); });
    const hs = {}; Object.entries(g.pins).forEach(([id, p]) => { if (p.st === 'hdr' && (p.d === 't' || p.d === 'b')) { (hs[p.d] = hs[p.d] || []).push(p); } });
    Object.values(hs).forEach((ps) => { const xs = ps.map((p) => p.x); s += R(Math.min(...xs) - 9, ps[0].y - 6.5, Math.max(...xs) - Math.min(...xs) + 18, 13, '#0c0c0e', 2); });
    Object.keys(g.pins).forEach((id) => { s += pinArt(g, id, label(id)); });
    return s;
  }
  // only what is written on the table around the part: the pin names and the texts printed on the mat (for the 3D bench,
  // where the part itself is a real object and its drawing goes on its top)
  function svgLabels(Pt, label) {
    const g = geom(Pt), texts = (m) => (m.match(/<text[\s\S]*?<\/text>/g) || []);
    let s = texts(g.A.body(g.A.w, g.A.h)).filter((t) => t.includes('ar-mat')).join('');
    Object.keys(g.pins).forEach((id) => { s += texts(pinArt(g, id, label(id))).join(''); });
    return s;
  }
  G.RA_ART = { geom, svg, svgLabels };
})(typeof window !== 'undefined' ? window : globalThis);
