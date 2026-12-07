/* Calcolo ore: ore lavorate in settimana (entrata, uscita, pausa) con paga oraria e ore oltre le 40,
   somma e sottrazione di durate, conversione tra ore decimali e ore e minuti. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  if (!$('#calc-ore')) return;
  var mode = 'work', last = '';
  var GG = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
  function hm(min) { var s = min < 0 ? '−' : ''; min = Math.abs(Math.round(min)); return s + Math.floor(min / 60) + ':' + ('0' + min % 60).slice(-2); }
  function dec(min) { return C.num(min / 60, 2); }
  function t2m(v) { /* "8:30", "8.30", "8,5", "830" → minuti */
    v = String(v || '').trim().replace(/\s/g, '');
    if (!v) return NaN;
    var m = v.match(/^(\d{1,3})[:.h](\d{1,2})$/);
    if (m && (v.indexOf('.') < 0 || +m[2] < 60)) return +m[1] * 60 + +m[2];
    if (/^\d{3,4}$/.test(v)) return Math.floor(+v / 100) * 60 + (+v % 100);
    var n = C.parse(v); return isNaN(n) ? NaN : n * 60;
  }
  /* ---------- settimana ---------- */
  var wk = $('#wk');
  wk.innerHTML = GG.map(function (g, i) {
    var on = i < 5;
    return '<div class="wd" data-d="' + i + '"><label class="chk"><input type="checkbox"' + (on ? ' checked' : '') + '> ' + g + '</label>' +
      '<input type="time" class="in" value="' + (on ? '09:00' : '') + '" aria-label="Entrata ' + g + '">' +
      '<input type="time" class="out" value="' + (on ? '18:00' : '') + '" aria-label="Uscita ' + g + '">' +
      '<input class="pa" inputmode="numeric" value="' + (on ? '60' : '0') + '" aria-label="Pausa in minuti ' + g + '"><span class="tot"></span></div>';
  }).join('');
  function week() {
    var tot = 0, days = 0, rows = [];
    $$('#wk .wd').forEach(function (r, i) {
      var on = r.querySelector('input[type=checkbox]').checked, a = r.querySelector('.in').value, b = r.querySelector('.out').value, p = parseInt(r.querySelector('.pa').value, 10) || 0;
      r.classList.toggle('off', !on);
      if (!on || !a || !b) { r.querySelector('.tot').textContent = ''; return; }
      var m = t2m(b) - t2m(a); if (m < 0) m += 1440; /* turno che passa la mezzanotte */
      m = Math.max(0, m - p); tot += m; days++;
      r.querySelector('.tot').textContent = hm(m);
    });
    var rate = C.parse($('#rate').value), over = Math.max(0, tot - 2400);
    $('#r-big').textContent = hm(tot);
    var R = [['c1', 'Ore in settimana', hm(tot) + ' (' + dec(tot) + ' ore)'], ['', 'Giorni lavorati', String(days)], ['', 'Media al giorno', days ? hm(tot / days) : '–'],
      ['c2', 'Oltre le 40 ore', over ? hm(over) : 'nessuna']];
    if (rate > 0) R.push(['', 'Paga della settimana', C.eur(tot / 60 * rate)], ['', 'In un mese (× 4,33)', C.eur(tot / 60 * rate * 52 / 12)]);
    draw(R, 'Sono ' + dec(tot) + ' ore in decimale. ' + (over ? 'Le ore oltre le 40 settimanali sono lavoro straordinario.' : 'Non superi le 40 ore settimanali dell’orario normale.'));
    last = 'Ore lavorate in settimana: ' + hm(tot) + ' (' + dec(tot) + ' ore)';
  }
  /* ---------- somma ---------- */
  function addRow(v, sign) {
    var d = document.createElement('div'); d.className = 'sr';
    d.innerHTML = '<button type="button" class="sg" aria-label="Cambia segno">' + (sign < 0 ? '−' : '+') + '</button><div class="fld sm"><input value="' + (v || '') + '" placeholder="2:30" inputmode="decimal" aria-label="Durata"></div><button type="button" class="rm" aria-label="Togli">×</button>';
    $('#sum').appendChild(d);
  }
  ['7:45', '8:30', '6:50'].forEach(function (v) { addRow(v, 1); });
  $('#sum').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('sg')) b.textContent = b.textContent === '+' ? '−' : '+';
    if (b.classList.contains('rm') && $$('#sum .sr').length > 1) b.closest('.sr').remove();
    calc();
  });
  $('#add').addEventListener('click', function () { addRow('', 1); $$('#sum input').pop().focus(); });
  function sum() {
    var tot = 0, bad = 0, n = 0;
    $$('#sum .sr').forEach(function (r) {
      var v = r.querySelector('input').value; if (!v.trim()) return;
      var m = t2m(v); if (isNaN(m)) { bad++; return; }
      n++; tot += r.querySelector('.sg').textContent === '+' ? m : -m;
    });
    $('#err').textContent = bad ? 'Scrivi le durate come 2:30 oppure 2,5.' : '';
    draw([['c1', 'Totale', hm(tot)], ['', 'In ore decimali', dec(tot)], ['', 'In minuti', C.num(Math.round(tot), 0)], ['', 'In giorni da 24 ore', C.num(tot / 1440, 2)]],
      n + (n === 1 ? ' durata' : ' durate') + ' sommate. Le righe con il segno meno vengono sottratte.');
    $('#r-big').textContent = hm(tot);
    last = 'Totale ore: ' + hm(tot) + ' (' + dec(tot) + ' ore)';
  }
  /* ---------- conversione ---------- */
  function conv() {
    var v = $('#cv').value, m = t2m(v);
    if (isNaN(m)) { $('#r-big').textContent = '–'; draw([], 'Scrivi un orario come 7:45 oppure un numero come 7,75.'); return; }
    var isHM = /[:h]/.test(v);
    draw([['c1', 'Ore e minuti', hm(m)], ['', 'Ore decimali', dec(m)], ['', 'Minuti', C.num(Math.round(m), 0)], ['', 'Secondi', C.num(Math.round(m * 60), 0)]],
      isHM ? hm(m) + ' corrispondono a ' + dec(m) + ' ore decimali.' : dec(m) + ' ore decimali sono ' + Math.floor(m / 60) + ' ore e ' + Math.round(m % 60) + ' minuti.');
    $('#r-big').textContent = isHM ? dec(m) : hm(m);
    last = hm(m) + ' = ' + dec(m) + ' ore';
  }
  function draw(rows, say) {
    $('#rows').innerHTML = rows.map(function (q) { return '<dt class="' + q[0] + '">' + q[1] + '</dt><dd>' + q[2] + '</dd>'; }).join('');
    $('#r-say').textContent = say;
  }
  function calc() {
    $('#err').textContent = '';
    if (mode === 'work') week(); else if (mode === 'sum') sum(); else conv();
  }
  C.group($('#mode'), function (v) {
    mode = v; $$('[data-p]').forEach(function (p) { p.hidden = p.dataset.p !== v; });
    $('#r-chip').textContent = { work: 'Ore lavorate', sum: 'Somma ore', conv: 'Conversione' }[v];
    calc();
  });
  $('#f').addEventListener('input', calc); $('#f').addEventListener('change', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (P.modo && /^(work|sum|conv)$/.test(P.modo)) { var b = document.querySelector('#mode [data-v=' + P.modo + ']'); if (b) b.click(); }
  calc();
  window.CX.ore = { t2m: t2m, hm: hm };
})();
