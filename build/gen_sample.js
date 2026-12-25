/* Génère un FEC d'exemple (exercice 2025) dont le bilan de clôture reproduit le cas pratique
   du livre, § 3.10.1 « commerce de téléphones » (p. 178-179). */
const FEC = require('../src/fec.js');
const rows = [];
let num = 0;
const r2 = x => Math.round(x * 100) / 100;
function ecr(j, jl, d, lib, lines) {
  num++;
  const td = r2(lines.reduce((s, l) => s + (l[2] || 0), 0)), tc = r2(lines.reduce((s, l) => s + (l[3] || 0), 0));
  if (Math.abs(td - tc) > 0.001) throw new Error(`Écriture déséquilibrée ${lib}: ${td} / ${tc}`);
  if (td === 0) { num--; return; }
  for (const [c, cl, db, cr, a, al] of lines) rows.push({ j, jl, n: num, d, c, cl, a: a || '', al: al || '', l: lib, db: r2(db || 0), cr: r2(cr || 0) });
}
const L = {
  '101300': 'Capital souscrit appelé versé', '106800': 'Autres réserves', '164000': 'Emprunts auprès des établissements de crédit',
  '213100': 'Bâtiments - boutique', '215400': 'Matériel - appareils de réparation', '218200': 'Matériel de transport - véhicule',
  '218300': 'Matériel de bureau et informatique', '218400': 'Mobilier - meubles et étagères',
  '281310': 'Amortissements bâtiments', '281540': 'Amortissements matériel', '281820': 'Amortissements matériel de transport',
  '281830': 'Amortissements matériel informatique', '281840': 'Amortissements mobilier',
  '326000': 'Emballages simples (sachets, cartons)', '370000': 'Stock téléphones portables', '370100': 'Stock accessoires',
  '370200': 'Stock emballages coûteux (coffrets vendus avec le produit)', '397000': 'Dépréciation des stocks - téléphones et accessoires obsolescents',
  '401000': 'Fournisseurs', '408100': 'Fournisseurs - factures non parvenues', '411000': 'Clients', '421000': 'Personnel - rémunérations dues',
  '431000': 'Sécurité sociale', '444000': 'État - impôt sur les bénéfices', '445510': 'TVA à décaisser', '445660': 'TVA déductible sur biens et services',
  '445710': 'TVA collectée', '512000': 'Banque', '512100': 'Banque - compte épargne', '518600': 'Intérêts courus à payer (cartes de crédit)',
  '530000': 'Caisse', '603700': 'Variation des stocks de marchandises', '603260': "Variation des stocks d'emballages", '606100': 'Électricité, eau',
  '607000': 'Achats de marchandises', '613500': 'Locations mobilières', '616000': "Primes d'assurance", '626000': 'Frais postaux et télécommunications',
  '641000': 'Rémunérations du personnel', '645000': 'Charges de sécurité sociale', '661100': 'Intérêts des emprunts', '661600': 'Intérêts bancaires',
  '681120': 'Dotations aux amortissements', '681730': 'Dotations aux dépréciations des stocks', '695000': 'Impôt sur les bénéfices',
  '707000': 'Ventes de marchandises', '706000': 'Prestations de services - réparations'
};
const l = (c, db, cr, a, al) => [c, L[c], db, cr, a, al];
const CL = [['C001', 'Société Lumière'], ['C002', 'Atelier Numérique'], ['C003', 'Mairie de Villeneuve']];
const FO = [['F001', 'Grossiste Mobile Distribution'], ['F002', 'Accessoires Import'], ['F003', 'Énergie & Services']];

/* --- À-nouveaux au 01/01/2025 --- */
const open = [
  l('213100', 150000), l('215400', 6000), l('218200', 25000), l('218300', 12000), l('218400', 8000),
  l('281310', 0, 24000), l('281540', 0, 2400), l('281820', 0, 5000), l('281830', 0, 4000), l('281840', 0, 1600),
  l('370000', 52000), l('370100', 15000), l('370200', 800), l('326000', 500), l('397000', 0, 5000),
  l('411000', 7000, 0, ...CL[0]), l('411000', 5000, 0, ...CL[1]),
  l('512000', 31000), l('512100', 5000), l('530000', 1500),
  l('164000', 0, 70000), l('401000', 0, 6000, ...FO[0]), l('401000', 0, 3000, ...FO[1]),
  l('444000', 0, 1200), l('445510', 0, 700), l('101300', 0, 100000)
];
const od = open.reduce((s, x) => s + (x[2] || 0), 0), oc = open.reduce((s, x) => s + (x[3] || 0), 0);
open.push(l('106800', 0, od - oc));
ecr('AN', 'À-nouveaux', 20250101, 'À nouveau au 01/01/2025', open);

