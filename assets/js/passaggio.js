/* Costo passaggio di proprietà auto 2026.
   IPT (DM 27/11/1998 n. 435, D.Lgs. 446/1997 art. 56; dal 2011 in proporzione ai kW, L. 148/2011):
   fino a 53 kW 150,81 €, oltre 3,5119 € per ogni kW, più la maggiorazione della Provincia fino al 30%.
   Costi fissi: emolumenti ACI 27 €, diritti Motorizzazione 10,20 €, bollo istanza 32 €, bollo DU 16 €, bollo autentica 16 €. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-passaggio')) return;
  var CV = 0.73549875, last = '', unit = 'kw';
  var FIX = [['Emolumenti ACI (PRA)', 27], ['Diritti Motorizzazione', 10.2], ['Bollo istanza unificata', 32], ['Bollo Documento Unico', 16], ['Bollo autentica della firma', 16]];
  function calc() {
    var p = C.parse($('#pot').value), kw = unit === 'cv' ? p * CV : p, mg = parseFloat($('#mag').value), ag = $('#ag').checked ? C.parse($('#fee').value) || 0 : 0;
    $('#p-fee').hidden = !$('#ag').checked;
    if (!(kw > 0) || kw > 2000) { $('#err').textContent = 'Inserisci la potenza dell’auto.'; $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; return; }
    $('#err').textContent = '';
    var base = kw <= 53 ? 150.81 : 3.5119 * kw, ipt = C.round2(base * (1 + mg / 100));
    var fix = FIX.reduce(function (s, f) { return s + f[1]; }, 0), tot = C.round2(ipt + fix + ag);
    var R = [['c1', 'IPT' + (mg ? ' con maggiorazione ' + mg + '%' : ''), C.eur(ipt)]];
    FIX.forEach(function (f) { R.push(['', f[0], C.eur(f[1])]); });
    if (ag) R.push(['c2', 'Agenzia', C.eur(ag)]);
    R.push(['tot', 'Totale passaggio', C.eur(tot)]);
    $('#rows').innerHTML = R.map(function (r) { return '<dt class="' + r[0] + '">' + r[1] + '</dt><dd>' + r[2] + '</dd>'; }).join('');
    $('#r-big').textContent = C.eur(tot);
    $('#r-say').textContent = (kw <= 53 ? 'Fino a 53 kW l’IPT è fissa, 150,81 € più la maggiorazione. ' : 'Oltre 53 kW l’IPT è 3,5119 € per ogni kW, cioè ' + C.num(kw, kw % 1 ? 2 : 0) + ' kW × 3,5119 €, più la maggiorazione. ') + 'Di solito paga chi compra, ma venditore e compratore possono accordarsi diversamente.';
    last = 'Passaggio di proprietà ' + C.num(kw, 0) + ' kW: IPT ' + C.eur(ipt) + ', totale ' + C.eur(tot);
    C.state({ kw: unit === 'kw' ? $('#pot').value : '', cv: unit === 'cv' ? $('#pot').value : '', mag: mg !== 30 ? mg : '', agenzia: ag ? $('#fee').value : '' });
    C.next('E adesso?', [
      { t: 'Superbollo', d: 'Se l’auto supera i 185 kW', u: '/calcolo-superbollo/?kw=' + Math.round(kw) },
      { t: 'Verifica IBAN', d: 'Prima di fare il bonifico al venditore', u: '/verifica-iban/' },
      { t: 'Calcolo percentuale', d: 'Quanto pesa il passaggio sul prezzo', u: '/calcolo-percentuale/' }]);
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
  if (P.mag) $('#mag').value = P.mag;
  if (P.agenzia) { $('#ag').checked = true; $('#fee').value = P.agenzia; }
  calc();
  window.CX.passaggio = { calc: calc };
})();
