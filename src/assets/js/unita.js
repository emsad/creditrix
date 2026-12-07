/* Convertitori di unità: pollici/cm (con diagonale schermo) e CV/kW. Modo da #calc-unita data-mode.
   1 pollice = 2,54 cm esatti. 1 CV = 0,73549875 kW (cavallo vapore metrico), 1 hp = 0,745699872 kW. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  var box = $('#calc-unita'); if (!box) return;
  var mode = box.getAttribute('data-mode'), last = '';
  var M = {
    pollici: { a: 'pollici', b: 'cm', k: 2.54, d: 2, ex: function (v, cm) {
      var r = [['', 'In millimetri', C.num(cm * 10, 1) + ' mm'], ['', 'In metri', C.num(cm / 100, 4) + ' m'], ['', 'In piedi', C.num(v / 12, 3) + ' ft']];
      if ($('#tv').checked) { var w = cm * 16 / Math.sqrt(337), h = cm * 9 / Math.sqrt(337); r.push(['c2', 'Schermo 16:9, base', C.num(w, 1) + ' cm'], ['c2', 'Schermo 16:9, altezza', C.num(h, 1) + ' cm']); }
      return r; } },
    cv: { a: 'CV', b: 'kW', k: 0.73549875, d: 2, ex: function (v, kw) {
      return [['', 'In hp (cavalli inglesi)', C.num(kw / 0.745699872, 1) + ' hp'], ['', 'In watt', C.num(kw * 1000, 0) + ' W']]; } }
  }[mode];
  var dir = 'ab';
  function calc() {
    var v = C.parse($('#v').value);
    if (!(v >= 0) || $('#v').value.trim() === '') { $('#err').textContent = 'Scrivi un valore.'; $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; last = ''; return; }
    $('#err').textContent = '';
    var from = dir === 'ab' ? M.a : M.b, to = dir === 'ab' ? M.b : M.a, res = dir === 'ab' ? v * M.k : v / M.k;
    var A = dir === 'ab' ? v : res, B = dir === 'ab' ? res : v;
    $('#r-big').textContent = C.num(res, res < 10 ? 3 : M.d) + ' ' + to;
    var R = [['c1', C.num(v, v % 1 ? 3 : 0) + ' ' + from, C.num(res, 3) + ' ' + to]].concat(M.ex(A, B));
    $('#rows').innerHTML = R.map(function (r) { return '<dt class="' + r[0] + '">' + r[1] + '</dt><dd>' + r[2] + '</dd>'; }).join('');
    last = C.num(v, v % 1 ? 3 : 0) + ' ' + from + ' = ' + C.num(res, 3) + ' ' + to;
    C.state({ v: $('#v').value, da: dir === 'ab' ? '' : M.b.toLowerCase() });
  }
  C.group($('#dir'), function (x) {
    if (x === dir) return;
    var v = C.parse($('#v').value);
    if (v >= 0) { var r = x === 'ba' ? v * M.k : v / M.k; $('#v').value = C.num(r, 2).replace(/\./g, '').replace(/,00$/, ''); }
    dir = x; $('#u').textContent = dir === 'ab' ? M.a : M.b; calc();
  });
  $('#f').addEventListener('input', calc); $('#f').addEventListener('change', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (P.da) { $('#dir [data-v=ba]').click(); }
  if (P.v) $('#v').value = P.v;
  calc();
})();
