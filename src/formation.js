/* Formation : leçons, tirage du quiz, cas chiffrés et correction. Aucun affichage ici ; les textes sont dans formation/*.json.
   Dans ces textes, la première réponse d'une question est toujours la bonne : l'ordre est mélangé au tirage.
   Les cas chiffrés sont tirés au hasard et leur corrigé vient du moteur de calcul (ZAKAT.compute), jamais d'un résultat écrit à l'avance. */
const FORMATION = (() => {
  /* rubrique de la méthode ouverte depuis chaque leçon, question et cas */
  const NIVEAUX = [
    { lecons: ['principes', 'formule', 'seuil', 'taux'], qcm: ['associes', 'principes', 'principes', 'formule', 'seuil', 'seuil', 'seuil', 'taux', 'taux', 'taux', 'seuil', 'taux'], cas: { seuil: 'seuil', lunaire: 'taux', petit: 'formule' } },
    { lecons: ['creances', 'stocks', 'dettes', 'immobilisations', 'compta'], qcm: ['creances', 'creances', 'stocks', 'stocks', 'dettes', 'dettes', 'dettes', 'compta', 'liquidites', 'stocks', 'creances', 'immobilisations'], cas: { bilan: 'formule', marge: 'stocks', emprunt: 'dettes' } },
    { lecons: ['dettes', 'interets', 'associes', 'aaoifi', 'limites'], qcm: ['dettes', 'dettes', 'interets', 'interets', 'associes', 'aaoifi', 'aaoifi', 'aaoifi', 'limites', 'stocks', 'dettes', 'liquidites'], cas: { complet: 'formule', associe: 'associes', aaoifi: 'aaoifi' } }
  ];
  const NB_QCM = 8, NB_CAS = 2, REUSSITE = 0.8;
  const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
  const melange = (l, rnd) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* les montants passent par le moteur : LIQ, CRE, STK en actif ; DCT en dette. p : paramètres du calcul */
  const calcul = (Z, m, p) => Z.compute(Object.keys(m).map(cat => ({ cat, montant: m[cat], solde: cat === 'DCT' || cat === 'CCA' ? -m[cat] : m[cat], tags: [] })), Object.assign({ prixOr: 100, baseNisab: 'or', taux: 0.025 }, p));
  const CAS = {
    seuil: (e, Z) => { const g = e(90, 140, 1); return { v: { g }, res: calcul(Z, { LIQ: 1 }, { prixOr: g }).nisab }; },
    lunaire: (e, Z) => { const f = e(12000, 90000, 1000); return { v: { f }, res: calcul(Z, { LIQ: f }).zakat }; },
    petit: (e, Z) => { const a = e(20000, 60000, 1000), b = e(5000, 30000, 1000), c = e(80000, 200000, 10000), d = e(4000, 18000, 1000); return { v: { a, b, c, d }, res: calcul(Z, { LIQ: a, CRE: b, IMM: c, DCT: d }).fczCorrigee }; },
    bilan: (e, Z) => { const a = e(15000, 50000, 1000), b = e(8000, 30000, 1000), c = e(1000, 6000, 500), d = e(10000, 40000, 1000), v = e(9000, 25000, 1000), f = e(5000, 20000, 1000); return { v: { a, b, c, d, v, e: f }, res: calcul(Z, { LIQ: a, CRE: b, NZ: c, STK: d, IMM: v, DCT: f }).fczCorrigee }; },
    marge: (e, Z) => { const m = [0.2, 0.25, 0.4, 0.5][e(0, 3, 1)], a = e(6000, 30000, 1200); return { v: { a, m }, res: calcul(Z, { STK: a }, { complementStocks: r2(a / (1 - m) - a) }).fczCorrigee }; },
    emprunt: (e, Z) => { const a = e(20000, 60000, 1000), b = e(5000, 25000, 1000), d = e(6000, 15000, 1000), c = d * e(4, 8, 1), i = e(2000, 6000, 500); return { v: { a, b, c, d, i }, res: calcul(Z, { LIQ: a, CRE: b, DLT: c }, { partCT: d }).fczCorrigee }; },
    complet: (e, Z) => { const m = [0.2, 0.25, 0.4, 0.5][e(0, 3, 1)], a = e(30000, 80000, 1000), b = e(5000, 25000, 1000), c = e(6000, 30000, 1200), d = e(5000, 15000, 1000), g = e(2000, 8000, 500), k = e(10000, 30000, 1000), sv = r2(c / (1 - m));
      const x = calcul(Z, { LIQ: a, CRE: b, STK: c, DCT: d + g, DLT: k }, { complementStocks: r2(sv - c), taux: 0.02578 }); return { v: { a, b, c, m, d, e: g, k, sv, f: x.fczCorrigee }, res: x.zakat }; },
    associe: (e, Z) => { const f = e(30000, 120000, 1000), p = [20, 25, 30, 40, 60, 75][e(0, 5, 1)], x = calcul(Z, { LIQ: f }, { taux: 0.02578, associes: [{ nom: 'A', pct: p }, { nom: 'B', pct: 100 - p }] }); return { v: { f, p: p / 100, q: x.associes[0].part }, res: x.associes[0].zakatPart }; },
    aaoifi: (e, Z) => { const a = e(40000, 100000, 1000), b = e(5000, 25000, 1000), c = e(4000, 15000, 1000), d = e(8000, 20000, 1000); return { v: { a, b, c, d, f: calcul(Z, { LIQ: a, CRE: b, DCT: c + d }).fczCorrigee }, res: calcul(Z, { LIQ: a, CRE: b, DCT: c }).fczCorrigee }; }
  };
  const POURCENT = ['m', 'p'];
  function cas(niv, id, Z, rnd) { const e = (min, max, pas) => min + pas * Math.floor(rnd() * (Math.floor((max - min) / pas + 1e-9) + 1)), c = CAS[id](e, Z); return { type: 'cas', niv, id, m: NIVEAUX[niv].cas[id], v: c.v, res: c.res, rep: null, juste: null }; }
  const qcm = (niv, i, rnd) => ({ type: 'qcm', niv, i, m: NIVEAUX[niv].qcm[i], ordre: melange([0, 1, 2], rnd), rep: null, juste: null });
  /* un quiz : 8 questions puis 2 cas chiffrés, tirés au hasard dans le niveau */
  const tirer = (niv, Z, rnd) => melange(NIVEAUX[niv].qcm.map((_, i) => i), rnd).slice(0, NB_QCM).map(i => qcm(niv, i, rnd)).concat(melange(Object.keys(NIVEAUX[niv].cas), rnd).slice(0, NB_CAS).map(id => cas(niv, id, Z, rnd)));
  /* reprendre les erreurs : même question, réponses remélangées ; même cas, montants nouveaux */
  const reprendre = (quiz, Z, rnd) => quiz.filter(q => !q.juste).map(q => q.type === 'qcm' ? qcm(q.niv, q.i, rnd) : cas(q.niv, q.id, Z, rnd));
  /* nombre saisi : espaces, symbole monétaire, virgule ou point, chiffres arabes ; « 1,031.20 » et « 1.031,20 » sont compris */
  function nombre(s) {
    let x = String(s == null ? '' : s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/٬/g, '').replace(/[−–]/g, '-').replace(/[^\d.,-]/g, '');
    const v = x.lastIndexOf(','), p = x.lastIndexOf('.');
    if (v >= 0 && p >= 0) x = v > p ? x.replace(/\./g, '').replace(',', '.') : x.replace(/,/g, '');
    else { const c = v >= 0 ? ',' : '.', n = x.split(c).length - 1; if (n > 1 || (n === 1 && /^-?[1-9]\d{0,2}[.,]\d{3}$/.test(x))) x = x.split(c).join(''); else x = x.replace(',', '.'); }
    return /^-?\d*\.?\d+$|^-?\d+\.$/.test(x) ? +x : null;
  }
  function corriger(q, rep) { q.rep = rep; q.juste = q.type === 'qcm' ? rep === 0 : rep != null && Math.abs(rep - q.res) <= 1; return q.juste; }
  const score = quiz => ({ bon: quiz.filter(q => q.juste).length, sur: quiz.length });
  const reussi = s => s.sur > 0 && s.bon / s.sur >= REUSSITE - 1e-9;
  /* progression gardée par le navigateur : une valeur abîmée ne doit rien casser */
  function lireProgres(txt) {
    let d = null; try { d = JSON.parse(txt); } catch (e) {}
    return NIVEAUX.map((n, i) => { const x = d && Array.isArray(d) && d[i] || {}, ent = v => Number.isInteger(v) && v >= 0 && v <= 10 ? v : null;
      return { lues: Array.isArray(x.lues) ? [...new Set(x.lues.filter(k => Number.isInteger(k) && k >= 0 && k < n.lecons.length))] : [], best: ent(x.best), last: ent(x.last), n: Number.isInteger(x.n) && x.n > 0 ? x.n : 0, le: /^\d{4}-\d\d-\d\d$/.test(x.le) ? x.le : '' }; });
  }
  return { NIVEAUX, CAS, POURCENT, NB_QCM, NB_CAS, REUSSITE, tirer, reprendre, cas, corriger, nombre, score, reussi, lireProgres };
})();
if (typeof module !== 'undefined') module.exports = FORMATION;
