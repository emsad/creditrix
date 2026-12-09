/* Danno biologico per lesioni di lieve entità, 1-9 punti (art. 139 D.Lgs. 209/2005, Codice delle assicurazioni private).
   Permanente = punti × valore del primo punto × coefficiente (1; 1,1; 1,2; 1,3; 1,5; 1,7; 1,9; 2,1; 2,3)
                × (1 − 0,5% per ogni anno di età dall'undicesimo).
   Temporaneo = giorni × importo giornaliero × percentuale di inabilità. Personalizzazione fino al 20% (comma 3).
   Importi da aprile 2026: DM MIMIT 20 luglio 2026, GU 173 del 28/7/2026: 988,45 € il primo punto, 57,64 € al giorno.
   AGGIORNARE ogni estate con il nuovo decreto. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-danno')) return;
  var PUNTO = 988.45, GIORNO = 57.64, last = '';
  var COEF = [0, 1, 1.1, 1.2, 1.3, 1.5, 1.7, 1.9, 2.1, 2.3];

  function permanente(p, eta) { return p * PUNTO * COEF[p] * (1 - 0.005 * Math.max(0, eta - 10)); }
  function v(id) { var s = $(id).value.trim(); return s ? C.parse(s) : 0; }

  function fail(m, f) {
    $('#err').textContent = m;
    document.querySelectorAll('#f .fld').forEach(function (x) { x.classList.toggle('bad', '#' + x.id === f); });
    if (m) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; }
  }

  function calc() {
    var p = Math.round(v('#punti')), eta = Math.round(v('#eta')), t100 = v('#t100'), t75 = v('#t75'), t50 = v('#t50'), t25 = v('#t25'), pers = v('#pers');
    if (!(p >= 0 && p <= 9)) return fail('I punti di invalidità permanente vanno da 0 a 9. Sopra il 9% si usa la Tabella unica nazionale.', '#punti-f');
    if (!(eta >= 0 && eta <= 110)) return fail('Scrivi l’età al momento dell’incidente.', '#eta-f');
    var bad = [['#t100', '#t100-f'], ['#t75', '#t75-f'], ['#t50', '#t50-f'], ['#t25', '#t25-f']].filter(function (x) { var a = v(x[0]); return !isFinite(a) || a < 0 || a > 3650; })[0];
    if (bad) return fail('Controlla i giorni di inabilità temporanea.', bad[1]);
    if (!(pers >= 0 && pers <= 20)) return fail('La personalizzazione va da 0 al 20%.', '#pers-f');
    fail('');
    var perm = p ? C.round2(permanente(p, eta)) : 0;
    var temp = C.round2(GIORNO * (t100 + t75 * 0.75 + t50 * 0.5 + t25 * 0.25));
    var base = C.round2(perm + temp), extra = C.round2(base * pers / 100), tot = C.round2(base + extra);
    $('#r-big').textContent = C.eur(tot);
    var rows = [['c1', 'Danno permanente' + (p ? ' (' + p + (p === 1 ? ' punto' : ' punti') + ')' : ''), C.eur(perm)], ['c2', 'Danno temporaneo', C.eur(temp)]];
    if (extra) rows.push(['c3', 'Personalizzazione ' + C.num(pers, 0) + '%', C.eur(extra)]);
    rows.push(['tot', 'Totale', C.eur(tot)]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + x[2] + '</dd>'; }).join('');
    $('#b1').style.width = (tot ? perm / tot * 100 : 0) + '%'; $('#b2').style.width = (tot ? temp / tot * 100 : 0) + '%'; $('#b3').style.width = (tot ? extra / tot * 100 : 0) + '%';
    var days = t100 + t75 + t50 + t25;
    $('#r-say').textContent = 'Con ' + p + (p === 1 ? ' punto' : ' punti') + ' di invalidità permanente a ' + eta + ' anni' + (days ? ' e ' + C.num(days, 0) + ' giorni di inabilità temporanea' : '') + ', le tabelle 2026 danno circa ' + C.eur(tot) + '.';
    $('#r-note').textContent = 'Valori dal DM 20 luglio 2026, in vigore da aprile 2026. Il calcolo vale per le lesioni lievi da incidente stradale e da responsabilità sanitaria. Spese mediche, danni al veicolo e mancato guadagno si aggiungono a parte.';
    last = 'Danno biologico ' + C.eur(tot) + ' · ' + rows.map(function (x) { return x[1] + ' ' + x[2]; }).join(' · ');
    C.next('Altri conti utili dopo un sinistro.', [
      { t: 'Quanto costa la causa?', d: 'Contributo unificato per valore e grado', u: '/calcolo-contributo-unificato/' },
      { t: 'Interessi sul risarcimento?', d: 'Interessi legali tra due date', u: '/calcolo-interessi-legali/' },
      { t: 'Quanto chiede l’avvocato?', d: 'Compenso con i parametri forensi', u: '/calcolo-compenso-avvocato/' }]);
    C.state({ punti: $('#punti').value.trim(), eta: $('#eta').value.trim(), itt: $('#t100').value.trim(), itp75: $('#t75').value.trim(), itp50: $('#t50').value.trim(), itp25: $('#t25').value.trim(), pers: $('#pers').value.trim() });
  }

  ['#punti', '#eta', '#t100', '#t75', '#t50', '#t25', '#pers'].forEach(function (s) { $(s).addEventListener('input', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var Q = C.params();
  ['punti:#punti', 'eta:#eta', 'itt:#t100', 'itp75:#t75', 'itp50:#t50', 'itp25:#t25', 'pers:#pers'].forEach(function (x) { var k = x.split(':'); if (Q[k[0]]) $(k[1]).value = Q[k[0]]; });
  calc();
  window.CX.danno = { permanente: permanente };
})();
