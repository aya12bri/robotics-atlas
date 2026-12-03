// Course — Industrial automation: PLCs, wiring, ladder, timers, Grafcet, safety and analog signals (labs in learn-plc-widgets.js).
import { tx, P, BOX, TABLE } from '../lib.mjs';
import { loadEx } from './plc-ex.mjs';
import { partA } from './plc-a.mjs';
import { partB } from './plc-b.mjs';

export const meta = { script: ['learn-plc-widgets.js', 'learn-mobile-widgets.js'] };
export function build() {
  loadEx();
  const head = {
    title: tx('Industrial automation: PLCs, Grafcet and ladder', 'Automatismes industriels : automates, Grafcet et ladder'),
    lead: tx('How the machines of a factory are controlled: what a PLC is and how its scan cycle works, wiring 24 V sensors and stop buttons, ladder logic and the latch, memories and edges, timers and counters, describing a sequence with a Grafcet and turning it into a program, the brands and their software, safety, 4–20 mA signals and commissioning. Every idea has a live lab, and the course ends on six real installations to program.',
      'Comment on commande les machines d\'une usine : ce qu\'est un automate et comment tourne son cycle, câbler des capteurs 24 V et des boutons d\'arrêt, le ladder et l\'auto-maintien, les mémoires et les fronts, les temporisations et les compteurs, décrire une séquence avec un Grafcet et en faire un programme, les marques et leurs logiciels, la sécurité, les signaux 4–20 mA et la mise en service. Chaque idée a son labo en direct, et le cours se termine sur six vraies installations à programmer.'),
    intro: BOX('idea', ['How to use this course', 'Comment suivre ce cours'],
      P('Each lesson gives the idea in one sentence, then the wiring or the program with real addresses (Siemens, Schneider, Omron, Mitsubishi, Allen-Bradley), a worked example from a real machine, and a lab: press the buttons, cut a wire, change the cycle time, and watch what the PLC does. Then do the exercises. Prerequisite: the electronics course is useful (voltage, current, a switch), nothing else. When you finish, the automation projects page lets you program six complete installations.',
        'Chaque leçon donne l\'idée en une phrase, puis le câblage ou le programme avec de vraies adresses (Siemens, Schneider, Omron, Mitsubishi, Allen-Bradley), un exemple corrigé tiré d\'une vraie machine, et un labo : appuyez sur les boutons, coupez un fil, changez le temps de cycle, et regardez ce que fait l\'automate. Faites ensuite les exercices. Prérequis : le cours d\'électronique est utile (tension, courant, un interrupteur), rien d\'autre. À la fin, la page des projets d\'automatisme vous fait programmer six installations complètes.')),
    glossTitle: tx('Glossary', 'Glossaire'),
    glossIntro: tx('All the words of the course in one place.', 'Tous les mots du cours au même endroit.'),
    gloss: TABLE([['Term', 'Terme'], ['Meaning', 'Sens']], [
      [['PLC (programmable controller)', 'Automate (API)'], ['Programmable logic controller: a rugged computer with isolated 24 V inputs and outputs that runs a cyclic program.', 'Automate programmable industriel : un ordinateur robuste avec des entrées et sorties 24 V isolées qui exécute un programme cyclique.']],
      [['Scan cycle', 'Cycle automate'], ['Read the inputs, run the program, write the outputs, again and again (1 to 20 ms).', 'Lire les entrées, exécuter le programme, écrire les sorties, encore et encore (1 à 20 ms).']],
      [['Process image', 'Mémoire image'], ['The copy of the inputs (and outputs) that the program uses during one cycle.', 'La copie des entrées (et des sorties) qu\'utilise le programme pendant un cycle.']],
      [['Sink / source input', 'Entrée sink / source'], ['Input whose common is at 0 V (for PNP sensors) or at +24 V (for NPN sensors).', 'Entrée dont le commun est au 0 V (pour capteurs PNP) ou au +24 V (pour capteurs NPN).']],
      [['PNP / NPN sensor', 'Capteur PNP / NPN'], ['3-wire sensor whose output switches +24 V (PNP) or 0 V (NPN).', 'Capteur 3 fils dont la sortie commute le +24 V (PNP) ou le 0 V (NPN).']],
      [['Positive safety', 'Sécurité positive'], ['Wiring stops and safety contacts NC so that a broken wire stops the machine.', 'Câbler les arrêts et contacts de sécurité en NF pour qu\'un fil coupé arrête la machine.']],
      [['Contactor', 'Contacteur'], ['An electrically driven switch for the power of a motor; its coil is driven by a PLC output.', 'Un interrupteur commandé électriquement pour la puissance d\'un moteur ; sa bobine est commandée par une sortie d\'automate.']],
      [['Ladder (LD)', 'Ladder (LD)'], ['Graphical language that looks like a relay drawing: contacts in series (AND) and in parallel (OR) drive coils.', 'Langage graphique qui ressemble à un schéma à relais : des contacts en série (ET) et en parallèle (OU) commandent des bobines.']],
      [['Latch (self-holding)', 'Auto-maintien'], ['KM1 = (Start + KM1) · Stop: the output keeps itself on after Start is released.', 'KM1 = (Marche + KM1) · Arrêt : la sortie se maintient après le relâchement de Marche.']],
      [['Set / Reset', 'Set / Reset'], ['Coils that write 1 or 0 and keep it; SR = set wins, RS = reset wins.', 'Bobines qui écrivent 1 ou 0 et le gardent ; SR = Set gagne, RS = Reset gagne.']],
      [['Edge', 'Front'], ['True during one cycle when a signal goes from 0 to 1 (rising, R_TRIG) or 1 to 0 (falling, F_TRIG).', 'Vrai pendant un cycle quand un signal passe de 0 à 1 (montant, R_TRIG) ou de 1 à 0 (descendant, F_TRIG).']],
      [['TON, TOF, TP', 'TON, TOF, TP'], ['On-delay, off-delay and pulse timers of IEC 61131-3.', 'Temporisations au travail, au repos et impulsion de la CEI 61131-3.']],
      [['CTU, CTD', 'CTU, CTD'], ['Up and down counters: Q = CV ≥ PV, or CV ≤ 0.', 'Compteurs et décompteurs : Q = CV ≥ PV, ou CV ≤ 0.']],
      [['Grafcet', 'Grafcet'], ['Graphical description of a sequence (IEC 60848): steps, transitions, receptivities, actions.', 'Description graphique d\'une séquence (CEI 60848) : étapes, transitions, réceptivités, actions.']],
      [['Receptivity', 'Réceptivité'], ['The logic condition written on a transition.', 'La condition logique écrite sur une transition.']],
      [['AND / OR divergence', 'Divergence en ET / en OU'], ['Parallel branches that all start (double line), or a choice of one branch (single line).', 'Branches parallèles qui démarrent toutes (double trait), ou choix d\'une branche (trait simple).']],
      [['IEC 61131-3', 'CEI 61131-3'], ['The standard of PLC languages: LD, FBD, ST, SFC (and IL, removed).', 'La norme des langages d\'automates : LD, FBD, ST, SFC (et IL, retiré).']],
      [['Structured text (ST)', 'Texte structuré (ST)'], ['Textual PLC language like Pascal: IF, CASE, FOR, :=.', 'Langage textuel d\'automate proche du Pascal : IF, CASE, FOR, :=.']],
      [['Safety relay', 'Relais de sécurité'], ['Certified module that checks a two-channel E-stop and opens the power contactors.', 'Module certifié qui contrôle un AU à deux canaux et ouvre les contacteurs de puissance.']],
      [['Performance level (PL)', 'Niveau de performance (PL)'], ['Reliability class a to e of a safety function (ISO 13849-1).', 'Classe de fiabilité a à e d\'une fonction de sécurité (ISO 13849-1).']],
      [['4–20 mA', '4–20 mA'], ['Analog current loop: 4 mA = bottom of range, 20 mA = top; below 3.6 mA = fault.', 'Boucle de courant analogique : 4 mA = bas de plage, 20 mA = haut ; sous 3,6 mA = défaut.']],
      [['Scaling', 'Mise à l\'échelle'], ['Turning the raw value of an analog card into a physical value (bar, m, °C).', 'Transformer la valeur brute d\'une carte analogique en une valeur physique (bar, m, °C).']],
      [['Forcing', 'Forçage'], ['Imposing the value of an I/O from the programming software, for tests.', 'Imposer la valeur d\'une E/S depuis le logiciel de programmation, pour les essais.']]
    ]),
    finish: {
      h: tx('You can now read, wire and program a machine!', 'Vous savez maintenant lire, câbler et programmer une machine !'),
      p: tx('Next: program six real installations (water tower, transfer switch, compressor, lift station, traffic lights, car park) on the automation page, then the communication course to link PLCs, drives and sensors with Modbus and industrial networks.', 'Ensuite : programmez six vraies installations (château d\'eau, inverseur de sources, compresseur, poste de relevage, feux, parking) sur la page d\'automatisme, puis le cours de communication pour relier automates, variateurs et capteurs avec Modbus et les réseaux industriels.'),
      next: ['automation.html', tx('Go to the automation projects →', 'Aller aux projets d\'automatisme →')],
      back: tx('Home page', 'Page d\'accueil')
    }
  };
  return { head, lessons: [...partA(), ...partB()] };
}
