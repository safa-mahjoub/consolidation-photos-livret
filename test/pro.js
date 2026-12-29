/* Tests des modules ajoutés pour l'usage en cabinet : montants exacts, référentiel des règles, intelligence comptable, arbitrages, scénarios,
   fiabilité, export Excel, et cas de non-régression lu sur un FEC réel (hors du dépôt : données de client). */
const assert = require('assert');
const fs = require('fs');
const FEC = require('../src/fec.js'), Z = require('../src/zakat.js'), R = require('../src/rules.js'), A = require('../src/analyse.js'), ARB = require('../src/arbitrage.js'), X = require('../src/xlsx.js');
const eq = (a, b, m) => { assert.ok(Math.abs(a - b) < 0.005, `${m}: obtenu ${a}, attendu ${b}`); console.log('ok  ', m, a); };
const ok = (c, m) => { assert.ok(c, m); console.log('ok  ', m); };
const P = o => Object.assign({}, Z.DEFAULTS, { prixOr: null, prixArgent: null }, o || {});
const HEAD = 'JournalCode\tJournalLib\tEcritureNum\tEcritureDate\tCompteNum\tCompteLib\tCompAuxNum\tCompAuxLib\tPieceRef\tPieceDate\tEcritureLib\tDebit\tCredit\tEcritureLet\tDateLet\tValidDate\tMontantdevise\tIdevise';
const fr = n => n.toFixed(2).replace('.', ',');
/* écritures : [journal, n°, date, [[compte, libellé, débit, crédit, libellé d'écriture, lettrage, tiers]…]] */
const fecDe = ecr => { const JL = { AN: 'A nouveaux', BQ: 'Banque', VT: 'Ventes', HA: 'Achats', OD: 'Opérations diverses', CA: 'Caisse' }; const L = [HEAD];
  for (const [j, n, d, lignes] of ecr) for (const [c, lib, db, cr, l, lt, aux] of lignes) L.push([j, JL[j] || j, n, d, c, lib, aux || '', aux ? 'Tiers ' + aux : '', 'P' + n, d, l || lib, fr(db || 0), fr(cr || 0), lt || '', lt ? d : '', d, '', ''].join('\t'));
  return FEC.parse(L.join('\r\n')); };

