/* Data della Pasqua e delle feste mobili collegate.
   Pasqua cattolica: algoritmo gregoriano anonimo (Meeus/Jones/Butcher), anni 1583-4099.
   Pasqua ortodossa: algoritmo giuliano di Meeus + differenza tra calendario giuliano e gregoriano (13 giorni dal 1900 al 2099).
   Feste mobili: giovedì grasso P−52, martedì grasso P−47, Ceneri P−46, sabato grasso ambrosiano P−43, Palme P−7,
   Venerdì santo P−2, Pasquetta P+1, Ascensione P+39 (in Italia celebrata la domenica P+42), Pentecoste P+49,
   Corpus Domini P+60 (in Italia celebrato la domenica P+63). */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  var root = $('#calc-pasqua');

  function pasqua(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mese = Math.floor((h + l - 7 * m + 114) / 31), giorno = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(Date.UTC(y, mese - 1, giorno));
  }
  function ortodossa(y) {
    var a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7,
      mese = Math.floor((d + e + 114) / 31), giorno = ((d + e + 114) % 31) + 1;
    var diff = Math.floor(y / 100) - Math.floor(y / 400) - 2;
    return new Date(Date.UTC(y, mese - 1, giorno + diff));
  }
  function add(dt, n) { return new Date(dt.getTime() + n * 864e5); }
  var GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  var MM = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  function fmt(dt, nogg) { return (nogg ? '' : GG[dt.getUTCDay()] + ' ') + dt.getUTCDate() + ' ' + MM[dt.getUTCMonth()]; }

  function feste(y) {
    var P = pasqua(y);
    return { P: P, O: ortodossa(y), gio: add(P, -52), mar: add(P, -47), cen: add(P, -46), amb: add(P, -43), palme: add(P, -7),
      ven: add(P, -2), pasquetta: add(P, 1), asc: add(P, 42), pent: add(P, 49), corpus: add(P, 63) };
  }
  window.CX.pasqua = { pasqua: pasqua, ortodossa: ortodossa, feste: feste, fmt: fmt };
  if (!root) return;
  var mode = root.dataset.mode || 'pasqua', last = '';

  function calc() {
    var y = Math.round(C.parse($('#anno').value));
    if (!(y >= 1583 && y <= 4099)) {
      $('#err').textContent = 'Scrivi un anno tra il 1583 e il 4099.'; $('#anno-f').classList.add('bad');
      $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; return;
    }
    $('#err').textContent = ''; $('#anno-f').classList.remove('bad');
    var F = feste(y), rows;
    if (mode === 'carnevale') {
      $('#r-k').textContent = 'Martedì grasso ' + y;
      $('#r-big').textContent = fmt(F.mar, true);
      rows = [['Giovedì grasso', F.gio], ['Martedì grasso', F.mar], ['Mercoledì delle Ceneri', F.cen], ['Fine del Carnevale ambrosiano<small>sabato grasso, a Milano e in diocesi</small>', F.amb], ['Pasqua', F.P]];
      $('#r-say').textContent = 'Nel ' + y + ' il Carnevale finisce martedì ' + fmt(F.mar, true) + ', con il giovedì grasso il ' + fmt(F.gio, true) + '. Il giorno dopo, mercoledì ' + fmt(F.cen, true) + ', è il mercoledì delle Ceneri e inizia la Quaresima.';
      last = 'Carnevale ' + y + ': giovedì grasso ' + fmt(F.gio, true) + ', martedì grasso ' + fmt(F.mar, true) + ', Ceneri ' + fmt(F.cen, true);
    } else {
      $('#r-k').textContent = 'Pasqua ' + y;
      $('#r-big').textContent = fmt(F.P, true);
      rows = [['Pasquetta<small>Lunedì dell’Angelo, festa nazionale</small>', F.pasquetta], ['Pasqua ortodossa', F.O], ['Mercoledì delle Ceneri', F.cen], ['Domenica delle Palme', F.palme], ['Venerdì santo', F.ven],
        ['Ascensione<small>celebrata la domenica in Italia</small>', F.asc], ['Pentecoste', F.pent], ['Corpus Domini<small>celebrato la domenica in Italia</small>', F.corpus]];
      var same = F.O.getTime() === F.P.getTime();
      $('#r-say').textContent = 'Nel ' + y + ' Pasqua cade domenica ' + fmt(F.P, true) + ' e Pasquetta lunedì ' + fmt(F.pasquetta, true) + '. ' +
        (same ? 'Quell’anno cattolici e ortodossi festeggiano lo stesso giorno.' : 'La Pasqua ortodossa è domenica ' + fmt(F.O, true) + '.');
      last = 'Pasqua ' + y + ': ' + fmt(F.P) + ' · Pasquetta ' + fmt(F.pasquetta) + ' · Pasqua ortodossa ' + fmt(F.O);
    }
    $('#rows').innerHTML = rows.map(function (x) { return '<dt><span>' + x[0] + '</span></dt><dd>' + fmt(x[1], true) + '<small>' + GG[x[1].getUTCDay()] + '</small></dd>'; }).join('');
  }
  $('#anno').addEventListener('input', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  calc();
})();
