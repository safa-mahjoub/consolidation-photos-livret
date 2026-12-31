/* ---------- Arbitrages, scénarios et fiabilité ----------
   Applique les décisions prises sur les dossiers d'arbitrage sans toucher aux écritures ni au classement d'origine : chaque décision produit une copie
   des lignes concernées, éventuellement scindées (montant retenu / reste). Calcule l'incidence de chaque réponse possible, l'enveloppe mini / retenu /
   maxi, le passage de l'assiette comptable à l'assiette corrigée et le statut de fiabilité du calcul. Fonctions pures : rien n'est lu dans la page. */
const ARBITRAGE = (() => {
  const node = typeof module !== 'undefined' && typeof ZAKAT === 'undefined';
  const Z = node ? require('./zakat.js') : ZAKAT, R = node ? require('./rules.js') : RULES;
  const cents = Z.cents;

  /* Classement tenant compte de la méthode : les règles du référentiel déplacent la catégorie par défaut de certains comptes (créances douteuses,
     comptes courants d'associés). Un reclassement manuel reste prioritaire. */
  function classer(bals, overrides, chart, custom, meth) {
    const cls = Z.classify(bals, overrides || {}, chart, custom);
    for (const r of cls.rows) {
      const c = R.categorie(meth, r); if (!c) continue;
      r.defCat = c;
      if (!(overrides && overrides[r.key])) { r.cat = c; r.montant = r.solde * Z.CATS[c].sens || 0; }
      r.modifie = r.cat !== r.defCat;
    }
    return cls;
  }

  /* Catégorie d'un compte à n'importe quelle date (pour l'évolution de l'assiette) : décision prise sur le compte, sinon reclassement manuel,
     sinon règle de la méthode, sinon plan comptable. decisions : Map « compte|sens » → catégorie. */
  function categoriseur(overrides, chart, custom, meth, decisions) {
    return (compte, lib, type, side) => {
      const k = compte + '|' + side;
      if (decisions && decisions.has(k)) return decisions.get(k);
      const rule = Z.ruleFor(compte, chart, lib, type, custom), o = overrides && overrides[k];
      if (o && Z.permis(side === 'D' ? rule[1] : rule[2], rule, o)) return o;
      return R.categorie(meth, { tags: rule[3], side, compte, lib, defCat: side === 'D' ? rule[1] : rule[2] }) || (side === 'D' ? rule[1] : rule[2]);
    };
  }

  /* Réponse en vigueur pour un dossier : décision saisie, sinon reclassement manuel de la ligne, sinon traitement automatique de la méthode,
     sinon traitement par défaut. st : fait (décidé), manuel (reclassé à la main), todo (arbitrage obligatoire), reco (confirmation recommandée), auto. */
  function etat(d, dec, row) {
    const u = dec && dec[d.id], o = u && d.opts.find(x => x.id === u.opt);
    if (o) return { opt: o, part: u.part == null ? null : u.part, src: 'user', st: 'fait', just: u.just || '', at: u.at || '', by: u.by || '', valeur: u.valeur == null ? null : u.valeur };
    if (row && row.modifie) return { opt: null, part: null, src: 'manuel', st: 'manuel' };
    const base = d.auto ? { opt: d.opts.find(x => x.id === d.auto.opt), part: d.auto.part, src: 'auto' } : { opt: d.def ? d.opts.find(x => x.id === d.def) : null, part: null, src: 'def' };
    return Object.assign(base, { st: d.level === 'R' ? 'todo' : d.level === 'O' ? 'reco' : 'auto' });
  }
  /* Lignes produites par une réponse : [catégorie, solde signé]. part : montant retenu (dans le sens du solde) ; valeur : valeur de marché qui
     remplace le montant comptable (immeuble destiné à la revente, titres). */
  function lignes(d, row, opt, part, valeur) {
    const s = cents(row.solde), sg = s < 0 ? -1 : 1, abs = Math.abs(s), cat = opt && opt.cat ? opt.cat : row.cat;
    if (!opt) return [[row.cat, s]];
    if (valeur != null && d.libre && opt.cat && opt.cat !== row.defCat) return [[cat, sg * Math.max(0, cents(valeur))]];
    if (part == null || !opt.rest) return [[cat, s]];
    const p = Math.min(abs, Math.max(0, cents(part)));
    const out = []; if (p) out.push([cat, sg * p]); if (abs - p) out.push([opt.rest, sg * (abs - p)]);
    return out;
  }
  /* stock corrigé par l'utilisateur : la correction ne vaut que si la réponse laisse le compte en stocks */
  const corrStock = (row, L, p) => { const v = p.stk ? Z.stockSaisi(row, p.stk) : null; if (v == null || !L.some(x => x[0] === 'STK')) return 0; return v - L.reduce((t, [c, s]) => t + (c === 'STK' ? s : 0), 0); };
  const poidsLignes = (L, p) => L.reduce((t, [cat, s]) => t + Z.poids(cat, p) * s, 0);       /* en centimes */

  /* Applique les décisions : rend de nouvelles lignes (les originales ne sont pas modifiées) et l'état de chaque dossier. */
  function appliquer(rows, dossiers, dec, p) {
    const byKey = new Map(); for (const d of dossiers) byKey.set(d.key, d);
    const out = [], etats = new Map();
    for (const r of rows) {
      const d = byKey.get(r.key);
      if (!d) { out.push(r); continue; }
      const e = etat(d, dec, r); etats.set(d.id, e);
      if (e.src === 'manuel' || !e.opt) { out.push(r); e.lignes = [[r.cat, cents(r.solde)]]; continue; }
      const L = lignes(d, r, e.opt, e.part, e.valeur); e.lignes = L;
      L.forEach(([cat, s], i) => out.push(Object.assign({}, r, { key: i ? r.key + '#' + i : r.key, cat, solde: s / 100, montant: s / 100 * Z.CATS[cat].sens || 0, via: d.id, opt: e.opt.id, partie: L.length > 1 ? (i ? 'reste' : 'retenu') : null,
        modifie: cat !== r.defCat, base: r.solde })));
    }
    for (const [id, e] of etats) { e.contrib = poidsLignes(e.lignes, p) / 100; e.retenu = e.lignes.reduce((t, [cat, s]) => t + (Z.poids(cat, p) ? Math.abs(s) : 0), 0) / 100; }
    return { rows: out, etats };
  }

  /* Assiette obtenue si les lignes d'un dossier devenaient L. Avec la règle de l'origine des dettes, la part déductible dépend de toute la balance :
     l'assiette est alors recalculée en entier. */
  const assietteAvec = (d, row, L, res, p) => Z.compute(res.rows.filter(r => r.key.split('#')[0] !== d.key).concat(L.map(([cat, s], i) => Object.assign({}, row, { key: i ? d.key + '#' + i : d.key, cat, solde: s / 100, montant: s / 100 * Z.CATS[cat].sens || 0 }))), p).fczCorrigee;
  const mesure = (d, row, res, p) => p.orig && res && res.rows ? L => cents(assietteAvec(d, row, L, res, p)) : L => poidsLignes(L, p) + corrStock(row, L, p);

  /* Incidence de chaque réponse possible d'un dossier, par rapport au calcul en cours : écart d'assiette et écart de zakât. */
  function incidences(d, row, e, res, p) {
    const L0 = e && e.lignes ? e.lignes : [[row.cat, cents(row.solde)]], tot = mesure(d, row, res, p), cur = tot(L0);
    return d.opts.map(o => {
      const choisi = e && e.opt && e.opt.id === o.id && e.src === 'user';
      const v = tot(lignes(d, row, o, choisi ? e.part : null, choisi ? e.valeur : null)), delta = (v - cur) / 100;
      const fz = Math.round((res.fczCorrigee + delta) * 100) / 100, zk = Z.zakatPour(fz, res);
      return { id: o.id, assiette: delta, zakat: Math.round((zk - res.zakatDue) * 100) / 100, zakatTotale: zk, fz };
    });
  }
  /* Plage d'un dossier non tranché : contribution la plus faible et la plus forte parmi les réponses que la méthode admet (montant retenu en entier
     ou pas du tout quand la réponse admet un montant partiel). */
  function plage(d, row, e, p, res) {
    const L0 = e && e.lignes ? e.lignes : [[row.cat, cents(row.solde)]], tot = mesure(d, row, res, p), cur = tot(L0);
    let min = cur, max = cur;
    for (const o of d.opts) for (const part of (d.part && o.rest ? [null, 0] : [null])) { const v = tot(lignes(d, row, o, part, null)); if (v < min) min = v; if (v > max) max = v; }
    return { min: (min - cur) / 100, max: (max - cur) / 100 };
  }

  /* Tableau de synthèse du simulateur.
     initiale : assiette tirée de la comptabilité avec le traitement standard de la méthode, sans reclassement, sans décision et sans correction saisie ;
     retraitements : chaque écart entre ce traitement standard et le calcul retenu (décisions, reclassements manuels, corrections chiffrées) ;
     mini / maxi : ce que deviendrait la zakât si les dossiers encore ouverts recevaient leur réponse la plus basse ou la plus haute.
     hyp : hypothèses chiffrées encore ouvertes venant d'ailleurs que des dossiers ({ id, min, max } en écart d'assiette). */
  function synthese(ctx) {
    const { cls, dossiers, dec, p, res, hyp } = ctx, ap = ctx.applique, P0 = Object.assign({}, p, { complementStocks: 0, partCT: 0, creancesPerdues: 0, stocksInvendus: 0, interetsAutres: 0, interetsRecus: 0, valeurTIT: null, valeurTLT: null, stk: null, aj: null, orig: null,
      ratioTitresLT: Z.DEFAULTS.ratioTitresLT, associes: p.associes });
    /* traitement standard : catégorie par défaut de chaque compte, dossiers à leur traitement automatique */
    const std = cls.rows.map(r => r.cat === r.defCat ? r : Object.assign({}, r, { cat: r.defCat, montant: r.solde * Z.CATS[r.defCat].sens || 0, modifie: false }));
    const a0 = appliquer(std, dossiers, {}, P0), r0 = Z.compute(a0.rows, P0);
    const retr = [], add = (type, id, label, v, x) => { v = Math.round(v * 100) / 100; if (Math.abs(v) >= 0.005) retr.push(Object.assign({ type, id, label, montant: v }, x || {})); };
    const byKey = new Map(); for (const d of dossiers) byKey.set(d.key, d);
    /* part des dettes non déduite d'après leur origine : rattachée à la décision qui a fait entrer la dette, le reste sur une ligne propre */
    const nd = new Map(); if (res.origine) for (const l of res.origine.lignes) { const k = l.key.split('#')[0]; nd.set(k, (nd.get(k) || 0) + cents(l.nonDeduit)); }
    const prend = k => { const v = nd.get(k) || 0; nd.delete(k); return v / 100; };
    for (const r of cls.rows) {
      const d = byKey.get(r.key);
      if (d) { const e = ap.etats.get(d.id), e0 = a0.etats.get(d.id); if (e && e0) { const v = e.contrib - e0.contrib; add(e.src === 'manuel' ? 'manuel' : 'dossier', d.id, r.compte, v + (Math.abs(v) >= 0.005 ? prend(r.key) : 0), { compte: r.compte, lib: r.lib, opt: e.opt ? e.opt.id : null, dtype: d.tx }); } }
      else if (r.cat !== r.defCat) add('manuel', r.key, r.compte, (Z.poids(r.cat, p) - Z.poids(r.defCat, p)) * r.solde + prend(r.key), { compte: r.compte, lib: r.lib, cat: r.cat });
    }
    const sans = !!p.sansDettes, si = !!p.sansInterets;
    add('corr', 'stk', 'stockreel', res.stockCorr || 0);
    add('corr', 'ajliq', 'ajliq', res.ajLiq || 0); add('corr', 'ajcre', 'ajcre', res.ajCre || 0); add('corr', 'ajdet', 'ajdet', -(res.ajDet || 0));
    add('corr', 'complementStocks', 'stock', p.complementStocks || 0);
    add('corr', 'partCT', 'ct', sans ? 0 : -(p.partCT || 0) + prend('partCT'));
    { let v = 0; for (const x of nd.values()) v += x; add('corr', 'origine', 'origine', v / 100); }
    add('corr', 'creancesPerdues', 'depcre', -(p.creancesPerdues || 0));
    add('corr', 'stocksInvendus', 'invendus', -(p.stocksInvendus || 0));
    add('corr', 'interetsAutres', 'intpaid', si || sans ? 0 : (p.interetsAutres || 0));
    add('corr', 'interetsRecus', 'intrec', si ? 0 : -(p.interetsRecus || 0));
    if (p.valeurTIT != null) add('corr', 'valeurTIT', 'tit', p.valeurTIT - res.t.TIT);
    if (p.valeurTLT != null || p.ratioTitresLT !== Z.DEFAULTS.ratioTitresLT) add('corr', 'titresLT', 'tlt', res.titresLT - Z.fois(res.t.TLT, Z.DEFAULTS.ratioTitresLT));
    let pos = 0, neg = 0; for (const x of retr) { if (x.montant > 0) pos += cents(x.montant); else neg += cents(x.montant); }
    const ecart = cents(res.fczCorrigee) - cents(r0.fczCorrigee) - pos - neg;      /* ce que les lignes ci-dessus n'expliquent pas (interactions entre corrections) */
    if (ecart) { retr.push({ type: 'autre', id: 'autre', label: 'autre', montant: ecart / 100 }); if (ecart > 0) pos += ecart; else neg += ecart; }
    /* enveloppe des dossiers encore ouverts */
    let dMin = 0, dMax = 0, ouverts = 0;
    for (const d of dossiers) {
      const e = ap.etats.get(d.id); if (!e || e.st === 'fait' || e.st === 'manuel' || e.st === 'auto') continue;
      const row = cls.rows.find(r => r.key === d.key), g = plage(d, row, e, p, res); dMin += cents(g.min); dMax += cents(g.max); ouverts++;
    }
    for (const h of hyp || []) { dMin += cents(Math.min(0, h.min)); dMax += cents(Math.max(0, h.max)); ouverts++; }
    const fzMin = (cents(res.fczCorrigee) + dMin) / 100, fzMax = (cents(res.fczCorrigee) + dMax) / 100;
    return { initiale: r0.fczCorrigee, positifs: pos / 100, negatifs: neg / 100, corrigee: res.fczCorrigee, retraitements: retr, ouverts,
      fzMin, fzMax, zMin: Z.zakatPour(fzMin, res), zRetenue: res.zakatDue, zMax: Z.zakatPour(fzMax, res) };
  }

  /* ----- Fiabilité du calcul -----
     Onze contrôles ; chacun vaut ok, na (sans objet), warn (incertitude : calcul provisoire) ou block (donnée essentielle manquante : calcul à compléter).
     f : faits constatés par la page. Statut : rouge s'il reste un contrôle bloquant, orange s'il reste une incertitude, vert sinon. */
  function fiabilite(f) {
    const C = [], add = (id, st, code, vars) => C.push({ id, st, code: code || st, vars: vars || {} });
    if (f.vide) { add('fichier', 'block', 'vide'); return { statut: 'rouge', controles: C, bloquants: 1, reserves: 0 }; }
    const j = f.kind === 'journal';
    add('equilibre', !f.tronque && Math.abs(f.ecart) < 0.01 ? 'ok' : 'block', f.tronque ? 'tronque' : null, { amount: f.ecart });
    add('an', !j ? 'na' : f.hasAN ? 'ok' : f.premier ? 'ok' : 'block', !j ? 'balance' : f.hasAN ? 'ok' : f.premier ? 'premier' : 'block');
    add('periode', !j ? 'na' : f.jours > 372 ? 'warn' : f.cutoff < f.dmax ? 'warn' : 'ok', !j ? 'balance' : f.jours > 372 ? 'longue' : f.cutoff < f.dmax ? 'intermediaire' : 'ok', { days: f.jours });
    add('cloture', f.encours ? 'warn' : f.closOui ? 'ok' : !j ? 'na' : f.cutoff < f.dmax ? 'warn' : f.nClo > 0 ? 'ok' : f.detail ? 'warn' : 'warn', !j ? 'balance' : f.cutoff < f.dmax ? 'intermediaire' : f.nClo > 0 ? 'ok' : f.detail ? 'aucune' : 'inconnu', { n: f.nClo });
    if (f.encours) C[C.length - 1].code = 'encours'; else if (f.closOui) C[C.length - 1].code = 'confirme';
    add('balance', !j ? 'ok' : f.rapproche ? 'ok' : 'warn', !j ? 'estbalance' : f.rapproche ? 'ok' : 'afaire', { debit: f.soldesD, credit: f.soldesC });
    add('classement', !f.inconnus ? 'ok' : f.inconnusMateriel ? 'block' : 'warn', null, { n: f.inconnus, amount: f.inconnusMontant });
    add('arbitrages', f.rouges ? 'warn' : f.oranges || f.points ? 'warn' : 'ok', f.rouges ? 'rouges' : f.oranges || f.points ? 'oranges' : 'ok', { red: f.rouges, orange: f.oranges, points: f.points });
    add('anomalies', f.anomR ? 'warn' : f.anomO && !f.anomVues ? 'warn' : 'ok', f.anomR ? 'graves' : f.anomO && !f.anomVues ? 'avoir' : f.anomO ? 'vues' : 'ok', { n: f.anomR + f.anomO });
    add('or', !f.prix ? 'block' : f.prixSrc === 'live' ? 'ok' : f.prixSrc === 'anterieur' ? 'ok' : f.prixSrc === 'manuel' && f.prixJust ? 'ok' : 'warn',
      !f.prix ? 'block' : f.prixSrc === 'live' ? 'ok' : f.prixSrc === 'anterieur' ? 'anterieur' : f.prixSrc === 'manuel' ? (f.prixJust ? 'manuel' : 'manuelsans') : f.prixSrc === 'exemple' ? 'exemple' : 'autredate', { date: f.prixDate });
    add('justification', f.sansJust ? 'warn' : 'ok', null, { n: f.sansJust });
    add('hawl', f.hawlRequis ? (f.hawlDispo ? (f.hawlSous ? 'warn' : 'ok') : 'warn') : (f.hawlDispo ? 'ok' : 'na'), f.hawlDispo ? (f.hawlSous && f.hawlRequis ? 'sous' : 'ok') : (f.hawlRequis ? 'indispo' : 'nonrequis'), { n: f.hawlSous });
    const b = C.filter(c => c.st === 'block').length, w = C.filter(c => c.st === 'warn').length;
    return { statut: b ? 'rouge' : w ? 'orange' : 'vert', controles: C, bloquants: b, reserves: w };
  }

  /* Répartition de la zakât déjà acquittée par la société entre les associés redevables, au prorata de leur zakât : solde restant à acquitter par chacun. */
  function soldes(associes, paye) {
    const tot = associes.reduce((s, a) => s + cents(a.zakatPart), 0), P = Math.min(tot, Math.max(0, cents(paye || 0)));
    let alloue = 0, dernier = -1; associes.forEach((a, i) => { if (a.zakatPart > 0) dernier = i; });
    return associes.map((a, i) => {
      const z = cents(a.zakatPart); if (!z || !P) return { paye: 0, solde: z / 100 };
      const q = i === dernier ? P - alloue : Math.min(z, Math.round(P * z / tot)); alloue += q;
      return { paye: q / 100, solde: (z - q) / 100 };
    });
  }

  /* ----- Grille de déductibilité des dettes -----
     Rapproche chaque dette du bilan de la grille du référentiel. lignes : une par compte de la grille ({ id, v, bilan, deduit, comptes }) ; autres : dettes
     hors grille, une par compte. deduit : ce que le calcul retranche vraiment, hors intérêts. total : somme des montants déduits.
     cls : lignes d'origine ; app : lignes après arbitrage ; pcg : la numérotation est celle du plan français. */
  function grilleDettes(cls, app, p, pcg, origine) {
    const L = R.DETTES.map(g => ({ id: g.id, v: g.v, bilan: 0, deduit: 0, comptes: [] })), by = {}, autres = []; for (const l of L) by[l.id] = l;
    const ded = new Map(); for (const r of app) if (!p.sansDettes && r.cat === 'DCT') { const k = r.key.split('#')[0]; ded.set(k, (ded.get(k) || 0) + cents(r.montant)); }
    let ndCT = 0; if (origine) for (const l of origine.lignes) { const k = l.key.split('#')[0], n = cents(l.nonDeduit); if (k === 'partCT') ndCT = n; else ded.set(k, (ded.get(k) || 0) - n); }
    for (const r of cls) {
      const has = x => r.tags.indexOf(x) >= 0, m = -cents(r.solde), g = pcg ? R.dette(r.compte) : null, d = ded.get(r.key) || 0;
      if (!(m > 0) || r.defCat === 'RES') { if (d) autres.push({ compte: r.compte, lib: r.lib, v: 'C', bilan: 0, deduit: d }); continue; }
      const dette = ['DCT', 'DLT', 'INT'].includes(r.defCat) || has('div') || has('avr') || has('prov'); if (!dette && !d) continue;
      if (g) { const l = by[g.id]; l.bilan += m; l.deduit += d; l.comptes.push({ compte: r.compte, lib: r.lib, bilan: m / 100, deduit: d / 100 }); }
      else autres.push({ compte: r.compte, lib: r.lib, v: r.defCat === 'INT' || has('prov') ? 'N' : has('cc') || has('avr') || has('div') || has('regulp') || has('banque') || r.defCat === 'DLT' || (pcg && /^41/.test(r.compte)) ? 'A' : 'C', bilan: m, deduit: d });
    }
    const ct = p.sansDettes ? 0 : cents(p.partCT || 0) - ndCT; if (ct) { if (pcg) by['164'].deduit += ct; else autres.push({ compte: '', lib: null, ct: true, v: 'C', bilan: 0, deduit: ct }); }
    const nd = p.sansDettes || !p.aj ? 0 : cents(p.aj.det || 0); if (nd) autres.push({ compte: '', lib: null, aj: true, v: 'C', bilan: 0, deduit: nd });
    let total = 0; for (const l of L.concat(autres)) { total += l.deduit; l.bilan /= 100; l.deduit /= 100; }
    return { lignes: L, autres, total: total / 100 };
  }

  return { grilleDettes, classer, categoriseur, etat, lignes, appliquer, incidences, plage, synthese, fiabilite, soldes };
})();
if (typeof module !== 'undefined') module.exports = ARBITRAGE;
