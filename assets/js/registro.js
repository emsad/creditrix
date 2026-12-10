/* Imposte sull'acquisto della casa (DPR 131/1986, Tariffa parte I art. 1 e nota II-bis; D.Lgs. 23/2011 art. 10).
   Da privato (o impresa in esenzione IVA): registro 9%, prima casa 2%, minimo 1.000 €; ipotecaria e catastale 50 € ciascuna.
   Base "prezzo-valore" (L. 266/2005 art. 1 c. 497) per persone fisiche: rendita × 1,05 × 110 prima casa, × 120 altre abitazioni (gruppi A e C esclusi A/10, C/1).
   Da impresa con IVA: IVA 4% prima casa, 10% altre abitazioni, 22% lusso (A/1, A/8, A/9); registro, ipotecaria e catastale 200 € ciascuna. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-reg')) return;
  var vend = 'p', last = '';
  function v(id) { var s = $(id).value.trim(); return s ? C.parse(s) : NaN; }

  function compute(o) {
    var prima = o.prima && !o.lusso, r = [];
    if (o.vend === 'p') {
      var base = o.rendita * 1.05 * (prima ? 110 : 120), aliq = prima ? 0.02 : 0.09;
      var reg = Math.max(1000, Math.round(base * aliq));
      r = [['Imposta di registro', reg, (prima ? '2%' : '9%') + ' del valore catastale' + (base * aliq < 1000 ? ', minimo 1.000 €' : '')], ['Imposta ipotecaria', 50, 'fissa'], ['Imposta catastale', 50, 'fissa']];
      return { base: base, righe: r, tot: reg + 100 };
    }
    var ia = prima ? 0.04 : o.lusso ? 0.22 : 0.10, iva = C.round2(o.prezzo * ia);
    r = [['IVA', iva, C.num(ia * 100, 0) + '% del prezzo'], ['Imposta di registro', 200, 'fissa'], ['Imposta ipotecaria', 200, 'fissa'], ['Imposta catastale', 200, 'fissa']];
    return { base: o.prezzo, righe: r, tot: C.round2(iva + 600), aliq: ia };
  }

  function calc() {
    document.querySelectorAll('[data-v-only]').forEach(function (g) { g.hidden = g.dataset.vOnly !== vend; });
    var lusso = $('#lusso').checked;
    $('#prima').disabled = lusso; $('#prima-w').classList.toggle('muted', lusso);
    var o = { vend: vend, prima: $('#prima').checked, lusso: lusso, rendita: v('#rendita'), prezzo: v('#prezzo') };
    var err = '', f = '';
    if (vend === 'p' && !(o.rendita > 0 && o.rendita < 1e6)) { err = 'Scrivi la rendita catastale della casa e delle pertinenze.'; f = '#rendita-f'; }
    if (vend === 'i' && !(o.prezzo > 0 && o.prezzo < 1e9)) { err = 'Scrivi il prezzo di acquisto.'; f = '#prezzo-f'; }
    $('#err').textContent = err;
    document.querySelectorAll('#f .fld').forEach(function (x) { x.classList.toggle('bad', '#' + x.id === f); });
    if (err) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; return; }
    var R = compute(o);
    $('#r-big').textContent = C.eur(R.tot);
    var rows = R.righe.map(function (x) { return ['', x[0] + '<small>' + x[2] + '</small>', C.eur(x[1])]; });
    if (vend === 'p') rows.unshift(['', 'Valore catastale<small>rendita × 1,05 × ' + (o.prima && !lusso ? '110' : '120') + '</small>', C.eur(R.base)]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '"><span>' + x[1] + '</span></dt><dd>' + x[2] + '</dd>'; }).join('');
    $('#r-say').textContent = (vend === 'p'
      ? 'Comprando da un privato paghi le imposte sul valore catastale, non sul prezzo: ' + C.eur(R.base) + '. '
      : 'Comprando da un’impresa che applica l’IVA paghi l’IVA sul prezzo e tre imposte fisse da 200 €. ') +
      'In totale le imposte sono ' + C.eur(R.tot) + '. Restano esclusi notaio, agenzia e spese del mutuo.';
    last = 'Imposte acquisto casa: ' + C.eur(R.tot) + ' · ' + R.righe.map(function (x) { return x[0] + ' ' + C.eur(x[1]); }).join(' · ');
    C.next('Comprando casa ti servono anche questi conti.', [
      { t: 'Quanto sarà la rata del mutuo?', d: 'Rata e piano di ammortamento', u: '/calcolo-mutuo/' },
      { t: 'Quanto pagherai di IMU?', d: 'Seconda casa e altri immobili', u: '/calcolo-imu/' },
      { t: 'Quanti metri quadri è la casa?', d: 'Somma delle stanze', u: '/calcolo-metri-quadri/' }]);
  }
  C.group($('#vend'), function (x) { vend = x; calc(); });
  document.querySelectorAll('#f input').forEach(function (i) { i.addEventListener(i.type === 'checkbox' ? 'change' : 'input', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  calc();
  window.CX.registro = compute;
})();
