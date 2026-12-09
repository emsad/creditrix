/* Calcolo con le frazioni: somma, sottrazione, moltiplicazione, divisione, semplificazione e da decimale a frazione.
   Tutto con interi e MCD, senza arrotondamenti. Accetta anche numeri misti ("1 1/2") e decimali ("0,75"). */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-fraz')) return;
  var op = '+', last = '';

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; }
  function lcm(a, b) { return Math.abs(a / gcd(a, b) * b); }
  function norm(f) { if (f.d < 0) { f.n = -f.n; f.d = -f.d; } var g = gcd(f.n, f.d); return { n: f.n / g, d: f.d / g }; }
  function parse(s) {
    s = String(s).trim().replace(/\s+/g, ' ').replace(/:/g, '/');
    if (!s) return null;
    var m = s.match(/^(-?\d+) (\d+)\/(\d+)$/);
    if (m) { var w = +m[1], n = +m[2], d = +m[3]; if (!d) return null; return norm({ n: (Math.abs(w) * d + n) * (w < 0 || m[1] === '-0' ? -1 : 1), d: d }); }
    m = s.match(/^(-?\d+)\/(-?\d+)$/);
    if (m) { if (+m[2] === 0) return null; return norm({ n: +m[1], d: +m[2] }); }
    m = s.replace(',', '.').match(/^(-?)(\d*)\.?(\d*)$/);
    if (m && (m[2] || m[3])) { var dec = m[3] || '', den = Math.pow(10, dec.length); return norm({ n: (m[1] ? -1 : 1) * (+(m[2] || 0) * den + +(dec || 0)), d: den }); }
    return null;
  }
  function str(f) { return f.d === 1 ? String(f.n) : f.n + '/' + f.d; }
  function mixed(f) {
    if (f.d === 1 || Math.abs(f.n) < f.d) return '';
    var w = Math.trunc(f.n / f.d), r = Math.abs(f.n % f.d);
    return r ? w + ' e ' + r + '/' + f.d : '';
  }
  function dec(f) { var v = f.n / f.d; return C.num(v, Number.isInteger(v) ? 0 : 6).replace(/,?0+$/, '').replace(/,$/, ''); }

  function compute(a, b, o) {
    var steps = [], r;
    if (o === '+' || o === '-') {
      var L = lcm(a.d, b.d), x = a.n * (L / a.d), y = b.n * (L / b.d);
      steps.push('Denominatore comune: mcm(' + a.d + ', ' + b.d + ') = ' + L);
      steps.push(str(a) + ' = ' + x + '/' + L + ' e ' + str(b) + ' = ' + y + '/' + L);
      var z = o === '+' ? x + y : x - y;
      steps.push((o === '+' ? x + ' + ' + (y < 0 ? '(' + y + ')' : y) : x + ' − ' + (y < 0 ? '(' + y + ')' : y)) + ' = ' + z + ', quindi ' + z + '/' + L);
      r = { n: z, d: L };
    } else if (o === '*') {
      steps.push('Numeratori per numeratori, denominatori per denominatori: (' + a.n + ' × ' + b.n + ') / (' + a.d + ' × ' + b.d + ') = ' + a.n * b.n + '/' + a.d * b.d);
      r = { n: a.n * b.n, d: a.d * b.d };
    } else {
      if (!b.n) return null;
      steps.push('Dividere è moltiplicare per l’inverso: ' + str(a) + ' × ' + b.d + '/' + b.n);
      steps.push('(' + a.n + ' × ' + b.d + ') / (' + a.d + ' × ' + b.n + ') = ' + a.n * b.d + '/' + a.d * b.n);
      r = { n: a.n * b.d, d: a.d * b.n };
    }
    var s = norm({ n: r.n, d: r.d }), g = gcd(r.n, r.d);
    if (g > 1 || r.d < 0) steps.push('Semplifico dividendo per ' + g + ': ' + str(s));
    return { r: s, steps: steps };
  }

  function fail(m) { $('#err').textContent = m; if (m) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; } }

  function calc() {
    var only = op === 's';
    $('#b-w').hidden = only;
    var a = parse($('#fa').value), b = only ? null : parse($('#fb').value);
    if (!a) return fail('Scrivi la prima frazione, per esempio 3/4, 1 1/2 oppure 0,75.');
    if (!only && !b) return fail('Scrivi la seconda frazione, per esempio 2/5.');
    var R = only ? { r: a, steps: [] } : compute(a, b, op);
    if (!R) return fail('Non si può dividere per zero.');
    fail('');
    if (only) {
      var raw = $('#fa').value.trim().match(/^(-?\d+)\/(-?\d+)$/), g = raw ? gcd(+raw[1], +raw[2]) : 1;
      R.steps.push(raw ? (g > 1 ? 'MCD(' + Math.abs(raw[1]) + ', ' + Math.abs(raw[2]) + ') = ' + g + ': divido numeratore e denominatore per ' + g : 'La frazione è già ridotta ai minimi termini') : 'Scrivo il numero come frazione e la riduco ai minimi termini');
    }
    var f = R.r, sym = { '+': '+', '-': '−', '*': '×', '/': ':' }[op];
    $('#r-big').textContent = str(f);
    var rows = [['', 'Numero decimale', dec(f)]];
    var mx = mixed(f); if (mx) rows.push(['', 'Numero misto', mx]);
    rows.push(['', 'In percentuale', C.num(f.n / f.d * 100, 2).replace(/,00$/, '') + '%']);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt>' + x[1] + '</dt><dd>' + x[2] + '</dd>'; }).join('');
    $('#steps').innerHTML = R.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('');
    $('#r-say').textContent = only ? str(a) + ' ridotta ai minimi termini è ' + str(f) + '.' : str(a) + ' ' + sym + ' ' + str(b) + ' = ' + str(f) + '.';
    last = (only ? 'Semplificazione: ' : str(a) + ' ' + sym + ' ' + str(b) + ' = ') + str(f) + ' · decimale ' + dec(f);
    C.state({ a: $('#fa').value.trim(), op: op === '+' ? '' : { '-': 'meno', '*': 'per', '/': 'diviso', s: 'semplifica' }[op], b: only ? '' : $('#fb').value.trim() });
  }

  C.group($('#op'), function (v) { op = v; calc(); });
  ['#fa', '#fb'].forEach(function (s) { $(s).addEventListener('input', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var Q = C.params(), M = { meno: '-', per: '*', diviso: '/', semplifica: 's' };
  if (Q.a) $('#fa').value = Q.a;
  if (Q.b) $('#fb').value = Q.b;
  if (M[Q.op]) { op = M[Q.op]; $('#op').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === op)); }); }
  calc();
  window.CX.fraz = { parse: parse, compute: compute };
})();
