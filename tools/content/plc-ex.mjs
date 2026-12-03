// Industrial automation — the exercises of each lesson, with detailed solutions (rule used, where it is, steps, answer).
import { EXREG, SX } from '../lib.mjs';
const W = (n, en, fr) => [`lesson ${n} — ${en}`, `leçon ${n} — ${fr}`];

export function loadEx() {
EXREG['plc-1'] = [
  { lv: 1, q: ['In which order does a PLC run its cycle?', 'Dans quel ordre un automate exécute-t-il son cycle ?'],
    mcq: [['read inputs → run the program → write outputs', 'lire les entrées → exécuter le programme → écrire les sorties', 1], ['run the program → read inputs → write outputs', 'exécuter le programme → lire les entrées → écrire les sorties'], ['each input is read when the program needs it', 'chaque entrée est lue quand le programme en a besoin'], ['write outputs → run the program → read inputs', 'écrire les sorties → exécuter le programme → lire les entrées']],
    sol: ['read, execute, write', 'lire, exécuter, écrire'],
    sx: SX({ rule: ['the process image is filled at the start of the cycle and copied out at the end', 'la mémoire image est remplie au début du cycle et recopiée à la fin'], where: W(1, '1.3 The scan cycle', '1.3 Le cycle automate'),
      steps: [['The inputs are copied into the PII.', 'Les entrées sont copiées dans la MIE.'], ['The program uses only that copy and writes the PIQ.', 'Le programme n\'utilise que cette copie et écrit la MIS.'], ['The PIQ is copied to the outputs.', 'La MIS est copiée vers les sorties.']],
      ans: ['<b>A</b>', '<b>A</b>'] }) },
  { lv: 2, q: ['Cycle time 8 ms, input filter 3 ms, transistor output 0.1 ms. Worst-case response time, in ms?', 'Temps de cycle 8 ms, filtre d\'entrée 3 ms, sortie transistor 0,1 ms. Temps de réponse au pire, en ms ?'],
    num: { ans: 19.1, tol: 0.2, unit: 'ms' }, sol: ['19.1 ms', '19,1 ms'],
    sx: SX({ rule: ['filter + 2 × cycle + output delay', 'filtre + 2 × cycle + retard de sortie'], where: W(1, '1.3 (formula)', '1.3 (formule)'),
      steps: [['The input changes just after a read: it waits almost one cycle to be read, then one more cycle to be written.', 'L\'entrée change juste après une lecture : elle attend presque un cycle pour être lue, puis encore un cycle pour être écrite.'], ['3 + 2 × 8 + 0.1 = 19.1 ms.', '3 + 2 × 8 + 0,1 = 19,1 ms.']],
      ans: ['<b>19.1 ms</b>', '<b>19,1 ms</b>'] }) },
  { lv: 3, q: ['A cam gives a 4 ms pulse every 50 ms. The cycle time is 10 ms. Which solution is right?', 'Une came donne une impulsion de 4 ms toutes les 50 ms. Le temps de cycle est de 10 ms. Quelle solution est la bonne ?'],
    mcq: [['Wire the cam to a fast counter (HSC) or a hardware interrupt input', 'Câbler la came sur un compteur rapide (HSC) ou une entrée d\'interruption', 1], ['Increase the input filter to 20 ms', 'Augmenter le filtre d\'entrée à 20 ms'], ['Use a rising edge –|P|– in the main program', 'Utiliser un front montant –|P|– dans le programme principal'], ['Nothing: the PLC sees every pulse', 'Rien : l\'automate voit toutes les impulsions']],
    sol: ['fast counter or interrupt', 'compteur rapide ou interruption'],
    sx: SX({ rule: ['a pulse shorter than the cycle can fall between two reads', 'une impulsion plus courte que le cycle peut tomber entre deux lectures'], where: W(1, '1.3 and the worked example', '1.3 et l\'exemple corrigé'),
      steps: [['4 ms < 10 ms: some pulses are never in the image.', '4 ms < 10 ms : certaines impulsions ne sont jamais dans l\'image.'], ['An edge only detects what was read: it does not help. A longer filter would erase the pulse.', 'Un front ne détecte que ce qui a été lu : il n\'aide pas. Un filtre plus long effacerait l\'impulsion.'], ['A fast counter counts in hardware, an interrupt runs a small program at once.', 'Un compteur rapide compte en matériel, une interruption exécute un petit programme tout de suite.']],
      ans: ['<b>A</b>', '<b>A</b>'] }) }
];

EXREG['plc-2'] = [
  { lv: 1, q: ['You wire a PNP sensor. Where does the common 1M of the inputs go?', 'Vous câblez un capteur PNP. Où va le commun 1M des entrées ?'],
    mcq: [['to 0 V', 'au 0 V', 1], ['to +24 V', 'au +24 V'], ['to the earth (PE)', 'à la terre (PE)'], ['it stays unconnected', 'il reste non raccordé']],
    sol: ['0 V', '0 V'],
    sx: SX({ rule: ['the sensor and the common must be on opposite polarities', 'le capteur et le commun doivent être sur des polarités opposées'], where: W(2, '2.1 A digital input', '2.1 Une entrée TOR'),
      steps: [['A PNP output gives +24 V when active.', 'Une sortie PNP donne +24 V quand elle est active.'], ['For a current to flow through the input, the other side must be at 0 V.', 'Pour qu\'un courant traverse l\'entrée, l\'autre côté doit être au 0 V.']],
      ans: ['<b>A</b>: 1M to 0 V (sink input)', '<b>A</b> : 1M au 0 V (entrée sink)'] }) },
  { lv: 2, q: ['An input has a resistance of 4.7 kΩ under 24 V. What current does it draw, in mA?', 'Une entrée a une résistance de 4,7 kΩ sous 24 V. Quel courant consomme-t-elle, en mA ?'],
    num: { ans: 5.11, tol: 0.05, unit: 'mA' }, sol: ['5.1 mA', '5,1 mA'],
    sx: SX({ rule: ['Ohm\'s law I = U / R', 'loi d\'Ohm I = U / R'], where: W(2, '2.1 (worked example)', '2.1 (exemple corrigé)'),
      steps: [['24 / 4700 = 0.00511 A.', '24 / 4700 = 0,00511 A.'], ['= 5.1 mA, in the usual 3–7 mA range.', '= 5,1 mA, dans la plage habituelle 3–7 mA.']],
      ans: ['<b>≈ 5.1 mA</b>', '<b>≈ 5,1 mA</b>'] }) },
  { lv: 2, q: ['Why is the thermal overload contact F1 (95-96) wired NC to the PLC?', 'Pourquoi le contact du relais thermique F1 (95-96) est-il câblé en NF vers l\'automate ?'],
    mcq: [['so that a broken wire is seen as a fault and stops the motor', 'pour qu\'un fil coupé soit vu comme un défaut et arrête le moteur', 1], ['because NO contacts do not exist on overload relays', 'parce que les contacts NO n\'existent pas sur les relais thermiques'], ['to save an input', 'pour économiser une entrée'], ['to make the program simpler', 'pour simplifier le programme']],
    sol: ['positive safety', 'sécurité positive'],
    sx: SX({ rule: ['positive safety: the loss of a signal must mean "stop"', 'sécurité positive : la perte d\'un signal doit vouloir dire « arrêt »'], where: W(2, '2.3 Positive safety', '2.3 La sécurité positive'),
      steps: [['NC: input = 1 when all is well.', 'NF : entrée = 1 quand tout va bien.'], ['Trip OR broken wire → 0 → the program stops the motor.', 'Déclenchement OU fil coupé → 0 → le programme arrête le moteur.']],
      ans: ['<b>A</b>', '<b>A</b>'] }) }
];

EXREG['plc-3'] = [
  { lv: 1, q: ['The Stop button is wired NC on I0.1. Which contact do you draw in the latch rung?', 'Le bouton Arrêt est câblé NF sur I0.1. Quel contact dessinez-vous dans le réseau d\'auto-maintien ?'],
    mcq: [['an NO contact –| |– on I0.1', 'un contact NO –| |– sur I0.1', 1], ['an NC contact –|/|– on I0.1', 'un contact NF –|/|– sur I0.1'], ['a P edge on I0.1', 'un front P sur I0.1'], ['no contact: the wiring is enough', 'aucun contact : le câblage suffit']],
    sol: ['NO contact', 'contact NO'],
    sx: SX({ rule: ['a contact tests a bit, not a button', 'un contact teste un bit, pas un bouton'], where: W(3, '3.2 The trap', '3.2 Le piège'),
      steps: [['Not pressed: the NC button is closed → I0.1 = 1.', 'Non appuyé : le bouton NF est fermé → I0.1 = 1.'], ['We want the rung to pass when I0.1 = 1: NO contact.', 'On veut que le réseau passe quand I0.1 = 1 : contact NO.']],
      ans: ['<b>A</b>', '<b>A</b>'] }) },
  { lv: 2, q: ['Q = B1 · (S1 · S2 + S3) with B1 = 1, S1 = 1, S2 = 0, S3 = 0. What is Q (0 or 1)?', 'Q = B1 · (S1 · S2 + S3) avec B1 = 1, S1 = 1, S2 = 0, S3 = 0. Que vaut Q (0 ou 1) ?'],
    num: { ans: 0, tol: 0, unit: '' }, sol: ['0', '0'],
    sx: SX({ rule: ['series = AND, parallel = OR', 'série = ET, parallèle = OU'], where: W(3, '3.3 (worked example)', '3.3 (exemple corrigé)'),
      steps: [['S1 · S2 = 1 · 0 = 0.', 'S1 · S2 = 1 · 0 = 0.'], ['0 + S3 = 0.', '0 + S3 = 0.'], ['B1 · 0 = 0: one hand is not enough.', 'B1 · 0 = 0 : une seule main ne suffit pas.']],
      ans: ['<b>Q = 0</b>', '<b>Q = 0</b>'] }) },
  { lv: 3, q: ['Q0.0 is a coil on rung 3 (condition true) and on rung 8 (condition false). What is the output at the end of the cycle?', 'Q0.0 est une bobine au réseau 3 (condition vraie) et au réseau 8 (condition fausse). Que vaut la sortie en fin de cycle ?'],
    mcq: [['0: rung 8 wrote last', '0 : le réseau 8 a écrit en dernier', 1], ['1: rung 3 was true', '1 : le réseau 3 était vrai'], ['it flickers at half the cycle frequency', 'elle clignote à la moitié de la fréquence du cycle'], ['the PLC goes to STOP', 'l\'automate passe en STOP']],
    sol: ['0', '0'],
    sx: SX({ rule: ['one coil per output: the last write wins', 'une bobine par sortie : la dernière écriture gagne'], where: W(3, '3.3 Rule 1', '3.3 Règle 1'),
      steps: [['Rung 3 writes 1 into the image.', 'Le réseau 3 écrit 1 dans l\'image.'], ['Rung 8 overwrites it with 0.', 'Le réseau 8 l\'écrase avec 0.'], ['The image (0) is copied to the output.', 'L\'image (0) est copiée vers la sortie.']],
      ans: ['<b>A</b>: fix it with one rung Q0.0 = cond3 + cond8', '<b>A</b> : corrigez avec un seul réseau Q0.0 = cond3 + cond8'] }) }
];

EXREG['plc-4'] = [
  { lv: 1, q: ['On an SR block (set dominant), S = 1 and R = 1. What is Q?', 'Sur un bloc SR (Set prioritaire), S = 1 et R = 1. Que vaut Q ?'],
    num: { ans: 1, tol: 0, unit: '' }, sol: ['1', '1'],
    sx: SX({ rule: ['SR: Q = S + /R · Q', 'SR : Q = S + /R · Q'], where: W(4, '4.2 Set, Reset', '4.2 Set, Reset'),
      steps: [['S = 1, so Q = 1 whatever R.', 'S = 1, donc Q = 1 quel que soit R.']],
      ans: ['<b>Q = 1</b>', '<b>Q = 1</b>'] }) },
  { lv: 2, q: ['A box stays 240 ms in front of a sensor, cycle time 6 ms. A rung adds 1 to a counter at every cycle where the sensor is 1. How many counts for one box?', 'Une caisse reste 240 ms devant un capteur, cycle 6 ms. Un réseau ajoute 1 à un compteur à chaque cycle où le capteur vaut 1. Combien de comptages pour une caisse ?'],
    num: { ans: 40, tol: 1, unit: '' }, sol: ['40', '40'],
    sx: SX({ rule: ['without an edge, you count cycles', 'sans front, on compte des cycles'], where: W(4, '4.3 Edges', '4.3 Les fronts'),
      steps: [['240 / 6 = 40 cycles with the sensor at 1.', '240 / 6 = 40 cycles avec le capteur à 1.'], ['With R_TRIG: 1.', 'Avec R_TRIG : 1.']],
      ans: ['<b>40</b> (instead of 1)', '<b>40</b> (au lieu de 1)'] }) },
  { lv: 2, q: ['Which block makes a "toggle" light (one button: on, then off)?', 'Quel bloc fait une lampe « télérupteur » (un bouton : allumer, puis éteindre) ?'],
    mcq: [['R_TRIG, then Lamp := NOT Lamp on its output', 'R_TRIG, puis Lampe := NOT Lampe sur sa sortie', 1], ['TON with PT = 1 s', 'TON avec PT = 1 s'], ['an RS block with S = R = button', 'un bloc RS avec S = R = bouton'], ['Lamp := NOT Lamp at every cycle while pressed', 'Lampe := NOT Lampe à chaque cycle tant que c\'est appuyé']],
    sol: ['edge then inversion', 'front puis inversion'],
    sx: SX({ rule: ['invert once per press: on the rising edge', 'inverser une fois par appui : sur le front montant'], where: W(4, '4.3 (worked example)', '4.3 (exemple corrigé)'),
      steps: [['Without the edge, the lamp inverts every cycle: random result.', 'Sans le front, la lampe s\'inverse à chaque cycle : résultat au hasard.'], ['RS with S = R = button: reset wins, the lamp never lights.', 'RS avec S = R = bouton : Reset gagne, la lampe ne s\'allume jamais.']],
      ans: ['<b>A</b>', '<b>A</b>'] }) }
];

EXREG['plc-5'] = [
  { lv: 1, q: ['Which timer for a horn that must sound exactly 3 s when a fault appears, even if the fault disappears at once?', 'Quelle temporisation pour un klaxon qui doit sonner exactement 3 s quand un défaut apparaît, même si le défaut disparaît aussitôt ?'],
    mcq: [['TP', 'TP', 1], ['TON', 'TON'], ['TOF', 'TOF'], ['CTU', 'CTU']],
    sol: ['TP', 'TP'],
    sx: SX({ rule: ['TP: a fixed pulse on the rising edge, whatever IN does after', 'TP : une impulsion fixe sur le front montant, quoi que fasse IN ensuite'], where: W(5, '5.1 The three timers', '5.1 Les trois temporisations'),
      steps: [['TON would wait 3 s before sounding.', 'TON attendrait 3 s avant de sonner.'], ['TOF would sound while the fault lasts, then 3 s more.', 'TOF sonnerait tant que dure le défaut, puis 3 s de plus.']],
      ans: ['<b>A</b>: TP, PT = T#3s', '<b>A</b> : TP, PT = T#3s'] }) },
  { lv: 2, q: ['A TOF with PT = 90 s drives the fan of a motor. The motor stops at t = 400 s. When does the fan stop, in s?', 'Un TOF avec PT = 90 s commande le ventilateur d\'un moteur. Le moteur s\'arrête à t = 400 s. Quand le ventilateur s\'arrête-t-il, en s ?'],
    num: { ans: 490, tol: 0, unit: 's' }, sol: ['490 s', '490 s'],
    sx: SX({ rule: ['TOF: Q falls PT after IN falls', 'TOF : Q retombe PT après la retombée de IN'], where: W(5, '5.1', '5.1'),
      steps: [['400 + 90 = 490 s.', '400 + 90 = 490 s.']],
      ans: ['<b>490 s</b>', '<b>490 s</b>'] }) },
  { lv: 3, q: ['A CTU with PV = 12 counts bottles; its Q resets it (box full). How many does CV show after 50 bottles?', 'Un CTU avec PV = 12 compte des bouteilles ; son Q le remet à zéro (caisse pleine). Combien CV affiche-t-il après 50 bouteilles ?'],
    num: { ans: 2, tol: 0, unit: '' }, sol: ['2', '2'],
    sx: SX({ rule: ['CV restarts at 0 after each full box', 'CV repart de 0 après chaque caisse pleine'], where: W(5, '5.2 (worked example)', '5.2 (exemple corrigé)'),
      steps: [['50 = 4 × 12 + 2.', '50 = 4 × 12 + 2.'], ['4 full boxes, 2 bottles in the current one.', '4 caisses pleines, 2 bouteilles dans la caisse en cours.']],
      ans: ['<b>CV = 2</b>', '<b>CV = 2</b>'] }) }
];

EXREG['plc-6'] = [
  { lv: 1, q: ['When is a transition fired?', 'Quand une transition est-elle franchie ?'],
    mcq: [['when all its previous steps are active AND its receptivity is true', 'quand toutes ses étapes précédentes sont actives ET que sa réceptivité est vraie', 1], ['as soon as its receptivity is true', 'dès que sa réceptivité est vraie'], ['when one of its previous steps is active', 'quand une de ses étapes précédentes est active'], ['at every cycle', 'à chaque cycle']],
    sol: ['rule 2', 'règle 2'],
    sx: SX({ rule: ['enabled + receptivity true', 'validée + réceptivité vraie'], where: W(6, '6.2 Rule 2', '6.2 Règle 2'),
      steps: [['Enabled = all previous steps active.', 'Validée = toutes les étapes précédentes actives.']],
      ans: ['<b>A</b>', '<b>A</b>'] }) },
  { lv: 2, q: ['An AND divergence starts 3 branches. How many steps are active just after it fires (one step per branch)?', 'Une divergence en ET lance 3 branches. Combien d\'étapes sont actives juste après son franchissement (une étape par branche) ?'],
    num: { ans: 3, tol: 0, unit: '' }, sol: ['3', '3'],
    sx: SX({ rule: ['rule 3: firing activates all the following steps', 'règle 3 : le franchissement active toutes les étapes suivantes'], where: W(6, '6.3', '6.3'),
      steps: [['The first step of each branch becomes active.', 'La première étape de chaque branche devient active.']],
      ans: ['<b>3</b>', '<b>3</b>'] }) },
  { lv: 3, q: ['Step 5 is deactivated by one transition and activated by another, in the same instant. What is it?', 'L\'étape 5 est désactivée par une transition et activée par une autre, au même instant. Que devient-elle ?'],
    mcq: [['active (rule 5)', 'active (règle 5)', 1], ['inactive', 'inactive'], ['it blinks', 'elle clignote'], ['the Grafcet is wrong and stops', 'le Grafcet est faux et s\'arrête']],
    sol: ['active', 'active'],
    sx: SX({ rule: ['rule 5: activation has priority', 'règle 5 : l\'activation est prioritaire'], where: W(6, '6.2 Rule 5', '6.2 Règle 5'),
      steps: [['This happens in loops: a step that leads back to itself.', 'Cela arrive dans les boucles : une étape qui ramène à elle-même.']],
      ans: ['<b>A</b>', '<b>A</b>'] }) }
];

EXREG['plc-7'] = [
  { lv: 1, q: ['Which rung translates the transition X3 → X4 with receptivity "a1"?', 'Quel réseau traduit la transition X3 → X4 de réceptivité « a1 » ?'],
    mcq: [['X3 · a1 → S X4, R X3', 'X3 · a1 → S X4, R X3', 1], ['a1 → S X4', 'a1 → S X4'], ['X3 · a1 → X4 (normal coil)', 'X3 · a1 → X4 (bobine normale)'], ['X4 · a1 → S X3, R X4', 'X4 · a1 → S X3, R X4']],
    sol: ['X3 · a1 → S X4, R X3', 'X3 · a1 → S X4, R X3'],
    sx: SX({ rule: ['previous step AND receptivity → Set next, Reset previous', 'étape précédente ET réceptivité → Set suivante, Reset précédente'], where: W(7, '7.1 The method', '7.1 La méthode'),
      steps: [['Without X3 the transition is not enabled.', 'Sans X3 la transition n\'est pas validée.'], ['A normal coil would drop X4 as soon as a1 falls.', 'Une bobine normale ferait retomber X4 dès que a1 retombe.']],
      ans: ['<b>A</b>', '<b>A</b>'] }) },
  { lv: 2, q: ['On a Mitsubishi FX, X0 is the 1st input. Which input number is X14 (counting from 1)?', 'Sur un Mitsubishi FX, X0 est la 1re entrée. Quel numéro d\'entrée est X14 (en comptant à partir de 1) ?'],
    num: { ans: 13, tol: 0, unit: '' }, sol: ['13th', '13e'],
    sx: SX({ rule: ['X and Y are numbered in octal', 'X et Y sont numérotés en octal'], where: W(7, '7.3', '7.3'),
      steps: [['14 in octal = 1 × 8 + 4 = 12 in decimal.', '14 en octal = 1 × 8 + 4 = 12 en décimal.'], ['X0 is the 1st, so X14 (12) is the 13th.', 'X0 est la 1re, donc X14 (12) est la 13e.']],
      ans: ['<b>the 13th input</b>', '<b>la 13e entrée</b>'] }) },
  { lv: 2, q: ['Which IEC 61131-3 language would you choose to compute the average of 20 measurements in a loop?', 'Quel langage de la CEI 61131-3 choisiriez-vous pour calculer la moyenne de 20 mesures dans une boucle ?'],
    mcq: [['ST (structured text)', 'ST (texte structuré)', 1], ['LD (ladder)', 'LD (ladder)'], ['SFC', 'SFC'], ['IL', 'IL']],
    sol: ['ST', 'ST'],
    sx: SX({ rule: ['ST for calculations and loops', 'ST pour les calculs et les boucles'], where: W(7, '7.2 The five languages', '7.2 Les cinq langages'),
      steps: [['FOR i := 1 TO 20 DO sum := sum + m[i]; END_FOR; avg := sum / 20;', 'FOR i := 1 TO 20 DO somme := somme + m[i]; END_FOR; moy := somme / 20;']],
      ans: ['<b>A</b>', '<b>A</b>'] }) }
];

EXREG['plc-8'] = [
  { lv: 1, q: ['A 0–10 bar transmitter sends 12 mA. What is the pressure, in bar?', 'Un transmetteur 0–10 bar envoie 12 mA. Quelle est la pression, en bar ?'],
    num: { ans: 5, tol: 0.05, unit: 'bar' }, sol: ['5 bar', '5 bar'],
    sx: SX({ rule: ['value = (I − 4) / 16 × range', 'valeur = (I − 4) / 16 × étendue'], where: W(8, '8.2', '8.2'),
      steps: [['(12 − 4) / 16 = 0.5.', '(12 − 4) / 16 = 0,5.'], ['0.5 × 10 = 5 bar.', '0,5 × 10 = 5 bar.']],
      ans: ['<b>5 bar</b>', '<b>5 bar</b>'] }) },
  { lv: 2, q: ['On an S7-1200, a 0–6 m level transmitter (4–20 mA) gives a raw value of 9216. What is the level, in m?', 'Sur un S7-1200, un transmetteur de niveau 0–6 m (4–20 mA) donne une valeur brute de 9216. Quel est le niveau, en m ?'],
    num: { ans: 2, tol: 0.02, unit: 'm' }, sol: ['2 m', '2 m'],
    sx: SX({ rule: ['value = raw / 27 648 × range', 'valeur = brut / 27 648 × étendue'], where: W(8, '8.2 (worked example)', '8.2 (exemple corrigé)'),
      steps: [['9216 / 27 648 = 0.333.', '9216 / 27 648 = 0,333.'], ['0.333 × 6 = 2 m (and the current is 4 + 0.333 × 16 = 9.33 mA).', '0,333 × 6 = 2 m (et le courant vaut 4 + 0,333 × 16 = 9,33 mA).']],
      ans: ['<b>2 m</b>', '<b>2 m</b>'] }) },
  { lv: 2, q: ['Which stop category is NOT allowed for an emergency stop?', 'Quelle catégorie d\'arrêt n\'est PAS permise pour un arrêt d\'urgence ?'],
    mcq: [['category 2', 'catégorie 2', 1], ['category 0', 'catégorie 0'], ['category 1', 'catégorie 1'], ['all are allowed', 'toutes sont permises']],
    sol: ['2', '2'],
    sx: SX({ rule: ['category 2 keeps the power on the motor', 'la catégorie 2 garde la puissance sur le moteur'], where: W(8, '8.1 (table)', '8.1 (tableau)'),
      steps: [['0: immediate cut. 1: braking then cut. Both remove the energy.', '0 : coupure immédiate. 1 : freinage puis coupure. Les deux coupent l\'énergie.'], ['2: power kept: not an emergency stop.', '2 : puissance maintenue : pas un arrêt d\'urgence.']],
      ans: ['<b>A</b>', '<b>A</b>'] }) }
];
}
