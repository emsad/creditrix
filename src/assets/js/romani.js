/* Convertitore numeri romani: da arabo a romano e viceversa (1-3999, forma standard sottrattiva). Anche le date. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-romani')) return;
  var V = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  var RE = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/, last = '';
  function toR(n) { var out = '', parts = []; V.forEach(function (v) { while (n >= v[0]) { out += v[1]; n -= v[0]; parts.push(v); } }); return { r: out, parts: parts }; }
  function toN(s) { var n = 0, i = 0; V.forEach(function (v) { while (s.substr(i, v[1].length) === v[1]) { n += v[0]; i += v[1].length; } }); return n; }
  function groups(parts) { var g = []; parts.forEach(function (p) { var l = g[g.length - 1]; if (l && l[1] === p[1]) { l[0] += p[0]; l[2] += p[1]; } else g.push([p[0], p[1], p[1]]); }); return g; }
  function calc() {
    var raw = $('#q').value.trim().toUpperCase().replace(/\s+/g, ''), out = $('#rows'), big = $('#r-big');
    var fail = function (m) { $('#err').textContent = m; big.textContent = '–'; out.innerHTML = ''; $('#r-say').textContent = ''; last = ''; };
    if (!raw) return fail('Scrivi un numero o un numero romano.');
    var dm = raw.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{1,4})$/);
    if (dm) {
      var d = +dm[1], m = +dm[2], y = +dm[3];
      if (d < 1 || d > 31 || m < 1 || m > 12 || y < 1 || y > 3999) return fail('Controlla la data: giorno, mese e anno tra 1 e 3999.');
      var r = toR(d).r + '.' + toR(m).r + '.' + toR(y).r;
      $('#err').textContent = ''; big.textContent = r;
      out.innerHTML = '<dt class="c1">Giorno ' + d + '</dt><dd>' + toR(d).r + '</dd><dt class="c1">Mese ' + m + '</dt><dd>' + toR(m).r + '</dd><dt class="c1">Anno ' + y + '</dt><dd>' + toR(y).r + '</dd>';
      $('#r-say').textContent = 'Per un tatuaggio o un’incisione puoi separare con punti, trattini o spazi.';
      last = raw + ' = ' + r; C.state({ q: $('#q').value }); return;
    }
    var n, r2, isNum = /^\d+$/.test(raw);
    if (isNum) {
      n = parseInt(raw, 10);
      if (n < 1 || n > 3999) return fail('I numeri romani standard vanno da 1 a 3999. Lo zero non esiste.');
      r2 = toR(n);
    } else {
      if (!/^[IVXLCDM]+$/.test(raw)) return fail('Usa solo cifre oppure le lettere I, V, X, L, C, D, M.');
      if (!RE.test(raw)) {
        n = toN(raw); var ok = n > 0 && n < 4000 ? toR(n).r : '';
        var naive = 0; for (var i = 0; i < raw.length; i++) { var a = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }, x = a[raw[i]], y2 = a[raw[i + 1]] || 0; naive += x < y2 ? -x : x; }
        return fail(raw + ' non è scritto nella forma corretta.' + (naive > 0 && naive < 4000 ? ' Forse intendevi ' + toR(naive).r + ' = ' + naive + '.' : ''));
      }
      n = toN(raw); r2 = toR(n);
    }
    $('#err').textContent = '';
    big.textContent = isNum ? r2.r : C.num(n, 0).replace(/\./g, '');
    var g = groups(r2.parts);
    out.innerHTML = '<dt class="c1">' + (isNum ? 'Numero' : 'Romano') + '</dt><dd>' + (isNum ? n : r2.r) + '</dd>' + g.map(function (x) { return '<dt>' + x[2] + '</dt><dd>' + x[0] + '</dd>'; }).join('') + '<dt class="tot">' + (isNum ? 'In romano' : 'In cifre') + '</dt><dd>' + (isNum ? r2.r : n) + '</dd>';
    $('#r-say').textContent = g.map(function (x) { return x[2]; }).join(' + ') + ' = ' + g.map(function (x) { return x[0]; }).join(' + ') + ' = ' + n + '.';
    last = (isNum ? n + ' = ' + r2.r : r2.r + ' = ' + n);
    C.state({ q: $('#q').value });
  }
  $('#f').addEventListener('input', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params(); if (P.q) $('#q').value = P.q;
  calc();
  window.CX.romani = { toR: function (n) { return toR(n).r; }, toN: toN };
})();
