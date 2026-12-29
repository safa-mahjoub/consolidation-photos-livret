const assert = require('assert');
const fs = require('fs');
const FEC = require('../src/fec.js'), Z = require('../src/zakat.js');
/* les cas chiffrés de la méthode sont donnés avec l'or à 50 le gramme et l'argent à 0,60 : le moteur, lui, n'a plus de prix par défaut */
Object.assign(Z.DEFAULTS, { prixOr: 50, prixArgent: 0.6 });
const eq = (a, b, m) => { assert.ok(Math.abs(a - b) < 0.005, `${m}: obtenu ${a}, attendu ${b}`); console.log('ok  ', m, a); };

// 1. FEC d'exemple = cas pratique 3.10.1 du livre (p. 178-180)
const fec = FEC.parse(FEC.decode(fs.readFileSync(__dirname + '/../build/sample_fec.txt')));
assert.strictEqual(fec.ecart, 0); assert.ok(fec.hasAN);
const cls0 = Z.classify(FEC.balances(fec.entries, fec.dmax)), { rows, resultat } = cls0;
const det = Z.detect(cls0);
eq(det.coef * 72000 - 72000, det.complementStocks, 'Estimation du complément de stocks'); eq(det.partCT, 10000, 'Capital d’emprunt remboursé sur la période'); eq(det.interetsCharges, 2450, 'Charges d’intérêts');
const r = Z.compute(rows, { associes: [{ nom: 'A', pct: 40, fpz: 3000 }, { nom: 'B', pct: 60, fpz: 6000 }] });
eq(r.t.LIQ, 55000, 'Liquidités'); eq(r.t.CRE, 16000, 'Créances'); eq(r.t.STK, 72000, 'Stocks (obsolescents retranchés)');
eq(r.dctBilan, 9300, 'Total des DCT'); eq(r.fcz, 133700, 'FCZ'); eq(r.interetsAPayer, 350, 'Intérêts à payer');
eq(r.fczCorrigee, 134050, 'FCZ corrigée'); eq(r.zakat, 3351.25, 'Zakât 2,5 %');
eq(r.associes[0].part, 53620, 'Part de A'); eq(r.associes[0].zakatPart, 1340.50, 'Zakât part A'); eq(r.associes[0].zakatTotale, 1415.50, 'Zakât totale A');
eq(r.associes[1].part, 80430, 'Part de B'); eq(r.associes[1].zakatPart, 2010.75, 'Zakât part B'); eq(r.associes[1].zakatTotale, 2160.75, 'Zakât totale B');
eq(r.nisab, 4250, 'Seuil 85 g à 50/g');
console.log('    détection :', JSON.stringify(det), '| résultat comptable', resultat);
// bilan équilibré : actif – passif = résultat
const actif = rows.filter(x => Z.CATS[x.cat].sens === 1).reduce((s, x) => s + x.solde, 0), passif = -rows.filter(x => Z.CATS[x.cat].sens === -1).reduce((s, x) => s + x.solde, 0);
eq(actif - passif, resultat, 'Actif – passif = résultat');

// 2. Bilans du livre saisis en soldes
const bal = list => list.map(([compte, solde, aux]) => ({ compte, lib: '', aux: aux || '', solde }));
// p. 206 : bilan final avec créances perdues et intérêts à payer
let x = Z.compute(Z.classify(bal([['512000', 280000], ['411000', 90000, 'C1'], ['215000', 150000], ['401000', -60000, 'F1'], ['164000', -350000], ['101000', -110000]])).rows, { creancesPerdues: 15000, interetsAutres: 2000 });
eq(x.actifsCirculants, 370000, 'p.206 Actifs circulants'); eq(x.fcz, 295000, 'p.206 FZE après créances perdues'); eq(x.fczCorrigee, 297000, 'p.206 FZE corrigée'); eq(x.zakat, 7425, 'p.206 Zakât');
// p. 204 : location de véhicules, bilan final
x = Z.compute(Z.classify(bal([['512000', 95000], ['411000', 30000, 'C1'], ['218200', 56750], ['401000', -21750, 'F1'], ['164000', -70000], ['101000', -90000]])).rows);
eq(x.fcz, 103250, 'p.204 FCZ'); eq(x.zakat, 2581.25, 'p.204 Zakât sur FCZ');
// p. 181 : boulangerie (matières premières et ingrédients au prix de revient, emballage commun et nettoyage exclus)
x = Z.compute(Z.classify(bal([['512000', 56000], ['411000', 6000, 'C1'], ['310000', 12000], ['321000', 2000], ['326000', 700], ['322200', 300], ['401000', -12000, 'F1']])).rows);
eq(x.t.STK, 14000, 'p.181 Stock total'); eq(x.fcz, 64000, 'p.181 FCZ'); eq(x.zakat, 1600, 'p.181 Zakât');
// p. 218 : vétérinaire par le bilan
x = Z.compute(Z.classify(bal([['512000', 188000], ['411000', 101000, 'C1'], ['370000', 20000], ['401000', -79000, 'F1']])).rows);
eq(x.fcz, 230000, 'p.218 Fortune totale zakatable'); eq(x.zakat, 5750, 'p.218 Zakât');
// p. 218 : cabinet de trois avocats, quotes-parts
x = Z.compute(Z.classify(bal([['512000', 730000], ['411000', 110000, 'C1'], ['401000', -80000, 'F1']])).rows, { associes: [{ nom: 'A', pct: 50 }, { nom: 'B', pct: 25 }, { nom: 'C', pct: 25 }] });
eq(x.fcz, 760000, 'p.218 FCZ cabinet'); eq(x.zakat, 19000, 'p.218 Zakât cabinet'); eq(x.associes[0].zakatPart, 9500, 'p.218 A 50 %'); eq(x.associes[1].zakatPart, 4750, 'p.218 B 25 %');
// p. 162 : intérêts reçus retranchés
x = Z.compute(Z.classify(bal([['512000', 14000]])).rows, { interetsRecus: 120 });
eq(x.fczCorrigee, 13880, 'p.162 Fortune après intérêts reçus'); eq(x.zakat, 347, 'p.162 Zakât');

