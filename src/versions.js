  /* ===================== Historique des dossiers =====================
     Deux lectures : d'une date à l'autre (tous les dossiers d'un même client) et, pour un dossier, ses versions successives.
     Une version garde les saisies et le résultat d'un moment ; la comptabilité n'est recopiée que lorsqu'elle est remplacée (d = clé de cette copie,
     vide tant que c'est celle du dossier). Versions créées : à la demande, au téléchargement d'un rapport, avant tout remplacement de la comptabilité,
     avant la reprise d'une ancienne version. Tout reste dans le navigateur, avec le dossier. */
  const HV_MAX = 40, HV_WHY = ['manuel', 'rapport', 'fichier', 'pennylane', 'avant'];
  PJ.vers = new Map();
  const versionsDe = id => PJ.vers.get(id) || [];
  const hvSig = st => { const o = Object.assign({}, st); for (const k of ['ts', 'tab', 'hist', 'chartSeen']) delete o[k]; let a = 5381, b = 52711; const s = JSON.stringify(o); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33 ^ c) | 0; b = (b * 31 ^ c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  /* la fiche du dossier porte la liste de ses versions */
  function hvFiche(id) { const m = PJ.list.find(x => x.id === id); if (!m) return Promise.resolve(); m.vers = versionsDe(id); return DB.put(JSON.parse(JSON.stringify(m))); }
  function hvElaguer(id) {
    const V = versionsDe(id);
    while (V.length > HV_MAX) { let i = V.findIndex(v => v.why !== 'manuel' && v.why !== 'rapport'); if (i < 0) i = 0; const v = V.splice(i, 1)[0]; hvEffacer(id, v, V); }
  }
  function hvEffacer(id, v, V) { DB.delV(id, v.ts).catch(() => {}); if (v.d && !V.some(x => x.d === v.d)) DB.delV(id, v.d).catch(() => {}); }
  /* Enregistre l'état courant comme version. Rend une promesse : 'ok', 'meme' (rien n'a changé depuis la dernière) ou 'ko'. */
  function versionner(why, note) {
    if (!courant() || !S.packed) return Promise.resolve('ko');
    const id = PJ.id, m = metaObj(), st = m.state, V = versionsDe(id).slice(), sg = hvSig(st), last = V[V.length - 1];
    if (last && last.sg === sg && !last.d) {
      if (why === 'manuel' || (why === 'rapport' && last.why !== 'manuel')) { last.why = why; if (note) last.note = note; PJ.vers.set(id, V); return hvFiche(id).then(() => 'meme', () => 'ko'); }
      return Promise.resolve('meme');
    }
    const ts = Math.max(Date.now(), last ? last.ts + 1 : 0), v = { ts, why, note: String(note || '').slice(0, 200), by: S.by.trim(), cutoff: S.cutoff, file: S.name, sum: m.sum, sg, d: '' };
    V.push(v); PJ.vers.set(id, V); hvElaguer(id);
    return DB.putV(id, ts, st).then(() => hvFiche(id)).then(() => 'ok', () => { PJ.vers.set(id, versionsDe(id).filter(x => x !== v)); return 'ko'; });
  }
  /* La comptabilité du dossier va être remplacée : la version courante est enregistrée, et l'ancienne comptabilité recopiée pour toutes les versions qui s'y rapportent. */
  function figerDonnees(why) {
    if (!courant() || !S.packed) return Promise.resolve();
    const id = PJ.id, data = S.packed, p = versionner(why), V = versionsDe(id), key = 'd' + Date.now().toString(36) + V.length, vises = V.filter(v => !v.d);
    if (!vises.length) return p;
    vises.forEach(v => { v.d = key; });
    return Promise.all([p, DB.putV(id, key, data)]).then(() => hvFiche(id)).catch(() => {
      /* pas assez de place : ces versions ne peuvent plus être reprises, elles sont retirées plutôt que rattachées à une autre comptabilité */
      PJ.vers.set(id, versionsDe(id).filter(v => v.d !== key)); vises.forEach(v => DB.delV(id, v.ts).catch(() => {})); hvFiche(id).catch(() => {}); pjMsg('hv.plein', true);
    });
  }
  /* deux fichiers rangés sont-ils identiques, écriture par écriture ? */
  function memePack(a, b) {
    if (!a || !b || a.v !== b.v || !a.E || !b.E || a.E.length !== b.E.length || a.m.kind !== b.m.kind) return false;
    for (const k of ['A', 'X', 'J', 'JL', 'L', 'm']) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) return false;
    for (let i = 0; i < a.E.length; i++) for (let j = 0; j < 10; j++) if (a.E[i][j] !== b.E[i][j]) return false;
    return true;
  }
  async function hvReprendre(id, ts) {
    if (!(courant() && PJ.id === id) && !(await openProject(id))) return;
    const v = versionsDe(id).find(x => x.ts === ts); if (!v) return;
    let st = null, data = null; try { st = await DB.getV(id, ts); data = v.d ? await DB.getV(id, v.d) : S.packed; } catch (e) {}
    if (!st || !packed(data) || PJ.id !== id) { pjMsg('hv.err', true); return; }
    if (v.d) await figerDonnees('avant'); else await versionner('avant');
    /* l'historique des décisions n'est pas effacé : la reprise s'y ajoute */
    const nom = S.company, neuf = Object.assign({}, st, { ts: Date.now(), hist: S.hist, tab: S.tab, company: nom });
    if (!tryRestore({ state: neuf, data })) { pjMsg('hv.err', true); return; }
    log('import', ['hv.log'], '', [fmtDT(new Date(ts).toISOString())]);
    renderRatioCalc(); renderAct(); applyStatic(); keepProject(); $('gd-dlg').close(); goTab('simulation'); flashResult(); pjMsg('hv.ok');
  }

  /* ----- Dossiers d'un même client : même dossier Pennylane, même SIREN ou même nom ----- */
  function hvCles(m) {
    const K = [], st = m.state || {}, si = /^\d{9}/.exec(String(st.id || '').replace(/\s/g, '')); if (st.pl && st.pl.id) K.push('p' + st.pl.id); if (si) K.push('s' + si[0]);
    const n = norm(m.company || '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); if (n) K.push('n' + n); return K;
  }
  function hvClient(m) { const K = new Set(hvCles(m)); return PJ.list.filter(x => x.id === m.id || hvCles(x).some(k => K.has(k))).sort((a, b) => a.cutoff - b.cutoff || (a.updated || 0) - (b.updated || 0)); }

  const hvM = (x, cur) => { if (x == null || !Number.isFinite(+x)) return '—'; try { return new Intl.NumberFormat(LOC[S.lang], { style: 'currency', currency: cur || S.cur, currencyDisplay: 'narrowSymbol' }).format(+x); } catch (e) { return nf.format(+x); } };
  const hvSt = r => r && ['vert', 'orange', 'rouge'].includes(r.st) ? `<span class="fia-badge ${r.st}">${esc(t('fs.' + r.st))}</span>` : '—';
  function hvCorps(id) {
    const m = PJ.list.find(x => x.id === id); if (!m) return '';
    const C = hvClient(m), V = versionsDe(id).slice().reverse(), ici = courant() && PJ.id === id, th = (k, n) => `<th${n ? ' class="num"' : ''}>${esc(t(k))}</th>`, lb = k => ` data-l="${esc(t(k))}"`;
    let av = null; const ans = C.map(x => { const r = x.sum || {}, z = r.z, ec = av && z != null && av.z != null && (av.cur || S.cur) === (r.cur || S.cur) ? z - av.z : null; if (x.sum) av = r; return `<tr${x.id === id ? ' class="ici"' : ''}><td class="dt">${x.id === id ? `<b>${fmtDate(x.cutoff)}</b>` : `<button type="button" class="link" data-hv="ouvrir" data-id="${esc(x.id)}">${fmtDate(x.cutoff)}</button>`}</td><td class="num"${lb('pn.v.fz')}>${hvM(r.fz, r.cur)}</td><td class="num"${lb('pn.v.nis')}>${hvM(r.nis, r.cur)}</td><td class="num"${lb('pn.v.z')}><b>${hvM(z, r.cur)}</b></td><td class="num"${lb('hv.ecart')}>${ec == null ? '—' : (ec > 0 ? '+' : ec < 0 ? '−' : '') + hvM(Math.abs(ec), r.cur)}</td><td>${hvSt(x.sum)}</td></tr>`; }).join('');
    return `<section><h3>${esc(t('hv.ans.h'))}</h3><p class="small muted">${esc(t(C.length > 1 ? 'hv.ans.p' : 'hv.ans.un'))}</p><div class="scroll"><table class="calc hv"><thead><tr>${th('pn.v.date', 1)}${th('pn.v.fz', 1)}${th('pn.v.nis', 1)}${th('pn.v.z', 1)}${th('hv.ecart', 1)}${th('pn.v.st')}</tr></thead><tbody>${ans}</tbody></table></div></section>` +
      `<section><h3>${esc(t('hv.v.h', { date: fmtDate(m.cutoff) }))}</h3><p class="small muted">${esc(t('hv.v.p'))}</p>` +
      (ici ? `<div class="row hv-new"><input type="text" id="hv-note" maxlength="200" placeholder="${esc(t('hv.note'))}" aria-label="${esc(t('hv.note'))}"><button type="button" class="primary" data-hv="creer">${esc(t('hv.creer'))}</button></div>` : '') +
      (V.length ? `<div class="scroll"><table class="calc hv"><thead><tr>${th('hv.quand')}${th('hv.motif')}${th('pn.v.date', 1)}${th('pn.v.z', 1)}${th('pn.v.st')}<th></th></tr></thead><tbody>${V.map(v => `<tr><td class="dt">${esc(fmtDT(new Date(v.ts).toISOString()))}</td><td>${esc(t('hv.w.' + (HV_WHY.includes(v.why) ? v.why : 'manuel')))}${v.note ? `<br><bdi><b>${esc(v.note)}</b></bdi>` : ''}${v.by ? `<br><span class="small muted"><bdi>${esc(v.by)}</bdi></span>` : ''}</td><td class="dt"${lb('pn.v.date')}>${fmtDate(v.cutoff)}</td><td class="num"${lb('pn.v.z')}><b>${hvM((v.sum || {}).z, (v.sum || {}).cur)}</b></td><td>${hvSt(v.sum)}</td><td class="hv-a"><button type="button" data-hv="reprendre" data-ts="${v.ts}">${esc(t('hv.rep'))}</button><button type="button" class="link" data-hv="suppr" data-ts="${v.ts}">${esc(t('gd.sup'))}</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="small">${esc(t('hv.vide'))}</p>`) + '</section>';
  }
  function historique(id) {
    const m = PJ.list.find(x => x.id === id); if (!m) return; if (id === PJ.id && courant()) { flushNow(); const i = PJ.list.findIndex(x => x.id === id); PJ.list[i] = metaObj(); }
    const d = $('hv-dlg'); d.dataset.id = id; $('hv-title').textContent = t('hv.h', { name: nomDos(m) }); $('hv-body').innerHTML = hvCorps(id); if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  function bindVersions() {
    const d = $('hv-dlg'), encore = () => { $('hv-body').innerHTML = hvCorps(d.dataset.id); };
    $('hv-close').addEventListener('click', () => d.close());
    d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'hv-note') { e.preventDefault(); d.querySelector('[data-hv="creer"]').click(); } });
    d.addEventListener('click', async e => {
      if (e.target === d) { d.close(); return; }
      const b = e.target.closest('[data-hv]'); if (!b || b.disabled || occupe()) return; const a = b.dataset.hv, id = d.dataset.id;
      if (a === 'ouvrir') { if (await openProject(b.dataset.id)) { d.close(); goTab('simulation'); } }
      else if (a === 'creer') { b.disabled = true; const r = await versionner('manuel', $('hv-note').value.trim()); encore(); pjMsg(r === 'ko' ? 'gd.err' : 'hv.cree', r === 'ko'); }
      else if (a === 'reprendre') { b.disabled = true; d.close(); await hvReprendre(id, +b.dataset.ts); }
      else if (a === 'suppr') {
        const v = versionsDe(id).find(x => x.ts === +b.dataset.ts); if (!v) return;
        const r = await demander({ titre: t('hv.sup.t'), html: `<p>${esc(fmtDT(new Date(v.ts).toISOString()))} — ${esc(hvM((v.sum || {}).z, (v.sum || {}).cur))}</p><p>${esc(t('hv.sup.p'))}</p>`, choix: [{ id: 'non', t: t('gd.annuler') }, { id: 'oui', t: t('gd.sup'), cls: 'danger' }] });
        if (!r) return; const V = versionsDe(id).filter(x => x !== v); PJ.vers.set(id, V); hvEffacer(id, v, V); await hvFiche(id).catch(() => {}); encore();
      }
    });
  }

  /* ----- L'historique suit le dossier exporté ----- */
  async function hvExport(id) {
    const out = [], vd = [], cles = [];
    for (const v of versionsDe(id)) { try { const st = await DB.getV(id, v.ts); if (!st) continue; let di = -1; if (v.d) { di = cles.indexOf(v.d); if (di < 0) { const x = await DB.getV(id, v.d); if (!x) continue; di = vd.length; vd.push(x); cles.push(v.d); } } out.push({ ts: v.ts, why: v.why, note: v.note, by: v.by, cutoff: v.cutoff, file: v.file, sum: v.sum, sg: v.sg, di, state: st }); } catch (e) {} }
    return { vers: out, vdata: vd };
  }
  /* versions lues dans un fichier extérieur : contrôlées comme le dossier lui-même ; une version illisible est laissée de côté */
  function hvLire(o, nettoyer) {
    const L = [], D = Array.isArray(o.vdata) ? o.vdata : [], n = v => Number.isFinite(+v) && v != null ? +v : null;
    for (const v of Array.isArray(o.vers) ? o.vers.slice(-HV_MAX) : []) try {
      if (!v || !(v.ts > 0) || !Number.isInteger(v.di) || (v.di >= 0 && !packed(D[v.di]))) continue;
      const s = v.sum || {}, x = nettoyer(v.state, v.di < 0 ? o.data : D[v.di]);
      L.push({ di: v.di, state: x.state, v: { ts: Math.floor(v.ts), why: HV_WHY.includes(v.why) ? v.why : 'manuel', note: String(v.note || '').slice(0, 200), by: String(v.by || '').slice(0, 120), cutoff: x.state.cutoff, file: String(v.file || ''), sum: { fz: n(s.fz), nis: n(s.nis), z: n(s.z), cur: /^[A-Z]{3}$/.test(s.cur) ? s.cur : '', st: String(s.st || ''), n: n(s.n) || 0, as: !!s.as }, sg: String(v.sg || ''), d: '' } });
    } catch (e) {}
    return { L, D };
  }
  async function hvReposer(id, H) {
    if (!H || !H.L.length) return; const V = versionsDe(id).slice(), pre = 'i' + Date.now().toString(36), mis = new Set();
    for (const { v, di, state } of H.L) { if (V.some(x => x.ts === v.ts)) continue; try { if (di >= 0) { v.d = pre + di; if (!mis.has(di)) { await DB.putV(id, v.d, H.D[di]); mis.add(di); } } await DB.putV(id, v.ts, state); V.push(v); } catch (e) {} }
    V.sort((a, b) => a.ts - b.ts); PJ.vers.set(id, V); await hvFiche(id).catch(() => {});
  }
