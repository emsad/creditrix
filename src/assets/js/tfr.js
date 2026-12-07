/* Calcolo TFR: art. 2120 c.c., contributo 0,50% (L. 297/1982), rivalutazione ISTAT,
   imposta sostitutiva 17% sulla rivalutazione, IRPEF con aliquota media (artt. 17 e 19 TUIR).
   Anticipi (art. 2120 c.c.): tolti dal fondo a fine anno, già tassati quando incassati.
   Dati controllati il 4 dicembre 2026. Aggiornare ogni mese i coefficienti dell'anno in corso
   e ogni gennaio il coefficiente di dicembre e gli scaglioni IRPEF. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-tfr')) return;

  /* Coefficiente di rivalutazione di dicembre (%), applicato al fondo al 31/12 dell'anno precedente */
  var DEC = {2005:2.952785,2006:2.747031,2007:3.485981,2008:3.036419,2009:2.224907,2010:2.935935,2011:3.880058,2012:3.302885,2013:1.922535,2014:1.5,2015:1.5,2016:1.7953,2017:2.098205,2018:2.24184,2019:1.79383,2020:1.5,2021:4.359238,2022:9.974576,2023:1.944162,2024:2.320017,2025:2.311148};
  /* Coefficienti mensili dell'anno in corso (gennaio = indice 1) */
  var CUR_Y = 2026;
  var CUR = [null,0.363025,0.862716,1.437346,2.311728,2.661543,2.786543,3.136358,3.710988,4.285617,5.234938];
  var LAST_DEC = 2.311148; /* ipotesi per gli anni futuri: ultimo coefficiente annuo noto */
  /* Scaglioni IRPEF 2026 (L. 199/2025) */
  var IRPEF = [[28000,23],[50000,33],[Infinity,43]];
  var FIRST_Y = 2005, MAX_Y = 2045;
  var MESI = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];

  function irpef(x) {
    var tax = 0, prev = 0;
    for (var i = 0; i < IRPEF.length; i++) {
      var top = IRPEF[i][0];
      if (x > prev) tax += (Math.min(x, top) - prev) * IRPEF[i][1] / 100;
      prev = top;
    }
    return tax;
  }

  function yearOpts(sel) {
    var h = '';
    for (var y = FIRST_Y; y <= MAX_Y; y++) h += '<option value="' + y + '"' + (y === sel ? ' selected' : '') + '>' + y + '</option>';
    return h;
  }
  function fillSelects() {
    var mo = MESI.map(function (m, i) { return '<option value="' + (i + 1) + '">' + m + '</option>'; }).join('');
    ['#sm', '#em'].forEach(function (s) { $(s).innerHTML = mo; });
    ['#sy', '#ey'].forEach(function (s) { $(s).innerHTML = yearOpts(); });
    $('#fpy').innerHTML = yearOpts(2007);
    $('#sm').value = '1'; $('#sy').value = '2016';
    $('#em').value = '10'; $('#ey').value = String(CUR_Y);
  }
  function addAnt(y, v) {
    $('#ant').insertAdjacentHTML('beforeend', '<div class="line ant"><div class="fld sm"><select class="ay" aria-label="Anno dell’anticipo">' + yearOpts(y) + '</select></div>' +
      '<div class="fld sm"><input class="av" inputmode="decimal" aria-label="Importo lordo dell’anticipo" placeholder="Importo lordo" value="' + (v || '') + '"><span>€</span></div>' +
      '<button type="button" class="del" aria-label="Elimina anticipo">×</button></div>');
  }

  var last = '', ralY = {};
  function calc() {
    var ral = C.parse($('#ral').value);
    var sm = +$('#sm').value, sy = +$('#sy').value, em = +$('#em').value, ey = +$('#ey').value;
    var gr = $('#gr').value.trim() === '' ? 0 : C.parse($('#gr').value);
    var fp = $('#fp').checked ? +$('#fpy').value : Infinity;
    $('#fp-f').hidden = !$('#fp').checked;
    var err = '';
    if (!isFinite(ral) || ral <= 0 || ral > 1e7) err = 'Scrivi una retribuzione annua lorda valida, per esempio 30.000.';
    else if (ey * 12 + em < sy * 12 + sm) err = 'La data di fine deve essere uguale o successiva alla data di inizio.';
    else if (!isFinite(gr) || gr < -20 || gr > 30) err = 'Scrivi un aumento annuo tra −20 e 30%.';
    var ant = {}, antTot = 0, antBad = false;
    [].forEach.call(document.querySelectorAll('#ant .ant'), function (l) {
      var v = l.querySelector('.av').value.trim(); if (!v) return;
      var n = C.parse(v), y = +l.querySelector('.ay').value;
      if (!isFinite(n) || n <= 0) { antBad = true; return; }
      ant[y] = (ant[y] || 0) + n; antTot += n;
    });
    if (!err && antBad) err = 'Controlla gli importi degli anticipi, servono numeri positivi.';
    $('#ral-f').classList.toggle('bad', !!err && err.indexOf('retribuzione') > -1);
    $('#err').textContent = err;
    if (err) { $('#r-big').textContent = '–'; last = ''; return; }

    var notes = [];
    var fund = 0, Q = 0, R = 0, months = 0, rows = [], P = 0, A = 0, aOver = false, aOut = false;
    for (var y = sy; y <= ey; y++) {
      var m0 = y === sy ? sm : 1, m1 = y === ey ? em : 12;
      var m = m1 - m0 + 1;
      var coeff;
      if (y < ey) {
        coeff = DEC[y];
        if (coeff === undefined) { coeff = LAST_DEC; if (notes.indexOf('fut') < 0) notes.push('fut'); }
      } else if (y < CUR_Y) {
        coeff = DEC[y] * em / 12; if (em < 12) notes.push('past');
      } else if (y === CUR_Y) {
        var k = Math.min(em, CUR.length - 1);
        coeff = CUR[k];
        if (em > CUR.length - 1) notes.push('cur');
      } else {
        coeff = LAST_DEC * em / 12; if (notes.indexOf('fut') < 0) notes.push('fut');
      }
      var r = ralY[y] !== undefined ? ralY[y] : ral * Math.pow(1 + gr / 100, y - sy);
      var riv = fund * coeff / 100;
      var quota = r * m / 12 / 13.5 - r * m / 12 * 0.005;
      var toFp = y >= fp;
      /* l'imposta sostitutiva del 17% viene trattenuta dal fondo ogni anno */
      fund += riv * 0.83; R += riv;
      if (toFp) P += quota; else { fund += quota; Q += quota; }
      var a = ant[y] || 0;
      if (a) { if (a > fund * 0.7 + 0.01) aOver = true; a = Math.min(a, fund); fund -= a; A += a; }
      months += m;
      rows.push([y, m, r, toFp ? 0 : quota, coeff, riv, fund, a]);
    }
    Object.keys(ant).forEach(function (y) { if (+y < sy || +y > ey) aOut = true; });
    var years = months / 12;
    var ref = Q * 12 / years;
    var avg = ref > 0 ? irpef(ref) / ref : 0;
    /* l'anticipo è già stato tassato quando l'hai ricevuto: qui tasso solo le quote che restano */
    var tIrpef = Math.max(0, Q - A) * avg;
    var tSost = R * 0.17;
    var gross = Q + R, due = gross - A, net = due - tIrpef - tSost;
    if (net < 0) net = 0;

    $('#r-big').textContent = C.eur(net);
    $('#r-q').textContent = C.eur(Q);
    $('#r-r').textContent = C.eur(R);
    $('#r-g').textContent = C.eur(gross);
    $('#r-a-l').hidden = $('#r-a').hidden = !A;
    $('#r-a').textContent = '−' + C.eur(A);
    $('#r-p-l').hidden = $('#r-p').hidden = !P;
    $('#r-p').textContent = C.eur(P);
    $('#r-s').textContent = '−' + C.eur(tSost);
    $('#r-i-l').textContent = 'IRPEF stimata, aliquota media ' + C.pct(avg * 100);
    $('#r-i').textContent = '−' + C.eur(tIrpef);
    $('#r-n').textContent = C.eur(net);
    var base = due > 0 ? due : 1;
    $('#b1').style.width = Math.max(0, (Q - A - tIrpef) / base * 100) + '%';
    $('#b2').style.width = (R * 0.83 / base * 100) + '%';
    $('#b3').style.width = ((tIrpef + tSost) / base * 100) + '%';
    var anni = Math.floor(months / 12), mesi = months % 12;
    var durata = (anni ? anni + (anni === 1 ? ' anno' : ' anni') : '') + (anni && mesi ? ' e ' : '') + (mesi ? mesi + (mesi === 1 ? ' mese' : ' mesi') : '');
    $('#r-say').textContent = 'In ' + durata + ' hai maturato ' + C.eur(gross) + ' di TFR lordo' + (A ? ', di cui ' + C.eur(A) + ' già ricevuti come anticipo' : '') + '. Alla fine del rapporto ricevi circa ' + C.eur(net) + ' netti.';
    var nt = [];
    if (notes.indexOf('cur') > -1) nt.push('Per ' + MESI[em - 1] + ' ' + CUR_Y + ' l’ISTAT non ha ancora pubblicato il dato, uso l’ultimo coefficiente disponibile (' + MESI[CUR.length - 2] + ').');
    if (notes.indexOf('fut') > -1) nt.push('Per gli anni futuri ipotizzo una rivalutazione del ' + C.pct(LAST_DEC, 2) + ' annuo, pari all’ultimo dato noto, e gli scaglioni IRPEF 2026.');
    if (notes.indexOf('past') > -1) nt.push('Per una cessazione in un anno passato la rivalutazione dell’ultimo anno è stimata in proporzione ai mesi.');
    if (aOver) nt.push('Un anticipo supera il 70% del TFR maturato in quel momento, il massimo previsto dall’art. 2120 del Codice civile.');
    if (aOut) nt.push('Un anticipo cade fuori dal periodo di lavoro e non l’ho considerato.');
    if (P) nt.push('Le quote versate al fondo pensione non sono nel netto: le paga il fondo, con la sua tassazione.');
    $('#notes').textContent = nt.join(' ');
    if ($('#tbl')) $('#tbl').innerHTML = rows.map(function (r) {
      return '<tr><td>' + r[0] + '</td><td class="r">' + r[1] + '</td><td class="r"><input class="ry' + (ralY[r[0]] !== undefined ? ' set' : '') + '" data-y="' + r[0] + '" inputmode="decimal" aria-label="RAL ' + r[0] + '" value="' + C.num(r[2], 0) + '"></td><td class="r">' + (r[0] >= fp ? 'fondo pens.' : C.eur(r[3])) + '</td><td class="r">' + C.num(r[4], 3) + '%</td><td class="r">' + C.eur(r[5]) + '</td><td class="r">' + C.eur(r[6]) + (r[7] ? '<br><span class="small muted">anticipo −' + C.eur(r[7]) + '</span>' : '') + '</td></tr>';
    }).join('');
    C.next('Il TFR spetta alla fine del rapporto. Se arriva in ritardo puoi chiedere gli interessi legali da quando era dovuto.', [
      { t: 'Il TFR non è ancora arrivato?', d: 'Calcola gli interessi legali su ' + C.eur(net), u: '/calcolo-interessi-legali/' + C.q({ capitale: C.num(net) }) },
      { t: 'Quanti giorni di ritardo?', d: 'Conta i giorni dalla fine del rapporto a oggi', u: '/calcolo-giorni-tra-date/' },
      { t: 'Quanto prenderai nel nuovo lavoro?', d: 'Netto mensile dalla RAL', u: '/calcolo-stipendio-netto/' }]);
    last = 'TFR lordo ' + C.eur(gross) + (A ? ' · Anticipi ' + C.eur(A) : '') + ' · Imposta sostitutiva ' + C.eur(tSost) + ' · IRPEF stimata ' + C.eur(tIrpef) + ' · TFR netto ' + C.eur(net);
    C.state({ ral: $('#ral').value.trim(), dal: sm + '-' + sy, al: em + '-' + ey, aumento: gr ? $('#gr').value.trim() : '',
      anticipi: Object.keys(ant).map(function (y) { return y + '_' + Math.round(ant[y]); }).join('-'),
      fondo: isFinite(fp) ? fp : '', ral_anni: Object.keys(ralY).map(function (y) { return y + '_' + Math.round(ralY[y]); }).join('-') });
  }

  fillSelects();
  ['#ral', '#sm', '#sy', '#em', '#ey', '#gr', '#fp', '#fpy'].forEach(function (s) { $(s).addEventListener('input', calc); $(s).addEventListener('change', calc); });
  $('#ant').addEventListener('input', calc); $('#ant').addEventListener('change', calc);
  $('#ant').addEventListener('click', function (e) { if (e.target.classList.contains('del')) { e.target.parentNode.remove(); calc(); } });
  $('#ant-add').addEventListener('click', function () { addAnt(Math.min(+$('#ey').value, CUR_Y)); calc(); var v = document.querySelectorAll('#ant .av'); v[v.length - 1].focus(); });
  /* RAL anno per anno: ricalcolo quando esci dal campo, per non perdere il cursore mentre scrivi */
  if ($('#tbl')) $('#tbl').addEventListener('change', function (e) {
    if (!e.target.classList.contains('ry')) return;
    var v = C.parse(e.target.value), y = +e.target.dataset.y;
    if (e.target.value.trim() === '') delete ralY[y]; else if (isFinite(v) && v > 0) ralY[y] = v;
    calc();
  });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  /* stato da link condiviso */
  var Pq = C.params();
  if (Pq.ral) $('#ral').value = Pq.ral;
  if (Pq.dal) { var d = Pq.dal.split('-'); $('#sm').value = d[0]; $('#sy').value = d[1]; }
  if (Pq.al) { var e2 = Pq.al.split('-'); $('#em').value = e2[0]; $('#ey').value = e2[1]; }
  if (Pq.aumento) $('#gr').value = Pq.aumento;
  if (Pq.anticipi) Pq.anticipi.split('-').forEach(function (x) { var a = x.split('_'); addAnt(+a[0], a[1]); });
  if (Pq.fondo) { $('#fp').checked = true; $('#fpy').value = Pq.fondo; }
  if (Pq.ral_anni) Pq.ral_anni.split('-').forEach(function (x) { var a = x.split('_'); ralY[+a[0]] = +a[1]; });
  if (Pq.aumento || Pq.anticipi || Pq.fondo) $('#more').open = true;
  calc();

  /* esposto per i test automatici */
  window.CX.tfr = { irpef: irpef };
})();
