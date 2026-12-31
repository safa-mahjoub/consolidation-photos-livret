  /* ===================== Dossiers : connexion à Pennylane et vue d'ensemble =====================
     La page lit Pennylane avec les droits de la personne qui l'utilise, et seulement après un clic. Elle ne fait que lire : dossiers, exercices, écritures,
     balance, libellés de comptes, associés. Les données vont directement de Pennylane au navigateur ; rien n'est conservé ailleurs.
     Un projet n'est créé que pour les dossiers cochés, quand on lance la récupération. */
  const PN_SRV = 'PENNYLANE', PN_ASSOC = 'getCompanyShareholdersDirectoryShareCapitals', PN_PAR = 4, PN_MAXP = 3000;
  const PN = { st: 'init', mcp: null, list: [], q: '', sel: new Set(), mode: 'annee', annee: Math.floor(today() / 1e4) - 1, date: (Math.floor(today() / 1e4) - 1) * 1e4 + 1231, run: null, rows: new Map(), msg: '' };
  /* erreurs qui concernent la connexion elle-même : inutile de continuer avec les dossiers suivants */
  const PN_STOP = { needs_reauth: 'reauth', server_not_connected: 'absent', server_not_found: 'absent', selection_required: 'choix', not_in_manifest: 'refus', consent_required: 'refus', approval_required: 'refus', blocked_by_policy: 'bloque', held_export: 'indispo', not_granted: 'indispo', capability_disabled: 'indispo', capability_removed: 'indispo', user_changed: 'indispo', cancelled: 'arret' };
  const pnErr = c => Object.assign(new Error(c), { pn: c });
  const attendre = ms => new Promise(ok => setTimeout(ok, ms));
  async function pnCall(tool, input) {
    for (let essai = 0; ; essai++) {
      if (PN.run && PN.run.stop) throw pnErr('arret');
      try {
        const r = await PN.mcp.callTool(PN_SRV, tool, input, Object.assign({ cache: false }, PN.run ? { signal: PN.run.ctl.signal } : {}));
        let v = r && r.payload; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) {} }
        if (!v || typeof v !== 'object') throw pnErr('forme');
        return v;
      } catch (e) {
        if (e && e.pn) throw e;
        if (e && e.retryable && essai === 0) { await attendre(Math.min(60000, e.retryAfterMs || 700 + Math.random() * 1500)); continue; }
        throw pnErr((e && PN_STOP[e.code]) || (e && e.code === 'rate_limited' ? 'rythme' : e && e.code === 'server_unavailable' ? 'panne' : 'appel'));
      }
    }
  }
  /* toutes les pages d'une liste, quatre par quatre, jusqu'à la dernière (le total annoncé par Pennylane n'est qu'une estimation) */
  async function pnPages(tool, input, champ, suivi) {
    const R = await PENNYLANE.toutesPages(async page => {
      const r = await pnCall(tool, Object.assign({}, input, { page })), g = r.pagination || {}; if (!Array.isArray(r[champ])) throw pnErr('forme');
      return { items: r[champ], total: Number(g.total) || 0, per: Number(g.per_page) || 100 };
    }, PN_PAR, PN_MAXP, suivi);
    if (R.err) throw pnErr(R.err);
    return R;
  }

  /* ----- Liste des dossiers ----- */
  async function pnConnect() {
    if (PN.st === 'charge' || occupe()) return;
    PN.st = 'charge'; PN.msg = ''; renderDos();
    try {
      const m = new Map(), add = c => { if (c && Number.isInteger(c.id)) m.set(c.id, Object.assign({}, m.get(c.id), { id: c.id, nom: String(c.name || c.id), siren: String(c.reg_no || (m.get(c.id) || {}).siren || ''), forme: String(c.legal_form || (m.get(c.id) || {}).forme || '') })); };
      const ctx = await pnCall('get_context', {}); (ctx.companies || []).forEach(add);
      for (const f of ctx.firms || []) for (let p = 1; p <= 100; p++) {
        const r = await pnCall('list_companies', { firm_id: f.id, page: p }), L = r.companies || []; L.forEach(add); if (L.length < 100) break;
      }
      PN.list = [...m.values()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base', numeric: true })); PN.st = 'ok';
    } catch (e) { PN.st = 'ko'; PN.msg = e.pn || 'appel'; }
    renderDos();
  }

  /* ----- Un dossier : tout lire, contrôler, puis seulement créer ou mettre à jour le projet ----- */
  async function pnLire(c, choix, etape) {
    etape('exercices');
    const ctx = await pnCall('get_context', { company_id: c.id }), fys = PENNYLANE.exercices(ctx), co = ctx.company || {};
    const ch = PENNYLANE.choix(fys, choix.mode, choix.date, today()); if (ch.err) throw pnErr(ch.err);
    /* point de départ : le premier exercice qui a des soldes d'ouverture ; à défaut on remonte aux exercices non clôturés qui précèdent */
    let deb = ch.fy, an = false;
    for (;;) {
      const j = PENNYLANE.isod(deb.start), r = await pnPages('list_ledger_entry_lines', { company_id: c.id, period_start: j, period_end: j, sort_by: 'date', sort_direction: 'asc' }, 'ledger_entry_lines');
      an = PENNYLANE.ouverture(r.items); if (an) break;
      const av = PENNYLANE.precedent(fys, deb); if (!av) break; deb = av;
    }
    const per = { company_id: c.id, period_start: PENNYLANE.isod(deb.start), period_end: PENNYLANE.isod(ch.cutoff) };
    const lireTout = () => pnPages('list_ledger_entry_lines', Object.assign({ sort_by: 'date', sort_direction: 'asc' }, per), 'ledger_entry_lines', (n, T) => etape('ecritures', { n: numf(n), total: numf(T) }));
    let L = await lireTout(); if (!L.items.length) throw pnErr('vide');
    /* tout est-il là ? pages pleines, aucune ligne en double, chaque écriture équilibrée ; au moindre doute, on relit une fois */
    const bon = () => L.entier && PENNYLANE.complet(L.items, L.items.length).ok;
    let des = PENNYLANE.desequilibres(L.items);
    if (!bon() || des.length) { L = await lireTout(); if (!bon()) throw pnErr('incomplet'); des = PENNYLANE.desequilibres(L.items); }
    etape('controle');
    const utiles = new Set(L.items.map(l => String(l.account_number)));
    const lib = PENNYLANE.libelles((await pnPages('list_accounts', { company_id: c.id }, 'accounts')).items.filter(a => utiles.has(String(a.number))));
    /* balance et associés : leur absence n'empêche pas le calcul, mais elle est toujours signalée */
    let bal = null; try { bal = PENNYLANE.balance((await pnPages('query_trial_balance', Object.assign({ grouping: 'quarterly' }, per), 'rows')).items); } catch (e) { if (e.pn === 'arret') throw e; }
    let as = { st: 'indispo', list: [] };
    if (!PN.run.sansAssoc) try { const r = await pnCall('run_operations', { operation_id: PN_ASSOC, path_params: { company_id: c.id } }); as = PENNYLANE.associes(Array.isArray(r) ? r : r.result, ch.fy, fys); } catch (e) { if (e.pn === 'arret') throw e; if (e.pn === 'refus' || e.pn === 'bloque') PN.run.sansAssoc = true; }
    const ds = Object.assign(FEC.build(PENNYLANE.tableau(L.items, lib), PENNYLANE.COLS, 'journal'), { fec: true });
    if (ds.bad) throw pnErr('incomplet');
    ds.dmax = ch.cutoff;                                    /* la période lue va jusqu'à la date demandée, même sans écriture ce jour-là */
    const ctl = PENNYLANE.rapprocher(L.items, bal, ch.fy.start, !!PENNYLANE.precedent(fys, deb)), nom = String(co.name || c.nom), cree = PENNYLANE.d8(co.creation_date);
    return { ds, as, nom, siren: String(co.siret || c.siren || '').replace(/\s/g, ''), forme: String(co.legal_form || c.forme || ''), activite: String(co.activity || '').trim().slice(0, 160), cutoff: ch.cutoff,
      premier: !an && !!cree && cree >= PENNYLANE.jour(deb.start, -31), pays: String(co.country || 'FR'),
      pl: { v: 1, lu: 2, nDes: des.length, des: des.slice(0, 20), exo: ch.fy.start, id: c.id, at: nowIso(), du: deb.start, au: ch.cutoff, fin: ch.fy.finish, clos: ch.fy.closed, enc: choix.mode === 'encours', chaine: deb !== ch.fy, an, n: ds.lines, ctl: ctl.st, nDiff: ctl.n || 0, diffs: ctl.diffs, cash: !!co.accounting_method && co.accounting_method !== 'accrual',
        as: { st: as.st, n: as.list.length, pm: as.pm || 0, somme: as.somme || 0, autre: as.autre || 0, change: !!as.change, demembre: !!as.demembre, garde: false }, sig: '' } };
  }
  async function pnProjet(c, D) {
    const ex = PJ.list.find(m => m.state && m.state.pl && m.state.pl.id === c.id && m.cutoff === D.cutoff) || (D.pl.enc ? PJ.list.find(m => m.state && m.state.pl && m.state.pl.id === c.id && m.state.pl.enc && m.state.pl.fin === D.pl.fin) : null);
    if (ex) { if (!(await openProject(ex.id))) throw pnErr('stock'); }
    else { flushNow(); PJ.id = newId(); S.sample = false; S.empty = true; }
    const nomF = ex ? S.name : PENNYLANE.nomFichier(c.id, D.nom, D.cutoff), sigAvant = (S.pl && S.pl.sig) || '';
    if (S.cur !== 'EUR' && D.pays === 'FR') { S.cur = 'EUR'; store.set('cur', 'EUR'); setLocale(); }
    const f = PENNYLANE.fusionner(ex ? S.associes : [{ nom: '', pct: 100, fpz: 0 }], sigAvant, D.as.list);
    PN.muet = true; let p; try { load(D.ds, nomF, false); } finally { PN.muet = false; }
    S.madeNew = false; S.name = PENNYLANE.nomFichier(c.id, D.nom, D.cutoff); { const av = S.cutoff; S.cutoff = S.cloture = D.cutoff; if (av !== S.cutoff) perSuit(); }
    if (!ex) { setCompany(D.nom); S.id = D.siren.slice(0, 14); if (/individuel/i.test(D.forme)) S.forme = 'ind'; }
    S.associes = f.list; S.pl = D.pl; S.pl.as.garde = f.garde; S.pl.sig = PENNYLANE.signature(f.garde ? D.as.list : S.associes);
    if (D.premier && !S.firstYear) { S.firstYear = true; }
    /* activité lue dans Pennylane ; celle que l'utilisateur a saisie ou choisie est gardée */
    if (D.activite && S.metier.src !== 'user') setMetier({ lib: D.activite, type: ZAKAT.typeActivite(D.activite), src: 'pennylane' });
    S.pl.act = D.activite;
    S.rapproche = D.pl.ctl === 'ok';
    log('import', [ex ? 'pn.log.maj' : 'pn.log'], '', numf(D.pl.n), { just: t('pn.ctl.' + D.pl.ctl, { n: D.pl.nDiff }) });
    refresh(true); setInputs(); renderAssoc();
    await loadPx(true);                                     /* le seuil a besoin du cours à cette date */
    refresh(false);
    clearTimeout(PJ.timer); PJ.timer = null;
    const meta = metaObj();
    const pose = await poser(meta, S.packed, S.ds); if (pose.ok) S.packed = pose.data;
    S.kept = pose.ok; upsert(meta); store.set('active', PJ.id); renderInfo();
    return { pj: PJ.id, maj: !!ex, mem: !pose.ok };
  }
  async function pnRun(ids) {
    if (occupe() || !ids.length) return;
    const avant = isSaved(PJ.id) && !S.sample ? PJ.id : null, choix = { mode: PN.mode, date: PN.mode === 'annee' ? PN.annee : PN.date };
    PN.run = { ctl: new AbortController(), stop: false, i: 0, n: ids.length }; PN.msg = ''; PN.rows = new Map(ids.map(id => [id, { st: 'attente' }])); figer(true); renderDos();
    let fatal = null;
    for (const id of ids) {
      if (PN.run.stop) break;
      const c = PN.list.find(x => x.id === id), row = { st: 'cours', e: 'exercices' }; PN.rows.set(id, row); PN.run.i++; renderRun();
      try {
        const D = await pnLire(c, choix, (e, v) => { row.e = e; row.v = v; renderRun(); });
        if (PN.run.stop) throw pnErr('arret');
        row.e = 'calcul'; renderRun();
        Object.assign(row, { st: 'fait' }, await pnProjet(c, D)); PN.sel.delete(id);
      } catch (e) {
        row.st = 'erreur'; row.err = e.pn || 'interne';
        if (['reauth', 'absent', 'choix', 'refus', 'bloque', 'indispo'].includes(row.err)) { fatal = row.err; break; }
      }
      renderRun();
    }
    for (const [, r] of PN.rows) if (r.st === 'attente') { r.st = 'erreur'; r.err = fatal ? 'suite' : 'arret'; }
    PN.run = null; PN.msg = fatal || ''; figer(false);
    if (avant && PJ.id !== avant) await openProject(avant); else renderProjects();
    renderDos();
  }
  /* pendant une récupération, les projets sont ouverts et enregistrés un par un : la simulation et le rapport sont figés pour ne rien mélanger */
  function figer(on) { for (const id of ['pjbar', 'tab-simulation', 'tab-rapport']) $(id).inert = on; document.body.classList.toggle('pn-run', on); const f = $('pn-fige'); f.hidden = !on; f.dataset.i18n = LOT.run ? 'lot.fige' : 'pn.fige'; f.textContent = t(f.dataset.i18n); }

  /* ----- Ce qu'il faut savoir d'un projet venu de Pennylane ----- */
  function plNotes() {
    const p = S.pl; if (!p) return [];
    const a = p.as || {}, N = [[p.ctl === 'ok' ? 'ok' : p.ctl === 'mouv' ? 'info' : 'warn', t('pn.ctl.' + (['ok', 'mouv', 'ecart'].includes(p.ctl) ? p.ctl : 'indispo'), { n: numf(p.nDiff || 0) })]];
    for (const d of (p.ctl === 'ecart' && Array.isArray(p.diffs) ? p.diffs : []).slice(0, 5)) N.push(['warn', t('pn.diff', { acc: String(d[0]), a: money(+d[1] || 0), b: money(+d[2] || 0) })]);
    if (PENNYLANE.tronque(p, S.ds && S.ds.ecart)) N.unshift(['warn', t('pn.tronque')]);
    for (const d of (Array.isArray(p.des) ? p.des : []).slice(0, 5)) N.push(['warn', t('pn.des', { n: String(d[0]), date: fmtDate(+d[1] || 0), j: String(d[2]), amount: money(+d[3] || 0), lib: String(d[4] || '') })]);
    if ('act' in p) N.push(p.act ? ['ok', t('pn.act', { x: p.act })] : ['warn', t('pn.act.vide')]);
    if (p.chaine) N.push(['info', t('pn.chaine', { date: fmtDate(p.du) })]);
    if (!p.an) N.push([S.firstYear ? 'info' : 'warn', t(S.firstYear ? 'pn.premier' : 'pn.noan')]);
    if (!p.clos) N.push(['warn', t('pn.ouvert')]);
    if (p.cash) N.push(['warn', t('pn.cash')]);
    if (a.st === 'vide' || a.st === 'indispo') N.push(['warn', t('pn.as.' + a.st)]);
    else {
      N.push(['ok', t('pn.as.ok', { n: numf(a.n || 0) })]);
      if (a.st === 'partiel') N.push(['warn', t('pn.as.partiel', { pct: numf(a.somme || 0) })]);
      if (a.autre) N.push(['warn', t('pn.as.autre', { date: fmtDate(a.autre) })]);
      if (a.change) N.push(['warn', t('pn.as.change')]);
      if (a.demembre) N.push(['warn', t('pn.as.demembre')]);
      if (a.pm) N.push(['info', t('pn.as.pm', { n: numf(a.pm) })]);
      if (a.garde) N.push(['warn', t('pn.as.garde')]);
    }
    return N;
  }
  const plSource = () => S.pl ? t('pn.source', { date: fmtDT(S.pl.at), du: fmtDate(S.pl.du), au: fmtDate(S.pl.au) }) : '';
  const plInfo = () => S.pl ? `<div class="pn-src"><p class="small"><b>${esc(plSource())}</b></p><ul class="small">${plNotes().map(([k, x]) => `<li class="${k}">${esc(x)}</li>`).join('')}</ul></div>` : '';
  /* résumé gardé avec le projet, pour la vue d'ensemble */
  const resume = () => S.empty || !S.res ? null : { fz: S.res.fczCorrigee, nis: noPrice() ? null : S.res.nisab, z: noPrice() ? null : S.res.zakatDue, cur: S.cur, st: S.fia ? S.fia.statut : '', n: S.ap ? [...S.ap.etats.values()].filter(e => e.st === 'todo' || e.st === 'reco').length : 0,
    as: Math.abs(S.associes.reduce((s, a) => s + (+a.pct || 0), 0) - 100) < 0.005 && !(S.associes.length === 1 && !S.associes[0].nom) };

  /* ----- Affichage ----- */
  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const pnVus = () => { const q = norm(PN.q).trim(); return PN.list.filter(c => !q || norm(c.nom).includes(q) || c.siren.startsWith(q.replace(/\s/g, ''))); };
  const pnEtat = r => !r ? '' : r.st === 'attente' ? `<span class="muted">${esc(t('pn.r.attente'))}</span>` : r.st === 'cours' ? esc(t('pn.r.' + r.e, r.v)) :
    r.st === 'fait' ? (r.mem ? `<span class="tag">${esc(t('pn.r.mem'))}</span>` : `<span class="tag ok">${esc(t(r.maj ? 'pn.r.maj' : 'pn.r.fait'))}</span>`) + (PN.run || !isSaved(r.pj) ? '' : ` <button type="button" class="link" data-pj="${esc(r.pj)}">${esc(t('pn.v.ouvrir1'))}</button>`) + (r.mem ? `<br><span class="small">${esc(t('f.notkept'))} ${esc(causeStock())}</span>` : '') : `<span class="err">${esc(t('pn.e.' + r.err))}</span>`;
  function renderRun() {
    const el = $('pn-prog'); if (!el) return;
    const r = PN.run; el.hidden = !r && !PN.rows.size;
    const ko = [...PN.rows.values()].filter(x => x.st === 'erreur').length, ok = [...PN.rows.values()].filter(x => x.st === 'fait').length;
    el.innerHTML = (r ? `<p><b>${esc(t('pn.run', { i: r.i, n: r.n }))}</b> <span class="small muted">${esc(t('pn.garder'))}</span></p><progress max="${r.n}" value="${ok + ko}"></progress>` : PN.rows.size ? `<p><b>${esc(t('pn.bilan', { ok, ko }))}</b></p>` : '') +
      `<ul class="pn-list">${[...PN.rows].map(([id, x]) => `<li><span><bdi>${esc((PN.list.find(c => c.id === id) || {}).nom || id)}</bdi></span><span>${pnEtat(x)}</span></li>`).join('')}</ul>` +
      (!r && ok && !LOT.run ? `<div class="row"><button type="button" class="primary" data-lot="choisir">${esc(t('lot.choisir', { n: ok }))}</button></div>` : '') +
      (r ? `<div class="row"><button type="button" data-pn="stop"${r.stop ? ' disabled' : ''}>${esc(t('pn.stop'))}</button></div>` : ko ? `<div class="row"><button type="button" data-pn="reprise">${esc(t('pn.reprise', { n: ko }))}</button></div>` : '');
  }
  function renderListe() {
    const el = $('pn-table'); if (!el) return;
    const V = pnVus(), faits = new Map(); for (const m of PJ.list) { const p = m.state && m.state.pl; if (p) faits.set(p.id, (faits.get(p.id) || []).concat(m.cutoff)); }
    el.innerHTML = V.length ? V.map(c => `<label class="pn-c"><input type="checkbox" data-co="${c.id}"${PN.sel.has(c.id) ? ' checked' : ''}${PN.run ? ' disabled' : ''}><span><bdi>${esc(c.nom)}</bdi><span class="small muted">${esc([c.siren, c.forme].filter(Boolean).join(' · '))}</span></span>` +
      `${faits.has(c.id) ? `<span class="tag info">${esc(t('pn.deja', { dates: faits.get(c.id).sort().map(fmtDate).join(', ') }))}</span>` : ''}</label>`).join('') : `<p class="small muted">${esc(t('pn.aucun'))}</p>`;
    majSel();
  }
  function majSel() {
    const n = PN.sel.size, b = $('pn-go'); if (!b) return;
    b.disabled = !n || occupe() || (PN.mode === 'date' && !PN.date); b.textContent = t('pn.go', { n: numf(n) });
    $('pn-long').hidden = n <= 10; $('pn-nb').textContent = t('pn.nb', { n: numf(n), total: numf(PN.list.length) });
  }
  function renderDos() {
    const el = $('dos-pn'); if (!el) return;
    const off = PN.st === 'off', msg = PN.msg ? `<p class="error small" role="alert">${esc(t('pn.e.' + PN.msg))}</p>` : '';
    const debut = PN.st !== 'ok';
    el.innerHTML = `<h2>${esc(t('pn.h'))}</h2><p>${esc(t('pn.p'))}</p><ul class="small pn-lit"><li>${esc(t('pn.p1'))}</li><li>${esc(t('pn.p2'))}</li><li>${esc(t('pn.p3'))}</li></ul>` + msg +
      (off ? `<p class="note-box small">${esc(t('pn.off'))}</p>` : debut ? `<div class="row"><button type="button" class="primary" data-pn="connect"${PN.st === 'charge' || PN.st === 'init' ? ' disabled' : ''}>${esc(t(PN.st === 'charge' ? 'pn.charge' : 'pn.connect'))}</button></div>` :
        `<fieldset class="pn-date"${PN.run ? ' disabled' : ''}><legend>${esc(t('pn.d.h'))}</legend><label><input type="radio" name="pn-mode" value="annee"${PN.mode === 'annee' ? ' checked' : ''}> ${esc(t('pn.d.annee'))}</label><select id="pn-annee" aria-label="${esc(t('pn.d.annee'))}"${PN.mode === 'annee' ? '' : ' hidden'}>${[0, 1, 2, 3, 4].map(k => Math.floor(today() / 1e4) - k).map(y => `<option${y === PN.annee ? ' selected' : ''}>${y}</option>`).join('')}</select><span class="small muted" id="pn-annee-p"${PN.mode === 'annee' ? '' : ' hidden'}>${esc(t('pn.d.annee.p'))}</span>` +
        `<label><input type="radio" name="pn-mode" value="dernier"${PN.mode === 'dernier' ? ' checked' : ''}> ${esc(t('pn.d.dernier'))}</label>` +
        `<label><input type="radio" name="pn-mode" value="encours"${PN.mode === 'encours' ? ' checked' : ''}> ${esc(t('pn.d.encours'))}</label><label><input type="radio" name="pn-mode" value="date"${PN.mode === 'date' ? ' checked' : ''}> ${esc(t('pn.d.date'))}</label><input type="date" id="pn-date" max="${iso(today())}" value="${PN.date ? iso(PN.date) : ''}" aria-label="${esc(t('pn.d.date'))}"${PN.mode === 'date' ? '' : ' hidden'}></fieldset>` +
        `<div class="row pn-outils"><input type="search" id="pn-q" value="${esc(PN.q)}" placeholder="${esc(t('pn.q'))}" aria-label="${esc(t('pn.q'))}"><button type="button" data-pn="tous">${esc(t('pn.tous'))}</button><button type="button" data-pn="aucun">${esc(t('pn.rien'))}</button><button type="button" data-pn="connect"${PN.run ? ' disabled' : ''}>${esc(t('pn.actu'))}</button></div>` +
        `<p class="small muted" id="pn-nb"></p><div id="pn-table"></div><p class="small" id="pn-long" hidden>${esc(t('pn.long'))}</p><div class="row"><button type="button" class="primary" id="pn-go" data-pn="go"></button></div>`) +
      '<div id="pn-prog" role="status" hidden></div>';
    if (!debut) renderListe();
    renderRun(); renderVue();
  }
  function bindDossiers() {
    const el = $('tab-dossiers');
    el.addEventListener('click', async e => {
      const p = e.target.closest('[data-pj]'); if (p) { if (await openProject(p.dataset.pj)) goTab('simulation'); return; }
      const b = e.target.closest('[data-pn]'); if (!b || b.disabled) return;
      const a = b.dataset.pn;
      if (a === 'connect') pnConnect();
      else if (a === 'tous') { pnVus().forEach(c => PN.sel.add(c.id)); renderListe(); }
      else if (a === 'aucun') { PN.sel.clear(); renderListe(); }
      else if (a === 'go') pnRun(PN.list.filter(c => PN.sel.has(c.id)).map(c => c.id));
      else if (a === 'reprise') pnRun([...PN.rows].filter(([, r]) => r.st === 'erreur').map(([id]) => id));
      else if (a === 'stop' && PN.run) { PN.run.stop = true; PN.run.ctl.abort(); renderRun(); }
    });
    el.addEventListener('input', e => { if (e.target.id === 'pn-q') { PN.q = e.target.value; renderListe(); } });
    el.addEventListener('change', e => {
      const c = e.target;
      if (c.dataset.co) { c.checked ? PN.sel.add(+c.dataset.co) : PN.sel.delete(+c.dataset.co); majSel(); }
      else if (c.name === 'pn-mode') { PN.mode = c.value; $('pn-date').hidden = PN.mode !== 'date'; $('pn-annee').hidden = $('pn-annee-p').hidden = PN.mode !== 'annee'; majSel(); }
      else if (c.id === 'pn-annee') PN.annee = +c.value;
      else if (c.id === 'pn-date') { PN.date = PENNYLANE.d8(c.value); if (PN.date > today()) PN.date = 0; majSel(); }
    });
    window.addEventListener('beforeunload', e => { if (occupe()) e.preventDefault(); });
    /* la connexion n'est proposée que là où la page y a droit ; rien n'est demandé à Pennylane avant un clic */
    const pret = m => { PN.mcp = m || null; if (PN.st === 'init') { PN.st = m ? 'pret' : 'off'; renderDos(); } };
    try { if (window.claude && window.claude.use) window.claude.use('mcp').then(pret, () => pret(null)); else pret(null); } catch (e) { pret(null); }
    renderDos();
  }
