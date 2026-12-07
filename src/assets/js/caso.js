/* Strumenti di sorteggio: ruota della fortuna, testa o croce, dado, numero casuale, sì o no, sorteggio nomi e squadre, secret santa.
   Modo da #caso data-mode. Casualità con crypto.getRandomValues e scarto per evitare distorsioni. Tutto resta nel browser. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  var box = $('#caso'); if (!box) return;
  var mode = box.getAttribute('data-mode'), last = '', reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rnd(n) { /* intero uniforme in [0, n) */
    if (n <= 1) return 0;
    var max = Math.floor(4294967296 / n) * n, a = new Uint32Array(1);
    do { crypto.getRandomValues(a); } while (a[0] >= max);
    return a[0] % n;
  }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function names() { return $('#names').value.split(/\n|,|;/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pop(el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  function hist(txt) { var h = $('#hist'); if (!h) return; var li = document.createElement('li'); li.textContent = txt; h.insertBefore(li, h.firstChild); while (h.children.length > 12) h.removeChild(h.lastChild); }
  function store(k, v) { try { localStorage.setItem('cx-' + k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem('cx-' + k); } catch (e) { return null; } }
  C.copyBtn($('#cp'), function () { return last; });

  if (mode === 'ruota') {
    var cv = $('#wheel'), ctx = cv.getContext('2d'), rot = 0, spinning = false;
    var COL = ['#2438ff', '#5b6cff', '#0b1020', '#8e9bff', '#1a27c9', '#c7cdff'];
    if (load('ruota')) $('#names').value = load('ruota');
    var draw = function () {
      var L = names(), n = L.length, dpr = window.devicePixelRatio || 1, s = cv.clientWidth;
      cv.width = s * dpr; cv.height = s * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var r = s / 2, a = 2 * Math.PI / Math.max(n, 1);
      ctx.clearRect(0, 0, s, s);
      if (!n) { ctx.fillStyle = '#e8ebff'; ctx.beginPath(); ctx.arc(r, r, r - 2, 0, 7); ctx.fill(); return; }
      for (var i = 0; i < n; i++) {
        var st = rot + i * a - Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(r, r); ctx.arc(r, r, r - 2, st, st + a); ctx.closePath();
        ctx.fillStyle = COL[(n % COL.length === 1 && i === n - 1) ? 1 : i % COL.length]; ctx.fill();
        ctx.save(); ctx.translate(r, r); ctx.rotate(st + a / 2); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillStyle = COL[i % COL.length] === '#c7cdff' || COL[i % COL.length] === '#8e9bff' ? '#0b1020' : '#fff';
        var fs = Math.max(11, Math.min(22, s / 18, a * r * .45)); ctx.font = '700 ' + fs + 'px Inter, system-ui, sans-serif';
        var t = L[i]; if (t.length > 18) t = t.slice(0, 17) + '…';
        ctx.fillText(t, r - 16, 0); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(r, r, Math.max(16, r * .1), 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
    };
    var spin = function () {
      var L = names(); if (spinning || L.length < 2) { if (L.length < 2) $('#r-big').textContent = 'Servono almeno 2 voci'; return; }
      spinning = true; $('#go').disabled = true;
      var n = L.length, a = 2 * Math.PI / n, w = rnd(n), off = a * (.15 + rnd(70) / 100);
      var base = -(w * a + off), tw = 2 * Math.PI, k = Math.ceil((rot + 6 * tw - base) / tw), target = base + k * tw, from = rot, dur = reduce ? 1 : 4200, t0 = performance.now();
      var step = function (now) {
        var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
        rot = from + (target - from) * e; draw();
        if (p < 1) return requestAnimationFrame(step);
        rot = target % tw; spinning = false; $('#go').disabled = false;
        $('#r-big').textContent = L[w]; pop($('#r-big'));
        last = 'Ruota della fortuna: ' + L[w]; hist(L[w]);
        if ($('#rm').checked) { L.splice(w, 1); $('#names').value = L.join('\n'); store('ruota', $('#names').value); draw(); }
      };
      requestAnimationFrame(step);
    };
    $('#go').addEventListener('click', spin); cv.addEventListener('click', spin);
    $('#names').addEventListener('input', function () { store('ruota', $('#names').value); $('#cnt').textContent = names().length + ' voci'; draw(); });
    $('#shuf').addEventListener('click', function () { $('#names').value = shuffle(names()).join('\n'); store('ruota', $('#names').value); draw(); });
    window.addEventListener('resize', draw);
    $('#cnt').textContent = names().length + ' voci'; draw();
  }

  if (mode === 'moneta') {
    var cnt = { T: 0, C: 0 }, coin = $('#coin');
    $('#go').addEventListener('click', function () {
      var r = rnd(2) ? 'Testa' : 'Croce';
      coin.classList.remove('flip-t', 'flip-c'); void coin.offsetWidth; coin.classList.add(r === 'Testa' ? 'flip-t' : 'flip-c');
      setTimeout(function () {
        cnt[r[0]]++; $('#r-big').textContent = r; pop($('#r-big'));
        $('#stat').textContent = 'Testa ' + cnt.T + ' · Croce ' + cnt.C; last = 'Testa o croce: ' + r; hist(r);
      }, reduce ? 0 : 900);
    });
  }

  if (mode === 'dado') {
    var F = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    $('#go').addEventListener('click', function () {
      var n = Math.min(10, Math.max(1, parseInt($('#nd').value, 10) || 1)), f = parseInt($('#faces').value, 10) || 6, out = [], sum = 0;
      for (var i = 0; i < n; i++) { var v = rnd(f) + 1; out.push(v); sum += v; }
      $('#dice').innerHTML = out.map(function (v) { return '<span class="die">' + (f === 6 ? F[v] : v) + '</span>'; }).join('');
      pop($('#dice'));
      $('#r-big').textContent = n > 1 ? 'Totale ' + sum : String(out[0]);
      $('#stat').textContent = n > 1 ? out.join(' + ') + ' = ' + sum : 'Dado da ' + f + ' facce';
      last = 'Lancio di ' + n + (n > 1 ? ' dadi' : ' dado') + ' d' + f + ': ' + out.join(', ') + (n > 1 ? ' (totale ' + sum + ')' : ''); hist(out.join(' · '));
    });
  }

  if (mode === 'numero') {
    $('#go').addEventListener('click', function () {
      var a = parseInt($('#min').value, 10), b = parseInt($('#max').value, 10), q = Math.max(1, Math.min(1000, parseInt($('#qty').value, 10) || 1)), u = $('#uniq').checked;
      if (isNaN(a) || isNaN(b) || a > b) { $('#err').textContent = 'Il minimo deve essere più piccolo del massimo.'; return; }
      var span = b - a + 1;
      if (u && q > span) { $('#err').textContent = 'Senza ripetizioni puoi estrarre al massimo ' + span + ' numeri.'; return; }
      $('#err').textContent = '';
      var out = [], seen = {};
      while (out.length < q) { var v = a + rnd(span); if (u && seen[v]) continue; seen[v] = 1; out.push(v); }
      if ($('#sort').checked) out.sort(function (x, y) { return x - y; });
      $('#r-big').textContent = q === 1 ? String(out[0]) : out.length + ' numeri';
      $('#list').textContent = q > 1 ? out.join(', ') : '';
      pop($('#r-big')); last = 'Numeri casuali tra ' + a + ' e ' + b + ': ' + out.join(', '); hist(out.slice(0, 8).join(', ') + (out.length > 8 ? '…' : ''));
      C.state({ min: a, max: b, n: q > 1 ? q : '' });
    });
    var P = C.params(); if (P.min) $('#min').value = P.min; if (P.max) $('#max').value = P.max; if (P.n) $('#qty').value = P.n;
  }

  if (mode === 'sino') {
    var cs = { S: 0, N: 0 };
    $('#go').addEventListener('click', function () {
      var r = rnd(2) ? 'Sì' : 'No'; cs[r[0]]++;
      $('#r-big').textContent = r; pop($('#r-big'));
      var q = $('#q').value.trim(); $('#stat').textContent = 'Sì ' + cs.S + ' · No ' + cs.N;
      last = (q ? q + ' ' : '') + 'Risposta: ' + r; hist((q ? q.slice(0, 40) + ' → ' : '') + r);
    });
  }

  if (mode === 'sorteggio') {
    if (load('sorteggio')) $('#names').value = load('sorteggio');
    var kind = 'estrai';
    C.group($('#kind'), function (v) { kind = v; $('#p-n').hidden = v !== 'estrai'; $('#p-t').hidden = v !== 'squadre'; });
    $('#names').addEventListener('input', function () { store('sorteggio', $('#names').value); $('#cnt').textContent = names().length + ' nomi'; });
    $('#cnt').textContent = names().length + ' nomi';
    $('#go').addEventListener('click', function () {
      var L = names(); if (L.length < 2) { $('#err').textContent = 'Scrivi almeno 2 nomi, uno per riga.'; return; }
      $('#err').textContent = '';
      var S = shuffle(L);
      if (kind === 'estrai') {
        var n = Math.max(1, Math.min(L.length, parseInt($('#nn').value, 10) || 1)), w = S.slice(0, n);
        $('#r-big').textContent = n === 1 ? w[0] : n + ' estratti';
        $('#list').innerHTML = n > 1 ? '<ol>' + w.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' : '';
        last = 'Sorteggio: ' + w.join(', ');
      } else if (kind === 'squadre') {
        var t = Math.max(2, Math.min(L.length, parseInt($('#nt').value, 10) || 2)), T = [];
        for (var i = 0; i < t; i++) T.push([]);
        S.forEach(function (x, i) { T[i % t].push(x); });
        $('#r-big').textContent = t + ' squadre';
        $('#list').innerHTML = T.map(function (s, i) { return '<div class="team"><b>Squadra ' + (i + 1) + '</b><span>' + s.map(esc).join(', ') + '</span></div>'; }).join('');
        last = T.map(function (s, i) { return 'Squadra ' + (i + 1) + ': ' + s.join(', '); }).join('\n');
      } else {
        $('#r-big').textContent = 'Ordine casuale';
        $('#list').innerHTML = '<ol>' + S.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
        last = 'Ordine: ' + S.join(', ');
      }
      pop($('#r-big'));
    });
  }

  if (mode === 'santa') {
    if (load('santa')) $('#names').value = load('santa');
    $('#names').addEventListener('input', function () { store('santa', $('#names').value); $('#cnt').textContent = names().length + ' partecipanti'; });
    $('#cnt').textContent = names().length + ' partecipanti';
    var pairs = [];
    $('#go').addEventListener('click', function () {
      var L = names(), seen = {};
      if (L.length < 3) { $('#err').textContent = 'Servono almeno 3 partecipanti.'; return; }
      for (var i = 0; i < L.length; i++) { var k = L[i].toLowerCase(); if (seen[k]) { $('#err').textContent = 'Il nome “' + L[i] + '” è ripetuto: aggiungi un cognome o un’iniziale.'; return; } seen[k] = 1; }
      $('#err').textContent = '';
      var S = shuffle(L); /* un unico giro: ognuno regala al successivo, nessuno a se stesso */
      pairs = S.map(function (x, i) { return [x, S[(i + 1) % S.length]]; });
      pairs.sort(function (a, b) { return a[0].localeCompare(b[0]); });
      var budget = $('#budget').value.trim();
      $('#r-big').textContent = L.length + ' abbinamenti';
      $('#list').innerHTML = pairs.map(function (p, i) { return '<div class="sp"><b>' + esc(p[0]) + '</b><button type="button" class="btn" data-i="' + i + '">Mostra a chi regala</button><span hidden>regala a <b>' + esc(p[1]) + '</b>' + (budget ? ', budget ' + esc(budget) + ' €' : '') + '</span></div>'; }).join('');
      last = pairs.map(function (p) { return p[0] + ' → ' + p[1]; }).join('\n');
    });
    $('#list').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-i]'); if (!b) return;
      var s = b.nextElementSibling; s.hidden = !s.hidden; b.textContent = s.hidden ? 'Mostra a chi regala' : 'Nascondi';
    });
  }
})();
