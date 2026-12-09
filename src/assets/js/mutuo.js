/* Rata del mutuo con ammortamento alla francese: rata costante, interessi sul debito residuo.
   rata = C × i ÷ (1 − (1 + i)^−n), con i = TAN ÷ 12 e n = mesi. Al contrario: C = rata × (1 − (1 + i)^−n) ÷ i. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-mutuo')) return;
  var from = 'c', last = '';

  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function rata(cap, tan, anni) { var n = Math.round(anni * 12), i = tan / 1200; return i ? cap * i / (1 - Math.pow(1 + i, -n)) : cap / n; }
  function capitale(r, tan, anni) { var n = Math.round(anni * 12), i = tan / 1200; return i ? r * (1 - Math.pow(1 + i, -n)) / i : r * n; }
  function piano(cap, tan, anni) {
    var n = Math.round(anni * 12), i = tan / 1200, r = rata(cap, tan, anni), deb = cap, years = [], y = null;
    for (var k = 1; k <= n; k++) {
      var int = deb * i, q = r - int; deb = Math.max(0, deb - q);
      if (!y || (k - 1) % 12 === 0) { y = { a: Math.ceil(k / 12), cap: 0, int: 0, res: 0 }; years.push(y); }
      y.cap += q; y.int += int; y.res = deb;
    }
    return years;
  }

  function fail(msg, f) {
    $('#err').textContent = msg;
    ['#amt-f', '#tan-f', '#anni-f', '#red-f', '#val-f'].forEach(function (s) { $(s).classList.toggle('bad', s === f); });
    if (msg) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#r-note').textContent = ''; $('#piano').innerHTML = ''; last = ''; }
  }

  function calc() {
    $('#amt-l').textContent = from === 'c' ? 'Importo del mutuo' : 'Rata mensile che puoi pagare';
    var a = C.parse($('#amt').value), tan = C.parse($('#tan').value), anni = C.parse($('#anni').value);
    var red = $('#red').value.trim() ? C.parse($('#red').value) : 0, val = $('#val').value.trim() ? C.parse($('#val').value) : 0;
    if (!isFinite(a) || a <= 0 || a >= 1e9) return fail(from === 'c' ? 'Scrivi l’importo, per esempio 150.000.' : 'Scrivi la rata, per esempio 700.', '#amt-f');
    if (!isFinite(tan) || tan < 0 || tan > 30) return fail('Scrivi un tasso tra 0 e 30%, per esempio 3,2.', '#tan-f');
    if (!isFinite(anni) || anni < 1 || anni > 40) return fail('La durata va da 1 a 40 anni.', '#anni-f');
    if (!isFinite(red) || red < 0) return fail('Controlla il reddito.', '#red-f');
    if (!isFinite(val) || val < 0) return fail('Controlla il valore della casa.', '#val-f');
    fail('');
    var cap = from === 'c' ? C.round2(a) : C.round2(capitale(a, tan, anni)), r = C.round2(rata(cap, tan, anni)), n = Math.round(anni * 12);
    var tot = C.round2(r * n), int = C.round2(tot - cap);
    var rows = [['c1', 'Importo del mutuo', C.eur(cap)], ['c2', 'Interessi totali', C.eur(int)], ['tot', 'Totale da restituire', C.eur(tot)], ['', 'Numero di rate', C.num(n, 0)]];
    if (red) rows.push(['', 'Rata sul reddito netto', C.pct(r / red * 100, 1)]);
    if (val) rows.push(['', 'Mutuo sul valore della casa', C.pct(cap / val * 100, 1)]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + x[2] + '</dd>'; }).join('');
    $('#r-k').textContent = from === 'c' ? 'Rata mensile' : 'Puoi chiedere fino a';
    $('#r-big').textContent = C.eur(from === 'c' ? r : cap);
    $('#b1').style.width = (cap / tot * 100) + '%'; $('#b2').style.width = (int / tot * 100) + '%'; $('#b3').style.width = 0;

    $('#r-say').textContent = from === 'c'
      ? 'Per ' + C.eur(cap) + ' al ' + C.pct(tan) + ' in ' + C.num(anni, 0) + ' anni paghi ' + C.eur(r) + ' al mese. Alla fine avrai restituito ' + C.eur(tot) + ', di cui ' + C.eur(int) + ' di interessi.'
      : 'Con una rata di ' + C.eur(r) + ' al mese al ' + C.pct(tan) + ' per ' + C.num(anni, 0) + ' anni puoi chiedere circa ' + C.eur(cap) + '.';
    var notes = [];
    if (red) notes.push(r / red > 1 / 3 ? 'La rata supera un terzo del reddito netto: molte banche la considerano troppo alta.' : 'La rata resta entro un terzo del reddito netto, la soglia che molte banche usano come riferimento.');
    if (val) notes.push(cap / val > 0.8 ? 'Chiedi più dell’80% del valore della casa: di solito serve una garanzia in più, come quella del Fondo prima casa.' : 'Chiedi fino all’80% del valore della casa, la quota che le banche finanziano di solito.');
    notes.push('Il calcolo usa il TAN e non include spese di istruttoria, perizia, assicurazioni e imposta sostitutiva: per confrontare le offerte guarda il TAEG.');
    $('#r-note').textContent = notes.join(' ');

    var P = piano(cap, tan, anni);
    $('#piano').innerHTML = '<thead><tr><th>Anno</th><th class="r">Quota capitale</th><th class="r">Quota interessi</th><th class="r">Debito residuo</th></tr></thead><tbody>' +
      P.map(function (y) { return '<tr><td>' + y.a + '</td><td class="r">' + C.eur(y.cap) + '</td><td class="r">' + C.eur(y.int) + '</td><td class="r">' + C.eur(y.res) + '</td></tr>'; }).join('') + '</tbody>';
    $('#piano-c').textContent = 'Nel primo anno ' + C.pct(P[0].int / (P[0].int + P[0].cap) * 100, 0) + ' di quello che paghi sono interessi. Nell’ultimo anno solo ' + C.pct(P[P.length - 1].int / (P[P.length - 1].int + P[P.length - 1].cap) * 100, 0) + '.';

    last = (from === 'c' ? 'Rata ' + C.eur(r) : 'Importo ' + C.eur(cap)) + ' · ' + rows.map(function (x) { return x[1] + ' ' + x[2]; }).join(' · ');
    C.next('Prima di firmare, ecco altri conti utili.', [
      { t: 'Quanto guadagni davvero?', d: 'Stipendio netto dalla RAL', u: '/calcolo-stipendio-netto/' },
      { t: 'E se investissi la differenza?', d: 'Interesse composto e risparmio', u: '/calcolo-interessi/' },
      { t: 'Quanto pagherai di IMU?', d: 'Calcolo IMU per la seconda casa', u: '/calcolo-imu/' }]);
    C.state({ da: from === 'c' ? '' : 'r', imp: $('#amt').value.trim(), tan: $('#tan').value.trim(), anni: $('#anni').value.trim(), reddito: $('#red').value.trim(), valore: $('#val').value.trim() });
  }

  C.group($('#from'), function (v) {
    var a = C.parse($('#amt').value), tan = C.parse($('#tan').value), anni = C.parse($('#anni').value);
    if (isFinite(a) && isFinite(tan) && isFinite(anni) && anni >= 1) $('#amt').value = C.num(v === 'r' ? rata(a, tan, anni) : capitale(a, tan, anni), 0);
    from = v; C.range($('#amt'), v === 'r' ? 100 : 10000, v === 'r' ? 5000 : 1000000, v === 'r' ? 10 : 5000); calc();
  });
  ['#amt', '#tan', '#anni', '#red', '#val'].forEach(function (s) { $(s).addEventListener('input', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var Q = C.params();
  if (Q.da === 'r') { from = 'r'; setPressed($('#from'), 'r'); C.range($('#amt'), 100, 5000, 10); }
  ['imp:#amt', 'tan:#tan', 'anni:#anni', 'reddito:#red', 'valore:#val'].forEach(function (x) { var p = x.split(':'); if (Q[p[0]]) $(p[1]).value = Q[p[0]]; });
  calc();
  window.CX.mutuo = { rata: rata, capitale: capitale, piano: piano };
})();
