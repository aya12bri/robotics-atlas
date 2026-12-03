// automation.js — the "Automation projects" page (automation.html): complete projects on real PLCs.
// For each project (automation-data.js): 1 the specification and the I/O table, 2 the wiring diagram, 3 the simulation:
// the process drawn as on a supervision screen (automation-art.js), the cabinet door with its buttons and pilot lights, the PLC
// with its I/O LEDs, the Grafcet and the timing diagram live; 4 the program: the ladder generated from the Grafcet (or the
// same program in structured text), the symbol table, the "your turn" mode (blanks) and the automatic checks.
// Built in the right language by itself (class ra-own). Needs automation-data.js and automation-art.js before it.
(function () {
  function start() {
    const RA = window.RA || {}, FR = RA.lang === 'fr', L = (en, fr) => (FR ? fr : en), tx = (x) => (Array.isArray(x) ? x[FR ? 1 : 0] : x);
    const AU = window.RA_AUTO, ART = window.RA_AUTO_ART, main = document.getElementById('auto');
    if (!AU || !ART || !main) return;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
    const num = (x, d) => { const s = (Math.round(x * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toFixed(d || 0); return FR ? s.replace('.', ',') : s; };
    const link = (f) => (FR ? f.replace('.html', '-fr.html') : f);
    const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };
    document.title = L('Automation projects', 'Projets d\'automatisme') + ' — Robotics Atlas';
    const ON = '#16a34a', OFF = '#8a96a3', BLUE = '#2f6bff';
    const LV = [L('beginner', 'débutant'), L('intermediate', 'intermédiaire'), L('advanced', 'avancé')];

    // ------------------------------------------------------------------ the page: the projects, then the selected one
    const done = store.get('ra-auto-done') || {};
    main.appendChild(h(`<div class="au-cards">${AU.PROJECTS.map((P) => `<button type="button" class="au-card" data-p="${P.id}">${ART.thumb(P.model)}<span class="au-cbody"><span class="au-sector">${esc(tx(P.sector))}</span><strong>${esc(tx(P.n))}</strong><span class="au-chip">${esc(P.brand.split(' ').slice(0, 2).join(' '))} · ${LV[P.lv - 1]}${done[P.id] ? ' · ✓' : ''}</span></span></button>`).join('')}</div>`));
    const view = h('<section class="au-view" aria-live="polite"></section>');
    main.appendChild(view);
    main.appendChild(h(`<p class="cp-more">${L('Learn the method first in the <a href="learn-plc.html">course on PLCs, Grafcet and ladder</a>. See also the <a href="components.html#auto">PLC brands and industrial networks</a> and the <a href="components.html#bench">wiring bench</a>.', 'Apprenez d\'abord la méthode dans le <a href="learn-plc-fr.html">cours sur les automates, le Grafcet et le ladder</a>. Voir aussi les <a href="components-fr.html#auto">marques d\'automates et réseaux industriels</a> et le <a href="components-fr.html#bench">banc de câblage</a>.')}</p>`));

    let P = null, B = null, sim = null, running = false, speed = 1, mode = 'sol', fill = {}, tab = 'sim', sub = 'grafcet', lang = 'ld', raf = 0, last = 0, lastDraw = 0, results = null;
    const els = {};
    const LIVE = ['sim', 'prog'];

    function open(id) {
      P = AU.PROJECTS.find((x) => x.id === id) || AU.PROJECTS[0]; B = AU.build(P);
      fill = store.get('ra-auto-fill-' + P.id) || {};
      mode = 'sol'; results = null; running = false;
      main.querySelectorAll('.au-card').forEach((b) => b.setAttribute('aria-pressed', b.dataset.p === P.id ? 'true' : 'false'));
      view.innerHTML = `<header class="au-head"><div><span class="au-sector">${esc(tx(P.sector))}</span><h2>${esc(tx(P.n))}</h2></div>
          <dl class="au-meta"><div><dt>${L('PLC', 'Automate')}</dt><dd>${esc(P.brand)}</dd></div><div><dt>${L('Software', 'Logiciel')}</dt><dd>${esc(P.soft)}</dd></div><div><dt>${L('Level', 'Niveau')}</dt><dd>${LV[P.lv - 1]}</dd></div></dl></header>
        <div class="au-tabs" role="tablist">${[['spec', L('Specification', 'Cahier des charges')], ['wiring', L('Wiring', 'Câblage')], ['sim', L('Simulation', 'Simulation')], ['prog', L('Program', 'Programme')]].map(([k, t], i) => `<button type="button" role="tab" data-tab="${k}"><b>${i + 1}</b>${t}</button>`).join('')}</div>
        <div class="au-bar" hidden>
          <button type="button" class="btn au-run" data-a="run"></button><button type="button" class="btn ghost" data-a="reset">↺ ${L('Reset', 'Réinitialiser')}</button>
          <span class="au-seg" role="group" aria-label="${L('Speed', 'Vitesse')}">${[1, 4, 10].map((k) => `<button type="button" data-speed="${k}">×${k}</button>`).join('')}</span>
          <span class="au-clock"></span></div>
        <div class="au-pane" data-pane="spec"></div><div class="au-pane" data-pane="wiring"></div><div class="au-pane" data-pane="sim"></div><div class="au-pane" data-pane="prog"></div>`;
      els.bar = view.querySelector('.au-bar'); els.run = view.querySelector('[data-a="run"]'); els.clock = view.querySelector('.au-clock');
      paneSpec(); paneWiring(); paneSim(); paneProg();
      reset();
      showTab(tab);
    }
    function showTab(k) {
      tab = k;
      view.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === k ? 'true' : 'false'));
      view.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== k; });
      els.bar.hidden = !LIVE.includes(k);
      if (!LIVE.includes(k)) running = false;
      draw(true);
    }
    view.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tab]'); if (t) showTab(t.dataset.tab);
      const g = e.target.closest('[data-goto]'); if (g) { showTab(g.dataset.goto); view.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      const a = e.target.closest('[data-a]');
      if (a && a.dataset.a === 'run') toggleRun(!running);
      if (a && a.dataset.a === 'reset') reset();
      const sp = e.target.closest('[data-speed]'); if (sp) { speed = Number(sp.dataset.speed); draw(true); }
    });
    main.querySelector('.au-cards').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; history.replaceState(null, '', '#' + b.dataset.p); open(b.dataset.p); view.scrollIntoView({ behavior: 'smooth', block: 'start' }); });

    // ------------------------------------------------------------------ 1. the specification and the I/O table
    const kindName = (x) => ({ in: L('Input', 'Entrée'), out: L('Output', 'Sortie'), step: L('Step', 'Étape'), timer: L('Timer', 'Tempo'), counter: L('Counter', 'Compteur'), mem: L('Memory', 'Mémoire'), sys: L('System', 'Système') }[x.k]);
    function ioTable(list, live) {
      return `<div class="cp-tw"><table class="cp-tab au-iot"><thead><tr><th>${L('Symbol', 'Mnémonique')}</th><th>${L('Address', 'Adresse')}</th><th>${L('Type', 'Type')}</th><th>${L('Description', 'Description')}</th>${live ? `<th>${L('Value', 'Valeur')}</th>` : ''}</tr></thead>
        <tbody>${list.map((x) => `<tr><td><strong>${esc(x.k === 'sys' ? x.name : x.s)}</strong></td><td><code>${esc(x.a)}</code></td><td>${kindName(x)}</td><td>${esc(tx(x.d))}</td>${live ? `<td class="au-val" data-v="${x.s}"></td>` : ''}</tr>`).join('')}</tbody></table></div>`;
    }
    function paneSpec() {
      const p = view.querySelector('[data-pane="spec"]');
      p.innerHTML = `<div class="au-two"><div><p class="au-story">${esc(tx(P.story))}</p></div>
          <aside class="au-req"><h3>${L('What the program must do', 'Ce que doit faire le programme')}</h3><ol>${P.spec.map((s) => `<li>${esc(tx(s))}</li>`).join('')}</ol></aside></div>
        <h3>${L('Inputs and outputs', 'Entrées et sorties')}</h3>${ioTable(B.vars.filter((x) => x.k === 'in' || x.k === 'out'))}
        <p class="au-next"><button type="button" class="btn" data-goto="wiring">${L('Next: the wiring', 'Suite : le câblage')} →</button></p>`;
    }

    // ------------------------------------------------------------------ 2. the wiring diagram, drawn from the I/O table
    function paneWiring() {
      const p = view.querySelector('[data-pane="wiring"]');
      p.innerHTML = `<p class="au-lead2">${L('The control circuit as an electrician draws it: +24 V at the top, each sensor or button through its contact to an input; each output through its coil or light to 0 V at the bottom. The 400 V power side is wired by a qualified electrician.', 'Le circuit de commande comme le dessine un électricien : +24 V en haut, chaque capteur ou bouton passe par son contact vers une entrée ; chaque sortie passe par sa bobine ou son voyant vers le 0 V en bas. La partie puissance 400 V est câblée par un électricien qualifié.')}</p>
        <div class="au-svgwrap">${wiringSVG()}</div>
        <p class="au-note">${esc(commonNote())}</p>
        <p class="au-next">${P.bench ? `<a class="btn ghost" href="${link('components.html')}#bench=${P.bench}">🔌 ${L('Wire it yourself on the bench', 'Le câbler vous-même sur le banc')}</a> ` : ''}<button type="button" class="btn" data-goto="sim">${L('Next: the simulation', 'Suite : la simulation')} →</button></p>`;
    }
    function commonNote() {
      return { s71200: L('S7-1200: L+/M feed the CPU, 1M (input common) goes to 0 V, 3L+/3M feed the transistor outputs.', 'S7-1200 : L+/M alimentent la CPU, 1M (commun des entrées) va au 0 V, 3L+/3M alimentent les sorties transistor.'), m221: L('M221: 24V/0V feed the controller, COM0 (input common) goes to 0 V, V0+/V0− feed the outputs.', 'M221 : 24V/0V alimentent le contrôleur, COM0 (commun des entrées) va au 0 V, V0+/V0− alimentent les sorties.'), cp2e: L('CP2E: +24V/0V feed the PLC, COM (input common) goes to 0 V, the output block has its own 24 V supply.', 'CP2E : +24V/0V alimentent l\'automate, COM (commun des entrées) va au 0 V, le bloc de sorties a sa propre alimentation 24 V.'), micro850: L('Micro850 24QBB: +24 V DC supply, inputs sinking or sourcing by their COM terminal, transistor outputs sourcing (+V DC / COM).', 'Micro850 24QBB : alimentation +24 V DC, entrées en logique positive ou négative selon leur borne COM, sorties transistor « source » (+V DC / COM).'), logo: L('LOGO! 12/24RCE: L+/M feed the module, inputs I1…I8 are switched to L+; relay outputs (10 A): each output contact switches its own supply, here 24 V for the lights.', 'LOGO! 12/24RCE : L+/M alimentent le module, les entrées I1…I8 sont mises au L+ ; sorties relais (10 A) : chaque contact de sortie commute sa propre alimentation, ici 24 V pour les feux.'), fx5u: L('FX5U-32MT/ES: S/S terminal to 0 V for sourcing (PNP) sensors, transistor outputs sink type: the load goes to +24 V, the output to COM0 at 0 V.', 'FX5U-32MT/ES : borne S/S au 0 V pour des capteurs PNP, sorties transistor de type « sink » : la charge va au +24 V, la sortie au COM0 au 0 V.') }[P.plc] || '';
    }
    function wiringSVG() {
      const ins = P.io.filter((x) => x.k === 'in'), outs = P.io.filter((x) => x.k === 'out'), n = Math.max(ins.length, outs.length), CWw = 92;
      const W = 80 + n * CWw + 40, x = (i) => 80 + i * CWw + CWw / 2;
      let s = `<svg class="au-wire" viewBox="0 0 ${W} 420" style="width:${W}px;max-width:none" role="img" aria-label="${esc(L('Wiring diagram', 'Schéma de câblage'))}">`;
      s += `<line x1="30" y1="30" x2="${W - 20}" y2="30" stroke="#d7262b" stroke-width="3"/><text x="30" y="20" class="au-t b" style="fill:#d7262b">+24 V</text>`;
      s += `<line x1="30" y1="390" x2="${W - 20}" y2="390" stroke="#2563eb" stroke-width="3"/><text x="30" y="410" class="au-t b" style="fill:#2563eb">0 V</text>`;
      s += `<rect x="50" y="180" width="${W - 90}" height="70" rx="8" class="au-plc"/><text x="${(W - 40) / 2 + 20}" y="220" text-anchor="middle" class="au-t b">${esc(P.brand)}</text>`;
      ins.forEach((io, i) => {
        const cx = x(i);
        s += `<circle cx="${cx}" cy="30" r="3.5" fill="#d7262b"/><line x1="${cx}" y1="30" x2="${cx}" y2="85" class="au-w"/><line x1="${cx}" y1="125" x2="${cx}" y2="180" class="au-w"/>`;
        s += io.dev === 'nc' ? `<line x1="${cx}" y1="85" x2="${cx}" y2="92" class="au-w"/><line x1="${cx - 12}" y1="92" x2="${cx + 2}" y2="118" class="au-w"/><line x1="${cx}" y1="118" x2="${cx}" y2="125" class="au-w"/><line x1="${cx - 12}" y1="92" x2="${cx}" y2="92" class="au-w"/>`
          : `<line x1="${cx}" y1="85" x2="${cx}" y2="92" class="au-w"/><line x1="${cx - 12}" y1="96" x2="${cx}" y2="118" class="au-w"/><line x1="${cx}" y1="118" x2="${cx}" y2="125" class="au-w"/>`;
        s += `<text x="${cx + 8}" y="102" class="au-t b">${esc(io.s)}</text><text x="${cx + 8}" y="116" class="au-t s">${io.dev === 'nc' ? L('NC', 'NF') : 'NO'}</text>`;
        s += `<circle cx="${cx}" cy="180" r="5" class="au-term"/><text x="${cx}" y="198" text-anchor="middle" class="au-t m">${esc(io.a.replace('_IO_EM_', ''))}</text>`;
      });
      outs.forEach((io, i) => {
        const cx = x(i);
        s += `<circle cx="${cx}" cy="250" r="5" class="au-term"/><text x="${cx}" y="242" text-anchor="middle" class="au-t m">${esc(io.a.replace('_IO_EM_', ''))}</text><line x1="${cx}" y1="255" x2="${cx}" y2="300" class="au-w"/><line x1="${cx}" y1="336" x2="${cx}" y2="390" class="au-w"/><circle cx="${cx}" cy="390" r="3.5" fill="#2563eb"/>`;
        s += io.dev === 'lamp' ? `<circle cx="${cx}" cy="318" r="17" class="au-dev"/><line x1="${cx - 12}" y1="306" x2="${cx + 12}" y2="330" class="au-w"/><line x1="${cx + 12}" y1="306" x2="${cx - 12}" y2="330" class="au-w"/>`
          : `<rect x="${cx - 16}" y="300" width="32" height="36" class="au-dev"/><line x1="${cx - 16}" y1="300" x2="${cx + 16}" y2="336" class="au-w" stroke-width="1"/>`;
        s += `<text x="${cx + 22}" y="316" class="au-t b">${esc(io.s)}</text><text x="${cx + 22}" y="330" class="au-t s">${io.dev === 'lamp' ? L('light', 'voyant') : L('coil', 'bobine')}</text>`;
      });
      return s + '</svg>';
    }

    // ------------------------------------------------------------------ 3. the simulation: supervision screen, cabinet door, PLC, Grafcet and timing diagram
    const lampCol = (x) => { const d = x.d[0].toLowerCase(); return /red/.test(d) ? 'red' : /green/.test(d) ? 'green' : /white/.test(d) ? 'white' : 'amber'; };
    function paneSim() {
      const p = view.querySelector('[data-pane="sim"]');
      const ops = P.io.filter((x) => x.ui && !(x.ui.kind === 'toggle' && x.ui.nc)), faults = P.io.filter((x) => x.ui && x.ui.kind === 'toggle' && x.ui.nc);
      const lamps = P.id === 'lights' ? [] : P.io.filter((x) => x.k === 'out' && x.dev === 'lamp');
      p.innerHTML = `<div class="au-simgrid">
          <div class="au-hmi"><div class="au-hmibar"><span>HMI · ${esc(tx(P.n))}</span><span class="au-hmit"></span></div><div class="au-scenewrap"></div><p class="au-alarm" hidden></p></div>
          <div class="au-side">
            <div class="au-door"><p class="au-doorh">${L('Cabinet door', 'Porte d\'armoire')}</p>
              ${lamps.length ? `<div class="au-lamps">${lamps.map((x) => `<span class="au-pl ${lampCol(x)}" data-lamp="${x.s}"><i></i><small>${esc(x.s)}</small></span>`).join('')}</div>` : ''}
              <div class="au-ops">${ops.map((x) => x.ui.kind === 'push'
                ? `<button type="button" class="au-pb ${x.ui.nc ? 'red' : x.s === 'BP' ? 'black' : 'green'}" data-push="${x.s}" aria-label="${esc(tx(x.ui.t))}"><i></i><small>${esc(tx(x.ui.t))}</small></button>`
                : `<button type="button" class="au-sel" data-tog="${x.s}" aria-label="${esc(tx(x.ui.t))}"><i></i><small>${esc(tx(x.ui.t))}</small><em>0 · I</em></button>`).join('')}</div></div>
            <div class="au-plcbox"></div>
          </div></div>
        <div class="au-dist"><p class="au-ph">${L('Act on the process', 'Agir sur le procédé')}</p><div class="au-distc">
          ${faults.map((x) => `<button type="button" class="au-fault" data-tog="${x.s}">⚡ ${esc(tx(x.ui.t))}</button>`).join('')}
          ${P.params.map((q) => q.kind === 'bool' ? `<button type="button" class="au-fault" data-param-bool="${q.k}"></button>`
            : q.kind === 'btn' ? `<button type="button" class="au-fault" data-param-btn="${q.k}">${esc(tx(q.t))}</button>`
            : `<label class="au-range"><span>${esc(tx(q.t))} <b data-pv="${q.k}"></b></span><input type="range" min="${q.min}" max="${q.max}" step="${q.st}" data-param="${q.k}"></label>`).join('')}</div></div>
        <div class="au-card2"><div class="au-subtabs" role="tablist">${[['grafcet', L('Grafcet, live', 'Grafcet en direct')], ['trace', L('Timing diagram', 'Chronogramme')]].map(([k, t]) => `<button type="button" data-sub="${k}">${t}</button>`).join('')}</div><div class="au-sub"></div></div>
        <p class="au-next"><button type="button" class="btn" data-goto="prog">${L('Next: the program', 'Suite : le programme')} →</button></p>`;
      ['scenewrap', 'alarm', 'plcbox', 'sub', 'hmit'].forEach((k) => { els[k] = p.querySelector('.au-' + k); });
      p.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-push]'); if (b && sim) { e.preventDefault(); sim.press(b.dataset.push, 0.6); if (!running) toggleRun(true); draw(true); } });
      p.addEventListener('keydown', (e) => { const b = e.target.closest('[data-push]'); if (b && sim && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sim.press(b.dataset.push, 0.6); if (!running) toggleRun(true); draw(true); } });
      p.addEventListener('input', (e) => { const r = e.target.closest('[data-param]'); if (r && sim) { sim.m[r.dataset.param] = Number(r.value); draw(true); } });
      p.addEventListener('click', (e) => {
        const tg = e.target.closest('[data-tog]'), bl = e.target.closest('[data-param-bool]'), bt = e.target.closest('[data-param-btn]'), sb = e.target.closest('[data-sub]');
        if (tg && sim) { sim.toggle(tg.dataset.tog); if (!running) toggleRun(true); draw(true); }
        if (bl && sim) { sim.m[bl.dataset.paramBool] = sim.m[bl.dataset.paramBool] ? 0 : 1; if (!running) toggleRun(true); draw(true); }
        if (bt && sim) { sim.m[bt.dataset.paramBtn] = 1; if (!running) toggleRun(true); draw(true); }
        if (sb) { sub = sb.dataset.sub; draw(true); }
      });
    }
    function updateSim() {
      els.scenewrap.innerHTML = ART.scene(P.model, sim, L, num);
      els.plcbox.innerHTML = ART.plc(P, sim, L);
      els.hmit.textContent = 't = ' + num(sim.t, 1) + ' s';
      const pane = view.querySelector('[data-pane="sim"]');
      pane.querySelectorAll('[data-lamp]').forEach((l) => l.classList.toggle('on', !!sim.v[l.dataset.lamp]));
      pane.querySelectorAll('[data-tog]').forEach((b) => b.setAttribute('aria-pressed', sim.ui.latched[b.dataset.tog] ? 'true' : 'false'));
      pane.querySelectorAll('[data-push]').forEach((b) => b.classList.toggle('held', (sim.ui.pressed[b.dataset.push] || 0) > sim.t));
      P.params.forEach((q) => {
        if (q.kind === 'bool') { const b = pane.querySelector(`[data-param-bool="${q.k}"]`), st = !!sim.m[q.k]; b.textContent = (q.inv ? (st ? '✖ ' : '🚶 ') : (st ? '⚡ ' : '✖ ')) + tx(q.inv ? (st ? q.off : q.on) : (st ? q.on : q.off)); b.setAttribute('aria-pressed', (q.inv ? st : !st) ? 'true' : 'false'); }
        else if (!q.kind) { const o = pane.querySelector(`[data-pv="${q.k}"]`), r = pane.querySelector(`[data-param="${q.k}"]`); if (o) o.textContent = Math.round(sim.m[q.k] * 100) + ' %'; if (r && document.activeElement !== r) r.value = sim.m[q.k]; }
      });
      els.sub.parentElement.querySelectorAll('[data-sub]').forEach((b) => b.setAttribute('aria-selected', b.dataset.sub === sub ? 'true' : 'false'));
      els.sub.innerHTML = sub === 'grafcet' ? grafcetSVG() : traceSVG();
    }

    // ------------------------------------------------------------------ 4. the program: ladder or structured text, symbols, "your turn", checks
    function paneProg() {
      const p = view.querySelector('[data-pane="prog"]');
      p.innerHTML = `<div class="au-progbar">
          <span class="au-seg" role="group" aria-label="${L('Language', 'Langage')}">${[['ld', L('Ladder (LD)', 'Ladder (LD)')], ['st', L('Structured text (ST)', 'Texte structuré (ST)')], ['vars', L('Symbols', 'Mnémoniques')]].map(([k, t]) => `<button type="button" data-lang="${k}">${t}</button>`).join('')}</span>
          <span class="au-seg" role="group" aria-label="${L('Mode', 'Mode')}"><button type="button" data-mode="sol">${L('Solution', 'Solution')}</button><button type="button" data-mode="ex">✍ ${L('Your turn', 'À vous')}</button></span>
          <button type="button" class="btn au-check" data-act="check">✓ ${L('Check the program', 'Vérifier le programme')}</button></div>
        <div class="au-fill" hidden></div>
        <div class="au-code"></div>
        <div class="au-tests"></div>`;
      ['fill', 'code', 'tests'].forEach((k) => { els[k] = p.querySelector('.au-' + k); });
      p.addEventListener('click', (e) => {
        const md = e.target.closest('[data-mode]'), lg = e.target.closest('[data-lang]'), ck = e.target.closest('[data-act="check"]'), gb = e.target.closest('[data-goblank]');
        if (md) { mode = md.dataset.mode; results = null; if (mode === 'ex') lang = 'ld'; reset(); }
        if (lg) { lang = lg.dataset.lang; draw(true); }
        if (ck) { results = AU.runTests(P, mode === 'ex' ? fill : null); renderTests(); els.tests.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
        if (gb) { const s = els.fill.querySelector(`[data-blank="${gb.dataset.goblank}"]`); if (s) { s.focus(); s.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }
      });
      p.addEventListener('change', (e) => { const f = e.target.closest('[data-blank]'); if (f) { fill[f.dataset.blank] = f.value; store.set('ra-auto-fill-' + P.id, fill); results = null; renderTests(); reset(true); } });
    }
    function updateProg(force) {
      const pane = view.querySelector('[data-pane="prog"]');
      pane.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false'));
      pane.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang ? 'true' : 'false'));
      if (lang === 'ld') els.code.innerHTML = ladderHTML();
      else if (lang === 'st') { if (force || !els.code.querySelector('.au-st')) els.code.innerHTML = stHTML(); }
      else {
        if (force || !els.code.querySelector('.au-iot')) els.code.innerHTML = ioTable(B.vars, true);
        els.code.querySelectorAll('[data-v]').forEach((c) => { const k = c.dataset.v, x = B.byS[k]; c.textContent = x.k === 'timer' ? `${sim.v[k]} (${num(sim.acc[k] || 0, 1)} s)` : x.k === 'counter' ? `${sim.v[k]} (CV = ${sim.cnt[k] || 0})` : sim.v[k]; c.classList.toggle('on', !!sim.v[k]); });
      }
    }

    // ------------------------------------------------------------------ the run loop
    function reset(keepRun) {
      sim = new AU.Sim(P, mode === 'ex' ? fill : null); if (!keepRun) running = false;
      renderFill(); renderTests(); draw(true);
    }
    function toggleRun(on) {
      if (on && sim.m.hazard) return;
      running = on; last = performance.now();
      if (running && !raf) raf = requestAnimationFrame(loop);
      draw(true);
    }
    function loop(now) {
      raf = 0;
      if (!running || !LIVE.includes(tab) || !document.body.contains(view)) { running = running && LIVE.includes(tab); draw(true); return; }
      const real = Math.min(0.1, (now - last) / 1000); last = now;
      const n = Math.max(1, Math.round(real * speed / sim.dt));
      for (let i = 0; i < n; i++) { sim.step(); if (sim.m.hazard) { running = false; break; } }
      if (now - lastDraw > 80 || !running) draw();
      if (running) raf = requestAnimationFrame(loop);
    }
    function draw(force) {
      if (!sim || !els.run) return;
      lastDraw = performance.now();
      els.run.textContent = running ? '⏸ ' + L('Pause', 'Pause') : '▶ ' + L('Run', 'Lancer'); els.run.classList.toggle('on', running);
      view.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.speed) === speed ? 'true' : 'false'));
      els.clock.textContent = (running ? '● ' : '') + 't = ' + num(sim.t, 1) + ' s';
      const hz = sim.m.hazard;
      if (els.alarm) { els.alarm.hidden = !hz; if (hz) els.alarm.textContent = '⚠ ' + tx(hz) + ' ' + L('Press Reset to try again.', 'Appuyez sur Réinitialiser pour réessayer.'); }
      if (tab === 'sim') updateSim();
      if (tab === 'prog') updateProg(force);
    }

    // ------------------------------------------------------------------ the "your turn" mode: the blanks of the ladder
    const blankLabel = (b) => '?' + b.b.slice(1);
    function choices(b) {
      const r = B.rungs[b.rung], isCoil = r.o.some(([, s]) => s === b);
      if (isCoil) return B.vars.filter((x) => x.k === 'out').map((x) => [x.s, `${x.s} ( )`]);
      const out = [];
      B.vars.filter((x) => ['in', 'step', 'timer', 'counter', 'mem', 'out', 'sys'].includes(x.k) && x.s !== 'FS').forEach((x) => { out.push([x.s, `${x.s}  —| |—  (NO)`]); out.push(['!' + x.s, `${x.s}  —|/|—  (${L('NC', 'NF')})`]); });
      return out;
    }
    function renderFill() {
      els.fill.hidden = mode !== 'ex';
      if (mode !== 'ex') return;
      els.fill.innerHTML = `<p><strong>${L('Your turn:', 'À vous :')}</strong> ${L('the ladder has holes. Read the Grafcet in the Simulation tab (it is the specification), choose for each hole the right contact (NO or NC) or coil, run the simulation, then press “Check the program”.', 'le ladder a des trous. Lisez le Grafcet dans l\'onglet Simulation (c\'est le cahier des charges), choisissez pour chaque trou le bon contact (NO ou NF) ou la bonne bobine, lancez la simulation, puis appuyez sur « Vérifier le programme ».')}</p>
        <div class="au-blanks">${B.blanks.map((b) => `<label><span>${blankLabel(b)} · ${L('rung', 'réseau')} ${b.rung + 1}</span><select data-blank="${b.b}"><option value="">—</option>${choices(b).map(([v, t]) => `<option value="${esc(v)}"${fill[b.b] === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`).join('')}</div>`;
    }
    function renderTests() {
      if (!results) { els.tests.innerHTML = `<p class="au-ph">${L('Automatic checks', 'Vérifications automatiques')}</p><p class="au-muted">${L('Each check replays a real scenario on a fresh PLC and watches the outputs and the process.', 'Chaque vérification rejoue un vrai scénario sur un automate neuf et surveille les sorties et le procédé.')}</p><ul class="au-res">${P.tests.map((t) => `<li>${esc(tx(t.t))}</li>`).join('')}</ul>`; return; }
      const ok = results.filter((r) => r.ok).length;
      if (mode === 'ex' && ok === results.length) { const d = store.get('ra-auto-done') || {}; d[P.id] = 1; store.set('ra-auto-done', d); }
      els.tests.innerHTML = `<p class="au-ph">${L('Automatic checks', 'Vérifications automatiques')} <b>${ok}/${results.length}</b> ${mode === 'ex' ? L('(your program)', '(votre programme)') : L('(solution)', '(solution)')}</p>
        ${ok === results.length ? `<p class="cp-win">${mode === 'ex' ? L('Well done: your program meets the whole specification.', 'Bravo : votre programme respecte tout le cahier des charges.') : L('The solution meets the whole specification.', 'La solution respecte tout le cahier des charges.')}</p>` : ''}
        <ul class="au-res">${results.map((r) => `<li class="${r.ok ? 'ok' : 'ko'}">${r.ok ? '✓' : '✗'} ${esc(tx(r.t))}${r.ok ? '' : `<br><small>${esc(tx(r.why))}</small>`}</li>`).join('')}</ul>`;
    }

    // ------------------------------------------------------------------ expressions as text: Grafcet receptivities (NC = overlined) and structured text
    function rtext(n, top) {
      n = AU.unq(n);
      if (Array.isArray(n)) { const t = n.slice(1).map((x) => rtext(x, false)).join(n[0] === '&' ? ' · ' : ' + '); return n[0] === '|' && !top ? '(' + t + ')' : t; }
      const neg = n[0] === '!', s = neg ? n.slice(1) : n, x = B.byS[s], lab = x && x.k === 'timer' ? x.g : s;
      return neg ? `<tspan text-decoration="overline">${esc(lab)}</tspan>` : esc(lab);
    }
    const rlen = (n) => rtext(n, true).replace(/<[^>]+>/g, '').length;
    const isBlank = (n) => n && typeof n === 'object' && !Array.isArray(n);
    function stExpr(n, top) {
      if (isBlank(n)) { const v = mode === 'ex' ? fill[n.b] || '' : n.ans; return v ? stExpr(v, top) : `<mark>${blankLabel(n)}</mark>`; }
      if (Array.isArray(n)) { const t = n.slice(1).map((x) => stExpr(x, false)).join(n[0] === '&' ? ' AND ' : ' OR '); return !top && n.length > 2 ? '(' + t + ')' : t; }
      const neg = n[0] === '!', s = neg ? n.slice(1) : n, x = B.byS[s], nm = x && x.k === 'sys' ? x.name.split(' ')[0] : x && x.k === 'timer' ? s + '.Q' : s;
      return (neg ? '<b>NOT</b> ' : '') + esc(nm);
    }
    function stHTML() {
      const tgt = (tg) => (isBlank(tg) ? (mode === 'ex' ? fill[tg.b] || `<mark>${blankLabel(tg)}</mark>` : tg.ans) : tg);
      const out = B.rungs.map((r, i) => {
        const c = `<i>(* ${L('Rung', 'Réseau')} ${i + 1}: ${esc(tx(r.c).replace('{X0}', 'X0'))} *)</i>`, e = stExpr(r.n, true);
        const o = r.o;
        if (o[0][0] === '=') return `${c}\n${tgt(o[0][1])} := ${e};`;
        if (o[0][0] === 'TON') { const v = B.byS[tgt(o[0][1])]; return `${c}\n${tgt(o[0][1])}(IN := ${e}, PT := T#${v.pt < 1 ? Math.round(v.pt * 1000) + 'MS' : v.pt + 'S'});`; }
        if (o[0][0] === 'CU' || o[0][0] === 'CD') { const v = B.byS[tgt(o[0][1])]; return `${c}\n${tgt(o[0][1])}(${o[0][0]} := ${e}, PV := ${v.pv});`; }
        return `${c}\n<b>IF</b> ${e} <b>THEN</b>\n${o.map(([op, s]) => `    ${tgt(s)} := ${op === 'S' ? 'TRUE' : 'FALSE'};`).join('\n')}\n<b>END_IF;</b>`;
      });
      return `<p class="au-muted">${L('The same program in structured text (IEC 61131-3 ST), the language of TIA Portal SCL, Machine Expert, CX-Programmer, CCW and GX Works3. Each IF is one rung; the order is the same.', 'Le même programme en texte structuré (ST de la norme CEI 61131-3), le langage du SCL de TIA Portal, de Machine Expert, CX-Programmer, CCW et GX Works3. Chaque IF est un réseau ; l\'ordre est le même.')}</p><pre class="au-st">${out.join('\n\n')}</pre>`;
    }

    // ------------------------------------------------------------------ the Grafcet, drawn from the project and lit by the simulation
    function grafcetSVG() {
      const X0 = 40, SW = 44, SP = 96, Y0 = 34, cx = X0 + SW / 2, ys = (i) => Y0 + i * SP;
      const actW = (i) => B.stepActs[i].reduce((w, a) => w + 14 + a.length * 8.5, 0);
      const main = P.trans.filter((t) => t.t === t.f + 1), lanes = P.trans.filter((t) => t.t !== t.f + 1);
      const maxAct = Math.max(...P.steps.map((n, i) => X0 + SW + 24 + actW(i) + 16 + tx(n).length * 6.2)), maxRec = Math.max(0, ...main.map((t) => cx + 18 + rlen(t.r) * 8));
      const LX = Math.max(maxAct, maxRec, 260) + 30, LS = 110, W = LX + lanes.length * LS + 40, H = ys(P.steps.length) + (P.force ? 30 : 0);
      let s = `<svg class="au-graf" viewBox="0 0 ${W} ${H}" style="width:${Math.round(W * 0.9)}px;max-width:none" role="img" aria-label="Grafcet">`;
      const firable = (t) => sim.v['X' + t.f] && sim.ev(AU.unq(t.r));
      P.steps.forEach((_, i) => { if (i < P.steps.length - 1) s += `<line x1="${cx}" y1="${ys(i) + SW}" x2="${cx}" y2="${ys(i + 1)}" class="au-gl"/>`; });
      main.forEach((t) => { const y = ys(t.f) + SW + (SP - SW) / 2, f = firable(t); s += `<line x1="${cx - 12}" y1="${y}" x2="${cx + 12}" y2="${y}" class="au-gt ${f ? 'f' : ''}"/><text x="${cx + 20}" y="${y + 5}" class="au-gr">${rtext(t.r, true)}</text>`; });
      lanes.forEach((t, k) => {
        const lx = LX + k * LS, yb = ys(t.f) + SW + 12, yt = ys(t.t) - 8, up = yt < yb, yr = up ? yb - 30 : yb + 30, f = firable(t);
        s += `<path d="M${cx} ${yb} H${lx} V${yt} H${cx}" class="au-gl" fill="none"/><line x1="${lx - 12}" y1="${yr}" x2="${lx + 12}" y2="${yr}" class="au-gt ${f ? 'f' : ''}"/><text x="${lx + 18}" y="${yr + 5}" class="au-gr">${rtext(t.r, true)}</text>`;
        const ay = (yr + yt) / 2;
        s += `<path d="M${lx - 5} ${ay + (up ? 6 : -6)} L${lx} ${ay} L${lx + 5} ${ay + (up ? 6 : -6)}" class="au-gl" fill="none"/>`;
      });
      P.steps.forEach((name, i) => {
        const y = ys(i), on = sim.v['X' + i];
        s += `<rect x="${X0}" y="${y}" width="${SW}" height="${SW}" class="au-gs ${on ? 'on' : ''}"/>${i === 0 ? `<rect x="${X0 + 4}" y="${y + 4}" width="${SW - 8}" height="${SW - 8}" class="au-gs2 ${on ? 'on' : ''}"/>` : ''}`;
        s += `<text x="${cx}" y="${y + SW / 2 + 6}" text-anchor="middle" class="au-gn">${i}</text>${on ? `<circle cx="${cx}" cy="${y + SW - 9}" r="4" fill="#fff"/>` : ''}`;
        let ax = X0 + SW + 24;
        if (B.stepActs[i].length) s += `<line x1="${X0 + SW}" y1="${y + SW / 2}" x2="${ax}" y2="${y + SW / 2}" class="au-gl"/>`;
        B.stepActs[i].forEach((a) => { const w = 14 + a.length * 8.5, act = sim.v[a]; s += `<rect x="${ax}" y="${y + 8}" width="${w}" height="28" class="au-ga ${act ? 'on' : ''}"/><text x="${ax + w / 2}" y="${y + 27}" text-anchor="middle" class="au-gat">${esc(a)}</text>`; ax += w; });
        s += `<text x="${ax + 12}" y="${y + SW / 2 + 4}" class="au-gc">${esc(tx(name))}</text>`;
      });
      if (P.force) s += `<text x="${X0}" y="${H - 8}" class="au-gc">⚠ ${rtext(P.force.n, true)} : ${esc(L('forcing F/G1:{0}, back to the initial step', 'forçage F/G1:{0}, retour à l\'étape initiale'))}</text>`;
      return `<div class="au-svgwrap au-scroll">${s}</svg></div><p class="au-muted">${L('Active steps are filled; a transition turns orange at the scan it is crossed. Overlined = NOT (NC contact).', 'Les étapes actives sont pleines ; une transition devient orange au cycle où elle est franchie. Surligné = NON (contact NF).')}</p>`;
    }

    // ------------------------------------------------------------------ the ladder, with the power flow of the current scan
    const CW = 100, RH = 64;
    const size = (n) => (Array.isArray(n) ? (n[0] === '&' ? n.slice(1).map(size).reduce((a, b) => ({ w: a.w + b.w, h: Math.max(a.h, b.h) }), { w: 0, h: 1 }) : n.slice(1).map(size).reduce((a, b) => ({ w: Math.max(a.w, b.w), h: a.h + b.h }), { w: 1, h: 0 })) : { w: 1, h: 1 });
    function lit(n) {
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
      const adr = v ? (v.k === 'timer' ? v.s + '.Q' : v.k === 'sys' ? v.a : v.a.replace('_IO_EM_', '')) : '';
      s += `<text x="${xa}" y="${y - 20}" text-anchor="middle" class="au-ls ${c.blank ? 'bl' : ''}">${esc(v && v.k === 'sys' ? v.name.split(' ')[0] : c.s)}${c.blank ? ' ' + blankLabel(c.blank) : ''}</text><text x="${xa}" y="${y + 27}" text-anchor="middle" class="au-la">${esc(adr.length > 16 ? adr.slice(0, 15) + '…' : adr)}</text>`;
      return s;
    }
    function net(n, col, row, W, pin, top) {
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
    function box(x, y, on, title, l1, l2) { return `<rect x="${x - 4}" y="${y - 22}" width="104" height="44" rx="4" class="au-ton ${on ? 'on' : ''}"/><text x="${x + 48}" y="${y - 6}" text-anchor="middle" class="au-ls">${esc(title)}</text><text x="${x + 48}" y="${y + 9}" text-anchor="middle" class="au-la">${esc(l1)}</text><text x="${x + 48}" y="${y + 35}" text-anchor="middle" class="au-la">${esc(l2)}</text>`; }
    function coil(op, tg, x, y, pw) {
      const c = isBlank(tg) ? (mode === 'ex' ? { s: fill[tg.b] || '', blank: tg } : { s: tg.ans }) : { s: tg }, k = pw ? ON : OFF, v = B.byS[c.s];
      if (c.blank && !c.s) return `<rect x="${x - 4}" y="${y - 16}" width="52" height="32" rx="5" class="au-hole" data-goblank="${tg.b}"/><text x="${x + 22}" y="${y + 5}" text-anchor="middle" class="au-lh">${blankLabel(tg)}</text>`;
      if (op === 'TON') return box(x, y, sim.v[c.s], 'TON ' + c.s, `PT ${num(v.pt, v.pt < 1 ? 1 : 0)} s · ${num(sim.acc[c.s] || 0, 1)}`, v.a);
      if (op === 'CU' || op === 'CD') return box(x, y, sim.v[c.s], (op === 'CU' ? 'CTU ' : 'CTD ') + c.s, `PV ${v.pv} · CV ${sim.cnt[c.s] || 0}`, v.a);
      const many = op === 'RB', label = many ? tg : c.s, act = op === '=' ? pw : (!many && sim.v[c.s]);
      return `<path d="M${x + 6} ${y - 14} Q${x - 4} ${y} ${x + 6} ${y + 14} M${x + 38} ${y - 14} Q${x + 48} ${y} ${x + 38} ${y + 14}" stroke="${k}" class="au-lc" fill="none"/>${op !== '=' ? `<text x="${x + 22}" y="${y + 5}" text-anchor="middle" class="au-ls">${many ? 'R' : op}</text>` : ''}${act && op === '=' ? `<circle cx="${x + 22}" cy="${y}" r="7" fill="${ON}" opacity="0.5"/>` : ''}
        <text x="${x + 22}" y="${y - 20}" text-anchor="middle" class="au-ls ${c.blank ? 'bl' : ''} ${act ? 'hot' : ''}">${esc(label)}${c.blank ? ' ' + blankLabel(c.blank) : ''}</text><text x="${x + 22}" y="${y + 27}" text-anchor="middle" class="au-la">${esc(many ? L('reset steps', 'RAZ étapes') : v ? v.a.replace('_IO_EM_', '').replace(' : BOOL', '') : '')}</text>`;
    }
    // several step resets in a row are drawn as one "R X1…X6" coil, as the RESET_BF / ZRST instructions do
    function coils(o) {
      const out = []; let i = 0;
      while (i < o.length) {
        let j = i; while (j < o.length && o[j][0] === 'R' && typeof o[j][1] === 'string' && /^X\d+$/.test(o[j][1])) j++;
        if (j - i >= 3) { out.push(['RB', `${o[i][1]}…${o[j - 1][1]}`]); i = j; } else { out.push(o[i]); i++; }
      }
      return out;
    }
    function ladderHTML() {
      const maxW = Math.max(...B.rungs.map((r) => size(r.n).w)), xc = 24 + maxW * CW + 30, W = xc + 120;
      const kinds = { init: L('Initialisation', 'Initialisation'), trans: L('Transitions of the Grafcet', 'Transitions du Grafcet'), force: L('Stop and faults', 'Arrêt et défauts'), mem: L('Memories', 'Mémoires'), timer: L('Timers', 'Temporisations'), count: L('Counters', 'Compteurs'), act: L('Outputs (actions)', 'Sorties (actions)') };
      let lastKind = '';
      return `<p class="au-muted">${L('Each scan the PLC reads the inputs, runs the rungs from top to bottom, then writes the outputs. Green = power flows.', 'À chaque cycle, l\'automate lit les entrées, exécute les réseaux de haut en bas, puis écrit les sorties. Vert = le courant passe.')}</p>` + B.rungs.map((r, i) => {
        const oc = coils(r.o), z = size(r.n), rows = Math.max(z.h, oc.length), top = 34, H = top + (rows - 1) * RH + 36, pw = sim.ev(r.n);
        const res = net(r.n, 0, 0, maxW, 1, top);
        let s = `<line x1="8" y1="6" x2="8" y2="${H}" stroke="${ON}" stroke-width="4"/><line x1="8" y1="${top}" x2="24" y2="${top}" stroke="${ON}" class="au-lw"/>` + res.s;
        s += `<line x1="${24 + maxW * CW}" y1="${top}" x2="${xc}" y2="${top}" stroke="${pw ? ON : OFF}" class="au-lw"/>`;
        if (oc.length > 1) s += `<line x1="${xc - 12}" y1="${top}" x2="${xc - 12}" y2="${top + (oc.length - 1) * RH}" stroke="${pw ? ON : OFF}" class="au-lw"/>`;
        oc.forEach(([op, tg], k) => { const y = top + k * RH; if (k) s += `<line x1="${xc - 12}" y1="${y}" x2="${xc}" y2="${y}" stroke="${pw ? ON : OFF}" class="au-lw"/>`; s += coil(op, tg, xc, y, pw); });
        s += `<line x1="${W - 8}" y1="6" x2="${W - 8}" y2="${H}" stroke="#5b6573" stroke-width="4"/>`;
        const head = r.kind !== lastKind ? `<h4 class="au-rk">${kinds[r.kind] || ''}</h4>` : ''; lastKind = r.kind;
        return `${head}<div class="au-rung ${r.kind}"><p><b>${L('Rung', 'Réseau')} ${i + 1}</b> · ${esc(tx(r.c).replace('{X0}', 'X0'))}</p><div class="au-svgwrap au-scroll"><svg viewBox="0 0 ${W} ${H}" style="width:${Math.round(W * 0.82)}px;max-width:none">${s}</svg></div></div>`;
      }).join('');
    }

    // ------------------------------------------------------------------ the timing diagram of the last 60 s
    function traceSVG() {
      const keys = P.trace, RW = 28, LW = 150, W = 720, H = keys.length * RW + 30, hs = sim.hist, t1 = sim.t, t0 = Math.max(0, t1 - 60), xs = (t) => LW + (t - t0) / 60 * (W - LW - 10);
      let s = `<svg class="au-trace" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L('Timing diagram', 'Chronogramme'))}">`;
      for (let k = Math.ceil(t0 / 10) * 10; k <= t1; k += 10) s += `<line x1="${xs(k)}" y1="0" x2="${xs(k)}" y2="${H - 20}" class="au-gridl"/><text x="${xs(k)}" y="${H - 6}" text-anchor="middle" class="au-la">${k} s</text>`;
      keys.forEach((k, i) => {
        const y0 = i * RW + 6, analog = typeof k !== 'string', lab = analog ? tx(k.t) : k, kd = analog ? '' : B.byS[k].k, col = analog ? BLUE : (kd === 'out' ? '#e0a100' : kd === 'step' ? '#8a5cf6' : kd === 'mem' || kd === 'counter' ? '#db2777' : ON);
        s += `<text x="8" y="${y0 + 16}" class="au-ls">${esc(lab)}</text><line x1="${LW}" y1="${y0 + RW - 6}" x2="${W - 10}" y2="${y0 + RW - 6}" class="au-gridl"/>`;
        const pts = hs.filter((p) => p[0] >= t0).map((p) => [xs(p[0]), y0 + RW - 6 - Math.max(0, Math.min(1, p[1][i])) * (RW - 10)]);
        if (!pts.length) return;
        const d = analog ? 'M' + pts.map((p) => p.join(' ')).join(' L') : 'M' + pts.map((p, j) => (j ? `H${p[0]} V${p[1]}` : `${p[0]} ${p[1]}`)).join(' ');
        s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2"/>`;
      });
      return `<div class="au-svgwrap">${s}</svg></div><p class="au-muted">${L('Inputs in green, steps in purple, outputs in yellow, memories and counters in pink, process values in blue.', 'Entrées en vert, étapes en violet, sorties en jaune, mémoires et compteurs en rose, grandeurs du procédé en bleu.')}</p>`;
    }

    // ------------------------------------------------------------------ start: the project of the address, or the first one
    const fromHash = () => { const id = location.hash.slice(1); open(AU.PROJECTS.some((x) => x.id === id) ? id : (P ? P.id : AU.PROJECTS[0].id)); };
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