/* --- Mouvements mensuels --- */
const ventesHT = [21000, 19500, 22000, 23500, 24000, 26000, 20000, 15000, 25000, 27000, 31000, 38000];
const achatsHT = [15000, 13500, 15500, 16500, 17000, 18500, 14000, 10500, 17500, 19000, 22000, 27000];
let tvaDue = 700;
for (let m = 1; m <= 12; m++) {
  const mm = String(m).padStart(2, '0'), day = d => +`2025${mm}${String(d).padStart(2, '0')}`;
  // paiement de la TVA du mois précédent (et de l'IS en janvier)
  ecr('BQ', 'Banque', day(5), `Règlement TVA`, [l('445510', tvaDue), l('512000', 0, tvaDue)]);
  if (m === 1) ecr('BQ', 'Banque', day(15), 'Solde impôt sur les bénéfices 2024', [l('444000', 1200), l('512000', 0, 1200)]);
  // ventes : 60 % à crédit (clients), 40 % au comptant (caisse puis remise en banque)
  const v = ventesHT[m - 1], rep = r2(v * 0.08), march = v - rep;
  const cli = CL[m % 3];
  ecr('VT', 'Ventes', day(12), `Factures de vente du mois ${mm}/2025`, [l('411000', r2(v * 0.6 * 1.2), 0, ...cli), l('530000', r2(v * 0.4 * 1.2)),
    l('707000', 0, march), l('706000', 0, rep), l('445710', 0, r2(v * 0.2))]);
  ecr('CA', 'Caisse', day(20), 'Remise espèces en banque', [l('512000', r2(v * 0.4 * 1.2)), l('530000', 0, r2(v * 0.4 * 1.2))]);
  // achats
  const a = achatsHT[m - 1], fo = FO[m % 2];
  ecr('AC', 'Achats', day(8), `Factures d'achat marchandises ${mm}/2025`, [l('607000', a), l('445660', r2(a * 0.2)), l('401000', 0, r2(a * 1.2), ...fo)]);
  ecr('AC', 'Achats', day(10), `Électricité, télécom, assurance ${mm}/2025`, [l('606100', 380), l('626000', 120), l('616000', 210), l('445660', 100), l('401000', 0, 810, ...FO[2])]);
  ecr('BQ', 'Banque', day(28), `Règlement ${FO[2][1]}`, [l('401000', 810, 0, ...FO[2]), l('512000', 0, 810)]);
  // salaires
  ecr('OD', 'Opérations diverses', day(28), `Paie ${mm}/2025`, [l('641000', 3200), l('645000', 1300), l('421000', 0, 2500), l('431000', 0, 2000)]);
  ecr('BQ', 'Banque', day(30 > 28 && m === 2 ? 28 : 30), `Virement salaires et cotisations ${mm}/2025`, [l('421000', 2500), l('431000', 2000), l('512000', 0, 4500)]);
  // emprunt (mensualité)
  ecr('BQ', 'Banque', day(15), `Échéance emprunt ${mm}/2025`, [l('164000', 833.33), l('661100', 175), l('512000', 0, 1008.33)]);
  // liquidation de TVA
  const coll = r2(v * 0.2), ded = r2(a * 0.2) + 100;
  tvaDue = r2(coll - ded);
  ecr('OD', 'Opérations diverses', day(m === 2 ? 28 : 30), `Déclaration de TVA ${mm}/2025`, [l('445710', coll), l('445660', 0, ded), l('445510', 0, tvaDue)]);
}
/* --- Ajustements pour obtenir le bilan de clôture du cas pratique --- */
const bal = () => { const m = {}; for (const b of FEC.balances(rows.map(x => ({ d: x.d, c: x.c, cl: x.cl, a: x.a, al: x.al, db: x.db, cr: x.cr })), 20251231)) m[b.compte + (b.aux ? ':' + b.aux : '')] = b.solde; return m; };
const sum = (m, p) => Object.keys(m).filter(k => k.startsWith(p)).reduce((s, k) => r2(s + m[k]), 0);
let m0 = bal();
// TVA à décaisser : 500 à la clôture (acompte versé le 20/12)
ecr('BQ', 'Banque', 20251220, 'Acompte TVA décembre', [l('445510', r2(tvaDue - 500)), l('512000', 0, r2(tvaDue - 500))]);
// emprunt : solde à 60 000
m0 = bal();
ecr('BQ', 'Banque', 20251222, 'Remboursement anticipé partiel emprunt', [l('164000', r2(-m0['164000'] - 60000)), l('512000', 0, r2(-m0['164000'] - 60000))]);
// encaissements clients : créances à 16 000 (10 000 + 6 000)
m0 = bal();
const targetCli = { C001: 10000, C002: 6000, C003: 0 };
for (const [code, name] of CL) {
  const s = m0['411000:' + code] || 0, pay = r2(s - targetCli[code]);
  ecr('BQ', 'Banque', 20251223, `Encaissements ${name}`, [l('512000', pay), l('411000', 0, pay, code, name)]);
}
// règlements fournisseurs : 6 650, soit 7 000 de « dettes CT envers tiers » avec les 350 d'intérêts courus
m0 = bal();
const targetFo = { F001: 4150, F002: 2500, F003: 0 };
for (const [code, name] of FO) {
  const s = -(m0['401000:' + code] || 0), pay = r2(s - targetFo[code]);
  if (pay > 0) ecr('BQ', 'Banque', 20251224, `Règlements ${name}`, [l('401000', pay, 0, code, name), l('512000', 0, pay)]);
}
/* --- Inventaire au 31/12/2025 --- */
ecr('OD', 'Opérations diverses', 20251231, 'Factures non parvenues', [l('613500', 500), l('606100', 300), l('408100', 0, 800)]);
ecr('OD', 'Opérations diverses', 20251231, 'Intérêts courus à payer sur cartes de crédit', [l('661600', 350), l('518600', 0, 350)]);
ecr('OD', 'Opérations diverses', 20251231, 'Dotations aux amortissements 2025', [l('681120', 14000), l('281310', 0, 6000), l('281540', 0, 600), l('281820', 0, 5000), l('281830', 0, 2000), l('281840', 0, 400)]);
ecr('OD', 'Opérations diverses', 20251231, 'Variation du stock de marchandises', [l('370000', 8000), l('370100', 4000), l('370200', 200), l('603700', 0, 12200)]);
ecr('OD', 'Opérations diverses', 20251231, "Variation du stock d'emballages", [l('326000', 100), l('603260', 0, 100)]);
ecr('OD', 'Opérations diverses', 20251231, 'Dépréciation des stocks obsolescents', [l('681730', 3000), l('397000', 0, 3000)]);
ecr('OD', 'Opérations diverses', 20251231, 'Impôt sur les bénéfices 2025', [l('695000', 1000), l('444000', 0, 1000)]);
// trésorerie : banque + épargne + caisse = 55 000 (virement vers l'épargne, ou prélèvement si excédent)
m0 = bal();
const caisse = m0['530000'], cible = 55000;
let liq = r2(m0['512000'] + m0['512100'] + caisse);
const ecart = r2(liq - cible);
if (ecart > 0) ecr('BQ', 'Banque', 20251231, 'Acquisition véhicule de livraison', [l('218200', ecart), l('512000', 0, ecart)]);
else if (ecart < 0) ecr('BQ', 'Banque', 20251231, 'Apport en capital', [l('512000', -ecart), l('101300', 0, -ecart)]);

