/* Date calculator (English): days between two dates and date arithmetic. US federal holidays per 5 U.S.C. 6103,
   observed on the Friday before (Saturday) or the Monday after (Sunday). Dates in UTC to avoid DST errors. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-dt')) return;
  var DAY = 864e5, kind = 'diff', unit = 'd', last = '';
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function d(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function fmt(t) { var x = new Date(t); return WD[x.getUTCDay()] + ', ' + MON[x.getUTCMonth()] + ' ' + x.getUTCDate() + ', ' + x.getUTCFullYear(); }
  function nf(x) { return x.toLocaleString('en-US'); }
  function pl(n, w) { return nf(n) + ' ' + w + (n === 1 ? '' : 's'); }
  /* n-th weekday of a month (n = -1 for last) */
  function nth(y, m, wd, n) {
    if (n > 0) { var f = new Date(Date.UTC(y, m, 1)).getUTCDay(); return Date.UTC(y, m, 1 + (wd - f + 7) % 7 + (n - 1) * 7); }
    var last = new Date(Date.UTC(y, m + 1, 0)), ld = last.getUTCDay(); return Date.UTC(y, m, last.getUTCDate() - (ld - wd + 7) % 7);
  }
  function obs(t) { var w = new Date(t).getUTCDay(); return w === 6 ? t - DAY : w === 0 ? t + DAY : t; }
  var hc = {};
  function holidays(y) {
    if (hc[y]) return hc[y];
    var L = [obs(Date.UTC(y, 0, 1)), nth(y, 0, 1, 3), nth(y, 1, 1, 3), nth(y, 4, 1, -1), obs(Date.UTC(y, 6, 4)), nth(y, 8, 1, 1),
      nth(y, 9, 1, 2), obs(Date.UTC(y, 10, 11)), nth(y, 10, 4, 4), obs(Date.UTC(y, 11, 25))];
    if (y >= 2021) L.push(obs(Date.UTC(y, 5, 19)));
    var o = {}; L.forEach(function (t) { o[t] = 1; });
    /* New Year's Day of next year observed on Dec 31 */
    if (new Date(Date.UTC(y + 1, 0, 1)).getUTCDay() === 6) o[Date.UTC(y, 11, 31)] = 1;
    return (hc[y] = o);
  }
  function isWork(t) {
    var x = new Date(t), w = x.getUTCDay();
    if (w === 0 || w === 6) return false;
    return !($('#hol').checked && holidays(x.getUTCFullYear())[t]);
  }
  function fail(m) { $('#err').textContent = m; if (m) { $('#r-big').textContent = '–'; last = ''; } }
  function out(k, big, rows, say, note) {
    $('#r-k').textContent = k; $('#r-big').textContent = big;
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + (x[2] || '') + '">' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('');
    $('#r-say').textContent = say; $('#r-note').textContent = note || '';
  }
  function addMonths(t, n) {
    var x = new Date(t), y = x.getUTCFullYear(), m = x.getUTCMonth() + n, dd = x.getUTCDate();
    var ny = y + Math.floor(m / 12), nm = ((m % 12) + 12) % 12, max = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
    return Date.UTC(ny, nm, Math.min(dd, max));
  }

  function calcDiff() {
    var s1 = $('#d1').value, s2 = $('#d2').value;
    if (!s1 || !s2) return fail('Pick both dates.');
    var a = d(s1), b = d(s2), sw = false;
    if (b < a) { var t = a; a = b; b = t; sw = true; }
    fail('');
    var incl = $('#incl').checked, days = Math.round((b - a) / DAY) + (incl ? 1 : 0);
    var work = 0, we = 0, hol = 0;
    for (var t2 = a; t2 < b + (incl ? DAY : 0); t2 += DAY) {
      var w = new Date(t2).getUTCDay();
      if (isWork(t2)) work++; else if (w === 0 || w === 6) we++; else hol++;
    }
    var x = new Date(a), y = new Date(b + (incl ? DAY : 0)), Y = y.getUTCFullYear() - x.getUTCFullYear(), M = y.getUTCMonth() - x.getUTCMonth(), D = y.getUTCDate() - x.getUTCDate();
    if (D < 0) { M--; D += new Date(Date.UTC(y.getUTCFullYear(), y.getUTCMonth(), 0)).getUTCDate(); }
    if (M < 0) { Y--; M += 12; }
    var ymd = [Y ? pl(Y, 'year') : '', M ? pl(M, 'month') : '', D ? pl(D, 'day') : ''].filter(Boolean).join(', ') || '0 days';
    out('Days', nf(days), [
      ['Business days', nf(work), 'c2'], ['Weekend days', nf(we)], ['Holidays on weekdays', nf(hol)],
      ['Weeks', nf(Math.floor(days / 7)) + ' weeks ' + days % 7 + ' days'], ['Years, months and days', ymd], ['Hours', nf(days * 24)]
    ], (sw ? 'The dates were the wrong way round, so I swapped them. ' : '') + 'From ' + fmt(a) + ' to ' + fmt(b) + ' there ' + (days === 1 ? 'is 1 day' : 'are ' + nf(days) + ' days') + (incl ? ', counting the end date' : '') + ', of which ' + nf(work) + ' are business days.');
    last = 'From ' + fmt(a) + ' to ' + fmt(b) + ': ' + days + ' days, ' + work + ' business days';
    C.state({ from: s1, to: s2, end: incl ? 1 : '', hol: $('#hol').checked ? '' : 'no' });
  }
  function calcAdd() {
    var s0 = $('#d0').value, n = C.parse($('#nn').value), sg = +$('#sign').value;
    if (!s0) return fail('Pick a start date.');
    if (!isFinite(n) || n < 0 || n > 100000 || n % 1) return fail('Type a whole number, for example 90.');
    fail('');
    var a = d(s0), t = a;
    if (unit === 'd') t = a + sg * n * DAY;
    else if (unit === 'w') t = a + sg * n * 7 * DAY;
    else if (unit === 'm') t = addMonths(a, sg * n);
    else if (unit === 'y') t = addMonths(a, sg * n * 12);
    else { var k = 0; while (k < n) { t += sg * DAY; if (isWork(t)) k++; } }
    var U = { d: 'day', b: 'business day', w: 'week', m: 'month', y: 'year' }[unit];
    var note = '';
    if (unit !== 'b' && !isWork(t)) { var nx = t; while (!isWork(nx)) nx += DAY; note = 'This date is not a business day. The next business day is ' + fmt(nx) + '.'; }
    out('Result date', fmt(t).replace(/^\w+, /, ''), [
      ['Start date', fmt(a)], [(sg > 0 ? 'Added' : 'Subtracted'), pl(n, U)], ['Day of the week', WD[new Date(t).getUTCDay()]],
      ['Calendar days between', nf(Math.round(Math.abs(t - a) / DAY))]
    ], pl(n, U) + (sg > 0 ? ' after ' : ' before ') + fmt(a) + ' is ' + fmt(t) + '.', note);
    last = pl(n, U) + (sg > 0 ? ' after ' : ' before ') + fmt(a) + ': ' + fmt(t);
    C.state({ mode: 'add', start: s0, n: n, op: sg < 0 ? 'sub' : '', unit: unit, hol: $('#hol').checked ? '' : 'no' });
  }
  function calc() { if (kind === 'diff') calcDiff(); else calcAdd(); }
  function setKind(v) { kind = v; setPressed($('#kind'), v); document.querySelectorAll('#calc-dt .grp').forEach(function (g) { g.hidden = g.dataset.k !== v; }); calc(); }
  C.group($('#kind'), setKind);
  C.group($('#unit'), function (v) { unit = v; calc(); });
  C.copyBtn($('#cp'), function () { return last; });
  C.next('Planning something with these dates?', [
    { t: 'How much will my savings grow by then?', d: 'Compound interest with monthly deposits', u: '/en/compound-interest-calculator/' },
    { t: 'What percent of the year is it?', d: 'Percentages and percentage change', u: '/en/percentage-calculator/' }]);
  var P = C.params();
  if (P.from) $('#d1').value = P.from; if (P.to) $('#d2').value = P.to; if (P.end) $('#incl').checked = true; if (P.hol === 'no') $('#hol').checked = false;
  if (P.start) $('#d0').value = P.start; if (P.n) $('#nn').value = P.n; if (P.op === 'sub') $('#sign').value = '-1';
  if (P.unit && /^[dbwmy]$/.test(P.unit)) { unit = P.unit; setPressed($('#unit'), unit); }
  var today = new Date(); if (!P.start) $('#d0').value = today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + ('0' + today.getDate()).slice(-2);
  $('#f').addEventListener('input', calc); $('#f').addEventListener('change', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  if (P.mode === 'add') setKind('add'); else calc();
})();
