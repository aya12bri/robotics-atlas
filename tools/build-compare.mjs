// build-compare.mjs — compare.html, "Compare robots": up to three robots side by side (a spec sheet),
// the rows where they differ are highlighted. The robots and their criteria are in both languages in the page
// (the choice is made in the browser); the static texts get their French in i18n/fr-compare.js.
//   PLAYWRIGHT=… CHROME=… node tools/build-compare.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { REG, reset, tx } from './lib.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
reset();

const F = (en, fr) => [en, fr];
const SI = F('Serial', 'Série'), PA = F('Parallel', 'Parallèle'), FX = F('Fixed', 'Fixe'), GD = F('On the ground', 'Au sol');
const IND = F('Industrial', 'Industriel'), COB = F('Collaborative', 'Collaboratif'), SRV = F('Service', 'Service'), FLD = F('Field', 'Terrain'), EDU = F('To learn', 'Pour apprendre');
const ANT = F('Articulated RRR', 'Anthropomorphe RRR'), NA = F('—', '—');
const CAGE = F('Cage or light curtain', 'Cage ou barrière immatérielle'), SPH = F('Thick sphere', 'Sphère épaisse');
// [id, page, thumbnail, colour, family, branch, name, motorised axes, structure, geometry, joints, workspace, where it moves, use, applications, safety]
const R = [
  ['arm', 'arm.html', 'robot-arm', '#2563eb', SI, IND, F('3-axis arm', 'Bras 3 axes'), '3', SI, ANT, F('3 revolute', '3 rotoïdes'), SPH, FX, EDU, F('Teaching, light pick and place', 'Enseignement, prise et dépose légère'), CAGE],
  ['gantry', 'gantry.html', 'anatomy-gantry', '#2563eb', SI, IND, F('Cartesian', 'Cartésien'), '3', SI, F('Cartesian PPP', 'Cartésien PPP'), F('3 prismatic', '3 prismatiques'), F('Box', 'Boîte'), FX, IND, F('CNC, 3D printing, palletising', 'Usinage, impression 3D, palettisation'), CAGE],
  ['cylindrical', 'cylindrical.html', 'robot-cylindrical', '#2563eb', SI, IND, F('Cylindrical', 'Cylindrique'), '3', SI, F('Cylindrical RPP', 'Cylindrique RPP'), F('1 revolute + 2 prismatic', '1 rotoïde + 2 prismatiques'), F('Thick tube', 'Tube épais'), FX, IND, F('Machine tending, clean rooms', 'Chargement de machines, salles blanches'), CAGE],
  ['spherical', 'spherical.html', 'robot-spherical', '#2563eb', SI, IND, F('Spherical', 'Sphérique'), '3', SI, F('Spherical RRP', 'Sphérique RRP'), F('2 revolute + 1 prismatic', '2 rotoïdes + 1 prismatique'), F('Thick sphere shell', 'Coquille sphérique épaisse'), FX, IND, F('Spot welding, forging', 'Soudure par points, forge'), CAGE],
  ['scara', 'scara.html', 'anatomy-scara', '#2563eb', SI, IND, F('SCARA', 'SCARA'), '4', SI, F('SCARA RRP', 'SCARA RRP'), F('3 revolute + 1 prismatic', '3 rotoïdes + 1 prismatique'), F('Ring-shaped cylinder', 'Cylindre en couronne'), FX, IND, F('Fast assembly on a table', 'Assemblage rapide sur table'), CAGE],
  ['articulated', 'articulated.html', 'anatomy', '#2563eb', SI, IND, F('6-axis robot', 'Robot 6 axes'), '6', SI, ANT, F('6 revolute', '6 rotoïdes'), SPH, FX, IND, F('Welding, painting, palletising', 'Soudure, peinture, palettisation'), CAGE],
  ['cobot', 'cobot.html', 'anatomy-cobot', '#16a34a', SI, COB, F('Cobot', 'Cobot'), '6', SI, ANT, F('6 revolute', '6 rotoïdes'), SPH, FX, COB, F('Assembly, screwing, inspection', 'Assemblage, vissage, contrôle'), F('No cage (ISO/TS 15066)', 'Sans cage (ISO/TS 15066)')],
  ['redundant', 'redundant.html', 'robot-redundant', '#16a34a', SI, COB, F('Redundant robot (7 axes)', 'Robot redondant (7 axes)'), '7', SI, ANT, F('7 revolute', '7 rotoïdes'), SPH, FX, COB, F('Work around obstacles, medicine, research', 'Travail autour d\'obstacles, médecine, recherche'), F('No cage (ISO/TS 15066)', 'Sans cage (ISO/TS 15066)')],
  ['delta', 'delta.html', 'anatomy-delta', '#9333ea', PA, IND, F('Delta', 'Delta'), '3', PA, PA, F('3 revolute (actuated) + passive joints', '3 rotoïdes motorisées + liaisons passives'), F('Dome under the robot', 'Dôme sous le robot'), FX, IND, F('Very fast picking (food, pharma)', 'Prise très rapide (agroalimentaire, pharmacie)'), CAGE],
  ['hexapod', 'hexapod.html', 'anatomy-stewart', '#9333ea', PA, IND, F('Hexapod', 'Hexapode'), '6', PA, PA, F('6 prismatic legs', '6 jambes prismatiques'), F('Small, very stiff', 'Petit, très rigide'), FX, IND, F('Flight simulators, precise positioning', 'Simulateurs de vol, positionnement précis'), CAGE],
  ['cable', 'cable.html', 'robot-cable', '#0891b2', PA, F('Cables', 'Câbles'), F('Cable robot', 'Robot à câbles'), '8', PA, PA, F('8 cables wound by winches', '8 câbles enroulés par des treuils'), F('Very large, the size of the frame', 'Très grand, la taille du cadre'), FX, IND, F('Stadium cameras, radio telescopes, large parts', 'Caméras de stade, radiotélescopes, grandes pièces'), F('Area closed to people under the load', 'Zone interdite aux personnes sous la charge')],
  ['mobile', 'mobile.html', 'anatomy-mobile', '#ea580c', F('Ground', 'Terrestre'), F('Wheels', 'Roues'), F('Mobile robot', 'Robot mobile'), '2', F('Wheels', 'Roues'), NA, F('2 motor wheels + caster', '2 roues motrices + roue folle'), F('Flat floor', 'Sol plat'), GD, SRV, F('Logistics, delivery, cleaning', 'Logistique, livraison, nettoyage'), F('Speed limits, laser scanners', 'Vitesse limitée, scrutateurs laser')],
  ['wheels', 'wheels.html', 'anatomy-wheels', '#ea580c', F('Ground', 'Terrestre'), F('Wheels', 'Roues'), F('Wheels and drives', 'Roues et motorisations'), '—', F('Wheels', 'Roues'), NA, F('7 types of wheels', '7 types de roues'), F('Flat floor', 'Sol plat'), GD, EDU, F('Choosing the wheels of a robot', 'Choisir les roues d\'un robot'), NA],
  ['tracked', 'anatomy-tracked.html', 'anatomy-tracked', '#ea580c', F('Ground', 'Terrestre'), F('Tracks', 'Chenilles'), F('Tracked robot', 'Robot à chenilles'), '2', F('Tracks', 'Chenilles'), NA, F('2 driven tracks', '2 chenilles motrices'), F('Rough ground, stairs', 'Terrain accidenté, escaliers'), GD, FLD, F('Rescue, mine clearing, nuclear', 'Sauvetage, déminage, nucléaire'), F('Remote control, emergency stop', 'Télécommande, arrêt d\'urgence')],
  ['humanoid', 'anatomy-humanoid.html', 'anatomy-humanoid', '#d97706', F('Ground', 'Terrestre'), F('Legs', 'Pattes'), F('Humanoid', 'Humanoïde'), '≈ 30', F('Legs', 'Pattes'), NA, F('About 30 revolute', 'Environ 30 rotoïdes'), F('Human spaces', 'Espaces humains'), GD, SRV, F('Research, logistics trials, help', 'Recherche, essais en logistique, aide'), F('Falls must be managed', 'Les chutes doivent être gérées')],
  ['quadruped', 'anatomy-quadruped.html', 'anatomy-quadruped', '#d97706', F('Ground', 'Terrestre'), F('Legs', 'Pattes'), F('Quadruped', 'Quadrupède'), '12', F('Legs', 'Pattes'), NA, F('12 revolute (3 per leg)', '12 rotoïdes (3 par patte)'), F('Rough ground, stairs', 'Terrain accidenté, escaliers'), GD, FLD, F('Inspection of plants, construction sites', 'Inspection d\'usines, chantiers'), F('Keep-out zone around it', 'Zone d\'exclusion autour')],
  ['drone', 'anatomy-quadrotor.html', 'anatomy-quadrotor', '#0284c7', F('Aerial', 'Aérien'), F('Rotors', 'Hélices'), F('Drone', 'Drone'), '4', F('Propellers', 'Hélices'), NA, F('4 motors with propellers', '4 moteurs à hélice'), F('3D space, in the air', 'Espace 3D, dans l\'air'), F('Air', 'Air'), FLD, F('Filming, inspection, mapping', 'Tournage, inspection, cartographie'), F('Flight rules, geofencing', 'Règles de vol, zones interdites')],
  ['auv', 'anatomy-auv.html', 'anatomy-auv', '#4338ca', F('Marine', 'Marin'), F('AUV', 'AUV'), F('Underwater robot', 'Robot sous-marin'), '5', F('Propeller and fins', 'Hélice et ailerons'), NA, F('1 propeller + 4 fins', '1 hélice + 4 ailerons'), F('3D space, under water', 'Espace 3D, sous l\'eau'), F('Water', 'Eau'), FLD, F('Sea-floor mapping, pipeline inspection', 'Cartographie des fonds, inspection de pipelines'), F('Surfaces when the battery is low', 'Remonte quand la batterie est faible')]
];
const DATA = R.map(([id, page, img, col, fam, br, name, axes, st, geo, jt, ws, env, use, app, saf]) => ({ id, page, img, col, fam, br, name, axes, st, geo, jt, ws, env, use, app, saf }));
// the rows of the spec sheet, by section: [section EN, FR, icon, [[label EN, FR, key], …]]
const SECTIONS = [
  ['Architecture', 'Architecture', '<path d="M4 20h16M7 20V9l5-5 5 5v11"/>', [['Structure', 'Structure', 'st'], ['Geometry of the arm', 'Géométrie du bras', 'geo'], ['Joints', 'Liaisons', 'jt']]],
  ['Motion', 'Mouvement', '<circle cx="12" cy="12" r="8"/><path d="M12 4v8l5 3"/>', [['Workspace', 'Espace de travail', 'ws'], ['Where it moves', 'Milieu', 'env']]],
  ['Use', 'Usage', '<path d="M4 7h16v12H4z"/><path d="M9 7V5h6v2"/>', [['Use (ISO 8373)', 'Usage (ISO 8373)', 'use'], ['Applications', 'Applications', 'app'], ['Safety', 'Sécurité', 'saf']]]
];
const UI = { axes: ['motorised axes', 'axes motorisés'], open: ['Open the robot', 'Ouvrir le robot'], remove: ['Remove', 'Retirer'], add: ['+ Add a robot', '+ Ajouter un robot'], diff: ['different', 'différent'], full: ['Three robots at most: remove one first.', 'Trois robots au maximum : retirez-en un d\'abord.'], pick: ['Choose a robot', 'Choisir un robot'], empty: ['Add a robot to start comparing.', 'Ajoutez un robot pour commencer la comparaison.'] };

