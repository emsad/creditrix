/* Codice fiscale: calcolo e verifica (DM 12 marzo 1974, DPR 605/1973). Tutto avviene nel browser:
   nomi e date non vengono inviati né salvati, e non finiscono nel link. Codici catastali in cf-data.js. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  var root = $('#calc-cf');
  if (!root) return;
  var mode = root.dataset.mode || 'calc', sex = (root.querySelector('#sex [aria-pressed="true"]') || { dataset: { v: 'M' } }).dataset.v, place = null, last = '';
  var MESI = 'ABCDEHLMPRST', MN = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var ODD = { 0: 1, 1: 0, 2: 5, 3: 7, 4: 9, 5: 13, 6: 15, 7: 17, 8: 19, 9: 21, A: 1, B: 0, C: 5, D: 7, E: 9, F: 13, G: 15, H: 17, I: 19, J: 21, K: 2, L: 4, M: 18, N: 20, O: 11, P: 3, Q: 6, R: 8, S: 12, T: 14, U: 16, V: 10, W: 22, X: 25, Y: 24, Z: 23 };
  var OMO = 'LMNPQRSTUV';

  var DB = [], BY = {};
  (window.CFDATA || '').split(';').forEach(function (r) {
    var p = r.split('|'), o = { c: p[0], p: p[1], n: p[2], y: p[3] || '', k: norm(p[2]) };
    DB.push(o); if (!BY[o.c] || (BY[o.c].y && !o.y)) BY[o.c] = o;
  });

  function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, ''); }
  function split(s) { var a = norm(s); return { c: a.replace(/[AEIOU]/g, ''), v: a.replace(/[^AEIOU]/g, '') }; }
  function codeSur(s) { var x = split(s); return (x.c + x.v + 'XXX').slice(0, 3); }
  function codeName(s) { var x = split(s); if (x.c.length >= 4) return x.c[0] + x.c[2] + x.c[3]; return (x.c + x.v + 'XXX').slice(0, 3); }
  function check(s15) {
    var t = 0;
    for (var i = 0; i < 15; i++) { var ch = s15[i]; t += i % 2 === 0 ? ODD[ch] : (/\d/.test(ch) ? +ch : ch.charCodeAt(0) - 65); }
    return String.fromCharCode(65 + t % 26);
  }
  function label(o) { return o.p === 'EE' ? o.n + ' (Stato estero)' : o.n + ' (' + o.p + ')' + (o.y ? ', soppresso nel ' + o.y : ''); }

  /* ricerca del luogo di nascita */
  function search(q) {
    var k = norm(q); if (k.length < 2) return [];
    var a = [], b = [];
    for (var i = 0; i < DB.length; i++) { var o = DB[i]; if (o.k.indexOf(k) === 0) a.push(o); else if (k.length > 2 && o.k.indexOf(k) > 0) b.push(o); }
    var rank = function (x, y) { return (x.y ? 1 : 0) - (y.y ? 1 : 0) || x.k.length - y.k.length; };
    return a.sort(rank).concat(b.sort(rank)).slice(0, 8);
  }
  function setupPlace() {
    var inp = $('#luogo'), box = $('#luogo-l'), items = [], idx = -1;
    function close() { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); idx = -1; }
    function pick(o) { place = o; inp.value = label(o); close(); calc(); }
    function render() {
      box.innerHTML = items.map(function (o, i) { return '<li role="option" id="lo' + i + '" aria-selected="' + (i === idx) + '" data-i="' + i + '">' + label(o) + ' <b>' + o.c + '</b></li>'; }).join('') || '<li class="none">Nessun comune o Stato trovato</li>';
      box.hidden = false; inp.setAttribute('aria-expanded', 'true');
      if (idx >= 0) inp.setAttribute('aria-activedescendant', 'lo' + idx); else inp.removeAttribute('aria-activedescendant');
    }
    inp.addEventListener('input', function () { place = null; items = search(inp.value); idx = -1; if (norm(inp.value).length < 2) close(); else render(); calc(); });
    inp.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'ArrowDown') { idx = Math.min(items.length - 1, idx + 1); render(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); render(); e.preventDefault(); }
      else if (e.key === 'Enter') { if (items[idx >= 0 ? idx : 0]) pick(items[idx >= 0 ? idx : 0]); e.preventDefault(); }
      else if (e.key === 'Escape') close();
    });
    box.addEventListener('mousedown', function (e) { var li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); pick(items[+li.dataset.i]); } });
    inp.addEventListener('blur', function () { setTimeout(close, 150); });
  }

  function out(big, rows, say, note) {
    $('#r-big').textContent = big;
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + x[2] + '</dd>'; }).join('');
    $('#r-say').textContent = say || ''; $('#r-note').textContent = note || '';
  }
  function fail(msg, f) {
    $('#err').textContent = msg;
    root.querySelectorAll('.fld').forEach(function (el) { el.classList.toggle('bad', '#' + el.id === f); });
    if (msg) { out('–', []); last = ''; }
  }

  function calcCF() {
    var sur = $('#cog').value, nam = $('#nom').value, d = $('#nas').value;
    if (!norm(sur)) return fail('Scrivi il cognome.', '#cog-f');
    if (!norm(nam)) return fail('Scrivi il nome.', '#nom-f');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return fail('Scegli la data di nascita.', '#nas-f');
    var Y = +d.slice(0, 4), M = +d.slice(5, 7), D = +d.slice(8, 10);
    if (Y < 1850 || new Date(d) > new Date()) return fail('Controlla la data di nascita.', '#nas-f');
    if (!place) return fail('Scegli il comune o lo Stato di nascita dall’elenco.', $('#luogo-l').hidden ? '#luogo-f' : '');
    fail('');
    var a = codeSur(sur), b = codeName(nam), y = String(Y).slice(2), m = MESI[M - 1], g = ('0' + (D + (sex === 'F' ? 40 : 0))).slice(-2);
    var s15 = a + b + y + m + g + place.c, cf = s15 + check(s15);
    out(cf, [
      ['c1', 'Cognome', a], ['c1', 'Nome', b], ['c2', 'Anno', y], ['c2', 'Mese (' + MN[M - 1] + ')', m],
      ['c2', sex === 'F' ? 'Giorno + 40, donna' : 'Giorno', g], ['c3', 'Luogo: ' + label(place), place.c], ['tot', 'Carattere di controllo', cf[15]]
    ], 'Il tuo codice fiscale è ' + cf + '.',
      'È il codice calcolato con le regole ufficiali. In rari casi di omocodia l’Agenzia delle Entrate assegna un codice diverso: fa fede quello sulla tessera sanitaria.');
    last = cf;
  }

  function decode() {
    var raw = $('#cfin').value, cf = raw.toUpperCase().replace(/\s/g, '');
    if (!cf) return fail('Scrivi un codice fiscale.', '#cfin-f');
    if (!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(cf)) return fail(cf.length !== 16 ? 'Il codice fiscale ha 16 caratteri, qui ne vedo ' + cf.length + '.' : 'Il formato non è quello di un codice fiscale.', '#cfin-f');
    fail('');
    var ok = check(cf.slice(0, 15)) === cf[15];
    var dig = function (s) { return s.replace(/[LMNPQRSTUV]/g, function (c) { return OMO.indexOf(c); }); };
    var omo = /[LMNPQRSTUV]/.test(cf[6] + cf[7] + cf[9] + cf[10] + cf[12] + cf[13] + cf[14]);
    var yy = +dig(cf.slice(6, 8)), m = MESI.indexOf(cf[8]), dd = +dig(cf.slice(9, 11)), code = cf[11] + dig(cf.slice(12, 15));
    var F = dd > 40, day = F ? dd - 40 : dd, now = new Date().getFullYear() % 100, Y = (yy > now ? 1900 : 2000) + yy;
    var o = BY[code], rows = [['c1', 'Cognome', cf.slice(0, 3)], ['c1', 'Nome', cf.slice(3, 6)], ['c2', 'Sesso', F ? 'donna' : 'uomo']];
    var dateOk = day >= 1 && day <= 31 && new Date(Y, m, day).getDate() === day;
    rows.push(['c2', 'Data di nascita', dateOk ? day + ' ' + MN[m] + ' ' + Y : 'non valida']);
    rows.push(['c3', 'Luogo di nascita', o ? label(o) : 'codice ' + code + ' non trovato']);
    rows.push(['tot', 'Carattere di controllo', ok ? 'corretto' : 'errato, dovrebbe essere ' + check(cf.slice(0, 15))]);
    var valid = ok && dateOk;
    out(valid ? 'Valido' : 'Non valido', rows,
      valid ? 'Il codice è formalmente corretto: ' + (F ? 'una donna nata' : 'un uomo nato') + ' il ' + day + ' ' + MN[m] + ' ' + Y + (o ? ' a ' + o.n + (o.p === 'EE' ? '' : ' (' + o.p + ')') : '') + '.'
            : 'Il codice non è corretto. Controlla di averlo copiato bene: spesso si scambiano 0 e O, 1 e I.',
      'Dall’anno con due cifre deduco il secolo più probabile: un ' + String(yy).padStart(2, '0') + ' può essere anche ' + (Y - 100) + '. ' + (omo ? 'Il codice contiene lettere al posto di cifre: è un caso di omocodia, ' : '') + 'Il controllo è formale e non dice se il codice esiste davvero all’Anagrafe tributaria.');
    $('#r-big').textContent = valid ? 'Valido' : 'Non valido';
    last = cf + ': ' + (valid ? 'valido' : 'non valido') + ' · ' + rows.slice(2).map(function (x) { return x[1] + ' ' + x[2]; }).join(' · ');
  }

  function calc() { if (mode === 'inv') decode(); else calcCF(); }

  if (mode === 'inv') $('#cfin').addEventListener('input', calc);
  else {
    C.group($('#sex'), function (v) { sex = v; calc(); });
    ['#cog', '#nom', '#nas'].forEach(function (s) { $(s).addEventListener('input', calc); });
    $('#nas').max = new Date().toISOString().slice(0, 10);
    setupPlace();
    var dp = $('#luogo').dataset.def; if (dp && BY[dp]) { place = BY[dp]; $('#luogo').value = label(place); }
  }
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  calc();
  window.CX.cf = { codeSur: codeSur, codeName: codeName, check: check, search: search };
})();
