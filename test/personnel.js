/* Comptes 42 : salariés, en dette ou en avance. Données fictives. */
const assert = require('assert'), fs = require('fs'), Z = require('../src/zakat.js'), R = require('../src/rules.js'), A = require('../src/analyse.js'), B = require('../src/arbitrage.js');
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); console.log('ok  ', m); };
const bals = [['512', 90000], ['421', -4000], ['425', 1500], ['4282', -2500], ['431', -3000], ['44567', 900]].map(([compte, solde]) => ({ key: compte + (solde > 0 ? '|D' : '|C'), compte, lib: 'Compte ' + compte, debit: Math.max(solde, 0), credit: Math.max(-solde, 0), solde, mvtD: 0, mvtC: 0, an: 0, n: 1 }));
const run = dec => { const ds = { kind: 'balance', entries: [], balances: bals, dmin: 0, dmax: 0, journals: new Map() }, p = Object.assign({}, Z.DEFAULTS, { prixOr: 100 }), cls = B.classer(bals, {}, 'pcg', null, null);
  const D = A.dossiers({ ds, cls, pr: { P: new Map(), detail: false }, cutoff: 20251231, p, chart: 'pcg', base: 80000 }), ap = B.appliquer(cls.rows, D, dec || {}, p); return { D: c => D.find(d => d.compte === c), fz: Z.compute(ap.rows, p).fczCorrigee }; };
const x = run();
eq(['421', '425', '4282', '431', '44567'].map(c => x.D(c).tx), ['fiscp', 'fiscdp', 'fiscp', 'fisc', 'fiscd'], 'Comptes 42 : questions propres aux salariés, distinctes des impôts et cotisations');
eq(x.fz, 90000 - 4000 + 1500 - 2500 - 3000 + 900, 'Par défaut : dettes envers les salariés déduites, avances comptées');
const id = x.D('425').id; eq(['recup', 'acompte', 'non'].map(opt => run({ [id]: { opt } }).fz - x.fz), [0, -1500, -1500], 'Avance à rembourser comptée ; acompte sur salaire gagné ou somme incertaine non comptés');
for (const l of ['fr', 'en', 'ar']) { const T = JSON.parse(fs.readFileSync(__dirname + '/../i18n/' + l + '.json')); for (const c of ['421', '425']) { const d = x.D(c); for (const k of ['dt.' + d.tx, 'q.' + d.tx, 'dn.' + d.tx].concat(d.opts.map(o => 'dq.' + d.tx + '.' + o.id))) assert.ok(T[k], l + ' ' + k); } }
console.log('ok   Textes présents dans les trois langues'); eq(A.controle('421', [], 'personnel', 'pcg'), 'paie', 'Contrôle proposé : les bulletins de paie');
