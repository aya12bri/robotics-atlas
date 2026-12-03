// plc-fig.mjs — the static figures of the course "Industrial automation: PLCs, Grafcet and ladder".
import { PRIM } from './tel-fig.mjs';
const { DEFS, V, box, arr, lab } = PRIM;
const line = (x1, y1, x2, y2, c = V.ink, w = 2.2, dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="stroke:${c};stroke-width:${w}${dash ? ';stroke-dasharray:6 5' : ''}"/>`;
const rect = (x, y, w, h, c = V.ink, fill = 'none', rx = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" style="fill:${fill};stroke:${c};stroke-width:2"/>`;

// the parts of a modular PLC and the scan cycle
export const anatomy = () => ({ vb: '0 0 720 300', svg: DEFS +
  lab(360, 22, ['A modular PLC on its DIN rail', 'Un automate modulaire sur son rail DIN'], { b: 1 }) +
  box(20, 40, 110, 150, V.r, ['Power supply', 'Alimentation'], ['230 V AC → 24 V DC', '230 V AC → 24 V DC']) +
  box(140, 40, 150, 150, V.b, 'CPU', ['program, memory, Ethernet', 'programme, mémoire, Ethernet']) +
  box(300, 40, 120, 150, V.g, ['Digital inputs', 'Entrées TOR'], ['24 V DC, I0.0…', '24 V DC, I0.0…']) +
  box(430, 40, 120, 150, V.o, ['Digital outputs', 'Sorties TOR'], ['relay or transistor', 'relais ou transistor']) +
  box(560, 40, 140, 150, V.p, ['Analog I/O', 'E/S analogiques'], ['4–20 mA, 0–10 V', '4–20 mA, 0–10 V']) +
  line(20, 200, 700, 200, V.axis, 6) +
  lab(360, 230, ['The scan cycle, repeated forever (typically 1 to 20 ms):', 'Le cycle, répété sans fin (typiquement 1 à 20 ms) :'], { b: 1 }) +
  box(40, 245, 180, 44, V.g, ['1. read the inputs', '1. lire les entrées'], null, { op: 0.15 }) + arr(222, 267, 268, 267) +
  box(270, 245, 180, 44, V.o, ['2. run the program', '2. exécuter le programme'], null, { op: 0.15 }) + arr(452, 267, 498, 267) +
  box(500, 245, 180, 44, V.b, ['3. write the outputs', '3. écrire les sorties'], null, { op: 0.15 }) });

// the basic symbols of ladder
export const ladderSymbols = () => {
  const cell = (x, sym, en, fr) => `<g transform="translate(${x},0)">${sym}${lab(70, 112, [en, fr], { sm: 1 })}</g>`;
  const rails = (inner) => line(10, 50, 40, 50) + inner + line(100, 50, 130, 50);
  const contact = (nc) => line(55, 32, 55, 68, V.ink, 3) + line(85, 32, 85, 68, V.ink, 3) + line(40, 50, 55, 50) + line(85, 50, 100, 50) + (nc ? line(50, 70, 90, 30, V.ink, 2.5) : '');
  const coil = (letter) => `<path d="M60,32 A20,20 0 0,0 60,68" style="fill:none;stroke:${V.ink};stroke-width:3"/><path d="M80,32 A20,20 0 0,1 80,68" style="fill:none;stroke:${V.ink};stroke-width:3"/>` + line(40, 50, 54, 50) + line(86, 50, 100, 50) + (letter ? `<text x="70" y="56" text-anchor="middle" style="font-weight:700">${letter}</text>` : '');
  return { vb: '0 0 720 130', svg: DEFS +
    cell(0, rails(contact(false)), 'NO contact: passes if bit = 1', 'Contact NO : passe si bit = 1') +
    cell(145, rails(contact(true)), 'NC contact: passes if bit = 0', 'Contact NF : passe si bit = 0') +
    cell(290, rails(contact(false) + `<text x="70" y="56" text-anchor="middle" style="font-weight:700">P</text>`), 'rising edge: one cycle', 'front montant : un cycle') +
    cell(435, rails(coil('')), 'coil: bit = power flow', 'bobine : bit = courant') +
    cell(580, rails(coil('S')), 'S / R: set, reset (kept)', 'S / R : mise à 1, à 0 (mémorisé)') };
};

// Grafcet: sequence, OR divergence, AND divergence
export const grafcetForms = () => {
  const step = (x, y, n, init) => rect(x - 18, y - 16, 36, 32) + (init ? rect(x - 14, y - 12, 28, 24) : '') + `<text x="${x}" y="${y + 6}" text-anchor="middle" style="font-weight:700">${n}</text>`;
  const tr = (x, y, s) => line(x - 12, y, x + 12, y, V.ink, 3) + `<text x="${x + 18}" y="${y + 5}" class="sm">${s}</text>`;
  const v = (x, y1, y2) => line(x, y1, x, y2, V.ink, 1.8);
  return { vb: '0 0 720 300', svg: DEFS +
    lab(110, 22, ['Sequence', 'Séquence'], { b: 1 }) + step(110, 60, 0, 1) + v(110, 76, 124) + tr(110, 100, 'dcy') + step(110, 140, 1) + v(110, 156, 204) + tr(110, 180, 'a1') + step(110, 220, 2) + v(110, 236, 270) + tr(110, 256, 'a0') +
    lab(360, 22, ['OR divergence: one branch is chosen', 'Divergence en OU : une branche est choisie'], { b: 1 }) +
    step(360, 60, 3) + v(360, 76, 96) + line(290, 96, 430, 96, V.ink, 1.8) + v(300, 96, 124) + v(420, 96, 124) + tr(300, 112, 'a') + tr(420, 112, 'b · /a') + step(300, 150, 4) + step(420, 150, 6) +
    v(300, 166, 206) + v(420, 166, 206) + tr(300, 186, 'c') + tr(420, 186, 'd') + line(290, 206, 430, 206, V.ink, 1.8) + v(360, 206, 224) + step(360, 240, 5) +
    lab(360, 286, ['make the receptivities exclusive (b · /a)', 'rendez les réceptivités exclusives (b · /a)'], { sm: 1, c: V.axis }) +
    lab(610, 22, ['AND divergence: both branches', 'Divergence en ET : les deux branches'], { b: 1 }) +
    step(610, 60, 7) + v(610, 76, 104) + tr(610, 90, 'e') + line(540, 104, 680, 104, V.ink, 1.8) + line(540, 109, 680, 109, V.ink, 1.8) + v(550, 109, 134) + v(670, 109, 134) +
    step(550, 150, 8) + step(670, 150, 9) + v(550, 166, 200) + v(670, 166, 200) + line(540, 200, 680, 200, V.ink, 1.8) + line(540, 205, 680, 205, V.ink, 1.8) + v(610, 205, 240) + tr(610, 222, '= 1') + step(610, 256, 10) +
    lab(610, 292, ['the double line waits for both', 'la double ligne attend les deux'], { sm: 1, c: V.axis }) };
};

// an emergency stop chain with a safety relay and two monitored contactors
export const safetyChain = () => ({ vb: '0 0 720 250', svg: DEFS +
  box(20, 70, 120, 90, V.r, ['E-stop', 'Arrêt d\'urgence'], ['2 NC channels', '2 canaux NF']) +
  arr(142, 100, 218, 100, V.r) + arr(142, 130, 218, 130, V.r) +
  box(220, 50, 170, 130, V.y, ['Safety relay', 'Relais de sécurité'], ['checks both channels, manual reset', 'contrôle 2 canaux, réarmement manuel']) +
  arr(392, 95, 478, 95, V.o) + arr(392, 135, 478, 135, V.o) +
  box(480, 60, 100, 50, V.o, 'KM1', null) + box(480, 120, 100, 50, V.o, 'KM2', null) +
  arr(582, 85, 650, 115, V.axis) + arr(582, 145, 650, 125, V.axis) + lab(680, 125, 'M', { b: 1 }) +
  `<path d="M530,172 L530,215 L305,215 L305,182" style="fill:none;stroke:${V.g};stroke-width:2.2;stroke-dasharray:6 5"/>` +
  lab(420, 236, ['feedback loop: the NC mirror contacts of KM1 and KM2 must be closed to reset', 'boucle de retour : les contacts miroirs NF de KM1 et KM2 doivent être fermés pour réarmer'], { sm: 1, c: V.g }) +
  lab(305, 30, ['the PLC only reads the state, it does not make the safety', 'l\'automate lit seulement l\'état, il ne fait pas la sécurité'], { sm: 1, c: V.axis }) });
