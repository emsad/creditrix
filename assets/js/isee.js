/* Simulazione ISEE 2026 (DPCM 159/2013, testo vigente su Normattiva al 9/12/2026).
   ISR = redditi − 20% lavoro dipendente (max 3.000 a persona) − 20% pensione (max 1.000 a persona) − affitto (max 7.000 + 500 per figlio dal terzo).
   ISP = immobili (valore IMU − mutuo residuo; casa di abitazione: franchigia 52.500 + 2.500 per figlio dal terzo, poi 2/3 dell'eccedenza)
       + mobiliare − franchigia 6.000 + 2.000 per componente dopo il primo (max 10.000) + 1.000 per figlio dal terzo.
       Titoli di Stato, buoni e libretti postali esclusi fino a 50.000 € (art. 5 c. 4-bis).
   ISEE = (ISR + 20% ISP) ÷ scala (1; 1,57; 2,04; 2,46; 2,85; +0,35) + maggiorazioni allegato 1.
   ISEE per assegno unico, ADI, SFL, bonus nido e nuovi nati (L. 199/2025 art. 1 c. 208, messaggio INPS 102/2026):
   casa 91.500 € (120.000 nei capoluoghi di città metropolitana) + 2.500 per figlio dal secondo; figli 0,10 / 0,25 / 0,40 / 0,55.
   Valore IMU dalla rendita: rendita × 1,05 × 160 (abitazioni, categorie A tranne A/10, e C/2 C/6 C/7).
   Nessun dato va nell'URL: la pagina non salva lo stato. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-isee')) return;
  var casa = 'p', last = '';
  var SCALA = [0, 1, 1.57, 2.04, 2.46, 2.85];
  var IMU = 1.05 * 160;

  function v(id) { var s = $(id).value.trim(); return s ? C.parse(s) : 0; }
  function n(id) { var s = $(id).value.trim(); return s ? Math.round(C.parse(s)) : 0; }

  function compute(o, nuovo) {
    var f = o.figli;
    var sc = o.comp <= 5 ? SCALA[o.comp] : SCALA[5] + 0.35 * (o.comp - 5);
    var mf = nuovo ? (f >= 5 ? 0.55 : f === 4 ? 0.40 : f === 3 ? 0.25 : f === 2 ? 0.10 : 0)
                   : (f >= 5 ? 0.5 : f === 4 ? 0.35 : f === 3 ? 0.2 : 0);
    var mm = o.min ? (o.small ? 0.3 : 0.2) : 0, md = 0.5 * o.dis;
    var scala = sc + mf + mm + md;

    var frLav = Math.min(o.dip * 0.2, 3000 * Math.max(1, o.ndip)) * (o.dip > 0 ? 1 : 0);
    var frPen = Math.min(o.pen * 0.2, 1000 * Math.max(1, o.npen)) * (o.pen > 0 ? 1 : 0);
    var frAff = casa === 'a' ? Math.min(o.aff, 7000 + 500 * Math.max(0, f - 2)) : 0;
    var redditi = o.dip + o.pen + o.alt;
    var isr = Math.max(0, redditi - frLav - frPen - frAff);

    var soglia = nuovo ? (o.metro ? 120000 : 91500) + 2500 * Math.max(0, f - 1) : 52500 + 2500 * Math.max(0, f - 2);
    var casaNet = casa === 'p' ? Math.max(0, o.casaVal - o.mutuo) : 0;
    var casaIsp = casaNet > soglia ? (casaNet - soglia) * 2 / 3 : 0;
    var altri = Math.max(0, o.altriVal - o.altriMutuo);
    var frMob = Math.min(6000 + 2000 * (o.comp - 1), 10000) + 1000 * Math.max(0, f - 2);
    var mob = o.mob + Math.max(0, o.tit - 50000);
    var mobIsp = Math.max(0, mob - frMob);
    var isp = casaIsp + altri + mobIsp;
    var ise = isr + 0.2 * isp;
    return { scala: scala, isr: isr, isp: isp, ise: ise, isee: C.round2(ise / scala), soglia: soglia, casaNet: casaNet, casaIsp: casaIsp,
      frLav: frLav, frPen: frPen, frAff: frAff, frMob: frMob, mobIsp: mobIsp, altri: altri, redditi: redditi };
  }

  function fail(msg, f) {
    $('#err').textContent = msg;
    document.querySelectorAll('#f .fld').forEach(function (x) { x.classList.toggle('bad', '#' + x.id === f); });
    if (msg) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#r-note').textContent = ''; last = ''; }
  }

  function calc() {
    document.querySelectorAll('[data-casa]').forEach(function (g) { g.hidden = g.dataset.casa !== casa; });
    $('#small-w').hidden = !$('#min').checked;
    var o = { comp: n('#comp'), figli: n('#figli'), dis: n('#dis'), min: $('#min').checked, small: $('#small').checked, metro: $('#metro').checked,
      dip: v('#dip'), ndip: n('#ndip'), pen: v('#pen'), npen: n('#npen'), alt: v('#alt'), aff: v('#aff'),
      casaVal: v('#rend') * IMU, mutuo: v('#mutuo'), altriVal: v('#rend2') * IMU, altriMutuo: v('#mutuo2'), mob: v('#mob'), tit: v('#tit') };
    if (!(o.comp >= 1 && o.comp <= 20)) return fail('Scrivi quante persone ci sono nel nucleo, da 1 a 20.', '#comp-f');
    if (!(o.figli >= 0 && o.figli <= o.comp)) return fail('I figli non possono essere più dei componenti del nucleo.', '#figli-f');
    if (!(o.dis >= 0 && o.dis <= o.comp)) return fail('Controlla il numero di persone con disabilità.', '#dis-f');
    var bad = [['#dip', '#dip-f'], ['#pen', '#pen-f'], ['#alt', '#alt-f'], ['#aff', '#aff-f'], ['#rend', '#rend-f'], ['#mutuo', '#mutuo-f'], ['#rend2', '#rend2-f'], ['#mutuo2', '#mutuo2-f'], ['#mob', '#mob-f'], ['#tit', '#tit-f']]
      .filter(function (x) { var a = v(x[0]); return !isFinite(a) || a < 0; })[0];
    if (bad) return fail('Controlla questo importo: deve essere un numero positivo.', bad[1]);
    fail('');

    var A = compute(o, false), B = compute(o, true);
    $('#r-k').textContent = 'ISEE ordinario stimato';
    $('#r-big').textContent = C.eur(A.isee);
    var tot = A.isr + 0.2 * A.isp || 1;
    $('#b1').style.width = (A.isr / tot * 100) + '%'; $('#b2').style.width = (0.2 * A.isp / tot * 100) + '%'; $('#b3').style.width = 0;
    var rows = [
      ['tot', 'ISEE per assegno unico<small>vale anche per ADI, SFL, bonus nido e nuovi nati</small>', C.eur(B.isee)],
      ['c1', 'Redditi dopo le franchigie (ISR)', C.eur(A.isr)],
      ['c2', 'Patrimonio che conta (ISP)<small>nel calcolo entra per il 20%</small>', C.eur(A.isp)],
      ['', 'Situazione economica (ISE)', C.eur(A.ise)],
      ['', 'Scala di equivalenza' + (B.scala !== A.scala ? '<small>' + C.num(B.scala, 2) + ' per l’assegno unico</small>' : ''), C.num(A.scala, 2)]
    ];
    if (casa === 'p') rows.push(['', 'Casa nel patrimonio<small>soglia ' + C.eur(A.soglia) + '; per l’assegno unico soglia ' + C.eur(B.soglia) + (B.casaIsp !== A.casaIsp ? ', conta ' + C.eur(B.casaIsp) : '') + '</small>', C.eur(A.casaIsp)]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '"><span>' + x[1] + '</span></dt><dd>' + x[2] + '</dd>'; }).join('');

    var diff = A.isee - B.isee;
    $('#r-say').textContent = 'Con questi dati il tuo ISEE ordinario è circa ' + C.eur(A.isee) + '. ' +
      (diff > 0.5 ? 'Per assegno unico, assegno di inclusione e bonus nido scende a ' + C.eur(B.isee) + ', ' + C.eur(diff) + ' in meno grazie alle regole 2026.' : 'Per assegno unico e bonus il valore è lo stesso, perché le novità 2026 non cambiano nulla nel tuo caso.');
    $('#r-note').textContent = 'È una stima. L’ISEE ufficiale lo calcola l’INPS dalla DSU, con redditi di due anni prima e patrimoni al 31 dicembre dell’anno precedente. Non sono inclusi il reddito figurativo dei risparmi, gli assegni di mantenimento e le spese per disabili.';
    last = 'ISEE ordinario ' + C.eur(A.isee) + ' · ISEE per assegno unico ' + C.eur(B.isee) + ' · ISR ' + C.eur(A.isr) + ' · ISP ' + C.eur(A.isp) + ' · Scala ' + C.num(A.scala, 2);
    C.next('Con l’ISEE in mano, ecco altri conti utili.', [
      { t: 'Quanto prendi di stipendio netto?', d: 'Dalla RAL al netto in busta', u: '/calcolo-stipendio-netto/' },
      { t: 'Hai una colf o una badante?', d: 'Contributi INPS del trimestre', u: '/calcolo-contributi-colf/' },
      { t: 'Quanto pagherai di IMU?', d: 'Calcolo IMU dalla rendita', u: '/calcolo-imu/' }]);
  }

  C.group($('#casa'), function (x) { casa = x; calc(); });
  document.querySelectorAll('#f input').forEach(function (i) { i.addEventListener(i.type === 'checkbox' ? 'change' : 'input', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  calc();
  window.CX.isee = compute;
})();
