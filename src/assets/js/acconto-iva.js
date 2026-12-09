/* Acconto IVA (art. 6 L. 405/1990; dal 2027 art. 111 D.Lgs. 10/2026, TU IVA).
   Storico: 88% dell'IVA dovuta per lo stesso periodo dell'anno prima, al lordo dell'acconto versato allora
     (mensili: dicembre; trimestrali ordinari: saldo della dichiarazione annuale, senza l'1% di interessi; trimestrali speciali: 4° trimestre).
   Previsionale: 88% dell'IVA che si prevede di dover versare per lo stesso periodo dell'anno in corso.
   Analitico: 100% della liquidazione al 20 dicembre (mensili dal 1° dicembre, trimestrali dal 1° ottobre).
   Non dovuto sotto 103,29 €. Scadenza 27 dicembre (28/12/2026, il 27 è domenica). Codici tributo 6013 mensili, 6035 trimestrali.
   Controllato il 9 dicembre 2026. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-acc')) return;
  var tipo = 'm', last = '';
  var MIN = 103.29, YEAR = 2026, DUE = '28 dicembre 2026';
  var L = {
    m: { s: 'IVA dovuta per dicembre ' + (YEAR - 1), p: 'IVA che prevedi per dicembre ' + YEAR, a: 'dal 1° al 20 dicembre', cod: '6013' },
    t: { s: 'Saldo IVA della dichiarazione per il ' + (YEAR - 1), p: 'Saldo IVA che prevedi per il ' + YEAR, a: 'dal 1° ottobre al 20 dicembre', cod: '6035' },
    x: { s: 'IVA dovuta per il 4° trimestre ' + (YEAR - 1), p: 'IVA che prevedi per il 4° trimestre ' + YEAR, a: 'dal 1° ottobre al 20 dicembre', cod: '6035' }
  };
  var F = ['s-deb', 's-acc', 'p-deb', 'a-ven', 'a-acq', 'a-cre'];

  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function val(id) {
    var raw = $('#' + id).value.trim();
    if (raw === '') return null;
    var n = C.parse(raw);
    return isFinite(n) && n >= 0 && n < 1e10 ? C.round2(n) : NaN;
  }

  function compute(o) {
    var out = [];
    if (o.sDeb !== null) {
      var base = C.round2(o.sDeb + (o.sAcc || 0));
      out.push({ k: 'storico', n: 'Metodo storico', base: base, v: C.round2(Math.max(0, base) * 0.88), d: '88% di ' + C.eur(base) });
    }
    if (o.pDeb !== null) out.push({ k: 'previsionale', n: 'Metodo previsionale', base: o.pDeb, v: C.round2(o.pDeb * 0.88), d: '88% di ' + C.eur(o.pDeb) });
    if (o.aVen !== null || o.aAcq !== null) {
      var liq = C.round2((o.aVen || 0) - (o.aAcq || 0) - (o.aCre || 0));
      out.push({ k: 'analitico', n: 'Metodo analitico', base: liq, v: Math.max(0, liq), d: '100% della liquidazione al 20 dicembre' });
    }
    out.forEach(function (r) { r.pay = r.v >= MIN ? r.v : 0; });
    var best = null;
    out.forEach(function (r) { if (!best || r.pay < best.pay) best = r; });
    return { list: out, best: best };
  }

  function fail(msg, id) {
    $('#err').textContent = msg;
    F.forEach(function (f) { $('#' + f + '-f').classList.toggle('bad', f === id); });
    if (msg) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#r-note').textContent = ''; last = ''; }
  }

  function calc() {
    var l = L[tipo];
    $('#s-deb-l').textContent = l.s; $('#p-deb-l').textContent = l.p;
    $('#a-per').textContent = l.a; $('#a-per2').textContent = l.a;
    $('#s-hint').hidden = tipo !== 't';
    var o = {}, map = { 's-deb': 'sDeb', 's-acc': 'sAcc', 'p-deb': 'pDeb', 'a-ven': 'aVen', 'a-acq': 'aAcq', 'a-cre': 'aCre' };
    for (var i = 0; i < F.length; i++) {
      var v = val(F[i]);
      if (v !== v) return fail('Scrivi un importo valido, per esempio 2.500 oppure 2500,50.', F[i]);
      o[map[F[i]]] = v;
    }
    var r = compute(o);
    if (!r.list.length) return fail('Compila almeno un metodo: storico, previsionale o analitico.', 's-deb');
    fail('');
    var b = r.best;
    $('#rows').innerHTML = r.list.map(function (x) {
      return '<dt class="' + (x === b ? 'c1' : 'c3') + '"><span>' + x.n + (x === b && r.list.length > 1 ? ' · il più basso' : '') + '<small>' + x.d + '</small></span></dt><dd>' + (x.v > 0 && x.v < MIN ? 'non dovuto' : C.eur(x.v)) + '</dd>';
    }).join('') + '<dt class="tot">Da versare entro il ' + DUE + '</dt><dd>' + C.eur(b.pay) + '</dd>';
    $('#r-k').textContent = b.pay ? 'Acconto IVA da versare' : 'Acconto IVA';
    $('#r-big').textContent = b.pay ? C.eur(b.pay) : 'Non dovuto';
    var mx = Math.max.apply(null, r.list.map(function (x) { return x.v; })) || 1;
    $('#b1').style.width = (b.pay / mx * 100) + '%'; $('#b2').style.width = ((mx - b.pay) / mx * 100) + '%'; $('#b3').style.width = 0;

    var say;
    if (!b.pay) say = b.v > 0 ? 'Con il ' + b.n.toLowerCase() + ' l’acconto è ' + C.eur(b.v) + ', sotto la soglia di 103,29 €: non devi versare nulla.'
                               : 'Con il ' + b.n.toLowerCase() + ' non risulta IVA a debito: non devi versare l’acconto.';
    else {
      say = 'Ti conviene il ' + b.n.toLowerCase() + ': versi ' + C.eur(b.pay) + ' con F24 entro il ' + DUE + ', codice tributo ' + l.cod + ', anno ' + YEAR + '.';
      var hi = r.list.filter(function (x) { return x !== b && x.pay > b.pay; });
      if (hi.length) { var w = hi.reduce(function (a, x) { return x.pay > a.pay ? x : a; }); say += ' Rispetto al ' + w.n.toLowerCase() + ' anticipi ' + C.eur(w.pay - b.pay) + ' in meno.'; }
    }
    $('#r-say').textContent = say;
    var notes = ['Puoi scegliere liberamente il metodo, ma se usi il previsionale e versi meno dell’88% dell’IVA che poi risulta davvero dovuta paghi la sanzione sulla differenza.'];
    if (tipo !== 'm') notes.push('Sull’acconto dei trimestrali non si aggiunge l’1% di interessi.');
    notes.push('Non versano l’acconto chi è nel regime forfettario, chi ha iniziato l’attività nel ' + YEAR + ' e chi ha chiuso il ' + (YEAR - 1) + ' a credito.');
    $('#r-note').textContent = notes.join(' ');

    last = r.list.map(function (x) { return x.n + ' ' + C.eur(x.v); }).join(' · ') + ' · Da versare ' + C.eur(b.pay);
    C.next('Se sei in ritardo o devi fare i conti dell’IVA, ecco cosa ti può servire.', [
      { t: 'Hai saltato la scadenza?', d: 'Calcola il ravvedimento operoso', u: '/calcolo-ravvedimento-operoso/' + (b.pay ? C.q({ imp: C.num(b.pay) }) : '') },
      { t: 'Devi calcolare l’IVA di una fattura?', d: 'Aggiungi o scorpora l’IVA', u: '/calcolo-iva/' },
      { t: 'Quanto pagherai di tasse?', d: 'Forfettario o ordinario a confronto', u: '/calcolo-tasse-partita-iva/' }]);
    var st = { tipo: tipo === 'm' ? '' : tipo };
    F.forEach(function (f) { st[f.replace('-', '')] = $('#' + f).value.trim(); });
    C.state(st);
  }

  C.group($('#tipo'), function (v) { tipo = v; calc(); });
  F.forEach(function (f) { $('#' + f).addEventListener('input', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var P = C.params();
  if (P.tipo && /^(t|x)$/.test(P.tipo)) { tipo = P.tipo; setPressed($('#tipo'), tipo); }
  var any = F.some(function (f) { return P[f.replace('-', '')] !== undefined; });
  if (any) F.forEach(function (f) { var k = f.replace('-', ''); $('#' + f).value = P[k] || ''; });
  calc();
  window.CX.acconto = { compute: compute };
})();
