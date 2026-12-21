/* Ravvedimento operoso per omesso o tardivo versamento (art. 13 D.Lgs. 472/1997, art. 13 D.Lgs. 471/1997).
   Violazioni dal 1° settembre 2024 (D.Lgs. 87/2024): sanzione 25%, metà entro 90 giorni, 1/15 per giorno entro 14 giorni.
   Riduzioni: 1/10 entro 30 giorni, 1/9 entro 90, 1/8 entro il termine della dichiarazione dell'anno della violazione, 1/7 oltre.
   Effettive: 0,0833% al giorno fino a 14, 1,25%, 1,3889%, 3,125%, 3,5714%.
   Violazioni fino al 31 agosto 2024: sanzione 30%: 0,1% al giorno fino a 14, 1,5%, 1,6667%, 3,75%, 4,2857% (entro la dichiarazione dell'anno dopo), 5%.
   Interessi al tasso legale giorno per giorno, dal giorno dopo la scadenza al giorno del pagamento, su 365.
   Controllato il 6 dicembre 2026 su fiscoetasse.com e informazionefiscale.it. Aggiornare il tasso legale ogni dicembre. */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-rv')) return;
  var DAY = 864e5, last = '';
  var LEGAL = [['2015-01-01', 0.5], ['2016-01-01', 0.2], ['2017-01-01', 0.1], ['2018-01-01', 0.3], ['2019-01-01', 0.8], ['2020-01-01', 0.05],
    ['2021-01-01', 0.01], ['2022-01-01', 1.25], ['2023-01-01', 5], ['2024-01-01', 2.5], ['2025-01-01', 2], ['2026-01-01', 1.6], ['2027-01-01', 3.4]];
  var DECL = { red: [9, 31, 'il 31 ottobre'], iva: [3, 30, 'il 30 aprile'], imu: [5, 30, 'il 30 giugno'] };
  var REFORM = Date.UTC(2024, 8, 1);
  function d(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function fmt(t) { var x = new Date(t); return ('0' + x.getUTCDate()).slice(-2) + '/' + ('0' + (x.getUTCMonth() + 1)).slice(-2) + '/' + x.getUTCFullYear(); }
  function rateAt(t) { var r = 0; for (var i = 0; i < LEGAL.length; i++) if (d(LEGAL[i][0]) <= t) r = LEGAL[i][1]; return r; }
  function pct(x) { return (Math.round(x * 10000) / 10000).toLocaleString('it-IT', { maximumFractionDigits: 4 }) + '%'; }

  /* percentuale di sanzione e descrizione della fascia */
  function sanction(scad, pay, decl) {
    var days = Math.round((pay - scad) / DAY), y = new Date(scad).getUTCFullYear();
    var dl1 = Date.UTC(y + 1, DECL[decl][0], DECL[decl][1]), dl2 = Date.UTC(y + 2, DECL[decl][0], DECL[decl][1]);
    var nw = scad >= REFORM, base = nw ? 25 : 30, half = base / 2;
    if (days <= 14) return { p: half / 15 * days / 10, f: 'Ravvedimento sprint, ' + days + (days === 1 ? ' giorno' : ' giorni') + ' di ritardo', days: days, nw: nw };
    if (days <= 30) return { p: half / 10, f: 'Entro 30 giorni, sanzione ridotta a 1/10', days: days, nw: nw };
    if (days <= 90) return { p: half / 9, f: 'Entro 90 giorni, sanzione ridotta a 1/9', days: days, nw: nw };
    if (pay <= dl1) return { p: base / 8, f: 'Entro la dichiarazione dell’anno, sanzione ridotta a 1/8', days: days, nw: nw };
    if (nw) return { p: base / 7, f: 'Oltre la dichiarazione dell’anno, sanzione ridotta a 1/7', days: days, nw: nw };
    if (pay <= dl2) return { p: base / 7, f: 'Entro la dichiarazione dell’anno dopo, sanzione ridotta a 1/7', days: days, nw: nw };
    return { p: base / 6, f: 'Oltre la dichiarazione dell’anno dopo, sanzione ridotta a 1/6', days: days, nw: nw };
  }
  function interest(amt, scad, pay) {
    var tot = 0, segs = [], cur = null;
    for (var t = scad + DAY; t <= pay; t += DAY) {
      var r = rateAt(t);
      if (!cur || cur.r !== r) { cur = { r: r, from: t, days: 0, it: 0 }; segs.push(cur); }
      cur.days++; cur.it += amt * r / 100 / 365; tot += amt * r / 100 / 365;
    }
    return { tot: tot, segs: segs };
  }
  function compute(amt, scad, pay, decl) {
    var s = sanction(scad, pay, decl), i = interest(amt, scad, pay);
    var sa = C.round2(amt * s.p / 100), ia = C.round2(i.tot);
    return { s: s, sa: sa, ia: ia, segs: i.segs, tot: C.round2(amt + sa + ia) };
  }

  function fail(m) { $('#err').textContent = m; $('#amt-f').classList.toggle('bad', !!m && /importo/.test(m)); if (m) { $('#r-big').textContent = '–'; last = ''; } }
  function calc() {
    var amt = C.parse($('#amt').value), s1 = $('#scad').value, s2 = $('#pay').value, decl = $('#decl').value;
    if (!isFinite(amt) || amt <= 0 || amt > 1e9) return fail('Scrivi l’importo non versato, per esempio 1.000.');
    if (!s1 || !s2) return fail('Scegli la data di scadenza e quella del pagamento.');
    var a = d(s1), b = d(s2);
    if (a < d('2015-01-01')) return fail('Calcolo i ravvedimenti con scadenza dal 2015 in poi.');
    if (b <= a) return fail('La data del pagamento deve essere successiva alla scadenza.');
    fail('');
    var x = compute(amt, a, b, decl);
    $('#r-big').textContent = C.eur(x.tot);
    $('#rows').innerHTML = [['c1', 'Imposta non versata', amt], ['c3', 'Sanzione ridotta ' + pct(x.s.p), x.sa], ['c2', 'Interessi legali', x.ia], ['tot', 'Totale da versare', x.tot]]
      .map(function (r) { return '<dt class="' + r[0] + '">' + r[1] + '</dt><dd>' + C.eur(r[2]) + '</dd>'; }).join('');
    var all = amt + x.sa + x.ia;
    $('#b1').style.width = amt / all * 100 + '%'; $('#b3').style.width = x.sa / all * 100 + '%'; $('#b2').style.width = x.ia / all * 100 + '%';
    $('#r-say').textContent = x.s.f + '. Dal ' + fmt(a) + ' al ' + fmt(b) + ' sono ' + x.s.days.toLocaleString('it-IT') + ' giorni: oltre all’imposta versi ' + C.eur(x.sa) + ' di sanzione e ' + C.eur(x.ia) + ' di interessi.';
    var n = [];
    if (!x.s.nw) n.push('La scadenza è prima del 1° settembre 2024, quindi applico le regole precedenti con sanzione base del 30%.');
    if (x.segs.length > 1) n.push('Interessi calcolati su ' + x.segs.length + ' tratti: ' + x.segs.map(function (g) { return g.days + ' gg al ' + pct(g.r); }).join(', ') + '.');
    n.push('Nell’F24 l’imposta va con il suo codice tributo, sanzione e interessi con i codici dedicati. Per l’IVA gli interessi si sommano all’imposta.');
    $('#r-note').textContent = n.join(' ');
    C.next('Prima di pagare controlla bene date e importi.', [
      { t: 'Quanti giorni di ritardo?', d: 'Conta i giorni esatti tra due date', u: '/calcolo-giorni-tra-date/' + C.q({ dal: s1, al: s2 }) },
      { t: 'Interessi legali su un altro periodo', d: 'Con i tassi dal 1942 a oggi', u: '/calcolo-interessi-legali/' + C.q({ capitale: $('#amt').value.trim(), dal: s1, al: s2 }) },
      { t: 'Quanto pagherò di tasse l’anno prossimo?', d: 'Forfettario o ordinario a confronto', u: '/calcolo-tasse-partita-iva/' }]);
    last = 'Imposta ' + C.eur(amt) + ' · scadenza ' + fmt(a) + ' · pagamento ' + fmt(b) + ' · sanzione ' + pct(x.s.p) + ' ' + C.eur(x.sa) + ' · interessi ' + C.eur(x.ia) + ' · totale ' + C.eur(x.tot);
    C.state({ importo: $('#amt').value.trim(), scadenza: s1, pagamento: s2, tributo: decl === 'red' ? '' : decl });
  }

  var now = new Date(); $('#pay').value = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
  var P = C.params();
  if (P.importo) $('#amt').value = P.importo;
  if (P.scadenza) $('#scad').value = P.scadenza;
  if (P.pagamento) $('#pay').value = P.pagamento;
  if (P.tributo && DECL[P.tributo]) $('#decl').value = P.tributo;
  ['#amt', '#scad', '#pay', '#decl'].forEach(function (s) { $(s).addEventListener('input', calc); $(s).addEventListener('change', calc); });
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  calc();
  window.CX.ravv = { compute: compute, sanction: sanction };
})();
