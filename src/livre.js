  /* ----- Base de connaissance : le livre, la norme AAOIFI n° 35 et le cours -----
     Ces textes sont protégés par le droit d'auteur : ils ne sont ni dans la page ni dans le dépôt. Chacun ajoute ses exemplaires (PDF), gardés dans
     son navigateur. « src » est la source ouverte dans le lecteur ; « rec » et « doc » sont les siens. */
  const LV = { recs: {}, docs: {}, src: 'livre', page: 1, zoom: 1, q: '', job: 0, task: null, msg: [], busy: false, inconnu: [],
    get rec() { return this.recs[this.src] || null; }, get doc() { return this.docs[this.src] || null; }, set doc(d) { this.docs[this.src] = d; } };
  const lvNom = s => t('src.' + s);
  const LV_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  /* rubrique → sections du livre, « chapitre/numéro » */
  const LV_MAP = {
    principes: ['1/4', '1/11', '5/2.1'], formule: ['3/3.8', '5/3.1'], liquidites: ['2/1.2', '1/7.2.5'], creances: ['1/7.3.2', '1/7.3.3', '1/7.3.4'],
    stocks: ['3/3.1', '3/3.2', '3/3.6', '3/3.9.2'], titres: ['4/4', '4/5', '4/8'], immobilisations: ['3/1.2', '1/7.2'], dettes: ['1/7.3.5', '5/3.2.3'],
    interets: ['2/7', '3/3.9.3'], seuil: ['1/8.1', '2/5.1', '2/5.3'], taux: ['1/8.2', '1/9.1'], associes: ['3/3.8.4', '5/2.1', '5/6'],
    prive: ['2/4', '2/6'], licite: ['4/2'], compta: ['3/3.8.2', '5/3.2'], limites: ['5/8', '3/4.2.2']
  };
  /* rubrique → articles de la norme et pages du cours */
  const LV_AA = { formule: ['6/1'], liquidites: ['5/1/1'], creances: ['5/3/1', '5/3/2', '5/3/4'], stocks: ['5/2', '5/2/2', '5/2/6', '5/2/8'], titres: ['4/2/4', '4/2/5', '5/3/4/13'], immobilisations: ['4/1', '4/2'], dettes: ['6/1', '6/2', '6/3'],
    interets: ['5/3/3', '6/2/4'], seuil: ['3/2/2'], taux: ['3/2/3', '3/3', '10/2'], associes: ['2/2'], limites: ['5/4', '5/5', '5/6'] };
  const LV_CO = { principes: [6, 7, 8], liquidites: [23, 24], creances: [34, 37, 38, 39], stocks: [30, 32, 33], titres: [39], immobilisations: [30], dettes: [35, 36], seuil: [22, 24, 25, 31], taux: [22, 25, 26], prive: [42, 43], limites: [10, 44] };
  const lvNorm = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘ʼ]/g, "'").replace(/\s+/g, ' ').toLowerCase();
  const LVDB = {
    db: null,
    open() { return new Promise(ok => { try { const o = indexedDB.open('zakat-livre', 1); o.onupgradeneeded = () => o.result.createObjectStore('f'); o.onsuccess = () => { LVDB.db = o.result; ok(); }; o.onerror = o.onblocked = () => ok(); } catch (e) { ok(); } }); },
    async get(k) { return LVDB.db ? rq(LVDB.db.transaction('f').objectStore('f').get(k)) : null; },
    async set(k, v) { if (!LVDB.db) throw new Error('db'); const tx = LVDB.db.transaction('f', 'readwrite'), fin = txDone(tx); if (v) tx.objectStore('f').put(v, k); else tx.objectStore('f').delete(k); await fin; }
  };
  let lvLibs = null;
  function lvLib() {
    /* la partie « worker » est chargée comme un script ordinaire : la lecture se fait dans la page, sans autre fichier */
    return lvLibs || (lvLibs = (async () => { if (!window.pdfjsLib) await loadScript(LV_LIB + 'pdf.min.js'); if (!window.pdfjsWorker) await loadScript(LV_LIB + 'pdf.worker.min.js'); return window.pdfjsLib; })().catch(e => { lvLibs = null; throw e; }));
  }
  /* isEvalSupported : false, pour qu'un PDF piégé ne puisse pas exécuter de code */
  const lvParse = async data => (await lvLib()).getDocument({ data, isEvalSupported: false }).promise;
  async function lvSommaire(doc) {
    const out = [], walk = async (items, d) => { for (const o of items || []) {
      let p = 0; try { const dest = typeof o.dest === 'string' ? await doc.getDestination(o.dest) : o.dest; if (dest) p = typeof dest[0] === 'number' ? dest[0] + 1 : await doc.getPageIndex(dest[0]) + 1; } catch (e) {}
      if (p) out.push({ t: o.title.replace(/\s+/g, ' ').trim(), d, p }); await walk(o.items, d + 1);
    } };
    await walk(await doc.getOutline(), 0);
    let ch = 0; for (const x of out) { const c = x.t.match(/^chap(?:itre|\.)?\s*(\d+)/i), n = x.t.match(/^(\d+(?:\.\d+)*)\.?\s/); if (c) { ch = +c[1]; x.k = ch + '/'; } else if (ch && n) x.k = ch + '/' + n[1]; }
    return out;
  }
  /* texte de chaque page (recherche) et numéro imprimé en tête, « — 63 — » : c'est lui qui est affiché, pas le rang dans le PDF */
  async function lvTexte(doc) {
    const txt = [], lab = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const c = await (await doc.getPage(i)).getTextContent(), s = c.items.map(x => (x.str || '') + (x.hasEOL ? ' ' : '')).join('').replace(/\s+/g, ' ').trim(), m = s.match(/^[—–-] ?(\d{1,4}) ?[—–-]/);
      lab.push(m ? +m[1] : 0); txt.push(s.replace(/\.{4,}/g, ' … '));
    }
    return { txt, lab: lab.filter(Boolean).length > doc.numPages / 2 ? lab : null };
  }
  const lvLab = p => (LV.rec.lab && LV.rec.lab[p - 1]) || (LV.rec.lab ? '–' : p);
  const lvRang = n => { const L = LV.rec.lab; if (!L) return n; let i = L.indexOf(n); if (i < 0) { i = L.findIndex(x => x > n); if (i < 0) i = L.length - 1; } return i + 1; };
  const lvFind = k => LV.recs.livre && LV.recs.livre.idx.find(x => x.k === k);
  /* rang de la page à ouvrir pour un numéro cité : page imprimée du livre ou du cours, article de la norme (à défaut l'article qui le contient) */
  function lvCible(s, n) {
    const r = LV.recs[s]; if (!r) return 0; n = String(n);
    if (s === 'aaoifi' && n.includes('/')) { const P = agIndex(s).P; let k = n; for (;;) { const x = P.find(y => y.ref === k) || P.find(y => y.ref.startsWith(k + '/')); if (x) return x.p; if (!k.includes('/')) return 0; k = k.slice(0, k.lastIndexOf('/')); } }
    if (r.lab) return r.lab.indexOf(+n) + 1; return +n >= 1 && +n <= r.n ? +n : 0;
  }
  function lvRefs(m) {
    const B = (s, p, lab) => `<button type="button" class="link" data-lv="${p}" data-lvs="${s}"><span dir="auto">${esc(lab)}</span></button>`, L = [];
    for (const k of LV_MAP[m] || []) { const x = lvFind(k); if (x) L.push(B('livre', x.p, t('src.livre.c') + ' · ' + t('lv.chap', { n: k.split('/')[0] }) + ' · ' + x.t)); }
    for (const n of LV_AA[m] || []) { const p = lvCible('aaoifi', n); if (p) L.push(B('aaoifi', p, t('src.aaoifi.c') + ' ' + n)); }
    for (const n of LV_CO[m] || []) { const p = lvCible('cours', n); if (p) L.push(B('cours', p, t('src.cours.c') + ' ' + t('src.p') + ' ' + n)); }
    return (L.length ? `<div class="lv-refs"><b>${esc(t('lv.dans'))}</b>${L.join('')}</div>` : '') + `<p class="ag-lien"><button type="button" class="link" data-ag-sujet="${esc(m)}">${esc(t('ag.sujet'))}</button></p>`;
  }
  const lvAdd1 = (s, cls, lab) => `<label class="btn ${cls} lv-add">${esc(lab)}<input type="file" data-lvadd="${s}" accept="application/pdf,.pdf"${s ? '' : ' multiple'}${LV.busy ? ' disabled' : ''}></label>`;
  function lvCard() {
    const n = SOURCES.IDS.filter(s => LV.recs[s]).length;
    const L = SOURCES.IDS.map(s => { const r = LV.recs[s];
      return `<li><div><b>${esc(lvNom(s))}</b><br><span class="small muted">${r ? `<span dir="auto">${esc(r.name)}</span> · ${esc(t('lv.pages', { n: r.n }))}${r.temp ? ' · ' + esc(t('lv.temp')) : ''}` : esc(t('lv.absent'))}</span>${r && r.vide ? `<br><span class="small error">${esc(t(s === 'livre' ? 'lv.photo.livre' : 'lv.photo'))}</span>` : ''}</div>` +
        `<div class="row">${r ? `<button type="button" data-lv="1" data-lvs="${s}">${esc(t('lv.open'))}</button>` : ''}${lvAdd1(s, r ? 'link' : '', t(r ? 'lv.replace' : 'lv.add1'))}${r ? `<button type="button" class="link" data-lvdel="${s}">${esc(t('lv.del'))}</button>` : ''}</div></li>`; }).join('');
    return `<h3>${esc(t('m.livre.t'))}</h3><p>${esc(t('lv.p'))}</p>${n < 3 ? `<div class="row">${lvAdd1('', 'primary', t(LV.busy ? 'lv.busy' : 'lv.add'))}</div>` : ''}<ul class="lv-src">${L}</ul>` +
      `<div class="small" role="status">${LV.busy && n === 3 ? esc(t('lv.busy')) : ''}${LV.msg.map(m => `<p class="${m.ok ? 'muted' : 'error'}">${esc(t(m.k, m.v))}</p>`).join('')}</div>` +
      LV.inconnu.map((x, i) => `<p class="small"><span dir="auto">${esc(x.rec.name)}</span> — ${esc(t('lv.inconnu'))} ${SOURCES.IDS.map(s => `<button type="button" class="link" data-lvest="${i}" data-lvs="${s}">${esc(lvNom(s))}</button>`).join(' · ')}</p>`).join('') +
      `<p class="small muted">${esc(t('lv.priv'))}</p>`;
  }
  async function lvGarder(s, rec, doc) {
    rec.vide = SOURCES.illisible(rec.txt); delete rec.temp;
    try { await LVDB.set(s, rec); } catch (e) { rec.temp = true; }
    if (LV.docs[s]) LV.docs[s].destroy(); LV.recs[s] = rec; LV.docs[s] = doc; if (LV.src === s) { LV.q = ''; LV.page = 1; } agOubli(s);
    LV.msg.push({ ok: 1, k: 'lv.ok', v: { s: lvNom(s) } });
  }
  /* un ou plusieurs PDF : chacun est reconnu à son contenu, sauf si la source a été désignée */
  async function lvAdd(files, src) {
    LV.msg = []; LV.inconnu = []; LV.busy = true; renderMethod();
    for (const file of files) try {
      await lvLib().catch(() => { throw new Error('lib'); });
      const doc = await lvParse(await file.arrayBuffer()), rec = { name: file.name, n: doc.numPages, idx: await lvSommaire(doc), blob: file }; Object.assign(rec, await lvTexte(doc));
      const s = src || SOURCES.reconnaitre(rec.txt, file.name);
      if (s) await lvGarder(s, rec, doc); else LV.inconnu.push({ rec, doc });
    } catch (e) { LV.msg.push({ k: e.message === 'lib' ? 'lv.err.lib' : 'lv.err.pdf', v: { f: file.name } }); }
    LV.busy = false; renderMethod();
  }
  async function lvDel(s) {
    try { await LVDB.set(s, null); } catch (e) {}
    if (LV.docs[s]) LV.docs[s].destroy(); delete LV.recs[s]; delete LV.docs[s]; LV.q = ''; LV.msg = []; agOubli(s); renderMethod();
  }
  async function lvOpen(p, s) {
    if (s && s !== LV.src) { LV.src = s; LV.q = ''; $('lv-q').value = ''; $('lv-res').hidden = true; $('lv-view').replaceChildren(); }
    if (!LV.rec) return;
    const d = $('lv-dlg'); if (!d.open) d.showModal();
    $('lv-title').textContent = lvNom(LV.src); $('lv-n').textContent = '/ ' + (LV.rec.lab ? Math.max(...LV.rec.lab) : LV.rec.n);
    for (const [id, k] of [['lv-prev', 'lv.prev'], ['lv-next', 'lv.next'], ['lv-out', 'lv.out'], ['lv-in', 'lv.in'], ['lv-page', 'lv.page'], ['lv-toc', 'lv.toc'], ['lv-q', 'lv.search'], ['lv-close', 'x.close']]) { $(id).setAttribute('aria-label', t(k)); $(id).title = t(k); }
    $('lv-q').placeholder = t('lv.search');
    $('lv-toc').innerHTML = `<option value="">${esc(t('lv.toc'))}</option>` + LV.rec.idx.map(x => `<option value="${x.p}">${'\u00a0\u00a0'.repeat(x.d)}${esc(x.t)}</option>`).join('');
    $('lv-toc').hidden = !LV.rec.idx.length; $('lv-msg').textContent = '';
    try { if (!LV.doc) { $('lv-msg').textContent = t('lv.busy'); LV.doc = await lvParse(await LV.rec.blob.arrayBuffer()); } $('lv-msg').textContent = ''; await lvShow(p); }
    catch (e) { $('lv-msg').textContent = t('lv.err.lib'); }
  }
  async function lvShow(p) {
    const doc = LV.doc; if (!doc) return;
    LV.page = Math.min(LV.rec.n, Math.max(1, Math.round(p) || 1)); { const v = lvLab(LV.page); $('lv-page').value = typeof v === 'number' ? v : ''; $('lv-page').placeholder = '–'; } $('lv-prev').disabled = LV.page === 1; $('lv-next').disabled = LV.page === LV.rec.n;
    const job = ++LV.job, pg = await doc.getPage(LV.page); if (job !== LV.job) return;
    const box = $('lv-view'), base = pg.getViewport({ scale: 1 }), css = Math.max(240, Math.min(820, box.clientWidth - 2) * LV.zoom) / base.width, dpr = Math.min(3, window.devicePixelRatio || 1);
    const vp = pg.getViewport({ scale: css * dpr }), cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', t('lv.page') + ' ' + lvLab(LV.page));
    if (LV.task) { try { LV.task.cancel(); } catch (e) {} }
    LV.task = pg.render({ canvasContext: cv.getContext('2d'), viewport: vp });
    try { await LV.task.promise; } catch (e) { if (job === LV.job) throw e; return; }
    if (job !== LV.job) return;
    const w = document.createElement('div'); w.className = 'lv-pg'; w.style.width = Math.round(base.width * css) + 'px'; w.appendChild(cv);
    if (LV.q) for (const it of (await pg.getTextContent()).items) if (it.str && lvNorm(it.str).includes(LV.q)) {           /* lignes qui contiennent le mot cherché */
      const v = pg.getViewport({ scale: css }), [x, y] = v.convertToViewportPoint(it.transform[4], it.transform[5]), h = Math.hypot(it.transform[2], it.transform[3]) * css, m = document.createElement('span');
      m.className = 'lv-hl'; m.style.cssText = `left:${x}px;top:${y - h}px;width:${it.width * css}px;height:${h * 1.25}px`; w.appendChild(m);
    }
    if (job !== LV.job) return;
    box.replaceChildren(w); box.scrollTop = 0; box.scrollLeft = 0;
  }
  async function lvSearch() {
    const q = lvNorm($('lv-q').value).trim(), res = $('lv-res'); LV.q = ''; res.hidden = true; res.innerHTML = '';
    if (!q || !LV.doc) { if (LV.doc) lvShow(LV.page); return; }
    if (q.length < 2) { $('lv-msg').textContent = t('lv.short'); return; }
    const L = []; LV.rec.txt.forEach((s, i) => { const n = lvNorm(s), a = n.indexOf(q); if (a >= 0) L.push({ p: i + 1, som: s.split('…').length > 5 ? 1 : 0, s: n.length === s.length ? s.slice(Math.max(0, a - 60), a + q.length + 80) : n.slice(Math.max(0, a - 60), a + q.length + 80) }); });
    L.sort((x, y) => x.som - y.som || x.p - y.p);                       /* les pages de sommaire après le texte */
    LV.q = q; $('lv-msg').textContent = (L.length ? t('lv.found', { n: L.length }) : t('lv.none')) + (/[\u0600-\u06ff]/.test(q) ? ' ' + t('lv.arabe') : '');
    res.innerHTML = L.map(x => `<li><button type="button" data-lvp="${x.p}"><b>${lvLab(x.p)}</b><span dir="auto">… ${esc(x.s)} …</span></button></li>`).join(''); res.hidden = !L.length;
    if (L.length) await lvShow(L[0].p);
  }
  function bindLivre() {
    document.addEventListener('click', e => { const b = e.target.closest('[data-lv]'), d = e.target.closest('[data-lvdel]'), x = e.target.closest('[data-lvest]'); if (b) lvOpen(+b.dataset.lv, b.dataset.lvs); else if (d) lvDel(d.dataset.lvdel); else if (x) { const y = LV.inconnu.splice(+x.dataset.lvest, 1)[0]; if (y) lvGarder(x.dataset.lvs, y.rec, y.doc).then(renderMethod); } });
    document.addEventListener('change', e => { const d = e.target.dataset; if (d && d.lvadd !== undefined && e.target.files.length) lvAdd([...e.target.files], d.lvadd); });
    const go = p => lvShow(p).catch(() => { $('lv-msg').textContent = t('lv.err.pdf'); }), zoom = f => { LV.zoom = Math.min(3, Math.max(.6, LV.zoom * f)); go(LV.page); };
    $('lv-prev').addEventListener('click', () => go(LV.page - 1)); $('lv-next').addEventListener('click', () => go(LV.page + 1));
    $('lv-out').addEventListener('click', () => zoom(1 / 1.25)); $('lv-in').addEventListener('click', () => zoom(1.25));
    $('lv-page').addEventListener('change', e => { if (+e.target.value > 0) go(lvRang(+e.target.value)); });
    $('lv-toc').addEventListener('change', e => { if (e.target.value) go(+e.target.value); e.target.value = ''; });
    $('lv-find').addEventListener('submit', e => { e.preventDefault(); lvSearch().catch(() => { $('lv-msg').textContent = t('lv.err.pdf'); }); });
    $('lv-res').addEventListener('click', e => { const b = e.target.closest('[data-lvp]'); if (b) go(+b.dataset.lvp); });
    $('lv-close').addEventListener('click', () => $('lv-dlg').close());
    $('lv-dlg').addEventListener('click', e => { if (e.target === $('lv-dlg')) $('lv-dlg').close(); });
    $('lv-dlg').addEventListener('keydown', e => { if (/^(INPUT|SELECT)$/.test(e.target.tagName)) return; if (e.key === 'ArrowRight' || e.key === 'PageDown') go(LV.page + 1); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(LV.page - 1); });
    LVDB.open().then(async () => { let n = 0; for (const s of SOURCES.IDS) { const r = await LVDB.get(s); if (r && !LV.recs[s]) { r.vide = SOURCES.illisible(r.txt); LV.recs[s] = r; n++; } } if (n) renderMethod(); }).catch(() => {});
  }
