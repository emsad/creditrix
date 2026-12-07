/* Calcolo superbollo (art. 23 c. 21 DL 98/2011, modificato dall'art. 16 c. 1 DL 201/2011):
   20 € per ogni kW oltre 185. Dopo 5, 10 e 15 anni dalla costruzione si paga il 60, 30 e 15%, dopo 20 anni niente.
   Gli anni si contano dal 1° gennaio dell'anno successivo a quello di costruzione. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-superbollo')) return;
  var CV = 0.73549875, last = '', unit = 'kw';
  var now = new Date().getFullYear();
  function pct(age) { return age > 20 ? 0 : age > 15 ? 15 : age > 10 ? 30 : age > 5 ? 60 : 100; }
  function calc() {
    var p = C.parse($('#pot').value), kw = unit === 'cv' ? p * CV : p, y = parseInt($('#anno').value, 10), py = parseInt($('#pay').value, 10);
    if (!(kw > 0) || !(y > 1900) || !(py >= y)) { $('#err').textContent = 'Inserisci potenza, anno di costruzione e anno di pagamento.'; $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; last = ''; return; }
    $('#err').textContent = '';
    kw = Math.round(kw * 100) / 100;
    var ex = Math.max(0, kw - 185), age = py - y, q = pct(age), rate = 20 * q / 100, amt = C.round2(ex * rate);
    $('#r-big').textContent = C.eur(amt);
    var R = [['c1', 'Superbollo ' + py, C.eur(amt)], ['', 'Potenza', C.num(kw, kw % 1 ? 2 : 0) + ' kW (' + C.num(kw / CV, 0) + ' CV)'], ['', 'kW oltre 185', C.num(ex, ex % 1 ? 2 : 0)],
      ['', 'Anni dalla costruzione', age + (age === 1 ? ' anno' : ' anni')], ['c2', 'Quota dovuta', q + '%, ' + C.eur(rate) + ' per kW']];
    if (q === 100 && ex > 0) { var nx = y + 6; R.push(['', 'Si riduce al 60% dal', String(nx)]); }
    $('#rows').innerHTML = R.map(function (r) { return '<dt class="' + r[0] + '">' + r[1] + '</dt><dd>' + r[2] + '</dd>'; }).join('');
    $('#r-say').textContent = ex <= 0 ? 'Con ' + C.num(kw, 0) + ' kW non superi la soglia di 185 kW: il superbollo non si paga.' : q === 0 ? 'Sono passati più di 20 anni dalla costruzione: il superbollo non si paga più.' : 'Lo paghi con il modello F24 Elide, codice tributo 3364, entro la scadenza del bollo auto. Al superbollo si aggiunge il bollo regionale.';
    last = 'Superbollo ' + py + ': ' + C.eur(amt) + ' (' + C.num(kw, 0) + ' kW, costruita nel ' + y + ')';
    C.state({ kw: unit === 'kw' ? $('#pot').value : '', cv: unit === 'cv' ? $('#pot').value : '', anno: y, pagamento: py });
  }
  C.group($('#unit'), function (v) {
    var p = C.parse($('#pot').value);
    if (p > 0 && v !== unit) $('#pot').value = C.num(v === 'cv' ? p / CV : p * CV, 0).replace(/\./g, '');
    unit = v; $('#u').textContent = v === 'cv' ? 'CV' : 'kW'; calc();
  });
  $('#pay').value = now; $('#pay').max = now + 1;
  $('#f').addEventListener('input', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (P.cv) { $('#unit [data-v=cv]').click(); $('#pot').value = P.cv; } else if (P.kw) $('#pot').value = P.kw;
  if (P.anno) $('#anno').value = P.anno; if (P.pagamento) $('#pay').value = P.pagamento;
  calc();
  window.CX.superbollo = { pct: pct };
})();
