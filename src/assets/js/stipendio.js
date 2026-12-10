/* Stipendio netto 2026, lavoratore dipendente del settore privato, anno intero.
   INPS 9,19% (apprendisti 5,84%) + 1% oltre 56.224 € (prima fascia pensionabile 2026).
   IRPEF 23/33/43 (L. 199/2025). Detrazione lavoro dipendente art. 13 TUIR, +65 € tra 25.000 e 35.000.
   Cuneo fiscale L. 207/2024 art. 1 c. 4-6: somma esente 7,1/5,3/4,8% fino a 20.000, ulteriore detrazione 1.000 € 20-32k a scalare fino a 40k.
   Trattamento integrativo 1.200 € fino a 15.000 se l'imposta lorda supera la detrazione lavoro meno 75 €.
   Detrazioni familiari art. 12 TUIR: coniuge e figli dai 21 ai 30 anni.
   Addizionali regionali 2026 dal Dipartimento delle Finanze (tabella money.it del 30/11/2026). Controllato il 4 dicembre 2026. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  var I = Infinity;
  /* [soglia, aliquota%] a scaglioni; special gestisce le regole particolari */
  var REG = {
    'Abruzzo': [[15000, 1.67], [28000, 1.67], [50000, 2.87], [I, 3.33]],
    'Basilicata': [[I, 1.23]],
    'Calabria': [[I, 1.73]],
    'Campania': [[15000, 1.73], [28000, 2.96], [50000, 3.20], [I, 3.33]],
    'Emilia-Romagna': [[15000, 1.33], [28000, 1.93], [50000, 2.78], [I, 3.33]],
    'Friuli Venezia Giulia': 'fvg',
    'Lazio': 'lazio',
    'Liguria': [[15000, 1.23], [28000, 1.23], [50000, 3.18], [I, 3.23]],
    'Lombardia': [[15000, 1.23], [28000, 1.58], [50000, 1.72], [I, 1.73]],
    'Marche': [[15000, 1.23], [28000, 1.53], [50000, 1.70], [I, 1.73]],
    'Molise': [[15000, 2.03], [28000, 2.23], [50000, 3.63], [I, 3.63]],
    'Piemonte': [[15000, 1.62], [28000, 2.68], [50000, 3.31], [I, 3.33]],
    'Provincia di Bolzano': 'bz',
    'Provincia di Trento': 'tn',
    'Puglia': [[15000, 1.33], [28000, 2.13], [50000, 3.23], [I, 3.33]],
    'Sardegna': [[I, 1.23]],
    'Sicilia': [[I, 1.23]],
    'Toscana': [[15000, 1.42], [28000, 1.43], [50000, 3.32], [I, 3.33]],
    'Umbria': 'umbria',
    "Valle d'Aosta": 'vda',
    'Veneto': [[I, 1.23]]
  };
  function brackets(x, B) { var t = 0, prev = 0; for (var i = 0; i < B.length; i++) { if (x > prev) t += (Math.min(x, B[i][0]) - prev) * B[i][1] / 100; prev = B[i][0]; } return t; }
  function addReg(name, r) {
    var b = REG[name];
    if (typeof b !== 'string') return brackets(r, b);
    if (b === 'fvg') return r * (r <= 15000 ? 0.70 : 1.23) / 100;
    if (b === 'vda') return r <= 15000 ? 0 : r * 1.23 / 100;
    if (b === 'lazio') return r <= 28000 ? r * 1.73 / 100 : brackets(r, [[15000, 1.73], [I, 3.33]]);
    if (b === 'umbria') return r <= 28000 ? r * 1.23 / 100 : Math.max(0, brackets(r, [[15000, 1.73], [28000, 3.02], [50000, 3.12], [I, 3.33]]) - (r <= 50000 ? 150 : 0));
    if (b === 'tn') return r <= 30000 ? 0 : brackets(r, [[50000, 1.23], [I, 1.73]]);
    if (b === 'bz') return Math.max(0, brackets(r, [[50000, 1.23], [I, 1.73]]) - (r <= 90000 ? 430.5 : 0));
    return 0;
  }
  var IRPEF = [[28000, 23], [50000, 33], [I, 43]];

  function detLavoro(r) {
    var d;
    if (r <= 15000) d = 1955;
    else if (r <= 28000) d = 1910 + 1190 * (28000 - r) / 13000;
    else if (r <= 50000) d = 1910 * (50000 - r) / 22000;
    else d = 0;
    if (r > 25000 && r <= 35000) d += 65;
    return d;
  }
  function detConiuge(r) {
    if (r <= 15000) return 800 - 110 * r / 15000;
    if (r <= 40000) {
      var x = 690;
      if (r > 29000 && r <= 29200) x += 10; else if (r > 29200 && r <= 34700) x += 20; else if (r > 34700 && r <= 35000) x += 30;
      else if (r > 35000 && r <= 35100) x += 20; else if (r > 35100 && r <= 35200) x += 10;
      return x;
    }
    if (r <= 80000) return 690 * (80000 - r) / 40000;
    return 0;
  }
  function detFigli(r, n, half) {
    if (!n) return 0;
    var base = 95000 + 15000 * (n - 1), q = (base - r) / base;
    if (q <= 0) return 0;
    return 950 * n * q * (half ? 0.5 : 1);
  }
  function cuneo(r) {
    if (r <= 8500) return [r * 0.071, 0];
    if (r <= 15000) return [r * 0.053, 0];
    if (r <= 20000) return [r * 0.048, 0];
    if (r <= 32000) return [0, 1000];
    if (r <= 40000) return [0, 1000 * (40000 - r) / 8000];
    return [0, 0];
  }

  function compute(ral, o) {
    var inps = ral * (o.appr ? 5.84 : 9.19) / 100 + (o.appr ? 0 : Math.max(0, Math.min(ral, 122295) - 56224) * 0.01);
    var r = ral - inps;
    var lorda = brackets(r, IRPEF);
    var dl = detLavoro(r), dc = o.con ? detConiuge(r) : 0, df = detFigli(r, o.figli, o.half), cu = cuneo(r);
    var detTot = dl + dc + df + cu[1];
    var netta = Math.max(0, lorda - detTot);
    var ti = r <= 15000 && lorda > dl - 75 ? 1200 : 0;
    var ar = netta > 0 ? addReg(o.reg, r) : 0, ac = netta > 0 ? r * o.com / 100 : 0;
    var net = ral - inps - netta - ar - ac + cu[0] + ti;
    return { ral: ral, inps: inps, r: r, lorda: lorda, dl: dl, dc: dc, df: df, ud: cu[1], netta: netta, bonus: cu[0], ti: ti, ar: ar, ac: ac, net: net };
  }
  function inverse(target, o) { /* netto annuo → RAL, ricerca per bisezione */
    var lo = 0, hi = 2e6;
    for (var i = 0; i < 80; i++) { var mid = (lo + hi) / 2; if (compute(mid, o).net < target) lo = mid; else hi = mid; }
    return compute(hi, o);
  }

  window.CX.tax = { REG: REG, addReg: addReg, brackets: brackets, IRPEF: IRPEF, detConiuge: detConiuge, detFigli: detFigli };
  if (!$('#calc-st')) return;
  var from = 'ral', last = '';
  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function fail(m, f) { $('#err').textContent = m; $('#amt-f').classList.toggle('bad', !!f); if (m) { $('#r-big').textContent = '–'; last = ''; } }

  function calc() {
    var a = C.parse($('#amt').value), mens = +$('#mens').value;
    var com = $('#com').value.trim() === '' ? 0 : C.parse($('#com').value);
    if (!isFinite(a) || a <= 0 || a > 1e7) return fail(from === 'ral' ? 'Scrivi una RAL valida, per esempio 30.000.' : 'Scrivi un netto mensile valido, per esempio 1.600.', true);
    if (!isFinite(com) || com < 0 || com > 1.2) return fail('L’addizionale comunale va da 0 a 0,8%, in pochi comuni fino a 1,2%.');
    var nf = C.parse($('#figli').value || '0');
    if (!isFinite(nf) || nf < 0 || nf > 15 || nf % 1) return fail('Scrivi il numero di figli a carico tra 21 e 30 anni, anche 0.');
    fail('');
    var o = { reg: $('#reg').value, com: com, appr: $('#appr').checked, con: $('#con').checked, figli: nf, half: $('#half').checked };
    var x = from === 'ral' ? compute(a, o) : inverse(a * mens, o);
    var m = x.net / mens;
    var tfrY = x.ral / 13.5 - x.ral * 0.005;
    C.next('Oltre allo stipendio ogni anno maturi circa ' + C.eur(tfrY, 0) + ' di TFR lordo.', [
      { t: 'Quanto TFR ho maturato?', d: 'TFR lordo e netto con la tua RAL e gli anni di lavoro', u: '/calcolo-tfr/' + C.q({ ral: C.num(x.ral, 0) }) },
      { t: 'E con la partita IVA?', d: 'Netto nel forfettario con ricavi di ' + C.eur(x.ral, 0), u: '/calcolo-forfettario/' + C.q({ ricavi: C.num(x.ral, 0) }) },
      { t: 'Ti hanno offerto un aumento?', d: 'Calcola la variazione percentuale', u: '/calcolo-percentuale/#calc-pc' }]);
    $('#r-k').textContent = from === 'ral' ? 'Stipendio netto al mese' : 'RAL necessaria';
    $('#r-big').textContent = from === 'ral' ? C.eur(m, 0) : C.eur(x.ral, 0);
    var rows = [['c1', 'Retribuzione annua lorda', x.ral], ['c3', 'Contributi INPS ' + (o.appr ? '5,84%' : '9,19%'), -x.inps], ['', 'Reddito imponibile', x.r],
      ['', 'IRPEF lorda', -x.lorda], ['', 'Detrazione lavoro dipendente', Math.min(x.dl, x.lorda)]];
    if (x.dc) rows.push(['', 'Detrazione coniuge', x.dc]);
    if (x.df) rows.push(['', 'Detrazione figli', x.df]);
    if (x.ud) rows.push(['', 'Ulteriore detrazione cuneo', x.ud]);
    rows.push(['c3', 'IRPEF netta', -x.netta], ['c3', 'Addizionale regionale', -x.ar], ['c3', 'Addizionale comunale', -x.ac]);
    if (x.bonus) rows.push(['c2', 'Bonus cuneo fiscale, esente', x.bonus]);
    if (x.ti) rows.push(['c2', 'Trattamento integrativo', x.ti]);
    rows.push(['tot', 'Netto annuo', x.net], ['tot', 'Netto al mese, ' + mens + ' mensilità', m]);
    $('#rows').innerHTML = rows.map(function (r) { return '<dt class="' + r[0] + '">' + r[1] + '</dt><dd>' + C.eur(r[2]) + '</dd>'; }).join('');
    var tax = x.inps + x.netta + x.ar + x.ac, base = x.ral + x.bonus + x.ti;
    $('#b1').style.width = (x.net / base * 100) + '%';
    $('#b3').style.width = (tax / base * 100) + '%';
    $('#r-say').textContent = from === 'ral'
      ? 'Con ' + C.eur(x.ral, 0) + ' lordi l’anno in ' + o.reg + ' ricevi circa ' + C.eur(x.net, 0) + ' netti, cioè ' + C.eur(m, 0) + ' al mese per ' + mens + ' mensilità. Tasse e contributi pesano il ' + C.pct((x.ral - x.net) / x.ral * 100, 1) + ' della RAL.'
      : 'Per avere ' + C.eur(a, 0) + ' netti al mese per ' + mens + ' mensilità serve una RAL di circa ' + C.eur(x.ral, 0) + '.';
    $('#r-note').textContent = 'Stima per un anno intero di lavoro senza altri redditi. Le addizionali sono trattenute in rate l’anno dopo. In busta paga gli importi del mese possono variare.';
    last = 'RAL ' + C.eur(x.ral, 0) + ' · Netto annuo ' + C.eur(x.net, 0) + ' · Netto mensile ' + C.eur(m, 0) + ' (' + mens + ' mensilità) · ' + o.reg;
    C.state({ da: from === 'ral' ? '' : 'netto', imp: $('#amt').value.trim(), mens: mens === 13 ? '' : mens, regione: o.reg === 'Lombardia' ? '' : o.reg, comunale: $('#com').value.trim(),
      apprendista: o.appr ? 'si' : '', coniuge: o.con ? 'si' : '', figli: nf || '', meta: o.half ? 'si' : '' });
  }

  $('#reg').innerHTML = Object.keys(REG).map(function (k) { return '<option' + (k === 'Lombardia' ? ' selected' : '') + '>' + k + '</option>'; }).join('');
  C.group($('#from'), function (v) {
    from = v; $('#amt-l').textContent = v === 'ral' ? 'Retribuzione annua lorda (RAL)' : 'Netto che vuoi ricevere ogni mese';
    $('#amt').value = v === 'ral' ? '30.000' : '1.600';
    if (v === 'ral') C.range($('#amt'), 10000, 150000, 500); else C.range($('#amt'), 800, 6000, 10);
    calc();
  });
  ['#amt', '#com', '#figli'].forEach(function (s) { $(s).addEventListener('input', calc); });
  ['#mens', '#reg', '#appr', '#con', '#half'].forEach(function (s) { $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var P = C.params();
  if (P.da === 'netto') { from = 'net'; C.range($('#amt'), 800, 6000, 10); setPressed($('#from'), 'net'); $('#amt-l').textContent = 'Netto che vuoi ricevere ogni mese'; }
  if (P.imp) $('#amt').value = P.imp;
  if (P.mens) $('#mens').value = P.mens;
  if (P.regione && REG[P.regione]) $('#reg').value = P.regione;
  if (P.comunale) $('#com').value = P.comunale;
  if (P.apprendista) $('#appr').checked = true;
  if (P.coniuge) $('#con').checked = true;
  if (P.figli) $('#figli').value = P.figli;
  if (P.meta) $('#half').checked = true;
  if (P.apprendista || P.coniuge || P.figli) $('#more').open = true;
  calc();
  window.CX.stipendio = { compute: compute, addReg: addReg };
})();
