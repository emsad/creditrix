/* Strumenti per il testo: contatore caratteri, caratteri speciali, lorem ipsum, codice morse, generatore di password.
   Modo da #testo data-mode. Tutto resta nel browser. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  var box = $('#testo'); if (!box) return;
  var mode = box.getAttribute('data-mode'), last = '';
  function rnd(n) { var max = Math.floor(4294967296 / n) * n, a = new Uint32Array(1); do { crypto.getRandomValues(a); } while (a[0] >= max); return a[0] % n; }
  function rows(R) { $('#rows').innerHTML = R.map(function (r) { return '<dt class="' + (r[2] || '') + '">' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join(''); }
  function copyText(t, el) { if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { if (el) { el.classList.add('ok'); setTimeout(function () { el.classList.remove('ok'); }, 900); } }); }
  if ($('#cp')) C.copyBtn($('#cp'), function () { return last; });

  if (mode === 'contatore') {
    var count = function () {
      var t = $('#txt').value, chars = Array.from(t).length, noSp = Array.from(t.replace(/\s/g, '')).length;
      var words = (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu) || []).length;
      var sent = t.trim() ? (t.match(/[^.!?…]+([.!?…]+|$)/g) || []).filter(function (s) { return /[\p{L}\p{N}]/u.test(s); }).length : 0;
      var par = t.split(/\n\s*\n/).filter(function (p) { return p.trim(); }).length, lines = t ? t.split('\n').length : 0;
      var min = words / 200;
      $('#r-big').textContent = C.num(chars, 0) + ' caratteri';
      rows([['Caratteri senza spazi', C.num(noSp, 0)], ['Parole', C.num(words, 0), 'c1'], ['Frasi', C.num(sent, 0)], ['Paragrafi', C.num(par, 0)], ['Righe', C.num(lines, 0)],
        ['Tempo di lettura', words ? (min < 1 ? 'meno di 1 minuto' : C.num(Math.round(min), 0) + ' min') : '–'],
        ['Post su X (280)', chars <= 280 ? 'ok, ' + (280 - chars) + ' liberi' : (chars - 280) + ' di troppo', chars <= 280 ? '' : 'c2'],
        ['Meta description (155)', chars <= 155 ? 'ok, ' + (155 - chars) + ' liberi' : (chars - 155) + ' di troppo', chars <= 155 ? '' : 'c2'],
        ['SMS (160)', chars <= 160 ? '1 SMS' : Math.ceil(chars / 153) + ' SMS']]);
      last = chars + ' caratteri, ' + noSp + ' senza spazi, ' + words + ' parole';
    };
    $('#txt').addEventListener('input', count); count();
  }

  if (mode === 'speciali') {
    $('#grid').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-c]'); if (!b) return;
      var c = b.getAttribute('data-c'); copyText(c, b);
      $('#r-big').textContent = c; $('#r-say').textContent = (b.getAttribute('title') || '') + ' copiato. Incollalo con Ctrl+V o Cmd+V.';
      var bag = $('#bag'); bag.value += c; last = bag.value;
    });
    $('#bag').addEventListener('input', function () { last = $('#bag').value; });
    $('#clr').addEventListener('click', function () { $('#bag').value = ''; last = ''; });
  }

  if (mode === 'lorem') {
    var W = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt in culpa qui officia deserunt mollit anim id est laborum curabitur pretium tincidunt lacus nulla gravida orci a odio nullam varius turpis et commodo pharetra est eros bibendum elit nec luctus magna felis sollicitudin mauris integer in mauris eu nibh euismod gravida duis ac tellus et risus vulputate vehicula donec lobortis risus a elit etiam tempor ut ullamcorper ligula eu tempor congue eros est euismod turpis id tincidunt sapien risus a quam maecenas fermentum consequat mi donec fermentum pellentesque malesuada nulla a mi duis sapien sem aliquet nec commodo eget consequat quis neque aliquam faucibus elit ut dictum aliquet felis nisl adipiscing sapien sed malesuada diam lacus eget erat cras mollis scelerisque nunc nullam arcu aliquam consequat curabitur augue lorem dapibus quis laoreet et pretium ac nisi aenean magna nisl mollis quis molestie eu feugiat in orci in hac habitasse platea dictumst'.split(' ');
    var START = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';
    var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    var sentence = function () { var n = 8 + rnd(10), w = []; for (var i = 0; i < n; i++) w.push(W[rnd(W.length)]); if (n > 10) w[4 + rnd(4)] += ','; return cap(w.join(' ')) + '.'; };
    var para = function (first) { var n = 4 + rnd(4), s = []; for (var i = 0; i < n; i++) s.push(first && i === 0 ? START : sentence()); return s.join(' '); };
    var kind = 'p';
    C.group($('#kind'), function (v) { kind = v; gen(); });
    var gen = function () {
      var n = Math.max(1, Math.min(200, parseInt($('#n').value, 10) || 1)), st = $('#st').checked, out = '';
      if (kind === 'p') { var P = []; for (var i = 0; i < n; i++) P.push(para(st && i === 0)); out = $('#html').checked ? P.map(function (p) { return '<p>' + p + '</p>'; }).join('\n') : P.join('\n\n'); }
      else if (kind === 's') { var S = []; for (var j = 0; j < n; j++) S.push(st && j === 0 ? START : sentence()); out = S.join(' '); }
      else { var w = st ? START.replace(/[.,]/g, '').toLowerCase().split(' ') : []; while (w.length < n) w.push(W[rnd(W.length)]); out = cap(w.slice(0, n).join(' ')) + '.'; }
      $('#out').value = out; last = out;
      $('#r-big').textContent = C.num(Array.from(out).length, 0) + ' caratteri';
    };
    $('#f').addEventListener('input', gen); $('#f').addEventListener('change', gen); $('#go').addEventListener('click', gen); gen();
  }

  if (mode === 'morse') {
    var M = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
      '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
      '.': '.-.-.-', ',': '--..--', '?': '..--..', '\'': '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-', '"': '.-..-.', '@': '.--.-.', 'É': '..-..', 'À': '.--.-' };
    var R = {}; Object.keys(M).forEach(function (k) { R[M[k]] = k; });
    var deacc = function (s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    var dir = 'tm';
    var conv = function () {
      var t = $('#in').value, out = '', bad = [];
      if (dir === 'tm') {
        out = t.toUpperCase().split(/\s+/).filter(Boolean).map(function (w) {
          return Array.from(w).map(function (ch) { var c = M[ch] || M[deacc(ch)]; if (!c) bad.push(ch); return c || ''; }).filter(Boolean).join(' ');
        }).join(' / ');
      } else {
        out = t.trim().split(/\s*[\/|]\s*|\s{3,}/).map(function (w) { return w.trim().split(/\s+/).map(function (c) { c = c.replace(/[·•]/g, '.').replace(/[–—_]/g, '-'); if (!c) return ''; if (!R[c]) bad.push(c); return R[c] || '?'; }).join(''); }).join(' ');
      }
      $('#out').value = out; last = out;
      $('#err').textContent = bad.length ? 'Non conosco: ' + bad.slice(0, 6).join(' ') : '';
    };
    C.group($('#dir'), function (v) { if (v === dir) return; dir = v; $('#in').value = $('#out').value; $('#lin').textContent = v === 'tm' ? 'Testo' : 'Codice morse'; $('#lout').textContent = v === 'tm' ? 'Codice morse' : 'Testo'; conv(); });
    $('#in').addEventListener('input', conv);
    var ac = null, playing = false;
    $('#play').addEventListener('click', function () {
      var code = dir === 'tm' ? $('#out').value : $('#in').value; if (!code.trim() || playing) return;
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var wpm = parseInt($('#wpm').value, 10) || 18, u = 1.2 / wpm, t = ac.currentTime + .1, osc = ac.createOscillator(), g = ac.createGain();
      osc.frequency.value = 650; osc.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(0, t);
      Array.from(code).forEach(function (ch) {
        if (ch === '.' || ch === '-') { var d = ch === '.' ? u : 3 * u; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .005); g.gain.setValueAtTime(.5, t + d - .005); g.gain.linearRampToValueAtTime(0, t + d); t += d + u; }
        else if (ch === ' ') t += 2 * u; else if (ch === '/') t += 2 * u;
      });
      osc.start(); osc.stop(t + .1); playing = true; $('#play').textContent = 'In riproduzione…';
      osc.onended = function () { playing = false; $('#play').textContent = 'Ascolta'; };
    });
    conv();
  }

  if (mode === 'password') {
    var SETS = { lo: 'abcdefghijkmnopqrstuvwxyz', up: 'ABCDEFGHJKLMNPQRSTUVWXYZ', nu: '23456789', sy: '!@#$%&*?-_=+.:;' }, FULL = { lo: 'abcdefghijklmnopqrstuvwxyz', up: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', nu: '0123456789', sy: '!@#$%&*?-_=+.:;' };
    var gen2 = function () {
      var L = Math.max(6, Math.min(64, parseInt($('#len').value, 10) || 16)), amb = $('#amb').checked, S = amb ? SETS : FULL, pools = [];
      ['lo', 'up', 'nu', 'sy'].forEach(function (k) { if ($('#' + k).checked) pools.push(S[k]); });
      if (!pools.length) { $('#err').textContent = 'Scegli almeno un tipo di carattere.'; return; }
      $('#err').textContent = '';
      var all = pools.join(''), out = pools.map(function (p) { return p[rnd(p.length)]; });
      while (out.length < L) out.push(all[rnd(all.length)]);
      for (var i = out.length - 1; i > 0; i--) { var j = rnd(i + 1), t = out[i]; out[i] = out[j]; out[j] = t; }
      var pw = out.join(''), bits = Math.round(L * Math.log2(all.length));
      $('#r-big').textContent = pw; last = pw;
      var lvl = bits < 50 ? ['debole', 'c2'] : bits < 75 ? ['buona', ''] : bits < 100 ? ['forte', 'c1'] : ['fortissima', 'c1'];
      rows([['Robustezza', lvl[0], lvl[1]], ['Entropia', bits + ' bit'], ['Lunghezza', L + ' caratteri'], ['Tempo per indovinarla', crack(bits)]]);
      $('#bar').style.width = Math.min(100, bits / 1.28) + '%';
    };
    var crack = function (bits) { /* 10 miliardi di tentativi al secondo, metà dello spazio in media */
      var s = Math.pow(2, bits - 1) / 1e10;
      if (s < 1) return 'meno di un secondo'; if (s < 3600) return C.num(Math.ceil(s / 60), 0) + ' minuti'; if (s < 86400 * 365) return C.num(Math.ceil(s / 86400), 0) + ' giorni';
      var y = s / (86400 * 365); return y > 1e9 ? 'miliardi di anni' : y > 1e6 ? C.num(Math.round(y / 1e6), 0) + ' milioni di anni' : C.num(Math.round(y), 0) + ' anni';
    };
    $('#f').addEventListener('change', gen2); $('#f').addEventListener('input', function (e) { if (e.target.id === 'len') { $('#lenv').textContent = $('#len').value; gen2(); } });
    $('#go').addEventListener('click', gen2); gen2();
  }
})();
