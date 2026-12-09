/* Percentage calculator (English): eight independent calculators on one page. */
(function () {
  'use strict';
  var C = window.CX;
  var root = document.getElementById('calc-pc');
  if (!root) return;
  C.next('Percentages often come up with prices, savings and tax.', [
    { t: 'How much will my savings grow?', d: 'Compound interest with monthly deposits', u: '/en/compound-interest-calculator/' },
    { t: 'Add or remove VAT', d: 'UK VAT at 20%, 5% or any rate', u: '/en/vat-calculator/' },
    { t: 'Count the days between two dates', d: 'Days, weeks and business days', u: '/en/date-calculator/' }]);
  function n(x, d) { d = d === undefined ? 2 : d; var s = C.num(x, d); return d ? s.replace(/\.?0+$/, '') : s; }
  var F = {
    of: function (a, b) { return [n(b * a / 100), n(b) + ' × ' + n(a) + ' ÷ 100']; },
    what: function (a, b) { if (!b) return null; return [n(a / b * 100) + '%', n(a) + ' ÷ ' + n(b) + ' × 100']; },
    chg: function (a, b) {
      if (!a) return null; var r = (b - a) / Math.abs(a) * 100;
      return [(r > 0 ? '+' : r < 0 ? '−' : '') + n(Math.abs(r)) + '%', (r >= 0 ? 'An increase' : 'A decrease') + ' of ' + n(Math.abs(b - a)) + ' on ' + n(a)];
    },
    diff: function (a, b) { var m = (a + b) / 2; if (!m) return null; return [n(Math.abs(a - b) / Math.abs(m) * 100) + '%', 'Gap of ' + n(Math.abs(a - b)) + ' divided by the average ' + n(Math.abs(m))]; },
    up: function (a, b) { var r = b * (1 + a / 100); return [n(r), n(b) + ' × ' + n(1 + a / 100, 4) + ', an increase of ' + n(r - b)]; },
    down: function (a, b) { if (a > 100) return null; var r = b * (1 - a / 100); return [C.eur(r), 'You save ' + C.eur(b - r) + '. Working ' + n(b) + ' × ' + n(1 - a / 100, 4)]; },
    orig: function (a, b) { if (a >= 100) return null; var r = b / (1 - a / 100); return [C.eur(r), 'The discount was ' + C.eur(r - b) + '. Working ' + n(b) + ' ÷ ' + n(1 - a / 100, 4)]; },
    mark: function (a, b) {
      if (!a || !b) return null; var g = b - a;
      return ['Markup ' + n(g / a * 100) + '% · Margin ' + n(g / b * 100) + '%', 'Profit of ' + C.eur(g) + ' per item. Markup is on cost, margin is on price.'];
    }
  };
  function run(card) {
    var f = card.dataset.f, a = C.parse(card.querySelector('[data-i="a"]').value), b = C.parse(card.querySelector('[data-i="b"]').value);
    var r = isFinite(a) && isFinite(b) ? F[f](a, b) : null;
    card.querySelector('.pc-r').textContent = r ? r[0] : '–';
    card.querySelector('.pc-s').textContent = r ? r[1] : 'Type two valid numbers.';
    card.querySelectorAll('.fld').forEach(function (x) { var v = x.querySelector('input').value; x.classList.toggle('bad', v.trim() !== '' && !isFinite(C.parse(v))); });
  }
  [].forEach.call(root.querySelectorAll('.pc'), function (card) {
    card.addEventListener('input', function () { run(card); });
    run(card);
  });
})();