// 16 bis. Stock réel saisi à la place de celui du fichier
{
  const ds = fecDe([
    ['AN', '1', '20250101', [['101000', 'Capital', 0, 50000], ['512000', 'Banque', 30000, 0], ['370000', 'Stock de marchandises', 20000, 0]]],
    ['HA', '2', '20250610', [['607000', 'Achats de marchandises', 60000, 0], ['512000', 'Banque', 0, 60000]]],
    ['VT', '3', '20250911', [['512000', 'Banque', 90000, 0], ['707000', 'Ventes de marchandises', 0, 90000]]],
    ['OD', '4', '20251231', [['681700', 'Dotations', 1000, 0], ['397000', 'Dépréciation des stocks', 0, 1000]]]]);
  const avant = JSON.stringify(ds.entries), bals = FEC.balances(ds.entries, 20251231), cls = Z.classify(bals, {}, 'pcg'), cle = c => cls.rows.find(r => r.compte === c).key, calc = stk => Z.compute(cls.rows, P({ stk }));
  eq(calc(null).fczCorrigee, 79000, 'Stock du fichier : assiette sans correction'); eq(calc(null).stockCorr, 0, 'Sans saisie, aucune correction');
  let r = calc({ v: { [cle('370000')]: 32000.55 }, hors: 0, base: 'cout' }); eq(r.stockCorr, 12000.55, 'Stock réel : écart ajouté'); eq(r.fczCorrigee, 91000.55, 'Stock réel : assiette corrigée'); eq(r.t.STK, 19000, 'Le total comptable des stocks reste celui du fichier');
  eq(calc({ v: { [cle('370000')]: 0 } }).fczCorrigee, 59000, 'Zéro saisi : le stock du compte disparaît'); eq(calc({ v: { [cle('397000')]: 0 } }).fczCorrigee, 80000, 'Dépréciation annulée : 0 saisi'); eq(calc({ v: { [cle('397000')]: 2500 } }).fczCorrigee, 77500, 'Dépréciation saisie en positif, déduite');
  eq(calc({ v: {}, hors: 4000 }).fczCorrigee, 83000, 'Stock absent de la comptabilité ajouté'); eq(calc({ v: { inconnu: 9999 } }).fczCorrigee, 79000, 'Un compte absent à cette date n’est pas corrigé');
  eq(calc({ v: { [cle('370000')]: 32000 } }).totalBilan, Z.totalBilan(cls.rows) + 12000, 'Total du bilan ajusté de l’écart');
  /* estimation du prix de vente : marge recalculée avec le stock réel, rien si le stock est déjà au prix de vente */
  const d0 = Z.detect(cls), d1 = Z.detect(cls, { v: { [cle('370000')]: 32000, [cle('397000')]: 0 }, base: 'cout' }), d2 = Z.detect(cls, { v: { [cle('370000')]: 32000, [cle('397000')]: 0 }, hors: 500, base: 'vente' });
  eq(d0.coef, 1.5, 'Marge observée sans correction'); eq(d1.stockMarch, 32000, 'Estimation : stock réel'); eq(d1.coef, 90000 / 47000, 'Coût des ventes ajusté de l’écart de stock'); eq(d1.complementStocks, 32000 * (90000 / 47000 - 1), 'Complément estimé sur le stock réel');
  eq(d2.stockVente, 0, 'Saisi au prix de vente : rien à réévaluer'); eq(d2.complementStocks, 0, 'Saisi au prix de vente : aucun complément');
  /* synthèse et dossiers */
  const k = { v: { [cle('370000')]: 32000 }, hors: 0, base: 'cout' }, p = P({ stk: k }), ap = ARB.appliquer(cls.rows, [], {}, p), res = Z.compute(ap.rows, p), sy = ARB.synthese({ cls, dossiers: [], dec: {}, p, res, applique: ap, hyp: [] });
  eq(sy.initiale, 79000, 'Assiette initiale : stock du fichier'); eq(sy.positifs, 12000, 'La correction figure dans les retraitements'); ok(sy.retraitements.length === 1 && sy.retraitements[0].label === 'stockreel', 'Retraitement identifié : stock réel');
  const row = cls.rows.find(x => x.compte === '370000'), dos = { id: 'x', key: row.key, type: 'stocktiers', compte: '370000', side: 'D', montant: 20000, level: 'R', defCat: 'STK', def: 'propre', part: 1, opts: [{ id: 'propre', cat: 'STK', rest: 'NZ' }, { id: 'tiers', cat: 'NZ' }] };
  const a1 = ARB.appliquer(cls.rows, [dos], {}, p), r1 = Z.compute(a1.rows, p), inc = ARB.incidences(dos, row, a1.etats.get('x'), r1, p), a2 = ARB.appliquer(cls.rows, [dos], { x: { opt: 'tiers' } }, p), r2 = Z.compute(a2.rows, p);
  eq(inc.find(i => i.id === 'tiers').fz, r2.fczCorrigee, 'Incidence annoncée = résultat après la réponse « appartient à un tiers »'); eq(r2.stockCorr, 0, 'Stock d’un tiers : la correction ne s’applique plus');
  assert.strictEqual(avant, JSON.stringify(ds.entries)); ok(true, 'Correction du stock : écritures du fichier intactes');
}

