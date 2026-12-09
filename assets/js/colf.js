/* Contributi INPS 2026 per colf, badanti e baby sitter (circolare INPS 9 del 3/2/2026).
   Fasce sulla retribuzione oraria effettiva, con il rateo di tredicesima: fino a 9,61 €, fino a 11,70 €, oltre.
   Sopra 24 ore settimanali si paga un importo fisso a ora, qualunque sia la paga.
   Tempo determinato: +1,4% di contributo addizionale (tabella a parte). In parentesi la quota del lavoratore.
   Senza CUAF: rapporto tra coniugi o parenti e affini entro il 3° grado conviventi, quando è ammesso.
   Contributi a carico del datore deducibili fino a 1.549,37 € l'anno (art. 10 c. 2 TUIR).
   Controllati il 9 dicembre 2026. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-colf')) return;
  var tipo = 'ind', paga = 'h', last = '';
  /* [fino a, contributo con CUAF, senza CUAF, quota lavoratore] */
  var T = {
    ind: [[9.61, 1.70, 1.71, 0.43], [11.70, 1.92, 1.93, 0.48], [Infinity, 2.34, 2.35, 0.59]],
    det: [[9.61, 1.82, 1.83, 0.43], [11.70, 2.05, 2.06, 0.48], [Infinity, 2.50, 2.51, 0.59]]
  };
  var OVER24 = { ind: [1.24, 1.25, 0.31], det: [1.32, 1.33, 0.31] };
  var DED = 1549.37;

  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }

  function compute(o) {
    var hourly = o.paga === 'm' ? o.amt * 12 / (52 * o.ore) : o.amt;
    var eff = C.round2(hourly * 13 / 12);
    var c, w, fascia;
    if (o.ore > 24) { var x = OVER24[o.tipo]; c = o.cuaf ? x[0] : x[1]; w = x[2]; fascia = 'oltre 24 ore settimanali'; }
    else {
      var row = T[o.tipo].filter(function (r) { return eff <= r[0]; })[0];
      c = o.cuaf ? row[1] : row[2]; w = row[3];
      fascia = row[0] === 9.61 ? 'paga fino a 9,61 € l’ora' : row[0] === 11.70 ? 'paga da 9,62 a 11,70 € l’ora' : 'paga oltre 11,70 € l’ora';
    }
    var hQ = o.ore * 13, q = C.round2(hQ * c), qw = C.round2(hQ * w), year = C.round2(q * 4), yw = C.round2(qw * 4), yd = C.round2(year - yw);
    var wage = C.round2(hourly * o.ore * 52), tred = C.round2(wage / 12), tfr = C.round2((wage + tred) / 13.5);
    return { hourly: hourly, eff: eff, c: c, w: w, fascia: fascia, hQ: hQ, q: q, qw: qw, year: year, yw: yw, yd: yd,
      wage: wage, tred: tred, tfr: tfr, cost: C.round2(wage + tred + tfr + yd), ded: Math.min(yd, DED) };
  }

  function fail(msg, f) {
    $('#err').textContent = msg;
    ['#amt-f', '#ore-f'].forEach(function (s) { $(s).classList.toggle('bad', s === f); });
    if (msg) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#r-note').textContent = ''; last = ''; }
  }

  function calc() {
    $('#amt-l').textContent = paga === 'h' ? 'Paga oraria lorda' : 'Paga mensile lorda';
    var ore = C.parse($('#ore').value), amt = C.parse($('#amt').value);
    if (!isFinite(ore) || ore <= 0 || ore > 60) return fail('Scrivi le ore settimanali, da 1 a 60.', '#ore-f');
    if (!isFinite(amt) || amt <= 0 || amt > (paga === 'h' ? 200 : 20000)) return fail(paga === 'h' ? 'Scrivi una paga oraria valida, per esempio 9,50.' : 'Scrivi una paga mensile valida, per esempio 1.200.', '#amt-f');
    fail('');
    var o = { tipo: tipo, paga: paga, ore: ore, amt: amt, cuaf: !$('#nocuaf').checked }, r = compute(o);
    var rows = [
      ['c2', 'Contributi del trimestre, ' + C.num(r.hQ, 0) + ' ore × ' + C.eur(r.c), r.q],
      ['c1', 'Di cui a carico del datore', C.round2(r.q - r.qw)],
      ['c3', 'Di cui da trattenere al lavoratore', r.qw],
      ['tot', 'Contributi in un anno', r.year],
      ['', 'Costo totale annuo stimato', r.cost]
    ];
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + C.eur(x[2]) + '</dd>'; }).join('');
    $('#r-big').textContent = C.eur(r.q);
    $('#b1').style.width = ((r.q - r.qw) / r.q * 100) + '%'; $('#b2').style.width = 0; $('#b3').style.width = (r.qw / r.q * 100) + '%';
    $('#r-say').textContent = 'Fascia: ' + r.fascia + ', contributo di ' + C.eur(r.c) + ' per ogni ora pagata. Ogni trimestre versi ' + C.eur(r.q) + ' con il bollettino pagoPA dell’INPS, di cui ' + C.eur(r.qw) + ' li trattieni dalla busta paga.';
    var n = ['Scadenze: entro il 10 aprile, 10 luglio, 10 ottobre e 10 gennaio per il trimestre appena chiuso.'];
    n.push('Il costo annuo comprende stipendio di 52 settimane con le ferie, tredicesima ' + C.eur(r.tred) + ', TFR ' + C.eur(r.tfr) + ' e i contributi a tuo carico. Non include vitto e alloggio.');
    n.push('Puoi dedurre dal tuo reddito i contributi a tuo carico fino a 1.549,37 € l’anno: per te sono ' + C.eur(r.ded) + '.');
    if (paga === 'm') n.push('Paga oraria equivalente: ' + C.eur(C.round2(r.hourly)) + ', con il rateo di tredicesima ' + C.eur(r.eff) + '.');
    $('#r-note').textContent = n.join(' ');

    last = rows.map(function (x) { return x[1] + ' ' + C.eur(x[2]); }).join(' · ');
    C.next('Ecco altri conti utili per chi assume in casa.', [
      { t: 'Quanto spetta di TFR?', d: 'Calcola il TFR alla fine del rapporto', u: '/calcolo-tfr/' },
      { t: 'Quanto vale la tredicesima?', d: 'Calcolo della tredicesima netta', u: '/calcolo-tredicesima/' },
      { t: 'Quante ore lavora davvero?', d: 'Somma le ore della settimana', u: '/calcolo-ore/' }]);
    C.state({ tipo: tipo === 'ind' ? '' : tipo, paga: paga === 'h' ? '' : 'm', imp: $('#amt').value.trim(), ore: $('#ore').value.trim(), cuaf: o.cuaf ? '' : 'no' });
  }

  C.group($('#tipo'), function (v) { tipo = v; calc(); });
  C.group($('#paga'), function (v) {
    var a = C.parse($('#amt').value), ore = C.parse($('#ore').value);
    if (isFinite(a) && isFinite(ore) && ore > 0) $('#amt').value = C.num(v === 'm' ? a * ore * 52 / 12 : a * 12 / (52 * ore), 2);
    paga = v; calc();
  });
  ['#amt', '#ore'].forEach(function (s) { $(s).addEventListener('input', calc); });
  $('#nocuaf').addEventListener('change', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var P = C.params();
  if (P.tipo === 'det') { tipo = 'det'; setPressed($('#tipo'), 'det'); }
  if (P.paga === 'm') { paga = 'm'; setPressed($('#paga'), 'm'); }
  if (P.imp) $('#amt').value = P.imp;
  if (P.ore) $('#ore').value = P.ore;
  if (P.cuaf === 'no') $('#nocuaf').checked = true;
  calc();
  window.CX.colf = { compute: compute };
})();
