/* Récupération depuis Pennylane : données entièrement fictives, dans la forme renvoyée par la connexion. */
const assert = require('assert'), FEC = require('../src/fec.js'), Z = require('../src/zakat.js'), P = require('../src/pennylane.js');
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); console.log('ok  ', m); };
let id = 0; const L = (date, journal_code, account_number, amount, x) => Object.assign({ line_id: ++id, journal_entry_id: 500 + id, lettering_id: null, date, journal_code, journal_label: journal_code === 'AN' ? 'Journal des à-nouveaux' : 'Journal', description: 'Écriture', account_number, amount: String(amount) }, x || {});

// exercices et date du calcul
const fys = P.exercices({ fiscal_years: [{ id: 3, start: '2026-01-01', finish: '2026-12-31', closed: false }, { id: 2, start: '2025-01-01', finish: '2025-12-31', closed: false }, { id: 1, start: '2024-01-01', finish: '2024-12-31', closed: true }] });
eq(P.choix(fys, 'dernier', 0, 20260615).cutoff, 20251231, 'Dernier exercice terminé');
eq(P.choix(fys, 'date', 20260331, 20260615).fy.id, 3, 'Date choisie : exercice qui la contient');
eq([P.choix(fys, 'date', 20270101, 20260615).err, P.choix(fys, 'date', 20230101, 20260615).err, P.choix([], 'dernier', 0, 20260615).err], ['date', 'horsexo', 'aucunfini'], 'Date future, hors exercice, aucun exercice terminé : refus expliqué');
eq(P.precedent(fys, fys[2]).id, 2, 'Exercice précédent'); eq(P.precedent(fys, fys[0]), null, 'Pas d’exercice précédent');

// écritures
const lines = [
  L('2025-01-01', 'AN', '101', '-10000.0'), L('2025-01-01', 'AN', '5121', '10000.0'),
  L('2025-03-10', 'VT', '411ALPHA', '1200.1', { lettering_id: 9 }), L('2025-03-10', 'VT', '706', '-1200.1'),
  L('2025-04-02', 'BQ', '5121', '1200.1'), L('2025-04-02', 'BQ', '411ALPHA', '-1200.1', { lettering_id: 9 }),
  L('2025-12-20', 'VT', '411BETA', '300.2', { lettering_id: 10, lettering_balance: '0.0' }), L('2025-12-20', 'VT', '706', '-300.2'),
  L('2025-12-31', 'HA', '607', '0.3'), L('2025-12-31', 'HA', '401GAMMA', '-0.3')
];
eq([P.ouverture(lines), P.ouverture(lines.slice(2))], [true, false], 'Soldes d’ouverture reconnus');
const lib = P.libelles([{ number: '5121', label: 'Banque TVA', vat_rate: 'FR_200' }, { number: '5121', label: 'Banque', vat_rate: 'any' }, { number: '411BETA', label: 'Bêta', vat_rate: 'any' }]);
const ds = FEC.build(P.tableau(lines, lib), P.COLS, 'journal');
eq([ds.lines, ds.ecart, ds.hasAN, ds.dmin, ds.dmax, ds.bad], [10, 0, true, 20250101, 20251231, 0], 'Écritures Pennylane : toutes lues, équilibrées, à-nouveaux reconnus');
const b = FEC.balances(ds.entries, 20251231), solde = c => b.find(x => x.compte === c).solde;
eq([solde('5121'), solde('411ALPHA'), solde('411BETA'), solde('401GAMMA')], [11200.1, 0, 300.2, -0.3], 'Soldes au centime');
eq(b.find(x => x.compte === '5121').lib, 'Banque', 'Libellé du compte');
eq([ds.entries.find(e => e.c === '411ALPHA').lt, ds.entries.find(e => e.c === '411BETA').lt], ['9', ''], 'Facture réglée après la date du calcul : elle reste ouverte');
eq(Z.compute(Z.classify(b).rows, { associes: [{ nom: 'A', pct: 100, fpz: 0 }], prixOr: 50 }).fczCorrigee, 11500, 'Fortune zakatable tirée des écritures');
eq([P.complet(lines, 10).ok, P.complet(lines, 11).ok, P.complet(lines.concat(lines[0]), 11).ok], [true, false, false], 'Ligne manquante ou en double : récupération refusée');

