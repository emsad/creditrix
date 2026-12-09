/* Compound interest calculator (English): initial deposit + monthly contributions, any compounding frequency, simulated month by month. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-ci')) return;
  var last = '';
  var NN = { 1: 'annually', 2: 'semiannually', 4: 'quarterly', 12: 'monthly', 365: 'daily' };
  function rl(r) { return C.pct(r, r % 1 ? (String(r).split('.')[1].length > 1 ? 2 : 1) : 0); }
  function fail(msg, f) {
    $('#err').textContent = msg;
    $('#cap-f').classList.toggle('bad', f === '#cap-f');
    if (msg) { $('#r-big').textContent = '–'; last = ''; $('#chart-w').hidden = true; $('#yr').hidden = true; }
    return null;
  }
  /* growth of a balance over one month with n compounding periods a year */
  function monthly(r, n) { return Math.pow(1 + r / n, n / 12) - 1; }
  function calc() {
    var cap = C.parse($('#cap').value), dep = $('#dep').value.trim() === '' ? 0 : C.parse($('#dep').value);
    var rate = C.parse($('#rate').value), yrs = C.parse($('#yy').value), n = +$('#n').value;
    var inf = $('#infl').value.trim() === '' ? 0 : C.parse($('#infl').value), start = $('#start').checked;
    if (!isFinite(cap) || cap < 0 || cap > 1e12) return fail('Enter a valid initial deposit, 0 is fine.', '#cap-f');
    if (!isFinite(dep) || dep < 0 || dep > 1e9) return fail('Enter a valid monthly contribution, 0 is fine.');
    if (!isFinite(rate) || rate < -50 || rate > 100) return fail('Enter an annual rate between −50 and 100%.');
    if (!isFinite(yrs) || yrs < 1 || yrs > 100 || yrs % 1) return fail('Enter a whole number of years between 1 and 100.');
    if (!isFinite(inf) || inf < -10 || inf > 50) return fail('Enter an inflation rate between −10 and 50%.');
    if (!cap && !dep) return fail('Enter an initial deposit or a monthly contribution.');
    fail('');
    var im = monthly(rate / 100, n), bal = cap, put = cap, years = [];
    for (var y = 1; y <= yrs; y++) {
      for (var m = 0; m < 12; m++) {
        if (start) { bal = (bal + dep) * (1 + im); } else { bal = bal * (1 + im) + dep; }
        put += dep;
      }
      years.push([y, put, bal]);
    }
    bal = C.round2(bal); put = C.round2(put);
    var gain = C.round2(bal - put), real = C.round2(bal / Math.pow(1 + inf / 100, yrs));
    var apy = (Math.pow(1 + rate / 100 / n, n) - 1) * 100;
    $('#r-k').textContent = 'Balance after ' + yrs + (yrs === 1 ? ' year' : ' years');
    $('#r-big').textContent = C.eur(bal);
    var rows = [['c1', 'Initial deposit', cap]];
    if (dep) rows.push(['c1', 'Total monthly contributions', C.round2(put - cap)]);
    rows.push(['c2', 'Total interest earned', gain], ['tot', 'Future balance', bal]);
    if (inf) rows.push(['', 'In today’s money', real]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + C.eur(x[2]) + '</dd>'; }).join('');
    var all = put + Math.max(0, gain) || 1;
    $('#b1').style.width = (put / all * 100) + '%'; $('#b2').style.width = (Math.max(0, gain) / all * 100) + '%'; $('#b3').style.width = '0%';
    $('#r-say').textContent = 'You put in ' + C.eur(put) + (dep ? ' (' + C.eur(cap) + ' up front and ' + C.eur(dep) + ' a month)' : '') + '. At ' + rl(rate) + ' compounded ' + NN[n] + ' it grows to ' + C.eur(bal) + ', so interest adds ' + C.eur(gain) + '.';
    $('#r-note').textContent = 'APY ' + C.pct(apy, 2) + '. ' + (inf ? 'With ' + rl(inf) + ' inflation the balance would be worth ' + C.eur(real) + ' in today’s money. ' : '') + 'Assumes a steady rate, before taxes and fees.';
    drawChart(years);
    $('#yr').hidden = false;
    $('#tbl').innerHTML = years.map(function (x) { return '<tr><td>' + x[0] + '</td><td class="r">' + C.eur(x[1]) + '</td><td class="r">' + C.eur(x[2] - x[1]) + '</td><td class="r">' + C.eur(x[2]) + '</td></tr>'; }).join('');
    last = 'Initial ' + C.eur(cap) + ' · Monthly ' + C.eur(dep) + ' · ' + rl(rate) + ' compounded ' + NN[n] + ' · ' + yrs + ' years · Contributions ' + C.eur(put) + ' · Interest ' + C.eur(gain) + ' · Balance ' + C.eur(bal);
    C.next('Here are other ways to look at these numbers.', [
      { t: 'What percent did my money grow?', d: 'Percentage change between two values', u: '/en/percentage-calculator/#calc-pc' },
      { t: 'How many days until my goal date?', d: 'Days, weeks and months between two dates', u: '/en/date-calculator/' }]);
    C.state({ p: $('#cap').value.trim(), m: $('#dep').value.trim(), r: $('#rate').value.trim(), y: $('#yy').value.trim(), n: n, s: start ? 1 : '', i: inf ? $('#infl').value.trim() : '' });
  }

  /* stacked bar chart: contributions + interest, with tooltip */
  var CV = '#a3adf5', CI = '#2438ff', lastYears = null, rz;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (lastYears && !$('#chart-w').hidden) drawChart(lastYears); }, 150); });
  function drawChart(years) {
    $('#chart-w').hidden = false;
    var W = Math.max(280, $('#chart').clientWidth || 720), H = W < 500 ? 220 : 280, L = 48, B = 24, T = 10, n = years.length;
    lastYears = years;
    var max = Math.max.apply(null, years.map(function (x) { return Math.max(x[2], x[1]); })) || 1;
    var step = Math.pow(10, Math.floor(Math.log10(max))), nice = Math.ceil(max / step) * step;
    if (nice / step <= 2) step /= 2;
    var sx = (W - L) / n, bw = Math.max(3, Math.min(28, sx * 0.62)), sy = function (v) { return T + (H - T - B) * (1 - v / nice); };
    var g = '';
    for (var v = 0; v <= nice + 1e-6; v += step) {
      g += '<line x1="' + L + '" x2="' + W + '" y1="' + sy(v) + '" y2="' + sy(v) + '" stroke="#e6e9f0"/>' +
        '<text x="' + (L - 8) + '" y="' + (sy(v) + 4) + '" text-anchor="end">' + (v >= 1e6 ? C.num(v / 1e6, v % 1e6 ? 1 : 0) + 'M' : v >= 1000 ? C.num(v / 1000, 0) + 'k' : C.num(v, 0)) + '</text>';
    }
    var every = Math.ceil(n / 12);
    years.forEach(function (x, i) {
      var cx = L + sx * i + sx / 2, put = Math.min(x[1], x[2]), gain = Math.max(0, x[2] - x[1]);
      var yP = sy(put), yG = sy(put + gain), r = Math.min(4, bw / 2);
      g += '<g class="bx" data-i="' + i + '" tabindex="0"><rect x="' + (cx - sx / 2) + '" y="' + T + '" width="' + sx + '" height="' + (H - T - B) + '" fill="transparent"/>';
      g += '<path d="M' + (cx - bw / 2) + ',' + sy(0) + 'V' + (yP + (gain ? 0 : r)) + (gain ? '' : 'q0,-' + r + ' ' + r + ',-' + r + 'h' + (bw - 2 * r) + 'q' + r + ',0 ' + r + ',' + r) + (gain ? 'H' + (cx + bw / 2) : '') + 'V' + sy(0) + 'Z" fill="' + CV + '"/>';
      if (gain && yP - yG > r + 2) g += '<path d="M' + (cx - bw / 2) + ',' + (yP - 2) + 'V' + (yG + r) + 'q0,-' + r + ' ' + r + ',-' + r + 'h' + (bw - 2 * r) + 'q' + r + ',0 ' + r + ',' + r + 'V' + (yP - 2) + 'Z" fill="' + CI + '"/>';
      g += '</g>';
      if (i % every === every - 1 || i === n - 1) g += '<text x="' + cx + '" y="' + (H - 6) + '" text-anchor="middle">' + x[0] + '</text>';
    });
    $('#chart').innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Balance year by year, contributions and interest">' + g + '</svg>';
    var tip = $('#tip');
    var on = function (e) {
      var el = e.target.closest('.bx'); if (!el) { tip.hidden = true; return; }
      var x = years[+el.dataset.i];
      tip.innerHTML = '<b>Year ' + x[0] + '</b><span><i style="background:' + CV + '"></i>Contributions ' + C.eur(x[1]) + '</span><span><i style="background:' + CI + '"></i>Interest ' + C.eur(x[2] - x[1]) + '</span><span>Balance ' + C.eur(x[2]) + '</span>';
      var box = $('#chart-w').getBoundingClientRect(), rb = el.getBoundingClientRect();
      tip.hidden = false;
      var left = rb.left - box.left + rb.width / 2 - tip.offsetWidth / 2;
      tip.style.left = Math.max(0, Math.min(box.width - tip.offsetWidth, left)) + 'px';
      tip.style.top = (rb.top - box.top - tip.offsetHeight + 30) + 'px';
    };
    var svg = $('#chart svg');
    svg.addEventListener('pointermove', on); svg.addEventListener('focusin', on);
    svg.addEventListener('pointerleave', function () { tip.hidden = true; });
  }

  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (P.p) $('#cap').value = P.p; if (P.m) $('#dep').value = P.m; if (P.r) $('#rate').value = P.r; if (P.y) $('#yy').value = P.y;
  if (P.n && $('#n').querySelector('option[value="' + P.n + '"]')) $('#n').value = P.n;
  if (P.s) $('#start').checked = true; if (P.i) $('#infl').value = P.i;
  $('#f').addEventListener('input', calc); $('#f').addEventListener('change', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  if (C.syncRanges) C.syncRanges();
  calc();
})();
