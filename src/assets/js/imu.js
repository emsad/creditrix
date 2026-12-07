/* Calcolo IMU 2026 (L. 160/2019, art. 1, commi 738-783).
   Fabbricati: rendita × 1,05 × moltiplicatore (c. 745). Terreni: reddito dominicale × 1,25 × 135 (c. 746). Aree: valore venale.
   Aliquote di base c. 748-754. Detrazione 200 € abitazione principale A/1, A/8, A/9 (c. 749).
   Riduzioni: 50% base storici/inagibili/comodato (c. 747), imposta al 75% canone concordato (c. 760), 50% pensionati esteri (L. 178/2020 c. 48).
   Mesi: conta il mese posseduto per più della metà dei giorni (c. 761). */
(function () {
  'use strict';
  var C = window.CX, $ = function (s) { return document.querySelector(s); };
  if (!$('#calc-imu')) return;
  var T = {
    altra: { m: 160, a: .86, c: '3918', n: 'Abitazione non principale (A, escluso A/10)' },
    pert: { m: 160, a: .86, c: '3918', n: 'Cantina, box, tettoia (C/2, C/6, C/7)' },
    lusso: { m: 160, a: .5, c: '3912', n: 'Abitazione principale di lusso (A/1, A/8, A/9)', det: 1 },
    princ: { m: 160, a: 0, c: '', n: 'Abitazione principale (non di lusso)', ex: 1 },
    uff: { m: 80, a: .86, c: '3918', n: 'Ufficio (A/10)' },
    neg: { m: 55, a: .86, c: '3918', n: 'Negozio (C/1)' },
    lab: { m: 140, a: .86, c: '3918', n: 'Laboratorio, palestra (B, C/3, C/4, C/5)' },
    d: { m: 65, a: .86, c: '3925', n: 'Capannone, albergo (gruppo D, escluso D/5)', D: 1 },
    d5: { m: 80, a: .86, c: '3925', n: 'Banca, assicurazione (D/5)', D: 1 },
    area: { m: 1, a: .86, c: '3916', n: 'Area fabbricabile', val: 1 },
    terr: { m: 135, a: .76, c: '3914', n: 'Terreno agricolo', terr: 1 }
  };
  var last = '', prevTipo = '';
  function setLabels(t) {
    var k = T[t];
    $('#l-ren').textContent = k.val ? 'Valore di mercato dell’area' : k.terr ? 'Reddito dominicale' : 'Rendita catastale';
    $('#h-ren').textContent = k.val ? 'Il valore venale al 1° gennaio. Molti Comuni pubblicano valori minimi di riferimento.' : k.terr ? 'Lo trovi nella visura catastale del terreno, non rivalutato.' : 'La trovi nella visura catastale, senza rivalutazione: il 5% lo aggiungo io.';
    if (t !== prevTipo) { $('#aliq').value = C.num(k.a, 2); prevTipo = t; }
    $('#p-aliq').hidden = !!k.ex;
  }
  function calc() {
    var t = $('#tipo').value, k = T[t]; setLabels(t);
    var ren = C.parse($('#ren').value), aliq = C.parse($('#aliq').value), q = C.parse($('#quota').value), mesi = parseInt($('#mesi').value, 10), rid = $('#rid').value;
    var out = function (msg) { $('#err').textContent = msg; $('#r-big').textContent = '–'; $('#rows').innerHTML = ''; $('#r-say').textContent = ''; last = ''; };
    if (k.ex) {
      $('#err').textContent = ''; $('#r-big').textContent = '0,00 €';
      $('#rows').innerHTML = '<dt class="tot">IMU dovuta</dt><dd>0,00 €</dd>';
      $('#r-say').textContent = 'L’abitazione principale non di lusso non paga l’IMU, e nemmeno le pertinenze: al massimo una per categoria tra C/2, C/6 e C/7. Serve che tu ci abbia residenza e dimora abituale.';
      last = 'IMU 2026 abitazione principale: non dovuta'; C.state({ tipo: t }); return;
    }
    if (!(ren > 0)) return out('Inserisci ' + (k.val ? 'il valore dell’area.' : k.terr ? 'il reddito dominicale.' : 'la rendita catastale.'));
    if (!(aliq >= 0) || aliq > 1.14) return out('Controlla l’aliquota: di solito è tra 0 e 1,06%, fino a 1,14% in pochi Comuni.');
    if (!(q > 0) || q > 100) return out('La quota di possesso va da 1 a 100%.');
    if (!(mesi >= 1 && mesi <= 12)) return out('I mesi di possesso vanno da 1 a 12.');
    $('#err').textContent = '';
    var base = k.val ? ren : k.terr ? ren * 1.25 * 135 : ren * 1.05 * k.m;
    var baseRid = (rid === 'storico' || rid === 'inagibile' || rid === 'comodato') ? base / 2 : base;
    var lordo = baseRid * aliq / 100 * q / 100 * mesi / 12;
    var det = k.det ? Math.min(lordo, 200 * mesi / 12) : 0, imp = lordo - det;
    if (rid === 'concordato') imp = imp * .75;
    if (rid === 'estero') imp = imp / 2;
    imp = C.round2(imp);
    var acc = C.round2(imp / 2), sal = C.round2(imp - acc);
    var R = [['', k.terr ? 'Reddito rivalutato del 25% × 135' : k.val ? 'Valore dell’area' : 'Rendita rivalutata del 5% × ' + k.m, C.eur(base)]];
    if (baseRid !== base) R.push(['', 'Base ridotta del 50%', C.eur(baseRid)]);
    R.push(['', 'Aliquota, quota e mesi', C.num(aliq, 2) + '%, ' + C.num(q, q % 1 ? 2 : 0) + '%, ' + mesi + (mesi === 1 ? ' mese' : ' mesi')]);
    if (det) R.push(['c2', 'Detrazione abitazione principale', '− ' + C.eur(det)]);
    if (rid === 'concordato') R.push(['c2', 'Canone concordato, paghi il 75%', '']);
    if (rid === 'estero') R.push(['c2', 'Pensionato estero, paghi il 50%', '']);
    R.push(['c1', 'Acconto entro il 16 giugno', C.eur(acc)], ['c1', 'Saldo entro il 16 dicembre', C.eur(sal)], ['tot', 'IMU dell’anno', C.eur(imp)]);
    $('#rows').innerHTML = R.map(function (r) { return '<dt class="' + r[0] + '">' + r[1] + '</dt><dd>' + r[2] + '</dd>'; }).join('');
    $('#r-big').textContent = C.eur(imp);
    var say = 'Nel modello F24 usi il codice tributo ' + k.c + (k.D ? ' per la quota dello Stato, lo 0,76%, e il 3930 per la parte in più che va al Comune' : '') + '. Nell’F24 ogni riga si arrotonda all’euro.';
    if (k.terr) say += ' I terreni di coltivatori diretti e imprenditori agricoli professionali iscritti alla previdenza agricola sono esenti.';
    if (imp > 0 && imp < 12) say += ' Sotto i 12 € l’anno, in molti Comuni l’IMU non si versa: controlla il regolamento del tuo.';
    if (k.D) { var stato = C.round2(baseRid * Math.min(aliq, .76) / 100 * q / 100 * mesi / 12 * (rid === 'concordato' ? .75 : rid === 'estero' ? .5 : 1)); say = 'Di cui ' + C.eur(stato) + ' allo Stato con il codice 3925 e ' + C.eur(Math.max(0, imp - stato)) + ' al Comune con il 3930. Nell’F24 ogni riga si arrotonda all’euro.'; }
    $('#r-say').textContent = say;
    last = 'IMU 2026 ' + k.n + ': ' + C.eur(imp) + ' (acconto ' + C.eur(acc) + ', saldo ' + C.eur(sal) + ')';
    C.state({ tipo: t, ren: $('#ren').value, aliq: $('#aliq').value, quota: $('#quota').value, mesi: $('#mesi').value, rid: rid !== 'no' ? rid : '' });
    C.next('E adesso?', [
      { t: 'Ravvedimento operoso', d: 'Se hai saltato l’acconto o il saldo', u: '/calcolo-ravvedimento-operoso/' },
      { t: 'Interessi legali', d: 'Tasso legale e interessi tra due date', u: '/calcolo-interessi-legali/' },
      { t: 'Scaglioni IRPEF', d: 'Le aliquote IRPEF del 2026', u: '/scaglioni-irpef/' }]);
  }
  $('#f').addEventListener('input', calc); $('#f').addEventListener('change', calc);
  $('#f').addEventListener('submit', function (e) { e.preventDefault(); });
  C.copyBtn($('#cp'), function () { return last; });
  var P = C.params();
  if (P.tipo && T[P.tipo]) { $('#tipo').value = P.tipo; setLabels(P.tipo); }
  ['ren', 'aliq', 'quota', 'mesi', 'rid'].forEach(function (id) { if (P[id]) $('#' + id).value = P[id]; });
  calc();
  window.CX.imu = { calc: calc, T: T };
})();
