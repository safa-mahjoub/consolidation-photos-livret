  /* ----- Formation : affichage des leçons et des quiz. Les règles du quiz sont dans formation.js, les textes dans formation/*.json. ----- */
  const FO = { vue: 'accueil', niv: 0, k: 0, quiz: null, i: 0, reprise: false, choix: null, saisie: '', err: false, sur: false, prog: null };
  const foProg = () => FO.prog || (FO.prog = FORMATION.lireProgres(store.get('formation')));
  const foGarder = () => store.set('formation', JSON.stringify(foProg()));
  const foTxt = n => FORMATION_TXT[S.lang].niveaux[n];
  const foMoney = n => { const d = Number.isInteger(n) ? 0 : 2, s = new Intl.NumberFormat(LOC[S.lang], { style: 'currency', currency: S.cur, currencyDisplay: 'narrowSymbol', minimumFractionDigits: d, maximumFractionDigits: d }).format(n); return S.lang === 'ar' ? '\u2068' + s + '\u2069' : s; };
  const foM = s => s.replace(/\[\[([\d.]+)\]\]/g, (_, n) => foMoney(+n));                                    /* [[12000]] : montant dans la monnaie de l'outil */
  const foV = (s, q) => s.replace(/\{(\w+)\}/g, (x, k) => k === 'res' ? foMoney(q.res) : k in q.v ? (FORMATION.POURCENT.includes(k) ? pct(q.v[k], 0) : foMoney(q.v[k])) : x);
  const foEnonce = q => q.type === 'qcm' ? foM(foTxt(q.niv).qcm[q.i][0]) : foV(foTxt(q.niv).cas[q.id][0], q);
  const foExpl = q => q.type === 'qcm' ? foM(foTxt(q.niv).qcm[q.i][2]) : foV(foTxt(q.niv).cas[q.id][1], q);
  const foRep = (q, r) => q.type === 'qcm' ? foM(foTxt(q.niv).qcm[q.i][1][r]) : foMoney(r);
  const foRegle = m => `<button type="button" class="link" data-fo="regle" data-fo-m="${m}">${esc(t('fo.voir'))}</button>`;
  const foBtn = (a, k, cls, v) => `<button type="button"${cls ? ` class="${cls}"` : ''} data-fo="${a}"${v == null ? '' : ` data-fo-v="${v}"`}>${esc(t(k))}</button>`;
  const foBarre = (n, sur) => `<div class="fo-barre" aria-hidden="true"><span style="inline-size:${Math.round(n / sur * 100)}%"></span></div>`;
  const foTete = (sous, n, sur) => `<div class="fo-tete"><p class="fo-sous">${esc(t('fo.niv', { n: FO.niv + 1 }) + ' · ' + foTxt(FO.niv).t)}</p><p class="fo-pos">${esc(sous)}</p></div>${foBarre(n, sur)}`;

  function foAccueil() {
    const P = foProg(), tot = FORMATION.NB_QCM + FORMATION.NB_CAS;
    return `<section class="card fo-intro"><h2 tabindex="-1">${esc(t('fo.h'))}</h2><p>${esc(t('fo.p'))}</p><p class="small muted">${esc(t('fo.regle', { n: Math.ceil(tot * FORMATION.REUSSITE), t: tot }))}</p></section>` +
      `<div class="fo-niveaux">${FORMATION.NIVEAUX.map((n, i) => { const x = foTxt(i), p = P[i], ok = p.best != null && p.best >= tot * FORMATION.REUSSITE - 1e-9, enCours = FO.quiz && !FO.reprise && FO.niv === i && FO.i < FO.quiz.length;
        return `<article class="card fo-niv" data-niv="${i}"><p class="fo-sous">${esc(t('fo.niv', { n: i + 1 }))}${ok ? ` <span class="tag ok">${esc(t('fo.ok'))}</span>` : ''}</p><h3>${esc(x.t)}</h3><p>${esc(x.d)}</p>` +
          `<ol class="fo-plan">${x.lecons.map((l, k) => `<li><button type="button" class="link" data-fo="lecon" data-fo-v="${i}.${k}">${esc(l[0])}</button>${p.lues.includes(k) ? ` <span class="fo-lu">${esc(t('fo.lu'))}</span>` : ''}</li>`).join('')}</ol>` +
          `<p class="small muted fo-etat">${esc(t('fo.lues', { n: p.lues.length, t: n.lecons.length }))}<br>${esc(p.best == null ? t('fo.none') : t('fo.best', { n: p.best, t: tot }))}</p>` +
          `<div class="row">${foBtn('session', p.lues.length === 0 ? 'fo.start' : p.lues.length < n.lecons.length ? 'fo.resume' : 'fo.again', 'primary', i)}${enCours ? foBtn('requiz', 'fo.requiz', '', i) : foBtn('quiz', 'fo.quiz', '', i)}</div></article>`; }).join('')}</div>` +
      `<p class="small muted">${esc(t('fo.note'))}</p>` + (P.some(p => p.lues.length || p.n) ? `<div class="row">${foBtn('effacer', FO.sur ? 'fo.reset2' : 'fo.reset', FO.sur ? 'danger' : 'link')}</div>` : '');
  }
  function foLecon() {
    const L = foTxt(FO.niv).lecons, l = L[FO.k], n = L.length;
    return `<section class="card fo-page">${foTete(t('fo.lecon', { n: FO.k + 1, t: n }), FO.k + 1, n)}<h2 tabindex="-1">${esc(l[0])}</h2><ul class="fo-points">${l[1].map(p => `<li>${esc(foM(p))}</li>`).join('')}</ul>` +
      `<div class="fo-ex"><b>${esc(t('fo.ex'))}</b><p>${esc(foM(l[2]))}</p></div><p>${foRegle(FORMATION.NIVEAUX[FO.niv].lecons[FO.k])}</p>` +
      `<div class="row fo-nav">${foBtn('accueil', 'fo.back', 'link')}<span class="fo-esp"></span>${FO.k ? foBtn('prev', 'fo.prev') : ''}${FO.k < n - 1 ? foBtn('next', 'fo.next', 'primary') : foBtn('quiz', 'fo.toquiz', 'primary', FO.niv)}</div></section>`;
  }
  function foRetour(q) {
    const bonne = q.type === 'qcm' ? foRep(q, 0) : foMoney(q.res);
    return `<div class="fo-retour ${q.juste ? 'ok' : 'ko'}"><b>${q.juste ? '✓' : '✗'} ${esc(t(q.juste ? 'fo.juste' : 'fo.faux'))}</b>${q.juste ? '' : `<p>${esc(t('fo.bonne', { r: bonne }))}</p>`}<p>${esc(foExpl(q))}</p><p>${foRegle(q.m)}</p></div>`;
  }
  function foQuiz() {
    const q = FO.quiz[FO.i], n = FO.quiz.length, fait = q.juste != null;
    const corps = q.type === 'qcm'
      ? `<fieldset class="fo-rep"><legend tabindex="-1">${esc(foEnonce(q))}</legend>${q.ordre.map(r => { const cl = !fait ? '' : r === 0 ? ' ok' : r === q.rep ? ' ko' : ''; return `<label class="fo-opt${cl}"><input type="radio" name="fo-r" value="${r}"${(fait ? q.rep : FO.choix) === r ? ' checked' : ''}${fait ? ' disabled' : ''}><span>${esc(foRep(q, r))}</span>${cl ? `<b aria-hidden="true">${r === 0 ? '✓' : '✗'}</b>` : ''}</label>`; }).join('')}</fieldset>`
      : `<h2 tabindex="-1" class="fo-enonce">${esc(foEnonce(q))}</h2><div class="field fo-num"><label for="fo-n">${esc(t('fo.rep'))}</label><input type="text" id="fo-n" inputmode="decimal" autocomplete="off" value="${esc(fait ? foMoney(q.rep) : FO.saisie)}"${fait ? ' disabled' : ''} aria-describedby="fo-nh"${FO.err ? ' aria-invalid="true"' : ''}><span class="hint" id="fo-nh">${esc(t('fo.rep.h'))}</span></div>`;
    return `<section class="card fo-page">${foTete(t('fo.q', { n: FO.i + 1, t: n }), FO.i + (fait ? 1 : 0), n)}<form id="fo-form" novalidate>${corps}<div aria-live="polite" id="fo-live">${FO.err ? `<p class="error small">${esc(t(q.type === 'qcm' ? 'fo.choisir' : 'fo.nombre'))}</p>` : ''}${fait ? foRetour(q) : ''}</div>` +
      `<div class="row fo-nav">${foBtn('accueil', 'fo.quit', 'link')}<span class="fo-esp"></span>${fait ? foBtn('suite', FO.i < n - 1 ? 'fo.suiv' : 'fo.fin', 'primary') : `<button type="submit" class="primary">${esc(t('fo.valider'))}</button>`}</div></form></section>`;
  }
  function foBilan() {
    const s = FORMATION.score(FO.quiz), ok = FORMATION.reussi(s), err = FO.quiz.filter(q => !q.juste), min = Math.ceil(s.sur * FORMATION.REUSSITE);
    return `<section class="card fo-page"><p class="fo-sous">${esc(t('fo.niv', { n: FO.niv + 1 }) + ' · ' + foTxt(FO.niv).t)}</p><h2 tabindex="-1" class="fo-score"><span class="num">${esc(t('fo.res', { n: s.bon, t: s.sur }))}</span></h2>` +
      `<p>${esc(FO.reprise ? t('fo.res.rep') : ok ? t('fo.res.ok') : t('fo.res.ko', { min }))}</p>` +
      (err.length ? `<h3>${esc(t('fo.err.h'))}</h3><ol class="fo-err">${err.map(q => `<li><b>${esc(foEnonce(q))}</b><p class="small">${esc(t('fo.vous', { r: foRep(q, q.rep) }))}</p><p class="small"><strong>${esc(t('fo.bonne', { r: q.type === 'qcm' ? foRep(q, 0) : foMoney(q.res) }))}</strong></p><p class="small">${esc(foExpl(q))} ${foRegle(q.m)}</p></li>`).join('')}</ol>` : `<p>${esc(t('fo.parfait'))}</p>`) +
      `<div class="row fo-nav">${foBtn('accueil', 'fo.back', 'link')}<span class="fo-esp"></span>${err.length ? foBtn('refaire', 'fo.refaire', ok ? '' : 'primary') : ''}${foBtn('quiz', 'fo.nouveau', '', FO.niv)}${ok && FO.niv < FORMATION.NIVEAUX.length - 1 ? foBtn('session', 'fo.suivniv', 'primary', FO.niv + 1) : ''}</div></section>`;
  }
  function foRendre(focus) {
    $('formation').innerHTML = ({ accueil: foAccueil, lecon: foLecon, quiz: foQuiz, bilan: foBilan })[FO.vue]();
    if (focus) { const h = $('formation').querySelector('[tabindex="-1"]'); if (h) h.focus({ preventScroll: true }); $('tab-formation').scrollIntoView({ block: 'start' }); }
  }
  /* une leçon est notée « lue » quand on l'affiche */
  function foOuvrir(niv, k) { FO.vue = 'lecon'; if (FO.niv !== niv) FO.quiz = null; FO.niv = niv; FO.k = k; const p = foProg()[niv]; if (!p.lues.includes(k)) { p.lues.push(k); foGarder(); } foRendre(true); }
  function foLancer(quiz, niv, reprise) { Object.assign(FO, { vue: 'quiz', niv, quiz, i: 0, reprise, choix: null, saisie: '', err: false }); foRendre(true); }
  function foTerminer() {
    if (!FO.reprise) { const p = foProg()[FO.niv], s = FORMATION.score(FO.quiz); p.last = s.bon; p.best = Math.max(p.best == null ? 0 : p.best, s.bon); p.n++; p.le = new Date().toISOString().slice(0, 10); foGarder(); }
    FO.vue = 'bilan'; foRendre(true);
  }
  function foAction(b) {
    const a = b.dataset.fo, v = b.dataset.foV;
    if (a !== 'effacer') FO.sur = false;
    if (a === 'regle') openDrawer(b.dataset.foM, b);
    else if (a === 'accueil') { FO.vue = 'accueil'; foRendre(true); }
    else if (a === 'lecon') { const [n, k] = v.split('.').map(Number); foOuvrir(n, k); }
    else if (a === 'session') { const n = +v, L = FORMATION.NIVEAUX[n].lecons, k = L.findIndex((_, i) => !foProg()[n].lues.includes(i)); foOuvrir(n, k < 0 ? 0 : k); }
    else if (a === 'prev') foOuvrir(FO.niv, FO.k - 1);
    else if (a === 'next') foOuvrir(FO.niv, FO.k + 1);
    else if (a === 'quiz') foLancer(FORMATION.tirer(+v, ZAKAT, Math.random), +v, false);
    else if (a === 'requiz') { FO.vue = 'quiz'; foRendre(true); }
    else if (a === 'refaire') foLancer(FORMATION.reprendre(FO.quiz, ZAKAT, Math.random), FO.niv, true);
    else if (a === 'suite') { FO.i++; FO.choix = null; FO.saisie = ''; FO.err = false; if (FO.i < FO.quiz.length) foRendre(true); else foTerminer(); }
    else if (a === 'effacer') { if (!FO.sur) FO.sur = true; else { FO.sur = false; FO.prog = FORMATION.lireProgres(''); FO.quiz = null; foGarder(); } foRendre(); const x = $('formation').querySelector('[data-fo=effacer]'); if (x) x.focus(); }
  }
  function bindFormation() {
    const h = $('formation');
    h.addEventListener('click', e => { const b = e.target.closest('[data-fo]'); if (b) foAction(b); });
    h.addEventListener('change', e => { if (e.target.name === 'fo-r') { FO.choix = +e.target.value; } });
    h.addEventListener('input', e => { if (e.target.id === 'fo-n') FO.saisie = e.target.value; });
    h.addEventListener('submit', e => {
      e.preventDefault(); const q = FO.quiz && FO.quiz[FO.i]; if (!q || q.juste != null) return;
      const rep = q.type === 'qcm' ? FO.choix : FORMATION.nombre(FO.saisie);
      if (rep == null) { FO.err = true; foRendre(); const x = h.querySelector(q.type === 'qcm' ? '[name=fo-r]' : '#fo-n'); if (x) x.focus(); return; }
      FO.err = false; FORMATION.corriger(q, rep); foRendre(); const s = h.querySelector('[data-fo=suite]'); if (s) s.focus({ preventScroll: true }); $('fo-live').scrollIntoView({ block: 'nearest' });
    });
  }
