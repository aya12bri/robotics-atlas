// Industrial networks — the exercises of each lesson, with detailed solutions.
import { EXREG, SX } from '../lib.mjs';
const W = (n, en, fr) => [`lesson ${n} — ${en}`, `leçon ${n} — ${fr}`];
const A = ['<b>A</b>', '<b>A</b>'];

export function loadEx() {
EXREG['net-1'] = [
  { lv: 1, q: ['At which level of the pyramid does a SCADA work?', 'À quel niveau de la pyramide travaille un SCADA ?'],
    mcq: [['Level 2, supervision', 'Niveau 2, supervision', 1], ['Level 0, field', 'Niveau 0, terrain'], ['Level 4, ERP', 'Niveau 4, ERP'], ['Level 1, PLC', 'Niveau 1, automate']], sol: ['2', '2'],
    sx: SX({ rule: ['0 field, 1 control, 2 supervision, 3 MES, 4 ERP', '0 terrain, 1 commande, 2 supervision, 3 MES, 4 ERP'], where: W(1, 'figure', 'figure'), ans: A }) },
  { lv: 1, q: ['Reading the serial number of a drive once is…', 'Lire une fois le numéro de série d\'un variateur, c\'est…'],
    mcq: [['acyclic data', 'une donnée acyclique', 1], ['cyclic data', 'une donnée cyclique'], ['a broadcast', 'un broadcast'], ['a deterministic frame', 'une trame déterministe']], sol: ['acyclic', 'acyclique'],
    sx: SX({ rule: ['acyclic = on request', 'acyclique = à la demande'], where: W(1, '1.1', '1.1'), ans: A }) },
  { lv: 2, q: ['A frame arrives after 2.0, 2.1, 1.9, 2.4 and 2.0 ms. What is the jitter (max − min), in ms?', 'Une trame arrive après 2,0, 2,1, 1,9, 2,4 et 2,0 ms. Quelle est la gigue (max − min), en ms ?'],
    num: { ans: 0.5, tol: 0.01, unit: 'ms' }, sol: ['0.5 ms', '0,5 ms'],
    sx: SX({ rule: ['jitter = variation of the delay', 'gigue = variation du retard'], where: W(1, '1.1', '1.1'), steps: [['2.4 − 1.9 = 0.5 ms.', '2,4 − 1,9 = 0,5 ms.']], ans: ['<b>0.5 ms</b>', '<b>0,5 ms</b>'] }) }
];
EXREG['net-2'] = [
  { lv: 1, q: ['Maximum length of a PROFIBUS DP segment at 500 kbit/s, in m?', 'Longueur maximale d\'un segment PROFIBUS DP à 500 kbit/s, en m ?'],
    num: { ans: 400, tol: 0, unit: 'm' }, sol: ['400 m', '400 m'], sx: SX({ rule: ['table of speeds and lengths', 'tableau des vitesses et longueurs'], where: W(2, '2.1', '2.1'), ans: ['<b>400 m</b>', '<b>400 m</b>'] }) },
  { lv: 2, q: ['Power off, both terminations ON: what resistance do you measure between A and B, in Ω?', 'Hors tension, les deux terminaisons sur ON : quelle résistance mesurez-vous entre A et B, en Ω ?'],
    num: { ans: 110, tol: 2, unit: 'Ω' }, sol: ['110 Ω', '110 Ω'],
    sx: SX({ rule: ['two 220 Ω in parallel', 'deux 220 Ω en parallèle'], where: W(2, 'field box', 'encadré terrain'), steps: [['220 × 220 / (220 + 220) = 110 Ω.', '220 × 220 / (220 + 220) = 110 Ω.'], ['220 Ω: one termination missing; 73 Ω: one too many.', '220 Ω : une terminaison manque ; 73 Ω : une de trop.']], ans: ['<b>110 Ω</b>', '<b>110 Ω</b>'] }) },
  { lv: 3, q: ['20 slaves, 500 bits per exchange, 1.5 Mbit/s. Bus cycle time, in ms?', '20 esclaves, 500 bits par échange, 1,5 Mbit/s. Temps de cycle du bus, en ms ?'],
    num: { ans: 6.67, tol: 0.05, unit: 'ms' }, sol: ['6.67 ms', '6,67 ms'],
    sx: SX({ rule: ['cycle = slaves × bits / speed', 'cycle = esclaves × bits / vitesse'], where: W(2, 'worked example', 'exemple corrigé'), steps: [['20 × 500 = 10 000 bits.', '20 × 500 = 10 000 bits.'], ['10 000 / 1 500 000 = 6.67 ms.', '10 000 / 1 500 000 = 6,67 ms.']], ans: ['<b>≈ 6.7 ms</b>', '<b>≈ 6,7 ms</b>'] }) }
];
EXREG['net-3'] = [
  { lv: 1, q: ['Which address can a PC use to talk to a PLC at 192.168.0.1 /24 without a router?', 'Quelle adresse un PC peut-il prendre pour parler à un automate en 192.168.0.1 /24 sans routeur ?'],
    mcq: [['192.168.0.50', '192.168.0.50', 1], ['192.168.1.50', '192.168.1.50'], ['192.168.0.1', '192.168.0.1'], ['10.0.0.50', '10.0.0.50']], sol: ['192.168.0.50', '192.168.0.50'],
    sx: SX({ rule: ['same network part (/24 = first 3 bytes), different device part', 'même partie réseau (/24 = 3 premiers octets), partie appareil différente'], where: W(3, '3.2', '3.2'), steps: [['192.168.0.1 is taken by the PLC itself.', '192.168.0.1 est prise par l\'automate lui-même.']], ans: A }) },
  { lv: 2, q: ['How many device addresses in a /24 subnet?', 'Combien d\'adresses d\'appareils dans un sous-réseau /24 ?'],
    num: { ans: 254, tol: 0, unit: '' }, sol: ['254', '254'],
    sx: SX({ rule: ['256 − network − broadcast', '256 − réseau − broadcast'], where: W(3, '3.2', '3.2'), ans: ['<b>254</b>', '<b>254</b>'] }) },
  { lv: 2, q: ['A SCADA reads a meter with Modbus TCP. Which port must the firewall open?', 'Un SCADA lit un compteur en Modbus TCP. Quel port le pare-feu doit-il ouvrir ?'],
    num: { ans: 502, tol: 0, unit: '' }, sol: ['TCP 502', 'TCP 502'],
    sx: SX({ rule: ['ports of industrial protocols', 'ports des protocoles industriels'], where: W(3, '3.3', '3.3'), ans: ['<b>TCP 502</b>', '<b>TCP 502</b>'] }) }
];
EXREG['net-4'] = [
  { lv: 1, q: ['A switch has just been powered on and receives a frame for the drive. What does it do?', 'Un switch vient d\'être allumé et reçoit une trame pour le variateur. Que fait-il ?'],
    mcq: [['It floods it to all other ports and learns the sender', 'Il l\'inonde sur tous les autres ports et apprend l\'émetteur', 1], ['It drops it', 'Il la jette'], ['It sends it back', 'Il la renvoie'], ['It waits for the drive to speak', 'Il attend que le variateur parle']], sol: ['flood', 'inonder'],
    sx: SX({ rule: ['unknown destination → flooding; source → learning', 'destination inconnue → inondation ; source → apprentissage'], where: W(4, '4.1', '4.1'), ans: A }) },
  { lv: 2, q: ['Time on the wire of a 1518-byte frame (+ 20 bytes preamble and gap) at 100 Mbit/s, in µs?', 'Durée sur le fil d\'une trame de 1518 octets (+ 20 octets de préambule et silence) à 100 Mbit/s, en µs ?'],
    num: { ans: 123, tol: 1, unit: 'µs' }, sol: ['123 µs', '123 µs'],
    sx: SX({ rule: ['time = bits / bit rate', 'durée = bits / débit'], where: W(4, '4.1', '4.1'), steps: [['1538 × 8 = 12 304 bits.', '1538 × 8 = 12 304 bits.'], ['12 304 / 100 000 000 = 123 µs: a store-and-forward switch adds that much per hop.', '12 304 / 100 000 000 = 123 µs : un switch store-and-forward ajoute autant par saut.']], ans: ['<b>≈ 123 µs</b>', '<b>≈ 123 µs</b>'] }) },
  { lv: 2, q: ['What does a VLAN do to broadcasts?', 'Que fait un VLAN aux broadcasts ?'],
    mcq: [['It keeps them inside the VLAN', 'Il les garde à l\'intérieur du VLAN', 1], ['It blocks all of them', 'Il les bloque tous'], ['It sends them to every VLAN', 'Il les envoie à tous les VLAN'], ['It turns them into unicast', 'Il les transforme en unicast']], sol: ['inside', 'à l\'intérieur'],
    sx: SX({ rule: ['a VLAN is a separate logical network', 'un VLAN est un réseau logique séparé'], where: W(4, '4.2', '4.2'), ans: A }) }
];
EXREG['net-5'] = [
  { lv: 1, q: ['Update time 2 ms, watchdog factor 3: watchdog time, in ms?', 'Temps de rafraîchissement 2 ms, facteur 3 : temps de chien de garde, en ms ?'],
    num: { ans: 6, tol: 0, unit: 'ms' }, sol: ['6 ms', '6 ms'], sx: SX({ rule: ['watchdog = update × factor', 'chien de garde = rafraîchissement × facteur'], where: W(5, '5.2', '5.2'), ans: ['<b>6 ms</b>', '<b>6 ms</b>'] }) },
  { lv: 2, q: ['A replaced ET 200SP does not start. LEDs: BF on. What is the most likely cause?', 'Un ET 200SP remplacé ne démarre pas. LED : BF allumée. Quelle est la cause la plus probable ?'],
    mcq: [['The new device has no device name (or a wrong one)', 'Le nouvel appareil n\'a pas de nom (ou un mauvais)', 1], ['The PLC program has a bug', 'Le programme de l\'automate a un bug'], ['The switch is too fast', 'Le switch est trop rapide'], ['PROFIsafe is missing', 'PROFIsafe manque']], sol: ['device name', 'nom d\'appareil'],
    sx: SX({ rule: ['the controller finds devices by name (DCP)', 'le contrôleur trouve les appareils par leur nom (DCP)'], where: W(5, '5.1', '5.1'), steps: [['Assign the name, or use automatic replacement with LLDP topology (CC-B).', 'Affectez le nom, ou utilisez le remplacement automatique avec la topologie LLDP (CC-B).']], ans: A }) },
  { lv: 3, q: ['100 devices, update time 1 ms, 84-byte frames: load in one direction on a 100 Mbit/s port, in %?', '100 appareils, rafraîchissement 1 ms, trames de 84 octets : charge dans un sens sur un port 100 Mbit/s, en % ?'],
    num: { ans: 67.2, tol: 0.5, unit: '%' }, sol: ['67.2 %', '67,2 %'],
    sx: SX({ rule: ['load = devices × bits per frame / update time / bit rate', 'charge = appareils × bits par trame / rafraîchissement / débit'], where: W(5, 'worked example', 'exemple corrigé'), steps: [['100 × 84 × 8 = 67 200 bits per ms = 67.2 Mbit/s.', '100 × 84 × 8 = 67 200 bits par ms = 67,2 Mbit/s.'], ['67.2 % > 50 %: too high, use 2 ms or a gigabit backbone.', '67,2 % > 50 % : trop, prenez 2 ms ou un cœur gigabit.']], ans: ['<b>67.2 %</b>', '<b>67,2 %</b>'] }) }
];
EXREG['net-6'] = [
  { lv: 1, q: ['In a PROFINET ring, which device keeps a port blocked?', 'Dans un anneau PROFINET, quel appareil garde un port bloqué ?'],
    mcq: [['The MRP ring manager', 'Le gestionnaire d\'anneau MRP', 1], ['Every device', 'Chaque appareil'], ['The last device of the line', 'Le dernier appareil de la ligne'], ['None', 'Aucun']], sol: ['MRM', 'MRM'],
    sx: SX({ rule: ['the MRM blocks one ring port to avoid a loop', 'le MRM bloque un port d\'anneau pour éviter une boucle'], where: W(6, '6.1', '6.1'), ans: A }) },
  { lv: 2, q: ['MRP recovery 200 ms, update time 8 ms. Smallest whole watchdog factor that does not trip?', 'Reconstruction MRP 200 ms, rafraîchissement 8 ms. Plus petit facteur entier qui ne déclenche pas ?'],
    num: { ans: 26, tol: 0, unit: '' }, sol: ['26', '26'],
    sx: SX({ rule: ['update × factor > 200 ms', 'rafraîchissement × facteur > 200 ms'], where: W(6, '6.1', '6.1'), steps: [['200 / 8 = 25; 25 × 8 = 200 is not strictly more.', '200 / 8 = 25 ; 25 × 8 = 200 n\'est pas strictement plus.'], ['26 × 8 = 208 ms > 200 ms.', '26 × 8 = 208 ms > 200 ms.']], ans: ['<b>26</b>', '<b>26</b>'] }) },
  { lv: 2, q: ['Which connector for 100 Mbit/s Ethernet on a machine (IP67)?', 'Quel connecteur pour l\'Ethernet 100 Mbit/s sur une machine (IP67) ?'],
    mcq: [['M12 D-coded', 'M12 codé D', 1], ['M12 A-coded', 'M12 codé A'], ['RJ11', 'RJ11'], ['Sub-D 9', 'Sub-D 9']], sol: ['M12 D', 'M12 D'],
    sx: SX({ rule: ['D-coded: 4 pins, 100 Mbit/s; X-coded: 8 pins, gigabit; A-coded: sensors', 'codé D : 4 broches, 100 Mbit/s ; codé X : 8 broches, gigabit ; codé A : capteurs'], where: W(6, '6.2', '6.2'), ans: A }) }
];
EXREG['net-7'] = [
  { lv: 1, q: ['Which port does an OPC UA server listen on by default?', 'Sur quel port un serveur OPC UA écoute-t-il par défaut ?'],
    num: { ans: 4840, tol: 0, unit: '' }, sol: ['4840', '4840'], sx: SX({ rule: ['opc.tcp://…:4840', 'opc.tcp://…:4840'], where: W(7, '7.1', '7.1'), ans: ['<b>4840</b>', '<b>4840</b>'] }) },
  { lv: 2, q: ['A temperature changes by 0.1 °C every second. Deadband 0.5 °C, sampling 1 s. About how many notifications per minute?', 'Une température change de 0,1 °C chaque seconde. Bande morte 0,5 °C, échantillonnage 1 s. Environ combien de notifications par minute ?'],
    num: { ans: 10, tol: 2, unit: '' }, sol: ['about 10', 'environ 10'],
    sx: SX({ rule: ['a notification only when the change since the last one exceeds the deadband', 'une notification seulement quand le changement depuis la dernière dépasse la bande morte'], where: W(7, '7.2', '7.2'), steps: [['It takes about 6 s to move more than 0.5 °C (0.6 °C).', 'Il faut environ 6 s pour bouger de plus de 0,5 °C (0,6 °C).'], ['60 / 6 = 10 instead of 60.', '60 / 6 = 10 au lieu de 60.']], ans: ['<b>≈ 10</b>', '<b>≈ 10</b>'] }) },
  { lv: 2, q: ['With MQTT, which piece receives every message and passes it to the subscribers?', 'Avec MQTT, quel élément reçoit chaque message et le transmet aux abonnés ?'],
    mcq: [['The broker', 'Le broker', 1], ['The PLC', 'L\'automate'], ['The switch', 'Le switch'], ['The OPC UA server', 'Le serveur OPC UA']], sol: ['broker', 'broker'],
    sx: SX({ rule: ['publish/subscribe through a broker', 'publication/abonnement par un broker'], where: W(7, '7.4', '7.4'), ans: A }) }
];
EXREG['net-8'] = [
  { lv: 1, q: ['Which network passes one frame through all slaves, processed on the fly?', 'Quel réseau fait passer une trame dans tous les esclaves, traitée à la volée ?'],
    mcq: [['EtherCAT', 'EtherCAT', 1], ['Modbus TCP', 'Modbus TCP'], ['EtherNet/IP', 'EtherNet/IP'], ['MQTT', 'MQTT']], sol: ['EtherCAT', 'EtherCAT'],
    sx: SX({ rule: ['processing on the fly', 'traitement à la volée'], where: W(8, '8.1', '8.1'), ans: A }) },
  { lv: 2, q: ['An EtherNet/IP connection has an RPI of 20 ms. How many I/O packets per second in one direction?', 'Une connexion EtherNet/IP a un RPI de 20 ms. Combien de paquets d\'E/S par seconde dans un sens ?'],
    num: { ans: 50, tol: 0, unit: '' }, sol: ['50', '50'], sx: SX({ rule: ['packets per second = 1 / RPI', 'paquets par seconde = 1 / RPI'], where: W(8, '8.1', '8.1'), ans: ['<b>50</b>', '<b>50</b>'] }) },
  { lv: 2, q: ['A supplier needs remote access to a PLC. What is the right solution?', 'Un fournisseur a besoin d\'un accès à distance à un automate. Quelle est la bonne solution ?'],
    mcq: [['A VPN ending in the DMZ, approved and logged, then a controlled conduit to the cell', 'Un VPN qui arrive dans la DMZ, approuvé et journalisé, puis un conduit contrôlé vers la cellule', 1], ['A port forwarding from the internet to the PLC', 'Une redirection de port d\'internet vers l\'automate'], ['A 4G router plugged into the machine switch', 'Un routeur 4G branché sur le switch de la machine'], ['Give him the office Wi-Fi password', 'Lui donner le mot de passe du Wi-Fi du bureau']], sol: ['VPN to the DMZ', 'VPN vers la DMZ'],
    sx: SX({ rule: ['IEC 62443: zones, conduits, no direct path', 'CEI 62443 : zones, conduits, pas de chemin direct'], where: W(8, '8.2', '8.2'), ans: A }) }
];
}
