// wiring.js — the wiring checker of Robotics Atlas (used by components.js, and later by the design workshop and the projects).
// It takes a board (parts placed on the bench and the wires between their pins) and finds what a teacher would see:
// short circuits, wrong voltages, overloaded supplies, missing grounds, 5 V on 3.3 V pins, TX on TX, I²C address conflicts,
// motors on logic pins, NPN sensors on PNP inputs, 400 V on 24 V, air on electricity... Pure logic, no page: it also runs in Node.
//   RA_WIRING.check(board, data) → { issues: [{ sev: 'err' | 'warn', msg: [en, fr], pins: [keys] }], S }
//   board = { parts: [{ iid, pid }], wires: [['iid.pin', 'iid.pin'], ...] }      data = RA_PARTS (components-data.js)
//   S: the helpers the exercise goals use (same, wired, powered, volt, fedBy, via, toPartIo, toPwm, shifted, motorOn, stepperOk, throughContact, motor3Ok)
(function (G) {
  const LOGIC = new Set(['io', 'in', 'out', 'pwmin', 'pwmout', 'tx', 'rx', 'sda', 'scl', 'mosi', 'miso', 'sck', 'cs']);
  const BUS = { tx: 'uart', rx: 'uart', sda: 'i2c', scl: 'i2c', mosi: 'spi', miso: 'spi', sck: 'spi', cs: 'spi', canh: 'can', canl: 'can', rsa: 'rs485', rsb: 'rs485' };
  const BUSNAME = { uart: 'UART', i2c: 'I²C', spi: 'SPI', can: 'CAN', rs485: 'RS-485' };
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const amps = (a) => (a < 1 ? Math.round(a * 1000) + ' mA' : f1(a) + ' A');
  const T = (en, fr) => [en, fr];
  const frn = (s) => s.replace(/(^|[^\w.])(\d+)\.(\d)(?!\d)/g, '$1$2,$3');   // not in terminal names such as I0.0, Q0.5 or Omron 100.00           // 3.3 V → 3,3 V in the French messages

  function uf(keys) {
    const p = {}; keys.forEach((k) => { p[k] = k; });
    const find = (k) => { while (p[k] !== k) { p[k] = p[p[k]]; k = p[k]; } return k; };
    return { find, join: (a, b) => { a = find(a); b = find(b); if (a !== b) p[a] = b; }, copy: () => { const q = uf(keys); keys.forEach((k) => q.join(k, find(k))); return q; } };
  }

  function check(board, data) {
    const L = (x) => (Array.isArray(x) ? x : [x, x]);
    const parts = {}, pins = {};
    board.parts.forEach((bp) => {
      const P = data.byId[bp.pid]; if (!P) return;
      parts[bp.iid] = { iid: bp.iid, P };
      P.pins.forEach((q) => { pins[bp.iid + '.' + q.id] = Object.assign({ key: bp.iid + '.' + q.id, iid: bp.iid, P }, q); });
    });
    const keys = Object.keys(pins);
    const wires = board.wires.filter((w) => pins[w[0]] && pins[w[1]] && w[0] !== w[1]);
    const wiredPins = new Set(); wires.forEach((w) => { wiredPins.add(w[0]); wiredPins.add(w[1]); });
    const partWired = new Set(); wiredPins.forEach((k) => partWired.add(pins[k].iid));

    // three levels of "connected": U1 the wires (and pins joined inside a part), U2 + fuses and closed contacts, U3 + resistors
    const U1 = uf(keys); wires.forEach((w) => U1.join(w[0], w[1]));
    const linkAll = (U, types) => Object.values(parts).forEach(({ iid, P }) => (P.links || []).forEach(([a, b, t]) => { if (types.includes(t)) U.join(iid + '.' + a, iid + '.' + b); }));
    linkAll(U1, ['same']);
    const U2 = U1.copy(); linkAll(U2, ['fuse', 'contact']);
    const U3 = U2.copy(); linkAll(U3, ['res']);
    const members = (U) => { const m = {}; keys.forEach((k) => { const r = U.find(k); (m[r] = m[r] || []).push(pins[k]); }); return m; };
    const M1 = members(U1), M2 = members(U2), M3 = members(U3);
    const net1 = (k) => M1[U1.find(k)], grp = (k) => M2[U2.find(k)], loose = (k) => M3[U3.find(k)];
    const name = (iid) => L(parts[iid].P.n);
    const pl = (k) => { const q = pins[k], lab = q.P.label && q.P.label[q.id]; return lab ? L(lab) : [q.id, q.id]; };
    const who = (k) => [name(pins[k].iid)[0] + ' ' + pl(k)[0], name(pins[k].iid)[1] + ' ' + pl(k)[1]];
    const issues = [];
    const seen = new Set();
    const add = (sev, en, fr, pinKeys, id) => { const tag = id || en; if (seen.has(tag)) return; seen.add(tag); issues.push({ sev, msg: [en, frn(fr)], pins: pinKeys || [] }); };

    // ---------------------------------------------------------------- which supplies are live, and the voltage of each group
    const isUsb = (iid) => !!parts[iid].P.usb;
    const vinsOf = (iid) => parts[iid].P.pins.filter((q) => q.k === 'vin').map((q) => iid + '.' + q.id);
    const live = new Set();
    const volt = (k) => { let v = 0; grp(k).forEach((q) => { if (live.has(q.key)) v = Math.max(v, srcV(q.key)); }); return v; };
    const srcV = (k) => { const q = pins[k]; if (q.k === 'plcout') return q.v; if (q.k === 'spnp') return volt(q.iid + '.BN'); return q.v; };
    for (let it = 0; it < 8; it++) {
      let changed = false;
      keys.forEach((k) => {
        const q = pins[k]; if (!['vout', 'plcout', 'spnp'].includes(q.k) || live.has(k)) return;
        let on;
        if (q.k === 'spnp') on = volt(q.iid + '.BN') >= 10;
        else if (isUsb(q.iid)) on = true;
        else if (q.sup) on = volt(q.iid + '.' + q.sup) >= pins[q.iid + '.' + q.sup].min - 0.01;   // outputs fed by their own supply (3L+, V0+…)
        else { const vs = vinsOf(q.iid); on = !vs.length || vs.some((vk) => volt(vk) >= pins[vk].min - 0.01 && !(q.P.id === 'l298n' && volt(vk) < 7)); }
        if (on) { live.add(k); changed = true; }
      });
      if (!changed) break;
    }
    const level = (q, x) => {                                    // a level written as a number, 'vcc' (the supply of the part) or 'pin:X'
      if (typeof x === 'number') return x;
      if (x === 'vcc') { const vk = vinsOf(q.iid)[0]; return vk ? volt(vk) : 0; }
      if (typeof x === 'string' && x.startsWith('pin:')) return volt(q.iid + '.' + x.slice(4));
      return 0;
    };

    // ---------------------------------------------------------------- 1. short circuits and supplies fighting each other
    const SRC = (q) => q.k === 'vout' || q.k === 'plcout' || q.k === 'spnp';
    Object.values(M2).forEach((g) => {
      const src = g.filter((q) => q.k === 'vout' && (live.has(q.key) || !isUsb(q.iid))), sw = g.filter((q) => q.k === 'plcout' || q.k === 'spnp'), gn = g.filter((q) => q.k === 'gnd');
      if ((src.length || sw.length) && gn.length) {
        const s = src[0] || sw[0], direct = net1(s.key).some((q) => q.k === 'gnd');
        if (sw.length && !src.length) add('err', `Short circuit: ${who(s.key)[0]} is tied to 0 V. When it switches on, it gives +24 V straight into 0 V.`, `Court-circuit : ${who(s.key)[1]} est relié au 0 V. Quand elle s'active, elle envoie +24 V directement dans le 0 V.`, [s.key, gn[0].key]);
        else if (direct) add('err', `Short circuit: ${who(s.key)[0]} is wired straight to ground (${who(gn[0].key)[0]}). Huge current, burnt wires or a dead supply.`, `Court-circuit : ${who(s.key)[1]} est relié directement à la masse (${who(gn[0].key)[1]}). Courant énorme, fils brûlés ou alimentation détruite.`, [s.key, gn[0].key]);
        else add('err', `Short circuit when the contact closes: ${who(s.key)[0]} reaches ground through a switch or a button.`, `Court-circuit quand le contact se ferme : ${who(s.key)[1]} rejoint la masse à travers un interrupteur ou un bouton.`, [s.key, gn[0].key]);
      }
      const vs = src.filter((q) => live.has(q.key));
      if (vs.length > 1) {
        const v0 = vs[0].v, diff = vs.find((q) => Math.abs(q.v - v0) > 0.2);
        if (diff) add('err', `Two supplies of different voltages are joined: ${who(vs[0].key)[0]} (${v0} V) and ${who(diff.key)[0]} (${diff.v} V). One pushes current into the other.`, `Deux alimentations de tensions différentes sont reliées : ${who(vs[0].key)[1]} (${v0} V) et ${who(diff.key)[1]} (${diff.v} V). L'une pousse du courant dans l'autre.`, [vs[0].key, diff.key]);
        else if (vs.filter((q) => !q.bi).length > 1) add('warn', `Two supplies in parallel: ${who(vs[0].key)[0]} and ${who(vs[1].key)[0]}. Use one supply for each rail.`, `Deux alimentations en parallèle : ${who(vs[0].key)[1]} et ${who(vs[1].key)[1]}. Une seule alimentation par rail.`, [vs[0].key, vs[1].key]);
      }
      const po = g.filter((q) => q.k === 'plcout');
      if (po.length && src.length) add('warn', `${who(po[0].key)[0]} is tied to a supply: it is always at +24 V, the program no longer controls it.`, `${who(po[0].key)[1]} est relié à une alimentation : elle est toujours à +24 V, le programme ne la commande plus.`, [po[0].key]);
    });

    // ---------------------------------------------------------------- 2. every powered input: right voltage, a ground back to its supply
    const draw = {}, busy = new Set();
    function load(srcKey) {                                       // current drawn from the group of a source
      let a = 0;
      grp(srcKey).forEach((q) => { if (q.iid !== pins[srcKey].iid || q.k === 'lp') a += pinDraw(q); });
      return a;
    }
    function pinDraw(q) {
      if (q.k === 'lp') return q.a || 0;
      if (q.k !== 'vin') return 0;
      if (draw[q.key] !== undefined) return draw[q.key];
      if (busy.has(q.key)) return q.a; busy.add(q.key);
      let a = q.a || 0;
      if (q.pass) {                                               // a driver: the motors and loads behind it are fed through it
        const coils = new Set();
        parts[q.iid].P.pins.forEach((o) => {
          const k = q.iid + '.' + o.id;
          if (o.k === 'mout' || o.k === 'ph3out') net1(k).forEach((m) => { if (m.k === 'mot' || m.k === 'ph3') a += (m.typ || m.a) / (m.k === 'mot' ? 2 : 1); });   // typical current, not the peak
          if (o.k === 'stA' || o.k === 'stB') net1(k).forEach((m) => { if ((m.k === 'coilA' || m.k === 'coilB') && !coils.has(m.iid + m.k)) { coils.add(m.iid + m.k); a += m.a; } });
          if (o.k === 'plcout' && live.has(k)) a += load(k);
        });
      }
      if (q.conv) { const ok = q.iid + '.' + q.conv.out, vin = volt(q.key) || 1, out = load(ok); a += q.conv.eff === 'lin' ? out : out * pins[ok].v / vin / q.conv.eff; }
      busy.delete(q.key); draw[q.key] = a; return a;
    }
    const gndOf = (iid) => new Set(parts[iid].P.pins.filter((q) => q.k === 'gnd' && !q.inCommon).map((q) => U2.find(iid + '.' + q.id)));
    keys.forEach((k) => {
      const q = pins[k]; if (q.k !== 'vin' || !partWired.has(q.iid) || (isUsb(q.iid) && !wiredPins.has(k))) return;   // a board on USB is powered by its USB port
      const v = volt(k), feeding = grp(k).filter((o) => live.has(o.key) && o.k === 'vout');
      if (!v) { if (wiredPins.has(k) || !vinsOf(q.iid).some((x) => volt(x))) { if (q.P.id !== 'uno' || !wiredPins.has(k)) add('warn', `${who(k)[0]} has no supply: ${name(q.iid)[0]} is not powered.`, `${who(k)[1]} n'a pas d'alimentation : ${name(q.iid)[1]} n'est pas alimenté.`, [k], 'nopow' + q.iid); } return; }
      if (v > q.max + 0.3) add('err', `Too much voltage: ${who(k)[0]} accepts ${q.min}–${q.max} V and receives ${f1(v)} V. It will be destroyed.`, `Tension trop forte : ${who(k)[1]} accepte ${q.min}–${q.max} V et reçoit ${f1(v)} V. Il sera détruit.`, [k, feeding[0] && feeding[0].key]);
      else if (v < q.min - 0.05) add('warn', `Not enough voltage: ${who(k)[0]} needs ${q.min}–${q.max} V and receives ${f1(v)} V. It may not work or reset.`, `Tension trop faible : ${who(k)[1]} demande ${q.min}–${q.max} V et reçoit ${f1(v)} V. Il risque de ne pas marcher ou de redémarrer.`, [k]);
      // the ground of this part must come back to the − of the supply that feeds it
      const mine = gndOf(q.iid);
      if (mine.size && feeding.length) {
        const theirs = new Set(); feeding.forEach((s) => gndOf(s.iid).forEach((x) => theirs.add(x)));
        if (theirs.size && ![...mine].some((x) => theirs.has(x))) add('err', `${name(q.iid)[0]} is fed by ${name(feeding[0].iid)[0]}, but its GND is not joined to the − of that supply: the current has no way back.`, `${name(q.iid)[1]} est alimenté par ${name(feeding[0].iid)[1]}, mais sa GND n'est pas reliée au − de cette alimentation : le courant n'a pas de chemin de retour.`, [k], 'gnd' + q.iid);
      }
    });
    // overloaded supplies
    keys.forEach((k) => {
      const q = pins[k]; if (q.k !== 'vout' || !live.has(k)) return;
      const cap = grp(k).filter((o) => o.k === 'vout' && live.has(o.key)).reduce((s, o) => s + o.a, 0), a = load(k);
      if (a > cap * 1.02) add('err', `Overload: ${who(k)[0]} can give ${amps(cap)}, the parts on it draw about ${amps(a)}. Expect resets, a hot regulator or a dead pin. Use a stronger supply.`, `Surcharge : ${who(k)[1]} peut donner ${amps(cap)}, les composants dessus tirent environ ${amps(a)}. Attendez-vous à des redémarrages, un régulateur brûlant ou une broche morte. Prenez une alimentation plus forte.`, [k], 'ovl' + U2.find(k));
    });

    // ---------------------------------------------------------------- 3. signals: common ground, logic levels, buses, PWM
    Object.values(M1).forEach((n) => {
      const sig = n.filter((q) => LOGIC.has(q.k));
      if (sig.length < 2 && !(sig.length && n.some((q) => q.k === 'vout' || q.k === 'vin' || q.k === 'gnd'))) return;
      // common ground between the parts that exchange this signal
      const ps = [...new Set(sig.map((q) => q.iid))];
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const a = gndOf(ps[i]), b = gndOf(ps[j]);
        if (a.size && b.size && ![...a].some((x) => b.has(x))) add('err', `No common ground between ${name(ps[i])[0]} and ${name(ps[j])[0]}: a signal is a voltage measured from GND, without a shared GND it means nothing. Join their GNDs.`, `Pas de masse commune entre ${name(ps[i])[1]} et ${name(ps[j])[1]} : un signal est une tension mesurée par rapport à la GND, sans GND partagée il ne veut rien dire. Reliez leurs GND.`, [sig[0].key], 'cg' + [ps[i], ps[j]].sort());
      }
      // logic levels: the highest voltage that can appear on this wire, against what each pin tolerates
      let vmax = 0, top = null;
      n.forEach((q) => {
        let l = 0;
        if (['out', 'tx', 'pwmout', 'miso', 'io'].includes(q.k) && q.lvl !== undefined) l = level(q, q.lvl);
        if ((q.k === 'sda' || q.k === 'scl' || q.k === 'io') && q.pull !== undefined) l = Math.max(l, level(q, q.pull));
        if (q.k === 'vout' && live.has(q.key)) l = q.v;
        if (q.k === 'vin') l = volt(q.key);
        if (l > vmax) { vmax = l; top = q; }
      });
      n.forEach((q) => {
        if (q.tol === undefined) return;
        const tol = level(q, q.tol);
        if (tol && vmax > tol + 0.05 && top && top.iid !== q.iid) add('err', `${vmax >= 4.5 && tol < 4 ? '5 V on a 3.3 V pin' : 'Voltage too high on a signal'}: ${who(q.key)[0]} accepts at most ${f1(tol)} V and receives ${f1(vmax)} V from ${who(top.key)[0]}. Use a level shifter or a voltage divider.`, `${vmax >= 4.5 && tol < 4 ? 'Du 5 V sur une broche 3,3 V' : 'Tension trop forte sur un signal'} : ${who(q.key)[1]} accepte au plus ${f1(tol)} V et reçoit ${f1(vmax)} V de ${who(top.key)[1]}. Utilisez un adaptateur de niveau ou un pont diviseur.`, [q.key, top.key], 'lvl' + q.key);
      });
      n.forEach((q) => {                                            // a HIGH that is too low to be read
        if (!q.vih || !['in', 'pwmin', 'rx'].includes(q.k)) return;
        let d = 0; n.forEach((o) => { if (o.iid !== q.iid && ['out', 'tx', 'pwmout', 'io'].includes(o.k) && o.lvl !== undefined) d = Math.max(d, level(o, o.lvl)); });
        if (d && d < q.vih) add('warn', `${who(q.key)[0]} needs at least ${f1(q.vih)} V to read HIGH and only gets ${f1(d)} V: it may not react.`, `${who(q.key)[1]} demande au moins ${f1(q.vih)} V pour lire un HAUT et ne reçoit que ${f1(d)} V : il risque de ne pas réagir.`, [q.key]);
      });
      // buses: the role of each pin (a board pin may carry a hardware bus, like A4 = SDA on the Uno)
      const role = (q) => (q.k === 'io' ? (q.shift ? 'any' : (q.alt && q.alt[0]) || (q.mux ? 'any' : 'io')) : q.k);   // a pin keeps the bus role of its default function
      const dev = n.filter((q) => BUS[q.k]), rs = n.map(role);
      const fams = new Set(n.map((q) => BUS[role(q)]).filter(Boolean));
      if (fams.size > 1) add('err', `Different buses mixed on one wire (${[...fams].map((x) => BUSNAME[x]).join(' + ')}): each bus needs its own pins.`, `Des bus différents mélangés sur un fil (${[...fams].map((x) => BUSNAME[x]).join(' + ')}) : chaque bus a besoin de ses propres broches.`, n.map((q) => q.key));
      const cnt = (r) => rs.filter((x) => x === r).length;
      const keysOf = (r) => n.filter((q) => role(q) === r).map((q) => q.key);
      if (cnt('tx') > 1) add('err', 'TX on TX: two transmitters face to face, nobody listens. Cross the wires: TX → RX and RX ← TX.', 'TX sur TX : deux émetteurs face à face, personne n\'écoute. Croisez les fils : TX → RX et RX ← TX.', keysOf('tx'));
      if (cnt('rx') > 1 && !cnt('tx') && !rs.includes('any')) add('err', 'RX on RX: two receivers face to face, nobody talks. Cross the wires: TX → RX and RX ← TX.', 'RX sur RX : deux récepteurs face à face, personne ne parle. Croisez les fils : TX → RX et RX ← TX.', keysOf('rx'));
      if (cnt('sda') && cnt('scl')) add('err', 'SDA and SCL are swapped or mixed: SDA goes to SDA, SCL to SCL.', 'SDA et SCL sont inversés ou mélangés : SDA va sur SDA, SCL sur SCL.', keysOf('sda').concat(keysOf('scl')));
      if (cnt('mosi') && cnt('miso')) add('err', 'MOSI and MISO are swapped: MOSI (Master Out) goes to MOSI (Slave In), MISO to MISO. Unlike UART, SPI is not crossed.', 'MOSI et MISO sont inversés : MOSI (sortie du maître) va sur MOSI (entrée de l\'esclave), MISO sur MISO. Contrairement à l\'UART, le SPI ne se croise pas.', keysOf('mosi').concat(keysOf('miso')));
      if (cnt('sck') && (cnt('mosi') || cnt('miso') || cnt('cs'))) add('err', 'The SPI clock (SCK) is mixed with a data or select line.', 'L\'horloge SPI (SCK) est mélangée avec une ligne de données ou de sélection.', keysOf('sck'));
      if (dev.filter((q) => q.k === 'cs').length > 1) add('err', 'Two SPI devices share the same chip-select (CS): they would both answer at once. Give each one its own CS pin.', 'Deux appareils SPI partagent la même sélection (CS) : ils répondraient en même temps. Donnez à chacun sa propre broche CS.', keysOf('cs'));
      if (cnt('canh') && cnt('canl')) add('err', 'CANH and CANL are swapped: CANH goes to CANH, CANL to CANL on every node.', 'CANH et CANL sont inversés : CANH va sur CANH, CANL sur CANL sur chaque nœud.', keysOf('canh'));
      if (cnt('rsa') && cnt('rsb')) add('err', 'RS-485 A and B are swapped: A goes to A, B to B.', 'A et B du RS-485 sont inversés : A va sur A, B sur B.', keysOf('rsa'));
      // an I²C device or a hardware UART must sit on the pins of the board that carry it
      const plain = n.filter((q) => q.k === 'io' && !q.mux && !q.shift);
      ['sda', 'scl'].forEach((r) => {
        if (!dev.some((q) => q.k === r) || !plain.length || plain.some((q) => (q.alt || []).includes(r))) return;
        const b = plain[0], hw = b.P.pins.find((o) => (o.alt || []).includes(r));
        add('err', `${r.toUpperCase()} must go to the hardware ${r.toUpperCase()} pin of ${name(b.iid)[0]}${hw ? ' (' + hw.id + ')' : ''}, not to ${b.id}.`, `${r.toUpperCase()} doit aller sur la broche ${r.toUpperCase()} matérielle de ${name(b.iid)[1]}${hw ? ' (' + hw.id + ')' : ''}, pas sur ${b.id}.`, [b.key]);
      });
      // addresses and pull-ups of an I²C bus
      const sdas = n.filter((q) => q.k === 'sda' && q.addr);
      const byAddr = {}; sdas.forEach((q) => { (byAddr[q.addr] = byAddr[q.addr] || []).push(q); });
      Object.entries(byAddr).forEach(([ad, qs]) => { if (qs.length > 1) add('err', `I²C address conflict: ${qs.map((q) => name(q.iid)[0]).join(' and ')} all answer at ${ad}. Change the address of one (a solder jumper or an ADDR pin).`, `Conflit d'adresse I²C : ${qs.map((q) => name(q.iid)[1]).join(' et ')} répondent tous à ${ad}. Changez l'adresse de l'un (pont à souder ou broche ADDR).`, qs.map((q) => q.key)); });
      if ((cnt('sda') || cnt('scl')) && n.some((q) => q.k === 'io' || q.k === 'sda' || q.k === 'scl') && n.filter((q) => BUS[q.k] === 'i2c').length && !n.some((q) => q.pull !== undefined)) add('warn', 'This I²C line has no pull-up resistor: add 4.7 kΩ to 3.3 V (many modules have them on board).', 'Cette ligne I²C n\'a pas de résistance de pull-up : ajoutez 4,7 kΩ vers 3,3 V (beaucoup de modules en ont déjà).', [n[0].key]);
      // servo and ESC signals need a PWM-capable pin
      n.filter((q) => q.k === 'pwmin').forEach((q) => {
        const bad = n.find((o) => o.k === 'io' && !o.pwm && !o.mux && !o.shift);
        if (bad && !n.some((o) => o.k === 'pwmout' || (o.k === 'io' && (o.pwm || o.mux)))) add('warn', `${who(q.key)[0]} needs a PWM signal, and ${bad.id} of ${name(bad.iid)[0]} has no hardware PWM. Use a pin marked ~.`, `${who(q.key)[1]} a besoin d'un signal PWM, et ${bad.id} de ${name(bad.iid)[1]} n'a pas de PWM matériel. Utilisez une broche marquée ~.`, [q.key, bad.key]);
      });
      // an input-only pin used as an output; the USB serial pins of the Uno
      // two pins of the same board on one wire: when one is HIGH and the other LOW, the board shorts itself
      const byPart = {}; n.filter((q) => q.k === 'io' && !q.shift).forEach((q) => { (byPart[q.iid] = byPart[q.iid] || []).push(q); });
      Object.values(byPart).forEach((qs) => { if (qs.length > 1) add('err', `Short circuit: ${qs.map((q) => q.id).join(' and ')} of ${name(qs[0].iid)[0]} are joined. As soon as one is HIGH (5 V) and the other LOW (0 V), current flows straight from one pin into the other and both can burn. One wire per pin.`, `Court-circuit : ${qs.map((q) => q.id).join(' et ')} de ${name(qs[0].iid)[1]} sont reliées. Dès que l'une est à l'état HAUT (5 V) et l'autre BAS (0 V), le courant passe directement d'une broche à l'autre et les deux peuvent griller. Un seul fil par broche.`, qs.map((q) => q.key), 'pp' + qs.map((q) => q.key).sort()); });
      // a pin wired straight to a supply or to ground: a short as soon as the program drives it the other way
      n.filter((q) => q.k === 'io' && !q.shift).forEach((q) => {
        const sup = n.find((o) => o.k === 'vout' && live.has(o.key)), gnd = n.find((o) => o.k === 'gnd');
        if (sup || gnd) add('err', `${who(q.key)[0]} is wired straight to ${sup ? who(sup.key)[0] : 'GND'}: if the program drives it ${sup ? 'LOW' : 'HIGH'}, it is a short circuit. Put a resistor, a LED with its resistor or a button in between.`, `${who(q.key)[1]} est reliée directement à ${sup ? who(sup.key)[1] : 'GND'} : si le programme la met à l'état ${sup ? 'BAS' : 'HAUT'}, c'est un court-circuit. Mettez une résistance, une LED avec sa résistance ou un bouton entre les deux.`, [q.key, (sup || gnd).key], 'pd' + q.key);
      });
      n.filter((q) => q.k === 'in' && q.P.usb).forEach((q) => { if (n.some((o) => o.iid !== q.iid && ['in', 'pwmin', 'rx'].includes(o.k))) add('err', `${who(q.key)[0]} is an input only: it cannot drive ${name(n.find((o) => o.iid !== q.iid && ['in', 'pwmin', 'rx'].includes(o.k)).iid)[0]}.`, `${who(q.key)[1]} est une entrée seulement : elle ne peut pas commander ${name(n.find((o) => o.iid !== q.iid && ['in', 'pwmin', 'rx'].includes(o.k)).iid)[1]}.`, [q.key]); });
      n.filter((q) => q.P.id === 'uno' && (q.id === 'D0' || q.id === 'D1')).forEach((q) => { if (!n.some((o) => o.k === 'tx' || o.k === 'rx')) add('warn', `${q.id} is the USB serial port of the Uno: anything on it can block uploads. Prefer another pin.`, `${q.id} est le port série USB de l'Uno : ce qui est dessus peut bloquer le téléversement. Préférez une autre broche.`, [q.key]); });
      // a logic pin tied straight to ground or to a supply that does not match
      if (n.some((q) => q.k === 'gnd') && n.some((q) => ['out', 'tx', 'pwmout', 'miso'].includes(q.k))) add('err', `An output is tied to GND: ${who(n.find((q) => ['out', 'tx', 'pwmout', 'miso'].includes(q.k)).key)[0]} is short-circuited each time it goes HIGH.`, `Une sortie est reliée à la GND : ${who(n.find((q) => ['out', 'tx', 'pwmout', 'miso'].includes(q.k)).key)[1]} est en court-circuit à chaque fois qu'elle passe à l'état HAUT.`, n.map((q) => q.key));
    });

    // ---------------------------------------------------------------- 4. motors
    keys.forEach((k) => {
      const q = pins[k]; if (!wiredPins.has(k) && !['mot', 'coilA', 'coilB', 'ph3'].includes(q.k)) return;
      const n = net1(k);
      if (q.k === 'mot' && wiredPins.has(k)) {
        if (n.some((o) => ['io', 'out', 'pwmout', 'in'].includes(o.k))) add('err', `A motor on a logic pin: ${name(q.iid)[0]} needs up to ${amps(q.stall)} and a pin gives 20–40 mA. The pin dies. Go through a motor driver (H-bridge).`, `Un moteur sur une broche logique : ${name(q.iid)[1]} demande jusqu'à ${amps(q.stall)} et une broche donne 20–40 mA. La broche meurt. Passez par un driver de moteur (pont en H).`, [k], 'motio' + q.iid);
        const other = q.P.pins.find((o) => o.k === 'mot' && o.id !== q.id), ok = q.iid + '.' + other.id;
        if (U1.find(k) === U1.find(ok)) add('err', `Both wires of ${name(q.iid)[0]} are on the same point: it will never turn.`, `Les deux fils de ${name(q.iid)[1]} sont sur le même point : il ne tournera jamais.`, [k, ok], 'motsame' + q.iid);
        const mo = n.find((o) => o.k === 'mout');
        if (mo) {
          if (q.a > mo.a) add('err', `${name(mo.iid)[0]} gives ${amps(mo.a)} per channel and ${name(q.iid)[0]} draws ${amps(q.a)}: the driver overheats.`, `${name(mo.iid)[1]} donne ${amps(mo.a)} par voie et ${name(q.iid)[1]} tire ${amps(q.a)} : le driver surchauffe.`, [k, mo.key], 'motA' + q.iid);
          const mo2 = net1(ok).find((o) => o.k === 'mout');
          if (mo2 && mo2.iid === mo.iid && mo2.ch !== mo.ch) add('err', `The two wires of ${name(q.iid)[0]} are on two different channels of the driver: each motor goes on the two outputs of one channel (OUT1/OUT2 or OUT3/OUT4).`, `Les deux fils de ${name(q.iid)[1]} sont sur deux voies différentes du driver : chaque moteur va sur les deux sorties d'une même voie (OUT1/OUT2 ou OUT3/OUT4).`, [k, ok], 'motch' + q.iid);
          if (!mo2 && wiredPins.has(ok)) add('warn', `Only one wire of ${name(q.iid)[0]} is on the driver: both go on the two outputs of one channel.`, `Un seul fil de ${name(q.iid)[1]} est sur le driver : les deux vont sur les deux sorties d'une même voie.`, [ok], 'mot1' + q.iid);
          const vm = parts[mo.iid].P.pins.find((o) => o.k === 'vin' && o.pass), vmv = vm ? volt(mo.iid + '.' + vm.id) - (mo.P.id === 'l298n' ? 2 : 0) : 0;
          if (q.vmax && vmv > q.vmax * 1.3) add('warn', `${name(q.iid)[0]} is made for ${q.vmax} V and gets about ${f1(vmv)} V: it will run hot and wear quickly. Limit the PWM or lower the supply.`, `${name(q.iid)[1]} est fait pour ${q.vmax} V et reçoit environ ${f1(vmv)} V : il va chauffer et s'user vite. Limitez le PWM ou baissez l'alimentation.`, [k], 'motV' + q.iid);
        } else if (grp(k).some((o) => o.k === 'vout')) add('warn', `${name(q.iid)[0]} is on the supply directly: full speed in one direction, the program cannot control it. Use a driver.`, `${name(q.iid)[1]} est directement sur l'alimentation : pleine vitesse dans un sens, le programme ne peut pas le commander. Utilisez un driver.`, [k], 'motdir' + q.iid);
      }
      if ((q.k === 'coilA' || q.k === 'coilB') && wiredPins.has(k)) {
        const st = n.find((o) => o.k === 'stA' || o.k === 'stB');
        if (!st) { if (n.length > 1) add('err', `A stepper coil must go to the outputs of a stepper driver (1A/1B or 2A/2B).`, `Une bobine de moteur pas à pas doit aller sur les sorties d'un driver pas à pas (1A/1B ou 2A/2B).`, [k], 'stno' + q.iid); return; }
        const mate = q.P.pins.find((o) => o.k === q.k && o.id !== q.id), mk = q.iid + '.' + mate.id, st2 = net1(mk).find((o) => o.k === 'stA' || o.k === 'stB');
        if (st2 && st2.k !== st.k) add('err', `The coils of ${name(q.iid)[0]} are mixed: the two wires of one coil must go to the same pair (1A/1B or 2A/2B). The motor will only vibrate.`, `Les bobines de ${name(q.iid)[1]} sont mélangées : les deux fils d'une bobine doivent aller sur la même paire (1A/1B ou 2A/2B). Le moteur va seulement vibrer.`, [k, mk], 'stmix' + q.iid);
        if (st2 && st2.key === st.key) add('err', `Both wires of one coil of ${name(q.iid)[0]} are on the same output.`, `Les deux fils d'une bobine de ${name(q.iid)[1]} sont sur la même sortie.`, [k, mk], 'stsame' + q.iid);
        if (q.a > st.a) add('warn', `${name(q.iid)[0]} wants ${amps(q.a)} per coil, ${name(st.iid)[0]} gives ${amps(st.a)} without cooling: set its current limit and add a heatsink.`, `${name(q.iid)[1]} veut ${amps(q.a)} par bobine, ${name(st.iid)[1]} donne ${amps(st.a)} sans refroidissement : réglez sa limite de courant et ajoutez un dissipateur.`, [k], 'stA' + q.iid);
      }
      if (q.k === 'ph3' && wiredPins.has(k)) {
        const e = n.find((o) => o.k === 'ph3out');
        if (!e) add('err', `A brushless motor only runs on an ESC output (three switched phases), not on ${who(n.find((o) => o.key !== k).key)[0]}.`, `Un moteur brushless ne tourne que sur une sortie d'ESC (trois phases commutées), pas sur ${who(n.find((o) => o.key !== k).key)[1]}.`, [k]);
        else if (n.filter((o) => o.k === 'ph3').length > 1) add('err', 'Two motors on one ESC output: each motor needs its own output.', 'Deux moteurs sur une sortie d\'ESC : chaque moteur a besoin de sa propre sortie.', [k]);
        else if (q.a > e.a) add('err', `${name(e.iid)[0]} gives ${amps(e.a)} per motor, ${name(q.iid)[0]} can draw ${amps(q.a)}.`, `${name(e.iid)[1]} donne ${amps(e.a)} par moteur, ${name(q.iid)[1]} peut tirer ${amps(q.a)}.`, [k]);
      }
    });
    // a driver output that goes to anything but a motor
    keys.forEach((k) => { const q = pins[k]; if (!['mout', 'stA', 'stB', 'ph3out'].includes(q.k) || !wiredPins.has(k)) return; const bad = net1(k).find((o) => o.key !== k && !['mot', 'coilA', 'coilB', 'ph3', 'mout', 'stA', 'stB', 'ph3out'].includes(o.k)); if (bad) add('err', `${who(k)[0]} is a motor output: it carries the motor current and the battery voltage, not a signal for ${who(bad.key)[0]}.`, `${who(k)[1]} est une sortie moteur : elle porte le courant du moteur et la tension de la batterie, pas un signal pour ${who(bad.key)[1]}.`, [k, bad.key]); });
    keys.forEach((k) => { const q = pins[k]; if (q.k === 'mout' && net1(k).filter((o) => o.k === 'mout').length > 1) add('err', 'Two driver outputs are joined: when they are at different levels it is a short circuit.', 'Deux sorties de driver sont reliées : quand elles sont à des niveaux différents, c\'est un court-circuit.', [k], 'moutmout'); });

    // ---------------------------------------------------------------- 5. loads (LED, lamps, coils, valves) and capacitors
    keys.forEach((k) => {
      const q = pins[k];
      if (q.k === 'lp') {
        const nk = q.iid + '.' + q.P.pins.find((o) => o.k === 'ln').id;
        if (!wiredPins.has(k) && !wiredPins.has(nk)) return;
        const lg = loose(k), sg = grp(k), srcs = lg.filter((o) => (SRC(o) && live.has(o.key)) || (o.k === 'io' && o.lvl !== undefined && !o.shift)), back = grp(nk);
        const hasRet = back.some((o) => o.k === 'gnd' || o.k === 'snpn' || o.k === 'io');
        const reversed = sg.some((o) => o.k === 'gnd') && back.some((o) => SRC(o) && live.has(o.key));
        if (reversed) { add(q.pol && !q.led ? 'err' : 'warn', q.led ? `The LED ${name(q.iid)[0]} is reversed: the anode (+, long leg) goes to the + side.` : `${name(q.iid)[0]} is wired backwards: ${q.pol ? 'its protection diode short-circuits the supply.' : 'swap + and −.'}`, q.led ? `La LED ${name(q.iid)[1]} est à l'envers : l'anode (+, patte longue) va côté +.` : `${name(q.iid)[1]} est câblé à l'envers : ${q.pol ? 'sa diode de protection court-circuite l\'alimentation.' : 'inversez + et −.'}`, [k, nk]); return; }
        if (!srcs.length) { if (wiredPins.has(k)) add('warn', `${who(k)[0]} is not fed: nothing will happen.`, `${who(k)[1]} n'est pas alimenté : il ne se passera rien.`, [k]); return; }
        const s = srcs[0], v = s.k === 'io' ? level(s, s.lvl) : srcV(s.key);
        if (q.led) {
          if (!sg.some((o) => o.k === 'res') && !back.some((o) => o.k === 'res')) add('err', `No resistor in series with the LED: nothing limits its current, the LED burns${s.k === 'io' ? ' and the pin may follow' : ''}. Add about 220 Ω.`, `Pas de résistance en série avec la LED : rien ne limite son courant, la LED grille${s.k === 'io' ? ' et la broche peut suivre' : ''}. Ajoutez environ 220 Ω.`, [k], 'ledR' + q.iid);
        } else {
          if (v > q.max + 0.5) add('err', `${name(q.iid)[0]} is made for ${q.min}–${q.max} V and receives ${f1(v)} V.`, `${name(q.iid)[1]} est fait pour ${q.min}–${q.max} V et reçoit ${f1(v)} V.`, [k]);
          else if (v < q.min - 0.2) add('warn', `${name(q.iid)[0]} needs ${q.min}–${q.max} V and only receives ${f1(v)} V: it will not switch.`, `${name(q.iid)[1]} demande ${q.min}–${q.max} V et ne reçoit que ${f1(v)} V : il ne commutera pas.`, [k]);
          if (s.k === 'io' && q.a > s.a) add('err', `${who(s.key)[0]} gives ${amps(s.a)} at most and ${name(q.iid)[0]} needs ${amps(q.a)}: use a relay module, a transistor or a driver.`, `${who(s.key)[1]} donne au plus ${amps(s.a)} et ${name(q.iid)[1]} demande ${amps(q.a)} : utilisez un module relais, un transistor ou un driver.`, [k, s.key]);
          if ((s.k === 'plcout' || s.k === 'spnp') && q.a > s.a) add('err', `${who(s.key)[0]} gives ${amps(s.a)} at most and ${name(q.iid)[0]} needs ${amps(q.a)}: go through an interface relay or a contactor.`, `${who(s.key)[1]} donne au plus ${amps(s.a)} et ${name(q.iid)[1]} demande ${amps(q.a)} : passez par un relais d'interface ou un contacteur.`, [k, s.key]);
        }
        if (!hasRet) add('warn', `The return (−) of ${name(q.iid)[0]} is not connected to 0 V: no current can flow.`, `Le retour (−) de ${name(q.iid)[1]} n'est pas relié au 0 V : aucun courant ne peut passer.`, [nk]);
      }
      if (q.k === 'cp') {
        const nk = q.iid + '.' + q.P.pins.find((o) => o.k === 'cn').id;
        const v1 = volt(k), v2 = volt(nk), g1 = grp(k).some((o) => o.k === 'gnd');
        if (g1 && v2) add('err', `The capacitor ${name(q.iid)[0]} is reversed: its − stripe goes to ground. Reversed, it heats and can burst.`, `Le condensateur ${name(q.iid)[1]} est à l'envers : sa bande − va à la masse. À l'envers, il chauffe et peut éclater.`, [k, nk]);
        else if (v1 > q.vmax) add('err', `The capacitor is rated ${q.vmax} V and sees ${f1(v1)} V: pick a higher voltage rating.`, `Le condensateur est prévu pour ${q.vmax} V et voit ${f1(v1)} V : prenez une tension nominale plus élevée.`, [k]);
      }
    });

    // ---------------------------------------------------------------- 6. industrial: PLC inputs, 3-wire sensors, 400 V, compressed air
    keys.forEach((k) => {
      const q = pins[k];
      if (q.k === 'plcin' && wiredPins.has(k)) {
        const g = grp(k), n = net1(k);
        if (g.some((o) => o.k === 'snpn')) add('err', `An NPN sensor on ${who(k)[0]}: this input waits for +24 V (PNP) and an NPN sensor gives 0 V. It will never switch on. Use a PNP sensor.`, `Un capteur NPN sur ${who(k)[1]} : cette entrée attend +24 V (PNP) et un capteur NPN donne 0 V. Elle ne s'allumera jamais. Utilisez un capteur PNP.`, [k]);
        else if (n.some((o) => o.k === 'vout')) add('warn', `${who(k)[0]} is wired straight to +24 V: it is always ON. Put a button, a contact or a sensor in between.`, `${who(k)[1]} est reliée directement au +24 V : elle est toujours à 1. Mettez un bouton, un contact ou un capteur entre les deux.`, [k]);
        else if (g.some((o) => o.k === 'gnd')) add('warn', `${who(k)[0]} is switched to 0 V: this (sinking) input only reacts to +24 V.`, `${who(k)[1]} est commutée vers le 0 V : cette entrée (type sink) ne réagit qu'au +24 V.`, [k]);
        else if (!g.some((o) => (o.k === 'vout' || o.k === 'spnp' || o.k === 'plcout'))) add('warn', `${who(k)[0]} is connected to nothing that can give +24 V.`, `${who(k)[1]} n'est reliée à rien qui puisse donner +24 V.`, [k]);
        const cm = q.com ? q.P.pins.find((o) => o.id === q.com) : q.P.pins.find((o) => o.inCommon);
        if (cm) { const ck = q.iid + '.' + cm.id; if (!grp(ck).some((o) => o.k === 'gnd' && !o.inCommon)) add('err', `The input common ${who(ck)[0]} is not on 0 V: the inputs have no reference and read nothing.`, `Le commun des entrées ${who(ck)[1]} n'est pas au 0 V : les entrées n'ont pas de référence et ne lisent rien.`, [ck], 'cm' + q.iid); }
      }
      if (q.k === 'plcout' && q.sup && wiredPins.has(k) && !live.has(k)) { const sk = q.iid + '.' + q.sup; add('warn', `The outputs of ${name(q.iid)[0]} have no supply: ${who(sk)[0]} must get +24 V (and its 0 V terminal 0 V). The program runs, the LEDs light up, but nothing comes out.`, `Les sorties de ${name(q.iid)[1]} n'ont pas d'alimentation : ${who(sk)[1]} doit recevoir +24 V (et sa borne 0 V le 0 V). Le programme tourne, les LED s'allument, mais rien ne sort.`, [sk], 'sup' + q.iid); }
      if (q.k === 'spnp' && wiredPins.has(k) && grp(k).some((o) => o.k === 'gnd')) add('err', `${who(k)[0]} is tied to 0 V: when it detects, its output is short-circuited.`, `${who(k)[1]} est reliée au 0 V : quand il détecte, sa sortie est en court-circuit.`, [k]);
      if (q.k === 'snpn' && wiredPins.has(k) && grp(k).some((o) => o.k === 'vout')) add('err', `${who(k)[0]} is tied to +24 V: when it detects, its output is short-circuited.`, `${who(k)[1]} est reliée au +24 V : quand il détecte, sa sortie est en court-circuit.`, [k]);
      if (q.k === 'mains' && wiredPins.has(k)) {
        const bad = grp(k).find((o) => o.k !== 'mains');
        if (bad) add('err', `DANGER: a 400 V power terminal (${who(k)[0]}) is joined to the low-voltage side (${who(bad.key)[0]}). Power and control are always separated.`, `DANGER : une borne de puissance 400 V (${who(k)[1]}) est reliée à la basse tension (${who(bad.key)[1]}). Puissance et commande sont toujours séparées.`, [k, bad.key]);
        if (net1(k).filter((o) => o.k === 'mains').length > 2 || (q.role === 't' && net1(k).filter((o) => o.role === 't').length > 1)) add('err', 'Two phases are joined: phase-to-phase short circuit at 400 V.', 'Deux phases sont reliées : court-circuit entre phases en 400 V.', [k], 'ph2');
      }
      if (q.k === 'mains' && q.role === 'motor') {
        const ph = q.P.pins.filter((o) => o.role === 'motor').map((o) => q.iid + '.' + o.id), on = ph.filter((x) => wiredPins.has(x));
        if (on.length && on.length < ph.length) add('err', `${name(q.iid)[0]} has a missing phase: it hums, does not start and burns. U, V and W must all be connected.`, `${name(q.iid)[1]} a une phase manquante : il ronfle, ne démarre pas et brûle. U, V et W doivent tous être raccordés.`, ph, 'ph1' + q.iid);
      }
      if (q.k === 'air' && wiredPins.has(k)) {
        const n = net1(k), bad = n.find((o) => o.k !== 'air');
        if (bad) add('err', `A compressed-air port (${who(k)[0]}) is connected to an electrical terminal (${who(bad.key)[0]}).`, `Un orifice d'air comprimé (${who(k)[1]}) est relié à une borne électrique (${who(bad.key)[1]}).`, [k, bad.key]);
        const roles = n.map((o) => o.role);
        if (q.role === 'cyl' && roles.includes('src')) add('warn', `A cylinder port fed straight from the air supply: it stays pushed, nothing controls it. Go through a valve.`, `Un orifice de vérin alimenté directement par l'air : il reste poussé, rien ne le commande. Passez par un distributeur.`, [k], 'cylsrc' + k);
        if (q.role === 'cyl' && n.filter((o) => o.role === 'cyl').length > 1) add('err', 'Two cylinder ports are joined: the piston has the same pressure on both sides and does not move.', 'Deux orifices de vérin sont reliés : le piston a la même pression des deux côtés et ne bouge pas.', [k], 'cyl2');
        if (q.role === 'R') add('warn', 'The exhaust (R/S) must vent to the air through a silencer, not be connected.', 'L\'échappement (R/S) doit s\'évacuer à l\'air libre à travers un silencieux, pas être raccordé.', [k]);
        if (q.role === 'A' && roles.includes('B')) add('err', 'Valve outputs A and B are joined: the cylinder cannot move.', 'Les sorties A et B du distributeur sont reliées : le vérin ne peut pas bouger.', [k]);
        if ((q.role === 'A' || q.role === 'B') && roles.includes('src')) add('err', `The air supply is connected to an output of the valve: it must go to P.`, `L'alimentation en air est reliée à une sortie du distributeur : elle doit aller sur P.`, [k]);
      }
      if (q.k === 'air' && q.role === 'P') {
        const P2 = q.P.pins.filter((o) => o.role === 'A' || o.role === 'B').some((o) => wiredPins.has(q.iid + '.' + o.id));
        if (P2 && !net1(k).some((o) => o.role === 'src')) add('warn', `${name(q.iid)[0]} has no air on P: connect the air supply to P.`, `${name(q.iid)[1]} n'a pas d'air sur P : reliez l'alimentation en air à P.`, [k]);
      }
      if (q.need && partWired.has(q.iid) && !wiredPins.has(k)) add('warn', `${who(k)[0]} is not connected: ${name(q.iid)[0]} stays asleep. Tie it HIGH (to VCC or a pin).`, `${who(k)[1]} n'est pas branchée : ${name(q.iid)[1]} reste endormi. Mettez-la à l'état HAUT (sur VCC ou une broche).`, [k]);
    });

    // ---------------------------------------------------------------- helpers for the goals of the exercises
    const kOf = (iid, id) => iid + '.' + id;
    const S = {
      same: (a, b) => !!(pins[a] && pins[b]) && U2.find(a) === U2.find(b),
      wired: (a, b) => !!(pins[a] && pins[b]) && U1.find(a) === U1.find(b),
      volt: (a) => (pins[a] ? Math.round(volt(a) * 10) / 10 : 0),
      powered: (a) => { const q = pins[a]; if (!q) return false; const v = volt(a); return v > 0 && (q.min === undefined || (v >= q.min - 0.05 && v <= q.max + 0.3)); },
      fedBy: (a, s) => S.same(a, s) && live.has(s),
      via: (a, b) => !!(pins[a] && pins[b]) && U3.find(a) === U3.find(b) && U2.find(a) !== U2.find(b),
      toPartIo: (a, iid) => !!pins[a] && net1(a).some((o) => o.iid === iid && o.k === 'io'),
      toPwm: (a, iid) => !!pins[a] && net1(a).some((o) => o.iid === iid && o.k === 'io' && (o.pwm || o.mux)),
      shifted: (mcu, devp) => { if (!pins[mcu] || !pins[devp]) return false; const lv = net1(mcu).find((o) => o.shift && o.id.startsWith('LV')); return !!lv && net1(lv.iid + '.' + lv.shift).some((o) => o.key === devp); },
      motorOn: (m, drv, ch) => { const ps = parts[m] ? parts[m].P.pins.filter((o) => o.k === 'mot').map((o) => kOf(m, o.id)) : []; const outs = ps.map((x) => net1(x).find((o) => o.k === 'mout' && o.iid === drv && o.ch === ch)); return ps.length === 2 && outs.every(Boolean) && outs[0].key !== outs[1].key; },
      stepperOk: (m, drv) => { if (!parts[m]) return false; const pk = (id) => net1(kOf(m, id)).find((o) => (o.k === 'stA' || o.k === 'stB') && o.iid === drv); const a1 = pk('A+'), a2 = pk('A-'), b1 = pk('B+'), b2 = pk('B-'); return !!(a1 && a2 && b1 && b2) && a1.k === a2.k && b1.k === b2.k && a1.k !== b1.k && a1.key !== a2.key && b1.key !== b2.key; },
      throughContact: (inp, src, c) => { if (!parts[c] || !pins[inp] || !pins[src]) return false; const cs = parts[c].P.pins.map((o) => kOf(c, o.id)); return cs.some((x, i) => U1.find(x) === U1.find(inp) && U1.find(cs[1 - i]) === U1.find(src)); },
      motor3Ok: (m, km) => { if (!parts[m]) return false; const ts = ['U', 'V', 'W'].map((id) => net1(kOf(m, id)).find((o) => o.role === 't' && o.iid === km)); return ts.every(Boolean) && new Set(ts.map((t) => t.key)).size === 3; }
    };
    const order = { err: 0, warn: 1 };
    issues.sort((a, b) => order[a.sev] - order[b.sev]);
    issues.forEach((i) => { i.pins = i.pins.filter(Boolean); });
    return { issues, S, wiredPins, live, volt: (k) => volt(k) };
  }

  const API = { check };
  G.RA_WIRING = API;
})(typeof window !== 'undefined' ? window : globalThis);
