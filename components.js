// components.js — the "Components and wiring" page (components.html): the foundation of the workshops and the real projects.
//   1 Catalogue: every component of components-data.js, by family, with a sheet (pins, specs, how to wire, classic mistakes)
//   2 Wiring bench: place parts, draw wires from pin to pin, and wiring.js checks everything live (exercises with goals, or free)
//   3 The rules of good wiring, robotics and industrial
// Built in the right language by itself (class ra-own). Needs components-data.js and wiring.js before it.
(function () {
  function start() {
    const RA = window.RA || {}, FR = RA.lang === 'fr', L = (en, fr) => (FR ? fr : en), tx = (x) => (Array.isArray(x) ? x[FR ? 1 : 0] : x === 'I2C' ? 'I²C' : x);
    const D = window.RA_PARTS, W = window.RA_WIRING, main = document.getElementById('comp');
    if (!D || !W || !main) return;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const num = (v) => (FR ? String(v).replace('.', ',') : String(v));
    const cat = Object.fromEntries(D.CATS.map((c) => [c.id, c]));
    const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };
    const NS = 'http://www.w3.org/2000/svg';
    const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v)); if (parent) parent.appendChild(e); return e; };
    const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
    document.title = L('Components and wiring', 'Composants et câblage') + ' — Robotics Atlas';

    // ------------------------------------------------------------------ colours of pins and wires
    const KIND = {
      power: ['vin', 'vout', 'lp', 'cp'], gnd: ['gnd', 'ln', 'cn'], uart: ['tx', 'rx'], sda: ['sda'], scl: ['scl'], spi: ['mosi', 'miso', 'sck', 'cs'],
      pwm: ['pwmin', 'pwmout'], logic: ['io', 'in', 'out'], motor: ['mot', 'mout', 'coilA', 'coilB', 'stA', 'stB', 'ph3', 'ph3out'], bus: ['canh', 'canl', 'rsa', 'rsb'],
      plc: ['plcin', 'plcout', 'spnp', 'snpn'], mains: ['mains'], air: ['air'], pas: ['res', 'pas']
    };
    const KCOL = { power: '#e5484d', gnd: '#5b6472', uart: '#2e9e5b', sda: '#3b82f6', scl: '#e0a100', spi: '#8b5cf6', pwm: '#f5963a', logic: '#14b8a6', motor: '#b45309', bus: '#db2777', plc: '#a855f7', mains: '#7c2d12', air: '#0ea5e9', pas: '#94a3b8' };
    const KNAME = { power: L('power +', 'alimentation +'), gnd: L('ground / −', 'masse / −'), uart: 'UART (TX/RX)', sda: 'I²C SDA', scl: 'I²C SCL', spi: 'SPI', pwm: 'PWM', logic: L('logic signal', 'signal logique'), motor: L('motor power', 'puissance moteur'), bus: 'CAN / RS-485', plc: L('PLC 24 V I/O', 'E/S automate 24 V'), mains: L('400 V power', 'puissance 400 V'), air: L('compressed air', 'air comprimé'), pas: L('contact / resistor', 'contact / résistance') };
    const famOf = (k) => Object.keys(KIND).find((f) => KIND[f].includes(k)) || 'logic';
    const pinColor = (q) => KCOL[famOf(q.k)];
    const wireFam = (a, b) => { const fa = famOf(a.k), fb = famOf(b.k); const pr = ['mains', 'air', 'gnd', 'power', 'motor', 'plc', 'uart', 'sda', 'scl', 'spi', 'bus', 'pwm', 'logic', 'pas']; return pr.find((f) => f === fa || f === fb) || fa; };
    const PINDESC = {
      vin: L('power input', 'entrée d\'alimentation'), vout: L('power output', 'sortie d\'alimentation'), gnd: L('ground (0 V, −)', 'masse (0 V, −)'), io: L('digital pin', 'broche numérique'), in: L('logic input', 'entrée logique'), out: L('logic output', 'sortie logique'),
      pwmin: L('PWM signal input', 'entrée de signal PWM'), pwmout: L('PWM output', 'sortie PWM'), tx: L('UART transmit', 'émission UART'), rx: L('UART receive', 'réception UART'), sda: L('I²C data', 'données I²C'), scl: L('I²C clock', 'horloge I²C'),
      mosi: L('SPI master out, slave in', 'SPI sortie maître, entrée esclave'), miso: L('SPI master in, slave out', 'SPI entrée maître, sortie esclave'), sck: L('SPI clock', 'horloge SPI'), cs: L('SPI chip select', 'sélection SPI'),
      canh: 'CAN high', canl: 'CAN low', rsa: 'RS-485 A', rsb: 'RS-485 B', mot: L('motor terminal', 'borne du moteur'), mout: L('motor output', 'sortie moteur'), coilA: L('coil A', 'bobine A'), coilB: L('coil B', 'bobine B'), stA: L('coil A output', 'sortie bobine A'), stB: L('coil B output', 'sortie bobine B'),
      ph3: L('3 motor phases', '3 phases du moteur'), ph3out: L('3-phase output', 'sortie triphasée'), lp: L('load +', 'charge +'), ln: L('load −', 'charge −'), cp: '+', cn: '−', res: L('resistor end', 'patte de résistance'), pas: L('contact', 'contact'),
      plcin: L('PLC input 24 V', 'entrée automate 24 V'), plcout: L('PLC output 24 V', 'sortie automate 24 V'), spnp: L('PNP output (+24 V when detecting)', 'sortie PNP (+24 V quand il détecte)'), snpn: L('NPN output (0 V when detecting)', 'sortie NPN (0 V quand il détecte)'), mains: L('400 V power terminal', 'borne de puissance 400 V'), air: L('air port', 'orifice d\'air')
    };
    const pinInfo = (q) => {
      const b = [PINDESC[q.k] || q.k];
      if (q.k === 'vin' || q.k === 'lp') b.push(`${num(q.min)}–${num(q.max)} V`);
      if (q.k === 'vout' && typeof q.v === 'number') b.push(`${num(q.v)} V, ${q.a < 1 ? Math.round(q.a * 1000) + ' mA' : num(q.a) + ' A'} max`);
      if (q.lvl && typeof q.lvl === 'number') b.push(L('level ', 'niveau ') + num(q.lvl) + ' V');
      if (q.tol && typeof q.tol === 'number' && q.tol < 4) b.push(L('max ', 'max ') + num(q.tol) + ' V');
      if (q.addr) b.push(L('address ', 'adresse ') + q.addr);
      if (q.alt) b.push(q.alt.map((x) => x.toUpperCase()).join('/'));
      if (q.pwm) b.push('PWM ~');
      return b.join(' · ');
    };
    const pinLabel = (P, q) => (P.label && P.label[q.id] ? tx(P.label[q.id]) : q.id) + (q.pwm && P.id === 'uno' ? '~' : '');

    // ------------------------------------------------------------------ a part drawn as it really looks, seen from above (parts-art.js), with clickable pins
    const AR = window.RA_ART;
    const geom = (P) => AR.geom(P);
    const pinPos = (P, q) => { const p = geom(P).pins[q.id]; return [p.x, p.y, p.d]; };
    function drawPart(svg, P, x, y, iid, deletable, pinLayer) {
      const g = el('g', { class: 'cp-part', transform: `translate(${x},${y})`, 'data-iid': iid || '' }, svg), gm = geom(P);
      const art = el('g', { class: 'cp-art' }, g);
      art.innerHTML = AR.svg(P, (id) => pinLabel(P, P.pins.find((q) => q.id === id)));
      const cap = el('text', { x: gm.w / 2, y: gm.h + (Object.values(gm.pins).some((p) => p.d === 'b') ? 34 : 18), class: 'cp-cap', 'text-anchor': 'middle' }, g); cap.textContent = tx(P.n);
      if (deletable) { const d = el('g', { class: 'cp-del', 'data-del': iid, transform: `translate(${gm.w - 2},-6)` }, g); el('circle', { r: 10 }, d); el('path', { d: 'M-4 -4 L4 4 M4 -4 L-4 4' }, d); el('title', {}, d).textContent = L('Remove this part', 'Retirer cette pièce'); }
      const pg = pinLayer ? el('g', { class: 'cp-pg', transform: `translate(${x},${y})` }, pinLayer) : g;
      P.pins.forEach((q) => {
        const p = gm.pins[q.id];
        const pc = el('circle', { cx: p.x, cy: p.y, r: 9, class: 'cp-pin', stroke: pinColor(q), 'data-pin': iid ? iid + '.' + q.id : '' }, pg);
        el('title', {}, pc).textContent = `${pinLabel(P, q)} — ${pinInfo(q)}`;
      });
      return g;
    }

    // ------------------------------------------------------------------ the page frame: four tabs
    const TABS = [['catalogue', L('Catalogue', 'Catalogue'), L(`${D.PARTS.length} components, robotics and industrial`, `${D.PARTS.length} composants, robotique et industrie`)],
      ['bench', L('Wiring bench', 'Banc de câblage'), L(`${D.EX.length} exercises, or wire freely`, `${D.EX.length} exercices, ou câblage libre`)],
      ['auto', L('PLCs and networks', 'Automates et réseaux'), L('Siemens, Schneider, Allen-Bradley… PROFINET, Modbus, EtherCAT', 'Siemens, Schneider, Allen-Bradley… PROFINET, Modbus, EtherCAT')],
      ['rules', L('Rules of good wiring', 'Règles du bon câblage'), L('What the bench checks, and why', 'Ce que le banc vérifie, et pourquoi')]];
    const tabs = h(`<div class="cp-tabs" role="tablist">${TABS.map(([id, t, s]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="false"><strong>${esc(t)}</strong><small>${esc(s)}</small></button>`).join('')}</div>`);
    main.appendChild(tabs);
    const panes = {}; TABS.forEach(([id]) => { panes[id] = h(`<section class="cp-pane" data-pane="${id}" hidden></section>`); main.appendChild(panes[id]); });
    const more = h(`<p class="cp-more">${L('Next steps: the <a href="learn-electronics.html">electronics course</a> explains voltage, current and PWM from zero, the <a href="sensors.html">sensor bench</a> shows what each sensor really measures, and the <a href="projects.html">guided projects</a> build real robots.', 'Pour aller plus loin : le <a href="learn-electronics.html">cours d\'électronique</a> explique tension, courant et PWM depuis zéro, le <a href="sensors.html">banc des capteurs</a> montre ce que chaque capteur mesure vraiment, et les <a href="projects.html">projets guidés</a> construisent de vrais robots.')}</p>`);
    main.appendChild(more);
    let current = '';
    function show(id) {
      if (!panes[id]) id = 'catalogue';
      current = id;
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === id ? 'true' : 'false'));
      Object.entries(panes).forEach(([k, p]) => { p.hidden = k !== id; });
      if (id === 'bench') bench.render();
    }
    tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { history.replaceState(null, '', '#' + b.dataset.tab); show(b.dataset.tab); } });

    // ------------------------------------------------------------------ 1. catalogue
    const cv = { fam: 'all', cat: '', q: '' };
    const C = panes.catalogue;
    C.innerHTML = `<div class="cp-filters">
        <div class="cp-seg" role="group" aria-label="${L('Family', 'Famille')}">${[['all', L('All', 'Tout')], ['robot', L('Robotics', 'Robotique')], ['ind', L('Industrial automation', 'Automatisme industriel')]].map(([v, t]) => `<button type="button" data-fam="${v}">${esc(t)}</button>`).join('')}</div>
        <label class="cp-search"><span class="sr-only">${L('Search a component', 'Chercher un composant')}</span><input type="search" placeholder="${L('Search: servo, I²C, 24 V, ESP32…', 'Chercher : servo, I²C, 24 V, ESP32…')}"></label>
      </div><div class="cp-chips"></div><p class="cp-catdesc"></p><div class="cp-grid"></div>`;
    const chips = C.querySelector('.cp-chips'), grid = C.querySelector('.cp-grid'), catdesc = C.querySelector('.cp-catdesc');
    const text = (P) => [tx(P.n), tx(P.tag || ''), tx(P.d), (P.buses || []).map(tx).join(' '), P.specs.map((s) => tx(s[0]) + ' ' + tx(s[1])).join(' '), tx(cat[P.cat].n)].join(' ').toLowerCase();
    function renderCatalogue() {
      C.querySelectorAll('[data-fam]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.fam === cv.fam ? 'true' : 'false'));
      const cats = D.CATS.filter((c) => cv.fam === 'all' || c.fam === cv.fam);
      if (cv.cat && !cats.some((c) => c.id === cv.cat)) cv.cat = '';
      chips.innerHTML = `<button type="button" data-cat="" aria-pressed="${!cv.cat}">${L('All categories', 'Toutes les catégories')}</button>` + cats.map((c) => `<button type="button" data-cat="${c.id}" style="--c:${c.c}" aria-pressed="${cv.cat === c.id}"><i></i>${esc(tx(c.n))} <small>${D.PARTS.filter((p) => p.cat === c.id).length}</small></button>`).join('');
      catdesc.textContent = cv.cat ? tx(cat[cv.cat].d) : '';
      const q = cv.q.trim().toLowerCase();
      const list = D.PARTS.filter((P) => cats.some((c) => c.id === P.cat) && (!cv.cat || P.cat === cv.cat) && (!q || q.split(/\s+/).every((w) => text(P).includes(w))));
      grid.innerHTML = list.length ? list.map((P) => { const gm = geom(P); return `<button type="button" class="cp-card" data-part="${P.id}" style="--c:${cat[P.cat].c}">
          <svg class="cp-thumb" viewBox="${-24} ${-24} ${gm.w + 48} ${gm.h + 48}" aria-hidden="true" preserveAspectRatio="xMidYMid meet">${AR.svg(P, (id) => pinLabel(P, P.pins.find((q) => q.id === id)))}</svg>
          <span class="cp-cat">${esc(tx(cat[P.cat].n))}</span><strong>${esc(tx(P.n))}</strong><span class="cp-tag">${esc(tx(P.tag || ''))}</span>
          <span class="cp-meta"><span>${P.pins.length} ${L('pins', 'broches')}</span><span>≈ ${num(P.price[0])}–${num(P.price[1])} €</span></span>
          ${(P.buses || []).length ? `<span class="cp-buses">${P.buses.map((b) => `<i>${esc(tx(b))}</i>`).join('')}</span>` : ''}</button>`; }).join('')
        : `<p class="cp-empty">${L('No component matches this search.', 'Aucun composant ne correspond à cette recherche.')}</p>`;
    }
    C.addEventListener('click', (e) => {
      const f = e.target.closest('[data-fam]'), c = e.target.closest('[data-cat]'), p = e.target.closest('[data-part]');
      if (f) { cv.fam = f.dataset.fam; renderCatalogue(); }
      if (c) { cv.cat = c.dataset.cat; renderCatalogue(); }
      if (p) openSheet(p.dataset.part);
    });
    C.querySelector('input').addEventListener('input', (e) => { cv.q = e.target.value; renderCatalogue(); });
    renderCatalogue();

    // ------------------------------------------------------------------ the sheet of a component
    const dlg = h(`<dialog class="cp-sheet" aria-labelledby="cpSheetT"><div class="cp-sheet-in"></div></dialog>`);
    document.body.appendChild(dlg);
    const usedIn = (pid) => D.EX.filter((x) => x.parts.some((p) => p[1] === pid));
    function openSheet(pid) {
      const P = D.byId[pid]; if (!P) return;
      const c = cat[P.cat], gm = geom(P);
      const list = (arr) => arr.map((x) => `<li>${esc(tx(x))}</li>`).join('');
      const exs = usedIn(pid);
      const box = dlg.querySelector('.cp-sheet-in');
      box.innerHTML = `<header style="--c:${c.c}"><span class="cp-cat">${esc(tx(c.n))}</span><h2 id="cpSheetT">${esc(tx(P.n))}</h2><p>${esc(tx(P.tag || ''))}</p>
          <button type="button" class="cp-x" aria-label="${L('Close', 'Fermer')}">×</button></header>
        <p class="cp-lead">${esc(tx(P.d))}</p>
        <div class="cp-sheet-grid">
          <figure class="cp-fig"><svg viewBox="-46 -46 ${gm.w + 92} ${gm.h + 96}" role="img" aria-label="${L('Pins of', 'Broches de')} ${esc(tx(P.n))}"></svg><figcaption>${L('Hover a pin to see what it is.', 'Survolez une broche pour voir ce que c\'est.')}</figcaption></figure>
          <div><table class="cp-specs"><tbody>${P.specs.map((s) => `<tr><th>${esc(tx(s[0]))}</th><td>${esc(tx(s[1]))}</td></tr>`).join('')}
            <tr><th>${L('Price', 'Prix')}</th><td>≈ ${num(P.price[0])}–${num(P.price[1])} € <small>(${L('indicative', 'indicatif')})</small></td></tr>
            <tr><th>${L('Weight', 'Masse')}</th><td>${P.g >= 1000 ? num(P.g / 1000) + ' kg' : num(P.g) + ' g'}</td></tr></tbody></table>
          ${(P.buses || []).length ? `<p class="cp-buses">${P.buses.map((b) => `<i>${esc(tx(b))}</i>`).join('')}</p>` : ''}</div>
        </div>
        <div class="cp-pinlist"><h3>${L('Pins', 'Broches')}</h3><ul>${P.pins.map((q) => `<li><b style="--c:${pinColor(q)}">${esc(pinLabel(P, q))}</b> ${esc(pinInfo(q))}</li>`).join('')}</ul></div>
        ${P.how && P.how.length ? `<h3>${L('How to wire it', 'Comment le câbler')}</h3><ul class="cp-how">${list(P.how)}</ul>` : ''}
        ${P.mistakes && P.mistakes.length ? `<h3>${L('Classic mistakes', 'Erreurs classiques')}</h3><ul class="cp-bad">${list(P.mistakes)}</ul>` : ''}
        <h3>${L('Where it is used', 'Où on l\'utilise')}</h3><p>${esc(tx(P.uses))}</p>
        <div class="cp-sheet-act">${exs.map((x) => `<button type="button" class="btn ghost" data-ex="${x.id}">${L('Exercise', 'Exercice')} : ${esc(tx(x.n))}</button>`).join('')}
          <button type="button" class="btn" data-add="${P.id}">${L('Put it on the free bench', 'Le poser sur le banc libre')}</button></div>`;
      const fs = box.querySelector('svg'); el('rect', { x: -46, y: -46, width: gm.w + 92, height: gm.h + 96, class: 'cp-bg', rx: 10 }, fs); drawPart(fs, P, 0, 0, '');
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      box.scrollTop = 0;
    }
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg || e.target.closest('.cp-x')) return dlg.close();
      const ex = e.target.closest('[data-ex]'), ad = e.target.closest('[data-add]');
      if (ex) { dlg.close(); bench.load(ex.dataset.ex); go('bench'); }
      if (ad) { dlg.close(); bench.load('free'); bench.addPart(ad.dataset.add); go('bench'); }
    });
    const go = (id) => { history.replaceState(null, '', '#' + id); show(id); main.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

    // ------------------------------------------------------------------ 2. the wiring bench
    const B = panes.bench;
    const bench = (function () {
      const SAVE = 'ra-comp-bench';
      let st = store.get(SAVE) || {};
      let ex = null, parts = [], wires = [], pending = null, drag = null, result = null, hist = [];
      B.innerHTML = `<div class="cp-bhead">
          <label class="cp-exsel"><span>${L('Exercise', 'Exercice')}</span><select></select></label>
          <div class="cp-bbtn"><div class="cp-seg cp-view" role="group" aria-label="${L('View', 'Vue')}"><button type="button" data-view="3d">3D</button><button type="button" data-view="2d">2D</button></div><label class="cp-surf"><span class="sr-only">${L('Table', 'Table')}</span><select aria-label="${L('Table', 'Table')}"><option value="studio">${L('Studio: light grey mat', 'Studio : tapis gris clair')}</option><option value="wood">${L('Wooden bench: green mat', 'Établi en bois : tapis vert')}</option><option value="esd">${L('Lab: anti-static mat', 'Labo : tapis antistatique')}</option><option value="clean">${L('White, no mat', 'Blanc, sans tapis')}</option></select></label><button type="button" class="btn ghost cp-snd" data-act="sound" aria-pressed="true"></button><button type="button" class="btn cp-run" data-act="run"></button><button type="button" class="btn ghost" data-act="undo">${L('Undo', 'Annuler')}</button><button type="button" class="btn ghost" data-act="clear">${L('Remove the wires', 'Enlever les fils')}</button><button type="button" class="btn ghost" data-act="sol">${L('Show the solution', 'Voir la solution')}</button></div>
        </div>
        <div class="cp-brief"></div>
        <div class="cp-add" hidden><label><span>${L('Add a part', 'Ajouter une pièce')}</span><select></select></label><button type="button" class="btn" data-act="add">${L('Add', 'Ajouter')}</button></div>
        <div class="cp-bmain">
          <div class="cp-boardwrap"><div class="cp-b3" hidden></div><svg class="cp-board" role="application" aria-label="${L('Wiring board', 'Plan de câblage')}"></svg>
            <p class="cp-hint"></p></div>
          <aside class="cp-checks" aria-live="polite"></aside>
        </div>
        <details class="cp-legend"><summary>${L('Wire colours', 'Couleurs des fils')}</summary><ul>${Object.keys(KCOL).map((f) => `<li><i style="--c:${KCOL[f]}"></i>${esc(KNAME[f])}</li>`).join('')}</ul></details>`;
      const sel = B.querySelector('.cp-exsel select'), svg = B.querySelector('.cp-board'), brief = B.querySelector('.cp-brief'), checks = B.querySelector('.cp-checks'), addBox = B.querySelector('.cp-add'), addSel = addBox.querySelector('select');
      const b3 = B.querySelector('.cp-b3'), hint = B.querySelector('.cp-hint');
      const HINT2 = L('Drag from a pin to another pin to draw a wire (or tap one pin, then the other). Tap a wire to remove it. Drag a part by its body to move it.', 'Glissez d\'une broche à une autre pour tirer un fil (ou touchez une broche, puis l\'autre). Touchez un fil pour l\'enlever. Faites glisser une pièce par son corps pour la déplacer.');
      const HINT3 = L('Drag from a pin to another pin to wire (or tap one, then the other). Tap a wire to remove it, drag a part to move it. Drag the mat to turn around, right-drag or two fingers to pan, wheel or pinch to zoom.', 'Glissez d\'une broche à une autre pour câbler (ou touchez l\'une, puis l\'autre). Touchez un fil pour l\'enlever, faites glisser une pièce pour la déplacer. Faites glisser le tapis pour tourner autour, clic droit ou deux doigts pour décaler, molette ou pincement pour zoomer.');
      const webgl = (() => { try { const c = document.createElement('canvas'); return !!(window.WebGL2RenderingContext && c.getContext('webgl2')); } catch (e) { return false; } })();
      let view = (() => { try { return localStorage.getItem('ra-comp-view'); } catch (e) { return null; } })() || (webgl ? '3d' : '2d');
      if (!webgl) view = '2d';
      let mounted = false;
      let surface = (() => { try { return localStorage.getItem('ra-comp-surf'); } catch (e) { return null; } })() || 'studio';
      const surfSel = B.querySelector('.cp-surf select'); if (!['studio', 'wood', 'esd', 'clean'].includes(surface)) surface = 'studio'; surfSel.value = surface;
      surfSel.addEventListener('change', () => { surface = surfSel.value; try { localStorage.setItem('ra-comp-surf', surface); } catch (e) { /* */ } if (mounted) window.RA_B3.setSurface(surface); });
      let bendHist = false;
      const api3 = {
        connect: (a, b) => { connect(a, b); pending = null; render(); },
        bend: (i, pt, end) => { const w = wires[i]; if (!w) return; if (!end && !bendHist) { hist.push(wires.map((x) => x.slice())); bendHist = true; } wires[i] = [w[0], w[1], pt]; if (end) { bendHist = false; save(); } render(); },
        remove: (i) => { hist.push(wires.slice()); wires = wires.filter((_, j) => j !== i); save(); render(); },
        press: (iid) => press(iid),
        move: (iid, x, y) => { const p = partOf(iid); if (p) { p.x = Math.max(-40, x); p.y = Math.max(-40, y); save(); render(); } },
        pending: (k) => { pending = k; render(); }
      };
      window.addEventListener('ra-b3-ready', () => { if (current === 'bench' && view === '3d') render(); });
      const lvName = [L('easy', 'facile'), L('medium', 'moyen'), L('advanced', 'avancé')];
      sel.innerHTML = [['robot', L('Robotics', 'Robotique')], ['ind', L('Industrial automation', 'Automatisme industriel')]].map(([f, t]) => `<optgroup label="${esc(t)}">${D.EX.filter((x) => x.fam === f).map((x, i) => `<option value="${x.id}">${i + 1}. ${esc(tx(x.n))} (${lvName[x.lv - 1]})</option>`).join('')}</optgroup>`).join('') + `<optgroup label="${L('Free', 'Libre')}"><option value="free">${L('Free bench: choose your parts', 'Banc libre : choisissez vos pièces')}</option></optgroup>`;
      addSel.innerHTML = D.CATS.map((c) => `<optgroup label="${esc(tx(c.n))}">${D.PARTS.filter((p) => p.cat === c.id).map((p) => `<option value="${p.id}">${esc(tx(p.n))}</option>`).join('')}</optgroup>`).join('');

      // ---------------- simulate: power the circuit and show what it does (or why it does not work)
      let running = false, simRes = null, io = null, ioTimer = 0;
      // ---------------- the PLC programs of the automation exercises: inputs the visitor acts on, and the logic that sets the outputs
      // push: held while pressed (a short pulse), toggle: stays until clicked again; nc: the input is ON at rest (normally closed contact)
      const PLC = {
        plc1: { inputs: [{ iid: 'sen', in: 'I0', kind: 'toggle', t: L('Metal part in front of the sensor', 'Pièce métallique devant le capteur') }, { iid: 'pb', in: 'I1', kind: 'push', t: L('Press the green button', 'Appuyer sur le bouton vert') }],
          logic: (v) => { v.Q0 = v.I0 || v.I1; }, say: (v) => (v.Q0 ? L('Q0 = 1: the green light is on.', 'Q0 = 1 : le voyant vert est allumé.') : L('Q0 = 0: the light is off. Act on an input.', 'Q0 = 0 : le voyant est éteint. Agissez sur une entrée.')) },
        plc2: { inputs: [{ iid: 'start', in: 'I0', kind: 'push', t: L('Start (green)', 'Marche (vert)') }, { iid: 'stop', in: 'I1', kind: 'push', nc: true, t: L('Stop (red, NC)', 'Arrêt (rouge, NF)') }, { iid: 'es', in: 'I2', kind: 'toggle', nc: true, t: L('Emergency stop (latching)', 'Arrêt d\'urgence (accrochage)') }],
          logic: (v) => { v.M = (v.M || v.I0) && v.I1 && v.I2; v.Q0 = v.M; },
          say: (v) => (!v.I2 ? L('Emergency stop pressed: Q0 = 0, the motor cannot start. Release it to restart.', 'Arrêt d\'urgence enfoncé : Q0 = 0, le moteur ne peut pas démarrer. Déverrouillez-le pour redémarrer.') : v.Q0 ? L('Q0 = 1: the contactor is closed, the motor runs. It keeps running when you release Start (self-holding).', 'Q0 = 1 : le contacteur est fermé, le moteur tourne. Il continue quand on relâche Marche (auto-maintien).') : L('Q0 = 0: the motor is stopped. Press Start.', 'Q0 = 0 : le moteur est arrêté. Appuyez sur Marche.')) },
        pneu: { inputs: [], auto: 2000, logic: (v) => {}, say: (v) => (v.Q0 ? L('Q0 = 1: the valve coil is on, air goes to port 1, the cylinder goes out.', 'Q0 = 1 : la bobine du distributeur est alimentée, l\'air va à l\'orifice 1, le vérin sort.') : L('Q0 = 0: the spring brings the valve back, air goes to port 2, the cylinder goes in.', 'Q0 = 0 : le ressort ramène le distributeur, l\'air va à l\'orifice 2, le vérin rentre.')) }
,
        // the same programs on the real PLCs: names = the addresses printed on that PLC (I0 → %I0.0 on an S7-1200, I1 on a LOGO!…)
        logo1: { names: { I0: 'I1', I1: 'I2', I2: 'I3', I3: 'I4', Q0: 'Q1', Q1: 'Q2', Q2: 'Q3', Q3: 'Q4' }, inputs: [{ iid: 'sen', in: 'I0', kind: 'toggle', t: L('Metal part in front of the sensor (I1)', 'Pièce métallique devant le capteur (I1)') }, { iid: 'pb', in: 'I1', kind: 'push', t: L('Press the green button (I2)', 'Appuyer sur le bouton vert (I2)') }],
          logic: (v) => { v.Q0 = v.I0 || v.I1; }, say: (v) => (v.Q0 ? L('Q1 = I1 OR I2 = 1: the green light is on. In LOGO! Soft Comfort: an OR block (≥1) between I1, I2 and Q1.', 'Q1 = I1 OU I2 = 1 : le voyant vert est allumé. Dans LOGO! Soft Comfort : un bloc OU (≥1) entre I1, I2 et Q1.') : L('Q1 = 0: the light is off. Act on an input.', 'Q1 = 0 : le voyant est éteint. Agissez sur une entrée.')) },
        s7motor: { names: { I0: '%I0.0', I1: '%I0.1', I2: '%I0.2', I3: '%I0.3', Q0: '%Q0.0', Q1: '%Q0.1', Q2: '%Q0.2', Q3: '%Q0.3' }, inputs: [{ iid: 'start', in: 'I0', kind: 'push', t: L('Start (%I0.0)', 'Marche (%I0.0)') }, { iid: 'stop', in: 'I1', kind: 'push', nc: true, t: L('Stop (%I0.1, NC)', 'Arrêt (%I0.1, NF)') }, { iid: 'es', in: 'I2', kind: 'toggle', nc: true, t: L('Emergency stop (%I0.2, latching)', 'Arrêt d\'urgence (%I0.2, accrochage)') }],
          logic: (v) => { v.M = (v.M || v.I0) && v.I1 && v.I2; v.Q0 = v.M; },
          say: (v) => (!v.I2 ? L('Emergency stop pressed: %Q0.0 = 0, the motor cannot start.', 'Arrêt d\'urgence enfoncé : %Q0.0 = 0, le moteur ne peut pas démarrer.') : v.Q0 ? L('%Q0.0 = 1: self-holding rung in TIA Portal: ( %I0.0 OR %Q0.0 ) AND %I0.1 AND %I0.2 → %Q0.0.', '%Q0.0 = 1 : réseau d\'auto-maintien dans TIA Portal : ( %I0.0 OU %Q0.0 ) ET %I0.1 ET %I0.2 → %Q0.0.') : L('%Q0.0 = 0: the motor is stopped. Press Start.', '%Q0.0 = 0 : le moteur est arrêté. Appuyez sur Marche.')) },
        m221vfd: { names: { I0: '%I0.0', I1: '%I0.1', I2: '%I0.2', I3: '%I0.3', Q0: '%Q0.0', Q1: '%Q0.1', Q2: '%Q0.2', Q3: '%Q0.3' }, inputs: [{ iid: 'start', in: 'I0', kind: 'push', t: L('Start (%I0.0)', 'Marche (%I0.0)') }, { iid: 'stop', in: 'I1', kind: 'push', nc: true, t: L('Stop (%I0.1, NC)', 'Arrêt (%I0.1, NF)') }],
          logic: (v) => { v.M = (v.M || v.I0) && v.I1; v.Q0 = v.M; },
          say: (v) => (v.Q0 ? L('%Q0.0 = 1 → DI1 of the drive: run forward. The drive ramps the motor up to its preset speed (acceleration ramp, no current peak).', '%Q0.0 = 1 → DI1 du variateur : marche avant. Le variateur accélère le moteur jusqu\'à sa vitesse présélectionnée (rampe d\'accélération, sans pic de courant).') : L('%Q0.0 = 0: DI1 is off, the drive ramps the motor down. Press Start.', '%Q0.0 = 0 : DI1 est à 0, le variateur décélère le moteur. Appuyez sur Marche.')) },
        ab850: { names: { I0: 'I-00', I1: 'I-01', I2: 'I-02', I3: 'I-03', Q0: 'O-00', Q1: 'O-01', Q2: 'O-02', Q3: 'O-03' }, inputs: [{ iid: 'sen', in: 'I0', kind: 'toggle', t: L('A box in front of the photocell (I-00)', 'Un carton devant la cellule (I-00)') }],
          logic: (v) => { v.Q0 = v.I0; }, say: (v) => (v.Q0 ? L('_IO_EM_DO_00 = _IO_EM_DI_00 = 1: the valve switches, the cylinder pushes the box out.', '_IO_EM_DO_00 = _IO_EM_DI_00 = 1 : le distributeur commute, le vérin éjecte le carton.') : L('O-00 = 0: no box, the cylinder stays in.', 'O-00 = 0 : pas de carton, le vérin reste rentré.')) }
      };
      function ioEval() {
        const P = PLC[ex && ex.id]; if (!P || !io) return;
        P.inputs.forEach((d) => { const act = d.kind === 'push' ? io.pressed.has(d.iid) : io.latched.has(d.iid); io[d.in] = d.nc ? !act : act; });
        P.logic(io);
      }
      function ioStart() {
        clearInterval(ioTimer); io = null;
        const P = PLC[ex && ex.id]; if (!P) return;
        io = { pressed: new Set(), latched: new Set() }; ioEval();
        if (P.auto) ioTimer = setInterval(() => { if (!running) return clearInterval(ioTimer); io.Q0 = !io.Q0; render(); }, P.auto);
      }
      function press(iid) {
        const P = PLC[ex && ex.id], d = P && P.inputs.find((x) => x.iid === iid); if (!d || !io) return false;
        if (d.kind === 'toggle') { if (io.latched.has(iid)) io.latched.delete(iid); else io.latched.add(iid); }
        else { io.pressed.add(iid); setTimeout(() => { if (!io) return; io.pressed.delete(iid); ioEval(); render(); }, 700); }
        ioEval(); render(); return true;
      }
      const runBtn = () => { const b = B.querySelector('[data-act="run"]'); if (b) { b.textContent = running ? L('■ Stop', '■ Arrêter') : L('▶ Simulate', '▶ Simuler'); b.classList.toggle('on', running); } };
      function simulate() {
        if (running) { running = false; simRes = null; io = null; clearInterval(ioTimer); render(); return; }
        const errs = result.issues.filter((i) => i.sev === 'err').sort((x, y) => (/short|court/i.test(y.msg[0]) ? 1 : 0) - (/short|court/i.test(x.msg[0]) ? 1 : 0));   // a short circuit first
        const goals = ex ? ex.goals.filter(([t, f]) => { try { return !f(result.S); } catch (e) { return true; } }) : [];
        if (!wires.length) simRes = { k: 'idle', m: L('Nothing to power: draw the wires first.', 'Rien à alimenter : tirez d\'abord les fils.') };
        else if (errs.length) { simRes = { k: 'fail', m: L('Power on… and it fails: ', 'Mise sous tension… et ça grille : ') + errs[0].msg[FR ? 1 : 0] }; if (window.RA_B3 && view === '3d') window.RA_B3.boom(); snd.zap(1); }
        else if (goals.length) simRes = { k: 'idle', m: L('Power on: nothing dangerous, but nothing happens yet. Missing: ', 'Sous tension : rien de dangereux, mais il ne se passe rien. Il manque : ') + tx(goals[0][0]) + '.' };
        else { running = true; ioStart(); simRes = { k: 'ok', m: ex ? tx(ex.run) : L('Powered with no error: every part works.', 'Sous tension sans erreur : chaque composant fonctionne.') }; }
        render();
      }
      function save() {
        running = false; simRes = null; io = null; clearInterval(ioTimer); st[ex ? ex.id : 'free'] = { parts: parts.map((p) => [p.iid, p.pid, Math.round(p.x), Math.round(p.y)]), wires }; st.last = ex ? ex.id : 'free'; store.set(SAVE, st); }
      function load(id) {
        ex = D.EX.find((x) => x.id === id) || null;
        const saved = st[ex ? ex.id : 'free'];
        const base = ex ? ex.parts : [];
        const src = saved && saved.parts && (!ex || saved.parts.length === base.length) ? saved.parts : base;
        parts = src.map(([iid, pid, x, y]) => ({ iid, pid, x, y })).filter((p) => D.byId[p.pid]);
        wires = (saved && saved.wires) || [];
        sel.value = ex ? ex.id : 'free'; pending = null; hist = []; running = false; simRes = null; io = null; clearInterval(ioTimer);
        addBox.hidden = !!ex;
        brief.innerHTML = ex ? `<p><span class="cp-lv">${lvName[ex.lv - 1]}</span> ${esc(tx(ex.d))}</p>${(ex.les || []).length ? `<p class="cp-les">📘 ${L('Course', 'Cours')} : ${ex.les.map(([h, t]) => `<a href="${FR ? h.replace('.html', '-fr.html') : h}">${esc(tx(t))}</a>`).join(' · ')}</p>` : ''}` : `<p>${L('Add the parts you want and wire them: every connection is checked as on the exercises. Try your own ideas and your own mistakes.', 'Ajoutez les pièces que vous voulez et câblez-les : chaque connexion est vérifiée comme dans les exercices. Essayez vos idées et vos propres erreurs.')}</p>`;
        if (current === 'bench') render();
      }
      function addPart(pid) {
        const P = D.byId[pid]; if (!P) return;
        let n = 1; while (parts.some((p) => p.iid === pid + n)) n++;
        const i = parts.length, x = 30 + (i % 4) * 260, y = 20 + Math.floor(i / 4) * 300;
        parts.push({ iid: pid + n, pid, x, y }); save(); render();
      }
      const partOf = (iid) => parts.find((p) => p.iid === iid);
      const pinXY = (key) => { const i = key.indexOf('.'), p = partOf(key.slice(0, i)); if (!p) return null; const P = D.byId[p.pid], q = P.pins.find((o) => o.id === key.slice(i + 1)); if (!q) return null; const [x, y, d] = pinPos(P, q); return [p.x + x, p.y + y, d, q]; };
      const DIRV = { l: [-1, 0], r: [1, 0], t: [0, -1], b: [0, 1] };
      const curve = (a, b, bend) => {
        if (bend) {                                                  // a bent wire: a smooth curve through the point where it was dragged
          const da = DIRV[a[2]] || [1, 0], db = DIRV[b[2]] || [1, 0], P = [[a[0], a[1]], [a[0] + da[0] * 30, a[1] + da[1] * 30], [bend.x, bend.y], [b[0] + db[0] * 30, b[1] + db[1] * 30], [b[0], b[1]]];
          let d = `M${P[0][0]},${P[0][1]}`;
          for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)]; d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`; }
          return d;
        } const d = Math.min(110, Math.max(45, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.35)), da = DIRV[a[2]] || [1, 0], db = DIRV[b[2]] || [1, 0]; return `M${a[0]},${a[1]} C${a[0] + da[0] * d},${a[1] + da[1] * d} ${b[0] + db[0] * d},${b[1] + db[1] * d} ${b[0]},${b[1]}`; };

      function render() {
        result = W.check({ parts: parts.map((p) => ({ iid: p.iid, pid: p.pid })), wires }, D);
        surfSel.parentNode.hidden = view !== '3d' || !webgl;
        B.querySelectorAll('[data-view]').forEach((b) => { b.setAttribute('aria-pressed', b.dataset.view === view ? 'true' : 'false'); b.disabled = b.dataset.view === '3d' && !webgl; });
        if (view === '3d' && window.RA_B3) {
          const bad = new Set(); result.issues.forEach((i) => { if (i.sev === 'err') i.pins.forEach((k) => bad.add(k)); });
          svg.setAttribute('hidden', ''); b3.hidden = false; hint.textContent = HINT3;
          if (!mounted) { window.RA_B3.mount(b3, Object.assign({ surface, labels: { '34': '3/4', top: L('Top', 'Dessus'), front: L('Front', 'Face'), fit: L('Re-centre', 'Recentrer') } }, api3)); mounted = true; }
          window.RA_B3.update({ parts, wires, bad, wired: result.wiredPins, pending, D, movable: true, running, io, frameKey: (ex ? ex.id : 'free') + ':' + parts.length,
            colorOf: (q) => pinColor(q), wireColor: (a, b) => KCOL[wireFam(a, b)] });
          renderChecks(); return;
        }
        svg.removeAttribute('hidden'); b3.hidden = true; hint.textContent = HINT2;
        svg.innerHTML = '';
        let wMax = 1100, hMax = 560;
        parts.forEach((p) => { const gm = geom(D.byId[p.pid]); wMax = Math.max(wMax, p.x + gm.w + 60); hMax = Math.max(hMax, p.y + gm.h + 60); });
        svg.setAttribute('viewBox', `-80 -40 ${wMax + 80} ${hMax + 40}`);
        el('rect', { x: -80, y: -40, width: wMax + 80, height: hMax + 40, class: 'cp-bg' }, svg);
        const wl = el('g', { class: 'cp-wires' }), pl = el('g', { class: 'cp-pins' });
        parts.forEach((p) => drawPart(svg, D.byId[p.pid], p.x, p.y, p.iid, !ex, pl));
        svg.appendChild(wl); svg.appendChild(pl);
        const bad = new Set(); result.issues.forEach((i) => { if (i.sev === 'err') i.pins.forEach((k) => bad.add(k)); });
        wires.forEach((w, i) => {
          const a = pinXY(w[0]), b = pinXY(w[1]); if (!a || !b) return;
          const fam = wireFam(a[3], b[3]), path = curve(a, b, w[2]);
          const g = el('g', { class: 'cp-wire' + (bad.has(w[0]) || bad.has(w[1]) ? ' bad' : ''), 'data-w': i }, wl);
          el('path', { d: path, class: 'cp-whit' }, g);
          el('path', { d: path, class: 'cp-wshadow' + (fam === 'mains' ? ' mains' : '') }, g);
          el('path', { d: path, class: 'cp-wline' + (fam === 'air' ? ' air' : '') + (fam === 'mains' ? ' mains' : ''), stroke: KCOL[fam] }, g);
          el('path', { d: path, class: 'cp-wshine' }, g);
          [a, b].forEach((e) => { if (!['air', 'mains'].includes(fam)) el('circle', { cx: e[0], cy: e[1], r: 4.2, class: 'cp-wend', fill: KCOL[fam] }, g); });
          el('title', {}, g).textContent = `${w[0]} ↔ ${w[1]} — ${L('tap to remove', 'touchez pour enlever')}`;
        });
        svg.querySelectorAll('.cp-pin').forEach((c) => { const k = c.getAttribute('data-pin'); if (result.wiredPins.has(k)) c.classList.add('on'); if (bad.has(k)) c.classList.add('bad'); if (pending === k) c.classList.add('sel'); });
        // a wrong pin crackles: short sparks that shoot out of it again and again, each with its own angle and rhythm
        const sp = el('g', { class: 'cp-sparks', 'aria-hidden': 'true' }, svg);
        bad.forEach((k) => {
          const pt = pinXY(k); if (!pt) return;
          const g = el('g', { transform: `translate(${pt[0]},${pt[1]})` }, sp);
          el('circle', { r: 20, class: 'cp-flash', style: `animation-delay:${(Math.random() * 0.8).toFixed(2)}s` }, g);
          for (let i = 0; i < 14; i++) {
            const a = Math.random() * 360, len = 22 + Math.random() * 26, d = (Math.random() * 1.2).toFixed(2), du = (0.5 + Math.random() * 0.5).toFixed(2);
            const ray = el('g', { transform: `rotate(${a.toFixed(0)})` }, g);
            el('line', { x1: 8, y1: 0, x2: 8 + len, y2: 0, class: 'cp-spark', style: `animation-delay:${d}s;animation-duration:${du}s` }, ray);
          }
        });
        renderChecks();
      }
      // ---------------- the crackle of a wrong connection (Web Audio, made on the fly: no sound file)
      const snd = (() => {
        let on = (() => { try { return localStorage.getItem('ra-comp-sound') !== 'off'; } catch (e) { return true; } })(), ac = null, prev = new Set(), timer = 0;
        const btn = B.querySelector('.cp-snd');
        const show = () => { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.textContent = on ? L('🔊 Sound', '🔊 Son') : L('🔇 Sound off', '🔇 Son coupé'); btn.title = on ? L('Mute the crackle of wrong connections', 'Couper le grésillement des mauvais branchements') : L('Hear the crackle of wrong connections', 'Entendre le grésillement des mauvais branchements'); };
        show();
        const ctx = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); } if (ac.state === 'suspended') ac.resume(); return ac; };
        // one crackle: a few very short bursts of filtered noise, each a little different, the first one loudest
        function zap(strength) {
          if (!on || document.hidden) return; const a = ctx(); if (!a) return;
          const t0 = a.currentTime, n = Math.round(3 + strength * 9);
          for (let i = 0; i < n; i++) {
            const t = t0 + (i ? Math.random() * 0.18 * (0.6 + strength) : 0), len = 0.012 + Math.random() * 0.05;
            const buf = a.createBuffer(1, Math.ceil(a.sampleRate * len), a.sampleRate), d = buf.getChannelData(0);
            for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / d.length, 2.5);
            const src = a.createBufferSource(); src.buffer = buf;
            const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800 + Math.random() * 4200; bp.Q.value = 0.8 + Math.random() * 2;
            const g = a.createGain(); g.gain.value = (i ? 0.18 + Math.random() * 0.25 : 0.5) * (0.35 + strength * 0.65) * 0.6;
            src.connect(bp).connect(g).connect(a.destination); src.start(t);
          }
          if (strength > 0.6) {                                      // the arc itself: a short low buzz under the first crackle
            const o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.value = 95 + Math.random() * 30;
            g.gain.setValueAtTime(0.09, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + 0.26);
          }
        }
        // a big crackle for a connection that has just become wrong, small ones now and then while some stay wrong
        function errors(keys) {
          const fresh = [...keys].some((k) => !prev.has(k)); prev = new Set(keys);
          if (fresh) zap(1);
          clearTimeout(timer);
          const tick = () => { if (!prev.size || current !== 'bench') return; zap(0.25 + Math.random() * 0.3); timer = setTimeout(tick, 700 + Math.random() * 1800); };
          if (prev.size) timer = setTimeout(tick, 900 + Math.random() * 900);
        }
        btn.addEventListener('click', () => { on = !on; try { localStorage.setItem('ra-comp-sound', on ? 'on' : 'off'); } catch (e) { /* */ } show(); if (on) zap(0.5); });
        return { errors, zap, reset: () => { prev = new Set(); clearTimeout(timer); } };
      })();
      function renderChecks() {
        const errs = result.issues.filter((i) => i.sev === 'err'), warns = result.issues.filter((i) => i.sev === 'warn');
        const errKeys = new Set(); errs.forEach((i) => i.pins.forEach((k) => errKeys.add(k))); snd.errors(errKeys);
        const goals = ex ? ex.goals.map(([t, f]) => { let ok = false; try { ok = !!f(result.S); } catch (e) { ok = false; } return [t, ok]; }) : [];
        const done = ex && goals.every((g) => g[1]) && !errs.length; runBtn();
        const item = (i) => `<li class="${i.sev}" data-pins="${esc(i.pins.join(' '))}">${esc(i.msg[FR ? 1 : 0])}</li>`;
        const P = running && io && PLC[ex && ex.id];
        const plc = P ? `<div class="cp-plc">${P.inputs.length ? `<p class="cp-plc-h">${L('Act on the inputs (here or by clicking the part in 3D):', 'Agissez sur les entrées (ici ou en cliquant la pièce en 3D) :')}</p><div class="cp-plc-b">${P.inputs.map((d) => `<button type="button" data-press="${d.iid}" class="${io.pressed.has(d.iid) || io.latched.has(d.iid) ? 'on' : ''}">${esc(d.t)}</button>`).join('')}</div>` : ''}
          <p class="cp-io">${['I0', 'I1', 'I2', 'I3'].map((n) => `<span class="${io[n] ? 'on' : ''}">${(P.names && P.names[n]) || n}</span>`).join('')}<b>→</b>${['Q0', 'Q1', 'Q2', 'Q3'].map((n) => `<span class="q ${io[n] ? 'on' : ''}">${(P.names && P.names[n]) || n}</span>`).join('')}</p><p class="cp-plc-say">${esc(P.say(io))}</p></div>` : '';
        checks.innerHTML = (simRes ? `<p class="cp-sim ${simRes.k}">${simRes.k === 'ok' ? '⚡ ' : simRes.k === 'fail' ? '💥 ' : '⏸ '}${esc(simRes.m)}</p>` : '') + plc + (ex ? `<h3>${L('Goals', 'Objectifs')} <small>${goals.filter((g) => g[1]).length}/${goals.length}</small></h3><ul class="cp-goals">${goals.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${esc(tx(t))}</li>`).join('')}</ul>` : '')
          + (done ? `<p class="cp-win">${L('Well done: every goal is reached and nothing is dangerous.', 'Bravo : tous les objectifs sont atteints et rien n\'est dangereux.')}${warns.length ? ' ' + L('Read the remarks below: they are good practice.', 'Lisez les remarques ci-dessous : ce sont de bonnes pratiques.') : ''}</p>` : '')
          + `<h3>${L('Checks', 'Vérifications')}</h3>`
          + (wires.length ? (errs.length || warns.length ? `<ul class="cp-issues">${errs.map(item).join('')}${warns.map(item).join('')}</ul>` : `<p class="cp-ok">${L('No problem found in these connections.', 'Aucun problème trouvé dans ces connexions.')}</p>`) : `<p class="cp-muted">${L('No wire yet. Start with the power: + then −.', 'Aucun fil pour l\'instant. Commencez par l\'alimentation : + puis −.')}</p>`);
      }
      checks.addEventListener('click', (e) => {
        const pb = e.target.closest('[data-press]'); if (pb) { press(pb.dataset.press); return; }
        const li = e.target.closest('li[data-pins]'); if (!li) return;
        const ks = li.dataset.pins.split(' ').filter(Boolean);
        svg.querySelectorAll('.cp-pin.hl').forEach((c) => c.classList.remove('hl'));
        if (view === '3d' && window.RA_B3 && mounted) window.RA_B3.highlight(ks);
        ks.forEach((k) => { const c = svg.querySelector(`.cp-pin[data-pin="${CSS.escape(k)}"]`); if (c) c.classList.add('hl'); });
        setTimeout(() => svg.querySelectorAll('.cp-pin.hl').forEach((c) => c.classList.remove('hl')), 2200);
      });

      // pointer: draw a wire from a pin, remove a wire, move a part
      const pt = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 }; };
      let temp = null, downPin = null, moved = false, wbend = null;
      const connect = (a, b) => {
        if (!a || !b || a === b) return;
        if (wires.some((w) => (w[0] === a && w[1] === b) || (w[0] === b && w[1] === a))) return;
        hist.push(wires.slice()); wires = wires.concat([[a, b]]); save();
      };
      svg.addEventListener('pointerdown', (e) => {
        const pin = e.target.closest('.cp-pin'), del = e.target.closest('[data-del]'), wire = e.target.closest('.cp-wire'), part = e.target.closest('.cp-part');
        moved = false;
        if (del) { const iid = del.getAttribute('data-del'); hist.push(wires.slice()); parts = parts.filter((p) => p.iid !== iid); wires = wires.filter((w) => !w[0].startsWith(iid + '.') && !w[1].startsWith(iid + '.')); save(); render(); return; }
        if (pin) {
          e.preventDefault(); downPin = pin.getAttribute('data-pin');
          const a = pinXY(downPin); if (!a) return;
          temp = el('path', { class: 'cp-temp', d: `M${a[0]},${a[1]} L${a[0]},${a[1]}` }, svg);
          svg.setPointerCapture(e.pointerId); return;
        }
        if (wire) { wbend = { i: +wire.getAttribute('data-w'), moved: false }; svg.setPointerCapture(e.pointerId); return; }
        if (part) {
          const p = partOf(part.getAttribute('data-iid'));
          if (!p) return; const q = pt(e); drag = { p, dx: q.x - p.x, dy: q.y - p.y }; svg.setPointerCapture(e.pointerId); part.classList.add('drag'); return;
        }
        if (pending) { pending = null; render(); }
      });
      svg.addEventListener('pointermove', (e) => {
        if (wbend) { const q = pt(e), w = wires[wbend.i]; if (!w) return; if (!wbend.moved) { hist.push(wires.map((x) => x.slice())); wbend.moved = true; } wires[wbend.i] = [w[0], w[1], Object.assign({}, w[2] || {}, { x: Math.round(q.x), y: Math.round(q.y) })]; redrawWires(); return; }
        if (temp && downPin) { const a = pinXY(downPin), q = pt(e); temp.setAttribute('d', `M${a[0]},${a[1]} L${q.x},${q.y}`); moved = true; }
        else if (drag) { const q = pt(e); drag.p.x = Math.max(0, q.x - drag.dx); drag.p.y = Math.max(0, q.y - drag.dy); moved = true; const i = parts.indexOf(drag.p); [svg.querySelectorAll('.cp-part')[i], svg.querySelectorAll('.cp-pg')[i]].forEach((g) => { if (g) g.setAttribute('transform', `translate(${drag.p.x},${drag.p.y})`); }); redrawWires(); }
      });
      svg.addEventListener('pointerup', (e) => {
        if (wbend) { const b = wbend; wbend = null; if (b.moved) { save(); render(); } else { hist.push(wires.slice()); wires = wires.filter((_, j) => j !== b.i); save(); render(); } return; }
        if (temp) {
          temp.remove(); temp = null;
          const under = document.elementFromPoint(e.clientX, e.clientY), tp = under && under.closest && under.closest('.cp-pin'), to = tp && tp.getAttribute('data-pin');
          if (to && to !== downPin) { connect(downPin, to); pending = null; }
          else if (!moved || to === downPin) { if (pending && pending !== downPin) { connect(pending, downPin); pending = null; } else pending = pending === downPin ? null : downPin; }
          downPin = null; render(); return;
        }
        if (drag) { drag = null; save(); render(); }
      });
      function redrawWires() {
        svg.querySelectorAll('.cp-wire').forEach((g) => { const w = wires[+g.getAttribute('data-w')]; const a = pinXY(w[0]), b = pinXY(w[1]); if (!a || !b) return; const d = curve(a, b, w[2]); g.querySelectorAll('path').forEach((p) => p.setAttribute('d', d)); });
      }
      B.addEventListener('click', (e) => {
        const v = e.target.closest('[data-view]');
        if (v && !v.disabled) { view = v.dataset.view; try { localStorage.setItem('ra-comp-view', view); } catch (er) { /* */ } pending = null; render(); return; }
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = b.dataset.act;
        if (a === 'undo' && hist.length) { wires = hist.pop(); save(); render(); }
        if (a === 'clear' && wires.length) { hist.push(wires.slice()); wires = []; save(); render(); }
        if (a === 'sol') {
          if (!ex) { checks.insertAdjacentHTML('afterbegin', `<p class="cp-muted">${L('The free bench has no solution: choose an exercise.', 'Le banc libre n\'a pas de solution : choisissez un exercice.')}</p>`); return; }
          if (wires.length && !confirm(L('Replace your wires with the solution?', 'Remplacer vos fils par la solution ?'))) return;
          hist.push(wires.slice()); wires = ex.sol.map((w) => w.slice()); parts = ex.parts.map(([iid, pid, x, y]) => ({ iid, pid, x, y })); save(); render();
        }
        if (a === 'add') addPart(addSel.value);
        if (a === 'run') simulate();
      });
      sel.addEventListener('change', () => { load(sel.value); save(); render(); });
      document.addEventListener('keydown', (e) => { if (current === 'bench' && (e.ctrlKey || e.metaKey) && e.key === 'z' && hist.length && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); wires = hist.pop(); save(); render(); } });
      load(st.last || D.EX[0].id);
      return { render, load, addPart };
    })();

    // ------------------------------------------------------------------ 3. industrial automation: the brands, their PLCs, the networks they speak
    const BRANDS = [
      ['Siemens', L('Germany', 'Allemagne'), 'LOGO! 8 → S7-1200 → S7-1500 → ET 200SP CPU', 'TIA Portal (STEP 7, WinCC)', 'PROFINET, PROFIBUS', '%I0.0, %Q0.0, %MW10', 's71200'],
      ['Schneider Electric', L('France', 'France'), 'Modicon M221 → M241/M251 → M262 → M580', 'EcoStruxure Machine Expert (Basic), Control Expert', 'Modbus TCP/RTU, EtherNet/IP, CANopen', '%I0.0, %Q0.0, %MW10', 'm221'],
      ['Rockwell Automation (Allen-Bradley)', L('USA', 'États-Unis'), 'Micro800 → CompactLogix → ControlLogix', 'Connected Components Workbench, Studio 5000', 'EtherNet/IP (CIP), DeviceNet', L('tags: Start_PB, Motor_Run', 'tags : Start_PB, Motor_Run'), 'micro850'],
      ['Mitsubishi Electric', L('Japan', 'Japon'), 'MELSEC iQ-F (FX5U) → iQ-R', 'GX Works3', 'CC-Link IE, SLMP, Modbus TCP', L('X0, Y0 (octal), M0, D0', 'X0, Y0 (octal), M0, D0'), ''],
      ['Omron', L('Japan', 'Japon'), 'CP2E → NX1P → NJ/NX', 'CX-Programmer, Sysmac Studio', 'EtherNet/IP, EtherCAT', L('0.00, 100.00 or variables', '0.00, 100.00 ou variables'), 'cp2e'],
      ['Beckhoff', L('Germany', 'Allemagne'), L('Embedded PCs CX, industrial PCs', 'PC embarqués CX, PC industriels'), 'TwinCAT 3 (in Visual Studio)', 'EtherCAT', L('IEC variables, %IX0.0', 'variables IEC, %IX0.0'), ''],
      ['ABB · WAGO · Phoenix Contact · ifm…', L('Europe', 'Europe'), 'AC500, PFC200, PLCnext…', L('CODESYS (shared by hundreds of brands)', 'CODESYS (commun à des centaines de marques)'), 'PROFINET, EtherCAT, Modbus', L('IEC variables', 'variables IEC'), '']
    ];
    const NETS = [
      ['Modbus RTU / TCP', 'Modicon 1979, Modbus Organization', L('RS-485 (up to ≈ 115 kbit/s, 1200 m) / Ethernet, port 502', 'RS-485 (jusqu\'à ≈ 115 kbit/s, 1200 m) / Ethernet, port 502'), L('master asks, slave answers: registers and coils; no real-time', 'le maître demande, l\'esclave répond : registres et bits ; pas de temps réel'), L('every brand; drives, meters, sensors', 'toutes les marques ; variateurs, compteurs, capteurs')],
      ['PROFINET', 'PI (Siemens)', L('Ethernet 100 Mbit/s, green cable, RJ45 or M12', 'Ethernet 100 Mbit/s, câble vert, RJ45 ou M12'), L('RT: cycles of 1–10 ms; IRT: down to 31.25 µs for motion', 'RT : cycles de 1 à 10 ms ; IRT : jusqu\'à 31,25 µs pour l\'axe'), L('Siemens and most European devices', 'Siemens et la plupart des appareils européens')],
      ['EtherNet/IP', 'ODVA (Rockwell)', L('standard Ethernet, CIP protocol', 'Ethernet standard, protocole CIP'), L('cyclic I/O every 1–100 ms (RPI); CIP Safety, CIP Motion', 'E/S cycliques toutes les 1 à 100 ms (RPI) ; CIP Safety, CIP Motion'), L('Allen-Bradley, Omron, most American devices', 'Allen-Bradley, Omron, la plupart des appareils américains')],
      ['EtherCAT', 'ETG (Beckhoff)', L('Ethernet frame read and written on the fly by each node', 'trame Ethernet lue et écrite au vol par chaque nœud'), L('cycles ≤ 100 µs, jitter < 1 µs: multi-axis motion, robots', 'cycles ≤ 100 µs, gigue < 1 µs : multi-axes, robots'), L('Beckhoff, Omron, servo drives, robot joints', 'Beckhoff, Omron, servovariateurs, articulations de robots')],
      ['PROFIBUS DP', 'PI (Siemens)', L('RS-485 purple cable, up to 12 Mbit/s', 'RS-485 câble violet, jusqu\'à 12 Mbit/s'), L('cyclic I/O; still in many existing plants', 'E/S cycliques ; encore dans beaucoup d\'usines existantes'), L('older Siemens installations, process (PA)', 'anciennes installations Siemens, process (PA)')],
      ['CANopen', 'CiA', L('CAN bus, up to 1 Mbit/s (40 m)', 'bus CAN, jusqu\'à 1 Mbit/s (40 m)'), L('object dictionary, PDO/SDO; robust and cheap', 'dictionnaire d\'objets, PDO/SDO ; robuste et bon marché'), L('drives, mobile machines, medical, Schneider', 'variateurs, engins mobiles, médical, Schneider')],
      ['CC-Link IE', 'CLPA (Mitsubishi)', L('Gigabit Ethernet, TSN', 'Ethernet Gigabit, TSN'), L('fast cyclic I/O and motion', 'E/S cycliques rapides et axes'), L('Mitsubishi, Asian factories', 'Mitsubishi, usines asiatiques')],
      ['IO-Link', 'IEC 61131-9', L('point to point, 3-wire unshielded cable, 20 m', 'point à point, câble 3 fils non blindé, 20 m'), L('4.8 / 38.4 / 230.4 kbit/s: value + settings + diagnostics of one sensor', '4,8 / 38,4 / 230,4 kbit/s : valeur + réglages + diagnostic d\'un capteur'), L('smart sensors through an IO-Link master', 'capteurs intelligents via un maître IO-Link')],
      ['AS-Interface', 'AS-International', L('2-wire yellow flat cable: power and data', 'câble plat jaune 2 fils : énergie et données'), L('simple binary sensors and actuators, ≈ 5 ms', 'capteurs et actionneurs tout-ou-rien simples, ≈ 5 ms'), L('conveyors, packaging', 'convoyeurs, emballage')],
      ['OPC UA', 'OPC Foundation, IEC 62541', L('Ethernet, TCP, client/server or pub/sub', 'Ethernet, TCP, client/serveur ou pub/sub'), L('secure, self-describing data model; not for hard real-time', 'sécurisé, modèle de données auto-descriptif ; pas pour le temps réel dur'), L('PLC ↔ SCADA, MES, robots, cloud (Industry 4.0)', 'automate ↔ SCADA, MES, robots, cloud (Industrie 4.0)')],
      ['MQTT', 'OASIS', L('TCP over Ethernet / 4G, through a broker', 'TCP sur Ethernet / 4G, via un broker'), L('publish/subscribe, very light', 'publication/abonnement, très léger'), L('IIoT: sending data to the cloud and dashboards', 'IIoT : envoyer les données vers le cloud et des tableaux de bord')]
    ];
    const LEVELS = [
      ['4', L('ERP: the company (orders, stock)', 'ERP : l\'entreprise (commandes, stock)'), 'SAP, Odoo'],
      ['3', L('MES: the plant (production orders, traceability, OEE)', 'MES : l\'usine (ordres de fabrication, traçabilité, TRS)'), 'OPC UA, SQL, MQTT'],
      ['2', L('Supervision: SCADA and HMI screens, alarms, history', 'Supervision : SCADA et écrans IHM, alarmes, historique'), 'WinCC, Ignition, AVEVA, OPC UA'],
      ['1', L('Control: PLCs, robot and motion controllers', 'Commande : automates, contrôleurs de robots et d\'axes'), 'PROFINET, EtherNet/IP, EtherCAT'],
      ['0', L('Field: sensors, valves, drives, motors', 'Terrain : capteurs, distributeurs, variateurs, moteurs'), L('24 V wires, IO-Link, AS-i', 'fils 24 V, IO-Link, AS-i')]
    ];
    const LANGS = [
      ['LD', L('Ladder diagram', 'Langage à contacts (Ladder)'), L('Contacts and coils, like a relay schematic. The most used in the world, easy to troubleshoot online.', 'Des contacts et des bobines, comme un schéma à relais. Le plus utilisé au monde, facile à dépanner en ligne.')],
      ['FBD', L('Function block diagram', 'Blocs fonctionnels (FBD/LOGIGRAMME)'), L('Logic gates and blocks wired together (AND, OR, timers, PID). LOGO! is programmed like this.', 'Des portes logiques et des blocs reliés (ET, OU, temporisations, PID). Le LOGO! se programme ainsi.')],
      ['ST / SCL', L('Structured text', 'Texte structuré'), L('A Pascal-like language: IF, FOR, CASE. Best for calculations and recipes.', 'Un langage proche du Pascal : IF, FOR, CASE. Idéal pour les calculs et les recettes.')],
      ['SFC / Grafcet', L('Sequential function chart', 'Grafcet (diagramme fonctionnel en séquence)'), L('Steps and transitions: the language of sequences, taught everywhere in France (IEC 60848).', 'Des étapes et des transitions : le langage des séquences, enseigné partout en France (IEC 60848).')],
      ['IL', L('Instruction list', 'Liste d\'instructions'), L('Assembly-like, removed from the standard in 2013; still found in old programs.', 'Proche de l\'assembleur, retiré de la norme en 2013 ; encore dans d\'anciens programmes.')]
    ];
    const MORE = [
      [L('Safety', 'Sécurité'), L('A dangerous machine follows the Machinery Directive / Regulation: risk assessment, then safety functions rated PL a–e (ISO 13849-1) or SIL 1–3 (IEC 62061). Emergency stop by a safety relay or a safety PLC, drives stopped by STO (Safe Torque Off).', 'Une machine dangereuse suit la directive / le règlement Machines : analyse de risques, puis fonctions de sécurité notées PL a–e (ISO 13849-1) ou SIL 1–3 (IEC 62061). Arrêt d\'urgence par relais ou automate de sécurité, variateurs arrêtés par STO (Safe Torque Off).')],
      [L('Drives', 'Variateurs'), L('A frequency drive makes a 3-phase motor variable speed; a servo drive with an encoder makes it a precise axis (position, speed, torque). The PLC talks to them over the network.', 'Un variateur de fréquence rend un moteur triphasé à vitesse variable ; un servovariateur avec codeur en fait un axe précis (position, vitesse, couple). L\'automate leur parle par le réseau.')],
      [L('HMI and SCADA', 'IHM et SCADA'), L('The HMI is the screen of one machine; SCADA supervises a whole plant (alarms, trends, reports). Both read and write PLC variables, usually over OPC UA or the native protocol.', 'L\'IHM est l\'écran d\'une machine ; le SCADA supervise toute une usine (alarmes, courbes, rapports). Les deux lisent et écrivent les variables de l\'automate, souvent en OPC UA ou dans le protocole natif.')],
      [L('The scan cycle', 'Le cycle automate'), L('A PLC repeats forever: read all inputs → run the program → write all outputs, typically every 1–20 ms. An input shorter than one cycle can be missed: use a fast counter input.', 'Un automate répète sans fin : lire toutes les entrées → exécuter le programme → écrire toutes les sorties, typiquement toutes les 1 à 20 ms. Une impulsion plus courte qu\'un cycle peut être ratée : utilisez une entrée de comptage rapide.')],
      [L('Robots in the cell', 'Les robots dans la cellule'), L('A robot (FANUC, ABB, KUKA, Yaskawa, Stäubli, UR) has its own controller; the PLC drives the cell and exchanges with it signals and data over PROFINET or EtherNet/IP: "part ready", "program 3", "cycle done".', 'Un robot (FANUC, ABB, KUKA, Yaskawa, Stäubli, UR) a son propre contrôleur ; l\'automate pilote la cellule et échange avec lui des signaux et des données en PROFINET ou EtherNet/IP : « pièce prête », « programme 3 », « cycle fini ».')]
    ];
    const NP = panes.auto;
    const pName = (id) => (id && D.byId[id] ? `<button type="button" class="cp-link" data-sheet="${id}">${esc(tx(D.byId[id].n))}</button>` : '');
    NP.innerHTML = `<p class="cp-rlead">${L('A real machine is not one board: it is a PLC from a big brand, its 24 V field devices, drives, a screen, a safety relay, and networks to tie them together. Here is the map, with the parts you can open and wire on the bench.', 'Une vraie machine, ce n\'est pas une carte : c\'est un automate d\'une grande marque, ses appareils de terrain en 24 V, des variateurs, un écran, un relais de sécurité, et des réseaux pour relier le tout. Voici la carte, avec les composants que vous pouvez ouvrir et câbler sur le banc.')}</p>
      <h3>${L('The automation pyramid', 'La pyramide de l\'automatisation')}</h3>
      <ol class="cp-pyr">${LEVELS.map(([n, t, x]) => `<li style="--k:${n}"><b>${n}</b><span>${esc(t)}</span><small>${esc(x)}</small></li>`).join('')}</ol>
      <h3>${L('The PLC brands', 'Les marques d\'automates')}</h3>
      <div class="cp-tw"><table class="cp-tab"><thead><tr><th>${L('Brand', 'Marque')}</th><th>${L('From small to big', 'Du plus petit au plus gros')}</th><th>${L('Software', 'Logiciel')}</th><th>${L('Native networks', 'Réseaux natifs')}</th><th>${L('Addresses', 'Adresses')}</th></tr></thead>
      <tbody>${BRANDS.map(([b, c, r, sw, n, a, id]) => `<tr><td><strong>${esc(b)}</strong><br><small>${esc(c)}</small>${id ? '<br>' + pName(id) : ''}</td><td>${esc(r)}</td><td>${esc(sw)}</td><td>${esc(n)}</td><td><code>${esc(a)}</code></td></tr>`).join('')}</tbody></table></div>
      <p class="cp-rlead">${L('On the bench: the Siemens LOGO! 8 and S7-1200, the Schneider M221, the Allen-Bradley Micro850 and the Omron CP2E, with the terminals printed on them. Complete projects (tank, generator transfer, star-delta compressor) with Grafcet, ladder and simulation are on the <a href="automation.html">automation projects</a> page.', 'Sur le banc : les Siemens LOGO! 8 et S7-1200, le Schneider M221, l\'Allen-Bradley Micro850 et l\'Omron CP2E, avec les bornes imprimées dessus. Des projets complets (réservoir, inverseur de sources, compresseur étoile-triangle) avec Grafcet, ladder et simulation sont sur la page <a href="automation-fr.html">projets d\'automatisme</a>.')}
        <button type="button" class="btn" data-cat="plc">${L('See the PLCs', 'Voir les automates')}</button> <button type="button" class="btn" data-cat="net">${L('Drives, HMI, networks, safety', 'Variateurs, IHM, réseaux, sécurité')}</button></p>
      <h3>${L('Industrial networks and protocols', 'Réseaux et protocoles industriels')}</h3>
      <div class="cp-tw"><table class="cp-tab"><thead><tr><th>${L('Protocol', 'Protocole')}</th><th>${L('Physical layer', 'Support physique')}</th><th>${L('How it works, speed', 'Fonctionnement, vitesse')}</th><th>${L('Where you find it', 'Où on le trouve')}</th></tr></thead>
      <tbody>${NETS.map(([p, o, ph, how, wh]) => `<tr><td><strong>${esc(p)}</strong><br><small>${esc(o)}</small></td><td>${esc(ph)}</td><td>${esc(how)}</td><td>${esc(wh)}</td></tr>`).join('')}</tbody></table></div>
      <p class="cp-rlead">${L('Fieldbuses (PROFINET, EtherNet/IP, EtherCAT…) carry the I/O every few milliseconds; OPC UA and MQTT carry the data up to supervision and the cloud. The <a href="learn-comms.html">communication course</a> explains UART, CAN, RS-485 and Modbus frame by frame.', 'Les bus de terrain (PROFINET, EtherNet/IP, EtherCAT…) transportent les E/S toutes les quelques millisecondes ; OPC UA et MQTT remontent les données vers la supervision et le cloud. Le <a href="learn-comms-fr.html">cours de communication</a> explique UART, CAN, RS-485 et Modbus trame par trame.')}</p>
      <h3>${L('The five languages of IEC 61131-3', 'Les cinq langages de l\'IEC 61131-3')}</h3>
      <ol class="cp-rules">${LANGS.map(([a, t, d]) => `<li><strong>${esc(a)} — ${esc(t)}</strong><p>${esc(d)}</p></li>`).join('')}</ol>
      <h3>${L('Also part of automation', 'Fait aussi partie de l\'automatisme')}</h3>
      <ol class="cp-rules">${MORE.map(([t, d]) => `<li><strong>${esc(t)}</strong><p>${esc(d)}</p></li>`).join('')}</ol>
      <p class="cp-rlead"><button type="button" class="btn" data-go="bench">${L('Wire a real PLC on the bench', 'Câbler un vrai automate sur le banc')}</button></p>`;
    NP.addEventListener('click', (e) => {
      const c = e.target.closest('[data-cat]'), sh = e.target.closest('[data-sheet]');
      if (c) { cv.fam = 'ind'; cv.cat = c.dataset.cat; renderCatalogue(); go('catalogue'); }
      else if (sh) { show('catalogue'); openSheet(sh.dataset.sheet); }
      else if (e.target.closest('[data-go]')) { bench.load('s7motor'); go('bench'); }
    });

    // ------------------------------------------------------------------ 4. the rules of good wiring
    const RULES = [
      ['loop', L('Every circuit is a loop', 'Tout circuit est une boucle'), L('Current leaves the + of a supply, goes through the part and must come back to the − (GND, 0 V) of the same supply. No way back, no current: the part does nothing.', 'Le courant part du + d\'une alimentation, traverse le composant et doit revenir au − (GND, 0 V) de la même alimentation. Pas de chemin de retour, pas de courant : le composant ne fait rien.')],
      ['gnd', L('One common ground', 'Une masse commune'), L('A signal is a voltage measured from GND. A board and a module powered by different supplies must have their GNDs joined, or the signal means nothing: shaking servos, random readings.', 'Un signal est une tension mesurée par rapport à la GND. Une carte et un module alimentés par des alimentations différentes doivent avoir leurs GND reliées, sinon le signal ne veut rien dire : servos qui tremblent, lectures au hasard.')],
      ['volt', L('The right voltage', 'La bonne tension'), L('Each power input has a range (e.g. 4.5–5.5 V). Above, it burns; below, it resets. Logic too: an ESP32 or a Raspberry Pi is 3.3 V and a 5 V signal can destroy it. Use a level shifter or a divider.', 'Chaque entrée d\'alimentation a une plage (par ex. 4,5–5,5 V). Au-dessus, elle brûle ; en dessous, elle redémarre. La logique aussi : un ESP32 ou un Raspberry Pi est en 3,3 V et un signal 5 V peut le détruire. Utilisez un adaptateur de niveau ou un pont diviseur.')],
      ['amp', L('Count the current', 'Comptez le courant'), L('A pin gives 20 mA, the 5 V of a board a few hundred mA, a servo can pull 2.5 A and a drone motor 35 A. Add up what each supply feeds and choose one that is stronger.', 'Une broche donne 20 mA, le 5 V d\'une carte quelques centaines de mA, un servo peut tirer 2,5 A et un moteur de drone 35 A. Additionnez ce que chaque alimentation nourrit et choisissez-en une plus forte.')],
      ['motor', L('Never a motor on a pin', 'Jamais de moteur sur une broche'), L('A motor goes through a driver: an H-bridge (L298N, TB6612) for DC motors, a stepper driver (A4988) for steppers, an ESC for brushless motors. The board only sends the order.', 'Un moteur passe par un driver : un pont en H (L298N, TB6612) pour les moteurs CC, un driver pas à pas (A4988) pour les moteurs pas à pas, un ESC pour les brushless. La carte n\'envoie que l\'ordre.')],
      ['bus', L('Buses: crossed or straight', 'Les bus : croisés ou droits'), L('UART is crossed: TX → RX, RX ← TX. I²C and SPI are straight: SDA → SDA, SCL → SCL, MOSI → MOSI. Each I²C device needs a different address, each SPI device its own CS. CAN and RS-485: H to H, A to A.', 'L\'UART se croise : TX → RX, RX ← TX. L\'I²C et le SPI sont droits : SDA → SDA, SCL → SCL, MOSI → MOSI. Chaque appareil I²C a besoin d\'une adresse différente, chaque appareil SPI de son propre CS. CAN et RS-485 : H sur H, A sur A.')],
      ['protect', L('Protect and respect polarity', 'Protégez et respectez la polarité'), L('A fuse close to the battery, a capacitor on the motor supply, a resistor in series with each LED. LEDs and electrolytic capacitors have a direction.', 'Un fusible près de la batterie, un condensateur sur l\'alimentation des moteurs, une résistance en série avec chaque LED. Les LED et les condensateurs électrolytiques ont un sens.')],
      ['plc', L('Industrial 24 V', 'Le 24 V industriel'), L('European PLC inputs are sinking: they wait for +24 V from a PNP sensor or a contact, and their common goes to 0 V. A load goes between an output and 0 V; above 0.5 A, go through an interface relay or a contactor. A stop button is NC (fail-safe).', 'Les entrées d\'automate européennes sont de type sink : elles attendent +24 V d\'un capteur PNP ou d\'un contact, et leur commun va au 0 V. Une charge se met entre une sortie et le 0 V ; au-delà de 0,5 A, passez par un relais d\'interface ou un contacteur. Un bouton d\'arrêt est NF (sécurité positive).')],
      ['mains', L('Power and control apart', 'Puissance et commande séparées'), L('400 V and 230 V circuits are wired only by a qualified person, with breakers and earth. The emergency stop must cut the energy through a safety relay, not just inform the PLC.', 'Les circuits 400 V et 230 V sont câblés uniquement par une personne qualifiée, avec disjoncteurs et terre. L\'arrêt d\'urgence doit couper l\'énergie via un relais de sécurité, pas seulement prévenir l\'automate.')],
      ['air', L('Air is energy too', 'L\'air aussi est une énergie'), L('A cylinder is driven through a valve, never straight from the supply. Exhausts vent through silencers. Before working on a machine: shut off and vent the air, isolate the electricity.', 'Un vérin se commande à travers un distributeur, jamais directement depuis l\'alimentation. Les échappements s\'évacuent par des silencieux. Avant d\'intervenir sur une machine : coupez et purgez l\'air, consignez l\'électricité.')]
    ];
    panes.rules.innerHTML = `<p class="cp-rlead">${L('These are the rules a teacher checks first, and exactly what the wiring bench tests for every wire you draw.', 'Ce sont les règles qu\'un enseignant vérifie en premier, et exactement ce que le banc de câblage teste pour chaque fil que vous tirez.')}</p>
      <ol class="cp-rules">${RULES.map(([id, t, d]) => `<li><strong>${esc(t)}</strong><p>${esc(d)}</p></li>`).join('')}</ol>
      <p class="cp-rlead"><button type="button" class="btn" data-go="bench">${L('Practise on the wiring bench', 'S\'entraîner sur le banc de câblage')}</button></p>`;
    panes.rules.addEventListener('click', (e) => { if (e.target.closest('[data-go]')) go('bench'); });

    // ------------------------------------------------------------------ start: the tab of the address, or a part sheet (#part=uno)
    const fromHash = () => { const hs = location.hash.slice(1); if (hs.startsWith('part=')) { show('catalogue'); openSheet(hs.slice(5)); } else if (hs.startsWith('bench=') && D.EX.some((x) => x.id === hs.slice(6))) { bench.load(hs.slice(6)); show('bench'); } else show(hs || 'catalogue'); };
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
