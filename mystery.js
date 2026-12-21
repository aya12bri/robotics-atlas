// mystery.js — "Mystery robot" (mystery.html): a robot of the atlas moves as a plain silhouette; the player watches how it
// moves, may ask for up to three clues (each one costs a point) and picks one of four names. The answer turns the
// silhouette back into the coloured robot, with a short explanation and a link to its page. Five rounds, 15 points.
// The robots are the ones of the home gallery (robots3d.js), so the game always shows the same models as the site.
// The texts are written here in both languages (the page is "ra-own": nav.js does not translate it).
import * as THREE from 'three';
import { polish } from './studio3d.js';

const host = document.getElementById('mystery-app');
if (host) {
  const FR = ((window.RA && window.RA.lang) || document.documentElement.lang || 'en').slice(0, 2) === 'fr';
  const L = (en, fr) => (FR ? fr : en);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = (name, fb) => (getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb);
  const isDark = () => { const m = css('--bg', '#e4e4e4').match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i); return !!m && (parseInt(m[1], 16) + parseInt(m[2], 16) + parseInt(m[3], 16)) / 3 < 90; };
  const ROUNDS = 5;

  // the robots of the game: i = place in robots3d.js, f = family (for the wrong answers that look alike), three clues
  // from the most visual to the most telling, and what to remember once it is revealed
  const ROBOTS = [
    { i: 0, f: 'arm', href: 'arm.html', n: ['3-axis arm', 'Bras 3 axes'],
      c: [['Every joint turns: nothing slides.', 'Toutes ses articulations tournent : rien ne glisse.'], ['Only three motors, one after the other, from the base to the tip.', 'Seulement trois moteurs, l\'un après l\'autre, de la base au bout.'], ['The simplest arm that can reach a point in space.', 'Le bras le plus simple qui peut atteindre un point de l\'espace.']],
      w: ['Three revolute joints in series (R-R-R): enough to reach a point, not to choose the angle of the tool.', 'Trois liaisons rotoïdes en série (R-R-R) : assez pour atteindre un point, pas pour choisir l\'angle de l\'outil.'] },
    { i: 1, f: 'cart', href: 'gantry.html', n: ['Cartesian gantry', 'Robot cartésien'],
      c: [['It only moves in straight lines.', 'Il ne bouge qu\'en ligne droite.'], ['Three axes at right angles, inside a frame.', 'Trois axes à angle droit, dans un cadre.'], ['Built like a 3D printer or a CNC machine.', 'Construit comme une imprimante 3D ou une machine à commande numérique.']],
      w: ['Three prismatic joints (P-P-P) along X, Y and Z: simple to control, precise, and it can be huge.', 'Trois liaisons prismatiques (P-P-P) selon X, Y et Z : simple à commander, précis, et il peut être immense.'] },
    { i: 2, f: 'cart', href: 'cylindrical.html', n: ['Cylindrical robot', 'Robot cylindrique'],
      c: [['It turns around a vertical column.', 'Il tourne autour d\'une colonne verticale.'], ['A carriage goes up and down the column, and an arm slides out of it.', 'Un chariot monte et descend sur la colonne, et un bras en sort.'], ['One rotation and two translations (R-P-P).', 'Une rotation et deux translations (R-P-P).']],
      w: ['R-P-P: its tool stays inside a cylinder around the column. Good for loading machines.', 'R-P-P : son outil reste dans un cylindre autour de la colonne. Bien pour charger des machines.'] },
    { i: 3, f: 'arm', href: 'spherical.html', n: ['Spherical robot', 'Robot sphérique'],
      c: [['It turns, it tilts… and its arm gets longer.', 'Il tourne, il s\'incline… et son bras s\'allonge.'], ['Two angles and a telescopic arm (R-R-P).', 'Deux angles et un bras télescopique (R-R-P).'], ['The shape of the very first industrial robot, the Unimate.', 'La forme du tout premier robot industriel, l\'Unimate.']],
      w: ['R-R-P: two angles and a length, like spherical coordinates. Its tool moves inside a sphere.', 'R-R-P : deux angles et une longueur, comme les coordonnées sphériques. Son outil bouge dans une sphère.'] },
    { i: 4, f: 'scara', href: 'scara.html', n: ['SCARA', 'SCARA'],
      c: [['Its arm stays flat, like a horizontal elbow.', 'Son bras reste à plat, comme un coude horizontal.'], ['Two rotations around vertical axes, then a rod that goes up and down.', 'Deux rotations autour d\'axes verticaux, puis une tige qui monte et descend.'], ['Very fast to put small parts on a table.', 'Très rapide pour poser de petites pièces sur une table.']],
      w: ['R-R-P(-R): stiff vertically, supple horizontally. The fastest robot for assembling small parts.', 'R-R-P(-R) : rigide à la verticale, souple à l\'horizontale. Le robot le plus rapide pour assembler de petites pièces.'] },
    { i: 5, f: 'arm', href: 'articulated.html', n: ['6-axis industrial robot', 'Robot industriel 6 axes'],
      c: [['Many joints, and a wrist that turns in every direction.', 'Beaucoup d\'articulations, et un poignet qui tourne dans tous les sens.'], ['Six rotations: three to place the wrist, three to point the tool.', 'Six rotations : trois pour placer le poignet, trois pour orienter l\'outil.'], ['The arm of car factories, inside a cage.', 'Le bras des usines automobiles, dans une cage.']],
      w: ['6 × R: it can reach a point with any orientation of the tool. Welding, painting, handling.', '6 × R : il atteint un point avec n\'importe quelle orientation de l\'outil. Soudage, peinture, manutention.'] },
    { i: 6, f: 'arm', href: 'cobot.html', n: ['Cobot (UR5)', 'Cobot (UR5)'],
      c: [['Six joints that all look alike, round and smooth.', 'Six articulations qui se ressemblent toutes, rondes et lisses.'], ['Its elbow and its wrist are offset to the side.', 'Son coude et son poignet sont décalés sur le côté.'], ['It works next to people, without a cage.', 'Il travaille à côté des personnes, sans cage.']],
      w: ['A collaborative robot: light, round, it feels a collision and stops. The UR5 geometry.', 'Un robot collaboratif : léger, arrondi, il sent un choc et s\'arrête. La géométrie du UR5.'] },
    { i: 7, f: 'arm', href: 'redundant.html', n: ['7-axis redundant robot', 'Robot redondant 7 axes'],
      c: [['Its elbow swings while it keeps working.', 'Son coude se balance pendant qu\'il continue de travailler.'], ['One joint more than it needs to place its tool.', 'Une articulation de plus qu\'il n\'en faut pour placer son outil.'], ['Built like a human arm: shoulder, elbow, wrist.', 'Construit comme un bras humain : épaule, coude, poignet.']],
      w: ['7 × R: one joint too many, so the elbow can move while the tool stays still, to avoid an obstacle.', '7 × R : une articulation de trop, donc le coude peut bouger pendant que l\'outil reste immobile, pour éviter un obstacle.'] },
    { i: 8, f: 'par', href: 'delta.html', n: ['Delta robot', 'Robot Delta'],
      c: [['It hangs from the top and moves very fast.', 'Il est suspendu par le haut et bouge très vite.'], ['Three arms hold the same small plate.', 'Trois bras tiennent la même petite plaque.'], ['It picks chocolates or medicines on a conveyor.', 'Il prend des chocolats ou des médicaments sur un convoyeur.']],
      w: ['A parallel robot: three light arms share the load, so it can do several picks per second.', 'Un robot parallèle : trois bras légers se partagent la charge, il peut faire plusieurs prises par seconde.'] },
    { i: 9, f: 'par', href: 'hexapod.html', n: ['Hexapod (Stewart platform)', 'Hexapode (plateforme de Stewart)'],
      c: [['A plate floats and tilts above the base.', 'Une plaque flotte et s\'incline au-dessus de la base.'], ['Six legs that get longer or shorter.', 'Six jambes qui s\'allongent ou se raccourcissent.'], ['It moves flight simulators.', 'Il fait bouger les simulateurs de vol.']],
      w: ['A parallel robot with six legs: very stiff and precise, it moves its platform in all 6 directions.', 'Un robot parallèle à six jambes : très rigide et précis, il bouge sa plateforme dans les 6 directions.'] },
    { i: 10, f: 'wheel', href: 'mobile.html', n: ['Mobile robot (differential drive)', 'Robot mobile (différentiel)'],
      c: [['It rolls and draws a figure eight.', 'Il roule et dessine un huit.'], ['Two driven wheels and a ball behind.', 'Deux roues motrices et une bille à l\'arrière.'], ['It turns by driving one wheel faster than the other.', 'Il tourne en faisant aller une roue plus vite que l\'autre.']],
      w: ['Differential drive: the simplest mobile robot. Robot vacuums are built like this.', 'Entraînement différentiel : le robot mobile le plus simple. Les robots aspirateurs sont construits comme ça.'] },
    { i: 12, f: 'wheel', href: 'anatomy-tracked.html', n: ['Tracked robot', 'Robot à chenilles'],
      c: [['It moves forward without visible wheels.', 'Il avance sans roues visibles.'], ['Two belts all along its sides.', 'Deux bandes tout le long de ses flancs.'], ['It climbs stairs and rubble, like a small tank.', 'Il franchit escaliers et gravats, comme un petit char.']],
      w: ['Tracks spread the weight: it crosses mud, sand and rubble. It turns by sliding (skid steering).', 'Les chenilles répartissent le poids : il passe dans la boue, le sable et les gravats. Il tourne en glissant.'] },
    { i: 13, f: 'legs', href: 'anatomy-humanoid.html', n: ['Humanoid robot', 'Robot humanoïde'],
      c: [['It walks on two legs.', 'Il marche sur deux jambes.'], ['Its arms swing in the opposite direction to its legs.', 'Ses bras se balancent à l\'opposé de ses jambes.'], ['Head, torso, two arms: our own shape.', 'Une tête, un torse, deux bras : notre propre forme.']],
      w: ['A humanoid: about 30 joints. It keeps its balance by keeping its weight above its feet (ZMP).', 'Un humanoïde : environ 30 articulations. Il garde l\'équilibre en gardant son poids au-dessus de ses pieds (ZMP).'] },
    { i: 14, f: 'legs', href: 'anatomy-quadruped.html', n: ['Quadruped robot', 'Robot quadrupède'],
      c: [['It trots, legs moving two by two.', 'Il trotte, les pattes bougent deux par deux.'], ['Four legs with a knee each.', 'Quatre pattes avec chacune un genou.'], ['Built like a dog: it climbs stairs where wheels get stuck.', 'Construit comme un chien : il monte les escaliers où les roues restent bloquées.']],
      w: ['Four legs, 12 motors: very stable, it walks on rough ground. The diagonal legs move together.', 'Quatre pattes, 12 moteurs : très stable, il marche sur un sol accidenté. Les pattes en diagonale bougent ensemble.'] },
    { i: 15, f: 'air', href: 'anatomy-quadrotor.html', n: ['Drone (quadrotor)', 'Drone (quadrirotor)'],
      c: [['It floats in the air and wobbles a little.', 'Il flotte dans l\'air et oscille un peu.'], ['Four arms in a cross, a rotor at each end.', 'Quatre bras en croix, un rotor à chaque bout.'], ['It turns only by changing the speed of its motors.', 'Il tourne seulement en changeant la vitesse de ses moteurs.']],
      w: ['A quadrotor: two propellers turn one way, two the other, and their speeds steer it.', 'Un quadrirotor : deux hélices tournent dans un sens, deux dans l\'autre, et leurs vitesses le dirigent.'] },
    { i: 16, f: 'air', href: 'anatomy-auv.html', n: ['Underwater robot (AUV)', 'Robot sous-marin (AUV)'],
      c: [['A long body that drifts slowly.', 'Un long corps qui dérive lentement.'], ['Fins and a propeller at the back.', 'Des ailerons et une hélice à l\'arrière.'], ['It dives alone and finds its way without GPS.', 'Il plonge seul et trouve son chemin sans GPS.']],
      w: ['An autonomous underwater vehicle: no GPS under water, so it uses an inertial unit, a speed sonar and pressure.', 'Un véhicule sous-marin autonome : pas de GPS sous l\'eau, il utilise une centrale inertielle, un sonar de vitesse et la pression.'] }
  ];
  const ICON = {
    bulb: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    again: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg>'
  };

  // ---------- page shell (the h1 and the lead are already in the page) ----------
  host.querySelector('h1').insertAdjacentHTML('beforebegin', `<p class="my-crumb"><a href="practice.html#discover"><span aria-hidden="true">←</span> ${L('Practise', 'Pratiquer')}</a><span aria-hidden="true">/</span><a href="practice.html#discover">${L('Discover by playing', 'Découvrir en jouant')}</a></p>`);
  host.insertAdjacentHTML('beforeend', `
    <div class="my-app">
      <div class="my-stage" id="myStage">
        <canvas id="myCv" aria-label="${L('The mystery robot, as a moving silhouette', 'Le robot mystère, en silhouette qui bouge')}" role="img"></canvas>
        <span class="my-badge" id="myRound"></span>
        <span class="my-mark" id="myMark" aria-hidden="true">?</span>
      </div>
      <div class="my-side">
        <div class="my-score"><span>${L('Score', 'Score')}</span><b id="myScore">0</b><small>/ ${ROUNDS * 3}</small></div>
        <h2 id="myQ">${L('Which robot hides behind this silhouette?', 'Quel robot se cache derrière cette silhouette ?')}</h2>
        <ol class="my-clues" id="myClues" aria-live="polite"></ol>
        <button type="button" class="my-hint" id="myHint">${ICON.bulb}<span></span></button>
        <div class="my-choices" id="myChoices" role="group" aria-labelledby="myQ"></div>
        <div class="my-read" id="myRead" aria-live="polite" hidden></div>
        <button type="button" class="my-next" id="myNext" hidden><span></span>${ICON.next}</button>
      </div>
    </div>`);
  const $ = (id) => document.getElementById(id);
  const cv = $('myCv'), stage = $('myStage');

  // ---------- 3D: one scene, the robot of the round in the middle, turning slowly ----------
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  camera.position.set(0, 0.62, 2.75); camera.lookAt(0, 0.4, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a93a8, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(2, 4, 3); scene.add(sun);
  const std = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.45 : r, metalness: m === undefined ? 0.2 : m });
  const mats = { mLink: std('#d8d8d8'), mOr: std('#ff9f43', 0.4), mDark: std('#3a3a3a', 0.7), mBlue: std('#2f6bff', 0.35) };
  const R3 = window.Robots3D.build(THREE, window.DHArm, mats);
  const shade = new THREE.MeshBasicMaterial({ color: '#1f2f7a' }), shadeLine = new THREE.LineBasicMaterial({ color: '#1f2f7a' });
  const turn = new THREE.Group(); scene.add(turn);
  // each robot is scaled once to fit the same box, measured over a whole animation (as on the home page)
  const fit = new Map();
  function prepare(i) {
    if (fit.has(i)) return fit.get(i);
    const g = R3.groups[i], m = R3.models.find((q) => q.i === i), holder = new THREE.Group(); holder.add(g); polish(THREE, holder);
    const bb = new THREE.Box3();
    for (let t = 0; t < 12; t += 0.4) { m.update(t); holder.updateMatrixWorld(true); bb.union(new THREE.Box3().setFromObject(g)); }
    const sz = bb.getSize(new THREE.Vector3()), s = Math.max(0.3, Math.min(3, Math.min(0.85 / Math.max(sz.y, 0.2), 1.1 / Math.max(sz.x, sz.z, 0.2))));
    g.scale.setScalar(s); g.position.set(-s * (bb.min.x + bb.max.x) / 2, -s * Math.min(bb.min.y, 0), -s * (bb.min.z + bb.max.z) / 2);
    g.traverse((o) => { if ((o.isMesh || o.isLine) && o.material && !Array.isArray(o.material)) o.userData.orig = o.material; });
    const out = { holder, update: m.update }; fit.set(i, out); return out;
  }
  const silhouette = (holder, on) => holder.traverse((o) => { if (o.userData.orig) o.material = on ? (o.isLine ? shadeLine : shade) : o.userData.orig; });
  function themeColors() {
    const dark = isDark(), c = dark ? '#c9d6ff' : '#1f2f7a'; shade.color.set(c); shadeLine.color.set(c);
    const link = dark ? '#d8d8d8' : '#303030'; mats.mLink.color.set(link); R3.links.forEach((m) => m.color.set(link));
  }
  themeColors();
  new MutationObserver(themeColors).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });

  function size() { const r = stage.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.9 ? 40 : 30; camera.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(stage); size();

  // ---------- the game ----------
  const st = { order: [], round: 0, score: 0, clues: 0, done: false, cur: null };
  const shuffle = (a) => { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  // ?r=5 starts with that robot (place in robots3d.js): used to make the picture of the page
  const first = ROBOTS.find((q) => String(q.i) === new URLSearchParams(location.search).get('r'));
  function newGame() { st.order = shuffle(ROBOTS.slice()); if (first && !st.played) st.order.unshift(st.order.splice(st.order.indexOf(first), 1)[0]); st.played = true; st.order = st.order.slice(0, ROUNDS); st.round = 0; st.score = 0; $('myScore').textContent = '0'; startRound(); }
  function startRound() {
    const r = st.order[st.round]; st.clues = 0; st.done = false;
    if (st.cur) turn.remove(st.cur.holder);
    st.cur = prepare(r.i); st.cur.robot = r; silhouette(st.cur.holder, true); turn.add(st.cur.holder); turn.rotation.y = -0.6;
    // three wrong answers: one of the same family when there is one (harder), the others from anywhere
    const same = shuffle(ROBOTS.filter((q) => q !== r && q.f === r.f)), other = shuffle(ROBOTS.filter((q) => q !== r && q.f !== r.f));
    const wrong = same.slice(0, 1).concat(other).slice(0, 3), opts = shuffle([r].concat(wrong));
    $('myChoices').innerHTML = opts.map((q) => `<button type="button" data-i="${q.i}">${L(...q.n)}</button>`).join('');
    $('myClues').innerHTML = ''; $('myRead').hidden = true; $('myNext').hidden = true; $('myMark').classList.remove('off');
    $('myRound').textContent = `${L('Round', 'Manche')} ${st.round + 1} / ${ROUNDS}`;
    hintLabel(); kick();
  }
  function hintLabel() {
    const b = $('myHint'), left = 3 - st.clues;
    b.disabled = st.done || left === 0; b.hidden = st.done;
    b.querySelector('span').textContent = left ? `${L('Show a clue', 'Afficher un indice')} (${left} ${L('left', left > 1 ? 'restants' : 'restant')}, −1 point)` : L('No clue left', 'Plus d\'indice');
  }
  $('myHint').addEventListener('click', () => {
    if (st.done || st.clues >= 3) return;
    const c = st.cur.robot.c[st.clues]; st.clues++;
    $('myClues').insertAdjacentHTML('beforeend', `<li><b>${L('Clue', 'Indice')} ${st.clues}</b> ${L(...c)}</li>`); hintLabel();
  });
  $('myChoices').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]'); if (!b || st.done) return;
    const r = st.cur.robot, ok = +b.dataset.i === r.i, pts = ok ? 3 - st.clues : 0; st.done = true; st.score += pts; $('myScore').textContent = String(st.score);
    $('myChoices').querySelectorAll('button').forEach((x) => { x.disabled = true; if (+x.dataset.i === r.i) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
    silhouette(st.cur.holder, false); $('myMark').classList.add('off');
    const read = $('myRead'); read.hidden = false; read.className = 'my-read ' + (ok ? 'ok' : 'no');
    read.innerHTML = `<b>${ok ? L('Well found!', 'Bien trouvé !') + ` +${pts}` : L('Not this one.', 'Pas celui-ci.')}</b> ${L('It is the', 'C\'est le')} <strong>${L(...r.n)}</strong>. ${L(...r.w)} <a href="${r.href}">${L('See its page', 'Voir sa page')} <span aria-hidden="true">→</span></a>`;
    const nx = $('myNext'); nx.hidden = false; nx.querySelector('span').textContent = st.round < ROUNDS - 1 ? L('Next robot', 'Robot suivant') : L('See my score', 'Voir mon score');
    hintLabel(); nx.focus({ preventScroll: true }); read.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  });
  $('myNext').addEventListener('click', () => {
    if (st.round < ROUNDS - 1) { st.round++; startRound(); if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); return; }
    const max = ROUNDS * 3, s = st.score, msg = s >= 13 ? L('Robot expert: you recognise them by the way they move.', 'Expert en robots : vous les reconnaissez à leur façon de bouger.')
      : s >= 8 ? L('Well done. Their pages tell what makes each one move as it does.', 'Bien joué. Leurs pages expliquent ce qui fait bouger chacun comme il bouge.')
        : L('A good start. Look at the joints: do they turn, slide, roll or walk?', 'Un bon début. Regardez les articulations : elles tournent, glissent, roulent ou marchent ?');
    $('myChoices').innerHTML = ''; $('myClues').innerHTML = ''; $('myNext').hidden = true; $('myHint').hidden = true;
    const read = $('myRead'); read.className = 'my-read end';
    read.innerHTML = `<b>${L('Final score:', 'Score final :')} ${s} / ${max}</b> ${msg}<button type="button" class="my-again" id="myAgain">${ICON.again}<span>${L('Play again', 'Rejouer')}</span></button>`;
    $('myAgain').addEventListener('click', newGame); $('myAgain').focus({ preventScroll: true });
  });

  // ---------- animation: only while the stage is on screen ----------
  let raf = 0, t0 = performance.now(), visible = true;
  function frame(now) {
    raf = 0; const t = (now - t0) / 1000;
    if (st.cur) { st.cur.update(reduce ? 2 : t); turn.rotation.y = reduce ? -0.6 : -0.6 + 0.35 * Math.sin(t * 0.25); }
    renderer.render(scene, camera);
    if (visible && !reduce) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(stage);
  newGame();
}
