/* Règle AAOIFI sur l'origine des dettes : données fictives. */
const assert = require('assert'), Z = require('../src/zakat.js'), R = require('../src/rules.js'), A = require('../src/analyse.js'), B = require('../src/arbitrage.js');
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); console.log('ok  ', m); }, ok = (x, m) => { assert.ok(x, m); console.log('ok  ', m); };
/* actif : 60 000 banque + 40 000 immobilisations ; actifs zakatables / actif = 60 % */
const L = [['5121', 60000], ['2183', 40000], ['401', -5000], ['404', -8000], ['431', -2000], ['455', -10000], ['164', -30000], ['1688', -100], ['101', -44900]];
const bals = L.map(([compte, solde]) => ({ key: compte + (solde > 0 ? '|D' : '|C'), compte, lib: 'Compte ' + compte, solde, mvtD: 0, mvtC: 0, an: 0, n: 1 }));
const run = (meth, dec, plus, og) => {
  const p = Object.assign({}, Z.DEFAULTS, { prixOr: 100, taux: 0.025 }, R.parametres(meth), plus), cls = B.classer(bals, {}, 'pcg', null, meth);
  if (R.methode(meth).dettes === 'origine') p.orig = r => (og || {})[r.key.split('#')[0]] || R.origine(r, true);
  const ds = { kind: 'balance', entries: [], balances: bals, dmin: 0, dmax: 0, journals: new Map() };
  const D = A.dossiers({ ds, cls, pr: { P: new Map(), detail: false }, cutoff: 20251231, p, meth, chart: 'pcg', base: 40000 }), ap = B.appliquer(cls.rows, D, dec || {}, p), res = Z.compute(ap.rows, p);
  return { p, cls, D, ap, res, syn: B.synthese({ cls, dossiers: D, dec: dec || {}, p, res, applique: ap }), G: B.grilleDettes(cls.rows, ap.rows, res.p, true, res.origine) };
};
const M = { dettes: 'origine', cca: 'prevu' }, CT = { partCT: 6000 };
const somme = x => Math.abs(x.syn.initiale + x.syn.positifs + x.syn.negatifs - x.syn.corrigee) < 0.005 && !x.syn.retraitements.some(q => q.type === 'autre');
const compo = x => Z.composition(x.ap.rows, x.res).total === x.res.fczCorrigee;

let a = run(null, null, CT), b = run(M, null, CT);
eq([a.res.fczCorrigee, a.res.origine], [39000, null], 'Méthode de l’auteur : inchangée, dettes à court terme déduites');
eq(b.res.origine.lignes.map(l => [l.compte || l.key, l.o, l.montant, l.deduit]), [['401', 'e', 5000, 5000], ['404', 'i', 8000, 0], ['431', 'e', 2000, 2000], ['partCT', 'x', 6000, 3600]], 'Origine proposée : exploitation déduite, immobilisations non, emprunt au prorata');
eq([b.res.origine.ratio, b.res.origine.nonDeduit, b.res.fczCorrigee], [0.6, 10400, 49400], 'Prorata : actifs zakatables / total de l’actif');
ok(somme(b) && compo(b), 'Passage de l’assiette et composition : chaque euro est expliqué');
eq([b.G.total, b.G.lignes.find(l => l.id === '404').deduit, b.G.lignes.find(l => l.id === '164').deduit], [10600, 0, 3600], 'La grille des dettes montre ce qui est vraiment déduit');
b = run(M, null, CT, { partCT: 'e', '404|C': 'x' }); eq(b.res.fczCorrigee, 60000 - 5000 - 4800 - 2000 - 6000, 'L’origine choisie par l’utilisateur l’emporte');
/* un compte courant remboursé dans l'année entre dans les dettes, puis suit la règle de l'origine */
const cca = b.D.find(d => d.type === 'cca'), dec = { [cca.id]: { opt: 'prevu' } }, c = run(M, dec, CT), r0 = run(M, null, CT);
eq(c.res.fczCorrigee, 49400 - 6000, 'Compte courant exigible : déduit au prorata'); ok(somme(c) && compo(c), 'Passage expliqué avec une décision');
eq(c.syn.retraitements.filter(x => x.type === 'dossier').map(x => x.montant), [-6000], 'La décision porte sa part réellement déduite');
const inc = B.incidences(cca, r0.cls.rows.find(r => r.key === cca.key), r0.ap.etats.get(cca.id), r0.res, r0.p).find(x => x.id === 'prevu');
eq([inc.assiette, inc.fz], [-6000, c.res.fczCorrigee], 'L’incidence annoncée avant de choisir est celle du calcul');
ok(Math.abs(run(M).res.origine.nonDeduit - 8000) < 0.005, 'Intérêts courus : jamais déduits, hors de la règle de l’origine');
eq(run({ dettes: 'aucune' }).res.origine, null, 'Aucune dette déduite : règle sans objet');
eq(Z.compute([], { orig: () => 'x', partCT: 100 }).origine.ratio, 1, 'Sans actif : pas de division par zéro');
ok(R.AAOIFI.every(x => 'mdvhn'.includes(x.st)) && new Set(R.AAOIFI.map(x => x.id)).size === R.AAOIFI.length, 'Comparaison AAOIFI : statuts valides');

