/* Fattura del libero professionista.
   Rivalsa INPS 4% (L. 662/1996 art. 1 c. 212): nell'imponibile IVA e soggetta a ritenuta.
   Contributo integrativo casse: nell'imponibile IVA, non soggetto a ritenuta.
   Ritenuta 20% (DPR 600/73 art. 25) solo se il cliente è sostituto d'imposta e il regime è ordinario.
   Avvocati: spese generali 15% del compenso (DM 55/2014 art. 2), base di CPA, IVA e ritenuta.
   Forfettario: niente IVA e niente ritenuta (L. 190/2014). Bollo 2 € se gli importi senza IVA superano 77,47 €.
   Il bollo addebitato non entra nella base della previdenza. Dati controllati il 4 dicembre 2026. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-fat')) return;
  var from = 'c', reg = 'ord', cli = 'sost', last = '';
  var BOLLO = 2, SOGLIA = 77.47, RIT = 20, GS = 4, SG = 15;
  var LBL = { c: 'Compenso, cioè il tuo onorario', n: 'Netto che vuoi incassare', t: 'Totale della fattura' };

  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }
  function fail(msg, f) {
    $('#err').textContent = msg;
    ['#amt-f', '#kx-f'].forEach(function (s) { $(s).classList.toggle('bad', s === f); });
    if (msg) { $('#r-big').textContent = '–'; last = ''; }
  }

  /* Tutto è lineare nel compenso tranne il bollo: calcolo con e senza bollo e tengo la soluzione coerente */
  function build(c, o) {
    var sg = o.sg ? C.round2(c * SG / 100) : 0;
    var riv = o.gs && o.riv ? C.round2(c * GS / 100) : 0;
    var cas = o.k ? C.round2((c + sg) * o.k / 100) : 0;
    var imp = C.round2(c + sg + riv + cas);
    var forf = o.reg === 'forf';
    var ivaR = forf ? 0 : o.iva;
    var iva = C.round2(imp * ivaR / 100);
    var senzaIva = (ivaR === 0 ? imp : 0) + o.spese;
    var bollo = senzaIva > SOGLIA ? BOLLO : 0;
    var bolloAdd = o.bol ? bollo : 0;
    var tot = C.round2(imp + iva + o.spese + bolloAdd);
    var rit = !forf && o.cli === 'sost' ? C.round2((c + sg + riv) * RIT / 100) : 0;
    return { c: c, sg: sg, riv: riv, cas: cas, imp: imp, ivaR: ivaR, iva: iva, bollo: bollo, bolloAdd: bolloAdd, tot: tot, rit: rit, net: C.round2(tot - rit), spese: o.spese };
  }
  function solve(target, key, o) {
    /* key 'net' o 'tot': trovo il compenso. Con coefficienti lineari a e costante b */
    var z = build(0, o), u = build(1000, o);
    var a = (u[key] - z[key] - (u.bolloAdd - z.bolloAdd)) / 1000;
    var cands = [0, o.bol ? BOLLO : 0];
    for (var i = 0; i < cands.length; i++) {
      var c = C.round2((target - o.spese - cands[i]) / a);
      if (c < 0) continue;
      var r = build(c, o);
      if (Math.abs(r[key] - target) <= 0.02) return r;
    }
    var r2 = build(Math.max(0, C.round2((target - o.spese) / a)), o);
    return r2;
  }

  function calc() {
    var forf = reg === 'forf';
    $('#cli-w').hidden = forf; $('#iva-w').hidden = forf;
    var cv = $('#cassa').value, gs = cv === 'gs', k = 0;
    $('#kx-f').hidden = cv !== 'x';
    $('#riv').parentNode.hidden = !gs;
    var avv = cv.indexOf('Cassa Forense') > -1;
    $('#sg-w').hidden = !avv;
    if (cv === 'x') {
      k = C.parse($('#kx').value);
      if (!isFinite(k) || k < 0 || k > 20) return fail('Scrivi la percentuale della tua cassa, tra 0 e 20.', '#kx-f');
    } else if (cv !== 'gs' && cv !== 'none') k = Number(cv.split('|')[0]);
    var sp = $('#spese').value.trim() === '' ? 0 : C.parse($('#spese').value);
    if (!isFinite(sp) || sp < 0) return fail('Controlla le spese anticipate, serve un numero.');
    var a = C.parse($('#amt').value);
    if ($('#amt').value.trim() === '') return fail('Scrivi un importo per vedere la fattura.');
    if (!isFinite(a) || a <= 0 || a >= 1e9) return fail('Scrivi un importo valido, per esempio 1.000 oppure 1000,50.', '#amt-f');
    var o = { gs: gs, riv: $('#riv').checked, k: k, reg: reg, iva: Number($('#ivar').value), cli: cli, sg: avv && $('#sg').checked, bol: $('#bol').checked, spese: C.round2(sp) };
    var r = from === 'c' ? build(C.round2(a), o) : solve(C.round2(a), from === 'n' ? 'net' : 'tot', o);
    if (from !== 'c' && r.c <= 0) return fail('Con questi importi il compenso risulta zero o negativo. Controlla le spese.', '#amt-f');
    fail('');

    var cname = cv === 'x' ? 'Contributo integrativo ' + C.pct(k, k % 1 ? 1 : 0) : (k ? 'Contributo ' + cv.split('|')[1] + ' ' + k + '%' : '');
    var rows = [['c1', 'Compenso', r.c]];
    if (r.sg) rows.push(['c1', 'Spese generali 15%', r.sg]);
    if (r.riv) rows.push(['c3', 'Rivalsa INPS 4%', r.riv]);
    if (r.cas) rows.push(['c3', cname, r.cas]);
    if (!forf && r.ivaR) rows.push(['', 'Imponibile IVA', r.imp], ['c2', 'IVA ' + r.ivaR + '%', r.iva]);
    if (r.spese) rows.push(['', 'Spese anticipate, art. 15', r.spese]);
    if (r.bolloAdd) rows.push(['', 'Marca da bollo', r.bolloAdd]);
    rows.push(['tot', 'Totale fattura', r.tot]);
    if (r.rit) rows.push(['', 'Ritenuta d’acconto 20%', -r.rit], ['tot', 'Netto a pagare', r.net]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + C.eur(x[2]) + '</dd>'; }).join('');

    var big = from === 'c' ? r.net : r.c;
    $('#r-k').textContent = from === 'c' ? (r.rit ? 'Netto da incassare' : 'Totale da incassare') : 'Compenso da fatturare';
    $('#r-big').textContent = C.eur(big);
    var T = r.tot || 1;
    $('#b1').style.width = ((r.c + r.sg) / T * 100) + '%';
    $('#b3').style.width = ((r.riv + r.cas) / T * 100) + '%';
    $('#b2').style.width = ((r.iva + r.spese + r.bolloAdd) / T * 100) + '%';

    var say;
    if (from === 'c') say = 'Su un compenso di ' + C.eur(r.c) + ' emetti una fattura da ' + C.eur(r.tot) + (r.rit ? '. Il cliente trattiene ' + C.eur(r.rit) + ' di ritenuta e ti paga ' + C.eur(r.net) + '.' : ' e incassi tutto il totale.');
    else if (from === 'n') say = 'Per incassare ' + C.eur(r.net) + ' devi fatturare un compenso di ' + C.eur(r.c) + ', con un totale fattura di ' + C.eur(r.tot) + '.';
    else say = 'Una fattura da ' + C.eur(r.tot) + ' corrisponde a un compenso di ' + C.eur(r.c) + (r.rit ? ' e a un netto di ' + C.eur(r.net) + '.' : '.');
    $('#r-say').textContent = say;

    var notes = [];
    if (forf) notes.push('Diciture da riportare in fattura: “Operazione in franchigia da IVA ai sensi dell’art. 1, commi 54-89, della Legge n. 190/2014” e “Compenso non soggetto a ritenuta d’acconto ai sensi dell’art. 1, comma 67, della Legge n. 190/2014”.');
    else if (r.ivaR === 0) notes.push('Indica in fattura la norma che rende l’operazione esente o non imponibile.');
    if (r.bollo) notes.push('Bollo da 2 € dovuto perché gli importi senza IVA superano 77,47 €' + (r.bolloAdd ? '.' : '. Lo paghi tu, non è addebitato al cliente.'));
    $('#r-note').textContent = notes.join(' ');

    last = rows.map(function (x) { return x[1] + ' ' + C.eur(x[2]); }).join(' · ');
    C.next(forf ? 'Nel forfettario su questo compenso pagherai imposta sostitutiva e contributi. Scopri quanto ti resta davvero.' : 'Se il cliente paga in ritardo ti spettano gli interessi. Ecco cosa ti può servire adesso.', [
      forf ? { t: 'Quanto mi resta dopo tasse e contributi?', d: 'Calcola imposta, INPS e netto nel forfettario', u: '/calcolo-forfettario/' }
           : { t: 'Ti converrebbe il forfettario?', d: 'Calcola imposta al 15% o 5% e contributi', u: '/calcolo-forfettario/' },
      cli === 'priv' ? { t: 'Il cliente non ha pagato?', d: 'Calcola gli interessi legali su ' + C.eur(r.tot), u: '/calcolo-interessi/' + C.q({ calcolo: 'legal', capitale: C.num(r.tot) }) }
                     : { t: 'Il cliente paga in ritardo?', d: 'Calcola gli interessi di mora su ' + C.eur(r.tot), u: '/calcolo-interessi-moratori/' + C.q({ imp: C.num(r.tot) }) },
      { t: 'Ti serve solo togliere l’IVA da un totale?', d: 'Scorporo IVA veloce', u: '/scorporo-iva/' }]);
    C.state({ da: from, imp: $('#amt').value.trim(), regime: reg, cassa: cv === 'x' ? 'x' + $('#kx').value : (cv.split('|')[1] || cv), cliente: cli, iva: o.iva === 22 ? '' : o.iva, rivalsa: gs && !o.riv ? 'no' : '', bollo: o.bol ? '' : 'no', spese: sp ? $('#spese').value.trim() : '', spesegen: o.sg ? '' : (avv ? 'no' : '') });
  }

  function setFrom(v) { from = v; $('#amt-l').textContent = LBL[v]; calc(); }

  C.group($('#from'), setFrom);
  C.group($('#reg'), function (v) { reg = v; calc(); });
  C.group($('#cli'), function (v) { cli = v; calc(); });
  ['#amt', '#kx', '#spese'].forEach(function (s) { $(s).addEventListener('input', calc); });
  ['#cassa', '#ivar', '#riv', '#bol', '#sg'].forEach(function (s) { $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  /* stato da link condiviso */
  var P = C.params();
  if (P.imp) $('#amt').value = P.imp;
  if (P.regime === 'forf') { reg = 'forf'; setPressed($('#reg'), 'forf'); }
  if (P.cliente === 'priv') { cli = 'priv'; setPressed($('#cli'), 'priv'); }
  if (P.cassa) {
    if (P.cassa.charAt(0) === 'x') { $('#cassa').value = 'x'; $('#kx').value = P.cassa.slice(1); }
    else [].forEach.call($('#cassa').options, function (op) { if (op.value === P.cassa || op.value.split('|')[1] === P.cassa) $('#cassa').value = op.value; });
  }
  if (P.iva) $('#ivar').value = P.iva;
  if (P.rivalsa === 'no') $('#riv').checked = false;
  if (P.bollo === 'no') $('#bol').checked = false;
  if (P.spese) $('#spese').value = P.spese;
  if (P.spesegen === 'no') $('#sg').checked = false;
  if (P.da && LBL[P.da]) { setPressed($('#from'), P.da); setFrom(P.da); } else setFrom('c');
})();
