/* Activité de l'entreprise et valeur de vente du stock : données fictives. */
const assert = require('assert'), Z = require('../src/zakat.js');
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); console.log('ok  ', m); };
const T = Z.typeActivite;
eq(['Commerce de voitures et de véhicules automobiles légers', 'Commerce de détail d’habillement en magasin spécialisé', 'Autres commerces de détail spécialisés divers', 'Vente à distance sur catalogue général', 'Supermarchés', 'Commerce et réparation de motocycles', 'Commerce de gros (commerce interentreprises) de boissons'].map(T), Array(7).fill('revente'), 'Libellés d’achat-revente');
eq(['Restauration de type rapide', 'Boulangerie et boulangerie-pâtisserie', 'Fabrication de meubles de cuisine', 'Débits de boissons'].map(T), Array(4).fill('production'), 'Libellés de production, transformation et restauration');
eq(['Pratique dentaire', 'Entretien et réparation de véhicules automobiles légers', 'Intermédiaires du commerce en produits divers', 'Autres intermédiaires du commerce de gros', 'Conseil pour les affaires'].map(T), Array(5).fill('autre'), 'Services et intermédiaires : pas d’achat-revente');
eq([T(''), T(null)], ['', ''], 'Sans libellé, pas de type supposé');

const bal = L => L.map(([compte, solde]) => ({ key: compte + (solde > 0 ? '|D' : '|C'), compte, lib: '', debit: solde > 0 ? solde : 0, credit: solde < 0 ? -solde : 0, solde, mvtD: 0, mvtC: 0, an: 0, n: 1 }));
const D = (L, x) => { const d = Z.detect(Z.classify(bal(L))); return [d, Z.valeurVente(d, x)]; };
// achats 70 000, stock 10 000 au départ et 20 000 à la fin : coût des ventes 60 000 ; ventes 100 000 : marge 40 %
let [d, v] = D([['370', 20000], ['607', 70000], ['6037', -10000], ['707', -100000]]);
eq([d.coutM, Math.round(v.taux * 1e6), v.achat, v.valeur, v.complement, v.alertes], [60000, 400000, 20000, 33333.33, 13333.33, []], 'Stock au prix d’achat / (1 − taux de marge brute)');
eq(D([['370', 20000], ['607', 80000], ['6037', -20000], ['707', -100000]])[1].alertes, ['ouv'], 'Stock d’ouverture nul : marge signalée comme fragile');
eq(D([['370', 20000], ['607', 80000], ['6037', -20000], ['707', -100000]], { premier: true })[1].alertes, [], 'Première année : un stock d’ouverture nul est normal');
eq(D([['370', 20000], ['607', 60000], ['707', -100000]], { varAttendue: true })[1].alertes, ['var'], 'Variation de stock absente : signalée');
[d, v] = D([['370', 20000], ['607', 70000]]); eq([v.taux, v.complement, v.valeur, v.alertes], [null, 0, 20000, ['rate']], 'Sans ventes : aucune marge inventée');
[d, v] = D([['370', 20000], ['607', 130000], ['6037', -10000], ['707', -100000]]); eq([v.complement, v.alertes], [0, ['neg']], 'Marge négative : rien n’est appliqué');
eq(D([['370', 20000], ['607', 30000], ['6037', -10000], ['707', -100000]])[1].alertes, ['haut'], 'Marge très élevée : signalée');
eq(D([['355', 5000], ['370', 20000], ['607', 70000], ['6037', -10000], ['707', -100000]])[1].alertes, ['pf'], 'Produits finis : non couverts par l’estimation');
[d, v] = D([['310', 20000], ['601', 70000], ['701', -100000]]); eq([v.achat, v.complement], [0, 0], 'Matières premières : laissées au prix d’achat');
