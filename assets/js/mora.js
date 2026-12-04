/* Interessi di mora nelle transazioni commerciali (D.Lgs. 231/2002).
   Tasso = tasso di riferimento BCE del semestre + 8 punti (contratti dal 1/1/2013, D.Lgs. 192/2012) o + 7 punti (contratti fino al 31/12/2012).
   Prodotti agricoli e alimentari: + 2 punti dal 24/10/2012 (art. 62 DL 1/2012), + 4 punti dal 4/7/2015.
   Risarcimento forfettario 40 € (art. 6 c. 2). Interessi dal giorno dopo la scadenza, giorni effettivi su 365.
   Tassi di riferimento dai comunicati MEF in Gazzetta Ufficiale. 2° semestre 2026: 2,40% (GU n. 163 del 16/7/2026).
   Controllati il 4 dicembre 2026. Aggiornare a gennaio e luglio. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-mora')) return;
  var DAY = 864e5, tipo = 'std', last = '', forced = false;
  var RIF = [['2002-08-08', 3.35], ['2003-01-01', 2.85], ['2003-07-01', 2.10], ['2004-01-01', 2.02], ['2004-07-01', 2.01],
    ['2005-01-01', 2.09], ['2005-07-01', 2.05], ['2006-01-01', 2.25], ['2006-07-01', 2.83], ['2007-01-01', 3.58], ['2007-07-01', 4.07],
    ['2008-01-01', 4.20], ['2008-07-01', 4.10], ['2009-01-01', 2.50], ['2009-07-01', 1.00], ['2010-01-01', 1.00], ['2010-07-01', 1.00],
    ['2011-01-01', 1.00], ['2011-07-01', 1.25], ['2012-01-01', 1.00], ['2012-07-01', 1.00], ['2013-01-01', 0.75], ['2013-07-01', 0.50],
    ['2014-01-01', 0.25], ['2014-07-01', 0.15], ['2015-01-01', 0.05], ['2015-07-01', 0.05], ['2016-01-01', 0.05], ['2016-07-01', 0],
    ['2017-01-01', 0], ['2017-07-01', 0], ['2018-01-01', 0], ['2018-07-01', 0], ['2019-01-01', 0], ['2019-07-01', 0],
    ['2020-01-01', 0], ['2020-07-01', 0], ['2021-01-01', 0], ['2021-07-01', 0], ['2022-01-01', 0], ['2022-07-01', 0],
    ['2023-01-01', 2.50], ['2023-07-01', 4.00], ['2024-01-01', 4.50], ['2024-07-01', 4.25], ['2025-01-01', 3.15], ['2025-07-01', 2.15],
    ['2026-01-01', 2.15], ['2026-07-01', 2.40]];
  var AGRI = [['2012-10-24', 2], ['2015-07-04', 4]];
  var KNOWN_TO = '2027-01-01', FORF = 40;

  function d(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function fmtD(t) { var x = new Date(t); return ('0' + x.getUTCDate()).slice(-2) + '/' + ('0' + (x.getUTCMonth() + 1)).slice(-2) + '/' + x.getUTCFullYear(); }
  function at(tab, t) { for (var i = tab.length - 1; i >= 0; i--) if (d(tab[i][0]) <= t) return tab[i][1]; return 0; }
  function rl(r) { return C.pct(r, 2); }
  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function fail(msg, f) {
    $('#err').textContent = msg;
    ['#amt-f', '#d-f'].forEach(function (s) { $(s).classList.toggle('bad', s === f); });
    if (msg) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#r-note').textContent = ''; $('#yr').hidden = true; last = ''; }
  }

  /* periodo di ritardo: dal giorno dopo la scadenza al giorno del pagamento compreso */
  function compute(cap, scad, pag, old, agri) {
    var a = scad + DAY, b = pag + DAY, spread = old ? 7 : 8;
    var cuts = RIF.map(function (x) { return d(x[0]); });
    if (agri) cuts = cuts.concat(AGRI.map(function (x) { return d(x[0]); }));
    cuts = cuts.filter(function (t) { return t > a && t < b; }).concat([a, b]).sort(function (x, y) { return x - y; })
      .filter(function (t, i, arr) { return i === 0 || t !== arr[i - 1]; });
    var segs = [], tot = 0;
    for (var i = 0; i < cuts.length - 1; i++) {
      var from = cuts[i], to = cuts[i + 1], days = Math.round((to - from) / DAY);
      var rif = at(RIF, from), r = C.round2(rif + spread + (agri ? at(AGRI, from) : 0));
      var it = cap * r / 100 * days / 365;
      tot += it;
      segs.push({ from: from, to: to - DAY, days: days, rif: rif, r: r, it: it });
    }
    return { segs: segs, tot: C.round2(tot), days: Math.round((b - a) / DAY) };
  }

  function calc() {
    var raw = $('#amt').value;
    if (raw.trim() === '') return fail('Scrivi l’importo della fattura.', '#amt-f');
    var cap = C.parse(raw);
    if (!isFinite(cap) || cap <= 0 || cap >= 1e10) return fail('Scrivi un importo valido, per esempio 2.500 oppure 2500,50.', '#amt-f');
    cap = C.round2(cap);
    var s1 = $('#scad').value, s2 = $('#pag').value;
    if (!s1 || !s2) return fail('Scegli la data di scadenza e quella del pagamento.', '#d-f');
    var scad = d(s1), pag = d(s2);
    if (scad < d('2002-08-08')) return fail('Gli interessi di mora commerciali valgono per i contratti dall’8 agosto 2002.', '#d-f');
    if (pag <= scad) return fail('Il pagamento è arrivato entro la scadenza, quindi non ci sono interessi di mora.', '#d-f');
    var pre = scad < d('2013-01-01');
    $('#old').disabled = pre;
    if (pre) { if (!$('#old').checked) forced = true; $('#old').checked = true; } else if (forced) { $('#old').checked = false; forced = false; }
    var old = $('#old').checked, agri = tipo === 'agri', forf = $('#forf').checked;
    fail('');
    var r = compute(cap, scad, pag, old, agri);
    var extra = forf ? FORF : 0, due = C.round2(r.tot + extra);
    var rows = [['c1', 'Importo della fattura', cap], ['c2', 'Interessi di mora', r.tot]];
    if (forf) rows.push(['c3', 'Risarcimento forfettario', extra]);
    rows.push(['tot', 'Totale da chiedere', C.round2(cap + due)]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + C.eur(x[2]) + '</dd>'; }).join('');
    $('#r-big').textContent = C.eur(due);
    var T = cap + due || 1;
    $('#b1').style.width = (cap / T * 100) + '%'; $('#b2').style.width = (r.tot / T * 100) + '%'; $('#b3').style.width = (extra / T * 100) + '%';
    var cur = r.segs[r.segs.length - 1];
    $('#r-say').textContent = 'La fattura è scaduta il ' + fmtD(scad) + ' ed è stata pagata ' + (s2 === iso(Date.now()) ? 'oggi' : 'il ' + fmtD(pag)) + ', con ' + r.days.toLocaleString('it-IT') + ' giorni di ritardo. Su ' + C.eur(cap) + ' maturano ' + C.eur(r.tot) + ' di interessi di mora' + (forf ? ', più 40 € di risarcimento forfettario.' : '.');
    var notes = [];
    if (r.segs.length > 1) notes.push('Ho usato ' + r.segs.length + ' tratti con tassi diversi, li trovi nel dettaglio sotto il calcolatore.');
    else notes.push('Tasso applicato ' + rl(cur.r) + ' annuo.');
    if (pag + DAY > d(KNOWN_TO)) notes.push('Dal 1° gennaio 2027 uso l’ultimo tasso noto, ' + rl(cur.r) + ', finché il Ministero non pubblica il nuovo.');
    if (pre && !agri) notes.push('Per una scadenza prima del 2013 il contratto è per forza precedente, quindi uso 7 punti di maggiorazione.');
    $('#r-note').textContent = notes.join(' ');
    $('#yr').hidden = false;
    $('#tbl').innerHTML = r.segs.map(function (x) {
      return '<tr><td>' + fmtD(x.from) + '</td><td>' + fmtD(x.to) + '</td><td class="r">' + x.days + '</td><td class="r">' + rl(x.rif) + '</td><td class="r">' + rl(x.r) + '</td><td class="r">' + C.eur(x.it) + '</td></tr>';
    }).join('');
    last = 'Fattura ' + C.eur(cap) + ' · scadenza ' + fmtD(scad) + ' · pagamento ' + fmtD(pag) + ' · ' + r.days + ' giorni · Interessi di mora ' + C.eur(r.tot) + (forf ? ' · Forfettario 40,00 €' : '') + ' · Totale ' + C.eur(cap + due);
    C.next('Prima di chiedere gli interessi manda un sollecito scritto con il conteggio. Ecco cosa ti può servire.', [
      { t: 'Il debitore è un privato?', d: 'Calcola gli interessi legali tra le stesse date', u: '/calcolo-interessi/' + C.q({ calcolo: 'legal', capitale: C.num(cap), dal: s1, al: s2 }) },
      { t: 'Quanti giorni lavorativi di ritardo?', d: 'Conta i giorni tra scadenza e pagamento', u: '/calcolo-giorni-tra-date/' },
      { t: 'Devi rifare la fattura?', d: 'Compenso, IVA, ritenuta e netto', u: '/calcolo-fattura/' }]);
    C.state({ imp: raw.trim(), scad: s1, pag: s2 === iso(Date.now()) ? '' : s2, tipo: agri ? 'agri' : '', vecchio: old && !pre ? 'si' : '', forf: forf ? '' : 'no' });
  }

  C.group($('#tipo'), function (v) { tipo = v; calc(); });
  ['#amt', '#scad', '#pag'].forEach(function (s) { $(s).addEventListener('input', calc); $(s).addEventListener('change', calc); });
  ['#old', '#forf'].forEach(function (s) { $(s).addEventListener('change', calc); });
  $('#today').addEventListener('click', function () { $('#pag').value = iso(Date.now()); calc(); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var P = C.params();
  $('#pag').value = iso(Date.now());
  if (P.imp) $('#amt').value = P.imp;
  if (P.capitale) $('#amt').value = P.capitale;
  if (P.scad && /^\d{4}-\d\d-\d\d$/.test(P.scad)) $('#scad').value = P.scad;
  if (P.pag && /^\d{4}-\d\d-\d\d$/.test(P.pag)) $('#pag').value = P.pag;
  if (P.tipo === 'agri') { tipo = 'agri'; setPressed($('#tipo'), 'agri'); }
  if (P.vecchio === 'si') $('#old').checked = true;
  if (P.forf === 'no') $('#forf').checked = false;
  calc();
  window.CX.mora = { rif: RIF, compute: compute, d: d };
})();
