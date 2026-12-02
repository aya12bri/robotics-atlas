// com-fig.mjs — the static figures of the course "Robot communication: UART, I²C, SPI, CAN and Modbus" (wiring of each bus).
import { PRIM } from './tel-fig.mjs';
const { DEFS, V, box, arr, lab } = PRIM;
const line = (x1, y1, x2, y2, c, w = 2.5, dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="stroke:${c};stroke-width:${w}${dash ? ';stroke-dasharray:6 5' : ''}"/>`;
const dot = (x, y, c) => `<circle cx="${x}" cy="${y}" r="4" style="fill:${c}"/>`;
const res = (x, y, h, c = V.ink) => `<rect x="${x - 6}" y="${y}" width="12" height="${h}" rx="2" style="fill:${V.box};stroke:${c};stroke-width:2"/>`;   // a resistor, vertical
const resH = (x, y, w, c = V.ink) => `<rect x="${x}" y="${y - 6}" width="${w}" height="12" rx="2" style="fill:${V.box};stroke:${c};stroke-width:2"/>`;  // a resistor, horizontal

// simplex, half duplex, full duplex — and serial against parallel
export const duplex = () => ({ vb: '0 0 700 250', svg: DEFS +
  lab(110, 22, ['Simplex', 'Simplex'], { b: 1 }) + box(20, 40, 70, 44, V.b, 'A') + box(140, 40, 70, 44, V.g, 'B') + arr(90, 62, 138, 62, V.o) + lab(115, 108, ['one way only (GPS → board)', 'un seul sens (GPS → carte)'], { sm: 1, c: V.axis }) +
  lab(350, 22, ['Half duplex', 'Semi-duplex (half duplex)'], { b: 1 }) + box(260, 40, 70, 44, V.b, 'A') + box(380, 40, 70, 44, V.g, 'B') + arr(330, 55, 378, 55, V.o) + arr(378, 70, 332, 70, V.o, 2.2, 1) + lab(355, 108, ['both ways, in turn (I²C, CAN, RS-485)', 'les deux sens, à tour de rôle (I²C, CAN, RS-485)'], { sm: 1, c: V.axis }) +
  lab(590, 22, ['Full duplex', 'Duplex intégral (full duplex)'], { b: 1 }) + box(500, 40, 70, 44, V.b, 'A') + box(620, 40, 70, 44, V.g, 'B') + arr(570, 55, 618, 55, V.o) + arr(618, 70, 572, 70, V.p) + lab(595, 108, ['both ways at once (UART, SPI)', 'les deux sens en même temps (UART, SPI)'], { sm: 1, c: V.axis }) +
  lab(175, 150, ['Parallel: 8 wires, 1 clock tick per byte', 'Parallèle : 8 fils, 1 coup d\'horloge par octet'], { b: 1 }) +
  [0, 1, 2, 3, 4, 5, 6, 7].map((k) => line(60, 165 + k * 9, 290, 165 + k * 9, k % 2 ? V.b : V.o, 2)).join('') + lab(175, 245, ['fast on a board, skew on long cables', 'rapide sur une carte, décalage sur les longs câbles'], { sm: 1, c: V.axis }) +
  lab(525, 150, ['Serial: 1 wire, 8 ticks per byte', 'Série : 1 fil, 8 coups d\'horloge par octet'], { b: 1 }) +
  `<polyline points="400,210 420,210 420,180 445,180 445,210 470,210 470,180 520,180 520,210 545,210 545,180 570,180 570,210 620,210 620,180 645,180" style="fill:none;stroke:${V.o};stroke-width:2.5"/>` +
  lab(525, 245, ['few wires, long distances: the rule in robots', 'peu de fils, grandes distances : la règle dans les robots'], { sm: 1, c: V.axis }) });

// UART wiring: TX to RX crossed, common ground; levels
export const uartWire = () => ({ vb: '0 0 680 220', svg: DEFS +
  box(20, 30, 170, 150, V.b, ['Arduino (5 V)', 'Arduino (5 V)'], null, { top: 1 }) + box(490, 30, 170, 150, V.g, ['GPS module (3.3 V)', 'Module GPS (3,3 V)'], null, { top: 1 }) +
  lab(175, 82, 'TX', { a: 'end', b: 1 }) + lab(175, 117, 'RX', { a: 'end', b: 1 }) + lab(175, 157, 'GND', { a: 'end', b: 1 }) +
  lab(505, 82, 'RX', { a: 'start', b: 1 }) + lab(505, 117, 'TX', { a: 'start', b: 1 }) + lab(505, 157, 'GND', { a: 'start', b: 1 }) +
  `<path d="M190,78 C300,78 380,113 488,113" style="fill:none;stroke:${V.o};stroke-width:2.5" marker-end="url(#tO)"/>` + `<path d="M488,78 C380,78 300,113 192,113" style="fill:none;stroke:${V.p};stroke-width:2.5"/>` + line(190, 153, 490, 153, V.ink, 2.5) +
  lab(340, 60, ['TX goes to RX: the wires cross', 'TX va vers RX : les fils se croisent'], { sm: 1, c: V.o }) + lab(340, 145, ['common ground: the 0 V reference', 'masse commune : la référence 0 V'], { sm: 1, c: V.axis }) +
  lab(340, 200, ['5 V TX into a 3.3 V RX? Use a level shifter (or a divider) — same baud rate and format on both sides', 'TX en 5 V vers un RX en 3,3 V ? Un adaptateur de niveau (ou un pont diviseur) — même débit et même format des deux côtés'], { sm: 1, c: V.r }) });

// I²C wiring: one master, three devices, two pull-ups, open drain
export const i2cWire = () => {
  const dev = (x, name, ad) => box(x, 150, 120, 56, V.g, name, ad) + line(x + 40, 150, x + 40, 92, V.b, 2) + dot(x + 40, 92, V.b) + line(x + 80, 150, x + 80, 66, V.o, 2) + dot(x + 80, 66, V.o);
  return { vb: '0 0 700 250', svg: DEFS +
    box(15, 40, 110, 70, V.b, ['Master', 'Maître'], ['microcontroller', 'microcontrôleur']) +
    line(125, 66, 680, 66, V.o) + line(125, 92, 680, 92, V.b) + lab(690, 70, 'SCL', { a: 'end', c: V.o, sm: 1 }) + lab(690, 106, 'SDA', { a: 'end', c: V.b, sm: 1 }) +
    line(150, 14, 220, 14, V.r, 2) + lab(235, 18, '3.3 V', { a: 'start', sm: 1, c: V.r }) + res(160, 20, 34) + res(190, 20, 34) + line(160, 54, 160, 92, V.ink, 2) + line(190, 54, 190, 66, V.ink, 2) + dot(160, 92, V.b) + dot(190, 66, V.o) +
    lab(300, 30, ['pull-ups R (2.2 to 10 kΩ): the lines rest HIGH', 'résistances de tirage R (2,2 à 10 kΩ) : les lignes restent HAUTES'], { a: 'start', sm: 1, c: V.axis }) +
    dev(150, 'IMU', '0x68') + dev(320, ['barometer', 'baromètre'], '0x76') + dev(490, ['OLED screen', 'écran OLED'], '0x3C') +
    lab(350, 236, ['Each chip can only pull a line LOW (open drain): nobody ever drives HIGH, so two chips can never short the bus', 'Chaque puce peut seulement tirer une ligne à 0 (drain ouvert) : personne ne force jamais à 1, donc deux puces ne peuvent pas court-circuiter le bus'], { sm: 1, c: V.axis }) };
};

// SPI wiring: shared SCLK, MOSI, MISO; one chip select per device; the ring of shift registers
export const spiWire = () => {
  const dev = (x, name, k) => box(x, 150, 120, 56, V.g, name) + line(x + 25, 150, x + 25, 60, V.o, 2) + dot(x + 25, 60, V.o) + line(x + 50, 150, x + 50, 80, V.b, 2) + dot(x + 50, 80, V.b) + line(x + 75, 150, x + 75, 100, V.g, 2) + dot(x + 75, 100, V.g) +
    `<polyline points="125,${112 + k * 9} ${x + 100},${112 + k * 9} ${x + 100},150" style="fill:none;stroke:${V.r};stroke-width:2"/>` + lab(x + 104, 145, 'CS' + (k + 1), { a: 'start', sm: 1, c: V.r });
  return { vb: '0 0 700 250', svg: DEFS +
    box(15, 40, 110, 110, V.b, ['Master', 'Maître'], ['MCU', 'MCU']) +
    line(125, 60, 640, 60, V.o) + line(125, 80, 640, 80, V.b) + line(125, 100, 640, 100, V.g) +
    lab(650, 64, 'SCLK', { a: 'start', c: V.o, sm: 1 }) + lab(650, 84, 'MOSI', { a: 'start', c: V.b, sm: 1 }) + lab(650, 104, 'MISO', { a: 'start', c: V.g, sm: 1 }) +
    dev(170, ['encoder', 'codeur'], 0) + dev(330, ['ADC', 'conv. A/N'], 1) + dev(490, ['display', 'écran'], 2) +
    lab(350, 236, ['3 shared wires + 1 chip select (active LOW) per device: only the selected device answers on MISO', '3 fils partagés + 1 sélection (active à 0) par composant : seul le composant sélectionné répond sur MISO'], { sm: 1, c: V.axis }) };
};

// CAN: twisted pair, 120 Ω at both ends, nodes = controller + transceiver
export const canWire = () => {
  const node = (x, name, sub) => box(x, 130, 130, 60, V.b, name, sub) + line(x + 45, 130, x + 45, 72, V.o, 2) + dot(x + 45, 72, V.o) + line(x + 85, 130, x + 85, 98, V.b, 2) + dot(x + 85, 98, V.b);
  let tw = ''; for (let x = 60; x < 640; x += 20) tw += `<path d="M${x},72 C${x + 7},72 ${x + 13},98 ${x + 20},98" style="fill:none;stroke:${V.o};stroke-width:2.2;opacity:0.35"/><path d="M${x},98 C${x + 7},98 ${x + 13},72 ${x + 20},72" style="fill:none;stroke:${V.b};stroke-width:2.2;opacity:0.35"/>`;
  return { vb: '0 0 700 250', svg: DEFS + tw +
    line(40, 72, 660, 72, V.o) + line(40, 98, 660, 98, V.b) + lab(36, 76, 'CAN_H', { a: 'end', sm: 1, c: V.o }) + lab(36, 102, 'CAN_L', { a: 'end', sm: 1, c: V.b }) +
    `<rect x="44" y="70" width="12" height="30" rx="2" style="fill:${V.box};stroke:${V.r};stroke-width:2"/><rect x="644" y="70" width="12" height="30" rx="2" style="fill:${V.box};stroke:${V.r};stroke-width:2"/>` +
    lab(50, 40, '120 Ω', { sm: 1, c: V.r, b: 1 }) + lab(650, 40, '120 Ω', { sm: 1, c: V.r, b: 1 }) + lab(350, 30, ['one terminating resistor at each END of the line (60 Ω between H and L, measured with the power off)', 'une résistance de terminaison à chaque BOUT de la ligne (60 Ω entre H et L, mesurés hors tension)'], { sm: 1, c: V.axis }) +
    node(90, ['motor drive 1', 'variateur 1'], ['ID 0x101…', 'ID 0x101…']) + node(285, ['motor drive 2', 'variateur 2'], ['ID 0x102…', 'ID 0x102…']) + node(480, ['main board', 'carte principale'], ['ID 0x080…', 'ID 0x080…']) +
    lab(350, 220, ['Each node = a CAN controller (frames, CRC, arbitration) + a transceiver (the differential voltages). No master: any node may talk.', 'Chaque nœud = un contrôleur CAN (trames, CRC, arbitrage) + un transceiver (les tensions différentielles). Pas de maître : tout nœud peut parler.'], { sm: 1, c: V.axis }) +
    lab(350, 240, ['Twisted pair: a noise pulse hits both wires equally, so the DIFFERENCE stays clean.', 'Paire torsadée : une impulsion de bruit touche les deux fils pareil, donc la DIFFÉRENCE reste propre.'], { sm: 1, c: V.axis }) };
};

// RS-485 multidrop and the Modbus RTU frame
export const rs485 = () => {
  const node = (x, name, sub, c) => box(x, 40, 120, 56, c, name, sub) + line(x + 45, 96, x + 45, 128, V.o, 2) + dot(x + 45, 128, V.o) + line(x + 80, 96, x + 80, 148, V.b, 2) + dot(x + 80, 148, V.b);
  const by = (x, w, c, t1, t2) => `<rect x="${x}" y="190" width="${w}" height="36" rx="6" style="fill:${c};fill-opacity:0.22;stroke:${c};stroke-width:2"/>` + lab(x + w / 2, 206, t1, { sm: 1, b: 1 }) + lab(x + w / 2, 221, t2, { sm: 1, c: V.axis });
  return { vb: '0 0 700 250', svg: DEFS +
    line(30, 128, 670, 128, V.o) + line(30, 148, 670, 148, V.b) + lab(26, 132, 'A', { a: 'end', sm: 1, c: V.o, b: 1 }) + lab(26, 152, 'B', { a: 'end', sm: 1, c: V.b, b: 1 }) +
    `<rect x="34" y="126" width="10" height="24" rx="2" style="fill:${V.box};stroke:${V.r};stroke-width:2"/><rect x="656" y="126" width="10" height="24" rx="2" style="fill:${V.box};stroke:${V.r};stroke-width:2"/>` +
    node(60, ['Master', 'Maître'], ['PLC or PC', 'automate ou PC'], V.b) + node(230, ['slave 1', 'esclave 1'], ['sensor', 'capteur'], V.g) + node(400, ['slave 3', 'esclave 3'], ['motor drive', 'variateur'], V.g) + node(560, ['slave 7', 'esclave 7'], ['I/O module', 'module E/S'], V.g) +
    lab(350, 176, ['Modbus RTU frame (one request):', 'Trame Modbus RTU (une requête) :'], { sm: 1, b: 1 }) +
    by(60, 90, V.b, ['address', 'adresse'], ['1 byte: 1…247', '1 octet : 1…247']) + by(155, 90, V.o, ['function', 'fonction'], ['1 byte: 03, 06…', '1 octet : 03, 06…']) + by(250, 200, V.p, ['data', 'données'], ['register, quantity or values', 'registre, nombre ou valeurs']) + by(455, 110, V.r, 'CRC-16', ['2 bytes, low first', '2 octets, bas d\'abord']) + by(570, 100, V.mute, ['silence', 'silence'], ['≥ 3.5 characters', '≥ 3,5 caractères']) };
};

// the nervous system of a robot: which bus where
export const robotMap = () => ({ vb: '0 0 720 300', svg: DEFS +
  box(260, 10, 200, 56, V.p, ['Main computer', 'Ordinateur principal'], ['ROS 2, vision, planning', 'ROS 2, vision, planification']) +
  box(260, 120, 200, 60, V.b, ['Microcontroller', 'Microcontrôleur'], ['real-time loops (1 kHz)', 'boucles temps réel (1 kHz)']) +
  arr(360, 66, 360, 118, V.p) + lab(368, 92, ['USB / UART (micro-ROS)', 'USB / UART (micro-ROS)'], { a: 'start', sm: 1, c: V.p }) +
  box(10, 110, 150, 50, V.g, 'IMU', ['I²C, 400 kHz', 'I²C, 400 kHz']) + arr(160, 135, 258, 140, V.g) +
  box(10, 180, 150, 50, V.g, ['Joint encoder', 'Codeur d\'articulation'], ['SPI, 10 MHz', 'SPI, 10 MHz']) + arr(160, 205, 258, 165, V.g) +
  box(10, 40, 150, 50, V.g, 'GPS', ['UART, 9600 baud', 'UART, 9600 baud']) + arr(160, 65, 258, 128, V.g) +
  box(560, 40, 150, 50, V.y, ['Ethernet camera', 'Caméra Ethernet'], ['1 Gbit/s', '1 Gbit/s']) + arr(558, 52, 462, 38, V.y) +
  line(200, 250, 700, 250, V.o, 3) + lab(205, 270, ['CAN bus 1 Mbit/s (120 Ω at both ends)', 'bus CAN 1 Mbit/s (120 Ω aux deux bouts)'], { a: 'start', sm: 1, c: V.o }) +
  arr(360, 180, 360, 248, V.o) + [480, 560, 640].map((x, k) => box(x - 40, 200, 80, 34, V.o, ['drive ' + (k + 1), 'variateur ' + (k + 1)]) + line(x, 234, x, 250, V.o, 2)).join('') +
  box(560, 110, 150, 50, V.r, ['Cell PLC', 'Automate de cellule'], ['Modbus TCP / RS-485', 'Modbus TCP / RS-485']) + arr(558, 140, 462, 150, V.r) +
  lab(360, 296, ['Short and fast inside a board (I²C, SPI), long and robust between boards (CAN, RS-485, Ethernet)', 'Court et rapide dans une carte (I²C, SPI), long et robuste entre les cartes (CAN, RS-485, Ethernet)'], { sm: 1, c: V.axis }) });
