/* Calcolo BMI (indice di massa corporea) per adulti.
   BMI = peso (kg) / altezza (m)^2. Classi OMS: <16 / 16-16,99 / 17-18,49 / 18,5-24,99 / 25-29,99 / 30-34,99 / 35-39,99 / >=40.
   Peso nella norma per l'altezza: da 18,5 × h² a 24,99 × h². */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-bmi')) return;
  var last = '';
  var CL = [[16, 'Grave magrezza'], [17, 'Magrezza moderata'], [18.5, 'Lieve magrezza'], [25, 'Normopeso'],
    [30, 'Sovrappeso'], [35, 'Obesità di I grado'], [40, 'Obesità di II grado'], [Infinity, 'Obesità di III grado']];
  function v(id) { var s = $(id).value.trim(); return s ? C.parse(s) : NaN; }
  function fail(msg, f) {
    $('#err').textContent = msg;
    document.querySelectorAll('#f .fld').forEach(function (x) { x.classList.toggle('bad', '#' + x.id === f); });
    if (msg) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#r-k').textContent = 'Il tuo BMI'; last = ''; }
  }
  function row(c, a, b) { return '<dt class="' + c + '"><span>' + a + '</span></dt><dd>' + b + '</dd>'; }
  function cls(b) { for (var i = 0; i < CL.length; i++) if (b < CL[i][0]) return CL[i][1]; }
  function calc() {
    var kg = v('#peso'), cm = v('#alt');
    if (!(kg >= 20 && kg <= 400)) return fail('Scrivi il tuo peso in kg, tra 20 e 400.', '#peso-f');
    if (!(cm >= 100 && cm <= 250)) return fail('Scrivi la tua altezza in centimetri, tra 100 e 250.', '#alt-f');
    fail('');
    var kgs = C.num(kg, kg % 1 ? 1 : 0), h = cm / 100, h2 = h * h, b = kg / h2, r1 = Math.round(b * 10) / 10, c = cls(r1);
    var lo = 18.5 * h2, hi = 24.99 * h2, diff = kg > hi ? kg - hi : kg < lo ? lo - kg : 0;
    $('#r-k').textContent = c;
    $('#r-big').textContent = C.num(r1, 1);
    $('#rows').innerHTML = [row('', 'Classe OMS', c),
      row('', 'Peso nella norma<small>per ' + C.num(cm, 0) + ' cm di altezza</small>', C.num(lo, 1) + '–' + C.num(hi, 1) + ' kg'),
      diff ? row('tot', kg > hi ? 'Sopra il limite' : 'Sotto il limite', C.num(diff, 1) + ' kg') : ''].join('');
    $('#r-say').textContent = 'Con ' + kgs + ' kg per ' + C.num(cm, 0) + ' cm il tuo BMI è ' + C.num(r1, 1) + ': ' + c.charAt(0).toLowerCase() + c.slice(1) + ' secondo la classificazione OMS. Per la tua altezza il peso nella norma va da ' + C.num(lo, 1) + ' a ' + C.num(hi, 1) + ' kg.' + (diff ? ' Sei ' + C.num(diff, 1) + ' kg ' + (kg > hi ? 'sopra' : 'sotto') + ' quel limite.' : '');
    last = 'BMI ' + C.num(r1, 1) + ' (' + c + ') · ' + C.num(kg, 1) + ' kg, ' + C.num(cm, 0) + ' cm';
  }
  document.querySelectorAll('#f input').forEach(function (i) { i.addEventListener('input', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  calc();
})();
