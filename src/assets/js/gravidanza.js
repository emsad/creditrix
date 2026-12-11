/* Calcolo settimane di gravidanza e data presunta del parto.
   Regola di Naegele: parto presunto = primo giorno dell'ultima mestruazione (UM) + 280 giorni, con ciclo di 28 giorni.
   Ciclo diverso: si sposta la UM di (ciclo - 28) giorni. Dal concepimento: UM equivalente = concepimento - 14 giorni.
   Trimestri: 1° fino a 13+6, 2° da 14+0 a 27+6, 3° da 28+0. Nessun dato salvato o messo nell'URL. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-grav')) return;
  var DAY = 864e5, MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
    GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'], mode = 'um', last = '';
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(t) { var x = new Date(t); return x.getUTCFullYear() + '-' + pad(x.getUTCMonth() + 1) + '-' + pad(x.getUTCDate()); }
  function U(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function today() { var n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); }
  function fmt(t) { var x = new Date(t); return GG[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MESI[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); }
  function sw(d) { var w = Math.floor(d / 7), g = d % 7; return w + (w === 1 ? ' settimana' : ' settimane') + (g ? ' e ' + g + (g === 1 ? ' giorno' : ' giorni') : ''); }
  function row(c, a, b) { return '<dt class="' + c + '"><span>' + a + '</span></dt><dd>' + b + '</dd>'; }
  function fail(msg) {
    $('#err').textContent = msg;
    if (msg) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; }
  }
  function calc() {
    document.querySelectorAll('[data-m]').forEach(function (g) { g.hidden = g.dataset.m !== mode; });
    $('#d-l').textContent = mode === 'um' ? 'Primo giorno dell’ultima mestruazione' : 'Data del concepimento';
    var s = $('#d').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return fail('Scegli la data.');
    var cy = mode === 'um' ? C.parse($('#ciclo').value || '28') : 28;
    if (!(cy >= 21 && cy <= 45)) return fail('La durata del ciclo va da 21 a 45 giorni.');
    var um = mode === 'um' ? U(s) + (Math.round(cy) - 28) * DAY : U(s) - 14 * DAY, t = today(), ga = Math.round((t - um) / DAY), dpp = um + 280 * DAY;
    if (ga < 0) return fail('La data è nel futuro: scegli una data passata.');
    if (ga > 300) return fail('La data è troppo lontana: sono passate più di 42 settimane.');
    fail('');
    var w = Math.floor(ga / 7), tri = w < 14 ? 'Primo' : w < 28 ? 'Secondo' : 'Terzo', toD = Math.round((dpp - t) / DAY);
    $('#r-big').textContent = w + '+' + (ga % 7);
    $('#rows').innerHTML = [row('', 'Settimane compiute', sw(ga)),
      row('', 'Trimestre', tri),
      row('tot', 'Parto presunto', fmt(dpp)),
      row('', toD >= 0 ? 'Mancano' : 'Oltre il termine di', C.num(Math.abs(toD), 0) + (Math.abs(toD) === 1 ? ' giorno' : ' giorni')),
      row('', 'Concepimento stimato<small>±2-3 giorni</small>', fmt(um + 14 * DAY)),
      row('', 'Inizio terzo trimestre', fmt(um + 196 * DAY))].join('');
    $('#r-say').textContent = 'Oggi sei a ' + sw(ga) + ' di gravidanza, cioè ' + w + '+' + (ga % 7) + ', nel ' + tri.toLowerCase() + ' trimestre. La data presunta del parto è ' + fmt(dpp) + '. È una stima: la data più precisa è quella dell’ecografia del primo trimestre.';
    last = 'Gravidanza ' + w + '+' + (ga % 7) + ' · parto presunto ' + fmt(dpp);
  }
  $('#d').value = iso(today() - 70 * DAY);
  $('#d').max = iso(today());
  C.group($('#mode'), function (x) { mode = x; calc(); });
  document.querySelectorAll('#f input').forEach(function (i) { i.addEventListener('input', calc); i.addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  calc();
})();
