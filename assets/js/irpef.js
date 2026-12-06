/* IRPEF 2026: aliquote 23/33/43 (art. 11 TUIR, L. 199/2025). Detrazioni art. 13 TUIR per anno intero:
   c. 1 e 1.1 lavoro dipendente (+65 € tra 25.000 e 35.000), c. 3 e 3-bis pensione (+50 € tra 25.000 e 29.000),
   c. 5 e 5-ter lavoro autonomo (+50 € tra 11.000 e 17.000). Rapporti a 4 decimali (c. 6). Testo controllato su brocardi.it il 6/12/2026.
   Non comprende cuneo fiscale, trattamento integrativo, detrazioni familiari e addizionali. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-ir')) return;
  var I = Infinity, B26 = [[28000, 23], [50000, 33], [I, 43]], B25 = [[28000, 23], [50000, 35], [I, 43]], kind = 'dip', last = '';
  function br(x, B) { var t = 0, p = 0; for (var i = 0; i < B.length; i++) { if (x > p) t += (Math.min(x, B[i][0]) - p) * B[i][1] / 100; p = B[i][0]; } return t; }
  function marg(x, B) { for (var i = 0; i < B.length; i++) if (x <= B[i][0]) return B[i][1]; return B[B.length - 1][1]; }
  function r4(x) { return Math.round(x * 10000) / 10000; }
  function det(k, r) {
    var d = 0;
    if (k === 'dip') { d = r <= 15000 ? 1955 : r <= 28000 ? 1910 + 1190 * r4((28000 - r) / 13000) : r <= 50000 ? 1910 * r4((50000 - r) / 22000) : 0; if (r > 25000 && r <= 35000) d += 65; }
    else if (k === 'pen') { d = r <= 8500 ? 1955 : r <= 28000 ? 700 + 1255 * r4((28000 - r) / 19500) : r <= 50000 ? 700 * r4((50000 - r) / 22000) : 0; if (r > 25000 && r <= 29000) d += 50; }
    else if (k === 'aut') { d = r <= 5500 ? 1265 : r <= 28000 ? 500 + 765 * r4((28000 - r) / 22500) : r <= 50000 ? 500 * r4((50000 - r) / 22000) : 0; if (r > 11000 && r <= 17000) d += 50; }
    return d;
  }
  function compute(r, k) {
    var lorda = br(r, B26), d = Math.min(det(k, r), lorda), netta = lorda - d, l25 = br(r, B25), n25 = l25 - Math.min(det(k, r), l25);
    return { lorda: lorda, det: d, netta: netta, media: r ? netta / r * 100 : 0, marg: marg(r, B26), save: n25 - netta };
  }
  var NAME = { dip: 'lavoro dipendente', pen: 'pensione', aut: 'lavoro autonomo', none: '' };
  function calc() {
    var r = C.parse($('#red').value);
    if (!isFinite(r) || r < 0 || r > 1e8) { $('#err').textContent = 'Scrivi il reddito imponibile dell’anno, per esempio 30.000.'; $('#red-f').classList.add('bad'); $('#r-big').textContent = '–'; last = ''; return; }
    $('#err').textContent = ''; $('#red-f').classList.remove('bad');
    var x = compute(r, kind);
    $('#r-big').textContent = C.eur(x.netta);
    var rows = [['', 'Reddito imponibile', C.eur(r)], ['c1', 'IRPEF lorda', C.eur(x.lorda)]];
    if (kind !== 'none') rows.push(['c2', 'Detrazione per ' + NAME[kind], '−' + C.eur(x.det)]);
    rows.push(['tot', 'IRPEF netta', C.eur(x.netta)], ['', 'Aliquota media', C.pct(x.media, 2)], ['', 'Aliquota marginale', x.marg + '%']);
    $('#rows').innerHTML = rows.map(function (q) { return '<dt class="' + q[0] + '">' + q[1] + '</dt><dd>' + q[2] + '</dd>'; }).join('');
    $('#r-say').textContent = 'Su ' + C.eur(r, 0) + ' paghi ' + C.eur(x.netta, 0) + ' di IRPEF, il ' + C.pct(x.media, 1) + ' del reddito. Ogni euro in più guadagnato è tassato al ' + x.marg + '%.' +
      (x.save > 0.005 ? ' Rispetto al 2025 risparmi ' + C.eur(x.save) + ' grazie al secondo scaglione sceso al 33%.' : '');
    $('#r-note').textContent = kind === 'dip' ? 'Per un dipendente non ho calcolato il taglio del cuneo fiscale e il trattamento integrativo: per la busta paga completa usa il calcolo dello stipendio netto. Addizionali escluse.' : 'Addizionali regionale e comunale escluse, così come le detrazioni per familiari e spese.';
    C.next('Vuoi il conto completo, con contributi e addizionali?', [
      { t: 'Stipendio netto in busta paga', d: 'Con cuneo fiscale e addizionali', u: '/calcolo-stipendio-netto/' + C.q({ imp: C.num(r, 0) }) },
      { t: 'Tasse della partita IVA', d: 'Forfettario o ordinario a confronto', u: '/calcolo-tasse-partita-iva/' },
      { t: 'Hai pagato in ritardo?', d: 'Calcola il ravvedimento operoso', u: '/calcolo-ravvedimento-operoso/' }]);
    last = 'Reddito ' + C.eur(r, 0) + ' · IRPEF lorda ' + C.eur(x.lorda) + ' · detrazione ' + C.eur(x.det) + ' · IRPEF netta ' + C.eur(x.netta) + ' · media ' + C.pct(x.media, 2);
    C.state({ reddito: $('#red').value.trim(), tipo: kind === 'dip' ? '' : kind });
  }
  C.group($('#kind'), function (v) { kind = v; calc(); });
  $('#red').addEventListener('input', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (P.reddito) $('#red').value = P.reddito;
  if (P.tipo && NAME[P.tipo] !== undefined) { kind = P.tipo; $('#kind').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === kind)); }); }
  calc();
  window.CX.irpef = { compute: compute };
})();
