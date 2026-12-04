/* creditrix.it, funzioni comuni. Tutto gira nel browser, nessun dato lascia il dispositivo. */
(function () {
  'use strict';

  /* Formattazione italiana con separatore delle migliaia sempre presente */
  function eur(n, dec) {
    if (dec === undefined) dec = 2;
    var neg = n < 0;
    var parts = Math.abs(n).toFixed(dec).split('.');
    var int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '−' : '') + int + (dec ? ',' + parts[1] : '') + ' €';
  }
  function num(n, dec) {
    return eur(n, dec).replace(' €', '');
  }
  function pct(n, dec) {
    return num(n, dec === undefined ? 2 : dec) + '%';
  }

  /* Accetta 1000, 1.000, 1000,50, 1.000,50, 1000.50 */
  function parse(v) {
    v = String(v || '').replace(/[\s€%]/g, '');
    if (v === '') return NaN;
    if (v.indexOf(',') > -1) v = v.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
    return /^-?\d*\.?\d+$/.test(v) ? Number(v) : NaN;
  }

  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  /* Pulsanti a scelta singola (segmented e chips) */
  function group(el, onChange) {
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || !el.contains(b)) return;
      el.querySelectorAll('button').forEach(function (x) {
        x.setAttribute('aria-pressed', String(x === b));
      });
      onChange(b.dataset.v);
    });
  }

  function copyBtn(btn, getText) {
    btn.addEventListener('click', function () {
      var t = getText();
      var orig = btn.innerHTML;
      var done = function (ok) {
        btn.textContent = ok ? 'Copiato' : 'Copia non riuscita';
        setTimeout(function () { btn.innerHTML = orig; }, 1600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); });
      else done(false);
    });
  }

  /* Stato nell'URL: il link copiato riapre il calcolo con gli stessi dati */
  function params() {
    var o = {};
    try { new URLSearchParams(location.search).forEach(function (v, k) { o[k] = v; }); } catch (e) {}
    return o;
  }
  function state(obj) {
    try {
      var q = new URLSearchParams();
      Object.keys(obj).forEach(function (k) { if (obj[k] !== '' && obj[k] != null) q.set(k, obj[k]); });
      history.replaceState(null, '', location.pathname + '?' + q.toString() + location.hash);
    } catch (e) {}
  }
  var sh = document.getElementById('sh');
  if (sh) copyBtn(sh, function () { return location.href; });
  var pr = document.getElementById('pr');
  if (pr) pr.addEventListener('click', function () { window.print(); });

  /* Menu mobile */
  var mb = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (mb && nav) {
    mb.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      mb.setAttribute('aria-expanded', String(open));
      mb.textContent = open ? 'Chiudi' : 'Menu';
      document.body.style.overflow = open ? 'hidden' : '';
    });
  }

  /* Ricerca dei calcolatori */
  var data = [];
  try { data = JSON.parse(document.getElementById('calcs').textContent); } catch (e) {}
  var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  document.querySelectorAll('[data-find]').forEach(function (box) {
    var inp = box.querySelector('input'), ul = box.querySelector('ul'), sel = -1;
    function draw() {
      var q = norm(inp.value.trim());
      if (!q) { ul.hidden = true; return; }
      var words = q.split(/\s+/);
      var hits = data.filter(function (c) {
        var hay = norm(c.n + ' ' + c.d + ' ' + c.k);
        return words.every(function (w) { return hay.indexOf(w) > -1; });
      });
      ul.innerHTML = '';
      if (!hits.length) {
        var li = document.createElement('li'); li.className = 'none'; li.textContent = 'Nessun calcolatore trovato'; ul.appendChild(li);
      }
      hits.forEach(function (c, i) {
        var li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('span');
        a.href = c.u; a.textContent = c.n; s.textContent = c.d; a.appendChild(s);
        if (i === sel) a.className = 'on';
        li.appendChild(a); ul.appendChild(li);
      });
      ul.hidden = false;
    }
    inp.addEventListener('input', function () { sel = -1; draw(); });
    inp.addEventListener('focus', draw);
    inp.addEventListener('keydown', function (e) {
      var links = ul.querySelectorAll('a');
      if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, links.length - 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); }
      else if (e.key === 'Enter') { var a = links[sel > -1 ? sel : 0]; if (a) location.href = a.href; }
      else if (e.key === 'Escape') { ul.hidden = true; }
    });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) ul.hidden = true; });
  });


  /* Slider sotto i campi con data-range="min|max|passo". Il campo di testo resta la fonte del valore. */
  var ranges = [];
  function decs(step) { var s = String(step); return s.indexOf('.') > -1 ? s.split('.')[1].length : 0; }
  function fmtR(v, d, plain) { return plain ? String(v) : num(v, d); }
  function setupRange(inp) {
    var a = inp.dataset.range.split('|').map(Number);
    var fld = inp.closest('.fld') || inp;
    var w = document.createElement('div'); w.className = 'rng-w';
    var r = document.createElement('input'); r.type = 'range'; r.className = 'rng'; r.tabIndex = -1;
    r.setAttribute('aria-hidden', 'true');
    var l = document.createElement('div'); l.className = 'rng-l';
    w.appendChild(r); w.appendChild(l);
    fld.parentNode.insertBefore(w, fld.nextSibling);
    var o = { inp: inp, r: r, l: l, plain: inp.inputMode === 'numeric' };
    o.conf = function (min, max, step) {
      o.min = min; o.max = max; o.step = step; o.d = decs(step);
      r.min = min; r.max = max; r.step = step;
      var u = fld.querySelector('span'); u = u ? ' ' + u.textContent.trim() : '';
      l.innerHTML = '<span>' + fmtR(min, 0, o.plain) + u + '</span><span>' + fmtR(max, 0, o.plain) + u + '</span>';
      sync(o);
    };
    r.addEventListener('input', function () {
      inp.value = fmtR(+r.value, o.d, o.plain);
      paint(o);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    });
    o.conf(a[0], a[1], a[2] || 1);
    ranges.push(o); inp._rng = o;
  }
  function paint(o) { o.r.style.setProperty('--p', ((o.r.value - o.min) / (o.max - o.min) * 100) + '%'); }
  function sync(o) {
    var v = parse(o.inp.value);
    if (isFinite(v)) o.r.value = Math.min(o.max, Math.max(o.min, v));
    paint(o);
  }
  function syncAll() { ranges.forEach(sync); }
  function range(inp, min, max, step) { if (inp && inp._rng) inp._rng.conf(min, max, step); }
  document.querySelectorAll('input[data-range]').forEach(setupRange);
  ['input', 'change'].forEach(function (t) { document.addEventListener(t, function (e) { if (!e.target.classList || !e.target.classList.contains('rng')) syncAll(); }); });
  document.addEventListener('click', function () { setTimeout(syncAll, 0); });
  window.addEventListener('load', syncAll);
  window.CX = { params: params, state: state, eur: eur, num: num, pct: pct, parse: parse, round2: round2, group: group, copyBtn: copyBtn, range: range, syncRanges: syncAll };
})();
