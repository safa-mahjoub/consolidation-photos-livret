/* ---------- Intelligence comptable ----------
   Lit les écritures au-delà du numéro de compte : libellés des comptes et des écritures, sens du solde, à-nouveaux, mouvements de l'exercice,
   journaux (opérations diverses, écritures d'inventaire), contreparties, ancienneté des montants non soldés. Il en sort :
   – un profil par compte ; – les dossiers d'arbitrage (une question par compte dont la qualification est incertaine) ; – les anomalies comptables ;
   – l'évolution quotidienne de l'assiette et l'explication des fortes variations.
   Rien n'est modifié dans les écritures : tout est calculé à côté. Aucun résultat n'est écrit en dur, tout vient des écritures lues. */
const ANALYSE = (() => {
  const node = typeof module !== 'undefined' && typeof ZAKAT === 'undefined';
  const Z = node ? require('./zakat.js') : ZAKAT, R = node ? require('./rules.js') : RULES;
  const cents = Z.cents, norm = Z.norm;
  const jd = d => Date.UTC(Math.floor(d / 10000), Math.floor(d / 100) % 100 - 1, d % 100) / 864e5;       /* date aaaammjj → numéro de jour */
  const dj = n => { const x = new Date(n * 864e5); return x.getUTCFullYear() * 10000 + (x.getUTCMonth() + 1) * 100 + x.getUTCDate(); };
  const jours = (a, b) => Math.round(jd(b) - jd(a));

  /* Nature d'un journal d'après son code et son libellé : AN à-nouveaux, TR trésorerie, VT ventes, HA achats, PA paie, OD opérations diverses
     (y compris extournes, inventaire, clôture), XX inconnu. */
  function jtype(code, lib) {
    const s = norm((code || '') + ' ' + (lib || '')), c = String(code || '').toUpperCase();
    if (/nouveau|ouverture|opening|brought forward|افتتاح/.test(s) || /^(AN|ANO|ANX|RAN|OUV)$/.test(c)) return 'AN';
    if (/extourne|revers|divers|inventaire|cloture|closing|adjust|situation|regul|تسوي/.test(s) || /^(OD|ODS?\d*|EX|INV|CLO)$/.test(c)) return 'OD';
    if (/banque|bank|tresor|caisse|cash|بنك|صندوق/.test(s) || /^(BQ|BN|BK|CA|CAI|TR)\d*$/.test(c)) return 'TR';
    if (/vente|sales?|facturation|مبيعات/.test(s) || /^(VT|VE|VTE)\d*$/.test(c)) return 'VT';
    if (/achat|purchas|مشتريات/.test(s) || /^(HA|AC|ACH)\d*$/.test(c)) return 'HA';
    if (/paie|paye|payroll|salaire|رواتب/.test(s) || /^(PA|PAI|SAL)\d*$/.test(c)) return 'PA';
    return 'XX';
  }

  /* Profil de chaque compte à la date du calcul. cloture : date de fin d'exercice (les opérations diverses de ce jour sont les écritures d'inventaire). */
  function profils(ds, cutoff, cloture) {
    const es = ds.entries, P = new Map(), G = new Map(), jt = new Map();
    const type = e => { if (e.an) return 'AN'; let t = jt.get(e.j); if (t === undefined) { t = jtype(e.j, ds.journals && ds.journals.get && ds.journals.get(e.j)); jt.set(e.j, t); } return t; };
    let detail = false, nClo = 0;
    for (let i = 0; i < es.length; i++) {
      const e = es[i]; if (e.d > cutoff) continue;
      if (e.j || e.l) detail = true;
      let p = P.get(e.c);
      if (!p) { p = { compte: e.c, lib: e.cl, ty: e.ty, n: 0, an: 0, D: 0, C: 0, odD: 0, odC: 0, cloD: 0, cloC: 0, first: 0, last: 0, idx: [], cD: new Map(), cC: new Map(), lettre: false }; P.set(e.c, p); }
      const d = cents(e.db), c = cents(e.cr), ty = type(e);
      p.idx.push(i); if (e.lt) p.lettre = true;
      if (ty === 'AN') { p.an += d - c; continue; }
      p.n++; p.D += d; p.C += c; if (!p.first || e.d < p.first) p.first = e.d; if (e.d > p.last) p.last = e.d;
      if (ty === 'OD') { p.odD += d; p.odC += c; if (e.d === cloture) { p.cloD += d; p.cloC += c; nClo++; } }
      if (e.n) { const k = e.j + '\u0001' + e.n + '\u0001' + e.d; let g = G.get(k); if (!g) { g = []; G.set(k, g); } g.push(i); }
    }
    /* contreparties : dans chaque écriture, les débits ont pour contrepartie les crédits, au prorata des montants */
    const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
    for (const g of G.values()) {
      if (g.length < 2 || g.length > 80) continue;
      let tD = 0, tC = 0; for (const i of g) { tD += cents(es[i].db); tC += cents(es[i].cr); }
      if (!tD || !tC) continue;
      for (const i of g) { const a = es[i], da = cents(a.db), ca = cents(a.cr), pa = P.get(a.c);
        for (const k of g) { if (k === i) continue; const b = es[k], cl = b.c.slice(0, 2);
          if (da && b.cr) add(pa.cD, cl, da * cents(b.cr) / tC);
          if (ca && b.db) add(pa.cC, cl, ca * cents(b.db) / tD); } }
    }
    return { P, detail, type, nClo, cloture };
  }
  /* Part (0 à 1) des contreparties d'un sens qui tombent dans une classe ou un préfixe de deux chiffres. */
  function partContre(map, test) { let t = 0, v = 0; for (const [k, x] of map) { t += x; if (test(k)) v += x; } return t ? v / t : 0; }

  /* Principales écritures d'un compte (hors à-nouveaux s'il y en a d'autres), les plus fortes d'abord. */
  function principales(ds, pr, compte, n) {
    const p = pr.P.get(compte); if (!p) return [];
    let list = p.idx.map(i => ds.entries[i]); const hors = list.filter(e => !e.an); if (hors.length) list = hors;
    return list.slice().sort((a, b) => Math.max(b.db, b.cr) - Math.max(a.db, a.cr)).slice(0, n || 5)
      .map(e => ({ d: e.d, j: e.j, l: e.l || '', db: e.db, cr: e.cr, an: !!e.an, t: pr.type(e) }));
  }

  /* Ancienneté des montants non soldés d'un compte, à la date du calcul. Avec lettrage : seules les lignes non lettrées restent ouvertes.
     Sans lettrage : les règlements soldent les montants les plus anciens d'abord. Tranches en jours : < 30, 30-90, 90-180, 180-365, > 365 ;
     « ouv » : montants venant des à-nouveaux, donc antérieurs à l'exercice, sans date d'origine connue. Montants dans le sens du solde. */
  function anciennete(ds, pr, compte, cutoff) {
    const p = pr.P.get(compte), out = { b: [0, 0, 0, 0, 0], ouv: 0, total: 0, ancien: 0, lettrage: false, ok: false };
    if (!p || !pr.detail) return out;
    const par = new Map();
    for (const i of p.idx) { const e = ds.entries[i]; let l = par.get(e.a); if (!l) { l = []; par.set(e.a, l); } l.push(e); }
    for (const list of par.values()) {
      const let_ = list.some(e => e.lt), items = let_ ? list.filter(e => !e.lt) : list;
      if (let_) out.lettrage = true;
      let solde = 0; for (const e of items) solde += cents(e.db) - cents(e.cr);
      if (!solde) continue;
      const deb = solde > 0;
      let aSolder = 0; for (const e of items) aSolder += deb ? cents(e.cr) : cents(e.db);
      const sens = items.filter(e => (deb ? e.db : e.cr) > 0).sort((a, b) => (b.an ? 1 : 0) - (a.an ? 1 : 0) || a.d - b.d);
      for (const e of sens) {
        let m = cents(deb ? e.db : e.cr); const pris = Math.min(m, aSolder); aSolder -= pris; m -= pris;
        if (!m) continue;
        if (e.an) out.ouv += m; else { const a = jours(e.d, cutoff); out.b[a < 30 ? 0 : a < 90 ? 1 : a < 180 ? 2 : a < 365 ? 3 : 4] += m; }
        if (!out.ancien || e.d < out.ancien) out.ancien = e.d;
        out.total += m;
      }
    }
    out.ok = out.total > 0;
    for (let i = 0; i < 5; i++) out.b[i] /= 100; out.ouv /= 100; out.total /= 100;
    return out;
  }

  /* Montant des crédits (ou débits) d'un compte dont le libellé d'écriture correspond à un motif, hors à-nouveaux. */
  function parLibelle(ds, pr, compte, re, sens) {
    const p = pr.P.get(compte); let v = 0, ex = '';
    if (p) for (const i of p.idx) { const e = ds.entries[i]; if (e.an) continue; const m = cents(sens === 'D' ? e.db : e.cr); if (m && re.test(norm(e.l))) { v += m; if (!ex) ex = e.l; } }
    return { montant: v / 100, exemple: ex };
  }
  /* Solde le plus bas atteint par un compte au fil des dates (pour une caisse : est-elle passée créditrice ?). */
  function plusBas(ds, pr, compte) {
    const p = pr.P.get(compte); if (!p) return null;
    const list = p.idx.map(i => ds.entries[i]).sort((a, b) => (b.an ? 1 : 0) - (a.an ? 1 : 0) || a.d - b.d);
    let s = 0, min = null, quand = 0, i = 0;
    while (i < list.length) { const d = list[i].an ? 0 : list[i].d; while (i < list.length && (list[i].an ? 0 : list[i].d) === d) { s += cents(list[i].db) - cents(list[i].cr); i++; } if (min == null || s < min) { min = s; quand = d; } }
    return { min: min / 100, d: quand };
  }

  /* ----- Dossiers d'arbitrage ----- */
  /* Options d'un type de dossier : [identifiant, catégorie du montant retenu, catégorie du reste si le montant n'est retenu qu'en partie]. */
  const OPTS = {
    avv: [['immo', 'NZ'], ['service', 'NZ'], ['march', 'CRE', 'NZ'], ['treso', 'CRE', 'NZ'], ['pret', 'CRE', 'NZ'], ['invest', 'TLT', 'NZ'], ['autre', 'CRE', 'NZ'], ['exclu', 'NZ']],
    avr: [['livrer', 'NZ'], ['remb', 'DCT', 'NZ'], ['autre', 'DCT', 'NZ']],
    divers: [['certaine', 'CRE', 'NZ'], ['douteuse', 'NZ'], ['perdue', 'NZ'], ['avance', 'CRE', 'NZ'], ['charge', 'NZ'], ['groupe', 'CRE', 'NZ'], ['invest', 'TLT', 'NZ'], ['erreur', 'NZ']],
    ccd: [['reelle', 'CRE', 'NZ'], ['remun', 'NZ'], ['douteuse', 'NZ']],
    cca: [['demande', null], ['bloque', 'DLT'], ['convention', 'DCT', 'DLT'], ['quasi', 'CP'], ['prevu', 'DCT', 'DLT']],
    fisc: [['exigible', 'DCT', 'NZ'], ['future', 'DCT', 'NZ'], ['cap', 'DCT', 'NZ'], ['prov', null, 'NZ'], ['regul', 'DCT', 'NZ'], ['echeancier', 'DCT', 'DLT'], ['contestee', 'NZ']],
    fiscd: [['recup', 'CRE', 'NZ'], ['non', 'NZ']], fiscdp: [['recup', 'CRE', 'NZ'], ['acompte', 'NZ'], ['non', 'NZ']],
    caisse: [['conforme', 'LIQ'], ['reel', 'LIQ', 'NZ']],
    caissec: [['maintenir', 'LIQ'], ['erreur', 'NZ']],
    bloque: [['dispo', 'LIQ'], ['terme', 'LIQ'], ['indispo', 'NZ']],
    clients: [['recouvrable', 'CRE', 'NZ'], ['exclure', 'NZ']],
    fourd: [['recup', 'CRE', 'NZ'], ['acompte', 'NZ']],
    clic: [['avoir', 'DCT', 'NZ'], ['avance', 'NZ']],
    immo: [['exigible', 'DCT', 'DLT'], ['echeancier', 'DCT', 'DLT'], ['contestee', 'NZ'], ['avis', 'NZ']],
    divc: [['exigible', 'DCT', 'DLT'], ['echeancier', 'DCT', 'DLT'], ['nonexig', 'DLT'], ['contestee', 'NZ'], ['erreur', 'NZ']],
    divp: [['nonexig', 'NZ'], ['exigible', 'DCT', 'NZ']],
    pca: [['remb', 'DCT', 'NZ'], ['livrer', 'NZ']],
    fnp: [['realisee', 'DCT', 'NZ'], ['non', 'NZ']],
    prov15: [['non', 'CP'], ['certaine', 'DCT', 'CP']],
    immeuble: [['exploitation', 'IMM'], ['location', 'IMM'], ['revente', 'STK', 'IMM']],
    particip: [['durable', 'TLT'], ['revente', 'TIT', 'NZ'], ['dejapaye', 'NZ']],
    stocktiers: [['propre', 'STK', 'NZ'], ['tiers', 'NZ']],
    nature: [['numero', null], ['libelle', null]]
  };
  /* rubrique de la méthodologie, sujet du référentiel, incertitude propre au type (h), saisie d'un montant partiel (part) ou libre (libre : valeur de marché) */
  const TYPES = {
    avv: { m: 'creances', sujet: 'avances', h: 1, part: 1 }, avr: { m: 'dettes', sujet: 'avances', h: 1, part: 1 }, divers: { m: 'creances', sujet: 'douteuses', h: 1, part: 1 },
    ccd: { m: 'creances', sujet: 'cca', h: 1, part: 1 }, cca: { m: 'dettes', sujet: 'cca', h: 0, part: 1 }, fisc: { m: 'dettes', sujet: 'provisions', h: 0, part: 1 }, fiscd: { m: 'creances', sujet: 'douteuses', h: 0, part: 1 },
    caisse: { m: 'liquidites', sujet: null, h: 0, part: 1 }, caissec: { m: 'liquidites', sujet: null, h: 1 }, bloque: { m: 'liquidites', sujet: null, h: 0 }, clients: { m: 'creances', sujet: 'douteuses', h: 0, part: 1 },
    fourd: { m: 'creances', sujet: 'avances', h: 0, part: 1 }, clic: { m: 'dettes', sujet: 'avances', h: 0, part: 1 },
    immo: { m: 'dettes', sujet: 'dettes', h: 0, part: 1 }, divc: { m: 'dettes', sujet: 'dettes', h: 0, part: 1 }, divp: { m: 'dettes', sujet: 'dettes', h: 0, part: 1 }, pca: { m: 'dettes', sujet: 'dettes', h: 0, part: 1 }, fnp: { m: 'dettes', sujet: 'dettes', h: 0, part: 1 }, prov15: { m: 'dettes', sujet: 'dettes', h: 0, part: 1 }, immeuble: { m: 'immobilisations', sujet: null, h: 0, libre: 1 },
    particip: { m: 'titres', sujet: 'participations', h: 0, libre: 1 }, stocktiers: { m: 'stocks', sujet: 'stocks', h: 0, part: 1 }, nature: { m: 'compta', sujet: null, h: 0 }
  };
  const RE = {
    caisse: /\bcaisse|cash on hand|cash in hand|petty|especes|صندوق|نقدي/, pasCaisse: /epargne|banque|bank|credit|regional|mutuel|depots? et consign/, bloque: /bloqu|nanti|sequestre|\bgage|restricted|escrow|محجوز|مقيد/,
    fisc: /urssaf|social|securite|retraite|prevoyance|mutuelle|\btax|\btva\b|\bvat\b|impot|etat\b|tresor public|ضريب|تامينات اجتماعيه/,
    prov: /provision|\bprov\b|estim|a regulariser|regul/, immeuble: /immeuble|terrain|construction|batiment|building|\bland\b|real estate|عقار|اراضي|مباني/,
    tiers: /consign|en depot|de tiers|third part|امانه/, divers: /divers|sundry|other receiv|autres debiteurs|مدينون متنوعون/
  };
  const CAISSE = { pcg: ['53'], dz: ['53'], tn: ['54'], ohada: ['57'], ma: ['5161'], be: ['57'], ch: ['1000'] };
  const estPcg = chart => !chart || chart === 'pcg' || chart === 'dz';
  /* compte de caisse (espèces) : par le numéro quand le plan comptable est connu, sinon par le libellé */
  const estCaisse = (chart, compte, lib) => { const px = CAISSE[chart || 'pcg']; return px ? px.some(x => compte.startsWith(x)) : RE.caisse.test(lib) && !RE.pasCaisse.test(lib); };
  const SPEC = ['emprunt', 'cc', 'depot', 'pret', 'avv', 'avr', 'douteux', 'banque'];

  /* deux premiers chiffres des comptes courants d'associés présents dans le dossier (pour reconnaître une compensation avec la caisse) */
  const prefCC = ctx => { const s = new Set(); for (const r of ctx.cls.rows) if (r.tags.indexOf('cc') >= 0) s.add(r.compte.slice(0, 2));
    for (const P of ctx.pr.P.values()) if (Z.ruleFor(P.compte, ctx.chart, P.lib, P.ty, ctx.custom)[3].indexOf('cc') >= 0) s.add(P.compte.slice(0, 2)); return s; };

  function dossiers(ctx) {
    const { ds, cls, pr, cutoff, p } = ctx, M = R.methode(ctx.meth), mat = Object.assign({}, R.MATERIALITE, ctx.mat || {}), base = Math.abs(ctx.base || 0);
    const pcg = estPcg(ctx.chart), out = [];
    const materiel = x => x >= mat.montant || (base > 0 && x >= base * mat.pct / 100);
    ctx.cc2 = prefCC(ctx);
    const exer = ds.dmin && cutoff ? Math.max(1, jours(ds.dmin, cutoff) + 1) : 365;
    for (const r of cls.rows) {
      const c = r.compte, abs = Math.abs(r.solde), P = pr.P.get(c), lib = norm(r.lib), has = t => r.tags.indexOf(t) >= 0, pc = x => pcg && c.startsWith(x), D = r.side === 'D';
      if (!abs || r.defCat === 'RES') continue;
      let type = null; const why = [], d = { vars: {} };
      const mD = P ? P.D / 100 : 0, mC = P ? P.C / 100 : 0;
      if (has('avv') && D) type = 'avv';
      else if (has('avr') && !D) type = 'avr';
      else if (has('cc')) type = D ? 'ccd' : 'cca';
      else if (r.defCat === 'LIQ' && estCaisse(ctx.chart, c, lib)) {
        if (!D) type = 'caissec';
        else {
          const mois = mD / exer * 30.44, eleve = abs >= 10000 || (mois > 0 && abs > 2 * mois), comp = P ? partContre(P.cC, k => ctx.cc2.has(k)) : 0;
          if (eleve) why.push(['eleve', { mois: mois > 0 ? Math.round(abs / mois * 10) / 10 : null }]);
          if (comp > 0.02) why.push(['compens', { amount: Math.round(mC * comp * 100) / 100 }]);
          if (materiel(abs) || eleve) { type = 'caisse'; d.h = eleve || comp > 0.02; }
        }
      }
      else if (r.defCat === 'LIQ' && RE.bloque.test(lib)) type = 'bloque';
      else if ((pc('42') || pc('43') || pc('44') || (!pcg && RE.fisc.test(lib))) && (r.defCat === 'DCT' || r.defCat === 'CRE')) {
        if (!D) {
          type = 'fisc';
          const pv = parLibelle(ds, pr, c, RE.prov, 'C'), cap = pcg && /^4[234]8/.test(c);
          if (pv.montant >= 0.3 * abs || (pv.montant > 0 && materiel(pv.montant))) { d.nature = 'prov'; d.vars.prov = Math.min(abs, pv.montant); d.vars.libelle = pv.exemple; why.push(['prov', { amount: d.vars.prov, label: pv.exemple }]); d.h = true; }
          else if (cap) d.nature = 'cap';
        } else type = 'fiscd';
      }
      else if (D && r.defCat === 'CRE' && (pc('46') || pc('45') || pc('425') || pc('4287') || RE.divers.test(lib))) type = 'divers';
      else if (D && r.defCat === 'CRE' && pc('41') && !has('douteux')) type = 'clients';
      else if (D && r.defCat === 'CRE' && pc('40')) type = 'fourd';
      else if (!D && r.defCat === 'DCT' && pc('41')) type = 'clic';
      else if (D && r.defCat === 'IMM' && (pc('211') || pc('212') || pc('213') || RE.immeuble.test(lib))) type = 'immeuble';
      else if (D && r.defCat === 'TLT') type = 'particip';
      else if (D && r.defCat === 'STK' && RE.tiers.test(lib)) type = 'stocktiers';
      if (!type && !r.inconnu && r.lib && !R.cautionRecue(r)) {                                  /* le libellé dit autre chose que le numéro */
        const g = Z.generic(r.lib, ''), gc = D ? g[1] : g[2];
        if (!g[4] && gc !== 'RES' && g[3].some(t => SPEC.indexOf(t) >= 0) && Z.poids(gc, p) !== Z.poids(r.defCat, p)) { type = 'nature'; d.alt = gc; why.push(['libelle', { cat: gc }]); }
      }
      /* grille de déductibilité des dettes : les comptes « à analyser » ou « oui, si » reçoivent leur question */
      const g15 = pcg && !D ? R.dette(c) : null;
      if (!type && g15 && !r.inconnu) type = { '404': 'immo', '467': 'divc', '457': 'divp', '487': 'pca', '408': 'fnp', '15': 'prov15' }[g15.id] || null;
      if (!type) continue;
      const T = TYPES[type];
      /* signaux tirés des écritures */
      const age = (type === 'divers' || type === 'clients' || type === 'avv' || type === 'ccd' || type === 'fourd' || type === 'fiscd') ? anciennete(ds, pr, c, cutoff) : null;
      if (age && age.ok) {
        const vieux = age.b[4] + age.ouv;
        if (vieux >= 0.25 * abs && materiel(vieux)) why.push(['ancien', { amount: vieux, date: age.ancien }]);
        else if (type === 'clients' && age.b[3] >= 0.25 * abs && materiel(age.b[3])) why.push(['retard', { amount: age.b[3] }]);
      }
      if (P && pr.detail) {
        /* solde sans mouvement : un signal pour une créance ou une dette d'exploitation, pas pour un immeuble, des titres ou un compte courant stable */
        if (!P.n && P.an && ['divers', 'ccd', 'clients', 'avv', 'avr', 'fourd', 'clic', 'fiscd'].indexOf(type) >= 0) why.push(['sansmvt', {}]);
        if (type === 'divers' || type === 'ccd') {
          const clo = (D ? P.cloC : P.cloD) / 100, ch = partContre(D ? P.cC : P.cD, k => k[0] === '6');
          if (clo >= 0.3 * Math.max(mD, mC, 1) && clo > 0) why.push([ch >= 0.5 ? 'odcharges' : 'odclo', { amount: clo }]);
        }
      }
      if (type === 'clients' && !why.length && !materiel(abs)) continue;   /* petites créances clients récentes : rien à signaler */
      if (type === 'cca') why.push(['double', {}]);
      /* options, selon la méthode retenue */
      /* comptes 42 : ce sont les salariés (dettes ou avances). Même mécanique que les dettes et créances fiscales, mais leurs propres mots et réponses (tx) */
      const cur = r.cat, tx = pc('42') && (type === 'fisc' || type === 'fiscd') ? type + 'p' : type;
      const opts = (OPTS[tx] || OPTS[type]).map(([id, cat, rest]) => {
        if (type === 'cca' && id === 'demande') cat = M.cca === 'deduire' ? 'DCT' : M.cca === 'jamais' ? 'CP' : 'DLT';
        if (type === 'fisc' && id === 'prov') cat = M.provisions === 'certaines' ? 'NZ' : 'DCT';
        if (type === 'nature') cat = id === 'numero' ? r.defCat : d.alt;
        return { id, cat, rest: rest || null };
      }).filter(o => !(M.cca === 'jamais' && type === 'cca' && (o.id === 'convention' || o.id === 'prevu')));
      /* participations par transparence : la quote-part de l'actif zakatable net de la société détenue se saisit, et compte en entier */
      const transp = type === 'particip' && M.participations === 'transparence';
      if (transp) { opts.unshift({ id: 'transp', cat: 'TIT', rest: null }); why.push(['transp', {}]); d.h = true; }
      /* traitement par défaut : celui du classement d'origine (les résultats ne changent pas tant qu'on ne décide rien) */
      let def = null;
      if (type === 'avv') def = M.avances === 'nature' ? null : 'exclu';
      else if (type === 'avr') def = 'livrer';
      else if (type === 'fisc') def = d.nature === 'prov' ? 'prov' : d.nature === 'cap' ? 'cap' : 'exigible';
      else if (type === 'cca') def = 'demande';
      else if (transp) def = null;
      else def = (opts.find(o => o.cat === r.defCat) || {}).id || null;
      /* garde-fou : le traitement par défaut ne déplace jamais un compte ; à défaut de réponse équivalente au classement d'origine, la question reste ouverte */
      if (def && !transp) { const o = opts.find(x => x.id === def); if (!o || (o.cat !== r.defCat && !(type === 'avv' && M.avances === 'nature'))) def = (opts.find(x => x.cat === r.defCat) || {}).id || null; }
      /* provision estimative non déduite par la méthode : seule la part certaine reste en dette, sans attendre de décision */
      const auto = type === 'fisc' && d.nature === 'prov' && M.provisions === 'certaines' ? { opt: 'exigible', part: Math.round((abs - d.vars.prov) * 100) / 100 } : null;
      /* enjeu : écart d'assiette le plus fort entre deux réponses possibles */
      const w0 = Z.poids(cur, p); let enjeu = 0;
      for (const o of opts) enjeu = Math.max(enjeu, Math.abs((Z.poids(o.cat, p) - w0) * abs), o.rest ? Math.abs((Z.poids(o.rest, p) - w0) * abs) : 0);
      if (type === 'caisse' || type === 'bloque' || type === 'clients' || type === 'divers' || type === 'fiscd') enjeu = Math.max(enjeu, abs * w0);
      const haut = T.h || d.h || why.some(x => x[0] === 'ancien' || x[0] === 'odcharges' || x[0] === 'sansmvt' || x[0] === 'libelle');
      let lvl = type === 'caissec' ? 'R' : ((type === 'avv' && M.avances === 'nature') || transp) && materiel(enjeu) ? 'R' : haut ? (materiel(enjeu) ? 'R' : enjeu >= mat.montant / 5 ? 'O' : 'V') : (materiel(enjeu) ? 'O' : 'V');
      /* choix arrêtés par le cabinet : appliqués sans question (la réponse reste modifiable) */
      if (type === 'cca' && M.cca === 'jamais') lvl = 'V';
      if (type === 'fisc' && (pc('42') || pc('43')) && (d.nature === 'prov' || d.nature === 'cap') && M.provisions === 'deduire') lvl = 'V';
      if (g15 && lvl !== 'R') {
        if (g15.v === 'A' || type === 'divp') lvl = enjeu >= mat.montant / 5 ? 'O' : 'V';
        else if ((g15.v === 'O' || type === 'fnp' || type === 'prov15') && !why.length) lvl = 'V';      /* traitement arrêté par la grille : appliqué sans question */
      }
      out.push({ id: type + ':' + r.key, type, tx, key: r.key, compte: c, lib: r.lib, side: r.side, solde: r.solde, montant: abs, cat: cur, defCat: r.defCat, m: T.m, sujet: T.sujet, level: lvl, enjeu: Math.round(enjeu * 100) / 100,
        why, opts, def, auto, part: !!T.part, libre: !!T.libre, nature: d.nature || null, vars: d.vars, age: age && age.ok ? age : null, entries: principales(ds, pr, c, 5), mvtD: mD, mvtC: mC, an: P ? P.an / 100 : 0 });
    }
    const rank = { R: 0, O: 1, V: 2 };
    return out.sort((a, b) => rank[a.level] - rank[b.level] || b.enjeu - a.enjeu);
  }

  /* ----- Anomalies comptables ----- */
  function anomalies(ctx) {
    const { ds, cls, pr, cutoff, det } = ctx, out = [], pcg = estPcg(ctx.chart);
    const cc2 = prefCC(ctx);
    const add = (niv, code, r, vars) => out.push({ niv, code, compte: r ? r.compte : '', lib: r ? r.lib : '', montant: r ? Math.abs(r.solde) : 0, vars: vars || {} });
    if (Math.abs(ds.ecart) >= 0.01) add('R', 'desequilibre', null, { amount: ds.ecart });
    for (const r of cls.rows) {
      const c = r.compte, lib = norm(r.lib), D = r.side === 'D', pc = x => pcg && c.startsWith(x);
      const caisse = r.defCat === 'LIQ' && estCaisse(ctx.chart, c, lib);
      if (caisse && !D) add('R', 'caissec', r);
      if (caisse && D && pr.detail) { const b = plusBas(ds, pr, c); if (b && b.min < -0.005) add('O', 'caisseneg', r, { amount: -b.min, date: b.d }); }
      if (pc('58') && Math.abs(r.solde) >= 0.01) add('O', 'virint', r);
      if (r.tags.indexOf('attente') >= 0 && Math.abs(r.solde) >= 0.01) add('O', 'attente', r);
      if (r.tags.indexOf('banque') >= 0 && !D && !caisse) add('I', 'banquec', r);
      if (r.tags.indexOf('cc') >= 0 && D) add('O', 'ccdeb', r);
      if (pcg && /^511/.test(c) && D && pr.detail) { const a = anciennete(ds, pr, c, cutoff), vieux = a.b[1] + a.b[2] + a.b[3] + a.b[4] + a.ouv; if (a.ok && vieux >= 0.01) add('O', 'cheques', r, { amount: vieux, date: a.ancien }); }
      if (pc('40') && D && r.tags.indexOf('avv') < 0 && Math.abs(r.solde) >= 0.01) add('I', 'fourdeb', r);
      if (pc('41') && !D && r.tags.indexOf('avr') < 0 && Math.abs(r.solde) >= 0.01) add('I', 'clicre', r);
      if (caisse && pr.detail) { const P = pr.P.get(c), q = P ? partContre(P.cC, k => cc2.has(k)) : 0; if (q > 0.02) add('O', 'compens', r, { amount: Math.round(P.C * q) / 100 }); }
      if (r.defCat === 'LIQ' && D && RE.bloque.test(lib)) add('O', 'bloque', r);
    }
    /* négoce ou restauration sans stock : achats et ventes de marchandises significatifs, aucun stock en comptabilité */
    if (det) { const pl = cls.pl || [], sum = t => pl.reduce((s, x) => s + (x.tags.indexOf(t) >= 0 ? x.solde : 0), 0), achats = sum('achat'), ventes = -sum('ventem');
      const stock = cls.rows.some(r => r.defCat === 'STK' && Math.abs(r.solde) >= 0.01);
      if (!stock && achats >= 5000 && ventes > 0) add('O', 'stocknul', null, { purchases: achats, sales: ventes }); }
    /* arrêté à la date de clôture sans aucune écriture d'inventaire */
    if (ds.kind === 'journal' && pr.detail && cutoff === pr.cloture && !pr.nClo) add('O', 'nocloture', null, {});
    return out;
  }

  /* ----- Évolution quotidienne de l'assiette (ḥawl) ----- */
  /* catOf(compte, libellé, type, sens) → catégorie. Une écriture modifie le solde d'un compte (et d'un tiers) ; l'assiette est la somme des soldes
     pondérés par leur catégorie. Résultat : un point par date où l'assiette a changé, les fins de mois, la part des opérations diverses dans chaque
     mois et la contribution de chaque compte à chaque fin de mois. Valeurs comptables, sans les corrections saisies. */
  function serie(ds, cutoff, catOf, p, pr, du) {
    if (ds.kind !== 'journal' || !ds.dmin || !cutoff) return null;
    const bal = new Map(), wc = new Map(), cc = new Map(), es = ds.entries;
    const w = (e, side) => { const k = e.c + '|' + side; let v = wc.get(k); if (v === undefined) { const cat = catOf(e.c, e.cl, e.ty, side); v = cat === 'RES' ? 0 : Z.poids(cat, p) * (cat === 'DCT' && p.partDette ? p.partDette(e.c, side) : 1); wc.set(k, v); cc.set(k, cat); } return v; };
    const val = (e, b) => b === 0 ? 0 : w(e, b > 0 ? 'D' : 'C') * b;
    let fz = 0;
    const apply = e => { const k = e.c + '\u0001' + e.a, b0 = bal.get(k) || 0, b1 = b0 + cents(e.db) - cents(e.cr), dv = val(e, b1) - val(e, b0); bal.set(k, b1); fz += dv; return dv; };      /* p.partDette : part déductible d'une dette selon son origine */
    const type = pr ? pr.type : (e => e.an ? 'AN' : jtype(e.j, ''));
    const an = [], reste = [];
    for (const e of es) { if (e.d > cutoff) continue; (e.an ? an : reste).push(e); }
    reste.sort((a, b) => a.d - b.d);
    for (const e of an) apply(e);
    const r2 = x => Math.round(x) / 100, ym = d => Math.floor(d / 100);
    const pts = [], mois = [], comptes = () => { const m = new Map(); for (const [k, b] of bal) { if (!b) continue; const c = k.split('\u0001')[0], v = val({ c, cl: '', ty: '' }, b); if (v) m.set(c, (m.get(c) || 0) + v); } return m; };
    /* même assiette, ventilée par catégorie (dettes en négatif) : la somme des catégories redonne l'assiette de la date */
    const cats = () => { const m = {}; for (const [k, b] of bal) { if (!b) continue; const c = k.split('\u0001')[0], v = val({ c, cl: '', ty: '' }, b); if (v) { const q = cc.get(c + '|' + (b > 0 ? 'D' : 'C')); m[q] = (m[q] || 0) + v; } } for (const q in m) m[q] = r2(m[q]); return m; };
    /* période qui commence après les premières écritures : tout ce qui la précède forme la situation d'ouverture */
    const debut = du > ds.dmin && du <= cutoff ? du : ds.dmin; let i = 0;
    while (i < reste.length && reste[i].d < debut) apply(reste[i++]);
    const ouverture = an.length || i ? r2(fz) : null, catsOuv = cats();
    let cur = { m: ym(debut), od: 0, clo: 0 }, snapOuv = comptes();
    const finMois = () => { mois.push({ m: cur.m, fz: r2(fz), od: r2(cur.od), clo: r2(cur.clo), comptes: comptes(), cats: cats() }); };
    while (i < reste.length) {
      const d = reste[i].d;
      while (ym(d) > cur.m) { finMois(); cur = { m: cur.m % 100 === 12 ? cur.m + 89 : cur.m + 1, od: 0, clo: 0 }; }
      while (i < reste.length && reste[i].d === d) { const e = reste[i], dv = apply(e); if (type(e) === 'OD') { cur.od += dv; if (pr && e.d === pr.cloture) cur.clo += dv; } i++; }
      pts.push({ d, fz: r2(fz) });
    }
    while (ym(cutoff) > cur.m) { finMois(); cur = { m: cur.m % 100 === 12 ? cur.m + 89 : cur.m + 1, od: 0, clo: 0 }; }
    finMois();
    return { ouverture, snapOuv, catsOuv, pts, mois, fin: r2(fz), debut, cutoff };
  }
  /* Position par rapport au seuil, jour par jour : premier franchissement, passages sous le seuil, nombre de jours au-dessus, point le plus bas. */
  function hawl(s, seuil) {
    if (!s || !(seuil > 0)) return null;
    const j0 = jd(s.debut), jf = jd(s.cutoff), seq = [];
    if (s.ouverture != null) seq.push({ j: j0, fz: s.ouverture, ouv: true });
    for (const x of s.pts) { const j = jd(x.d); if (seq.length && seq[seq.length - 1].j === j && !seq[seq.length - 1].ouv) seq[seq.length - 1].fz = x.fz; else seq.push({ j, fz: x.fz }); }
    if (!seq.length) return null;
    let premier = null, premierOuv = false, dessus = 0, total = 0, min = null, minJ = 0; const sous = []; let enc = null;
    for (let i = 0; i < seq.length; i++) {
      const x = seq[i], fin = i + 1 < seq.length ? seq[i + 1].j : jf + 1, n = Math.max(0, fin - x.j), ok = x.fz > 0 && x.fz >= seuil;
      /* l'ouverture et les écritures du premier jour tombent le même jour : seule la dernière valeur du jour compte pour la durée */
      total += n; if (ok) dessus += n;
      if (n > 0 || i === seq.length - 1) { if (min == null || x.fz < min) { min = x.fz; minJ = x.j; } }
      if (ok && premier == null) { premier = x.j; premierOuv = !!x.ouv; }
      if (n > 0) { if (!ok) { if (!enc) enc = { du: x.j, au: fin - 1, min: x.fz }; else { enc.au = fin - 1; if (x.fz < enc.min) enc.min = x.fz; } } else if (enc) { sous.push(enc); enc = null; } }
    }
    if (enc) sous.push(enc);
    const finOk = s.fin > 0 && s.fin >= seuil;
    /* dernière entrée au-dessus du seuil : c'est d'elle que court l'année lunaire pour l'avis qui exige la continuité */
    const reprise = sous.length && finOk ? sous[sous.length - 1].au + 1 : premier;
    return { premier: premier == null ? null : dj(premier), premierOuv, jours: total, dessus, sous: sous.map(x => ({ du: dj(x.du), au: dj(x.au), jours: x.au - x.du + 1, min: x.min })),
      min, minDate: dj(minJ), finOk, continu: !sous.length && premier != null && premier <= j0, debutOk: s.ouverture != null ? s.ouverture > 0 && s.ouverture >= seuil : null,
      reprise: reprise == null ? null : dj(reprise), anniversaire: reprise == null ? null : dj(reprise + 354), tenue: reprise == null ? 0 : jf - reprise + 1 };
  }
  /* Variations mensuelles de plus de « seuil » (30 % par défaut) : comptes qui les expliquent et part des opérations diverses.
     lib(compte) → libellé ; le premier point est l'ouverture si elle est connue. */
  function variations(s, lib, seuil) {
    if (!s) return [];
    const out = [], q = seuil == null ? 0.3 : seuil;
    let prev = s.ouverture != null ? { fz: s.ouverture, comptes: s.snapOuv, m: null } : null;
    for (const m of s.mois) {
      if (prev && Math.abs(prev.fz) >= 0.01) {
        const dv = Math.round((m.fz - prev.fz) * 100) / 100, pct = dv / Math.abs(prev.fz);
        if (Math.abs(pct) > q) {
          const keys = new Set([...prev.comptes.keys(), ...m.comptes.keys()]), list = [];
          for (const c of keys) { const a = (prev.comptes.get(c) || 0) / 100, b = (m.comptes.get(c) || 0) / 100, x = Math.round((b - a) * 100) / 100; if (Math.abs(x) >= 0.01) list.push({ compte: c, lib: lib ? lib(c) : '', avant: a, apres: b, delta: x }); }
          list.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
          const partOD = dv ? m.od / dv : 0, partClo = dv ? m.clo / dv : 0;
          out.push({ m: m.m, de: prev.fz, a: m.fz, delta: dv, pct, comptes: list.slice(0, 6), od: m.od, clo: m.clo, partOD, partClo, cloture: partClo >= 0.5, diverses: partOD >= 0.5 });
        }
      }
      prev = m;
    }
    return out;
  }
  /* Contrôle à proposer pour un compte responsable d'une variation. */
  function controle(compte, tags, lib, chart) {
    const pcg = estPcg(chart), l = norm(lib), has = t => (tags || []).indexOf(t) >= 0, pc = x => pcg && compte.startsWith(x);
    if (has('cc') || pc('455')) return 'cc';
    if (estCaisse(chart, compte, l)) return 'caisse';
    if (has('banque') || pc('51')) return 'banque';
    if (pc('42')) return 'paie';
    if (pc('43') || pc('44') || RE.fisc.test(l)) return 'fisc';
    if (pc('46') || pc('45')) return 'divers';
    if (pc('41')) return 'clients';
    if (pc('40')) return 'fourn';
    if (pc('3')) return 'stock';
    if (has('emprunt') || pc('16')) return 'emprunt';
    return 'autre';
  }

  /* ----- Tableau d'amortissement d'un emprunt ----- */
  /* lignes : tableau { header, rows } (FEC.table) ; colonnes reconnues par leur intitulé : date d'échéance, capital amorti, intérêts, capital restant dû.
     Rend, à la date du calcul : le capital des échéances des douze mois suivants (seule part déductible), le capital au-delà, les intérêts de ces
     douze mois (jamais déduits : ils ne sont pas encore dus), et le capital restant dû d'après le tableau. */
  function echeancier(tbl, cutoff, num, date) {
    /* l'en-tête est la première ligne qui nomme une date et un capital */
    let H = tbl.header.map(h => norm(h)), rows = tbl.rows; const find = re => H.findIndex(h => re.test(h));
    for (let k = 0; k < Math.min(rows.length, 10) && (find(/date|echeance|due|تاريخ/) < 0 || find(/capital|amorti|principal|اصل/) < 0); k++) { H = rows[k].map(h => norm(h)); rows = tbl.rows.slice(k + 1); }
    const iD = find(/date|echeance|due|تاريخ/), iI = find(/interet|interest|فائد/), iR = find(/restant|crd|outstanding|remaining|balance|solde|متبقي/);
    let iC = H.findIndex((h, i) => i !== iR && i !== iI && /capital|amorti|principal|اصل/.test(h));
    if (iD < 0 || iC < 0) return null;
    const fin = dj(jd(cutoff) + 365); let n = 0, c12 = 0, i12 = 0, apres = 0, echu = 0, crd = null, crdD = 0;
    for (const r of rows) {
      const d = date(r[iD]); if (!d) continue;
      const c = cents(num(r[iC])) || 0, it = iI >= 0 ? cents(num(r[iI])) || 0 : 0; n++;
      if (d <= cutoff) { echu += c; if (iR >= 0 && d >= crdD) { const v = num(r[iR]); if (Number.isFinite(v)) { crd = v; crdD = d; } } }
      else if (d <= fin) { c12 += c; i12 += it; } else apres += c;
    }
    if (!n) return null;
    return { n, capital12: c12 / 100, interets12: i12 / 100, capitalApres: apres / 100, rembourse: echu / 100, crd: crd != null ? crd : (c12 + apres) / 100, fin };
  }

  /* Comptabilité tenue à jour ? Dernière écriture, hors soldes d'ouverture, de chaque grande famille de comptes, et stock resté à sa valeur d'ouverture. */
  const FAMILLES = [['banque', /^51[24]/], ['ventes', /^70/], ['achats', /^60/], ['charges', /^6[12]/], ['paie', /^64/]];
  function fraicheur(ds, cutoff) {
    const last = {}, deb = ds.joint || ds.dmin; let stk = 0, mvt = false;
    for (const e of ds.entries) {
      if (e.d > cutoff) continue;
      if (/^3/.test(e.c)) { stk += Math.round(e.db * 100) - Math.round(e.cr * 100); if (!e.an && e.d > deb) mvt = true; }
      if (!e.an) for (const [id, re] of FAMILLES) if (re.test(e.c) && e.d > (last[id] || 0)) last[id] = e.d;
    }
    return { groupes: FAMILLES.filter(([id]) => last[id]).map(([id]) => ({ id, last: last[id], jours: jours(last[id], cutoff) })), stock: { solde: stk / 100, fige: stk > 0 && !mvt } };
  }

  return { fraicheur, echeancier, estCaisse, jtype, profils, principales, anciennete, parLibelle, plusBas, dossiers, anomalies, serie, hawl, variations, controle, jours, jd, dj, OPTS, TYPES };
})();
if (typeof module !== 'undefined') module.exports = ANALYSE;