const m = bal();
const out = { liq: r2(sum(m, '51') + sum(m, '53') - (m['518600'] || 0)), cre: sum(m, '411'), stk37: sum(m, '37'), dep: sum(m, '39'), emb: sum(m, '326'),
  fo: sum(m, '401'), fnp: m['408100'], is: m['444000'], tva: sum(m, '4455'), int: m['518600'], emp: m['164000'],
  tva66: sum(m, '44566'), tva71: sum(m, '44571'), pers: sum(m, '42') + sum(m, '43'), res: r2(-(sum(m, '6') + sum(m, '7'))), immoNet: sum(m, '2') };
console.error(out);
const fmt = x => x.toFixed(2).replace('.', ',');
const header = FEC.COLS.map(c => ({ journalcode: 'JournalCode', journallib: 'JournalLib', ecriturenum: 'EcritureNum', ecrituredate: 'EcritureDate', comptenum: 'CompteNum', comptelib: 'CompteLib', compauxnum: 'CompAuxNum', compauxlib: 'CompAuxLib', pieceref: 'PieceRef', piecedate: 'PieceDate', ecriturelib: 'EcritureLib', debit: 'Debit', credit: 'Credit', ecriturelet: 'EcritureLet', datelet: 'DateLet', validdate: 'ValidDate', montantdevise: 'Montantdevise', idevise: 'Idevise' }[c]));
rows.sort((a, b) => a.d - b.d || a.n - b.n);
const text = [header.join('\t')].concat(rows.map(x => [x.j, x.jl, x.n, x.d, x.c, x.cl, x.a, x.al, 'P' + String(x.n).padStart(4, '0'), x.d, x.l, fmt(x.db), fmt(x.cr), '', '', x.d, '', ''].join('\t'))).join('\r\n') + '\r\n';
require('fs').writeFileSync(__dirname + '/sample_fec.txt', text);
console.error(rows.length, 'lignes,', text.length, 'octets');