// 3. Règles de classement
const cat = (c, s) => Z.classify(bal([[c, s, '']])).rows[0].cat;
assert.strictEqual(cat('411000', -500), 'DCT'); assert.strictEqual(cat('401000', 500), 'CRE'); assert.strictEqual(cat('512000', -500), 'DCT');
assert.strictEqual(cat('168800', -50), 'INT'); assert.strictEqual(cat('164000', -50), 'DLT'); assert.strictEqual(cat('455100', -50), 'DLT');
assert.strictEqual(cat('261000', 50), 'TLT'); assert.strictEqual(cat('506000', 50), 'CRE'); assert.strictEqual(cat('503000', 50), 'TIT'); assert.strictEqual(cat('275000', 50), 'IMF'); assert.strictEqual(cat('272000', 50), 'CRE'); assert.strictEqual(cat('503000', 50), 'TIT'); assert.strictEqual(cat('445660', 50), 'CRE');
assert.strictEqual(cat('491000', -50), 'NZ'); assert.strictEqual(cat('496000', -50), 'CRE'); assert.strictEqual(cat('151000', -50), 'CP'); assert.strictEqual(cat('486000', 50), 'CRE'); assert.strictEqual(cat('487000', -50), 'DCT'); assert.strictEqual(cat('457000', -50), 'NZ'); assert.strictEqual(cat('471000', 50), 'NZ');
// seuil : sous le niṣâb, zakât non due pour l'entité seule, mais due si la part + fortune privée de l'associé le dépasse
x = Z.compute(Z.classify(bal([['512000', 3400]])).rows, { associes: [{ nom: 'A', pct: 100, fpz: 10600 }, { nom: 'B', pct: 0, fpz: 0 }] });
eq(x.zakat, 0, 'Sous le seuil : zakât entité'); eq(x.associes[0].zakatTotale, 350, 'p.161 Regroupement 3 400 + 10 600');
// surclassement manuel
x = Z.classify(bal([['326000', 700]]), { '326000|D': 'STK' }); assert.strictEqual(x.rows[0].cat, 'STK'); assert.ok(x.rows[0].modifie);
// 4. Chapitre 5 (sociétés)
// p. 285, note 152 : 500 actions LT à 30 → valeur 15 000, valeur contributive 7 500
x = Z.compute(Z.classify(bal([['261000', 15000]])).rows);
eq(x.titresLT, 7500, 'p.285 Titres LT à 50 %'); eq(x.fcz, 7500, 'p.285 FZE avec titres LT');
// p. 284-286 : FZE = AC + Titres LT – DCT ; actifs et passifs transitoires ; dividendes à payer et provisions non déduits
x = Z.compute(Z.classify(bal([['512000', 100000], ['411000', 40000, 'C1'], ['370000', 30000], ['503000', 5000], ['261000', 20000], ['486000', 2000], ['272000', 3000],
  ['401000', -25000, 'F1'], ['487000', -1500], ['457000', -8000], ['151000', -4000], ['164000', -90000], ['215000', 60000], ['101000', -131500]])).rows);
