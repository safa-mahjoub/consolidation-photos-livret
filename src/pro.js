  /* ===================== Version cabinet =====================
     Méthode paramétrable, dossiers d'arbitrage par compte, synthèse mini / retenu / maxi, fiabilité, cours de l'or tracé, ḥawl jour par jour,
     tableau d'amortissement, historique. Les calculs sont dans zakat.js, analyse.js, arbitrage.js et rules.js : ici, l'affichage et les saisies. */
  const nowIso = () => new Date().toISOString();
  const fmtDT = s => { try { return new Intl.DateTimeFormat(LOC[S.lang], { dateStyle: 'short', timeStyle: 'short' }).format(new Date(s)); } catch (e) { return String(s || ''); } };
  const sgn = x => (x > 0.004 ? '+ ' : x < -0.004 ? '– ' : '') + money(Math.abs(x));
  const tr = x => Array.isArray(x) ? t(x[0], x[1]) : String(x == null ? '' : x);
  /* journal des décisions : qui, quand, quoi, de quoi vers quoi, pourquoi. Jamais réécrit : on n'y ajoute que des lignes. */
  function log(type, objet, de, a, x) {
    S.hist.push(Object.assign({ at: nowIso(), by: S.by.trim(), type, objet, de: de || '', a: a || '' }, x || {}));
    if (S.hist.length > 600) S.hist.splice(0, S.hist.length - 600);
  }
  const ZERO_CORR = { complementStocks: 0, partCT: 0, creancesPerdues: 0, stocksInvendus: 0, interetsAutres: 0, interetsRecus: 0, valeurTIT: null, valeurTLT: null, stk: null, aj: null, orig: null };
  /* paramètres du calcul selon la méthode : stocks laissés au coût → le complément d'évaluation au prix de vente n'est pas appliqué */
  const methP = () => { const k = stkActif(), q = Object.assign({}, S.p, RULES.parametres(S.meth), { associes: S.associes, stk: k, aj: ajActif() }); if (toutVente()) q.complementStocks = 0; if (parOrigine()) q.orig = oriDe; if (RULES.methode(S.meth).depreciations === 'marche') q.stocksInvendus = 0; q.taux = tauxEff(); return q; };
  /* ----- Stock réel saisi par l'utilisateur -----
     S.stk = { date : { v, hors, base, just, ajout } }. Le stock saisi remplace celui de la comptabilité ; le solde du fichier n'est pas modifié. La correction
     reste appliquée quand la date du calcul change (le point « Stock corrigé » demande alors de la vérifier), jusqu'à une nouvelle saisie ou un retour
     à la comptabilité à cette date (nul). */
  const stkIci = () => PJ.id + '@' + S.cutoff;      /* dossier et date où l'on a demandé la ligne « stock en plus » */
  const stkPlein = c => !!c && (c.hors > 0 || Object.keys(c.v || {}).length > 0);
  const stkDate = () => { if (S.stk[S.cutoff]) return S.cutoff; const ec = d => Math.abs(ANALYSE.jours(Math.min(d, S.cutoff), Math.max(d, S.cutoff))); return Object.keys(S.stk).map(Number).filter(d => stkPlein(S.stk[d])).sort((a, b) => ec(a) - ec(b) || b - a)[0] || null; };
  const stkCur = () => { const d = stkDate(); return d ? S.stk[d] : null; };
  const stkActif = () => { const c = stkCur(); return !S.empty && stkPlein(c) ? (S.cls ? ZAKAT.normStk(S.cls.rows.filter(r => (S.dec['stocktiers:' + r.key] || {}).opt !== 'tiers'), c) : c) : null; };
  const stkReport = () => { const d = stkDate(); return d && d !== S.cutoff && stkPlein(S.stk[d]) ? d : 0; };      /* date d'origine d'une correction reprise */
  /* tout le stock à revaloriser est déjà saisi au prix de vente : aucun complément ne s'y ajoute */
  const toutVente = () => { const k = stkActif(); return !!k && k.base === 'vente' && !!S.det && S.det.stockVente < 0.005; };
  const materiel = x => x >= S.mat.montant || (S.base0 > 0 && x >= Math.abs(S.base0) * S.mat.pct / 100);

  /* ----- Grille de déductibilité des dettes : méthodologie et annexes des rapports ----- */
  const DV = { O: '✓', C: '✓', A: '!', N: '×' };
  /* la grille dit ce que fait le dossier : un compte courant n'est « jamais déduit » que si c'est la règle retenue */
  const detteV = g => g.id === '455' && RULES.methode(S.meth).cca !== 'jamais' ? DV.A + ' ' + t('de.v.455.prevu') : DV[g.v] + ' ' + t('de.v.' + g.id), detteAutre = v => DV[v] + ' ' + t('de.x.' + v);
  const grilleHTML = () => `<h4>${esc(t('de.t'))}</h4><p>${esc(t('de.p'))}</p><div class="scroll"><table class="grille"><thead><tr><th>${esc(t('rp.col.account'))}</th><th>${esc(t('de.c.nat'))}</th><th>${esc(t('de.c.ded'))}</th></tr></thead><tbody>${RULES.DETTES.map(g => `<tr><td>${g.id}</td><td>${esc(t('de.n.' + g.id))}</td><td>${esc(detteV(g))}</td></tr>`).join('')}</tbody></table></div>`;
  /* lignes du tableau : la grille entière, avec les montants du dossier, puis les dettes hors grille */
  function grilleRows() {
    const pcg = !S.custom && (S.chart === 'pcg' || S.chart === 'dz'), G = ARBITRAGE.grilleDettes(S.cls.rows, S.rows, S.res.p, pcg, S.res.origine), m = v => Math.abs(v) >= 0.005 ? money(v) : '—', z = (l, v) => l.bilan || l.deduit ? money(v) : '—';
    const rows = (pcg ? G.lignes : []).map(l => [l.id, t('de.n.' + l.id), detteV(l), m(l.bilan), z(l, l.deduit)]);
    for (const a of G.autres.slice().sort((x, y) => y.bilan - x.bilan)) rows.push([a.compte, a.ct ? t('rc.ct') : a.aj ? t('rc.ajdet') : a.lib || '—', detteAutre(a.v), m(a.bilan), money(a.deduit)]);
    return { rows, total: G.total, pcg, n: pcg ? G.lignes.length : 0 };
  }

  /* ----- Activité et valeur de vente du stock -----
     Achat-revente : le stock de marchandises est compté d'office à sa valeur de vente, estimée avec la marge. Une décision ou un montant saisi par
     l'utilisateur l'emporte toujours. Un projet enregistré sans activité garde ses chiffres. */
  const litMetier = m => ({ lib: String((m && m.lib) || '').slice(0, 160), type: m && ZAKAT.TYPES.includes(m.type) ? m.type : '', src: m && ['pennylane', 'comptes', 'user'].includes(m.src) ? m.src : '', choisi: !!(m && m.choisi) });
  const deduit = () => S.det && S.det.stockMarch > 0 && S.det.ca > 0 && S.det.ventesM > S.det.ca / 2 ? 'revente' : '';
  const metierTxt = () => [S.metier.lib.trim(), S.metier.type ? t('mt.' + S.metier.type) : ''].filter(Boolean).join(' — ');
  /* depuis le choix du cabinet, la marge s'applique à tout stock de marchandises ; un ancien dossier garde la règle limitée à l'achat-revente */
  const margeOn = () => S.metier.type === 'revente' || (S.regles >= 2 && !!S.det && S.det.stockMarch > 0.004);
  function regleStock() {
    const A = S.arb, on = margeOn() && !S.sample && !S.empty && RULES.methode(S.meth).stocks === 'vente';
    S.valo = ZAKAT.valeurVente(S.det, { premier: S.firstYear, varAttendue: S.chart === 'pcg' && !S.custom });
    if (A.stock || !on) { if (A.stockRule) { delete A.stockRule; if (!A.stock) S.p.complementStocks = 0; } return; }
    if (!A.stockRule && S.p.complementStocks > 0) return;                  /* montant saisi à la main dans une version précédente */
    A.stockRule = true; delete A.stockAuto; S.p.complementStocks = S.valo.complement;
  }
  /* complément saisi à la main : il l'emporte sur l'estimation ; champ vidé : retour à l'estimation */
  const stockSaisi = () => { if (S.p.complementStocks > 0) { S.arb.stock = 'yes'; delete S.arb.stockRule; } else if (margeOn()) { delete S.arb.stock; S.arb.stockRule = true; } };
  /* le calcul de la valeur de vente, en toutes lettres, puis ses points faibles */
  function valoTxt() {
    const v = S.valo, d = S.det; if (!v || !(v.achat > 0)) return '';
    return (v.taux > 0 ? t('vv.calc', { taux: pct(v.taux, 2), ventes: money(d.ventesM), cout: money(d.coutM), achat: money(v.achat), val: money(v.valeur), est: money(v.complement) }) + (S.kind === 'journal' && S.per.m !== 'ex' ? ' ' + t('per.marge', { du: fmtDate(S.ds.dmin), au: fmtDate(S.cutoff) }) : '') : '') + v.alertes.map(a => ' ' + t('vv.' + a, { amount: money(d.stockVente - v.achat) })).join('');
  }
  function setMetier(x) { S.metier = litMetier(Object.assign({}, S.metier, x)); }
  function choisirMetier(type) { const de = metierTxt(); setMetier({ type, src: 'user', choisi: !!type }); if (type) S.arb.metier = 'ok'; else delete S.arb.metier; log('correction', ['p.mtype'], de, metierTxt()); refresh(); }

  /* ----- Chaîne de calcul : soldes → classement selon la méthode → profils des comptes → dossiers → décisions appliquées → calcul ----- */
  function pipeline(recalc) {
    const j = S.kind === 'journal';
    if (recalc || !S.cls) {
      S.bals = FEC.balances(S.ds.entries, j ? S.cutoff : Infinity);
      S.cls = ARBITRAGE.classer(S.bals, S.overrides, S.chart, S.custom, S.meth);
      S.lic = ZAKAT.licite(S.cls);
      S.pr = ANALYSE.profils(S.ds, j ? S.cutoff : Infinity, S.cloture);
      S.dosKey = null;
    }
    S.det = ZAKAT.detect(S.cls, stkActif()); regleStock();
    const P = methP(), dk = JSON.stringify([RULES.methode(S.meth), S.mat, P.ratioTitresLT]);
    if (S.dosKey !== dk) {
      S.base0 = ZAKAT.compute(S.cls.rows, Object.assign({}, P, ZERO_CORR)).fczCorrigee;
      const ctx = { ds: S.ds, cls: S.cls, pr: S.pr, cutoff: S.cutoff, p: P, meth: S.meth, mat: S.mat, base: S.base0, chart: S.chart, custom: S.custom, det: S.det };
      S.dos = S.empty ? [] : ANALYSE.dossiers(ctx);
      S.anomAll = S.empty ? [] : ANALYSE.anomalies(ctx);
      S.dosKey = dk;
    }
    { const k = stkActif(); S.anom = S.anomAll.filter(a => !(a.code === 'stocknul' && k && k.hors > 0)); }      /* stock absent du fichier : levé dès qu'il est saisi */
    for (const id of Object.keys(S.dec)) if (!S.dos.some(d => d.id === id)) delete S.dec[id];      /* décision sur un compte qui n'appelle plus d'arbitrage */
    S.ap = ARBITRAGE.appliquer(S.cls.rows, S.dos, S.dec, P); S.rows = S.ap.rows;
    S.res = ZAKAT.compute(S.rows, P);
  }
  /* hypothèses chiffrées encore ouvertes (hors dossiers) : elles élargissent l'enveloppe mini / maxi */
  function hyps(L) {
    const d = S.det, out = [], todo = id => L.some(c => c.id === id && c.st === 'todo');
    if (todo('stock') && d.coef && d.complementStocks > 0) out.push(S.arb.stockRule ? { id: 'stock', min: -d.complementStocks, max: 0 } : { id: 'stock', min: 0, max: d.complementStocks });
    if (todo('ct') && d.partCT > 0) out.push({ id: 'ct', min: -d.partCT * partDed({ key: 'partCT', tags: ['emprunt'] }), max: 0 });
    if (todo('depcre') && d.depCreances > 0) out.push({ id: 'depcre', min: -d.depCreances, max: 0 });
    return out;
  }
  const FIA_OWN = new Set(['unbalanced', 'tronque', 'noan', 'unknown', 'gold', 'goldref', 'goldjust']);
  /* décisions qui s'écartent du traitement proposé sans justification écrite */
  const dosSansJust = d => { const u = S.dec[d.id]; if (!u) return false; const base = d.auto ? d.auto.opt : d.def; return (u.opt !== base || u.part != null || u.valeur != null) && !(u.just || '').trim(); };
  const stkSansJust = () => { const k = stkActif(); return !!k && Math.abs(S.res.stockCorr) >= 0.005 && !(k.just || '').trim(); };
  function sansJust() {
    let n = S.dos.filter(dosSansJust).length;
    if (S.tauxPerso && !S.tauxJust.trim()) n++;
    if (stkSansJust()) n++;
    if (ajSansJust()) n++;
    return n;
  }
  function facts(L) {
    const f = S.ds, j = S.kind === 'journal', M = RULES.methode(S.meth), et = [...S.ap.etats.values()], px = pxInfo();
    let sD = 0, sC = 0; for (const b of S.bals) { const c = ZAKAT.cents(b.solde); if (c > 0) sD += c; else sC -= c; }
    const hw = M.nisab !== 'fin' ? hawlData() : null;
    return { vide: !!S.empty, kind: S.kind, ecart: f.ecart, tronque: PENNYLANE.tronque(S.pl, f.ecart), hasAN: f.hasAN, premier: S.firstYear || !!S.p.moisActivite, jours: j && f.dmin ? S.per.m === 'ex' ? ANALYSE.jours(f.joint || f.dmin, f.dmax) + 1 : perJours() : 0, cutoff: S.cutoff, dmax: S.pl && S.pl.fin > f.dmax && !encours() ? S.pl.fin : f.dmax, encours: encours(), closOui: S.clos === 'oui',
      nClo: S.pr.nClo, detail: S.pr.detail, rapproche: S.rapproche, soldesD: sD / 100, soldesC: sC / 100, inconnus: S.det.inconnus, inconnusMontant: S.det.inconnusMontant, inconnusMateriel: materiel(S.det.inconnusMontant || 0),
      rouges: et.filter(e => e.st === 'todo').length, oranges: et.filter(e => e.st === 'reco').length, points: L.filter(c => c.st === 'todo' && !FIA_OWN.has(c.id)).length,
      anomR: S.anom.filter(a => a.niv === 'R').length, anomO: S.anom.filter(a => a.niv === 'O').length, anomVues: S.anomVues,
      prix: !noPrice(), prixSrc: px.src, prixJust: !!px.just, prixDate: px.date ? fmtDate(px.date) : '', sansJust: sansJust(),
      hawlDispo: j && !!f.dmin, hawlRequis: M.nisab !== 'fin', hawlSous: hw && hw.h ? hw.h.sous.length : 0 };
  }
  function afterCompute() {
    S.cmp = comparer(); const L = checks();
    S.syn = S.empty ? null : ARBITRAGE.synthese({ cls: S.cls, dossiers: S.dos, dec: S.dec, p: methP(), res: S.res, applique: S.ap, hyp: hyps(L) });
    S.fia = ARBITRAGE.fiabilite(facts(L));
    return L;
  }

  /* ----- Cours de l'or et de l'argent -----
     L'historique quotidien (un cours par jour depuis mars 2024) est intégré à la page, qui n'a pas le droit de lire un autre site : rien n'est demandé
     ni envoyé. Le prix suit la date du calcul. Sans cotation ce jour-là, on remonte jour par jour (sept au plus) et on le dit. Sans cours utilisable,
     aucun prix n'est appliqué : il se saisit à la main, avec sa source. Un prix saisi ne vaut que pour la date où il l'a été.
     L'historique s'allonge avec build/px_update.py. */
  const OZ = 31.1034768, PX_J = Object.keys(PX_HIST.j), PX_MIN = PX_J[0], PX_MAX = PX_J[PX_J.length - 1], PX_NAME = 'fawazahmed0/currency-api';
  const PX = { cur: null, state: 'idle' }, dcomp = s => parseInt(s.replace(/-/g, ''), 10);
  const pxUrl = (tag, metal) => `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${tag}/v1/currencies/${metal}.json`;
  function pxJour(d) {                                  /* cours d'un jour, dans la même forme que la source : once par monnaie */
    const r = PX_HIST.j[d]; if (!r) return null;
    const f = usd => { const o = { usd }; PX_HIST.cur.forEach((c, i) => { if (r[i + 2] > 0) o[c.toLowerCase()] = usd * r[i + 2]; }); return o; };
    return { date: d, tag: d, xau: f(r[0]), xag: f(r[1]) };
  }
  const pxRef = () => S.cur === 'USD' || PX_HIST.cur.includes(S.cur) ? pxJour(PX_MAX) : PX_REF;
  /* prix du gramme dans la monnaie des comptes : once / 31,1034768 */
  function pxFor(metal) {
    const src = PX.cur || (S.pxRefOk ? pxRef() : null); if (!src || !src[metal]) return null;
    const v = Number(src[metal][S.cur.toLowerCase()]), usd = Number(src[metal].usd);
    if (!(v > 0) || !Number.isFinite(v)) return null;
    return { price: Math.round(v / OZ * 100) / 100, oz: v, usd: usd > 0 ? usd : null, date: parseInt(src.date.replace(/-/g, ''), 10), live: !!PX.cur, tag: src.tag || src.date };
  }
  const pxAuto = k => !S.sample && (k === 'or' ? S.gold == null && S.p.prixOr > 0 : S.silver == null && S.p.prixArgent > 0);
  function applyPx(force) {
    if (S.sample) return;
    const g = pxFor('xau'), a = pxFor('xag');
    if (S.gold == null) S.p.prixOr = g ? g.price : null;
    if (S.silver == null) S.p.prixArgent = a ? a.price : null;
    if (force || document.activeElement !== $('p-or')) $('p-or').value = fmtIn(S.p.prixOr);
    if (force || document.activeElement !== $('p-ag')) $('p-ag').value = fmtIn(S.p.prixArgent);
  }
  /* un prix saisi à la main ne vaut que pour sa date : ailleurs, le cours de la date reprend la main, et l'historique des décisions en garde la trace */
  function pxManuel() {
    for (const [k, metal, champ] of [['or', 'xau', 'gold'], ['ag', 'xag', 'silver']]) {
      const m = S.pxm[k] || {}, v = S[champ]; if (v == null || m.jour === S.cutoff) continue;
      const q = pxFor(metal), ok = q && q.live; if (!ok && !m.jour) continue;      /* ancien projet sans cours connu : le prix saisi reste */
      if (ok && Math.abs(q.price - v) < 0.005) { S[champ] = null; delete S.pxm[k]; continue; }
      log('prix', [k === 'or' ? 'p.gold' : 'p.silver'], money(v), ok ? money(q.price) : '—', { just: t('p.px.suit', { date: fmtDate(S.cutoff) }) });
      S[champ] = null; S.pxm[k] = m.jour ? {} : { anc: v, ancJour: S.cutoff, ancM: m };
    }
  }
  function loadPx(force) {                              /* force : autre projet ou autre fichier, le champ est réécrit même s'il a le curseur */
    if (S.sample || !S.ds || S.empty) return;
    PX.cur = null; PX.state = iso(S.cutoff) < PX_MIN ? 'avant' : iso(S.cutoff) > PX_MAX ? 'apres' : 'absent';
    for (let k = 0; k <= 7 && !PX.cur; k++) PX.cur = pxJour(iso(ANALYSE.dj(ANALYSE.jd(S.cutoff) - k)));
    if (PX.cur) PX.state = 'live';
    pxManuel(); applyPx(force); refresh();
  }
  /* origine du prix qui sert au seuil : live (cotation du jour de l'échéance), anterieur (dernière cotation disponible avant), manuel, autredate
     (cours de référence d'une autre date, choisi d'un clic), exemple, ou rien */
  function pxInfo() {
    const sv = S.p.baseNisab === 'argent', k = sv ? 'ag' : 'or', user = sv ? S.silver : S.gold, q = pxFor(sv ? 'xag' : 'xau');
    if (S.sample) return { k, src: 'exemple' };
    if (user != null) { const m = S.pxm[k] || {}; return { k, src: 'manuel', just: (m.just || '').trim(), m, q }; }
    if (!q || noPrice()) return { k, src: null };
    return { k, q, date: q.date, src: !q.live ? 'autredate' : q.date === S.cutoff ? 'live' : q.date < S.cutoff && iso(S.cutoff) <= PX_MAX ? 'anterieur' : 'autredate' };
  }
  function renderPx() {
    const want = fmtDate(S.cutoff);
    for (const [k, metal, user] of [['or', 'xau', S.gold], ['ag', 'xag', S.silver]]) {
      const el = $('h-' + k), q = pxFor(metal);
      if (S.sample || !S.ds || S.empty) { el.textContent = ''; continue; }
      if (user != null) el.innerHTML = esc(t('p.px.manual')) + (q && q.live ? ` <button type="button" class="link" data-px="${k}">${esc(t('p.px.reset', { date: fmtDate(q.date), price: money(q.price) }))}</button>` : '');
      else if (q && q.live) { const m = S.pxm[k] || {};
        el.innerHTML = esc(q.date === S.cutoff ? t('p.px.live', { date: fmtDate(q.date) }) : t(iso(S.cutoff) > PX_MAX ? 'p.px.apres' : 'p.px.prev', { want, date: fmtDate(q.date) })) +
          (m.anc && m.ancJour === S.cutoff ? ' ' + esc(t('p.px.remplace', { price: money(m.anc) })) + ` <button type="button" class="link" data-pxback="${k}">${esc(t('p.px.back'))}</button>` : ''); }
      else if (q) el.innerHTML = esc(t('p.px.ref', { date: fmtDate(q.date), want })) + ` <button type="button" class="link" data-pxref="0">${esc(t('p.px.ref.off'))}</button>`;
      else { const ref = pxRef(), r = Number(ref[metal][S.cur.toLowerCase()]), connue = S.cur === 'USD' || PX_HIST.cur.includes(S.cur);
        el.innerHTML = esc(t('p.px.' + (!connue ? 'monnaie' : PX.state === 'avant' ? 'avant' : PX.state === 'apres' ? 'apresloin' : 'absent'), { want, date: fmtDate(dcomp(PX_MAX)), cur: S.cur })) +
          (r > 0 && k === 'or' ? ` <button type="button" class="link" data-pxref="1">${esc(t('p.px.ref.on', { date: fmtDate(dcomp(ref.date)), price: money(Math.round(r / OZ * 100) / 100) }))}</button>` : ''); }
    }
    const pi = pxInfo(), fj = $('f-p-pxjust'); fj.hidden = pi.src !== 'manuel';
    if (pi.src === 'manuel' && document.activeElement !== $('p-pxjust')) $('p-pxjust').value = (S.pxm[pi.k] || {}).just || '';
    renderPxBox();
  }
  /* tout ce qui fonde le seuil : date de cotation, source, lien, once, change, gramme, poids, montant */
  function pxRows() {
    const pi = pxInfo(), sv = pi.k === 'ag', p = S.p, price = sv ? p.prixArgent : p.prixOr, g = sv ? ZAKAT.NISAB_ARGENT : ZAKAT.NISAB_GRAMMES, q = pi.q, R = [];
    if (S.empty || !S.ds) return R;
    const metal = t(sv ? 'px.m.ag' : 'px.m.or');
    if (pi.src === 'exemple') R.push([t('px.src'), t('px.src.exemple')]);
    else if (pi.src === 'manuel') {
      R.push([t('px.src'), t('px.src.manuel')], [t('px.just'), pi.just || t('px.just.none')]);
      if (pi.m.at) R.push([t('px.when'), fmtDT(pi.m.at) + (pi.m.by ? ' — ' + pi.m.by : '')]);
    } else if (q) {
      R.push([t('px.date'), fmtDate(q.date) + (pi.src === 'anterieur' ? ' — ' + t('px.prev', { want: fmtDate(S.cutoff) }) : pi.src === 'autredate' ? ' — ' + t('px.other', { want: fmtDate(S.cutoff) }) : '')],
        [t('px.src'), PX_NAME], [t('px.link'), pxUrl(q.tag, sv ? 'xag' : 'xau'), 'url'], [t('px.oz', { metal }), money(q.oz)]);
      if (q.usd && S.cur !== 'USD') R.push([t('px.fx'), t('px.fx.v', { usd: nf.format(q.usd), cur: S.cur, rate: new Intl.NumberFormat(LOC[S.lang], { maximumFractionDigits: 4 }).format(q.usd / q.oz) })]);
    } else R.push([t('px.src'), t('px.src.none')]);
    if (price > 0) R.push([t('px.gram', { metal }), money(price) + (q && pi.src !== 'manuel' && pi.src !== 'exemple' ? ' — ' + t('px.gram.d') : '')], [t('px.weight'), t('nis.k.grams', { g: numf(g) })], [t('px.nisab'), money(S.res.nisab)]);
    return R;
  }
  function renderPxBox() {
    const R = pxRows(), el = $('px-box'); el.hidden = !R.length;
    el.innerHTML = R.length ? `<h3>${esc(t('px.h'))}${ib('seuil')}</h3><dl>${R.map(([k, v, u]) => `<div><dt>${esc(k)}</dt><dd>${u ? `<a href="${esc(v)}" target="_blank" rel="noopener noreferrer">${esc(v)}</a>` : esc(v)}</dd></div>`).join('')}</dl><p class="hint">${esc(t('px.note'))}</p>` : '';
    labelInfos(el);
  }
  /* mention courte de l'origine du prix, pour le rapport */
  const pxNote = () => { const pi = pxInfo(); return pi.src === 'live' ? ' — ' + t('p.px.src', { date: fmtDate(pi.date) }) : pi.src === 'anterieur' ? ' — ' + t('p.px.srcprev', { date: fmtDate(pi.date) }) : pi.src === 'autredate' ? ' — ' + t('p.px.srcref', { date: fmtDate(pi.date) }) : pi.src === 'manuel' ? ' — ' + t('px.src.manuel') : pi.src === 'exemple' ? ' — ' + t('px.src.exemple') : ''; };

  /* ----- Méthode religieuse : un choix par sujet, lu dans le référentiel ----- */
  const refName = id => { const r = RULES.REFS[id]; return r.org === 'auteur' ? t(r.titre) : r.org + ', ' + r.titre + (r.date ? ' (' + r.date + ')' : ''); };
  function renderMeth() {
    const M = RULES.methode(S.meth), el = $('meth'); if (!el) return;
    el.innerHTML = `<p class="small muted">${esc(t('ru.intro', { v: RULES.VERSION }))}</p>` + RULES.TOPICS.map(tp =>
      `<div class="ru${M[tp.id] !== tp.def ? ' mod' : ''}"><label for="ru-${tp.id}"><b>${esc(t('ru.' + tp.id + '.t'))}</b>${tp.div ? ` <span class="tag">${esc(t('ru.div'))}</span>` : ''}</label>` +
      `<select id="ru-${tp.id}" data-ru="${tp.id}">${tp.opts.map(o => `<option value="${o}"${o === M[tp.id] ? ' selected' : ''}>${esc(t('ru.' + tp.id + '.' + o) + (o === tp.def ? ' ' + t('ru.def') : ''))}</option>`).join('')}</select>` +
      `<p class="hint">${esc(t('ru.' + tp.id + '.d'))}</p>${tp.div ? `<p class="hint">${esc(t('ru.' + tp.id + '.div'))}</p>` : ''}<p class="hint refs">${esc(t('ru.refs'))} ${esc(tp.refs.map(refName).join(' ; '))}</p></div>`).join('') +
      `<div class="ru"><b>${esc(t('ru.taux.t'))}</b><p class="hint">${esc(t('ru.taux.d', { conv: pct(RULES.tauxConverti(), 4), lun: pct(RULES.TAUX.lunaire, 1), sol: pct(RULES.TAUX.solaire, 3), aa: pct(RULES.TAUX.aaoifi, 4), aab: pct(RULES.TAUX.aaoifiBis, 4), jl: numf(RULES.TAUX.jLunaire), js: numf(RULES.TAUX.jSolaire) }))}</p></div>` +
      `<div class="ru"><b>${esc(t('ru.mat.t'))}</b><p class="hint">${esc(t('ru.mat.d'))}</p><div class="pair"><label><span>${esc(t('ru.mat.amount', { cur: S.cur }))}</span><input type="text" inputmode="decimal" class="amt" id="mat-montant" value="${esc(numf(S.mat.montant))}"></label>` +
      `<label><span>${esc(t('ru.mat.pct'))}</span><input type="text" inputmode="decimal" class="amt" id="mat-pct" value="${esc(numf(S.mat.pct))}"></label></div></div>`;
    $('meth-tag').textContent = RULES.estDefaut(S.meth) ? t('ru.tag.def') : t('ru.tag.mod'); $('meth-tag').className = 'tag ' + (RULES.estDefaut(S.meth) ? 'info' : '');
  }

  /* ----- Dossiers d'arbitrage par compte ----- */
  const dosEtat = d => S.ap.etats.get(d.id) || {};
  const optLabel = (d, o) => t('dq.' + d.tx + '.' + o);
  function whyText(c, v) {
    const o = {}; for (const k in v) o[k] = k === 'amount' ? money(v[k]) : k === 'date' ? fmtDate(v[k]) : k === 'cat' ? t('cat.' + v[k]) : k === 'mois' ? (v[k] == null ? '—' : numf(v[k])) : v[k];
    return t('why.' + c + (c === 'eleve' && v.mois == null ? '0' : ''), o);
  }
  const DS_TAG = { fait: 'ok', manuel: 'ok', todo: '', reco: 'warn', auto: 'info' };
  /* décision décrite en une ligne (rapport, historique) */
  function decText(d, e) {
    if (e.st === 'manuel') return t('ds.manuel.d', { cat: t('cat.' + (S.cls.rows.find(r => r.key === d.key) || {}).cat) });
    if (!e.opt) return t('rp.arb.pending');
    return optLabel(d, e.opt.id) + (e.valeur != null ? ' — ' + t('dp.valeur.s', { amount: money(e.valeur) }) : e.part != null ? ' — ' + t('dp.part.s', { amount: money(e.part) }) : '');
  }
  function dossierHTML(d) {
    const e = dosEtat(d), row = S.cls.rows.find(r => r.key === d.key), P = methP(), inc = row ? ARBITRAGE.incidences(d, row, e, S.res, P) : [];
    const cur = e.opt ? e.opt.id : null, user = e.src === 'user', u = S.dec[d.id] || {}, base = d.auto ? d.auto.opt : d.def;
    const th = k => `<th>${esc(t(k))}</th>`, thn = k => `<th class="amt">${esc(t(k))}</th>`;
    let h = `<details class="dos lv-${d.level} st-${e.st}" data-id="${esc(d.id)}"${S.dosOpen.has(d.id) ? ' open' : ''}><summary><span class="dot" aria-hidden="true"></span><span class="lbl"><b class="num">${esc(d.compte)}</b> <bdi>${esc(d.lib || '—')}</bdi>` +
      `<span class="src">${esc(t('dt.' + d.tx))} · ${esc(t('lv.' + d.level))}</span></span><span class="num amtc">${money(d.montant)}<span class="src">${esc(t(d.side === 'D' ? 'ds.debit' : 'ds.credit'))}</span></span><span class="tag ${DS_TAG[e.st]}">${esc(t('ds.' + e.st))}</span></summary><div class="dos-b">`;
    if (d.why.length) h += `<div class="why"><b>${esc(t('ds.why'))}</b><ul>${d.why.map(([c, v]) => `<li>${esc(whyText(c, v))}</li>`).join('')}</ul></div>`;
    if (d.age) { const a = d.age; h += `<div class="scroll"><table class="calc lic age"><thead><tr>${['b0', 'b1', 'b2', 'b3', 'b4'].map(k => thn('age.' + k)).join('')}${a.ouv ? thn('age.ouv') : ''}</tr></thead><tbody><tr>${a.b.map(x => `<td class="amt num">${money(x)}</td>`).join('')}${a.ouv ? `<td class="amt num">${money(a.ouv)}</td>` : ''}</tr></tbody></table></div>` +
      `<p class="hint">${esc(t(a.lettrage ? 'age.let' : 'age.fifo') + ' ' + t('age.note'))}</p>`; }
    if (d.entries.length) h += `<div class="scroll"><table class="calc lic ent"><thead><tr>${th('en.date')}${th('en.j')}${th('en.l')}${thn('en.d')}${thn('en.c')}</tr></thead><tbody>` +
      d.entries.map(x => `<tr><td class="num">${x.d ? fmtDate(x.d) : '—'}</td><td>${esc(x.an ? t('en.an') : x.j || '—')}</td><td><bdi>${esc(x.l || '—')}</bdi></td><td class="amt num">${x.db ? money(x.db) : ''}</td><td class="amt num">${x.cr ? money(x.cr) : ''}</td></tr>`).join('') + `</tbody></table></div>` +
      `<p class="hint">${esc(t('en.note', { d: money(d.mvtD), c: money(d.mvtC) }) + (d.an ? ' ' + t('en.open', { amount: money(Math.abs(d.an)) }) : ''))}</p>`;
    else if (!S.pr.detail && S.kind === 'journal') h += `<p class="hint">${esc(t('en.none'))}</p>`;
    h += `<p class="q">${esc(t('q.' + d.tx))}</p>`;
    if (e.st === 'manuel') h += `<p class="small">${esc(decText(d, e))} ${esc(t('ds.manuel.h'))}</p>`;
    h += `<div class="opts" role="group" aria-label="${esc(t('k.choice'))}">` + d.opts.map(o => { const x = inc.find(i => i.id === o.id) || { zakat: 0, zakatTotale: S.res.zakatDue, assiette: 0 };
      return `<button type="button" data-dos="${esc(d.id)}" data-opt="${o.id}" aria-pressed="${cur === o.id && e.st !== 'manuel'}"><span class="ol">${esc(optLabel(d, o.id))}${o.id === base ? ` <span class="prop">${esc(t('ds.prop'))}</span>` : ''}</span>` +
        `<span class="oi num">${esc(Math.abs(x.assiette) < 0.005 && Math.abs(x.zakat) < 0.005 ? t(cur === o.id ? 'ds.inc.cur' : 'ds.inc.same') : t('ds.inc', { base: sgn(x.assiette), zakat: money(x.zakatTotale), delta: sgn(x.zakat) }))}</span></button>`; }).join('') + '</div>';
    const o = e.opt && e.st !== 'manuel' ? e.opt : null;
    if (o && d.part && o.rest) h += `<label class="arb-amt"><span>${esc(t('dp.' + (d.type === 'caisse' ? 'caisse' : d.type === 'fisc' ? 'fisc' : 'part')))}</span><input type="text" inputmode="decimal" class="amt" data-part="${esc(d.id)}" value="${esc(nfIn.format(e.part != null ? e.part : d.montant))}">` +
      `<span class="hint">${esc(t('dp.part.h', { amount: money(d.montant), rest: t('cat.' + o.rest) }))}</span></label>`;
    if (o && d.libre && o.cat && o.cat !== d.defCat) h += `<label class="arb-amt"><span>${esc(t('dp.valeur'))}</span><input type="text" inputmode="decimal" class="amt" data-valeur="${esc(d.id)}" value="${e.valeur != null ? esc(nfIn.format(e.valeur)) : ''}" placeholder="${esc(nfIn.format(d.montant))}">` +
      `<span class="hint">${esc(t('dp.valeur.h', { amount: money(d.montant) }))}</span></label>`;
    h += `<label class="just"><span>${esc(t(d.type === 'caisse' ? 'dj.caisse' : 'dj.t'))}</span><textarea data-just="${esc(d.id)}" rows="2" maxlength="600" placeholder="${esc(t('dj.ph'))}">${esc(u.just || JUST[d.id] || '')}</textarea></label>`;
    h += '<div class="row">' + (!user && cur && e.st !== 'manuel' && e.st !== 'auto' ? `<button type="button" class="primary" data-dos="${esc(d.id)}" data-opt="${cur}">${esc(t('ds.confirm'))}</button>` : '') +
      (user ? `<button type="button" data-dosreset="${esc(d.id)}">${esc(t('ds.reset'))}</button>` : '') + (user && u.at ? `<span class="hint">${esc(t('ds.when', { date: fmtDT(u.at) }) + (u.by ? ' — ' + u.by : ''))}</span>` : '') + '</div>';
    const tp = d.sujet && RULES.BY_ID[d.sujet];
    h += `<p class="hint note">${esc(t('dn.' + d.tx))}${ib(d.m)}${tp ? ` <span class="refs">${esc(t('ru.refs'))} ${esc(tp.refs.map(refName).join(' ; '))}</span>` : ''}</p></div></details>`;
    return h;
  }
  function renderDossiers() {
    const el = $('dossiers'); if (!el) return;
    if (S.typing && el.contains(S.typing)) {              /* saisie en cours dans un dossier : seule son étiquette d'état change */
      const box = S.typing.closest('.dos'), d = S.dos.find(x => x.id === box.dataset.id), tg = box.querySelector('summary .tag');
      if (d && tg) { const e = dosEtat(d); tg.className = 'tag ' + DS_TAG[e.st]; tg.textContent = t('ds.' + e.st); }
      return;
    }
    const main = S.dos.filter(d => d.level !== 'V' || S.dec[d.id]), auto = S.dos.filter(d => d.level === 'V' && !S.dec[d.id]);
    el.innerHTML = (S.empty ? '' : !S.dos.length ? `<p class="small muted">${esc(t('ds.none'))}</p>` : main.map(dossierHTML).join('') +
      (auto.length ? `<details class="dos-auto"${S.dosAuto ? ' open' : ''}><summary>${esc(t('ds.autos', { n: auto.length }))}</summary>${S.dosAuto ? auto.map(dossierHTML).join('') : ''}</details>` : ''));
    labelInfos(el);
  }
  const JUST = {};
  function decide(id, opt) {
    const d = S.dos.find(x => x.id === id); if (!d || !d.opts.some(o => o.id === opt)) return;
    const prev = S.dec[id], e0 = dosEtat(d), had = d.key in S.overrides;
    const dec = Object.assign({}, prev, { opt, at: nowIso(), by: S.by.trim() });
    if (JUST[id] != null) { if (!(dec.just || '').trim()) dec.just = JUST[id]; delete JUST[id]; }
    if (prev && prev.opt !== opt) { delete dec.part; delete dec.valeur; }
    S.dec[id] = dec; delete S.overrides[d.key];
    log('dossier', d.compte + ' ' + (d.lib || ''), e0.st === 'manuel' ? ['ds.manuel'] : e0.opt ? ['dq.' + d.tx + '.' + e0.opt.id] : '', ['dq.' + d.tx + '.' + opt], { id, montant: d.montant, just: dec.just || '' });
    S.dosOpen.add(id); refresh(had);
  }
  function undecide(id) {
    const d = S.dos.find(x => x.id === id), prev = S.dec[id]; if (!d || !prev) return;
    delete S.dec[id];
    log('dossier', d.compte + ' ' + (d.lib || ''), ['dq.' + d.tx + '.' + prev.opt], ['ds.back'], { id, montant: d.montant });
    refresh();
  }

  /* ----- Synthèse permanente et fiabilité ----- */
  function renderSyn() {
    const s = S.syn, el = $('syn'); if (!el) return;
    $('syn-box').hidden = !!S.empty || !s; if (S.empty || !s) return;
    const row = (k, v, cls) => `<tr${cls ? ` class="${cls}"` : ''}><td>${esc(t(k))}</td><td class="amt num">${v}</td></tr>`;
    el.innerHTML = row('sy.init', money(s.initiale)) + row('sy.pos', sgn(s.positifs)) + row('sy.neg', sgn(s.negatifs)) + row('sy.corr', money(s.corrigee), 'tot') +
      row('sy.zmin', money(s.zMin)) + row('sy.zret', money(s.zRetenue), 'fin') + row('sy.zmax', money(s.zMax));
    $('syn-note').textContent = s.ouverts ? t('sy.open', { n: s.ouverts }) : t('sy.closed');
  }
  const FIA_ICON = { ok: '✓', na: '–', warn: '!', block: '✕' };
  const fiaVars = c => { const v = Object.assign({}, c.vars); for (const k of ['amount', 'debit', 'credit']) if (k in v) v[k] = money(v[k]); return v; };
  const fiaText = c => t('fc.' + c.id + '.' + c.code, fiaVars(c));
  function anomText(a) { const v = {}; for (const k in a.vars) v[k] = k === 'date' ? fmtDate(a.vars[k]) : money(a.vars[k]); v.amount = v.amount || money(a.montant); return (a.compte ? a.compte + ' ' + (a.lib || '') + ' — ' : '') + t('an.' + a.code, v); }
  /* où se règle une anomalie : l'arbitrage du compte s'il existe, sinon le compte dans le classement */
  function anomCible(a) {
    if (a.code === 'stocknul') return 'stk';
    if (!a.compte) return a.code === 'desequilibre' ? 'step1' : null;
    const d = S.dos.find(x => x.compte === a.compte); if (d) return 'dos:' + d.id;
    return S.rows.some(r => r.compte === a.compte) ? 'acc:' + a.compte : null;
  }
  /* liens d'un contrôle encore en suspens : [cible, libellé] */
  function fiaLiens(id, code) {
    const nom = d => d.compte + ' ' + (d.lib || ''), et = d => dosEtat(d).st;
    if (id === 'arbitrages') return S.dos.filter(d => et(d) === 'todo').concat(S.dos.filter(d => et(d) === 'reco')).map(d => ['dos:' + d.id, nom(d) + ' — ' + t('ds.' + et(d))])
      .concat(checks().filter(c => c.st === 'todo' && !FIA_OWN.has(c.id)).map(c => ['point:' + c.id, c.title]));
    if (id === 'justification') return S.dos.filter(dosSansJust).map(d => ['just:' + d.id, nom(d)]).concat(S.tauxPerso && !S.tauxJust.trim() ? [['field:p-tauxj', t('p.ratej')]] : [], stkSansJust() ? [['field:stk-just', t('stk.h')]] : [], ajSansJust() ? [['field:aj-just', t('enc.aj.h')]] : []);
    if (id === 'or') return [code === 'manuelsans' ? ['field:p-pxjust', t('p.pxjust')] : ['field:' + (S.p.baseNisab === 'argent' ? 'p-ag' : 'p-or'), t(S.p.baseNisab === 'argent' ? 'p.silver' : 'p.gold')]];
    if (id === 'classement') return [['acc:UNK', t('fg.unk')]];
    if (id === 'an') return [['step1', t('prec.btn')], ['point:noan', t('k.noan.t')]];
    if (id === 'cloture' && code === 'encours') return [['enc', t('enc.voir')], ['field:p-clos', t('p.clos')]];
    if (id === 'cloture' && code === 'aucune') return [['field:p-clos', t('p.clos')]];
    if (id === 'periode' || (id === 'cloture' && code === 'intermediaire')) return [['field:p-date', t('per.t')]];
    if (id === 'hawl') return [['nis', t('fg.nis')]];
    if (id === 'anomalies') return [];
    return [['step1', t('fg.file')]];
  }
  /* aller à l'endroit désigné : ouvrir ce qui le contient, s'y placer, le signaler un instant */
  function allerA(to) {
    const i = to.indexOf(':'), k = i < 0 ? to : to.slice(0, i), v = i < 0 ? '' : to.slice(i + 1); let el = null, focus = null;
    if (S.tab !== 'simulation') goTab('simulation');
    if (k === 'dos' || k === 'just') {
      const d = S.dos.find(x => x.id === v); if (!d) return; S.dosOpen.add(v); if (d.level === 'V' && !S.dec[v]) S.dosAuto = true; renderDossiers();
      el = [...document.querySelectorAll('#dossiers .dos')].find(x => x.dataset.id === v); focus = el && (k === 'just' ? el.querySelector('textarea[data-just]') : el.querySelector('summary'));
    } else if (k === 'point') { el = document.querySelector(`#checks li[data-id="${v}"]`); focus = el && el.querySelector('button:not(.i), input'); }
    else if (k === 'field') { focus = $(v); el = focus && focus.closest('.field'); }
    else if (k === 'enc') { el = $('enc-box'); focus = el.querySelector('input'); }
    else if (k === 'stk') { el = $('stk-box'); el.open = true; focus = el.querySelector('table input'); }
    else if (k === 'ori') { el = $('ori-box'); el.open = true; focus = el.querySelector('select, button:not(.i)'); }
    else if (k === 'acc') {
      const card = $('acc-card'), r = S.rows.find(x => x.compte === v); card.open = true; S.open.add(v === 'UNK' || (r && r.inconnu) ? 'UNK' : r ? r.cat : 'UNK'); renderAccounts();
      const td = v === 'UNK' ? null : [...document.querySelectorAll('#accounts td.c')].find(x => x.textContent === v); el = td ? td.closest('tr') : document.querySelector('#accounts .grp.unk') || card; focus = el.querySelector('select');
    } else if (k === 'nis') { el = $('nis-card'); el.open = true; focus = el.querySelector('summary'); }
    else el = $('step1');
    if (!el) return;
    uxRevealTarget(el);
    for (let x = el.parentElement; x; x = x.parentElement) if (x.tagName === 'DETAILS') x.open = true;
    el.scrollIntoView({ block: el.offsetHeight > window.innerHeight * 0.7 ? 'start' : 'center' });
    if (focus) focus.focus({ preventScroll: true });
    el.classList.add('cible'); setTimeout(() => el.classList.remove('cible'), 1800);
  }

  /* ----- Stock réel : comparaison avec la comptabilité ----- */
  function stkData() { const q = ZAKAT.stocks(S.rows, stkActif()); q.lignes.sort((a, b) => a.compte < b.compte ? -1 : 1); return q; }
  function renderStock() {
    const box = $('stk-box'); box.hidden = !!S.empty; if (S.empty) return;
    const q = stkData(), c = stkActif() || stkCur() || {}, tb = $('stk-table'), horsVu = !q.lignes.some(l => !l.dep) || c.hors > 0 || S.stkPlus === stkIci(), sig = S.lang + S.cur + S.cutoff + horsVu + '|' + q.lignes.map(l => l.key + l.livre).join(';');
    $('stk-sum').textContent = q.n ? `${money(q.livre)} → ${money(q.reel)}` : money(q.livre);
    if (!(tb.contains(document.activeElement) && document.activeElement.tagName === 'INPUT' && tb.dataset.sig === sig)) {
      tb.dataset.sig = sig; const th = (k, n) => `<th${n ? ' class="amt"' : ''}>${esc(t(k))}</th>`, inp = (k, v, lab, ph) => `<input type="text" inputmode="decimal" class="amt" data-stk="${esc(k)}" aria-label="${esc(lab)}" value="${v == null ? '' : esc(nfIn.format(v))}" placeholder="${esc(nfIn.format(ph))}">`;
      const lb = k => ` data-l="${esc(t(k))}"`;
      tb.innerHTML = `<thead><tr>${th('rp.col.account')}${th('stk.c.book', 1)}${th('stk.c.real', 1)}${th('stk.c.gap', 1)}</tr></thead><tbody>` +
        q.lignes.map(l => `<tr data-k="${esc(l.key)}"><td><b class="num">${esc(l.compte)}</b> <bdi>${esc(l.lib || '')}</bdi>${l.dep ? `<span class="src">${esc(t('stk.dep'))}</span>` : ''}</td><td class="amt num"${lb('stk.c.book')}>${money(l.livre)}</td><td class="amt"${lb('stk.c.real')}>${inp(l.key, (c.v || {})[l.key], t('stk.c.real') + ' ' + l.compte, Math.abs(l.livre))}</td><td class="amt num g"${lb('stk.c.gap')}></td></tr>`).join('') +
        (!horsVu ? '' : `<tr data-k="+"><td>${esc(t('stk.hors'))}<span class="src">${esc(t('stk.hors.d'))}</span></td><td class="amt num"${lb('stk.c.book')}>—</td><td class="amt"${lb('stk.c.real')}>${inp('+', c.hors || null, t('stk.hors'), 0)}</td><td class="amt num g"${lb('stk.c.gap')}></td></tr>`) +
        `<tr class="tot"><td>${esc(t('stk.total'))}</td><td class="amt num"${lb('stk.c.book')}>${money(q.livre)}</td><td class="amt num r"${lb('stk.c.real')}></td><td class="amt num g"${lb('stk.c.gap')}></td></tr></tbody>`;
    }
    const gap = new Map(q.lignes.map(l => [l.key, l.ecart])); gap.set('+', q.hors);
    tb.querySelectorAll('tr[data-k]').forEach(r => { const g = gap.get(r.dataset.k) || 0; r.querySelector('.g').textContent = Math.abs(g) < 0.005 ? '—' : sgn(g); });
    const tot = tb.querySelector('tr.tot'); tot.querySelector('.r').textContent = money(q.reel); tot.querySelector('.g').textContent = Math.abs(q.corr) < 0.005 ? '—' : sgn(q.corr);
    $('stk-base').value = c.base || 'cout'; if (document.activeElement !== $('stk-just')) $('stk-just').value = c.just || ''; $('btn-stk-reset').hidden = !stkActif();
    const N = [], M = RULES.methode(S.meth).stocks, o = stkReport();
    if (o) N.push(`${esc(t('stk.n.date', { date: fmtDate(+o), now: fmtDate(S.cutoff) }))} <button type="button" class="link" data-stkcopy="${o}">${esc(t('stk.n.copy'))}</button>`);
    if (!horsVu) N.push(`<button type="button" class="link" data-stkplus="ligne">${esc(t('stk.n.ligne'))}</button>`);
    if (stkActif()) {
      if (toutVente()) N.push(esc(t('stk.n.vente')) + (M === 'cout' ? ' ' + esc(t('stk.n.methode')) : ''));
      else if (S.p.complementStocks > 0 && M === 'vente') N.push(esc(t(Math.abs(S.p.complementStocks - S.det.complementStocks) < 0.01 ? 'stk.n.auto' : 'stk.n.comp', { amount: money(S.p.complementStocks) })));
      if (S.res.p.stocksInvendus > 0) N.push(esc(t('stk.n.invendus', { amount: money(S.p.stocksInvendus) })));
    }
    $('stk-note').innerHTML = N.map(x => `<p class="small note">${x}</p>`).join('');
  }
  /* complément repris de l'estimation (et non saisi à la main) : il est réestimé quand le stock ou la date change */
  const compSuit = () => !S.arb.stockRule && (!!S.arb.stockAuto || (S.p.complementStocks > 0 && !!S.det && Math.abs(S.p.complementStocks - S.det.complementStocks) < 0.01));
  function compReestime() { const c = stkActif(), d = ZAKAT.detect(S.cls, c); S.arb.stockAuto = true; if (c && c.base === 'vente' && d.stockVente < 0.005) return; S.p.complementStocks = Math.max(0, d.complementStocks); $('p-stock').value = fmtIn(S.p.complementStocks); }
  /* modifie la correction du jour ; un complément repris de l'estimation suit le nouveau stock */
  function stkChange(fn) {
    const suit = compSuit();
    const c = S.stk[S.cutoff] = Object.assign({ v: {}, hors: 0, base: 'cout', just: '' }, JSON.parse(JSON.stringify(stkActif() || S.stk[S.cutoff] || {}))); delete c.nul; fn(c); c.at = nowIso(); c.by = S.by.trim();
    if (suit) compReestime();
    refresh();
  }
  function bindStock() {
    const box = $('stk-box'); let avant = null; const total = () => { const q = stkData(); return money(q.reel); };
    const trace = objet => { const a = total(); if (a !== avant) log('correction', objet, avant || '', a, { just: (stkCur() || {}).just || '' }); avant = a; saveState(); renderHist(); };
    box.addEventListener('focusin', () => { avant = total(); });
    box.addEventListener('input', e => {
      const el = e.target, k = el.dataset.stk;
      if (k) { const v = el.value.trim(), n = Math.max(0, amt(v)); stkChange(c => { if (k === '+') { c.hors = n; if (S.stkPlus === stkIci()) c.ajout = true; } else if (v === '') delete c.v[k]; else c.v[k] = n; }); }
      else if (el.id === 'stk-just') stkChange(c => { c.just = el.value; });
    });
    box.addEventListener('change', e => {
      const el = e.target, k = el.dataset.stk, r = k && el.closest('tr');
      if (k) { trace(k === '+' ? ['stk.hors'] : r.querySelector('td').querySelector('b').textContent + ' ' + r.querySelector('bdi').textContent); }
      else if (el.id === 'stk-base') { const de = ['stk.base.' + ((stkCur() || {}).base || 'cout')]; stkChange(c => { c.base = el.value; }); log('correction', ['stk.base'], de, ['stk.base.' + el.value]); saveState(); renderHist(); }
      else if (el.id === 'stk-just' && stkActif()) { log('correction', ['stk.h'], '', total(), { just: el.value }); saveState(); renderHist(); }
    });
    /* à la sortie du tableau, remettre les montants saisis en forme */
    $('stk-table').addEventListener('focusout', e => { const el = e.target, k = el.dataset.stk, c = stkActif() || stkCur(); if (!k || !c) return; const v = k === '+' ? c.hors || null : c.v[k]; el.value = v == null ? '' : nfIn.format(v); });
    box.addEventListener('click', e => {
      const b = e.target.closest('button[data-stkcopy]');
      if (b) { if (stkReport()) { avant = total(); stkChange(() => {}); $('stk-table').dataset.sig = ''; renderStock(); trace(['stk.h']); } return; }
      const pl = e.target.closest('button[data-stkplus]');
      if (pl) {
        S.stkPlus = stkIci(); $('stk-table').dataset.sig = ''; renderStock(); const i = $('stk-table').querySelector('[data-stk="+"]'); if (i) i.focus(); return;
      }
      if (e.target.closest('#btn-stk-reset')) { avant = total(); const suit = compSuit(); delete S.stk[S.cutoff]; if (stkDate()) S.stk[S.cutoff] = { v: {}, hors: 0, base: 'cout', just: '', nul: true }; S.stkPlus = ''; if (suit) compReestime(); $('stk-table').dataset.sig = ''; setInputs(); refresh(); trace(['stk.reset']); }
    });
  }

  function renderFia() {
    const f = S.fia; if (!f) return;
    const b = $('fia-badge'); b.className = 'fia-badge ' + f.statut; b.textContent = t('fs.' + f.statut);
    $('fia-sub').textContent = t('fs.' + f.statut + '.d', { b: f.bloquants, w: f.reserves });
    const extra = c => c.id === 'balance' && S.kind === 'journal' && !S.empty ? `<label class="ckl"><input type="checkbox" id="fia-rap"${S.rapproche ? ' checked' : ''}><span>${esc(t('fc.balance.ck'))}</span></label>` :
      c.id === 'anomalies' && S.anom.length ? `<ul class="anom">${S.anom.map(a => `<li class="n${a.niv}">${esc(anomText(a))}${anomGo(a)}</li>`).join('')}</ul><label class="ckl"><input type="checkbox" id="fia-anom"${S.anomVues ? ' checked' : ''}><span>${esc(t('fc.anomalies.ck'))}</span></label>` : '';
    /* renvois : chaque point en suspens mène à l'endroit où il se règle */
    const go = (to, label) => `<button type="button" class="link go" data-go="${esc(to)}"><bdi>${esc(label)}</bdi> <span aria-hidden="true">${S.lang === 'ar' ? '←' : '→'}</span></button>`;
    const liens = c => c.st === 'ok' || c.st === 'na' ? '' : (L => L.length ? `<ul class="golist">${L.map(x => `<li>${x}</li>`).join('')}</ul>` : '')(fiaLiens(c.id, c.code).map(([to, label]) => go(to, label)));
    const anomGo = a => { const to = anomCible(a); return to ? ' ' + go(to, t(to.startsWith('dos:') ? 'fg.dos' : to === 'stk' ? 'fg.stk' : 'fg.acc')) : ''; };
    $('fia-list').innerHTML = f.controles.map(c => `<li class="${c.st}"><span class="ic" aria-hidden="true">${FIA_ICON[c.st]}</span><div><b>${esc(t('fc.' + c.id + '.t'))}</b> <span class="st">${esc(t('fst.' + c.st))}</span><p class="small">${esc(fiaText(c))}</p>${liens(c)}${extra(c)}</div></li>`).join('');
  }

  /* ----- Année lunaire (ḥawl) : assiette comptable jour par jour, comparée au seuil ----- */
  function hawlData() {
    if (S.kind !== 'journal' || S.empty || !S.ds.dmin || !S.cutoff) return null;
    const P = methP(), decs = new Map();
    for (const d of S.dos) { const e = S.ap.etats.get(d.id); if (e && e.opt && e.opt.cat && e.part == null && e.valeur == null && (e.src === 'user' || e.src === 'auto')) decs.set(d.key, e.opt.cat); }
    const key = [S.cutoff, perDu(), P.ratioTitresLT, P.sansDettes, JSON.stringify([...decs]), JSON.stringify(RULES.methode(S.meth)), S.res.origine ? S.res.origine.ratio + JSON.stringify(S.orig) : '', S.res.nisab].join('|');
    if (S.hw && S.hw.cls === S.cls && S.hw.key === key) return S.hw;
    const s = ANALYSE.serie(S.ds, S.cutoff, ARBITRAGE.categoriseur(S.overrides, S.chart, S.custom, S.meth, decs), S.res.origine ? Object.assign({}, P, { partDette: (c, side) => partDed(S.cls.rows.find(r => r.key === c + '|' + side) || { key: c + '|' + side, compte: c, lib: (S.pr.P.get(c) || {}).lib || '', tags: ZAKAT.ruleFor(c, S.chart, (S.pr.P.get(c) || {}).lib || '', '', S.custom)[3] }) }) : P, S.pr, perDu());
    const libs = new Map(S.bals.map(b => [b.compte, b.lib])), lib = c => libs.get(c) || (S.pr.P.get(c) || {}).lib || '';
    const h = s && S.res.nisab > 0 ? ANALYSE.hawl(s, S.res.nisab) : null;
    const v = (s ? ANALYSE.variations(s, lib) : []).map(x => Object.assign(x, { comptes: x.comptes.map(c => Object.assign(c, { ctl: ANALYSE.controle(c.compte, ZAKAT.ruleFor(c.compte, S.chart, c.lib, '', S.custom)[3], c.lib, S.chart) })) }));
    return S.hw = { cls: S.cls, key, s, h, v };
  }
  const moisFmt = (m, court) => new Intl.DateTimeFormat(LOC[S.lang], court ? { month: 'short', timeZone: 'UTC' } : { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(utc(m * 100 + 1));
  /* tout ce que la carte et le rapport affichent sur l'année : conclusion prudente, repères, tableau mensuel, variations expliquées, limites */
  function hawlView() {
    if (S.kind !== 'journal') return { msg: t('nis.y.balance') };
    const hw = hawlData(); if (!hw || !hw.s) return { msg: t('nis.y.balance') };
    const s = hw.s, h = hw.h, M = RULES.methode(S.meth), seuil = S.res.nisab, tag = ok => ({ cls: ok ? 'ok' : '', label: t(ok ? 'nis.y.above' : 'nis.y.below') });
    const rows = [];
    if (s.ouverture != null) rows.push({ label: t('nis.y.open', { date: fmtDate(s.debut) }), v: s.ouverture, cats: s.catsOuv });
    for (const m of s.mois.slice(0, -1).slice(-23)) rows.push({ label: t('nis.y.month', { m: moisFmt(m.m) }), v: m.fz, m: m.m, cats: m.cats });
    rows.push({ label: t('nis.y.end', { date: fmtDate(S.cutoff) }), v: S.res.fczCorrigee, fin: true, cats: Object.fromEntries(ZAKAT.composition(S.rows, S.res).groupes.map(g => [g.id, g.total])) });
    for (const r of rows) { r.st = seuil > 0 ? tag(r.v > 0 && r.v >= seuil) : { cls: 'info', label: t('nis.st.na') }; r.flag = hw.v.some(x => x.m === r.m); }
    const out = { rows, hw, kpis: [], limits: [t('hw.lim.dates'), t('hw.lim.seuil'), t('hw.lim.valeurs')], vars: hw.v.map(x => ({ x, title: t('hw.v.t', { m: moisFmt(x.m), de: money(x.de), a: money(x.a), pct: (x.pct > 0 ? '+' : '–') + pct(Math.abs(x.pct), 1) }),
      warn: x.cloture ? t('hw.v.clo', { pct: pct(Math.min(1, Math.abs(x.partClo)), 0) }) : x.diverses ? t('hw.v.od', { pct: pct(Math.min(1, Math.abs(x.partOD)), 0) }) : '' })) };
    if (!S.pr.detail) out.limits.push(t('hw.lim.detail'));
    if (!S.ds.hasAN) out.limits.push(t('nis.y.noan'));
    if (perManque()) out.limits.push(t('per.manque', { date: fmtDate(S.ds.dmin) }));
    if (hw.v.some(x => x.cloture)) out.limits.push(t('hw.lim.clo'));
    if (!h) { out.concl = t('nis.noprice'); out.cas = 'X'; return out; }
    const nSous = h.sous.reduce((a, x) => a + x.jours, 0);
    out.cas = !h.finOk ? 'N' : h.sous.length ? 'C' : 'A';
    out.concl = !h.finOk ? t('hw.N') : h.sous.length ? t('hw.C', { n: h.sous.length, days: nSous, total: h.jours }) : t('hw.A', { total: h.jours, n: s.pts.length });
    out.ecole = !h.finOk ? '' : t('hw.m.' + M.nisab + (M.nisab === 'debutfin' ? (h.debutOk === false ? '.ko' : h.debutOk == null ? '.na' : '.ok') : M.nisab === 'continu' ? (h.sous.length ? '.ko' : '.ok') : ''), { date: h.reprise ? fmtDate(h.reprise) : '—', anniv: h.anniversaire ? fmtDate(h.anniversaire) : '—' });
    out.kpis = [[t('hw.k.first'), h.premier == null ? t('hw.k.never') : h.premierOuv ? t('hw.k.open', { date: fmtDate(h.premier) }) : fmtDate(h.premier)],
      [t('hw.k.days'), t('hw.k.days.v', { n: h.dessus, total: h.jours })], [t('hw.k.sous'), h.sous.length ? h.sous.map(x => t('hw.k.sous.v', { du: fmtDate(x.du), au: fmtDate(x.au), n: x.jours, min: money(x.min) })).join(' ; ') : t('hw.k.sous.0')],
      [t('hw.k.min'), money(h.min) + ' — ' + fmtDate(h.minDate)], [t('hw.k.tenue'), h.reprise ? t('hw.k.tenue.v', { n: h.tenue, date: fmtDate(h.reprise) }) : '—'], [t('hw.k.anniv'), h.anniversaire ? fmtDate(h.anniversaire) + (hijri(h.anniversaire) ? ' · ' + hijri(h.anniversaire) : '') : '—']];
    return out;
  }
  /* Courbe de l'assiette en fin de mois et ligne du seuil. Une seule série : pas de légende, le seuil et le dernier point sont nommés sur le graphique.
     lit : couleurs écrites en dur (pour le PDF et le fichier HTML, où les variables de la page n'existent pas). */
  function hawlChart(view, lit) {
    const s = view.hw.s, seuil = S.res.nisab, pts = [];
    if (s.ouverture != null) pts.push({ l: t('hw.c.open'), v: s.ouverture, full: t('nis.y.open', { date: fmtDate(s.debut) }) });
    for (const m of s.mois.slice(-24)) pts.push({ l: moisFmt(m.m, true), v: m.fz, full: t('nis.y.month', { m: moisFmt(m.m) }), flag: view.hw.v.some(x => x.m === m.m) });
    if (pts.length < 2) return '';
    const C = lit ? { ink: '#183742', mut: '#556b74', grid: '#e2e6e3', nis: '#9a7416', bg: '#ffffff', ser: '#1a6aa6' } : { ink: 'var(--ink)', mut: 'var(--muted)', grid: 'var(--line)', nis: 'var(--nis-line)', bg: 'var(--surface)', ser: 'var(--series)' };
    const W = 720, H = 280, L = 12, R = 16, T = 18, B = 34, vals = pts.map(p => p.v).concat(seuil > 0 ? [seuil] : [], [0]);
    let lo = Math.min(...vals), hi = Math.max(...vals); if (hi === lo) hi = lo + 1;
    const step = (() => { const raw = (hi - lo) / 4, p10 = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p10; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p10; })();
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    const compact = new Intl.NumberFormat(LOC[S.lang], { notation: 'compact', maximumFractionDigits: 1 }), ticks = []; for (let v = lo; v <= hi + step / 2; v += step) ticks.push(v);
    const lw = Math.max(...ticks.map(v => compact.format(v).length)) * 7 + 8, x0 = L + lw, x1 = W - R, y0 = H - B, y1 = T;
    const X = i => x0 + (x1 - x0) * (pts.length === 1 ? 0.5 : i / (pts.length - 1)), Y = v => y0 - (y0 - y1) * (v - lo) / (hi - lo), rtl = S.lang === 'ar';
    const tx = (x, y, s2, a, o) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a || 'middle'}" font-size="11" fill="${(o && o.fill) || C.mut}"${o && o.b ? ' font-weight="600"' : ''}>${esc(s2)}</text>`;
    let g = `<svg class="hw-chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(t('hw.c.aria'))}" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" direction="ltr">`;
    for (const v of ticks) g += `<line x1="${x0}" x2="${x1}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${C.grid}" stroke-width="1"/>` + tx(x0 - 6, Y(v) + 4, compact.format(v), 'end');
    const every = pts.length > 14 ? 2 : 1; pts.forEach((p, i) => { if (i % every === 0 || i === pts.length - 1) g += tx(X(i), H - 12, p.l); });
    if (seuil > 0) { const ys = Y(seuil); g += `<line x1="${x0}" x2="${x1}" y1="${ys.toFixed(1)}" y2="${ys.toFixed(1)}" stroke="${C.nis}" stroke-width="2" stroke-dasharray="6 4"/>` ; const near = pts.slice(0, 4).some(p => { const d = ys - Y(p.v); return d > -4 && d < 24; }); g += tx(x0 + 4, near ? ys + 14 : ys - 6, t('hw.c.nisab', { amount: money0(seuil) }), 'start', { fill: C.ink, b: 1 }); }
    g += `<polyline fill="none" stroke="${C.ser}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${pts.map((p, i) => X(i).toFixed(1) + ',' + Y(p.v).toFixed(1)).join(' ')}"/>`;
    pts.forEach((p, i) => { g += `<circle cx="${X(i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="${p.flag ? 5 : 4}" fill="${p.flag ? C.bg : C.ser}" stroke="${p.flag ? C.ser : C.bg}" stroke-width="2"/>` + (lit ? '' : `<circle class="hit" cx="${X(i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="14" fill="transparent"><title>${esc(p.full + ' : ' + money0(p.v))}</title></circle>`); });
    const last = pts[pts.length - 1], li = pts.length - 1, ly = Y(last.v) + (Y(last.v) - y1 < 16 ? 18 : -10);
    g += tx(X(li), ly, money0(last.v), 'end', { fill: C.ink, b: 1 });
    const mx = pts.reduce((a, p, i) => p.v > pts[a].v ? i : a, 0); if (mx !== li && Math.abs(X(mx) - X(li)) > 90) g += tx(Math.max(x0 + 40, Math.min(x1 - 40, X(mx))), Y(pts[mx].v) - 10, money0(pts[mx].v), 'middle', { fill: C.ink });
    return g + '</svg>';
  }
  /* colonnes utiles du détail par catégorie : celles qui portent un montant à au moins une date */
  const HW_CATS = ['LIQ', 'CRE', 'STK', 'TIT', 'TLT', 'DCT', 'INTERETS'];
  const hawlCats = view => HW_CATS.filter(c => view.rows.some(x => x.cats && x.cats[c]));
  const catVal = (x, c) => { const v = (x.cats && x.cats[c]) || 0; return !v ? '—' : v < 0 ? sgn(v) : money(v); };
  /* Graphique du rapport : chaque catégorie s'ajoute à la précédente (les dettes se retranchent), la dernière barre est la fortune comparée au seuil. */
  function compoChart(groupes, total, seuil) {
    const C = { ink: '#183742', mut: '#556b74', grid: '#e2e6e3', nis: '#9a7416', plus: '#1a6aa6', moins: '#b4532f' };
    const L = []; let cum = 0; for (const g of groupes) { const a = cum; cum = ZAKAT.r2(cum + g.total); L.push({ n: fzNom(g.id), a, b: cum, v: g.total }); }
    L.push({ n: t('nis.bar.fz'), a: 0, b: total, v: total, fin: true });
    const W = 720, x0 = 190, x1 = 606, T = 34, RH = 32, BH = 18, H = T + L.length * RH + 6, vals = L.flatMap(q => [q.a, q.b]).concat(seuil > 0 ? [seuil] : [], [0]);
    const lo = Math.min(...vals), hi = Math.max(...vals), X = v => x0 + (x1 - x0) * (hi === lo ? 0 : (v - lo) / (hi - lo));
    const tx = (x, y, s, a, b, sz) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" font-size="${sz || 12}" fill="${C.ink}"${b ? ' font-weight="600"' : ''}>${esc(s)}</text>`;
    let g = `<svg class="hw-chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(t('sc.aria'))}" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" direction="ltr">`;
    g += `<line x1="${X(0).toFixed(1)}" x2="${X(0).toFixed(1)}" y1="${T - 4}" y2="${H}" stroke="${C.mut}" stroke-width="1"/>`;
    L.forEach((q, i) => { const y = T + i * RH, a = Math.min(X(q.a), X(q.b)), w = Math.max(1.5, Math.abs(X(q.b) - X(q.a)));
      if (q.fin) g += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="${C.grid}" stroke-width="1"/>`;
      g += tx(x0 - 10, y + 19, q.n, 'end', q.fin) + `<rect x="${a.toFixed(1)}" y="${y + 6}" width="${w.toFixed(1)}" height="${BH}" rx="2" fill="${q.fin ? C.ink : q.v < 0 ? C.moins : C.plus}"/>` + tx(W - 2, y + 19, q.v < 0 ? sgn(q.v) : money(q.v), 'end', q.fin); });
    if (seuil > 0) { const xs = X(seuil), droite = xs > (x0 + x1) / 2; g += `<line x1="${xs.toFixed(1)}" x2="${xs.toFixed(1)}" y1="20" y2="${H}" stroke="${C.nis}" stroke-width="2" stroke-dasharray="6 4"/>` + tx(droite ? xs + 4 : xs - 4, 14, t('sc.nisab', { amount: money(seuil) }), droite ? 'end' : 'start', true); }
    return g + '</svg>';
  }
  function hawlHTML(view, lit) {
    const tg = x => `<span class="tag ${x.cls}">${esc(x.label)}</span>`, th = (k, c) => `<th${c ? ' class="amt"' : ''}>${esc(t(k))}</th>`;
    if (view.msg) return `<p class="small muted">${esc(view.msg)}</p>`;
    let h = `<p class="nis-v"><span>${esc(view.concl)}</span></p>` + (view.ecole ? `<p class="small">${esc(view.ecole)}</p>` : '');
    if (view.kpis.length) h += `<div class="scroll"><table class="calc lic nis-t"><tbody>${view.kpis.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="amt">${esc(v)}</td></tr>`).join('')}</tbody></table></div>`;
    const ch = hawlChart(view, lit); if (ch) h += `<figure class="hw-fig">${ch}<figcaption class="hint">${esc(t('hw.c.cap'))}</figcaption></figure>`;
    const cs = lit ? hawlCats(view) : [];
    if (lit) h += `<h4>${esc(t('sc.m.h'))}</h4><p class="small">${esc(t('sc.m.p'))}</p><div class="scroll"><table class="wide sc-m"><tr>${th('nis.y.col.date')}${cs.map(c => `<th class="n">${esc(t('sc.c.' + c))}</th>`).join('')}<th class="n">${esc(t('sc.c.fz'))}</th>${th('nis.y.col.pos')}</tr>` +
      view.rows.map(x => `<tr${x.fin ? ' class="tot"' : ''}><td>${esc(x.label)}</td>${cs.map(c => `<td class="n">${catVal(x, c)}</td>`).join('')}<td class="n"><b>${money(x.v)}</b></td><td>${tg(x.st)}</td></tr>`).join('') + `</table></div>`;
    else h += `<div class="scroll"><table class="calc lic nis-y"><thead><tr>${th('nis.y.col.date')}${th('nis.y.col.fz', 1)}${th('nis.y.col.pos')}</tr></thead><tbody>` +
      view.rows.map(x => `<tr${x.fin ? ' class="end"' : ''}><td>${esc(x.label)}${x.flag ? ` <span class="tag warn">${esc(t('hw.flag'))}</span>` : ''}</td><td class="amt num">${money(x.v)}</td><td>${tg(x.st)}</td></tr>`).join('') + `</tbody></table></div>`;
    if (view.vars.length) h += `<h4>${esc(t('hw.v.h'))}</h4>` + view.vars.map(v => `<div class="hw-var"><p><b>${esc(v.title)}</b></p>${v.warn ? `<p class="error small">${esc(v.warn)}</p>` : ''}<div class="scroll"><table class="calc lic"><thead><tr>${th('rp.col.account')}${th('hw.v.avant', 1)}${th('hw.v.apres', 1)}${th('hw.v.delta', 1)}${th('hw.v.ctl')}</tr></thead><tbody>` +
      v.x.comptes.map(c => `<tr><td><span class="num">${esc(c.compte)}</span> <bdi>${esc(c.lib || '')}</bdi></td><td class="amt num">${money(c.avant)}</td><td class="amt num">${money(c.apres)}</td><td class="amt num">${sgn(c.delta)}</td><td class="small">${esc(t('ctl.' + c.ctl))}</td></tr>`).join('') + `</tbody></table></div></div>`).join('');
    else if (view.hw.s.mois.length > 1) h += `<p class="small muted">${esc(t('hw.v.none'))}</p>`;
    h += `<h4>${esc(t('hw.lim.h'))}</h4><ul class="small lim">${view.limits.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    return h;
  }

  /* ----- Tableau d'amortissement d'un emprunt ----- */
  function loanApply(text) {
    let tbl = null; try { tbl = FEC.table(text); } catch (e) {}
    const dec = S.lang === 'fr' ? ',' : '.', r = tbl ? ANALYSE.echeancier(tbl, S.cutoff, x => typeof x === 'number' ? x : FEC.num(x, dec), x => FEC.date(x)) : null;
    S.loan = r ? Object.assign({ at: nowIso() }, r) : null; S.loanErr = !r;
    renderLoan(); saveState();
  }
  function renderLoan() {
    const box = $('loan-box'), d = S.det; if (!box) return;
    box.hidden = !(d && d.emprunts > 0) && !S.loan;
    const L = S.loan, R = [];
    if (L) { const ecart = ZAKAT.r2((d.emprunts || 0) - L.crd);
      R.push([t('ln.crd.c'), money(d.emprunts || 0)], [t('ln.crd.t'), money(L.crd)], [t('ln.due'), Math.abs(ecart) < 0.01 ? t('ln.due.0') : t(ecart > 0 ? 'ln.due.pos' : 'ln.due.neg', { amount: money(Math.abs(ecart)) })],
        [t('ln.c12', { date: fmtDate(L.fin) }), money(L.capital12)], [t('ln.lt'), money(L.capitalApres)], [t('ln.accr'), money(S.res.t.INT)], [t('ln.int12'), money(L.interets12) + ' — ' + t('ln.int12.d')]); }
    $('loan-res').innerHTML = L ? `<dl class="kv">${R.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd class="num">${esc(v)}</dd></div>`).join('')}</dl><div class="row"><button type="button" class="primary" id="btn-loan">${esc(t('ln.apply', { amount: money(L.capital12) }))}</button><span class="hint">${esc(t('ln.n', { n: L.n }))}</span></div>`
      : S.loanErr ? `<p class="error small">${esc(t('ln.err'))}</p>` : '';
  }

  /* ----- Associés : zakât déjà acquittée par la société ----- */
  const soldesAssoc = () => ARBITRAGE.soldes(S.res.associes, S.paye);
  function renderPaye() {
    const el = $('paye-info'); if (!el || !S.res) return;
    const sl = soldesAssoc(), tot = sl.reduce((a, x) => a + x.solde, 0);
    el.textContent = S.paye > 0 ? t('pa.info', { paid: money(sl.reduce((a, x) => a + x.paye, 0)), rest: money(tot) }) + (S.res.associes.length > 1 ? ' ' + S.res.associes.map((a, i) => nomAssoc(S.associes[i], i) + ' : ' + money(sl[i].solde)).join(' ; ') : '') : '';
  }

  /* ----- Historique des décisions ----- */
  const histRows = () => S.hist.slice().reverse().map(h => ({ at: fmtDT(h.at), by: h.by || '—', type: t('hi.' + h.type), objet: tr(h.objet), ch: [tr(h.de), tr(h.a)].filter(Boolean).join(' → ') + (h.montant ? ' (' + money(h.montant) + ')' : ''), just: h.just || '' }));
  function renderHist() {
    const el = $('hist'); if (!el || !$('hist-card').open) return;
    const R = histRows(), th = k => `<th>${esc(t(k))}</th>`;
    el.innerHTML = R.length ? `<div class="scroll"><table class="calc lic hist"><thead><tr>${th('hi.c.at')}${th('hi.c.by')}${th('hi.c.type')}${th('hi.c.obj')}${th('hi.c.ch')}${th('hi.c.just')}</tr></thead><tbody>` +
      R.map(r => `<tr><td class="num">${esc(r.at)}</td><td>${esc(r.by)}</td><td>${esc(r.type)}</td><td><bdi>${esc(r.objet)}</bdi></td><td>${esc(r.ch)}</td><td>${esc(r.just)}</td></tr>`).join('') + '</tbody></table></div>' : `<p class="small muted">${esc(t('hi.none'))}</p>`;
  }

  /* ----- Événements de la version cabinet ----- */
  function bindPro() {
    bindStock();
    document.addEventListener('click', e => { const b = e.target.closest('button[data-go]'); if (!b) return; if ($('fz-dlg').open) $('fz-dlg').close(); allerA(b.dataset.go); });
    const dz = $('dossiers');
    dz.addEventListener('click', e => {
      const b = e.target.closest('button[data-dos]'); if (b) { decide(b.dataset.dos, b.dataset.opt); return; }
      const r = e.target.closest('button[data-dosreset]'); if (r) undecide(r.dataset.dosreset);
    });
    dz.addEventListener('toggle', e => { const d = e.target;
      if (d.classList && d.classList.contains('dos')) { if (d.open) S.dosOpen.add(d.dataset.id); else S.dosOpen.delete(d.dataset.id); }
      else if (d.classList && d.classList.contains('dos-auto')) { const was = S.dosAuto; S.dosAuto = d.open; if (d.open && !was) renderDossiers(); } }, true);
    const cur = id => { const d = S.dos.find(x => x.id === id); if (!d) return null; const e = dosEtat(d); if (!S.dec[id]) { if (!e.opt) return null; S.dec[id] = { opt: e.opt.id, at: nowIso(), by: S.by.trim() }; if (e.part != null) S.dec[id].part = e.part; } return d; };
    dz.addEventListener('input', e => {
      const el = e.target, k = el.dataset.part ? 'part' : el.dataset.valeur ? 'valeur' : el.dataset.just ? 'just' : null; if (!k) return;
      if (k === 'just' && !S.dec[el.dataset.just]) { JUST[el.dataset.just] = el.value; return; }   /* une justification écrite avant la réponse ne vaut pas décision */
      const d = cur(el.dataset[k]); if (!d) return; const u = S.dec[d.id];
      if (k === 'just') { u.just = el.value; saveState(); return; }
      const v = el.value.trim(); if (v === '') delete u[k]; else u[k] = Math.max(0, k === 'part' ? Math.min(d.montant, amt(v)) : amt(v));
      u.at = nowIso(); u.by = S.by.trim(); S.typing = el; try { refresh(); } finally { S.typing = null; }
    });
    dz.addEventListener('change', e => {
      const el = e.target, k = el.dataset.part ? 'part' : el.dataset.valeur ? 'valeur' : el.dataset.just ? 'just' : null; if (!k) return;
      const d = S.dos.find(x => x.id === el.dataset[k]), u = d && S.dec[d.id]; if (!u) return;
      log('dossier', d.compte + ' ' + (d.lib || ''), '', ['dq.' + d.tx + '.' + u.opt], { id: d.id, montant: k === 'just' ? d.montant : u[k] != null ? u[k] : d.montant, just: u.just || '', champ: k });
      refresh();
    });
    $('meth').addEventListener('change', e => {
      const s = e.target.closest('select[data-ru]');
      if (s) { const id = s.dataset.ru, M = RULES.methode(S.meth), tp = RULES.BY_ID[id];
        log('methode', ['ru.' + id + '.t'], ['ru.' + id + '.' + M[id]], ['ru.' + id + '.' + s.value]);
        if (s.value === tp.def) delete S.meth[id]; else S.meth[id] = s.value;
        refresh(true); renderMeth(); return; }
      if (e.target.id === 'mat-montant' || e.target.id === 'mat-pct') {
        const a = Math.max(0, amt($('mat-montant').value)), q = Math.max(0, Math.min(100, amt($('mat-pct').value)));
        log('methode', ['ru.mat.t'], numf(S.mat.montant) + ' / ' + numf(S.mat.pct) + ' %', numf(a) + ' / ' + numf(q) + ' %');
        S.mat = { montant: a, pct: q }; refresh();
      }
    });
    $('fia-list').addEventListener('change', e => {
      if (e.target.id === 'fia-rap') { S.rapproche = e.target.checked; log('controle', ['fc.balance.t'], '', [S.rapproche ? 'hi.on' : 'hi.off']); refresh(); }
      if (e.target.id === 'fia-anom') { S.anomVues = e.target.checked; log('controle', ['fc.anomalies.t'], '', [S.anomVues ? 'hi.on' : 'hi.off']); refresh(); }
    });
    $('fia-badge').addEventListener('click', () => { const b = $('fia-box'); b.open = true; b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    $('p-pxjust').addEventListener('input', e => { const k = pxInfo().k; S.pxm[k] = Object.assign({}, S.pxm[k], { just: e.target.value, at: nowIso(), by: S.by.trim() }); refresh(); });
    $('p-pxjust').addEventListener('change', e => { const k = pxInfo().k; log('prix', [k === 'ag' ? 'p.silver' : 'p.gold'], '', money(k === 'ag' ? S.p.prixArgent : S.p.prixOr), { just: e.target.value }); saveState(); });
    $('p-tauxp').addEventListener('input', e => { const v = amt(e.target.value); if (v > 0 && v <= 100) { S.p.taux = Math.round(v * 1e6) / 1e8; refresh(); } });
    $('p-tauxj').addEventListener('input', e => { S.tauxJust = e.target.value; refresh(); });
    $('p-tauxj').addEventListener('change', () => log('taux', ['p.rate'], '', pct(S.p.taux, 4), { just: S.tauxJust }));
    $('loan-file').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) loanApply(FEC.decode(await f.arrayBuffer())); });
    $('btn-loan-paste').addEventListener('click', () => { const v = $('loan-text').value.trim(); if (v) loanApply(v); });
    $('loan-res').addEventListener('click', e => { if (!e.target.closest('#btn-loan') || !S.loan) return;
      log('correction', ['c.ct'], money(S.p.partCT || 0), money(S.loan.capital12), { just: t('ln.just', { n: S.loan.n }) });
      S.p.partCT = S.loan.capital12; S.arb.ct = 'yes'; setInputs(); refresh(); });
    $('p-paye').addEventListener('input', e => { S.paye = Math.max(0, amt(e.target.value)); renderPaye(); saveState(); if (S.tab === 'rapport') renderReport(); });
    $('hist-card').addEventListener('toggle', renderHist);
  }
