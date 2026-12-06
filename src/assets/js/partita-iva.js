/* Tasse partita IVA 2026: forfettario o ordinario, a confronto.
   Forfettario (L. 190/2014, c. 54-89): reddito = ricavi × coefficiente, imposta sostitutiva 15% o 5% su reddito − contributi.
   Ordinario: reddito = ricavi − costi; reddito complessivo = reddito − contributi (art. 10 TUIR);
   IRPEF 23/33/43 (art. 11 TUIR, L. 199/2025); detrazione art. 13 c. 5 TUIR: 1.265 € fino a 5.500,
   500 + 765 × (28.000 − R)/22.500 fino a 28.000, 500 × (50.000 − R)/22.000 fino a 50.000; +50 € tra 11.000 e 17.000 (c. 5-ter).
   Addizionali regionali 2026 come in stipendio.js, comunale a scelta, dovute solo se l'IRPEF netta è positiva.
   INPS 2026 come in forfettario.js. Riduzione 35% artigiani e commercianti solo nel forfettario.
   Niente IRAP: persone fisiche esenti dal 2022 (L. 234/2021, art. 1 c. 8). Controllato il 6 dicembre 2026. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-pi')) return;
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
  var MIN = 18808, F1 = 56224, MAX = 122295;
  var ATT = [
    ['78', 78, 'Professionisti, consulenti, sanità, istruzione, finanza'],
    ['67', 67, 'Altre attività di servizi e artigiani'],
    ['86', 86, 'Costruzioni e attività immobiliari'],
    ['40c', 40, 'Commercio all’ingrosso e al dettaglio'],
    ['40r', 40, 'Alberghi, bar e ristoranti'],
    ['40a', 40, 'Industrie alimentari e delle bevande'],
    ['40s', 40, 'Commercio ambulante di alimenti'],
    ['54', 54, 'Commercio ambulante di altri prodotti'],
    ['62', 62, 'Intermediari del commercio (agenti)']
  ];
  var GEST = { gs: 'Gestione separata INPS', gs24: 'Gestione separata, già iscritto ad altra previdenza', art: 'Artigiani INPS', com: 'Commercianti INPS', cassa: 'Cassa professionale' };

  function r4(x) { return Math.round(x * 10000) / 10000; }
  function inps(g, red, o, forf) {
    red = Math.max(0, red);
    if (g === 'gs' || g === 'gs24') return Math.min(red, MAX) * (g === 'gs' ? 26.07 : 24) / 100;
    if (g === 'art' || g === 'com') {
      var a = g === 'art' ? 24 : 24.48, fix = g === 'art' ? 4521.36 : 4611.64, r = Math.min(red, MAX);
      var c = fix + Math.max(0, Math.min(r, F1) - MIN) * a / 100 + Math.max(0, r - F1) * (a + 1) / 100;
      return forf && o.rid ? c * 0.65 : c;
    }
    return red * o.cassa / 100;
  }
  function detAut(r) {
    var d;
    if (r <= 5500) d = 1265;
    else if (r <= 28000) d = 500 + 765 * r4((28000 - r) / 22500);
    else if (r <= 50000) d = 500 * r4((50000 - r) / 22000);
    else d = 0;
    if (r > 11000 && r <= 17000) d += 50;
    return d;
  }
  function forf(ric, costi, o) {
    var red = ric * o.coef / 100, c = inps(o.g, red, o, true), imp = Math.max(0, red - c), tax = imp * o.rate / 100;
    return { red: red, inps: c, imp: imp, tax: tax, add: 0, net: ric - costi - c - tax };
  }
  function ord(ric, costi, o) {
    var red = Math.max(0, ric - costi), c = inps(o.g, red, o, false), rc = Math.max(0, red - c);
    var lorda = brackets(rc, IRPEF), det = detAut(rc), irpef = Math.max(0, lorda - det);
    var add = irpef > 0 ? addReg(o.reg, rc) + rc * o.com / 100 : 0;
    return { red: red, inps: c, imp: rc, lorda: lorda, det: Math.min(det, lorda), tax: irpef, add: add, net: ric - costi - c - irpef - add };
  }
  /* costi oltre i quali l'ordinario rende di più: il vantaggio del forfettario cala al crescere dei costi */
  function soglia(ric, o) {
    var gap = function (k) { return forf(ric, k, o).net - ord(ric, k, o).net; };
    if (gap(0) <= 0) return 0;
    if (gap(ric) > 0) return null;
    var lo = 0, hi = ric;
    for (var i = 0; i < 50; i++) { var m = (lo + hi) / 2; if (gap(m) > 0) lo = m; else hi = m; }
    return hi;
  }

  var rate = '15', last = '';
  function fail(m) { $('#err').textContent = m; $('#ric-f').classList.toggle('bad', !!m); if (m) { $('#r-big').textContent = '–'; $('#cmp').innerHTML = ''; last = ''; } }
  function sync() {
    var g = $('#gest').value;
    $('#rid-w').hidden = !(g === 'art' || g === 'com');
    $('#cassa-w').hidden = g !== 'cassa';
  }
  function e(x) { return C.eur(x); }
  function calc() {
    sync();
    var ric = C.parse($('#ric').value), costi = $('#costi').value.trim() === '' ? 0 : C.parse($('#costi').value);
    var cassa = C.parse($('#cassa').value || '0'), com = C.parse($('#com').value || '0');
    if (!isFinite(ric) || ric <= 0 || ric > 1e7) return fail('Scrivi i ricavi o compensi dell’anno, per esempio 40.000.');
    if (!isFinite(costi) || costi < 0 || costi > ric) return fail('I costi devono essere un numero tra 0 e i ricavi.');
    if ($('#gest').value === 'cassa' && (!isFinite(cassa) || cassa < 0 || cassa > 50)) return fail('Scrivi l’aliquota della tua cassa, per esempio 16.');
    if (!isFinite(com) || com < 0 || com > 0.9) return fail('L’addizionale comunale va da 0 a 0,9%.');
    fail('');
    var at = ATT.filter(function (a) { return a[0] === $('#att').value; })[0];
    var o = { coef: at[1], g: $('#gest').value, rid: $('#rid').checked, cassa: cassa, rate: +rate, reg: $('#reg').value, com: com };
    var f = forf(ric, costi, o), d = ord(ric, costi, o), ok = ric <= 100000;
    var winF = ok && f.net >= d.net, diff = Math.abs(f.net - d.net);
    $('#r-k').textContent = !ok ? 'Sopra 100.000 € resta solo l’ordinario' : winF ? 'Ti conviene il forfettario' : 'Ti conviene l’ordinario';
    $('#r-big').textContent = ok ? '+' + C.eur(diff, 0) : C.eur(d.net, 0);
    $('#r-sub').textContent = ok ? 'di netto in più all’anno, circa ' + C.eur(diff / 12, 0) + ' al mese' : 'di netto annuo in regime ordinario';
    var gl = o.g === 'cassa' ? 'Cassa ' + C.pct(cassa) : o.g === 'gs' ? 'INPS 26,07%' : o.g === 'gs24' ? 'INPS 24%' : 'INPS ' + (o.g === 'art' ? 'artigiani' : 'commercianti');
    var R = [
      ['Ricavi', ric, ric],
      ['Costi reali', -costi, -costi],
      ['Reddito tassabile', f.red, d.red, 'Forfettario al ' + o.coef + '% dei ricavi, ordinario ricavi meno costi'],
      ['Contributi ' + gl + (o.rid && !$('#rid-w').hidden ? ' (forf. −35%)' : ''), -f.inps, -d.inps],
      ['Imponibile', f.imp, d.imp],
      ['Imposte, sostitutiva ' + rate + '% o IRPEF', -f.tax, -d.tax],
      ['Addizionali regionale e comunale', 0, -d.add],
      ['Netto annuo', f.net, d.net, '', 'tot'],
      ['Netto al mese', f.net / 12, d.net / 12, '', 'tot2']
    ];
    var wc = ok ? (winF ? 1 : 2) : 2;
    $('#cmp').innerHTML = '<table class="ctab"><thead><tr><th></th><th class="r' + (wc === 1 ? ' w' : '') + '">Forfettario</th><th class="r' + (wc === 2 ? ' w' : '') + '">Ordinario</th></tr></thead><tbody>' +
      R.map(function (r) { return '<tr' + (r[4] ? ' class="' + r[4] + '"' : '') + '><td>' + r[0] + '</td><td class="r' + (wc === 1 ? ' w' : '') + '">' + (ok ? e(r[1]) : '–') + '</td><td class="r' + (wc === 2 ? ' w' : '') + '">' + e(r[2]) + '</td></tr>'; }).join('') + '</tbody></table>';
    var s = ok ? soglia(ric, o) : null, say;
    if (!ok) say = 'Con più di 100.000 € di ricavi il forfettario non è possibile. In ordinario paghi ' + C.eur(d.inps, 0) + ' di contributi e ' + C.eur(d.tax + d.add, 0) + ' tra IRPEF e addizionali.';
    else if (s === null) say = 'Il forfettario resta più conveniente anche con costi pari ai ricavi.';
    else if (s === 0) say = 'L’ordinario conviene anche senza costi, di solito per via dei contributi o di un coefficiente alto.';
    else say = 'L’ordinario diventa più conveniente quando i costi superano ' + C.eur(s, 0) + ', cioè il ' + C.pct(s / ric * 100, 0) + ' dei ricavi. Tu ne hai ' + C.eur(costi, 0) + (costi > s ? ', sopra la soglia.' : ', sotto la soglia.');
    $('#r-say').textContent = say;
    var w = [];
    if (ric > 85000 && ok) w.push('Sopra 85.000 € resti forfettario per quest’anno ma dal prossimo passi all’ordinario.');
    if (o.g === 'cassa') w.push('Le casse prevedono contributi minimi e regole proprie: verifica con la tua.');
    w.push('Nell’ordinario non ho considerato detrazioni per familiari, spese o altri redditi, che possono ridurre l’IRPEF.');
    $('#r-note').textContent = w.join(' ');
    C.next('Hai scelto il regime? Questi calcoli vengono subito dopo.', [
      { t: 'Le tue tasse nel forfettario', d: 'Imposta, contributi e netto al mese', u: '/calcolo-forfettario/' + C.q({ ricavi: C.num(ric, 0), attivita: at[0] === '78' ? '' : at[0], aliquota: rate === '15' ? '' : rate }) },
      { t: 'Quanto mettere in fattura?', d: 'IVA, ritenuta, rivalsa o cassa', u: '/calcolo-fattura/' },
      { t: 'E se fossi dipendente?', d: 'Netto in busta paga con una RAL di ' + C.eur(ric, 0), u: '/calcolo-stipendio-netto/' + C.q({ imp: C.num(ric, 0) }) }]);
    last = 'Ricavi ' + C.eur(ric, 0) + ', costi ' + C.eur(costi, 0) + ' · Netto forfettario ' + (ok ? C.eur(f.net, 0) : 'n.d.') + ' · Netto ordinario ' + C.eur(d.net, 0);
    C.state({ ricavi: $('#ric').value.trim(), costi: costi ? $('#costi').value.trim() : '', attivita: at[0] === '78' ? '' : at[0], aliquota: rate === '15' ? '' : rate,
      gestione: o.g === 'gs' ? '' : o.g, riduzione: o.rid && !$('#rid-w').hidden ? 'si' : '', cassa: o.g === 'cassa' ? $('#cassa').value.trim() : '',
      regione: o.reg === 'Lombardia' ? '' : o.reg, comunale: $('#com').value.trim() === '0,8' ? '' : $('#com').value.trim() });
  }

  $('#att').innerHTML = ATT.map(function (a) { return '<option value="' + a[0] + '">' + a[2] + ' · ' + a[1] + '%</option>'; }).join('');
  $('#gest').innerHTML = Object.keys(GEST).map(function (k) { return '<option value="' + k + '">' + GEST[k] + '</option>'; }).join('');
  $('#reg').innerHTML = Object.keys(REG).map(function (k) { return '<option' + (k === 'Lombardia' ? ' selected' : '') + '>' + k + '</option>'; }).join('');
  C.group($('#rate'), function (v) { rate = v; calc(); });
  ['#ric', '#costi', '#cassa', '#com'].forEach(function (s) { $(s).addEventListener('input', calc); });
  ['#att', '#gest', '#rid', '#reg'].forEach(function (s) { $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (ev) { ev.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var P = C.params();
  if (P.ricavi) $('#ric').value = P.ricavi;
  if (P.costi) $('#costi').value = P.costi;
  if (P.attivita && ATT.some(function (a) { return a[0] === P.attivita; })) $('#att').value = P.attivita;
  if (P.aliquota === '5') { rate = '5'; $('#rate').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === '5')); }); }
  if (P.gestione && GEST[P.gestione]) $('#gest').value = P.gestione;
  if (P.riduzione) $('#rid').checked = true;
  if (P.cassa) $('#cassa').value = P.cassa;
  if (P.regione && REG[P.regione]) { $('#reg').value = P.regione; $('#more').open = true; }
  if (P.comunale) { $('#com').value = P.comunale; $('#more').open = true; }
  calc();
  window.CX.piva = { forf: forf, ord: ord, soglia: soglia };
})();
