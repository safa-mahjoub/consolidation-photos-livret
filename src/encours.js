  /* ===================== Exercice en cours : calculer sur une situation, sans attendre la clôture =====================
     La fortune zakatable se lit sur ce que l'entreprise possède et doit à une date : la clôture n'est pas une condition du calcul. Une comptabilité non
     clôturée est en revanche souvent en retard : la page dit de quand datent les dernières écritures, laisse ajouter ce qui n'est pas encore comptabilisé,
     et garde au calcul son statut provisoire. Les écritures d'origine ne sont jamais modifiées.
     S.clos : '' (d'après le fichier), 'oui', 'non'. S.aj = { date : { liq, cre, det, just } } : montants saisis, valables pour cette date seulement. */
  function encAuto() {
    if (S.sample || S.empty || !S.ds) return false;
    if (S.pl) return !S.pl.clos;
    if (S.kind !== 'journal') return false;
    const fn = FEC.fromFilename(S.name);
    return !!(fn && fn.cloture > S.ds.dmax) || S.cutoff > S.ds.dmax || !!(S.pr && S.pr.detail && !S.pr.nClo && S.cutoff === S.ds.dmax);
  }
  const encours = () => !S.empty && !S.sample && (S.clos === 'non' || (S.clos !== 'oui' && encAuto()));
  /* dernier jour qu'on peut choisir : la fin de l'exercice, sans dépasser aujourd'hui ni être antérieur à la dernière écriture */
  function dateMax(ds) {
    ds = ds || S.ds; if (!ds.dmax) return 0;
    const fn = FEC.fromFilename(S.name), deb = ds.joint || ds.dmin, fin = S.pl && S.pl.fin ? S.pl.fin : fn && fn.cloture > ds.dmax ? fn.cloture : PENNYLANE.jour(deb + 10000, -1);
    return Math.max(ds.dmax, Math.min(today(), fin));
  }
  const ajCur = () => S.aj[S.cutoff] || null;
  const ajActif = () => { const a = ajCur(); return !S.empty && a && (a.liq || a.cre > 0 || a.det > 0) ? a : null; };
  const ajAutre = () => Object.keys(S.aj).filter(d => +d !== S.cutoff && (S.aj[d].liq || S.aj[d].cre || S.aj[d].det)).sort().pop();
  const ajSansJust = () => { const a = ajActif(); return !!a && !(a.just || '').trim(); };
  const litAj = o => { const out = {}, n = v => Number.isFinite(+v) ? +v : 0; if (o && typeof o === 'object') for (const d in o) if (/^20\d{6}$/.test(d) && o[d]) out[d] = { liq: n(o[d].liq), cre: Math.max(0, n(o[d].cre)), det: Math.max(0, n(o[d].det)), just: String(o[d].just || '').slice(0, 600) }; return out; };
  const stockFige = () => S.fr && S.fr.stock && S.fr.stock.fige && !stkActif();

  function renderEnc() {
    const box = $('enc-box'), on = encours() || !!ajActif(); box.hidden = !on;
    if (document.activeElement !== $('p-clos')) $('p-clos').innerHTML = `<option value="">${esc(t('enc.auto', { x: t(encAuto() ? 'enc.non' : 'enc.oui') }))}</option><option value="oui">${esc(t('enc.oui'))}</option><option value="non">${esc(t('enc.non'))}</option>`;
    $('p-clos').value = S.clos;
    $('f-p-clos').hidden = !!(S.empty || S.sample);
    S.fr = on && S.kind === 'journal' && !S.custom && (S.chart === 'pcg' || S.chart === 'dz') ? ANALYSE.fraicheur(S.ds, S.cutoff) : null;
    if (!on) return;
    $('enc-t').textContent = t(encours() ? 'enc.h' : 'enc.h2', { date: fmtDate(S.cutoff) });
    const L = S.fr ? S.fr.groupes : [];
    $('enc-frais').innerHTML = (L.length ? `<p class="lbl">${esc(t('enc.fr.h'))}</p><ul class="enc-l">${L.map(g => `<li><span>${esc(t('enc.g.' + g.id))}</span><span class="dt">${fmtDate(g.last)}</span><span>${g.jours > 45 ? `<span class="tag">${esc(t('enc.retard', { n: numf(g.jours) }))}</span>` : `<span class="tag ok">${esc(t('enc.ajour'))}</span>`}</span></li>`).join('')}</ul>` : '') +
      (stockFige() ? `<p class="note-box small">${esc(t('enc.stk', { amount: money(S.fr.stock.solde) }))} <button type="button" class="link" data-allera="stk">${esc(t('enc.stk.a'))}</button></p>` : '');
    const a = ajCur() || {}, set = (id, v) => { const e = $(id); if (document.activeElement !== e) e.value = v; };
    set('aj-liq', a.liq ? nfIn.format(a.liq) : ''); set('aj-cre', fmtIn(a.cre || 0)); set('aj-det', fmtIn(a.det || 0)); set('aj-just', a.just || '');
    const o = ajActif() ? null : ajAutre(); $('aj-note').hidden = !o;
    if (o) $('aj-note').innerHTML = `${esc(t('enc.autre', { date: fmtDate(+o) }))} <button type="button" class="link" id="aj-reprise" data-date="${o}">${esc(t('enc.reprise'))}</button>`;
  }
  function ajSaisie(k, v) {
    const c = S.aj[S.cutoff] = Object.assign({ liq: 0, cre: 0, det: 0, just: '' }, ajCur()); c[k] = v;
    if (!c.liq && !c.cre && !c.det && !c.just.trim()) delete S.aj[S.cutoff];
  }

  /* ----- Exercice précédent non clôturé : sans soldes d'ouverture, le bilan est incomplet. On lui ajoute les écritures de l'exercice d'avant. ----- */
  function precInfo() {
    if (S.sample || S.empty || S.kind !== 'journal') return '';
    if (S.ds.joint && !S.pl) return `<p class="small"><span class="tag ok">${esc(t('st.done'))}</span> ${esc(t('prec.fait', { date: fmtDate(S.ds.dmin) }))}</p>`;
    if (S.ds.hasAN || S.pl) return '';
    return `<div class="note-box small"><p>${esc(t(S.firstYear ? 'prec.p1' : 'prec.p'))}</p><label class="btn" for="prec-file">${esc(t('prec.btn'))}</label></div>`;
  }
  async function ajouterPrec(file) {
    showError('');
    try {
      const buf = await file.arrayBuffer(); let tbl;
      if (/\.(xlsx|xlsm|xls|ods)$/i.test(file.name)) { await ensureXLSX(); const wb = XLSX.read(buf, { type: 'array', cellDates: true }); tbl = FEC.fromRows(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' })); }
      else tbl = FEC.table(FEC.decode(buf));
      const g = FEC.guess(tbl); if (!g.ok) { showError('err.cols'); return; }
      const a = FEC.fromFilename(file.name), b = FEC.fromFilename(S.name); if (a && b && a.siren && b.siren && a.siren !== b.siren) { showError('err.join.siren'); return; }
      const ds = FEC.joindre(FEC.build(tbl, g.cols, g.kind), S.ds), pk = packData(ds);
      figerDonnees('fichier');
      S.ds = ds; S.packed = pk; S.kept = null; S.hw = null; S.firstYear = false; log('import', ['prec.log'], '', file.name);
      refresh(true); setInputs(); flashResult(); keepProject(); pjMsg('prec.ok');
    } catch (e) { showError(e && e.code ? e.code : 'err.read'); }
  }
  /* nouvelle version du même fichier : l'exercice précédent déjà ajouté est repris */
  function rejoindre(ds) {
    const v = S.ds; if (!v || !v.joint || ds.kind !== 'journal' || ds.hasAN || !(ds.dmin >= v.joint)) return ds;
    const E = v.entries.filter(e => e.d < v.joint); if (!E.length) return ds;
    const c = k => E.reduce((s, e) => s + Math.round(e[k] * 100), 0) / 100, D = c('db'), C = c('cr');
    try { return FEC.joindre({ entries: E, journals: v.journals, kind: 'journal', hasAN: v.hasAN, bad: 0, lines: E.length, totD: D, totC: C, dmin: v.dmin, dmax: E.reduce((m, e) => Math.max(m, e.d), 0) }, ds); } catch (e) { return ds; }
  }

  function bindEnc() {
    $('p-clos').addEventListener('change', e => { log('correction', ['p.clos'], S.clos ? ['enc.' + S.clos] : '—', e.target.value ? ['enc.' + e.target.value] : '—'); S.clos = e.target.value; refresh(); });
    for (const [id, k] of [['aj-liq', 'liq'], ['aj-cre', 'cre'], ['aj-det', 'det']]) {
      let avant = 0; $(id).addEventListener('focus', () => { avant = (ajCur() || {})[k] || 0; });
      $(id).addEventListener('input', e => { ajSaisie(k, k === 'liq' ? amt(e.target.value) : Math.max(0, amt(e.target.value))); refresh(); });
      $(id).addEventListener('change', () => { const v = (ajCur() || {})[k] || 0; if (v !== avant) log('correction', ['rc.aj' + k], money(avant), money(v), { just: (ajCur() || {}).just || '' }); avant = v; saveState(); });
    }
    $('aj-just').addEventListener('input', e => { ajSaisie('just', e.target.value); refresh(); });
    $('enc-box').addEventListener('click', e => {
      const b = e.target.closest('[data-allera]'); if (b) { allerA(b.dataset.allera); return; }
      const r = e.target.closest('#aj-reprise'); if (r) { S.aj[S.cutoff] = Object.assign({}, S.aj[r.dataset.date]); refresh(); }
    });
    $('prec-file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) ajouterPrec(f); });
  }
