// Français — textes communs à plusieurs pages. Clé = empreinte du texte anglais, valeur = traduction.
RA.add({
"azgr0bxc71": "Robot mobile (entraînement différentiel)",
"ytwmfwfskc": "Liaisons",
"1vviivnj4qh": "Vitesse",
"1ph0dc5rw1g": "Charge utile",
"4n157pf63k": "Espace de travail",
"czc8jzrpb7": "3",
"25dyckone7a": "Moyenne",
"om1cpgg7ds": "Élevée",
"1awrvq9cygf": "Très élevée",
"2b7fwy8697v": "<a href=\"index.html\" style=\"color:#ff9f43\">← Liste des robots</a> · <a href=\"learn.html\" style=\"color:#ff9f43\">Apprendre les bases</a>",
"rkwjejzacz": "Déplacez un curseur, ou cliquez dans une case numérique et tapez une valeur au clavier.",
"anvvehnfsl": "Masquer les axes",
"2b9umkqqj4g": "Repères :",
"5ug0poejra": "DH (standard)",
"1gsoedyosn6": "DHM (modifié)",
"g93suqfx5f": "Afficher :",
"2541pvm1bys": "Tableau DH (standard)",
"u000z7v206": "Tableau DHM (DH modifié)",
"1fk3o3821oc": "Résultat : où est l'outil ?",
"ceklih1y4q": "Effecteur (outil)",
"10yebanzr3k": "Schéma cinématique",
"1tsn15i25kj": "Vue :",
"2e81ars32ag": "Vue de face",
"11y0jqt8461": "Vue de dessus",
"1krji59om7o": "Vue de côté",
"1sa61hp8977": "Le repère i est attaché à l'axe de la liaison i. Chaque ligne est : <code>A<sub>i</sub> = Rx(α<sub>i−1</sub>) · Tx(a<sub>i−1</sub>) · Rz(θ) · Tz(d)</code>.",
"w9ikveam28": "Lancer la démo",
"2554s8khkhe": "Réinitialiser",
"v7kjhe8b9q": "Démo de prise et dépose : le robot déplace le cube bleu entre le socle A et le socle B.",
"1jnjznywx1j": "Schéma cinématique, vue de dessus",
"urzytml6vf": "Cinématique inverse : comment la démo trouve les angles des liaisons",
"t0x9e8xcln": "Chaque liaison est dessinée avec son symbole : un <strong>cercle</strong> quand son axe pointe vers vous ou à l'opposé, et une <strong>barre épaisse</strong> le long de son axe sinon. La ligne orange va de la base à l'outil. Axes : <span class=\"legend-x\">x rouge</span>, <span class=\"legend-y\">y vert</span>, <span class=\"legend-z\">z bleu</span>. ⊙ pointe <em>vers vous</em>, ⊗ pointe <em>à l'opposé</em>. Les carrés en pointillés sont les socles A et B, et le carré bleu est le cube.",
"t0layt8j1i": "1. calculer où est l'outil maintenant (cinématique directe)\n2. calculer l'erreur entre la cible et l'outil\n3. utiliser la jacobienne pour trouver les petites variations des liaisons qui réduisent l'erreur\n4. recommencer jusqu'à ce que l'erreur soit inférieure à 0,01 mm",
"1k9urgr2bx8": "Démarrer",
"1p9ntx4omd0": "Roues",
"ufj6fdzdkj": "CIR",
"r9aptl9yhu": "Tous les repères",
"z8k4p747qd": "Afficher les axes",
"16rhj2y44oe": "Mettre la démo en pause",
"9wa9e0lbf3": "Reprendre la démo",
"14bg6ikj3d3": "Démo en pause. Vous pouvez déplacer les curseurs ; appuyez sur Reprendre pour continuer.",
"1wazwmrpsyg": "Pause",
"gpp6lwqvrg": "Reprendre",
"2905gco5k4g": "Cible",
"1oyzao4w0p": "au-dessus du socle A",
"i1vjb7grkz": "sur le socle A",
"yq8ucd14fx": "au-dessus du socle B",
"1ufg63463m": "sur le socle B",
"avr9qwuv1v": "Descendre vers le cube",
"ss5qy41vwq": "Fermer la pince",
"25src6tjvho": "Soulever le cube",
"1vw5c5p4s6x": "Descendre",
"1diwze0re9q": "Ouvrir la pince",
"1p2aq4klj3z": "Remonter",
"s4czs25c62": "Hors d'atteinte : l'avant-bras est trop court ou trop long pour ce point.",
"by0tbu3g28": "vL · vitesse de la roue gauche",
"1cr3gsd4fip": "vR · vitesse de la roue droite",
"36mx0r4wz7": "⚠ mur : le robot s'est arrêté",
"1akwjo28ivk": "grille : 1 carreau = 1 m"
});
(function () {
  var R = RA.rule, T = RA.text;
  var NAMES = { 'base rotation': 'rotation de la base', 'shoulder': 'épaule', 'elbow': 'coude', 'forearm roll': "rotation de l'avant-bras", 'wrist bend': 'flexion du poignet',
    'tool roll': "rotation de l'outil", 'tool rotation': "rotation de l'outil", 'vertical slide': 'translation verticale', 'along the rails': 'le long des rails',
    'across': 'en travers', 'down': 'vers le bas', 'base': 'base', 'wrist 1': 'poignet 1', 'wrist 2': 'poignet 2', 'wrist 3': 'poignet 3' };
  R(/^Frame \{(\d+)\} only$/, function (m) { return 'Repère {' + m[1] + '} seul'; });
  R(/^Demo: (.+)$/, function (m) { return 'Démo : ' + T(m[1]); });
  R(/^Move above pad (\w)$/, function (m) { return 'Aller au-dessus du socle ' + m[1]; });
  R(/^Carry the cube above pad (\w)$/, function (m) { return 'Amener le cube au-dessus du socle ' + m[1]; });
  R(/^q(\d) · (.+) \((R|P)\)$/, function (m) { return 'q' + m[1] + ' · ' + (NAMES[m[2]] || m[2]) + ' (' + m[3] + ')'; });
  R(/^θ(\d) · motor (\d) \(R\)$/, function (m) { return 'θ' + m[1] + ' · moteur ' + m[2] + ' (R)'; });
  R(/^(.+) \(fixed\)$/, function (m) { return m[1] + ' (fixe)'; });
  var READ = [['Tool position in the base frame', "Position de l'outil dans le repère de base"],
    ['Flange (frame {6}) position in the base frame {0}', 'Position de la bride (repère {6}) dans le repère de base {0}'],
    ['Effector centre in the base frame', "Centre de l'effecteur dans le repère de base"],
    ['tool points to', "l'outil pointe vers"], ['(the effector stays parallel to the base)', "(l'effecteur reste parallèle à la base)"]];
  R(/^(Tool position|Flange \(frame|Effector centre) /, function (m) { return READ.reduce(function (s, p) { return s.split(p[0]).join(p[1]); }, m.input); });
  R(/^Out of range: this needs θ = (\(.+\))°, but the motors only go from (-?\d+)° to (\d+)°\.$/, function (m) {
    return 'Hors limites : cela demande θ = ' + m[1] + '°, mais les moteurs vont seulement de ' + m[2] + '° à ' + m[3] + '°.'; });
  R(/^Program ready: press Start\. First step: (.+)$/, function (m) { return 'Programme prêt : appuyez sur Démarrer. Première étape : ' + T(m[1]); });
  R(/^Program: (.+)$/, function (m) { return 'Programme : ' + T(m[1]); });
  R(/^side (\d+) of (\d+): (.+)$/, function (m) { return 'côté ' + m[1] + ' sur ' + m[2] + ' : ' + T(m[3]); });
  R(/^go straight for ([\d.]+) m$/, function (m) { return 'avancer tout droit de ' + m[1].replace('.', ',') + ' m'; });
  R(/^turn on the spot by (\d+)°$/, function (m) { return 'tourner sur place de ' + m[1] + '°'; });
  R(/^turn around \((\d+)°\)$/, function (m) { return 'faire demi-tour (' + m[1] + '°)'; });
  R(/^left circle \(right wheel faster\)$/, function () { return 'cercle vers la gauche (roue droite plus rapide)'; });
  R(/^right circle \(left wheel faster\)$/, function () { return 'cercle vers la droite (roue gauche plus rapide)'; });
  R(/^x = [-\d.]+ m .*(straight line|robot stopped|turn radius = )/, function (m) {
    return m.input.replace('turn radius =', 'rayon de virage =').replace('(straight line)', '(ligne droite)').replace('robot stopped', "robot à l'arrêt"); });
  R(/^steering (-?[\d.]+)°$/, function (m) { return 'braquage ' + m[1] + '°'; });
  R(/^target x .*error .* mm$/, function (m) { return m.input.replace('target', 'cible').replace(' error ', '\nerreur '); });
  R(/^wheel (\d)$/, function (m) { return 'roue ' + m[1]; });
})();
// BEGIN courses (generated by tools/build.mjs)
RA.add({
 "13cbqq7bn4m": "Les fondations",
 "2brd6hnxyjx": "12 leçons courtes : les idées derrière tous les robots",
 "s8pull47hh": "≈ 45 min · Aucun prérequis",
 "nbe2gdkpq0": "Python pour la robotique",
 "19hhqqe6fhk": "Depuis zéro : variables, angles, boucles, fonctions, listes, NumPy, graphiques, classes et un premier correcteur",
 "1emxih4cbb5": "≈ 3 h 20 · Aucun prérequis",
 "l0qajzdub1": "Électronique et Arduino",
 "w1xkbduwd7": "Depuis zéro : loi d'Ohm, batteries, Arduino, capteurs, PWM, pont en H et codeur, servos, pas à pas et un premier robot",
 "vwgls4zjfp": "≈ 3 h 45 · Aucun prérequis",
 "krnn329t6d": "Les maths de la robotique",
 "htkqk4e9ee": "Un outil par leçon : trigonométrie, vecteurs, matrices, rotations, transformations, DH, DHM, dérivées, probabilités, quaternions",
 "1qpqmovrd2w": "≈ 2 h 25 · Aucun prérequis",
 "140x0i4zc1j": "Maths et mouvement, pas à pas",
 "147sk6ngzb5": "Appliqué : le bras à 2 axes de A à Z, ses modèles direct et inverse, ses lois de mouvement",
 "8rjtpoz7md": "≈ 1 h 05 · Avant : Les maths de la robotique",
 "2ey8f1m5fk5": "Modélisation d'un robot, cours complet",
 "1uzyztsax61": "Niveau Master : rotations, DHm, MGD, MGI, jacobienne, dynamique",
 "1943qn6mm28": "≈ 3 h 20 · Avant : Les fondations, Les maths de la robotique",
 "btcb600bq5": "Singularités et jacobienne",
 "d56d608cm9": "Vitesses, forces, directions perdues, blocage de cardan, redondance",
 "1n83smqls5u": "≈ 1 h 40 · Avant : Modélisation d'un robot, cours complet",
 "y4iqv9th3f": "Dynamique, actionneurs et commande",
 "16kbfhezdgv": "Moteurs, capteurs, PID, couple calculé, commande en effort, trajectoires",
 "1w70ofvgip8": "≈ 2 h 55 · Avant : Modélisation d'un robot, cours complet",
 "9m4lckrdg9": "Perception, planification et IA",
 "idmkxxiv1x": "Vision, Kalman, SLAM, A*, RRT, apprentissage, multi-robots",
 "8tcidkjmt7": "≈ 1 h 55 · Avant : Les maths de la robotique",
 "qffl9baw5e": "Les robots dans le monde réel",
 "mymr6s864y": "Toutes les familles de robots, pinces, électronique, ROS, sécurité, métiers",
 "1o3q2dpdkd3": "≈ 1 h 55 · Avant : Les fondations",
 "r1vxgt0476": "Coder un bras robot en Python",
 "cp9xk3o54a": "MGD, moteur DH, MGI exact et numérique, trajectoires, un vrai bras à servos, examen et TP",
 "fmgsqwgvxw": "≈ 2 h 30 · Avant : Les fondations, Maths et mouvement, pas à pas",
 "1mkoxvsdrnm": "Robotique avancée (Master)",
 "grlm2a7z2a": "Robots parallèles, LQR, MPC, robots à pattes et aériens, vision en pratique, apprentissage par renforcement, préhension en pratique",
 "1n4iq9ol2ch": "≈ 2 h 30 · Avant : Modélisation d'un robot, cours complet, Dynamique, actionneurs et commande",
 "2c51142iegu": "ROS 2 depuis zéro",
 "1qxojzpfhtj": "Nœuds, topics, Python, fichiers de lancement, tf2, URDF, simulation, Nav2, MoveIt 2 et un premier projet",
 "22hmzt58fjs": "Robots mobiles à roues, partie 1",
 "rlkui6xok5": "Comment un robot roule : maths depuis zéro, chaque roue et motorisation, contraintes, CIR, manœuvrabilité, holonomie",
 "1gtw5kw3t7o": "≈ 2 h 40 · Avant : Les fondations, Les maths de la robotique",
 "28can399dzj": "Robots mobiles à roues, partie 2",
 "172gtkfcq6": "Niveau professionnel : commande, planification, étalonnage, EKF, dimensionnement, ROS 2, sécurité, examen et TP",
 "u40i694ncc": "≈ 4 h 50 · Avant : Robots mobiles à roues, partie 1",
 "2c3vfnfuuvh": "Téléopération, cobotique, architectures, sécurité",
 "1qe3jf726eq": "Maître-esclave en 3D (TD1, TD2), variables d'onde, comanipulation, architecture PAT, marquage CE",
 "zwq4h5amsm": "≈ 4 h · Avant : Dynamique, actionneurs et commande",
 "1j0h2mso0k0": "Fusion de données et filtre de Kalman",
 "uf0h5wkpri": "Capteurs, covariance, meilleur estimateur linéaire, Kalman et EKF en 3D, balises UWB, fusion multicapteur",
 "1gk7jwq3ox5": "≈ 3 h · Avant : Les maths de la robotique",
 "19jsr78y35m": "Transmissions mécaniques et préhenseurs",
 "1tvabk3vvpz": "Courroies, engrenages, vis, trains planétaires et harmonic drives en 3D, dimensionner une articulation, préhenseurs",
 "29leb11xwt9": "≈ 2 h 50 · Avant : Les fondations",
 "1agepi5n396": "Robotique médicale",
 "1v2tj586akv": "Master : histoire, le médecin dans la boucle, trocart et RCM, comanipulation, sécurité et stérilité, robots à l'hôpital, télé-échographie, un projet",
 "1wufzob3eb5": "≈ 3 h 40 · Avant : Modélisation d'un robot, cours complet, Téléopération, cobotique, architectures, sécurité",
 "27kdlcytnkb": "Communication des robots",
 "dviiju20fx": "UART, I²C, SPI, CAN et Modbus, avec chaque signal dessiné bit par bit : trames, câblage, erreurs et CRC, choisir et déboguer le réseau d'un robot",
 "lyp0ia41v0": "≈ 3 h 45 · Avant : Électronique et Arduino",
 "qg1bj53s61": "Automatismes industriels",
 "7vqzt0jv82": "Automates, cycle, câblage des capteurs 24 V, ladder, temporisations et compteurs, Grafcet, sécurité et 4–20 mA, avec des labos en direct et six vrais projets",
 "r3myljk4nr": "≈ 4 h 05 · Avant : Électronique et Arduino",
 "29prvvzfxox": "Réseaux industriels",
 "vs9e9ymlg9": "PROFIBUS, Ethernet et commutation, PROFINET, anneaux et MRP, OPC UA et MQTT, EtherNet/IP, EtherCAT, sécurité et diagnostic, avec des labos en direct",
 "2ezaaqna65o": "≈ 4 h 05 · Avant : Automatismes industriels, Communication des robots",
 "j0xpace5te": "Espaces de travail, modes de déplacement et robots parallèles",
 "8qdgpis4xv": "Espaces articulaire et opérationnel, espace de travail, MoveL / MoveJ, aspects, redondance, cinq barres, 3-RPR, singularités",
 "2frywszmpps": "≈ 2 h 15 · Avant : Modélisation d'un robot, cours complet",
 "24g9rydige3": "Niveau 1 · Découvrir la robotique",
 "2ge4e6ectzl": "Niveau 2 · Mathématiques pour la robotique",
 "yzuzcpzvm1": "Niveau 3 · Cinématique des robots",
 "1mv4s7ruhul": "Niveau 4 · Dynamique et commande",
 "1he56qq0psq": "Niveau 5 · Robots mobiles",
 "ezrz35ijs6": "Niveau 6 · Robotique intelligente et Master",
 "19vx26vb6n7": "12 leçons courtes, environ 50 minutes au total. Lisez-les dans l'ordre, répondez à la question de fin de chaque leçon, puis cochez-la. Votre progression est enregistrée dans ce navigateur et apparaît dans le parcours de la page d'accueil. Quand vous avez fini, des cours plus longs vont plus loin (voir les cartes ci-dessus) : maths, modélisation complète, singularités, commande, perception et IA, et le monde réel.",
 "2bkljlnfmeh": "Aller au cours sur les singularités →"
});
// END courses
