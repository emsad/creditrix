/* Calcolo NASpI 2026 (D.Lgs. 22/2015 artt. 4-5, circolare INPS n. 4/2026).
   75% della retribuzione media fino a 1.456,72 €, più 25% dell'eccedenza, massimo 1.584,70 €.
   Riduzione del 3% al mese dal 6° mese (dall'8° se 55 anni o più alla domanda). Durata = metà delle settimane degli ultimi 4 anni, massimo 104. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-naspi')) return;
  var SOGLIA = 1456.72, MAX = 1584.70, WM = 4.33, last = '';
  var src = 'ral';
  function calc() {
    var w = parseInt($('#sett').value, 10), old = $('#over55').checked, med;
    if (src === 'ral') { var ral = C.parse($('#ral').value); med = ral / 12; }
    else { var imp = C.parse($('#imp').value); med = w > 0 ? imp / w * WM : NaN; }
    if (!(med > 0) || !(w >= 1)) { $('#err').textContent = 'Inserisci la retribuzione e le settimane di contributi.'; $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#tab').innerHTML = ''; last = ''; return; }
    if (w > 208) w = 208;
    $('#err').textContent = w < 13 ? 'Con meno di 13 settimane di contributi negli ultimi 4 anni la NASpI non spetta.' : '';
    var base = med <= SOGLIA ? med * .75 : SOGLIA * .75 + (med - SOGLIA) * .25, capped = base > MAX;
    var first = Math.min(base, MAX), weeks = Math.min(104, Math.floor(w / 2)), months = weeks / WM, from = old ? 8 : 6;
    var rows = [], tot = 0, a = first, full = Math.floor(months), frac = months - full;
    for (var m = 1; m <= Math.ceil(months); m++) {
      if (m >= from) a = a * .97;
      var part = m <= full ? 1 : frac, amt = a * part; tot += amt;
      rows.push('<tr><td>' + m + (part < 1 ? ' (in parte)' : '') + '</td><td>' + C.eur(amt) + '</td></tr>');
    }
    $('#r-big').textContent = C.eur(first);
    var R = [['c1', 'Primo mese, lordo', C.eur(first)], ['', 'Retribuzione media mensile', C.eur(med)], ['', 'Durata', weeks + ' settimane, circa ' + C.num(months, 1) + ' mesi'],
      ['c2', 'Riduzione del 3% al mese', 'dal ' + from + '° mese'], ['', 'Ultimo mese, lordo', C.eur(a)], ['tot', 'Totale in tutto il periodo', C.eur(tot)]];
    $('#rows').innerHTML = R.map(function (q) { return '<dt class="' + q[0] + '">' + q[1] + '</dt><dd>' + q[2] + '</dd>'; }).join('');
    $('#r-say').textContent = (capped ? 'Hai raggiunto il massimo del 2026, ' + C.eur(MAX) + ' al mese. ' : '') + 'Sono importi lordi: sulla NASpI si paga l’IRPEF come su uno stipendio.';
    $('#tab').innerHTML = '<table><thead><tr><th>Mese</th><th>NASpI lorda</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>';
    last = 'NASpI 2026: primo mese ' + C.eur(first) + ' lordi, durata ' + weeks + ' settimane, totale ' + C.eur(tot);
    C.state(src === 'ral' ? { ral: $('#ral').value, sett: $('#sett').value, over55: old ? 1 : '' } : { imp: $('#imp').value, sett: $('#sett').value, over55: old ? 1 : '' });
    C.next('E adesso?', [
      { t: 'Calcolo TFR', d: 'Quanto ti spetta alla fine del rapporto', u: '/calcolo-tfr/' },
      { t: 'Stipendio netto', d: 'Dal lordo al netto in busta paga', u: '/calcolo-stipendio-netto/' },
      { t: 'Tasse partita IVA', d: 'Se pensi di metterti in proprio', u: '/calcolo-tasse-partita-iva/' }]);
  }
  C.group($('#src'), function (v) { src = v; $('#p-ral').hidden = v !== 'ral'; $('#p-imp').hidden = v !== 'imp'; calc(); });
  $('#f').addEventListener('input', calc); $('#f').addEventListener('change', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (P.ral) $('#ral').value = P.ral;
  if (P.imp) { $('#imp').value = P.imp; $('#src [data-v=imp]').click(); }
  if (P.sett) $('#sett').value = P.sett;
  if (P.over55) $('#over55').checked = true;
  calc();
  window.CX.naspi = { calc: calc };
})();
