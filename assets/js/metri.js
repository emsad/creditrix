/* Calcolo metri quadri: somma di stanze o superfici rettangolari (lunghezza × larghezza),
   con sfrido facoltativo per pavimenti e costo totale da un prezzo al metro quadro. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-mq')) return;
  var tb = $('#stanze'), last = '';
  function addRow(n, l, w) {
    var r = document.createElement('div'); r.className = 'line srow'; r.style.gridTemplateColumns = 'minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) 32px';
    r.innerHTML = '<div class="fld sm"><input class="sn" autocomplete="off" value="' + (n || '') + '" aria-label="Nome della stanza" placeholder="Stanza"></div>' +
      '<div class="fld sm"><input class="sl" inputmode="decimal" autocomplete="off" value="' + (l || '') + '" aria-label="Lunghezza in metri" placeholder="m"></div>' +
      '<div class="fld sm"><input class="sw" inputmode="decimal" autocomplete="off" value="' + (w || '') + '" aria-label="Larghezza in metri" placeholder="m"></div>' +
      '<button type="button" class="del" aria-label="Togli stanza">×</button>';
    tb.appendChild(r);
  }
  function v(id) { var s = $(id).value.trim(); return s ? C.parse(s) : 0; }

  function calc() {
    var righe = [], tot = 0, bad = false;
    tb.querySelectorAll('.srow').forEach(function (r, i) {
      var ls = r.querySelector('.sl').value.trim(), ws = r.querySelector('.sw').value.trim();
      if (!ls && !ws) return;
      var l = C.parse(ls), w = C.parse(ws);
      var ok = l > 0 && w > 0 && l < 1e5 && w < 1e5;
      r.querySelectorAll('.fld')[1].classList.toggle('bad', !(l > 0)); r.querySelectorAll('.fld')[2].classList.toggle('bad', !(w > 0));
      if (!ok) { bad = true; return; }
      var a = l * w; tot += a;
      righe.push([r.querySelector('.sn').value.trim() || 'Superficie ' + (i + 1), l, w, a]);
    });
    var sfr = v('#sfr'), pr = v('#prezzo');
    $('#add').hidden = tb.children.length >= 20;
    if (bad || !righe.length || !(sfr >= 0 && sfr <= 100) || !(pr >= 0)) {
      $('#err').textContent = bad ? 'Scrivi lunghezza e larghezza in metri, per esempio 4,20.' : !righe.length ? 'Aggiungi almeno una stanza con le misure.' : 'Controlla sfrido e prezzo.';
      $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; return;
    }
    $('#err').textContent = '';
    var conSfr = tot * (1 + sfr / 100), costo = pr > 0 ? conSfr * pr : 0;
    $('#r-big').textContent = C.num(tot, 2) + ' m²';
    var rows = righe.map(function (x) { return ['', x[0] + '<small>' + C.num(x[1], 2) + ' × ' + C.num(x[2], 2) + ' m</small>', C.num(x[3], 2) + ' m²']; });
    if (sfr > 0) rows.push(['', 'Da acquistare con sfrido<small>+' + C.num(sfr, 0) + '% per tagli e scarti</small>', C.num(conSfr, 2) + ' m²']);
    if (pr > 0) rows.push(['tot', 'Costo stimato<small>' + C.eur(pr) + ' al m²</small>', C.eur(costo)]);
    $('#rows').innerHTML = rows.map(function (x) { return '<dt class="' + x[0] + '"><span>' + x[1] + '</span></dt><dd>' + x[2] + '</dd>'; }).join('');
    $('#r-say').textContent = 'La superficie totale è ' + C.num(tot, 2) + ' metri quadri' + (righe.length > 1 ? ', somma di ' + righe.length + ' superfici' : '') + '.' +
      (sfr > 0 ? ' Con lo sfrido del ' + C.num(sfr, 0) + '% ti servono ' + C.num(Math.ceil(conSfr * 100) / 100, 2) + ' m² di materiale.' : '') +
      (pr > 0 ? ' A ' + C.eur(pr) + ' al metro quadro la spesa è circa ' + C.eur(costo) + '.' : '');
    last = 'Superficie totale ' + C.num(tot, 2) + ' m²' + (sfr > 0 ? ' · con sfrido ' + C.num(conSfr, 2) + ' m²' : '') + (pr > 0 ? ' · costo ' + C.eur(costo) : '');
  }
  tb.addEventListener('input', calc);
  tb.addEventListener('click', function (e) { var b = e.target.closest('.del'); if (b) { b.parentNode.remove(); calc(); } });
  $('#add').addEventListener('click', function () { addRow('', '', ''); tb.lastChild.querySelector('.sl').focus(); calc(); });
  ['#sfr', '#prezzo'].forEach(function (s) { $(s).addEventListener('input', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  addRow('Soggiorno', '5,20', '4,10'); addRow('Camera', '4', '3,50'); addRow('Cucina', '3,20', '2,80');
  calc();
})();