const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${tx('Compare robots side by side', 'Comparer des robots côte à côte')}</title>
    <link rel="stylesheet" href="style.css" />
  <script src="nav.js" defer></script></head>
  <body class="compare">
    <header class="cmpx-top">
      <span class="cmpx-kick">${tx('Comparator', 'Comparateur')}</span>
      <h1>${tx('Compare robots', 'Comparer des robots')}</h1>
      <p class="lead">${tx('Choose up to three robots: their sheets line up row by row, and the rows where they differ are highlighted.', 'Choisissez jusqu\'à trois robots : leurs fiches s\'alignent ligne par ligne, et les lignes où ils diffèrent sont mises en évidence.')}</p>
    </header>
    <div class="cmpx-pick" id="cmpxPick"></div>
    <div class="cmpx-scroll"><div class="cmpx" id="cmpx"></div></div>
    <p class="cmpx-back"><a href="index.html#robots">${tx('← Back to all the robots', '← Retour à tous les robots')}</a></p>
    <script>
      document.addEventListener('DOMContentLoaded', function () {
        var FR = ((window.RA && window.RA.lang) || document.documentElement.lang || 'en') === 'fr', L = function (p) { return Array.isArray(p) ? p[FR ? 1 : 0] : p; };
        var DATA = ${JSON.stringify(DATA)}, SECTIONS = ${JSON.stringify(SECTIONS)}, UI = ${JSON.stringify(UI)};
        var q = new URLSearchParams(location.search).get('r'), sel = (q ? q.split(',') : ['articulated', 'cobot', 'scara']).filter(function (id) { return DATA.some(function (r) { return r.id === id; }); }).slice(0, 3);
        var box = document.getElementById('cmpx'), pick = document.getElementById('cmpxPick');
        function byId(id) { return DATA.find(function (r) { return r.id === id; }); }
        function save() { history.replaceState(null, '', '?r=' + sel.join(',')); }
        function thumb(r, cls) { return '<span class="' + cls + '"><img class="th-light" src="thumbs/' + r.img + '.jpg" alt="" loading="lazy" decoding="async"><img class="th-dark" src="thumbs/' + r.img + '-dark.jpg" alt="" loading="lazy" decoding="async"></span>'; }
        function render() {
          var rs = sel.map(byId), n = Math.max(rs.length, 1);
          pick.innerHTML = rs.map(function (r) { return '<span class="cmpx-chip" style="--g:' + r.col + '">' + thumb(r, 'cmpx-ci') + L(r.name) + '<button type="button" data-rm="' + r.id + '" aria-label="' + L(UI.remove) + ' ' + L(r.name) + '">×</button></span>'; }).join('') +
            '<span class="cmpx-add"><button type="button" id="cmpxAdd"' + (sel.length >= 3 ? ' disabled title="' + L(UI.full) + '"' : '') + '>' + L(UI.add) + '</button><span class="cmpx-menu" id="cmpxMenu" hidden role="listbox" aria-label="' + L(UI.pick) + '">' +
            DATA.filter(function (r) { return sel.indexOf(r.id) < 0; }).map(function (r) { return '<button type="button" role="option" data-add="' + r.id + '" style="--g:' + r.col + '">' + thumb(r, 'cmpx-ci') + '<span>' + L(r.name) + '<small>' + L(r.fam) + ' › ' + L(r.br) + '</small></span></button>'; }).join('') + '</span></span>';
          if (!rs.length) { box.innerHTML = '<p class="cmpx-empty">' + L(UI.empty) + '</p>'; return; }
          var cols = '--n:' + n + ';grid-template-columns: minmax(130px, 200px) repeat(' + n + ', minmax(190px, 1fr))';
          var h = '<div class="cmpx-heads" style="' + cols + '"><div></div>' + rs.map(function (r) {
            return '<div class="cmpx-rb" style="--g:' + r.col + '"><div class="cmpx-img"><a href="' + r.page + '" aria-label="' + L(UI.open) + ': ' + L(r.name) + '">' + thumb(r, 'cmpx-ph') + '</a></div>' +
              '<span class="cmpx-grp"><b>' + L(r.fam) + '</b> › ' + L(r.br) + '</span><h2>' + L(r.name) + '</h2><div class="cmpx-kpi"><b>' + r.axes + '</b><span>' + L(UI.axes) + '</span></div></div>';
          }).join('') + '</div>';
          SECTIONS.forEach(function (s) {
            h += '<div class="cmpx-sec"><svg viewBox="0 0 24 24" aria-hidden="true">' + s[2] + '</svg>' + (FR ? s[1] : s[0]) + '</div>';
            s[3].forEach(function (row) {
              var vals = rs.map(function (r) { return L(r[row[2]]); }), d = rs.length > 1 && vals.some(function (v) { return v !== vals[0]; });
              h += '<div class="cmpx-row' + (d ? ' d' : '') + '" style="' + cols + '"><div class="cmpx-lab">' + (FR ? row[1] : row[0]) + (d ? '<i>' + L(UI.diff) + '</i>' : '') + '</div>' + rs.map(function (r, k) { return '<div class="cmpx-val" style="--g:' + r.col + '">' + vals[k] + '</div>'; }).join('') + '</div>';
            });
          });
          box.innerHTML = h;
        }
        document.addEventListener('click', function (e) {
          var rm = e.target.closest('[data-rm]'), ad = e.target.closest('[data-add]'), open = e.target.closest('#cmpxAdd'), menu = document.getElementById('cmpxMenu');
          if (rm) { sel = sel.filter(function (id) { return id !== rm.dataset.rm; }); save(); render(); return; }
          if (ad) { if (sel.length < 3) sel.push(ad.dataset.add); save(); render(); return; }
          if (open && menu) { menu.hidden = !menu.hidden; return; }
          if (menu && !e.target.closest('#cmpxMenu')) menu.hidden = true;
        });
        addEventListener('keydown', function (e) { var m = document.getElementById('cmpxMenu'); if (e.key === 'Escape' && m) m.hidden = true; });
        render();
      });
    </script>
  </body>
</html>
`;
const file = path.join(root, 'compare.html');
fs.writeFileSync(file, html);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const page = await (await browser.newContext()).newPage();
await page.goto(pathToFileURL(file).href); await page.waitForFunction(() => window.RA && RA.hash);
const pairs = [...REG.entries()];
const keys = await page.evaluate((en) => en.map((s) => { const d = document.createElement('div'); d.innerHTML = s; return RA.hash(RA.norm(d.innerHTML)); }), pairs.map((p) => p[0]));
await browser.close();
const dict = {}; pairs.forEach(([, fr], i) => { dict[keys[i]] = fr; });
fs.writeFileSync(path.join(root, 'i18n', 'fr-compare.js'), `// Français — compare.html (generated by tools/build-compare.mjs)\nRA.add(${JSON.stringify(dict, null, 1)});\n`);
console.log('compare.html texts', pairs.length);
