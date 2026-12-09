/* Termini processuali civili.
   Art. 155 c.p.c.: si esclude il giorno iniziale; mesi e anni secondo il calendario comune; i festivi si contano;
   se la scadenza è festiva slitta al primo giorno non festivo, e lo stesso vale per il sabato (atti fuori udienza).
   L. 742/1969 art. 1: sospensione feriale dal 1° al 31 agosto; se il termine inizia durante la sospensione parte dal 1° settembre.
   Non si applica a lavoro, previdenza e alle cause dell'art. 92 ord. giud. (art. 3).
   Termini a ritroso (es. art. 166, 171-ter): la scadenza festiva o di sabato si anticipa al giorno non festivo precedente.
   Festività nazionali come in giorni.js (4 ottobre dal 2026, L. 151/2025). Date in UTC. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-termini')) return;
  var DAY = 864e5, unit = 'g', dir = 'f', last = '';
  var MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  /* preset: [numero, unità, direzione, sospensione, etichetta data] */
  var PRE = {
    app: [30, 'g', 'f', 1, 'Data di notifica della sentenza'],
    cass: [60, 'g', 'f', 1, 'Data di notifica della sentenza'],
    lungo: [6, 'm', 'f', 1, 'Data di pubblicazione della sentenza'],
    di: [40, 'g', 'f', 1, 'Data di notifica del decreto ingiuntivo'],
    cost: [70, 'g', 'b', 1, 'Data dell’udienza di comparizione'],
    m1: [40, 'g', 'b', 1, 'Data dell’udienza'],
    m2: [20, 'g', 'b', 1, 'Data dell’udienza'],
    m3: [10, 'g', 'b', 1, 'Data dell’udienza']
  };

  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function d(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function fmt(t) { var x = new Date(t); return GG[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MESI[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); }
  function short(t) { var x = new Date(t); return x.getUTCDate() + ' ' + MESI[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); }
  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, dd = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - dd - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(y, mo - 1, da);
  }
  var hc = {};
  function hol(y) {
    if (hc[y]) return hc[y];
    var L = [[0, 1], [0, 6], [3, 25], [4, 1], [5, 2], [7, 15], [10, 1], [11, 8], [11, 25], [11, 26]], o = {};
    if (y >= 2026) L.push([9, 4]);
    L.forEach(function (x) { o[Date.UTC(y, x[0], x[1])] = 1; });
    o[easter(y) + DAY] = 1;
    return (hc[y] = o);
  }
  function why(t, sat) {
    var x = new Date(t), w = x.getUTCDay();
    if (w === 0) return 'domenica';
    if (hol(x.getUTCFullYear())[t]) return 'festivo';
    if (w === 6 && sat) return 'sabato';
    return '';
  }
  function inAug(t) { return new Date(t).getUTCMonth() === 7; }
  function addMonths(t, n) {
    var x = new Date(t), y = x.getUTCFullYear(), m = x.getUTCMonth() + n, day = x.getUTCDate();
    var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return Date.UTC(y, m, Math.min(day, last));
  }
  function augDays(a, b) { /* giorni di agosto in (a, b] */
    var n = 0; for (var t = a + DAY; t <= b; t += DAY) if (inAug(t)) n++; return n;
  }

  function compute(o) {
    var t = o.start, start = o.start, sosp = 0, note = '';
    if (o.dir === 'f') {
      if (o.susp && inAug(t)) { var y = new Date(t).getUTCFullYear(); sosp = (Date.UTC(y, 7, 31) - t) / DAY; t = Date.UTC(y, 7, 31); note = 'Il termine inizia durante la sospensione feriale: parte dal 1° settembre.'; }
      if (o.unit === 'g') {
        for (var k = 0; k < o.n; k++) { t += DAY; while (o.susp && inAug(t)) { t += DAY; sosp++; } }
      } else {
        var base = t, end = addMonths(base, o.unit === 'm' ? o.n : o.n * 12);
        if (o.susp) { var ext = augDays(base, end), from = end; while (ext > 0) { end = from + ext * DAY; sosp += ext; ext = augDays(from, end); from = end; } }
        t = end;
      }
      var raw = t, moved = [];
      for (var r = why(t, o.sat); r; r = why(t, o.sat)) { moved.push(r); t += DAY; }
      return { end: t, raw: raw, moved: moved, sosp: sosp, note: note, start: start };
    }
    /* a ritroso */
    if (o.unit === 'g') {
      for (var j = 0; j < o.n; j++) { t -= DAY; while (o.susp && inAug(t)) { t -= DAY; sosp++; } }
    } else {
      t = addMonths(t, -(o.unit === 'm' ? o.n : o.n * 12));
      if (o.susp) { var ex = augDays(t - DAY, start - DAY), to = t; while (ex > 0) { t = to - ex * DAY; sosp += ex; ex = augDays(t - DAY, to - DAY); to = t; } }
    }
    var raw2 = t, mv = [];
    while (o.susp && inAug(t)) { t -= DAY; }
    for (var q = why(t, o.sat); q; q = why(t, o.sat)) { mv.push(q); t -= DAY; }
    return { end: t, raw: raw2, moved: mv, sosp: sosp, note: note, start: start };
  }

  function fail(m) { $('#err').textContent = m; if (m) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#r-note').textContent = ''; last = ''; } }

  function calc() {
    var s = $('#d0').value, n = Math.round(C.parse($('#nn').value));
    if (!s) return fail('Scegli la data di partenza.');
    if (!isFinite(n) || n < 1 || n > (unit === 'g' ? 3650 : unit === 'm' ? 120 : 10)) return fail('Scrivi la durata del termine, per esempio 30.');
    fail('');
    var o = { start: d(s), n: n, unit: unit, dir: dir, susp: $('#susp').checked, sat: $('#sat').checked };
    var R = compute(o);
    var uTxt = unit === 'g' ? (n === 1 ? 'giorno' : 'giorni') : unit === 'm' ? (n === 1 ? 'mese' : 'mesi') : (n === 1 ? 'anno' : 'anni');
    $('#r-k').textContent = dir === 'f' ? 'Scadenza del termine' : 'Ultimo giorno utile';
    $('#r-big').textContent = short(R.end);
    var rows = [['', 'Giorno della settimana', GG[new Date(R.end).getUTCDay()]], ['', dir === 'f' ? 'Data di partenza' : 'Data dell’udienza', short(R.start)],
      ['', 'Termine', C.num(n, 0) + ' ' + uTxt + (dir === 'b' ? ' prima' : '')]];
    if (o.susp) rows.push(['', 'Giorni di sospensione feriale', R.sosp ? C.num(R.sosp, 0) : 'nessuno']);
    if (R.moved.length) rows.push(['', dir === 'f' ? 'Scadenza teorica, poi prorogata' : 'Scadenza teorica, poi anticipata', short(R.raw)]);
    rows.push(['tot', 'Giorni di calendario', C.num(Math.abs(R.end - R.start) / DAY, 0)]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + x[2] + '</dd>'; }).join('');
    var mv = R.moved.length ? (dir === 'f' ? ' Cadeva di ' + R.moved[0] + ', quindi slitta a ' + fmt(R.end) + '.' : ' Cadeva di ' + R.moved[0] + ', quindi si anticipa a ' + fmt(R.end) + '.') : '';
    $('#r-say').textContent = (dir === 'f'
      ? 'Partendo dal ' + short(R.start) + ', il termine di ' + C.num(n, 0) + ' ' + uTxt + ' scade ' + fmt(R.end) + '.'
      : 'Con l’udienza del ' + short(R.start) + ', l’atto va depositato entro ' + fmt(R.end) + '.') +
      (R.sosp ? ' Ho saltato ' + C.num(R.sosp, 0) + ' giorni di sospensione feriale di agosto.' : '') + mv;
    $('#r-note').textContent = (R.note ? R.note + ' ' : '') + 'Controlla sempre le festività locali, come il santo patrono, e le regole speciali del tuo procedimento: la sospensione feriale non vale per lavoro, previdenza e procedimenti urgenti.';
    last = 'Scadenza ' + fmt(R.end) + ' · ' + rows.map(function (x) { return x[1] + ' ' + x[2]; }).join(' · ');
    C.next('Per lo studio, altri conti utili.', [
      { t: 'Quanto è il compenso?', d: 'Parametri DM 55/2014 per fase', u: '/calcolo-compenso-avvocato/' },
      { t: 'Interessi sul credito?', d: 'Interessi di mora tra due date', u: '/calcolo-interessi-moratori/' },
      { t: 'Quanti giorni lavorativi?', d: 'Giorni tra due date, festivi esclusi', u: '/calcolo-giorni-lavorativi/' }]);
    C.state({ data: s, n: $('#nn').value.trim(), u: unit === 'g' ? '' : unit, dir: dir === 'f' ? '' : 'r', sosp: o.susp ? '' : '0' });
  }

  C.group($('#unit'), function (v) { unit = v; calc(); });
  C.group($('#dir'), function (v) { dir = v; $('#d0-l').textContent = v === 'f' ? 'Data di partenza' : 'Data dell’udienza'; calc(); });
  $('#pre').addEventListener('change', function () {
    var p = PRE[this.value]; if (!p) return calc();
    $('#nn').value = p[0]; unit = p[1]; dir = p[2]; $('#susp').checked = !!p[3];
    setPressed($('#unit'), unit); setPressed($('#dir'), dir); $('#d0-l').textContent = p[4];
    C.syncRanges && C.syncRanges(); calc();
  });
  ['#d0', '#nn'].forEach(function (s) { $(s).addEventListener('input', calc); });
  ['#susp', '#sat'].forEach(function (s) { $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var Q = C.params();
  if (Q.data && /^\d{4}-\d{2}-\d{2}$/.test(Q.data)) $('#d0').value = Q.data;
  if (Q.n) $('#nn').value = Q.n;
  if (Q.u === 'm' || Q.u === 'a') { unit = Q.u; setPressed($('#unit'), unit); }
  if (Q.dir === 'r') { dir = 'b'; setPressed($('#dir'), 'b'); $('#d0-l').textContent = 'Data dell’udienza'; }
  if (Q.sosp === '0') $('#susp').checked = false;
  if (!$('#d0').value) { var now = new Date(); $('#d0').value = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString().slice(0, 10); }
  calc();
  window.CX.termini = compute;
})();
