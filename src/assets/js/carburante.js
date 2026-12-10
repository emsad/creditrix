/* Calcolo consumo e costo del carburante.
   Modalità "viaggio": km × consumo (l/100 km oppure km/l) × prezzo al litro, con andata e ritorno e divisione tra passeggeri.
   Modalità "consumo": litri rimessi al pieno ÷ km percorsi → l/100 km, km/l e costo al km. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-carb')) return;
  var mode = 'viaggio', unit = 'l100', last = '';
  function v(id) { var s = $(id).value.trim(); return s ? C.parse(s) : NaN; }
  function fail(msg, f) {
    $('#err').textContent = msg;
    document.querySelectorAll('#f .fld').forEach(function (x) { x.classList.toggle('bad', '#' + x.id === f); });
    if (msg) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; }
  }
  function row(c, a, b) { return '<dt class="' + c + '"><span>' + a + '</span></dt><dd>' + b + '</dd>'; }

  function calc() {
    document.querySelectorAll('[data-m]').forEach(function (g) { g.hidden = g.dataset.m !== mode; });
    $('#cons-u').textContent = unit === 'l100' ? 'l/100 km' : 'km/l';
    var pr = v('#prezzo');
    if (mode === 'viaggio') {
      var km = v('#km'), cons = v('#cons'), pax = v('#pax') || 1, ar = $('#ar').checked;
      if (!(km > 0 && km < 1e6)) return fail('Scrivi i chilometri del viaggio.', '#km-f');
      if (!(cons > 0 && cons < 100)) return fail('Scrivi il consumo della tua auto.', '#cons-f');
      if (!(pr > 0 && pr < 10)) return fail('Scrivi il prezzo del carburante al litro.', '#prezzo-f');
      if (!(pax >= 1 && pax <= 9)) return fail('Le persone vanno da 1 a 9.', '#pax-f');
      fail('');
      var l100 = unit === 'l100' ? cons : 100 / cons, tot = km * (ar ? 2 : 1), litri = tot * l100 / 100, costo = litri * pr;
      $('#r-k').textContent = 'Costo del carburante';
      $('#r-big').textContent = C.eur(costo);
      $('#rows').innerHTML = [row('', 'Chilometri' + (ar ? '<small>andata e ritorno</small>' : ''), C.num(tot, 0) + ' km'),
        row('', 'Litri consumati', C.num(litri, 1) + ' l'),
        row('', 'Costo al km', C.eur(costo / tot)),
        pax > 1 ? row('tot', 'A testa<small>diviso per ' + C.num(pax, 0) + ' persone</small>', C.eur(costo / pax)) : ''].join('');
      $('#r-say').textContent = 'Per ' + C.num(tot, 0) + ' km con un consumo di ' + C.num(l100, 1) + ' litri ogni 100 km usi circa ' + C.num(litri, 1) + ' litri, cioè ' + C.eur(costo) + (pax > 1 ? ', ' + C.eur(costo / pax) + ' a testa.' : '.') + ' Pedaggi e parcheggi sono esclusi.';
      last = 'Viaggio di ' + C.num(tot, 0) + ' km: ' + C.num(litri, 1) + ' l, ' + C.eur(costo) + (pax > 1 ? ' (' + C.eur(costo / pax) + ' a testa)' : '');
    } else {
      var lit = v('#litri'), kmp = v('#kmp');
      if (!(lit > 0 && lit < 1e4)) return fail('Scrivi i litri che hai messo al rifornimento.', '#litri-f');
      if (!(kmp > 0 && kmp < 1e5)) return fail('Scrivi i chilometri percorsi dal pieno precedente.', '#kmp-f');
      fail('');
      var lc = lit / kmp * 100, kml = kmp / lit;
      $('#r-k').textContent = 'Consumo reale';
      $('#r-big').textContent = C.num(lc, 1) + ' l/100 km';
      $('#rows').innerHTML = [row('', 'Chilometri con un litro', C.num(kml, 1) + ' km/l'),
        pr > 0 ? row('', 'Costo al km', C.eur(lit * pr / kmp)) : '',
        pr > 0 ? row('', 'Costo ogni 100 km', C.eur(lc * pr)) : ''].join('');
      $('#r-say').textContent = 'La tua auto consuma ' + C.num(lc, 1) + ' litri ogni 100 km, cioè fa ' + C.num(kml, 1) + ' km con un litro.' + (pr > 0 ? ' Ogni chilometro ti costa ' + C.eur(lit * pr / kmp) + '.' : '');
      last = 'Consumo ' + C.num(lc, 1) + ' l/100 km · ' + C.num(kml, 1) + ' km/l';
    }
  }
  C.group($('#mode'), function (x) { mode = x; calc(); });
  C.group($('#unit'), function (x) {
    var c = v('#cons');
    if (c > 0) $('#cons').value = C.num(100 / c, 1);
    unit = x; calc();
  });
  document.querySelectorAll('#f input').forEach(function (i) { i.addEventListener(i.type === 'checkbox' ? 'change' : 'input', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  calc();
})();
