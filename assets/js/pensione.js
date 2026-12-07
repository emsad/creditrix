/* Calcolo pensione: quando e quanto (stima contributiva in euro di oggi).
   Requisiti (L. 214/2011, L. 199/2025 c. 186-187, circolare INPS n. 28/2026): vecchiaia 67 anni (2026), 67a1m (2027), 67a3m (dal 2028) con 20 anni;
   anticipata 42a10m uomini / 41a10m donne (2026), +1 mese 2027, +3 mesi dal 2028, finestra 3 mesi;
   anticipata contributiva 64 anni e 20 di contributi (+1 / +3 mesi), importo almeno 3 volte l'assegno sociale (2,8 donne con 1 figlio, 2,6 con 2 o più).
   Coefficienti di trasformazione: D.D. 20/11/2024 (2025-2026) e D.D. 16/10/2026 (dal 2027). Assegno sociale 2026 546,24 €. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-pensione')) return;
  var K25 = [4.204, 4.308, 4.419, 4.536, 4.661, 4.795, 4.936, 5.088, 5.250, 5.423, 5.608, 5.808, 6.024, 6.258, 6.510],
    K27 = [4.153, 4.254, 4.361, 4.475, 4.596, 4.725, 4.863, 5.009, 5.166, 5.334, 5.514, 5.707, 5.914, 6.139, 6.382],
    AS = 546.24, ALIQ = .33, MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var sex = 'm', last = '';
  function inc(y) { return y <= 2026 ? 0 : y === 2027 ? 1 : 3; }
  function yr(t) { return Math.floor(t / 12); }
  function lab(t) { return MESI[t % 12] + ' ' + yr(t); }
  function am(n) { var a = Math.floor(n / 12), m = n % 12; return a + ' anni' + (m ? ' e ' + m + (m === 1 ? ' mese' : ' mesi') : ''); }
  function coeff(ageM, y) {
    var T = y <= 2026 ? K25 : K27, a = ageM / 12;
    if (a <= 57) return T[0]; if (a >= 71) return T[14];
    var i = Math.floor(a) - 57, f = a - Math.floor(a);
    return T[i] + (T[i + 1] - T[i]) * f;
  }
  function amount(contrM, ageM, y, ral) { return ral * ALIQ * contrM / 12 * coeff(ageM, y) / 100 / 13; }
  function calc() {
    var b = $('#nasc').value, ca = parseInt($('#ca').value, 10) || 0, cm = parseInt($('#cm').value, 10) || 0, ral = C.parse($('#ral').value) || 0;
    var post95 = $('#post95').checked, fig = parseInt($('#figli').value, 10) || 0;
    $('#p-figli').hidden = sex !== 'f';
    var err = function (m) { $('#err').textContent = m; $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b)) return err('Scegli la data di nascita.');
    var now = new Date(), nowT = now.getFullYear() * 12 + now.getMonth(), p = b.split('-'), bT = +p[0] * 12 + (+p[1] - 1);
    var age0 = nowT - bT;
    if (age0 < 15 * 12 || age0 > 75 * 12) return err('Controlla la data di nascita: il calcolo vale tra 15 e 75 anni.');
    var C0 = ca * 12 + cm;
    if (C0 < 0 || C0 > age0 - 12 * 14) return err('Controlla gli anni di contributi: sono più di quelli possibili alla tua età.');
    $('#err').textContent = '';
    var V = null, A = null, Q = null, V71 = null;
    for (var t = nowT; t < nowT + 12 * 60; t++) {
      var y = yr(t), age = t - bT, cont = C0 + (t - nowT), i = inc(y);
      if (!V && age >= 804 + i && cont >= 240) V = { t: t + 1, age: age, cont: cont };
      if (!V71 && post95 && age >= 852 + i && cont >= 60) V71 = { t: t + 1, age: age, cont: cont };
      if (!A && cont >= (sex === 'm' ? 514 : 502) + i) A = { t: t + 4, age: age + 3, cont: cont };
      if (!Q && post95 && age >= 768 + i && cont >= 240 + i) {
        var mult = sex === 'f' ? (fig >= 2 ? 2.6 : fig === 1 ? 2.8 : 3) : 3;
        if (ral > 0 && amount(cont, age, y, ral) >= mult * AS) Q = { t: t + 4, age: age + 3, cont: cont, mult: mult };
      }
      if (V && A && (Q || !post95 || age > 852)) break;
    }
    if (V && post95 && ral > 0 && amount(V.cont, V.age, yr(V.t), ral) < AS) V = null;
    if (!V && V71 && (!A || V71.t < A.t)) V = V71;
    var opts = [];
    if (V) opts.push(['Pensione di vecchiaia', V]);
    if (A && (!V || A.t < V.t)) opts.push(['Pensione anticipata', A]);
    if (Q && (!V || Q.t < V.t) && (!A || Q.t < A.t)) opts.push(['Anticipata contributiva', Q]);
    if (!opts.length) return err('Con questi dati non trovo un’uscita nei prossimi 60 anni.');
    opts.sort(function (a, b) { return a[1].t - b[1].t; });
    var first = opts[0][1], R = [];
    function short(n) { var a = Math.floor(n / 12), m = n % 12; return a + (m ? 'a ' + m + 'm' : ' anni'); }
    opts.forEach(function (o, k) {
      var x = o[1];
      R.push([k === 0 ? 'c1' : 'c2', o[0], lab(x.t)]);
      R.push(['', 'Età e contributi', short(x.age) + ' · ' + short(x.cont)]);
      if (ral > 0) R.push(['', 'Assegno lordo stimato', C.eur(amount(x.cont, x.age, yr(x.t), ral)) + '/mese']);
    });
    if (ral > 0) {
      var m = amount(first.cont, first.age, yr(first.t), ral);
      R.push(['tot', 'Rispetto allo stipendio', C.num(m * 13 / ral * 100, 0) + '%']);
    }
    $('#rows').innerHTML = R.map(function (r) { return '<dt class="' + r[0] + '">' + r[1] + '</dt><dd>' + r[2] + '</dd>'; }).join('');
    $('#r-big').textContent = lab(first.t);
    var say = 'Ipotizzo che tu lavori senza interruzioni da oggi alla pensione con lo stesso stipendio. L’assegno è una stima con il sistema contributivo, in euro di oggi, su 13 mensilità.';
    if (!post95) say += ' Se hai contributi prima del 1996 una parte della pensione si calcola con il retributivo e di solito l’assegno è più alto.';
    if (yr(first.t) >= 2029) say += ' Dal 2029 i requisiti possono crescere ancora con la speranza di vita.';
    $('#r-say').textContent = say;
    last = 'Pensione: prima uscita ' + lab(first.t) + ' (' + opts[0][0].toLowerCase() + ')' + (ral > 0 ? ', assegno stimato ' + C.eur(amount(first.cont, first.age, yr(first.t), ral)) + ' lordi al mese' : '');
    C.state({ nascita: b, sesso: sex, anni: ca, mesi: cm || '', ral: $('#ral').value, dal96: post95 ? 1 : '', figli: sex === 'f' && fig ? fig : '' });
    C.next('E adesso?', [
      { t: 'Calcolo TFR', d: 'Quanto ti spetta a fine lavoro', u: '/calcolo-tfr/' },
      { t: 'Stipendio netto', d: 'Dal lordo al netto in busta paga', u: '/calcolo-stipendio-netto/' },
      { t: 'Calcolo interessi', d: 'Quanto può crescere un risparmio', u: '/calcolo-interessi/' }]);
  }
  C.group($('#sex'), function (v) { sex = v; calc(); });
  $('#f').addEventListener('input', calc); $('#f').addEventListener('change', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (P.nascita) $('#nasc').value = P.nascita;
  if (P.sesso === 'f') $('#sex [data-v=f]').click();
  if (P.anni) $('#ca').value = P.anni; if (P.mesi) $('#cm').value = P.mesi;
  if (P.ral) $('#ral').value = P.ral;
  if (P.dal96) $('#post95').checked = true; else if (P.nascita) $('#post95').checked = false;
  if (P.figli) $('#figli').value = P.figli;
  calc();
  window.CX.pensione = { calc: calc, coeff: coeff };
})();
