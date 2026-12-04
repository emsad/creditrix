/* Regime forfettario 2026 (L. 190/2014, art. 1 commi 54-89; L. 199/2025).
   Reddito = ricavi × coefficiente di redditività. Imponibile = reddito − contributi versati (dedotti per cassa:
   qui si usano quelli dell'anno). Imposta sostitutiva 15%, o 5% per i primi 5 anni di una nuova attività.
   INPS 2026: Gestione separata 26,07% (24% con altra copertura) fino al massimale 122.295 €.
   Artigiani e commercianti: minimale 18.808 € con contributo fisso 4.521,36 / 4.611,64 €; oltre, 24% / 24,48%
   fino a 56.224 €, poi 25% / 25,48%. Riduzione facoltativa del 35% per i forfettari. */
(function () {
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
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

  function inps(g, red, o) {
    var c = 0, fix = 0;
    if (g === 'gs' || g === 'gs24') c = Math.min(red, MAX) * (g === 'gs' ? 26.07 : 24) / 100;
    else if (g === 'art' || g === 'com') {
      var a = g === 'art' ? 24 : 24.48;
      fix = g === 'art' ? 4521.36 : 4611.64;
      var r = Math.min(red, MAX);
      c = fix + Math.max(0, Math.min(r, F1) - MIN) * a / 100 + Math.max(0, r - F1) * (a + 1) / 100;
      if (o.rid) { c *= 0.65; fix *= 0.65; }
    } else c = red * o.cassa / 100;
    return { tot: c, fix: fix };
  }
  function compute(ric, o) {
    var red = ric * o.coef / 100, p = inps(o.g, red, o);
    var imp = Math.max(0, red - p.tot), tax = imp * o.rate / 100;
    var net = ric - p.tot - tax - o.spese;
    return { ric: ric, red: red, inps: p.tot, fix: p.fix, imp: imp, tax: tax, net: net };
  }

  var rate = '15', last = '';
  function fail(m) { $('#err').textContent = m; $('#ric-f').classList.toggle('bad', !!m); if (m) { $('#r-big').textContent = '–'; last = ''; } }
  function sync() {
    var g = $('#gest').value;
    $('#rid-w').hidden = !(g === 'art' || g === 'com');
    $('#cassa-w').hidden = g !== 'cassa';
  }
  function calc() {
    sync();
    var ric = C.parse($('#ric').value), sp = $('#spese').value.trim() === '' ? 0 : C.parse($('#spese').value);
    var cassa = C.parse($('#cassa').value || '0');
    if (!isFinite(ric) || ric <= 0 || ric > 1e7) return fail('Scrivi i ricavi o compensi dell’anno, per esempio 40.000.');
    if (!isFinite(sp) || sp < 0) return fail('Le spese reali devono essere un numero, anche 0.');
    if ($('#gest').value === 'cassa' && (!isFinite(cassa) || cassa < 0 || cassa > 50)) return fail('Scrivi l’aliquota della tua cassa, per esempio 16.');
    fail('');
    var at = ATT.filter(function (a) { return a[0] === $('#att').value; })[0];
    var o = { coef: at[1], g: $('#gest').value, rid: $('#rid').checked, cassa: cassa, rate: +rate, spese: sp };
    var x = compute(ric, o);
    $('#r-big').textContent = C.eur(x.net, 0);
    var rows = [['c1', 'Ricavi o compensi', x.ric], ['', 'Reddito forfettario al ' + o.coef + '%', x.red],
      ['c3', (o.g === 'cassa' ? 'Contributi cassa ' + C.pct(cassa) : 'Contributi ' + GEST[o.g]) + (o.rid ? ', ridotti del 35%' : ''), -x.inps],
      ['', 'Reddito imponibile', x.imp], ['c3', 'Imposta sostitutiva ' + rate + '%', -x.tax]];
    if (sp) rows.push(['c3', 'Spese reali dell’attività', -sp]);
    rows.push(['tot', 'Netto annuo', x.net], ['tot', 'Netto al mese, su 12 mesi', x.net / 12]);
    $('#rows').innerHTML = rows.map(function (r) { return '<dt class="' + r[0] + '">' + r[1] + '</dt><dd>' + C.eur(r[2]) + '</dd>'; }).join('');
    var load = x.inps + x.tax;
    $('#b1').style.width = Math.max(0, x.net / ric * 100) + '%';
    $('#b3').style.width = Math.min(100, load / ric * 100) + '%';
    $('#r-say').textContent = 'Su ' + C.eur(ric, 0) + ' di ricavi paghi ' + C.eur(x.inps, 0) + ' di contributi e ' + C.eur(x.tax, 0) + ' di imposta. Tasse e contributi pesano il ' + C.pct(load / ric * 100, 1) + ' dei ricavi.';
    var w = [];
    if (ric > 100000) w.push('Sopra 100.000 € esci dal forfettario già da quest’anno: sulle fatture oltre la soglia devi applicare l’IVA.');
    else if (ric > 85000) w.push('Sopra 85.000 € resti forfettario per quest’anno ma dal prossimo passi al regime ordinario.');
    if (x.fix && x.red < MIN) w.push('Con il reddito sotto il minimale paghi comunque il contributo fisso di ' + C.eur(x.fix) + '.');
    w.push('Ho considerato deducibili i contributi dell’anno. In realtà si deducono quelli pagati nell’anno, spesso il saldo dell’anno prima.');
    $('#r-note').textContent = w.join(' ');
    C.next('Metti da parte circa ' + C.eur(load / 12, 0) + ' al mese per imposta e contributi, così a giugno e novembre non ti trovi scoperto.', [
      { t: 'Quanto mettere in fattura?', d: 'Fattura in forfettario con rivalsa o cassa e bollo', u: '/calcolo-fattura/' + C.q({ regime: 'forf', cassa: o.g === 'gs' || o.g === 'gs24' ? 'gs' : o.g === 'cassa' ? 'x' + cassa : 'none' }) },
      { t: 'E se fossi dipendente?', d: 'Netto in busta paga con una RAL di ' + C.eur(ric, 0), u: '/calcolo-stipendio-netto/' + C.q({ imp: C.num(ric, 0) }) },
      { t: 'Quanti giorni mancano alla scadenza?', d: 'Conta i giorni fino al 30 giugno o al 30 novembre', u: '/calcolo-giorni-tra-date/' }]);
    last = 'Ricavi ' + C.eur(ric, 0) + ' · Contributi ' + C.eur(x.inps, 0) + ' · Imposta ' + rate + '% ' + C.eur(x.tax, 0) + ' · Netto ' + C.eur(x.net, 0);
    C.state({ ricavi: $('#ric').value.trim(), attivita: at[0] === '78' ? '' : at[0], aliquota: rate === '15' ? '' : rate,
      gestione: o.g === 'gs' ? '' : o.g, riduzione: o.rid && !$('#rid-w').hidden ? 'si' : '', cassa: o.g === 'cassa' ? $('#cassa').value.trim() : '', spese: sp ? $('#spese').value.trim() : '' });
  }

  $('#att').innerHTML = ATT.map(function (a) { return '<option value="' + a[0] + '">' + a[2] + ' · ' + a[1] + '%</option>'; }).join('');
  $('#gest').innerHTML = Object.keys(GEST).map(function (k) { return '<option value="' + k + '">' + GEST[k] + '</option>'; }).join('');
  C.group($('#rate'), function (v) { rate = v; calc(); });
  ['#ric', '#spese', '#cassa'].forEach(function (s) { $(s).addEventListener('input', calc); });
  ['#att', '#gest', '#rid'].forEach(function (s) { $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var P = C.params();
  if (P.ricavi) $('#ric').value = P.ricavi;
  if (P.attivita && ATT.some(function (a) { return a[0] === P.attivita; })) $('#att').value = P.attivita;
  if (P.aliquota === '5') { rate = '5'; $('#rate').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === '5')); }); }
  if (P.gestione && GEST[P.gestione]) $('#gest').value = P.gestione;
  if (P.riduzione) $('#rid').checked = true;
  if (P.cassa) $('#cassa').value = P.cassa;
  if (P.spese) { $('#spese').value = P.spese; $('#more').open = true; }
  calc();
  window.CX.forfettario = { compute: compute };
})();
