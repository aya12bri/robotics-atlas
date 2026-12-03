// automation-art.js — the drawings of the automation projects (automation.html): each process drawn as on a supervision
// screen (SCADA): the real installation in cut-away, its equipment, its fluids and its motion, all driven by the simulation.
// Also the PLC itself (its body and its I/O LEDs) and the small pictures of the project cards.
//   RA_AUTO_ART.scene(model, sim, L, num) → SVG (viewBox 0 0 640 360), RA_AUTO_ART.plc(P, sim, L) → SVG, RA_AUTO_ART.thumb(model) → SVG
(function (G) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ON = '#22c55e';

  // ------------------------------------------------------------------ shared paint: gradients and patterns
  const DEFS = `<defs>
    <linearGradient id="auSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bcdcf7"/><stop offset="1" stop-color="#eef6fd"/></linearGradient>
    <linearGradient id="auNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1b33"/><stop offset="1" stop-color="#2a3a5c"/></linearGradient>
    <linearGradient id="auGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a88b62"/><stop offset="1" stop-color="#7d6544"/></linearGradient>
    <linearGradient id="auWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#62b5ff"/><stop offset="1" stop-color="#1f5fb8"/></linearGradient>
    <linearGradient id="auSewage" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d7b4c"/><stop offset="1" stop-color="#4c3f22"/></linearGradient>
    <linearGradient id="auSteel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8e99a5"/><stop offset="0.45" stop-color="#f2f5f8"/><stop offset="1" stop-color="#8e99a5"/></linearGradient>
    <linearGradient id="auSteelH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8e99a5"/><stop offset="0.45" stop-color="#f2f5f8"/><stop offset="1" stop-color="#8e99a5"/></linearGradient>
    <linearGradient id="auConc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a9a39a"/><stop offset="0.4" stop-color="#ddd8cf"/><stop offset="1" stop-color="#a29b91"/></linearGradient>
    <linearGradient id="auMotor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a8fc9"/><stop offset="0.5" stop-color="#2f6aa8"/><stop offset="1" stop-color="#1d4776"/></linearGradient>
    <linearGradient id="auYellow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd24a"/><stop offset="1" stop-color="#d9a100"/></linearGradient>
    <linearGradient id="auPanel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eceeee"/><stop offset="1" stop-color="#c9cdcf"/></linearGradient>
    <linearGradient id="auAsph" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#43474d"/><stop offset="1" stop-color="#34373c"/></linearGradient>
    <radialGradient id="auGlow"><stop offset="0" stop-color="#fff" stop-opacity="0.9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <pattern id="auHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#b9b2a7"/><line x1="0" y1="0" x2="0" y2="8" stroke="#9b9488" stroke-width="2"/></pattern>
    <pattern id="auGrass" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#7fae5b"/><path d="M2 9 l2 -4 M7 11 l1 -4 M10 6 l1 -3" stroke="#6b9a4a" stroke-width="1"/></pattern>
  </defs>`;
  // a pipe: dark wall, light bore, and the fluid moving inside when it flows
  const pipe = (d, flow, t, col, w) => { w = w || 10; return `<path d="${d}" fill="none" stroke="#5d6772" stroke-width="${w + 3}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#d9dee4" stroke-width="${w}" stroke-linejoin="round"/>${flow ? `<path d="${d}" fill="none" stroke="${col || '#3d8fe0'}" stroke-width="${w - 4}" stroke-linejoin="round" stroke-dasharray="10 8" stroke-dashoffset="${-(t * 40) % 36}"/>` : ''}`; };
  const line = (d, on, t, w) => `<path d="${d}" fill="none" stroke="${on ? '#f59e0b' : '#7b8590'}" stroke-width="${w || 4}" stroke-linejoin="round"/>${on ? `<path d="${d}" fill="none" stroke="#fff3c4" stroke-width="1.5" stroke-dasharray="6 10" stroke-dashoffset="${-(t * 50) % 32}"/>` : ''}`;
  const tag = (x, y, name, val, ok) => `<g transform="translate(${x} ${y})"><rect width="118" height="34" rx="4" fill="#0f1720" opacity="0.88"/><text x="7" y="13" class="au-tg1">${esc(name)}</text><text x="7" y="28" class="au-tg2" style="fill:${ok === false ? '#fca5a5' : '#7dd3fc'}">${esc(val)}</text></g>`;
  const fan = (cx, cy, r, ang, col) => `<g transform="rotate(${ang} ${cx} ${cy})">${[0, 90, 180, 270].map((a) => `<path d="M${cx} ${cy} Q${cx + r * 0.5} ${cy - r * 0.15} ${cx + r} ${cy} Q${cx + r * 0.5} ${cy + r * 0.35} ${cx} ${cy} Z" fill="${col || '#cbd5e1'}" transform="rotate(${a} ${cx} ${cy})"/>`).join('')}</g><circle cx="${cx}" cy="${cy}" r="${r * 0.18}" fill="#1f2937"/>`;
  const house = (x, y, w, lit, roof) => `<g><rect x="${x}" y="${y}" width="${w}" height="${w * 0.7}" fill="#efe6d6" stroke="#8a7b64"/><path d="M${x - 5} ${y} L${x + w / 2} ${y - w * 0.45} L${x + w + 5} ${y} Z" fill="${roof || '#b4533c'}" stroke="#7a3526"/><rect x="${x + w * 0.15}" y="${y + w * 0.18}" width="${w * 0.22}" height="${w * 0.2}" fill="${lit ? '#ffe58a' : '#5b6b7c'}"/><rect x="${x + w * 0.6}" y="${y + w * 0.18}" width="${w * 0.22}" height="${w * 0.2}" fill="${lit ? '#ffe58a' : '#5b6b7c'}"/><rect x="${x + w * 0.4}" y="${y + w * 0.38}" width="${w * 0.2}" height="${w * 0.32}" fill="#7a5a3a"/></g>`;
  // a float switch on its cable: it tilts up when the liquid reaches it (contact closed)
  const float = (x, top, y, on, lab, lx, dark) => `<line x1="${x}" y1="${top}" x2="${x}" y2="${y - 6}" stroke="${dark ? '#cbd5e1' : '#1f2937'}" stroke-width="1.5"/><g transform="rotate(${on ? -55 : 0} ${x} ${y - 6})"><path d="M${x - 5} ${y - 6} L${x + 5} ${y - 6} L${x + 7} ${y + 10} Q${x} ${y + 16} ${x - 7} ${y + 10} Z" fill="${on ? '#f97316' : '#fdba74'}" stroke="#9a3412"/></g><line x1="${lx + 4}" y1="${y}" x2="${x - 8}" y2="${y}" stroke="#64748b" stroke-dasharray="2 3"/><circle cx="${lx}" cy="${y}" r="4.5" fill="${on ? ON : '#475569'}" stroke="#0f172a"/><text x="${lx - 8}" y="${y + 4}" text-anchor="end" class="au-pt b">${lab}</text>`;
  // a car seen from the side (x = centre, y = road level)
  const carSide = (x, y, col) => `<g transform="translate(${x} ${y})"><path d="M-50 -10 L-46 -24 Q-40 -28 -30 -28 L-20 -40 Q-14 -44 -4 -44 L18 -44 Q28 -44 34 -36 L42 -28 Q50 -26 52 -18 L52 -8 Q52 -4 48 -4 L-48 -4 Q-52 -4 -50 -10 Z" fill="${col}" stroke="#1f2937" stroke-width="1.5"/><path d="M-16 -38 L-4 -40 L-2 -28 L-24 -28 Z M2 -40 L16 -40 Q24 -40 30 -30 L2 -28 Z" fill="#bfe3ff" stroke="#1f2937" stroke-width="1"/><circle cx="-30" cy="-4" r="9" fill="#111"/><circle cx="-30" cy="-4" r="4" fill="#9ca3af"/><circle cx="32" cy="-4" r="9" fill="#111"/><circle cx="32" cy="-4" r="4" fill="#9ca3af"/><rect x="46" y="-22" width="6" height="4" fill="#fde68a"/></g>`;
  // a car seen from the top (x, y = centre; rot in degrees, 0 = towards the right)
  const carTop = (x, y, rot, col) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-17" y="-9" width="34" height="18" rx="5" fill="${col}" stroke="#111" stroke-width="1"/><rect x="2" y="-7" width="8" height="14" rx="2" fill="#bfe3ff"/><rect x="-12" y="-7" width="6" height="14" rx="2" fill="#bfe3ff" opacity="0.8"/><rect x="15" y="-8" width="2" height="4" fill="#fde68a"/><rect x="15" y="4" width="2" height="4" fill="#fde68a"/></g>`;
  const CARS = ['#d64545', '#2f6bff', '#f2f2f2', '#1f2937', '#16a34a', '#e0a100', '#8a5cf6', '#6b7280'];
  // an analogue dial (value v between 0 and max), with a green zone [g0, g1]
  function dial(cx, cy, r, v, max, g0, g1, lab, unit, red) {
    const a = (x) => (-220 + clamp(x / max, 0, 1) * 260) * Math.PI / 180, pt = (x, rr) => [cx + rr * Math.cos(a(x)), cy + rr * Math.sin(a(x))];
    const arc = (x0, x1, rr) => { const p = pt(x0, rr), q = pt(x1, rr); return `M${p[0]} ${p[1]} A${rr} ${rr} 0 ${(x1 - x0) / max * 260 > 180 ? 1 : 0} 1 ${q[0]} ${q[1]}`; };
    let s = `<circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="#4b5563"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fbfbf8"/>`;
    if (g1 > g0) s += `<path d="${arc(g0, g1, r - 6)}" stroke="#22c55e" stroke-width="5" fill="none"/>`;
    if (red) s += `<path d="${arc(red, max, r - 6)}" stroke="#ef4444" stroke-width="5" fill="none"/>`;
    for (let k = 0; k <= 10; k++) { const p = pt(max * k / 10, r - 2), q = pt(max * k / 10, r - (k % 5 ? 6 : 10)); s += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#111" stroke-width="${k % 5 ? 1 : 1.6}"/>`; }
    const n = pt(v, r - 9);
    return s + `<line x1="${cx}" y1="${cy}" x2="${n[0]}" y2="${n[1]}" stroke="#dc2626" stroke-width="2.5" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="4" fill="#111"/><text x="${cx}" y="${cy + r * 0.55}" text-anchor="middle" class="au-pt s">${esc(unit)}</text>${lab ? `<text x="${cx}" y="${cy + r + 17}" text-anchor="middle" class="au-pt b">${esc(lab)}</text>` : ''}`;
  }
  // a contactor as it looks in the cabinet: grey block, the window shows I (closed) or O (open)
  const contactor = (x, y, on, lab) => `<g transform="translate(${x} ${y})"><rect width="44" height="58" rx="3" fill="#e5e7eb" stroke="#6b7280"/><rect x="4" y="4" width="36" height="9" fill="#9ca3af"/><rect x="4" y="45" width="36" height="9" fill="#9ca3af"/><rect x="13" y="20" width="18" height="18" rx="2" fill="${on ? '#16a34a' : '#b91c1c'}"/><text x="22" y="34" text-anchor="middle" style="fill:#fff;font:700 12px var(--font)">${on ? 'I' : 'O'}</text><text x="22" y="72" text-anchor="middle" class="au-pt b">${lab}</text></g>`;
  const beacon = (x, y, on, t, col) => `<rect x="${x - 7}" y="${y}" width="14" height="6" fill="#374151"/><path d="M${x - 6} ${y} Q${x - 6} ${y - 16} ${x} ${y - 16} Q${x + 6} ${y - 16} ${x + 6} ${y} Z" fill="${on && (t % 0.8) < 0.4 ? col : '#7f1d1d'}" stroke="#111"/>${on && (t % 0.8) < 0.4 ? `<circle cx="${x}" cy="${y - 8}" r="20" fill="${col}" opacity="0.25"/>` : ''}`;

  // ------------------------------------------------------------------ the scenes
  const S = {};
  S.tank = (s, L, num) => {
    const m = s.m, v = s.v, t = s.t, Y = (l) => 170 - l * 1.16;
    let o = `<rect width="640" height="250" fill="url(#auSky)"/><rect y="250" width="640" height="110" fill="url(#auGround)"/><rect y="246" width="640" height="6" fill="#6f9a45"/>`;
    // the borehole and the aquifer, in cut-away
    o += `<rect x="30" y="252" width="90" height="108" fill="#6e5636" opacity="0.45"/><rect x="30" y="306" width="90" height="54" fill="#3f86d6" opacity="0.4"/><text x="36" y="352" class="au-pt">${L('aquifer', 'nappe')}</text>`;
    o += `<rect x="66" y="236" width="18" height="120" fill="url(#auSteel)" stroke="#4b5563"/><rect x="69" y="318" width="12" height="32" rx="3" fill="url(#auMotor)" stroke="#1e3a5f"/>${v.KM1 ? `<circle cx="75" cy="334" r="11" fill="#60a5fa" opacity="${0.25 + 0.15 * Math.sin(t * 20)}"/>` : ''}<rect x="56" y="228" width="38" height="10" rx="2" fill="#6b7785"/>`;
    o += `<text x="20" y="222" class="au-pt b">P1 · 7,5 kW</text><text x="20" y="208" class="au-pt">${L('borehole pump', 'pompe de forage')}</text>`;
    o += pipe('M75 230 V214 H322 V44 H352 V54', v.KM1, t);
    // the tower: concrete column and the tank in cut-away
    o += `<path d="M336 172 L394 172 L410 248 L320 248 Z" fill="url(#auConc)" stroke="#8a8478"/><rect x="356" y="222" width="18" height="26" fill="#6b5b4b"/>`;
    o += `<path d="M285 62 Q285 40 306 38 L424 38 Q445 40 445 62 L445 162 Q445 180 365 188 Q285 180 285 162 Z" fill="url(#auConc)" stroke="#8a8478" stroke-width="2"/>`;
    o += `<rect x="300" y="50" width="130" height="122" rx="5" fill="#e8eef4" stroke="#6b7280"/><clipPath id="auTk"><rect x="300" y="50" width="130" height="122" rx="5"/></clipPath>`;
    const wy = Y(m.level);
    o += `<g clip-path="url(#auTk)"><path d="M300 ${wy} ${Array.from({ length: 14 }, (_, k) => `Q${305 + k * 10} ${wy + (k % 2 ? 2.5 : -2.5) * Math.sin(t * 3 + k)} ${310 + k * 10} ${wy}`).join(' ')} V175 H300 Z" fill="url(#auWater)" opacity="0.92"/></g>`;
    for (let k = 0; k <= 10; k++) o += `<line x1="424" y1="${Y(k * 10)}" x2="${k % 5 ? 428 : 431}" y2="${Y(k * 10)}" stroke="#334155"/>`;
    o += float(318, 52, Y(20), v.NB, 'NB 20 %', 280) + float(340, 52, Y(80), v.NH, 'NH 80 %', 280) + float(362, 52, Y(92), v.NTH, 'NTH 92 %', 280);
    o += pipe('M410 238 H470 V262 H600', m.cons > 0 && m.level > 1, t);
    [[488, 222], [530, 210], [574, 224]].forEach(([x, y], k) => { o += house(x, y, 34 + (k % 2) * 6, m.level > 1); });
    o += `<text x="470" y="300" class="au-pt">${L('village', 'village')} · ${Math.round(m.cons * 100)} % ${L('draw', 'de soutirage')}</text>`;
    o += tag(470, 60, 'LT-101 ' + L('level', 'niveau'), num(m.level, 0) + ' %', m.level < 95) + tag(470, 100, 'P1', v.KM1 ? L('RUNNING', 'MARCHE') : v.F1 ? L('STOPPED', 'ARRÊT') : L('FAULT', 'DÉFAUT'), v.F1 !== 0);
    return o;
  };
  S.ats = (s, L, num) => {
    const v = s.v, m = s.m, t = s.t, gOk = m.gs >= 0.97, busG = v.KM1 && m.mains, busB = v.KM2 && gOk;
    let o = `<rect width="640" height="300" fill="url(#auSky)"/><rect y="300" width="640" height="60" fill="url(#auGrass)"/>`;
    // the grid: a pylon and its line
    o += `<path d="M70 300 L88 60 L106 300 M78 180 L98 180 M74 240 L102 240 M82 120 L94 120 M88 60 L60 92 L116 92 Z M66 92 L62 104 M110 92 L114 104" stroke="#4b5563" stroke-width="2.5" fill="none"/><path d="M80 300 L96 120 M96 300 L80 120" stroke="#6b7280" stroke-width="1"/>`;
    o += line('M114 104 Q190 120 262 104', m.mains, t, 3) + `<text x="40" y="44" class="au-pt b">${L('Grid 400 V', 'Réseau 400 V')}</text><circle cx="150" cy="40" r="7" fill="${m.mains ? ON : '#ef4444'}" stroke="#111"/>`;
    // the generator set, smoke when it runs
    o += `<rect x="24" y="206" width="190" height="94" rx="6" fill="url(#auYellow)" stroke="#8a6500" stroke-width="2"/>${Array.from({ length: 9 }, (_, k) => `<rect x="${36 + k * 10}" y="220" width="5" height="50" fill="#9a7400" opacity="0.5"/>`).join('')}<rect x="140" y="222" width="60" height="38" rx="3" fill="#1f2937"/>`;
    o += `<rect x="146" y="228" width="48" height="14" fill="#0b3d2e"/><text x="170" y="239" text-anchor="middle" style="fill:#4ade80;font:10px var(--mono)">${Math.round(m.gs * 1500)} tr/min</text><text x="170" y="254" text-anchor="middle" style="fill:#cbd5e1;font:9px var(--mono)">${gOk ? '400 V 50 Hz' : m.gs > 0.02 ? L('starting', 'démarrage') : 'OFF'}</text>`;
    o += `<rect x="58" y="190" width="10" height="18" fill="#374151"/>${m.gs > 0.02 ? [0, 1, 2].map((k) => { const p = ((t * 0.7 + k / 3) % 1); return `<circle cx="${63 + p * 18}" cy="${186 - p * 60}" r="${5 + p * 12}" fill="#6b7280" opacity="${0.5 * (1 - p)}"/>`; }).join('') : ''}`;
    o += `<text x="24" y="320" class="au-pt b">${L('Diesel generator 250 kVA', 'Groupe électrogène diesel 250 kVA')}</text>`;
    o += line('M214 250 H262', gOk, t, 3);
    // the transfer cabinet: KM1, KM2 and their mechanical interlock
    o += `<rect x="262" y="70" width="150" height="230" rx="4" fill="url(#auPanel)" stroke="#6b7280" stroke-width="2"/><text x="337" y="88" text-anchor="middle" class="au-pt b">${L('Transfer switch', 'Inverseur de sources')}</text>`;
    o += line('M262 104 H300 V118', m.mains, t, 3) + line('M262 250 H300 V218', gOk, t, 3);
    o += contactor(278, 118, v.KM1, 'KM1') + contactor(278, 160, v.KM2, 'KM2').replace('translate(278 160)', 'translate(278 196)');
    o += `<rect x="326" y="160" width="6" height="40" fill="#6b7280"/>`;
    o += line('M322 140 H372 V180', busG, t, 3) + line('M322 222 H372 V180', busB, t, 3) + line('M372 180 H452', m.load, t, 4);
    // the hospital
    o += `<rect x="452" y="96" width="168" height="204" fill="#e9edf2" stroke="#64748b" stroke-width="2"/><rect x="452" y="88" width="168" height="10" fill="#94a3b8"/>`;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) o += `<rect x="${464 + c * 31}" y="${108 + r * 30}" width="20" height="18" fill="${m.load ? '#fff1a8' : '#1f2937'}" stroke="#94a3b8"/>`;
    o += `<rect x="520" y="258" width="32" height="42" fill="#94a3b8"/><rect x="526" y="60" width="20" height="20" fill="#fff" stroke="#b91c1c"/><path d="M536 63 V77 M529 70 H543" stroke="#dc2626" stroke-width="5"/>`;
    o += `<text x="536" y="320" text-anchor="middle" class="au-pt b">${L('Hospital wing', 'Service hospitalier')}</text>${m.load ? '' : `<rect x="452" y="96" width="168" height="204" fill="#000" opacity="0.35"/><text x="536" y="200" text-anchor="middle" style="fill:#fecaca;font:700 14px var(--font)">${L('NO POWER', 'PLUS DE COURANT')}</text>`}`;
    return o + tag(170, 132, 'KA1 ' + L('grid', 'réseau'), m.mains ? '400 V OK' : L('ABSENT', 'ABSENT'), !!m.mains);
  };
  S.comp = (s, L, num) => {
    const m = s.m, v = s.v, t = s.t, star = v.KM1 && v.KM2, delta = v.KM1 && v.KM3;
    let o = `<rect width="640" height="360" fill="#e6e9ec"/><rect y="300" width="640" height="60" fill="#c4c8cc"/><path d="M0 300 H640" stroke="#9aa1a8" stroke-width="2"/>`;
    // the compressor package, side panel removed
    o += `<rect x="20" y="130" width="250" height="170" rx="8" fill="#f4f5f6" stroke="#6b7280" stroke-width="2"/><rect x="28" y="140" width="234" height="150" rx="4" fill="#2a3038"/>`;
    o += `<rect x="44" y="200" width="100" height="58" rx="10" fill="url(#auMotor)" stroke="#123"/>${Array.from({ length: 8 }, (_, k) => `<line x1="${54 + k * 11}" y1="204" x2="${54 + k * 11}" y2="254" stroke="#1d4776" stroke-width="2"/>`).join('')}<rect x="80" y="190" width="30" height="12" fill="#1d4776"/>`;
    o += `<circle cx="44" cy="229" r="24" fill="#111827" stroke="#4b5563"/>${fan(44, 229, 20, m.ang, '#9ca3af')}`;
    o += `<rect x="144" y="222" width="16" height="14" fill="#9ca3af"/><rect x="160" y="196" width="88" height="66" rx="12" fill="url(#auSteelH)" stroke="#4b5563"/><path d="M170 210 Q190 229 170 248 M190 210 Q210 229 190 248 M210 210 Q230 229 210 248 M230 210 Q250 229 230 248" stroke="#6b7280" stroke-width="2" fill="none"/>`;
    o += `<text x="36" y="160" style="fill:#e5e7eb;font:600 12px var(--font)">${L('Screw compressor 11 kW', 'Compresseur à vis 11 kW')}</text><text x="36" y="176" style="fill:${star ? '#fbbf24' : delta ? '#4ade80' : '#9ca3af'};font:700 12px var(--mono)">${star ? L('STAR  KM1+KM2', 'ÉTOILE  KM1+KM2') : delta ? L('DELTA  KM1+KM3', 'TRIANGLE  KM1+KM3') : v.KM1 ? L('DEAD TIME', 'TEMPS MORT') : L('STOPPED', 'ARRÊT')}</text>`;
    o += dial(110, 62, 34, m.I, 7, 0, 1, '', '× In', 3.5) + `<text x="156" y="56" class="au-pt b">${L('Motor current', 'Courant moteur')}</text><text x="156" y="72" class="au-pt">${num(m.I, 1)} × In · ${L('peak', 'pic')} ${num(m.Ipk, 1)} × In</text>`;
    o += pipe('M248 214 H300 V118 H330', delta && m.w > 0.9, t, '#94a3b8', 9);
    // the air receiver, its gauge and its safety valve
    o += `<path d="M330 84 Q330 56 370 54 Q410 56 410 84 L410 270 Q410 296 370 298 Q330 296 330 270 Z" fill="url(#auSteel)" stroke="#4b5563" stroke-width="2"/><rect x="342" y="296" width="8" height="8" fill="#4b5563"/><rect x="390" y="296" width="8" height="8" fill="#4b5563"/>`;
    o += `<text x="370" y="200" text-anchor="middle" class="au-pt b" transform="rotate(-90 370 200)">${L('Air receiver 500 L', 'Réservoir d\'air 500 L')}</text><rect x="364" y="34" width="12" height="20" fill="#b45309"/><text x="382" y="44" class="au-pt">${L('safety valve 9.5 bar', 'soupape 9,5 bar')}</text>`;
    o += dial(458, 118, 40, m.P, 10, 6, 8, L('Air pressure', 'Pression d\'air'), 'bar', 9.5) + `<line x1="410" y1="118" x2="418" y2="118" stroke="#4b5563" stroke-width="4"/><text x="458" y="186" text-anchor="middle" class="au-pt b">${num(m.P, 1)} bar</text>`;
    o += `<rect x="414" y="196" width="88" height="34" rx="3" fill="#e5e7eb" stroke="#4b5563"/><text x="457" y="210" text-anchor="middle" class="au-pt b">B1</text><text x="457" y="224" text-anchor="middle" class="au-pt">${v.B1 ? L('closed < 6 bar', 'fermé < 6 bar') : L('open > 8 bar', 'ouvert > 8 bar')}</text>`;
    o += pipe('M410 250 H560 V200', m.cons > 0 && m.P > 0.3, t, '#94a3b8', 9);
    o += `<rect x="520" y="160" width="100" height="140" fill="#d1d5db" stroke="#6b7280"/><path d="M520 160 L570 130 L620 160" fill="#9ca3af" stroke="#6b7280"/><text x="570" y="320" text-anchor="middle" class="au-pt b">${L('Workshop', 'Atelier')} · ${Math.round(m.cons * 100)} %</text>`;
    o += `<path d="M560 200 Q590 240 556 270" stroke="#111827" stroke-width="3" fill="none"/><path d="M548 268 h18 v8 h-6 v14 h-6 v-14 h-6 z" fill="#374151"/>${m.cons > 0 && m.P > 0.3 ? `<circle cx="557" cy="${292 + (t * 30) % 8}" r="2" fill="#94a3b8"/>` : ''}`;
    return o;
  };
  S.lift = (s, L, num) => {
    const m = s.m, v = s.v, t = s.t, Y = (l) => 330 - l * 2.3, inflow = 0.6 + m.rain * 4.4;
    let o = `<rect width="640" height="92" fill="url(#auSky)"/>${Array.from({ length: Math.round(m.rain * 40) }, (_, k) => { const x = (k * 53 + 17) % 640, y = ((t * 220 + k * 37) % 92); return `<line x1="${x}" y1="${y}" x2="${x - 3}" y2="${y + 9}" stroke="#4a7ab5" stroke-width="1.2" opacity="0.7"/>`; }).join('')}`;
    o += `<rect y="92" width="640" height="268" fill="url(#auGround)"/><rect y="84" width="640" height="10" fill="url(#auAsph)"/><text x="20" y="80" class="au-pt">${L('street', 'rue')}</text>`;
    // the pit, in cut-away
    o += `<rect x="150" y="94" width="330" height="252" fill="url(#auHatch)"/><rect x="164" y="94" width="302" height="238" fill="#25292b"/><rect x="150" y="84" width="330" height="12" fill="#8f877b"/><rect x="290" y="80" width="56" height="6" rx="2" fill="#4b5563"/>`;
    o += `<clipPath id="auPit"><rect x="164" y="94" width="302" height="238"/></clipPath><g clip-path="url(#auPit)"><path d="M164 ${Y(m.level)} ${Array.from({ length: 31 }, (_, k) => `Q${169 + k * 10} ${Y(m.level) + (k % 2 ? 2 : -2) * Math.sin(t * 2 + k)} ${174 + k * 10} ${Y(m.level)}`).join(' ')} V332 H164 Z" fill="url(#auSewage)"/></g>`;
    o += pipe('M0 112 H170', inflow > 0, t, '#8d7b4c', 14) + `<path d="M170 112 Q182 ${150 + inflow * 6} 184 ${Y(m.level)}" stroke="#8d7b4c" stroke-width="${2 + inflow * 1.5}" fill="none" opacity="0.8"/><text x="10" y="152" class="au-pt b">${L('sewer inflow', 'arrivée égout')}</text>`;
    // the two submersible pumps and their rising mains
    [[250, 'P1', v.KM1 && v.F1, v.F1, m.a1], [380, 'P2', v.KM2 && v.F2, v.F2, m.a2]].forEach(([x, n, run, ok, a]) => {
      o += `<rect x="${x - 6}" y="96" width="4" height="210" fill="#9ca3af"/>`;
      o += pipe(`M${x + 14} 300 V40 H${x + 70}`, run, t, '#8d7b4c', 9);
      o += `<rect x="${x - 16}" y="270" width="32" height="40" rx="6" fill="${ok ? '#e8b923' : '#9b2c2c'}" stroke="#6b4f00"/><path d="M${x - 18} 310 h44 l4 16 h-52 z" fill="#4b5563"/>${run ? `<g opacity="0.7">${fan(x + 4, 318, 8, a, '#e5e7eb')}</g>` : ''}`;
      o += `<rect x="${x + 6}" y="150" width="16" height="12" fill="#374151"/><text x="${x - 14}" y="${264}" class="au-pt b" style="fill:#fff">${n}</text>`;
    });
    o += `<text x="470" y="58" class="au-pt">${L('to the treatment plant', 'vers la station d\'épuration')}</text>`;
    o += float(196, 96, Y(15), v.NB, 'NB 15 %', 136, 1) + float(212, 96, Y(70), v.NH, 'NH 70 %', 136, 1) + float(228, 96, Y(88), v.NTH, 'NTH 88 %', 136, 1);
    // the kiosk on the street, with its alarm beacon
    o += `<rect x="566" y="36" width="64" height="50" rx="3" fill="url(#auPanel)" stroke="#6b7280"/><text x="598" y="66" text-anchor="middle" class="au-pt b">${L('cabinet', 'armoire')}</text>` + beacon(598, 36, v.H1, t, '#ef4444');
    o += tag(500, 110, 'LT-201 ' + L('level', 'niveau'), num(m.level, 0) + ' %', m.level < 90) + tag(500, 150, L('starts P1 / P2', 'démarr. P1 / P2'), `${s.cnt.C1 || 0} / ${s.cnt.C2 || 0}`);
    return o;
  };
  S.lights = (s, L, num) => {
    const m = s.m, v = s.v, t = s.t, night = v.X0 || (!v.V1 && !v.O1 && !v.R1);
    let o = `<rect width="640" height="360" fill="url(#auGrass)"/><rect y="140" width="640" height="80" fill="url(#auAsph)"/><rect x="300" y="220" width="64" height="140" fill="url(#auAsph)"/><rect x="300" y="0" width="64" height="140" fill="#5d6168"/>`;
    o += `<path d="M0 180 H200 M380 180 H640" stroke="#f5f5f5" stroke-width="2" stroke-dasharray="16 12"/><path d="M332 230 V360" stroke="#f5f5f5" stroke-width="2" stroke-dasharray="14 10"/>`;
    for (let k = 0; k < 8; k++) o += `<rect x="222" y="${143 + k * 10}" width="36" height="5" fill="#f2f2f2"/>`;
    o += `<rect x="212" y="180" width="4" height="40" fill="#f5f5f5"/><rect x="334" y="226" width="30" height="4" fill="#f5f5f5"/>`;
    o += `<rect x="335" y="236" width="26" height="34" fill="none" stroke="${v.B1 ? '#facc15' : '#a3a3a3'}" stroke-width="2" stroke-dasharray="4 3"/><text x="368" y="258" class="au-pt b" style="fill:#fff">B1</text>`;
    // the cars of the main road (they stop before the stop line on red)
    const go = v.V1 || v.O1;
    for (let k = 0; k < 4; k++) {
      let x = (t * 70 + k * 170) % 820 - 80;
      if (!go) { const q = 196 - k * 44; x = Math.min(x, q); if (x < q && x > q - 200) x = q; }
      o += carTop(x, 200, 0, CARS[k % CARS.length]);
    }
    for (let k = 0; k < 3; k++) { let x = 640 - ((t * 60 + k * 230) % 820) + 80; if (!go) { const q = 280 + k * 44; if (x > q && x < q + 260) x = q; } o += carTop(x, 160, 180, CARS[(k + 4) % CARS.length]); }
    // the queue of the side road
    for (let k = 0; k < Math.min(m.q, 3); k++) { const y = 254 + k * 40 - (k === 0 && v.V2 ? m.out / 2 * 120 : 0); o += carTop(348, y, -90, CARS[(k + 2) % CARS.length]); }
    if (m.q > 3) o += `<text x="372" y="350" class="au-pt b" style="fill:#fff">+${m.q - 3}</text>`;
    // the lights: main road, side road, pedestrians
    const head = (x, y, r, o2, g, lab) => `<g transform="translate(${x} ${y})"><rect x="-1" y="38" width="4" height="26" fill="#374151"/><rect x="-10" y="-14" width="22" height="54" rx="5" fill="#111827" stroke="#000"/>${[[r, '#ef4444', -4], [o2, '#f59e0b', 12], [g, '#22c55e', 28]].map(([on, c, yy]) => `<circle cx="1" cy="${yy}" r="6.5" fill="${on ? c : '#2a2f37'}"/>${on ? `<circle cx="1" cy="${yy}" r="13" fill="${c}" opacity="0.3"/>` : ''}`).join('')}<text x="16" y="20" class="au-pt b" style="fill:#fff">${lab}</text></g>`;
    o += head(190, 232, v.R1, v.O1, v.V1, L('main', 'principale')) + head(384, 270, v.R2, v.O2, v.V2, L('side', 'secondaire'));
    const ped = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-9" y="-12" width="18" height="34" rx="3" fill="#111827"/><circle cx="0" cy="-3" r="5" fill="${v.PR ? '#ef4444' : '#3a1f1f'}"/><circle cx="0" cy="12" r="5" fill="${v.PV ? '#22c55e' : '#1d3326'}"/></g>`;
    o += ped(240, 124) + ped(270, 238) + `<rect x="248" y="112" width="10" height="14" rx="2" fill="#facc15" stroke="#111"/><text x="198" y="108" class="au-pt b" style="fill:#fff">BP</text>`;
    for (let k = 0; k < m.ped; k++) { const cr = v.PV ? m.cross : 0; o += `<circle cx="${226 + (k % 3) * 10}" cy="${128 + cr * 96 - (k > 2 ? 10 : 0)}" r="4.5" fill="#fde68a" stroke="#7c2d12"/>`; }
    if (night) o += `<rect width="640" height="360" fill="#0b1530" opacity="0.45"/><text x="20" y="30" class="au-pt b" style="fill:#e0e7ff">${L('NIGHT: flashing orange', 'NUIT : orange clignotant')}</text>`;
    return o + tag(20, 300, L('side road queue', 'attente secondaire'), m.q + ' ' + L('car(s)', 'voiture(s)')) + tag(146, 300, L('call memory', 'mémoire d\'appel'), v.DEM ? 'DEM = 1' : 'DEM = 0');
  };
  S.park = (s, L, num) => {
    const m = s.m, v = s.v, t = s.t, cnt = s.cnt.C1 || 0, free = Math.max(0, 10 - cnt);
    let o = `<rect width="640" height="280" fill="url(#auSky)"/><rect y="280" width="640" height="50" fill="url(#auAsph)"/><rect y="330" width="640" height="30" fill="#c9c4bb"/><rect y="274" width="640" height="6" fill="#c9c4bb"/>`;
    o += `<rect x="40" y="292" width="110" height="26" fill="none" stroke="${v.B1 ? '#facc15' : '#9ca3af'}" stroke-width="2" stroke-dasharray="5 4"/><text x="44" y="314" class="au-pt b" style="fill:#fff">B1</text>`;
    // the car park behind, with its 10 places
    o += `<rect x="470" y="150" width="160" height="122" fill="#6b7076"/>`;
    for (let k = 0; k < 10; k++) { const x = 478 + (k % 5) * 30, y = k < 5 ? 158 : 218; o += `<rect x="${x}" y="${y}" width="26" height="46" fill="none" stroke="#f5f5f5"/>${k < m.inside ? carTop(x + 13, y + 23, 90, CARS[k % CARS.length]).replace('rotate(90)', 'rotate(90) scale(0.85)') : ''}`; }
    // the LED sign
    o += `<rect x="470" y="24" width="160" height="96" rx="6" fill="#111827" stroke="#374151" stroke-width="3"/><text x="550" y="46" text-anchor="middle" style="fill:#e5e7eb;font:700 11px var(--font)">${L('FREE PLACES', 'PLACES LIBRES')}</text><text x="550" y="88" text-anchor="middle" style="fill:${v.H1 ? '#ef4444' : '#22c55e'};font:700 38px var(--mono)">${String(free).padStart(2, '0')}</text>`;
    o += `<rect x="490" y="96" width="56" height="16" rx="2" fill="${v.H2 ? '#16a34a' : '#1f2937'}"/><text x="518" y="108" text-anchor="middle" style="fill:#fff;font:700 10px var(--font)">${L('FREE', 'LIBRE')}</text><rect x="554" y="96" width="62" height="16" rx="2" fill="${v.H1 ? '#dc2626' : '#1f2937'}"/><text x="585" y="108" text-anchor="middle" style="fill:#fff;font:700 10px var(--font)">${L('FULL', 'COMPLET')}</text>`;
    // the barrier: housing, boom, photocell
    const px = 352, py = 228;
    o += `<rect x="${px - 16}" y="214" width="34" height="66" rx="3" fill="#f2f2f2" stroke="#4b5563"/><rect x="${px - 16}" y="214" width="34" height="8" fill="#f59e0b"/><rect x="${px - 6}" y="250" width="14" height="10" rx="2" fill="${v.B2 ? '#ef4444' : '#374151'}"/>${v.B2 ? `<circle cx="${px + 1}" cy="255" r="12" fill="#ef4444" opacity="0.3"/>` : ''}<text x="${px + 22}" y="262" class="au-pt b">B2</text>`;
    o += `<g transform="rotate(${m.ang} ${px} ${py})">${Array.from({ length: 10 }, (_, k) => `<rect x="${px - 220 + k * 22}" y="${py - 4}" width="22" height="8" fill="${k % 2 ? '#dc2626' : '#fff'}" stroke="#7f1d1d" stroke-width="0.5"/>`).join('')}</g><circle cx="${px}" cy="${py}" r="6" fill="#374151"/>`;
    o += `<text x="${px + 22}" y="230" class="au-pt">${v.FCH ? 'FCH' : v.FCB ? 'FCB' : (v.KM1 ? '↑ KM1' : v.KM2 ? '↓ KM2' : '')}</text>`;
    // the waiting cars and the one in front
    if (m.queue > 0) { o += carSide(60 + m.p * 400, 296, CARS[(cnt + 1) % CARS.length]); if (m.queue > 1) o += `<text x="8" y="270" class="au-pt b">+${m.queue - 1} ${L('waiting', 'en attente')}</text>`; }
    if (m.obst) o += `<g transform="translate(250 230)"><circle cx="0" cy="0" r="7" fill="#fcd34d" stroke="#111"/><path d="M0 7 V32 M0 14 L-10 24 M0 14 L10 22 M0 32 L-8 50 M0 32 L8 50" stroke="#1f2937" stroke-width="4" stroke-linecap="round"/></g>`;
    if (m.b3t > 0) o += carSide(470 + (1 - m.b3t) * 200, 348, '#9ca3af').replace('translate(', 'translate(').replace(/(translate\([^)]*\))/, '$1 scale(0.6)') + `<text x="470" y="356" class="au-pt b">B3 ${L('exit', 'sortie')}</text>`;
    return o + tag(20, 20, L('counter C1', 'compteur C1'), cnt + ' / 10') + tag(146, 20, L('boom', 'lisse'), Math.round(m.ang) + '°');
  };

  function scene(model, sim, L, num) { return `<svg viewBox="0 0 640 360" class="au-scene" role="img" aria-label="${esc(L('The process, live', 'Le procédé, en direct'))}">${DEFS}${S[model](sim, L, num)}</svg>`; }

  // ------------------------------------------------------------------ the PLC, with its I/O LEDs
  const BODY = { s71200: ['#3d4a55', '#00a0a0', 'SIEMENS', 'SIMATIC S7-1200'], m221: ['#e9ecef', '#3dcd58', 'Schneider', 'Modicon M221'], cp2e: ['#d9dcde', '#1d4ed8', 'OMRON', 'CP2E'], micro850: ['#2b2f33', '#c8102e', 'Allen-Bradley', 'Micro850'], logo: ['#e8eaeb', '#00a0a0', 'SIEMENS', 'LOGO! 8'], fx5u: ['#d4d7da', '#d6001c', 'MITSUBISHI', 'iQ-F FX5U'] };
  function plc(P, sim, L) {
    const b = BODY[P.plc] || BODY.s71200, ins = P.io.filter((x) => x.k === 'in'), outs = P.io.filter((x) => x.k === 'out'), dark = /^#[0-3]/.test(b[0]), ink = dark ? '#e5e7eb' : '#1f2937';
    const n = Math.max(ins.length, outs.length), W = Math.max(300, 126 + n * 34);
    const led = (x, y, on, lab) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${on ? '#22c55e' : (dark ? '#1b1f23' : '#9aa3ab')}" stroke="#111" stroke-width="0.6"/>${on ? `<circle cx="${x}" cy="${y}" r="8" fill="#22c55e" opacity="0.35"/>` : ''}<text x="${x}" y="${y + 15}" text-anchor="middle" style="fill:${ink};font:8px var(--mono)">${esc(lab)}</text>`;
    const short = (a) => a.replace('_IO_EM_DI_', 'DI').replace('_IO_EM_DO_', 'DO');
    let s = `<svg viewBox="0 0 ${W} 112" class="au-plcsvg" role="img" aria-label="${esc(P.brand)}"><rect x="2" y="2" width="${W - 4}" height="108" rx="6" fill="${b[0]}" stroke="#111" stroke-width="1.5"/><rect x="2" y="2" width="${W - 4}" height="12" rx="6" fill="#6b7280" opacity="0.5"/>${Array.from({ length: Math.floor((W - 20) / 9) }, (_, k) => `<rect x="${10 + k * 9}" y="5" width="6" height="6" fill="#2f3337"/>`).join('')}`;
    s += `<text x="12" y="34" style="fill:${b[1]};font:800 13px var(--font)">${b[2]}</text><text x="12" y="48" style="fill:${ink};font:600 10px var(--font)">${b[3]}</text>`;
    s += `<circle cx="18" cy="66" r="4" fill="#22c55e"/><text x="27" y="69" style="fill:${ink};font:8px var(--mono)">RUN</text><circle cx="18" cy="82" r="4" fill="${dark ? '#1b1f23' : '#9aa3ab'}"/><text x="27" y="85" style="fill:${ink};font:8px var(--mono)">ERR</text>`;
    ins.forEach((x, i) => { s += led(124 + i * 34, 34, sim.v[x.s], short(x.a)); });
    outs.forEach((x, i) => { s += led(124 + i * 34, 78, sim.v[x.s], short(x.a)); });
    s += `<text x="${W - 10}" y="22" text-anchor="end" style="fill:${ink};font:8px var(--mono)">IN</text><text x="${W - 10}" y="66" text-anchor="end" style="fill:${ink};font:8px var(--mono)">OUT</text>`;
    return s + `<rect x="2" y="104" width="${W - 4}" height="6" fill="#111" opacity="0.25"/></svg>`;
  }

  // ------------------------------------------------------------------ the small pictures of the project cards
  const TH = {
    tank: '<rect width="120" height="72" fill="#cfe6fa"/><rect y="56" width="120" height="16" fill="#9c8058"/><path d="M52 34 L68 34 L72 56 L48 56 Z" fill="#cfc9be"/><rect x="40" y="10" width="40" height="26" rx="6" fill="#d9d3c9" stroke="#8a8478"/><rect x="45" y="20" width="30" height="13" fill="#3d8fe0"/><path d="M12 56 V48 H40" stroke="#5d6772" stroke-width="3" fill="none"/><path d="M88 52 l8 -7 l8 7 z M98 52 l7 -6 l7 6 z" fill="#b4533c"/>',
    ats: '<rect width="120" height="72" fill="#cfe6fa"/><path d="M18 64 L24 12 L30 64 M14 22 H34" stroke="#4b5563" stroke-width="2" fill="none"/><rect x="8" y="44" width="40" height="22" rx="3" fill="#f2c200" stroke="#8a6500"/><rect x="54" y="18" width="18" height="48" fill="#d6d9dc" stroke="#6b7280"/><rect x="80" y="22" width="34" height="44" fill="#e9edf2" stroke="#64748b"/><path d="M95 26 v8 M91 30 h8" stroke="#dc2626" stroke-width="3"/><g fill="#fff1a8"><rect x="84" y="40" width="6" height="5"/><rect x="94" y="40" width="6" height="5"/><rect x="104" y="40" width="6" height="5"/><rect x="84" y="51" width="6" height="5"/><rect x="104" y="51" width="6" height="5"/></g>',
    comp: '<rect width="120" height="72" fill="#e6e9ec"/><rect x="6" y="26" width="58" height="38" rx="4" fill="#2a3038"/><rect x="12" y="38" width="26" height="16" rx="4" fill="#2f6aa8"/><rect x="40" y="36" width="20" height="20" rx="4" fill="#cdd3d9"/><rect x="74" y="10" width="20" height="56" rx="10" fill="#cfd6dd" stroke="#4b5563"/><circle cx="105" cy="24" r="10" fill="#fff" stroke="#4b5563" stroke-width="2"/><path d="M105 24 l5 -5" stroke="#dc2626" stroke-width="2"/>',
    lift: '<rect width="120" height="72" fill="#9c8058"/><rect width="120" height="14" fill="#cfe6fa"/><rect y="12" width="120" height="4" fill="#43474d"/><rect x="24" y="16" width="72" height="54" fill="#25292b"/><rect x="24" y="44" width="72" height="26" fill="#6b5b33"/><rect x="38" y="54" width="10" height="12" rx="2" fill="#e8b923"/><rect x="72" y="54" width="10" height="12" rx="2" fill="#e8b923"/><path d="M45 54 V6 M79 54 V6" stroke="#5d6772" stroke-width="3"/>',
    lights: '<rect width="120" height="72" fill="#7fae5b"/><rect y="26" width="120" height="20" fill="#3c3f44"/><rect x="52" y="0" width="16" height="72" fill="#3c3f44"/><g fill="#f2f2f2"><rect x="36" y="28" width="9" height="2"/><rect x="36" y="33" width="9" height="2"/><rect x="36" y="38" width="9" height="2"/><rect x="36" y="43" width="9" height="2"/></g><rect x="80" y="4" width="10" height="22" rx="2" fill="#111827"/><circle cx="85" cy="9" r="3" fill="#ef4444"/><circle cx="85" cy="15" r="3" fill="#3a2f20"/><circle cx="85" cy="21" r="3" fill="#1d3326"/><rect x="24" y="48" width="10" height="22" rx="2" fill="#111827"/><circle cx="29" cy="53" r="3" fill="#3a1f1f"/><circle cx="29" cy="59" r="3" fill="#3a2f20"/><circle cx="29" cy="65" r="3" fill="#22c55e"/>',
    park: '<rect width="120" height="72" fill="#cfe6fa"/><rect y="54" width="120" height="18" fill="#43474d"/><rect x="66" y="34" width="8" height="20" fill="#f2f2f2" stroke="#4b5563"/><path d="M70 38 L20 38" stroke="#dc2626" stroke-width="4" stroke-dasharray="6 5"/><path d="M8 54 l3 -8 l8 -3 l14 0 l6 6 l2 5 z" fill="#2f6bff"/><rect x="84" y="6" width="32" height="22" rx="2" fill="#111827"/><text x="100" y="22" text-anchor="middle" style="fill:#22c55e;font:700 12px monospace">07</text>'
  };
  const thumb = (model) => `<svg viewBox="0 0 120 72" class="au-thumb" aria-hidden="true">${TH[model] || ''}</svg>`;

  G.RA_AUTO_ART = { scene, plc, thumb };
})(typeof window !== 'undefined' ? window : globalThis);
