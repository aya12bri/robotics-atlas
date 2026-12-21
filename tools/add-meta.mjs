// add-meta.mjs — adds the search and share tags (description, canonical, Open Graph, Twitter card, favicon) to every page,
// and writes sitemap.xml and robots.txt. Idempotent: run it after the build scripts (they rewrite the pages).
//   node tools/add-meta.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://roboticsatlas.ayabriksine.com', NAME = 'Robotics Atlas', IMG = SITE + '/og-image.jpg';
const DESC = {
  'learn.html': 'Twelve short robotics lessons: joints, frames, DH tables, kinematics, control and AI, each with a question and live 3D examples.',
  'learn-maths.html': 'A 2-axis arm from zero: angles, the DH table and the laws of motion, step by step with interactive examples.',
  'learn-model.html': 'The full course on robot modelling: frames, DH and DHM parameters, forward and inverse kinematics, with a live 3D arm.',
  'learn-singularities.html': 'Singularities and the Jacobian explained with a live robot: why some poses lose motion and how robots avoid them.',
  'learn-control.html': 'Dynamics, actuators and control of robot arms: torque, motors, PID loops and trajectories, with interactive examples.',
  'learn-intelligence.html': 'How robots perceive, plan and decide: sensors, vision, path planning and AI, explained step by step.',
  'learn-world.html': 'Robots in the real world: where industrial, collaborative, mobile and humanoid robots are used, and how to choose one.',
  'learn-mobile.html': 'Wheeled mobile robots, part 1: the maths from zero, every wheel and drive (differential, car, omni, Mecanum, swerve), constraints, ICR, maneuverability and holonomy.',
  'learn-mobile-pro.html': 'Wheeled mobile robots, part 2: motion control, path following, planning, odometry calibration, Kalman filter, motor sizing, ROS 2, safety, exam and labs.',
  'learn-python.html': 'Python for robotics from zero: variables and types, angles and the math module, conditions and loops, functions and forward kinematics, lists and dictionaries, NumPy vectors and matrices, Matplotlib plots and data files, classes and a first proportional controller, with exercises and detailed solutions.',
  'learn-electronics.html': 'Electronics and Arduino from zero: voltage, current and Ohm\'s law, the LED resistor and the voltage divider, batteries and regulators, Arduino pins, setup and loop, buttons, analog sensors and ultrasound, PWM and MOSFETs, the H-bridge and the encoder, servos and steppers, and a first robot with a proportional controller.',
  'learn-medical.html': 'Medical robotics at Master level: the history of surgery and imaging, robotic assistance with the doctor in the loop, degrees of freedom, the trocar and the remote centre of motion, co-manipulation, safety, sterility and regulation, the robots of hospitals and robotic tele-ultrasound.',
  'learn-comms.html': 'Robot communication from zero: bits and baud rate, the UART frame, I²C with pull-ups and an IMU, SPI modes and a magnetic encoder, the CAN bus with bit stuffing and arbitration, RS-485 and Modbus RTU with CRC-16, errors and CRCs, and how to choose and debug the network of a robot, with every signal drawn bit by bit.',
  'learn-plc.html': 'Industrial automation from zero: the PLC and its scan cycle, wiring PNP and NPN sensors and NC stop buttons, ladder logic and the latch, Set/Reset and edges, TON/TOF/TP timers and counters, Grafcet and its translation into ladder and structured text, Siemens, Schneider, Omron, Mitsubishi and Allen-Bradley addressing, emergency stop and ISO 13849, 4–20 mA scaling and commissioning. Live labs and exercises.',
  'learn-netind.html': 'Industrial networks from zero: the automation pyramid, PROFIBUS DP and PA (speeds, lengths, terminations, GSD), Ethernet and IP for PLCs, how a switch learns MAC addresses, VLANs and priorities, PROFINET (device names, DCP, update time, watchdog, RT and IRT, PROFIsafe), MRP rings and cabling, OPC UA and MQTT, EtherNet/IP, EtherCAT, Modbus TCP, IEC 62443 security and Wireshark diagnostics. Live labs and exercises.',
  'learn-mathkit.html': 'The maths of robotics, one tool per lesson: trigonometry, vectors, matrices, rotations, homogeneous transformations, standard DH and modified DH (DHM), derivatives, probability and quaternions, with worked examples, exercises and quizzes.',
  'learn-armlab.html': 'Code a robot arm in Python: forward kinematics, a DH engine, exact and numerical inverse kinematics, trajectories, a real 3-servo arm with an Arduino, an exam and five labs.',
  'learn-advanced.html': 'Advanced robotics at Master level: parallel robots (Delta, Stewart), LQR, model predictive control, legged robots and the ZMP, quadrotors, vision in practice and reinforcement learning.',
  'learn-kalman.html': 'Data fusion and the Kalman filter: sensors of autonomous navigation, covariance and confidence ellipses, the best linear estimator, the Kalman filter and the EKF in 3D labs, UWB beacons and multi-sensor fusion.',
  'learn-transmission.html': 'Mechanical transmissions and grippers: belts, gears, backlash, racks, screws and worms, planetary gears and harmonic drives meshing in 3D, sizing a robot joint, and grippers with their gripping force.',
  'learn-parallel.html': 'Workspaces, motion modes and parallel robots: joint and operational spaces, from joint limits to the workspace, linear and joint motions, aspects and redundancy, Grübler mobility, five-bar and 3-RPR models and singularities in 3D labs.',
  'cylindrical.html': 'Interactive 3D cylindrical robot (R-P-P): a column that turns, a carriage that goes up, an arm that slides; DH and DHM tables, direct and inverse models, hollow-cylinder workspace.',
  'spherical.html': 'Interactive 3D spherical (polar) robot (R-R-P), the structure of the Unimate: DH and DHM tables, spherical coordinates, direct and inverse models, workspace.',
  'redundant.html': 'Interactive 3D 7-axis redundant robot (KUKA LBR iiwa): DH and DHM tables, elbow angle and self-motion, the tool stays still while the arm moves.',
  'cable.html': 'Interactive cable robot (cable-driven parallel robot, 8 cables or 4 suspended): cable lengths and winches, tensions that can only pull, wrench matrix, workspace, 3D anatomy and the inside of a winch, uses (Skycam, FAST).',
  'hexapod.html': 'Interactive hexapod (Gough-Stewart platform, 6-UPS): six legs, inverse model, Newton direct model, Jacobian and parallel singularities, uses.',
  'learn-teleop.html': 'Teleoperation, cobotics, control architectures and safety (Master level): master-slave labs in 3D (position-position, force-position, four channels, wave variables), co-manipulation, the PAT architecture, risk assessment and CE marking.',
  'learn-ros.html': 'ROS 2 from zero: nodes, topics, your first Python nodes, services, actions, launch files, tf2, URDF, simulation, Nav2, MoveIt 2 and a first complete project.',
  'certificate.html': 'Your Robotics Atlas certificates: finish a course and get a certificate with your name, to print or save as PDF. Save or restore your progress.',
  'offline.html': 'You are offline. The pages of Robotics Atlas you already opened, or downloaded, can still be read here.',
  'glossary.html': 'The robotics glossary: every word of every course in one place, with its meaning in English and French and the lesson that explains it.',
  'revision.html': 'Printable revision sheets of every robotics course: the essentials of each lesson, the main formulas and the key terms, to print or save as PDF.',
  'sensors.html': 'A live sensor test bench: encoder, IMU (gyroscope drift, accelerometer noise, complementary filter), 2D lidar, camera distortion and stereo depth, ultrasonic range finder and GNSS (multipath, SBAS, RTK, fusion), with challenges and a guide to choose a sensor, plus a force sensor, an infrared distance sensor, a magnetometer and a limit switch.',
  'exam.html': 'The final exams of the robotics courses: 12 corrected questions per course, with explanations; pass them to get the certificates.',
  'workshop.html': 'A robot arm writes your first name with a pen: live joint angles and speeds, inverse kinematics step by step with real numbers, adjustable arm lengths, G-code and CSV export, and a fault-finding game.',
  'mystery.html': 'A guessing game: a robot hides behind a moving silhouette. Watch how it moves, ask for clues and guess which of 16 robots it is, then see it in colour and open its page.',
  'sandbox.html': 'A programming sandbox: program a 3D SCARA or 6-axis robot (linear and joint moves, gripper, loops), complete three missions and export the program in an ABB RAPID or KUKA KRL style.',
  'projects.html': 'Three guided robotics projects: a 2-axis servo arm on Arduino, a PID line follower and a ROS 2 mobile robot with a lidar, with parts, prices, wiring, code and tests.',
  'about.html': 'About Robotics Atlas: what the site offers, how the courses are made, sources, privacy, and how to report an error.',
  'review.html': 'Spaced-repetition reviews of robotics: the questions come back after 1, 3, 7, 16 and 35 days until you know them.',
  'build.html': 'A hands-on 3D workshop: choose a robot, discover its parts, assemble it, understand its joints and degrees of freedom, move it and see how its motion is computed.',
  'automation.html': 'Complete automation projects on real PLCs: a water tower (Siemens S7-1200), a generator transfer switch (Schneider M221), a star-delta compressor (Omron CP2E), a two-pump lift station (Allen-Bradley Micro850), traffic lights with pedestrian call (Siemens LOGO!) and a car park barrier with counter (Mitsubishi FX5U). Specification, wiring, Grafcet, ladder, live simulation and automatic checks.',
  'components.html': 'Electronic and industrial components for robots and machines: microcontrollers, motors, drivers, batteries, sensors, radios, PLCs, contactors and pneumatics, with their pins and classic mistakes, and a wiring bench that checks voltages, currents, grounds and buses.',
  'arm.html': 'Interactive 3D model of a 3-DOF robot arm: move each joint, see the kinematic diagram, the DH table and the Jacobian.',
  'gantry.html': 'Interactive 3D Cartesian gantry robot with three sliding axes: kinematics, workspace and pick and place.',
  'scara.html': 'Interactive 3D SCARA robot: closed-form inverse kinematics, DH table and a pick-and-place demo.',
  'articulated.html': 'Interactive 3D model of a 6-axis industrial robot with a spherical wrist: DH tables, inverse kinematics and pick and place.',
  'cobot.html': 'Interactive 3D model of a UR5-style collaborative robot: real parameters, offset wrist, force limiting and pick and place.',
  'delta.html': 'Interactive 3D Delta (parallel) robot: three arms and parallelograms, inverse kinematics and a fast pick-and-place demo.',
  'mobile.html': 'Interactive 3D differential-drive mobile robot: wheel speeds, turning circle, odometry and programs you can run.',
  'wheels.html': 'Mobile robot wheels and drives: fixed, castor, omni, Mecanum and ball wheels, drive layouts, sensors and a simulator.',
  'compare.html': 'Compare robots side by side: choose up to three robots and see their structure, arm geometry, joints, workspace, use, applications and safety, with the differences highlighted.',
  'practice.html': 'Practise robotics: build a robot in 3D, program it, test sensors, drive mobile robots, code an arm in Python and follow real projects.',
  'anatomy.html': 'Anatomy in 3D: look inside every robot, its joints with an X-ray mode, the motors, gearboxes and every component of the cell.',
  'anatomy-scara.html': '3D anatomy of a SCARA robot: its joints, motors, gearboxes and controller, with an X-ray mode.',
  'anatomy-cobot.html': '3D anatomy of a collaborative robot: joints, motors, brakes, sensors and controller, with an X-ray mode.',
  'anatomy-delta.html': '3D anatomy of a Delta robot: motors, arms, parallelograms and the platform, with an X-ray mode.',
  'anatomy-gantry.html': '3D anatomy of a Cartesian gantry: rails, belts, motors and the end effector, with an X-ray mode.',
  'anatomy-mobile.html': '3D anatomy of a differential-drive mobile robot: wheels, motors, battery, sensors and controller, with an X-ray mode.',
  'anatomy-wheels.html': '3D anatomy of seven wheel types: fixed, castor, steered, omni, Mecanum, ball and track, with an X-ray mode.',
  'anatomy-drives.html': '3D anatomy of eight drive layouts for mobile robots: differential, Ackermann, omni, Mecanum and more.',
  'anatomy-stewart.html': '3D anatomy of a Stewart platform: six legs, actuators and joints, with an X-ray mode.',
  'anatomy-quadrotor.html': '3D anatomy of a quadrotor drone that really flies: motors, ESC, flight controller, battery and sensors, with an X-ray mode.',
  'anatomy-tracked.html': '3D anatomy of a tracked robot that really drives: tracks, sprockets, road wheels, motors, sensors and skid steering, with an X-ray mode.',
  'anatomy-quadruped.html': '3D anatomy of a quadruped robot that really trots: 12 joints, legs, cameras, battery and computer, with an X-ray mode.',
  'anatomy-auv.html': '3D anatomy of an autonomous underwater robot (AUV): propeller, fins, pressure hull, sonars and navigation without GPS, with an X-ray mode.',
  'anatomy-humanoid.html': '3D anatomy of a humanoid robot that really walks: gait, leg kinematics, balance, actuators and battery, with an X-ray mode.'
};
const DESC_FR = {
  'index.html': 'Un atlas illustré des types de robots : tâches, schémas cinématiques, tables DH et modèles 3D interactifs, avec des cours gratuits en français.',
  'learn.html': 'Douze leçons courtes de robotique : liaisons, repères, tables DH, cinématique, commande et IA, chacune avec une question et des exemples 3D en direct.',
  'learn-maths.html': 'Un bras à 2 axes à partir de zéro : les angles, la table DH et les lois du mouvement, pas à pas avec des exemples interactifs.',
  'learn-model.html': 'Le cours complet de modélisation des robots : repères, paramètres DH et DHM, modèles géométriques direct et inverse, avec un bras 3D en direct.',
  'learn-singularities.html': 'Les singularités et la jacobienne expliquées avec un robot en direct : pourquoi certaines poses perdent des mouvements et comment les robots les évitent.',
  'learn-control.html': 'Dynamique, actionneurs et commande des bras robotiques : couples, moteurs, boucles PID et trajectoires, avec des exemples interactifs.',
  'learn-intelligence.html': 'Comment les robots perçoivent, planifient et décident : capteurs, vision, planification de trajectoire et IA, expliqués pas à pas.',
  'learn-world.html': 'Les robots dans le monde réel : où sont utilisés les robots industriels, collaboratifs, mobiles et humanoïdes, les grands fabricants, et comment en choisir un.',
  'learn-mobile.html': 'Robots mobiles à roues, partie 1 : les maths à partir de zéro, toutes les roues et motorisations (différentielle, voiture, omni, Mecanum, swerve), contraintes, CIR, manœuvrabilité et holonomie.',
  'learn-mobile-pro.html': 'Robots mobiles à roues, partie 2 : commande du mouvement, suivi de trajectoire, planification, étalonnage de l\'odométrie, filtre de Kalman, dimensionnement des moteurs, ROS 2, sécurité, examen et TP.',
  'learn-python.html': 'Python pour la robotique depuis zéro : variables et types, angles et module math, conditions et boucles, fonctions et modèle direct, listes et dictionnaires, vecteurs et matrices NumPy, graphiques Matplotlib et fichiers de données, classes et un premier correcteur proportionnel, avec exercices et solutions détaillées.',
  'learn-electronics.html': 'Électronique et Arduino depuis zéro : tension, courant et loi d\'Ohm, la résistance d\'une LED et le pont diviseur, batteries et régulateurs, broches, setup et loop de l\'Arduino, boutons, capteurs analogiques et ultrasons, PWM et MOSFET, pont en H et codeur, servos et pas à pas, et un premier robot avec un correcteur proportionnel.',
  'learn-medical.html': 'Robotique médicale niveau Master : l\'histoire de la chirurgie et de l\'imagerie, l\'assistance robotique avec le médecin dans la boucle, les degrés de liberté, le trocart et le centre de rotation déporté, la comanipulation, la sécurité, la stérilité et la réglementation, les robots des hôpitaux et la télé-échographie robotisée.',
  'learn-comms.html': 'La communication des robots depuis zéro : bits et débit, la trame UART, l\'I²C avec résistances de tirage et une IMU, les modes SPI et un codeur magnétique, le bus CAN avec bourrage et arbitrage, le RS-485 et Modbus RTU avec CRC-16, erreurs et CRC, et comment choisir et déboguer le réseau d\'un robot, avec chaque signal dessiné bit par bit.',
  'learn-plc.html': 'Les automatismes industriels depuis zéro : l\'automate et son cycle, câbler des capteurs PNP et NPN et des arrêts NF, le ladder et l\'auto-maintien, Set/Reset et fronts, temporisations TON/TOF/TP et compteurs, le Grafcet et sa traduction en ladder et en texte structuré, l\'adressage Siemens, Schneider, Omron, Mitsubishi et Allen-Bradley, arrêt d\'urgence et ISO 13849, mise à l\'échelle 4–20 mA et mise en service. Labos en direct et exercices.',
  'learn-netind.html': 'Les réseaux industriels depuis zéro : la pyramide de l\'automatisation, PROFIBUS DP et PA (vitesses, longueurs, terminaisons, GSD), Ethernet et IP pour les automates, comment un switch apprend les adresses MAC, VLAN et priorités, PROFINET (noms d\'appareils, DCP, temps de rafraîchissement, chien de garde, RT et IRT, PROFIsafe), anneaux MRP et câblage, OPC UA et MQTT, EtherNet/IP, EtherCAT, Modbus TCP, sécurité CEI 62443 et diagnostic Wireshark. Labos en direct et exercices.',
  'learn-mathkit.html': 'Les maths de la robotique, un outil par leçon : trigonométrie, vecteurs, matrices, rotations, transformations homogènes, DH standard et modifié (DHM), dérivées, probabilités et quaternions, avec exercices corrigés.',
  'learn-armlab.html': 'Coder un bras robotique en Python : modèle direct, moteur DH, modèle inverse exact et numérique, trajectoires, un vrai bras à 3 servos avec un Arduino, un examen et cinq TP.',
  'learn-advanced.html': 'Robotique avancée niveau Master : robots parallèles (Delta, Stewart), LQR, commande prédictive, robots à pattes et ZMP, quadrirotors, vision en pratique et apprentissage par renforcement.',
  'learn-kalman.html': 'Fusion de données et filtre de Kalman : capteurs de la navigation autonome, covariance et ellipses de confiance, meilleur estimateur linéaire, filtre de Kalman et EKF en labos 3D, balises UWB et fusion multicapteur.',
  'learn-transmission.html': 'Transmissions mécaniques et préhenseurs : courroies, engrenages, jeu, crémaillères, vis et vis sans fin, trains planétaires et harmonic drives qui engrènent en 3D, dimensionnement d\'une articulation et préhenseurs avec leur force de serrage.',
  'learn-parallel.html': 'Espaces de travail, modes de déplacement et robots parallèles : espaces articulaire et opérationnel, des limites articulaires à l\'espace de travail, déplacements linéaires et articulaires, aspects et redondance, mobilité de Grübler, modèles et singularités du cinq barres et du 3-RPR en labos 3D.',
  'cylindrical.html': 'Robot cylindrique (R-P-P) en 3D interactif : une colonne qui tourne, un chariot qui monte, un bras qui coulisse ; tableaux DH et DHM, modèles direct et inverse, espace de travail en cylindre creux.',
  'spherical.html': 'Robot sphérique (polaire) R-R-P en 3D interactif, la structure de l\'Unimate : tableaux DH et DHM, coordonnées sphériques, modèles direct et inverse, espace de travail.',
  'redundant.html': 'Robot redondant 7 axes (KUKA LBR iiwa) en 3D interactif : tableaux DH et DHM, angle de coude et mouvement propre, l\'outil reste immobile pendant que le bras bouge.',
  'cable.html': 'Robot à câbles interactif (robot parallèle à câbles, 8 câbles ou 4 suspendus) : longueurs des câbles et treuils, tensions qui ne peuvent que tirer, matrice des torseurs, espace de travail, anatomie 3D et intérieur d\'un treuil, applications (Skycam, FAST).',
  'hexapod.html': 'Hexapode (plateforme de Gough-Stewart, 6-UPS) interactif : six jambes, modèle inverse, modèle direct par Newton, jacobienne et singularités parallèles, applications.',
  'learn-teleop.html': 'Téléopération, cobotique, architectures de contrôle et sécurité (niveau Master) : labos maître-esclave en 3D (position-position, force-position, quatre canaux, variables d\'onde), comanipulation, architecture PAT, analyse des risques et marquage CE.',
  'learn-ros.html': 'ROS 2 à partir de zéro : nœuds, topics, vos premiers nœuds Python, services, actions, fichiers launch, tf2, URDF, simulation, Nav2, MoveIt 2 et un premier projet complet.',
  'certificate.html': 'Vos certificats Robotics Atlas : terminez un cours et obtenez un certificat à votre nom, à imprimer ou à enregistrer en PDF. Sauvegardez ou restaurez votre progression.',
  'glossary.html': 'Le glossaire de la robotique : tous les mots de tous les cours au même endroit, avec leur sens en français et en anglais et la leçon qui les explique.',
  'revision.html': 'Fiches de révision imprimables de tous les cours de robotique : l\'essentiel de chaque leçon, les formules principales et les termes clés, à imprimer ou en PDF.',
  'sensors.html': 'Un banc d\'essai des capteurs en direct : codeur, IMU (dérive du gyroscope, bruit de l\'accéléromètre, filtre complémentaire), lidar 2D, distorsion de caméra et stéréo, télémètre à ultrasons, GNSS (multitrajets, SBAS, RTK, fusion), avec des défis et un guide pour choisir un capteur, plus un capteur d\'effort, un capteur infrarouge, un magnétomètre et un fin de course.',
  'exam.html': 'Les examens finaux des cours de robotique : 12 questions corrigées par cours, avec explications, et un examen blanc chronométré ; réussissez-les pour obtenir les certificats.',
  'workshop.html': 'Un bras robot écrit votre prénom au stylo : angles et vitesses des articulations en direct, cinématique inverse pas à pas avec les vraies valeurs, longueurs du bras réglables, export G-code et CSV, et un jeu de diagnostic de panne.',
  'mystery.html': 'Un jeu de devinettes : un robot se cache derrière une silhouette qui bouge. Observez sa façon de bouger, demandez des indices et devinez lequel des 16 robots c\'est, puis voyez-le en couleur et ouvrez sa page.',
  'sandbox.html': 'Un bac à sable de programmation : programmez un robot SCARA ou 6 axes en 3D (mouvements linéaires et articulaires, pince, boucles), réussissez trois missions et exportez le programme dans le style RAPID d\'ABB ou KRL de KUKA.',
  'projects.html': 'Trois projets de robotique guidés : un bras à 2 servos sur Arduino, un suiveur de ligne PID et un robot mobile ROS 2 avec lidar, avec pièces, prix, câblage, code et tests.',
  'about.html': 'À propos de Robotics Atlas : ce que propose le site, comment les cours sont faits, les sources, la confidentialité et comment signaler une erreur.',
  'review.html': 'Révisions espacées de robotique : les questions reviennent après 1, 3, 7, 16 et 35 jours jusqu\'à ce que vous les sachiez.',
  'build.html': 'Un atelier 3D pratique : choisissez un robot, découvrez ses pièces, assemblez-le, comprenez ses liaisons et ses degrés de liberté, faites-le bouger et voyez comment son mouvement est calculé.',
  'automation.html': 'Des projets d\'automatisme complets sur de vrais automates : un château d\'eau (Siemens S7-1200), un inverseur réseau/groupe (Schneider M221), un compresseur étoile-triangle (Omron CP2E), un poste de relevage (Allen-Bradley Micro850), des feux avec appel piéton (Siemens LOGO!) et une barrière de parking avec compteur (Mitsubishi FX5U). Cahier des charges, câblage, Grafcet, ladder, simulation en direct et vérifications automatiques.',
  'components.html': 'Les composants électroniques et industriels des robots et des machines : microcontrôleurs, moteurs, drivers, batteries, capteurs, radios, automates, contacteurs et pneumatique, avec leurs broches et leurs erreurs classiques, et un banc de câblage qui vérifie tensions, courants, masses et bus.',
  'arm.html': 'Modèle 3D interactif d\'un bras robotique à 3 axes : bougez chaque articulation, voyez le schéma cinématique, la table DH et la jacobienne.',
  'gantry.html': 'Robot cartésien (portique) 3D interactif à trois axes linéaires : cinématique, espace de travail et prise-dépose.',
  'scara.html': 'Robot SCARA 3D interactif : modèle inverse analytique, table DH et démonstration de prise-dépose.',
  'articulated.html': 'Modèle 3D interactif d\'un robot industriel 6 axes à poignet sphérique : tables DH, modèle inverse et prise-dépose.',
  'cobot.html': 'Modèle 3D interactif d\'un robot collaboratif de type UR5 : paramètres réels, poignet déporté, limitation d\'effort et prise-dépose.',
  'delta.html': 'Robot Delta (parallèle) 3D interactif : trois bras et parallélogrammes, modèle inverse et démonstration de prise-dépose rapide.',
  'mobile.html': 'Robot mobile à entraînement différentiel en 3D interactif : vitesses des roues, rayon de virage, odométrie et programmes à exécuter.',
  'wheels.html': 'Les roues et motorisations des robots mobiles : roues fixes, folles, omni, Mecanum et sphériques, configurations, capteurs et un simulateur.',
  'compare.html': 'Comparer des robots côte à côte : choisissez jusqu\'à trois robots et voyez leur structure, la géométrie du bras, les liaisons, l\'espace de travail, l\'usage, les applications et la sécurité, avec les différences mises en évidence.',
  'practice.html': 'Pratiquer la robotique : construire un robot en 3D, le programmer, tester des capteurs, conduire des robots mobiles, coder un bras en Python et suivre de vrais projets.',
  'anatomy.html': 'Anatomie 3D : regardez à l\'intérieur de chaque robot, ses articulations en mode rayons X, les moteurs, réducteurs et tous les composants de la cellule.',
  'anatomy-scara.html': 'Anatomie 3D d\'un robot SCARA : ses articulations, moteurs, réducteurs et sa commande, avec un mode rayons X.',
  'anatomy-cobot.html': 'Anatomie 3D d\'un robot collaboratif : articulations, moteurs, freins, capteurs et commande, avec un mode rayons X.',
  'anatomy-delta.html': 'Anatomie 3D d\'un robot Delta : moteurs, bras, parallélogrammes et plateforme, avec un mode rayons X.',
  'anatomy-gantry.html': 'Anatomie 3D d\'un portique cartésien : rails, courroies, moteurs et effecteur, avec un mode rayons X.',
  'anatomy-mobile.html': 'Anatomie 3D d\'un robot mobile à entraînement différentiel : roues, moteurs, batterie, capteurs et commande, avec un mode rayons X.',
  'anatomy-wheels.html': 'Anatomie 3D de sept types de roues : fixe, folle, orientable, omni, Mecanum, sphérique et chenille, avec un mode rayons X.',
  'anatomy-drives.html': 'Anatomie 3D de huit configurations de robots mobiles : différentielle, Ackermann, omni, Mecanum et d\'autres.',
  'anatomy-stewart.html': 'Anatomie 3D d\'une plateforme de Stewart : six jambes, actionneurs et liaisons, avec un mode rayons X.',
  'anatomy-quadrotor.html': 'Anatomie 3D d\'un drone quadrirotor qui vole vraiment : moteurs, ESC, contrôleur de vol, batterie et capteurs, avec un mode rayons X.',
  'anatomy-tracked.html': 'Anatomie 3D d\'un robot à chenilles qui roule vraiment : chenilles, barbotins, galets, moteurs, capteurs et direction par glissement, avec un mode rayons X.',
  'anatomy-quadruped.html': 'Anatomie 3D d\'un robot quadrupède qui trotte vraiment : 12 articulations, pattes, caméras, batterie et ordinateur, avec un mode rayons X.',
  'anatomy-auv.html': 'Anatomie 3D d\'un robot sous-marin autonome (AUV) : hélice, gouvernes, coque étanche, sonars et navigation sans GPS, avec un mode rayons X.',
  'anatomy-humanoid.html': 'Anatomie 3D d\'un robot humanoïde qui marche vraiment : marche, cinématique des jambes, équilibre, actionneurs et batterie, avec un mode rayons X.'
};
const GTM = `    <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-56S56W3V"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
    </script>
`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// every page has a French twin made by build-fr.mjs (learn.html -> learn-fr.html), except the 404 and offline pages
const pages = fs.readdirSync(root).filter((f) => f.endsWith('.html') && f !== '404.html' && !fs.readFileSync(path.join(root, f), 'utf8').includes('http-equiv="refresh"')).sort();   // not the old addresses that lead to another page
const url = (f) => (f === 'index.html' ? SITE + '/' : SITE + '/' + f.replace(/\.html$/, ''));
const isFr = (f) => /-fr\.html$/.test(f), enOf = (f) => f.replace(/-fr\.html$/, '.html'), frOf = (f) => f.replace(/\.html$/, '-fr.html');
const twin = (f) => (isFr(f) || pages.includes(frOf(f)));
for (const f of pages) {
  const file = path.join(root, f); let h = fs.readFileSync(file, 'utf8'), fr = isFr(f);
  h = h.replace(/ *<!-- seo -->[\s\S]*?<!-- \/seo -->\n/, '');
  h = h.replace(/<html\b([^>]*)>/, (all, a) => `<html lang="${fr ? 'fr' : 'en'}"${a.replace(/\slang="[^"]*"/, '')}>`);
  const title = (h.match(/<title>([^<]*)<\/title>/) || [])[1]; if (!title) { console.log('no title:', f); continue; }
  const own = h.match(/<meta name="description" content="([^"]*)"/);
  const desc = fr ? DESC_FR[enOf(f)] : own ? own[1] : DESC[f]; if (!desc) { console.log('no description:', f); continue; }
  if (fr && own) h = h.replace(own[0], `<meta name="description" content="${esc(desc)}"`);
  const alt = twin(f) ? [`<link rel="alternate" hreflang="en" href="${url(enOf(f))}" />`, `<link rel="alternate" hreflang="fr" href="${url(fr ? f : frOf(f))}" />`, `<link rel="alternate" hreflang="x-default" href="${url(enOf(f))}" />`] : [];
  const tags = [
    own ? null : `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="canonical" href="${url(f)}" />`, ...alt, `<meta property="og:locale" content="${fr ? 'fr_FR' : 'en_US'}" />`,
    /rel="icon"/.test(h) ? null : '<link rel="icon" type="image/svg+xml" href="/logo.svg" />',
    `<meta property="og:type" content="website" />`, `<meta property="og:site_name" content="${NAME}" />`,
    `<meta property="og:title" content="${esc(title)}" />`, `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:url" content="${url(f)}" />`, `<meta property="og:image" content="${IMG}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    // offline mode: the site can be installed as an app (manifest, service worker in nav.js)
    '<link rel="manifest" href="/manifest.webmanifest" />', '<meta name="theme-color" content="#2f6bff" />', '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />'
  ].filter(Boolean);
  h = h.replace(/(<title>[^<]*<\/title>\n)/, `$1    <!-- seo -->\n${tags.map((t) => '    ' + t + '\n').join('')}    <!-- /seo -->\n`);
  // Google Tag Manager, at the top of <head> (not on the offline page)
  h = h.replace(/ *<!-- gtm -->[\s\S]*?<!-- \/gtm -->\n/, '');
  if (f !== 'offline.html') h = h.replace(/(<head>\n)/, `$1    <!-- gtm -->\n${GTM}    <!-- /gtm -->\n`);
  fs.writeFileSync(file, h);
}
const urls = pages.filter((f) => f !== 'offline.html').map((f) => `  <url><loc>${url(f)}</loc>` +
  (twin(f) ? `<xhtml:link rel="alternate" hreflang="en" href="${url(enOf(f))}"/><xhtml:link rel="alternate" hreflang="fr" href="${url(isFr(f) ? f : frOf(f))}"/>` : '') + '</url>').join('\n');
fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`);
fs.writeFileSync(path.join(root, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log('pages', pages.length);
