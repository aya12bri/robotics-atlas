// build-home.mjs — adds the robot catalogue (every robot by family, with its interactive page and its 3D anatomy) to the home page, with its French texts.
//   node tools/build-home.mjs      (idempotent)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { REG, reset, tx } from './lib.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
reset();
// the robot catalogue of the home page, by family. Each robot: [name, kinematics tag, one simple sentence for a beginner,
// its interactive page (or null), its 3D anatomy page (or null), thumbnail]. Each robot appears once, with its two pages.
const FAMILIES = [
  ['ser', ['Serial arms', 'Bras série'], ['One chain of joints from the base to the tool: they pick, place, weld and assemble.', 'Une seule chaîne d\'articulations de la base à l\'outil : ils prennent, posent, soudent et assemblent.'], [
    [['3-axis arm', 'Bras 3 axes'], 'R-R-R', ['The simplest arm that reaches a point in space.', 'Le bras le plus simple qui atteint un point de l\'espace.'], 'arm.html', 'arm.html#inside', 'robot-arm'],
    [['Gantry', 'Cartésien'], 'P-P-P', ['Three straight axes X, Y, Z: simple, precise, can be huge.', 'Trois axes droits X, Y, Z : simple, précis, peut être immense.'], 'gantry.html', 'gantry.html#anatomy', 'anatomy-gantry'],
    [['Cylindrical', 'Cylindrique'], 'R-P-P', ['A column that turns, a carriage that goes up, an arm that comes out.', 'Une colonne qui tourne, un chariot qui monte, un bras qui sort.'], 'cylindrical.html', 'cylindrical.html#inside', 'robot-cylindrical'],
    [['Spherical', 'Sphérique'], 'R-R-P', ['Two angles and a telescopic arm: the very first industrial robot.', 'Deux angles et un bras télescopique : le tout premier robot industriel.'], 'spherical.html', 'spherical.html#inside', 'robot-spherical'],
    [['SCARA', 'SCARA'], 'R-R-P-R', ['Very fast for assembling small parts on a table.', 'Très rapide pour assembler de petites pièces sur une table.'], 'scara.html', 'scara.html#anatomy', 'anatomy-scara'],
    [['6-axis', '6 axes'], '6 × R', ['The arm of car factories: strong, fast, inside a cage.', 'Le bras des usines automobiles : fort, rapide, dans une cage.'], 'articulated.html', 'articulated.html#anatomy', 'anatomy'],
    [['Cobot', 'Cobot'], '6 × R', ['A gentle arm that works next to people, without a cage.', 'Un bras doux qui travaille à côté des personnes, sans cage.'], 'cobot.html', 'cobot.html#anatomy', 'anatomy-cobot'],
    [['Redundant (7-axis)', 'Redondant (7 axes)'], '7 × R', ['One joint too many, on purpose: the elbow moves, the tool stays still.', 'Une articulation de trop, exprès : le coude bouge, l\'outil reste immobile.'], 'redundant.html', 'redundant.html#inside', 'robot-redundant']]],
  ['par', ['Parallel', 'Parallèles'], ['Several chains hold one platform.', 'Plusieurs chaînes tiennent une plateforme.'], [
    [['Delta', 'Delta'], ['Parallel', 'Parallèle'], ['Picks hundreds of chocolates per minute.', 'Prend des centaines de chocolats par minute.'], 'delta.html', 'delta.html#anatomy', 'anatomy-delta'],
    [['Hexapod', 'Hexapode'], '6-UPS', ['Six legs move a platform in 6 directions: flight simulators.', 'Six jambes bougent une plateforme dans 6 directions : simulateurs de vol.'], 'hexapod.html', 'hexapod.html#anatomy', 'anatomy-stewart']]],
  ['mob', ['On wheels and tracks', 'À roues et à chenilles'], ['Robots that roll on wheels or on tracks.', 'Des robots qui roulent sur des roues ou des chenilles.'], [
    [['Mobile robot', 'Robot mobile'], ['2 wheels', '2 roues'], ['Two motor wheels: it goes forward and turns.', 'Deux roues motrices : il avance et tourne.'], 'mobile.html', 'mobile.html#anatomy', 'anatomy-mobile'],
    [['Wheels', 'Roues'], ['7 types', '7 types'], ['From the simple wheel to the omni and Mecanum wheel.', 'De la roue simple à la roue omni et Mecanum.'], 'wheels.html', 'anatomy-wheels.html', 'anatomy-wheels'],
    [['Tracked robot', 'Robot à chenilles'], ['2 tracks', '2 chenilles'], ['Two tracks like a small tank: stairs, mud and rubble.', 'Deux chenilles comme un petit char : escaliers, boue et gravats.'], null, 'anatomy-tracked.html', 'anatomy-tracked']]],
  ['leg', ['On legs', 'À pattes'], ['They walk: on two legs like us, or on four like a dog.', 'Ils marchent : sur deux jambes comme nous, ou sur quatre comme un chien.'], [
    [['Humanoid', 'Humanoïde'], ['2 legs', '2 jambes'], ['Walks on two legs and keeps its balance.', 'Marche sur deux jambes et garde son équilibre.'], null, 'anatomy-humanoid.html', 'anatomy-humanoid'],
    [['Quadruped', 'Quadrupède'], ['4 legs', '4 pattes'], ['Trots on four legs and climbs stairs, like Spot.', 'Trotte sur quatre pattes et monte les escaliers, comme Spot.'], null, 'anatomy-quadruped.html', 'anatomy-quadruped']]],
  ['air', ['Aerial and underwater', 'Aériens et sous-marins'], ['They fly in the air or dive under water.', 'Ils volent dans les airs ou plongent sous l\'eau.'], [
    [['Drone', 'Drone'], ['4 rotors', '4 hélices'], ['Four propellers: it flies, tilts and turns.', 'Quatre hélices : il vole, s\'incline et tourne.'], null, 'anatomy-quadrotor.html', 'anatomy-quadrotor'],
    [['Underwater robot', 'Robot sous-marin'], ['AUV', 'AUV'], ['A torpedo that dives alone and finds its way without GPS.', 'Une torpille qui plonge seule et trouve son chemin sans GPS.'], null, 'anatomy-auv.html', 'anatomy-auv']]]
];
// several ways to classify the same robots (by page of the robot: its interactive page or else its anatomy page).
// Each view: [id, name, what is classified, [[group id, name, sentence, [robot pages]], ...]]
const VIEWS = [
  ['tree', ['Tree of robot types', 'Arbre des types de robots'], ['Three big families: manipulator robotics (arms fixed to the ground), mobile robotics (robots that move around) and special robotics (the others), then their branches. Dashed: types that have no page yet.', 'Trois grandes familles : la robotique manipulatrice (des bras fixés au sol), la robotique mobile (des robots qui se déplacent) et la robotique spéciale (les autres), puis leurs branches. En pointillés : les types qui n\'ont pas encore de page.'], [
    ['t-ind', ['Manipulators › serial › industrial', 'Manipulatrice › série › industriels'], ['One chain of joints, fast and strong, in a cell.', 'Une seule chaîne d\'articulations, rapides et forts, dans une cellule.'], ['arm.html', 'gantry.html', 'cylindrical.html', 'spherical.html', 'scara.html', 'articulated.html']],
    ['t-cob', ['Manipulators › serial › collaborative', 'Manipulatrice › série › collaboratifs'], ['Cobots: they work next to people, without a cage.', 'Les cobots : ils travaillent à côté des personnes, sans cage.'], ['cobot.html', 'redundant.html']],
    ['t-par', ['Manipulators › parallel', 'Manipulatrice › parallèles'], ['Several chains hold one platform.', 'Plusieurs chaînes tiennent une plateforme.'], ['delta.html', 'hexapod.html']],
    ['t-leg', ['Mobile › legged', 'Mobile › à pattes'], ['Humanoids on two legs, quadrupeds on four.', 'Humanoïdes sur deux jambes, quadrupèdes sur quatre.'], ['anatomy-humanoid.html', 'anatomy-quadruped.html']],
    ['t-whl', ['Mobile › wheels and tracks', 'Mobile › à roues et à chenilles'], ['They roll on the ground.', 'Ils roulent sur le sol.'], ['mobile.html', 'wheels.html', 'anatomy-tracked.html']],
    ['t-air', ['Mobile › aerial', 'Mobile › aériens'], ['They fly.', 'Ils volent.'], ['anatomy-quadrotor.html']],
    ['t-sea', ['Mobile › underwater', 'Mobile › sous-marins'], ['They dive.', 'Ils plongent.'], ['anatomy-auv.html']]]],
  ['struct', ['Mechanical structure', 'Structure mécanique'], ['How the robot is built: one chain of joints (serial), several chains (parallel), or a body that moves (wheels, legs, propellers).', 'Comment le robot est construit : une seule chaîne d\'articulations (série), plusieurs chaînes (parallèle), ou un corps qui se déplace (roues, pattes, hélices).'], null],
  ['use', ['Use (ISO 8373)', 'Usage (ISO 8373)'], ['What the robot is used for and how close it works to people. The ISO 8373 standard separates industrial robots, collaborative robots and service robots.', 'À quoi sert le robot et à quelle distance des personnes il travaille. La norme ISO 8373 sépare les robots industriels, les robots collaboratifs et les robots de service.'], [
    ['ind', ['Industrial robots', 'Robots industriels'], ['Fast and strong, in a cell behind a fence or a light curtain.', 'Rapides et forts, dans une cellule derrière une barrière ou un rideau lumineux.'], ['gantry.html', 'cylindrical.html', 'spherical.html', 'scara.html', 'articulated.html', 'delta.html', 'hexapod.html']],
    ['cob', ['Collaborative robots (cobots)', 'Robots collaboratifs (cobots)'], ['Built to work next to people without a cage: limited force and speed, sensitive joints.', 'Faits pour travailler à côté des personnes sans cage : effort et vitesse limités, articulations sensibles.'], ['cobot.html', 'redundant.html']],
    ['srv', ['Service robots', 'Robots de service'], ['They help people outside the factory: logistics, hospitals, shops, homes.', 'Ils aident les personnes hors de l\'usine : logistique, hôpitaux, magasins, maisons.'], ['mobile.html', 'anatomy-humanoid.html']],
    ['fld', ['Field and exploration robots', 'Robots de terrain et d\'exploration'], ['They go where it is hard or dangerous: rubble, stairs, sky, sea.', 'Ils vont là où c\'est difficile ou dangereux : gravats, escaliers, ciel, mer.'], ['anatomy-tracked.html', 'anatomy-quadruped.html', 'anatomy-quadrotor.html', 'anatomy-auv.html']],
    ['edu', ['To learn', 'Pour apprendre'], ['Simple models to understand the basics.', 'Des modèles simples pour comprendre les bases.'], ['arm.html', 'wheels.html']]]],
  ['geo', ['Geometry of the arm', 'Géométrie du bras'], ['For arms only: the type of the first three joints (R = turns, P = slides) gives the shape of the workspace.', 'Pour les bras seulement : le type des trois premières liaisons (R = tourne, P = glisse) donne la forme de l\'espace de travail.'], [
    ['car', ['Cartesian (PPP)', 'Cartésien (PPP)'], ['A box-shaped workspace.', 'Un espace de travail en forme de boîte.'], ['gantry.html']],
    ['cyl', ['Cylindrical (RPP)', 'Cylindrique (RPP)'], ['A workspace shaped like a thick tube.', 'Un espace de travail en forme de tube épais.'], ['cylindrical.html']],
    ['sph', ['Spherical (RRP)', 'Sphérique (RRP)'], ['A workspace shaped like a thick sphere shell.', 'Un espace de travail en forme de coquille sphérique épaisse.'], ['spherical.html']],
    ['sca', ['SCARA (RRP, vertical axes)', 'SCARA (RRP, axes verticaux)'], ['Rigid vertically, compliant sideways: assembly on a table.', 'Rigide verticalement, souple latéralement : assemblage sur une table.'], ['scara.html']],
    ['ant', ['Articulated (RRR)', 'Anthropomorphe (RRR)'], ['Like a human arm: shoulder, elbow, wrist.', 'Comme un bras humain : épaule, coude, poignet.'], ['arm.html', 'articulated.html', 'cobot.html', 'redundant.html']],
    ['prl', ['Parallel', 'Parallèle'], ['Several legs hold one platform: light and very fast, or very stiff.', 'Plusieurs jambes tiennent une plateforme : léger et très rapide, ou très rigide.'], ['delta.html', 'hexapod.html']]]],
  ['env', ['Where it moves', 'Milieu de déplacement'], ['Fixed to the ground, or moving on the ground, in the air or in the water.', 'Fixé au sol, ou se déplaçant sur le sol, dans l\'air ou dans l\'eau.'], [
    ['fix', ['Fixed (manipulators)', 'Fixes (manipulateurs)'], ['Bolted to the floor, a table or a ceiling.', 'Vissés au sol, sur une table ou au plafond.'], ['arm.html', 'gantry.html', 'cylindrical.html', 'spherical.html', 'scara.html', 'articulated.html', 'cobot.html', 'redundant.html', 'delta.html', 'hexapod.html']],
    ['rol', ['On the ground: wheels and tracks', 'Au sol : roues et chenilles'], ['Efficient on flat ground.', 'Efficaces sur un sol plat.'], ['mobile.html', 'wheels.html', 'anatomy-tracked.html']],
    ['wlk', ['On the ground: legs', 'Au sol : pattes'], ['Step over obstacles and climb stairs.', 'Enjambent les obstacles et montent les escaliers.'], ['anatomy-humanoid.html', 'anatomy-quadruped.html']],
    ['sky', ['In the air', 'Dans l\'air'], ['Fly with propellers.', 'Volent avec des hélices.'], ['anatomy-quadrotor.html']],
    ['sea', ['In the water', 'Dans l\'eau'], ['Dive and navigate without GPS.', 'Plongent et naviguent sans GPS.'], ['anatomy-auv.html']]]]
];
const t = (x) => (Array.isArray(x) ? tx(x[0], x[1]) : tx(x));
const card = ([n, k, d, page, anat, img]) => {
  const main = page || anat;
  const btns = (page ? `<a class="btn sm" href="${page}">${tx('Model', 'Modèle')}</a>` : '') + (anat ? `<a class="btn sm ghost" href="${anat}">${tx('Anatomy', 'Anatomie')}</a>` : '');
  return `<div class="anat-card rcat-card"><a class="anat-img" href="${main}" tabindex="-1" aria-hidden="true"><img class="th-light" src="thumbs/${img}.jpg" alt="" width="670" height="500" loading="lazy" decoding="async"><img class="th-dark" src="thumbs/${img}-dark.jpg" alt="" width="670" height="500" loading="lazy" decoding="async"><i>${t(k)}</i></a><b><a href="${main}">${t(n)}</a></b><em>${t(d)}</em><span class="rcat-btns">${btns}</span></div>`;
};
const total = FAMILIES.reduce((a, f) => a + f[3].length, 0);
const ALL = FAMILIES.flatMap((f) => f[3]);
// the tree drawn at the top of the tree view: two families, then branches, then the robots (links)
const leaf = (pg, col) => { const r = ALL.find((x) => (x[3] || x[4]) === pg); return `<li><a href="${pg}" style="--g:${col}">${t(r[0])}</a></li>`; };
const soon = (n, col) => `<li><span class="rt-soon" style="--g:${col}" title="${tx('coming soon', 'bientôt')}">${t(n)}</span></li>`;
// the colour of each branch (the same as the group badges of the carousel)
const TCOL = { 'Serial': '#2563eb', 'Industrial': '#2563eb', 'Collaborative (cobots)': '#16a34a', 'Parallel': '#9333ea', 'Cable-driven': '#0891b2', 'Ground: wheels and tracks': '#ea580c', 'Ground: legs': '#d97706', 'Aerial': '#0284c7', 'Marine': '#4338ca', 'Space': '#64748b', 'Mobile manipulators': '#db2777', 'Worn by a person': '#db2777', 'Medical': '#db2777', 'Soft and micro': '#db2777', 'In groups': '#db2777' };
const node = (name, kids, leaves, later, col = TCOL[name[0]] || '#2563eb') => `<li><span class="rt-n" style="--g:${col}">${t(name)}</span><ul>${(kids || []).join('')}${(leaves || []).map((x) => leaf(x, col)).join('')}${(later || []).map((x) => soon(x, col)).join('')}</ul></li>`;
// the illustrated tree (a mind map read from left to right): root → 3 families → branches → robots (round photos) and types to come
const FAMS3 = [
  [['Manipulator robotics', 'Robotique manipulatrice'], '#2563eb', [
    [['Serial · industrial', 'Série · industriels'], '#2563eb', ['arm.html', 'gantry.html', 'cylindrical.html', 'spherical.html', 'scara.html', 'articulated.html'], []],
    [['Serial · cobots', 'Série · cobots'], '#16a34a', ['cobot.html', 'redundant.html'], []],
    [['Parallel', 'Parallèles'], '#9333ea', ['delta.html', 'hexapod.html'], []],
    [['Cable-driven', 'À câbles'], '#0891b2', [], [['Cable robot', 'Robot à câbles']]]]],
  [['Mobile robotics', 'Robotique mobile'], '#ea580c', [
    [['Wheels and tracks', 'Roues et chenilles'], '#ea580c', ['mobile.html', 'wheels.html', 'anatomy-tracked.html'], [['Self-driving vehicle', 'Véhicule autonome']]],
    [['Legged', 'À pattes'], '#d97706', ['anatomy-humanoid.html', 'anatomy-quadruped.html'], [['Six-legged walker', 'Hexapode marcheur']]],
    [['Aerial', 'Aériens'], '#0284c7', ['anatomy-quadrotor.html'], [['Fixed wing', 'Voilure fixe']]],
    [['Marine', 'Marins'], '#4338ca', ['anatomy-auv.html'], [['ROV', 'ROV'], ['Surface drone', 'Drone de surface']]],
    [['Space', 'Spatiaux'], '#64748b', [], [['Planetary rover', 'Rover planétaire'], ['Space arm', 'Bras spatial']]]]],
  [['Special robotics', 'Robotique spéciale'], '#db2777', [
    [['Mobile manipulators', 'Manipulateurs mobiles'], '#db2777', [], [['Arm on a mobile base', 'Bras sur base mobile']]],
    [['Worn by a person', 'Portés par l\'humain'], '#db2777', [], [['Exoskeleton', 'Exosquelette'], ['Prosthesis', 'Prothèse']]],
    [['Medical', 'Médicaux'], '#db2777', [], [['da Vinci', 'da Vinci'], ['Tele-ultrasound', 'Télé-échographie']]],
    [['Soft, micro and swarms', 'Souples, micro et essaims'], '#db2777', [], [['Soft robot', 'Robot souple'], ['Micro-robot', 'Micro-robot'], ['Swarm', 'Essaim']]]]]
];
const avatar = (pg, col) => { const r = ALL.find((x) => (x[3] || x[4]) === pg); return `<a class="it-leaf" href="${pg}" style="--g:${col}"><span class="it-ph"><img class="th-light" src="thumbs/${r[5]}.jpg" alt="" width="64" height="64" loading="lazy" decoding="async"><img class="th-dark" src="thumbs/${r[5]}-dark.jpg" alt="" width="64" height="64" loading="lazy" decoding="async"></span><span>${t(r[0])}</span></a>`; };
// the comparison table: every robot once, with all its criteria. [page, structure, use, geometry, where it moves (key)]
const CMPD = [
  ['arm.html', ['Serial', 'Série'], ['To learn', 'Pour apprendre'], ['Articulated RRR', 'Anthropomorphe RRR'], 'fix'],
  ['gantry.html', ['Serial', 'Série'], ['Industrial', 'Industriel'], ['Cartesian PPP', 'Cartésien PPP'], 'fix'],
  ['cylindrical.html', ['Serial', 'Série'], ['Industrial', 'Industriel'], ['Cylindrical RPP', 'Cylindrique RPP'], 'fix'],
  ['spherical.html', ['Serial', 'Série'], ['Industrial', 'Industriel'], ['Spherical RRP', 'Sphérique RRP'], 'fix'],
  ['scara.html', ['Serial', 'Série'], ['Industrial', 'Industriel'], ['SCARA RRP', 'SCARA RRP'], 'fix'],
  ['articulated.html', ['Serial', 'Série'], ['Industrial', 'Industriel'], ['Articulated RRR', 'Anthropomorphe RRR'], 'fix'],
  ['cobot.html', ['Serial', 'Série'], ['Collaborative', 'Collaboratif'], ['Articulated RRR', 'Anthropomorphe RRR'], 'fix'],
  ['redundant.html', ['Serial', 'Série'], ['Collaborative', 'Collaboratif'], ['Articulated RRR', 'Anthropomorphe RRR'], 'fix'],
  ['delta.html', ['Parallel', 'Parallèle'], ['Industrial', 'Industriel'], ['Parallel', 'Parallèle'], 'fix'],
  ['hexapod.html', ['Parallel', 'Parallèle'], ['Industrial', 'Industriel'], ['Parallel', 'Parallèle'], 'fix'],
  ['mobile.html', ['Wheels', 'Roues'], ['Service', 'Service'], ['—', '—'], 'gnd'],
  ['wheels.html', ['Wheels', 'Roues'], ['To learn', 'Pour apprendre'], ['—', '—'], 'gnd'],
  ['anatomy-tracked.html', ['Tracks', 'Chenilles'], ['Field', 'Terrain'], ['—', '—'], 'gnd'],
  ['anatomy-humanoid.html', ['Legs', 'Pattes'], ['Service', 'Service'], ['—', '—'], 'gnd'],
  ['anatomy-quadruped.html', ['Legs', 'Pattes'], ['Field', 'Terrain'], ['—', '—'], 'gnd'],
  ['anatomy-quadrotor.html', ['Propellers', 'Hélices'], ['Field', 'Terrain'], ['—', '—'], 'air'],
  ['anatomy-auv.html', ['Propeller', 'Hélice'], ['Field', 'Terrain'], ['—', '—'], 'sea']
];
const ENV = { fix: ['Fixed', 'Fixe'], gnd: ['On the ground', 'Au sol'], air: ['Air', 'Air'], sea: ['Water', 'Eau'] };
const ROWCOL = { 'cobot.html': '#16a34a', 'redundant.html': '#16a34a', 'delta.html': '#9333ea', 'hexapod.html': '#9333ea', 'mobile.html': '#ea580c', 'wheels.html': '#ea580c', 'anatomy-tracked.html': '#ea580c', 'anatomy-humanoid.html': '#d97706', 'anatomy-quadruped.html': '#d97706', 'anatomy-quadrotor.html': '#0284c7', 'anatomy-auv.html': '#4338ca' };
const CMP = `<div class="cmp-f" role="group" aria-label="${tx('Where the robot moves', 'Où le robot se déplace')}"><button type="button" data-f="all" aria-pressed="true">${tx('All', 'Tous')} <i>${CMPD.length}</i></button>${Object.entries(ENV).map(([k, n]) => `<button type="button" data-f="${k}" aria-pressed="false">${t(n)} <i>${CMPD.filter((r) => r[4] === k).length}</i></button>`).join('')}</div>
          <div class="cmp-wrap2"><table class="cmp-robots"><thead><tr>${[['Robot', 'Robot'], ['Structure', 'Structure'], ['Use (ISO 8373)', 'Usage (ISO 8373)'], ['Geometry of the arm', 'Géométrie du bras'], ['Where it moves', 'Milieu']].map((h) => `<th scope="col"><button type="button">${t(h)}</button></th>`).join('')}<th scope="col"><span class="vh">${tx('Link', 'Lien')}</span></th></tr></thead><tbody>
          ${CMPD.map(([pg, st, use, geo, env]) => { const r = ALL.find((x) => (x[3] || x[4]) === pg), col = ROWCOL[pg] || '#2563eb'; return `<tr data-env="${env}" style="--g:${col}"><td><a class="cmp-n" href="${pg}"><span class="it-ph"><img class="th-light" src="thumbs/${r[5]}.jpg" alt="" width="36" height="36" loading="lazy" decoding="async"><img class="th-dark" src="thumbs/${r[5]}-dark.jpg" alt="" width="36" height="36" loading="lazy" decoding="async"></span><b>${t(r[0])}</b></a></td><td>${t(st)}</td><td><span class="cmp-u">${t(use)}</span></td><td>${t(geo)}</td><td>${t(ENV[env])}</td><td><a class="cmp-go" href="${pg}"><span>${r[3] ? tx('Model', 'Modèle') : tx('Anatomy', 'Anatomie')}</span> <span aria-hidden="true">→</span></a></td></tr>`; }).join('\n          ')}
          </tbody></table></div>`;
