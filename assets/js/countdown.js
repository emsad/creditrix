/* Conto alla rovescia verso una data: giorni, ore, minuti, secondi, notti, weekend e giorni lavorativi.
   Festività nazionali italiane (L. 260/1949 e successive, 4 ottobre dal 2026). Pasqua con l'algoritmo gregoriano. Ora locale del dispositivo. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  var root = $('#calc-cd'); if (!root) return;
  var DAY = 864e5, MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
    GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return [mo - 1, da];
  }
  function isHol(dt) {
    var y = dt.getFullYear(), m = dt.getMonth(), d = dt.getDate(), L = [[0, 1], [0, 6], [3, 25], [4, 1], [5, 2], [7, 15], [10, 1], [11, 8], [11, 25], [11, 26]];
    if (y >= 2026) L.push([9, 4]);
    var e = easter(y), pm = new Date(y, e[0], e[1] + 1);
    if (pm.getMonth() === m && pm.getDate() === d) return true;
    return L.some(function (x) { return x[0] === m && x[1] === d; });
  }
  var EV = {
    natale: ['Natale', function (y) { return [11, 25]; }],
    vigilia: ['Vigilia di Natale', function () { return [11, 24]; }],
    capodanno: ['Capodanno', function () { return [0, 1]; }],
    befana: ['Befana', function () { return [0, 6]; }],
    sanvalentino: ['San Valentino', function () { return [1, 14]; }],
    pasqua: ['Pasqua', easter],
    ferragosto: ['Ferragosto', function () { return [7, 15]; }],
    halloween: ['Halloween', function () { return [9, 31]; }]
  };
  function nextOf(k, now) {
    var y = now.getFullYear();
    for (var i = 0; i < 3; i++) { var md = EV[k][1](y + i), t = new Date(y + i, md[0], md[1]); if (t.getTime() + DAY > now.getTime()) return t; }
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoD(t) { return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
  function fmt(t) { return GG[t.getDay()] + ' ' + t.getDate() + ' ' + MESI[t.getMonth()] + ' ' + t.getFullYear(); }
  var ev = root.dataset.target || '', target = null, last = '', timer = 0;

  function setPressed(v) { $('#ev').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function pick(k) {
    ev = k; setPressed(k);
    var t = nextOf(k, new Date());
    $('#dt').value = isoD(t); $('#tm').value = '00:00';
    calc();
  }
  function read() {
    var v = $('#dt').value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
    var p = v.split('-'), h = ($('#tm').value || '00:00').split(':');
    return new Date(+p[0], +p[1] - 1, +p[2], +h[0] || 0, +h[1] || 0);
  }
  function stats(now, t) {
    var a = new Date(now.getFullYear(), now.getMonth(), now.getDate()), b = new Date(t.getFullYear(), t.getMonth(), t.getDate()), work = 0, we = 0, hol = 0;
    var cal = Math.round((b - a) / DAY);
    for (var x = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1); x < b; x.setDate(x.getDate() + 1)) {
      var w = x.getDay();
      if (w === 6) we++;
      if (w === 0 || w === 6) continue;
      if (isHol(x)) { hol++; continue; }
      work++;
    }
    return { cal: cal, work: work, we: we, hol: hol };
  }
  function tick() {
    if (!target) return;
    var ms = target - new Date();
    if (ms <= 0) { ['#cd-d', '#cd-h', '#cd-m', '#cd-s'].forEach(function (s) { $(s).textContent = '0'; }); return; }
    var s = Math.floor(ms / 1000);
    $('#cd-d').textContent = C.num(Math.floor(s / 86400), 0);
    $('#cd-h').textContent = pad(Math.floor(s % 86400 / 3600));
    $('#cd-m').textContent = pad(Math.floor(s % 3600 / 60));
    $('#cd-s').textContent = pad(s % 60);
  }
  function calc() {
    var t = read(), now = new Date();
    clearInterval(timer);
    if (!t) { $('#err').textContent = 'Scegli una data.'; $('#r-big').textContent = '–'; target = null; last = ''; return; }
    $('#err').textContent = '';
    target = t;
    var name = ev && EV[ev] && isoD(nextOf(ev, now)) === isoD(t) ? EV[ev][0] : '', x = stats(now, t), past = t < now;
    var sameDay = x.cal === 0;
    $('#r-k').textContent = name ? 'Quanto manca a ' + name : 'Quanto manca al ' + t.getDate() + ' ' + MESI[t.getMonth()];
    $('#r-big').textContent = sameDay ? (name ? 'È ' + name + '!' : 'È oggi!') : past ? C.num(-x.cal, 0) + ' giorni fa' : x.cal === 1 ? 'Domani!' : C.num(x.cal, 0) + ' giorni';
    $('#cd').hidden = past && !sameDay;
    var rows = [['', 'Data', fmt(t) + (t.getHours() || t.getMinutes() ? ', ore ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) : '')]];
    if (!past && !sameDay) {
      rows.push(['', 'Notti da dormire', C.num(x.cal, 0)],
        ['', 'Settimane', Math.floor(x.cal / 7) + (x.cal % 7 ? ' e ' + (x.cal % 7) + (x.cal % 7 === 1 ? ' giorno' : ' giorni') : '')],
        ['c1', 'Giorni lavorativi in mezzo', C.num(x.work, 0)],
        ['', 'Weekend in mezzo', C.num(x.we, 0)]);
      if (x.hol) rows.push(['', 'Festività in settimana', C.num(x.hol, 0)]);
    }
    $('#rows').innerHTML = rows.map(function (q) { return '<dt class="' + q[0] + '">' + q[1] + '</dt><dd>' + q[2] + '</dd>'; }).join('');
    $('#r-say').textContent = past && !sameDay ? 'Questa data è già passata.' : sameDay ? '' : (name || 'Il giorno che hai scelto') + ' cade di ' + GG[t.getDay()] + '. Mancano ' + C.num(x.cal, 0) + ' giorni, di cui ' + x.work + ' lavorativi.';
    $('#r-note').textContent = 'Il conto usa l’ora del tuo dispositivo. Giorni lavorativi dal lunedì al venerdì, senza festività nazionali, esclusi oggi e il giorno scelto.';
    last = $('#r-k').textContent + ': ' + $('#r-big').textContent + ' (' + fmt(t) + ')';
    C.state({ evento: name && ev !== root.dataset.target ? ev : '', data: name ? '' : isoD(t), ora: !name && $('#tm').value !== '00:00' ? $('#tm').value : '' });
    tick(); timer = setInterval(tick, 1000);
  }
  $('#ev').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick(b.dataset.v); });
  ['#dt', '#tm'].forEach(function (s) { $(s).addEventListener('change', function () { ev = ''; setPressed(''); calc(); }); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  C.next('Ti serve anche', [
    { t: 'Giorni tra due date', d: 'Calendario e lavorativi', u: '/calcolo-giorni-tra-date/' },
    { t: 'Calendario 2027', d: 'Festività e ponti', u: '/calendario-2027/' },
    { t: 'Calcolo tredicesima', d: 'Quanto arriva a dicembre', u: '/calcolo-tredicesima/' }]);
  var P = C.params();
  if (P.data && /^\d{4}-\d{2}-\d{2}$/.test(P.data)) { ev = ''; $('#dt').value = P.data; if (/^\d{2}:\d{2}$/.test(P.ora || '')) $('#tm').value = P.ora; setPressed(''); calc(); }
  else pick(P.evento && EV[P.evento] ? P.evento : ev && EV[ev] ? ev : 'natale');
})();
