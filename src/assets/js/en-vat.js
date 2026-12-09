/* UK VAT calculator (English). Rates per GOV.UK (standard 20%, reduced 5%, zero 0%), checked 9 December 2026. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-vat')) return;
  var mode = 'add', rsel = '20', last = '';
  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function rl(r) { return C.pct(r, r % 1 ? (String(r).split('.')[1].length > 1 ? 2 : 1) : 0); }
  function fail(m) { $('#err').textContent = m; $('#amt-f').classList.toggle('bad', !!m); if (m) { $('#r-big').textContent = '–'; last = ''; } }
  function calc() {
    $('#amt-l').textContent = mode === 'add' ? 'Price without VAT' : 'Price including VAT';
    $('#cr-w').hidden = rsel !== 'x';
    var amt = C.parse($('#amt').value), rate = rsel === 'x' ? C.parse($('#cr').value) : +rsel;
    if (!isFinite(amt) || amt < 0 || amt > 1e12) return fail('Type a valid amount, for example 100.');
    if (!isFinite(rate) || rate < 0 || rate > 100) return fail('Type a VAT rate between 0 and 100%.');
    fail('');
    var f = 1 + rate / 100, net, gross;
    if (mode === 'add') { net = amt; gross = C.round2(amt * f); } else { gross = amt; net = C.round2(amt / f); }
    var vat = C.round2(gross - net);
    $('#r-k').textContent = mode === 'add' ? 'Price including VAT' : 'Price without VAT';
    $('#r-big').textContent = C.eur(mode === 'add' ? gross : net);
    $('#rows').innerHTML = [['Net price', net], ['VAT at ' + rl(rate), vat], ['Gross price', gross, 'tot']].map(function (x) { return '<dt class="' + (x[2] || '') + '">' + x[0] + '</dt><dd>' + C.eur(x[1]) + '</dd>'; }).join('');
    $('#r-say').textContent = mode === 'add'
      ? C.eur(net) + ' plus ' + rl(rate) + ' VAT is ' + C.eur(gross) + '. Working ' + C.num(net) + ' × ' + C.num(f, 4).replace(/\.?0+$/, '') + '.'
      : C.eur(gross) + ' including ' + rl(rate) + ' VAT is ' + C.eur(net) + ' without VAT. Working ' + C.num(gross) + ' ÷ ' + C.num(f, 4).replace(/\.?0+$/, '') + '.';
    $('#r-note').textContent = rate === 20 ? 'The VAT is one sixth of the gross price.' : rate === 5 ? 'The VAT is one twenty-first of the gross price.' : '';
    last = 'Net ' + C.eur(net) + ' · VAT ' + rl(rate) + ' ' + C.eur(vat) + ' · Gross ' + C.eur(gross);
    C.state({ m: mode === 'rem' ? 'remove' : '', a: $('#amt').value.trim(), r: rsel === 'x' ? $('#cr').value.trim() : rsel === '20' ? '' : rsel });
  }
  C.group($('#mode'), function (v) { mode = v; calc(); });
  C.group($('#rate'), function (v) { rsel = v; calc(); if (v === 'x') $('#cr').focus(); });
  C.copyBtn($('#cp'), function () { return last; });
  C.next('Need another quick calculation?', [
    { t: 'Work out a discount or markup', d: 'Percent off, original price, margin', u: '/en/percentage-calculator/' },
    { t: 'Count days to a payment deadline', d: 'Days and business days between dates', u: '/en/date-calculator/' }]);
  var P = C.params();
  if (P.m === 'remove') { mode = 'rem'; setPressed($('#mode'), 'rem'); }
  if (P.a) $('#amt').value = P.a;
  if (P.r) { if (['5', '0', '20'].indexOf(P.r) > -1) rsel = P.r; else { rsel = 'x'; $('#cr').value = P.r; } setPressed($('#rate'), rsel); }
  $('#f').addEventListener('input', calc); $('#f').addEventListener('change', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  calc();
})();
