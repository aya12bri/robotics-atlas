// net-fig.mjs — the static figures of the course "Industrial networks: PROFIBUS, PROFINET, switching and OPC UA".
import { PRIM } from './tel-fig.mjs';
const { DEFS, V, box, arr, lab, t } = PRIM;
const line = (x1, y1, x2, y2, c = V.ink, w = 2.2, dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="stroke:${c};stroke-width:${w}${dash ? ';stroke-dasharray:6 5' : ''}"/>`;
const field = (x, w, c, top, bottom) => `<rect x="${x}" y="40" width="${w}" height="44" style="fill:${c};fill-opacity:0.22;stroke:${c};stroke-width:2"/>` +
  `<text x="${x + w / 2}" y="60" text-anchor="middle" class="sm" style="font-weight:700">${t(top)}</text><text x="${x + w / 2}" y="77" text-anchor="middle" class="sm" style="fill:${V.axis}">${bottom}</text>`;

// the automation pyramid and the network of each level
export const pyramid = () => {
  const lv = (y, w, c, en, fr, net) => `<polygon points="${360 - w / 2},${y + 44} ${360 + w / 2},${y + 44} ${360 + w / 2 - 22},${y} ${360 - w / 2 + 22},${y}" style="fill:${c};fill-opacity:0.2;stroke:${c};stroke-width:2"/>` +
    lab(360, y + 27, [en, fr], { b: 1 }) + lab(600, y + 27, net, { sm: 1, c: V.axis, a: 'start' });
  return { vb: '0 0 760 290', svg: DEFS +
    lv(10, 180, V.p, 'Level 4 · ERP (business)', 'Niveau 4 · ERP (gestion)', ['IT: hours, days', 'IT : heures, jours']) +
    lv(64, 280, V.b, 'Level 3 · MES (production)', 'Niveau 3 · MES (production)', ['OPC UA, MQTT, SQL: seconds', 'OPC UA, MQTT, SQL : secondes']) +
    lv(118, 380, V.g, 'Level 2 · SCADA, HMI', 'Niveau 2 · SCADA, IHM', ['OPC UA, S7, Modbus TCP: 100 ms–1 s', 'OPC UA, S7, Modbus TCP : 100 ms–1 s']) +
    lv(172, 480, V.o, 'Level 1 · PLC, robot controller', 'Niveau 1 · automate, baie robot', ['PROFINET, EtherNet/IP, EtherCAT: 0.1–10 ms', 'PROFINET, EtherNet/IP, EtherCAT : 0,1–10 ms']) +
    lv(226, 580, V.r, 'Level 0 · sensors, drives, valves', 'Niveau 0 · capteurs, variateurs, vannes', ['PROFIBUS, IO-Link, wires: µs–ms', 'PROFIBUS, IO-Link, fils : µs–ms']) +
    line(40, 30, 40, 266, V.axis, 2) + lab(30, 150, ['IT', 'IT'], { b: 1, a: 'end' }) + lab(30, 250, ['OT', 'OT'], { b: 1, a: 'end' }) };
};

// an Ethernet frame with a VLAN tag, as PROFINET uses it
export const frame = () => ({ vb: '0 0 760 150', svg: DEFS +
  lab(380, 22, ['An Ethernet frame (PROFINET RT: no IP, EtherType 0x8892, priority 6)', 'Une trame Ethernet (PROFINET RT : pas d\'IP, EtherType 0x8892, priorité 6)'], { b: 1 }) +
  field(10, 80, V.mute, ['preamble', 'préambule'], '8 B') + field(90, 100, V.b, ['dest. MAC', 'MAC dest.'], '6 B') + field(190, 100, V.b, ['source MAC', 'MAC source'], '6 B') + field(290, 90, V.p, 'VLAN tag', '4 B') +
  field(380, 80, V.y, 'EtherType', '2 B') + field(460, 180, V.g, ['data', 'données'], '46–1500 B') + field(640, 60, V.o, 'FCS', '4 B') + field(700, 50, V.mute, ['gap', 'silence'], '12 B') +
  lab(380, 112, ['minimum 64 bytes from MAC to FCS: 84 bytes on the wire with preamble and gap = 6.72 µs at 100 Mbit/s', 'au moins 64 octets de la MAC au FCS : 84 octets sur le fil avec préambule et silence = 6,72 µs à 100 Mbit/s'], { sm: 1, c: V.axis }) +
  lab(380, 136, ['IP + UDP or TCP inside the data for Modbus TCP, OPC UA, EtherNet/IP', 'IP + UDP ou TCP dans les données pour Modbus TCP, OPC UA, EtherNet/IP'], { sm: 1, c: V.axis }) });

// zones and conduits (IEC 62443)
export const zones = () => ({ vb: '0 0 760 230', svg: DEFS +
  box(20, 40, 200, 150, V.p, ['Office zone', 'Zone bureau'], ['PCs, mail, internet', 'PC, mail, internet'], { top: 1 }) +
  box(280, 40, 200, 150, V.b, ['DMZ', 'DMZ'], ['historian, OPC UA gateway, patch server', 'historien, passerelle OPC UA, serveur de mises à jour'], { top: 1 }) +
  box(540, 40, 200, 150, V.o, ['Cell zone', 'Zone cellule'], ['PLC, HMI, drives, robot', 'automate, IHM, variateurs, robot'], { top: 1 }) +
  `<rect x="232" y="95" width="36" height="40" rx="5" style="fill:${V.r};fill-opacity:0.3;stroke:${V.r};stroke-width:2"/>` + `<rect x="492" y="95" width="36" height="40" rx="5" style="fill:${V.r};fill-opacity:0.3;stroke:${V.r};stroke-width:2"/>` +
  arr(220, 115, 232, 115, V.r) + arr(268, 115, 280, 115, V.r) + arr(480, 115, 492, 115, V.r) + arr(528, 115, 540, 115, V.r) +
  lab(250, 160, ['firewall', 'pare-feu'], { sm: 1, c: V.r }) + lab(510, 160, ['firewall', 'pare-feu'], { sm: 1, c: V.r }) +
  lab(380, 22, ['Zones and conduits (IEC 62443): no direct path from the office to the PLC', 'Zones et conduits (CEI 62443) : aucun chemin direct du bureau vers l\'automate'], { b: 1 }) +
  lab(380, 218, ['remote access only through a VPN that ends in the DMZ, with logging', 'accès à distance seulement par un VPN qui arrive dans la DMZ, avec journalisation'], { sm: 1, c: V.axis }) });
