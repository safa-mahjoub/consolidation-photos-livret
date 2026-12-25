  /* ----- Le livre comme ressource -----
     Le livre est protégé par le droit d'auteur : il n'est ni dans la page ni dans le dépôt. Chacun ajoute son exemplaire (PDF), gardé dans son
     navigateur. Le sommaire du PDF sert à relier chaque rubrique de la méthode aux chapitres correspondants. */
  const LV = { rec: null, pdf: null, doc: null, page: 1, zoom: 1, q: '', job: 0, task: null, err: '', busy: false };
  const LV_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  /* rubrique → sections du livre, « chapitre/numéro » */
  const LV_MAP = {
    principes: ['1/4', '1/11', '5/2.1'], formule: ['3/3.8', '5/3.1'], liquidites: ['2/1.2', '1/7.2.5'], creances: ['1/7.3.2', '1/7.3.3', '1/7.3.4'],
    stocks: ['3/3.1', '3/3.2', '3/3.6', '3/3.9.2'], titres: ['4/4', '4/5', '4/8'], immobilisations: ['3/1.2', '1/7.2'], dettes: ['1/7.3.5', '5/3.2.3'],
    interets: ['2/7', '3/3.9.3'], seuil: ['1/8.1', '2/5.1', '2/5.3'], taux: ['1/8.2', '1/9.1'], associes: ['3/3.8.4', '5/2.1', '5/6'],
    prive: ['2/4', '2/6'], licite: ['4/2'], compta: ['3/3.8.2', '5/3.2'], limites: ['5/8', '3/4.2.2']
  };
  const lvNorm = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘ʼ]/g, "'").replace(/\s+/g, ' ').toLowerCase();
  const LVDB = {
    db: null,
    open() { return new Promise(ok => { try { const o = indexedDB.open('zakat-livre', 1); o.onupgradeneeded = () => o.result.createObjectStore('f'); o.onsuccess = () => { LVDB.db = o.result; ok(); }; o.onerror = o.onblocked = () => ok(); } catch (e) { ok(); } }); },
    async get() { return LVDB.db ? rq(LVDB.db.transaction('f').objectStore('f').get('livre')) : null; },
    async set(v) { if (!LVDB.db) throw new Error('db'); const tx = LVDB.db.transaction('f', 'readwrite'), fin = txDone(tx); if (v) tx.objectStore('f').put(v, 'livre'); else tx.objectStore('f').delete('livre'); await fin; }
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
  const lvFind = k => LV.rec && LV.rec.idx.find(x => x.k === k);
  function lvRefs(m) {
    const L = (LV_MAP[m] || []).map(k => [k, lvFind(k)]).filter(x => x[1]);
    return L.length ? `<div class="lv-refs"><b>${esc(t('lv.dans'))}</b>${L.map(([k, x]) => `<button type="button" class="link" data-lv="${x.p}"><span dir="auto">${esc(t('lv.chap', { n: k.split('/')[0] }))} · ${esc(x.t)}</span></button>`).join('')}</div>` : '';
  }
  function lvCard() {
    const r = LV.rec;
    return `<h3>${esc(t('m.livre.t'))}</h3><p>${esc(t('lv.p'))}</p>` +
      (r ? `<p><b dir="auto">${esc(r.name)}</b> · ${esc(t('lv.pages', { n: r.n }))}</p>${r.idx.some(x => x.k) ? '' : `<p class="small muted">${esc(t('lv.noidx'))}</p>`}${r.temp ? `<p class="small muted">${esc(t('lv.temp'))}</p>` : ''}` : '') +
      `<div class="row">${r ? `<button type="button" class="primary" data-lv="1">${esc(t('lv.open'))}</button>` : ''}<label class="btn${r ? '' : ' primary'} lv-add">${esc(t(LV.busy ? 'lv.busy' : r ? 'lv.replace' : 'lv.add'))}<input type="file" id="lv-file" accept="application/pdf,.pdf"${LV.busy ? ' disabled' : ''}></label>${r ? `<button type="button" id="lv-del">${esc(t('lv.del'))}</button>` : ''}</div>` +
      `<p class="error small" role="status">${LV.err ? esc(t(LV.err)) : ''}</p><p class="small muted">${esc(t('lv.priv'))}</p>`;
  }
  async function lvAdd(file) {
    LV.err = ''; LV.busy = true; renderMethod();
    try {
      await lvLib().catch(() => { throw new Error('lib'); });
      const doc = await lvParse(await file.arrayBuffer()), rec = { name: file.name, n: doc.numPages, idx: await lvSommaire(doc), blob: file }; Object.assign(rec, await lvTexte(doc));
      try { await LVDB.set(rec); } catch (e) { rec.temp = true; }
      if (LV.doc) LV.doc.destroy(); LV.rec = rec; LV.doc = doc; LV.q = ''; LV.page = 1;
    } catch (e) { LV.err = e.message === 'lib' ? 'lv.err.lib' : 'lv.err.pdf'; }
    LV.busy = false; renderMethod();
  }
  async function lvDel() {
    try { await LVDB.set(null); } catch (e) {}
    if (LV.doc) LV.doc.destroy(); LV.rec = LV.doc = null; LV.q = ''; renderMethod();
  }
  async function lvOpen(p) {
    if (!LV.rec) return;
    const d = $('lv-dlg'); if (!d.open) d.showModal();
    $('lv-title').textContent = t('m.livre.t'); $('lv-n').textContent = '/ ' + (LV.rec.lab ? Math.max(...LV.rec.lab) : LV.rec.n);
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
    document.addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (b) lvOpen(+b.dataset.lv); else if (e.target.id === 'lv-del') lvDel(); });
    document.addEventListener('change', e => { if (e.target.id === 'lv-file' && e.target.files[0]) lvAdd(e.target.files[0]); });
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
    LVDB.open().then(() => LVDB.get()).then(r => { if (r && !LV.rec) { LV.rec = r; renderMethod(); } }).catch(() => {});
  }
