/* Choix du cabinet du 29/12/2026 : comptes courants jamais déduits, dettes d'immobilisations, congés et cotisations estimés déduits, consommables au prix d'achat,
   marge appliquée à tout stock de marchandises, seuil à l'échéance. Données fictives. */
const assert = require('assert'), Z = require('../src/zakat.js'), R = require('../src/rules.js'), A = require('../src/analyse.js'), B = require('../src/arbitrage.js');
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); console.log('ok  ', m); };
const L = [['5121', 50000], ['311', 3000], ['3221', 800], ['3222', 200], ['3922', -100], ['326', 400], ['3926', -50], ['37', 6000], ['397', -500], ['404', -4000], ['4282', -1500], ['4382', -600], ['4386', -900], ['455', -7000], ['607', 12000], ['707', -20000]];
const bals = L.map(([compte, solde]) => ({ key: compte + (solde > 0 ? '|D' : '|C'), compte, lib: 'Compte ' + compte, debit: Math.max(solde, 0), credit: Math.max(-solde, 0), solde, mvtD: 0, mvtC: 0, an: 0, n: 1 }));
const run = (meth, dec) => {
  const ds = { kind: 'balance', entries: [], balances: bals, dmin: 0, dmax: 0, journals: new Map() }, p = Object.assign({}, Z.DEFAULTS, { prixOr: 100 }, R.parametres(meth)), cls = B.classer(bals, {}, 'pcg', null, meth);
  const D = A.dossiers({ ds, cls, pr: { P: new Map(), detail: false }, cutoff: 20251231, p, meth, chart: 'pcg', base: 40000 }), ap = B.appliquer(cls.rows, D, dec || {}, p);
  return { D, cls, res: Z.compute(ap.rows, p), cat: c => ap.rows.filter(r => r.compte === c).map(r => r.cat).join('+') };
};
const n = run({}), a = run(R.anciennes({}));
eq(['311', '3221', '3222', '3922', '326', '3926', '37', '404', '4282', '4382', '4386', '455'].map(n.cat), ['STK', 'STK', 'STK', 'STK', 'NZ', 'NZ', 'STK', 'DCT', 'DCT', 'DCT', 'DCT', 'CP'], 'Règles du cabinet : catégorie de chaque compte');
eq(n.res.fczCorrigee, 50000 + 3000 + 1000 - 100 + 5500 - 4000 - 1500 - 600 - 900, 'Assiette : consommables nets comptés, compte courant non déduit');
eq(a.res.fczCorrigee, n.res.fczCorrigee - 900, 'Ancien dossier : consommables toujours exclus');
const id = '455|C', d = x => x.D.find(q => q.key === id), rep = { ['cca:' + id]: { opt: 'prevu' } };
eq([d(n).level, d(n).opts.map(o => o.id)], ['V', ['demande', 'bloque', 'quasi']], 'Compte courant : aucune question, aucune réponse qui le déduirait');
eq([run({}, rep).res.fczCorrigee - n.res.fczCorrigee, run(R.anciennes({}), rep).res.fczCorrigee - a.res.fczCorrigee], [0, -7000], 'Une ancienne réponse « remboursement prévu » n’a d’effet que sous l’ancienne règle');
const v = Z.valeurVente(Z.detect(n.cls), { premier: true });
eq([v.achat, v.taux, v.valeur], [6000 - 500, 0.4, Z.r2(5500 / 0.6)], 'Marge : seules les marchandises sont portées au prix de vente');
eq(R.methode({}).nisab, 'fin', 'Seuil apprécié à la fin de la période');
eq([R.AAOIFI_METH.cca, R.AAOIFI_METH.consommables], ['prevu', 'exclure'], 'Les règles AAOIFI gardent leur propre réponse sur ces deux sujets');
