/* Verifica IBAN: lunghezza per paese, codice di controllo internazionale (ISO 13616, modulo 97)
   e per l'Italia il CIN calcolato su ABI, CAB e conto. Ricostruzione dell'IBAN italiano da ABI, CAB e conto. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-iban')) return;
  var LEN = { AD: 24, AE: 23, AL: 28, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BR: 29, CH: 21, CR: 22, CY: 28, CZ: 24, DE: 22, DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18, FO: 18, FR: 27, GB: 22, GE: 22, GI: 23, GL: 18, GR: 27, GT: 28, HR: 21, HU: 28, IE: 22, IL: 23, IS: 26, IT: 27, JO: 30, KW: 30, KZ: 20, LB: 28, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27, MD: 24, ME: 22, MK: 19, MR: 27, MT: 31, MU: 30, NL: 18, NO: 15, PK: 24, PL: 28, PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, SA: 24, SE: 24, SI: 19, SK: 24, SM: 27, TN: 24, TR: 26, UA: 29, VA: 22, VG: 24, XK: 20 };
  var NAME = { IT: 'Italia', SM: 'San Marino', VA: 'Città del Vaticano', DE: 'Germania', FR: 'Francia', ES: 'Spagna', GB: 'Regno Unito', CH: 'Svizzera', AT: 'Austria', BE: 'Belgio', NL: 'Paesi Bassi', PT: 'Portogallo', IE: 'Irlanda', LU: 'Lussemburgo', MT: 'Malta', GR: 'Grecia', PL: 'Polonia', HR: 'Croazia', SI: 'Slovenia', SK: 'Slovacchia', CZ: 'Repubblica Ceca', HU: 'Ungheria', RO: 'Romania', BG: 'Bulgaria', DK: 'Danimarca', FI: 'Finlandia', SE: 'Svezia', NO: 'Norvegia', EE: 'Estonia', LV: 'Lettonia', LT: 'Lituania', CY: 'Cipro', LI: 'Liechtenstein', MC: 'Monaco', IS: 'Islanda', AL: 'Albania', RS: 'Serbia', TR: 'Turchia', UA: 'Ucraina' };
  var SEPA = 'AD AT BE BG CH CY CZ DE DK EE ES FI FR GB GI GR HR HU IE IS IT LI LT LU LV MC MT NL NO PL PT RO SE SI SK SM VA'.split(' ');
  function clean(s) { return String(s || '').toUpperCase().replace(/^IBAN/, '').replace(/[\s.\-_]/g, ''); }
  function mod97(s) { /* s già riordinato: lettere convertite in numeri, calcolo a blocchi */
    var r = 0, d = s.replace(/[A-Z]/g, function (ch) { return String(ch.charCodeAt(0) - 55); });
    for (var i = 0; i < d.length; i += 7) r = parseInt(String(r) + d.slice(i, i + 7), 10) % 97;
    return r;
  }
  var ODD = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23];
  function cin(bban22) { /* CIN italiano: posizioni dispari con la tabella ODD, pari col valore semplice, somma modulo 26 */
    var s = 0;
    for (var i = 0; i < 22; i++) {
      var ch = bban22.charAt(i), v = /\d/.test(ch) ? +ch : ch.charCodeAt(0) - 65;
      s += (i % 2 === 0) ? ODD[v] : v;
    }
    return String.fromCharCode(65 + s % 26);
  }
  function check(cc, bban) { return ('0' + (98 - mod97(bban + cc + '00'))).slice(-2); }
  function fmt(s) { return s.replace(/(.{4})/g, '$1 ').trim(); }
  function verify(raw) {
    var s = clean(raw), out = { iban: s, ok: false, rows: [], msg: '' };
    if (!s) return null;
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(s)) { out.msg = 'L’IBAN deve iniziare con 2 lettere del paese e 2 cifre di controllo, poi solo lettere e numeri.'; return out; }
    var cc = s.slice(0, 2), L = LEN[cc];
    out.rows.push(['Paese', (NAME[cc] || cc) + (SEPA.indexOf(cc) > -1 ? ', area SEPA' : '')]);
    if (!L) { out.msg = 'Il codice paese ' + cc + ' non usa l’IBAN o non è nell’elenco.'; return out; }
    if (s.length !== L) { out.msg = 'Lunghezza sbagliata: ' + s.length + ' caratteri, per ' + (NAME[cc] || cc) + ' ne servono ' + L + '.'; out.rows.push(['Lunghezza', s.length + ' su ' + L]); return out; }
    out.rows.push(['Lunghezza', L + ' caratteri, corretta']);
    var m = mod97(s.slice(4) + s.slice(0, 4)) === 1;
    out.rows.push(['Codice di controllo ' + s.slice(2, 4), m ? 'corretto' : 'sbagliato, dovrebbe essere ' + check(cc, s.slice(4))]);
    if (cc === 'IT' || cc === 'SM') {
      var b = s.slice(5), ok = /^\d{10}[A-Z0-9]{12}$/.test(b), c = ok ? cin(b) : '?';
      out.rows.push(['CIN', s.charAt(4) + (ok && c === s.charAt(4) ? ', corretto' : ok ? ', sbagliato, dovrebbe essere ' + c : '')]);
      out.rows.push(['ABI (banca)', s.slice(5, 10)], ['CAB (filiale)', s.slice(10, 15)], ['Numero di conto', s.slice(15)]);
      if (!ok) { out.msg = 'ABI e CAB devono essere di sole cifre.'; return out; }
      if (c !== s.charAt(4)) { out.msg = 'Il CIN non torna con ABI, CAB e conto. Probabilmente c’è un errore di battitura.'; return out; }
    }
    if (!m) { out.msg = 'Il codice di controllo non torna. C’è almeno un carattere sbagliato o invertito.'; return out; }
    out.ok = true; out.msg = 'L’IBAN è scritto correttamente.'; return out;
  }
  var last = '';
  function run() {
    var lines = $('#ib').value.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    $('#err').textContent = '';
    if (!lines.length) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#multi').innerHTML = ''; last = ''; return; }
    var res = lines.map(verify).filter(Boolean), f = res[0];
    $('#r-big').textContent = f.ok ? 'Valido' : 'Non valido';
    $('#r-big').classList.toggle('bad', !f.ok);
    $('#rows').innerHTML = f.rows.map(function (q, i) { return '<dt class="' + (i === 0 ? 'c1' : '') + '">' + q[0] + '</dt><dd>' + q[1] + '</dd>'; }).join('');
    $('#r-say').textContent = f.msg + (f.ok ? ' Ricorda che questo controllo non dice se il conto esiste o di chi è.' : '');
    $('#r-iban').textContent = f.iban.length > 4 ? fmt(f.iban) : '';
    $('#multi').innerHTML = res.length > 1 ? '<p class="small">Hai inserito ' + res.length + ' IBAN: ' + res.filter(function (r) { return r.ok; }).length + ' validi.</p><ul class="ibl">' + res.map(function (r) { return '<li class="' + (r.ok ? 'ok' : 'ko') + '"><code>' + fmt(r.iban) + '</code><span>' + (r.ok ? 'valido' : r.msg) + '</span></li>'; }).join('') + '</ul>' : '';
    last = res.map(function (r) { return fmt(r.iban) + ': ' + (r.ok ? 'valido' : 'non valido. ' + r.msg); }).join('\n');
    C.state(lines.length === 1 ? { iban: f.iban } : {});
  }
  $('#ib').addEventListener('input', run);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); run(); });
  C.copyBtn($('#cp'), function () { return last; });

  /* ricostruzione IBAN italiano */
  function build() {
    var abi = $('#abi').value.replace(/\D/g, ''), cab = $('#cab').value.replace(/\D/g, ''), cc = $('#cc').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (abi.length !== 5 || cab.length !== 5 || !cc) { $('#b-out').textContent = 'Inserisci ABI e CAB da 5 cifre e il numero di conto.'; return; }
    if (cc.length > 12) { $('#b-out').textContent = 'Il numero di conto ha al massimo 12 caratteri.'; return; }
    cc = ('000000000000' + cc).slice(-12);
    var b = abi + cab + cc, k = cin(b), bban = k + b, iban = 'IT' + check('IT', bban) + bban;
    $('#b-out').innerHTML = 'IBAN: <b>' + fmt(iban) + '</b> <button type="button" class="linkbtn" id="b-use">Verificalo</button>';
    $('#b-use').addEventListener('click', function () { $('#ib').value = iban; run(); $('#calc-iban').scrollIntoView({ behavior: 'smooth' }); });
  }
  ['#abi', '#cab', '#cc'].forEach(function (s) { $(s).addEventListener('input', build); });

  var P = C.params();
  if (P.iban) $('#ib').value = P.iban;
  run();
  window.CX.iban = { verify: verify, cin: cin, check: check };
})();
