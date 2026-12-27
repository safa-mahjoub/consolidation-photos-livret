const assert = require('assert'), C = require('../src/calendrier.js'), A = require('../src/analyse.js');
{ /* repères publiés du calendrier d'Oumm al-Qoura : 1er mouharram 1446 = 7 juillet 2024, 1er ramadan 1446 = 1er mars 2025, 1er mouharram 1447 = 26 juin 2025 */
  assert.deepStrictEqual(C.hegire(20240707), { a: 1446, m: 1, j: 1 }); assert.strictEqual(C.civil(1446, 9, 1), 20250301); assert.strictEqual(C.civil(1447, 1, 1), 20250626);
  assert.strictEqual(C.finAnnee(20240707), 20250625); assert.strictEqual(C.debutAnnee(20250625), 20240707);
  console.log('ok  Calendrier lunaire : repères publiés'); }
{ let n = 0; for (let d = 20200101; d < 20300101; d = C.jour(d, 7)) { const au = C.finAnnee(d), j = C.jours(d, au); assert.ok(j >= 353 && j <= 356, d + ' ' + j); assert.strictEqual(C.nature(j), 'lun'); const du = C.debutAnnee(d), k = C.jours(du, d); assert.ok(k >= 353 && k <= 356, d + ' ' + k); n++; }
  assert.strictEqual(C.nature(365), 'sol'); assert.strictEqual(C.nature(366), 'sol'); assert.strictEqual(C.nature(181), 'autre');
  console.log('ok  Année lunaire de 354 ou 355 jours à toute date (' + n + ' dates)'); }
{ const e = (d, c, db, cr, an) => ({ d, c, a: '', cl: '', ty: '', j: an ? 'AN' : 'BQ', db, cr, an: !!an });
  const ds = { kind: 'journal', dmin: 20250101, dmax: 20251231, entries: [e(20250101, '512', 1000, 0, 1), e(20250115, '512', 500, 0), e(20250310, '512', 0, 1200), e(20250601, '512', 2000, 0)] };
  const cat = () => 'LIQ', a = A.serie(ds, 20251231, cat, {}, null), b = A.serie(ds, 20251231, cat, {}, null, 20250201), c = A.serie(ds, 20251231, cat, {}, null, 20240601);
  assert.strictEqual(a.ouverture, 1000); assert.strictEqual(b.ouverture, 1500); assert.strictEqual(b.debut, 20250201); assert.strictEqual(b.mois.length, 11); assert.strictEqual(a.mois.length, 12); assert.strictEqual(b.fin, a.fin);
  assert.deepStrictEqual(JSON.stringify(c), JSON.stringify(a)); const h = A.hawl(b, 1000); assert.strictEqual(h.jours, C.jours(20250201, 20251231)); assert.strictEqual(h.sous[0].du, 20250310);
  console.log('ok  Suivi du seuil : borné au début de la période, même fortune à la fin'); }
