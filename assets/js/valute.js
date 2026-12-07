/* Convertitore valute con i tassi di riferimento della BCE (via /api/cambi.php, cache sul server di creditrix.it). */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  var box = $('#calc-valute'); if (!box) return;
  var N = { EUR: 'Euro', USD: 'Dollaro USA', GBP: 'Sterlina britannica', CHF: 'Franco svizzero', JPY: 'Yen giapponese', CNY: 'Yuan cinese', CAD: 'Dollaro canadese', AUD: 'Dollaro australiano',
    NZD: 'Dollaro neozelandese', SEK: 'Corona svedese', NOK: 'Corona norvegese', DKK: 'Corona danese', PLN: 'Zloty polacco', CZK: 'Corona ceca', HUF: 'Fiorino ungherese', RON: 'Leu romeno',
    BGN: 'Lev bulgaro', ISK: 'Corona islandese', TRY: 'Lira turca', BRL: 'Real brasiliano', MXN: 'Peso messicano', INR: 'Rupia indiana', KRW: 'Won sudcoreano', HKD: 'Dollaro di Hong Kong',
    SGD: 'Dollaro di Singapore', THB: 'Baht thailandese', IDR: 'Rupia indonesiana', MYR: 'Ringgit malese', PHP: 'Peso filippino', ZAR: 'Rand sudafricano', ILS: 'Nuovo shekel israeliano' };
  var R = null, date = '', last = '';
  function opts(sel, def) {
    var keys = Object.keys(R).sort(function (a, b) { var o = ['EUR', 'USD', 'GBP', 'CHF', 'JPY']; var ia = o.indexOf(a), ib = o.indexOf(b); if (ia > -1 || ib > -1) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); return (N[a] || a).localeCompare(N[b] || b); });
    sel.innerHTML = keys.map(function (k) { return '<option value="' + k + '">' + k + ' · ' + (N[k] || k) + '</option>'; }).join('');
    sel.value = def;
  }
  function fmtDate(d) { var p = d.split('-'); return +p[2] + '/' + p[1] + '/' + p[0]; }
  function dec(x) { return x >= 100 ? 2 : x >= .01 ? 4 : 6; }
  function calc() {
    if (!R) return;
    var a = C.parse($('#amt').value), f = $('#from').value, t = $('#to').value;
    if (!(a >= 0)) { $('#err').textContent = 'Scrivi un importo.'; $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; last = ''; return; }
    $('#err').textContent = '';
    var rate = R[t] / R[f], res = a * rate;
    $('#r-big').textContent = C.num(res, res >= 1 ? 2 : 4) + ' ' + t;
    var rows = [['c1', '1 ' + f, C.num(rate, dec(rate)) + ' ' + t], ['c1', '1 ' + t, C.num(1 / rate, dec(1 / rate)) + ' ' + f], ['', 'Tasso BCE del', fmtDate(date)]];
    [10, 100, 1000].forEach(function (x) { rows.push(['', C.num(x, 0) + ' ' + f, C.num(x * rate, 2) + ' ' + t]); });
    $('#rows').innerHTML = rows.map(function (r) { return '<dt class="' + r[0] + '">' + r[1] + '</dt><dd>' + r[2] + '</dd>'; }).join('');
    $('#r-say').textContent = 'È il tasso di riferimento della Banca centrale europea, pubblicato nei giorni lavorativi verso le 16. Banche, carte e cambiavalute applicano commissioni e un tasso un po’ peggiore.';
    last = C.num(a, 2) + ' ' + f + ' = ' + C.num(res, 2) + ' ' + t + ' (BCE ' + fmtDate(date) + ')';
    C.state({ importo: $('#amt').value, da: f, a: t });
  }
  $('#swap').addEventListener('click', function () { var f = $('#from').value; $('#from').value = $('#to').value; $('#to').value = f; calc(); });
  $('#f').addEventListener('input', calc); $('#f').addEventListener('change', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  fetch('/api/cambi.php?h=' + new Date().toISOString().slice(0, 13).replace(/\D/g, '')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
    R = j.rates; R.EUR = 1; date = j.date;
    var P = C.params();
    opts($('#from'), R[P.da] ? P.da : box.getAttribute('data-from')); opts($('#to'), R[P.a] ? P.a : box.getAttribute('data-to'));
    if (P.importo) $('#amt').value = P.importo;
    var lr = $('#live-rate'); if (lr) { var x = R[box.getAttribute('data-to')] / R[box.getAttribute('data-from')]; lr.textContent = C.num(x, dec(x)); $('#live-date').textContent = fmtDate(date); }
    calc();
  }).catch(function () { $('#err').textContent = 'Non riesco a scaricare i tassi della BCE in questo momento. Riprova tra poco.'; });
})();