eq(x.actifsCirculants, 180000, 'chap.5 Actifs circulants (créances y c. obligations et actifs transitoires)'); eq(x.titresLT, 10000, 'chap.5 Titres LT'); eq(x.dctBilan, 26500, 'chap.5 DCT y c. passifs transitoires');
eq(x.fcz, 163500, 'chap.5 FZE'); eq(x.zakat, 4087.5, 'chap.5 Zakât');
// p. 282 : seuil 4 000, FZE 9 000, trois copropriétaires à parts égales → zakât due par chacun sur sa quote-part de 3 000
x = Z.compute(Z.classify(bal([['512000', 9000]])).rows, { prixOr: 4000 / 85, associes: [{ nom: 'A', pct: 100 / 3 }, { nom: 'B', pct: 100 / 3 }, { nom: 'C', pct: 100 / 3 }] });
eq(x.nisab, 4000, 'p.282 Seuil'); eq(x.associes[0].part, 3000, 'p.282 Quote-part'); eq(x.associes[0].zakatPart, 75, 'p.282 Zakât due malgré une part sous le seuil');
// p. 283 : un actionnaire non musulman n'a pas de zakât à donner, le calcul reste le même
x = Z.compute(Z.classify(bal([['512000', 100000]])).rows, { associes: [{ nom: 'A', pct: 60 }, { nom: 'B', pct: 40, concerne: false }] });
eq(x.zakat, 2500, 'p.283 Zakât calculée sur toute la FZE'); eq(x.zakatDue, 1500, 'p.283 Zakât due par les seuls redevables'); eq(x.associes[1].zakatPart, 0, 'p.283 Associé non redevable');
// 5. Chapitre 5, cas pratiques (p. 295-302)
// p. 295 : société de capitaux (milliers de dollars)
x = Z.compute(Z.classify(bal([['512000', 3159318], ['215000', 983060], ['401000', -1681850, 'F1'], ['164000', -198739], ['101000', -2261789]])).rows);
eq(x.fcz, 1477468, 'p.295 FZE'); eq(x.zakat, 36936.70, 'p.295 Zakât'); eq(x.totalBilan, 4142378, 'p.295 Total du bilan'); eq(Math.round(x.ratioBilan * 1000) / 10, 35.7, 'p.295 Ratio FZE / bilan (%)');
// p. 299 : petite entreprise individuelle
const pme = Z.classify(bal([['530000', 25000], ['514000', 60000], ['512000', 90000], ['411000', 36000, 'C1'], ['467000', 23000], ['370000', 120000], ['401000', -50000, 'F1'], ['421000', -40000], ['164000', -260000], ['215000', 200000], ['101000', -204000]])).rows;
x = Z.compute(pme, { associes: [{ nom: 'P', pct: 100, fpz: 50000 }] });
eq(x.actifsCirculants, 354000, 'p.299 Actifs circulants'); eq(x.dctBilan, 90000, 'p.299 DCT'); eq(x.fcz, 264000, 'p.299 FZE'); eq(x.totalBilan, 554000, 'p.299 Total du bilan'); eq(x.associes[0].total, 314000, 'p.299 Total fortune zakatable'); eq(x.associes[0].zakatTotale, 7850, 'p.299 Zakât');
// p. 300 : corrections (créances perdues, stocks invendus, intérêts reçus et payés)
const corr = { creancesPerdues: 2000, stocksInvendus: 2500, interetsRecus: 200, interetsAutres: 1200 };
x = Z.compute(pme, Object.assign({ associes: [{ nom: 'P', pct: 100, fpz: 50000 }] }, corr));
eq(x.fcz, 259500, 'p.300 FZE'); eq(x.fczCorrigee, 260500, 'p.300 FZE corrigée'); eq(x.associes[0].total, 310500, 'p.300 Total fortune zakatable'); eq(x.associes[0].zakatTotale, 7762.5, 'p.300 Zakât');
// p. 300 : année solaire pour l'entreprise seulement, fortune privée à 2,5 %
x = Z.compute(pme, Object.assign({ taux: Z.TAUX_SOLAIRE, associes: [{ nom: 'P', pct: 100, fpz: 48600 }] }, corr));
eq(x.zakat, 6715.69, 'p.300 Zakât à 2,578 %'); eq(x.associes[0].zakatTotale, 6715.69 + 1215, 'p.300 Entreprise à 2,578 % + fortune privée à 2,5 %');
// p. 300 : trois copropriétaires dont un non musulman
x = Z.compute(pme, Object.assign({ associes: [{ nom: 'A', pct: 30, concerne: false }, { nom: 'B', pct: 30 }, { nom: 'C', pct: 40 }] }, corr));
eq(x.associes[0].part, 78150, 'p.300 Part de A'); eq(x.associes[0].zakatPart, 0, 'p.300 A non redevable'); eq(x.associes[1].zakatPart, 1953.75, 'p.300 Zakât de B'); eq(x.associes[2].part, 104200, 'p.300 Part de C'); eq(x.associes[2].zakatPart, 2605, 'p.300 Zakât de C'); eq(x.zakatDue, 4558.75, 'p.300 Total versé par la société');
// p. 302 : société de transport (le livre imprime FZE = 5 050 000 mais AC – DCT = 5 000 000 et sa zakât de 125 000 en découle)
x = Z.compute(Z.classify(bal([['512000', 4500000], ['411000', 400000, 'C1'], ['322000', 600000], ['218200', 4000000], ['213000', 3000000], ['401000', -500000, 'F1'], ['164000', -3000000], ['101000', -9000000]]), { '322000|D': 'STK' }).rows);
eq(x.actifsCirculants, 5500000, 'p.302 Actifs circulants'); eq(x.fcz, 5000000, 'p.302 FZE'); eq(x.zakat, 125000, 'p.302 Zakât totale');
// 6. Chapitre 4, p. 233 : critères de licéité (30 % / 50 % / 10 %)
const lr = Z.classify(bal([['512000', 40500], ['411000', 30000, 'C1'], ['272000', 10000], ['215000', 119500], ['164000', -40000], ['401000', -20000, 'F1'], ['101000', -139500], ['768000', -500]]));
const lic = Z.licite(lr, 10000);
eq(lic.bilan, 200000, 'p.233 Total du bilan'); eq(lic.q1, 0.25, 'p.233 Créances et dettes portant intérêt / bilan'); eq(lic.q2, 100500 / 200000, 'p.233 Liquidités et dettes / bilan'); eq(lic.q2b, 80500 / 200000, 'p.233 Liquidités et créances / bilan'); eq(lic.q3, 0.05, 'p.233 Produits financiers / résultat');
assert.strictEqual(Z.licite(lr, -100).q3, null); eq(Z.licite(lr).q3, 1, 'Résultat pris dans la comptabilité à défaut');
// 7. Fortune privée zakatable (chap. 2, p. 95 ; exemples chap. 3, p. 160 et 203)
eq(Z.fpz({ eco: 12400, or: 0, cre: 5800, det: 7600 }), 10600, 'p.160 Fortune privée zakatable');
eq(Z.fpz({ eco: 8000, cre: 3000, det: 8000 }), 3000, 'p.203 Fortune privée zakatable');
eq(Z.fpz({ eco: 1000, or: 500, cre: 200, tct: 300, tlt: 400, det: 2900 }), -500, 'Fortune privée négative (comptée pour zéro dans le tableau)');
// 8. Chapitre 2, p. 110-123 : or et argent, seuils, cahier pratique
eq(Z.metal({ orG: 30, orK: 18 }).orPur, 22.5, 'p.112 30 g à 18 carats'); eq(Z.metal({ orG: 30, orK: 14 }).orPur, 17.5, 'p.112 30 g à 14 carats');
for (const [k, pur, val, zak] of [[24, 150, 7500, 187.5], [21, 131.25, 6562.5, 164.06], [18, 112.5, 5625, 140.63], [14, 87.5, 4375, 109.38]]) {
  const m = Z.metal({ orG: 150, orK: k }, { prixOr: 50 });
  eq(m.orPur, pur, `p.112 150 g à ${k} carats : or pur`); eq(m.orVal, val, `p.112 150 g à ${k} carats : valeur`); eq(Z.r2(m.orVal / 40), zak, `p.112 150 g à ${k} carats : zakât`);
}
for (const [t, pur, val, zak] of [[958, 766.4, 459.84, 11.5], [925, 740, 444, 11.1], [800, 640, 384, 9.6]]) {
  const m = Z.metal({ agG: 800, agT: t }, { prixArgent: 0.6 });
  eq(m.agPur, pur, `p.113 800 g au titre ${t} : argent pur`); eq(m.agVal, val, `p.113 800 g au titre ${t} : valeur`); eq(Z.r2(m.agVal / 40), zak, `p.113 800 g au titre ${t} : zakât`);
}
eq(Z.fpz({ eco: 1000, orG: 150, orK: 18, agG: 800, agT: 925, det: 69 }, { prixOr: 50, prixArgent: 0.6 }), 7000, 'Fortune privée avec or et argent au poids');
eq(Z.compute([], { prixOr: 54 }).nisab, 4590, 'p.116 Seuil or à 54 €/g'); eq(Z.compute([], { baseNisab: 'argent', prixArgent: 0.67 }).nisab, 398.65, 'p.116 Seuil argent à 0,67 €/g');
eq(Z.compute([], { associes: [{ nom: 'X', pct: 100, fpz: 3950 }] }).associes[0].zakatTotale, 0, 'p.123 Cas 1a : 3 950 sous le seuil');
eq(Z.compute([], { associes: [{ nom: 'X', pct: 100, fpz: 5000 }] }).associes[0].zakatTotale, 125, 'p.123 Cas 1b : 5 000');
// 9. Chapitre 2, p. 127-141 : intérêts des dettes privées, biens acquis
eq(Z.fpz({ eco: 18600, cre: 2900, det: 22500 }), -1000, 'p.127 Annuité entière en dette : fortune privée');
eq(Z.compute([], { associes: [{ nom: 'X', pct: 100, fpz: Math.max(0, Z.fpz({ eco: 18600, cre: 2900, det: 22500 })) }] }).associes[0].zakatTotale, 0, 'p.127 Pas de zakât');
eq(Z.fpz({ eco: 18600, cre: 2900, det: 12500 }), 9000, 'p.127 Remboursement seul en dette');
eq(Z.fpz({ eco: 18600, cre: 2900, det: 22500, ipay: 10000 }), 9000, 'p.128 FZP corrigée = –1 000 + 10 000');
eq(Z.compute([], { associes: [{ nom: 'X', pct: 100, fpz: 9000 }] }).associes[0].zakatTotale, 225, 'p.127 Zakât 2,5 %');
eq(Z.fpz({ eco: 14000, irec: 120 }), 13880, 'p.128 Intérêts reçus retranchés');
// même règle pour l'entreprise : emprunt de 250 000 non déduit, seule l'annuité en capital (12 500) l'est
x = Z.compute(Z.classify(bal([['512000', 18600], ['411000', 2900, 'C1'], ['164000', -250000], ['215000', 228500]])).rows, { partCT: 12500 });
eq(x.fcz, 9000, 'p.127 Entreprise : part à court terme de l’emprunt en capital'); eq(x.zakat, 225, 'p.127 Entreprise : zakât');
eq(Z.compute(Z.classify(bal([['512000', 15000 + 2000]])).rows).zakat, 425, 'p.131 Capital 15 000 + gain 2 000 à l’échéance');
eq(Z.compute(Z.classify(bal([['370000', 20000]])).rows, { complementStocks: 5000 }).zakat, 625, 'p.132 Marchandises revalorisées à 25 000');
// 10. Chapitre 4, p. 239-253 : actions de placement et de participation
eq(300 * 55 + 300 * 4, 17700, 'p.244 Ex. 1a : valeurs + dividendes'); eq(Z.compute([], { associes: [{ nom: 'X', pct: 100, fpz: Z.fpz({ tct: 300 * 55 + 300 * 4 }) }] }).associes[0].zakatTotale, 442.5, 'p.244 Ex. 1a : zakât');
eq(Z.valeurComptableAction(100000 + 60000, 2000), 80, 'p.245 Valeur comptable de l’action'); eq(Z.compute([], { associes: [{ nom: 'X', pct: 100, fpz: Z.fpz({ tct: 300 * 80 + 1200 }) }] }).associes[0].zakatTotale, 630, 'p.245 Ex. 1b : zakât');
eq(Z.ratioTitres(500000, 100000, 100000), 400000 / 600000, 'p.251 FZE 400 000 / bilan 600 000');
for (const [acb, dctac, ratio] of [[60, 7, 56], [60, 20, 48], [60, 40, 36], [50, 10, 45], [50, 30, 35], [80, 10, 72], [70, 10, 63], [60, 10, 54], [40, 10, 36], [30, 10, 27], [80, 30, 56], [70, 30, 49], [60, 30, 42], [40, 30, 28], [30, 30, 21]])
  eq(Math.round(Z.ratioTitres(acb, 100 - acb, acb * dctac / 100) * 100), ratio, `p.252-253 AC/Bilan ${acb} %, DCT/AC ${dctac} %`);
