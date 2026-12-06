/* Calcolo età: anni, mesi e giorni compiuti tra la data di nascita e una data di riferimento (oggi di default),
   totali in mesi, settimane, giorni e ore, prossimo compleanno. Chi è nato il 29 febbraio compie gli anni il 28 febbraio negli anni non bisestili. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-eta')) return;
  var DAY = 864e5, MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
    GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'], last = '';
  function U(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var n = new Date(); return n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate()); }
  function fmt(t) { var x = new Date(t); return GG[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MESI[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); }
  function dim(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }
  function add(b, k) { var B = new Date(b), t = B.getUTCMonth() + k, y = B.getUTCFullYear() + Math.floor(t / 12), m = ((t % 12) + 12) % 12; return Date.UTC(y, m, Math.min(B.getUTCDate(), dim(y, m))); }
  function diff(b, r) { /* anni, mesi, giorni compiuti; il giorno 29-31 che manca nel mese diventa l'ultimo del mese */
    var B = new Date(b), R = new Date(r), k = (R.getUTCFullYear() - B.getUTCFullYear()) * 12 + R.getUTCMonth() - B.getUTCMonth();
    if (add(b, k) > r) k--;
    return [Math.floor(k / 12), k % 12, Math.round((r - add(b, k)) / DAY)];
  }
  function bday(b, y) { var B = new Date(b); return add(b, (y - B.getUTCFullYear()) * 12); }
  function plural(n, a, b) { return C.num(n, 0) + ' ' + (n === 1 ? a : b); }
  function calc() {
    var bs = $('#nasc').value, rs = $('#rif').value || today();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(bs)) { $('#err').textContent = 'Scegli la data di nascita.'; $('#r-big').textContent = '–'; last = ''; return; }
    var b = U(bs), r = U(rs);
    if (r < b) { $('#err').textContent = 'La data di riferimento viene prima della nascita.'; $('#r-big').textContent = '–'; last = ''; return; }
    $('#err').textContent = '';
    var a = diff(b, r), days = Math.round((r - b) / DAY), R = new Date(r), nb = bday(b, R.getUTCFullYear());
    if (nb < r) nb = bday(b, R.getUTCFullYear() + 1);
    var toB = Math.round((nb - r) / DAY), turns = new Date(nb).getUTCFullYear() - new Date(b).getUTCFullYear();
    var months = a[0] * 12 + a[1], dec31 = diff(b, Date.UTC(R.getUTCFullYear(), 11, 31))[0];
    $('#r-big').textContent = plural(a[0], 'anno', 'anni');
    var rows = [['c1', 'Età esatta', plural(a[0], 'anno', 'anni') + ', ' + plural(a[1], 'mese', 'mesi') + ', ' + plural(a[2], 'giorno', 'giorni')],
      ['', 'In mesi', C.num(months, 0)], ['', 'In settimane', C.num(Math.floor(days / 7), 0)], ['', 'In giorni', C.num(days, 0)], ['', 'In ore', C.num(days * 24, 0)],
      ['', 'Età al 31 dicembre ' + R.getUTCFullYear(), plural(dec31, 'anno', 'anni')],
      ['c2', 'Prossimo compleanno', toB === 0 ? 'oggi! Auguri' : fmt(nb) + ', tra ' + plural(toB, 'giorno', 'giorni')],
      ['', 'Giorno di nascita', fmt(b)]];
    $('#rows').innerHTML = rows.map(function (q) { return '<dt class="' + q[0] + '">' + q[1] + '</dt><dd>' + q[2] + '</dd>'; }).join('');
    $('#r-say').textContent = (toB === 0 ? 'Oggi compi ' + plural(a[0], 'anno', 'anni') + '. ' : 'Il prossimo compleanno compi ' + turns + ' anni, ' + GG[new Date(nb).getUTCDay()] + '. ') + 'Sei nato di ' + GG[new Date(b).getUTCDay()] + '.';
    $('#r-note').textContent = rs === today() ? 'Calcolato alla data di oggi.' : 'Calcolato al ' + fmt(r) + '.';
    last = 'Età al ' + fmt(r) + ': ' + rows[0][2] + ' (' + C.num(days, 0) + ' giorni)';
    C.state({ nascita: bs, al: $('#rif').value && $('#rif').value !== today() ? $('#rif').value : '' });
    C.next('Altri conti con le date', [
      { t: 'Quanti giorni mancano', d: 'Conto alla rovescia per una data', u: '/quanti-giorni-mancano/' + C.q({ data: new Date(nb).toISOString().slice(0, 10) }) },
      { t: 'Giorni tra due date', d: 'Calendario e lavorativi', u: '/calcolo-giorni-tra-date/' },
      { t: 'Calcolo TFR', d: 'Quanto hai maturato', u: '/calcolo-tfr/' }]);
  }
  ['#nasc', '#rif'].forEach(function (s) { $(s).addEventListener('change', calc); $(s).addEventListener('input', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (/^\d{4}-\d{2}-\d{2}$/.test(P.nascita || '')) $('#nasc').value = P.nascita;
  if (/^\d{4}-\d{2}-\d{2}$/.test(P.al || '')) $('#rif').value = P.al; else $('#rif').value = today();
  calc();
  window.CX.eta = { diff: diff };
})();
