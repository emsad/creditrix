/* Calcolo percentuale: dieci calcolatrici indipendenti nella stessa pagina. */
(function () {
  'use strict';
  var C = window.CX;
  var root = document.getElementById('calc-pc');
  if (!root) return;
  C.next('Le percentuali servono spesso con prezzi e tasse.', [
    { t: 'Aggiungi l’IVA a un prezzo', d: '22%, 10%, 5% o 4%', u: '/calcolo-iva/' },
    { t: 'Togli l’IVA da un prezzo', d: 'Scorporo dal prezzo ivato', u: '/scorporo-iva/' },
    { t: 'Quanto rende un capitale?', d: 'Interessi semplici e composti', u: '/calcolo-interessi/' }]);
  function n(x, d) { d = d === undefined ? 2 : d; var s = C.num(x, d); return d ? s.replace(/,?0+$/, '') : s; }
  function money(card) { return !!card.querySelector('.fld span') && card.querySelector('.fld span').textContent === '€'; }

  var F = {
    of: function (a, b) { var r = b * a / 100; return [n(r), b + ' × ' + n(a) + ' ÷ 100']; },
    what: function (a, b) { if (!b) return null; var r = a / b * 100; return [n(r) + '%', n(a) + ' ÷ ' + n(b) + ' × 100']; },
    inc: function (a, b) { if (!b) return null; var r = a / b * 100; return [n(r) + '%', 'La voce pesa ' + n(r) + ' su 100. Calcolo ' + n(a) + ' ÷ ' + n(b) + ' × 100']; },
    scorp: function (a, b) { if (a <= -100) return null; var r = b / (1 + a / 100); return [n(r), 'Quota scorporata ' + n(b - r) + '. Calcolo ' + n(b) + ' ÷ ' + n(1 + a / 100, 4)]; },
    rib: function (a, b) {
      if (!a) return null; var r = (a - b) / a * 100;
      return [n(r, 3) + '%', 'Sconto di ' + C.eur(a - b) + ' sulla base d’asta. Calcolo ' + n(a - b) + ' ÷ ' + n(a) + ' × 100'];
    },
    chg: function (a, b) {
      if (!a) return null; var r = (b - a) / Math.abs(a) * 100;
      return [(r > 0 ? '+' : r < 0 ? '−' : '') + n(Math.abs(r)) + '%', (r >= 0 ? 'Aumento' : 'Diminuzione') + ' di ' + n(Math.abs(b - a)) + ' su ' + n(a)];
    },
    up: function (a, b) { var r = b * (1 + a / 100); return [n(r), n(b) + ' × ' + n(1 + a / 100, 4) + ', aumento di ' + n(r - b)]; },
    down: function (a, b) { if (a > 100) return null; var r = b * (1 - a / 100); return [C.eur(r), 'Risparmi ' + C.eur(b - r) + '. Calcolo ' + n(b) + ' × ' + n(1 - a / 100, 4)]; },
    orig: function (a, b) { if (a >= 100) return null; var r = b / (1 - a / 100); return [C.eur(r), 'Lo sconto era di ' + C.eur(r - b) + '. Calcolo ' + n(b) + ' ÷ ' + n(1 - a / 100, 4)]; },
    mark: function (a, b) {
      if (!a || !b) return null; var g = b - a;
      return ['Ricarico ' + n(g / a * 100) + '% · Margine ' + n(g / b * 100) + '%', 'Guadagno ' + C.eur(g) + ' a pezzo. Il ricarico è sul costo, il margine sul prezzo.'];
    }
  };

  function run(card) {
    var f = card.dataset.f, a = C.parse(card.querySelector('[data-i="a"]').value), b = C.parse(card.querySelector('[data-i="b"]').value);
    var r = isFinite(a) && isFinite(b) ? F[f](a, b) : null;
    card.querySelector('.pc-r').textContent = r ? r[0] : '–';
    card.querySelector('.pc-s').textContent = r ? r[1] : 'Scrivi due numeri validi.';
    card.querySelectorAll('.fld').forEach(function (x) { var v = x.querySelector('input').value; x.classList.toggle('bad', v.trim() !== '' && !isFinite(C.parse(v))); });
  }
  [].forEach.call(root.querySelectorAll('.pc'), function (card) {
    card.addEventListener('input', function () { run(card); });
    run(card);
  });
})();
