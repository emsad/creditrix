/* Contributo unificato nel processo civile e tributario (DPR 115/2002, art. 13, testo vigente al 9/12/2026 su Normattiva).
   c.1: 43 / 98 / 237 / 518 / 759 / 1.214 / 1.686 per scaglioni di valore 1.100 / 5.200 / 26.000 / 52.000 / 260.000 / 520.000.
   Indeterminabile: 518 (237 se di competenza esclusiva del giudice di pace). c.1-bis: +50% impugnazioni, ×2 Cassazione.
   c.1-ter: ×2 sezioni specializzate (impresa). c.3: metà per procedimenti speciali (decreto ingiuntivo, opposizione, sfratto) e lavoro.
   art. 9 c.1-bis: lavoro e previdenza solo se il reddito supera tre volte il limite del gratuito patrocinio; previdenza 43 €.
   c.2: esecuzione immobiliare 278, mobiliare 139, mobiliare sotto 2.500 € 43, opposizione agli atti esecutivi 168.
   c.3-bis: +50% se manca PEC del difensore o codice fiscale della parte. c.6-quater: tributario 30/60/120/250/500/1.500.
   Art. 30: anticipazioni forfettarie 27 € (marca), non nelle cause di lavoro e previdenza. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-cu')) return;
  var grado = '1', last = '';
  var T = [[1100, 43], [5200, 98], [26000, 237], [52000, 518], [260000, 759], [520000, 1214], [Infinity, 1686]];
  var TT = [[2582.28, 30], [5000, 60], [25000, 120], [75000, 250], [200000, 500], [Infinity, 1500]];
  var NAMES = { ord: 'Causa ordinaria', spec: 'Decreto ingiuntivo, opposizione o sfratto', lav: 'Causa di lavoro', prev: 'Previdenza e assistenza', vol: 'Volontaria giurisdizione',
    eimm: 'Esecuzione immobiliare', emob: 'Esecuzione mobiliare', opp: 'Opposizione agli atti esecutivi', trib: 'Processo tributario' };

  function band(tab, v) { for (var i = 0; i < tab.length; i++) if (v <= tab[i][0]) return tab[i][1]; return tab[tab.length - 1][1]; }

  function compute(o) {
    var base, why = '', g = 1, marca = 27, val = o.ind ? null : o.val;
    switch (o.tipo) {
      case 'ord': base = o.ind ? (o.gdp ? 237 : 518) : band(T, val); break;
      case 'spec': base = (o.ind ? 518 : band(T, val)) / 2; why = 'Importo ridotto alla metà (art. 13, comma 3).'; break;
      case 'lav': base = o.esente ? 0 : (o.ind ? 518 : band(T, val)) / 2; marca = 0; why = o.esente ? 'Esente: reddito non superiore a tre volte il limite del gratuito patrocinio (art. 9, comma 1-bis).' : 'Importo ridotto alla metà per le cause di lavoro.'; break;
      case 'prev': base = o.esente ? 0 : 43; marca = 0; why = o.esente ? 'Esente: reddito non superiore a tre volte il limite del gratuito patrocinio.' : 'Importo fisso per previdenza e assistenza.'; break;
      case 'vol': base = 98; why = 'Importo fisso per la volontaria giurisdizione.'; break;
      case 'eimm': base = 278; why = 'Importo fisso per l’esecuzione immobiliare.'; break;
      case 'emob': base = !o.ind && val < 2500 ? 43 : 139; why = 'Esecuzione mobiliare: 43 € sotto 2.500 €, altrimenti 139 €.'; break;
      case 'opp': base = 168; why = 'Importo fisso per l’opposizione agli atti esecutivi.'; break;
      case 'trib': base = o.ind ? 120 : band(TT, val); marca = 0; why = 'Tabella del processo tributario (art. 13, comma 6-quater).'; break;
    }
    var canGrado = ['ord', 'lav', 'prev', 'vol'].indexOf(o.tipo) >= 0;
    if (canGrado && o.grado === '2') g = 1.5;
    if (canGrado && o.grado === '3') g = o.tipo === 'lav' && base ? (o.ind ? 518 : band(T, val)) * 2 / base : 2;
    var cu = base * g;
    if (o.spec && o.tipo === 'ord') cu *= 2;
    if (o.pec && cu) cu *= 1.5;
    return { base: base, cu: C.round2(cu), marca: marca, tot: C.round2(cu + marca), why: why, canGrado: canGrado };
  }

  function fail(m) { $('#err').textContent = m; $('#val-f').classList.toggle('bad', !!m); if (m) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; } }

  function calc() {
    var tipo = $('#tipo').value;
    var needVal = ['ord', 'spec', 'lav', 'emob', 'trib'].indexOf(tipo) >= 0;
    $('#val-w').hidden = !needVal;
    $('#ind-w').hidden = !needVal || tipo === 'emob';
    $('#gdp-w').hidden = tipo !== 'ord' || !$('#ind').checked;
    $('#esente-w').hidden = tipo !== 'lav' && tipo !== 'prev';
    $('#spec-w').hidden = tipo !== 'ord';
    var gw = ['ord', 'lav', 'prev', 'vol'].indexOf(tipo) >= 0; $('#grado-w').hidden = !gw;
    var ind = needVal && tipo !== 'emob' && $('#ind').checked;
    var val = C.parse($('#val').value);
    if (needVal && !ind && (!isFinite(val) || val < 0)) return fail('Scrivi il valore della causa, per esempio 15.000.');
    fail('');
    $('#val').disabled = ind;
    var o = { tipo: tipo, val: val, ind: ind, gdp: $('#gdp').checked, esente: $('#esente').checked, spec: $('#spec').checked, pec: $('#pec').checked, grado: gw ? grado : '1' };
    var R = compute(o);
    $('#r-k').textContent = 'Contributo unificato';
    $('#r-big').textContent = C.eur(R.cu);
    var rows = [['c1', 'Contributo unificato', C.eur(R.cu)]];
    if (R.marca) rows.push(['c2', 'Marca per anticipazioni forfettarie', C.eur(R.marca)]);
    rows.push(['tot', 'Totale da versare', C.eur(R.tot)]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + x[2] + '</dd>'; }).join('');
    var gtxt = !gw ? '' : grado === '2' ? ' in appello' : grado === '3' ? ' in Cassazione' : ' in primo grado';
    $('#r-say').textContent = NAMES[tipo] + gtxt + (needVal ? (ind ? ', valore indeterminabile' : ', valore ' + C.eur(val)) : '') + ': il contributo unificato è ' + C.eur(R.cu) + (R.marca ? ', più la marca da 27 € per le notifiche d’ufficio.' : '.');
    var notes = [R.why];
    if (o.spec && tipo === 'ord') notes.push('Raddoppiato per la sezione specializzata.');
    if (o.pec) notes.push('Aumentato della metà per PEC del difensore o codice fiscale della parte mancanti.');
    if (gw && grado === '3') notes.push('In Cassazione si paga anche l’imposta fissa di registro sui provvedimenti.');
    notes.push('Il contributo si paga con F23, pagoPA o contrassegno all’iscrizione a ruolo.');
    $('#r-note').textContent = notes.filter(Boolean).join(' ');
    last = 'Contributo unificato ' + C.eur(R.cu) + ' · ' + rows.map(function (x) { return x[1] + ' ' + x[2]; }).join(' · ');
    C.next('Per lo studio, altri conti utili.', [
      { t: 'Quando scade il termine?', d: 'Termini processuali con sospensione feriale', u: '/calcolo-termini-processuali/' },
      { t: 'Quanto è il compenso?', d: 'Parametri forensi per fase', u: '/calcolo-compenso-avvocato/' },
      { t: 'Interessi sul credito?', d: 'Interessi di mora tra due date', u: '/calcolo-interessi-moratori/' }]);
    C.state({ tipo: tipo === 'ord' ? '' : tipo, valore: ind ? '' : $('#val').value.trim(), ind: ind ? '1' : '', grado: grado === '1' ? '' : grado });
  }

  C.group($('#grado'), function (v) { grado = v; calc(); });
  $('#tipo').addEventListener('change', calc);
  $('#val').addEventListener('input', calc);
  ['#ind', '#gdp', '#esente', '#spec', '#pec'].forEach(function (s) { $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var Q = C.params();
  if (Q.tipo && NAMES[Q.tipo]) $('#tipo').value = Q.tipo;
  if (Q.valore) $('#val').value = Q.valore;
  if (Q.ind === '1') $('#ind').checked = true;
  if (Q.grado === '2' || Q.grado === '3') { grado = Q.grado; $('#grado').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === grado)); }); }
  calc();
  window.CX.cu = compute;
})();
