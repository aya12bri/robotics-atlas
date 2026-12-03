// automation-data.js — the automation projects of Robotics Atlas: real installations run by real PLCs (a water tower on a
// Siemens S7-1200, a grid / generator transfer switch on a Schneider M221, a star-delta air compressor on an Omron CP2E).
// Each project: the specification, the I/O table with the addresses of that PLC, the Grafcet, the ladder program generated
// from the Grafcet (one rung per transition, then the actions), a model of the process, and automatic tests.
// The engine runs the ladder itself, scan after scan: what is drawn is what runs. Pure logic, no page: it also runs in Node.
//   RA_AUTO.PROJECTS, RA_AUTO.build(P) → { vars, byS, rungs, blanks }, new RA_AUTO.Sim(P, fill), RA_AUTO.runTests(P, fill)
//   Expressions: 'S1' NO contact, '!S1' NC contact, ['&', a, b…] in series, ['|', a, b…] in parallel.
//   A string starting with '?' is a blank of the "your turn" mode: the learner chooses the contact (or the coil).
(function (G) {
  const T = (en, fr) => [en, fr];
  const A = (...x) => ['&', ...x], O = (...x) => ['|', ...x];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const r1 = (x) => Math.round(x * 10) / 10;

  // ------------------------------------------------------------------ the processes: what the PLC drives
  // init() → state, sense(state, vars) → the inputs the process gives, step(state, vars, dt) moves it; state.hazard stops the run
  const MODELS = {
    tank: {
      init: () => ({ level: 50, cons: 0.5, pump: 0, hazard: null }),
      sense: (m) => ({ NB: m.level > 20 ? 1 : 0, NH: m.level > 80 ? 1 : 0, NTH: m.level > 92 ? 1 : 0 }),
      step: (m, v, dt) => {
        m.pump = v.KM1 ? 1 : 0;
        m.level = clamp(m.level + (m.pump * 2.4 - m.cons * 2) * dt, 0, 100);   // % per second: the pump gives 2.4, the town draws up to 2
        if (m.level >= 99) m.hazard = T('The tank overflows: the pump kept running above the high level.', 'Le réservoir déborde : la pompe a continué au-dessus du niveau haut.');
      }
    },
    ats: {
      init: () => ({ mains: 1, gs: 0, load: 1, hazard: null }),
      sense: (m) => ({ RES: m.mains ? 1 : 0, GOK: m.gs >= 0.97 ? 1 : 0 }),
      step: (m, v, dt) => {
        m.gs = clamp(m.gs + (v.KA ? dt / 4 : -dt / 3), 0, 1);               // the generator needs ≈ 4 s to reach its speed and voltage
        if (v.KM1 && v.KM2) m.hazard = T('KM1 and KM2 closed together: the generator is connected to the grid. Short circuit and danger for the line workers!', 'KM1 et KM2 fermés ensemble : le groupe est couplé au réseau. Court-circuit et danger pour les techniciens du réseau !');
        m.load = (v.KM1 && m.mains) || (v.KM2 && m.gs >= 0.97) ? 1 : 0;
      }
    },
    comp: {
      init: () => ({ P: 7, w: 0, I: 0, Ipk: 0, b1: 0, cons: 0.5, ang: 0, hazard: null }),
      sense: (m) => { if (m.P < 6) m.b1 = 1; else if (m.P > 8) m.b1 = 0; return { B1: m.b1 }; },   // the pressure switch and its hysteresis
      step: (m, v, dt) => {
        if (v.KM2 && v.KM3) { m.hazard = T('KM2 and KM3 closed together: the star point short-circuits the phases!', 'KM2 et KM3 fermés ensemble : le point étoile court-circuite les phases !'); return; }
        const star = v.KM1 && v.KM2, delta = v.KM1 && v.KM3;
        const target = star ? 0.9 : delta ? 1 : 0, rate = star ? 0.6 : delta ? 2 : 0.4;
        m.w += (target - m.w) * Math.min(1, rate * dt);
        m.I = star ? 0.4 + 2 * (1 - m.w) : delta ? 0.9 + 6 * Math.max(0, 0.95 - m.w) : 0;   // current in multiples of the rated current In
        m.Ipk = Math.max(m.Ipk, m.I);
        m.ang = (m.ang + m.w * 900 * dt) % 360;
        const flow = delta && m.w > 0.9 ? 0.22 : 0;                       // the compressor starts unloaded: it pumps only in delta, at speed
        m.P = clamp(m.P + (flow - m.cons * 0.12) * dt, 0, 10);
        if (m.P >= 9.5) m.hazard = T('9.5 bar: the safety valve blows. The compressor did not stop at 8 bar.', '9,5 bar : la soupape de sécurité s\'ouvre. Le compresseur ne s\'est pas arrêté à 8 bar.');
      }
    }
  };

  // ------------------------------------------------------------------ the projects
  // io: { s symbol, a address, k 'in' | 'out', dev 'no' | 'nc' | 'coil' | 'lamp', d description, ui { kind 'push' | 'toggle', nc, t } }
  // inputs without ui come from the process. steps, trans, timers, force and acts give the Grafcet; the ladder is built from them.
  const PROJECTS = [
    {
      id: 'tank', model: 'tank', bench: 'p_tank', plc: 's71200', lv: 2, sector: T('Water', 'Eau'),
      brand: 'Siemens S7-1200 CPU 1212C DC/DC/DC', soft: 'TIA Portal (STEP 7 Basic)',
      n: T('Water tower: level control of a tank', 'Château d\'eau : régulation de niveau d\'un réservoir'),
      short: T('A pump fills the water tower of a village between a low and a high level, with stop, pump fault and overflow alarm.', 'Une pompe remplit le château d\'eau d\'un village entre un niveau bas et un niveau haut, avec arrêt, défaut pompe et alarme de trop-plein.'),
      story: T('A village is supplied by a water tower. A borehole pump fills it; the village draws water day and night. Three floats hang in the tank: low level NB (20 %), high level NH (80 %) and overflow NTH (92 %). The operator starts and stops the installation from the cabinet; the pump is protected by a thermal overload relay. This is the most common automation in water networks: lifting stations, water towers, irrigation tanks.', 'Un village est alimenté par un château d\'eau. Une pompe de forage le remplit ; le village tire de l\'eau jour et nuit. Trois flotteurs pendent dans la cuve : niveau bas NB (20 %), niveau haut NH (80 %) et trop-plein NTH (92 %). L\'exploitant met en service et arrête l\'installation depuis l\'armoire ; la pompe est protégée par un relais thermique. C\'est l\'automatisme le plus courant des réseaux d\'eau : postes de relevage, châteaux d\'eau, bassins d\'irrigation.'),
      spec: [T('S1 (Start) puts the installation in service; S0 (Stop) takes it out of service at any moment.', 'S1 (Marche) met l\'installation en service ; S0 (Arrêt) la met hors service à tout moment.'), T('In service, the pump starts when the level drops below NB and stops when it reaches NH (hysteresis: it does not start and stop every second).', 'En service, la pompe démarre quand le niveau descend sous NB et s\'arrête quand il atteint NH (hystérésis : elle ne démarre pas et ne s\'arrête pas toutes les secondes).'), T('A pump fault (F1 opens) stops everything; a new Start is needed after the fault is cleared.', 'Un défaut pompe (F1 s\'ouvre) arrête tout ; il faut un nouvel appui sur Marche une fois le défaut acquitté.'), T('H1 (green) is on while in service; H2 (red) is on for a pump fault or when the overflow float NTH is reached.', 'H1 (vert) est allumé en service ; H2 (rouge) est allumé en cas de défaut pompe ou quand le flotteur de trop-plein NTH est atteint.')],
      addr: { step: (i) => '%M10.' + i, first: ['FirstScan', '%M1.0'] },
      io: [
        { s: 'S1', a: '%I0.0', k: 'in', dev: 'no', d: T('Start push button (green, NO)', 'Bouton Marche (vert, NO)'), ui: { kind: 'push', t: T('S1 Start', 'S1 Marche') } },
        { s: 'S0', a: '%I0.1', k: 'in', dev: 'nc', d: T('Stop push button (red, NC)', 'Bouton Arrêt (rouge, NF)'), ui: { kind: 'push', nc: true, t: T('S0 Stop', 'S0 Arrêt') } },
        { s: 'F1', a: '%I0.2', k: 'in', dev: 'nc', d: T('Pump overload relay, contact 95-96 (NC)', 'Relais thermique de la pompe, contact 95-96 (NF)'), ui: { kind: 'toggle', nc: true, t: T('Trip F1 (pump fault)', 'Déclencher F1 (défaut pompe)') } },
        { s: 'NB', a: '%I0.3', k: 'in', dev: 'no', d: T('Low level float (closed above 20 %)', 'Flotteur niveau bas (fermé au-dessus de 20 %)') },
        { s: 'NH', a: '%I0.4', k: 'in', dev: 'no', d: T('High level float (closed above 80 %)', 'Flotteur niveau haut (fermé au-dessus de 80 %)') },
        { s: 'NTH', a: '%I0.5', k: 'in', dev: 'no', d: T('Overflow float (closed above 92 %)', 'Flotteur trop-plein (fermé au-dessus de 92 %)') },
        { s: 'KM1', a: '%Q0.0', k: 'out', dev: 'coil', d: T('Pump contactor KM1', 'Contacteur de la pompe KM1') },
        { s: 'H1', a: '%Q0.1', k: 'out', dev: 'lamp', d: T('Green light H1: in service', 'Voyant vert H1 : en service') },
        { s: 'H2', a: '%Q0.2', k: 'out', dev: 'lamp', d: T('Red light H2: pump fault or overflow', 'Voyant rouge H2 : défaut pompe ou trop-plein') }
      ],
      steps: [T('Out of service', 'Hors service'), T('In service, waiting for the low level', 'En service, attente du niveau bas'), T('Filling: pump running', 'Remplissage : pompe en marche')],
      trans: [{ f: 0, t: 1, r: 'S1' }, { f: 1, t: 2, r: '?!NB' }, { f: 2, t: 1, r: '?NH' }],
      timers: [],
      force: { n: O('?!S0', '!F1'), c: T('Stop or pump fault: every step is cleared and the initial step forced (forcing to {X0})', 'Arrêt ou défaut pompe : toutes les étapes sont désactivées et l\'étape initiale forcée (forçage à {X0})') },
      acts: [{ s: '?KM1', steps: [2] }, { s: 'H1', steps: [1, 2] }, { s: 'H2', n: O('!F1', '?NTH'), c: T('Red light: pump fault (F1 open) or overflow float NTH', 'Voyant rouge : défaut pompe (F1 ouvert) ou flotteur de trop-plein NTH') }],
      params: [{ k: 'cons', t: T('Water drawn by the village', 'Eau tirée par le village'), min: 0, max: 1, st: 0.05 }],
      trace: ['S1', 'S0', 'NB', 'NH', 'X1', 'X2', 'KM1', { m: 'level', t: T('Level %', 'Niveau %'), max: 100 }],
      tests: [
        { t: T('In service with the village drawing water: the pump starts below NB, stops at NH, and the level stays between 15 % and 85 %', 'En service avec le village qui tire de l\'eau : la pompe démarre sous NB, s\'arrête à NH, et le niveau reste entre 15 % et 85 %'),
          run: (H) => { H.set('level', 50); H.set('cons', 0.8); H.run(1); H.press('S1'); let on = 0, off = 0, lo = 100, hi = 0, was = 0;
            H.run(150, (v, m) => { lo = Math.min(lo, m.level); hi = Math.max(hi, m.level); if (v.KM1 && !was) on++; if (!v.KM1 && was) off++; was = v.KM1; });
            H.ok(on >= 2 && off >= 1, T(`The pump started ${on} time(s) and stopped ${off} time(s) in 150 s: it should cycle between NB and NH.`, `La pompe a démarré ${on} fois et s'est arrêtée ${off} fois en 150 s : elle devrait cycler entre NB et NH.`));
            H.ok(lo >= 15 && hi <= 85, T(`The level went from ${Math.round(lo)} % to ${Math.round(hi)} %.`, `Le niveau est allé de ${Math.round(lo)} % à ${Math.round(hi)} %.`)); } },
        { t: T('No pumping without the Start button, even with an empty tank', 'Pas de pompage sans le bouton Marche, même réservoir vide'),
          run: (H) => { H.set('level', 10); H.set('cons', 0); H.run(20, (v) => v.KM1 && T('The pump started without S1.', 'La pompe a démarré sans S1.')); } },
        { t: T('Stop: the pump stops at once and does not restart by itself', 'Arrêt : la pompe s\'arrête aussitôt et ne redémarre pas seule'),
          run: (H) => { H.set('level', 10); H.set('cons', 0.3); H.press('S1'); H.run(2); H.ok(H.v.KM1, T('After S1 with the level under NB, the pump should run.', 'Après S1 avec le niveau sous NB, la pompe devrait tourner.'));
            H.press('S0'); H.run(1); H.ok(!H.v.KM1, T('S0 did not stop the pump.', 'S0 n\'a pas arrêté la pompe.')); H.run(30, (v) => v.KM1 && T('The pump restarted alone after Stop.', 'La pompe a redémarré seule après l\'Arrêt.')); } },
        { t: T('Pump fault F1: immediate stop, red light, restart only with a new Start', 'Défaut pompe F1 : arrêt immédiat, voyant rouge, redémarrage seulement par un nouvel appui sur Marche'),
          run: (H) => { H.set('level', 10); H.set('cons', 0); H.press('S1'); H.run(2); H.toggle('F1', true); H.run(0.5); H.ok(!H.v.KM1 && H.v.H2, T('With F1 open, KM1 must drop and H2 light up.', 'Avec F1 ouvert, KM1 doit retomber et H2 s\'allumer.'));
            H.toggle('F1', false); H.run(10); H.ok(!H.v.KM1, T('The pump restarted alone after the fault.', 'La pompe a redémarré seule après le défaut.')); H.press('S1'); H.run(1); H.ok(H.v.KM1, T('A new S1 should restart the pump.', 'Un nouvel S1 devrait relancer la pompe.')); } },
        { t: T('Filling an empty tank: the pump stops at NH, the tank never overflows', 'Remplissage d\'un réservoir vide : la pompe s\'arrête à NH, le réservoir ne déborde jamais'),
          run: (H) => { H.set('level', 5); H.set('cons', 0); H.press('S1'); H.run(60); H.ok(!H.v.KM1 && H.m.level >= 79 && H.m.level <= 85, T(`After 60 s the level is ${Math.round(H.m.level)} % and the pump is ${H.v.KM1 ? 'still running' : 'stopped'}.`, `Après 60 s le niveau est à ${Math.round(H.m.level)} % et la pompe est ${H.v.KM1 ? 'toujours en marche' : 'arrêtée'}.`)); } }
      ]
    },
    {
      id: 'ats', model: 'ats', bench: 'p_ats', plc: 'm221', lv: 3, sector: T('Energy', 'Énergie'),
      brand: 'Schneider Modicon M221 TM221CE16T', soft: 'EcoStruxure Machine Expert – Basic',
      n: T('Grid / generator automatic transfer switch', 'Inverseur de sources automatique réseau / groupe électrogène'),
      short: T('A hospital wing must never stay in the dark: when the grid fails, the PLC starts the generator and transfers the load, then comes back to the grid.', 'Un service d\'hôpital ne doit jamais rester dans le noir : quand le réseau tombe, l\'automate démarre le groupe électrogène et bascule la charge, puis revient sur le réseau.'),
      story: T('Hospitals, data centres, factories and telecom sites have a diesel generator. The automatic transfer switch (ATS, "inverseur de sources") watches the grid with a voltage monitoring relay. When the grid fails for more than 2 s, it starts the generator, waits until its voltage is stable, opens the grid contactor and closes the generator contactor. When the grid is back and stable for 8 s, it transfers back and lets the generator cool down before stopping it. The two contactors must never be closed together: that would connect the generator to the grid.', 'Hôpitaux, data centers, usines et sites télécom ont un groupe électrogène diesel. L\'inverseur de sources automatique surveille le réseau avec un relais de contrôle de tension. Quand le réseau disparaît plus de 2 s, il démarre le groupe, attend que sa tension soit stable, ouvre le contacteur réseau et ferme le contacteur groupe. Quand le réseau revient et reste stable 8 s, il rebascule et laisse le groupe refroidir avant de l\'arrêter. Les deux contacteurs ne doivent jamais être fermés ensemble : ce serait coupler le groupe au réseau.'),
      spec: [T('On the grid: KM1 closed. A grid loss shorter than 2 s (micro-cut) must not start the generator.', 'Sur réseau : KM1 fermé. Une coupure de moins de 2 s (micro-coupure) ne doit pas démarrer le groupe.'), T('Grid lost for 2 s: start the generator (KA3); when its voltage relay says OK, wait 3 s of stabilisation, then close KM2. The building must be re-powered within 12 s.', 'Réseau absent 2 s : démarrer le groupe (KA3) ; quand son relais de tension dit OK, attendre 3 s de stabilisation, puis fermer KM2. Le bâtiment doit être réalimenté en moins de 12 s.'), T('Grid back: it must stay present 8 s before the transfer back (else stay on generator). Then KM2 opens, KM1 closes, and the generator runs 10 s without load to cool down.', 'Retour réseau : il doit rester présent 8 s avant le retour (sinon on reste sur groupe). Ensuite KM2 s\'ouvre, KM1 se ferme, et le groupe tourne 10 s à vide pour refroidir.'), T('KM1 and KM2 are interlocked in the program (and by their auxiliary contacts in the cabinet): never closed together. H1 is on while the building is on the generator.', 'KM1 et KM2 sont verrouillés dans le programme (et par leurs contacts auxiliaires dans l\'armoire) : jamais fermés ensemble. H1 est allumé tant que le bâtiment est sur groupe.')],
      addr: { step: (i) => '%M' + (10 + i), first: ['%S13 (1st cycle)', '%S13'] },
      io: [
        { s: 'RES', a: '%I0.0', k: 'in', dev: 'no', d: T('Grid voltage relay KA1, contact 11-14 (closed = grid OK)', 'Relais de tension réseau KA1, contact 11-14 (fermé = réseau OK)') },
        { s: 'GOK', a: '%I0.1', k: 'in', dev: 'no', d: T('Generator voltage relay KA2, contact 11-14 (closed = generator ready)', 'Relais de tension groupe KA2, contact 11-14 (fermé = groupe prêt)') },
        { s: 'KM1', a: '%Q0.0', k: 'out', dev: 'coil', d: T('Grid contactor KM1', 'Contacteur réseau KM1') },
        { s: 'KM2', a: '%Q0.1', k: 'out', dev: 'coil', d: T('Generator contactor KM2', 'Contacteur groupe KM2') },
        { s: 'KA', a: '%Q0.2', k: 'out', dev: 'coil', d: T('Relay KA3: start / run order to the generator controller', 'Relais KA3 : ordre de démarrage / marche au module du groupe') },
        { s: 'H1', a: '%Q0.3', k: 'out', dev: 'lamp', d: T('Light H1: building on generator', 'Voyant H1 : bâtiment sur groupe') }
      ],
      steps: [T('On the grid', 'Sur réseau'), T('Grid lost: confirm 2 s', 'Réseau absent : confirmation 2 s'), T('Start the generator', 'Démarrage du groupe'), T('Generator stabilising 3 s', 'Stabilisation du groupe 3 s'), T('On the generator', 'Sur groupe'), T('Grid back: confirm 8 s', 'Retour réseau : confirmation 8 s'), T('Back on the grid, generator cooling 10 s', 'Retour sur réseau, refroidissement du groupe 10 s')],
      timers: [{ s: 'T1', step: 1, pt: 2, a: '%TM0' }, { s: 'T2', step: 3, pt: 3, a: '%TM1' }, { s: 'T3', step: 5, pt: 8, a: '%TM2' }, { s: 'T4', step: 6, pt: 10, a: '%TM3' }],
      trans: [{ f: 0, t: 1, r: '?!RES' }, { f: 1, t: 2, r: 'T1' }, { f: 1, t: 0, r: 'RES' }, { f: 2, t: 3, r: '?GOK' }, { f: 3, t: 4, r: 'T2' }, { f: 4, t: 5, r: 'RES' }, { f: 5, t: 4, r: '!RES' }, { f: 5, t: 6, r: '?T3' }, { f: 6, t: 0, r: 'T4' }],
      acts: [{ s: 'KM1', steps: [0, 1, 6], and: '!KM2', c: T('KM1 (grid) in steps 0, 1 and 6, locked by KM2', 'KM1 (réseau) aux étapes 0, 1 et 6, verrouillé par KM2') }, { s: 'KM2', steps: [4, 5], and: '!KM1', c: T('KM2 (generator) in steps 4 and 5, locked by KM1', 'KM2 (groupe) aux étapes 4 et 5, verrouillé par KM1') }, { s: '?KA', steps: [2, 3, 4, 5, 6] }, { s: 'H1', steps: [4, 5] }],
      params: [{ k: 'mains', kind: 'bool', t: T('Grid present', 'Réseau présent'), on: T('Cut the grid', 'Couper le réseau'), off: T('Bring the grid back', 'Rétablir le réseau') }],
      trace: ['RES', 'GOK', 'KA', 'KM1', 'KM2', { m: 'gs', t: T('Generator speed', 'Vitesse groupe'), max: 1 }, { m: 'load', t: T('Building powered', 'Bâtiment alimenté'), max: 1 }],
      tests: [
        { t: T('Grid failure: the building is re-powered by the generator within 12 s', 'Coupure réseau : le bâtiment est réalimenté par le groupe en moins de 12 s'),
          run: (H) => { H.run(3); H.ok(H.m.load, T('At rest on the grid, the building should be powered (KM1).', 'Au repos sur réseau, le bâtiment devrait être alimenté (KM1).')); H.set('mains', 0);
            const t = H.until((v, m) => m.load && v.KM2, 30, T('The building is never re-powered by the generator.', 'Le bâtiment n\'est jamais réalimenté par le groupe.'));
            H.ok(t <= 12, T(`Re-powered after ${r1(t)} s: too slow (12 s max).`, `Réalimenté après ${r1(t)} s : trop lent (12 s max).`)); } },
        { t: T('A 1 s micro-cut does not start the generator', 'Une micro-coupure de 1 s ne démarre pas le groupe'),
          run: (H) => { H.run(3); H.set('mains', 0); H.run(1); H.set('mains', 1); H.run(15, (v) => v.KA && T('The generator started for a 1 s micro-cut.', 'Le groupe a démarré pour une micro-coupure de 1 s.')); H.ok(H.v.KM1, T('After the micro-cut, KM1 should be closed.', 'Après la micro-coupure, KM1 devrait être fermé.')); } },
        { t: T('Grid back: transfer back after 8 s of stable grid, then 10 s of cool-down before stopping the generator', 'Retour réseau : retour après 8 s de réseau stable, puis 10 s de refroidissement avant l\'arrêt du groupe'),
          run: (H) => { H.run(3); H.set('mains', 0); H.run(15); H.ok(H.v.KM2, T('After 15 s without grid the load should be on the generator.', 'Après 15 s sans réseau, la charge devrait être sur groupe.')); H.set('mains', 1);
            const t1 = H.until((v) => v.KM1, 25, T('The load never comes back to the grid.', 'La charge ne revient jamais sur le réseau.')); H.ok(t1 >= 7.5, T(`Back on the grid after ${r1(t1)} s: the grid must be stable 8 s first.`, `Retour sur réseau après ${r1(t1)} s : le réseau doit d'abord être stable 8 s.`));
            const t2 = H.until((v) => !v.KA, 25, T('The generator never stops.', 'Le groupe ne s\'arrête jamais.')); H.ok(t2 >= 9, T(`The generator stopped ${r1(t2)} s after the transfer: it needs 10 s of cool-down.`, `Le groupe s'est arrêté ${r1(t2)} s après le retour : il lui faut 10 s de refroidissement.`)); } },
        { t: T('An unstable grid (back 3 s, then lost again): stay on the generator', 'Réseau instable (revient 3 s, puis repart) : rester sur groupe'),
          run: (H) => { H.run(3); H.set('mains', 0); H.run(15); H.set('mains', 1); H.run(3); H.set('mains', 0); H.run(10, (v) => v.KM1 && T('The load went back to a grid that was not stable.', 'La charge est repartie sur un réseau qui n\'était pas stable.')); H.ok(H.v.KM2 && H.m.load, T('The building should still be on the generator.', 'Le bâtiment devrait toujours être sur groupe.')); } }
      ]
    },
    {
      id: 'comp', model: 'comp', bench: 'p_comp', plc: 'cp2e', lv: 3, sector: T('Energy and compressed air', 'Énergie et air comprimé'),
      brand: 'Omron CP2E-N14DT1-D', soft: 'CX-Programmer (CX-One)',
      n: T('Air compressor with star-delta start', 'Compresseur d\'air avec démarrage étoile-triangle'),
      short: T('An 11 kW compressor keeps the air network of a workshop between 6 and 8 bar; its motor starts in star then delta to limit the current peak.', 'Un compresseur de 11 kW maintient le réseau d\'air d\'un atelier entre 6 et 8 bar ; son moteur démarre en étoile puis en triangle pour limiter la pointe de courant.'),
      story: T('Compressed air is the fourth energy of factories, and one of the most expensive. A screw compressor feeds an air tank; a pressure switch B1 closes below 6 bar and opens above 8 bar. Its 400 V motor is too big for a direct start: three contactors start it in star (KM1 + KM2, lower voltage per winding, about a third of the current), then switch to delta (KM1 + KM3) after 3 s, with a short dead time so that KM2 and KM3 are never closed together. Many installations still start motors like this; newer ones use a soft starter or a variable speed drive.', 'L\'air comprimé est la quatrième énergie des usines, et l\'une des plus chères. Un compresseur à vis alimente un réservoir d\'air ; un pressostat B1 se ferme sous 6 bar et s\'ouvre au-dessus de 8 bar. Son moteur 400 V est trop gros pour un démarrage direct : trois contacteurs le démarrent en étoile (KM1 + KM2, tension réduite par enroulement, environ un tiers du courant), puis passent en triangle (KM1 + KM3) après 3 s, avec un court temps mort pour que KM2 et KM3 ne soient jamais fermés ensemble. Beaucoup d\'installations démarrent encore ainsi ; les plus récentes utilisent un démarreur progressif ou un variateur.'),
      spec: [T('S1 (Start) puts the compressor in service, S0 (Stop) or a motor fault F1 stops everything at once (forcing to the initial step).', 'S1 (Marche) met le compresseur en service, S0 (Arrêt) ou un défaut moteur F1 arrête tout immédiatement (forçage à l\'étape initiale).'), T('In service, when B1 asks for air: star start KM1 + KM2 for 3 s, dead time 0.2 s with KM1 only, then delta KM1 + KM3.', 'En service, quand B1 demande de l\'air : démarrage étoile KM1 + KM2 pendant 3 s, temps mort 0,2 s avec KM1 seul, puis triangle KM1 + KM3.'), T('When the pressure reaches 8 bar (B1 opens) the motor stops and waits for the next demand. The pressure must stay between 5.5 and 8.5 bar.', 'Quand la pression atteint 8 bar (B1 s\'ouvre), le moteur s\'arrête et attend la prochaine demande. La pression doit rester entre 5,5 et 8,5 bar.'), T('KM2 and KM3 are interlocked. H1 (red) = motor fault, H2 (green) = in service.', 'KM2 et KM3 sont verrouillés entre eux. H1 (rouge) = défaut moteur, H2 (vert) = en service.')],
      addr: { step: (i) => 'W0.0' + i, first: ['P_First_Cycle', 'A200.11'] },
      io: [
        { s: 'S1', a: '0.00', k: 'in', dev: 'no', d: T('Start push button (NO)', 'Bouton Marche (NO)'), ui: { kind: 'push', t: T('S1 Start', 'S1 Marche') } },
        { s: 'S0', a: '0.01', k: 'in', dev: 'nc', d: T('Stop push button (NC)', 'Bouton Arrêt (NF)'), ui: { kind: 'push', nc: true, t: T('S0 Stop', 'S0 Arrêt') } },
        { s: 'B1', a: '0.02', k: 'in', dev: 'no', d: T('Pressure switch: closed below 6 bar, open above 8 bar', 'Pressostat : fermé sous 6 bar, ouvert au-dessus de 8 bar') },
        { s: 'F1', a: '0.03', k: 'in', dev: 'nc', d: T('Motor overload relay, 95-96 (NC)', 'Relais thermique du moteur, 95-96 (NF)'), ui: { kind: 'toggle', nc: true, t: T('Trip F1 (motor fault)', 'Déclencher F1 (défaut moteur)') } },
        { s: 'KM1', a: '100.00', k: 'out', dev: 'coil', d: T('Line contactor KM1', 'Contacteur de ligne KM1') },
        { s: 'KM2', a: '100.01', k: 'out', dev: 'coil', d: T('Star contactor KM2', 'Contacteur étoile KM2') },
        { s: 'KM3', a: '100.02', k: 'out', dev: 'coil', d: T('Delta contactor KM3', 'Contacteur triangle KM3') },
        { s: 'H1', a: '100.03', k: 'out', dev: 'lamp', d: T('Red light H1: motor fault', 'Voyant rouge H1 : défaut moteur') },
        { s: 'H2', a: '100.04', k: 'out', dev: 'lamp', d: T('Green light H2: in service', 'Voyant vert H2 : en service') }
      ],
      steps: [T('Out of service', 'Hors service'), T('In service, pressure OK', 'En service, pression OK'), T('Star start (3 s)', 'Démarrage étoile (3 s)'), T('Dead time (0.2 s)', 'Temps mort (0,2 s)'), T('Delta: compressing', 'Triangle : compression')],
      timers: [{ s: 'T1', step: 2, pt: 3, a: 'T0000' }, { s: 'T2', step: 3, pt: 0.2, a: 'T0001' }],
      trans: [{ f: 0, t: 1, r: '?S1' }, { f: 1, t: 2, r: '?B1' }, { f: 2, t: 3, r: '?T1' }, { f: 3, t: 4, r: 'T2' }, { f: 4, t: 1, r: '?!B1' }],
      force: { n: O('?!S0', '!F1'), c: T('Stop or motor fault: forcing to {X0}', 'Arrêt ou défaut moteur : forçage à {X0}') },
      acts: [{ s: 'KM1', steps: [2, 3, 4] }, { s: 'KM2', steps: [2], and: '!KM3', c: T('Star KM2 in step 2, locked by KM3', 'Étoile KM2 à l\'étape 2, verrouillé par KM3') }, { s: '?KM3', steps: [4], and: '!KM2', c: T('Delta KM3 in step 4, locked by KM2', 'Triangle KM3 à l\'étape 4, verrouillé par KM2') }, { s: 'H1', n: '!F1', c: T('Red light: motor fault', 'Voyant rouge : défaut moteur') }, { s: 'H2', steps: [1, 2, 3, 4] }],
      params: [{ k: 'cons', t: T('Air used by the workshop', 'Air consommé par l\'atelier'), min: 0, max: 1, st: 0.05 }],
      trace: ['B1', 'X2', 'X4', 'KM1', 'KM2', 'KM3', { m: 'P', t: T('Pressure (bar)', 'Pression (bar)'), max: 10 }, { m: 'I', t: T('Current (× In)', 'Courant (× In)'), max: 7 }],
      tests: [
        { t: T('Star then delta: KM1 + KM2 for about 3 s, then KM1 + KM3', 'Étoile puis triangle : KM1 + KM2 pendant environ 3 s, puis KM1 + KM3'),
          run: (H) => { H.set('P', 5); H.press('S1'); H.run(0.5); H.ok(H.v.KM1 && H.v.KM2 && !H.v.KM3, T('Pressure low and S1 pressed: the motor should start in star (KM1 + KM2).', 'Pression basse et S1 appuyé : le moteur devrait démarrer en étoile (KM1 + KM2).'));
            const t = H.until((v) => v.KM3, 10, T('The motor never switches to delta.', 'Le moteur ne passe jamais en triangle.')); H.ok(t >= 2.4, T(`Delta after only ${r1(t + 0.5)} s of star.`, `Triangle après seulement ${r1(t + 0.5)} s d'étoile.`)); H.ok(!H.v.KM2 && H.v.KM1, T('In delta, KM2 must be open and KM1 closed.', 'En triangle, KM2 doit être ouvert et KM1 fermé.')); } },
        { t: T('Starting current: the peak stays below 3.5 × In', 'Courant de démarrage : la pointe reste sous 3,5 × In'),
          run: (H) => { H.set('P', 5); H.press('S1'); H.run(8); H.ok(H.m.Ipk > 0.5, T('The motor never started.', 'Le moteur n\'a jamais démarré.')); H.ok(H.m.Ipk < 3.5, T(`Current peak ${r1(H.m.Ipk)} × In: the motor went to delta too early.`, `Pointe de courant ${r1(H.m.Ipk)} × In : le moteur est passé en triangle trop tôt.`)); } },
        { t: T('Regulation: the pressure stays between 5.5 and 8.5 bar while the workshop uses air', 'Régulation : la pression reste entre 5,5 et 8,5 bar pendant que l\'atelier consomme'),
          run: (H) => { H.set('P', 7); H.set('cons', 0.7); H.press('S1'); let starts = 0, was = 0;
            H.run(150, (v, m) => { if (v.KM1 && !was) starts++; was = v.KM1; return (m.P < 5.5 || m.P > 8.5) && T(`Pressure out of range: ${r1(m.P)} bar.`, `Pression hors plage : ${r1(m.P)} bar.`); });
            H.ok(starts >= 2, T(`The compressor started ${starts} time(s) in 150 s: it should cycle.`, `Le compresseur a démarré ${starts} fois en 150 s : il devrait cycler.`)); } },
        { t: T('Stop and motor fault: everything stops, red light, no restart without S1', 'Arrêt et défaut moteur : tout s\'arrête, voyant rouge, pas de redémarrage sans S1'),
          run: (H) => { H.set('P', 5); H.set('cons', 0.3); H.press('S1'); H.run(6); H.press('S0'); H.run(0.5); H.ok(!H.v.KM1 && !H.v.KM2 && !H.v.KM3, T('S0 did not stop the motor.', 'S0 n\'a pas arrêté le moteur.'));
            H.press('S1'); H.run(6); H.toggle('F1', true); H.run(0.5); H.ok(!H.v.KM1 && H.v.H1, T('With F1 open, KM1 must drop and H1 light up.', 'Avec F1 ouvert, KM1 doit retomber et H1 s\'allumer.'));
            H.toggle('F1', false); H.run(10); H.ok(!H.v.KM1, T('The motor restarted alone after the fault.', 'Le moteur a redémarré seul après le défaut.')); } }
      ]
    }
  ];

  // ------------------------------------------------------------------ build: the symbol table and the ladder generated from the Grafcet
  const strip = (s) => (typeof s === 'string' && s[0] === '?' ? s.slice(1) : s);
  const unq = (n) => (Array.isArray(n) ? [n[0], ...n.slice(1).map(unq)] : strip(n));   // the expression without its blanks
  function build(P) {
    if (P._b) return P._b;
    const vars = P.io.map((x) => Object.assign({}, x));
    P.steps.forEach((t, i) => vars.push({ s: 'X' + i, a: P.addr.step(i), k: 'step', d: t }));
    P.timers.forEach((tm) => vars.push({ s: tm.s, a: tm.a, k: 'timer', pt: tm.pt, step: tm.step, d: T(`Timer ${tm.pt} s from step ${tm.step} (TON)`, `Temporisation ${String(tm.pt).replace('.', ',')} s depuis l'étape ${tm.step} (TON)`), g: `${String(tm.pt)} s/X${tm.step}` }));
    vars.push({ s: 'FS', a: P.addr.first[1], name: P.addr.first[0], k: 'sys', d: T('First scan after RUN (system bit)', 'Premier cycle après RUN (bit système)') });
    const byS = Object.fromEntries(vars.map((x) => [x.s, x]));
    const steps = P.steps.map((_, i) => 'X' + i);
    const blanks = [];
    const mark = (n, rung) => {
      if (Array.isArray(n)) return [n[0], ...n.slice(1).map((x) => mark(x, rung))];
      if (typeof n === 'string' && n[0] === '?') { const b = { b: 'b' + (blanks.length + 1), ans: n.slice(1), rung }; blanks.push(b); return b; }
      return n;
    };
    const rungs = [];
    const add = (c, n, o, extra) => { const i = rungs.length; rungs.push(Object.assign({ c, n: mark(n, i), o: o.map(([op, s]) => [op, mark(s, i)]) }, extra || {})); };
    add(T('Initialisation: on the first scan, activate the initial step X0 and clear the others.', 'Initialisation : au premier cycle, activer l\'étape initiale X0 et désactiver les autres.'), 'FS', [['S', 'X0'], ...steps.slice(1).map((x) => ['R', x])], { kind: 'init' });
    P.trans.forEach((t, k) => add(T(`Transition X${t.f} → X${t.t}: step ${t.f} active AND its receptivity true → activate X${t.t}, deactivate X${t.f}.`, `Transition X${t.f} → X${t.t} : étape ${t.f} active ET réceptivité vraie → activer X${t.t}, désactiver X${t.f}.`), A('X' + t.f, t.r), [['S', 'X' + t.t], ['R', 'X' + t.f]], { kind: 'trans', tr: k }));
    if (P.force) add(P.force.c, P.force.n, [['S', 'X0'], ...steps.slice(1).map((x) => ['R', x])], { kind: 'force' });
    P.timers.forEach((tm) => add(T(`Timer ${tm.s}: counts ${tm.pt} s while step ${tm.step} is active.`, `Temporisation ${tm.s} : compte ${String(tm.pt).replace('.', ',')} s tant que l'étape ${tm.step} est active.`), 'X' + tm.step, [['TON', tm.s]], { kind: 'timer' }));
    P.acts.forEach((a) => {
      const s = strip(a.s), st = a.steps ? (a.steps.length > 1 ? O(...a.steps.map((i) => 'X' + i)) : 'X' + a.steps[0]) : null;
      const n = a.n || (a.and ? A(st, a.and) : st);
      add(a.c || T(`Output ${s} (${byS[s].d[0]}) = ` + a.steps.map((i) => 'X' + i).join(' + '), `Sortie ${s} (${byS[s].d[1]}) = ` + a.steps.map((i) => 'X' + i).join(' + ')), n, [['=', a.s]], { kind: 'act' });
    });
    // the Grafcet view: the actions of each step
    const stepActs = P.steps.map((_, i) => P.acts.filter((a) => a.steps && a.steps.includes(i)).map((a) => strip(a.s)));
    P._b = { vars, byS, rungs, blanks, steps, stepActs };
    return P._b;
  }

  // ------------------------------------------------------------------ the engine: one PLC scan = read inputs, run every rung in order, write outputs
  function Sim(P, fill) {
    const B = build(P);
    this.P = P; this.B = B; this.M = MODELS[P.model]; this.fill = fill || null;
    this.dt = 0.05; this.t = 0; this.first = true; this.acc = {}; this.rp = [];
    this.v = {}; B.vars.forEach((x) => { this.v[x.s] = 0; });
    this.ui = { pressed: {}, latched: {} };
    this.m = this.M.init(); this.hist = []; this.nextTrace = 0;
    this.sense();
  }
  Sim.prototype.resolve = function (n) { return n && typeof n === 'object' && !Array.isArray(n) ? (this.fill ? this.fill[n.b] || '' : n.ans) : n; };
  Sim.prototype.lit = function (s) { if (!s) return 0; const neg = s[0] === '!', x = this.v[neg ? s.slice(1) : s] ? 1 : 0; return neg ? 1 - x : x; };
  Sim.prototype.ev = function (n) {
    n = this.resolve(n);
    if (Array.isArray(n)) { const k = n.slice(1).map((x) => this.ev(x)); return (n[0] === '&' ? k.every(Boolean) : k.some(Boolean)) ? 1 : 0; }
    return this.lit(n);
  };
  Sim.prototype.sense = function () {
    const v = this.v;
    this.B.vars.forEach((x) => { if (x.k === 'in' && x.ui) { const act = x.ui.kind === 'push' ? (this.ui.pressed[x.s] || 0) > this.t : !!this.ui.latched[x.s]; v[x.s] = (x.ui.nc ? !act : act) ? 1 : 0; } });
    Object.assign(v, this.M.sense(this.m, v));
  };
  Sim.prototype.step = function () {
    const v = this.v;
    this.sense();
    v.FS = this.first ? 1 : 0;
    this.B.rungs.forEach((r, i) => {
      const pw = this.ev(r.n); this.rp[i] = pw;
      r.o.forEach(([op, tg]) => {
        const s = this.resolve(tg); if (!s || !(s in v)) return;
        if (op === '=') v[s] = pw; else if (op === 'S') { if (pw) v[s] = 1; } else if (op === 'R') { if (pw) v[s] = 0; }
        else if (op === 'TON') { const tm = this.B.byS[s]; this.acc[s] = pw ? Math.min((this.acc[s] || 0) + this.dt, tm.pt + 1) : 0; v[s] = this.acc[s] >= tm.pt - 1e-9 ? 1 : 0; }
      });
    });
    this.first = false;
    this.M.step(this.m, v, this.dt);
    this.t += this.dt;
    if (this.t >= this.nextTrace) {                                        // the timing diagram: one point every 0.25 s, the last 60 s
      this.nextTrace = this.t + 0.25;
      this.hist.push([this.t, this.P.trace.map((k) => (typeof k === 'string' ? v[k] : this.m[k.m] / k.max))]);
      if (this.hist.length > 241) this.hist.shift();
    }
  };
  Sim.prototype.press = function (s, dur) { this.ui.pressed[s] = this.t + (dur || 0.6); };
  Sim.prototype.toggle = function (s, on) { this.ui.latched[s] = on === undefined ? !this.ui.latched[s] : !!on; };

  // ------------------------------------------------------------------ the automatic tests: each one replays a scenario on a fresh simulation
  function runTests(P, fill) {
    return P.tests.map((test) => {
      const s = new Sim(P, fill);
      const fail = (msg) => { const e = new Error('test'); e.msg = msg; throw e; };
      const H = {
        get v() { return s.v; }, get m() { return s.m; },
        press: (x) => s.press(x, 0.5), toggle: (x, on) => s.toggle(x, on), set: (k, val) => { s.m[k] = val; },
        run(sec, inv) { const n = Math.round(sec / s.dt); for (let i = 0; i < n; i++) { s.step(); if (s.m.hazard) fail(s.m.hazard); if (inv) { const r = inv(s.v, s.m); if (r) fail(r); } } },
        until(cond, max, msg) { const t0 = s.t; while (s.t - t0 < max) { s.step(); if (s.m.hazard) fail(s.m.hazard); if (cond(s.v, s.m)) return s.t - t0; } return fail(msg); },
        ok(c, msg) { if (!c) fail(msg); }
      };
      try { test.run(H); return { t: test.t, ok: true }; } catch (e) { const w = e.msg || T('Error: ' + e.message, 'Erreur : ' + e.message); return { t: test.t, ok: false, why: [w[0], w[1].replace(/(\d)\.(\d)/g, '$1,$2')] }; }
    });
  }

  const API = { PROJECTS, MODELS, build, Sim, runTests, unq, strip };
  G.RA_AUTO = API;
  if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
