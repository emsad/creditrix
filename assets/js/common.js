/* creditrix.it, funzioni comuni. Tutto gira nel browser, nessun dato lascia il dispositivo. */
(function () {
  'use strict';

  /* Lingua della pagina: italiano (1.234,56 €) o inglese (data-cur sull'html, es. $1,234.56 o £1,234.56) */
  var EN = /^en/.test(document.documentElement.lang || '');
  var CUR = document.documentElement.getAttribute('data-cur') || (EN ? '$' : '€');
  var T = function (it, en) { return EN ? en : it; };
  /* Formattazione con separatore delle migliaia sempre presente */
  function fmtN(n, dec) {
    var parts = Math.abs(n).toFixed(dec).split('.');
    var int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, EN ? ',' : '.');
    return int + (dec ? (EN ? '.' : ',') + parts[1] : '');
  }
  function eur(n, dec) {
    if (dec === undefined) dec = 2;
    var neg = n < 0 && Math.abs(n).toFixed(dec) != 0;
    return EN ? (neg ? '−' : '') + CUR + fmtN(n, dec) : (neg ? '−' : '') + fmtN(n, dec) + ' €';
  }
  function num(n, dec) {
    if (dec === undefined) dec = 2;
    return (n < 0 && Math.abs(n).toFixed(dec) != 0 ? '−' : '') + fmtN(n, dec);
  }
  function pct(n, dec) {
    return num(n, dec === undefined ? 2 : dec) + '%';
  }

  /* Accetta 1000, 1.000, 1000,50, 1.000,50, 1000.50 (in inglese 1,000.50) */
  function parse(v) {
    v = String(v || '').replace(/[\s€$£%]/g, '').replace(/^−/, '-');
    if (v === '') return NaN;
    if (EN) v = v.replace(/,/g, '');
    else if (v.indexOf(',') > -1) v = v.replace(/\./g, '').replace(',', '.');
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
        btn.textContent = ok ? T('Copiato', 'Copied') : T('Copia non riuscita', 'Copy failed');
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
  if (sh) copyBtn(sh, function () { return location.href.replace('/embed/', '/'); });
  /* Widget incorporato in un altro sito: comunica l'altezza alla pagina che lo ospita */
  if (document.body.classList.contains('is-embed') && window.parent !== window) {
    var lastH = 0;
    var sendH = function () { var h = Math.ceil(document.documentElement.scrollHeight); if (h !== lastH) { lastH = h; window.parent.postMessage({ crxH: h, crx: location.pathname }, '*'); } };
    if (window.ResizeObserver) new ResizeObserver(sendH).observe(document.body);
    window.addEventListener('load', sendH); sendH();
  }
  /* Codice per incorporare il calcolatore (pagina principale) */
  var emb = document.getElementById('embcode');
  if (emb) { var embb = document.getElementById('embcp'); if (embb) copyBtn(embb, function () { if (window.umami) umami.track('embed-copiato', { da: location.pathname }); return emb.value; }); emb.addEventListener('focus', function () { emb.select(); }); }
  var pr = document.getElementById('pr');
  if (pr) pr.addEventListener('click', function () { window.print(); });

  /* Tendina "Altri strumenti" (clic per touch e tastiera, hover da CSS) */
  var nd = document.querySelector('.ndrop');
  if (nd) {
    var ndb = nd.querySelector('.ndrop-b');
    ndb.addEventListener('click', function () { var o = !nd.classList.contains('open'); nd.classList.toggle('open', o); ndb.setAttribute('aria-expanded', String(o)); });
    document.addEventListener('click', function (e) { if (!nd.contains(e.target)) { nd.classList.remove('open'); ndb.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { nd.classList.remove('open'); ndb.setAttribute('aria-expanded', 'false'); } });
  }

  /* Menu mobile */
  var mb = document.querySelector('.menu-btn');
  var mn = document.getElementById('mnav');
  if (mb && mn) {
    var setMenu = function (open) {
      if (open) { mn.hidden = false; requestAnimationFrame(function () { mn.classList.add('open'); }); }
      else { mn.classList.remove('open'); setTimeout(function () { if (!mn.classList.contains('open')) mn.hidden = true; }, 260); }
      mb.classList.toggle('x', open);
      mb.setAttribute('aria-expanded', String(open));
      mb.setAttribute('aria-label', open ? T('Chiudi il menu', 'Close menu') : T('Apri il menu', 'Open menu'));
      document.documentElement.classList.toggle('menu-open', open);
    };
    mb.addEventListener('click', function () { setMenu(!mn.classList.contains('open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mn.classList.contains('open')) { setMenu(false); mb.focus(); } });
    mn.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900 && mn.classList.contains('open')) setMenu(false); });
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
      clearTimeout(box._t);
      if (!hits.length && q.length > 2) box._t = setTimeout(function () { track('ricerca-senza-risultati', { q: q.slice(0, 60) }); }, 1500);
      if (!hits.length) {
        var li = document.createElement('li'); li.className = 'none'; li.textContent = T('Nessun calcolatore trovato', 'No calculator found'); ul.appendChild(li);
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
      else if (e.key === 'Enter') { var a = links[sel > -1 ? sel : 0]; if (a) { track('ricerca-clic', { verso: a.getAttribute('href'), da: location.pathname }); location.href = a.href; } }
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
      var u = fld.querySelector('span'); u = u ? u.textContent.trim() : '';
      var lab = function (v) { var x = fmtR(v, 0, o.plain); if (!u) return x; var m = EN && u.match(/^([$£€])\s*(.*)$/); return m ? m[1] + x + (m[2] ? ' ' + m[2] : '') : x + ' ' + u; };
      l.innerHTML = '<span>' + lab(min) + '</span><span>' + lab(max) + '</span>';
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

  /* Statistiche Umami (senza cookie). Nessun valore inserito nei calcolatori viene inviato. */
  function track(name, data) { try { if (window.umami && umami.track) umami.track(name, data); } catch (e) {} }
  var calcName = document.body.classList.contains('is-calc') ? location.pathname.replace(/\//g, '') : '';
  if (calcName) {
    var used = false;
    var form = document.querySelector('.calc-in, .pcs, .calc');
    var mark = function () { if (used) return; used = true; track('calcolo-usato', { calcolatore: calcName }); };
    if (form) { form.addEventListener('input', mark, true); form.addEventListener('change', mark, true); }
    if (location.search.length > 1) track('link-condiviso-aperto', { calcolatore: calcName });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a, button'); if (!a) return;
    var id = a.id, href = a.getAttribute('href') || '';
    var dest = href.replace(/^https?:\/\/creditrix\.it/, '');
    if (id === 'cp') return track('copia-risultato', { calcolatore: calcName });
    if (id === 'sh') return track('copia-link', { calcolatore: calcName });
    if (id === 'pr') return track('stampa', { calcolatore: calcName });
    if (a.closest('.fcard')) return track('card-calcolatore', { verso: dest, da: location.pathname, evidenza: a.classList.contains('hot') ? 'si' : 'no' });
    if (a.closest('[data-find]')) return track('ricerca-clic', { verso: dest, da: location.pathname });
    if (a.closest('.hero-q')) return track('hero-scorciatoia', { verso: dest });
    if (a.classList.contains('demo')) return track('hero-esempio', { verso: dest });
    if (a.closest('.side .toc')) return track('indice-pagina', { sezione: href, calcolatore: calcName });
    if (a.closest('.side')) return track('correlato', { verso: dest, da: location.pathname });
    if (a.closest('.src')) return track('fonte-ufficiale', { verso: href, calcolatore: calcName });
    if (a.closest('.cat-cols')) return track('argomenti', { verso: dest });
    if (a.closest('#mnav')) return track('menu-mobile', { verso: dest });
    if (/^mailto:/.test(href)) return track('email', { da: location.pathname });
  }, true);
  /* Box "E adesso?": passi successivi in base al risultato, con link che aprono il calcolatore già compilato */
  function q(o) { var s = []; Object.keys(o).forEach(function (k) { if (o[k] !== '' && o[k] != null) s.push(k + '=' + encodeURIComponent(o[k])); }); return s.length ? '?' + s.join('&') : ''; }
  function next(lead, items) {
    var box = document.getElementById('next');
    if (!box) {
      var sec = document.querySelector('section.calc, .pcs');
      if (!sec) return;
      box = document.createElement('aside'); box.id = 'next'; box.className = 'next'; box.setAttribute('aria-label', T('E adesso?', 'What next?'));
      sec.parentNode.insertBefore(box, sec.nextSibling);
    }
    if (!items || !items.length) { box.hidden = true; return; }
    box.hidden = false;
    var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    box.innerHTML = '<div class="next-h"><b>' + T('E adesso?', 'What next?') + '</b>' + (lead ? '<p>' + esc(lead) + '</p>' : '') + '</div><div class="next-l">' +
      items.map(function (i) { return '<a class="next-i" href="' + i.u + '"><b>' + esc(i.t) + '</b><span>' + esc(i.d) + '</span><i aria-hidden="true">→</i></a>'; }).join('') + '</div>';
  }
  /* Promo verso fabiofregoni.com: una variante a caso per visita, mostrata nel box, nella riga sotto il risultato e nell'avviso dopo "Copia" */
  (function () {
    var box = document.querySelector('.promo'), el = box && box.querySelector('.promo-data');
    if (!box || !el) return;
    var vs = []; try { vs = JSON.parse(el.textContent); } catch (e) {}
    if (!vs.length) return;
    var v = vs[Math.floor(Math.random() * vs.length)], key = box.getAttribute('data-promo');
    var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
    if (v.id !== box.getAttribute('data-variant')) {
      box.setAttribute('data-variant', v.id);
      box.querySelector('.promo-k').textContent = v.k; box.querySelector('.promo-t').textContent = v.t; box.querySelector('.promo-d').textContent = v.d;
      var c = box.querySelector('.promo-cta'); c.href = v.u; c.firstChild.textContent = v.cta;
      var a = box.querySelector('.promo-alt'); a.href = v.au; a.textContent = v.alt;
    }
    var info = function (where) { return { box: key, variante: v.id, dove: where, da: location.pathname }; };
    var seen = false;
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting && !seen) { seen = true; track('promo-visto', info('box')); io.disconnect(); } }, { threshold: .6 });
      io.observe(box);
    }
    /* Riga sotto il risultato, dopo il primo calcolo */
    var sec = document.querySelector('section.calc'), lineDone = false;
    function showLine() {
      if (lineDone || !sec) return; lineDone = true;
      var l = document.createElement('a');
      l.className = 'promo-line noprint'; l.href = v.lu; l.target = '_blank'; l.rel = 'noopener';
      l.innerHTML = '<span class="promo-m" aria-hidden="true">FF</span><span>' + esc(v.line) + '</span><i aria-hidden="true">→</i>';
      sec.appendChild(l);
      requestAnimationFrame(function () { l.classList.add('in'); });
    }
    if (sec) {
      var t; var arm = function () { clearTimeout(t); t = setTimeout(showLine, 900); };
      sec.addEventListener('input', arm, true); sec.addEventListener('change', arm, true);
      sec.addEventListener('click', function (e) { if (e.target.closest('button')) arm(); }, true);
      if (location.search.length > 1) setTimeout(showLine, 1500);
    }
    /* Avviso dopo "Copia risultato" o "Copia link", una volta per pagina */
    var toastDone = false;
    document.addEventListener('click', function (e) {
      if (toastDone || !e.target.closest('#cp, #sh')) return; toastDone = true;
      setTimeout(function () {
        var d = document.createElement('div');
        d.className = 'promo-toast noprint'; d.setAttribute('role', 'status');
        d.innerHTML = '<b>Copiato ✓</b><a href="' + esc(v.tu) + '" target="_blank" rel="noopener">' + esc(v.toast) + '\u00a0→</a><button type="button" aria-label="Chiudi">×</button>';
        document.body.appendChild(d);
        requestAnimationFrame(function () { d.classList.add('in'); });
        var close = function () { d.classList.remove('in'); setTimeout(function () { d.remove(); }, 300); };
        d.querySelector('button').addEventListener('click', close);
        setTimeout(close, 7000);
      }, 400);
    }, true);
    document.addEventListener('click', function (e) {
      var a = e.target.closest('.promo a, .promo-line, .promo-toast a'); if (!a) return;
      track('promo', info(a.closest('.promo-toast') ? 'copia' : a.classList.contains('promo-line') ? 'risultato' : a.classList.contains('promo-alt') ? 'box-servizi' : 'box'));
    }, true);
  })();
  document.addEventListener('click', function (e) { var a = e.target.closest('.next-i'); if (a) track('e-adesso', { verso: a.getAttribute('href').split('?')[0], da: location.pathname }); }, true);

  document.addEventListener('click', function (e) { var a = e.target.closest('.aff a'); if (a) track('affiliato', { box: a.closest('.aff').getAttribute('data-aff'), voce: a.querySelector('b').textContent, da: location.pathname }); }, true);
  window.CX = { en: EN, cur: CUR, params: params, state: state, eur: eur, num: num, pct: pct, parse: parse, round2: round2, group: group, copyBtn: copyBtn, range: range, syncRanges: syncAll, next: next, q: q };
})();
