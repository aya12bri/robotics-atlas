// Robot communication — the exercises of each lesson, with detailed solutions (rule used, where it is, steps, answer).
import { EXREG, SX } from '../lib.mjs';
const W = (n, en, fr) => [`lesson ${n} — ${en}`, `leçon ${n} — ${fr}`];

// built when the course is built (after the dictionary is reset), so that every text of the solutions is translated
export function loadEx() {
EXREG['com-1'] = [
  { lv: 1, q: ['Write the byte 0xB6 in binary.', 'Écrivez l\'octet 0xB6 en binaire.'],
    mcq: [['1011 0110', '1011 0110', 1], ['1101 0110', '1101 0110'], ['1011 1100', '1011 1100'], ['0110 1011', '0110 1011']],
    sol: ['1011 0110', '1011 0110'],
    sx: SX({ rule: ['each hex digit is 4 bits: B = 1011, 6 = 0110', 'chaque chiffre hexa vaut 4 bits : B = 1011, 6 = 0110'], where: W(1, '1.2 From a number to bits', '1.2 D\'un nombre aux bits'),
      steps: [['B = 11 = 8 + 2 + 1 → 1011.', 'B = 11 = 8 + 2 + 1 → 1011.'], ['6 = 4 + 2 → 0110.', '6 = 4 + 2 → 0110.'], ['Put them side by side: 1011 0110 (= 182).', 'Mettez-les côte à côte : 1011 0110 (= 182).']],
      ans: ['<b>A</b>: 1011 0110', '<b>A</b> : 1011 0110'] }) },
  { lv: 1, q: ['What is the time of one bit at 19 200 baud, in µs?', 'Quelle est la durée d\'un bit à 19 200 bauds, en µs ?'],
    num: { ans: 52.08, tol: 0.1, unit: 'µs' }, sol: ['52.1 µs', '52,1 µs'],
    sx: SX({ rule: ['T<sub>bit</sub> = 1 / baud', 'T<sub>bit</sub> = 1 / débit'], where: W(1, '1.3 (formula)', '1.3 (formule)'),
      steps: [['1 / 19 200 = 0.0000521 s.', '1 / 19 200 = 0,0000521 s.'], ['× 10⁶ → 52.1 µs.', '× 10⁶ → 52,1 µs.']],
      ans: ['<b>≈ 52.1 µs</b>', '<b>≈ 52,1 µs</b>'] }) },
  { lv: 2, q: ['A robot must send 12 bytes every 2 ms over a UART in 8N1 (10 bits per byte on the wire). What is the smallest baud rate that fits, in baud?', 'Un robot doit envoyer 12 octets toutes les 2 ms sur un UART en 8N1 (10 bits par octet sur le fil). Quel est le plus petit débit qui convient, en bauds ?'],
    num: { ans: 60000, tol: 100, unit: 'baud' }, sol: ['60 000 baud (take 115 200)', '60 000 bauds (prenez 115 200)'],
    hint: ['Count the bits to send, then divide by the time you have.', 'Comptez les bits à envoyer, puis divisez par le temps disponible.'],
    sx: SX({ rule: ['baud ≥ bits / time', 'débit ≥ bits / temps'], where: W(1, '1.3 and the worked example', '1.3 et l\'exemple corrigé'),
      steps: [['Bits: 12 × 10 = 120 bits.', 'Bits : 12 × 10 = 120 bits.'], ['120 bits in 2 ms → 120 / 0.002 = 60 000 bit/s.', '120 bits en 2 ms → 120 / 0,002 = 60 000 bit/s.'], ['The next standard rate above is 115 200 baud (57 600 is too low).', 'Le débit standard juste au-dessus est 115 200 bauds (57 600 est trop bas).']],
      ans: ['<b>60 000 baud</b> minimum: use 115 200', '<b>60 000 bauds</b> minimum : utilisez 115 200'] }) }
];

EXREG['com-2'] = [
  { lv: 1, q: ['In 8E1, how many bits are on the wire for one byte?', 'En 8E1, combien de bits y a-t-il sur le fil pour un octet ?'],
    num: { ans: 11, tol: 0, unit: '' }, sol: ['11', '11'],
    sx: SX({ rule: ['start + data + parity + stop', 'start + données + parité + stop'], where: W(2, '2.2 The frame', '2.2 La trame'),
      steps: [['1 start + 8 data + 1 parity (E = even) + 1 stop.', '1 start + 8 données + 1 parité (E = paire) + 1 stop.'], ['= 11 bits for 8 useful bits.', '= 11 bits pour 8 bits utiles.']],
      ans: ['<b>11 bits</b>', '<b>11 bits</b>'] }) },
  { lv: 2, q: ['The character “5” (0x35 = 0011 0101) is sent in 8E1. What is the parity bit?', 'Le caractère « 5 » (0x35 = 0011 0101) est envoyé en 8E1. Que vaut le bit de parité ?'],
    mcq: [['0', '0', 1], ['1', '1']],
    sol: ['0', '0'],
    sx: SX({ rule: ['even parity: the total number of 1s (data + parity) is even', 'parité paire : le nombre total de 1 (données + parité) est pair'], where: W(2, '2.2 The frame', '2.2 La trame'),
      steps: [['0011 0101 has four 1s.', '0011 0101 contient quatre 1.'], ['Four is already even, so the parity bit is 0.', 'Quatre est déjà pair, donc le bit de parité vaut 0.']],
      ans: ['<b>0</b>', '<b>0</b>'] }) },
  { lv: 3, q: ['A receiver is 4 % slow compared with the sender, in 8N1. How far from the middle (in bit times) does it read the stop bit?', 'Un récepteur est 4 % plus lent que l\'émetteur, en 8N1. À quelle distance du milieu (en durées de bit) lit-il le bit de stop ?'],
    num: { ans: 0.38, tol: 0.02, unit: 'bit' }, sol: ['0.38 bit: still inside the stop bit', '0,38 bit : encore dans le bit de stop'],
    hint: ['The stop bit is read 9.5 bit times after the falling edge.', 'Le bit de stop est lu 9,5 durées de bit après le front descendant.'],
    sx: SX({ rule: ['drift = 9.5 × error; it must stay below 0.5 bit', 'glissement = 9,5 × erreur ; il doit rester sous 0,5 bit'], where: W(2, '2.3 How the receiver reads', '2.3 Comment le récepteur lit'),
      steps: [['9.5 × 0.04 = 0.38 bit.', '9,5 × 0,04 = 0,38 bit.'], ['0.38 < 0.5: the reading point is still inside the stop bit, so the byte is decoded correctly — but with little margin left for noise.', '0,38 < 0,5 : le point de lecture est encore dans le bit de stop, donc l\'octet est bien décodé — mais avec peu de marge pour le bruit.']],
      ans: ['<b>0.38 bit</b>: it works, barely', '<b>0,38 bit</b> : ça marche, de justesse'] }) }
];

EXREG['com-3'] = [
  { lv: 1, q: ['A barometer has the 7-bit address 0x76. What byte does the master send to READ from it?', 'Un baromètre a l\'adresse 7 bits 0x76. Quel octet le maître envoie-t-il pour le LIRE ?'],
    mcq: [['0x76', '0x76'], ['0xEC', '0xEC'], ['0xED', '0xED', 1], ['0x77', '0x77']],
    sol: ['0xED', '0xED'],
    sx: SX({ rule: ['address byte = address × 2 + R/W (read = 1)', 'octet d\'adresse = adresse × 2 + R/W (lecture = 1)'], where: W(3, '3.2 A transaction', '3.2 Une transaction'),
      steps: [['0x76 × 2 = 0xEC (shift left by one bit).', '0x76 × 2 = 0xEC (décalage d\'un bit à gauche).'], ['+ 1 for read → 0xED.', '+ 1 pour lire → 0xED.']],
      ans: ['<b>C</b>: 0xED', '<b>C</b> : 0xED'] }) },
  { lv: 2, q: ['An I²C bus has C = 150 pF and must run at 400 kHz (t<sub>r</sub> ≤ 300 ns). What is the largest pull-up resistor, in kΩ?', 'Un bus I²C a C = 150 pF et doit tourner à 400 kHz (t<sub>r</sub> ≤ 300 ns). Quelle est la plus grande résistance de tirage, en kΩ ?'],
    num: { ans: 2.35, tol: 0.05, unit: 'kΩ' }, sol: ['2.35 kΩ (take 2.2 kΩ)', '2,35 kΩ (prenez 2,2 kΩ)'],
    sx: SX({ rule: ['t<sub>r</sub> ≈ 0.85 R C ≤ 300 ns', 't<sub>r</sub> ≈ 0,85 R C ≤ 300 ns'], where: W(3, '3.1 Open drain and pull-up resistors', '3.1 Drain ouvert et résistances de tirage'),
      steps: [['R ≤ 300 ns / (0.85 × 150 pF).', 'R ≤ 300 ns / (0,85 × 150 pF).'], ['= 300 × 10⁻⁹ / 127.5 × 10⁻¹² = 2353 Ω.', '= 300 × 10⁻⁹ / 127,5 × 10⁻¹² = 2353 Ω.'], ['Check the current with 2.2 kΩ at 3.3 V: 2.9 / 2.2 = 1.3 mA < 3 mA ✓.', 'Vérifiez le courant avec 2,2 kΩ sous 3,3 V : 2,9 / 2,2 = 1,3 mA < 3 mA ✓.']],
      ans: ['<b>≈ 2.35 kΩ</b>: a standard 2.2 kΩ fits', '<b>≈ 2,35 kΩ</b> : une 2,2 kΩ standard convient'] }) },
  { lv: 2, q: ['The master sends START, 0xD0, and the 9th bit stays HIGH. What does it mean?', 'Le maître envoie START, 0xD0, et le 9e bit reste HAUT. Qu\'est-ce que ça veut dire ?'],
    mcq: [['The IMU acknowledged and waits for the register number', 'L\'IMU a acquitté et attend le numéro de registre'], ['No chip has the address 0x68 on this bus (NACK)', 'Aucune puce n\'a l\'adresse 0x68 sur ce bus (NACK)', 1], ['The master wants to read', 'Le maître veut lire'], ['The bus is stuck LOW', 'Le bus est bloqué à 0']],
    sol: ['NACK: nobody at 0x68', 'NACK : personne à 0x68'],
    sx: SX({ rule: ['ACK = the receiver pulls SDA LOW on the 9th clock; HIGH = NACK', 'ACK = le récepteur tire SDA à 0 au 9e coup d\'horloge ; HAUT = NACK'], where: W(3, '3.2 and 3.4', '3.2 et 3.4'),
      steps: [['0xD0 = 0x68 × 2 + 0: write to address 0x68.', '0xD0 = 0x68 × 2 + 0 : écrire à l\'adresse 0x68.'], ['SDA stayed HIGH: nobody pulled it, so nobody has that address (or it is unpowered, or the wires are wrong).', 'SDA est restée HAUTE : personne ne l\'a tirée, donc personne n\'a cette adresse (ou elle n\'est pas alimentée, ou les fils sont faux).']],
      ans: ['<b>B</b>: NACK, no chip at 0x68', '<b>B</b> : NACK, aucune puce à 0x68'] }) }
];

EXREG['com-4'] = [
  { lv: 1, q: ['A device datasheet says: “clock idle HIGH, data sampled on the rising edge”. Which SPI mode?', 'Une fiche technique dit : « horloge au repos HAUTE, données lues sur le front montant ». Quel mode SPI ?'],
    mcq: [['Mode 0', 'Mode 0'], ['Mode 1', 'Mode 1'], ['Mode 2', 'Mode 2'], ['Mode 3', 'Mode 3', 1]],
    sol: ['Mode 3', 'Mode 3'],
    sx: SX({ rule: ['CPOL = idle level; with CPOL = 1 the first edge is falling, so reading on the rising (second) edge means CPHA = 1', 'CPOL = niveau de repos ; avec CPOL = 1 le premier front est descendant, donc lire sur le front montant (le second) veut dire CPHA = 1'], where: W(4, '4.3 The four modes (table)', '4.3 Les quatre modes (tableau)'),
      steps: [['Idle HIGH → CPOL = 1.', 'Repos HAUT → CPOL = 1.'], ['Each pulse goes HIGH → LOW (leading) → HIGH (trailing, rising). Read on the trailing edge → CPHA = 1.', 'Chaque impulsion va HAUT → BAS (avant) → HAUT (arrière, montant). Lecture sur le front arrière → CPHA = 1.'], ['CPOL 1, CPHA 1 = mode 3.', 'CPOL 1, CPHA 1 = mode 3.']],
      ans: ['<b>D</b>: mode 3', '<b>D</b> : mode 3'] }) },
  { lv: 2, q: ['An AS5047P encoder (14 bits) returns 0x2AAA after masking. What is the angle, in degrees?', 'Un codeur AS5047P (14 bits) renvoie 0x2AAA après masquage. Quel est l\'angle, en degrés ?'],
    num: { ans: 240, tol: 0.1, unit: '°' }, sol: ['240°', '240°'],
    sx: SX({ rule: ['angle = value × 360 / 2¹⁴', 'angle = valeur × 360 / 2¹⁴'], where: W(4, '4.4 Reading a magnetic encoder', '4.4 Lire un codeur magnétique'),
      steps: [['0x2AAA = 2 × 4096 + 10 × 256 + 10 × 16 + 10 = 10 922.', '0x2AAA = 2 × 4096 + 10 × 256 + 10 × 16 + 10 = 10 922.'], ['10 922 × 360 / 16 384 = 239.99 ≈ 240°.', '10 922 × 360 / 16 384 = 239,99 ≈ 240°.']],
      ans: ['<b>≈ 240°</b>', '<b>≈ 240°</b>'] }) },
  { lv: 2, q: ['SPI at 8 MHz. How long does it take to read 6 bytes from an IMU (plus 1 command byte), in µs?', 'SPI à 8 MHz. Combien de temps faut-il pour lire 6 octets d\'une IMU (plus 1 octet de commande), en µs ?'],
    num: { ans: 7, tol: 0.05, unit: 'µs' }, sol: ['7 µs', '7 µs'],
    sx: SX({ rule: ['1 bit per clock pulse; time = bits / frequency', '1 bit par coup d\'horloge ; temps = bits / fréquence'], where: W(4, '4.2 A ring of shift registers', '4.2 Un anneau de registres à décalage'),
      steps: [['7 bytes × 8 = 56 clock pulses.', '7 octets × 8 = 56 coups d\'horloge.'], ['56 / 8 MHz = 7 µs (plus a little time for CS).', '56 / 8 MHz = 7 µs (plus un peu de temps pour CS).'], ['The same 6 bytes over I²C at 400 kHz take about 250 µs.', 'Les mêmes 6 octets en I²C à 400 kHz prennent environ 250 µs.']],
      ans: ['<b>7 µs</b>', '<b>7 µs</b>'] }) }
];

EXREG['com-5'] = [
  { lv: 1, q: ['Three nodes start a frame at the same time with IDs 0x210, 0x20F and 0x300. Which one wins?', 'Trois nœuds commencent une trame en même temps avec les ID 0x210, 0x20F et 0x300. Lequel gagne ?'],
    mcq: [['0x210', '0x210'], ['0x20F', '0x20F', 1], ['0x300', '0x300'], ['none: the frames collide', 'aucun : les trames se heurtent']],
    sol: ['0x20F', '0x20F'],
    sx: SX({ rule: ['the lowest identifier wins the arbitration (dominant 0 beats recessive 1)', 'le plus petit identifiant gagne l\'arbitrage (0 dominant bat 1 récessif)'], where: W(5, '5.3 Arbitration', '5.3 L\'arbitrage'),
      steps: [['In binary (11 bits): 0x210 = 010 0001 0000, 0x20F = 010 0000 1111, 0x300 = 011 0000 0000.', 'En binaire (11 bits) : 0x210 = 010 0001 0000, 0x20F = 010 0000 1111, 0x300 = 011 0000 0000.'], ['Bit 9: 0x300 sends 1, the others 0 → 0x300 drops out.', 'Bit 9 : 0x300 envoie 1, les autres 0 → 0x300 abandonne.'], ['Bit 4: 0x210 sends 1, 0x20F sends 0 → 0x20F wins.', 'Bit 4 : 0x210 envoie 1, 0x20F envoie 0 → 0x20F gagne.']],
      ans: ['<b>B</b>: 0x20F, the lowest', '<b>B</b> : 0x20F, le plus petit'] }) },
  { lv: 2, q: ['The bits 1 1 1 1 1 1 0 0 0 0 0 0 are to be sent (inside a CAN frame, after a 0). How many stuff bits are added?', 'Les bits 1 1 1 1 1 1 0 0 0 0 0 0 doivent être envoyés (dans une trame CAN, après un 0). Combien de bits de bourrage sont ajoutés ?'],
    num: { ans: 2, tol: 0, unit: '' }, sol: ['2', '2'],
    hint: ['After 5 equal bits, add one opposite bit; it counts in the next run.', 'Après 5 bits égaux, ajoutez un bit opposé ; il compte dans la série suivante.'],
    sx: SX({ rule: ['after 5 identical bits, insert one opposite bit', 'après 5 bits identiques, insérer un bit opposé'], where: W(5, '5.2 The frame', '5.2 La trame'),
      steps: [['1 1 1 1 1 → stuff 0 → the 6th 1 starts a new run: (0) 1.', '1 1 1 1 1 → bourrage 0 → le 6e 1 commence une nouvelle série : (0) 1.'], ['Then 0 0 0 0 0 → stuff 1 → the 6th 0 follows.', 'Puis 0 0 0 0 0 → bourrage 1 → le 6e 0 suit.'], ['On the wire: 11111<b>0</b>1 00000<b>1</b>0: 2 stuff bits.', 'Sur le fil : 11111<b>0</b>1 00000<b>1</b>0 : 2 bits de bourrage.']],
      ans: ['<b>2</b> stuff bits', '<b>2</b> bits de bourrage'] }) },
  { lv: 3, q: ['A CAN bus at 500 kbit/s carries 4 drives, each sending one 8-byte frame (≈ 130 bits) every 1 ms, plus the master sending 4 frames of the same size every 1 ms. What is the bus load, in %?', 'Un bus CAN à 500 kbit/s porte 4 variateurs, chacun envoyant une trame de 8 octets (≈ 130 bits) toutes les 1 ms, plus le maître qui envoie 4 trames de même taille toutes les 1 ms. Quelle est la charge du bus, en % ?'],
    num: { ans: 208, tol: 1, unit: '%' }, sol: ['208 %: impossible', '208 % : impossible'],
    sx: SX({ rule: ['load = frames/s × bits/frame ÷ bit rate', 'charge = trames/s × bits/trame ÷ débit'], where: W(8, '8.2 The bus load', '8.2 La charge du bus'),
      steps: [['Frames per second: 8 × 1000 = 8000.', 'Trames par seconde : 8 × 1000 = 8000.'], ['Bits per second: 8000 × 130 = 1 040 000.', 'Bits par seconde : 8000 × 130 = 1 040 000.'], ['Load: 1 040 000 / 500 000 = 2.08 → 208 %: the bus cannot carry it. Use 1 Mbit/s and pack the data, or lower the rate.', 'Charge : 1 040 000 / 500 000 = 2,08 → 208 % : le bus ne peut pas le porter. Passez à 1 Mbit/s et groupez les données, ou baissez la fréquence.']],
      ans: ['<b>208 %</b>: too much', '<b>208 %</b> : trop'] }) }
];

EXREG['com-6'] = [
  { lv: 1, q: ['A datasheet lists the speed set-point as holding register 40011. What address goes in the Modbus frame?', 'Une fiche technique donne la consigne de vitesse au registre de maintien 40011. Quelle adresse met-on dans la trame Modbus ?'],
    num: { ans: 10, tol: 0, unit: '' }, sol: ['10 (0x000A)', '10 (0x000A)'],
    sx: SX({ rule: ['4xxxx numbering starts at 40001 = address 0', 'la numérotation 4xxxx commence à 40001 = adresse 0'], where: W(6, '6.2 The off-by-one trap', '6.2 Le piège du décalage de un'),
      steps: [['40011 − 40001 = 10.', '40011 − 40001 = 10.'], ['In the frame: 00 0A.', 'Dans la trame : 00 0A.']],
      ans: ['<b>10</b> (0x000A)', '<b>10</b> (0x000A)'] }) },
  { lv: 2, q: ['Answer received: 03 03 04 05 D9 00 EB 48 8B. The second register is a current in units of 0.01 A. What is the current, in A?', 'Réponse reçue : 03 03 04 05 D9 00 EB 48 8B. Le second registre est un courant en unités de 0,01 A. Quel est le courant, en A ?'],
    num: { ans: 2.35, tol: 0.001, unit: 'A' }, sol: ['2.35 A', '2,35 A'],
    sx: SX({ rule: ['after address, function and byte count come the registers, high byte first', 'après adresse, fonction et nombre d\'octets viennent les registres, octet haut d\'abord'], where: W(6, '6.4 The RTU frame (table)', '6.4 La trame RTU (tableau)'),
      steps: [['03 = slave, 03 = function, 04 = 4 data bytes.', '03 = esclave, 03 = fonction, 04 = 4 octets de données.'], ['First register 05 D9 = 1497; second 00 EB = 235.', 'Premier registre 05 D9 = 1497 ; second 00 EB = 235.'], ['235 × 0.01 = 2.35 A. The last two bytes 48 8B are the CRC.', '235 × 0,01 = 2,35 A. Les deux derniers octets 48 8B sont le CRC.']],
      ans: ['<b>2.35 A</b>', '<b>2,35 A</b>'] }) },
  { lv: 2, q: ['Which request writes the value 1500 into holding register address 0 of slave 3?', 'Quelle requête écrit la valeur 1500 dans le registre de maintien d\'adresse 0 de l\'esclave 3 ?'],
    mcq: [['03 06 00 00 05 DC 8A E1', '03 06 00 00 05 DC 8A E1', 1], ['03 03 00 00 05 DC 8A E1', '03 03 00 00 05 DC 8A E1'], ['06 03 00 00 05 DC 8A E1', '06 03 00 00 05 DC 8A E1'], ['03 06 00 00 DC 05 8A E1', '03 06 00 00 DC 05 8A E1']],
    sol: ['03 06 00 00 05 DC 8A E1', '03 06 00 00 05 DC 8A E1'],
    sx: SX({ rule: ['address, function 06, register (2 bytes), value (2 bytes, high first), CRC (low first)', 'adresse, fonction 06, registre (2 octets), valeur (2 octets, haut d\'abord), CRC (bas d\'abord)'], where: W(6, '6.3 and 6.4', '6.3 et 6.4'),
      steps: [['Slave first: 03; then the function: 06 (write one register).', 'L\'esclave d\'abord : 03 ; puis la fonction : 06 (écrire un registre).'], ['Register 0: 00 00. Value 1500 = 0x05DC: 05 DC (big-endian).', 'Registre 0 : 00 00. Valeur 1500 = 0x05DC : 05 DC (gros-boutiste).'], ['B reads (function 03), C swaps address and function, D swaps the value bytes.', 'B lit (fonction 03), C échange adresse et fonction, D échange les octets de la valeur.']],
      ans: ['<b>A</b>', '<b>A</b>'] }) }
];

EXREG['com-7'] = [
  { lv: 1, q: ['Message 1001, generator 1011 (CRC of 3 bits). Compute the CRC.', 'Message 1001, générateur 1011 (CRC de 3 bits). Calculez le CRC.'],
    mcq: [['110', '110', 1], ['011', '011'], ['001', '001'], ['000', '000']],
    sol: ['110', '110'],
    hint: ['Append 3 zeros, then XOR 1011 under each leading 1.', 'Ajoutez 3 zéros, puis faites le XOR de 1011 sous chaque 1 de tête.'],
    sx: SX({ rule: ['CRC = remainder of (message followed by n zeros) divided by the generator, with XOR', 'CRC = reste de (message suivi de n zéros) divisé par le générateur, avec le XOR'], where: W(7, '7.2, worked example', '7.2, exemple corrigé'),
      steps: [['1001 000.', '1001 000.'], ['1001 ⊕ 1011 = 0010 → 0010 000 → next leading 1: 1000 ⊕ 1011 = 0011 → 0000 110.', '1001 ⊕ 1011 = 0010 → 0010 000 → 1 de tête suivant : 1000 ⊕ 1011 = 0011 → 0000 110.'], ['Remainder 110: the sender sends 1001 110.', 'Reste 110 : l\'émetteur envoie 1001 110.']],
      ans: ['<b>A</b>: 110', '<b>A</b> : 110'] }) },
  { lv: 2, q: ['Bytes 0x12 and 0x34 are swapped by an error. Which check sees it?', 'Les octets 0x12 et 0x34 sont échangés par une erreur. Quel contrôle le voit ?'],
    mcq: [['Parity per byte', 'Parité par octet'], ['Sum of the bytes', 'Somme des octets'], ['CRC', 'CRC', 1], ['None of them', 'Aucun']],
    sol: ['CRC', 'CRC'],
    sx: SX({ rule: ['parity and sum do not depend on the order of the bytes; the CRC does', 'la parité et la somme ne dépendent pas de l\'ordre des octets ; le CRC si'], where: W(7, '7.2 Detecting errors (table)', '7.2 Détecter les erreurs (tableau)'),
      steps: [['Each byte keeps its own bits: each parity stays the same.', 'Chaque octet garde ses bits : chaque parité reste la même.'], ['0x12 + 0x34 = 0x34 + 0x12: the sum is the same.', '0x12 + 0x34 = 0x34 + 0x12 : la somme est la même.'], ['In a CRC each bit is weighted by its position: the remainder changes.', 'Dans un CRC chaque bit est pondéré par sa position : le reste change.']],
      ans: ['<b>C</b>: only the CRC', '<b>C</b> : seulement le CRC'] }) },
  { lv: 2, q: ['A drive receives a set-point every 2 ms. Its watchdog must stop the motor after 5 messages in a row are missing. What timeout do you set, in ms?', 'Un variateur reçoit une consigne toutes les 2 ms. Son chien de garde doit arrêter le moteur après 5 messages manquants de suite. Quel délai réglez-vous, en ms ?'],
    num: { ans: 10, tol: 0, unit: 'ms' }, sol: ['10 ms', '10 ms'],
    sx: SX({ rule: ['timeout = number of missed periods × period', 'délai = nombre de périodes manquées × période'], where: W(7, '7.3 When the link fails', '7.3 Quand la liaison tombe'),
      steps: [['5 × 2 ms = 10 ms.', '5 × 2 ms = 10 ms.'], ['Too short and noise stops the robot for nothing; too long and the robot keeps moving blind.', 'Trop court et le bruit arrête le robot pour rien ; trop long et le robot continue à l\'aveugle.']],
      ans: ['<b>10 ms</b>', '<b>10 ms</b>'] }) }
];

EXREG['com-8'] = [
  { lv: 1, q: ['A conveyor drive is 300 m from the PLC, in a factory, and is read 10 times a second. Which bus?', 'Un variateur de convoyeur est à 300 m de l\'automate, en usine, et lu 10 fois par seconde. Quel bus ?'],
    mcq: [['I²C', 'I²C'], ['SPI', 'SPI'], ['RS-485 with Modbus RTU', 'RS-485 avec Modbus RTU', 1], ['UART TTL', 'UART TTL']],
    sol: ['RS-485 / Modbus RTU', 'RS-485 / Modbus RTU'],
    sx: SX({ rule: ['long distance + noise → differential bus; slow rate → RS-485 is enough', 'grande distance + bruit → bus différentiel ; débit faible → le RS-485 suffit'], where: W(8, '8.1 The buses side by side', '8.1 Les bus côte à côte'),
      steps: [['I²C, SPI and TTL UART stop at about 1 m.', 'L\'I²C, le SPI et l\'UART TTL s\'arrêtent vers 1 m.'], ['RS-485 goes to 1200 m at 100 kbit/s, and Modbus is the usual language of drives and PLCs.', 'Le RS-485 va jusqu\'à 1200 m à 100 kbit/s, et Modbus est la langue habituelle des variateurs et des automates.']],
      ans: ['<b>C</b>: RS-485 / Modbus RTU (CAN at 125 kbit/s would also work)', '<b>C</b> : RS-485 / Modbus RTU (le CAN à 125 kbit/s marcherait aussi)'] }) },
  { lv: 2, q: ['A 1 Mbit/s CAN bus carries 3000 frames per second of 120 bits. What is the bus load, in %?', 'Un bus CAN à 1 Mbit/s porte 3000 trames par seconde de 120 bits. Quelle est la charge du bus, en % ?'],
    num: { ans: 36, tol: 0.5, unit: '%' }, sol: ['36 %', '36 %'],
    sx: SX({ rule: ['load = frames/s × bits/frame ÷ bit rate', 'charge = trames/s × bits/trame ÷ débit'], where: W(8, '8.2 The bus load', '8.2 La charge du bus'),
      steps: [['3000 × 120 = 360 000 bit/s.', '3000 × 120 = 360 000 bit/s.'], ['360 000 / 1 000 000 = 0.36 → 36 %: comfortable.', '360 000 / 1 000 000 = 0,36 → 36 % : confortable.']],
      ans: ['<b>36 %</b>', '<b>36 %</b>'] }) },
  { lv: 3, q: ['A new CAN link does not work. Put the checks in a good order: (a) logic analyser on the wires, (b) 60 Ω between H and L power off, (c) compare a decoded value with the datasheet, (d) CAN_H = CAN_L ≈ 2.5 V at idle.', 'Une nouvelle liaison CAN ne marche pas. Mettez les vérifications dans un bon ordre : (a) analyseur logique sur les fils, (b) 60 Ω entre H et L hors tension, (c) comparer une valeur décodée avec la fiche technique, (d) CAN_H = CAN_L ≈ 2,5 V au repos.'],
    mcq: [['b, d, a, c', 'b, d, a, c', 1], ['c, a, d, b', 'c, a, d, b'], ['a, b, c, d', 'a, b, c, d'], ['d, c, b, a', 'd, c, b, a']],
    sol: ['b, d, a, c', 'b, d, a, c'],
    sx: SX({ rule: ['debug bottom-up: wires, levels, signals, meaning', 'déboguer de bas en haut : fils, niveaux, signaux, sens'], where: W(8, '8.4 Bring up a link: a method', '8.4 Mettre en route une liaison : une méthode'),
      steps: [['(b) power off: resistances and continuity.', '(b) hors tension : résistances et continuité.'], ['(d) power on: idle levels.', '(d) sous tension : niveaux de repos.'], ['(a) the frames on the wires, decoded.', '(a) les trames sur les fils, décodées.'], ['(c) only then the meaning of the values.', '(c) seulement ensuite le sens des valeurs.']],
      ans: ['<b>A</b>: b, d, a, c', '<b>A</b> : b, d, a, c'] }) }
];
}