// rapprochement avec la balance
const R = (period, account, balance) => ({ period, account, balance: String(balance) });
const tb = [R('Q1 2025', '101', -10000), R('Q1 2025', '5121', 10000), R('Q1 2025', '411ALPHA', 1200.1), R('Q2 2025', '5121', 11200.1), R('Q2 2025', '411ALPHA', 0), R('Q4 2025', '411BETA', 300.2), R('Q4 2025', '401GAMMA', -0.3), R('Q4 2025', '706', -1500.3)];
eq(P.rapprocher(lines, P.balance(tb), 20250101).st, 'ok', 'Rapprochement au centime avec la balance');
const e = P.rapprocher(lines, P.balance(tb.map(r => r.account === '411BETA' ? R(r.period, r.account, 310.2) : r)), 20250101);
eq([e.st, e.n, e.diffs[0]], ['ecart', 1, ['411BETA', 300.2, 310.2]], 'Écart avec la balance : compte et montants signalés');
eq(P.rapprocher(lines, null, 0).st, 'indispo', 'Balance illisible : rapprochement non fait, et dit');
const deux = [L('2024-06-01', 'OD', '512', 50), L('2024-06-01', 'OD', '101', -50), L('2025-02-01', 'OD', '512', 7), L('2025-02-01', 'OD', '706', -7)];
eq([P.rapprocher(deux, P.balance([R('Q2 2024', '512', 50), R('Q2 2024', '101', -50), R('Q1 2025', '512', 57)]), 20250101).st, P.rapprocher(deux, P.balance([R('Q1 2025', '512', 7)]), 20250101).st], ['ok', 'ok'], 'Exercices non clôturés qui s’enchaînent');

// associés
const sh = (nom, n, x) => Object.assign({ category: 'legal', social_reason: nom, first_name: null, last_name: null, total_shares: n, holdings: [{ holding_type: 'usufruct', share_quantity: 0 }] }, x || {});
const cap = (fy, situation, shareholders, q) => ({ fiscal_year_id: fy, situation, share_quantity: q || 300, shareholders });
let a = P.associes([cap(2, 'finish', [sh('ALPHA', 100), sh('', 200, { category: 'physical', social_reason: null, first_name: 'Jeanne', last_name: 'TEST' })])], fys[1], fys);
eq([a.st, a.pm, a.list.map(x => [x.nom, x.pct])], ['ok', 1, [['ALPHA', 33.333333], ['Jeanne TEST', 66.666667]]], 'Associés : quotes-parts d’après le nombre de parts');
eq(P.associes([], fys[1], fys).st, 'vide', 'Registre vide : rien n’est inventé');
eq(P.associes([cap(2, 'finish', [sh('ALPHA', 100)])], fys[1], fys).st, 'partiel', 'Capital incomplet : signalé');
a = P.associes([cap(1, 'finish', [sh('ALPHA', 300)])], fys[1], fys); eq([a.st, a.autre], ['ok', 20241231], 'Répartition d’un exercice antérieur : utilisée et datée');
eq(P.associes([cap(2, 'start', [sh('ALPHA', 300)]), cap(2, 'finish', [sh('BETA', 300)])], fys[1], fys).change, true, 'Répartition modifiée pendant l’exercice : signalée');
eq(P.associes([cap(2, 'finish', [sh('ALPHA', 300, { holdings: [{ holding_type: 'usufruct', share_quantity: 10 }] })])], fys[1], fys).demembre, true, 'Parts démembrées : signalées');
const N = [{ nom: 'ALPHA', pct: 60 }, { nom: 'BETA', pct: 40 }], av = [{ nom: 'ALPHA', pct: 50, fpz: 900, concerne: false }, { nom: 'BETA', pct: 50, fpz: 0, concerne: true }];
eq(P.fusionner(av, P.signature(av), N).list[0], { fpz: 900, concerne: false, nom: 'ALPHA', pct: 60 }, 'Mise à jour : fortune privée et case « Redevable » conservées');
eq(P.fusionner(av, 'autre', N), { list: av, garde: true }, 'Répartition modifiée à la main : jamais écrasée');
eq(FEC.fromFilename(P.nomFichier(23201123, 'SOCIÉTÉ  TEST', 20251231)).cloture, 20251231, 'Date du calcul portée par le nom');
/* une année pour tous : l'exercice terminé dans l'année, sinon la situation au 31 décembre dans l'exercice qui la contient */
{ const A = 20261227, x = (...l) => { const r = P.choix(l.map(([start, finish]) => ({ start, finish })), 'annee', 2025, A); return r.cutoff || r.err; };
  eq([x([20250101, 20251231], [20260101, 20261231]), x([20240610, 20250630], [20250701, 20260630]), x([20250409, 20261231]), x([20260129, 20261231])], [20251231, 20250630, 20251231, 'horsan'], 'Année choisie : clôture dans l’année, premier exercice long, société créée après'); }

