/* Strumenti PDF nel browser: unire, dividere, comprimere, immagini in PDF.
   I file non lasciano il dispositivo. Librerie: pdf-lib (MIT) e pdf.js (Apache 2.0), caricate solo quando servono. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var box = $('#pdft'); if (!box) return;
  var MODE = box.dataset.mode, V = '?v=' + (box.dataset.v || '1');
  var files = [], outs = [];
  function load(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  var libP = null, jsP = null;
  function lib() { return libP || (libP = window.PDFLib ? Promise.resolve(window.PDFLib) : load('/assets/vendor/pdf-lib.min.js' + V).then(function () { return window.PDFLib; })); }
  function pdfjs() {
    return jsP || (jsP = import('/assets/vendor/pdf.min.mjs' + V).then(function (m) { m.GlobalWorkerOptions.workerSrc = '/assets/vendor/pdf.worker.min.mjs' + V; return m; }));
  }
  function size(b) { return b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function base(n) { return n.replace(/\.[^.]+$/, ''); }
  var ACCEPT = MODE === 'img' ? /^image\/(jpeg|png|webp|gif|bmp)$/ : /^application\/pdf$/;

  /* ---------- elenco file ---------- */
  var drop = $('#drop'), inp = $('#fi'), list = $('#flist');
  function add(fl) {
    var bad = 0;
    Array.prototype.forEach.call(fl, function (f) {
      if (ACCEPT.test(f.type) || (MODE !== 'img' && /\.pdf$/i.test(f.name))) files.push({ f: f, id: Math.random().toString(36).slice(2), pages: null });
      else bad++;
    });
    if (MODE === 'split' || MODE === 'compress') files = files.slice(-1);
    $('#err').textContent = bad ? (bad === 1 ? 'Un file non è stato aggiunto perché' : bad + ' file non sono stati aggiunti perché') + (MODE === 'img' ? ' non sono immagini.' : ' non sono PDF.') : '';
    drawList(); countPages();
  }
  function drawList() {
    list.innerHTML = files.map(function (x, i) {
      var ctl = (MODE === 'merge' || MODE === 'img') && files.length > 1 ? '<button type="button" data-a="up" aria-label="Sposta su"' + (i ? '' : ' disabled') + '>↑</button><button type="button" data-a="dn" aria-label="Sposta giù"' + (i < files.length - 1 ? '' : ' disabled') + '>↓</button>' : '';
      return '<li data-id="' + x.id + '"><span class="fn"><b>' + esc(x.f.name) + '</b><small>' + size(x.f.size) + (x.pages ? ' · ' + x.pages + (x.pages === 1 ? ' pagina' : ' pagine') : '') + '</small></span>' + ctl + '<button type="button" data-a="rm" aria-label="Togli">×</button></li>';
    }).join('');
    drop.classList.toggle('has', files.length > 0);
    $('#go').disabled = !files.length || (MODE === 'merge' && files.length < 2);
    $('#hint-go').textContent = MODE === 'merge' && files.length === 1 ? 'Aggiungi almeno un altro PDF.' : '';
    if (MODE === 'split') splitInfo();
  }
  function countPages() {
    if (MODE === 'img') return;
    files.forEach(function (x) {
      if (x.pages) return;
      lib().then(function (L) { return x.f.arrayBuffer().then(function (b) { return L.PDFDocument.load(b, { ignoreEncryption: true }); }); })
        .then(function (d) { x.pages = d.getPageCount(); drawList(); }, function () { x.pages = 0; });
    });
  }
  list.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var i = files.findIndex(function (x) { return x.id === b.closest('li').dataset.id; });
    if (b.dataset.a === 'rm') files.splice(i, 1);
    if (b.dataset.a === 'up' && i > 0) files.splice(i - 1, 0, files.splice(i, 1)[0]);
    if (b.dataset.a === 'dn' && i < files.length - 1) files.splice(i + 1, 0, files.splice(i, 1)[0]);
    drawList();
  });
  inp.addEventListener('change', function () { add(inp.files); inp.value = ''; });
  ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files) add(e.dataTransfer.files); });

  /* ---------- risultato ---------- */
  function clearOut() { outs.forEach(function (o) { URL.revokeObjectURL(o.url); }); outs = []; }
  function show(big, say, items) {
    clearOut();
    outs = items.map(function (it) { return { name: it.name, size: it.bytes.length, url: URL.createObjectURL(new Blob([it.bytes], { type: 'application/pdf' })) }; });
    $('#r-big').textContent = big; $('#r-say').textContent = say;
    $('#dl').innerHTML = outs.map(function (o, i) { return '<a class="dlb' + (i ? ' sec' : '') + '" href="' + o.url + '" download="' + esc(o.name) + '"><span>' + (outs.length > 1 ? esc(o.name) : 'Scarica il PDF') + '</span><small>' + size(o.size) + '</small></a>'; }).join('');
    try { if (window.umami) umami.track('pdf-fatto', { strumento: MODE }); } catch (e) {}
  }
  function busy(on, t) { $('#go').disabled = on; $('#go').textContent = on ? (t || 'Sto lavorando…') : $('#go').dataset.t; if (on) { $('#r-big').textContent = '…'; $('#dl').innerHTML = ''; } }
  function fail(e) { busy(false); $('#r-big').textContent = 'Errore'; $('#r-say').textContent = /encrypt|password/i.test(String(e && e.message)) ? 'Il PDF è protetto da password. Toglila e riprova.' : 'Non sono riuscito a leggere il file. Controlla che sia un PDF valido.'; }

  /* ---------- unire ---------- */
  function merge(L) {
    return L.PDFDocument.create().then(function (out) {
      return files.reduce(function (p, x) {
        return p.then(function () { return x.f.arrayBuffer(); }).then(function (b) { return L.PDFDocument.load(b, { ignoreEncryption: true }); })
          .then(function (src) { return out.copyPages(src, src.getPageIndices()); }).then(function (pg) { pg.forEach(function (q) { out.addPage(q); }); });
      }, Promise.resolve()).then(function () { return out.save(); }).then(function (bytes) {
        show(out.getPageCount() + ' pagine', 'Ho unito ' + files.length + ' PDF nell’ordine dell’elenco.', [{ name: 'uniti.pdf', bytes: bytes }]);
      });
    });
  }

  /* ---------- dividere ---------- */
  function ranges(txt, n) { /* "1-3, 5, 8-" → [[0,1,2],[4],[7..n-1]] */
    var out = [], ok = true;
    txt.split(/[,;]/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (s) {
      var m = s.match(/^(\d*)\s*-\s*(\d*)$/), a, b;
      if (m) { a = m[1] ? +m[1] : 1; b = m[2] ? +m[2] : n; } else if (/^\d+$/.test(s)) { a = b = +s; } else { ok = false; return; }
      if (a < 1 || b > n || a > b) { ok = false; return; }
      var r = []; for (var i = a; i <= b; i++) r.push(i - 1); out.push(r);
    });
    return ok && out.length ? out : null;
  }
  function splitMode() { var b = document.querySelector('#smode [aria-pressed=true]'); return b ? b.dataset.v : 'each'; }
  function splitInfo() {
    var n = files[0] && files[0].pages, m = splitMode();
    $('#s-r').hidden = m !== 'range'; $('#s-n').hidden = m !== 'every';
    $('#s-info').textContent = n ? 'Il PDF ha ' + n + ' pagine.' : '';
  }
  if (MODE === 'split') {
    $('#smode').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); splitInfo(); });
  }
  function split(L) {
    var x = files[0];
    return x.f.arrayBuffer().then(function (b) { return L.PDFDocument.load(b, { ignoreEncryption: true }); }).then(function (src) {
      var n = src.getPageCount(), m = splitMode(), groups = [], name = base(x.f.name);
      if (m === 'each') for (var i = 0; i < n; i++) groups.push([i]);
      else if (m === 'every') { var k = Math.max(1, parseInt($('#s-every').value, 10) || 1); for (var j = 0; j < n; j += k) { var g = []; for (var q = j; q < Math.min(n, j + k); q++) g.push(q); groups.push(g); } }
      else { groups = ranges($('#s-range').value, n); if (!groups) { busy(false); $('#r-big').textContent = '–'; $('#r-say').textContent = 'Controlla gli intervalli: usa numeri da 1 a ' + n + ', per esempio 1-3, 5, 8-' + n + '.'; return; } }
      if (m === 'range' && $('#s-one').checked) groups = [[].concat.apply([], groups)];
      return groups.reduce(function (p, g) {
        return p.then(function (acc) {
          return L.PDFDocument.create().then(function (d) {
            return d.copyPages(src, g).then(function (pg) { pg.forEach(function (q) { d.addPage(q); }); return d.save(); })
              .then(function (bytes) { acc.push({ name: name + '-' + (g.length === 1 ? 'pagina-' + (g[0] + 1) : 'pagine-' + (g[0] + 1) + '-' + (g[g.length - 1] + 1)) + '.pdf', bytes: bytes }); return acc; });
          });
        });
      }, Promise.resolve([])).then(function (items) {
        show(items.length === 1 ? '1 file' : items.length + ' file', items.length > 1 ? 'Scarica i file uno per uno dai pulsanti qui sotto.' : 'Ecco il PDF con le pagine scelte.', items);
      });
    });
  }

  /* ---------- comprimere: ogni pagina diventa un’immagine JPEG alla qualità scelta ---------- */
  var LV = { low: [1.2, .5], mid: [1.6, .6], high: [2.2, .75] };
  function compress(L) {
    var x = files[0], lv = LV[(document.querySelector('#clevel [aria-pressed=true]') || {}).dataset ? document.querySelector('#clevel [aria-pressed=true]').dataset.v : 'mid'];
    return Promise.all([pdfjs(), x.f.arrayBuffer()]).then(function (r) {
      return r[0].getDocument({ data: new Uint8Array(r[1]) }).promise.then(function (doc) {
        return L.PDFDocument.create().then(function (out) {
          var cv = document.createElement('canvas'), ctx = cv.getContext('2d'), i = 1;
          function next() {
            if (i > doc.numPages) return out.save();
            $('#go').textContent = 'Pagina ' + i + ' di ' + doc.numPages + '…';
            return doc.getPage(i).then(function (pg) {
              var vp1 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: lv[0] });
              cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
              ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
              return pg.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
                return new Promise(function (ok) { cv.toBlob(ok, 'image/jpeg', lv[1]); });
              }).then(function (bl) { return bl.arrayBuffer(); }).then(function (jb) { return out.embedJpg(jb); }).then(function (im) {
                var p = out.addPage([vp1.width, vp1.height]); p.drawImage(im, { x: 0, y: 0, width: vp1.width, height: vp1.height }); i++; return next();
              });
            });
          }
          return next();
        }).then(function (bytes) {
          var before = x.f.size, after = bytes.length, gain = Math.round((1 - after / before) * 100);
          if (after >= before) { busy(false); $('#r-big').textContent = '0%'; $('#r-say').textContent = 'Questo PDF è già leggero: compresso diventerebbe ' + size(after) + ', più di ' + size(before) + '. Prova il livello Massima compressione oppure tienilo così.'; $('#dl').innerHTML = ''; return; }
          show('−' + gain + '%', 'Da ' + size(before) + ' a ' + size(after) + '. Le pagine ora sono immagini: il testo non si può più selezionare.', [{ name: base(x.f.name) + '-compresso.pdf', bytes: bytes }]);
        });
      });
    });
  }
  if (MODE === 'compress') $('#clevel').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); });

  /* ---------- immagini in PDF ---------- */
  var A4 = [595.28, 841.89];
  function toJpg(f) {
    return new Promise(function (ok, ko) {
      var u = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        var cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
        var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(im, 0, 0);
        URL.revokeObjectURL(u); cv.toBlob(function (b) { b.arrayBuffer().then(function (ab) { ok({ ab: ab, w: im.naturalWidth, h: im.naturalHeight }); }); }, 'image/jpeg', .9);
      };
      im.onerror = function () { URL.revokeObjectURL(u); ko(new Error('img')); }; im.src = u;
    });
  }
  function img(L) {
    var fmt = $('#ipage').value, mg = +$('#imargin').value;
    return L.PDFDocument.create().then(function (out) {
      return files.reduce(function (p, x) {
        return p.then(function () { return x.f.type === 'image/jpeg' ? x.f.arrayBuffer().then(function (ab) { return { ab: ab }; }) : toJpg(x.f); })
          .then(function (j) { return out.embedJpg(j.ab); }).then(function (im) {
            var w = im.width, h = im.height, pw, ph;
            if (fmt === 'fit') { pw = w * .75 + 2 * mg; ph = h * .75 + 2 * mg; }
            else { var land = fmt === 'auto' ? w > h : fmt === 'land'; pw = land ? A4[1] : A4[0]; ph = land ? A4[0] : A4[1]; }
            var s = Math.min((pw - 2 * mg) / w, (ph - 2 * mg) / h), dw = w * s, dh = h * s, pg = out.addPage([pw, ph]);
            pg.drawImage(im, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
          });
      }, Promise.resolve()).then(function () { return out.save(); }).then(function (bytes) {
        show(files.length + (files.length === 1 ? ' pagina' : ' pagine'), 'Una pagina per ogni immagine, nell’ordine dell’elenco.', [{ name: files.length === 1 ? base(files[0].f.name) + '.pdf' : 'immagini.pdf', bytes: bytes }]);
      });
    });
  }

  var RUN = { merge: merge, split: split, compress: compress, img: img }[MODE];
  $('#go').dataset.t = $('#go').textContent;
  $('#go').addEventListener('click', function () {
    if (!files.length) return;
    busy(true);
    lib().then(RUN).then(function () { busy(false); }, fail);
  });
  drawList();
  /* precarico le librerie: dopo l’apertura della pagina lo strumento funziona anche offline */
  (window.requestIdleCallback || setTimeout)(function () { lib(); if (MODE === 'compress') pdfjs(); });
  window.CX = window.CX || {}; window.CX.pdft = { ranges: ranges };
})();
