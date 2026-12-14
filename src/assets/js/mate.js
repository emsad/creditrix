/* Matematica: media ponderata e voto di laurea, proporzioni, radice quadrata e n-esima. Modo da #mate data-mode. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  var box = $('#mate'); if (!box) return;
  var mode = box.getAttribute('data-mode'), last = '';
  function rows(R) { $('#rows').innerHTML = R.map(function (r) { return '<dt class="' + (r[2] || '') + '">' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join(''); }
  function fmt(x, d) { if (!isFinite(x)) return '–'; var s = C.num(x, d === undefined ? 4 : d); return s.indexOf(',') > -1 ? s.replace(/0+$/, '').replace(/,$/, '') : s; }
  C.copyBtn($('#cp'), function () { return last; });

  if (mode === 'media') {
    var tb = $('#esami');
    var addRow = function (v, p) {
      var tr = document.createElement('div'); tr.className = 'line mrow';
      tr.innerHTML = '<div class="fld sm"><input class="mv" inputmode="decimal" value="' + (v || '') + '" aria-label="Voto" placeholder="Voto"></div><div class="fld sm"><input class="mp" inputmode="decimal" value="' + (p || '') + '" aria-label="Peso o CFU" placeholder="CFU"></div><button type="button" class="btn mx" aria-label="Togli">×</button>';
      tb.appendChild(tr);
    };
    var calc = function () {
      var sw = 0, s = 0, sa = 0, n = 0, L = $('#lode').value, out = [];
      tb.querySelectorAll('.mrow').forEach(function (r) {
        var raw = r.querySelector('.mv').value.trim().toLowerCase(), v = /l/.test(raw) ? parseFloat(L) : C.parse(raw), p = C.parse(r.querySelector('.mp').value);
        if (!(v >= 0)) return; if (!(p > 0)) p = 1;
        sw += p; s += v * p; sa += v; n++; out.push(v);
      });
      if (!n) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; last = ''; return; }
      var mp = s / sw, ma = sa / n, base = $('#scala').value === '30' ? mp * 110 / 30 : null;
      $('#r-big').textContent = fmt(mp, 2);
      var R = [['Media ponderata', fmt(mp, 2), 'c1'], ['Media aritmetica', fmt(ma, 2)], ['Esami o voti', n], ['Pesi totali', fmt(sw, 2)]];
      var T = $('#tesi');
      if (T && base !== null) {
        var tp = C.parse(T.value), bp = C.parse($('#bonus').value); if (!(tp >= 0)) tp = 0; if (!(bp >= 0)) bp = 0;
        var fin = base + tp + bp, fr = Math.round(fin);
        $('#r-big').textContent = (fr > 110 ? '110' : fr) + '/110';
        R = [['Media ponderata', fmt(mp, 2), 'c1'], ['Voto di partenza', fmt(base, 2)], ['Punti tesi', '+ ' + fmt(tp, 2)], ['Punti bonus', '+ ' + fmt(bp, 2)], ['Totale', fmt(fin, 2), 'tot'], ['Voto di laurea', (fr > 110 ? '110' : fr) + '/110' + (fin >= 110.5 ? ', puoi puntare alla lode' : '')]];
        rows(R);
        $('#r-say').textContent = 'Parti da ' + fmt(base, 2) + ' (media ' + fmt(mp, 2) + ' × 110 / 30), aggiungi ' + fmt(tp + bp, 2) + ' punti e arrivi a ' + fmt(fin, 2) + '. ' + (fin >= 110.5 ? 'Superi 110: la lode la decide la commissione secondo il regolamento del tuo ateneo.' : fr >= 110 ? 'Arrivi a 110.' : 'Per arrivare a 110 ti mancano ' + fmt(Math.max(0, 109.5 - fin), 2) + ' punti.');
        last = 'Voto di laurea stimato ' + (fr > 110 ? 110 : fr) + '/110 (media ' + fmt(mp, 2) + ', partenza ' + fmt(base, 2) + ', +' + fmt(tp + bp, 2) + ' punti)';
        return;
      }
      if (base !== null) R.push(['Voto di partenza in 110', fmt(base, 2), 'tot'], ['Arrotondato', Math.round(base) + '/110']);
      rows(R);
      $('#r-say').textContent = base !== null ? 'Il voto di partenza è la media ponderata × 110 / 30. Alla discussione la commissione aggiunge i punti della tesi secondo il regolamento del tuo corso.' : 'La media ponderata pesa ogni voto per il suo peso.';
      last = 'Media ponderata ' + fmt(mp, 2) + (base !== null ? ', voto di partenza ' + fmt(base, 2) + '/110' : '');
    };
    tb.addEventListener('input', calc);
    tb.addEventListener('click', function (e) { var b = e.target.closest('.mx'); if (b) { b.parentNode.remove(); calc(); } });
    $('#add').addEventListener('click', function () { addRow(); tb.lastChild.querySelector('.mv').focus(); });
    $('#f').addEventListener('change', calc); $('#f').addEventListener('input', function (e) { if (!e.target.closest('#esami')) calc(); });
    [[28, 6], [30, 9], [26, 6], ['30L', 12], [27, 6]].forEach(function (x) { addRow(x[0], x[1]); });
    calc();
  }

  if (mode === 'prop') {
    var ids = ['a', 'b', 'c', 'd'];
    var calc2 = function () {
      var v = ids.map(function (k) { var t = $('#' + k).value.trim(); return t === '' || /^x$/i.test(t) ? null : C.parse(t); });
      var miss = v.reduce(function (acc, x, i) { return x === null ? acc.concat(i) : acc; }, []);
      if (miss.length !== 1 || v.some(function (x) { return x !== null && isNaN(x); })) { $('#err').textContent = 'Lascia vuoto (o scrivi x) un solo termine e compila gli altri tre.'; $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; return; }
      $('#err').textContent = '';
      var i = miss[0], a = v[0], b = v[1], c = v[2], d = v[3], x, how;
      /* a : b = c : d  →  a·d = b·c */
      if (i === 0) { x = b * c / d; how = 'x = ' + fmt(b) + ' × ' + fmt(c) + ' / ' + fmt(d); }
      if (i === 1) { x = a * d / c; how = 'x = ' + fmt(a) + ' × ' + fmt(d) + ' / ' + fmt(c); }
      if (i === 2) { x = a * d / b; how = 'x = ' + fmt(a) + ' × ' + fmt(d) + ' / ' + fmt(b); }
      if (i === 3) { x = b * c / a; how = 'x = ' + fmt(b) + ' × ' + fmt(c) + ' / ' + fmt(a); }
      if (!isFinite(x)) { $('#err').textContent = 'Un termine usato come divisore è zero.'; $('#r-big').textContent = '–'; return; }
      v[i] = x;
      $('#r-big').textContent = 'x = ' + fmt(x);
      rows([['Proporzione', v.map(function (y, k) { return k === i ? '<b>' + fmt(y) + '</b>' : fmt(y); }).slice(0, 2).join(' : ') + ' = ' + v.map(function (y, k) { return k === i ? '<b>' + fmt(y) + '</b>' : fmt(y); }).slice(2).join(' : '), 'c1'], ['Calcolo', how], ['Verifica', fmt(v[0] * v[3]) + ' = ' + fmt(v[1] * v[2])]]);
      $('#r-say').textContent = 'Il prodotto dei medi è uguale al prodotto degli estremi.';
      last = v.slice(0, 2).map(function (y) { return fmt(y); }).join(' : ') + ' = ' + v.slice(2).map(function (y) { return fmt(y); }).join(' : ');
      C.state({ a: $('#a').value, b: $('#b').value, c: $('#c').value, d: $('#d').value });
    };
    var P = C.params(); ids.forEach(function (k) { if (P[k] !== undefined) $('#' + k).value = P[k]; });
    $('#f').addEventListener('input', calc2); calc2();
  }

  if (mode === 'radice') {
    var simplify = function (n, k) { /* n intero ≥ 0: a·ᵏ√b */
      var a = 1, b = n;
      for (var p = 2; Math.pow(p, k) <= b; p++) { var pk = Math.pow(p, k); while (b % pk === 0) { a *= p; b /= pk; } }
      return [a, b];
    };
    var SUP = { 2: '', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
    var calc3 = function () {
      var n = C.parse($('#n').value), k = parseInt($('#k').value, 10) || 2;
      if (isNaN(n)) { $('#err').textContent = 'Scrivi un numero.'; $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; return; }
      if (k < 2 || k > 20) { $('#err').textContent = 'L’indice va da 2 a 20.'; return; }
      if (n < 0 && k % 2 === 0) { $('#err').textContent = 'La radice di indice pari di un numero negativo non esiste tra i numeri reali.'; $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; return; }
      $('#err').textContent = '';
      var r = n < 0 ? -Math.pow(-n, 1 / k) : Math.pow(n, 1 / k), rr = Math.round(r), exact = Math.abs(Math.pow(rr, k) - n) < 1e-9 * Math.max(1, Math.abs(n));
      var sym = (SUP[k] !== undefined ? SUP[k] : '(' + k + ')') + '√';
      $('#r-big').textContent = exact ? String(rr) : fmt(r, 8);
      var R = [[sym + fmt(n), exact ? String(rr) : fmt(r, 10), 'c1'], ['Arrotondata a 2 decimali', C.num(r, 2)], ['Verifica', fmt(exact ? rr : r, 6) + (k === 2 ? '²' : '^' + k) + ' = ' + fmt(Math.pow(exact ? rr : r, k), 6)]];
      if (Number.isInteger(n) && Math.abs(n) <= 1e12) {
        if (exact) R.push([fmt(n) + ' è una potenza perfetta', 'sì, ' + rr + (k === 2 ? '²' : '^' + k)]);
        else { var s = simplify(Math.abs(n), k); R.push(['Forma semplificata', s[0] > 1 ? (n < 0 ? '−' : '') + s[0] + ' ' + sym + s[1] : 'non si semplifica']); }
      }
      rows(R);
      last = sym + fmt(n) + ' = ' + (exact ? rr : fmt(r, 8));
      C.state({ n: $('#n').value, k: k !== 2 ? k : '' });
    };
    var Q = C.params(); if (Q.n) $('#n').value = Q.n; if (Q.k) $('#k').value = Q.k;
    $('#f').addEventListener('input', calc3); $('#f').addEventListener('change', calc3); calc3();
  }
})();
