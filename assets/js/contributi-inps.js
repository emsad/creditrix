/* Contributi INPS 2026 per artigiani, commercianti e Gestione separata (professionisti senza cassa).
   Artigiani e commercianti (circ. INPS 14/2026): minimale 18.808 €, aliquota 24% / 24,48% (con 0,48% indennizzo cessazione),
   +1 punto oltre 56.224 €, massimale 122.295 € (93.707 € con anzianità prima del 1996). Maternità 0,62 €/mese = 7,44 €.
   Riduzioni: 50% per over 65 già pensionati INPS (L. 449/1997); 35% facoltativa per i forfettari (L. 190/2014 c. 77), sui contributi IVS.
   Scadenze: minimale in 4 rate (18/5, 20/8, 16/11/2026, 16/2/2027), eccedenza con saldo e acconti IRPEF.
   Gestione separata professionisti (circ. INPS 8/2026): 26,07%, 24% se pensionati o con altra previdenza obbligatoria, fino a 122.295 €.
   Controllati il 9 dicembre 2026. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-inps')) return;
  var gest = 'art', last = '';
  var MIN = 18808, F1 = 56224, MAX = 122295, MAX_OLD = 93707, MAT = 7.44;

  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }

  function compute(red, o) {
    var r = { red: red, rows: [] };
    if (o.gest === 'gs') {
      var a = o.altra ? 24 : 26.07, base = Math.min(Math.max(red, 0), MAX);
      r.rate = a; r.fix = 0; r.ecc = C.round2(base * a / 100); r.mat = 0; r.cut = 0;
      r.tot = r.ecc; r.over = red > MAX;
      return r;
    }
    var al = o.gest === 'art' ? 24 : 24.48, mx = o.old ? MAX_OLD : MAX, b = Math.min(Math.max(red, MIN), mx);
    var ivsFix = C.round2(MIN * al / 100);
    var ivsEcc = C.round2(Math.max(0, Math.min(b, F1) - MIN) * al / 100 + Math.max(0, b - F1) * (al + 1) / 100);
    var k = o.over65 ? 0.5 : (o.rid ? 0.35 : 0);
    r.rate = al; r.mat = MAT; r.k = k;
    r.fixIvs = ivsFix; r.eccIvs = ivsEcc;
    r.cut = C.round2((ivsFix + ivsEcc) * k);
    r.fix = C.round2(ivsFix * (1 - k) + MAT);
    r.ecc = C.round2(ivsEcc * (1 - k));
    r.tot = C.round2(r.fix + r.ecc);
    r.over = red > mx; r.mx = mx; r.under = red < MIN;
    return r;
  }

  function fail(msg) {
    $('#err').textContent = msg; $('#red-f').classList.toggle('bad', !!msg);
    if (msg) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#r-note').textContent = ''; last = ''; }
  }

  function calc() {
    var gs = gest === 'gs';
    $('#w-ac').hidden = gs; $('#w-gs').hidden = !gs;
    $('#red-l').textContent = gs ? 'Reddito professionale 2026' : 'Reddito d’impresa 2026';
    $('#rid').disabled = $('#o65').checked;
    var raw = $('#red').value;
    if (raw.trim() === '') return fail('Scrivi il reddito.');
    var red = C.parse(raw);
    if (!isFinite(red) || red < 0 || red >= 1e9) return fail('Scrivi un importo valido, per esempio 30.000.');
    fail('');
    var o = { gest: gest, rid: $('#rid').checked, over65: $('#o65').checked, old: $('#old').checked, altra: $('#altra').checked };
    var r = compute(C.round2(red), o), rows = [];
    if (gs) rows.push(['c2', 'Contributi ' + C.pct(r.rate) + ' sul reddito', r.ecc]);
    else {
      rows.push(['c1', 'Quota fissa sul minimale, in 4 rate', r.fix]);
      rows.push(['c2', 'Quota sul reddito oltre 18.808 €', r.ecc]);
      if (r.cut) rows.push(['c3', 'Riduzione ' + (r.k === 0.5 ? '50% over 65 pensionato' : '35% forfettario') + ' già applicata', -r.cut]);
    }
    rows.push(['tot', 'Contributi INPS 2026', r.tot]);
    rows.push(['', 'In media al mese', C.round2(r.tot / 12)]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + C.eur(x[2]) + '</dd>'; }).join('');
    $('#r-big').textContent = C.eur(r.tot);
    var T = r.tot || 1;
    $('#b1').style.width = (r.fix / T * 100) + '%'; $('#b2').style.width = (r.ecc / T * 100) + '%'; $('#b3').style.width = 0;

    var eff = red > 0 ? r.tot / red * 100 : 0;
    var say = 'Con ' + C.eur(red) + ' di reddito come ' + (gs ? 'professionista in Gestione separata' : (gest === 'art' ? 'artigiano' : 'commerciante')) + ' paghi ' + C.eur(r.tot) + ' di contributi nel 2026' + (red > 0 ? ', il ' + C.pct(eff) + ' del reddito.' : '.');
    if (!gs && r.under) say += ' Anche con un reddito sotto 18.808 € la quota fissa è dovuta per intero.';
    $('#r-say').textContent = say;
    var n = [];
    if (!gs) {
      n.push('La quota fissa si paga in 4 rate da ' + C.eur(C.round2(r.fix / 4)) + ' entro il 18 maggio, il 20 agosto, il 16 novembre 2026 e il 16 febbraio 2027. La quota sul reddito si versa con saldo e acconti delle tasse, a giugno e a novembre.');
      if (r.over) n.push('Oltre ' + C.eur(r.mx) + ' di reddito non si pagano altri contributi.');
      if (o.over65 && $('#rid').checked) n.push('Le due riduzioni non si sommano: ti applico quella del 50%.');
    } else {
      n.push('Si versano con saldo e acconti delle tasse, a giugno e a novembre. Con un reddito sotto 18.808 € ti accreditano meno di 12 mesi di contributi.');
      if (r.over) n.push('Oltre 122.295 € di reddito non si pagano altri contributi.');
    }
    n.push('I contributi versati si deducono dal reddito e fanno scendere le tasse.');
    $('#r-note').textContent = n.join(' ');

    last = rows.map(function (x) { return x[1] + ' ' + C.eur(x[2]); }).join(' · ');
    C.next('Ora che sai quanto versi all’INPS, ecco cosa ti può servire.', [
      { t: 'Quanto ti resta in tasca?', d: 'Netto e tasse nel regime forfettario', u: '/calcolo-forfettario/' },
      { t: 'Forfettario o ordinario?', d: 'Confronta le tasse dei due regimi', u: '/calcolo-tasse-partita-iva/' },
      { t: 'Hai saltato una rata?', d: 'Calcola il ravvedimento operoso', u: '/calcolo-ravvedimento-operoso/' }]);
    C.state({ g: gest === 'art' ? '' : gest, reddito: raw.trim(), rid: o.rid && !gs ? 'si' : '', o65: o.over65 && !gs ? 'si' : '', ante96: o.old && !gs ? 'si' : '', altra: o.altra && gs ? 'si' : '' });
  }

  C.group($('#gest'), function (v) { gest = v; calc(); });
  $('#red').addEventListener('input', calc);
  ['#rid', '#o65', '#old', '#altra'].forEach(function (s) { $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var P = C.params();
  if (P.g && /^(com|gs)$/.test(P.g)) { gest = P.g; setPressed($('#gest'), gest); }
  if (P.reddito) $('#red').value = P.reddito;
  if (P.rid === 'si') $('#rid').checked = true;
  if (P.o65 === 'si') $('#o65').checked = true;
  if (P.ante96 === 'si') $('#old').checked = true;
  if (P.altra === 'si') $('#altra').checked = true;
  calc();
  window.CX.inps = { compute: compute };
})();
