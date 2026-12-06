/* Convertitore lire euro: cambio fisso 1 € = 1.936,27 lire (Reg. CE 2866/98).
   Valore di oggi: coefficienti ISTAT FOI per tradurre i valori monetari di ogni anno dal 1861 in valori del 2025
   (file coefficienti_annuali_1861_2025, ISTAT, aggiornato maggio 2026). Lire × coefficiente ÷ 1.936,27 = euro del 2025. Aggiornare ogni anno. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-lire')) return;
  var X = 1936.27, Y0 = 1861, YN = 2025, K = [11324.851,11256.215,11593.48,11920.895,12123.208,11997.904,11710.438,11256.215,11188.407,11028.952,10698.592,9466.236,8929.209,8719.603,10182.432,9623.189,9249.38,9603.286,9723.956,9380.179,10028.486,10272.542,10613.003,10823.284,10588.8,10600.888,10625.146,10493.082,10318.197,9963.924,9996.101,10082.929,10306.745,10352.706,10410.737,10457.632,10481.239,10410.737,10576.74,10528.773,10516.849,10588.8,10283.918,10160.151,10149.047,9963.924,9514.731,9613.227,9889.646,9623.189,9389.664,9304.988,9286.378,9286.378,8678.858,6935.308,4903.05,3516.235,3463.774,2635.929,2228.018,2241.462,2254.522,2177.856,1938.701,1797.247,1965.787,2121.146,2087.765,2156.113,2386.63,2450.878,2604.874,2746.636,2708.188,2517.998,2300.316,2136.273,2045.908,1753.139,1515.154,1310.895,781.682,175.898,89.309,75.674,46.695,44.102,43.464,44.057,40.156,38.519,37.785,36.795,35.793,34.095,33.448,31.921,32.053,31.225,30.338,28.866,26.848,25.345,24.29,23.813,23.346,23.052,22.423,21.338,20.322,19.241,17.433,14.595,12.456,10.69,9.052,8.05,6.955,5.741,4.837,4.157,3.615,3.27,3.011,2.838,2.712,2.584,2.424,2.285,2.147,2.039,1.955,1.881,1.785,1.718,1.689,1.659,1.633,1.592,1.551,1.514,1.478,1.449,1.425,1.397,1.373,1.33,1.32,1.3,1.266,1.229,1.215,1.213,1.214,1.215,1.202,1.189,1.183,1.187,1.165,1.078,1.023,1.014,1], mode = 'le', last = '';
  function coef(y) { return K[y - Y0]; }
  function fill() { var h = ''; for (var y = 2001; y >= Y0; y--) h += '<option' + (y === 1980 ? ' selected' : '') + '>' + y + '</option>'; $('#anno').innerHTML = h; }
  function setMode(v) {
    mode = v; $('#kind').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); });
    $('#amt-l').textContent = v === 'el' ? 'Importo in euro' : 'Importo in lire';
    $('#amt-u').textContent = v === 'el' ? '€' : 'L.';
    $('#yr').hidden = v !== 'oggi';
  }
  function calc() {
    var a = C.parse($('#amt').value);
    if (!isFinite(a) || a < 0 || a > 1e15) { $('#err').textContent = 'Scrivi un importo, per esempio 1.000.000.'; $('#amt-f').classList.add('bad'); $('#r-big').textContent = '–'; last = ''; return; }
    $('#err').textContent = ''; $('#amt-f').classList.remove('bad');
    var rows, big, say, chip, y = +$('#anno').value;
    if (mode === 'le') { var e = a / X; chip = 'In euro'; big = C.eur(e); rows = [['', 'Lire', C.num(a, 0) + ' L.'], ['', 'Cambio fisso', '1 € = 1.936,27 L.'], ['tot', 'Euro', C.eur(e)]]; say = C.num(a, 0) + ' lire sono ' + C.eur(e) + ' al cambio ufficiale. È il valore nominale, senza l’inflazione.'; }
    else if (mode === 'el') { var l = a * X; chip = 'In lire'; big = C.num(Math.round(l), 0) + ' L.'; rows = [['', 'Euro', C.eur(a)], ['', 'Cambio fisso', '1 € = 1.936,27 L.'], ['tot', 'Lire', C.num(Math.round(l), 0) + ' L.']]; say = C.eur(a) + ' corrispondono a ' + C.num(Math.round(l), 0) + ' lire.'; }
    else { var nom = a / X, k = coef(y), oggi = a * k / X; chip = 'Valore di oggi, in euro del ' + YN; big = C.eur(oggi);
      rows = [['', 'Lire del ' + y, C.num(a, 0) + ' L.'], ['', 'Al cambio fisso', C.eur(nom)], ['c2', 'Coefficiente ISTAT ' + y + ' → ' + YN, C.num(k, 3)], ['tot', 'Valore in euro del ' + YN, C.eur(oggi)]];
      say = C.num(a, 0) + ' lire del ' + y + ' valgono circa ' + C.eur(oggi) + ' di oggi, cioè ' + C.num(k, k < 10 ? 2 : 0) + ' volte il valore al cambio fisso.'; }
    $('#r-k').textContent = chip; $('#r-big').textContent = big;
    $('#rows').innerHTML = rows.map(function (q) { return '<dt class="' + q[0] + '">' + q[1] + '</dt><dd>' + q[2] + '</dd>'; }).join('');
    $('#r-say').textContent = say;
    $('#r-note').textContent = mode === 'oggi' ? 'Rivalutazione con l’indice ISTAT dei prezzi al consumo FOI, media dell’anno. Per un periodo preciso al mese usa la rivalutazione ISTAT.' : 'Cambio fissato il 31 dicembre 1998 e valido dal 1° gennaio 1999.';
    last = rows.map(function (q) { return q[1] + ': ' + q[2]; }).join(' · ');
    C.state({ modo: mode === 'le' ? '' : mode, importo: $('#amt').value.trim(), anno: mode === 'oggi' && y !== 1980 ? y : '' });
    C.next('Altri conti con i soldi', [
      { t: 'Rivalutazione ISTAT', d: 'Affitti, assegni e crediti al mese', u: '/rivalutazione-istat/' },
      { t: 'Interesse composto', d: 'Quanto crescono i risparmi', u: '/calcolo-interessi/' },
      { t: 'Calcolo percentuale', d: 'Aumenti, sconti e variazioni', u: '/calcolo-percentuale/' }]);
  }
  fill();
  C.group($('#kind'), function (v) { setMode(v); calc(); });
  $('#amt').addEventListener('input', calc); $('#anno').addEventListener('change', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (P.importo) $('#amt').value = P.importo;
  if (P.anno && +P.anno >= Y0 && +P.anno <= 2001) $('#anno').value = P.anno;
  setMode(P.modo === 'el' || P.modo === 'oggi' ? P.modo : 'le');
  calc();
})();
