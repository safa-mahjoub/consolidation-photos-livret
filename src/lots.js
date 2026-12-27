  /* ===================== Rapports de plusieurs dossiers =====================
     Pour les dossiers cochés dans « Mes dossiers » : un rapport client PDF par dossier, réunis en fichiers ZIP assez petits pour un e-mail, et un
     récapitulatif Excel. Chaque dossier est ouvert tel qu'il est enregistré : aucun point n'est tranché à la place de l'utilisateur. */
  const LOT = { run: null, parts: [], ko: [], ok: 0 }, LOT_MAX = 17e6, LOT_PDF = { scale: 1.6, q: 0.78 };
  const occupe = () => !!(PN.run || LOT.run);
  const lotSlug = s => String(s || 'dossier').normalize('NFC').replace(/[\\/:*?"<>|.\s\u0000-\u001f]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'dossier';
  const lotTri = ids => ids.map(id => PJ.list.find(m => m.id === id)).filter(Boolean).sort((a, b) => nomDos(a).localeCompare(nomDos(b), 'fr', { sensitivity: 'base', numeric: true }) || a.cutoff - b.cutoff);
  function renderLot() {
    const el = $('lot-box'); if (!el) return; const r = LOT.run; el.hidden = !r && !LOT.parts.length && !LOT.ko.length; if (el.hidden) { el.innerHTML = ''; return; }
    el.innerHTML = `<h3>${esc(t('lot.h'))}</h3>` + (r ? `<p><b>${esc(t('lot.run', { i: r.i, n: r.n }))}</b> <bdi>${esc(r.nom)}</bdi></p><progress max="${r.n}" value="${r.i - 1}"></progress><p class="small muted">${esc(t('pn.garder'))}</p><div class="row"><button type="button" data-lot="stop"${r.stop ? ' disabled' : ''}>${esc(t('lot.stop'))}</button></div>` :
      `<p>${esc(t('lot.fini', { n: LOT.ok, p: LOT.parts.length }))}</p>` + (LOT.parts.length ? `<ul class="pn-list">${LOT.parts.map((p, i) => `<li><span>${esc(p.name)} <span class="small muted">${esc(t('lot.part', { n: p.n, mo: numf(Math.max(0.1, Math.round(p.data.length / 1e5) / 10)) }))}</span></span><span><button type="button" class="primary" data-lot="part" data-i="${i}">${esc(t('lot.dl'))}</button></span></li>`).join('')}</ul>` : '') +
      (LOT.ko.length ? `<p class="error small">${esc(t('lot.ko', { list: LOT.ko.join(', ') }))}</p>` : '') + `<p class="small muted">${esc(t('lot.prov'))}</p>`);
  }
  const lotSave = (filename, data) => PJ.dl.save({ filename, data }).then(() => pjMsg('lot.enreg'), e => { if (!e || e.code !== 'declined') pjMsg(e && e.code === 'rate_limited' ? 'rp.wait' : 'rp.nosave', true); });
  async function lotRapports(ids) {
    const L = lotTri(ids); if (occupe() || !PJ.dl || !L.length) return;
    flushNow(); const avant = courant() ? PJ.id : null, pris = new Set(); let files = [], poids = 0;
    LOT.parts = []; LOT.ko = []; LOT.ok = 0; LOT.run = { i: 0, n: L.length, nom: '', stop: false }; figer(true); renderDos(); renderLot(); $('lot-box').scrollIntoView({ block: 'center' });
    const clore = () => { if (!files.length) return; LOT.parts.push({ name: `rapports-zakat-${iso(today())}-${LOT.parts.length + 1}.zip`, n: files.length, data: XLSXW.zip(files) }); files = []; poids = 0; };
    try {
      for (const m of L) {
        if (LOT.run.stop) break;
        LOT.run.i++; LOT.run.nom = nomDos(m); renderLot(); await attendre(20);
        try {
          if (!(await openProject(m.id)) || PJ.id !== m.id || S.empty || !S.res) throw new Error('ouverture');
          const pdf = new Uint8Array(await clientPdf(LOT_PDF)); let nom = `rapport-zakat-${lotSlug(nomDos(m))}-${iso(S.cutoff)}`; if (pris.has(nom)) { let k = 2; while (pris.has(nom + '-' + k)) k++; nom += '-' + k; } pris.add(nom);
          if (files.length && poids + pdf.length > LOT_MAX) clore();
          files.push([nom + '.pdf', pdf]); poids += pdf.length; LOT.ok++; await versionner('rapport');
        } catch (e) { LOT.ko.push(nomDos(m)); }
      }
      clore();
    } finally {
      LOT.run = null; figer(false);
      if (avant && PJ.id !== avant) await openProject(avant); else renderProjects();
      renderDos(); renderLot();
    }
  }
  /* récapitulatif : les chiffres enregistrés de chaque dossier, ce qui reste à trancher, et les clients qui n'ont pas pu être calculés */
  function lotRecap(ids) {
    const H = a => a.map(v => ({ v: t(v), s: 'h' })), L = lotTri(ids), B = v => ({ v, s: 'b' });
    const rows = [H(['pn.v.client', 'lot.c.siren', 'lot.c.act', 'pn.v.date', 'pn.v.fz', 'pn.v.nis', 'lot.c.att', 'lot.c.taux', 'pn.v.z', 'pn.v.st', 'lot.c.pts', 'lot.c.obs'])]; const tot = new Map();
    for (const m of L) {
      const r = m.sum, s = m.state || {}, mo = (s.p && s.p.moisActivite) || 0, obs = [];
      if (!r) obs.push(t('pn.v.ouvrir')); else { if (r.z == null) obs.push(t('r.nogold')); if (s.firstYear && !mo) obs.push(t('lot.o.an1')); if (!r.as) obs.push(t('pn.v.assoc')); if (r.z != null) tot.set(r.cur, ZAKAT.r2((tot.get(r.cur) || 0) + r.z)); }
      rows.push([nomDos(m), s.id || '', (s.metier && s.metier.lib) || '', { v: m.cutoff, s: 'd' }, r ? r.fz : null, r ? r.nis : null, r && r.nis != null ? t(r.fz >= r.nis ? 'lot.oui' : 'lot.non') : '', s.p && s.p.taux ? { v: s.p.taux * (mo ? mo / 12 : 1), s: 'p' } : null, r ? r.z : null, r && r.st ? t('fs.' + r.st) : '', r ? String(+r.n || 0) : '', { v: obs.join(' · '), s: 'w' }]);
    }
    for (const [c, v] of tot) rows.push([B(t('lot.total', { cur: c })), '', '', '', '', '', '', '', { v, s: 'bn' }]);
    rows.push([], [{ v: t('lot.prov'), s: 'b' }]);
    const out = [{ name: t('lot.recap'), rtl: S.lang === 'ar', cols: [34, 16, 34, 12, 16, 14, 12, 10, 14, 20, 10, 60], rows }], ko = [...PN.rows].filter(([, r]) => r.st === 'erreur');
    if (ko.length) out.push({ name: t('lot.nc'), rtl: S.lang === 'ar', cols: [40, 90], rows: [H(['pn.v.client', 'lot.c.why'])].concat(ko.map(([id, r]) => [(PN.list.find(c => c.id === id) || {}).nom || String(id), t('pn.e.' + r.err)])) });
    return XLSXW.build(out);
  }
  function bindLots() {
    $('tab-dossiers').addEventListener('click', e => {
      const b = e.target.closest('[data-lot]'); if (!b || b.disabled) return; const a = b.dataset.lot;
      if (a === 'stop' && LOT.run) { LOT.run.stop = true; renderLot(); return; }
      if (occupe()) return;
      if (a === 'pdf') lotRapports(selVisible());
      else if (a === 'xls') { let d = null; try { flushNow(); d = lotRecap(selVisible()); } catch (x) { pjMsg('rp.xlsx.fail', true); } if (d) lotSave(`recapitulatif-zakat-${iso(today())}.xlsx`, d); }
      else if (a === 'part') { const p = LOT.parts[+b.dataset.i]; if (p) lotSave(p.name, p.data); }
      else if (a === 'choisir') { VUE.q = ''; VUE.sel.clear(); for (const [, r] of PN.rows) if (r.st === 'fait' && isSaved(r.pj)) VUE.sel.add(r.pj); renderVue(); $('dos-vue').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    });
  }
