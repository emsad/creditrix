/* Giorni tra due date e scadenze. Festività nazionali: L. 260/1949 e successive, 4 ottobre dal 2026 (L. 151/2025).
   Date in UTC per evitare errori con l'ora legale. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-gg')) return;
  var WF = $('#calc-gg').dataset.focus === 'work';
  var DAY = 864e5, kind = 'diff', unit = WF ? 'work' : 'cal', last = '';
  var MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function d(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function fmt(t) { var x = new Date(t); return GG[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MESI[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); }
  function easter(y) { /* algoritmo anonimo gregoriano */
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, dd = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - dd - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(y, mo - 1, da);
  }
  var hcache = {};
  function holidays(y) {
    if (hcache[y]) return hcache[y];
    var L = [[0, 1], [0, 6], [3, 25], [4, 1], [5, 2], [7, 15], [10, 1], [11, 8], [11, 25], [11, 26]];
    if (y >= 2026) L.push([9, 4]);
    var o = {};
    L.forEach(function (x) { o[Date.UTC(y, x[0], x[1])] = 1; });
    o[easter(y) + DAY] = 1;
    return (hcache[y] = o);
  }
  function opts() { return { sat: $('#sat').checked, hol: $('#hol').checked, pd: +$('#patd').value, pm: +$('#patm').value }; }
  function isWork(t, o) {
    var x = new Date(t), w = x.getUTCDay();
    if (w === 0 || (w === 6 && !o.sat)) return false;
    if (o.hol && holidays(x.getUTCFullYear())[t]) return false;
    if (o.pd && o.pm && x.getUTCDate() === o.pd && x.getUTCMonth() === o.pm - 1) return false;
    return true;
  }
  function fail(m) { $('#err').textContent = m; if (m) { $('#r-big').textContent = '–'; last = ''; } }
  function out(k, big, rows, say, note) {
    $('#r-k').textContent = k; $('#r-big').textContent = big;
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + (x[2] || '') + '">' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('');
    $('#r-say').textContent = say; $('#r-note').textContent = note || '';
  }
  function nf(x) { return x.toLocaleString('it-IT'); }

  function calcDiff() {
    var s1 = $('#d1').value, s2 = $('#d2').value;
    if (!s1 || !s2) return fail('Scegli le due date.');
    var a = d(s1), b = d(s2), sign = 1;
    if (b < a) { var t = a; a = b; b = t; sign = -1; }
    fail('');
    var incl = $('#incl').checked, days = Math.round((b - a) / DAY) + (incl ? 1 : 0), o = opts();
    var work = 0, we = 0, hol = 0;
    for (var t2 = incl ? a : a + DAY; t2 <= b; t2 += DAY) {
      var w = new Date(t2).getUTCDay();
      if (isWork(t2, o)) work++; else if (w === 0 || (w === 6 && !o.sat)) we++; else hol++;
    }
    /* anni, mesi e giorni di calendario */
    var x = new Date(a), y = new Date(b), Y = y.getUTCFullYear() - x.getUTCFullYear(), M = y.getUTCMonth() - x.getUTCMonth(), D = y.getUTCDate() - x.getUTCDate() + (incl ? 1 : 0);
    if (D < 0) { M--; D += new Date(Date.UTC(y.getUTCFullYear(), y.getUTCMonth(), 0)).getUTCDate(); }
    if (M < 0) { Y--; M += 12; }
    var ymd = [Y ? Y + (Y === 1 ? ' anno' : ' anni') : '', M ? M + (M === 1 ? ' mese' : ' mesi') : '', D ? D + (D === 1 ? ' giorno' : ' giorni') : ''].filter(Boolean).join(', ') || '0 giorni';
    if (WF) out('Giorni lavorativi', nf(work), [
      ['Giorni di calendario', nf(days)], ['Sabati e domeniche' + (o.sat ? ' (solo domeniche)' : ''), nf(we)], ['Festività in giorni feriali', nf(hol)],
      ['Ore lavorative, 8 al giorno', nf(work * 8)], ['Settimane lavorative', nf(Math.floor(work / (o.sat ? 6 : 5))) + ' e ' + work % (o.sat ? 6 : 5) + ' gg']
    ], (sign < 0 ? 'Le date erano invertite, le ho scambiate. ' : '') + 'Dal ' + fmt(a) + ' al ' + fmt(b) + ' ci sono ' + nf(work) + ' giorni lavorativi su ' + nf(days) + ' giorni di calendario' + (incl ? ', contando entrambe le date.' : ', senza contare il giorno iniziale.'));
    else out('Giorni di calendario', nf(days), [
      ['Giorni lavorativi', nf(work), 'c2'], ['Sabati e domeniche' + (o.sat ? ' (solo domeniche)' : ''), nf(we)], ['Festività in giorni feriali', nf(hol)],
      ['Settimane', nf(Math.floor(days / 7)) + ' e ' + days % 7 + ' gg'], ['Anni, mesi e giorni', ymd], ['Ore', nf(days * 24)]
    ], (sign < 0 ? 'Le date erano invertite, le ho scambiate. ' : '') + 'Dal ' + fmt(a) + ' al ' + fmt(b) + ' ci sono ' + nf(days) + ' giorni' + (incl ? ', contando anche l’ultimo' : '') + ', di cui ' + nf(work) + ' lavorativi.');
    last = 'Dal ' + fmt(a) + ' al ' + fmt(b) + ': ' + days + ' giorni, ' + work + ' lavorativi';
    C.next('Ecco cosa puoi calcolare con queste date.', [
      { t: 'Interessi legali in questo periodo', d: 'Su un credito o un deposito, con i tassi in vigore', u: '/calcolo-interessi-legali/' + C.q({ dal: s1, al: s2 }) },
      { t: 'TFR maturato in questo periodo', d: 'Liquidazione lorda e netta', u: '/calcolo-tfr/' },
      { t: 'Che percentuale dell’anno è?', d: 'Calcola percentuali e proporzioni', u: '/calcolo-percentuale/' }]);
    C.state({ dal: s1, al: s2, fine: WF ? (incl ? '' : 'no') : (incl ? 'si' : ''), sabato: o.sat ? 'si' : '', festivi: o.hol ? '' : 'no', patrono: o.pd && o.pm ? o.pd + '-' + o.pm : '' });
  }

  function calcAdd() {
    var s0 = $('#d0').value, n = C.parse($('#nn').value), sg = +$('#sign').value;
    if (!s0) return fail('Scegli la data di partenza.');
    if (!isFinite(n) || n < 0 || n > 100000 || n % 1) return fail('Scrivi un numero intero di giorni, per esempio 30.');
    fail('');
    var a = d(s0), t = a, o = opts(), rows = [];
    if (unit === 'cal') t = a + sg * n * DAY;
    else { var k = 0; while (k < n) { t += sg * DAY; if (isWork(t, o)) k++; } }
    var note = '';
    if (unit === 'cal' && !isWork(t, o)) {
      var nx = t; while (!isWork(nx, o)) nx += DAY;
      note = 'La data cade in un giorno non lavorativo. Il primo giorno lavorativo successivo è ' + fmt(nx) + '.';
    }
    rows.push(['Data di partenza', fmt(a)], ['Giorni ' + (unit === 'cal' ? 'di calendario' : 'lavorativi'), (sg > 0 ? '+' : '−') + nf(n)]);
    if (unit === 'work') rows.push(['Giorni di calendario', nf(Math.round(Math.abs(t - a) / DAY))]);
    var x = new Date(t);
    out('Data ' + (sg > 0 ? 'di arrivo' : 'di partenza'), x.getUTCDate() + ' ' + MESI[x.getUTCMonth()] + ' ' + x.getUTCFullYear(), rows,
      (sg > 0 ? 'Aggiungendo ' : 'Togliendo ') + nf(n) + ' giorni ' + (unit === 'cal' ? 'di calendario' : 'lavorativi') + ' a ' + fmt(a) + ' arrivo a ' + fmt(t) + '.', note);
    last = fmt(a) + (sg > 0 ? ' + ' : ' − ') + n + ' giorni ' + (unit === 'cal' ? 'di calendario' : 'lavorativi') + ' = ' + fmt(t);
    C.state({ calcolo: 'scadenza', da: s0, giorni: n, op: sg < 0 ? 'meno' : '', tipo: unit === 'work' ? (WF ? '' : 'lavorativi') : (WF ? 'calendario' : ''), sabato: o.sat ? 'si' : '', festivi: o.hol ? '' : 'no', patrono: o.pd && o.pm ? o.pd + '-' + o.pm : '' });
  }

  function calc() { if (kind === 'diff') calcDiff(); else calcAdd(); }
  function setKind(k) { kind = k; setPressed($('#kind'), k); document.querySelectorAll('.grp').forEach(function (g) { g.hidden = g.dataset.k !== k; }); calc(); }

  /* tabella giorni lavorativi per anno */
  var yt = '', o0 = { sat: false, hol: true };
  for (var yy = 2025; yy <= 2028; yy++) {
    var tot = 0, wk = 0, hw = 0;
    for (var t = Date.UTC(yy, 0, 1); t < Date.UTC(yy + 1, 0, 1); t += DAY) {
      tot++; var w = new Date(t).getUTCDay();
      if (w > 0 && w < 6) { if (holidays(yy)[t]) hw++; else wk++; }
    }
    yt += '<tr><td>' + yy + '</td><td class="r">' + tot + '</td><td class="r">' + wk + '</td><td class="r">' + hw + '</td></tr>';
  }
  var tb = document.querySelector('#yt tbody'); if (tb) tb.innerHTML = yt;

  var dh = '<option value="">Giorno</option>'; for (var i = 1; i <= 31; i++) dh += '<option value="' + i + '">' + i + '</option>';
  $('#patd').innerHTML = dh;
  $('#patm').innerHTML = '<option value="">Mese</option>' + MESI.map(function (m, i) { return '<option value="' + (i + 1) + '">' + m + '</option>'; }).join('');

  C.group($('#kind'), setKind);
  C.group($('#unit'), function (v) { unit = v; calc(); });
  ['#d1', '#d2', '#incl', '#d0', '#nn', '#sign', '#sat', '#hol', '#patd', '#patm'].forEach(function (s) { $(s).addEventListener('input', calc); $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var now = new Date(); $('#d0').value = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
  var P = C.params();
  if (P.dal) $('#d1').value = P.dal; if (P.al) $('#d2').value = P.al; if (P.fine === 'si') $('#incl').checked = true; if (P.fine === 'no') $('#incl').checked = false;
  if (P.sabato) $('#sat').checked = true; if (P.festivi === 'no') $('#hol').checked = false;
  if (P.patrono) { var pp = P.patrono.split('-'); $('#patd').value = pp[0]; $('#patm').value = pp[1]; }
  if (P.da) $('#d0').value = P.da; if (P.giorni) $('#nn').value = P.giorni; if (P.op === 'meno') $('#sign').value = '-1';
  if (P.tipo === 'lavorativi') { unit = 'work'; setPressed($('#unit'), 'work'); }
  if (P.tipo === 'calendario') { unit = 'cal'; setPressed($('#unit'), 'cal'); }
  setKind(P.calcolo === 'scadenza' ? 'add' : 'diff');
  window.CX.giorni = { easter: easter, holidays: holidays };
})();