assert.strictEqual(Z.ratioTitres(0, 0, 0), null); eq(Z.ratioTitres(100, 100, 300), 0, 'Ratio borné à zéro');
// entreprise détenant des titres : valeur de cours pour les titres de placement, valeur × ratio pour les titres de participation
x = Z.compute(Z.classify(bal([['512000', 1000], ['503000', 10000], ['261000', 15000]])).rows);
eq(x.fcz, 1000 + 10000 + 7500, 'Titres au bilan, sans correction');
x = Z.compute(Z.classify(bal([['512000', 1000], ['503000', 10000], ['261000', 15000]])).rows, { valeurTIT: 16500, valeurTLT: 24000, ratioTitresLT: 0.4 });
eq(x.titresCT, 16500, 'p.244 Titres de placement à leur valeur de cours'); eq(x.titresLT, 9600, 'p.253 VZA = valeur × ratio'); eq(x.fcz, 1000 + 16500 + 9600, 'FZE avec titres réévalués');
// 11. Chapitre 4, p. 257-272 : cas pratiques des actions, frais, obligations
const zk = v => Z.compute([], { associes: [{ nom: 'X', pct: 100, fpz: v }] }).associes[0].zakatTotale;
let ac = Z.actions({ nCT: 300, valeur: 55, dividende: 4 }); eq(ac.total, 17700, 'p.244 Ex. 1a par le calcul des actions');
// p. 256-257 : bilan 90 000 000, FZE 50 000 000, 300 actions LT, dividende 4
const r57 = Z.ratioTitres(60000000, 30000000, 10000000); eq(Math.round(r57 * 10000) / 100, 55.56, 'p.257 Ratio FZE / Bilan (%)');
ac = Z.actions({ nLT: 300, valeur: 80, dividende: 4, ratio: r57 }); eq(ac.lt, 13333.33, 'p.257 Cas 1 : valeur des actions LT'); eq(ac.total, 14533.33, 'p.257 Cas 1 : total zakatable'); eq(zk(ac.total), 363.33, 'p.257 Cas 1 : zakât');
const vc = Z.valeurComptableAction(49000000, 900000); eq(Z.r2(vc), 54.44, 'p.257 Cas 2 : valeur comptable de l’action'); eq(Z.r2(vc * r57), 30.25, 'p.257 Cas 2 : valeur zakatable de l’action');
ac = Z.actions({ nLT: 300, valeur: vc, dividende: 4, ratio: r57 }); assert.ok(Math.abs(ac.total - 10275) < 1.5, 'p.257 Cas 2 : total ' + ac.total); console.log('ok   p.257 Cas 2 : total zakatable (10 275 dans le livre, VZA arrondie)', ac.total);
// p. 258 : 100 actions CT, 300 LT, cours 45, dividende 9, ratio 50 %
ac = Z.actions({ nCT: 100, nLT: 300, valeur: 45, dividende: 9, ratio: 0.5 });
eq(ac.lt, 6750, 'p.258 Actions LT'); eq(ac.ct, 4500, 'p.258 Actions CT'); eq(ac.dividendes, 3600, 'p.258 Dividendes'); eq(ac.total, 14850, 'p.258 Total des titres'); eq(zk(ac.total), 371.25, 'p.258 Zakât');
// p. 260 : frais de vente 1,2 %, avec et sans impôt anticipé de 15 %
ac = Z.actions({ nCT: 100, valeur: 120, dividende: 18, frais: 144 + 270 }); eq(ac.total, 13386, 'p.260 Cas 1 : montant assujetti'); eq(zk(ac.total), 334.65, 'p.260 Cas 1 : zakât');
ac = Z.actions({ nCT: 100, valeur: 120, dividende: 18, frais: 144 }); eq(ac.total, 13656, 'p.260 Cas 2 : montant assujetti'); eq(zk(ac.total), 341.4, 'p.260 Cas 2 : zakât');
eq(Z.valeurComptableAction(100000, 2000), 50, 'p.263 Capital / nombre d’actions'); eq(Z.valeurComptableAction(155000, 2000), 77.5, 'p.263 Fonds propres / nombre d’actions');
// p. 269-270 : obligations, valeur nominale 100 000, taxes et impôts 1 800 + 2 244
eq((2000 + 4000) * 0.3, 1800, 'p.269 Impôts'); eq(102000 * 0.022, 2244, 'p.269 Taxes'); eq(Z.fpz({ cre: 100000, det: 1800 + 2244 }), 95956, 'p.270 Total zakatable'); eq(zk(95956), 2398.9, 'p.270 Zakât');
// fonds propres d'après le bilan de la p. 245
const b245 = Z.classify(bal([['512000', 125000], ['215000', 250000], ['401000', -70000, 'F1'], ['164000', -145000], ['101000', -100000], ['106000', -40000], ['151000', -20000]]));
eq(Z.fondsPropres(b245.rows, b245.resultat), 160000, 'p.245 Fonds propres'); eq(Z.valeurComptableAction(Z.fondsPropres(b245.rows, b245.resultat), 2000), 80, 'p.245 Valeur comptable par le bilan');
// 12. Pages complémentaires : chap. 2, p. 124-125 ; chap. 4, p. 254-256
eq(Z.fpz({ eco: 5500, det: 3500 }), 2000, 'p.124 Cas 2 : total sous le seuil'); eq(zk(2000), 0, 'p.124 Cas 2 : pas de zakât');
eq(zk(Z.fpz({ eco: 10500, det: 3500 })), 175, 'p.124 Cas 2 : total au-dessus du seuil');
eq(Z.fpz({ eco: 15600, cre: 1800, det: 3000 + 1500 }), 12900, 'p.124 Cas 3 : fortune privée zakatable'); eq(zk(12900), 322.5, 'p.124 Cas 3 : zakât');
const p125 = { prixOr: 50, prixArgent: 4 }, m125 = Z.metal({ orG: 75, orK: 18, agG: 230, agT: 925 }, p125);
eq(m125.orPur, 56.25, 'p.125 Or pur'); eq(m125.agPur, 212.75, 'p.125 Argent pur'); eq(m125.agVal, 851, 'p.125 Valeur de l’argent'); eq(m125.valeur, 3663.5, 'p.125 Or et argent visés par la zakât');
eq(Z.fpz({ eco: 7000, orG: 75, orK: 18, agG: 230, agT: 925, cre: 1500, det: 2800 }, p125), 9363.5, 'p.125 Fortune privée zakatable'); eq(zk(9363.5), 234.09, 'p.125 Zakât');
ac = Z.actions({ nLT: 200, valeur: 100, dividende: 10, ratio: 0.5 }); eq(ac.lt, 10000, 'p.254 Valeur zakatable des actions'); eq(ac.total, 12000, 'p.254 Montant total zakatable'); eq(zk(ac.total), 300, 'p.254 Zakât');
const b256 = Z.classify(bal([['512000', 60000], ['215000', 30000], ['401000', -10000, 'F1'], ['164000', -31000], ['101000', -40000], ['106000', -5000], ['151000', -4000]]));
x = Z.compute(b256.rows); eq(Z.fondsPropres(b256.rows, b256.resultat), 49000, 'p.256 Fonds propres'); eq(x.fcz, 50000, 'p.256 FZE'); eq(x.totalBilan, 90000, 'p.256 Bilan'); eq(Math.round(x.ratioBilan * 1000) / 10, 55.6, 'p.256 Ratio FZE / Bilan (%)');
// 13. Chapitre 1 (règles générales)
eq(Math.round(0.025 * 365.25 / 354.25 * 1e5) / 1e5, Z.TAUX_SOLAIRE, 'p.76 2,5 % x 365,25 / 354,25 = 2,578 %');
eq(Z.compute(Z.classify(bal([['512000', 35000]])).rows, { moisActivite: 8 }).zakat, 583.33, 'p.76 35 000 x 2,5 % x 8/12');
eq(Z.compute(Z.classify(bal([['512000', 35000]])).rows, { taux: Z.TAUX_SOLAIRE, moisActivite: 8 }).zakat, 583.33, 'p.77 Le prorata reste à 2,5 % même si le taux réglé est 2,578 %');
eq(Z.compute(Z.classify(bal([['512000', 85000]])).rows, { taux: Z.TAUX_SOLAIRE }).zakat, 2191.3, 'p.76 85 000 à 2,578 % (2 192,53 dans le livre, calculé à 2,5794 %)');
eq(Z.compute(Z.classify(bal([['512000', 122000]])).rows, { taux: Z.TAUX_SOLAIRE }).zakat, 3145.16, 'p.76 122 000 à 2,578 % (3 146,93 dans le livre)');
eq(Z.compute(Z.classify(bal([['512000', 100000]])).rows, { moisActivite: 8, associes: [{ nom: 'A', pct: 50, fpz: 1000 }, { nom: 'B', pct: 50 }] }).associes[0].zakatTotale, 833.33 + 25, 'p.76 Prorata appliqué à la part, fortune privée à 2,5 %');
assert.strictEqual(cat('416000', 50), 'NZ'); assert.strictEqual(cat('409100', 50), 'NZ'); assert.strictEqual(cat('419100', -50), 'NZ'); assert.strictEqual(cat('409800', 50), 'CRE'); assert.strictEqual(cat('419800', -50), 'DCT');
assert.strictEqual(cat('274000', 50), 'CRE'); assert.strictEqual(cat('275000', 50), 'IMF'); assert.strictEqual(cat('411000', 50), 'CRE'); assert.strictEqual(cat('508000', 50), 'TIT');
// p. 55-56, 61-63 : clients douteux exclus, dépréciation non déduite, avances versées non comptées, avances reçues non déduites, prêt compté
const c1 = Z.classify(bal([['512000', 20000], ['411000', 10000, 'C1'], ['416000', 1200, 'C2'], ['491000', -500], ['409100', 3000, 'F1'], ['419100', -4000, 'C3'], ['274000', 5000], ['275000', 2000], ['401000', -6000, 'F2'], ['164000', -30000]]));
x = Z.compute(c1.rows); eq(x.t.CRE, 15000, 'chap.1 Créances sûres (clients + prêt)'); eq(x.dctBilan, 6000, 'chap.1 Dettes à court terme (avances reçues non déduites)'); eq(x.fcz, 29000, 'chap.1 Fortune zakatable');
const d1 = Z.detect(c1); eq(d1.douteux, 1200, 'chap.1 Clients douteux détectés'); eq(d1.depCreances, 500, 'chap.1 Dépréciation détectée'); eq(d1.avancesVersees, 3000, 'chap.1 Avances versées'); eq(d1.avancesRecues, 4000, 'chap.1 Avances reçues'); eq(d1.prets, 5000, 'chap.1 Prêts'); eq(d1.immoFin, 2000, 'chap.1 Dépôts et cautionnements hors calcul');
// 14. Autres plans comptables et fichiers génériques
const catc = (chart, c, s, lib, type) => Z.classify([{ compte: c, lib: lib || '', type: type || '', aux: '', solde: s }], null, chart).rows.concat(Z.classify([{ compte: c, lib: lib || '', type: type || '', aux: '', solde: s }], null, chart).pl.map(() => ({ cat: 'RES' })))[0].cat;
for (const [chart, c, s, want] of [['ohada', '311000', 1, 'STK'], ['ohada', '521000', 1, 'LIQ'], ['ohada', '521000', -1, 'DCT'], ['ohada', '162000', -1, 'DLT'], ['ohada', '411000', 1, 'CRE'], ['ohada', '416000', 1, 'NZ'], ['ohada', '241000', 1, 'IMM'], ['ohada', '701000', -1, 'RES'],
  ['ma', '5141', 1, 'LIQ'], ['ma', '3421', 1, 'CRE'], ['ma', '3424', 1, 'NZ'], ['ma', '4411', -1, 'DCT'], ['ma', '1481', -1, 'DLT'], ['ma', '3111', 1, 'STK'], ['ma', '2510', 1, 'TLT'], ['ma', '5541', -1, 'DCT'], ['ma', '7111', -1, 'RES'],
  ['dz', '300', 1, 'STK'], ['dz', '512', 1, 'LIQ'], ['dz', '164', -1, 'DLT'], ['dz', '416', 1, 'NZ'], ['tn', '532', 1, 'LIQ'], ['tn', '505', -1, 'DCT'], ['tn', '37', 1, 'STK'],
  ['be', '340', 1, 'STK'], ['be', '400', 1, 'CRE'], ['be', '440', -1, 'DCT'], ['be', '420', -1, 'DCT'], ['be', '173', -1, 'DLT'], ['be', '550', 1, 'LIQ'], ['be', '460', -1, 'NZ'], ['be', '700', -1, 'RES'],
  ['ch', '1020', 1, 'LIQ'], ['ch', '1100', 1, 'CRE'], ['ch', '1200', 1, 'STK'], ['ch', '1500', 1, 'IMM'], ['ch', '2000', -1, 'DCT'], ['ch', '2450', -1, 'DLT'], ['ch', '2800', -1, 'CP'], ['ch', '3200', -1, 'RES']])
  assert.strictEqual(catc(chart, c, s), want, `${chart} ${c} → ${want}`);
