/* Grille de déductibilité des dettes : données fictives. */
const assert = require('assert'), Z = require('../src/zakat.js'), R = require('../src/rules.js'), A = require('../src/analyse.js'), B = require('../src/arbitrage.js');
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); console.log('ok  ', m); };
eq(['401A', '4081', '4084', '4041', '4282', '4286', '4311', '44551', '1641', '1688', '5198', '5191', '151', '487', '101', '4191'].map(c => (R.dette(c) || {}).id || null), ['401', '408', '404', '404', '4282', null, '431', '4455', '164', '1688', '1688', '519', '15', '487', null, null], 'Grille : chaque compte trouve sa ligne');
eq(R.DETTES.length, 20, 'Grille : vingt comptes');
const L = [['5121', 90000], ['401', -1000], ['404', -2000], ['408', -300], ['421', -400], ['4282', -500], ['431', -600], ['437', -700], ['4382', -800], ['4421', -150], ['444', -900], ['44551', -250], ['4486', -350], ['455', -5000], ['457', -4000], ['467', -1200], ['164', -30000], ['5191', -450], ['5198', -20], ['151', -3000], ['1688', -40], ['487', -1100], ['4191', -650], ['4286', -75], ['101', -37415]];
const bals = L.map(([compte, solde]) => ({ key: compte + (solde > 0 ? '|D' : '|C'), compte, lib: 'Compte ' + compte, debit: Math.max(solde, 0), credit: Math.max(-solde, 0), solde, mvtD: 0, mvtC: 0, an: 0, n: 1 }));
const run = (dec, meth, plus) => {
  const ds = { kind: 'balance', entries: [], balances: bals, dmin: 0, dmax: 0, journals: new Map() }, p = Object.assign({}, Z.DEFAULTS, { prixOr: 100 }, R.parametres(meth), plus), cls = B.classer(bals, {}, 'pcg', null, meth);
  const D = A.dossiers({ ds, cls, pr: { P: new Map(), detail: false }, cutoff: 20251231, p, meth, chart: 'pcg', base: 40000 }), ap = B.appliquer(cls.rows, D, dec || {}, p), res = Z.compute(ap.rows, p);
  return { D, res, G: B.grilleDettes(cls.rows, ap.rows, res.p, true), q: ty => D.find(d => d.type === ty) };
};
const accord = x => Math.abs(x.G.total - Z.r2(x.res.dctBilan + x.res.p.partCT * (x.res.p.sansDettes ? 0 : 1) - x.res.t.INT * (x.res.p.sansDettes ? 0 : 1))) < 0.005;
let x = run(null, null, { partCT: 6000 }); const ded = (x, id) => x.G.lignes.find(l => l.id === id).deduit;
eq(x.G.lignes.map(l => l.deduit), [1000, 2000, 300, 400, 500, 600, 700, 800, 150, 900, 250, 350, 0, 0, 1200, 6000, 450, 0, 0, 1100], 'Traitement par défaut de chaque compte de la grille');
assert.ok(accord(x)); console.log('ok   Le total de la grille est celui du calcul, hors intérêts');
eq(['immo', 'divc', 'divp', 'pca', 'cca'].map(ty => x.q(ty).level), ['V', 'O', 'O', 'O', 'V'], 'Comptes à analyser : une question est posée ; immobilisations et comptes d’associés suivent la règle du cabinet');
eq(['fnp', 'prov15'].map(ty => x.q(ty).level).concat(x.D.filter(d => ['421', '4421', '44551'].includes(d.compte)).map(d => d.level)), ['V', 'V', 'V', 'V', 'V'], 'Oui ou non sans réserve : appliqué sans question');
const dec = {}; for (const [ty, opt, part] of [['immo', 'echeancier', 500], ['divc', 'nonexig'], ['divp', 'exigible'], ['pca', 'livrer'], ['prov15', 'certaine', 1000], ['fnp', 'non']]) { dec[x.q(ty).id] = { opt }; if (part) dec[x.q(ty).id].part = part; }
x = run(dec, null, { partCT: 6000 }); eq(['404', '467', '457', '487', '15', '408'].map(i => ded(x, i)), [500, 0, 4000, 0, 1000, 0], 'Réponses : le montant déduit suit la décision'); assert.ok(accord(x)); console.log('ok   Total de la grille après décisions');
x = run(null, { dettes: 'aucune' }); eq(x.G.total, 0, 'Méthode sans déduction des dettes : rien n’est déduit');
eq(run().G.autres.map(a => [a.compte, a.v, a.deduit]), [['4191', 'A', 0], ['4286', 'C', 75]], 'Dettes hors grille listées à part');