// 16 ter. Composition de la fortune zakatable : la somme des lignes redonne le montant affiché, dans toutes les méthodes
{
  const R = [['512000', 'LIQ', 30000.10], ['503000', 'TIT', 4000], ['411000', 'CRE', 12000.33], ['370000', 'STK', 20000], ['261000', 'TLT', 10000.01], ['401000', 'DCT', -8000.07], ['168800', 'INT', -250.5], ['164000', 'DLT', -40000], ['218000', 'IMM', 15000]]
    .map(([compte, cat, solde]) => ({ key: compte + '|' + (solde > 0 ? 'D' : 'C'), compte, lib: compte, side: solde > 0 ? 'D' : 'C', cat, defCat: cat, solde, montant: solde * Z.CATS[cat].sens, tags: [] }));
  const S1 = { complementStocks: 3000.03, partCT: 1200, creancesPerdues: 500.5, stocksInvendus: 700, interetsAutres: 90.09, interetsRecus: 40.4, valeurTIT: 4500, valeurTLT: 12000.5, ratioTitresLT: 0.37, stk: { v: { '370000|D': 26000.25 }, hors: 100, base: 'cout' } };
  for (const [nom, x] of [['sans correction', {}], ['toutes corrections', S1], ['dettes non déduites', Object.assign({ sansDettes: true }, S1)], ['intérêts laissés', Object.assign({ sansInterets: true }, S1)], ['les deux', Object.assign({ sansDettes: true, sansInterets: true }, S1)]]) {
    const r = Z.compute(R, P(x)), c = Z.composition(R, r);
    eq(c.total, r.fczCorrigee, 'Composition = fortune zakatable corrigée (' + nom + ')');
    eq(c.hors.length + c.groupes.reduce((s, g) => s + g.lignes.length, 0), R.length, 'Chaque compte est soit retenu, soit laissé de côté (' + nom + ')');
  }
}

// 17. Montants exacts
{
  eq(Z.fois(48210.35, 0.02578), 1242.86, 'Produit exact : 48 210,35 × 2,578 %'); eq(Z.fois(97531.85, 0.02578), 2514.37, 'Produit exact : 97 531,85 × 2,578 %');
  eq(Z.fois(0.5, 0.01), 0.01, 'Demi-centime arrondi vers le haut'); eq(Z.fois(-100, 0.025), -2.5, 'Produit d’un montant négatif'); eq(Z.fois(1000000.01, 0.025), 25000, 'Grand montant');
  const L = [HEAD]; let k = 0;
  for (let i = 0; i < 3000; i++) { L.push(['BQ', 'Banque', ++k, '20250115', '512', 'Banque', '', '', 'P', '20250115', 'x', '0,10', '0,00', '', '', '20250115', '', ''].join('\t')); L.push(['BQ', 'Banque', k, '20250115', '706', 'Prestations', '', '', 'P', '20250115', 'x', '0,00', '0,10', '', '', '20250115', '', ''].join('\t')); }
  const ds = FEC.parse(L.join('\n')), b = FEC.balances(ds.entries, ds.dmax).find(x => x.compte === '512');
  assert.strictEqual(b.solde, 300); assert.strictEqual(ds.totD, 300); assert.strictEqual(ds.ecart, 0);
  console.log('ok   3 000 lignes de 0,10 : solde exactement 300,00 (centimes entiers)');
  const cls = Z.classify(FEC.balances(ds.entries, ds.dmax)), r = Z.compute(cls.rows, P()); assert.strictEqual(r.fczCorrigee, 300);
  ok(r.nisabConnu === false && r.nisab === 0, 'Sans prix de l’or, le seuil est « non connu » (aucune valeur par défaut)');
}

