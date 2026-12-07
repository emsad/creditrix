/* Tombola online: tabellone con estrazione casuale (crypto), voce, smorfia, premi sul tabellone
   e cartelle in serie da 6 che coprono tutti i 90 numeri. La partita resta salvata solo in questo browser. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  if (!$('#tombola')) return;
  var C = window.CX || {};
  var SM = ['', 'L’Italia', 'La bambina', 'La gatta', 'Il maiale', 'La mano', 'Quella che guarda a terra', 'Il vaso', 'La Madonna', 'La figliolanza', 'I fagioli',
    'I topolini', 'I soldati', 'Sant’Antonio', 'L’ubriaco', 'Il ragazzo', 'Il sedere', 'La disgrazia', 'Il sangue', 'La risata', 'La festa',
    'La donna nuda', 'Il pazzo', 'Lo scemo', 'Le guardie', 'Natale', 'Nannina', 'Il vaso da notte', 'Il seno', 'Il padre dei bambini', 'Le palle del tenente',
    'Il padrone di casa', 'Il capitone', 'Gli anni di Cristo', 'La testa', 'L’uccellino', 'Le nacchere', 'Il monaco', 'Le botte', 'La corda al collo', 'La noia',
    'Il coltello', 'Il caffè', 'La donna al balcone', 'Le prigioni', 'Il vino buono', 'I soldi', 'Il morto', 'Il morto che parla', 'Il pezzo di carne', 'Il pane',
    'Il giardino', 'La mamma', 'Il vecchio', 'Il cappello', 'La musica', 'La caduta', 'Il gobbo', 'Il pacco', 'I peli', 'Si lamenta',
    'Il cacciatore', 'Il morto ammazzato', 'La sposa', 'La marsina', 'Il pianto', 'Le due zitelle', 'Il totano nella chitarra', 'La zuppa cotta', 'Sottosopra', 'Il palazzo',
    'L’uomo da nulla', 'La meraviglia', 'L’ospedale', 'La grotta', 'Pulcinella', 'La fontana', 'I diavoli', 'La bella ragazza', 'Il ladro', 'La bocca',
    'I fiori', 'La tavola imbandita', 'Il maltempo', 'La chiesa', 'Le anime del purgatorio', 'La bottega', 'I pidocchi', 'I caciocavalli', 'La vecchia', 'La paura'];
  var PRIZE = ['', '', 'Ambo', 'Terno', 'Quaterna', 'Cinquina'];
  var KEY = 'cx-tombola', st = { drawn: [], voice: true, level: 0 }, timer = null;
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.drawn)) st = Object.assign(st, s); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function rnd(n) { /* intero casuale uniforme 0..n-1 */
    if (window.crypto && crypto.getRandomValues) { var a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; do { crypto.getRandomValues(a); } while (a[0] >= lim); return a[0] % n; }
    return Math.floor(Math.random() * n);
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ---------- tabellone ---------- */
  var board = $('#tab'), cells = [];
  for (var n = 1; n <= 90; n++) {
    var d = document.createElement('span'); d.textContent = n; d.className = 'tn';
    var r = Math.floor((n - 1) / 10), c = (n - 1) % 10;
    d.style.gridColumn = String(c < 5 ? c + 1 : c + 2); if (r === 2 || r === 5) d.classList.add('gap-b');
    board.appendChild(d); cells[n] = d;
  }
  /* il tabellone è fatto di 6 cartelle: righe da 5 numeri (metà sinistra o destra di ogni riga da 10) */
  function seg(n) { var r = Math.floor((n - 1) / 10), h = (n - 1) % 10 < 5 ? 0 : 1; return r * 2 + h; }
  function card(n) { var r = Math.floor((n - 1) / 10), h = (n - 1) % 10 < 5 ? 0 : 1; return Math.floor(r / 3) * 2 + h; }
  function best() {
    var sg = new Array(18).fill(0), cd = new Array(6).fill(0), mx = 0, where = -1;
    st.drawn.forEach(function (n) { sg[seg(n)]++; cd[card(n)]++; });
    for (var i = 0; i < 6; i++) if (cd[i] === 15) return { lv: 6, card: i };
    sg.forEach(function (v, i) { if (v > mx) { mx = v; where = Math.floor(Math.floor(i / 2) / 3) * 2 + (i % 2); } });
    return { lv: mx, card: where };
  }
  function cardName(i) { return 'cartella ' + (i + 1) + ' del tabellone'; }

  function say(t) {
    if (!st.voice || !('speechSynthesis' in window)) return;
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = 'it-IT'; u.rate = .95; speechSynthesis.speak(u); } catch (e) {}
  }
  function draw() {
    var cnt = st.drawn.length, last = st.drawn[cnt - 1];
    for (var n = 1; n <= 90; n++) { cells[n].classList.toggle('on', st.drawn.indexOf(n) > -1); cells[n].classList.remove('last'); }
    if (last) cells[last].classList.add('last');
    $('#t-big').textContent = last || '–';
    $('#t-sm').textContent = last ? SM[last] : 'Premi Estrai per iniziare';
    $('#t-cnt').textContent = cnt + ' su 90';
    $('#t-bar').style.width = (cnt / 90 * 100) + '%';
    $('#t-last').innerHTML = st.drawn.slice(-6, -1).reverse().map(function (x) { return '<span>' + x + '</span>'; }).join('') || '<em>nessuno</em>';
    var b = best();
    $('#t-prize').textContent = b.lv >= 6 ? 'Tombola sulla ' + cardName(b.card) + '!' : b.lv >= 2 ? 'Sul tabellone: ' + PRIZE[b.lv].toLowerCase() + ' (' + cardName(b.card) + ')' : 'Sul tabellone ancora nessun premio';
    $('#t-go').disabled = cnt >= 90; $('#t-undo').disabled = !cnt;
    $('#t-voice').setAttribute('aria-pressed', String(st.voice));
    if (cnt >= 90) stopAuto();
    markCards();
  }
  function extract() {
    if (st.drawn.length >= 90) return;
    var left = []; for (var n = 1; n <= 90; n++) if (st.drawn.indexOf(n) < 0) left.push(n);
    var x = left[rnd(left.length)]; st.drawn.push(x);
    var b = best(), txt = x + '. ' + SM[x] + '.';
    if (b.lv > st.level) { st.level = b.lv; txt += b.lv >= 6 ? ' Tombola sul tabellone!' : ' Sul tabellone c’è ' + PRIZE[b.lv].toLowerCase() + '.'; }
    save(); draw(); say(txt);
    var big = $('#t-big'); big.classList.remove('pop'); void big.offsetWidth; big.classList.add('pop');
    if (st.drawn.length === 1 && C.track) C.track('tombola-inizio');
  }
  function undo() { st.drawn.pop(); st.level = Math.min(st.level, best().lv); save(); draw(); }
  function reset() {
    if (st.drawn.length && !confirmReset()) return;
    st.drawn = []; st.level = 0; stopAuto(); save(); draw();
  }
  var armed = false;
  function confirmReset() { /* doppio clic per sicurezza, senza finestre di dialogo */
    var b = $('#t-new');
    if (armed) { armed = false; b.textContent = 'Nuova partita'; return true; }
    armed = true; b.textContent = 'Sicuro? Premi ancora';
    setTimeout(function () { armed = false; b.textContent = 'Nuova partita'; }, 3000);
    return false;
  }
  function stopAuto() { clearInterval(timer); timer = null; $('#t-auto').setAttribute('aria-pressed', 'false'); }
  $('#t-go').addEventListener('click', extract);
  $('#t-undo').addEventListener('click', undo);
  $('#t-new').addEventListener('click', reset);
  $('#t-voice').addEventListener('click', function () { st.voice = !st.voice; save(); draw(); if (!st.voice && 'speechSynthesis' in window) speechSynthesis.cancel(); });
  $('#t-auto').addEventListener('click', function () {
    if (timer) return stopAuto();
    var sec = +$('#t-sec').value || 8; this.setAttribute('aria-pressed', 'true'); extract();
    timer = setInterval(extract, sec * 1000);
  });
  $('#t-sec').addEventListener('change', function () { if (timer) { stopAuto(); $('#t-auto').click(); } });
  document.addEventListener('keydown', function (e) {
    if ((e.key === ' ' || e.key === 'Enter') && e.target === document.body) { e.preventDefault(); extract(); }
  });

  /* ---------- cartelle: serie da 6 con tutti i 90 numeri, 15 per cartella, 5 per riga, 1-3 per colonna ---------- */
  function cols() { var a = []; for (var c = 0; c < 9; c++) { var lo = c === 0 ? 1 : c * 10, hi = c === 8 ? 90 : c * 10 + 9, x = []; for (var n = lo; n <= hi; n++) x.push(n); a.push(x); } return a; }
  function serie() {
    for (var tries = 0; tries < 500; tries++) {
      var cnt = [], tot = [0, 0, 0, 0, 0, 0], ok = true, C9 = cols();
      for (var k = 0; k < 6; k++) cnt.push([1, 1, 1, 1, 1, 1, 1, 1, 1]);
      tot = tot.map(function () { return 9; });
      for (var c = 0; c < 9 && ok; c++) {
        var extra = C9[c].length - 6;
        for (var e = 0; e < extra; e++) {
          var cand = [0, 1, 2, 3, 4, 5].filter(function (k) { return cnt[k][c] < 3 && tot[k] < 15; });
          if (!cand.length) { ok = false; break; }
          var minT = Math.min.apply(null, cand.map(function (k) { return tot[k]; }));
          cand = cand.filter(function (k) { return tot[k] <= minT + 1; });
          var k2 = cand[rnd(cand.length)]; cnt[k2][c]++; tot[k2]++;
        }
      }
      if (!ok || tot.some(function (t) { return t !== 15; })) continue;
      var cards = [], good = true;
      for (var k3 = 0; k3 < 6 && good; k3++) {
        var grid = [[], [], []].map(function () { return new Array(9).fill(0); }), cap = [5, 5, 5];
        var order = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).sort(function (a, b) { return cnt[k3][b] - cnt[k3][a]; });
        order.forEach(function (c) {
          var rows = shuffle([0, 1, 2]).sort(function (a, b) { return cap[b] - cap[a]; }).slice(0, cnt[k3][c]);
          rows.forEach(function (r) { if (cap[r] <= 0) good = false; cap[r]--; grid[r][c] = -1; });
        });
        if (!good || cap.some(function (x) { return x !== 0; })) { good = false; break; }
        cards.push(grid);
      }
      if (!good) continue;
      C9 = cols().map(shuffle);
      cards.forEach(function (g, k) {
        for (var c = 0; c < 9; c++) {
          var take = C9[c].splice(0, cnt[k][c]).sort(function (a, b) { return a - b; }), i = 0;
          for (var r = 0; r < 3; r++) if (g[r][c] === -1) g[r][c] = take[i++];
        }
      });
      return cards;
    }
    return null;
  }
  var deck = [];
  function renderCards() {
    var ns = +$('#c-n').value || 1, out = [];
    deck = [];
    for (var s = 0; s < ns; s++) { var sr = serie(); if (sr) deck.push(sr); }
    deck.forEach(function (sr, s) {
      sr.forEach(function (g, k) {
        out.push('<div class="tc"><p>Serie ' + (s + 1) + ' · cartella ' + (k + 1) + '</p><div class="tg">' + g.map(function (row) {
          return row.map(function (v) { return v ? '<button type="button" data-n="' + v + '">' + v + '</button>' : '<i></i>'; }).join('');
        }).join('') + '</div></div>');
      });
    });
    $('#cards').innerHTML = out.join('');
    $('#c-info').textContent = (deck.length * 6) + ' cartelle, ' + deck.length + (deck.length === 1 ? ' serie' : ' serie') + ' da 6 con tutti i numeri da 1 a 90.';
    markCards();
  }
  function markCards() {
    if (!$('#c-auto').checked) return;
    document.querySelectorAll('#cards button').forEach(function (b) { b.classList.toggle('on', st.drawn.indexOf(+b.dataset.n) > -1); });
  }
  $('#cards').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) b.classList.toggle('on'); });
  $('#c-gen').addEventListener('click', renderCards);
  $('#c-n').addEventListener('change', renderCards);
  $('#c-auto').addEventListener('change', markCards);
  $('#c-print').addEventListener('click', function () {
    document.documentElement.classList.add('print-cards');
    window.print();
    setTimeout(function () { document.documentElement.classList.remove('print-cards'); }, 500);
  });
  window.addEventListener('afterprint', function () { document.documentElement.classList.remove('print-cards'); });

  draw(); renderCards();
  window.CX = window.CX || {}; window.CX.tombola = { serie: serie, smorfia: SM };
})();
