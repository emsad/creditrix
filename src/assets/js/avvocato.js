/* Compenso dell'avvocato con i parametri forensi: DM 10 marzo 2014 n. 55 come aggiornato dal DM 13 agosto 2022 n. 147 (GU n. 236 dell'8/10/2022, in vigore dal 23/10/2022).
   Valori medi per scaglione e fase. Art. 4 c. 1: aumento fino al 50%, diminuzione fino al 50%. Art. 2 c. 2: spese generali 15%.
   Valore indeterminabile (art. 5 c. 6): scaglione 26.001-52.000, fino a 260.000 per particolare importanza.
   Tabelle controllate il 9 dicembre 2026 su avvocatoandreani.it e miolegale.it (totali dello scaglione 5.201-26.000 identici). */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-avv')) return;
  var S6 = [1100, 5200, 26000, 52000, 260000, 520000], S5 = [5200, 26000, 52000, 260000, 520000];
  var PH4 = ['Studio della controversia', 'Fase introduttiva', 'Fase istruttoria e di trattazione', 'Fase decisionale'];
  var T = {
    trib: { n: 'Tribunale, causa civile', s: S6, ph: PH4, v: [[131, 131, 200, 200], [425, 425, 851, 851], [919, 777, 1680, 1701], [1701, 1204, 1806, 2905], [2552, 1628, 5670, 4253], [3544, 2338, 10411, 6164]] },
    gdp: { n: 'Giudice di pace', s: [1100, 5200, 26000], ph: PH4, v: [[68, 68, 68, 142], [236, 252, 352, 425], [425, 352, 567, 746]] },
    lav: { n: 'Causa di lavoro', s: S6, ph: PH4, v: [[210, 126, 126, 179], [888, 425, 567, 746], [1822, 777, 1172, 1617], [3245, 1202, 1880, 2930], [4763, 1701, 2678, 4253], [6668, 2336, 3623, 6290]] },
    app: { n: 'Corte d’appello', s: S6, ph: PH4, v: [[142, 142, 179, 210], [536, 536, 992, 851], [1134, 921, 1843, 1911], [2058, 1418, 3045, 3470], [2977, 1911, 4326, 5103], [4389, 2552, 5880, 7298]] },
    cass: { n: 'Corte di cassazione', s: S6, ph: ['Studio della controversia', 'Fase introduttiva', 'Fase decisionale'], v: [[252, 284, 142], [709, 777, 389], [1276, 1134, 672], [2336, 1969, 1208], [3402, 2478, 1775], [4961, 3260, 2552]] },
    di: { n: 'Decreto ingiuntivo', s: S5, ph: ['Compenso'], v: [[473], [567], [1370], [2242], [4394]] },
    prec: { n: 'Atto di precetto', s: S5, ph: ['Compenso'], v: [[142], [236], [331], [425], [567]] },
    stra: { n: 'Assistenza stragiudiziale', s: S6, ph: ['Compenso'], v: [[284], [1276], [1985], [2410], [4536], [6164]] }
  };
  var tab = 'trib', last = '';

  function fail(msg) {
    $('#err').textContent = msg; $('#val-f').classList.toggle('bad', !!msg);
    if (msg) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; $('#r-note').textContent = ''; last = ''; }
  }
  function lbl(t, i) {
    var s = T[t].s, lo = i ? s[i - 1] + 1 : 0;
    return i ? 'da ' + C.num(lo, 0) + ' a ' + C.num(s[i], 0) + ' €' : 'fino a ' + C.num(s[0], 0) + ' €';
  }
  function phases() {
    var t = T[tab], box = $('#ph');
    box.innerHTML = t.ph.length > 1 ? t.ph.map(function (p, i) { return '<label class="chk"><input type="checkbox" data-i="' + i + '" checked> ' + p + '</label>'; }).join('') : '';
    box.hidden = t.ph.length < 2;
  }

  function calc() {
    var t = T[tab], ind = $('#ind').checked;
    $('#val-w').hidden = ind;
    var i;
    if (ind) i = 3;
    else {
      var raw = $('#val').value;
      if (raw.trim() === '') return fail('Scrivi il valore della causa o della pratica.');
      var v = C.parse(raw);
      if (!isFinite(v) || v <= 0) return fail('Scrivi un valore valido, per esempio 15.000.');
      if (v > t.s[t.s.length - 1]) return fail(tab === 'gdp' ? 'Il giudice di pace ha tabelle fino a 26.000 €. Per importi più alti scegli Tribunale.' : 'Il calcolatore copre valori fino a 520.000 €. Oltre, il decreto prevede aumenti sullo scaglione più alto da valutare caso per caso.');
      for (i = 0; i < t.s.length; i++) if (v <= t.s[i]) break;
    }
    if (ind && i >= t.s.length) i = t.s.length - 1;
    fail('');
    var adj = Number($('#adj').value) || 0;
    var sel = [].map.call($('#ph').querySelectorAll('input'), function (x) { return x.checked; });
    var base = 0, rows = [];
    t.v[i].forEach(function (x, k) {
      if (t.ph.length > 1 && !sel[k]) return;
      var a = C.round2(x * (1 + adj / 100)); base += a;
      rows.push(['c1', t.ph[k], a]);
    });
    base = C.round2(base);
    if (!base) return fail('Scegli almeno una fase svolta.');
    var sg = $('#sg').checked ? C.round2(base * 0.15) : 0;
    var cpa = $('#cpa').checked ? C.round2((base + sg) * 0.04) : 0;
    var iva = $('#iva').checked ? C.round2((base + sg + cpa) * 0.22) : 0;
    var tot = C.round2(base + sg + cpa + iva);
    if (rows.length > 1) rows.push(['', 'Compenso totale', base]);
    if (sg) rows.push(['c3', 'Spese generali 15%', sg]);
    if (cpa) rows.push(['c3', 'Cassa avvocati 4%', cpa]);
    if (iva) rows.push(['c2', 'IVA 22%', iva]);
    rows.push(['tot', 'Totale parcella', tot]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '">' + x[1] + '</dt><dd>' + C.eur(x[2]) + '</dd>'; }).join('');
    $('#r-big').textContent = C.eur(tot);
    var TT = tot || 1;
    $('#b1').style.width = (base / TT * 100) + '%'; $('#b3').style.width = ((sg + cpa) / TT * 100) + '%'; $('#b2').style.width = (iva / TT * 100) + '%';
    var med = t.v[i].reduce(function (s, x, k) { return s + (t.ph.length > 1 && !sel[k] ? 0 : x); }, 0);
    $('#r-say').textContent = t.n + ', valore ' + (ind ? 'indeterminabile' : lbl(tab, i)) + ': il compenso ai valori medi è ' + C.eur(med) + ', con un minimo di ' + C.eur(med * 0.5) + ' e un massimo di ' + C.eur(med * 1.5) + '.' + (adj ? ' Ho applicato ' + (adj > 0 ? 'un aumento' : 'una riduzione') + ' del ' + Math.abs(adj) + '%.' : '');
    $('#r-note').textContent = 'Sono i parametri che usa il giudice quando liquida le spese e che valgono se non hai concordato il compenso per iscritto. Con un accordo scritto avvocato e cliente possono fissare cifre diverse.' + (ind ? ' Per il valore indeterminabile uso lo scaglione da 26.001 a 52.000 €, che il giudice può portare fino a 260.000 € per le cause di particolare importanza.' : '');
    $('#adj-o').textContent = (adj > 0 ? '+' : '') + adj + '%';
    last = rows.map(function (x) { return x[1] + ' ' + C.eur(x[2]); }).join(' · ');
    C.next('Ecco cosa ti può servire dopo il preventivo.', [
      { t: 'Devi emettere la fattura?', d: 'Spese generali, CPA, IVA e ritenuta', u: '/calcolo-fattura/' + C.q({ imp: C.num(base), cassa: 'Cassa Forense' }) },
      { t: 'Il cliente paga in ritardo?', d: 'Interessi di mora o legali', u: '/calcolo-interessi-moratori/' + C.q({ imp: C.num(tot) }) },
      { t: 'Quanti giorni mancano all’udienza?', d: 'Conta i giorni tra due date', u: '/calcolo-giorni-tra-date/' }]);
    C.state({ tipo: tab === 'trib' ? '' : tab, valore: ind ? '' : $('#val').value.trim(), ind: ind ? 'si' : '', var: adj || '', fasi: sel.indexOf(false) > -1 ? sel.map(function (x) { return x ? 1 : 0; }).join('') : '',
      sg: $('#sg').checked ? '' : 'no', cpa: $('#cpa').checked ? '' : 'no', iva: $('#iva').checked ? '' : 'no' });
  }

  $('#tab').addEventListener('change', function () { tab = this.value; phases(); calc(); });
  $('#ph').addEventListener('change', calc);
  ['#val', '#adj'].forEach(function (s) { $(s).addEventListener('input', calc); });
  ['#ind', '#sg', '#cpa', '#iva'].forEach(function (s) { $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  var P = C.params();
  if (P.tipo && T[P.tipo]) { tab = P.tipo; $('#tab').value = tab; }
  phases();
  if (P.valore) $('#val').value = P.valore;
  if (P.ind === 'si') $('#ind').checked = true;
  if (P['var'] && /^-?\d+$/.test(P['var'])) $('#adj').value = Math.max(-50, Math.min(50, +P['var']));
  if (P.fasi && /^[01]+$/.test(P.fasi)) [].forEach.call($('#ph').querySelectorAll('input'), function (x, k) { if (P.fasi[k] === '0') x.checked = false; });
  ['sg', 'cpa', 'iva'].forEach(function (k) { if (P[k] === 'no') $('#' + k).checked = false; });
  calc();
  window.CX.avvocato = { T: T };
})();
