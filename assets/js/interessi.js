/* Calcolo interessi: semplici e composti, legali tra due date con i tassi storici (art. 1284 c.c.),
   risparmio con versamenti mensili. Tasso legale 2026: 1,6% (D.M. MEF 10/12/2025, GU n. 289 del 13/12/2025).
   Tabella storica da rivaluta.it/tabellasaggiolegale.asp, controllata il 4 dicembre 2026. Aggiornare ogni dicembre. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-int')) return;
  var ONLY = $('#calc-int').dataset.only || '';
  var kind = 'base', mode = 'simple', tax = 0, last = '';
  var N = { 1: 'annuale', 2: 'semestrale', 4: 'trimestrale', 12: 'mensile', 365: 'giornaliera' };
  /* [data di inizio, tasso %], dalla più vecchia */
  var LEGAL = [['1942-04-19', 5], ['1990-12-16', 10], ['1997-01-01', 5], ['1999-01-01', 2.5], ['2001-01-01', 3.5], ['2002-01-01', 3],
    ['2004-01-01', 2.5], ['2008-01-01', 3], ['2010-01-01', 1], ['2011-01-01', 1.5], ['2012-01-01', 2.5], ['2014-01-01', 1],
    ['2015-01-01', 0.5], ['2016-01-01', 0.2], ['2017-01-01', 0.1], ['2018-01-01', 0.3], ['2019-01-01', 0.8], ['2020-01-01', 0.05],
    ['2021-01-01', 0.01], ['2022-01-01', 1.25], ['2023-01-01', 5], ['2024-01-01', 2.5], ['2025-01-01', 2], ['2026-01-01', 1.6], ['2027-01-01', 3.4]];
  var DAY = 864e5;

  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function intVal(s) { var v = C.parse($(s).value || '0'); return isFinite(v) && v >= 0 ? Math.floor(v) : NaN; }
  function d(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function fmtD(t) { var x = new Date(t); return ('0' + x.getUTCDate()).slice(-2) + '/' + ('0' + (x.getUTCMonth() + 1)).slice(-2) + '/' + x.getUTCFullYear(); }
  function addYear(t) { var x = new Date(t); x.setUTCFullYear(x.getUTCFullYear() + 1); return x.getTime(); }
  function rlbl(r) { return C.pct(r, r % 1 ? (String(r).split('.')[1].length > 1 ? 2 : 1) : 0); }
  function fail(msg, f) {
    $('#err').textContent = msg;
    $('#cap-f').classList.toggle('bad', f === '#cap-f');
    if (msg) { $('#r-big').textContent = '–'; last = ''; $('#chart-w').hidden = true; $('#yr').hidden = true; }
  }
  function show(o) {
    $('#r-k').textContent = o.k;
    $('#r-big').textContent = C.eur(o.big);
    $('#rows').innerHTML = o.rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + C.eur(x[2]) + '</dd>'; }).join('');
    var all = o.bar[0] + o.bar[1] + o.bar[2] || 1;
    ['#b1', '#b2', '#b3'].forEach(function (s, i) { $(s).style.width = (o.bar[i] / all * 100) + '%'; });
    $('#r-say').textContent = o.say;
    $('#r-note').textContent = o.note || '';
  }
  function taxed(gross) { var w = C.round2(gross * tax / 100); return [w, C.round2(gross - w)]; }

  /* ---- capitale e tasso ---- */
  function calcBase(cap) {
    var rate = C.parse($('#rate').value);
    var y = intVal('#yy'), m = intVal('#mm'), dd = intVal('#dd');
    if (!isFinite(rate) || rate < 0 || rate > 100) return fail('Scrivi un tasso annuo tra 0 e 100, per esempio 3 o 1,6.');
    if (!isFinite(y) || !isFinite(m) || !isFinite(dd) || y > 100) return fail('Controlla la durata, servono numeri interi.');
    if (y === 0 && m === 0 && dd === 0) return fail('Indica una durata maggiore di zero.');
    fail('');
    var t = y + m / 12 + dd / 365, r = rate / 100, n = +$('#cap-n').value;
    var gross = C.round2(mode === 'simple' ? cap * r * t : cap * (Math.pow(1 + r / n, n * t) - 1));
    var w = taxed(gross);
    var dur = [y ? y + (y === 1 ? ' anno' : ' anni') : '', m ? m + (m === 1 ? ' mese' : ' mesi') : '', dd ? dd + (dd === 1 ? ' giorno' : ' giorni') : ''].filter(Boolean).join(', ');
    var rows = [['c1', 'Capitale', cap], ['c2', 'Interessi lordi', gross]];
    if (tax) rows.push(['c3', 'Ritenuta ' + rlbl(tax), -w[0]]);
    rows.push(['tot', 'Montante finale', cap + w[1]]);
    show({ k: tax ? 'Interessi netti' : 'Interessi maturati', big: tax ? w[1] : gross, rows: rows, bar: [cap, w[1], w[0]],
      say: mode === 'simple'
        ? C.eur(cap) + ' al ' + rlbl(rate) + ' annuo per ' + dur + ' producono ' + C.eur(gross) + ' di interesse semplice.'
        : C.eur(cap) + ' al ' + rlbl(rate) + ' con capitalizzazione ' + N[n] + ' per ' + dur + ' producono ' + C.eur(gross) + ' di interessi composti.' });
    $('#chart-w').hidden = true; $('#yr').hidden = true;
    last = 'Capitale ' + C.eur(cap) + ' · Interessi ' + C.eur(gross) + (tax ? ' · Netti ' + C.eur(w[1]) : '') + ' · Montante ' + C.eur(cap + w[1]);
    return { tipo: mode === 'simple' ? '' : 'composto', tasso: $('#rate').value.trim(), anni: y, mesi: m, giorni: dd, cap_n: mode === 'simple' || n === 1 ? '' : n };
  }

  /* ---- interessi legali tra due date ---- */
  function calcLegal(cap) {
    var s1 = $('#d1').value, s2 = $('#d2').value;
    if (!s1 || !s2) return fail('Scegli le due date.');
    var a = d(s1), b = d(s2);
    if (a < d(LEGAL[0][0])) return fail('Il calcolo parte dal 19 aprile 1942, data del primo tasso legale.');
    if (b <= a) return fail('La seconda data deve essere successiva alla prima.');
    fail('');
    var anat = $('#anat').checked;
    /* punti di cambio: tassi e, se capitalizzo, anniversari. Il giorno iniziale non si conta: un tratto (from, to] usa il tasso del giorno from+1 */
    var cuts = LEGAL.map(function (x) { return d(x[0]) - DAY; }).filter(function (t) { return t > a && t < b; });
    if (anat) for (var t = addYear(a); t < b; t = addYear(t)) cuts.push(t);
    cuts = cuts.concat([a, b]).sort(function (x, y) { return x - y; }).filter(function (t, i, arr) { return i === 0 || t !== arr[i - 1]; });
    var base = cap, acc = 0, tot = 0, segs = [], nextCap = anat ? addYear(a) : Infinity;
    for (var i = 0; i < cuts.length - 1; i++) {
      var from = cuts[i], to = cuts[i + 1], days = Math.round((to - from) / DAY), r = 0;
      for (var j = LEGAL.length - 1; j >= 0; j--) if (d(LEGAL[j][0]) <= from + DAY) { r = LEGAL[j][1]; break; }
      var it = base * r / 100 * days / 365;
      acc += it; tot += it;
      segs.push([from, to, days, r, base, it]);
      if (to === nextCap) { base += acc; acc = 0; nextCap = addYear(nextCap); }
    }
    var gross = C.round2(tot), w = taxed(gross), days = Math.round((b - a) / DAY);
    var rows = [['c1', 'Capitale', cap], ['c2', 'Interessi legali', gross]];
    if (tax) rows.push(['c3', 'Ritenuta ' + rlbl(tax), -w[0]]);
    rows.push(['tot', 'Capitale più interessi', cap + w[1]]);
    show({ k: 'Interessi legali', big: tax ? w[1] : gross, rows: rows, bar: [cap, w[1], w[0]],
      say: 'Dal ' + fmtD(a) + ' al ' + fmtD(b) + ' sono ' + days.toLocaleString('it-IT') + ' giorni. Su ' + C.eur(cap) + ' maturano ' + C.eur(gross) + ' di interessi legali' + (anat ? ' con capitalizzazione annua.' : ', senza capitalizzazione.'),
      note: segs.length > 1 ? 'Ho usato ' + segs.length + ' tratti con tassi diversi, li trovi nel dettaglio sotto il calcolatore.' : '' });
    $('#chart-w').hidden = true; $('#yr').hidden = false;
    $('#yr-s').textContent = 'Vedi il calcolo tratto per tratto';
    $('#th').innerHTML = '<tr><th>Dal</th><th>Al</th><th class="r">Giorni</th><th class="r">Tasso</th>' + (anat ? '<th class="r">Capitale</th>' : '') + '<th class="r">Interessi</th></tr>';
    $('#tbl').innerHTML = segs.map(function (x) {
      return '<tr><td>' + fmtD(x[0]) + '</td><td>' + fmtD(x[1]) + '</td><td class="r">' + x[2] + '</td><td class="r">' + rlbl(x[3]) + '</td>' + (anat ? '<td class="r">' + C.eur(x[4]) + '</td>' : '') + '<td class="r">' + C.eur(x[5]) + '</td></tr>';
    }).join('');
    last = 'Capitale ' + C.eur(cap) + ' · dal ' + fmtD(a) + ' al ' + fmtD(b) + ' · Interessi legali ' + C.eur(gross) + (tax ? ' · Netti ' + C.eur(w[1]) : '');
    return { dal: s1, al: s2, cap_annua: anat ? 'si' : '' };
  }

  /* ---- risparmio con versamenti ---- */
  function calcPac(cap) {
    var dep = $('#dep').value.trim() === '' ? 0 : C.parse($('#dep').value);
    var rate = C.parse($('#prate').value), yrs = intVal('#pyy'), inf = $('#infl').value.trim() === '' ? 0 : C.parse($('#infl').value);
    if (!isFinite(dep) || dep < 0 || dep > 1e7) return fail('Scrivi un versamento mensile valido, anche 0.');
    if (!isFinite(rate) || rate < -50 || rate > 50) return fail('Scrivi un rendimento annuo tra −50 e 50%.');
    if (!isFinite(yrs) || yrs < 1 || yrs > 60) return fail('Scrivi una durata tra 1 e 60 anni.');
    if (!isFinite(inf) || inf < -10 || inf > 30) return fail('Scrivi un’inflazione tra −10 e 30%.');
    fail('');
    var im = Math.pow(1 + rate / 100, 1 / 12) - 1, bal = cap, put = cap, years = [];
    for (var y = 1; y <= yrs; y++) {
      for (var m = 0; m < 12; m++) { bal = bal * (1 + im) + dep; put += dep; }
      years.push([y, put, bal]);
    }
    bal = C.round2(bal); put = C.round2(put);
    var gain = C.round2(bal - put), w = gain > 0 ? taxed(gain) : [0, gain], net = C.round2(put + w[1]);
    var real = C.round2(net / Math.pow(1 + inf / 100, yrs));
    var rows = [['c1', 'Totale versato', put], ['c2', 'Interessi lordi', gain]];
    if (tax && w[0]) rows.push(['c3', 'Tasse sui guadagni ' + rlbl(tax), -w[0]]);
    rows.push(['tot', 'Capitale finale netto', net], ['', 'Valore in euro di oggi', real]);
    show({ k: 'Capitale dopo ' + yrs + (yrs === 1 ? ' anno' : ' anni'), big: net, rows: rows, bar: [put, Math.max(0, w[1]), w[0]],
      say: 'Versando ' + C.eur(dep) + ' al mese' + (cap ? ' dopo un capitale iniziale di ' + C.eur(cap) : '') + ' per ' + yrs + ' anni metti da parte ' + C.eur(put) + '. Con il ' + rlbl(rate) + ' annuo diventano ' + C.eur(net) + (tax ? ' dopo le tasse' : '') + '.',
      note: inf ? 'Con un’inflazione media del ' + rlbl(inf) + ' quel capitale varrebbe ' + C.eur(real) + ' di oggi. Simulazione a rendimento costante, i rendimenti reali cambiano ogni anno.' : 'Simulazione a rendimento costante, i rendimenti reali cambiano ogni anno.' });
    drawChart(years);
    $('#yr').hidden = false;
    $('#yr-s').textContent = 'Vedi la tabella anno per anno';
    $('#th').innerHTML = '<tr><th>Anno</th><th class="r">Versato</th><th class="r">Interessi lordi</th><th class="r">Capitale lordo</th></tr>';
    $('#tbl').innerHTML = years.map(function (x) { return '<tr><td>' + x[0] + '</td><td class="r">' + C.eur(x[1]) + '</td><td class="r">' + C.eur(x[2] - x[1]) + '</td><td class="r">' + C.eur(x[2]) + '</td></tr>'; }).join('');
    last = 'Versato ' + C.eur(put) + ' · Interessi ' + C.eur(gain) + (tax ? ' · Tasse ' + C.eur(w[0]) : '') + ' · Capitale netto ' + C.eur(net) + ' · Valore reale ' + C.eur(real);
    return { mese: $('#dep').value.trim(), rend: $('#prate').value.trim(), anni: yrs, infl: $('#infl').value.trim() };
  }

  /* grafico a barre impilate: versato + interessi, con tooltip */
  var CV = '#a3adf5', CI = '#2438ff', lastYears = null, rz;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (lastYears && !$('#chart-w').hidden) drawChart(lastYears); }, 150); });
  function drawChart(years) {
    $('#chart-w').hidden = false;
    var W = Math.max(280, $('#chart').clientWidth || 720), H = W < 500 ? 220 : 280, L = 44, B = 24, T = 10, n = years.length;
    lastYears = years;
    var max = Math.max.apply(null, years.map(function (x) { return Math.max(x[2], x[1]); })) || 1;
    var step = Math.pow(10, Math.floor(Math.log10(max))), nice = Math.ceil(max / step) * step;
    if (nice / step <= 2) step /= 2;
    var sx = (W - L) / n, bw = Math.max(3, Math.min(28, sx * 0.62)), sy = function (v) { return T + (H - T - B) * (1 - v / nice); };
    var g = '';
    for (var v = 0; v <= nice + 1e-6; v += step) {
      g += '<line x1="' + L + '" x2="' + W + '" y1="' + sy(v) + '" y2="' + sy(v) + '" stroke="#e6e9f0"/>' +
        '<text x="' + (L - 8) + '" y="' + (sy(v) + 4) + '" text-anchor="end">' + (v >= 1000 ? C.num(v / 1000, 0) + 'k' : C.num(v, 0)) + '</text>';
    }
    var every = Math.ceil(n / 12);
    years.forEach(function (x, i) {
      var cx = L + sx * i + sx / 2, put = Math.min(x[1], x[2]), gain = Math.max(0, x[2] - x[1]);
      var yP = sy(put), yG = sy(put + gain), r = Math.min(4, bw / 2);
      g += '<g class="bx" data-i="' + i + '" tabindex="0"><rect x="' + (cx - sx / 2) + '" y="' + T + '" width="' + sx + '" height="' + (H - T - B) + '" fill="transparent"/>';
      g += '<path d="M' + (cx - bw / 2) + ',' + sy(0) + 'V' + (yP + (gain ? 0 : r)) + (gain ? '' : 'q0,-' + r + ' ' + r + ',-' + r + 'h' + (bw - 2 * r) + 'q' + r + ',0 ' + r + ',' + r) + (gain ? 'H' + (cx + bw / 2) : '') + 'V' + sy(0) + 'Z" fill="' + CV + '"/>';
      if (gain && yP - yG > r + 2) g += '<path d="M' + (cx - bw / 2) + ',' + (yP - 2) + 'V' + (yG + r) + 'q0,-' + r + ' ' + r + ',-' + r + 'h' + (bw - 2 * r) + 'q' + r + ',0 ' + r + ',' + r + 'V' + (yP - 2) + 'Z" fill="' + CI + '"/>';
      g += '</g>';
      if (i % every === every - 1 || i === n - 1) g += '<text x="' + cx + '" y="' + (H - 6) + '" text-anchor="middle">' + x[0] + '</text>';
    });
    $('#chart').innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Capitale anno per anno, versato e interessi">' + g + '</svg>';
    var tip = $('#tip');
    var on = function (e) {
      var el = e.target.closest('.bx'); if (!el) { tip.hidden = true; return; }
      var x = years[+el.dataset.i];
      tip.innerHTML = '<b>Anno ' + x[0] + '</b><span><i style="background:' + CV + '"></i>Versato ' + C.eur(x[1]) + '</span><span><i style="background:' + CI + '"></i>Interessi ' + C.eur(x[2] - x[1]) + '</span><span>Totale ' + C.eur(x[2]) + '</span>';
      var box = $('#chart-w').getBoundingClientRect(), rb = el.getBoundingClientRect();
      tip.hidden = false;
      var left = rb.left - box.left + rb.width / 2 - tip.offsetWidth / 2;
      tip.style.left = Math.max(0, Math.min(box.width - tip.offsetWidth, left)) + 'px';
      tip.style.top = (rb.top - box.top - tip.offsetHeight + 30) + 'px';
    };
    var svg = $('#chart svg');
    svg.addEventListener('pointermove', on); svg.addEventListener('focusin', on);
    svg.addEventListener('pointerleave', function () { tip.hidden = true; });
  }

  function calc() {
    var cap = C.parse($('#cap').value);
    var capMin = kind === 'pac' ? 0 : 1e-9;
    if (!isFinite(cap) || cap < capMin || cap > 1e12) return fail(kind === 'pac' ? 'Scrivi un capitale iniziale valido, anche 0.' : 'Scrivi un capitale valido, per esempio 10.000.', '#cap-f');
    var st = kind === 'base' ? calcBase(cap) : kind === 'legal' ? calcLegal(cap) : calcPac(cap);
    if (!st) return;
    C.next(kind === 'legal' ? 'Per un credito tra imprese o con la pubblica amministrazione possono spettare interessi di mora più alti di quelli legali.' : 'Ecco altri modi di guardare questi numeri.', [
      kind !== 'legal' ? { t: 'Interessi legali tra due date', d: 'Per crediti, depositi cauzionali e risarcimenti', u: '/calcolo-interessi-legali/' } : { t: 'Il debitore è un’impresa o la PA?', d: 'Calcola gli interessi di mora, molto più alti', u: '/calcolo-interessi-moratori/' + C.q({ imp: $('#cap').value.trim(), scad: $('#d1').value, pag: $('#d2').value }) },
      { t: 'Conta i giorni esatti', d: 'Giorni di calendario e lavorativi tra due date', u: '/calcolo-giorni-tra-date/' },
      { t: 'Che rendimento è in percentuale?', d: 'Variazione percentuale tra due valori', u: '/calcolo-percentuale/#calc-pc' }]);
    st.calcolo = ONLY || kind === 'base' ? '' : kind; st.capitale = $('#cap').value.trim(); st.tasse = tax || '';
    C.state(st);
  }

  function setKind(k) {
    kind = k; setPressed($('#kind'), k);
    document.querySelectorAll('.grp').forEach(function (g) { g.hidden = g.dataset.k !== k; });
    $('#cap-l').textContent = k === 'pac' ? 'Capitale iniziale' : k === 'legal' ? 'Somma dovuta' : 'Capitale';
    calc();
  }

  C.group($('#kind'), setKind);
  C.group($('#mode'), function (v) { mode = v; $('#cap-w').hidden = v === 'simple'; calc(); });
  C.group($('#tax'), function (v) { tax = Number(v); calc(); });
  $('#legal').addEventListener('click', function () { var t = Date.now(), r = 0; LEGAL.forEach(function (x) { if (Date.parse(x[0]) <= t) r = x[1]; }); $('#rate').value = String(r).replace('.', ','); calc(); });
  ['#cap', '#rate', '#yy', '#mm', '#dd', '#cap-n', '#d1', '#d2', '#anat', '#dep', '#prate', '#pyy', '#infl'].forEach(function (s) { $(s).addEventListener('input', calc); $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  /* oggi come data finale di default, e stato da link condiviso */
  var now = new Date(); $('#d2').value = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
  var P = C.params();
  if (P.capitale) $('#cap').value = P.capitale;
  if (P.tasse) { tax = Number(P.tasse); setPressed($('#tax'), P.tasse); }
  if (P.tipo === 'composto') { mode = 'compound'; setPressed($('#mode'), 'compound'); $('#cap-w').hidden = false; }
  if (P.tasso) $('#rate').value = P.tasso;
  ['anni', 'mesi', 'giorni'].forEach(function (k, i) { if (P[k] && P.calcolo !== 'pac') $(['#yy', '#mm', '#dd'][i]).value = P[k]; });
  if (P.cap_n) $('#cap-n').value = P.cap_n;
  if (P.dal) $('#d1').value = P.dal;
  if (P.al) $('#d2').value = P.al;
  if (P.cap_annua) $('#anat').checked = true;
  if (P.mese) $('#dep').value = P.mese;
  if (P.rend) $('#prate').value = P.rend;
  if (P.anni && P.calcolo === 'pac') $('#pyy').value = P.anni;
  if (P.infl) $('#infl').value = P.infl;
  if (P.calcolo === 'pac' && !P.capitale) $('#cap').value = '0';
  if (ONLY) $('#kind').hidden = true;
  setKind(ONLY || (P.calcolo === 'legal' || P.calcolo === 'pac' ? P.calcolo : 'base'));

  window.CX.interessi = { legal: LEGAL };
})();