/* Lecture page par page : le total annoncé peut être faux, seule une page incomplète marque la fin. Écritures fictives de deux lignes. */
(async () => {
  const E = n => Array.from({ length: n }, (_, i) => ({ line_id: 1e6 + i, journal_entry_id: 9e5 + (i >> 1), lettering_id: null, date: i < n * .8 ? '2025-11-15' : '2025-12-31', journal_code: 'OD', journal_label: 'Divers', description: 'Test', account_number: i % 2 ? '706' : '5121', amount: i % 2 ? '-7.35' : '7.35' }));
  const lit = (T, annonce) => P.toutesPages(async p => ({ items: T.slice((p - 1) * 100, p * 100), total: p === 1 ? annonce : T.length, per: 100 }), 4, 3000);
  for (const [n, a] of [[1898, 1400], [1898, 1898], [1898, 5800], [1400, 1400], [1400, 300], [250, 100], [40, 40], [0, 0]]) {
    const T = E(n), r = await lit(T, a); assert.deepStrictEqual([r.items.map(l => l.line_id), r.entier, P.desequilibres(r.items).length], [T.map(l => l.line_id), true, 0], n + ' lignes, ' + a + ' annoncées');
  }
  console.log('ok   Total annoncé trop bas, exact ou trop haut : toutes les écritures sont lues, dans l’ordre');
  eq((await P.toutesPages(async p => ({ items: E(300).slice((p - 1) * 100, p * 100 - (p === 2 ? 5 : 0)), total: 300, per: 100 }), 4, 3000)).entier, false, 'Page incomplète au milieu : lecture refusée');
  eq((await P.toutesPages(async () => ({ items: E(100), total: 100, per: 100 }), 4, 10)).err, 'volume', 'Liste sans fin : arrêt au plafond');
  const X = E(6); X[3].amount = '-7.00'; eq(P.desequilibres(X).map(x => [x[0], x[1], x[2], x[3]]), [[900001, 20251115, 'OD', 0.35]], 'Écriture déséquilibrée dans Pennylane : désignée');
  eq([P.tronque({ n: 1400, ctl: 'ok' }, 0), P.tronque({ n: 1397, ctl: 'ok' }, 183.18), P.tronque({ n: 1397, ctl: 'ecart' }, 0), P.tronque({ n: 1397, ctl: 'ok' }, 0), P.tronque({ n: 60, ctl: 'ecart' }, 0), P.tronque({ n: 1400, lu: 2, ctl: 'ecart' }, 5), P.tronque(null, 5)], [true, true, true, false, false, false, false], 'Anciennes récupérations peut-être coupées : signalées, les nouvelles non');
})().catch(e => { console.error(e); process.exit(1); });
/* balance : un compte soldé n'est pas renvoyé ; les exercices antérieurs décalent chaque compte d'un montant fixe */
{ const G = [L('2025-01-01', 'AN', '101', -500), L('2025-01-01', 'AN', '512', 500), L('2025-02-01', 'BQ', '512', -40), L('2025-02-01', 'BQ', '401', 40), L('2025-05-01', 'HA', '401', -40), L('2025-05-01', 'HA', '606', 40)];
  const B = (a, b, c) => [R('Q1 2025', '101', -500 + a), R('Q1 2025', '512', 460 + b), R('Q1 2025', '401', 40 + c), ...(c ? [R('Q2 2025', '401', c)] : [])];
  eq(P.rapprocher(G, P.balance(B(0, 0, 0)), 20250101).st, 'ok', 'Compte revenu à zéro, absent de la balance : pas de fausse alerte');
  eq(P.rapprocher(G, P.balance(B(-500, 480, 20)), 20250101, true).st, 'mouv', 'Balance cumulée avec les exercices antérieurs : mouvements comparés');
  const k = P.rapprocher(G, P.balance([...B(-500, 480, 20), R('Q3 2025', '512', 900)]), 20250101, true); eq([k.st, k.diffs.map(d => d[0])], ['ecart', ['512']], 'Mouvement absent des écritures : écart signalé'); }
