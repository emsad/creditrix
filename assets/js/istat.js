/* Rivalutazione ISTAT con l'indice FOI senza tabacchi (prezzi al consumo per le famiglie di operai e impiegati).
   Procedura ISTAT (nota "Indice dei prezzi per le rivalutazioni monetarie", gennaio 2026): coefficiente = indice finale ÷ indice iniziale × coefficienti di raccordo
   tra le basi attraversate (1995→2010 1,373; 2010→2015 1,071; 2015→2025 1,214), arrotondato a 3 decimali; variazione arrotondata a 1 decimale.
   Indici mensili 2000-2026 dalle tavole ISTAT (ripubblicate dalla CCIAA di Genova), agosto e settembre 2026 ricavati dai coefficienti TFR ISTAT e coerenti.
   AGGIORNARE ogni mese con il nuovo indice (esce verso metà mese successivo). Ultimo: novembre 2026 = 105,1 base 2025 (dicembre esce il 15/1/2027). */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-istat')) return;
  var FOI = {
    2000: [1995, [110.5,111.0,111.3,111.4,111.7,112.1,112.3,112.3,112.5,112.8,113.3,113.4]],
    2001: [1995, [113.9,114.3,114.4,114.8,115.1,115.3,115.3,115.3,115.4,115.7,115.9,116.0]],
    2002: [1995, [116.5,116.9,117.2,117.5,117.7,117.9,118.0,118.2,118.4,118.7,119.0,119.1]],
    2003: [1995, [119.6,119.8,120.2,120.4,120.5,120.6,120.9,121.1,121.4,121.5,121.8,121.8]],
    2004: [1995, [122.0,122.4,122.5,122.8,123.0,123.3,123.4,123.6,123.6,123.6,123.9,123.9]],
    2005: [1995, [123.9,124.3,124.5,124.9,125.1,125.3,125.6,125.8,125.9,126.1,126.1,126.3]],
    2006: [1995, [126.6,126.9,127.1,127.4,127.8,127.9,128.2,128.4,128.4,128.2,128.3,128.4]],
    2007: [1995, [128.5,128.8,129.0,129.2,129.6,129.9,130.2,130.4,130.4,130.8,131.3,131.8]],
    2008: [1995, [132.2,132.5,133.2,133.5,134.2,134.8,135.4,135.5,135.2,135.2,134.7,134.5]],
    2009: [1995, [134.2,134.5,134.5,134.8,135.1,135.3,135.3,135.8,135.4,135.5,135.6,135.8]],
    2010: [1995, [136.0,136.2,136.5,137.0,137.1,137.1,137.6,137.9,137.5,137.8,137.9,138.4]],
    2011: [2010, [101.2,101.5,101.9,102.4,102.5,102.6,102.9,103.2,103.2,103.6,103.7,104.0]],
    2012: [2010, [104.4,104.8,105.2,105.7,105.6,105.8,105.9,106.4,106.4,106.4,106.2,106.5]],
    2013: [2010, [106.7,106.7,106.9,106.9,106.9,107.1,107.2,107.6,107.2,107.1,106.8,107.1]],
    2014: [2010, [107.3,107.2,107.2,107.4,107.3,107.4,107.3,107.5,107.1,107.2,107.0,107.0]],
    2015: [2010, [106.5,106.8,107.0,107.1,107.2,107.3,107.2,107.4,107.0,107.2,107.0,107.0]],
    2016: [2015, [99.7,99.5,99.6,99.6,99.7,99.9,100.0,100.2,100.0,100.0,100.0,100.3]],
    2017: [2015, [100.6,101.0,101.0,101.3,101.1,101.0,101.0,101.4,101.1,100.9,100.8,101.1]],
    2018: [2015, [101.5,101.5,101.7,101.7,102.0,102.2,102.5,102.9,102.4,102.4,102.2,102.1]],
    2019: [2015, [102.2,102.3,102.5,102.6,102.7,102.7,102.7,103.2,102.5,102.4,102.3,102.5]],
    2020: [2015, [102.7,102.5,102.6,102.5,102.3,102.4,102.3,102.5,101.9,102.0,102.0,102.3]],
    2021: [2015, [102.9,103.0,103.3,103.7,103.6,103.8,104.2,104.7,104.5,105.1,105.7,106.2]],
    2022: [2015, [107.7,108.8,109.9,109.7,110.6,111.9,112.3,113.2,113.5,117.2,117.9,118.2]],
    2023: [2015, [118.3,118.5,118.0,118.4,118.6,118.6,118.7,119.1,119.3,119.2,118.7,118.9]],
    2024: [2015, [119.3,119.3,119.4,119.3,119.5,119.5,120.0,120.1,120.0,120.1,120.1,120.2]],
    2025: [2015, [120.9,121.1,121.4,121.3,121.2,121.3,121.8,121.8,121.7,121.4,121.3,121.5]],
    2026: [2025, [100.4,100.9,101.5,102.5,102.8,102.8,103.1,103.7,104.3,105.4,105.1]]
  };
  var CH = { 1995: 1.373 * 1.071 * 1.214, 2010: 1.071 * 1.214, 2015: 1.214, 2025: 1 };
  var MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var Y0 = 2000, YN = 2026, LASTM = FOI[YN][1].length, pct = 100, last = '';
  function idx(y, m) { var r = FOI[y]; return r && r[1][m - 1] != null ? [r[0], r[1][m - 1]] : null; }
  function coef(y1, m1, y2, m2) {
    var a = idx(y1, m1), b = idx(y2, m2); if (!a || !b) return null;
    var raw = b[1] / a[1] * CH[a[0]] / CH[b[0]];
    return { a: a, b: b, cr: Math.round(raw * 1000) / 1000, v: Math.round((raw * 100 - 100) * 10) / 10 };
  }
  function opts() {
    var mo = MESI.map(function (n, i) { return '<option value="' + (i + 1) + '">' + n + '</option>'; }).join(''), yo = '';
    for (var y = YN; y >= Y0; y--) yo += '<option>' + y + '</option>';
    ['#m1', '#m2'].forEach(function (s) { $(s).innerHTML = mo; }); ['#y1', '#y2'].forEach(function (s) { $(s).innerHTML = yo; });
    $('#m1').value = String(LASTM); $('#y1').value = String(YN - 1); $('#m2').value = String(LASTM); $('#y2').value = String(YN);
  }
  function calc() {
    var a = C.parse($('#amt').value), y1 = +$('#y1').value, m1 = +$('#m1').value, y2 = +$('#y2').value, m2 = +$('#m2').value;
    var bad = function (t) { $('#err').textContent = t; $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; };
    if (!isFinite(a) || a < 0 || a > 1e12) { $('#amt-f').classList.add('bad'); return bad('Scrivi l’importo da rivalutare, per esempio 800.'); }
    $('#amt-f').classList.remove('bad');
    if (y2 * 12 + m2 <= y1 * 12 + m1) return bad('Il mese finale deve venire dopo quello iniziale.');
    var x = coef(y1, m1, y2, m2);
    if (!x) return bad('L’indice di quel mese non è ancora uscito. L’ultimo disponibile è ' + MESI[LASTM - 1] + ' ' + YN + '.');
    $('#err').textContent = '';
    var v = x.v * pct / 100, res = pct === 100 ? a * x.cr : a * (1 + v / 100);
    $('#r-big').textContent = C.eur(res);
    var rows = [['', 'Indice ' + MESI[m1 - 1] + ' ' + y1, C.num(x.a[1], 1) + ' (base ' + x.a[0] + ')'], ['', 'Indice ' + MESI[m2 - 1] + ' ' + y2, C.num(x.b[1], 1) + ' (base ' + x.b[0] + ')'],
      ['c2', 'Variazione ISTAT', (x.v >= 0 ? '+' : '') + C.num(x.v, 1) + '%']];
    if (pct !== 100) rows.push(['c2', 'Variazione al ' + pct + '%', (v >= 0 ? '+' : '') + C.num(v, 3).replace(/,?0+$/, '') + '%']);
    else rows.push(['', 'Coefficiente di rivalutazione', C.num(x.cr, 3)]);
    rows.push(['', 'Importo iniziale', C.eur(a)], ['c1', 'Aumento', C.eur(res - a)], ['tot', 'Importo rivalutato', C.eur(res)]);
    $('#rows').innerHTML = rows.map(function (q) { return '<dt class="' + q[0] + '">' + q[1] + '</dt><dd>' + q[2] + '</dd>'; }).join('');
    $('#r-say').textContent = 'Da ' + MESI[m1 - 1] + ' ' + y1 + ' a ' + MESI[m2 - 1] + ' ' + y2 + ' i prezzi sono ' + (x.v >= 0 ? 'saliti' : 'scesi') + ' del ' + C.num(Math.abs(x.v), 1) + '%. ' + C.eur(a) + ' diventano ' + C.eur(res) + (pct !== 100 ? ', applicando il ' + pct + '% della variazione.' : '.');
    $('#r-note').textContent = 'Indice FOI senza tabacchi, ultimo disponibile ' + MESI[LASTM - 1] + ' ' + YN + '. Calcolo con la procedura ISTAT e gli indici arrotondati: la variazione annua pubblicata da ISTAT può differire di 0,1 punti.';
    last = 'Rivalutazione ISTAT ' + MESI[m1 - 1] + ' ' + y1 + ' → ' + MESI[m2 - 1] + ' ' + y2 + ' · variazione ' + C.num(x.v, 1) + '%' + (pct !== 100 ? ' al ' + pct + '%' : '') + ' · ' + C.eur(a) + ' → ' + C.eur(res);
    C.state({ importo: $('#amt').value.trim(), da: y1 + '-' + m1, a: y2 + '-' + m2, quota: pct === 100 ? '' : pct });
    C.next('Altri conti utili', [
      { t: 'Convertitore lire euro', d: 'Quanto valgono oggi le vecchie lire', u: '/convertitore-lire-euro/' },
      { t: 'Interessi legali', d: 'Sui crediti tra due date', u: '/calcolo-interessi-legali/' },
      { t: 'Calcolo TFR', d: 'Con la rivalutazione annua', u: '/calcolo-tfr/' }]);
  }
  opts();
  C.group($('#pct'), function (v) { pct = +v; calc(); });
  $('#amt').addEventListener('input', calc);
  ['#m1', '#y1', '#m2', '#y2'].forEach(function (s) { $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params(), ym = function (s) { var p = (s || '').split('-'); return p.length === 2 && FOI[+p[0]] && +p[1] >= 1 && +p[1] <= 12 ? p : null; };
  if (P.importo) $('#amt').value = P.importo;
  var d1 = ym(P.da), d2 = ym(P.a);
  if (d1) { $('#y1').value = String(+d1[0]); $('#m1').value = String(+d1[1]); }
  if (d2) { $('#y2').value = String(+d2[0]); $('#m2').value = String(+d2[1]); }
  if (P.quota === '75') { pct = 75; $('#pct').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === '75')); }); }
  calc();
  window.CX.istat = { coef: coef };
})();
