// Robot communication — lessons 1 to 4: bits and buses, UART, I²C, SPI.
import { tx, P, H4, UL, OL, EQ, BOX, TABLE, FIG, WIDGET, lesson } from '../lib.mjs';
import * as F from './com-fig.mjs';
const PRE = 'com-';
const fig = (o) => FIG(o.vb, o.svg);
const ONE = (en, fr) => BOX('idea', ['In one sentence', 'En une phrase'], P(en, fr));
const ESS = (items) => BOX('key', ['The essentials', 'L\'essentiel'], UL(items));
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const CODEB = (s) => `<pre class="code"><code>${esc(s.trim())}</code></pre>`;
export const EX = (en, fr) => BOX('example', ['Worked example', 'Exemple corrigé'], P(en, fr));

export function partA() {
  return [
// ------------------------------------------------------------------------------------------------ 1
lesson(PRE, 1, {
  title: ['Bits, wires and buses: how the parts of a robot talk', 'Bits, fils et bus : comment les pièces d\'un robot se parlent'],
  time: 20,
  goal: ['why a robot is a network, how a number becomes bits, serial against parallel, the baud rate and the time of one bit, and the words used for every bus: synchronous, differential, half and full duplex, master and slave, protocol layers.', 'pourquoi un robot est un réseau, comment un nombre devient des bits, série contre parallèle, le débit en bauds et la durée d\'un bit, et les mots de tous les bus : synchrone, différentiel, semi-duplex et duplex intégral, maître et esclave, couches de protocole.'],
  body: [
    ONE('Inside a robot, sensors, boards and motor drives exchange numbers all the time; each number travels as bits, one after another on a few wires, following an agreement on speed, format and turn-taking: a protocol.', 'Dans un robot, capteurs, cartes et variateurs échangent des nombres en permanence ; chaque nombre voyage sous forme de bits, l\'un après l\'autre sur quelques fils, selon un accord sur la vitesse, le format et le tour de parole : un protocole.'),
    H4('1.1 Who talks to whom', '1.1 Qui parle à qui'),
    TABLE([['Link', 'Liaison'], ['What travels', 'Ce qui voyage'], ['How often', 'À quelle fréquence'], ['Usual bus', 'Bus habituel']], [
      [['IMU → microcontroller', 'IMU → microcontrôleur'], ['3 accelerations, 3 angular speeds (12 bytes)', '3 accélérations, 3 vitesses angulaires (12 octets)'], ['100 to 1000 times a second', '100 à 1000 fois par seconde'], 'I²C, SPI'],
      [['Joint encoder → microcontroller', 'Codeur d\'articulation → microcontrôleur'], ['one angle (2 bytes)', 'un angle (2 octets)'], ['up to 10 000 times a second', 'jusqu\'à 10 000 fois par seconde'], 'SPI'],
      [['Microcontroller ↔ motor drives', 'Microcontrôleur ↔ variateurs'], ['set-points, then speed, current, errors', 'consignes, puis vitesse, courant, erreurs'], ['1000 times a second', '1000 fois par seconde'], ['CAN, EtherCAT', 'CAN, EtherCAT']],
      [['Computer ↔ microcontroller', 'Ordinateur ↔ microcontrôleur'], ['commands, odometry, logs', 'commandes, odométrie, journaux'], ['10 to 100 times a second', '10 à 100 fois par seconde'], 'USB, UART'],
      [['PLC ↔ conveyor drive, gripper', 'Automate ↔ variateur de convoyeur, pince'], ['start, stop, speed, status', 'marche, arrêt, vitesse, état'], ['10 times a second', '10 fois par seconde'], ['Modbus (RS-485 or TCP)', 'Modbus (RS-485 ou TCP)']]
    ]),
    H4('1.2 From a number to bits', '1.2 D\'un nombre aux bits'),
    P('A <strong>bit</strong> is 0 or 1: on a wire, a LOW or a HIGH voltage. A <strong>byte</strong> is 8 bits, a number from 0 to 255. We often write bytes in <strong>hexadecimal</strong> (base 16, digits 0–9 then A–F): two hex digits = one byte, each digit = 4 bits. Text uses the <strong>ASCII</strong> code: the letter A is 65.',
      'Un <strong>bit</strong> vaut 0 ou 1 : sur un fil, une tension BASSE ou HAUTE. Un <strong>octet</strong> fait 8 bits, un nombre de 0 à 255. On écrit souvent les octets en <strong>hexadécimal</strong> (base 16, chiffres 0–9 puis A–F) : deux chiffres hexa = un octet, chaque chiffre = 4 bits. Le texte utilise le code <strong>ASCII</strong> : la lettre A vaut 65.'),
    EQ('A = 65 = 0x41 = 0100 0001₂ &emsp; (0x4 = 0100, 0x1 = 0001)'),
    P('A bigger number takes several bytes: a 16-bit encoder angle of 1500 is 0x05DC, sent as the two bytes 0x05 and 0xDC. Which one goes first (the <strong>byte order</strong>, or endianness) is part of the protocol: big-endian sends 0x05 first, little-endian 0xDC first.',
      'Un nombre plus grand prend plusieurs octets : un angle de codeur sur 16 bits de 1500 vaut 0x05DC, envoyé comme les deux octets 0x05 et 0xDC. Lequel part en premier (l\'<strong>ordre des octets</strong>, ou boutisme) fait partie du protocole : gros-boutiste (big-endian) envoie 0x05 d\'abord, petit-boutiste (little-endian) 0xDC d\'abord.'),
    H4('1.3 Serial or parallel, one way or two', '1.3 Série ou parallèle, un sens ou deux'),
    fig(F.duplex()),
    P('Robots use <strong>serial</strong> links almost everywhere: few wires, light cables through the joints, and long distances. The speed of a serial link is its <strong>bit rate</strong>, often called the <strong>baud rate</strong> (bits per second for the simple buses of this course). The time of one bit is its inverse.',
      'Les robots utilisent presque partout des liaisons <strong>série</strong> : peu de fils, des câbles légers à travers les articulations, et de grandes distances. La vitesse d\'une liaison série est son <strong>débit binaire</strong>, souvent appelé <strong>débit en bauds</strong> (bits par seconde pour les bus simples de ce cours). La durée d\'un bit est son inverse.'),
    EQ('T<sub>bit</sub> = 1 / baud &emsp;&emsp; T<sub>message</sub> = number of bits × T<sub>bit</sub>', 'T<sub>bit</sub> = 1 / débit &emsp;&emsp; T<sub>message</sub> = nombre de bits × T<sub>bit</sub>'),
    H4('1.4 The words of every bus', '1.4 Les mots de tous les bus'),
    TABLE([['Word', 'Mot'], ['Meaning', 'Sens'], ['Examples', 'Exemples']], [
      [['Synchronous', 'Synchrone'], ['a clock wire tells when to read each bit', 'un fil d\'horloge dit quand lire chaque bit'], 'I²C, SPI'],
      [['Asynchronous', 'Asynchrone'], ['no clock wire: both sides agree on the bit rate and resynchronise on edges', 'pas de fil d\'horloge : les deux côtés se mettent d\'accord sur le débit et se resynchronisent sur les fronts'], 'UART, CAN, RS-485'],
      [['Single-ended', 'Asymétrique (single-ended)'], ['one wire, measured against ground: simple, sensitive to noise', 'un fil, mesuré par rapport à la masse : simple, sensible au bruit'], 'UART TTL, I²C, SPI'],
      [['Differential', 'Différentiel'], ['two wires with opposite signals; the receiver reads the difference, so noise common to both cancels', 'deux fils aux signaux opposés ; le récepteur lit la différence, donc le bruit commun aux deux s\'annule'], 'CAN, RS-485, Ethernet, USB'],
      [['Point-to-point / bus', 'Point à point / bus'], ['two devices only, or many devices sharing the same wires (multidrop)', 'deux composants seulement, ou beaucoup de composants partageant les mêmes fils (multipoint)'], ['UART / I²C, CAN, RS-485', 'UART / I²C, CAN, RS-485']],
      [['Master-slave', 'Maître-esclave'], ['one master starts every exchange; slaves only answer (new names: controller and target, client and server)', 'un maître lance chaque échange ; les esclaves répondent seulement (nouveaux noms : contrôleur et cible, client et serveur)'], ['I²C, SPI, Modbus', 'I²C, SPI, Modbus']],
      [['Multi-master', 'Multi-maître'], ['any node may start talking; a rule decides who wins if two start together', 'tout nœud peut commencer à parler ; une règle décide qui gagne si deux commencent ensemble'], 'CAN']
    ]),
    P('Every protocol has <strong>layers</strong>. The <strong>physical layer</strong> says which voltages and wires (TTL, RS-485, CAN transceiver). The <strong>data link layer</strong> says how bits make a frame: start, address, data, error check. The <strong>application layer</strong> says what the numbers mean: “register 1 is the motor speed in rpm” (Modbus, CANopen). Many bugs are a mismatch in one layer only: right wires, wrong meaning.',
      'Chaque protocole a des <strong>couches</strong>. La <strong>couche physique</strong> dit quelles tensions et quels fils (TTL, RS-485, transceiver CAN). La <strong>couche liaison</strong> dit comment les bits forment une trame : début, adresse, données, contrôle d\'erreur. La <strong>couche application</strong> dit ce que veulent dire les nombres : « le registre 1 est la vitesse du moteur en tr/min » (Modbus, CANopen). Beaucoup de bugs sont un désaccord dans une seule couche : bons fils, mauvais sens.'),
    EX('A robot sends 20 bytes of state at 115 200 baud, with 10 bits per byte on the wire (lesson 2). One bit: 1 / 115 200 = <strong>8.68 µs</strong>. One byte: 86.8 µs. The 20 bytes: <strong>1.74 ms</strong>. A 1 kHz control loop has 1 ms per cycle: this link is too slow for it. Options: send fewer bytes, raise the baud rate (1 Mbaud → 0.2 ms), or use a faster bus.',
      'Un robot envoie 20 octets d\'état à 115 200 bauds, avec 10 bits par octet sur le fil (leçon 2). Un bit : 1 / 115 200 = <strong>8,68 µs</strong>. Un octet : 86,8 µs. Les 20 octets : <strong>1,74 ms</strong>. Une boucle de commande à 1 kHz a 1 ms par cycle : cette liaison est trop lente pour elle. Solutions : envoyer moins d\'octets, augmenter le débit (1 Mbaud → 0,2 ms), ou prendre un bus plus rapide.'),
    WIDGET('com-bits'),
    ESS([['A robot is a network: sensors, boards and drives exchange numbers as bits.', 'Un robot est un réseau : capteurs, cartes et variateurs échangent des nombres sous forme de bits.'],
      ['1 byte = 8 bits = 2 hex digits; A = 65 = 0x41.', '1 octet = 8 bits = 2 chiffres hexa ; A = 65 = 0x41.'],
      ['T<sub>bit</sub> = 1 / baud; the time of a message = its number of bits × T<sub>bit</sub>.', 'T<sub>bit</sub> = 1 / débit ; la durée d\'un message = son nombre de bits × T<sub>bit</sub>.'],
      ['Synchronous = a clock wire; differential = two opposite wires, robust to noise.', 'Synchrone = un fil d\'horloge ; différentiel = deux fils opposés, robuste au bruit.'],
      ['Physical, data link and application layers: check each one when a link fails.', 'Couches physique, liaison et application : vérifiez chacune quand une liaison ne marche pas.']])
  ],
  terms: [['bit, byte, hexadecimal', 'bit, octet, hexadécimal'], ['serial, parallel', 'série, parallèle'], ['baud rate, bit time', 'débit en bauds, durée d\'un bit'], ['synchronous, asynchronous', 'synchrone, asynchrone'], ['single-ended, differential', 'asymétrique, différentiel'], ['simplex, half duplex, full duplex', 'simplex, semi-duplex, duplex intégral'], ['master, slave', 'maître, esclave'], ['protocol, frame, layer', 'protocole, trame, couche'], ['byte order (endianness)', 'ordre des octets (boutisme)']],
  quiz: [['Why do robots prefer serial links to parallel ones?', 'Pourquoi les robots préfèrent-ils les liaisons série aux parallèles ?', 'Fewer wires through the joints and over long cables, and no skew between 8 wires.', 'Moins de fils à travers les articulations et sur de longs câbles, et pas de décalage entre 8 fils.'],
    ['What is the time of one bit at 1 Mbit/s?', 'Quelle est la durée d\'un bit à 1 Mbit/s ?', '1 µs.', '1 µs.'],
    ['Why is a differential pair robust to noise?', 'Pourquoi une paire différentielle est-elle robuste au bruit ?', 'Noise hits both wires almost equally; the receiver reads the difference, in which the noise cancels.', 'Le bruit touche les deux fils presque pareil ; le récepteur lit la différence, dans laquelle le bruit s\'annule.']]
}),
// ------------------------------------------------------------------------------------------------ 2
lesson(PRE, 2, {
  title: ['UART: the serial port, bit by bit', 'UART : le port série, bit par bit'],
  time: 25,
  goal: ['how to wire two UARTs, the frame (start bit, data least significant bit first, parity, stop bit), why both sides need the same baud rate and how much error is allowed, TTL and RS-232 levels, and how to send whole messages over a stream of bytes.', 'comment câbler deux UART, la trame (bit de start, données bit de poids faible en premier, parité, bit de stop), pourquoi les deux côtés ont besoin du même débit et quelle erreur est permise, les niveaux TTL et RS-232, et comment envoyer des messages entiers sur un flux d\'octets.'],
  body: [
    ONE('A UART sends bytes on one wire (TX) and receives on another (RX), with no clock: each byte is wrapped in a start bit 0 and a stop bit 1, and both sides must use the same baud rate and format.', 'Un UART envoie des octets sur un fil (TX) et reçoit sur un autre (RX), sans horloge : chaque octet est entouré d\'un bit de start 0 et d\'un bit de stop 1, et les deux côtés doivent utiliser le même débit et le même format.'),
    H4('2.1 Wiring', '2.1 Le câblage'),
    fig(F.uartWire()),
    P('UART means <em>Universal Asynchronous Receiver-Transmitter</em>: the block inside the microcontroller that turns bytes into a serial signal and back. It is <strong>full duplex</strong> and <strong>point-to-point</strong>: one TX talks to one RX. A USB-serial adapter (FTDI, CH340, CP2102) shows the UART of a board to a computer as a COM port (Windows) or /dev/ttyUSB0 (Linux).',
      'UART veut dire <em>Universal Asynchronous Receiver-Transmitter</em> : le bloc du microcontrôleur qui transforme des octets en signal série et inversement. Il est <strong>full duplex</strong> et <strong>point à point</strong> : un TX parle à un RX. Un adaptateur USB-série (FTDI, CH340, CP2102) montre l\'UART d\'une carte à un ordinateur comme un port COM (Windows) ou /dev/ttyUSB0 (Linux).'),
    TABLE([['Level', 'Niveau'], ['Logic 1 (and idle)', '1 logique (et repos)'], ['Logic 0', '0 logique'], ['Distance', 'Distance']], [
      [['TTL 5 V (Arduino Uno)', 'TTL 5 V (Arduino Uno)'], '5 V', '0 V', ['≈ 1 m', '≈ 1 m']],
      [['TTL 3.3 V (ESP32, Raspberry Pi, STM32)', 'TTL 3,3 V (ESP32, Raspberry Pi, STM32)'], '3.3 V', '0 V', ['≈ 1 m', '≈ 1 m']],
      [['RS-232 (old PC port, DB9)', 'RS-232 (ancien port PC, DB9)'], ['−3 to −15 V (inverted!)', '−3 à −15 V (inversé !)'], ['+3 to +15 V', '+3 à +15 V'], ['≈ 15 m', '≈ 15 m']],
      [['RS-485 (lesson 6)', 'RS-485 (leçon 6)'], ['A − B > +0.2 V', 'A − B > +0,2 V'], ['A − B < −0.2 V', 'A − B < −0,2 V'], ['up to 1200 m', 'jusqu\'à 1200 m']]
    ]),
    BOX('warn', ['Never connect directly', 'Ne branchez jamais directement'], P('A 5 V TX into a 3.3 V RX can damage it (use a level shifter or a divider), and an RS-232 port (±12 V) into a TTL pin destroys it (use a MAX232-type chip).', 'Un TX 5 V vers un RX 3,3 V peut l\'abîmer (utilisez un adaptateur de niveau ou un pont diviseur), et un port RS-232 (±12 V) sur une broche TTL la détruit (utilisez une puce de type MAX232).')),
    H4('2.2 The frame', '2.2 La trame'),
    OL([['<strong>Idle</strong>: the line rests HIGH.', '<strong>Repos</strong> : la ligne reste HAUTE.'],
      ['<strong>Start bit</strong>: one bit LOW. Its falling edge wakes the receiver up.', '<strong>Bit de start</strong> : un bit BAS. Son front descendant réveille le récepteur.'],
      ['<strong>Data</strong>: 5 to 9 bits (almost always 8), <strong>least significant bit first</strong>.', '<strong>Données</strong> : 5 à 9 bits (presque toujours 8), <strong>bit de poids faible en premier</strong>.'],
      ['<strong>Parity</strong> (optional): one bit that makes the number of 1s even (E) or odd (O).', '<strong>Parité</strong> (optionnelle) : un bit qui rend le nombre de 1 pair (E) ou impair (O).'],
      ['<strong>Stop bit(s)</strong>: 1 or 2 bits HIGH, so that the next start makes a new falling edge.', '<strong>Bit(s) de stop</strong> : 1 ou 2 bits HAUTS, pour que le prochain start fasse un nouveau front descendant.']]),
    P('The format is written like <strong>8N1</strong>: 8 data bits, No parity, 1 stop bit. That is 10 bits on the wire for 8 useful bits, so a UART carries at most baud / 10 bytes per second: 11 520 bytes/s at 115 200 baud. Modbus RTU uses 8E1 (11 bits).',
      'Le format s\'écrit comme <strong>8N1</strong> : 8 bits de données, pas (No) de parité, 1 bit de stop. Cela fait 10 bits sur le fil pour 8 bits utiles, donc un UART transporte au plus débit / 10 octets par seconde : 11 520 octets/s à 115 200 bauds. Modbus RTU utilise 8E1 (11 bits).'),
    H4('2.3 How the receiver reads without a clock', '2.3 Comment le récepteur lit sans horloge'),
    P('The receiver watches the line about 16 times per bit. On the falling edge of the start bit it starts a timer, then reads each bit <strong>in its middle</strong>: at 1.5, 2.5, 3.5 … bit times. If its clock runs a little fast or slow, the reading points drift; at the stop bit (9.5 bits after the edge in 8N1) the drift must stay below half a bit:',
      'Le récepteur regarde la ligne environ 16 fois par bit. Au front descendant du start il lance un chronomètre, puis lit chaque bit <strong>en son milieu</strong> : à 1,5, 2,5, 3,5 … durées de bit. Si son horloge va un peu vite ou lentement, les points de lecture glissent ; au bit de stop (9,5 bits après le front en 8N1) le glissement doit rester sous un demi-bit :'),
    EQ('9.5 × error < 0.5 &emsp;⇒&emsp; error < 5.3 % (both ends together; in practice keep each below 2 %)', '9,5 × erreur < 0,5 &emsp;⇒&emsp; erreur < 5,3 % (les deux bouts ensemble ; en pratique gardez chacun sous 2 %)'),
    EX('An Arduino Uno (16 MHz) cannot make exactly 115 200 baud: it divides its clock by a whole number and gets 117 647 baud, an error of +2.1 %. A board with an exact rate talks to it fine (2.1 % < 5 %), but two boards each off by 3 % in opposite directions (6 %) would not. Common rates: 9600, 19 200, 38 400, 57 600, 115 200, 1 000 000.',
      'Un Arduino Uno (16 MHz) ne peut pas faire exactement 115 200 bauds : il divise son horloge par un nombre entier et obtient 117 647 bauds, une erreur de +2,1 %. Une carte au débit exact lui parle sans problème (2,1 % < 5 %), mais deux cartes décalées chacune de 3 % en sens opposés (6 %) non. Débits courants : 9600, 19 200, 38 400, 57 600, 115 200, 1 000 000.'),
    WIDGET('com-uart'),
    H4('2.4 In code', '2.4 En code'),
    CODEB(`
// Arduino: echo every byte received, and print a line every second
void setup() { Serial.begin(115200); }          // 8N1 by default; Serial.begin(19200, SERIAL_8E1) for 8E1
void loop() {
  while (Serial.available()) Serial.write(Serial.read());
  static unsigned long t = 0;
  if (millis() - t > 1000) { t = millis(); Serial.println("alive"); }
}`),
    CODEB(`
# Python on the computer (pip install pyserial)
import serial
port = serial.Serial('/dev/ttyUSB0', 115200, timeout=1)   # 'COM3' on Windows
port.write(b'V 120\\n')                                    # a text command, one line
print(port.readline().decode().strip())`),
    H4('2.5 From bytes to messages', '2.5 Des octets aux messages'),
    P('A UART only carries a <strong>stream of bytes</strong>: it does not say where a message begins or ends. Two common solutions: <strong>text lines</strong> ending with a newline (easy to read, used by GPS modules: <code>$GPGGA,…*47</code>), or <strong>binary packets</strong> with a start byte, a length, the data and a checksum, so that the receiver can find the start again after a lost byte.',
      'Un UART ne transporte qu\'un <strong>flux d\'octets</strong> : il ne dit pas où un message commence ni où il finit. Deux solutions courantes : des <strong>lignes de texte</strong> terminées par un retour à la ligne (faciles à lire, utilisées par les modules GPS : <code>$GPGGA,…*47</code>), ou des <strong>paquets binaires</strong> avec un octet de début, une longueur, les données et une somme de contrôle, pour que le récepteur retrouve le début après un octet perdu.'),
    TABLE([['Byte', 'Octet'], ['0', '0'], ['1', '1'], ['2 … n+1', '2 … n+1'], ['n+2', 'n+2']], [[['Content', 'Contenu'], ['start 0xAA', 'début 0xAA'], ['length n', 'longueur n'], ['data', 'données'], ['checksum (sum of the data, modulo 256)', 'somme de contrôle (somme des données, modulo 256)']]]),
    ESS([['TX → RX crossed, common ground, same voltage level (or a level shifter).', 'TX → RX croisés, masse commune, même niveau de tension (ou un adaptateur).'],
      ['Frame: idle 1, start 0, data LSB first, optional parity, stop 1. 8N1 = 10 bits per byte.', 'Trame : repos 1, start 0, données poids faible d\'abord, parité optionnelle, stop 1. 8N1 = 10 bits par octet.'],
      ['Bytes per second ≈ baud / 10 (8N1).', 'Octets par seconde ≈ débit / 10 (8N1).'],
      ['Read in the middle of each bit: total baud error < ≈ 5 %.', 'Lecture au milieu de chaque bit : erreur de débit totale < ≈ 5 %.'],
      ['A UART carries bytes, not messages: add lines or packets with a checksum.', 'Un UART transporte des octets, pas des messages : ajoutez des lignes ou des paquets avec une somme de contrôle.']])
  ],
  terms: [['UART, TX, RX', 'UART, TX, RX'], ['start bit, stop bit', 'bit de start, bit de stop'], ['parity (even, odd)', 'parité (paire, impaire)'], ['8N1, 8E1', '8N1, 8E1'], ['LSB first', 'poids faible en premier'], ['TTL level, RS-232', 'niveau TTL, RS-232'], ['USB-serial adapter', 'adaptateur USB-série'], ['framing error', 'erreur de trame'], ['packet, checksum', 'paquet, somme de contrôle']],
  quiz: [['The letter “A” (0x41) is sent in 8N1. Write the 10 bits in the order they appear on the wire.', 'La lettre « A » (0x41) est envoyée en 8N1. Écrivez les 10 bits dans l\'ordre où ils apparaissent sur le fil.', '0 1000 0010 1: start, then 0x41 = 0100 0001 read from b0 to b7, then stop.', '0 1000 0010 1 : start, puis 0x41 = 0100 0001 lu de b0 à b7, puis stop.'],
    ['Why does a UART need a stop bit?', 'Pourquoi un UART a-t-il besoin d\'un bit de stop ?', 'To bring the line back HIGH, so that the next start bit makes a new falling edge to resynchronise on.', 'Pour remettre la ligne HAUTE, afin que le prochain start fasse un nouveau front descendant sur lequel se resynchroniser.'],
    ['You see garbage characters on the serial monitor. What do you check first?', 'Vous voyez des caractères bizarres sur le moniteur série. Que vérifiez-vous d\'abord ?', 'The baud rate (and format) on both sides, then TX/RX crossing, common ground and voltage levels.', 'Le débit (et le format) des deux côtés, puis le croisement TX/RX, la masse commune et les niveaux de tension.']]
}),
// ------------------------------------------------------------------------------------------------ 3
lesson(PRE, 3, {
  title: ['I²C: two wires, many chips', 'I²C : deux fils, beaucoup de puces'],
  time: 30,
  goal: ['how I²C connects many chips with only SDA and SCL, why it needs pull-up resistors and how to size them, the START, address, ACK and STOP of a transaction, how to read a register of an IMU, and how to fix the usual problems.', 'comment l\'I²C relie beaucoup de puces avec seulement SDA et SCL, pourquoi il faut des résistances de tirage et comment les dimensionner, le START, l\'adresse, l\'ACK et le STOP d\'une transaction, comment lire un registre d\'une IMU, et comment régler les problèmes habituels.'],
  body: [
    ONE('I²C shares two wires between a master and many chips: the master makes the clock on SCL, data go both ways on SDA, every chip has a 7-bit address, and the lines are only ever pulled LOW, never driven HIGH.', 'L\'I²C partage deux fils entre un maître et beaucoup de puces : le maître fait l\'horloge sur SCL, les données vont dans les deux sens sur SDA, chaque puce a une adresse de 7 bits, et les lignes sont seulement tirées à 0, jamais forcées à 1.'),
    fig(F.i2cWire()),
    H4('3.1 Open drain and pull-up resistors', '3.1 Drain ouvert et résistances de tirage'),
    P('Every chip on the bus has a transistor that can connect the line to ground (LOW) or let it go. When nobody pulls, a <strong>pull-up resistor</strong> brings the line back HIGH. So two chips can never fight (one HIGH, one LOW = a short circuit): LOW always wins. The price: the rise to HIGH is slow, because the resistor must charge the capacitance of the wires and pins.',
      'Chaque puce du bus a un transistor qui peut relier la ligne à la masse (BAS) ou la laisser libre. Quand personne ne tire, une <strong>résistance de tirage</strong> (pull-up) remet la ligne HAUTE. Donc deux puces ne peuvent jamais se battre (une HAUTE, une BASSE = un court-circuit) : le BAS gagne toujours. Le prix : la montée vers HAUT est lente, car la résistance doit charger la capacité des fils et des broches.'),
    EQ('t<sub>r</sub> ≈ 0.85 R C (30 % → 70 %) &emsp;&emsp; R<sub>min</sub> = (V<sub>DD</sub> − 0.4 V) / 3 mA', 't<sub>r</sub> ≈ 0,85 R C (30 % → 70 %) &emsp;&emsp; R<sub>min</sub> = (V<sub>DD</sub> − 0,4 V) / 3 mA'),
    TABLE([['Mode', 'Mode'], ['Clock', 'Horloge'], ['Rise time t<sub>r</sub> max', 'Temps de montée t<sub>r</sub> max'], ['Bus capacitance max', 'Capacité du bus max']], [
      [['Standard', 'Standard'], '100 kHz', '1000 ns', '400 pF'], [['Fast', 'Rapide (fast)'], '400 kHz', '300 ns', '400 pF'], [['Fast-mode Plus', 'Fast-mode Plus'], '1 MHz', '120 ns', '550 pF']
    ]),
    EX('3.3 V bus at 400 kHz, C = 200 pF. Largest R: 300 ns / (0.85 × 200 pF) = <strong>1.77 kΩ</strong>. Smallest R: (3.3 − 0.4) / 3 mA = <strong>0.97 kΩ</strong>. A 1.5 kΩ pull-up fits. The usual 4.7 kΩ would give t<sub>r</sub> = 0.8 µs: fine at 100 kHz, too slow at 400 kHz. Beware: many breakout boards already have pull-ups, and several in parallel make R too small.',
      'Bus 3,3 V à 400 kHz, C = 200 pF. R la plus grande : 300 ns / (0,85 × 200 pF) = <strong>1,77 kΩ</strong>. R la plus petite : (3,3 − 0,4) / 3 mA = <strong>0,97 kΩ</strong>. Une résistance de 1,5 kΩ convient. La 4,7 kΩ habituelle donnerait t<sub>r</sub> = 0,8 µs : bien à 100 kHz, trop lent à 400 kHz. Attention : beaucoup de petites cartes ont déjà des résistances de tirage, et plusieurs en parallèle rendent R trop petite.'),
    H4('3.2 A transaction', '3.2 Une transaction'),
    P('Rule: <strong>SDA changes only while SCL is LOW</strong>, and is read while SCL is HIGH. Two exceptions mark the edges of a transaction: SDA falling while SCL is HIGH is a <strong>START</strong>, SDA rising while SCL is HIGH is a <strong>STOP</strong>. Bytes go most significant bit first, and each byte is followed by a 9th bit, the <strong>acknowledge</strong>: the receiver pulls SDA LOW (ACK) to say “got it”, or leaves it HIGH (NACK).',
      'Règle : <strong>SDA ne change que quand SCL est BAS</strong>, et elle est lue quand SCL est HAUT. Deux exceptions marquent les bords d\'une transaction : SDA qui descend pendant que SCL est HAUT est un <strong>START</strong>, SDA qui monte pendant que SCL est HAUT est un <strong>STOP</strong>. Les octets partent bit de poids fort en premier, et chaque octet est suivi d\'un 9e bit, l\'<strong>acquittement</strong> : le récepteur tire SDA à 0 (ACK) pour dire « reçu », ou la laisse HAUTE (NACK).'),
    TABLE([['Step', 'Étape'], ['Write a register', 'Écrire un registre'], ['Read a register', 'Lire un registre']], [
      ['1', 'START', 'START'],
      ['2', ['address + W (0), ACK from the chip', 'adresse + W (0), ACK de la puce'], ['address + W (0), ACK', 'adresse + W (0), ACK']],
      ['3', ['register number, ACK', 'numéro du registre, ACK'], ['register number, ACK', 'numéro du registre, ACK']],
      ['4', ['data byte, ACK (more bytes go to the next registers)', 'octet de donnée, ACK (d\'autres octets vont aux registres suivants)'], ['repeated START, address + R (1), ACK', 'START répété, adresse + R (1), ACK']],
      ['5', 'STOP', ['the chip sends the data; the master ACKs each byte, NACKs the last, then STOP', 'la puce envoie les données ; le maître fait ACK à chaque octet, NACK au dernier, puis STOP']]
    ]),
    P('The address byte is the 7-bit address shifted left, plus the R/W bit: an MPU-6050 IMU at 0x68 gives 0xD0 to write and 0xD1 to read. Its pin AD0 changes the address to 0x69, so two IMUs can share a bus; for more identical chips, use an I²C multiplexer (TCA9548A).',
      'L\'octet d\'adresse est l\'adresse de 7 bits décalée à gauche, plus le bit R/W : une IMU MPU-6050 à 0x68 donne 0xD0 pour écrire et 0xD1 pour lire. Sa broche AD0 change l\'adresse en 0x69, donc deux IMU peuvent partager un bus ; pour plus de puces identiques, utilisez un multiplexeur I²C (TCA9548A).'),
    WIDGET('com-i2c'),
    H4('3.3 In code', '3.3 En code'),
    CODEB(`
#include <Wire.h>
const uint8_t IMU = 0x68;
void setup() {
  Serial.begin(115200);
  Wire.begin(); Wire.setClock(400000);           // fast mode
  Wire.beginTransmission(IMU); Wire.write(0x6B); Wire.write(0x00);  // PWR_MGMT_1 = 0: wake up
  if (Wire.endTransmission() != 0) Serial.println("no ACK: check wiring and address");
}
void loop() {
  Wire.beginTransmission(IMU); Wire.write(0x75);  // register WHO_AM_I
  Wire.endTransmission(false);                    // false = repeated START, keep the bus
  Wire.requestFrom(IMU, (uint8_t)1);
  if (Wire.available()) Serial.println(Wire.read(), HEX);   // prints 68
  delay(500);
}`),
    H4('3.4 When it does not work', '3.4 Quand ça ne marche pas'),
    UL([['<strong>Nothing answers</strong>: run an I²C scanner (it tries every address and lists the ACKs). No pull-ups, swapped SDA/SCL, or a wrong address (7-bit 0x68 is often written 0xD0 in 8-bit form in datasheets).', '<strong>Rien ne répond</strong> : lancez un scanner I²C (il essaie chaque adresse et liste les ACK). Pas de résistances de tirage, SDA/SCL inversées, ou mauvaise adresse (0x68 sur 7 bits est souvent écrit 0xD0 sur 8 bits dans les fiches techniques).'],
      ['<strong>The bus is stuck LOW</strong>: a chip was reset in the middle of a byte and still holds SDA. Send 9 clock pulses on SCL by hand, then a STOP.', '<strong>Le bus est bloqué à 0</strong> : une puce a été réinitialisée au milieu d\'un octet et tient encore SDA. Envoyez 9 coups d\'horloge sur SCL à la main, puis un STOP.'],
      ['<strong>Errors with long wires or motors nearby</strong>: I²C is made for a board, not a 2 m cable along a motor. Shorten, slow the clock, lower the pull-up, or use a differential bus.', '<strong>Des erreurs avec de longs fils ou des moteurs proches</strong> : l\'I²C est fait pour une carte, pas un câble de 2 m le long d\'un moteur. Raccourcissez, ralentissez l\'horloge, baissez la résistance de tirage, ou prenez un bus différentiel.'],
      ['<strong>A slow chip</strong> may hold SCL LOW to make the master wait (<em>clock stretching</em>); some masters (the Raspberry Pi) handle it badly.', '<strong>Une puce lente</strong> peut tenir SCL à 0 pour faire attendre le maître (<em>clock stretching</em>) ; certains maîtres (le Raspberry Pi) le gèrent mal.']]),
    ESS([['SDA (data) + SCL (clock from the master) + ground; up to ≈ 100 chips with 7-bit addresses.', 'SDA (données) + SCL (horloge du maître) + masse ; jusqu\'à ≈ 100 puces avec des adresses de 7 bits.'],
      ['Open drain + pull-ups: t<sub>r</sub> ≈ 0.85 R C must stay below 1000 ns (100 kHz) or 300 ns (400 kHz).', 'Drain ouvert + résistances de tirage : t<sub>r</sub> ≈ 0,85 R C doit rester sous 1000 ns (100 kHz) ou 300 ns (400 kHz).'],
      ['START, address + R/W, ACK, bytes MSB first with ACK, STOP. Read = write the register, repeated START, read.', 'START, adresse + R/W, ACK, octets poids fort d\'abord avec ACK, STOP. Lire = écrire le registre, START répété, lire.'],
      ['NACK after the address = nobody at that address.', 'NACK après l\'adresse = personne à cette adresse.'],
      ['Short distances only (a board, < 1 m).', 'Courtes distances seulement (une carte, < 1 m).']])
  ],
  terms: [['SDA, SCL', 'SDA, SCL'], ['open drain, pull-up resistor', 'drain ouvert, résistance de tirage'], ['7-bit address, R/W bit', 'adresse de 7 bits, bit R/W'], ['START, repeated START, STOP', 'START, START répété, STOP'], ['ACK, NACK', 'ACK, NACK'], ['register', 'registre'], ['rise time, bus capacitance', 'temps de montée, capacité du bus'], ['clock stretching', 'clock stretching (étirement d\'horloge)'], ['I²C scanner, multiplexer', 'scanner I²C, multiplexeur']],
  quiz: [['What is the write address byte of a chip at 7-bit address 0x3C?', 'Quel est l\'octet d\'adresse en écriture d\'une puce à l\'adresse 7 bits 0x3C ?', '0x3C × 2 + 0 = 0x78 (and 0x79 to read).', '0x3C × 2 + 0 = 0x78 (et 0x79 pour lire).'],
    ['Why can two I²C chips never create a short circuit on SDA?', 'Pourquoi deux puces I²C ne peuvent-elles jamais créer un court-circuit sur SDA ?', 'They can only pull the line LOW or release it; only the resistor pulls HIGH.', 'Elles peuvent seulement tirer la ligne à 0 ou la relâcher ; seule la résistance tire à 1.'],
    ['Your 4.7 kΩ pull-ups work at 100 kHz but not at 400 kHz. Why?', 'Vos résistances de 4,7 kΩ marchent à 100 kHz mais pas à 400 kHz. Pourquoi ?', 'The rise time 0.85 R C is too long for the 300 ns limit of fast mode: lower R (respecting 3 mA) or the capacitance.', 'Le temps de montée 0,85 R C est trop long pour la limite de 300 ns du mode rapide : baissez R (en respectant 3 mA) ou la capacité.']]
}),
// ------------------------------------------------------------------------------------------------ 4
lesson(PRE, 4, {
  title: ['SPI: four wires and a fast clock', 'SPI : quatre fils et une horloge rapide'],
  time: 25,
  goal: ['the four SPI wires and the chip select, why SPI is a ring of shift registers (to read you must send), the four modes set by CPOL and CPHA, how to read a magnetic encoder, and when to choose SPI rather than I²C.', 'les quatre fils du SPI et la sélection de composant, pourquoi le SPI est un anneau de registres à décalage (pour lire il faut envoyer), les quatre modes fixés par CPOL et CPHA, comment lire un codeur magnétique, et quand choisir le SPI plutôt que l\'I²C.'],
  body: [
    ONE('SPI uses a clock from the master, one data wire each way and one chip-select wire per device: no addresses, no acknowledge, push-pull outputs, so it runs at tens of MHz over short distances.', 'Le SPI utilise une horloge du maître, un fil de données dans chaque sens et un fil de sélection par composant : pas d\'adresse, pas d\'acquittement, des sorties push-pull, donc il tourne à des dizaines de MHz sur de courtes distances.'),
    fig(F.spiWire()),
    H4('4.1 The wires', '4.1 Les fils'),
    TABLE([['Wire', 'Fil'], ['Other names', 'Autres noms'], ['Driven by', 'Piloté par'], ['Role', 'Rôle']], [
      ['SCLK', 'SCK, CLK', ['master', 'maître'], ['the clock: one pulse per bit', 'l\'horloge : une impulsion par bit']],
      ['MOSI', 'COPI, SDO (master side), DIN', ['master', 'maître'], ['data from the master to the device', 'données du maître vers le composant']],
      ['MISO', 'CIPO, SDI (master side), DOUT', ['selected device', 'composant sélectionné'], ['data from the device to the master', 'données du composant vers le maître']],
      ['CS', 'SS, NSS, CE', ['master (one per device)', 'maître (un par composant)'], ['LOW = this device listens and talks', 'BAS = ce composant écoute et parle']]
    ]),
    P('Because the outputs are <strong>push-pull</strong> (they drive HIGH and LOW actively), the edges are sharp and SPI runs fast: 1 to 50 MHz. The cost: one more pin on the master for each device, and only a few tens of centimetres of wire.',
      'Comme les sorties sont <strong>push-pull</strong> (elles forcent activement HAUT et BAS), les fronts sont raides et le SPI va vite : 1 à 50 MHz. Le prix : une broche de plus sur le maître pour chaque composant, et seulement quelques dizaines de centimètres de fil.'),
    H4('4.2 A ring of shift registers', '4.2 Un anneau de registres à décalage'),
    P('Master and device each have an 8-bit shift register, joined in a ring by MOSI and MISO. At each clock pulse, both shift by one bit: one bit leaves the master while one bit arrives. After 8 pulses the two bytes have <strong>swapped</strong>. So SPI is always full duplex: to read a byte you must send one (often a dummy 0x00 or 0xFF), and every byte you send brings one back (often meaningless).',
      'Maître et composant ont chacun un registre à décalage de 8 bits, reliés en anneau par MOSI et MISO. À chaque coup d\'horloge, les deux décalent d\'un bit : un bit quitte le maître pendant qu\'un bit arrive. Après 8 coups les deux octets se sont <strong>échangés</strong>. Donc le SPI est toujours full duplex : pour lire un octet il faut en envoyer un (souvent un 0x00 ou 0xFF factice), et chaque octet envoyé en rapporte un (souvent sans intérêt).'),
    H4('4.3 The four modes', '4.3 Les quatre modes'),
    TABLE([['Mode', 'Mode'], ['CPOL (clock idle)', 'CPOL (repos de l\'horloge)'], ['CPHA', 'CPHA'], ['Data read on', 'Données lues sur'], ['Data change on', 'Données changent sur']], [
      ['0', ['0 (LOW)', '0 (BAS)'], '0', ['rising edge', 'front montant'], ['falling edge', 'front descendant']],
      ['1', ['0 (LOW)', '0 (BAS)'], '1', ['falling edge', 'front descendant'], ['rising edge', 'front montant']],
      ['2', ['1 (HIGH)', '1 (HAUT)'], '0', ['falling edge', 'front descendant'], ['rising edge', 'front montant']],
      ['3', ['1 (HIGH)', '1 (HAUT)'], '1', ['rising edge', 'front montant'], ['falling edge', 'front descendant']]
    ]),
    P('<strong>CPOL</strong> is the level of the clock at rest. <strong>CPHA = 0</strong>: data are read on the first (leading) edge of each pulse, so the first bit must be on the wire as soon as CS falls; <strong>CPHA = 1</strong>: data are read on the second (trailing) edge. The datasheet of each device gives its mode; the master must use the same one, or the bytes arrive shifted by one bit.',
      '<strong>CPOL</strong> est le niveau de l\'horloge au repos. <strong>CPHA = 0</strong> : les données sont lues sur le premier front (avant) de chaque impulsion, donc le premier bit doit être sur le fil dès que CS descend ; <strong>CPHA = 1</strong> : les données sont lues sur le second front (arrière). La fiche technique de chaque composant donne son mode ; le maître doit utiliser le même, sinon les octets arrivent décalés d\'un bit.'),
    WIDGET('com-spi'),
    H4('4.4 Reading a magnetic encoder', '4.4 Lire un codeur magnétique'),
    P('Robot joints often use a magnetic absolute encoder such as the AS5047P: a magnet on the shaft, a chip in front of it giving a 14-bit angle (16 384 steps per turn) over SPI, mode 1, up to 10 MHz. One 16-bit exchange sends the read command 0xFFFF (read the angle register 0x3FFF); the angle comes back in the next exchange.',
      'Les articulations de robots utilisent souvent un codeur absolu magnétique comme l\'AS5047P : un aimant sur l\'arbre, une puce en face qui donne un angle sur 14 bits (16 384 pas par tour) en SPI, mode 1, jusqu\'à 10 MHz. Un échange de 16 bits envoie la commande de lecture 0xFFFF (lire le registre d\'angle 0x3FFF) ; l\'angle revient à l\'échange suivant.'),
    CODEB(`
#include <SPI.h>
const int CS = 10;
SPISettings enc(1000000, MSBFIRST, SPI_MODE1);   // 1 MHz, MSB first, mode 1
uint16_t xfer(uint16_t out) {
  SPI.beginTransaction(enc); digitalWrite(CS, LOW);
  uint16_t in = SPI.transfer16(out);
  digitalWrite(CS, HIGH); SPI.endTransaction();
  return in;
}
void setup() { Serial.begin(115200); pinMode(CS, OUTPUT); digitalWrite(CS, HIGH); SPI.begin(); }
void loop() {
  xfer(0xFFFF);                                  // ask for the angle
  uint16_t raw = xfer(0xFFFF) & 0x3FFF;          // the answer comes now: 14 bits
  Serial.println(raw * 360.0 / 16384.0);         // degrees
  delay(10);
}`),
    EX('The encoder returns 0x1555 after masking. 0x1555 = 5461. Angle = 5461 × 360 / 16 384 = <strong>120.0°</strong>. Resolution: 360 / 16 384 = 0.022° per step. At 10 MHz the 16 bits take 1.6 µs: the joint can be read at 100 kHz if needed.',
      'Le codeur renvoie 0x1555 après masquage. 0x1555 = 5461. Angle = 5461 × 360 / 16 384 = <strong>120,0°</strong>. Résolution : 360 / 16 384 = 0,022° par pas. À 10 MHz les 16 bits prennent 1,6 µs : l\'articulation peut être lue à 100 kHz si besoin.'),
    H4('4.5 SPI or I²C?', '4.5 SPI ou I²C ?'),
    TABLE([['', ''], ['I²C', 'I²C'], ['SPI', 'SPI']], [
      [['Wires', 'Fils'], ['2 for all the devices', '2 pour tous les composants'], ['3 + one CS per device', '3 + un CS par composant']],
      [['Speed', 'Vitesse'], ['0.1 to 1 Mbit/s', '0,1 à 1 Mbit/s'], ['1 to 50 Mbit/s', '1 à 50 Mbit/s']],
      [['Addressing', 'Adressage'], ['7-bit address in the frame', 'adresse de 7 bits dans la trame'], ['a wire (CS)', 'un fil (CS)']],
      [['Knows if the device is there', 'Sait si le composant est là'], ['yes (ACK)', 'oui (ACK)'], ['no (a missing device reads as 0x00 or 0xFF)', 'non (un composant absent se lit 0x00 ou 0xFF)']],
      [['Duplex', 'Duplex'], ['half', 'semi'], ['full', 'intégral']],
      [['Typical use', 'Usage typique'], ['slow sensors, configuration, small screens', 'capteurs lents, configuration, petits écrans'], ['encoders, fast ADCs, IMUs at high rate, displays, SD cards', 'codeurs, convertisseurs A/N rapides, IMU à haute fréquence, écrans, cartes SD']]
    ]),
    ESS([['SCLK, MOSI, MISO shared; one CS (active LOW) per device.', 'SCLK, MOSI, MISO partagés ; un CS (actif à 0) par composant.'],
      ['A ring of shift registers: each bit sent brings one bit back; to read, send a dummy byte.', 'Un anneau de registres à décalage : chaque bit envoyé en rapporte un ; pour lire, envoyez un octet factice.'],
      ['Modes 0–3 = CPOL (idle level) + CPHA (read on the first or second edge); same mode on both sides.', 'Modes 0–3 = CPOL (niveau de repos) + CPHA (lecture au premier ou au second front) ; même mode des deux côtés.'],
      ['Fast (MHz), push-pull, but short distances and no acknowledge.', 'Rapide (MHz), push-pull, mais courtes distances et pas d\'acquittement.']])
  ],
  terms: [['SCLK, MOSI, MISO, CS', 'SCLK, MOSI, MISO, CS'], ['chip select (active LOW)', 'sélection de composant (active à 0)'], ['shift register', 'registre à décalage'], ['CPOL, CPHA, SPI mode', 'CPOL, CPHA, mode SPI'], ['leading edge, trailing edge', 'front avant, front arrière'], ['push-pull output', 'sortie push-pull'], ['dummy byte', 'octet factice'], ['absolute magnetic encoder', 'codeur magnétique absolu']],
  quiz: [['How many clock pulses does it take to read one byte from an SPI device?', 'Combien de coups d\'horloge faut-il pour lire un octet d\'un composant SPI ?', '8, during which the master also sends 8 bits (a dummy byte if it has nothing to say).', '8, pendant lesquels le maître envoie aussi 8 bits (un octet factice s\'il n\'a rien à dire).'],
    ['An SPI bus has 4 devices. How many wires leave the master (without ground)?', 'Un bus SPI a 4 composants. Combien de fils partent du maître (sans la masse) ?', '3 shared + 4 CS = 7.', '3 partagés + 4 CS = 7.'],
    ['You read 0x00 from a device whatever happens. Name two causes.', 'Vous lisez 0x00 d\'un composant quoi qu\'il arrive. Donnez deux causes.', 'CS never goes LOW (wrong pin), MISO not connected, the device not powered, or a wrong mode.', 'CS ne descend jamais (mauvaise broche), MISO non branché, le composant non alimenté, ou un mauvais mode.']]
})
  ];
}
