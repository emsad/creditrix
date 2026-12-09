/* Rata del prestito personale con ammortamento alla francese e TAEG.
   rata = C × i ÷ (1 − (1 + i)^−n), i = TAN ÷ 12, n = mesi.
   TAEG: tasso annuo che rende uguali il netto ricevuto (importo − spese iniziali) e le rate pagate (rata + spesa per rata),
   con capitalizzazione annua composta: (1 + r mensile)^12 − 1 (direttiva 2008/48/CE, allegato I; art. 121 TUB). */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-prestito')) return;
  var from = 'c', last = '';

  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function rata(cap, tan, n) { var i = tan / 1200; return i ? cap * i / (1 - Math.pow(1 + i, -n)) : cap / n; }
  function capitale(r, tan, n) { var i = tan / 1200; return i ? r * (1 - Math.pow(1 + i, -n)) / i : r * n; }
  function taeg(netto, pay, n) {
    if (netto <= 0) return NaN;
    var lo = 0, hi = 1;
    for (var k = 0; k < 200; k++) {
      var m = (lo + hi) / 2, pv = m ? pay * (1 - Math.pow(1 + m, -n)) / m : pay * n;
      if (pv > netto) lo = m; else hi = m;
    }
    return (Math.pow(1 + (lo + hi) / 2, 12) - 1) * 100;
  }

  function fail(msg, f) {
    $('#err').textContent = msg;
    ['#amt-f', '#tan-f', '#mesi-f', '#sp0-f', '#sp1-f'].forEach(function (s) { $(s).classList.toggle('bad', s === f); });
    if (msg) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#r-note').textContent = ''; last = ''; }
  }

  function calc() {
    $('#amt-l').textContent = from === 'c' ? 'Importo del prestito' : 'Rata mensile che puoi pagare';
    var a = C.parse($('#amt').value), tan = C.parse($('#tan').value), n = Math.round(C.parse($('#mesi').value));
    var sp0 = $('#sp0').value.trim() ? C.parse($('#sp0').value) : 0, sp1 = $('#sp1').value.trim() ? C.parse($('#sp1').value) : 0;
    if (!isFinite(a) || a <= 0 || a >= 1e8) return fail(from === 'c' ? 'Scrivi l’importo, per esempio 10.000.' : 'Scrivi la rata, per esempio 200.', '#amt-f');
    if (!isFinite(tan) || tan < 0 || tan > 30) return fail('Scrivi un tasso tra 0 e 30%, per esempio 7,5.', '#tan-f');
    if (!isFinite(n) || n < 3 || n > 180) return fail('La durata va da 3 a 180 mesi.', '#mesi-f');
    if (!isFinite(sp0) || sp0 < 0) return fail('Controlla le spese iniziali.', '#sp0-f');
    if (!isFinite(sp1) || sp1 < 0) return fail('Controlla la spesa per ogni rata.', '#sp1-f');
    fail('');
    var cap = from === 'c' ? C.round2(a) : C.round2(capitale(a, tan, n)), r = C.round2(rata(cap, tan, n));
    if (sp0 >= cap) return fail('Le spese iniziali non possono superare l’importo.', '#sp0-f');
    var int = C.round2(r * n - cap), spese = C.round2(sp0 + sp1 * n), tot = C.round2(r * n + spese);
    var T = taeg(cap - sp0, r + sp1, n);
    var rows = [['c1', 'Importo del prestito', C.eur(cap)], ['c2', 'Interessi', C.eur(int)]];
    if (spese) rows.push(['c3', 'Spese', C.eur(spese)]);
    rows.push(['tot', 'Totale da restituire', C.eur(tot)], ['', 'TAEG stimato', C.pct(T, 2)], ['', 'Numero di rate', C.num(n, 0)]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + x[2] + '</dd>'; }).join('');
    $('#r-k').textContent = from === 'c' ? 'Rata mensile' : 'Puoi chiedere fino a';
    $('#r-big').textContent = C.eur(from === 'c' ? r + sp1 : cap);
    $('#b1').style.width = (cap / tot * 100) + '%'; $('#b2').style.width = (int / tot * 100) + '%'; $('#b3').style.width = (spese / tot * 100) + '%';
    var mesiTxt = n % 12 === 0 ? C.num(n / 12, 0) + (n === 12 ? ' anno' : ' anni') : C.num(n, 0) + ' mesi';
    $('#r-say').textContent = from === 'c'
      ? 'Per ' + C.eur(cap) + ' al TAN ' + C.pct(tan) + ' in ' + mesiTxt + ' paghi ' + C.eur(r + sp1) + ' al mese. In tutto restituisci ' + C.eur(tot) + ', cioè ' + C.eur(tot - cap) + ' in più di quello che ricevi.'
      : 'Con ' + C.eur(r) + ' al mese al TAN ' + C.pct(tan) + ' per ' + mesiTxt + ' puoi chiedere circa ' + C.eur(cap) + '.';
    $('#r-note').textContent = (spese ? 'Il TAEG include le spese che hai scritto. ' : 'Aggiungi le spese di istruttoria e di incasso rata per stimare il TAEG reale. ') +
      'Il TAEG ufficiale è nel documento SECCI che la banca deve darti prima di firmare: per confrontare due offerte guarda quello, non il TAN.';
    last = (from === 'c' ? 'Rata ' + C.eur(r + sp1) : 'Importo ' + C.eur(cap)) + ' · ' + rows.map(function (x) { return x[1] + ' ' + x[2]; }).join(' · ');
    C.next('Prima di firmare, ecco altri conti utili.', [
      { t: 'Stai pensando a una casa?', d: 'Rata del mutuo e piano di ammortamento', u: '/calcolo-mutuo/' },
      { t: 'Quanto guadagni davvero?', d: 'Stipendio netto dalla RAL', u: '/calcolo-stipendio-netto/' },
      { t: 'E se aspettassi e risparmiassi?', d: 'Interesse composto con versamenti', u: '/calcolo-interessi/' }]);
    C.state({ da: from === 'c' ? '' : 'r', imp: $('#amt').value.trim(), tan: $('#tan').value.trim(), mesi: $('#mesi').value.trim(), spese: $('#sp0').value.trim(), incasso: $('#sp1').value.trim() });
  }

  C.group($('#from'), function (v) {
    var a = C.parse($('#amt').value), tan = C.parse($('#tan').value), n = Math.round(C.parse($('#mesi').value));
    if (isFinite(a) && isFinite(tan) && n >= 3) $('#amt').value = C.num(v === 'r' ? rata(a, tan, n) : capitale(a, tan, n), 0);
    from = v; C.range($('#amt'), v === 'r' ? 30 : 1000, v === 'r' ? 2000 : 80000, v === 'r' ? 5 : 500); calc();
  });
  ['#amt', '#tan', '#mesi', '#sp0', '#sp1'].forEach(function (s) { $(s).addEventListener('input', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var Q = C.params();
  if (Q.da === 'r') { from = 'r'; setPressed($('#from'), 'r'); C.range($('#amt'), 30, 2000, 5); }
  ['imp:#amt', 'tan:#tan', 'mesi:#mesi', 'spese:#sp0', 'incasso:#sp1'].forEach(function (x) { var p = x.split(':'); if (Q[p[0]]) $(p[1]).value = Q[p[0]]; });
  calc();
  window.CX.prestito = { rata: rata, capitale: capitale, taeg: taeg };
})();
