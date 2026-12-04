/* Calcolo IVA e scorporo. Stesso motore su due pagine: campi collegati (imponibile, IVA, totale)
   e fattura con più righe e aliquote diverse, con l'IVA calcolata sul totale di ogni aliquota. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  var root = $('#calc-iva');
  if (!root) return;
  var sub = root.dataset.mode === 'sub';
  var kind = 'one', rateSel = '22', src = sub ? 'tot' : 'imp', pin = sub ? 'gross' : 'net', last = '';
  var RATES = [22, 10, 5, 4, 0];

  function rate() {
    if (rateSel !== 'x') return Number(rateSel);
    var r = C.parse($('#rx').value);
    return isFinite(r) && r >= 0 && r <= 100 ? r : NaN;
  }
  function lbl(r) { return C.pct(r, r % 1 ? 2 : 0).replace(/,00%$/, '%'); }
  function factor(r) { return C.num(1 + r / 100, r % 1 ? 4 : 2).replace(/0+$/, '').replace(/,$/, ''); }
  function setPressed(el, v) { el.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); }

  function out(o) {
    $('#r-k').textContent = o.k;
    $('#r-big').textContent = C.eur(o.big);
    $('#b1').style.width = (o.tot ? o.net / o.tot * 100 : 100) + '%';
    $('#b2').style.width = (o.tot ? o.vat / o.tot * 100 : 0) + '%';
    $('#rows').innerHTML = o.rows.map(function (r) { return '<dt class="' + r[0] + '">' + r[1] + '</dt><dd>' + C.eur(r[2]) + '</dd>'; }).join('');
    $('#r-say').textContent = o.say;
  }
  function fail(msg, f) {
    $('#err').textContent = msg;
    if (msg) { $('#r-big').textContent = '–'; last = ''; }
    ['#imp-f', '#iva-f', '#tot-f', '#rx-f'].forEach(function (s) { $(s).classList.toggle('bad', s === f); });
  }

  /* ---- un importo, tre campi collegati ---- */
  function calcOne() {
    var r = rate();
    if (!isFinite(r)) return fail('Scrivi un’aliquota tra 0 e 100.', '#rx-f');
    var raw = $('#' + src).value;
    var a = C.parse(raw);
    if (raw.trim() === '') return fail('Scrivi un importo in una delle tre caselle.');
    if (!isFinite(a) || a < 0 || a >= 1e12) return fail('Scrivi un importo valido, per esempio 1.000 oppure 1000,50.', '#' + src + '-f');
    if (src === 'iva' && r === 0) return fail('Con aliquota 0% non posso ricavare l’imponibile dall’IVA.', '#iva-f');
    fail('');
    var net, vat, tot;
    if (src === 'imp') { net = C.round2(a); vat = C.round2(a * r / 100); tot = C.round2(net + vat); }
    else if (src === 'tot') { tot = C.round2(a); net = C.round2(a / (1 + r / 100)); vat = C.round2(tot - net); }
    else { vat = C.round2(a); net = C.round2(a * 100 / r); tot = C.round2(net + vat); }
    if (src !== 'imp') $('#imp').value = C.num(net);
    if (src !== 'iva') $('#iva').value = C.num(vat);
    if (src !== 'tot') $('#tot').value = C.num(tot);
    $('#iva-l').textContent = 'IVA ' + lbl(r);
    var say;
    if (src === 'imp') say = 'Su ' + C.eur(net) + ' l’IVA al ' + lbl(r) + ' vale ' + C.eur(vat) + '. Ho moltiplicato l’imponibile per ' + factor(r) + '.';
    else if (src === 'tot') say = 'Da ' + C.eur(tot) + ' ho tolto l’IVA al ' + lbl(r) + ' dividendo per ' + factor(r) + '. L’IVA contenuta nel prezzo è ' + C.eur(vat) + '.';
    else say = 'Un’IVA di ' + C.eur(vat) + ' al ' + lbl(r) + ' corrisponde a un imponibile di ' + C.eur(net) + ' e a un totale di ' + C.eur(tot) + '.';
    out({
      k: src === 'tot' ? 'Imponibile senza IVA' : 'Totale con IVA', big: src === 'tot' ? net : tot,
      net: net, vat: vat, tot: tot,
      rows: [['c1', 'Imponibile', net], ['c2', 'IVA ' + lbl(r), vat], ['tot', 'Totale', tot]], say: say
    });
    last = 'Imponibile ' + C.eur(net) + ' · IVA ' + lbl(r) + ' ' + C.eur(vat) + ' · Totale ' + C.eur(tot);
    var st = { al: rateSel === 'x' ? $('#rx').value : rateSel };
    st[src] = raw.trim();
    C.state(st);
    var rr = rateSel === 'x' ? $('#rx').value : rateSel;
    C.next(sub ? 'L’imponibile è ' + C.eur(net) + '. Ecco cosa ti può servire adesso.' : 'Il totale con IVA è ' + C.eur(tot) + '. Ecco cosa ti può servire adesso.', [
      sub ? { t: 'Rifai il conto al contrario', d: 'Aggiungi l’IVA a ' + C.eur(net), u: '/calcolo-iva/' + C.q({ imp: C.num(net), al: rr }) }
          : { t: 'Hai un prezzo con IVA inclusa?', d: 'Scorpora l’IVA e trova l’imponibile', u: '/scorporo-iva/' + C.q({ tot: C.num(tot), al: rr }) },
      { t: 'Devi emettere fattura come professionista?', d: 'Aggiungo cassa, ritenuta d’acconto e bollo', u: '/calcolo-fattura/' + C.q({ imp: C.num(net) }) },
      { t: 'Vuoi applicare uno sconto?', d: 'Calcola sconti, ricarico e margine', u: '/calcolo-percentuale/#sconti' }]);
  }

  /* ---- più righe ---- */
  function lineHTML(q, p, r) {
    return '<div class="line"><div class="fld sm"><input class="q" inputmode="decimal" aria-label="Quantità" value="' + q + '"></div>' +
      '<div class="fld sm"><input class="p" inputmode="decimal" aria-label="Prezzo unitario" value="' + p + '"><span>€</span></div>' +
      '<div class="fld sm"><select class="r" aria-label="Aliquota IVA">' + RATES.map(function (x) {
        return '<option value="' + x + '"' + (x === r ? ' selected' : '') + '>' + (x ? x + '%' : 'Esente') + '</option>';
      }).join('') + '</select></div>' +
      '<button type="button" class="del" aria-label="Elimina riga">×</button></div>';
  }
  function addLine(q, p, r) { $('#lines').insertAdjacentHTML('beforeend', lineHTML(q, p, r)); }

  function calcMulti() {
    var lines = [].slice.call(document.querySelectorAll('#lines .line'));
    var by = {}, bad = false, n = 0, enc = [];
    lines.forEach(function (l) {
      var qs = l.querySelector('.q').value, ps = l.querySelector('.p').value, r = Number(l.querySelector('.r').value);
      var q = qs.trim() === '' ? 1 : C.parse(qs), p = C.parse(ps);
      var ok = ps.trim() === '' || (isFinite(q) && q >= 0 && isFinite(p) && p >= 0 && p < 1e12);
      l.querySelectorAll('.fld').forEach(function (f, i) { if (i < 2) f.classList.toggle('bad', !ok); });
      if (!ok) { bad = true; return; }
      if (ps.trim() === '') return;
      n++;
      by[r] = (by[r] || 0) + q * p;
      enc.push([qs.trim() || '1', ps.trim(), r].join('_'));
    });
    if (bad) return fail('Controlla le righe in rosso: servono numeri, per esempio 2 e 49,90.');
    if (!n) return fail('Scrivi il prezzo di almeno una riga.');
    fail('');
    var net = 0, vat = 0, tot = 0, rows = [];
    RATES.forEach(function (r) {
      if (by[r] === undefined) return;
      var a = C.round2(by[r]), i, v;
      if (pin === 'net') { i = a; v = C.round2(a * r / 100); }
      else { i = C.round2(a / (1 + r / 100)); v = C.round2(a - i); }
      net += i; vat += v;
      rows.push(['c1', 'Imponibile ' + (r ? r + '%' : 'esente'), i]);
      if (r) rows.push(['c2', 'IVA ' + r + '%', v]);
    });
    net = C.round2(net); vat = C.round2(vat); tot = C.round2(net + vat);
    rows.push(['tot', 'Totale documento', tot]);
    out({
      k: pin === 'net' ? 'Totale fattura con IVA' : 'Imponibile totale', big: pin === 'net' ? tot : net,
      net: net, vat: vat, tot: tot, rows: rows,
      say: n + (n === 1 ? ' riga' : ' righe') + ' per un imponibile di ' + C.eur(net) + ' e ' + C.eur(vat) + ' di IVA. Totale da pagare ' + C.eur(tot) + '.'
    });
    last = rows.map(function (r) { return r[1] + ' ' + C.eur(r[2]); }).join(' · ');
    C.state({ righe: enc.join('-'), prezzi: pin === 'gross' ? 'ivati' : '' });
  }

  function calc() { if (kind === 'one') calcOne(); else calcMulti(); }

  function setKind(k) {
    kind = k; setPressed($('#kind'), k);
    $('#one').hidden = k !== 'one'; $('#multi').hidden = k === 'one';
    $('#rates').parentNode.hidden = k !== 'one';
    if (k === 'multi' && !document.querySelector('#lines .line')) {
      var r0 = rate(), first = sub ? $('#tot').value : $('#imp').value;
      addLine('1', first, RATES.indexOf(r0) > -1 ? r0 : 22); addLine('1', '', 10);
    }
    calc();
  }

  /* ---- eventi ---- */
  C.group($('#kind'), setKind);
  C.group($('#pin'), function (v) { pin = v; calc(); });
  C.group($('#rates'), function (v) { rateSel = v; $('#rx-f').hidden = v !== 'x'; if (v === 'x') $('#rx').focus(); calc(); });
  $('#rx').addEventListener('input', calc);
  ['imp', 'iva', 'tot'].forEach(function (id) {
    $('#' + id).addEventListener('input', function () { src = id; calc(); });
  });
  $('#lines').addEventListener('input', calc);
  $('#lines').addEventListener('change', calc);
  $('#lines').addEventListener('click', function (e) {
    if (!e.target.classList.contains('del')) return;
    e.target.parentNode.remove();
    if (!document.querySelector('#lines .line')) addLine('1', '', 22);
    calc();
  });
  $('#add').addEventListener('click', function () { addLine('1', '', 22); calc(); var p = document.querySelectorAll('#lines .p'); p[p.length - 1].focus(); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });

  /* ---- stato iniziale, anche da link condiviso ---- */
  var P = C.params();
  if (P.al) {
    if (['22', '10', '5', '4'].indexOf(P.al) > -1) rateSel = P.al;
    else { rateSel = 'x'; $('#rx').value = P.al; $('#rx-f').hidden = false; }
    setPressed($('#rates'), rateSel);
  }
  ['imp', 'iva', 'tot'].forEach(function (id) { if (P[id]) { src = id; $('#' + id).value = P[id]; } });
  if (P.righe) {
    P.righe.split('-').forEach(function (s) {
      var a = s.split('_'); if (a.length === 3) addLine(a[0], a[1], RATES.indexOf(Number(a[2])) > -1 ? Number(a[2]) : 22);
    });
    if (P.prezzi === 'ivati') { pin = 'gross'; setPressed($('#pin'), 'gross'); }
    setKind('multi');
  } else setKind('one');
})();
