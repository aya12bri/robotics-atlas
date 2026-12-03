// Course — Industrial networks: PROFIBUS, Ethernet and switching, PROFINET, redundancy, OPC UA and MQTT, EtherNet/IP, EtherCAT, security (labs in learn-net-widgets.js).
import { tx, P, BOX, TABLE } from '../lib.mjs';
import { loadEx } from './net-ex.mjs';
import { partA } from './net-a.mjs';
import { partB } from './net-b.mjs';

export const meta = { script: ['learn-net-widgets.js', 'learn-mobile-widgets.js'] };
export function build() {
  loadEx();
  const head = {
    title: tx('Industrial networks: PROFIBUS, PROFINET, switching and OPC UA', 'Réseaux industriels : PROFIBUS, PROFINET, commutation et OPC UA'),
    lead: tx('How the PLCs, drives, robots and supervision of a plant talk to each other: the automation pyramid, PROFIBUS DP and PA, Ethernet and IP for automation people, how a switch works and what VLANs are for, PROFINET with its device names, update time and watchdog, rings and MRP, industrial cabling, OPC UA and MQTT up to the cloud, EtherNet/IP, EtherCAT and Modbus TCP, cybersecurity and diagnostics. Five live labs: poll a PROFIBUS segment, teach a switch, pull a PROFINET cable, cut a ring and subscribe to OPC UA data.',
      'Comment les automates, variateurs, robots et la supervision d\'une usine se parlent : la pyramide de l\'automatisation, PROFIBUS DP et PA, Ethernet et IP pour les automaticiens, comment fonctionne un switch et à quoi servent les VLAN, PROFINET avec ses noms d\'appareils, son temps de rafraîchissement et son chien de garde, les anneaux et MRP, le câblage industriel, OPC UA et MQTT jusqu\'au cloud, EtherNet/IP, EtherCAT et Modbus TCP, la cybersécurité et le diagnostic. Cinq labos en direct : scruter un segment PROFIBUS, faire apprendre un switch, arracher un câble PROFINET, couper un anneau et s\'abonner à des données OPC UA.'),
    intro: BOX('idea', ['How to use this course', 'Comment suivre ce cours'],
      P('Each lesson gives the idea in one sentence, then the real settings (addresses, ports, times, file types) of Siemens, Rockwell, Beckhoff and the others, a worked example from a plant, and a lab or a table to keep. Prerequisites: the industrial automation course (PLC, I/O, cycle) and, for the bits and frames, the communication course (UART, RS-485, Modbus RTU).',
        'Chaque leçon donne l\'idée en une phrase, puis les réglages réels (adresses, ports, temps, types de fichiers) de Siemens, Rockwell, Beckhoff et des autres, un exemple corrigé tiré d\'une usine, et un labo ou un tableau à garder. Prérequis : le cours d\'automatismes industriels (automate, E/S, cycle) et, pour les bits et les trames, le cours de communication (UART, RS-485, Modbus RTU).')),
    glossTitle: tx('Glossary', 'Glossaire'),
    glossIntro: tx('All the words of the course in one place.', 'Tous les mots du cours au même endroit.'),
    gloss: TABLE([['Term', 'Terme'], ['Meaning', 'Sens']], [
      [['Fieldbus', 'Bus de terrain'], ['A serial network between a PLC and its sensors, drives and remote I/O (PROFIBUS, CAN, Modbus RTU).', 'Un réseau série entre un automate et ses capteurs, variateurs et E/S déportées (PROFIBUS, CAN, Modbus RTU).']],
      [['Cyclic data', 'Données cycliques'], ['I/O data sent again and again at a fixed rate.', 'Données d\'E/S envoyées encore et encore à un rythme fixe.']],
      [['Jitter', 'Gigue'], ['The variation of the delivery time from one cycle to the next.', 'La variation du temps de livraison d\'un cycle à l\'autre.']],
      [['GSD / GSDML / EDS / ESI', 'GSD / GSDML / EDS / ESI'], ['Device description files of PROFIBUS, PROFINET, EtherNet/IP and EtherCAT.', 'Fichiers de description d\'appareil de PROFIBUS, PROFINET, EtherNet/IP et EtherCAT.']],
      [['Termination', 'Terminaison'], ['Resistors at both ends of an RS-485 bus against reflections.', 'Résistances aux deux bouts d\'un bus RS-485 contre les réflexions.']],
      [['MAC address', 'adresse MAC'], ['48-bit hardware address of a network port.', 'Adresse matérielle de 48 bits d\'un port réseau.']],
      [['Subnet mask', 'Masque de sous-réseau'], ['Says which part of an IP address is the network (255.255.255.0 = /24).', 'Dit quelle partie d\'une adresse IP est le réseau (255.255.255.0 = /24).']],
      [['Port (TCP/UDP)', 'Port (TCP/UDP)'], ['Number that picks the service in a device: 502 Modbus, 4840 OPC UA.', 'Numéro qui choisit le service dans un appareil : 502 Modbus, 4840 OPC UA.']],
      [['Switch', 'Switch (commutateur)'], ['Device that learns MAC addresses and forwards each frame to the right port.', 'Appareil qui apprend les adresses MAC et retransmet chaque trame vers le bon port.']],
      [['Flooding', 'Inondation'], ['Copying a frame with an unknown destination, or a broadcast, to every port.', 'Copier une trame à destination inconnue, ou un broadcast, sur tous les ports.']],
      [['VLAN', 'VLAN'], ['A logical network inside a switch (IEEE 802.1Q), with a priority field.', 'Un réseau logique dans un switch (IEEE 802.1Q), avec un champ de priorité.']],
      [['Device name (PROFINET)', 'Nom d\'appareil (PROFINET)'], ['The name by which the controller finds a device (DCP) and gives it its IP.', 'Le nom par lequel le contrôleur trouve un appareil (DCP) et lui donne son IP.']],
      [['Update time', 'Temps de rafraîchissement'], ['The period of the cyclic PROFINET exchange.', 'La période de l\'échange cyclique PROFINET.']],
      [['Watchdog time', 'Temps de chien de garde'], ['Update time × factor; without data for that long, outputs go to their safe value.', 'Rafraîchissement × facteur ; sans données pendant ce temps, les sorties passent à leur valeur sûre.']],
      [['MRP', 'MRP'], ['Media Redundancy Protocol: a ring with a manager that blocks one port; recovery ≤ 200 ms.', 'Media Redundancy Protocol : un anneau avec un gestionnaire qui bloque un port ; reconstruction ≤ 200 ms.']],
      [['OPC UA', 'OPC UA'], ['Secure client/server standard to browse, read, write and subscribe to machine data.', 'Norme client/serveur sécurisée pour parcourir, lire, écrire et s\'abonner aux données des machines.']],
      [['Subscription', 'Abonnement'], ['OPC UA mechanism where the server sends only changes, at a publishing interval.', 'Mécanisme OPC UA où le serveur n\'envoie que les changements, à un intervalle de publication.']],
      [['MQTT', 'MQTT'], ['Light publish/subscribe protocol through a broker, with topics and QoS.', 'Protocole léger de publication/abonnement par un broker, avec topics et QoS.']],
      [['RPI', 'RPI'], ['Requested packet interval: the I/O period of an EtherNet/IP connection.', 'Requested packet interval : la période d\'E/S d\'une connexion EtherNet/IP.']],
      [['Processing on the fly', 'Traitement à la volée'], ['EtherCAT: each slave reads and writes the passing frame in hardware.', 'EtherCAT : chaque esclave lit et écrit la trame qui passe, en matériel.']],
      [['IEC 62443', 'CEI 62443'], ['Standard for the cybersecurity of industrial systems: zones, conduits, security levels.', 'Norme de cybersécurité des systèmes industriels : zones, conduits, niveaux de sécurité.']],
      [['DMZ', 'DMZ'], ['Buffer zone between office and plant networks, where shared servers live.', 'Zone tampon entre les réseaux du bureau et de l\'usine, où vivent les serveurs partagés.']]
    ]),
    finish: {
      h: tx('You can now design, configure and debug the network of a plant!', 'Vous savez maintenant concevoir, configurer et dépanner le réseau d\'une usine !'),
      p: tx('Next: put it into practice with the automation projects, or go back to the communication course to see every bit of RS-485 and Modbus on a logic analyser.', 'Ensuite : mettez-le en pratique avec les projets d\'automatisme, ou revenez au cours de communication pour voir chaque bit du RS-485 et de Modbus sur un analyseur logique.'),
      next: ['automation.html', tx('Go to the automation projects →', 'Aller aux projets d\'automatisme →')],
      back: tx('Home page', 'Page d\'accueil')
    }
  };
  return { head, lessons: [...partA(), ...partB()] };
}
