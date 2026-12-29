  /* ===================== Rapport client =====================
     Quatre temps, une question par titre : le montant et les points à confirmer ; le seuil ; les comptes retenus ; les choix et les exclusions.
     Mêmes chiffres que le rapport détaillé (S.res, S.syn, S.fia, dossiers) : rien n'est recalculé ici. Toujours sur fond blanc, à l'écran comme en PDF. */
  const CL_VARS = '--ink:#183742;--muted:#54666e;--line:#e2e6e3;--teal:#0b6b5e;--pale:#e6f3f0;--row:#f2f5f6;--gold:#dcb253;--dark:#183742';
  const CL_CSS = `.cl{${CL_VARS};box-sizing:border-box;background:#fff;color:var(--ink);max-width:760px;width:100%;margin-inline:auto;padding:clamp(18px,5vw,52px);border-radius:12px;font-size:15px;line-height:1.5;display:grid;gap:44px;min-width:0}
.cl *{box-sizing:border-box}.cl h2,.cl h3,.cl p,.cl figure,.cl ul{margin:0}.cl bdi{unicode-bidi:isolate}
.cl-top{display:flex;justify-content:space-between;align-items:center;gap:12px 24px;flex-wrap:wrap}.cl-top img{height:36px;width:auto;max-width:60%}.cl-top p{font-size:12px;font-weight:600;color:var(--muted);text-transform:uppercase;overflow-wrap:anywhere;margin-inline-start:auto}
.cl-sec{display:grid;gap:0;min-width:0}.cl-sec>*{min-width:0}
.cl-eye{color:var(--teal);font-weight:700;font-size:12.5px;text-transform:uppercase;padding-bottom:8px}.cl-sec h2{font-size:28px;line-height:1.2;font-weight:700;padding-bottom:16px;text-wrap:balance}
.cl-sec h3{font-size:20px;line-height:1.3;font-weight:700;padding:22px 0 6px}.cl-p{padding-bottom:10px;max-width:72ch}.cl-p.m{color:var(--muted)}.cl-p.s{font-size:13px;color:var(--muted)}.cl-p.t{color:var(--teal);font-weight:600}
.cl-hero{background:var(--dark);color:#fff;border-radius:14px;padding:18px 26px 22px;display:grid;gap:8px}.cl-hero b{font-size:19px;font-weight:600}.cl-hero div{display:flex;flex-wrap:wrap;gap:6px 20px;align-items:center;justify-content:space-between}
.cl-hero strong{font-size:46px;line-height:1.1;font-weight:700;overflow-wrap:anywhere}.cl-hero i{font-style:normal;color:#f0cf80;font-weight:700;font-size:13px;text-transform:uppercase}
.cl-l{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;padding:8px 20px;align-items:baseline}.cl-l b{font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}.cl-l.tot{background:var(--pale);border-radius:12px;font-weight:700}.cl-l.tot b{color:var(--teal);font-weight:700}
.cl-l small{display:block;color:var(--muted);font-size:12.5px;font-weight:400}
.cl-f{color:var(--teal);font-weight:700;font-size:19px;padding:8px 0 4px;overflow-wrap:anywhere}
.cl-pt{display:grid;grid-template-columns:34px minmax(0,1fr);gap:0 8px;padding:9px 0}.cl-pt>span{color:var(--teal);font-weight:700}.cl-pt b{font-weight:700}.cl-pt p{color:var(--muted);font-size:14px;overflow-wrap:anywhere}
.cl-bars{background:var(--pale);border-radius:14px;padding:16px 22px;display:grid;gap:6px;margin:6px 0 4px}.cl-bars>div{display:flex;justify-content:space-between;gap:12px;font-weight:600;flex-wrap:wrap}.cl-bars>span{display:block;height:12px;border-radius:6px;min-width:3px;margin-bottom:12px}.cl-bars>p{color:var(--teal);font-weight:700}
.cl-kv{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.7fr);gap:14px;padding:6px 12px;font-size:13.5px;border-radius:9px}.cl-kv:nth-child(even){background:var(--row)}.cl-kv span:first-child{color:var(--muted)}.cl-kv span{overflow-wrap:anywhere}.cl-kv a{color:var(--teal)}
.cl-tab{display:grid;padding:4px 0 10px}.cl-tr{display:grid;gap:12px;padding:6px 12px;font-size:13.5px;border-radius:12px;align-items:baseline}.cl-tr>*{min-width:0;overflow-wrap:anywhere}.cl-tr .n{text-align:end;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums;overflow-wrap:normal}
.cl-tr.th{color:var(--muted);font-size:11.5px;font-weight:600;text-transform:uppercase}.cl-tr.th .n{font-weight:600;white-space:normal}.cl-tr.z{background:var(--row)}.cl-tr.tot{background:var(--pale);font-weight:700}.cl-tr.tot .n{color:var(--teal);font-weight:700}.cl-tr .c,.cl-tr .w{color:var(--muted);font-size:12.5px}.cl-tr.tot+.cl-tr{margin-top:12px}
.cl-t4 .cl-tr{grid-template-columns:84px minmax(0,1.6fr) 112px minmax(0,1.15fr)}.cl-t2 .cl-tr{grid-template-columns:minmax(0,1fr) 140px}.cl-ta .cl-tr{grid-template-columns:minmax(0,1.6fr) 80px 120px 120px 120px}
    .cl-td .cl-tr{grid-template-columns:66px minmax(0,1.25fr) minmax(0,1.3fr) 98px 98px;font-size:12.5px;padding-block:5px}.cl-td .cl-tr.tot{grid-template-columns:66px minmax(0,1fr) 0 0 120px}
.cl-box{background:var(--dark);color:#fff;border-radius:14px;padding:14px 22px;display:grid;gap:12px;margin:12px 0 4px}.cl-box div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 16px;font-weight:600;font-size:14px}.cl-box div:last-child{font-size:16px;font-weight:700}
.cl-note{border-inline-start:4px solid var(--gold);background:#fcf6e4;border-radius:8px;padding:10px 14px;margin:10px 0;font-size:14px}
.cl-ul{padding-inline-start:18px;font-size:14px;color:var(--muted)}.cl-ul li{padding:2px 0;overflow-wrap:anywhere}
.cl .hw-chart{display:block;width:100%;height:auto}.cl .hint{font-size:12.5px;color:var(--muted)}.cl-ft{border-top:2px solid var(--gold);padding-top:10px;font-size:12px;color:var(--muted);display:flex;justify-content:space-between;gap:16px}
@media (max-width:560px){.cl-hero strong{font-size:34px}.cl-sec h2{font-size:23px}.cl-hero,.cl-box{padding-inline:16px}.cl-l{padding-inline:8px}.cl-t4 .cl-tr{grid-template-columns:62px minmax(0,1fr) 96px;gap:4px 8px;padding-inline:8px}.cl-t4 .cl-tr>:nth-child(4){grid-column:2/-1}.cl-t4 .cl-tr.th>:nth-child(4){display:none}.cl-t2 .cl-tr{grid-template-columns:minmax(0,1fr) auto}.cl-ta .cl-tr{grid-template-columns:minmax(0,1fr) auto}.cl-td .cl-tr{grid-template-columns:44px minmax(0,1fr) 84px 84px;gap:2px 6px;padding-inline:8px}.cl-td .cl-tr:not(.tot)>:nth-child(3){grid-column:2/-1;grid-row:2}.cl-td .cl-tr.th>:nth-child(3){display:none}.cl-td .cl-tr.tot{grid-template-columns:44px minmax(0,1fr) auto}.cl-td .cl-tr.tot>:nth-child(3),.cl-td .cl-tr.tot>:nth-child(4){display:none}.cl-ta .cl-tr.th{display:none}.cl-kv{grid-template-columns:minmax(0,1fr);gap:0}}`;
  /* page A4 du PDF : 760 pixels de large, en-tête et pied répétés */
  const CLP_W = 760, CLP_H = 1075, CLP_CSS = `.clp-host{position:fixed;left:-12000px;top:0;width:${CLP_W}px;font-family:var(--font)}.clp-host *{letter-spacing:0!important}.clp{height:${CLP_H}px;padding:38px 50px 28px!important;border-radius:0!important;display:flex!important;flex-direction:column;gap:0!important;max-width:none!important}.clp .cl-top{flex:none;height:38px;margin-bottom:20px;flex-wrap:nowrap}.clp-b{flex:1;min-height:0;overflow:hidden}.clp-b>.cl-sec+.cl-sec{padding-top:26px}.clp .cl-ft{flex:none;margin-top:12px}.clp .cl-l{padding-block:6px}.clp .cl-pt{padding:6px 0}.clp .cl-hero{padding:14px 24px 16px;gap:5px}.clp .cl-p{padding-bottom:8px}.clp *{font-variant-numeric:normal!important}.clp.sr .cl-tr{padding-block:4px}.clp.sr .cl-pt{padding:4px 0}.clp.sr h3{padding:15px 0 4px}.clp.sr .cl-tr.tot+.cl-tr{margin-top:8px}.clp.sr .cl-p{padding-bottom:6px}`;

  const CL_MAX = 12;
  const fmtLong = d => { try { return new Intl.DateTimeFormat(LOC[S.lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(utc(d)).replace(/^1 /, S.lang === 'fr' ? '1er ' : '1 ').replace(/ /g, '\u00a0'); } catch (e) { return fmtDate(d); } };
  const court = s => String(s).split(' — ')[0];
  const moins = v => v < -0.004 ? '– ' + money(-v) : money(v);
  /* incidence sur la zakât des réponses encore possibles à un dossier ouvert */
  function clEcart(d, e) { const row = S.cls.rows.find(q => q.key === d.key); if (!row) return null; const g = ARBITRAGE.plage(d, row, e, methP(), S.res), a = -zkDelta(-g.min), b = -zkDelta(-g.max); return { min: a, max: b, w: Math.max(Math.abs(g.min), Math.abs(g.max)) }; }
  function clTrait(x) {
    const e = x.via ? S.ap.etats.get(x.via) : null, d = x.via ? S.dos.find(q => q.id === x.via) : null;
    if (e && (e.st === 'todo' || e.st === 'reco')) return t('cr.t.conf');
    if (x.partie === 'reste' || (d && e && e.src === 'user' && !ZAKAT.CATS[x.cat].zak && Math.abs(e.retenu || 0) < 0.005 && (e.valeur != null || e.part != null))) return t('cr.t.zero');
    if (d && e && e.opt && e.src === 'user') return court(optLabel(d, e.opt.id));
    if (x.modifie) return t('or.man');
    if (x.cat === 'CP' && (x.tags || []).indexOf('cc') >= 0) return t('n.cc');
    if (x.cat === 'STK' && ['matiere', 'fourniture', 'depfour'].some(k => (x.tags || []).indexOf(k) >= 0)) return t('cr.t.STK.achat');
    return ZAKAT.CATS[x.cat].zak ? t('cr.t.' + x.cat) : t('cr.x.' + (NZ_WHY[x.cat] ? x.cat : 'NZ'));
  }
  /* traitement actuel d'un dossier, en clair : ce que le calcul retient, et pourquoi */
  const clDec = (d, e) => !e.opt ? t('cr.pt.non') : t('cr.pt.dec', { amount: money(e.retenu || 0), dec: d.type === 'caisse' && e.opt.id === 'conforme' ? t('cr.caisse') : court(optLabel(d, e.opt.id)) });
  function clInc(g) {
    if (!g) return ''; const a = Math.abs(g.min) > 0.004, b = Math.abs(g.max) > 0.004;
    return a && b ? ' ' + t('cr.inc.2', { min: money(-g.min), max: money(g.max) }) : a ? ' ' + t('cr.inc.min', { min: money(-g.min) }) : b ? ' ' + t('cr.inc.max', { max: money(g.max) }) : '';
  }
  function clRetr(x) {
    if (x.type !== 'dossier') return retrLabel(x);
    const d = S.dos.find(q => q.id === x.id), e = d && dosEtat(d), nom = (x.compte + ' ' + (x.lib || '')).trim(); if (!e || !e.opt) return retrLabel(x);
    return nom + ' — ' + (Math.abs(e.retenu || 0) < 0.005 ? t('cr.t.zero') : court(optLabel(d, e.opt.id)) + ', ' + t('cr.retenu', { amount: money(e.retenu) }));
  }
  function clientModel() {
    const r = S.res, p = S.p, f = S.ds, fia = S.fia, syn = S.syn, j = S.kind === 'journal', np = noPrice(), an = String(S.cutoff).slice(0, 4), date = fmtLong(S.cutoff);
    const m = { company: S.company.trim() || t('rp.noname'), date, secs: [], empty: S.empty, note: S.empty ? '' : t('cr.foot.' + fia.statut) + (S.sample ? ' ' + t('rp.sample') : '') };
    if (S.empty) { m.secs.push({ b: [{ p: t('rp.empty') }] }); return m; }
    const CP = ZAKAT.composition(S.rows, r), nis = money(r.nisab), fz = money(r.fczCorrigee), silver = p.baseNisab === 'argent', px = silver ? p.prixArgent : p.prixOr, gr = silver ? ZAKAT.NISAB_ARGENT : ZAKAT.NISAB_GRAMMES;
    /* points ouverts : dossiers du plus lourd au plus léger, puis retraitements d'ensemble */
    const ouv = S.dos.map(d => [d, dosEtat(d)]).filter(([, e]) => e.st === 'todo' || e.st === 'reco').map(([d, e]) => ({ d, e, g: clEcart(d, e) })).sort((a, b) => ((b.g && b.g.w) || 0) - ((a.g && a.g.w) || 0));
    const pts = ouv.map(({ d, e, g }) => ({ q: t('q.' + d.tx), x: t('cr.pt', { acc: d.compte + (d.lib ? ' ' + d.lib : ''), amount: money(d.montant) }) + ' ' + clDec(d, e) + clInc(g) }))
      .concat(checks().filter(c => c.st === 'todo').map(c => ({ q: c.title, x: c.body })));
    const A = r.associes, seul = A.length === 1, part = seul ? t('cr.un') : t('cr.plusieurs', { n: A.length });

    /* 1 */
    const b1 = [{ hero: { t: t('cr.h', { y: an }), v: money(r.zakatDue), tag: t('cr.tag.' + fia.statut), l: [part, np ? t('r.nogold') : !r.auDessus ? t('cr.sous') : pts.length ? t('cr.evol') : t('fs.' + fia.statut + '.d', { b: fia.bloquants, w: fia.reserves })] } },
      encours() ? { p: t('enc.rp', { date }), pad: 1 } : null,
      { h3: t('cr.how') }, { p: t('cr.how.p', { date }), cls: 'm' }].filter(Boolean);
    CP.groupes.forEach((g, i) => b1.push({ line: [t('cr.g.' + g.id), i ? sgn(g.total) : moins(g.total)] }));
    if (!CP.groupes.length) b1.push({ p: t('fz.none') });
    b1.push({ line: [t('cr.base'), moins(r.fczCorrigee)], tot: 1 });
    b1.push({ p: np ? t('nis.noprice') : r.auDessus ? t('cr.above', { gap: money(ZAKAT.r2(r.fczCorrigee - r.nisab)), nis }) : t('cr.below', { fz: moins(r.fczCorrigee), nis }), pad: 1 });
    if (r.auDessus && r.fczCorrigee > 0) b1.push({ formula: `${fz} × ${tauxLabel()}${r.quoteConcernee < 1 ? ' × ' + pctf(r.quoteConcernee * 100, 2) + ' %' : ''} = ${money(r.zakatDue)}` });
    if (r.auDessus && r.quoteConcernee < 1) b1.push({ p: t('cr.part', { pct: pctf(r.quoteConcernee * 100, 2) }), cls: 's' });
    if (!r.auDessus && A.some(a => a.zakatTotale > 0)) b1.push({ p: t('cr.below.assoc') });
    if (pts.length) { b1.push({ h3: t('cr.pts') }); pts.slice(0, 3).forEach((x, i) => b1.push({ pt: [i + 1, x.q, x.x] })); if (pts.length > 3) b1.push({ p: t('cr.pts.more', { n: pts.length - 3 }), cls: 's' }); }
    m.secs.push({ b: b1 });

    /* 2 */
    const b2 = [{ eye: t('cr.2') }, { h2: t(np ? 'cr.nis.na' : r.auDessus ? 'cr.nis.h' : 'cr.nis.ko') }, { p: t('cr.nis.p') }];
    if (!np) {
      const mx = Math.max(r.nisab, r.fczCorrigee, 1), k = r.fczCorrigee / r.nisab;
      b2.push({ bars: [[t('cr.bar.nis', { y: an }), nis, r.nisab / mx, 'var(--gold)'], [t('cr.bar.base', { date }), moins(r.fczCorrigee), Math.max(0, r.fczCorrigee / mx), 'var(--teal)']], note: r.auDessus ? t('cr.bar.up', { k: pctf(k, 2), gap: money(ZAKAT.r2(r.fczCorrigee - r.nisab)) }) : t('cr.bar.down', { gap: money(ZAKAT.r2(r.nisab - r.fczCorrigee)) }) });
      b2.push({ h3: t('cr.seuil.h', { nis }) }, { p: t(silver ? 'cr.seuil.ag' : 'cr.seuil.or', { g: numf(gr), px: money(px), nis }) });
    } else b2.push({ note: t('nis.noprice') });
    /* cours saisi à la main : sa source, son auteur et sa date restent dans le rapport détaillé, pas dans celui du client */
    if (pxInfo().src !== 'manuel') pxRows().slice(0, -3).forEach(x => b2.push({ kv: x }));
    b2.push({ h3: t('cr.ded.h') }, { p: t('cr.ded.p') });
    b2.push({ h3: t('cr.an.h') });
    b2.push({ p: t('cr.per', { du: fmtLong(perDu()), au: date, n: numf(perJours()) }) + ' ' + t('per.c.' + S.per.m, { h: perHij() || '—' }) + (perManque() ? ' ' + t('per.manque', { date: fmtLong(f.dmin) }) : '') + (j && S.cutoff < f.dmax ? ' ' + t('per.inter.c') : '') });
    if (j) {
      const v = hawlView();
      if (v.msg) b2.push({ p: v.msg }); else {
        const h = v.hw.h, ch = hawlChart(v, true);
        b2.push({ p: v.concl + (h ? ' ' + t('cr.min', { min: money(h.min), date: fmtLong(h.minDate) }) : '') });
        if (ch) b2.push({ html: `<figure class="hw-fig">${ch}<figcaption class="hint">${esc(t('cr.chart'))}</figcaption></figure>`, text: v.rows.map(x => '- ' + x.label + ' : ' + money0(x.v)) });
        if (v.vars.length) b2.push({ ul: v.vars.slice(0, 3).map(x => x.title + (x.warn ? '. ' + x.warn : '')) });
        b2.push({ p: t('cr.lim'), cls: 's' });
      }
    } else b2.push({ p: t('nis.y.balance') });
    b2.push({ p: S.p.moisActivite ? t('cr.rate.mois', { n: numf(S.p.moisActivite) }) : S.tauxPerso ? t('cr.rate.perso', { rate: tauxLabel(), just: S.tauxJust.trim() || t('rp.nojust') }) : t(p.taux === LUN ? 'cr.rate.lun' : 'cr.rate.sol', vSol()), cls: 't', pad: 1 });
    m.secs.push({ b: b2, page: 1 });

    /* 3 */
    const rows = [], cls = [];
    for (const g of CP.groupes) {
      let z = 0; const add = (a, c) => { rows.push(a); cls.push(c || (z++ % 2 ? '' : 'z')); };
      /* au-delà de douze comptes, les plus petits sont regroupés : le rapport détaillé les liste tous */
      const ls = g.lignes.filter(l => Math.abs(l.montant) >= 0.005 || l.livre).sort((a, b) => Math.abs(b.montant) - Math.abs(a.montant)), vus = ls.length > CL_MAX + 1 ? ls.slice(0, CL_MAX) : ls, reste = ls.slice(vus.length);
      for (const l of vus) add([l.row.compte, l.row.lib || '—', moins(g.id === 'DCT' ? -l.montant : l.montant), l.livre == null ? clTrait(l.row) : fzLivre(l)]);
      if (reste.length) { const v = ZAKAT.r2(reste.reduce((q, l) => q + l.montant, 0)); add(['', t('cr.reste', { n: reste.length }), moins(g.id === 'DCT' ? -v : v), t('cr.voir')]); }
      for (const a of g.ajouts) add(['', fzAjout(a), moins(g.id === 'DCT' ? -a.montant : a.montant), t(a.id === 'interetsCourus' || a.id === 'ratioTLT' || a.id === 'origine' ? 'fz.rule' : a.id === 'complementStocks' && S.arb.stockRule ? 'cr.t.marge' : 'cr.t.saisi')]);
      add(['', t('cr.s.' + g.id), moins(g.id === 'DCT' ? -g.total : g.total), ''], 'tot');
    }
    const plus = CP.groupes.filter(g => g.id !== 'DCT'), dct = CP.groupes.find(g => g.id === 'DCT'), sP = ZAKAT.r2(plus.reduce((s, g) => s + g.total, 0));
    const b3 = [{ eye: t('cr.3') }, { h2: t('cr.from', { fz: moins(r.fczCorrigee) }) }];
    if (rows.length) b3.push({ tab: { cls: 'cl-t4', head: [t('rp.col.account'), t('cr.c.poste'), t('rp.col.amount'), t('cr.c.trait')], n: 2, rows, rc: cls } });
    b3.push({ box: (plus.length > 1 ? [[t('cr.box.plus'), plus.map((g, i) => i ? sgn(g.total) : moins(g.total)).join(' ') + ' = ' + moins(sP)]] : []).concat([[t('cr.box.net'), dct ? `${moins(sP)} – ${money(-dct.total)} = ${moins(r.fczCorrigee)}` : moins(r.fczCorrigee)]]) });
    b3.push({ h3: t('cr.hyp.h') }, { p: t(methP().sansDettes ? 'cr.hyp.nodebt' : 'cr.hyp.p') + (r.origine ? ' ' + t('cr.hyp.ori', { amount: money(r.origine.nonDeduit) }) : '') + (CP.groupes.some(g => g.id === 'STK') ? '' : ' ' + t('cr.hyp.nostk')) + (metierTxt() && S.p.complementStocks > 0 ? ' ' + t('cr.hyp.metier', { x: metierTxt() }) : '') + (S.arb.stockRule && S.p.complementStocks > 0 ? ' ' + t('cr.hyp.stk', { achat: money(S.valo.achat), taux: pct(S.valo.taux, 2), val: money(S.valo.valeur) }) : '') + ' ' + (S.pl ? plSource() : t('cr.src', { file: S.name })) });
    m.secs.push({ b: b3, page: 1 });

    /* 4 */
    const R4 = [[t('sy.init'), moins(syn.initiale)]].concat(syn.retraitements.map(x => [clRetr(x), sgn(x.montant)]), [[t('cr.fin'), moins(syn.corrigee)]]);
    const b4 = [{ eye: t('cr.4') }, { h2: t('cr.choix') }];
    if (syn.retraitements.length) b4.push({ tab: { cls: 'cl-t2', head: [t('rp.as.item'), t('rp.col.amount')], n: 1, rows: R4, rc: R4.map((x, i) => i === R4.length - 1 ? 'tot' : i % 2 ? '' : 'z') } });
    else b4.push({ p: t('cr.choix.none') });
    if (syn.ouverts) b4.push({ p: t('rp.range', { min: money(syn.zMin), max: money(syn.zMax), n: syn.ouverts }) });
    if (pts.length > 3) { b4.push({ h3: t('cr.autres') }); pts.slice(3).forEach((x, i) => b4.push({ pt: [i + 4, x.q, x.x] })); }
    const own = new Set(['arbitrages']), rv = fia.controles.filter(c => (c.st === 'block' || c.st === 'warn') && !own.has(c.id)).map(c => t('fc.' + c.id + '.t') + ' : ' + fiaText(c));
    if (rv.length) b4.push({ h3: t('cr.res') }, { ul: rv });
    const out = S.rows.filter(x => Math.abs(x.solde) >= 0.005 && !ZAKAT.CATS[x.cat].zak && x.cat !== 'INT').sort((a, b) => Math.abs(b.solde) - Math.abs(a.solde)), vusO = out.length > CL_MAX + 3 ? out.slice(0, CL_MAX + 2) : out;
    if (out.length) b4.push({ h3: t('cr.out') }, { p: t('cr.out.p'), kn: 1 }, { tab: { cls: 'cl-t4', head: [t('rp.col.account'), t('cr.c.poste'), t('rp.col.balance'), t('cr.c.why')], n: 2, rows: vusO.map(x => [x.compte, x.lib || '—', money(Math.abs(x.solde)), clTrait(x)]), rc: vusO.map((x, i) => i % 2 ? '' : 'z') } });
    if (out.length > vusO.length) b4.push({ p: t('cr.reste', { n: out.length - vusO.length }) + ' — ' + t('cr.voir'), cls: 's' });
    m.secs.push({ b: b4, page: 1 });

    /* dettes : la grille du cabinet, avec les montants du dossier */
    { const gd = grilleRows(), R5 = gd.rows.concat([['', t('de.total'), '', '', money(gd.total)]]);
      m.secs.push({ b: [{ eye: t('cr.6') }, { h2: t('cr.det') }, { p: t('de.p') + (p.sansDettes ? ' ' + t('de.sans') : ''), kn: 1 }, { tab: { cls: 'cl-td', head: [t('rp.col.account'), t('de.c.nat'), t('de.c.ded'), t('de.c.bil'), t('de.c.mt')], n: [3, 4], rows: R5, rc: R5.map((x, i) => i === R5.length - 1 ? 'tot' : i % 2 ? '' : 'z') } }, { p: t('de.note'), cls: 's' }], page: 1 }); }

    /* 5 : seulement s'il y a quelque chose à répartir */
    if (!seul || S.paye > 0 || r.quoteConcernee < 1) {
      const sl = soldesAssoc();
      m.secs.push({ b: [{ eye: t('cr.5') }, { h2: t('cr.rep') }, { tab: { cls: 'cl-ta', head: [t('a.name'), t('a.pct'), t('a.share'), t('a.zshare'), t('pa.col.rest')], n: [1, 2, 3, 4], rows: A.map((a, i) => [nomAssoc(S.associes[i], i), pctf(a.pct, 2) + ' %', moins(a.part), a.concerne ? money(a.zakatPart) : t('a.notliable'), money(sl[i].solde)]), rc: A.map((a, i) => i % 2 ? '' : 'z') } }, { p: t('form.note.' + S.forme), cls: 'm' }], page: 1 });
    }
    return m;
  }
  const clRow = (T, cells, c) => `<div class="cl-tr ${c}">${cells.map((v, i) => `<span class="${(Array.isArray(T.n) ? T.n.includes(i) : T.n === i) ? 'n' : T.cls === 'cl-t4' ? (i === 0 ? 'c' : i === 3 ? 'w' : '') : ''}"><bdi>${esc(v)}</bdi></span>`).join('')}</div>`;
  function clBlock(b) {
    const p = b.pad ? ' style="padding-top:12px"' : '';
    if (b.eye) return `<p class="cl-eye" data-kn>${esc(b.eye)}</p>`;
    if (b.h2) return `<h2 data-kn>${esc(b.h2)}</h2>`; if (b.h3) return `<h3 data-kn>${esc(b.h3)}</h3>`;
    if (b.p) return `<p class="cl-p ${b.cls || ''}"${p}${b.kn ? ' data-kn' : ''}>${esc(b.p)}</p>`;
    if (b.hero) return `<div class="cl-hero"><b>${esc(b.hero.t)}</b><div><strong><bdi>${esc(b.hero.v)}</bdi></strong><i>${esc(b.hero.tag)}</i></div>${b.hero.l.map(x => `<p>${esc(x)}</p>`).join('')}</div>`;
    if (b.line) return `<div class="cl-l${b.tot ? ' tot' : ''}"><span>${esc(b.line[0])}</span><b><bdi>${esc(b.line[1])}</bdi></b></div>`;
    if (b.formula) return `<p class="cl-f"><bdi>${esc(b.formula)}</bdi></p>`;
    if (b.pt) return `<div class="cl-pt"><span>${esc(String(b.pt[0]).padStart(2, '0'))}</span><div><b>${esc(b.pt[1])}</b><p>${esc(b.pt[2])}</p></div></div>`;
    if (b.bars) return `<div class="cl-bars">${b.bars.map(([l, v, w, c]) => `<div><b>${esc(l)}</b><b><bdi>${esc(v)}</bdi></b></div><span style="width:${(w * 100).toFixed(1)}%;background:${c}"></span>`).join('')}<p>${esc(b.note)}</p></div>`;
    if (b.kv) return `<div class="cl-kv"><span>${esc(b.kv[0])}</span><span>${b.kv[2] ? `<a href="${esc(b.kv[1])}" target="_blank" rel="noopener noreferrer">${esc(b.kv[1])}</a>` : esc(b.kv[1])}</span></div>`;
    if (b.note) return `<p class="cl-note">${esc(b.note)}</p>`;
    if (b.ul) return `<ul class="cl-ul">${b.ul.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    if (b.box) return `<div class="cl-box">${b.box.map(([l, v]) => `<div><span>${esc(l)}</span><span><bdi>${esc(v)}</bdi></span></div>`).join('')}</div>`;
    if (b.tab) return `<div class="cl-tab ${b.tab.cls}">${clRow(b.tab, b.tab.head, 'th')}${b.tab.rows.map((r, i) => clRow(b.tab, r, b.tab.rc[i] || '')).join('')}</div>`;
    return b.html || '';
  }
  const clTop = m => { const logo = document.querySelector('header.top .logo'); return `<header class="cl-top">${logo ? `<img src="${logo.src}" alt="Binomial">` : ''}<p><bdi>${esc(m.company)}</bdi> / <bdi>${esc(m.date)}</bdi></p></header>`; };
  const clFoot = (m, i, n) => `<footer class="cl-ft"><span>${esc(m.note || t('foot'))}</span>${n ? `<b dir="ltr">${i} / ${n}</b>` : ''}</footer>`;
  const clientHTML = m => clTop(m) + m.secs.map(s => `<section class="cl-sec">${s.b.map(clBlock).join('')}</section>`).join('') + clFoot(m);
  function clientText(m) {
    const clean = s => String(s).replace(/[⁨⁩‏]/g, '').replace(/[  ]/g, ' '), L = [m.company + ' / ' + m.date];
    for (const s of m.secs) { L.push(''); for (const b of s.b) {
      if (b.hero) L.push(b.hero.t.toUpperCase(), b.hero.v + ' — ' + b.hero.tag, ...b.hero.l); else if (b.eye) L.push('', b.eye.toUpperCase()); else if (b.h2 || b.h3) L.push('', (b.h2 || b.h3)); else if (b.p || b.formula || b.note && !b.bars) L.push(b.p || b.formula || b.note);
      else if (b.line) L.push('  ' + b.line.join(' : ')); else if (b.pt) L.push(b.pt[0] + '. ' + b.pt[1], '   ' + b.pt[2]); else if (b.bars) L.push(...b.bars.map(x => '  ' + x[0] + ' : ' + x[1]), b.note); else if (b.kv) L.push('  ' + b.kv[0] + ' : ' + b.kv[1]);
      else if (b.ul) L.push(...b.ul.map(x => '- ' + x)); else if (b.box) L.push(...b.box.map(x => x.join(' : '))); else if (b.tab) L.push(b.tab.head.join(' | '), ...b.tab.rows.map(x => x.join(' | '))); else if (b.text) L.push(...b.text); } }
    L.push('', m.note, t('foot')); return L.map(clean).join('\n');
  }
  function clientFile() {
    const m = clientModel(), rtl = S.lang === 'ar';
    return `<!doctype html><html lang="${S.lang}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(t('rp.title'))} — ${esc(m.company)}</title><style>body{margin:0;padding:24px 12px;background:#f7f1d4;font-family:"Segoe UI",system-ui,-apple-system,"Noto Sans Arabic",Tahoma,sans-serif}${CL_CSS}@media print{body{background:#fff;padding:0}.cl{padding:0;max-width:none;display:block;-webkit-print-color-adjust:exact;print-color-adjust:exact}.cl-sec{padding-top:18px}.cl-sec+.cl-sec{break-before:page}.cl-sec>*,.cl-tr{break-inside:avoid}.cl-tab{break-inside:auto!important}h2,h3{break-after:avoid}@page{margin:14mm}}</style></head><body><main class="cl">${clientHTML(m)}</main></body></html>`;
  }
  /* Mise en pages : les blocs sont posés un par un ; ce qui dépasse passe à la page suivante. Un titre suit toujours son texte, un tableau se coupe entre deux lignes en répétant son en-tête,
     et une nouvelle partie ouvre une page sauf si la page en cours est peu remplie et que son début y tient. */
  /* dernière page presque vide : même contenu, interlignes un peu plus serrés, si cela suffit à l'absorber */
  function clientPages(m, host) {
    const A = clPose(m, host, ''), b = A[A.length - 1].querySelector('.clp-b'), l = b.lastElementChild;
    if (A.length < 2 || !l || l.getBoundingClientRect().bottom - b.getBoundingClientRect().top > b.getBoundingClientRect().height * 0.3) return A;
    const B = clPose(m, host, ' sr'), [garde, ote] = B.length < A.length ? [B, A] : [A, B]; ote.forEach(x => x.remove()); return garde;
  }
  function clPose(m, host, serre) {
    const pages = []; let body, sec;
    const ouvre = () => { const pg = document.createElement('div'); pg.className = 'cl clp' + serre; pg.innerHTML = clTop(m) + '<div class="clp-b"></div>' + clFoot(m, 1, 1); host.appendChild(pg); pages.push(pg); body = pg.querySelector('.clp-b'); };
    const partie = () => { sec = document.createElement('section'); sec.className = 'cl-sec'; body.appendChild(sec); };
    const deborde = () => body.lastElementChild && body.lastElementChild.getBoundingClientRect().bottom > body.getBoundingClientRect().bottom + 0.5;
    const rempli = () => body.lastElementChild ? (body.lastElementChild.getBoundingClientRect().bottom - body.getBoundingClientRect().top) / body.getBoundingClientRect().height : 0;
    const vide = () => body.children.length === 1 && !sec.children.length;
    const suivante = () => { /* les titres restés seuls en bas de page partent avec leur texte */
      const kn = []; while (sec.lastElementChild && sec.lastElementChild.hasAttribute('data-kn')) { kn.unshift(sec.lastElementChild); sec.lastElementChild.remove(); }
      if (!sec.children.length) sec.remove(); ouvre(); partie(); kn.forEach(x => sec.appendChild(x)); };
    ouvre();
    for (const s of m.secs) {
      if (body.children.length && (s.page && rempli() > 0.5)) ouvre();
      partie();
      const src = document.createElement('div'); src.innerHTML = s.b.map(clBlock).join('');
      for (const el of [...src.children]) {
        if (!el.classList.contains('cl-tab')) { sec.appendChild(el); if (deborde()) { el.remove(); if (!vide()) suivante(); sec.appendChild(el); } continue; }
        const lignes = [...el.children], th = lignes.shift(); let tab = null;
        const table = () => { tab = el.cloneNode(false); tab.appendChild(th.cloneNode(true)); sec.appendChild(tab); };
        table();
        lignes.forEach((l, i) => {
          tab.appendChild(l); if (!deborde()) return;
          l.remove(); const suite = [l];
          if (l.classList.contains('tot') && tab.children.length > 2) { suite.unshift(tab.lastElementChild); tab.lastElementChild.remove(); }     /* un total ne part pas seul */
          if (tab.children.length < 2) tab.remove(); suivante(); table(); suite.forEach(x => tab.appendChild(x));
        });
      }
    }
    { const w = document.createTreeWalker(host, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.data.includes('\u202f')) w.currentNode.data = w.currentNode.data.replace(/\u202f/g, '\u00a0'); }
    pages.forEach((pg, i) => { pg.querySelector('.cl-ft').outerHTML = clFoot(m, i + 1, pages.length); });
    return pages;
  }
  async function clientPdf(opt) {      /* opt : image plus légère pour un envoi groupé */
    await ensurePdf();
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
    const host = document.createElement('div'); host.className = 'clp-host'; host.dir = S.lang === 'ar' ? 'rtl' : 'ltr'; document.body.appendChild(host);
    try {
      const pages = clientPages(clientModel(), host), doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
      await Promise.all([...host.querySelectorAll('img')].map(i => i.complete ? null : new Promise(r => { i.onload = i.onerror = r; })));
      for (let i = 0; i < pages.length; i++) {
        const c = await window.html2canvas(pages[i], { scale: (opt && opt.scale) || 2.4, backgroundColor: '#ffffff', logging: false, windowWidth: CLP_W, ignoreElements: el => el.id === 'app' || el.id === 'drawer' || el.id === 'drawer-bg' || el.tagName === 'SCRIPT' });
        if (i) doc.addPage(); doc.addImage(c.toDataURL('image/jpeg', (opt && opt.q) || 0.93), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      }
      return doc.output('arraybuffer');
    } finally { host.remove(); }
  }