for (const [lib, s, want, type] of [['Cash at bank', 1, 'LIQ'], ['Bank overdraft', -1, 'DCT'], ['Accounts Receivable', 1, 'CRE'], ['Allowance for doubtful accounts', -1, 'NZ'], ['Inventory', 1, 'STK'], ['Prepaid expenses', 1, 'CRE'],
  ['Property, plant and equipment', 1, 'IMM'], ['Accumulated depreciation', -1, 'IMM'], ['Accounts Payable', -1, 'DCT'], ['Accrued expenses', -1, 'DCT'], ['VAT payable', -1, 'DCT'], ['Bank loan', -1, 'DLT'], ['Customer deposits', -1, 'NZ'],
  ['Share capital', -1, 'CP'], ['Retained earnings', -1, 'CP'], ['Sales', -1, 'RES'], ['Cost of goods sold', 1, 'RES'], ['Rent expense', 1, 'RES'], ['Interest income', -1, 'RES'], ['Shareholder current account', -1, 'DLT'],
  ['النقدية في الصندوق', 1, 'LIQ'], ['البنك', 1, 'LIQ'], ['ذمم مدينة', 1, 'CRE'], ['المخزون', 1, 'STK'], ['ذمم دائنة', -1, 'DCT'], ['قرض بنكي', -1, 'DLT'], ['رأس المال', -1, 'CP'], ['المبيعات', -1, 'RES'], ['مصاريف الرواتب', 1, 'RES'], ['أثاث ومعدات', 1, 'IMM'],
  ['Misc', 1, 'IMM', 'Fixed Asset'], ['Misc', 1, 'RES', 'Expense'], ['Misc', -1, 'DCT', 'Other Current Liability'], ['Zzz', 1, 'NZ']])
  assert.strictEqual(catc('gen', 'X', s, lib, type), want, `générique « ${lib} » → ${want}`);