let ROWN = 1;
const TREE = `<div class="itree">
            <svg class="it-lines" aria-hidden="true"></svg>
            <div class="it-grid">
              <div class="it-root" style="grid-row:1 / ${FAMS3.reduce((a, f) => a + f[2].length, 0) + 1}">${tx('Types of robots', 'Types de robots')}</div>
              ${FAMS3.map(([fn, fc, brs]) => { const r0 = ROWN; ROWN += brs.length; return `<div class="it-fam" style="--g:${fc};grid-row:${r0} / ${r0 + brs.length}"><b>${t(fn)}</b></div>` + brs.map(([bn, bc, rob, soon], k) => `<div class="it-br" data-fam="${fn[0]}" style="--g:${bc};grid-row:${r0 + k}"><b>${t(bn)}</b><i>${rob.length ? `${rob.length} ${rob.length > 1 ? tx('robots', 'robots') : tx('robot', 'robot')}` : tx('coming soon', 'bientôt')}</i></div><div class="it-leaves" style="--g:${bc};grid-row:${r0 + k}">${rob.map((pg) => avatar(pg, bc)).join('')}${soon.map((n) => `<span class="it-soon">${t(n)}</span>`).join('')}</div>`).join(''); }).join('')}
            </div>
          </div>`;
const html = `<!-- anatomy-home -->
        <div class="anat-home rcat" id="robots">
          <span id="inside"></span>
          <h3>${tx('All the robots', 'Tous les robots')}</h3>
          <p>${tx('Model: the interactive robot (joints, kinematic diagram, DH table). Anatomy: inside the robot in 3D (motors, gearboxes, cables).', 'Modèle : le robot interactif (articulations, schéma cinématique, tableau DH). Anatomie : l\'intérieur du robot en 3D (moteurs, réducteurs, câbles).')}</p>
          <h4 class="rcat-sub">${tx('The tree of robot types', 'L\'arbre des types de robots')}</h4>
          <p class="rcat-why">${tx('Three big families, then their branches. Click a robot to open it. Dashed: types that have no page yet.', 'Trois grandes familles, puis leurs branches. Cliquez sur un robot pour l\'ouvrir. En pointillés : les types qui n\'ont pas encore de page.')}</p>
          ${TREE}
          <h4 class="rcat-sub">${tx('Compare all the robots', 'Comparer tous les robots')}</h4>
          <p class="rcat-why">${tx('Each robot once, with all its criteria. Click a column title to sort.', 'Chaque robot une seule fois, avec tous ses critères. Cliquez sur un titre de colonne pour trier.')}</p>
          ${CMP}
          <p class="cmp-more"><a class="btn" href="compare.html">${tx('Compare robots side by side →', 'Comparer des robots côte à côte →')}</a></p>
        </div>
          <script>(function () { var root = document.getElementById('robots');
            // the curved branches of the illustrated tree, drawn from the real positions of its boxes
            function drawTree() { var tr = root.querySelector('.itree'); if (!tr || !tr.offsetParent) return; var svg = tr.querySelector('.it-lines'), b = tr.getBoundingClientRect(), out = '';
              if (getComputedStyle(svg).display === 'none') return; svg.setAttribute('width', b.width); svg.setAttribute('height', b.height);
              var P = function (el, side) { var r = el.getBoundingClientRect(); return [side ? r.right - b.left : r.left - b.left, r.top - b.top + r.height / 2]; };
              var C = function (a, z, col, w, dash) { var mx = (a[0] + z[0]) / 2; out += '<path d="M' + a[0] + ',' + a[1] + ' C' + mx + ',' + a[1] + ' ' + mx + ',' + z[1] + ' ' + z[0] + ',' + z[1] + '" stroke="' + col + '" stroke-width="' + w + '" fill="none" stroke-linecap="round"' + (dash ? ' stroke-dasharray="2 6"' : '') + ' opacity=".75"/>'; };
              var rt = tr.querySelector('.it-root'), fams = tr.querySelectorAll('.it-fam');
              fams.forEach(function (f) { var col = getComputedStyle(f).getPropertyValue('--g').trim(); C(P(rt, 1), P(f, 0), col, 3.5);
                var name = f.textContent; });
              tr.querySelectorAll('.it-br').forEach(function (br) { var col = getComputedStyle(br).getPropertyValue('--g').trim(), row = br.style.gridRow; var fam = [].find.call(fams, function (f) { var g = f.style.gridRow.split('/').map(function (x) { return parseInt(x, 10); }), rr = parseInt(row, 10); return rr >= g[0] && rr < g[1]; });
                if (fam) C(P(fam, 1), P(br, 0), col, 2.5); var lv = br.nextElementSibling; if (lv && lv.firstElementChild) { var a = P(br, 1), z = P(lv.firstElementChild, 0); C(a, [z[0] - 8, a[1]], col, 2, true); } });
              svg.innerHTML = out; }
            addEventListener('resize', drawTree); addEventListener('load', drawTree); setTimeout(drawTree, 300);
            if (window.ResizeObserver) new ResizeObserver(drawTree).observe(root);
            // the comparison table: filters by where the robot moves, sorting by column
            var tb = root.querySelector('.cmp-robots tbody');
            root.querySelectorAll('.cmp-f button').forEach(function (b) { b.addEventListener('click', function () { root.querySelectorAll('.cmp-f button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); [].forEach.call(tb.rows, function (r) { r.hidden = b.dataset.f !== 'all' && r.dataset.env !== b.dataset.f; }); }); });
            root.querySelectorAll('.cmp-robots th button').forEach(function (b, c) { b.addEventListener('click', function () { var up = b.getAttribute('aria-sort') !== 'ascending'; root.querySelectorAll('.cmp-robots th button').forEach(function (x) { x.removeAttribute('aria-sort'); }); b.setAttribute('aria-sort', up ? 'ascending' : 'descending');
              [].slice.call(tb.rows).sort(function (p, q) { var a = p.cells[c].textContent.trim(), z = q.cells[c].textContent.trim(); return (up ? 1 : -1) * a.localeCompare(z, undefined, { numeric: true }); }).forEach(function (r) { tb.appendChild(r); }); }); }); })();</script>
        <!-- /anatomy-home -->
`;
const file = path.join(root, 'index.html'); let h = fs.readFileSync(file, 'utf8');
// the tiles sit at the top of the section, right after the gallery, so the 3D views are visible without scrolling to the roadmap
h = h.replace(/ *<!-- anatomy-home -->[\s\S]*?<!-- \/anatomy-home -->\n/, '');
h = h.replace(/ *<div class="rm-head"[^>]*>/, (m) => '        ' + html + '        <div class="rm-head" id="road">');
fs.writeFileSync(file, h);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const homePairs = [...REG.entries()];
// ---------------------------------------------------------------- anatomy.html: the hub of the 3D anatomies, every robot by family
reset();
const cardA = ([n, k, d, page, anat, img]) => {
  const main = anat || page;
  return `<div class="anat-card rcat-card"><a class="anat-img" href="${main}" tabindex="-1" aria-hidden="true"><img class="th-light" src="thumbs/${img}.jpg" alt="" width="670" height="500" loading="lazy" decoding="async"><img class="th-dark" src="thumbs/${img}-dark.jpg" alt="" width="670" height="500" loading="lazy" decoding="async"></a><div class="anat-body"><h5><a href="${main}">${t(n)}</a> <span class="notation">${t(k)}</span></h5><p>${t(d)}</p><div class="rcat-btns"><a class="btn sm" href="${main}">${tx('Open the anatomy', 'Ouvrir l\'anatomie')}</a></div></div></div>`;
};
const hub = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${tx('Anatomy in 3D: inside every robot', 'Anatomie 3D : l\'intérieur de chaque robot')}</title>
    <link rel="stylesheet" href="style.css" />
  <script src="nav.js" defer></script></head>
  <body>
    <h1>${tx('Anatomy in 3D', 'Anatomie 3D')}</h1>
    <p class="lead">${tx('Look inside every robot: its joints in 3D with an X-ray mode, the motors, gearboxes, encoders and brakes of each joint, and every component of the cell, from the sensors to the controller. Choose a robot: its page opens on the "Anatomy and inside" part.', 'Regardez à l\'intérieur de chaque robot : ses articulations en 3D avec un mode rayons X, les moteurs, réducteurs, codeurs et freins de chaque articulation, et tous les composants de la cellule, des capteurs au contrôleur. Choisissez un robot : sa page s\'ouvre sur la partie « Anatomie et intérieur ».')}</p>
    <div class="anat-home rcat">
      <div class="anat-filter" role="group" aria-label="${tx('Type of robot', 'Type de robot')}"><button type="button" data-f="all" aria-pressed="true">${tx('All', 'Tous')} <i>${total}</i></button>${FAMILIES.map(([id, name, , list]) => `<button type="button" data-f="${id}" aria-pressed="false">${t(name)} <i>${list.length}</i></button>`).join('')}</div>
      <div class="rcat-groups">${['ser', 'par', 'mob', 'leg', 'air'].map((k) => FAMILIES.find((f) => f[0] === k)).map(([id, name, d, list]) => `<section class="anat-group rcat-group" data-type="${id}" style="--n:${Math.min(4, list.length)}"><div class="anat-gh"><h4>${t(name)}</h4><span>${t(d)}</span></div><div class="anat-grid rcat-grid">${list.map(cardA).join('')}</div></section>`).join('')}</div>
    </div>
    <script>document.querySelectorAll('.anat-filter button').forEach((b) => b.addEventListener('click', () => { const f = b.dataset.f; document.querySelectorAll('.anat-filter button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); document.querySelectorAll('.anat-group').forEach((g) => { g.hidden = f !== 'all' && g.dataset.type !== f; }); }));</script>
  </body>
</html>
`;
// the old "Anatomy 3D" address leads to the catalogue of the home page (every robot has its anatomy in its own page)
const stub = (to) => `<!DOCTYPE html>\n<html>\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="robots" content="noindex" />\n    <meta http-equiv="refresh" content="0; url=${to}" />\n    <link rel="canonical" href="${to}" />\n    <title>Robotics Atlas</title>\n    <script>location.replace('${to}');</script>\n  </head>\n  <body><p><a href="${to}">${to}</a></p></body>\n</html>\n`;
fs.writeFileSync(path.join(root, 'anatomy.html'), stub('index.html#robots')); fs.writeFileSync(path.join(root, 'anatomy-fr.html'), stub('index-fr.html#robots'));
const hubPairs = [...REG.entries()];
const page = await (await browser.newContext()).newPage();
await page.goto(pathToFileURL(file).href); await page.waitForFunction(() => window.RA && RA.hash);
const pairs = homePairs;
const keys = await page.evaluate((en) => en.map((s) => { const d = document.createElement('div'); d.innerHTML = s; return RA.hash(RA.norm(d.innerHTML)); }), pairs.map((p) => p[0]));
const dict = {}; pairs.forEach(([en, fr], i) => { dict[keys[i]] = fr; });
const f = path.join(root, 'i18n', 'fr-index.js');
const s = fs.readFileSync(f, 'utf8').replace(/\n?\/\/ BEGIN anatomy-home[\s\S]*?\/\/ END anatomy-home\n?/, '\n');
fs.writeFileSync(f, s.trimEnd() + `\n// BEGIN anatomy-home (generated by tools/build-home.mjs)\nRA.add(${JSON.stringify(dict, null, 1)});\n// END anatomy-home\n`);
fs.rmSync(path.join(root, 'i18n', 'fr-anatomy.js'), { force: true });
await browser.close();
console.log('texts', pairs.length, 'hub', hubPairs.length);
