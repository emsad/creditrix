/* Strumenti immagini nel browser: converti (JPG, PNG, WebP), ridimensiona, comprimi. Modo da #imgt data-mode.
   Le immagini non lasciano il dispositivo: decodifica e codifica con canvas. Trasparenze su sfondo bianco per il JPG. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  var box = $('#imgt'); if (!box) return;
  var mode = box.getAttribute('data-mode'), files = [], urls = [];
  var EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  function kb(n) { return n >= 1048576 ? C.num(n / 1048576, 1) + ' MB' : C.num(Math.max(1, Math.round(n / 1024)), 0) + ' KB'; }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function list() {
    $('#flist').innerHTML = files.map(function (f, i) { return '<li><span class="fn"><b>' + esc(f.name) + '</b><small>' + kb(f.size) + '</small></span><button type="button" data-x="' + i + '" aria-label="Togli">×</button></li>'; }).join('');
    $('#drop').classList.toggle('has', files.length > 0); $('#go').disabled = !files.length;
    $('#r-big').textContent = files.length ? files.length + (files.length === 1 ? ' immagine' : ' immagini') : '–';
  }
  function add(fl) {
    Array.from(fl).forEach(function (f) { if (/^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(f.name)) files.push(f); });
    $('#err').textContent = files.length ? '' : 'Scegli file immagine: JPG, PNG, WebP, GIF o BMP.'; list();
  }
  $('#fi').addEventListener('change', function () { add(this.files); this.value = ''; });
  var dz = $('#drop');
  ['dragenter', 'dragover'].forEach(function (e) { dz.addEventListener(e, function (ev) { ev.preventDefault(); dz.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (e) { dz.addEventListener(e, function () { dz.classList.remove('over'); }); });
  dz.addEventListener('drop', function (ev) { ev.preventDefault(); add(ev.dataTransfer.files); });
  $('#flist').addEventListener('click', function (e) { var b = e.target.closest('button[data-x]'); if (b) { files.splice(+b.getAttribute('data-x'), 1); list(); } });
  if ($('#q')) $('#q').addEventListener('input', function () { $('#qv').textContent = $('#q').value + '%'; });
  if ($('#rk')) $('#rk').addEventListener('change', function () { var p = $('#rk').value === 'pct'; $('#p-px').hidden = p; $('#p-pct').hidden = !p; });

  function decode(f) {
    if (window.createImageBitmap) return createImageBitmap(f, { imageOrientation: 'from-image' }).catch(function () { return viaImg(f); });
    return viaImg(f);
  }
  function viaImg(f) { return new Promise(function (ok, ko) { var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { ok(im); }; im.onerror = ko; im.src = u; }); }
  function encode(src, w, h, type, q) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var x = cv.getContext('2d');
    if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
    x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h);
    return new Promise(function (ok) { cv.toBlob(ok, type, q); });
  }
  function size(iw, ih) {
    if (mode === 'resize') {
      if ($('#rk').value === 'pct') { var p = Math.max(1, Math.min(400, C.parse($('#pct').value) || 100)) / 100; return [Math.round(iw * p), Math.round(ih * p)]; }
      var W = parseInt($('#w').value, 10) || 0, H = parseInt($('#h').value, 10) || 0, keep = $('#keep').checked;
      if (keep) { if (W && H) { var s = Math.min(W / iw, H / ih); return [Math.round(iw * s), Math.round(ih * s)]; } if (W) return [W, Math.round(ih * W / iw)]; if (H) return [Math.round(iw * H / ih), H]; return [iw, ih]; }
      return [W || iw, H || ih];
    }
    if (mode === 'compress') { var m = parseInt($('#maxd').value, 10) || 0; if (m && Math.max(iw, ih) > m) { var k = m / Math.max(iw, ih); return [Math.round(iw * k), Math.round(ih * k)]; } }
    return [iw, ih];
  }
  $('#go').addEventListener('click', function () {
    if (!files.length) return;
    var go = $('#go'); go.disabled = true; go.textContent = 'Elaboro…';
    urls.forEach(URL.revokeObjectURL); urls = [];
    var out = [], tot0 = 0, tot1 = 0, i = 0;
    var fmt = $('#fmt') ? $('#fmt').value : 'image/jpeg', q = $('#q') ? (+$('#q').value) / 100 : .92;
    var next = function () {
      if (i >= files.length) return done();
      var f = files[i++];
      decode(f).then(function (im) {
        var iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight, d = size(iw, ih), type = fmt;
        if (mode !== 'conv' && fmt === 'same') type = EXT[f.type] ? f.type : 'image/jpeg';
        return encode(im, d[0], d[1], type, q).then(function (b) {
          if (!b) throw new Error('enc');
          if (mode === 'compress' && b.size >= f.size && d[0] === iw && EXT[f.type]) { b = f; type = f.type; }
          var name = f.name.replace(/\.[^.]+$/, '') + (mode === 'resize' ? '-' + d[0] + 'x' + d[1] : mode === 'compress' ? '-compressa' : '') + '.' + EXT[type];
          tot0 += f.size; tot1 += b.size; out.push({ name: name, blob: b, w: d[0], h: d[1], from: f.size });
        });
      }).catch(function () { $('#err').textContent = 'Non riesco a leggere ' + f.name + '. Prova a salvarla in JPG o PNG.'; }).then(next);
    };
    var done = function () {
      go.disabled = false; go.textContent = $('#go').getAttribute('data-l');
      if (!out.length) return;
      var html = out.map(function (o) { var u = URL.createObjectURL(o.blob); urls.push(u); return '<a class="dlb" href="' + u + '" download="' + esc(o.name) + '"><span>' + esc(o.name) + '</span><small>' + o.w + '×' + o.h + ' · ' + kb(o.blob.size) + '</small></a>'; }).join('');
      $('#dl').innerHTML = html;
      var saved = tot0 ? Math.round((1 - tot1 / tot0) * 100) : 0;
      $('#r-big').textContent = kb(tot1);
      $('#r-say').textContent = out.length + (out.length === 1 ? ' immagine pronta. ' : ' immagini pronte. ') + 'Prima ' + kb(tot0) + ', ora ' + kb(tot1) + (saved > 0 ? ', il ' + saved + '% in meno.' : saved < 0 ? ', il ' + (-saved) + '% in più.' : '.') + ' Tocca un file per scaricarlo.';
      if (window.umami) try { umami.track('immagini-' + mode, { n: out.length }); } catch (e) {}
    };
    next();
  });
  $('#go').setAttribute('data-l', $('#go').textContent);
  list();
})();
