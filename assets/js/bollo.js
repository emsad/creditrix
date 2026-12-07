/* Bollo auto: importo con le tariffe base nazionali (L. 296/2006, art. 1 c. 321) e verifica dell'esenzione 2027
   (DL 162/2026 art. 2, convertito dalla L. 209/2026): persona fisica, una sola autovettura a benzina o gasolio, anche ibrida, fino a 80 kW,
   assicurata, con scadenza ordinaria del pagamento nel 2027. Le Regioni possono applicare tariffe diverse. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-bollo')) return;
  var T = { 0: [3.00, 4.50], 1: [2.90, 4.35], 2: [2.80, 4.20], 3: [2.70, 4.05], 4: [2.58, 3.87], 5: [2.58, 3.87], 6: [2.58, 3.87] };
  var CV = 0.73549875, unit = 'kw', last = '';
  function calc() {
    var p = C.parse($('#pot').value), kwf = unit === 'cv' ? p * CV : p, kw = Math.floor(kwf + 1e-9), eu = $('#euro').value, ali = $('#ali').value;
    var pf = $('#pf').checked, other = $('#other').checked, sc = $('#scad').value;
    if (!(kw > 0) || kw > 2000) { $('#err').textContent = 'Inserisci la potenza in kW o in CV.'; $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; last = ''; return; }
    $('#err').textContent = '';
    var t = T[eu], amt = Math.min(kw, 100) * t[0] + Math.max(0, kw - 100) * t[1];
    var fuelOk = ali === 'benzina' || ali === 'gasolio' || ali === 'ibrida';
    var why = [];
    if (!pf) why.push('l’esenzione è solo per le persone fisiche');
    if (!fuelOk) why.push('vale solo per auto a benzina o gasolio, anche ibride');
    if (kw > 80) why.push('la potenza supera 80 kW');
    if (other) why.push('hai un’altra auto fino a 80 kW meno potente, che ha la precedenza');
    if (sc === '2026') why.push('la scadenza ordinaria è nel 2026, quindi quel bollo va pagato');
    var ex = !why.length;
    var R = [['c1', 'Bollo annuo con tariffa base', C.eur(amt)], ['', 'Potenza considerata', kw + ' kW (' + C.num(kw / CV, 0) + ' CV)'], ['', 'Tariffa Euro ' + eu, C.num(t[0], 2) + ' €/kW fino a 100 kW' + (kw > 100 ? ', ' + C.num(t[1], 2) + ' € oltre' : '')]];
    R.push([ex ? 'tot' : 'c2', 'Esenzione 2027', ex ? 'sì, non paghi' : 'no']);
    $('#rows').innerHTML = R.map(function (r) { return '<dt class="' + r[0] + '">' + r[1] + '</dt><dd>' + r[2] + '</dd>'; }).join('');
    $('#r-big').textContent = ex ? '0 € nel 2027' : C.eur(amt);
    var say = ex ? 'Con questi dati rientri nell’esenzione 2027: il bollo con scadenza nel 2027 non si paga, purché l’auto sia assicurata. Non serve fare domanda.' : 'Niente esenzione 2027 perché ' + why.join(', ') + '.';
    if (ali === 'gpl' || ali === 'elettrica') say += ' Per auto elettriche, a GPL o metano molte Regioni prevedono esenzioni o riduzioni proprie.';
    say += ' L’importo usa la tariffa base nazionale: alcune Regioni applicano tariffe diverse, controlla con il calcolatore ACI o della tua Regione.';
    if (kw > 185) say += ' Oltre 185 kW paghi anche il superbollo.';
    $('#r-say').textContent = say;
    last = 'Bollo ' + kw + ' kW Euro ' + eu + ': ' + C.eur(amt) + ' l’anno con tariffa base. Esenzione 2027: ' + (ex ? 'sì' : 'no');
    C.state({ kw: unit === 'kw' ? $('#pot').value : '', cv: unit === 'cv' ? $('#pot').value : '', euro: eu, ali: ali });
    C.next('E adesso?', [
      { t: 'Superbollo', d: 'Per le auto oltre 185 kW', u: '/calcolo-superbollo/?kw=' + kw },
      { t: 'Passaggio di proprietà', d: 'Quanto costa intestare un’auto', u: '/costo-passaggio-di-proprieta/?kw=' + kw },
      { t: 'Da CV a kW', d: 'Converti la potenza', u: '/cv-kw/' }]);
  }
  C.group($('#unit'), function (v) {
    var p = C.parse($('#pot').value);
    if (p > 0 && v !== unit) $('#pot').value = C.num(v === 'cv' ? p / CV : p * CV, 0).replace(/\./g, '');
    unit = v; $('#u').textContent = v === 'cv' ? 'CV' : 'kW'; calc();
  });
  $('#f').addEventListener('input', calc); $('#f').addEventListener('change', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (P.cv) { $('#unit [data-v=cv]').click(); $('#pot').value = P.cv; } else if (P.kw) $('#pot').value = P.kw;
  if (P.euro) $('#euro').value = P.euro; if (P.ali) $('#ali').value = P.ali;
  calc();
})();