/* norme lue en entier : dépôts reçus (6/3/11), retenues de garantie (5/3/4/4), dépréciations (7/3/2 à 7/3/4), congés (7/3/5), découvert (6/3/7) */
{
  const N = R.AAOIFI_METH, cat = (compte, solde, lib, m) => B.classer([{ key: '', compte, lib: lib || '', solde, mvtD: 0, mvtC: 0, an: 0, n: 1 }], {}, 'pcg', null, m).rows[0];
  const cas = [['165', -1000, 'Dépôts et cautionnements reçus', 'DLT', 'DCT'], ['4117', 500, 'Clients', 'CRE', 'NZ'], ['411900', 500, 'Retenue de garantie client X', 'CRE', 'NZ'], ['397', -300, 'Dépréciation', 'STK', 'NZ'], ['296', -300, 'Dépréciation titres', 'TLT', 'NZ'],
    ['590', -300, 'Dépréciation VMP', 'TIT', 'NZ'], ['269', -300, 'Versements restant à effectuer', 'TLT', 'TLT'], ['486', 300, 'CCA', 'CRE', 'NZ'], ['411', 300, 'Clients', 'CRE', 'CRE'], ['164', -300, 'Emprunt', 'DLT', 'DLT'], ['275', 300, 'Dépôts versés', 'IMF', 'IMF']];
  eq(cas.map(c => [cat(c[0], c[1], c[2], {}).cat, cat(c[0], c[1], c[2], N).cat]), cas.map(c => [c[3], c[4]]), 'Classement : méthode de l’auteur inchangée, règles de la norme appliquées');
  const o = (compte, lib) => R.origine({ compte, lib, side: 'C', tags: Z.ruleFor(compte, 'pcg', lib, '', null)[3] }, true);
  eq([o('4282', 'Congés à payer'), o('4382', 'Charges sur congés'), o('4286', 'Provision congés payés'), o('4286', 'Primes à payer'), o('519', 'Découvert'), o('165', 'Dépôts reçus'), o('444', 'IS'), o('455', 'Associé'), o('164', 'Emprunt'), o('404', 'Fourn. immo')],
    ['p', 'p', 'p', 'e', 'e', 'e', 'e', 'x', 'x', 'i'], 'Nature proposée : congés non déduits, découvert, dépôts reçus et impôts dus déduits');
  eq([R.TAUX.aaoifi, R.TAUX.aaoifiBis, Z.NISAB_GRAMMES, Z.NISAB_ARGENT], [0.02577, 0.025775, 85, 595], 'Taux et seuils de la norme');
}
