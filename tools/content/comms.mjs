// Course — Robot communication: UART, I²C, SPI, CAN and Modbus, with the signals drawn bit by bit (labs in learn-com-widgets.js).
import { tx, P, BOX, TABLE } from '../lib.mjs';
import { loadEx } from './com-ex.mjs';
import { partA } from './com-a.mjs';
import { partB } from './com-b.mjs';

export const meta = { script: ['learn-com-widgets.js', 'learn-mobile-widgets.js'] };
export function build() {
  loadEx();
  const head = {
    title: tx('Robot communication: UART, I²C, SPI, CAN and Modbus', 'Communication des robots : UART, I²C, SPI, CAN et Modbus'),
    lead: tx('How the sensors, boards and motor drives of a robot talk to each other: bits and frames, the serial port, I²C and SPI on the board, the CAN bus between motors, RS-485 and Modbus in industry, errors and CRCs, and how to choose and debug the network of a real robot. Every bus is drawn on a logic analyser, bit by bit, and you can step through each frame.',
      'Comment les capteurs, les cartes et les variateurs d\'un robot se parlent : bits et trames, le port série, l\'I²C et le SPI sur la carte, le bus CAN entre les moteurs, le RS-485 et Modbus dans l\'industrie, les erreurs et les CRC, et comment choisir et déboguer le réseau d\'un vrai robot. Chaque bus est dessiné sur un analyseur logique, bit par bit, et vous pouvez avancer dans chaque trame pas à pas.'),
    intro: BOX('idea', ['How to use this course', 'Comment suivre ce cours'],
      P('Each lesson gives the idea in one sentence, then the wiring, the frame and a worked example with real numbers, then a lab: press ▶ to send a frame one bit at a time and read what each bit means, change the settings to break the link on purpose, and meet the challenge. Only prerequisite: the electronics course (voltage, a microcontroller pin, an Arduino sketch).',
        'Chaque leçon donne l\'idée en une phrase, puis le câblage, la trame et un exemple corrigé avec de vrais nombres, puis un labo : appuyez sur ▶ pour envoyer une trame un bit à la fois et lire ce que veut dire chaque bit, changez les réglages pour casser la liaison exprès, et relevez le défi. Seul prérequis : le cours d\'électronique (tension, broche de microcontrôleur, programme Arduino).')),
    glossTitle: tx('Glossary', 'Glossaire'),
    glossIntro: tx('All the words of the course in one place.', 'Tous les mots du cours au même endroit.'),
    gloss: TABLE([['Term', 'Terme'], ['Meaning', 'Sens']], [
      [['Baud rate', 'Débit en bauds'], ['Number of bits per second on a serial line; one bit lasts 1 / baud.', 'Nombre de bits par seconde sur une ligne série ; un bit dure 1 / débit.']],
      [['Frame', 'Trame'], ['A complete unit sent on a bus: start, address or identifier, data, error check, end.', 'Une unité complète envoyée sur un bus : début, adresse ou identifiant, données, contrôle d\'erreur, fin.']],
      [['UART', 'UART'], ['Asynchronous serial port: TX and RX, start bit 0, data LSB first, optional parity, stop bit 1.', 'Port série asynchrone : TX et RX, bit de start 0, données poids faible d\'abord, parité optionnelle, bit de stop 1.']],
      [['8N1', '8N1'], ['UART format: 8 data bits, no parity, 1 stop bit (10 bits per byte on the wire).', 'Format UART : 8 bits de données, pas de parité, 1 bit de stop (10 bits par octet sur le fil).']],
      [['I²C', 'I²C'], ['Two-wire bus (SDA, SCL) with pull-up resistors, 7-bit addresses and an ACK after every byte.', 'Bus à deux fils (SDA, SCL) avec résistances de tirage, adresses de 7 bits et un ACK après chaque octet.']],
      [['Pull-up resistor', 'Résistance de tirage'], ['A resistor that brings an open-drain line back HIGH when nobody pulls it LOW.', 'Une résistance qui remet une ligne à drain ouvert à l\'état HAUT quand personne ne la tire à 0.']],
      [['ACK, NACK', 'ACK, NACK'], ['Acknowledge: the receiver pulls SDA LOW on the 9th clock; NACK: it leaves it HIGH.', 'Acquittement : le récepteur tire SDA à 0 au 9e coup d\'horloge ; NACK : il la laisse HAUTE.']],
      [['SPI', 'SPI'], ['Four-wire synchronous bus (SCLK, MOSI, MISO, CS), full duplex, MHz speeds, short distances.', 'Bus synchrone à quatre fils (SCLK, MOSI, MISO, CS), full duplex, vitesses en MHz, courtes distances.']],
      [['CPOL, CPHA', 'CPOL, CPHA'], ['The SPI mode: idle level of the clock, and the edge where data are read.', 'Le mode SPI : niveau de repos de l\'horloge, et front où les données sont lues.']],
      [['CAN bus', 'Bus CAN'], ['Differential multi-master bus with identifiers, bitwise arbitration, CRC and automatic retries.', 'Bus différentiel multi-maître avec identifiants, arbitrage bit à bit, CRC et renvois automatiques.']],
      [['Dominant, recessive', 'Dominant, récessif'], ['On CAN, 0 (dominant) overrides 1 (recessive) when nodes send together.', 'En CAN, le 0 (dominant) l\'emporte sur le 1 (récessif) quand des nœuds émettent ensemble.']],
      [['Bit stuffing', 'Bourrage de bits'], ['After 5 equal bits, CAN inserts one opposite bit to keep an edge for synchronisation.', 'Après 5 bits égaux, le CAN insère un bit opposé pour garder un front de synchronisation.']],
      [['Termination', 'Terminaison'], ['120 Ω resistors at both ends of a CAN or RS-485 line, against reflections.', 'Résistances de 120 Ω aux deux bouts d\'une ligne CAN ou RS-485, contre les réflexions.']],
      [['RS-485', 'RS-485'], ['Differential physical layer for UART frames: up to 1200 m and 32 devices, half duplex on two wires.', 'Couche physique différentielle pour trames UART : jusqu\'à 1200 m et 32 composants, semi-duplex sur deux fils.']],
      [['Modbus', 'Modbus'], ['Master-slave protocol to read and write coils and 16-bit registers (RTU on serial lines, TCP on Ethernet).', 'Protocole maître-esclave pour lire et écrire des bobines et des registres de 16 bits (RTU sur ligne série, TCP sur Ethernet).']],
      [['Holding register', 'Registre de maintien'], ['A 16-bit Modbus value that can be read and written (4xxxx).', 'Une valeur Modbus de 16 bits qu\'on peut lire et écrire (4xxxx).']],
      [['CRC', 'CRC'], ['Cyclic redundancy check: remainder of a division with XOR, used to detect errors.', 'Contrôle de redondance cyclique : reste d\'une division avec XOR, utilisé pour détecter les erreurs.']],
      [['Bus load', 'Charge du bus'], ['Share of the time a bus is busy: frames/s × bits/frame ÷ bit rate.', 'Part du temps où un bus est occupé : trames/s × bits/trame ÷ débit.']],
      [['EtherCAT', 'EtherCAT'], ['Industrial Ethernet where one frame passes through every drive, read and written on the fly.', 'Ethernet industriel où une trame traverse chaque variateur, lue et écrite au vol.']],
      [['Logic analyser', 'Analyseur logique'], ['A tool that records digital signals and decodes the bytes of UART, I²C, SPI or CAN.', 'Un outil qui enregistre des signaux numériques et décode les octets UART, I²C, SPI ou CAN.']]
    ]),
    finish: {
      h: tx('You can now read every bit that travels in a robot!', 'Vous savez maintenant lire chaque bit qui circule dans un robot !'),
      p: tx('Next: the dynamics and control course uses these links to close the loops of the motors, and the ROS 2 course carries the messages up to the computer.', 'Ensuite : le cours de dynamique et commande utilise ces liaisons pour fermer les boucles des moteurs, et le cours ROS 2 fait monter les messages jusqu\'à l\'ordinateur.'),
      next: ['learn-control.html', tx('Go to the control course →', 'Aller au cours de commande →')],
      back: tx('Home page', 'Page d\'accueil')
    }
  };
  return { head, lessons: [...partA(), ...partB()] };
}
