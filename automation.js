// automation.js — the "Automation projects" page (automation.html): complete projects on real PLCs.
// For each project (automation-data.js): 1 the specification and the I/O table, 2 the wiring diagram (and the wiring bench),
// 3 the program: the Grafcet, the ladder generated from it, a symbol table, all live while the process runs, a timing diagram,
// the "your turn" mode (blanks in the ladder) and the automatic checks that replay real scenarios.
// Built in the right language by itself (class ra-own). Needs automation-data.js before it.
(function () {
  function start() {
    const RA = window.RA || {}, FR = RA.lang === 'fr', L = (en, fr) => (FR ? fr : en), tx = (x) => (Array.isArray(x) ? x[FR ? 1 : 0] : x);
    const AU = window.RA_AUTO, main = document.getElementById('auto');
    if (!AU || !main) return;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
    const num = (x, d) => { const s = (Math.round(x * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toFixed(d || 0); return FR ? s.replace('.', ',') : s; };
    const link = (f) => (FR ? f.replace('.html', '-fr.html') : f);
    const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };
    document.title = L('Automation projects', 'Projets d\'automatisme') + ' — Robotics Atlas';
    const ON = '#16a34a', OFF = '#8a96a3', BLUE = '#2f6bff';

    // ------------------------------------------------------------------ the page: the projects, then the selected one
    main.appendChild(h(`<div class="au-cards">${AU.PROJECTS.map((P) => `<button type="button" class="au-card" data-p="${P.id}"><span class="au-sector">${esc(tx(P.sector))}</span><strong>${esc(tx(P.n))}</strong><small>${esc(tx(P.short))}</small><span class="au-chip">${esc(P.brand)}</span></button>`).join('')}</div>`));
    const view = h('<section class="au-view" aria-live="polite"></section>');
    main.appendChild(view);
    main.appendChild(h(`<p class="cp-more">${L('See also: the <a href="components.html#auto">PLC brands and industrial networks</a>, the <a href="components.html#bench">wiring bench</a> and the <a href="learn-comms.html">communication course</a> (RS-485, Modbus).', 'Voir aussi : les <a href="components-fr.html#auto">marques d\'automates et réseaux industriels</a>, le <a href="components-fr.html#bench">banc de câblage</a> et le <a href="learn-comms-fr.html">cours de communication</a> (RS-485, Modbus).')}</p>`));

    let P = null, B = null, sim = null, running = false, speed = 1, mode = 'sol', fill = {}, tab = 'spec', sub = 'grafcet', raf = 0, last = 0, lastDraw = 0, results = null;
    const els = {};

    function open(id, keepTab) {
      P = AU.PROJECTS.find((x) => x.id === id) || AU.PROJECTS[0]; B = AU.build(P);
      fill = store.get('ra-auto-fill-' + P.id) || {};
      mode = 'sol'; results = null; running = false; if (!keepTab) tab = 'spec';
      main.querySelectorAll('.au-card').forEach((b) => b.setAttribute('aria-pressed', b.dataset.p === P.id ? 'true' : 'false'));
      view.innerHTML = `<header class="au-head"><h2>${esc(tx(P.n))}</h2>
          <p class="au-meta"><span>🏭 ${esc(tx(P.sector))}</span><span>🧠 ${esc(P.brand)}</span><span>💻 ${esc(P.soft)}</span><span>${'★'.repeat(P.lv)}${'☆'.repeat(3 - P.lv)}</span></p></header>
        <div class="au-tabs" role="tablist">${[['spec', L('1. Specification', '1. Cahier des charges')], ['wiring', L('2. Wiring', '2. Câblage')], ['prog', L('3. Grafcet, ladder and simulation', '3. Grafcet, ladder et simulation')]].map(([k, t]) => `<button type="button" role="tab" data-tab="${k}">${t}</button>`).join('')}</div>
        <div class="au-pane" data-pane="spec"></div><div class="au-pane" data-pane="wiring"></div><div class="au-pane" data-pane="prog"></div>`;
      paneSpec(); paneWiring(); paneProg();
      showTab(tab);
    }
    function showTab(k) {
      tab = k;
      view.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === k ? 'true' : 'false'));
      view.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== k; });
      if (k === 'prog') draw(true);
    }
    view.addEventListener('click', (e) => { const t = e.target.closest('[data-tab]'); if (t) showTab(t.dataset.tab); const g = e.target.closest('[data-goto]'); if (g) { showTab(g.dataset.goto); view.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
    main.querySelector('.au-cards').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; history.replaceState(null, '', '#' + b.dataset.p); open(b.dataset.p); view.scrollIntoView({ behavior: 'smooth', block: 'start' }); });

    // ------------------------------------------------------------------ 1. the specification and the I/O table
    const kindName = (x) => ({ in: L('Input', 'Entrée'), out: L('Output', 'Sortie'), step: L('Step', 'Étape'), timer: L('Timer', 'Tempo'), sys: L('System', 'Système') }[x.k]);
    function ioTable(list, live) {
      return `<div class="cp-tw"><table class="cp-tab au-io"><thead><tr><th>${L('Symbol', 'Mnémonique')}</th><th>${L('Address', 'Adresse')}</th><th>${L('Type', 'Type')}</th><th>${L('Description', 'Description')}</th>${live ? `<th>${L('Value', 'Valeur')}</th>` : ''}</tr></thead>
        <tbody>${list.map((x) => `<tr><td><strong>${esc(x.s === 'FS' ? x.name : x.s)}</strong></td><td><code>${esc(x.a)}</code></td><td>${kindName(x)}</td><td>${esc(tx(x.d))}</td>${live ? `<td class="au-val" data-v="${x.s}"></td>` : ''}</tr>`).join('')}</tbody></table></div>`;
    }
    function paneSpec() {
      const p = view.querySelector('[data-pane="spec"]');
      p.innerHTML = `<p class="au-story">${esc(tx(P.story))}</p>
        <h3>${L('Specification', 'Cahier des charges')}</h3><ol class="au-spec">${P.spec.map((s) => `<li>${esc(tx(s))}</li>`).join('')}</ol>
        <h3>${L('Inputs and outputs of the', 'Entrées et sorties de l\'automate')} ${esc(P.brand)}</h3>${ioTable(B.vars.filter((x) => x.k === 'in' || x.k === 'out'))}
        <div class="au-method"><h3>${L('The method: from the Grafcet to the ladder', 'La méthode : du Grafcet au ladder')}</h3>
          <ol><li>${L('Each Grafcet step is a memory bit X0, X1… The first scan sets the initial step and clears the others.', 'Chaque étape du Grafcet est un bit mémoire X0, X1… Le premier cycle met à 1 l\'étape initiale et à 0 les autres.')}</li>
          <li>${L('One rung per transition: the upstream step AND the receptivity → SET the downstream step, RESET the upstream step.', 'Un réseau par transition : l\'étape amont ET la réceptivité → SET de l\'étape aval, RESET de l\'étape amont.')}</li>
          <li>${L('Stop and faults: a forcing rung, written after the transitions so that it always wins, sends the Grafcet back to its initial step.', 'Arrêt et défauts : un réseau de forçage, écrit après les transitions pour qu\'il gagne toujours, ramène le Grafcet à son étape initiale.')}</li>
          <li>${L('Timers: a TON timer counts while its step is active; its bit is used in the next receptivity ("3 s/X2").', 'Temporisations : une tempo TON compte tant que son étape est active ; son bit sert dans la réceptivité suivante (« 3 s/X2 »).')}</li>
          <li>${L('Actions last: each output = the OR of the steps where it is active, with the interlocks (KM2 and KM3 never together).', 'Les actions à la fin : chaque sortie = le OU des étapes où elle est active, avec les verrouillages (KM2 et KM3 jamais ensemble).')}</li></ol></div>
        <p><button type="button" class="btn" data-goto="wiring">${L('Next: the wiring', 'Suite : le câblage')} →</button></p>`;
    }

    // ------------------------------------------------------------------ 2. the wiring diagram, drawn from the I/O table
    function paneWiring() {
      const p = view.querySelector('[data-pane="wiring"]');
      p.innerHTML = `<p>${L('The control circuit, as an electrician draws it: the +24 V rail at the top, each sensor or button through its contact to an input; each output through its coil or light to the 0 V rail at the bottom. The power side (400 V) is wired by a qualified electrician.', 'Le circuit de commande, comme le dessine un électricien : le rail +24 V en haut, chaque capteur ou bouton passe par son contact vers une entrée ; chaque sortie passe par sa bobine ou son voyant vers le rail 0 V en bas. La partie puissance (400 V) est câblée par un électricien qualifié.')}</p>
        <div class="au-svgwrap">${wiringSVG()}</div>
        <p class="au-note">${esc(commonNote())}</p>
        <p><a class="btn" href="${link('components.html')}#bench=${P.bench}">🔌 ${L('Wire it yourself on the wiring bench', 'Le câbler vous-même sur le banc de câblage')}</a> <button type="button" class="btn ghost" data-goto="prog">${L('Next: the program', 'Suite : le programme')} →</button></p>`;
    }
    function commonNote() {
      return { s71200: L('S7-1200: L+/M feed the CPU, 1M (input common) goes to 0 V, 3L+/3M feed the outputs.', 'S7-1200 : L+/M alimentent la CPU, 1M (commun des entrées) va au 0 V, 3L+/3M alimentent les sorties.'), m221: L('M221: 24V/0V feed the controller, COM0 (input common) goes to 0 V, V0+/V0− feed the outputs.', 'M221 : 24V/0V alimentent le contrôleur, COM0 (commun des entrées) va au 0 V, V0+/V0− alimentent les sorties.'), cp2e: L('CP2E: +24V/0V feed the PLC, COM (input common) goes to 0 V, the output block has its own 24 V supply.', 'CP2E : +24V/0V alimentent l\'automate, COM (commun des entrées) va au 0 V, le bloc de sorties a sa propre alimentation 24 V.') }[P.plc] || '';
    }
    function wiringSVG() {
      const ins = P.io.filter((x) => x.k === 'in'), outs = P.io.filter((x) => x.k === 'out'), n = Math.max(ins.length, outs.length), CW = 96;
      const W = 80 + n * CW + 40, x = (i) => 80 + i * CW + CW / 2;
      let s = `<svg class="au-wire" viewBox="0 0 ${W} 420" role="img" aria-label="${esc(L('Wiring diagram', 'Schéma de câblage'))}">`;
      s += `<line x1="30" y1="30" x2="${W - 20}" y2="30" stroke="#d7262b" stroke-width="3"/><text x="30" y="20" class="au-t b" style="fill:#d7262b">+24 V</text>`;
      s += `<line x1="30" y1="390" x2="${W - 20}" y2="390" stroke="#2563eb" stroke-width="3"/><text x="30" y="410" class="au-t b" style="fill:#2563eb">0 V</text>`;
      s += `<rect x="50" y="180" width="${W - 90}" height="70" rx="8" class="au-plc"/><text x="${(W - 40) / 2 + 20}" y="220" text-anchor="middle" class="au-t b">${esc(P.brand)}</text>`;
      ins.forEach((io, i) => {
        const cx = x(i);
        s += `<circle cx="${cx}" cy="30" r="3.5" fill="#d7262b"/><line x1="${cx}" y1="30" x2="${cx}" y2="85" class="au-w"/><line x1="${cx}" y1="125" x2="${cx}" y2="180" class="au-w"/>`;
        s += io.dev === 'nc' ? `<line x1="${cx}" y1="85" x2="${cx}" y2="92" class="au-w"/><line x1="${cx - 12}" y1="92" x2="${cx + 2}" y2="118" class="au-w"/><line x1="${cx}" y1="118" x2="${cx}" y2="125" class="au-w"/><line x1="${cx - 12}" y1="92" x2="${cx}" y2="92" class="au-w"/>`
          : `<line x1="${cx}" y1="85" x2="${cx}" y2="92" class="au-w"/><line x1="${cx - 12}" y1="96" x2="${cx}" y2="118" class="au-w"/><line x1="${cx}" y1="118" x2="${cx}" y2="125" class="au-w"/>`;
        s += `<text x="${cx + 8}" y="102" class="au-t b">${esc(io.s)}</text><text x="${cx + 8}" y="116" class="au-t s">${io.dev === 'nc' ? L('NC', 'NF') : L('NO', 'NO')}</text>`;
        s += `<circle cx="${cx}" cy="180" r="5" class="au-term"/><text x="${cx}" y="198" text-anchor="middle" class="au-t m">${esc(io.a)}</text>`;
      });
      outs.forEach((io, i) => {
        const cx = x(i);
        s += `<circle cx="${cx}" cy="250" r="5" class="au-term"/><text x="${cx}" y="242" text-anchor="middle" class="au-t m">${esc(io.a)}</text><line x1="${cx}" y1="255" x2="${cx}" y2="300" class="au-w"/><line x1="${cx}" y1="336" x2="${cx}" y2="390" class="au-w"/><circle cx="${cx}" cy="390" r="3.5" fill="#2563eb"/>`;
        s += io.dev === 'lamp' ? `<circle cx="${cx}" cy="318" r="17" class="au-dev"/><line x1="${cx - 12}" y1="306" x2="${cx + 12}" y2="330" class="au-w"/><line x1="${cx + 12}" y1="306" x2="${cx - 12}" y2="330" class="au-w"/>`
          : `<rect x="${cx - 16}" y="300" width="32" height="36" class="au-dev"/><line x1="${cx - 16}" y1="300" x2="${cx + 16}" y2="336" class="au-w" stroke-width="1"/>`;
        s += `<text x="${cx + 22}" y="316" class="au-t b">${esc(io.s)}</text><text x="${cx + 22}" y="330" class="au-t s">${io.dev === 'lamp' ? L('light', 'voyant') : L('coil', 'bobine')}</text>`;
      });
      return s + '</svg>';
    }

    // ------------------------------------------------------------------ 3. the program: toolbar, process, operator panel, Grafcet / ladder / timing / symbols, checks
    function paneProg() {
      const p = view.querySelector('[data-pane="prog"]');
      p.innerHTML = `<div class="au-bar">
          <button type="button" class="btn au-run" data-a="run">▶ ${L('Run', 'Lancer')}</button><button type="button" class="btn ghost" data-a="reset">↺ ${L('Reset', 'Réinitialiser')}</button>
          <span class="au-seg" role="group" aria-label="${L('Speed', 'Vitesse')}">${[1, 4, 10].map((k) => `<button type="button" data-speed="${k}">×${k}</button>`).join('')}</span>
          <span class="au-seg" role="group" aria-label="${L('Mode', 'Mode')}"><button type="button" data-mode="sol">${L('Solution', 'Solution')}</button><button type="button" data-mode="ex">✍ ${L('Your turn', 'À vous')}</button></span>
          <button type="button" class="btn au-check" data-a="check">✓ ${L('Check the program', 'Vérifier le programme')}</button>
          <span class="au-clock"></span></div>
        <p class="au-alert" hidden></p>
        <div class="au-fill" hidden></div>
        <div class="au-grid"><div class="au-left"><div class="au-proc"></div><div class="au-panel"></div><p class="au-io"></p></div>
          <div class="au-right"><div class="au-subtabs" role="tablist">${[['grafcet', 'Grafcet'], ['ladder', 'Ladder'], ['trace', L('Timing diagram', 'Chronogramme')], ['vars', L('Symbol table', 'Table des mnémoniques')]].map(([k, t]) => `<button type="button" data-sub="${k}">${t}</button>`).join('')}</div><div class="au-sub"></div></div></div>
        <div class="au-tests"></div>`;
      ['proc', 'panel', 'io', 'sub', 'alert', 'fill', 'tests', 'clock'].forEach((k) => { els[k] = p.querySelector('.au-' + k); });
      els.run = p.querySelector('[data-a="run"]');
      p.addEventListener('click', onProgClick);
      p.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-push]'); if (b && sim) { sim.press(b.dataset.push, 0.6); if (!running) toggleRun(true); draw(true); } });
      p.addEventListener('input', (e) => { const r = e.target.closest('[data-param]'); if (r && sim) { sim.m[r.dataset.param] = Number(r.value); draw(true); } });
      p.addEventListener('change', (e) => { const f = e.target.closest('[data-blank]'); if (f) { fill[f.dataset.blank] = f.value; store.set('ra-auto-fill-' + P.id, fill); results = null; renderTests(); draw(true); } });
      reset();
    }
    function onProgClick(e) {
      const a = e.target.closest('[data-a]'), sp = e.target.closest('[data-speed]'), md = e.target.closest('[data-mode]'), sb = e.target.closest('[data-sub]'), tg = e.target.closest('[data-tog]'), bl = e.target.closest('[data-param-bool]'), gb = e.target.closest('[data-goblank]');
      if (a && a.dataset.a === 'run') toggleRun(!running);
      if (a && a.dataset.a === 'reset') reset();
      if (a && a.dataset.a === 'check') { results = AU.runTests(P, mode === 'ex' ? fill : null); renderTests(); els.tests.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
      if (sp) { speed = Number(sp.dataset.speed); draw(true); }
      if (md) { mode = md.dataset.mode; results = null; reset(); if (mode === 'ex') sub = 'ladder'; }
      if (sb) { sub = sb.dataset.sub; draw(true); }
      if (tg && sim) { sim.toggle(tg.dataset.tog); if (!running) toggleRun(true); draw(true); }
      if (bl && sim) { sim.m[bl.dataset.paramBool] = sim.m[bl.dataset.paramBool] ? 0 : 1; if (!running) toggleRun(true); draw(true); }
      if (gb) { const s = els.fill.querySelector(`[data-blank="${gb.dataset.goblank}"]`); if (s) { s.focus(); s.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }
    }
    function reset() {
      sim = new AU.Sim(P, mode === 'ex' ? fill : null); running = false; els.alert.hidden = true;
      renderPanel(); renderFill(); renderTests(); draw(true);
    }
    function toggleRun(on) {
      if (on && sim.m.hazard) return;
      running = on; last = performance.now();
      if (running && !raf) raf = requestAnimationFrame(loop);
      draw(true);
    }
    function loop(now) {
      raf = 0; if (!running || tab !== 'prog' || !document.body.contains(view)) { running = running && tab === 'prog'; draw(true); return; }
      const real = Math.min(0.1, (now - last) / 1000); last = now;
      const n = Math.max(1, Math.round(real * speed / sim.dt));
      for (let i = 0; i < n; i++) { sim.step(); if (sim.m.hazard) { running = false; els.alert.hidden = false; els.alert.textContent = '⚠ ' + tx(sim.m.hazard) + ' ' + L('Reset to try again.', 'Réinitialisez pour réessayer.'); break; } }
      if (now - lastDraw > 90 || !running) draw();
      if (running) raf = requestAnimationFrame(loop); else draw(true);
    }
    function draw(force) {
      if (!sim || !els.proc) return;
      lastDraw = performance.now();
      els.run.textContent = running ? '⏸ ' + L('Pause', 'Pause') : '▶ ' + L('Run', 'Lancer'); els.run.classList.toggle('on', running);
      view.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.speed) === speed ? 'true' : 'false'));
      view.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false'));
      view.querySelectorAll('[data-sub]').forEach((b) => b.setAttribute('aria-selected', b.dataset.sub === sub ? 'true' : 'false'));
      els.clock.textContent = 't = ' + num(sim.t, 1) + ' s';
      els.proc.innerHTML = PROC[P.model](sim);
      updatePanel();
      els.io.innerHTML = B.vars.filter((x) => x.k === 'in' || x.k === 'out' || x.k === 'step').map((x) => `<span class="${x.k} ${sim.v[x.s] ? 'on' : ''}" title="${esc(x.a + ' — ' + tx(x.d))}">${esc(x.s)}</span>`).join('');
      if (sub === 'grafcet') els.sub.innerHTML = grafcetSVG();
      else if (sub === 'ladder') els.sub.innerHTML = ladderHTML();
      else if (sub === 'trace') els.sub.innerHTML = traceSVG();
      else { if (force || !els.sub.querySelector('.au-io')) els.sub.innerHTML = ioTable(B.vars, true); els.sub.querySelectorAll('[data-v]').forEach((c) => { const k = c.dataset.v, x = B.byS[k]; c.textContent = x.k === 'timer' ? `${sim.v[k]} (${num(sim.acc[k] || 0, 1)} s)` : sim.v[k]; c.classList.toggle('on', !!sim.v[k]); }); }
    }

    // ------------------------------------------------------------------ the operator panel: the buttons and switches of the cabinet, and the process settings
    function renderPanel() {
      els.panel.innerHTML = `<p class="au-ph">${L('Operator panel', 'Pupitre opérateur')}</p><div class="au-btns">${P.io.filter((x) => x.ui).map((x) => x.ui.kind === 'push'
        ? `<button type="button" class="au-pb ${x.ui.nc ? 'red' : 'green'}" data-push="${x.s}"><i></i>${esc(tx(x.ui.t))}</button>`
        : `<button type="button" class="au-tg" data-tog="${x.s}" aria-pressed="false">${esc(tx(x.ui.t))}</button>`).join('')}</div>
        <p class="au-ph">${L('The process', 'Le procédé')}</p>${P.params.map((q) => q.kind === 'bool'
        ? `<button type="button" class="au-tg big" data-param-bool="${q.k}"></button>`
        : `<label class="au-range"><span>${esc(tx(q.t))} <b data-pv="${q.k}"></b></span><input type="range" min="${q.min}" max="${q.max}" step="${q.st}" data-param="${q.k}" value="${sim.m[q.k]}"></label>`).join('')}`;
    }
    function updatePanel() {
      els.panel.querySelectorAll('[data-tog]').forEach((b) => b.setAttribute('aria-pressed', sim.ui.latched[b.dataset.tog] ? 'true' : 'false'));
      els.panel.querySelectorAll('[data-push]').forEach((b) => b.classList.toggle('held', (sim.ui.pressed[b.dataset.push] || 0) > sim.t));
      P.params.forEach((q) => {
        if (q.kind === 'bool') { const b = els.panel.querySelector(`[data-param-bool="${q.k}"]`); b.textContent = (sim.m[q.k] ? '⚡ ' : '✖ ') + tx(sim.m[q.k] ? q.on : q.off); b.setAttribute('aria-pressed', sim.m[q.k] ? 'false' : 'true'); }
        else { const o = els.panel.querySelector(`[data-pv="${q.k}"]`); if (o) o.textContent = Math.round(sim.m[q.k] * 100) + ' %'; }
      });
    }

    // ------------------------------------------------------------------ the "your turn" mode: the blanks of the ladder
    const blankLabel = (b) => '?' + b.b.slice(1);
    function choices(b) {
      const r = B.rungs[b.rung], isCoil = r.o.some(([, s]) => s === b);
      if (isCoil) return B.vars.filter((x) => x.k === 'out').map((x) => [x.s, `${x.s} ( )`]);
      const out = [];
      B.vars.filter((x) => ['in', 'step', 'timer', 'out'].includes(x.k)).forEach((x) => { out.push([x.s, `${x.s}  —| |—  (${L('NO', 'NO')})`]); out.push(['!' + x.s, `${x.s}  —|/|—  (${L('NC', 'NF')})`]); });
      return out;
    }
    function renderFill() {
      els.fill.hidden = mode !== 'ex';
      if (mode !== 'ex') return;
      els.fill.innerHTML = `<p><strong>${L('Your turn:', 'À vous :')}</strong> ${L('the ladder has holes. Read the Grafcet (it is the specification) and choose, for each blank, the right contact (NO or NC) or the right coil. Then run the simulation and press "Check the program".', 'le ladder a des trous. Lisez le Grafcet (c\'est le cahier des charges) et choisissez pour chaque trou le bon contact (NO ou NF) ou la bonne bobine. Puis lancez la simulation et appuyez sur « Vérifier le programme ».')}</p>
        <div class="au-blanks">${B.blanks.map((b) => `<label><span>${blankLabel(b)} · ${L('rung', 'réseau')} ${b.rung + 1}</span><select data-blank="${b.b}"><option value="">—</option>${choices(b).map(([v, t]) => `<option value="${esc(v)}"${fill[b.b] === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`).join('')}</div>`;
    }
    function renderTests() {
      if (!results) { els.tests.innerHTML = `<p class="au-ph">${L('Automatic checks', 'Vérifications automatiques')}</p><p class="au-muted">${L('Each check replays a real scenario on a fresh PLC (start, faults, grid failure…) and looks at what the outputs and the process do.', 'Chaque vérification rejoue un vrai scénario sur un automate neuf (marche, défauts, coupure réseau…) et regarde ce que font les sorties et le procédé.')}</p><ul class="au-res">${P.tests.map((t) => `<li>${esc(tx(t.t))}</li>`).join('')}</ul>`; return; }
      const ok = results.filter((r) => r.ok).length;
      if (mode === 'ex' && ok === results.length) { const done = store.get('ra-auto-done') || {}; done[P.id] = 1; store.set('ra-auto-done', done); }
      els.tests.innerHTML = `<p class="au-ph">${L('Automatic checks', 'Vérifications automatiques')} <b>${ok}/${results.length}</b> ${mode === 'ex' ? L('(your program)', '(votre programme)') : L('(solution)', '(solution)')}</p>
        ${ok === results.length ? `<p class="cp-win">${mode === 'ex' ? L('Well done: your program meets the whole specification.', 'Bravo : votre programme respecte tout le cahier des charges.') : L('The solution meets the whole specification.', 'La solution respecte tout le cahier des charges.')}</p>` : ''}
        <ul class="au-res">${results.map((r) => `<li class="${r.ok ? 'ok' : 'ko'}">${r.ok ? '✓' : '✗'} ${esc(tx(r.t))}${r.ok ? '' : `<br><small>${esc(tx(r.why))}</small>`}</li>`).join('')}</ul>`;
    }

    // ------------------------------------------------------------------ expressions as text (Grafcet receptivities): NC = overlined
    function rtext(n, top) {
      n = AU.unq(n);
      if (Array.isArray(n)) { const t = n.slice(1).map((x) => rtext(x, false)).join(n[0] === '&' ? ' · ' : ' + '); return n[0] === '|' && !top ? '(' + t + ')' : t; }
      const neg = n[0] === '!', s = neg ? n.slice(1) : n, x = B.byS[s], lab = x && x.k === 'timer' ? x.g : s;
      return neg ? `<tspan text-decoration="overline">${esc(lab)}</tspan>` : esc(lab);
    }
    const rlen = (n) => rtext(n, true).replace(/<[^>]+>/g, '').length;

    // ------------------------------------------------------------------ the Grafcet, drawn from the project and lit by the simulation
    function grafcetSVG() {
      const X0 = 40, SW = 46, SP = 104, Y0 = 34, cx = X0 + SW / 2, ys = (i) => Y0 + i * SP;
      const actW = (i) => B.stepActs[i].reduce((w, a) => w + 14 + a.length * 8.5, 0);
      const main = P.trans.filter((t) => t.t === t.f + 1), lanes = P.trans.filter((t) => t.t !== t.f + 1);
      const maxAct = Math.max(...P.steps.map((n, i) => Math.max(X0 + SW + 24 + actW(i), cx + 14 + tx(n).length * 6.6))), maxRec = Math.max(0, ...main.map((t) => cx + 18 + rlen(t.r) * 8));
      const LX = Math.max(maxAct, maxRec, 260) + 36, LS = 130, W = LX + lanes.length * LS + 40, H = ys(P.steps.length) + (P.force ? 30 : 0);
      let s = `<svg class="au-graf" viewBox="0 0 ${W} ${H}" style="width:${Math.round(W)}px;max-width:none" role="img" aria-label="Grafcet">`;
      const firable = (t) => sim.v['X' + t.f] && sim.ev(AU.unq(t.r));
      // main column: links and transitions between consecutive steps
      P.steps.forEach((_, i) => { if (i < P.steps.length - 1) s += `<line x1="${cx}" y1="${ys(i) + SW}" x2="${cx}" y2="${ys(i + 1)}" class="au-gl"/>`; });
      main.forEach((t) => { const y = ys(t.f) + SW + (SP - SW) / 2, f = firable(t); s += `<line x1="${cx - 12}" y1="${y}" x2="${cx + 12}" y2="${y}" class="au-gt ${f ? 'f' : ''}"/><text x="${cx + 20}" y="${y + 5}" class="au-gr">${rtext(t.r, true)}</text>`; });
      // other transitions: each on its own lane to the right
      lanes.forEach((t, k) => {
        const lx = LX + k * LS, yb = ys(t.f) + SW + 12, yt = ys(t.t) - 8, up = yt < yb, yr = up ? yb - 30 : yb + 30, f = firable(t);
        s += `<path d="M${cx} ${yb} H${lx} V${yt} H${cx}" class="au-gl" fill="none"/><line x1="${lx - 12}" y1="${yr}" x2="${lx + 12}" y2="${yr}" class="au-gt ${f ? 'f' : ''}"/><text x="${lx + 18}" y="${yr + 5}" class="au-gr">${rtext(t.r, true)}</text>`;
        const ay = (yr + yt) / 2;
        s += `<path d="M${lx - 5} ${ay + (up ? 6 : -6)} L${lx} ${ay} L${lx + 5} ${ay + (up ? 6 : -6)}" class="au-gl" fill="none"/>`;
      });
      // the steps, their actions, their tokens
      P.steps.forEach((name, i) => {
        const y = ys(i), on = sim.v['X' + i];
        s += `<rect x="${X0}" y="${y}" width="${SW}" height="${SW}" class="au-gs ${on ? 'on' : ''}"/>${i === 0 ? `<rect x="${X0 + 4}" y="${y + 4}" width="${SW - 8}" height="${SW - 8}" class="au-gs2 ${on ? 'on' : ''}"/>` : ''}`;
        s += `<text x="${cx}" y="${y + SW / 2 + 6}" text-anchor="middle" class="au-gn">${i}</text>${on ? `<circle cx="${cx}" cy="${y + SW - 9}" r="4" fill="#fff"/>` : ''}`;
        let ax = X0 + SW + 24;
        if (B.stepActs[i].length) s += `<line x1="${X0 + SW}" y1="${y + SW / 2}" x2="${ax}" y2="${y + SW / 2}" class="au-gl"/>`;
        B.stepActs[i].forEach((a) => { const w = 14 + a.length * 8.5, act = sim.v[a]; s += `<rect x="${ax}" y="${y + 9}" width="${w}" height="28" class="au-ga ${act ? 'on' : ''}"/><text x="${ax + w / 2}" y="${y + 28}" text-anchor="middle" class="au-gat">${esc(a)}</text>`; ax += w; });
        s += `<text x="${cx + 14}" y="${y - 13}" class="au-gc">${esc(tx(name))}</text>`;
      });
      if (P.force) s += `<text x="${X0}" y="${H - 8}" class="au-gc">⚠ ${rtext(P.force.n, true)} : ${esc(L('forcing F/G1:{0}, back to the initial step (stop, fault)', 'forçage F/G1:{0}, retour à l\'étape initiale (arrêt, défaut)'))}</text>`;
      return `<div class="au-svgwrap">${s}</svg></div><p class="au-muted">${L('Active steps are filled; a transition turns orange when its step is active and its receptivity is true: it is crossed at this scan. Overlined = NOT (NC contact).', 'Les étapes actives sont pleines ; une transition devient orange quand son étape est active et sa réceptivité vraie : elle est franchie à ce cycle. Surligné = NON (contact NF).')}</p>`;
    }

    // ------------------------------------------------------------------ the ladder, with the power flow of the current scan
    const CW = 104, RH = 72;
    const size = (n) => (Array.isArray(n) ? (n[0] === '&' ? n.slice(1).map(size).reduce((a, b) => ({ w: a.w + b.w, h: Math.max(a.h, b.h) }), { w: 0, h: 1 }) : n.slice(1).map(size).reduce((a, b) => ({ w: Math.max(a.w, b.w), h: a.h + b.h }), { w: 1, h: 0 })) : { w: 1, h: 1 });
    const isBlank = (n) => n && typeof n === 'object' && !Array.isArray(n);
    function lit(n) {                                                      // what the contact shows: its symbol, NC or not, or a hole
      if (isBlank(n)) { const v = mode === 'ex' ? fill[n.b] || '' : n.ans; return { s: v.replace('!', ''), nc: v[0] === '!', blank: mode === 'ex' ? n : null, empty: !v }; }
      return { s: n.replace('!', ''), nc: n[0] === '!' };
    }
    function contact(n, x, y, pin) {
      const c = lit(n), closed = c.empty ? 0 : sim.ev(n), out = pin && closed, k = (b) => (b ? ON : OFF), xa = x + CW / 2, v = B.byS[c.s];
      let s = `<line x1="${x}" y1="${y}" x2="${xa - 9}" y2="${y}" stroke="${k(pin)}" class="au-lw"/><line x1="${xa + 9}" y1="${y}" x2="${x + CW}" y2="${y}" stroke="${k(out)}" class="au-lw"/>`;
      if (c.empty) return s + `<rect x="${xa - 22}" y="${y - 16}" width="44" height="32" rx="5" class="au-hole" data-goblank="${c.blank.b}"/><text x="${xa}" y="${y + 5}" text-anchor="middle" class="au-lh">${blankLabel(c.blank)}</text>`;
      s += `<line x1="${xa - 9}" y1="${y - 13}" x2="${xa - 9}" y2="${y + 13}" stroke="${k(pin && closed)}" class="au-lc"/><line x1="${xa + 9}" y1="${y - 13}" x2="${xa + 9}" y2="${y + 13}" stroke="${k(pin && closed)}" class="au-lc"/>`;
      if (c.nc) s += `<line x1="${xa - 9}" y1="${y + 12}" x2="${xa + 9}" y2="${y - 12}" stroke="${k(pin && closed)}" class="au-lw"/>`;
      if (closed) s += `<rect x="${xa - 7}" y="${y - 11}" width="14" height="22" fill="${pin ? ON : '#9aa5b1'}" opacity="0.25"/>`;
      s += `<text x="${xa}" y="${y - 20}" text-anchor="middle" class="au-ls ${c.blank ? 'bl' : ''}">${esc(v && v.k === 'sys' ? v.name : c.s)}${c.blank ? ' ' + blankLabel(c.blank) : ''}</text><text x="${xa}" y="${y + 28}" text-anchor="middle" class="au-la">${esc(v ? (v.k === 'timer' ? v.s + '.Q' : v.a) : '')}</text>`;
      return s;
    }
    function net(n, col, row, W, pin, top) {                              // returns { s, out }
      const x = 24 + col * CW, y = top + row * RH;
      if (!Array.isArray(n)) { const z = size(n); let s = contact(n, x, y, pin); const o = pin && !lit(n).empty && sim.ev(n); if (W > z.w) s += `<line x1="${x + CW}" y1="${y}" x2="${x + W * CW}" y2="${y}" stroke="${o ? ON : OFF}" class="au-lw"/>`; return { s, out: o ? 1 : 0 }; }
      if (n[0] === '&') {
        let s = '', p = pin, c = col; const kids = n.slice(1);
        kids.forEach((k, i) => { const z = size(k), w = i === kids.length - 1 ? W - (c - col) : z.w; const r = net(k, c, row, w, p, top); s += r.s; p = r.out; c += w; });
        return { s, out: p };
      }
      let s = '', out = 0, r0 = row; const rows = [];
      n.slice(1).forEach((k) => { const r = net(k, col, r0, W, pin, top); s += r.s; out = out || r.out; rows.push([r0, r.out]); r0 += size(k).h; });
      const yl = top + rows[rows.length - 1][0] * RH;
      s += `<line x1="${x}" y1="${y}" x2="${x}" y2="${yl}" stroke="${pin ? ON : OFF}" class="au-lw"/><line x1="${x + W * CW}" y1="${y}" x2="${x + W * CW}" y2="${yl}" stroke="${out ? ON : OFF}" class="au-lw"/>`;
      return { s, out };
    }
    function coil(op, tg, x, y, pw) {
      const c = isBlank(tg) ? (mode === 'ex' ? { s: fill[tg.b] || '', blank: tg } : { s: tg.ans }) : { s: tg }, k = pw ? ON : OFF, v = B.byS[c.s];
      if (c.blank && !c.s) return `<rect x="${x - 4}" y="${y - 16}" width="52" height="32" rx="5" class="au-hole" data-goblank="${tg.b}"/><text x="${x + 22}" y="${y + 5}" text-anchor="middle" class="au-lh">${blankLabel(tg)}</text>`;
      if (op === 'TON') return `<rect x="${x - 4}" y="${y - 22}" width="100" height="44" rx="4" class="au-ton ${sim.v[c.s] ? 'on' : ''}"/><text x="${x + 46}" y="${y - 6}" text-anchor="middle" class="au-ls">TON ${esc(c.s)}</text><text x="${x + 46}" y="${y + 9}" text-anchor="middle" class="au-la">PT ${num(v.pt, v.pt < 1 ? 1 : 0)} s · ${num(sim.acc[c.s] || 0, 1)}</text><text x="${x + 46}" y="${y + 36}" text-anchor="middle" class="au-la">${esc(v.a)}</text>`;
      const act = op === '=' ? pw : sim.v[c.s];
      return `<path d="M${x + 6} ${y - 14} Q${x - 4} ${y} ${x + 6} ${y + 14} M${x + 38} ${y - 14} Q${x + 48} ${y} ${x + 38} ${y + 14}" stroke="${k}" class="au-lc" fill="none"/>${op !== '=' ? `<text x="${x + 22}" y="${y + 5}" text-anchor="middle" class="au-ls">${op}</text>` : ''}${act && op === '=' ? `<circle cx="${x + 22}" cy="${y}" r="7" fill="${ON}" opacity="0.5"/>` : ''}
        <text x="${x + 22}" y="${y - 20}" text-anchor="middle" class="au-ls ${c.blank ? 'bl' : ''} ${sim.v[c.s] ? 'hot' : ''}">${esc(c.s)}${c.blank ? ' ' + blankLabel(c.blank) : ''}</text><text x="${x + 22}" y="${y + 28}" text-anchor="middle" class="au-la">${esc(v ? v.a : '')}</text>`;
    }
    function ladderHTML() {
      const maxW = Math.max(...B.rungs.map((r) => size(r.n).w)), xc = 24 + maxW * CW + 34, W = xc + 120;
      return `<p class="au-muted">${L('Each scan the PLC reads the inputs, runs the rungs from top to bottom, then writes the outputs. Green = power flows.', 'À chaque cycle, l\'automate lit les entrées, exécute les réseaux de haut en bas, puis écrit les sorties. Vert = le courant passe.')}</p>` + B.rungs.map((r, i) => {
        const z = size(r.n), rows = Math.max(z.h, r.o.length), top = 34, H = top + (rows - 1) * RH + 40, pw = sim.ev(r.n);
        const res = net(r.n, 0, 0, maxW, 1, top);
        let s = `<line x1="8" y1="6" x2="8" y2="${H}" stroke="${ON}" stroke-width="4"/><line x1="8" y1="${top}" x2="24" y2="${top}" stroke="${ON}" class="au-lw"/>` + res.s;
        s += `<line x1="${24 + maxW * CW}" y1="${top}" x2="${xc}" y2="${top}" stroke="${pw ? ON : OFF}" class="au-lw"/>`;
        if (r.o.length > 1) s += `<line x1="${xc - 12}" y1="${top}" x2="${xc - 12}" y2="${top + (r.o.length - 1) * RH}" stroke="${pw ? ON : OFF}" class="au-lw"/>`;
        r.o.forEach(([op, tg], k) => { const y = top + k * RH; if (k) s += `<line x1="${xc - 12}" y1="${y}" x2="${xc}" y2="${y}" stroke="${pw ? ON : OFF}" class="au-lw"/>`; s += coil(op, tg, xc, y, pw); });
        s += `<line x1="${W - 8}" y1="6" x2="${W - 8}" y2="${H}" stroke="#5b6573" stroke-width="4"/>`;
        return `<div class="au-rung ${r.kind}"><p><b>${L('Rung', 'Réseau')} ${i + 1}</b> — ${esc(tx(r.c).replace('{X0}', 'X0'))}</p><div class="au-svgwrap"><svg viewBox="0 0 ${W} ${H}" style="width:${Math.round(W)}px;max-width:none">${s}</svg></div></div>`;
      }).join('');
    }

    // ------------------------------------------------------------------ the timing diagram of the last 60 s
    function traceSVG() {
      const keys = P.trace, RW = 30, LW = 150, W = 720, H = keys.length * RW + 30, hs = sim.hist, t1 = sim.t, t0 = Math.max(0, t1 - 60), xs = (t) => LW + (t - t0) / 60 * (W - LW - 10);
      let s = `<svg class="au-trace" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L('Timing diagram', 'Chronogramme'))}">`;
      for (let k = Math.ceil(t0 / 10) * 10; k <= t1; k += 10) s += `<line x1="${xs(k)}" y1="0" x2="${xs(k)}" y2="${H - 20}" class="au-gridl"/><text x="${xs(k)}" y="${H - 6}" text-anchor="middle" class="au-la">${k} s</text>`;
      keys.forEach((k, i) => {
        const y0 = i * RW + 6, analog = typeof k !== 'string', lab = analog ? tx(k.t) : k, col = analog ? BLUE : (B.byS[k].k === 'out' ? '#e0a100' : B.byS[k].k === 'step' ? '#8a5cf6' : ON);
        s += `<text x="8" y="${y0 + 17}" class="au-ls">${esc(lab)}</text><line x1="${LW}" y1="${y0 + RW - 6}" x2="${W - 10}" y2="${y0 + RW - 6}" class="au-gridl"/>`;
        const pts = hs.filter((p) => p[0] >= t0).map((p) => [xs(p[0]), y0 + RW - 6 - Math.max(0, Math.min(1, p[1][i])) * (RW - 10)]);
        if (!pts.length) return;
        const d = analog ? 'M' + pts.map((p) => p.join(' ')).join(' L') : 'M' + pts.map((p, j) => (j ? `H${p[0]} V${p[1]}` : `${p[0]} ${p[1]}`)).join(' ');
        s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2"/>`;
      });
      return `<div class="au-svgwrap">${s}</svg></div><p class="au-muted">${L('Inputs in green, steps in purple, outputs in yellow, process values in blue. Run the simulation and act on the panel to draw it.', 'Entrées en vert, étapes en violet, sorties en jaune, grandeurs du procédé en bleu. Lancez la simulation et agissez sur le pupitre pour le tracer.')}</p>`;
    }

    // ------------------------------------------------------------------ the processes, drawn live
    const lamp = (x, y, on, col, t) => `<circle cx="${x}" cy="${y}" r="9" fill="${on ? col : '#3a3f46'}" stroke="#1d1f23" stroke-width="2"/>${on ? `<circle cx="${x}" cy="${y}" r="15" fill="${col}" opacity="0.25"/>` : ''}<text x="${x + 16}" y="${y + 4}" class="au-pt">${t}</text>`;
    const flow = (d, on, col) => `<path d="${d}" fill="none" stroke="${col || '#5ab0ff'}" stroke-width="7" stroke-linecap="round" opacity="0.35"/>${on ? `<path d="${d}" fill="none" stroke="${col || '#5ab0ff'}" stroke-width="3" stroke-dasharray="8 10" stroke-dashoffset="${-(sim.t * 30) % 36}"/>` : ''}`;
    const PROC = {
      tank(s) {
        const m = s.m, v = s.v, yl = (l) => 250 - l * 2;
        let o = `<svg viewBox="0 0 380 300" class="au-psvg" role="img" aria-label="${esc(L('The water tower', 'Le château d\'eau'))}"><rect x="0" y="270" width="380" height="30" fill="#8b6b4a" opacity="0.35"/>`;
        o += `<rect x="20" y="200" width="44" height="95" fill="#2f6bff" opacity="0.18" stroke="#6b7785"/><text x="42" y="192" text-anchor="middle" class="au-pt">${L('Borehole', 'Forage')}</text>`;
        o += flow('M42 250 H90 V30 H210 V52', v.KM1);
        o += `<circle cx="90" cy="250" r="20" fill="${v.KM1 ? ON : '#6b7785'}" stroke="#1d1f23" stroke-width="2"/><path d="M80 240 L104 250 L80 260 Z" fill="#fff" transform="rotate(${v.KM1 ? (s.t * 400) % 360 : 0} 90 250)"/><text x="118" y="262" class="au-pt b">P1 · KM1</text>`;
        o += `<rect x="180" y="50" width="120" height="200" fill="none" stroke="#4b5563" stroke-width="3"/><rect x="181.5" y="${yl(m.level)}" width="117" height="${m.level * 2}" fill="#2f6bff" opacity="0.55"/>`;
        o += `<text x="240" y="${Math.min(240, yl(m.level) - 6)}" text-anchor="middle" class="au-pt b">${num(m.level, 0)} %</text>`;
        [['NB', 20], ['NH', 80], ['NTH', 92]].forEach(([k, l]) => { const y = yl(l); o += `<line x1="176" y1="${y}" x2="198" y2="${y}" stroke="#4b5563" stroke-dasharray="3 2"/><ellipse cx="203" cy="${y}" rx="7" ry="5" fill="#f4f4f5" stroke="#4b5563"/><circle cx="150" cy="${y}" r="5" fill="${v[k] ? ON : '#3a3f46'}"/><text x="140" y="${y + 4}" text-anchor="end" class="au-pt">${k} ${l} %</text>`; });
        o += flow('M300 240 H345 V285', m.cons > 0 && m.level > 1) + `<text x="378" y="226" text-anchor="end" class="au-pt">${L('Village', 'Village')} ${Math.round(m.cons * 100)} %</text>`;
        o += lamp(24, 24, v.H1, '#22c55e', 'H1') + lamp(24, 54, v.H2, '#ef4444', 'H2') + `<text x="20" y="90" class="au-pt">F1 ${v.F1 ? 'OK' : L('TRIPPED', 'DÉCLENCHÉ')}</text>`;
        return o + '</svg>';
      },
      ats(s) {
        const m = s.v, M = s.m, gOk = M.gs >= 0.97, busG = (m.KM1 && M.mains), busB = (m.KM2 && gOk), e = (b) => (b ? '#f59e0b' : '#6b7785');
        let o = `<svg viewBox="0 0 380 300" class="au-psvg" role="img" aria-label="${esc(L('Grid, generator and building', 'Réseau, groupe et bâtiment'))}">`;
        o += `<path d="M40 30 L28 110 M40 30 L52 110 M30 50 H50 M26 70 H54 M33 40 L47 40" stroke="#4b5563" stroke-width="2.5" fill="none"/><text x="40" y="128" text-anchor="middle" class="au-pt b">${L('Grid', 'Réseau')}</text><circle cx="72" cy="40" r="6" fill="${M.mains ? ON : '#ef4444'}"/>`;
        o += `<line x1="52" y1="70" x2="150" y2="70" stroke="${e(M.mains)}" stroke-width="4"/>`;
        o += `<rect x="14" y="190" width="96" height="66" rx="8" fill="${M.gs > 0.02 ? '#fde68a' : '#e5e7eb'}" stroke="#4b5563" stroke-width="2"/><text x="62" y="214" text-anchor="middle" class="au-pt b">G 3~</text><rect x="26" y="226" width="72" height="10" fill="#fff" stroke="#4b5563"/><rect x="26" y="226" width="${72 * M.gs}" height="10" fill="${gOk ? ON : '#f59e0b'}"/><text x="62" y="250" text-anchor="middle" class="au-pt">${Math.round(M.gs * 1500)} tr/min</text><text x="62" y="276" text-anchor="middle" class="au-pt b">${L('Generator', 'Groupe')}</text>`;
        o += `<line x1="110" y1="210" x2="150" y2="210" stroke="${e(gOk)}" stroke-width="4"/>`;
        const sw = (x, y, on, t) => `<circle cx="${x}" cy="${y}" r="4" fill="#4b5563"/><line x1="${x}" y1="${y}" x2="${x + 40}" y2="${on ? y : y - 18}" stroke="#1d1f23" stroke-width="4" stroke-linecap="round"/><circle cx="${x + 42}" cy="${y}" r="4" fill="#4b5563"/><text x="${x + 20}" y="${y + 22}" text-anchor="middle" class="au-pt b">${t}</text>`;
        o += sw(150, 70, m.KM1, 'KM1') + sw(150, 210, m.KM2, 'KM2');
        o += `<path d="M196 70 H240 V210 H196" stroke="#6b7785" stroke-width="4" fill="none"/>${busG ? '<path d="M196 70 H240 V140" stroke="#f59e0b" stroke-width="4" fill="none"/>' : ''}${busB ? '<path d="M196 210 H240 V140" stroke="#f59e0b" stroke-width="4" fill="none"/>' : ''}<line x1="240" y1="140" x2="268" y2="140" stroke="${e(M.load)}" stroke-width="4"/>`;
        o += `<path d="M268 120 L318 86 L368 120 V210 H268 Z" fill="#e5e7eb" stroke="#4b5563" stroke-width="2"/>${[0, 1, 2].map((i) => [0, 1].map((j) => `<rect x="${280 + i * 28}" y="${130 + j * 34}" width="18" height="20" fill="${M.load ? '#fde047' : '#374151'}"/>`).join('')).join('')}<text x="318" y="232" text-anchor="middle" class="au-pt b">${L('Hospital', 'Hôpital')}</text><text x="318" y="110" text-anchor="middle" font-size="16">${M.load ? '' : '⚠'}</text>`;
        o += lamp(270, 270, m.H1, '#f59e0b', L('H1 on generator', 'H1 sur groupe')) + `<text x="150" y="290" class="au-pt">KA3 ${m.KA ? L('start ON', 'démarrage ON') : 'OFF'}</text>`;
        return o + '</svg>';
      },
      comp(s) {
        const m = s.m, v = s.v, star = v.KM1 && v.KM2, delta = v.KM1 && v.KM3, ang = (m.P / 10) * 240 - 210;
        let o = `<svg viewBox="0 0 380 300" class="au-psvg" role="img" aria-label="${esc(L('The compressor', 'Le compresseur'))}">`;
        o += `<circle cx="80" cy="100" r="46" fill="#4b6b88" stroke="#1d1f23" stroke-width="2"/><g transform="rotate(${m.ang} 80 100)">${[0, 120, 240].map((a) => `<path d="M80 100 L80 62 Q94 70 86 100 Z" fill="#cbd5e1" transform="rotate(${a} 80 100)"/>`).join('')}</g><circle cx="80" cy="100" r="6" fill="#1d1f23"/><text x="80" y="166" text-anchor="middle" class="au-pt b">M 3~ 11 kW</text>`;
        o += `<text x="80" y="186" text-anchor="middle" class="au-pt b" style="fill:${star ? '#d97706' : delta ? ON : '#6b7785'}">${star ? L('STAR (KM1 + KM2)', 'ÉTOILE (KM1 + KM2)') : delta ? L('DELTA (KM1 + KM3)', 'TRIANGLE (KM1 + KM3)') : v.KM1 ? L('DEAD TIME (KM1)', 'TEMPS MORT (KM1)') : L('STOPPED', 'ARRÊT')}</text>`;
        ['KM1', 'KM2', 'KM3'].forEach((k, i) => { o += `<rect x="${22 + i * 40}" y="196" width="34" height="20" rx="3" fill="${v[k] ? ON : '#3a3f46'}"/><text x="${39 + i * 40}" y="210" text-anchor="middle" class="au-pt" style="fill:#fff">${k}</text>`; });
        o += `<text x="20" y="238" class="au-pt">${L('Current', 'Courant')} ${num(m.I, 1)} × In (${L('peak', 'pic')} ${num(m.Ipk, 1)})</text><rect x="20" y="244" width="140" height="12" fill="#e5e7eb" stroke="#4b5563"/><rect x="20" y="244" width="${Math.min(140, m.I / 7 * 140)}" height="12" fill="${m.I > 3.5 ? '#ef4444' : '#f59e0b'}"/><line x1="${20 + 3.5 / 7 * 140}" y1="240" x2="${20 + 3.5 / 7 * 140}" y2="260" stroke="#ef4444" stroke-width="2"/><line x1="${20 + Math.min(7, m.Ipk) / 7 * 140}" y1="242" x2="${20 + Math.min(7, m.Ipk) / 7 * 140}" y2="258" stroke="#1d1f23" stroke-dasharray="2 2"/>`;
        o += flow('M126 100 H190', delta && m.w > 0.9, '#94a3b8');
        o += `<rect x="190" y="150" width="150" height="70" rx="35" fill="#cbd5e1" stroke="#4b5563" stroke-width="2"/><text x="265" y="190" text-anchor="middle" class="au-pt b">${L('Air tank', 'Réservoir d\'air')}</text><line x1="265" y1="150" x2="265" y2="104" stroke="#4b5563" stroke-width="3"/>`;
        o += `<circle cx="265" cy="70" r="36" fill="#fff" stroke="#4b5563" stroke-width="3"/><path d="${arc(265, 70, 30, 6, 8)}" stroke="${ON}" stroke-width="6" fill="none"/><line x1="265" y1="70" x2="${265 + 28 * Math.cos(ang * Math.PI / 180)}" y2="${70 + 28 * Math.sin(ang * Math.PI / 180)}" stroke="#ef4444" stroke-width="3"/><circle cx="265" cy="70" r="4" fill="#1d1f23"/><text x="265" y="96" text-anchor="middle" class="au-pt b">${num(m.P, 1)} bar</text>`;
        o += `<text x="374" y="20" text-anchor="end" class="au-pt">B1 ${v.B1 ? L('closed: air needed', 'fermé : besoin d\'air') : L('open', 'ouvert')}</text>`;
        o += flow('M340 185 H372 V280', m.cons > 0 && m.P > 0.2, '#94a3b8') + `<text x="366" y="250" text-anchor="end" class="au-pt">${L('Workshop', 'Atelier')} ${Math.round(m.cons * 100)} %</text>`;
        o += lamp(200, 250, v.H1, '#ef4444', L('H1 fault', 'H1 défaut')) + lamp(200, 278, v.H2, '#22c55e', L('H2 in service', 'H2 en service'));
        return o + '</svg>';
      }
    };
    function arc(cx, cy, r, a, b) { const ang = (p) => ((p / 10) * 240 - 210) * Math.PI / 180, p1 = [cx + r * Math.cos(ang(a)), cy + r * Math.sin(ang(a))], p2 = [cx + r * Math.cos(ang(b)), cy + r * Math.sin(ang(b))]; return `M${p1[0]} ${p1[1]} A${r} ${r} 0 0 1 ${p2[0]} ${p2[1]}`; }

    // ------------------------------------------------------------------ start: the project of the address, or the first one
    const fromHash = () => { const id = location.hash.slice(1); open(AU.PROJECTS.some((x) => x.id === id) ? id : (P ? P.id : AU.PROJECTS[0].id)); };
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
