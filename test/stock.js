/* Stock réel : il remplace le stock comptable, et un compte de stock reste un stock. Données fictives. */
const assert = require('assert'), Z = require('../src/zakat.js'), B = require('../src/arbitrage.js');
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); console.log('ok  ', m); };
const bal = L => L.map(([compte, solde]) => ({ compte, lib: 'Compte ' + compte, solde, mvtD: 0, mvtC: 0, an: 0, n: 1 }));
const L = bal([['512', 50000], ['310', 6876], ['401', -8000]]), cls = o => Z.classify(L, o, 'pcg'), P = stk => Object.assign({}, Z.DEFAULTS, { prixOr: 100, stk });
for (const c of ['TIT', 'CRE', 'LIQ', 'TLT', 'DCT']) assert.strictEqual(cls({ '310|D': c }).rows.find(r => r.compte === '310').cat, 'STK');
eq(cls({ '310|D': 'TIT' }).rows.find(r => r.compte === '310').refus, 'TIT', 'Compte 31 : jamais en titres, créances ou dettes ; l’ancien classement est signalé');
eq(cls({ '310|D': 'NZ' }).rows.find(r => r.compte === '310').cat, 'NZ', 'Compte 31 : peut être exclu du calcul');
eq(Z.choix(cls().rows.find(r => r.compte === '310')), ['STK', 'NZ'], 'Liste déroulante d’un stock : stocks ou hors calcul');
eq(Z.choix(cls().rows.find(r => r.compte === '512')).length, Z.CHOICES.length, 'Liste déroulante des autres comptes : inchangée');
eq(B.categoriseur({ '310|D': 'TIT', '512|D': 'NZ' }, 'pcg', null, null)('310', 'Stock', '', 'D'), 'STK', 'Suivi mensuel : même règle');
const R = cls().rows, k = { v: { '310|D': 9000 }, hors: 0, base: 'cout' }, res = Z.compute(R, P(k)), C = Z.composition(R, res), g = C.groupes.find(x => x.id === 'STK');
eq([res.fczCorrigee, C.total], [51000, 51000], 'Stock réel saisi : il remplace le stock comptable dans la fortune');
eq([g.lignes.map(l => [l.row.compte, l.montant, l.livre]), g.ajouts, g.total], [[['310', 9000, 6876]], [], 9000], 'Composition : une seule ligne, au montant réel');
eq(R.find(r => r.compte === '310').montant, 6876, 'La ligne de la comptabilité n’est pas modifiée');
const M = R.filter(r => r.compte !== '310').concat([Object.assign({}, R.find(r => r.compte === '310'), { key: '310|D#1', solde: 4000, montant: 4000 }), Object.assign({}, R.find(r => r.compte === '310'), { key: '310|D#2', solde: 2876, montant: 2876 })]);
eq(Z.composition(M, Z.compute(M, P(k))).total, 51000, 'Compte partagé en deux lignes : le montant réel compte une seule fois');
eq([{ v: {}, hors: 9000 }, { v: {}, hors: 9000, ajout: true }, { v: { '310|D': 0 }, hors: 9000 }, k].map(s => Z.stocks(R, s).doublon), [true, false, false, false], 'Stock ajouté sans toucher à la comptabilité : signalé jusqu’à la réponse');
eq(Z.ruleFor('X', 'gen', 'Stock approvisionnements').slice(1, 2), ['STK'], 'Classement par libellé : « approvisionnements » n’est pas une provision');