// 18. Référentiel des règles
{
  ok(/^\d{4}\.\d{2}-\d+$/.test(R.VERSION), 'Référentiel versionné : ' + R.VERSION);
  for (const tp of R.TOPICS) { assert.ok(tp.opts.includes(tp.def), tp.id); for (const ref of tp.refs) assert.ok(R.REFS[ref], tp.id + ' → ' + ref); }
  for (const k in R.REFS) { const f = R.REFS[k]; assert.ok(f.titre && f.lu, k); if (f.org !== 'auteur' && k !== 'cours') assert.ok(/^https:\/\//.test(f.url), k + ' : lien'); assert.ok(!/§|\bpara(graph)?\b/i.test(f.titre), k + ' : aucun numéro de paragraphe cité'); }
  console.log('ok   Chaque sujet a une option par défaut et des références existantes, chaque référence externe a un lien');
  const m = R.methode({ dettes: 'aucune', nisab: 'nimporte' }); assert.strictEqual(m.dettes, 'aucune'); assert.strictEqual(m.nisab, 'fin'); assert.ok(R.estDefaut({})); assert.ok(!R.estDefaut(m));
  assert.deepStrictEqual(R.parametres({}), { sansDettes: false, sansInterets: false, societe: false }); assert.strictEqual(R.parametres(m).sansDettes, true);
  eq(R.tauxConverti() * 100, 2.5768, 'Conversion documentée : 2,5 % × 365,25 / 354,37'); eq(R.TAUX.solaire, 0.02578, 'Taux de l’année civile retenu'); eq(R.TAUX.lunaire, 0.025, 'Taux de l’année lunaire');
  assert.strictEqual(R.categorie({ cca: 'deduire' }, { tags: ['cc'], side: 'C' }), 'DCT'); assert.strictEqual(R.categorie({}, { tags: ['cc'], side: 'C' }), 'CP'); assert.strictEqual(R.categorie({ cca: 'prevu' }, { tags: ['cc'], side: 'C' }), null); assert.strictEqual(R.categorie({ douteuses: 'inclure' }, { tags: ['douteux'], side: 'D' }), 'CRE');
  /* dettes non déduites : l'assiette ne retranche plus rien */
  const rows = [{ cat: 'LIQ', montant: 1000, solde: 1000, tags: [], side: 'D' }, { cat: 'DCT', montant: 400, solde: -400, tags: [], side: 'C' }];
  eq(Z.compute(rows, P()).fczCorrigee, 600, 'Dettes à court terme déduites (méthode par défaut)'); eq(Z.compute(rows, P(R.parametres({ dettes: 'aucune' }))).fczCorrigee, 1000, 'Dettes non déduites (option de méthode)');
  eq(Z.poids('DCT', P()), 1, 'Poids d’une dette à court terme'); eq(Z.poids('DCT', P({ sansDettes: true })), 0, 'Poids d’une dette quand la méthode ne déduit pas'); eq(Z.poids('TLT', P()), 0.5, 'Poids des titres de participation');
}

// 19. Intelligence comptable sur un petit dossier construit
{
  const ds = fecDe([
    ['AN', 1, '20250101', [['512', 'Banque', 5000, 0], ['101', 'Capital', 0, 5000]]],
    ['CA', 2, '20250105', [['530', 'Caisse', 1000, 0], ['707', 'Ventes de marchandises', 0, 1000]]],
    ['CA', 3, '20250110', [['530', 'Caisse', 0, 1500, 'Prélèvement de l’exploitant'], ['455', 'Compte courant associé', 1500, 0, 'Prélèvement de l’exploitant']]],
    ['BQ', 4, '20250210', [['2183', 'Matériel de bureau', 4500, 0], ['512', 'Banque', 0, 4500]]],
    ['HA', 5, '20250301', [['607', 'Achats de marchandises', 8000, 0], ['401', 'Fournisseurs', 0, 8000, 'Facture F1', '', 'F1']]],
    ['VT', 6, '20250320', [['411', 'Clients', 12000, 0, 'Facture 1', '', 'C1'], ['707', 'Ventes de marchandises', 0, 12000]]],
    ['BQ', 7, '20250325', [['512', 'Banque', 6000, 0], ['411', 'Clients', 0, 6000, 'Règlement partiel', '', 'C1']]],
    ['VT', 8, '20251215', [['411', 'Clients', 3000, 0, 'Facture 2', '', 'C1'], ['707', 'Ventes de marchandises', 0, 3000]]],
    ['BQ', 9, '20250601', [['4091', 'Avances et acomptes versés', 2500, 0, 'Acompte sur machine'], ['512', 'Banque', 0, 2500]]],
    ['OD', 10, '20251231', [['645', 'Charges sociales', 3000, 0, 'Provision URSSAF 2025'], ['431', 'Sécurité sociale', 0, 3000, 'Provision URSSAF 2025']]],
    ['OD', 11, '20251231', [['606', 'Achats non stockés', 1500, 0, 'Reclassement prélèvements'], ['455', 'Compte courant associé', 0, 1500, 'Reclassement prélèvements']]]
  ]);
  assert.strictEqual(ds.ecart, 0); assert.ok(ds.entries[0].n === '1' && 'lt' in ds.entries[0]);
  assert.strictEqual(A.jtype('OD', 'Opérations diverses'), 'OD'); assert.strictEqual(A.jtype('BQ1', 'LCL'), 'TR'); assert.strictEqual(A.jtype('XX', 'Journal des à nouveaux'), 'AN'); assert.strictEqual(A.jtype('EX', 'Extournes'), 'OD');
  const cut = ds.dmax, avant = JSON.stringify(ds.entries);
  const cls = ARB.classer(FEC.balances(ds.entries, cut), {}, 'pcg', null, {}), p = P({ prixOr: 60 }), res0 = Z.compute(cls.rows, p), pr = A.profils(ds, cut, cut);
  ok(pr.detail && pr.nClo === 4, 'Journaux reconnus : 4 lignes d’opérations diverses à la clôture');
  const c411 = A.anciennete(ds, pr, '411', cut);
  eq(c411.total, 9000, 'Ancienneté des clients : solde ouvert'); eq(c411.b[0], 3000, '… dont moins de 30 jours'); eq(c411.b[3], 6000, '… dont 180 à 365 jours (le règlement solde le plus ancien d’abord)');
  const dos = A.dossiers({ ds, cls, pr, cutoff: cut, p, meth: {}, base: res0.fczCorrigee, chart: 'pcg' }), D = id => dos.find(d => d.type === id);
  ok(D('caissec') && D('caissec').level === 'R', 'Caisse créditrice : arbitrage obligatoire');
  ok(D('avv') && D('avv').level === 'R' && D('avv').def === 'exclu' && D('avv').opts.length === 8, 'Avances versées : question sur leur nature (7 natures + exclusion), traitement par défaut inchangé');
  ok(D('fisc') && D('fisc').nature === 'prov' && D('fisc').vars.prov === 3000 && D('fisc').level === 'V' && D('fisc').def === 'prov', 'Cotisations estimées à la clôture : repérées, et déduites sans question (choix du cabinet)');
  ok(D('clients') && D('clients').age.b[3] === 6000 && D('clients').why.some(w => w[0] === 'retard'), 'Créances clients : retard de plus de 180 jours signalé, sans les tenir pour perdues');
  assert.strictEqual(D('clients').def, 'recouvrable'); assert.ok(D('avv').entries[0].l.indexOf('Acompte sur machine') >= 0);
  const an = A.anomalies({ ds, cls, pr, cutoff: cut, det: Z.detect(cls), chart: 'pcg' }), codes = an.map(a => a.code);
  ok(codes.includes('caissec') && codes.includes('stocknul') && codes.includes('compens'), 'Anomalies : caisse créditrice, négoce sans stock, compensation caisse / compte courant → ' + codes.join(', '));
  /* évolution quotidienne */
  const catOf = ARB.categoriseur({}, 'pcg', null, {}), s = A.serie(ds, cut, catOf, p, pr), h = A.hawl(s, 5100);
  eq(s.ouverture, 5000, 'Assiette à l’ouverture'); eq(s.fin, res0.fczCorrigee, 'La série quotidienne aboutit à l’assiette du calcul');
  const somme = c => Math.round(Object.values(c).reduce((x, y) => x + y, 0) * 100) / 100;
  ok(somme(s.catsOuv) === s.ouverture && s.mois.length > 1 && s.mois.every(m => somme(m.cats) === m.fz), 'Détail mensuel : la somme des catégories redonne l’assiette de chaque date (' + s.mois.length + ' mois)');
  ok(h.premier === 20250105 && h.sous.length >= 1 && !h.continu, 'Ḥawl : premier franchissement le 05/01, passage sous le seuil détecté → ' + JSON.stringify(h.sous.map(x => [x.du, x.au])));
  ok(h.anniversaire === A.dj(A.jd(h.reprise) + 354), 'Date anniversaire lunaire = reprise + 354 jours');
  const v = A.variations(s, c => c); ok(v.length >= 1 && v.every(x => Math.abs(x.pct) > 0.3) && v[0].comptes.length > 0, 'Variations mensuelles de plus de 30 % détectées, avec les comptes en cause (' + v.map(x => x.m).join(', ') + ')');
  assert.strictEqual(avant, JSON.stringify(ds.entries)); console.log('ok   Les écritures d’origine ne sont pas modifiées par l’analyse');
  /* tableau d'amortissement */
  const tbl = FEC.table('Date;Capital amorti;Intérêts;Capital restant dû\n31/12/2025;1000,00;50,00;11000,00\n31/03/2026;1000,00;45,00;10000,00\n30/09/2026;1000,00;40,00;9000,00\n31/03/2027;9000,00;30,00;0,00');
  const e = A.echeancier(tbl, 20251231, x => FEC.num(x, ','), x => FEC.date(x));
  eq(e.capital12, 2000, 'Emprunt : capital des douze mois suivants'); eq(e.capitalApres, 9000, 'Emprunt : capital à long terme'); eq(e.interets12, 85, 'Emprunt : intérêts futurs (non déduits)'); eq(e.crd, 11000, 'Emprunt : capital restant dû');

  // 20. Arbitrages, scénarios, fiabilité
  const dAv = D('avv'), copie = JSON.stringify(cls.rows);
  let ap = ARB.appliquer(cls.rows, dos, {}, p), res = Z.compute(ap.rows, p);
  eq(res.fczCorrigee, res0.fczCorrigee, 'Sans décision, les traitements par défaut ne changent rien');
  const inc = ARB.incidences(dAv, cls.rows.find(r => r.key === dAv.key), ap.etats.get(dAv.id), res, p), iT = inc.find(i => i.id === 'treso');
  eq(iT.assiette, 2500, 'Incidence d’une réponse : + 2 500 d’assiette'); eq(iT.zakat, Z.zakatPour(res.fczCorrigee + 2500, res) - res.zakatDue, '… et l’écart de zakât correspondant');
  const dec = { [dAv.id]: { opt: 'treso', part: 1000, just: 'Avance remboursable à hauteur de 1 000', at: '2026-01-05T10:00:00Z', by: 'Test' } };
  ap = ARB.appliquer(cls.rows, dos, dec, p); res = Z.compute(ap.rows, p);
  eq(res.fczCorrigee, res0.fczCorrigee + 1000, 'Montant partiel : seuls 1 000 sur 2 500 entrent dans l’assiette');
  const parts = ap.rows.filter(r => r.compte === '4091'); assert.strictEqual(parts.length, 2); eq(parts[0].solde + parts[1].solde, 2500, 'La ligne scindée conserve le montant comptable');
  assert.strictEqual(JSON.stringify(cls.rows), copie); console.log('ok   Le classement d’origine n’est pas modifié par les décisions');
  const sy = ARB.synthese({ cls, dossiers: dos, dec, p, res, applique: ap });
  eq(sy.initiale + sy.positifs + sy.negatifs, sy.corrigee, 'Synthèse : assiette initiale + retraitements = assiette corrigée'); eq(sy.positifs, 1000, 'Retraitements positifs');
  ok(sy.zMin <= sy.zRetenue && sy.zRetenue <= sy.zMax && sy.ouverts > 0, `Enveloppe : ${sy.zMin} ≤ ${sy.zRetenue} ≤ ${sy.zMax} (${sy.ouverts} dossiers ouverts)`);
  const tout = {}; for (const d of dos) tout[d.id] = { opt: (d.def || d.opts[0].id) };
  const ap2 = ARB.appliquer(cls.rows, dos, tout, p), sy2 = ARB.synthese({ cls, dossiers: dos, dec: tout, p, res: Z.compute(ap2.rows, p), applique: ap2 });
  ok(sy2.ouverts === 0 && sy2.zMin === sy2.zRetenue && sy2.zMax === sy2.zRetenue, 'Tous les dossiers tranchés : mini = retenu = maxi');
  /* méthode : provisions estimatives non déduites → seule la part certaine reste en dette */
  const clsP = ARB.classer(FEC.balances(ds.entries, cut), {}, 'pcg', null, {}), dosP = A.dossiers({ ds, cls: clsP, pr, cutoff: cut, p, meth: { provisions: 'certaines' }, base: 1, chart: 'pcg' });
  eq(Z.compute(ARB.appliquer(clsP.rows, dosP, {}, p).rows, p).fczCorrigee, res0.fczCorrigee + 3000, 'Option « provisions non déduites » : la provision de 3 000 n’est plus retranchée');
  /* reclassement manuel prioritaire */
  const clsM = ARB.classer(FEC.balances(ds.entries, cut), { '4091|D': 'CRE' }, 'pcg', null, {}), apM = ARB.appliquer(clsM.rows, dos, {}, p);
  assert.strictEqual(apM.etats.get(dAv.id).st, 'manuel'); eq(Z.compute(apM.rows, p).fczCorrigee, res0.fczCorrigee + 2500, 'Un reclassement manuel ancien reste appliqué (dossiers déjà enregistrés)');
  /* fiabilité */
  const F = o => ARB.fiabilite(Object.assign({ kind: 'journal', ecart: 0, hasAN: true, jours: 365, cutoff: 20251231, dmax: 20251231, nClo: 4, detail: true, rapproche: true, inconnus: 0, rouges: 0, oranges: 0, points: 0, anomR: 0, anomO: 0, prix: 60, prixSrc: 'live', sansJust: 0, hawlDispo: true, hawlRequis: false, hawlSous: 0 }, o));
  assert.strictEqual(F({}).statut, 'vert'); assert.strictEqual(F({ rouges: 2 }).statut, 'orange'); assert.strictEqual(F({ prix: 0 }).statut, 'rouge'); assert.strictEqual(F({ ecart: 12.5 }).statut, 'rouge');
  assert.strictEqual(F({ rapproche: false }).statut, 'orange'); assert.strictEqual(F({ prixSrc: 'ref' }).statut, 'orange'); assert.strictEqual(F({ hasAN: false }).statut, 'rouge'); assert.strictEqual(F({ hasAN: false, premier: true }).statut, 'vert');
  assert.strictEqual(F({ prixSrc: 'manuel', prixJust: '' }).statut, 'orange'); assert.strictEqual(F({ prixSrc: 'manuel', prixJust: 'Cours LBMA' }).statut, 'vert'); assert.strictEqual(F({}).controles.length, 11); assert.strictEqual(ARB.fiabilite({ vide: true }).statut, 'rouge');
  console.log('ok   Fiabilité : finalisé / provisoire / à compléter selon les onze contrôles');
  const so = ARB.soldes([{ zakatPart: 600 }, { zakatPart: 0 }, { zakatPart: 400 }], 500);
  eq(so[0].paye, 300, 'Zakât acquittée par la société : part imputée au premier associé'); eq(so[2].solde, 200, '… et solde restant au dernier'); eq(so[0].paye + so[2].paye, 500, '… total imputé');
}

// 20 bis. Options de méthode qui changent le calcul : participations par transparence, stocks au coût
{
  const ds = fecDe([
    ['AN', 1, '20250101', [['512', 'Banque', 30000, 0], ['261', 'Titres de participation', 20000, 0], ['37', 'Stocks de marchandises', 10000, 0], ['101', 'Capital', 0, 60000]]],
    ['VT', 2, '20250630', [['512', 'Banque', 5000, 0], ['707', 'Ventes de marchandises', 0, 5000]]]
  ]);
  const cut = ds.dmax, p = Object.assign({}, Z.DEFAULTS, { prixOr: 60, complementStocks: 4000 }), pr = A.profils(ds, cut, 'pcg');
  const run = (meth, dec) => { const P = Object.assign({}, p, R.parametres(meth)), cls = ARB.classer(FEC.balances(ds.entries, cut), {}, 'pcg', null, meth), dos = A.dossiers({ ds, cls, pr, cutoff: cut, p: P, meth, base: 1, chart: 'pcg' });
    const d = dos.find(x => x.type === 'particip'), ap = ARB.appliquer(cls.rows, dos, dec ? { [d.id]: dec } : {}, P); return { d, res: Z.compute(ap.rows, P) }; };
  const base = run({}); eq(base.res.fczCorrigee, 35000 + 10000 + 4000 + 10000, 'Méthode par défaut : titres comptés pour 50 % de leur valeur, stocks au prix de vente');
  ok(!base.d.opts.some(o => o.id === 'transp'), 'Méthode par défaut : pas d’option « par transparence » sur les titres');
  const tr = run({ participations: 'transparence' }); ok(tr.d.opts[0].id === 'transp' && tr.d.def == null && tr.d.level === 'R', 'Transparence : la quote-part de l’actif zakatable est demandée, arbitrage obligatoire, aucun traitement par défaut');
  eq(run({ participations: 'transparence' }, { opt: 'transp', valeur: 6500 }).res.fczCorrigee, 35000 + 14000 + 6500, 'Transparence : la quote-part saisie (6 500) compte en entier, à la place de 50 % de la valeur comptable');
  eq(run({ participations: 'transparence' }, { opt: 'dejapaye' }).res.fczCorrigee, 35000 + 14000, 'Titres dont la société détenue a déjà versé la zakât : non comptés une seconde fois');
  eq(run({ stocks: 'cout' }).res.fczCorrigee, 35000 + 10000 + 10000, 'Stocks au coût : le complément au prix de vente (4 000) n’est pas appliqué');
}

// 21. Export Excel
{
  assert.strictEqual(X.crc32(new TextEncoder().encode('123456789')), 0xCBF43926);
  const b = X.build([{ name: 'Synthèse', rows: [[{ v: 'Titre', s: 't' }], ['Assiette', 48210.35], ['Date', { v: 20251231, s: 'd' }], ['<&>', { v: 0.02578, s: 'p' }]] }, { name: 'a/b', rtl: true, rows: [['x']] }]);
  ok(b[0] === 0x50 && b[1] === 0x4b && b.length > 1500 && Buffer.from(b).includes('xl/worksheets/sheet2.xml') && Buffer.from(b).includes('<v>48210.35</v>') && Buffer.from(b).includes('&lt;&amp;&gt;'), 'Classeur .xlsx : archive valide, montants en nombres, texte échappé');
}

// 22. Non-régression sur un dossier client réel. Fichier et valeurs attendues sont confidentiels : ils restent hors du dépôt.
{
  const cas = process.env.ZAKAT_CAS_REF;
  if (!cas || !fs.existsSync(cas)) console.log('—    Cas de non-régression client NON EXÉCUTÉ : indiquer son script dans ZAKAT_CAS_REF');
  else require(require('path').resolve(cas))({ assert, fs, FEC, Z, R, A, ARB, X, P, eq, ok });
}
