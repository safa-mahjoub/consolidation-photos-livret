  /* ===================== Période de calcul =====================
     S.per = { m, du } : m = 'ex' (exercice comptable, par défaut), 'lun' (douze mois lunaires) ou 'perso' (deux dates choisies). La fin de la période est
     S.cutoff, la date où la fortune est comptée ; le début ne sert qu'au taux et au suivi du seuil, il ne change pas les montants retenus. */
  const PER_M = ['ex', 'lun', 'perso'];
  const litPer = (p, st) => p && PER_M.includes(p.m) ? { m: p.m, du: /^\d{8}$/.test(String(p.du)) ? +p.du : 0 } : { m: S.kind === 'journal' && st.cutoff !== st.cloture ? 'perso' : 'ex', du: 0 };
  /* premier jour de l'exercice, d'après Pennylane, le premier jour des écritures, ou douze mois avant la date de la balance */
  function exDebut() {
    const f = S.ds, an = d => PENNYLANE.jour(d - 10000, 1);
    if (S.pl && S.pl.exo) return S.pl.exo;
    if (S.kind !== 'journal' || !f || !f.dmin) return S.cutoff ? an(S.cutoff) : 0;
    const d0 = f.joint || f.dmin, c = S.cloture ? an(S.cloture) : 0;
    return c && c % 100 === 1 && c < d0 && CALENDRIER.jours(c, d0) <= 31 && (f.hasAN || f.joint) ? c : d0;      /* premières écritures passées après le 1er du mois */
  }
  const perDu = () => S.per.m === 'ex' ? exDebut() : S.per.du || exDebut();
  const perSuiviDu = () => { const d = perDu(), f = S.ds; return S.kind === 'journal' && f && f.dmin > d ? f.dmin : d; };
  const perJours = () => CALENDRIER.jours(perDu(), S.cutoff);
  const perNature = () => S.per.m === 'ex' ? 'ex' : S.per.m === 'lun' ? 'lun' : CALENDRIER.nature(perJours());
  const perTxt = () => t('sc.per.v', { du: fmtDate(perDu()), au: fmtDate(S.cutoff) }) + ' — ' + t('per.n.' + S.per.m) + ', ' + t('sc.per.j', { n: numf(perJours()) });
  const perHij = () => { const a = hijri(perDu()), b = hijri(S.cutoff); return a && b ? t('sc.per.v', { du: a, au: b }) : ''; };
  const perManque = () => S.kind === 'journal' && !S.empty && S.ds.dmin > perDu() && S.per.m !== 'ex';
  /* la date du calcul a bougé avec le fichier : une année lunaire garde sa durée */
  const perSuit = () => { if (S.per.m === 'lun') S.per.du = CALENDRIER.debutAnnee(S.cutoff); else if (S.per.m === 'perso' && S.per.du >= S.cutoff) S.per = { m: 'ex', du: 0 }; };
  const tauxDePer = () => { const n = perNature(); return n === 'ex' || n === 'sol' ? SOL : LUN; };
  const prorataJ = () => Math.round(LUN * perJours() / RULES.TAUX.jLunaire * 1e8) / 1e8;
  function finProrata() { if (S.arb.perlib === 'prorata') { S.tauxPerso = false; S.tauxJust = ''; S.tauxAuto = true; } delete S.arb.perlib; }
  /* années lunaires complètes proposées : celle qui finit avec l'exercice, celles de l'hégire, et de ramadan à ramadan */
  function perAnnees() {
    if (S.kind !== 'journal' || !S.ds.dmin || !CALENDRIER.hegire(S.cloture)) return [];
    const max = dateMax(), L = [{ du: CALENDRIER.debutAnnee(S.cloture), au: S.cloture, l: t('per.l.clo') }], y0 = CALENDRIER.hegire(S.ds.dmin).a - 1, y1 = CALENDRIER.hegire(max).a;
    for (let a = y0; a <= y1; a++) for (const m of [1, 9]) { const du = CALENDRIER.civil(a, m, 1), au = du && CALENDRIER.finAnnee(du); if (au && au >= S.ds.dmin && au <= max) L.push({ du, au, l: t(m === 1 ? 'per.l.heg' : 'per.l.ram', { a, b: a + 1 }) }); }
    return L;
  }
  function renderPer() {
    const j = S.kind === 'journal', m = S.per.m, foc = document.activeElement, L = m === 'lun' ? perAnnees() : [];
    $('p-per').innerHTML = PER_M.map(k => `<option value="${k}">${esc(t('per.m.' + k))}</option>`).join(''); $('p-per').value = m;
    $('f-p-lun').hidden = !L.length;
    if (L.length) { $('p-lun').innerHTML = L.map((x, i) => `<option value="${i}">${esc(x.l + ' · ' + fmtDate(x.du) + ' – ' + fmtDate(x.au))}</option>`).join('') + `<option value="">${esc(t('per.l.autre'))}</option>`;
      const i = L.findIndex(x => x.du === S.per.du && x.au === S.cutoff); $('p-lun').value = i < 0 ? '' : String(i); }
    const d = $('p-date'), u = $('p-du'); if (foc !== d) d.value = S.cutoff ? iso(S.cutoff) : ''; d.min = j && S.ds.dmin ? iso(S.ds.dmin) : ''; d.max = j && S.ds.dmin ? iso(dateMax()) : '';
    if (foc !== u) u.value = perDu() ? iso(perDu()) : ''; u.max = S.cutoff ? iso(S.cutoff) : '';
    $('l-date').textContent = t(j ? 'per.au' : 'p.date.balance');
    if (S.empty || !S.cutoff) { $('p-hijri').textContent = ''; $('per-note').hidden = $('per-inter').hidden = true; return; }
    $('p-hijri').textContent = t('sc.per.j', { n: numf(perJours()) }) + (perHij() ? ' · ' + perHij() : '');
    const n = []; if (perManque()) n.push(t('per.manque', { date: fmtDate(S.ds.dmin) })); if (m === 'lun') n.push(t('per.lune')); if (!j) n.push(t('per.bal'));
    $('per-inter').hidden = !(j && S.cutoff < S.ds.dmax); $('per-inter').textContent = t('per.inter', { date: fmtDate(S.ds.dmax) });
    $('per-note').hidden = !n.length; $('per-note').textContent = n.join(' ');
  }
  const perErr = k => { $('per-err').hidden = !k; $('per-err').textContent = k ? t(k, { date: fmtDate(dateMax() || S.cutoff), min: fmtDate(S.ds.dmin) }) : ''; };
  /* applique une période ; rend faux, avec la raison à l'écran, si elle n'est pas possible */
  function poserPer(m, du, au) {
    const j = S.kind === 'journal';
    if (!au || (j && au > dateMax())) { perErr('per.e.max'); renderPerVal(); return false; }
    if (j && au < S.ds.dmin) { perErr('per.e.min'); renderPerVal(); return false; }
    if (m !== 'ex' && !(du && du < au)) { perErr('per.e.ordre'); renderPerVal(); return false; }
    perErr('');
    const de = perTxt(), bouge = au !== S.cutoff, suit = bouge && compSuit();
    finProrata(); S.cutoff = au; if (!j || au >= S.ds.dmax) S.cloture = au;
    S.per = { m, du: m === 'ex' ? 0 : du };
    if (!S.tauxPerso) { S.tauxAuto = true; delete S.arb.rate; S.p.taux = tauxDePer(); }
    if (bouge) S.pxRefOk = false;
    setInputs(); refresh(j && bouge); if (suit) { compReestime(); refresh(); } if (bouge) loadPx();
    const a = perTxt(); if (a !== de) { log('correction', ['per.t'], de, a); saveState(); renderHist(); }
    return true;
  }
  const renderPerVal = () => { $('p-date').value = iso(S.cutoff); $('p-du').value = iso(perDu()); renderPer(); };
  function bindPer() {
    $('p-per').addEventListener('change', e => { const m = e.target.value; poserPer(m, m === 'lun' ? CALENDRIER.debutAnnee(S.cutoff) : perDu(), m === 'ex' ? S.cloture : S.cutoff); });
    $('p-lun').addEventListener('change', e => { const x = e.target.value === '' ? null : perAnnees()[+e.target.value]; if (x) poserPer('lun', x.du, x.au); else $('p-du').focus(); });
    $('p-date').addEventListener('change', e => {
      const d = FEC.date(e.target.value), j = S.kind === 'journal'; if (!d) { renderPerVal(); return; }
      const du = perDu(), m = S.per.m === 'lun' ? 'lun' : !j ? S.per.m : d >= S.ds.dmax && du === exDebut() ? 'ex' : 'perso';
      poserPer(m, m === 'lun' ? CALENDRIER.debutAnnee(d) : du, d);
    });
    $('p-du').addEventListener('change', e => {
      const d = FEC.date(e.target.value); if (!d) { renderPerVal(); return; }
      if (S.per.m === 'lun') poserPer('lun', d, S.kind === 'journal' ? CALENDRIER.finAnnee(d) : S.cutoff); else poserPer('perso', d, S.cutoff);
    });
  }