assert.ok(Z.classify([{ compte: 'X', lib: 'Zzz', aux: '', solde: 5 }], null, 'gen').rows[0].inconnu); console.log('ok   Plans comptables OHADA, Maroc, Algérie, Tunisie, Belgique, Suisse et classement par libellés');
// table de correspondance importée : prioritaire sur le plan choisi
const custom = new Map([['411', ['411', 'NZ', 'NZ', []]], ['9', ['9', 'LIQ', 'DCT', []]]]);
assert.strictEqual(Z.classify(bal([['411000', 10]]), null, 'pcg', custom).rows[0].cat, 'NZ'); assert.strictEqual(Z.classify(bal([['900', 10]]), null, 'gen', custom).rows[0].cat, 'LIQ');
// balance générale en anglais (CSV, virgule = milliers, parenthèses = négatif) : mêmes chiffres que le cas de la p. 299
const tbcsv = 'Trial balance as at 31/12/2025\nAccount,Account Name,Type,Debit,Credit\n1000,Petty cash,Bank,"25,000.00",\n1010,Post office account,Bank,"60,000.00",\n1020,Bank,Bank,"90,000.00",\n1100,Accounts Receivable,Accounts Receivable,"36,000.00",\n1150,Other debtors,Other Current Asset,"23,000.00",\n1200,Inventory,Other Current Asset,"120,000.00",\n1500,Equipment,Fixed Asset,"200,000.00",\n2000,Accounts Payable,Accounts Payable,,"50,000.00"\n2100,Accrued wages,Other Current Liability,,"40,000.00"\n2500,Bank loan,Long Term Liability,,"260,000.00"\n3000,Share capital,Equity,,"204,000.00"\nTotal,,,"554,000.00","554,000.00"\n';
const tb = FEC.parse(tbcsv); assert.strictEqual(tb.kind, 'balance'); assert.strictEqual(tb.lines, 11); eq(tb.ecart, 0, 'Balance en anglais : équilibre');
x = Z.compute(Z.classify(FEC.balances(tb.entries, Infinity), null, 'gen').rows); eq(x.actifsCirculants, 354000, 'Balance en anglais : actifs circulants'); eq(x.fcz, 264000, 'Balance en anglais : fortune zakatable'); eq(x.totalBilan, 554000, 'Balance en anglais : total du bilan');
// balance à solde unique signé, point-virgule, virgule décimale
const tb2 = FEC.parse('Compte;Intitulé;Solde\n512000;Banque;1 000,50\n401000;Fournisseurs;-400,50\n101000;Capital;(600,00)\n'); eq(tb2.totD, 1000.5, 'Balance à solde signé : débit'); eq(tb2.totC, 1000.5, 'Balance à solde signé : crédit');
// journal en anglais, dates mm/jj/aaaa, montant unique
const jr = FEC.parse('Date,Account,Name,Memo,Amount\n01/15/2025,1000,Bank,Opening balance,5000.00\n01/15/2025,3000,Capital,Opening balance,-5000.00\n12/31/2025,1000,Bank,Sale,1200.00\n12/31/2025,4000,Sales,Sale,-1200.00\n');
assert.strictEqual(jr.kind, 'journal'); assert.strictEqual(jr.dmin, 20250115); assert.strictEqual(jr.dmax, 20251231); assert.ok(jr.hasAN); eq(FEC.balances(jr.entries, 20250630).find(b => b.compte === '1000').solde, 5000, 'Journal en anglais : solde au 30/06');
// fichier sans en-tête : colonnes devinées d'après le contenu
const nh = FEC.parse('512000;Banque;1500,00;0,00\n411000;Clients;500,00;0,00\n101000;Capital;0,00;2000,00\n'); assert.strictEqual(nh.lines, 3); eq(nh.ecart, 0, 'Fichier sans en-tête');
eq(FEC.num('(1,234.50)', '.'), -1234.5, 'Montant entre parenthèses'); eq(FEC.num('1.234,50'), 1234.5, 'Montant à l’européenne'); eq(FEC.num('1,234', '.'), 1234, 'Virgule de milliers'); eq(FEC.num('250.00 CR'), -250, 'Suffixe CR'); eq(FEC.num('12 345,60-'), -12345.6, 'Signe en fin');
assert.strictEqual(FEC.date('31.12.2025'), 20251231); assert.strictEqual(FEC.date('12/31/2025', 'mdy'), 20251231); assert.strictEqual(FEC.date(46022), 20251231); assert.strictEqual(FEC.date('2025-12-31T00:00:00'), 20251231);
try { FEC.parse('ceci,nest,pas\nun,fichier,comptable\n'); assert.fail('aurait dû échouer'); } catch (e) { assert.strictEqual(e.code, 'err.cols'); }
// 15. Guillemets dans les fichiers
const HF = 'JournalCode\tJournalLib\tEcritureNum\tEcritureDate\tCompteNum\tCompteLib\tCompAuxNum\tCompAuxLib\tPieceRef\tPieceDate\tEcritureLib\tDebit\tCredit\tEcritureLet\tDateLet\tValidDate\tMontantdevise\tIdevise';
const q1 = FEC.parse(HF + '\nAC\tAchats\t1\t20250110\t607000\tAchats\t\t\tP1\t20250110\tEcran 24" LED\t199,99\t0,00\t\t\t20250110\t\t\nAC\tAchats\t1\t20250110\t401000\tFournisseurs\tF1\tSociété "Lumière"\tP1\t20250110\tEcran 24" LED\t0,00\t199,99\t\t\t20250110\t\t\n');
assert.strictEqual(q1.lines, 2); eq(q1.totD, 199.99, 'FEC à tabulations : guillemet isolé dans un libellé'); eq(q1.ecart, 0, 'FEC à tabulations : équilibre conservé');
const Q = c => '"' + c + '"';
const q2 = FEC.parse(HF.split('\t').map(Q).join('\t') + '\n' + ['VT', 'Ventes', '1', '20250203', '411000', 'Clients', 'C1', 'Dupont', 'F1', '20250203', 'Facture', '120,00', '0,00', '', '', '20250203', '', ''].map(Q).join('\t') + '\n' + ['VT', 'Ventes', '1', '20250203', '707000', 'Ventes', '', '', 'F1', '20250203', 'Facture', '0,00', '120,00', '', '', '20250203', '', ''].map(Q).join('\t') + '\n');
assert.strictEqual(q2.entries[0].c, '411000'); assert.strictEqual(q2.entries[0].a, 'C1'); eq(q2.totD, 120, 'FEC dont tous les champs sont entre guillemets');
const q3 = FEC.parse('Compte;Intitulé;Débit;Crédit\n512000;' + Q('Banque; compte ' + Q(Q('pro'))) + ';' + Q('1 500,00') + ';\n101000;Capital;;' + Q('1 500,00') + '\n'); assert.strictEqual(q3.entries[0].cl, 'Banque; compte "pro"'); eq(q3.totD, 1500, 'CSV : champ entre guillemets contenant le séparateur');
// 16. Analyse du seuil
{
  const row = (cat, montant) => ({ cat, montant });
  // Or 54 €/g et argent 0,67 €/g : seuils de 4 590 et 398,65, parité d'environ 80
  let r = Z.compute([row('LIQ', 3000)], { prixOr: 54, prixArgent: 0.67 }), n = Z.nisabAnalyse(r);
  eq(n.or.seuil, 4590, 'Seuil en or : 85 g × 54'); eq(n.argent.seuil, 398.65, 'Seuil en argent : 595 g × 0,67'); assert.strictEqual(Math.round(n.parite), 81);
  assert.strictEqual(n.or.atteint, false); assert.strictEqual(n.argent.atteint, true); assert.strictEqual(n.divergent, true); assert.strictEqual(n.base, 'or');
  eq(n.ecart, -1590, 'Écart avec le seuil'); eq(Z.r2(n.prixEquilibre), 35.29, 'Prix du gramme pour lequel 3 000 vaut le seuil'); eq(Z.r2(n.enMetal), 55.56, 'Fortune exprimée en grammes d’or');
  n = Z.nisabAnalyse(Z.compute([row('LIQ', 3000)], { prixOr: 54, prixArgent: 0.67, baseNisab: 'argent' }));
  assert.strictEqual(n.base, 'argent'); assert.strictEqual(n.atteint, true); eq(n.seuil, 398.65, 'Seuil retenu en argent');
  n = Z.nisabAnalyse(Z.compute([row('LIQ', 5000)], { prixOr: 54, prixArgent: null })); assert.strictEqual(n.proche, true); assert.strictEqual(n.argent.seuil, null); assert.strictEqual(n.parite, null);
  n = Z.nisabAnalyse(Z.compute([row('LIQ', 5000)], { prixOr: null, prixArgent: null })); assert.strictEqual(n.seuil, null); assert.strictEqual(n.atteint, null);
  // Indivisibilité : seuil de 4 000, fortune de 9 000, trois copropriétaires à parts égales — la zakât est due par chacun sur sa quote-part
  r = Z.compute([row('LIQ', 9000)], { prixOr: 4000 / 85, associes: [1, 2, 3].map(() => ({ pct: 100 / 3, fpz: 0, concerne: true })) });
  eq(r.nisab, 4000, 'Indivisibilité : seuil'); assert.ok(r.associes.every(a => a.part < r.nisab && a.zakatPart === 75), 'Indivisibilité : 75 chacun, part inférieure au seuil');
  // Cas A, B, C et N au fil de l'année
  const cas = (v, ouv) => Z.nisabCas(v.map((fz, i) => ({ fz, ouverture: ouv && i === 0 })), 100).cas;
  assert.strictEqual(cas([120, 150, 110, 130], true), 'A'); assert.strictEqual(cas([80, 120, 90, 130], true), 'B'); assert.strictEqual(cas([120, 90, 80, 130], true), 'C');
  assert.strictEqual(cas([120, 90, 130], false), 'B0'); assert.strictEqual(cas([120, 150, 130], false), 'A'); assert.strictEqual(cas([120, 150, 90], true), 'N'); assert.strictEqual(cas([100], true), 'A');
  const c = Z.nisabCas([{ fz: 120, ouverture: true }, { fz: 90 }, { fz: 130 }], 100); assert.strictEqual(c.auDessus, 2); assert.strictEqual(c.total, 3); assert.strictEqual(c.debut, true);
  console.log('ok  Analyse du seuil : or et argent, indivisibilité, cas au fil de l’année');
}
require('./pro.js');
require('./pennylane.js');
require('./activite.js');
require('./cours.js');
require('./dettes.js');
require('./encours.js');
require('./periode.js');
require('./personnel.js');
require('./stock.js');
require('./aaoifi.js');
require('./cabinet.js');
require('./sources.js');
require('./formation.js');
console.log('\nTous les tests passent.');
