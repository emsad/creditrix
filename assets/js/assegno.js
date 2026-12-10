/* Calcolo assegno unico e universale 2026 (D.Lgs. 230/2021, art. 4; circolare INPS n. 7 del 30/1/2026, allegato 1).
   Tabella 2026 ricostruita da 250 fasce ISEE: ISEE fino a 17.468,51 importi massimi, oltre 46.582,71 importi minimi.
   S = scarto in centesimi sul passo 116,44 tra i limiti superiori delle fasce; D = riduzione in decimi rispetto alla fascia prima
   per: figlio minorenne, figlio 18-20 anni, maggiorazione dal terzo figlio, bonus secondo percettore.
   Maggiorazioni fisse 2026: disabilità <21 anni 122,30 / 110,60 / 99,10; madre under 21 23,30; 4 o più figli 150 € a nucleo.
   +50% sul figlio sotto 1 anno; +50% sui figli di 1 e 2 anni nei nuclei con 3 o più figli e ISEE fino a 46.582,71.
   Nessun dato va nell'URL: la pagina non salva lo stato. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-auu')) return;

  var S = '3121213211222122202231122131122203220222212212221211232022212221213121212302221132112222121222122202311221312122122220223022122212211322022212221132121123112220322112312121221222023211222212121312211231122122212122221122302211321212132112212222023211';
  var D = ['6566575577657557565675755666566676566655756657665575676558566566655756756576575656757557565755856666575575666657556665685665666557567656656657666575665657557666565855756675575665657567575665755676566575566658656665665666666557566667655756656575675665',
    '2523324332243323333223432233333333224332232522324233242243522324233242233422324323342242332324323233333332325323234232323333233233332423423233242242422523224333242323423225232242332423226232233522333233332234322433323332233422325223242243432325223242',
    '4424344234432443323533243532433433334333342434324543234432433424333343442343423353233442443343433253332443333344234352334324343335332434424334333343333424343235432344423434243332533433434233442334423433344432533324433333352333623343243432353323543253',
    '1121111311112121132112211112311121111221113111121211211113121121111213122111121121211122112121111211312111121112312112112221111221113111121111411112111131111311113111121111511112111131121211112211121121231112111123111211112131122111212112111131211211'];
  var MIN = 17468.51, MAX = 46582.71, TOP = [203.8, 99.1, 99.1, 34.9];
  var TAB = (function () {
    var t = [], to = 1746851, v = TOP.map(function (x) { return Math.round(x * 10); });
    for (var i = 0; i < 250; i++) {
      to += 11644 + +S[i];
      for (var c = 0; c < 4; c++) v[c] -= +D[c][i];
      t.push([to / 100, v[0] / 10, v[1] / 10, v[2] / 10, v[3] / 10]);
    }
    return t;
  })();
  var DIS = { m: 99.1, g: 110.6, n: 122.3 }, MADRE = 23.3, QUATTRO = 150;

  function fascia(isee) {
    if (!(isee >= 0) || isee > MAX) return TAB[249].slice(1);
    if (isee <= MIN) return TOP.slice();
    for (var i = 0; i < 250; i++) if (isee <= TAB[i][0]) return TAB[i].slice(1);
    return TAB[249].slice(1);
  }

  /* figli: [{eta:'0'|'1'|'3'|'18'|'21', dis:''|'m'|'g'|'n'}] */
  function compute(o) {
    var f = fascia(o.noIsee ? Infinity : o.isee), M = f[0], G = f[1], T = f[2], B = f[3];
    var ok = o.figli.filter(function (x) { return x.eta !== '21' || x.dis; });
    var n = ok.length, righe = [], tot = 0;
    var piccoli = n >= 3 && !o.noIsee && o.isee <= MAX;
    ok.forEach(function (x, i) {
      var base = x.eta === '18' && !x.dis ? G : M, extra = [], v = base;
      if (x.eta === '0') { v += M * 0.5; extra.push('+50% sotto 1 anno'); }
      if (x.eta === '1' && piccoli) { v += M * 0.5; extra.push('+50% tra 1 e 3 anni'); }
      if (x.dis && x.eta !== '21') { v += DIS[x.dis]; extra.push('disabilità'); }
      if (i >= 2) { v += T; extra.push('dal terzo figlio'); }
      if (o.madre) { v += MADRE; extra.push('madre under 21'); }
      if (o.lav && x.eta !== '18' && x.eta !== '21') { v += B; if (B > 0) extra.push('due redditi'); }
      v = C.round2(v); tot += v;
      righe.push({ eta: x.eta, dis: x.dis, base: base, v: v, extra: extra });
    });
    var forf = n >= 4 ? QUATTRO : 0;
    tot = C.round2(tot + forf);
    return { M: M, G: G, T: T, B: B, n: n, esclusi: o.figli.length - n, righe: righe, forf: forf, tot: tot, anno: C.round2(tot * 12) };
  }

  var ETA = [['0', 'Sotto 1 anno'], ['1', '1-2 anni'], ['3', '3-17 anni'], ['18', '18-20 anni'], ['21', '21 o più']];
  var DISO = [['', 'Nessuna'], ['m', 'Media'], ['g', 'Grave'], ['n', 'Non autosuff.']];
  var NOMI = { '0': 'sotto 1 anno', '1': '1-2 anni', '3': '3-17 anni', '18': '18-20 anni', '21': '21+ anni' };
  var tb = $('#figli'), last = '';
  function opts(a, v) { return a.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + x[1] + '</option>'; }).join(''); }
  function addRow(eta, dis) {
    var r = document.createElement('div'); r.className = 'line frow'; r.style.gridTemplateColumns = 'minmax(0,1fr) minmax(0,1fr) 32px';
    r.innerHTML = '<div class="fld sm"><select class="fe" aria-label="Età del figlio">' + opts(ETA, eta || '3') + '</select></div>' +
      '<div class="fld sm"><select class="fd" aria-label="Disabilità">' + opts(DISO, dis || '') + '</select></div>' +
      '<button type="button" class="del" aria-label="Togli figlio">×</button>';
    tb.appendChild(r);
  }

  function calc() {
    var raw = $('#isee').value.trim(), no = $('#noisee').checked, isee = raw ? C.parse(raw) : NaN;
    $('#isee-w').hidden = no;
    var figli = [].map.call(tb.querySelectorAll('.frow'), function (r) { return { eta: r.querySelector('.fe').value, dis: r.querySelector('.fd').value }; });
    $('#add').hidden = figli.length >= 12;
    var err = '';
    if (!no && !(isee >= 0)) err = 'Scrivi il tuo ISEE, oppure spunta la casella se non ce l’hai.';
    else if (!figli.length) err = 'Aggiungi almeno un figlio.';
    $('#err').textContent = err; $('#isee-f').classList.toggle('bad', !!err && !no && !(isee >= 0));
    if (err) { $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; return; }

    var R = compute({ isee: isee, noIsee: no, figli: figli, madre: $('#madre').checked, lav: $('#lav').checked });
    $('#r-big').textContent = C.eur(R.tot);
    var rows = R.righe.map(function (x, i) {
      return ['', 'Figlio ' + (i + 1) + ', ' + NOMI[x.eta] + (x.extra.length ? '<small>base ' + C.eur(x.base) + ' + ' + x.extra.join(', ') + '</small>' : ''), C.eur(x.v)];
    });
    if (R.forf) rows.push(['', 'Maggiorazione 4 o più figli<small>una volta per famiglia</small>', C.eur(R.forf)]);
    rows.push(['tot', 'All’anno<small>12 mensilità</small>', C.eur(R.anno)]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '"><span>' + x[1] + '</span></dt><dd>' + x[2] + '</dd>'; }).join('');
    var lv = no ? 'Senza ISEE ricevi gli importi minimi' : (isee <= MIN ? 'Con un ISEE fino a 17.468,51 € ricevi gli importi massimi' : isee > MAX ? 'Con un ISEE sopra 46.582,71 € ricevi gli importi minimi' : 'Con un ISEE di ' + C.eur(isee) + ' l’importo base è ' + C.eur(R.M) + ' per ogni figlio minorenne');
    $('#r-say').textContent = lv + '. In totale l’assegno unico vale circa ' + C.eur(R.tot) + ' al mese per ' + R.n + (R.n === 1 ? ' figlio.' : ' figli.') +
      (R.esclusi ? ' I figli dai 21 anni in su senza disabilità non danno diritto all’assegno.' : '');
    last = 'Assegno unico 2026: ' + C.eur(R.tot) + ' al mese, ' + C.eur(R.anno) + ' all’anno · ISEE ' + (no ? 'non presentato' : C.eur(isee)) + ' · ' + R.n + ' figli';
    C.next('Prima di fare domanda, controlla anche questi conti.', [
      { t: 'Qual è il tuo ISEE 2026?', d: 'Simulazione con le regole per l’assegno unico', u: '/calcolo-isee/' },
      { t: 'Quanto prendi di stipendio netto?', d: 'Dalla RAL al netto in busta', u: '/calcolo-stipendio-netto/' },
      { t: 'Quanto vale la tredicesima?', d: 'Calcolo sui mesi lavorati', u: '/calcolo-tredicesima/' }]);
  }

  tb.addEventListener('change', calc);
  tb.addEventListener('click', function (e) { var b = e.target.closest('.del'); if (b) { b.parentNode.remove(); calc(); } });
  $('#add').addEventListener('click', function () { addRow('3', ''); calc(); tb.lastChild.querySelector('select').focus(); });
  document.querySelectorAll('#f input').forEach(function (i) { i.addEventListener(i.type === 'checkbox' ? 'change' : 'input', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  addRow('3', ''); addRow('1', '');
  calc();
  window.CX.auu = { compute: compute, fascia: fascia };
})();
