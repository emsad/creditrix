/* Pensione netta 2026: dal lordo al netto e dal netto al lordo, 13 mensilità.
   IRPEF 23/33/43 e addizionali regionali da stipendio.js (window.CX.tax).
   Detrazione pensione art. 13 c. 3 e 3-bis TUIR (testo in vigore dal 1/1/2025 al 31/12/2026, letto su Normattiva il 10/12/2026):
   fino a 8.500 € 1.955; fino a 28.000 € 700 + 1.255 × (28.000 − R) / 19.500; fino a 50.000 € 700 × (50.000 − R) / 22.000;
   +50 € tra 25.000 e 29.000. Sulla pensione non si pagano contributi. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-pn') || !C.tax) return;
  var T = C.tax, from = 'lordo', last = '';

  function detPens(r) {
    var d;
    if (r <= 8500) d = 1955;
    else if (r <= 28000) d = 700 + 1255 * (28000 - r) / 19500;
    else if (r <= 50000) d = 700 * (50000 - r) / 22000;
    else d = 0;
    if (r > 25000 && r <= 29000) d += 50;
    return d;
  }
  function compute(r, o) {
    var lorda = T.brackets(r, T.IRPEF), dp = detPens(r), dc = o.con ? T.detConiuge(r) : 0;
    var netta = Math.max(0, lorda - dp - dc);
    var ar = netta > 0 ? T.addReg(o.reg, r) : 0, ac = netta > 0 ? r * o.com / 100 : 0;
    return { r: r, lorda: lorda, dp: dp, dc: dc, netta: netta, ar: ar, ac: ac, net: r - netta - ar - ac };
  }
  function inverse(target, o) {
    var lo = 0, hi = 2e6;
    for (var i = 0; i < 80; i++) { var mid = (lo + hi) / 2; if (compute(mid, o).net < target) lo = mid; else hi = mid; }
    return compute(hi, o);
  }
  function fail(m, bad) { $('#err').textContent = m; $('#amt-f').classList.toggle('bad', !!bad); if (m) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; } }

  function calc() {
    var a = C.parse($('#amt').value), com = $('#com').value.trim() === '' ? 0 : C.parse($('#com').value);
    $('#amt-l').textContent = from === 'lordo' ? 'Pensione lorda al mese' : 'Pensione netta al mese';
    if (!(a > 0 && a < 1e6)) return fail('Scrivi l’importo mensile della pensione, per esempio 1.500.', true);
    if (!(com >= 0 && com <= 1.2)) return fail('L’addizionale comunale va da 0 a 0,8%, in pochi comuni fino a 1,2%.');
    fail('');
    var o = { reg: $('#reg').value, com: com, con: $('#con').checked };
    var x = from === 'lordo' ? compute(a * 13, o) : inverse(a * 13, o);
    var mL = x.r / 13, mN = x.net / 13;
    $('#r-k').textContent = from === 'lordo' ? 'Pensione netta al mese' : 'Pensione lorda al mese';
    $('#r-big').textContent = C.eur(from === 'lordo' ? mN : mL);
    var rows = [
      ['', 'Pensione lorda annua<small>13 mensilità</small>', C.eur(x.r)],
      ['', 'IRPEF lorda', '−' + C.eur(x.lorda)],
      ['', 'Detrazione per pensione' + (x.dc ? '<small>più ' + C.eur(x.dc) + ' per il coniuge</small>' : ''), '+' + C.eur(x.dp + x.dc)],
      ['', 'IRPEF netta', '−' + C.eur(x.netta)],
      ['', 'Addizionale regionale', '−' + C.eur(x.ar)],
      ['', 'Addizionale comunale', '−' + C.eur(x.ac)],
      ['tot', 'Pensione netta annua', C.eur(x.net)]
    ];
    $('#rows').innerHTML = rows.map(function (r) { return '<dt class="' + r[0] + '"><span>' + r[1] + '</span></dt><dd>' + r[2] + '</dd>'; }).join('');
    $('#r-say').textContent = 'Con ' + C.eur(mL) + ' lordi al mese ricevi circa ' + C.eur(mN) + ' netti per 13 mensilità. ' +
      (x.netta === 0 ? 'Sotto questa soglia la detrazione per pensione azzera l’IRPEF: è la no tax area, fino a 8.500 € l’anno.' : 'Tasse e addizionali pesano il ' + C.pct((x.r - x.net) / x.r * 100, 1) + ' della pensione lorda.');
    last = 'Pensione lorda ' + C.eur(mL) + ' al mese · netta ' + C.eur(mN) + ' al mese (13 mensilità) · ' + o.reg;
    C.next('Altri conti sulla pensione.', [
      { t: 'Quando vai in pensione?', d: 'Requisiti e stima dell’assegno', u: '/calcolo-pensione/' },
      { t: 'Qual è il tuo ISEE?', d: 'Simulazione con le regole 2026', u: '/calcolo-isee/' },
      { t: 'Hai una badante o una colf?', d: 'Contributi INPS del trimestre', u: '/calcolo-contributi-colf/' }]);
  }
  $('#reg').innerHTML = Object.keys(T.REG).map(function (k) { return '<option' + (k === 'Lombardia' ? ' selected' : '') + '>' + k + '</option>'; }).join('');
  C.group($('#from'), function (x) {
    var a = C.parse($('#amt').value), o = { reg: $('#reg').value, com: C.parse($('#com').value) || 0, con: $('#con').checked };
    if (a > 0) { var x2 = from === 'lordo' ? compute(a * 13, o) : inverse(a * 13, o); $('#amt').value = C.num(Math.round(from === 'lordo' ? x2.net / 13 : x2.r / 13), 0); }
    from = x; calc();
  });
  ['#amt', '#com'].forEach(function (s) { $(s).addEventListener('input', calc); });
  ['#reg', '#con'].forEach(function (s) { $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  calc();
  window.CX.pensioneNetta = compute;
})();
