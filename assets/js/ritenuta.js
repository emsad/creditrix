/* Ritenuta d'acconto sui compensi di lavoro autonomo.
   20% su compenso (+ rivalsa INPS 4%) per professionisti e prestazioni occasionali (DPR 600/73 art. 25).
   Agenti e rappresentanti: 23% (aliquota del primo scaglione IRPEF) sul 50% delle provvigioni, sul 20% se l'agente si avvale di dipendenti o terzi (art. 25-bis).
   Diritti d'autore: 20% sul 75% del compenso, sul 60% sotto i 35 anni (art. 54 c. 8 TUIR).
   Prestazione occasionale: niente IVA, bollo 2 € sopra 77,47 € (solo nota, fuori dal conto). INPS Gestione separata sopra 5.000 € annui (art. 44 c. 2 DL 269/2003):
   33,72% (circ. INPS 8/2026) o 24% per pensionati e iscritti ad altra cassa, 1/3 a carico del lavoratore e 2/3 del committente.
   Controllati il 7 dicembre 2026. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-rit')) return;
  var tipo = 'occ', from = 'l', last = '';
  var SOGLIA_BOLLO = 77.47, FRANCHIGIA = 5000, GS = 33.72, GS_RID = 24;
  var LBL = { l: 'Compenso lordo', n: 'Netto che vuoi ricevere' };

  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function fail(msg, f) {
    $('#err').textContent = msg;
    ['#amt-f', '#prev-f'].forEach(function (s) { $(s).classList.toggle('bad', s === f); });
    if (msg) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#r-note').textContent = ''; last = ''; }
  }

  /* tutto è lineare nel lordo tranne bollo e franchigia INPS: risolvo il netto con la bisezione */
  function build(g, o) {
    var r = { g: g, riv: 0, iva: 0, base: 0, rate: 0, rit: 0, inpsW: 0, inpsC: 0, bollo: 0 };
    if (o.tipo === 'pro') {
      r.riv = o.riv ? C.round2(g * 0.04) : 0;
      r.base = g + r.riv; r.rate = 20;
      r.iva = o.iva ? C.round2(r.base * 0.22) : 0;
    } else if (o.tipo === 'age') { r.base = g * (o.dip ? 0.2 : 0.5); r.rate = 23; }
    else if (o.tipo === 'aut') { r.base = g * (o.u35 ? 0.6 : 0.75); r.rate = 20; }
    else {
      r.base = g; r.rate = 20;
      var over = Math.max(0, o.prev + g - FRANCHIGIA) - Math.max(0, o.prev - FRANCHIGIA);
      var tot = C.round2(over * (o.pens ? GS_RID : GS) / 100);
      r.inpsW = C.round2(tot / 3); r.inpsC = C.round2(tot - r.inpsW); r.over = over;
      r.bollo = g > SOGLIA_BOLLO ? 2 : 0;
    }
    r.base = C.round2(r.base);
    r.rit = o.cli ? C.round2(r.base * r.rate / 100) : 0;
    r.tot = C.round2(g + r.riv + r.iva);
    r.net = C.round2(r.tot - r.rit - r.inpsW);
    r.cost = C.round2(r.tot + r.inpsC);
    return r;
  }
  function solve(net, o) {
    var lo = 0, hi = net * 3 + 100;
    for (var i = 0; i < 80; i++) { var m = (lo + hi) / 2; if (build(m, o).net < net) lo = m; else hi = m; }
    var g = C.round2(hi);
    for (var k = -2; k <= 2; k++) { var t = C.round2(g + k / 100); if (Math.abs(build(t, o).net - net) < 0.005) return build(t, o); }
    return build(g, o);
  }

  function calc() {
    ['occ', 'pro', 'age', 'aut'].forEach(function (k) { $('#w-' + k).hidden = tipo !== k; });
    $('#amt-l').textContent = LBL[from];
    var raw = $('#amt').value;
    if (raw.trim() === '') return fail('Scrivi un importo.', '#amt-f');
    var a = C.parse(raw);
    if (!isFinite(a) || a <= 0 || a >= 1e9) return fail('Scrivi un importo valido, per esempio 1.000 oppure 1000,50.', '#amt-f');
    var pv = $('#prev').value.trim() === '' ? 0 : C.parse($('#prev').value);
    if (!isFinite(pv) || pv < 0) return fail('Controlla i compensi già ricevuti nell’anno.', '#prev-f');
    fail('');
    var o = { tipo: tipo, cli: $('#cli').checked, riv: $('#riv').checked, iva: $('#iva').checked, dip: $('#dip').checked, u35: $('#u35').checked,
      prev: tipo === 'occ' ? C.round2(pv) : 0, pens: $('#pens').checked };
    var r = from === 'l' ? build(C.round2(a), o) : solve(C.round2(a), o);

    var rows = [['c1', tipo === 'age' ? 'Provvigioni' : 'Compenso lordo', r.g]];
    if (r.riv) rows.push(['c1', 'Rivalsa INPS 4%', r.riv]);
    if (r.iva) rows.push(['c3', 'IVA 22%', r.iva]);
    if (r.riv || r.iva) rows.push(['tot', 'Totale fattura', r.tot]);
    if (r.rit) rows.push(['c2', 'Ritenuta d’acconto ' + r.rate + '%' + (r.base !== C.round2(r.g + r.riv) ? ' su ' + C.eur(r.base) : ''), -r.rit]);
    if (r.inpsW) rows.push(['c2', 'Contributi INPS a tuo carico', -r.inpsW]);
    rows.push(['tot', 'Netto che ricevi', r.net]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + C.eur(x[2]) + '</dd>'; }).join('');
    $('#r-k').textContent = from === 'l' ? 'Netto che ricevi' : 'Compenso lordo da chiedere';
    $('#r-big').textContent = C.eur(from === 'l' ? r.net : r.g);
    var T = r.tot || 1;
    $('#b1').style.width = (r.net / T * 100) + '%'; $('#b2').style.width = ((r.rit + r.inpsW) / T * 100) + '%'; $('#b3').style.width = 0;

    var say = from === 'l'
      ? 'Su ' + C.eur(r.g) + ' lordi ' + (r.rit ? 'il cliente trattiene ' + C.eur(r.rit) + ' di ritenuta e ' : '') + 'ti paga ' + C.eur(r.net) + '.'
      : 'Per ricevere ' + C.eur(r.net) + ' netti devi chiedere ' + C.eur(r.g) + ' lordi.';
    if (r.rit) say += ' La ritenuta non è persa: la scali dalle tasse nella dichiarazione dei redditi.';
    $('#r-say').textContent = say;
    var notes = [];
    if (!o.cli) notes.push('Il cliente non è sostituto d’imposta, per esempio un privato: non trattiene la ritenuta e ti paga il lordo.');
    if (tipo === 'occ') {
      if (r.inpsW) notes.push('Superi 5.000 € di compensi occasionali nell’anno su ' + C.eur(r.over) + ': il cliente versa anche ' + C.eur(r.inpsC) + ' di contributi a suo carico, quindi ti costa ' + C.eur(r.cost) + '. Devi iscriverti alla Gestione separata INPS.');
      else notes.push('Sotto i 5.000 € di compensi occasionali nell’anno non si pagano contributi INPS.');
      if (r.bollo) notes.push('Sopra 77,47 € sulla ricevuta va una marca da bollo da 2 €, che di solito chiedi al cliente in aggiunta al compenso.');
      notes.push('Sulla ricevuta scrivi “Prestazione occasionale non soggetta a IVA ai sensi dell’art. 5 del DPR 633/1972”.');
    }
    if (tipo === 'pro') notes.push('Nel regime forfettario non si applica né IVA né ritenuta: in fattura indichi che il compenso non è soggetto a ritenuta ai sensi dell’art. 1, comma 67, della Legge 190/2014.');
    if (r.rit) notes.push('Il cliente versa la ritenuta con F24 entro il 16 del mese dopo il pagamento, codice tributo ' + (tipo === 'age' ? '1038' : '1040') + '.');
    $('#r-note').textContent = notes.join(' ');

    last = rows.map(function (x) { return x[1] + ' ' + C.eur(x[2]); }).join(' · ');
    C.next(tipo === 'occ' ? 'Se le prestazioni diventano abituali serve la partita IVA. Ecco cosa ti può servire.' : 'Ecco cosa ti può servire adesso.', [
      tipo === 'occ' ? { t: 'Ti conviene aprire la partita IVA?', d: 'Tasse e contributi nel forfettario', u: '/calcolo-forfettario/' }
                     : { t: 'Ti serve la fattura completa?', d: 'Casse, spese generali, bollo e IVA', u: '/calcolo-fattura/' + C.q({ imp: C.num(r.g) }) },
      { t: 'Il cliente paga in ritardo?', d: 'Calcola gli interessi di mora', u: '/calcolo-interessi-moratori/' + C.q({ imp: C.num(r.net) }) },
      { t: 'Quanto pagherai di tasse?', d: 'Forfettario o ordinario a confronto', u: '/calcolo-tasse-partita-iva/' }]);
    C.state({ tipo: tipo === 'occ' ? '' : tipo, da: from === 'l' ? '' : 'n', imp: raw.trim(), cliente: o.cli ? '' : 'priv', rivalsa: tipo === 'pro' && !o.riv ? 'no' : '', iva: tipo === 'pro' && !o.iva ? 'no' : '',
      dip: tipo === 'age' && o.dip ? 'si' : '', u35: tipo === 'aut' && o.u35 ? 'si' : '', gia: tipo === 'occ' && pv ? $('#prev').value.trim() : '', pens: tipo === 'occ' && o.pens ? 'si' : '' });
  }

  C.group($('#tipo'), function (v) { tipo = v; calc(); });
  C.group($('#from'), function (v) { from = v; calc(); });
  ['#amt', '#prev'].forEach(function (s) { $(s).addEventListener('input', calc); });
  ['#cli', '#riv', '#iva', '#dip', '#u35', '#pens'].forEach(function (s) { $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var P = C.params();
  if (P.tipo && /^(pro|age|aut)$/.test(P.tipo)) { tipo = P.tipo; setPressed($('#tipo'), tipo); }
  if (P.da === 'n') { from = 'n'; setPressed($('#from'), 'n'); }
  if (P.imp) $('#amt').value = P.imp;
  if (P.cliente === 'priv') $('#cli').checked = false;
  if (P.rivalsa === 'no') $('#riv').checked = false;
  if (P.iva === 'no') $('#iva').checked = false;
  if (P.dip === 'si') $('#dip').checked = true;
  if (P.u35 === 'si') $('#u35').checked = true;
  if (P.gia) $('#prev').value = P.gia;
  if (P.pens === 'si') $('#pens').checked = true;
  calc();
  window.CX.ritenuta = { build: build, solve: solve };
})();
