/* Verifica formale della partita IVA italiana: 11 cifre e cifra di controllo (algoritmo di Luhn, DM 23/12/1976).
   Non dice se la partita IVA è attiva: per quello rimando ai servizi ufficiali (Agenzia delle Entrate, VIES). */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-pivacheck')) return;
  function digit(s10) {
    var x = 0, y = 0;
    for (var i = 0; i < 10; i++) { var d = +s10.charAt(i); if (i % 2 === 0) x += d; else { d *= 2; y += d > 9 ? d - 9 : d; } }
    return (10 - (x + y) % 10) % 10;
  }
  function verify(raw) {
    var s = String(raw || '').toUpperCase().replace(/[\s.\-]/g, '').replace(/^IT/, ''), o = { v: s, ok: false, rows: [], msg: '' };
    if (!s) return null;
    if (/^[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]$/.test(s)) { o.msg = 'Questo è un codice fiscale di una persona, non una partita IVA. La partita IVA ha 11 cifre.'; return o; }
    if (!/^\d+$/.test(s)) { o.msg = 'La partita IVA italiana contiene solo cifre.'; return o; }
    if (s.length !== 11) { o.msg = 'Le cifre sono ' + s.length + ', ne servono 11.'; o.rows.push(['Cifre', s.length + ' su 11']); return o; }
    var k = digit(s.slice(0, 10)), ufc = s.slice(7, 10);
    o.rows.push(['Cifre', '11, corretto'], ['Numero di matricola', s.slice(0, 7)], ['Codice ufficio', ufc], ['Cifra di controllo', s.charAt(10) + (k === +s.charAt(10) ? ', corretta' : ', sbagliata, dovrebbe essere ' + k)]);
    if (/^0{11}$/.test(s)) { o.msg = 'Una partita IVA non può essere fatta solo di zeri.'; return o; }
    if (k !== +s.charAt(10)) { o.msg = 'La cifra di controllo non torna. C’è almeno una cifra sbagliata o invertita.'; return o; }
    o.ok = true; o.msg = 'La partita IVA è scritta correttamente.'; return o;
  }
  var last = '';
  function run() {
    var lines = $('#pv').value.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!lines.length) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#multi').innerHTML = ''; last = ''; return; }
    var res = lines.map(verify).filter(Boolean), f = res[0];
    $('#r-big').textContent = f.ok ? 'Valida' : 'Non valida';
    $('#r-big').classList.toggle('bad', !f.ok);
    $('#rows').innerHTML = f.rows.map(function (q, i) { return '<dt class="' + (i === 0 ? 'c1' : '') + '">' + q[0] + '</dt><dd>' + q[1] + '</dd>'; }).join('');
    $('#r-say').textContent = f.msg + (f.ok ? ' Per sapere se è attiva e a chi appartiene usa i servizi ufficiali qui sotto.' : '');
    $('#r-v').textContent = f.v && /^\d{11}$/.test(f.v) ? 'IT ' + f.v : '';
    $('#multi').innerHTML = res.length > 1 ? '<p class="small">Hai inserito ' + res.length + ' partite IVA: ' + res.filter(function (r) { return r.ok; }).length + ' valide.</p><ul class="ibl">' + res.map(function (r) { return '<li class="' + (r.ok ? 'ok' : 'ko') + '"><code>' + r.v + '</code><span>' + (r.ok ? 'valida' : r.msg) + '</span></li>'; }).join('') + '</ul>' : '';
    last = res.map(function (r) { return r.v + ': ' + (r.ok ? 'scritta correttamente' : 'non valida. ' + r.msg); }).join('\n');
    C.state(lines.length === 1 ? { piva: f.v } : {});
  }
  /* VIES: solo su richiesta, passando dal piccolo script /api/vies.php (il VIES non accetta chiamate dirette dal browser) */
  var vb = $('#vies-go'), vo = $('#vies-out');
  function viesReset() { vo.innerHTML = ''; }
  vb.addEventListener('click', function () {
    var f = verify($('#pv').value.split(/\n+/)[0]);
    if (!f || !f.ok) { vo.innerHTML = '<p class="vr ko">Prima correggi la partita IVA: il controllo formale non è passato.</p>'; return; }
    vb.disabled = true; vb.textContent = 'Controllo nel VIES…'; viesReset();
    fetch('/api/vies.php?cc=IT&n=' + f.v).then(function (r) { return r.json(); }).then(function (j) {
      if (j.error || (j.userError && !/VALID|INVALID/.test(j.userError))) throw new Error('vies');
      var e = function (s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
      vo.innerHTML = j.valid
        ? '<div class="vr ok"><b>Registrata nel VIES</b>' + (j.name ? '<span>' + e(j.name) + '</span>' : '') + (j.address ? '<small>' + e(j.address) + '</small>' : '') + '<small>Risposta del VIES del ' + e(j.date.split('-').reverse().join('/')) + '</small></div>'
        : '<div class="vr ko"><b>Non registrata nel VIES</b><small>Può essere cessata, inesistente oppure attiva in Italia ma non abilitata alle operazioni con l’estero. Per lo stato in Italia usa il servizio dell’Agenzia delle Entrate.</small></div>';
      try { if (window.umami) umami.track('vies', { esito: j.valid ? 'valida' : 'non-valida' }); } catch (x) {}
    }).catch(function () {
      vo.innerHTML = '<p class="vr ko">Il VIES in questo momento non risponde. Riprova tra qualche minuto o usa il link qui sotto.</p>';
    }).then(function () { vb.disabled = false; vb.textContent = 'Controlla se è registrata nel VIES'; });
  });
  $('#pv').addEventListener('input', viesReset);
  $('#pv').addEventListener('input', run);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); run(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (/^\w{1,20}$/.test(P.piva || '')) $('#pv').value = P.piva;
  run();
  window.CX.pivacheck = { verify: verify, digit: digit };
})();
