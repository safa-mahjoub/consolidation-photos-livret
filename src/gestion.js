  /* ===================== Gestion des dossiers : créer, mettre à jour, renommer, exporter, supprimer, restaurer =====================
     Un dossier = une entreprise à une date de calcul : son fichier comptable et toutes les saisies. C'est le seul mot employé dans l'outil.
     Un dossier n'est jamais créé, remplacé ni supprimé sans que l'utilisateur l'ait demandé. Un dossier supprimé reste CORB_J jours dans
     les dossiers supprimés (champ del de sa fiche), sauf si l'effacement immédiat est choisi. Rien ne quitte le navigateur. */
  const CORB_J = 30, VUE = { q: '', sel: new Set() };
  const nomDos = m => m.company || m.file || t('pj.noname');
  const courant = () => !S.sample && !S.empty && isSaved(PJ.id);

  /* fiches lues au démarrage : dossiers en cours d'un côté, supprimés de l'autre ; les plus anciens supprimés sont effacés */
  function ranger(all) {
    PJ.list = []; PJ.trash = []; PJ.vers = new Map(all.filter(m => Array.isArray(m.vers) && m.vers.length).map(m => [m.id, m.vers])); const lim = Date.now() - CORB_J * 864e5;
    for (const m of all) if (!m.del) PJ.list.push(m); else if (m.del < lim) DB.del(m.id).catch(() => {}); else PJ.trash.push(m);
  }

  /* ----- Fenêtre commune : question, champ éventuel, réponses. Rend la réponse choisie, ou null si l'utilisateur renonce. ----- */
  function demander({ titre, html, choix, large }) {
    const d = $('gd-dlg'); if (d.open) d.close();
    $('gd-title').textContent = titre;
    $('gd-body').innerHTML = html + `<div class="${large ? 'gd-choix' : 'row gd-act'}">${choix.map(c => `<button type="button" data-rep="${esc(c.id)}"${c.cls ? ` class="${c.cls}"` : ''}>${large ? `<b>${esc(c.t)}</b><span class="small">${esc(c.d || '')}</span>` : esc(c.t)}</button>`).join('')}</div>`;
    return new Promise(ok => {
      let rep = null;
      const clic = e => { const b = e.target.closest('[data-rep]'); if (b) { rep = b.dataset.rep === 'non' ? null : b.dataset.rep; d.close(); } };
      const fin = () => { d.removeEventListener('click', clic); d.removeEventListener('close', fin); ok(rep); };
      d.addEventListener('click', clic); d.addEventListener('close', fin); d.showModal();
      const f = d.querySelector('#gd-body input[type=text]') || d.querySelector('[data-rep].primary') || d.querySelector('[data-rep="non"]'); if (f) { f.focus(); if (f.select) f.select(); }
    });
  }

  /* ----- Créer ----- */
  async function nouveauDossier() {
    if (occupe()) return;
    const pn = PN.st !== 'off', d = $('gd-dlg');
    const attente = demander({ titre: t('gd.new.t'), large: true, html: `<p>${esc(t('gd.new.p'))}</p><div class="field"><label for="gd-nom">${esc(t('gd.nom'))}</label><input type="text" id="gd-nom" maxlength="120" autocomplete="off"><span class="hint">${esc(t('gd.nom.h'))}</span></div><p class="lbl">${esc(t('gd.src'))}</p>`,
      choix: [{ id: 'fichier', t: t('gd.src.f'), d: t('gd.src.f.d'), cls: 'primary' }].concat(pn ? [{ id: 'pennylane', t: t('gd.src.p'), d: t('gd.src.p.d') }] : [], [{ id: 'export', t: t('gd.src.e'), d: t('gd.src.e.d') }]) });
    /* le choix du fichier s'ouvre dans le clic lui-même : le navigateur l'exige */
    const ouvre = e => { const b = e.target.closest('[data-rep]'); if (!b) return; PJ.nom = $('gd-nom').value.trim(); if (b.dataset.rep === 'fichier') $('gd-file').click(); else if (b.dataset.rep === 'export') $('pj-file').click(); };
    d.addEventListener('click', ouvre, true);
    const r = await attente; d.removeEventListener('click', ouvre, true);
    if (r === 'pennylane') versPennylane();
  }
  function versPennylane() { goTab('dossiers'); $('dos-pn').scrollIntoView({ block: 'start' }); }

  /* Fichier comptable choisi : met-il à jour un dossier existant, ou en ouvre-t-il un nouveau ? La question n'est posée que s'il y a un doute. */
  async function importer(file, neuf, nom) {
    S.remplace = null;
    if (/\.json$/i.test(file.name)) return openFile(file);
    const ouvert = courant(); if (!neuf && ouvert && S.name === file.name) return openFile(file);                    /* même fichier, version corrigée */
    const fn = FEC.fromFilename(file.name), choix = [], cur = !neuf && ouvert ? PJ.list.find(m => m.id === PJ.id) : null;
    const memes = PJ.list.filter(m => m.file === file.name && m !== cur);
    if (cur) choix.push({ id: 'maj:' + cur.id, t: t('gd.maj', { name: pjCourt(cur) }), d: t('gd.maj.d') });
    for (const m of memes) choix.push({ id: 'maj:' + m.id, t: t('gd.maj', { name: pjCourt(m) }), d: t('gd.maj.meme') });
    let r = 'neuf';
    if (choix.length) {
      const memeCli = cur && fn && fn.siren && fn.siren === S.id && fn.cloture === S.cutoff, reco = memes.length || memeCli ? choix[choix.length - 1] : null, neufC = { id: 'neuf', t: t('gd.neuf'), d: t('gd.neuf.d') };
      (reco || neufC).cls = 'primary'; if (reco) choix.push(neufC); else choix.unshift(neufC);
      r = await demander({ titre: t('gd.quoi.t'), large: true, html: `<p>${esc(t('gd.quoi.p', { file: file.name }))}</p>`, choix });
      if (!r) return;
    }
    if (r !== 'neuf') { const id = r.slice(4); if (!(courant() && PJ.id === id) && !(await openProject(id))) return; S.remplace = file.name; await openFile(file); if (!S.remplace) pjMsg('gd.maj.ok'); }
    else { if (neuf) { flushNow(); PJ.id = newId(); loadEmpty(); } const autre = fn && fn.siren && PJ.list.find(m => m.company && m.state && String(m.state.id || '').startsWith(fn.siren)), qui = nom || (autre && autre.company) || ''; await openFile(file); if (qui && !S.empty && !S.company) { setCompany(qui); saveState(); } }
    goTab('simulation');
  }
  const pjCourt = m => t('pj.opt', { name: nomDos(m), date: fmtDate(m.cutoff) });

  /* ----- Renommer ----- */
  async function renommer(id) {
    const m = PJ.list.find(x => x.id === id); if (!m) return;
    const att = demander({ titre: t('gd.ren.t'), html: `<div class="field"><label for="gd-nom">${esc(t('gd.nom'))}</label><input type="text" id="gd-nom" maxlength="120" autocomplete="off" value="${esc(m.company || '')}"><span class="hint">${esc(t('gd.ren.h'))}</span></div>`, choix: [{ id: 'non', t: t('gd.annuler') }, { id: 'oui', t: t('gd.ok'), cls: 'primary' }] });
    if (!(await att)) return;
    const v = $('gd-nom').value.trim();
    if (id === PJ.id && courant()) { setCompany(v); if (S.tab === 'rapport') renderReport(); flushNow(); return; }
    const n = Object.assign({}, m, { company: v, state: Object.assign({}, m.state, { company: v }) });
    try { await DB.put(n); upsert(n); } catch (e) { pjMsg('pj.full', true); }
  }

  /* ----- Exporter ----- */
  async function exporter(id) {
    if (!PJ.dl) return;
    if (id === PJ.id && courant()) flushNow();
    let sv = null; const m = PJ.list.find(x => x.id === id);
    try { sv = id === PJ.id && courant() ? { state: stateObj(), data: S.packed } : await DB.get(id); } catch (e) {}
    if (!m || !sv) { pjMsg('pj.noexp', true); return; }
    const nom = (m.company || 'entreprise').replace(/[\\/:*?"<>|.\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'entreprise';
    PJ.dl.save({ filename: `dossier-zakat-${nom}-${iso(m.cutoff)}.json`, data: JSON.stringify(Object.assign({ app: PJ_APP, v: 1, state: sv.state, data: sv.data }, await hvExport(id))) }).then(() => pjMsg('pj.exported'), e => { if (!e || e.code !== 'declined') pjMsg('pj.noexp', true); });
  }

  /* ----- Supprimer, restaurer, effacer ----- */
  function quitterCourant() {                                    /* le dossier ouvert s'en va : plus rien ne doit le réenregistrer */
    clearTimeout(PJ.timer); PJ.timer = null; S.packed = null; try { localStorage.removeItem('zakat.last'); } catch (e) {}
    PJ.id = newId(); loadEmpty();
  }
  async function supprimer(ids) {
    const L = ids.map(id => PJ.list.find(m => m.id === id)).filter(Boolean); if (!L.length || occupe()) return;
    const un = L.length === 1, vus = L.slice(0, 8);
    const r = await demander({ titre: un ? t('gd.sup.t1') : t('gd.sup.tn', { n: L.length }), html: `<ul class="gd-noms">${vus.map(m => `<li><bdi>${esc(pjCourt(m))}</bdi></li>`).join('')}${L.length > vus.length ? `<li>${esc(t('gd.sup.plus', { n: L.length - vus.length }))}</li>` : ''}</ul><p>${esc(t('gd.sup.p', { j: CORB_J }))}</p><label class="gd-case"><input type="checkbox" id="gd-net"> <span>${esc(t('gd.sup.net'))}</span></label>`,
      choix: [{ id: 'non', t: t('gd.annuler') }, { id: 'oui', t: t('gd.sup.ok'), cls: 'danger' }] });
    if (!r) return;
    const net = $('gd-net').checked, faits = []; let rate = false;
    for (const m0 of L) {
      const ici = m0.id === PJ.id && courant(), m = Object.assign({}, ici ? metaObj() : m0, { del: Date.now() });
      if (ici) { clearTimeout(PJ.timer); PJ.timer = null; }
      try { if (net) await DB.del(m.id); else await DB.put(m); } catch (e) { rate = true; continue; }
      PJ.list = PJ.list.filter(x => x.id !== m.id); PJ.trash = PJ.trash.filter(x => x.id !== m.id); if (!net) PJ.trash.push(m); VUE.sel.delete(m.id); faits.push(m.id);
      if (ici) quitterCourant();
    }
    renderProjects();
    if (rate) pjMsg('gd.err', true); else if (net) pjMsg('gd.net.ok'); else pjMsg('gd.sup.fait', false, { t: t('gd.defaire'), f: () => restaurer(faits) });
  }
  async function restaurer(ids) {
    let rate = false;
    for (const id of ids) { const m = PJ.trash.find(x => x.id === id); if (!m) continue; const n = Object.assign({}, m); delete n.del;
      try { await DB.put(n); PJ.trash = PJ.trash.filter(x => x.id !== id); PJ.list.push(n); } catch (e) { rate = true; } }
    renderProjects(); pjMsg(rate ? 'gd.err' : 'gd.res.ok', rate);
  }
  async function effacer(ids) {
    const L = PJ.trash.filter(m => ids.includes(m.id)); if (!L.length) return;
    const r = await demander({ titre: t('gd.eff.t'), html: `<p>${esc(L.length === 1 ? pjCourt(L[0]) : t('gd.eff.n', { n: L.length }))}</p><p>${esc(t('gd.eff.p'))}</p>`, choix: [{ id: 'non', t: t('gd.annuler') }, { id: 'oui', t: t('gd.eff.ok'), cls: 'danger' }] });
    if (!r) return;
    let rate = false; for (const m of L) { try { await DB.del(m.id); PJ.trash = PJ.trash.filter(x => x.id !== m.id); } catch (e) { rate = true; } }
    renderProjects(); pjMsg(rate ? 'gd.err' : 'gd.net.ok', rate);
  }

  /* ----- Liste « Mes dossiers » ----- */
  const ICO = { his: '<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5M12 8v4.5l3 2"/>', ren: '<path d="M4 20h4L19 9l-4-4L4 16Z"/>', exp: '<path d="M12 4v11m-4-4 4 4 4-4M5 20h14"/>', sup: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/>' };
  const icoBtn = (act, id, k, nom) => `<button type="button" class="gd-ico" data-gd="${act}" data-id="${esc(id)}" title="${esc(t(k))}" aria-label="${esc(t(k) + ' — ' + nom)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[act]}</svg></button>`;
  function renderVue() {
    const el = $('dos-vue'); if (!el) return;
    const L = PJ.list.slice().sort((a, b) => (a.company || a.file || '').localeCompare(b.company || b.file || '', 'fr', { sensitivity: 'base', numeric: true }) || a.cutoff - b.cutoff), th = (k, c) => `<th${c ? ` class="${c}"` : ''}>${esc(t(k))}</th>`;
    for (const id of [...VUE.sel]) if (!isSaved(id)) VUE.sel.delete(id);
    const m = (x, cur) => { if (x == null || !Number.isFinite(+x)) return '—'; let s; try { s = new Intl.NumberFormat(LOC[S.lang], { style: 'currency', currency: cur || S.cur, currencyDisplay: 'narrowSymbol' }).format(+x); } catch (e) { s = nf.format(+x); } return `<bdi>${esc(s)}</bdi>`; };
    const focusQ = document.activeElement && document.activeElement.id === 'gd-q', dis = occupe() ? ' disabled' : '', corbOuverte = !!($('gd-corb') && $('gd-corb').open);
    el.innerHTML = `<div class="row gd-tete"><h2>${esc(t('gd.liste', { n: L.length }))}</h2><button type="button" class="primary end" data-gd="new"${dis}>${esc(t('pj.new'))}</button></div>` + (L.length ? `<p class="small muted">${esc(t('pn.vue.p'))}</p>` +
      `<div class="row gd-outils"><label class="gd-tous"><input type="checkbox" id="gd-tous"${dis}> ${esc(t('gd.tous'))}</label>${L.length > 5 ? `<input type="search" id="gd-q" value="${esc(VUE.q)}" placeholder="${esc(t('gd.q'))}" aria-label="${esc(t('gd.q'))}">` : ''}${PJ.dl ? `<button type="button" class="primary" data-lot="pdf" id="lot-pdf"${dis}></button><button type="button" data-lot="xls" id="lot-xls"${dis}></button>` : ''}<button type="button" data-gd="selsup" id="gd-selsup"${dis}></button></div>` +
      `<div class="scroll"><table class="calc lic pn-vue"><thead><tr><th class="gd-c"></th>${th('pn.v.client')}${th('pn.v.date')}${th('pn.v.fz', 'num gd-m')}${th('pn.v.z', 'num')}${th('pn.v.st')}<th><span class="vh">${esc(t('gd.actions'))}</span></th></tr></thead><tbody>` +
      L.map(p => { const r = p.sum, st = r && ['vert', 'orange', 'rouge'].includes(r.st) ? r.st : '', nom = nomDos(p), ici = p.id === PJ.id && courant(); return `<tr${ici ? ' class="ici"' : ''}><td class="gd-c"><input type="checkbox" data-gdsel="${esc(p.id)}"${VUE.sel.has(p.id) ? ' checked' : ''} aria-label="${esc(t('gd.sel1', { name: nom }))}"${dis}></td>` +
        `<td><button type="button" class="link" data-pj="${esc(p.id)}"${dis}><bdi>${esc(nom)}</bdi></button>${ici ? ` <span class="tag ok">${esc(t('gd.ouvert'))}</span>` : ''}${PJ.mem.has(p.id) ? ` <span class="tag">${esc(t('gd.mem'))}</span>` : ''}${p.state && p.state.pl ? ' <span class="tag info">Pennylane</span>' : ''}${p.state && p.state.metier && p.state.metier.lib ? `<br><span class="small muted"><bdi>${esc(p.state.metier.lib)}</bdi></span>` : ''}${p.company && p.file && !(p.state && p.state.pl) ? `<br><span class="small muted"><bdi>${esc(p.file)}</bdi></span>` : ''}</td><td class="dt">${fmtDate(p.cutoff)}</td>` +
        `<td class="num gd-m">${r ? m(r.fz, r.cur) : '—'}</td><td class="num"><b>${r ? m(r.z, r.cur) : '—'}</b></td><td>${st ? `<span class="fia-badge ${st}">${esc(t('fs.' + st))}</span>` : esc(t('pn.v.ouvrir'))}${r && !r.as ? `<br><span class="small">${esc(t('pn.v.assoc'))}</span>` : ''}${r && +r.n ? `<br><span class="small">${esc(t('gd.npts', { n: numf(+r.n) }))}</span>` : ''}</td>` +
        `<td class="gd-a">${icoBtn('his', p.id, 'hv.t', nom)}${icoBtn('ren', p.id, 'gd.ren', nom)}${PJ.dl ? icoBtn('exp', p.id, 'gd.exp', nom) : ''}${icoBtn('sup', p.id, 'gd.sup', nom)}</td></tr>`; }).join('') + `</tbody></table></div><p class="small muted" id="gd-rien" hidden>${esc(t('gd.rien'))}</p>` : `<p class="muted">${esc(t('pn.vue.vide'))}</p>`) +
      (PJ.trash.length ? `<details class="sub" id="gd-corb"${corbOuverte ? ' open' : ''}><summary>${esc(t('gd.corb', { n: PJ.trash.length }))}</summary><p class="small muted">${esc(t('gd.corb.p', { j: CORB_J }))}</p><ul class="gd-corb">${PJ.trash.slice().sort((a, b) => b.del - a.del).map(p => `<li><span><bdi>${esc(pjCourt(p))}</bdi><span class="small muted">${esc(t('gd.corb.le', { date: jourLoc(p.del), fin: jourLoc(p.del + CORB_J * 864e5) }))}</span></span><button type="button" data-gd="res" data-id="${esc(p.id)}"${dis}>${esc(t('gd.res'))}</button><button type="button" class="link" data-gd="eff" data-id="${esc(p.id)}"${dis}>${esc(t('gd.eff'))}</button></li>`).join('')}</ul>${PJ.trash.length > 1 ? `<div class="row"><button type="button" data-gd="vider"${dis}>${esc(t('gd.vider'))}</button></div>` : ''}</details>` : '');
    filtreVue(); if (focusQ && $('gd-q')) { const q = $('gd-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }
  const jourLoc = ts => { const d = new Date(ts); return fmtDate(d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate()); };
  /* une ligne masquée par la recherche n'est jamais supprimée : la sélection ne compte que les lignes visibles */
  const selVisible = () => [...document.querySelectorAll('#dos-vue tr:not([hidden]) [data-gdsel]')].map(c => c.dataset.gdsel).filter(id => VUE.sel.has(id));
  function filtreVue() {
    const q = $('gd-q') ? VUE.q.trim().toLocaleLowerCase() : ''; let n = 0;
    for (const tr of document.querySelectorAll('#dos-vue tbody tr')) { tr.hidden = !!q && !tr.textContent.toLocaleLowerCase().includes(q); if (!tr.hidden) n++; }
    if ($('gd-rien')) $('gd-rien').hidden = n > 0;
    const k = selVisible().length, b = $('gd-selsup'), a = $('gd-tous'); if (b) { b.hidden = !k; b.textContent = t('gd.selsup', { n: k }); }
    for (const [id, key] of [['lot-pdf', 'lot.pdf'], ['lot-xls', 'lot.xls']]) { const x = $(id); if (x) { x.hidden = !k; x.textContent = t(key, { n: k }); } } if (a) { a.checked = k > 0 && k === n; a.indeterminate = k > 0 && k < n; }
  }

  function bindGestion() {
    const act = async e => {
      const b = e.target.closest('[data-gd]'); if (!b || b.disabled || occupe()) return; const id = b.dataset.id || PJ.id;
      for (const x of document.querySelectorAll('.ux-more[open]')) x.open = false;
      const a = b.dataset.gd;
      if (a === 'new') nouveauDossier(); else if (a === 'his') historique(id); else if (a === 'ren') renommer(id); else if (a === 'exp') exporter(id); else if (a === 'sup') supprimer([id]); else if (a === 'selsup') supprimer(selVisible());
      else if (a === 'res') restaurer([id]); else if (a === 'eff') effacer([id]); else if (a === 'vider') effacer(PJ.trash.map(m => m.id)); else if (a === 'liste') goTab('dossiers'); else if (a === 'pn') versPennylane();
    };
    document.addEventListener('click', act);
    $('dos-vue').addEventListener('input', e => { if (e.target.id === 'gd-q') { VUE.q = e.target.value; filtreVue(); } });
    $('dos-vue').addEventListener('change', e => {
      const c = e.target; if (c.id === 'gd-tous') { for (const x of document.querySelectorAll('#dos-vue tbody tr:not([hidden]) [data-gdsel]')) { x.checked = c.checked; c.checked ? VUE.sel.add(x.dataset.gdsel) : VUE.sel.delete(x.dataset.gdsel); } filtreVue(); }
      else if (c.dataset.gdsel) { c.checked ? VUE.sel.add(c.dataset.gdsel) : VUE.sel.delete(c.dataset.gdsel); filtreVue(); }
    });
    $('gd-close').addEventListener('click', () => $('gd-dlg').close());
    $('gd-dlg').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
    $('gd-dlg').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'gd-nom') { e.preventDefault(); const b = $('gd-dlg').querySelector('[data-rep].primary'); if (b) b.click(); } });
    $('gd-file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importer(f, true, PJ.nom || ''); });
  }
