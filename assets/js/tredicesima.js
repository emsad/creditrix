/* Tredicesima e quattordicesima 2026, lavoratore dipendente.
   Lordo = retribuzione lorda mensile × mesi maturati ÷ 12 (mese intero se ci sono almeno 15 giorni, regola dei CCNL).
   Contributi a carico del lavoratore: 9,19% privato, 8,80% pubblico, 5,84% apprendista.
   IRPEF con gli scaglioni 2026 (L. 199/2025) ragguagliati al mese, art. 23 c. 3 DPR 600/1973: 23% fino a 2.333,33, 33% fino a 4.166,67, 43% oltre.
   Sulla mensilità aggiuntiva non si applicano detrazioni, cuneo fiscale e trattamento integrativo. Nessuna detassazione nel 2026. Controllato il 6/12/2026. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-13')) return;
  var I = Infinity, B = [[28000 / 12, 23], [50000 / 12, 33], [I, 43]], kind = '13', last = '';
  var RATE = { priv: 9.19, pub: 8.80, appr: 5.84 };
  function compute(m, mesi, set) {
    var lordo = m * mesi / 12, inps = lordo * RATE[set] / 100, imp = lordo - inps, tax = 0, p = 0, parts = [];
    for (var i = 0; i < B.length; i++) { if (imp > p) { var q = (Math.min(imp, B[i][0]) - p) * B[i][1] / 100; tax += q; parts.push([B[i][1], q]); } p = B[i][0]; }
    return { lordo: lordo, inps: inps, imp: imp, irpef: tax, parts: parts, netto: lordo - inps - tax };
  }
  function calc() {
    var m = C.parse($('#mens').value), mesi = +$('#mesi').value, set = $('#set').value;
    if (!isFinite(m) || m <= 0 || m > 1e6) { $('#err').textContent = 'Scrivi lo stipendio lordo mensile, per esempio 2.000.'; $('#mens-f').classList.add('bad'); $('#r-big').textContent = '–'; last = ''; return; }
    $('#err').textContent = ''; $('#mens-f').classList.remove('bad');
    var x = compute(m, mesi, set), nome = kind === '13' ? 'tredicesima' : 'quattordicesima';
    $('#r-k').textContent = (kind === '13' ? 'Tredicesima' : 'Quattordicesima') + ' netta 2026';
    $('#r-big').textContent = C.eur(x.netto);
    var rows = [['c1', 'Lordo (' + C.num(m, 2) + ' × ' + mesi + ' ÷ 12)', C.eur(x.lordo)], ['c3', 'Contributi INPS ' + C.num(RATE[set], 2) + '%', '−' + C.eur(x.inps)], ['', 'Imponibile', C.eur(x.imp)]];
    x.parts.forEach(function (q) { rows.push(['c2', 'IRPEF al ' + q[0] + '%', '−' + C.eur(q[1])]); });
    rows.push(['tot', (kind === '13' ? 'Tredicesima' : 'Quattordicesima') + ' netta', C.eur(x.netto)]);
    $('#rows').innerHTML = rows.map(function (q) { return '<dt class="' + q[0] + '">' + q[1] + '</dt><dd>' + q[2] + '</dd>'; }).join('');
    $('#b1').style.width = (x.netto / x.lordo * 100) + '%'; $('#b3').style.width = ((x.inps + x.irpef) / x.lordo * 100) + '%';
    $('#r-say').textContent = 'Su ' + C.eur(x.lordo) + ' lordi di ' + nome + ' ti restano ' + C.eur(x.netto) + ', il ' + C.pct(x.netto / x.lordo * 100, 1) + '. ' +
      (x.netto < m * 0.75 * mesi / 12 ? 'È meno di uno stipendio netto perché su questa mensilità non ci sono detrazioni né cuneo fiscale.' : '');
    $('#r-note').textContent = (kind === '13' ? 'La tredicesima matura da gennaio a dicembre e arriva con lo stipendio di dicembre.' : 'La quattordicesima matura di solito da luglio a giugno e arriva con lo stipendio di luglio, solo nei contratti che la prevedono.') +
      ' A fine anno il conguaglio può cambiare un po’ il risultato. Addizionali escluse, si pagano a rate l’anno dopo.';
    C.next('E il resto della busta paga?', [
      { t: 'Stipendio netto', d: 'Netto mensile con cuneo e addizionali', u: '/calcolo-stipendio-netto/' + C.q({ imp: C.num(m * (kind === '13' ? 13 : 14), 0), mens: kind === '13' ? '' : '14' }) },
      { t: 'Quanto vale il tuo TFR', d: 'Con rivalutazione e tasse', u: '/calcolo-tfr/' },
      { t: 'Scaglioni IRPEF 2026', d: 'Aliquote e detrazioni', u: '/scaglioni-irpef/' }]);
    last = (kind === '13' ? 'Tredicesima' : 'Quattordicesima') + ' 2026 · lordo ' + C.eur(x.lordo) + ' · contributi ' + C.eur(x.inps) + ' · IRPEF ' + C.eur(x.irpef) + ' · netto ' + C.eur(x.netto);
    C.state({ lordo: $('#mens').value.trim(), mesi: mesi === 12 ? '' : mesi, settore: set === 'priv' ? '' : set, tipo: kind === '13' ? '' : '14' });
  }
  C.group($('#kind'), function (v) { kind = v; calc(); });
  ['#mens', '#mesi', '#set'].forEach(function (s) { $(s).addEventListener('input', calc); $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (P.lordo) $('#mens').value = P.lordo;
  if (P.mesi && +P.mesi >= 1 && +P.mesi <= 12) $('#mesi').value = String(+P.mesi);
  if (P.settore && RATE[P.settore]) $('#set').value = P.settore;
  if (P.tipo === '14') { kind = '14'; $('#kind').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === kind)); }); }
  calc();
  window.CX.tredicesima = { compute: compute };
})();
