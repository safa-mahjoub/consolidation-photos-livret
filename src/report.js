  /* ===================== Rapport =====================
     Un seul modèle (sections faites de blocs : paragraphes, tableaux, listes, indicateurs) sert aux quatre sorties : page, fichier HTML, texte, PDF.
     L'export Excel reprend les mêmes chiffres en vrais nombres. Rien n'est calculé ici : tout vient de S.res, S.syn, S.fia et des dossiers. */
  const RP_CSS = `.report{box-sizing:border-box;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:clamp(16px,4vw,40px);display:grid;gap:22px;max-width:900px;width:100%;margin-inline:auto;min-width:0}
.report *{box-sizing:border-box}.report h2,.report h3,.report h4,.report p,.report figure{margin:0}
.rp-head{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:flex-start;justify-content:space-between;border-bottom:3px solid var(--gold);padding-bottom:14px}
.rp-head h2{font-size:1.45rem;line-height:1.2}.rp-co{font-size:1.15rem;font-weight:600;overflow-wrap:anywhere}.rp-meta{color:var(--muted);font-size:.86rem}
.rp-card{border:1px solid var(--line);border-inline-start:4px solid var(--line);border-radius:8px;padding:10px 12px;display:grid;gap:6px;break-inside:avoid}.rp-card + .rp-card{margin-top:8px}
.rp-card.todo{border-inline-start-color:var(--bad)}.rp-card.reco{border-inline-start-color:var(--gold)}.rp-card.fait,.rp-card.manuel,.rp-card.auto{border-inline-start-color:var(--ok)}
.rp-card-h{display:flex;gap:8px 12px;justify-content:space-between;align-items:baseline;flex-wrap:wrap}.rp-card-h b{overflow-wrap:anywhere}.rp-card-s{color:var(--muted);font-size:.82rem}
.rp-tag{font-size:.7rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase;border:1px solid var(--line);border-radius:999px;padding:1px 8px;white-space:nowrap}
.rp-facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.rp-facts div{display:grid;gap:1px;min-width:0}.rp-facts span,.rp-card-l span{color:var(--muted);font-size:.74rem;text-transform:uppercase;letter-spacing:.04em}
.rp-facts b{font-family:var(--mono);font-weight:500;font-size:.9rem;overflow-wrap:anywhere}.rp-card-l{font-size:.9rem;overflow-wrap:anywhere}
@media (max-width:560px){.rp-facts{grid-template-columns:1fr}}
.report td{overflow-wrap:break-word}.report table.hist td:nth-child(3){white-space:nowrap}.report table.hist td:nth-child(4){min-width:120px}.report table.hist td{font-size:.82rem}.report a{overflow-wrap:anywhere;word-break:break-all}
.rp-logo{height:44px;width:auto;max-width:100%;background:var(--logo-bg);padding:var(--logo-pad);border-radius:8px;box-sizing:content-box}
.rp-status{border:2px solid var(--line-strong);border-radius:8px;padding:10px 14px;display:grid;gap:2px}.rp-status b{font-size:1.05rem}.rp-status span{font-size:.88rem}
.rp-status.vert{border-color:var(--ok);background:var(--ok-bg);color:var(--ok)}.rp-status.orange{border-color:var(--warn);background:var(--warn-bg);color:var(--warn)}.rp-status.rouge{border-color:var(--bad);background:var(--bad-bg);color:var(--bad)}
.rp-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
.rp-kpi{border:1px solid var(--line);border-radius:8px;padding:10px 12px;display:grid;gap:2px;min-width:0;align-content:start}.rp-kpi span{font-size:.74rem;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);font-weight:600}
.rp-kpi b{font-size:1.08rem;font-weight:600;overflow-wrap:anywhere}.rp-kpi.main{border-color:var(--gold);border-width:2px;grid-column:1/-1}.rp-kpi.main b{font-size:1.7rem}
.rp-sec{display:grid;gap:8px;min-width:0}.rp-sec h3{font-size:1.05rem;border-bottom:2px solid var(--gold);padding-bottom:4px}.rp-sec h4{margin:8px 0 0;font-size:.92rem}
.rp-scroll{overflow-x:auto}.report table{width:100%;border-collapse:collapse;font-size:.9rem}.report table.wide{font-size:.8rem}.report table.wide td{overflow-wrap:anywhere}.report table.cmp5 td:first-child{overflow-wrap:normal;width:17%}
.report th,.report td{padding:5px 8px;border-top:1px solid var(--line);text-align:start;vertical-align:top}.report tr:first-child>*{border-top:0}
.report th{font-size:.72rem;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);font-weight:600}.report th.n{white-space:normal}
.report .n{text-align:end;font-family:var(--mono);font-variant-numeric:tabular-nums;white-space:nowrap}.report td.k{color:var(--muted);width:42%}.report td.sg{width:1.4em;text-align:center;color:var(--muted);padding-inline:4px 0}
.report .src{display:block;font-size:.76rem;color:var(--muted)}.report tr.tot td{background:var(--total);font-weight:600}.report tr.fin td{background:var(--final);color:var(--final-ink);font-weight:600}.report tr.fin .src{color:var(--final-ink)}
.report tr.todo td:first-child{border-inline-start:3px solid var(--bad)}.report tr.reco td:first-child{border-inline-start:3px solid var(--warn)}.report a{color:inherit;overflow-wrap:anywhere}
.rp-warn{background:var(--warn-bg);color:var(--warn);padding:8px 12px;border-radius:8px;font-size:.9rem}.rp-list{margin:0;padding-inline-start:1.2em;display:grid;gap:4px;font-size:.9rem}
.rp-formula{font-family:var(--mono);font-size:.85rem;background:var(--info-bg);padding:8px 12px;border-radius:8px}.rp-foot{font-size:.82rem;color:var(--muted);border-top:1px solid var(--line-strong);padding-top:12px}
.rp-sec > *{min-width:0}.report .lic{min-width:0;width:100%}.report .lic td:last-child{white-space:normal}.report .hw-var td:first-child{white-space:normal}.report .hw-var th{white-space:normal}.report .hw-var td:last-child{min-width:130px;font-size:.8rem}.report .hw-var td,.report .hw-var th{padding-inline:5px}.report .hw-chart{display:block;background:#fff;border-radius:8px;width:100%;max-width:100%;height:auto}.report .hw-fig{display:grid;gap:4px}.report .hint,.report .small{font-size:.82rem;color:var(--muted)}.report .tag{display:inline-block;font-size:.7rem;font-weight:600;padding:1px 6px;border-radius:99px;background:var(--warn-bg);color:var(--warn)}
.report .tag.ok{background:var(--ok-bg);color:var(--ok)}.report .tag.info{background:var(--info-bg);color:var(--muted)}.report .error{background:var(--warn-bg);color:var(--warn);padding:6px 10px;border-radius:8px}.report .lim{margin:0;padding-inline-start:1.2em}.report .nis-v{font-weight:600}
.report table.sc-m{font-size:.74rem}.report table.sc-m td{overflow-wrap:normal}.report table.sc-m td,.report table.sc-m th{padding-inline:4px}.report table.calc{font-size:.86rem}.report table.calc .amt{text-align:end}.report .num{font-family:var(--mono);font-variant-numeric:tabular-nums}`;
  const RP_VARS = '--surface:#fff;--ink:#183742;--muted:#556b74;--line:#e2e6e3;--line-strong:#b9c5c8;--gold:#dcb253;--total:#bed6ed;--final:#dcb253;--final-ink:#183742;--warn:#6b4f00;--warn-bg:#f6e6ba;--ok:#17694a;--ok-bg:#e0f1e8;--bad:#8c2f1b;--bad-bg:#f8e1da;--info-bg:#e4eef8;--logo-bg:transparent;--logo-pad:0;--series:#1a6aa6;--nis-line:#9a7416';
  /* feuille hors écran qui sert à fabriquer le PDF : thème clair, largeur fixe, pas d'espacement de lettres (il casserait les ligatures arabes) */
  const PDF_W = 760, PDF_CSS = `.pdf-host{${RP_VARS};position:fixed;left:-12000px;top:0;width:${PDF_W}px;background:#fff;color:#183742;font:15px/1.5 var(--font)}.pdf-host .report{border:0;border-radius:0;padding:0;max-width:none}.pdf-host *{letter-spacing:0!important}.pdf-host .rp-scroll,.pdf-host .scroll{overflow:visible}`;
  const RP_FILE_CSS = `:root{${RP_VARS};--mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace}
body{margin:0;padding:24px 16px;background:#f7f1d4;color:#183742;font:15px/1.5 "Segoe UI",system-ui,-apple-system,"Noto Sans Arabic",Tahoma,sans-serif}
@media print{body{background:#fff;padding:0}.rp-scroll{overflow:visible}.report{border:0;border-radius:0;padding:0;max-width:none}.rp-sec>*,.rp-kpi,tr,figure{break-inside:avoid}.rp-page{break-before:page}@page{margin:16mm}}`;

  const NZ_WHY = { IMM: 'ex.IMM', IMF: 'ex.IMF', NZ: 'ex.NZ', DLT: 'ex.DLT', CP: 'ex.CP', INT: 'ex.INT' };
  function retrLabel(x) {
    if (x.type === 'dossier' || x.type === 'manuel') { const d = S.dos.find(q => q.id === x.id); return x.compte + ' ' + (x.lib || '') + ' — ' + (d ? decText(d, dosEtat(d)) : t('rc.manuel', { cat: t('cat.' + x.cat) })); }
    return t('rc.' + x.label);
  }
  /* incidence d'un écart d'assiette sur la zakât retenue */
  const zkDelta = dv => ZAKAT.r2(S.res.zakatDue - ZAKAT.zakatPour(ZAKAT.r2(S.res.fczCorrigee - dv), S.res));
  function rowOrigin(r) {
    const d = r.via ? S.dos.find(q => q.id === r.via) : null, e = d ? dosEtat(d) : null;
    if (d && e && e.src === 'user') return t('or.arb', { x: optLabel(d, e.opt.id) + (r.partie ? ' (' + t('or.' + r.partie) + ')' : '') });
    if (d && e && e.src === 'auto' && r.partie) return t('or.auto', { x: optLabel(d, e.opt.id) + ' (' + t('or.' + r.partie) + ')' });
    if (r.modifie) return t('or.man');
    if (r.cat === 'NZ' && r.regle && r.regle !== 'NZ') { const q = Object.assign({}, r, { defCat: r.regle }); if ((r.tags || []).indexOf('regula') >= 0) return t('n.prepaye'); if (RULES.retenueClient(q)) return t('n.reten'); if ((r.tags || []).indexOf('depstock') >= 0 || RULES.depTitres(q)) return t('n.depaa'); }
    if (r.inconnu) return t('d.unknown');
    for (const tg of r.tags || []) { const n = NOTES[tg]; if (n && n[1] === r.cat) return t(n[0]); if (n && n[3] === r.cat) return t(n[2]); }
    return ZAKAT.CATS[r.cat].zak ? t('or.plan') : t(NZ_WHY[r.cat] || 'ex.NZ');
  }
  function reportModel() {
    const r = S.res, p = S.p, f = S.ds, j = S.kind === 'journal', h = hijri(S.cutoff), np = noPrice(), silver = p.baseNisab === 'argent', L = checks(), fia = S.fia, syn = S.syn, M = RULES.methode(S.meth), P = methP();
    const et = S.dos.map(d => [d, dosEtat(d)]), nR = et.filter(x => x[1].st === 'todo').length, nO = et.filter(x => x[1].st === 'reco').length, todo = L.filter(c => c.st === 'todo').length;
    const N = (n, s) => [n, s || 'n'], T = s => [s, ''], secs = [];
    const sec = (title, blocks, page) => secs.push({ title, blocks: blocks.filter(Boolean), page: !!page });
    const model = { company: S.company.trim(), id: S.id, by: S.by.trim(), date: fmtDate(today()), sample: S.sample, empty: S.empty, statut: fia.statut, secs,
      warns: [S.sample ? t('rp.sample') : '', S.empty ? t('rp.empty') : ''].filter(Boolean) };
    if (S.empty) return model;

    /* 1 — synthèse dirigeant */
    const res = fia.controles.filter(c => c.st === 'block' || c.st === 'warn').map(c => t('fc.' + c.id + '.t') + ' — ' + fiaText(c));
    sec(t('rp.s.summary'), [
      { kpis: [[t('r.due'), money(r.zakatDue), 1], [t('r.fz'), money(r.fczCorrigee)], [t('sc.per'), t('sc.per.v', { du: fmtDate(perDu()), au: fmtDate(S.cutoff) }) + ' — ' + t('per.n.' + S.per.m)],
        [t(silver ? 'sc.px.ag' : 'sc.px.or'), np ? t('r.nogold') : money(silver ? p.prixArgent : p.prixOr) + pxNote()], [t('r.nisab'), np ? t('r.nogold') : money(r.nisab) + ' — ' + t(r.auDessus ? 'r.above' : 'r.below')], [t('rp.k.rate'), tauxLabel()],
        [t('rp.k.date'), fmtDate(S.cutoff) + (h ? ' · ' + h : '')], [t('rp.k.status'), t('fs.' + fia.statut)], [t('rp.k.open'), numf(nR + nO + todo)]] },
      { p: $('res-sub').textContent },
      encours() ? { p: t('enc.rp', { date: fmtDate(S.cutoff) }) } : null,
      syn && syn.ouverts ? { p: t('rp.range', { min: money(syn.zMin), max: money(syn.zMax), n: syn.ouverts }) } : null,
      { h4: t('rp.res.h') }, res.length ? { list: res } : { p: t('rp.res.none') }
    ]);

    /* 2 — détermination de l'assiette */
    const cnt = c => S.rows.filter(x => x.cat === c && Math.abs(x.solde) >= 0.005).length;
    const act = ['LIQ', 'TIT', 'CRE', 'STK', 'TLT'].filter(c => cnt(c) || r.t[c] || (c === 'STK' && r.stockCorr) || (c === 'LIQ' && r.ajLiq) || (c === 'CRE' && r.ajCre)).map(c => [t('cat.' + c), numf(cnt(c)), money(r.t[c]), money(c === 'LIQ' ? ZAKAT.r2(r.t.LIQ + r.ajLiq) : c === 'CRE' ? ZAKAT.r2(r.t.CRE + r.ajCre) : c === 'TIT' ? r.titresCT : c === 'TLT' ? r.titresLT : c === 'STK' ? ZAKAT.r2(r.t.STK + r.stockCorr) : r.t[c]) + (c === 'TLT' ? ' — ' + pct(p.ratioTitresLT, 0) : '')]);
    const det = [[t('cat.DCT') + (r.t.INT ? ' ' + t('l.src.accr', { amount: money(r.t.INT) }) : ''), numf(cnt('DCT') + cnt('INT')), money(r.t.DCT + r.t.INT), P.sansDettes ? t('rp.as.nodebt') : money(r.dctBilan)]];
    if (p.partCT) det.push([t('l.ct'), '', '', P.sansDettes ? t('rp.as.nodebt') : money(p.partCT)]);
    if (r.p.aj && r.p.aj.det) det.push([t('rc.ajdet'), '', '', P.sansDettes ? t('rp.as.nodebt') : money(r.p.aj.det)]);
    if (r.origine && r.origine.nonDeduit) det.push([t('rc.origine'), '', '', '– ' + money(r.origine.nonDeduit)]);
    const exc = ZAKAT.ORDER.filter(c => !ZAKAT.CATS[c].zak && c !== 'INT' && cnt(c)).map(c => [t('cat.' + c), numf(cnt(c)), money(ZAKAT.r2(S.rows.reduce((s, x) => s + (x.cat === c ? Math.abs(x.solde) : 0), 0))), t(NZ_WHY[c] || 'ex.NZ')]);
    const stq = stkActif() ? (q => ({ c: stkActif(), rows: q.lignes.filter(l => l.corrige).map(l => [l.compte + ' ' + (l.lib || ''), money(l.livre), money(l.reel), Math.abs(l.ecart) < 0.005 ? '—' : sgn(l.ecart)]).concat(q.hors ? [[t('stk.hors'), '—', money(q.hors), sgn(q.hors)]] : [], [[t('stk.total'), money(q.livre), money(q.reel), Math.abs(q.corr) < 0.005 ? '—' : sgn(q.corr)]]) }))(stkData()) : null;
    const ajR = r.p.aj ? [['ajliq', r.p.aj.liq], ['ajcre', r.p.aj.cre], ['ajdet', r.p.aj.det]].filter(x => x[1]).map(([k, v]) => [t('rc.' + k), v < 0 ? sgn(v) : money(v)]) : null;
    const pass = [[t('sy.init'), money(syn.initiale)]].concat(syn.retraitements.map(x => [retrLabel(x), sgn(x.montant)]), [[t('sy.corr'), money(syn.corrigee)]]);
    sec(t('rp.s.base'), [
      { h4: t('rp.as.in') }, { head: [T(t('rp.col.cat')), N(t('rp.col.n')), N(t('rp.as.book')), N(t('rp.as.kept'))], rows: act },
      stq ? { h4: t('stk.h') } : null, stq ? { head: [T(t('rp.col.account')), N(t('stk.c.book')), N(t('stk.c.real')), N(t('stk.c.gap'))], rows: stq.rows } : null,
      stq ? { p: t('stk.rp', { base: t('stk.base.' + (stq.c.base || 'cout')), just: (stq.c.just || '').trim() || t('rp.nojust') }), cls: 'small' } : null,
      ajR ? { h4: t('enc.aj.h', { date: fmtDate(S.cutoff) }) } : null, ajR ? { head: [T(t('rp.as.item')), N(t('rp.col.amount'))], rows: ajR } : null, ajR ? { p: t('rp.arb.col.just') + ' : ' + ((r.p.aj.just || '').trim() || t('rp.nojust')), cls: 'small' } : null,
      { h4: t('rp.as.debts') }, { head: [T(t('rp.col.cat')), N(t('rp.col.n')), N(t('rp.as.book')), N(t('rp.as.ded'))], rows: det },
      exc.length ? { h4: t('rp.as.out') } : null, exc.length ? { head: [T(t('rp.col.cat')), N(t('rp.col.n')), N(t('rp.col.amount')), T(t('rp.as.why'))], rows: exc } : null,
      { h4: t('rp.as.pass') }, { head: [T(t('rp.as.item')), N(t('rp.col.amount'))], rows: pass, rowCls: pass.map((x, i) => i === pass.length - 1 ? 'tot' : '') },
      syn.retraitements.length ? null : { p: t('rp.as.nopass'), cls: 'small' },
      { h4: t('rp.s.calc') }, { calc: calcRows() }
    ], true);

    /* 3 — arbitrages et décisions */
    const shown = et.filter(([d, e]) => d.level !== 'V' || e.st === 'fait' || e.st === 'manuel'), autos = et.length - shown.length;
    const rowsA = shown.map(([d, e]) => {
      const u = S.dec[d.id] || {}, x = syn.retraitements.find(q => q.id === d.id), row = S.cls.rows.find(q => q.key === d.key);
      let inc;
      if (e.st === 'todo' || e.st === 'reco') { const g = ARBITRAGE.plage(d, row, e, P, r), a = -zkDelta(-g.min), b = -zkDelta(-g.max); inc = Math.abs(a) < 0.005 && Math.abs(b) < 0.005 ? t('rp.inc.none') : t('rp.inc.range', { min: sgn(a), max: sgn(b) }); }
      else inc = x ? sgn(zkDelta(x.montant)) : t('rp.inc.none');
      return { cls: e.st, title: d.compte + ' ' + (d.lib || ''), sub: t('dt.' + d.tx), tag: t('ds.' + e.st),
        facts: [[t('rp.as.book'), money(d.montant) + ' ' + t(d.side === 'D' ? 'ds.debit' : 'ds.credit')], [t('rp.as.kept'), money(e.retenu || 0)], [t('rp.arb.col.inc'), inc]],
        lines: [[t(e.st === 'todo' || e.st === 'reco' ? 'rp.arb.col.prov' : 'rp.arb.col.dec'), decText(d, e)], [t('rp.arb.col.just'), (u.just || '').trim() || (e.st === 'fait' ? t('rp.nojust') : '—')]] };
    });
    const BASE = { stock: S.det.stockVente, ct: S.det.emprunts, intpaid: S.det.interetsCharges, tlt: S.det.titresLT, tit: S.det.titresCT, depcre: S.det.depCreances, gains: S.det.plusValuesTitres };
    const baseOf = c => c.id in BASE ? money(BASE[c.id]) : !RECL[c.id] ? '—' : money(c.id === 'suspense' ? reclNet(reclRows(c.id)) : Math.abs(reclNet(reclRows(c.id))));
    const arb = L.filter(c => c.arb).map(c => [c.title, baseOf(c), decision(c) || t('rp.arb.pending'), stLabel(c)]);
    const corr = [['c.stock', p.complementStocks], ['c.unsold', p.stocksInvendus], ['c.lost', p.creancesPerdues], ['c.ct', p.partCT], ['c.intpay', p.interetsAutres], ['c.intrec', p.interetsRecus], ['c.vtit', p.valeurTIT], ['c.vtlt', p.valeurTLT]]
      .filter(x => x[1]).map(([k, v]) => [t(k), money(v)]);
    if (S.det.titresLT || p.valeurTLT != null) corr.push([t('c.ratio'), pct(p.ratioTitresLT, 0)]);
    if (p.moisActivite) corr.push([t('p.months'), numf(p.moisActivite)]);
    if (S.loan) corr.push([t('ln.h'), t('ln.sum', { c12: money(S.loan.capital12), lt: money(S.loan.capitalApres), n: S.loan.n })]);
    sec(t('rp.s.arb'), [
      { p: t('rp.arb.sum2', { a: et.filter(x => x[1].st === 'fait' || x[1].st === 'manuel').length, r: nR, o: nO, v: autos }) },
      rowsA.length ? { cards: rowsA } : { p: t('ds.none') },
      { h4: t('rp.arb.global') }, arb.length ? { head: [T(t('rp.arb.col.item')), N(t('rp.arb.col.base')), T(t('rp.arb.col.dec')), T(t('rp.arb.col.st'))], rows: arb, rowCls: L.filter(c => c.arb).map(c => c.st === 'todo' ? 'todo' : '') } : { p: t('rp.arb.none') },
      corr.length ? { h4: t('rp.s.corr') } : null, corr.length ? { kv: corr } : null
    ], true);

    /* 4 — seuil et année lunaire */
    const nd = nisabData(), hv = hawlView();
    const pxr = pxRows(), CP = ZAKAT.composition(S.rows, r), nega = v => v < 0 ? sgn(v) : money(v);
    /* période : ce que couvre le fichier, puis ce qui est suivi jusqu'à la date du calcul */
    const per = j ? [[t('sc.per.file'), t('sc.per.v', { du: fmtDate(f.dmin), au: fmtDate(f.dmax) })], [t('sc.per.suivi'), t('sc.per.v', { du: fmtDate(perSuiviDu()), au: fmtDate(S.cutoff) }) + ' — ' + t('sc.per.j', { n: ANALYSE.jours(perSuiviDu(), S.cutoff) + 1 })]] : [[t('sc.per.file'), t('sc.per.b', { date: fmtDate(S.cutoff) })]];
    per.unshift([t('per.t'), perTxt()]); if (perHij()) per.splice(1, 0, [t('per.hij'), perHij()]);
    per.push([t('rp.k.date'), fmtDate(S.cutoff) + (h ? ' · ' + h : '')]); if (p.moisActivite) per.push([t('p.months'), numf(p.moisActivite)]);
    /* comptes de la fortune comparée au seuil : les plus gros de chaque catégorie, le reste regroupé sur une ligne (tous sont en annexe) */
    const MAXC = 10, cr = [], cc = [];
    for (const g of CP.groupes) {
      cr.push([fzNom(g.id), '', nega(g.total)]); cc.push('tot');
      const ls = g.lignes.slice().sort((a, b) => Math.abs(b.montant) - Math.abs(a.montant)), vus = ls.length > MAXC + 1 ? ls.slice(0, MAXC) : ls, reste = ls.slice(vus.length);
      for (const l of vus) { const e = [fzLivre(l), fzEtat(l.row)].filter(Boolean).join(' — '); cr.push([l.row.compte, (l.row.lib || '—') + (e ? ' — ' + e : ''), nega(l.montant)]); cc.push(''); }
      if (reste.length) { cr.push(['', t('sc.rest', { n: reste.length }), nega(ZAKAT.r2(reste.reduce((s, l) => s + l.montant, 0)))]); cc.push(''); }
      for (const a of g.ajouts) { cr.push(['', fzAjout(a), sgn(a.montant)]); cc.push(''); }
    }
    cr.push([t('l.fzc'), '', money(CP.total)]); cc.push('fin');
    sec(t('rp.s.nisab'), [
      { h4: t('sc.per.h') }, { kv: per }, j ? null : { p: t('nis.y.balance'), cls: 'small' },
      { h4: t(silver ? 'sc.px.ag' : 'sc.px.or') }, pxr.length ? { kv: pxr } : { p: t('nis.noprice') }, { p: t('px.note'), cls: 'small' },
      { h4: t('sc.h') }, nd.msg ? null : { p: nd.tag.label + '. ' + nd.text + (nd.near ? ' ' + nd.near : '') },
      CP.groupes.length ? { html: `<figure class="hw-fig">${compoChart(CP.groupes, CP.total, r.nisab)}<figcaption class="hint">${esc(t('sc.cap'))}</figcaption></figure>`, text: [] } : null,
      nd.msg ? null : { kv: nd.kpis.map(([k, d, v]) => [k, v + (d ? ' — ' + d : '')]) },
      { h4: t('sc.d.h') }, CP.groupes.length ? { head: [T(t('rp.col.account')), T(t('rp.col.label')), N(t('sc.d.amt'))], rows: cr, rowCls: cc } : { p: t('fz.none') },
      { p: t('sc.d.p', { n: CP.hors.length }), cls: 'small' },
      nd.msg ? null : { h4: t('nis.m.h') },
      nd.msg ? null : { head: [T(t('nis.m.col.metal')), N(t('nis.m.col.w')), N(t('nis.m.col.px')), N(t('nis.m.col.seuil')), T(t('nis.m.col.st'))], rows: nd.metals.map(m => [m.name + (m.used ? ' — ' + t('nis.m.used') : ''), m.w, m.px, m.seuil, m.st.label]) },
      nd.msg ? null : { p: [nd.diff, nd.parity, t('nis.m.note')].filter(Boolean).join(' '), cls: 'small' },
      j ? { h4: t('nis.y.h') } : null, j ? { html: hawlHTML(hv, true), text: hawlText(hv) } : null
    ], true);

    /* 5 — répartition entre associés */
    const sl = soldesAssoc(), anyP = r.associes.some(a => a.fpz);
    const headP = [T(t('a.name')), N(t('a.pct')), N(t('a.share')), N(t('a.zshare')), N(t('pa.col.paid')), N(t('pa.col.rest'))].concat(anyP ? [N(t('a.private')), N(t('a.ztotal'))] : []);
    const rowsP = r.associes.map((a, i) => [nomAssoc(S.associes[i], i), numf(a.pct) + ' %', money(a.part), a.concerne ? money(a.zakatPart) : t('a.notliable'), money(sl[i].paye), money(sl[i].solde)].concat(anyP ? [a.fpz ? money(a.fpz) : '—', a.concerne ? money(a.zakatTotale) : '—'] : []));
    sec(t('rp.s.partners'), [
      { p: t('form.note.' + S.forme) }, { head: headP, rows: rowsP, cls: anyP ? 'wide' : '' },
      S.paye > 0 ? { p: t('pa.info', { paid: money(sl.reduce((a, x) => a + x.paye, 0)), rest: money(sl.reduce((a, x) => a + x.solde, 0)) }) } : { p: t('pa.none'), cls: 'small' },
      $('ratio-info').textContent ? { p: $('ratio-info').textContent, cls: 'small' } : null,
      nd.msg ? null : { p: nd.assocIntro, cls: 'small' },
      nd.msg ? null : { head: [T(t('a.name')), N(t('nis.a.col.part')), T(t('nis.a.col.alone')), N(t('nis.a.col.total')), T(t('nis.a.col.res'))], rows: nd.assoc.map(a => [a.name, a.part, a.alone.label, a.total, a.res.label]) }
    ], true);

    /* annexes */
    const live = S.rows.filter(x => Math.abs(x.solde) >= 0.005), zak = c => ZAKAT.CATS[c].zak;
    const reel = ZAKAT.retenus(S.rows, r.p.stk), val = x => reel.has(x) ? (reel.get(x) || { montant: 0 }).montant : x.montant, inB = []; for (const c of ZAKAT.ORDER) { if (!zak(c)) continue; const rs = live.filter(x => x.cat === c); if (!rs.length) continue;
      inB.push({ h4: t('cat.' + c) + ' — ' + money(ZAKAT.r2(rs.reduce((s, x) => s + val(x), 0))) }, { head: [T(t('rp.col.account')), T(t('rp.col.label')), N(t('rp.col.amount')), T(t('rp.col.origin'))], rows: rs.map(x => [x.compte, x.lib || '—', money(val(x)), reel.get(x) ? fzLivre(reel.get(x)) : rowOrigin(x)]), acc: 1 }); }
    sec(t('rp.s.accounts'), inB.length ? inB : [{ p: t('rp.acc.none') }], true);
    const out = live.filter(x => !zak(x.cat));
    sec(t('rp.s.excluded'), [out.length ? { head: [T(t('rp.col.account')), T(t('rp.col.label')), N(t('rp.col.balance')), T(t('rp.col.cat')), T(t('rp.as.why'))], rows: out.map(x => [x.compte, x.lib || '—', money(Math.abs(x.solde)) + ' ' + t(x.solde >= 0 ? 'ds.debit' : 'ds.credit'), t('cat.' + x.cat), rowOrigin(x)]), acc: 1, cls: 'wide' } : { p: t('rp.acc.none') }]);
    const gd = grilleRows(), gdR = gd.rows.concat([['', t('de.total'), '', '', money(gd.total)]]);
    sec(t('rp.s.dettes'), [{ p: t('de.p') + (p.sansDettes ? ' ' + t('de.sans') : '') }, { head: [T(t('rp.col.account')), T(t('de.c.nat')), T(t('de.c.ded')), N(t('de.c.bil')), N(t('de.c.mt'))], rows: gdR, rowCls: gdR.map((x, i) => i === gdR.length - 1 ? 'fin' : ''), cls: 'wide' }, { p: t('de.note'), cls: 'small' }]);
    { const aa = aaRapport(); sec(t('rp.s.aaoifi'), [{ p: t('og.p') },
      { head: [T(t('og.c.m')), N(t('og.c.fz')), N(t('og.c.zk'))], rows: aa.cmp.map(x => [x[0], money(x[1]), money(x[2])]) }, { p: aa.ratio, cls: 'small' },
      aa.dettes.length ? { head: [T(t('og.c.dette')), T(t('og.c.or')), N(t('og.c.mt')), N(t('og.c.ded'))], rows: aa.dettes.map(x => [x[0], x[1], money(x[2]), money(x[3])]), cls: 'wide' } : null,
      { h4: t('aa.h') }, { head: aaTete().map(T), rows: aaLignes(), cls: 'wide cmp5' }, { p: t('aa.note'), cls: 'small' }]); }
    sec(t('rp.s.anom'), [S.anom.length ? { list: S.anom.map(anomText) } : { p: t('rp.anom.none') }, S.anom.length ? { p: t(S.anomVues ? 'rp.anom.seen' : 'rp.anom.unseen'), cls: 'small' } : null]);
    sec(t('rp.s.fia'), [{ head: [T(t('rp.fia.c')), T(t('rp.arb.col.st')), T(t('rp.fia.f'))], rows: fia.controles.map(c => [t('fc.' + c.id + '.t'), t('fst.' + c.st), fiaText(c)]), rowCls: fia.controles.map(c => c.st === 'block' ? 'todo' : c.st === 'warn' ? 'reco' : '') }]);
    sec(t('rp.s.method'), [
      { p: t('rp.method.p') }, { formula: t('g.formula') }, { formula: t('rp.formula2') },
      { p: t('rp.method.v', { v: RULES.VERSION, state: t(RULES.estDefaut(S.meth) ? 'ru.tag.def' : 'ru.tag.mod') }) },
      { head: [T(t('rp.method.topic')), T(t('rp.method.opt')), T(t('rp.method.div'))], rows: RULES.TOPICS.map(tp => [t('ru.' + tp.id + '.t'), t('ru.' + tp.id + '.' + M[tp.id]) + (M[tp.id] === tp.def ? '' : ' — ' + t('rp.method.dev')), tp.div ? t('ru.' + tp.id + '.div') : '—']), cls: 'wide' },
      { p: t('rp.method.rate', { rate: tauxLabel() }) + ' ' + (S.tauxPerso ? t('rp.method.ratej', { just: S.tauxJust.trim() || t('rp.nojust') }) + ' ' : '') + t('ru.taux.d', { conv: pct(RULES.tauxConverti(), 4), lun: pct(RULES.TAUX.lunaire, 1), sol: pct(RULES.TAUX.solaire, 3), aa: pct(RULES.TAUX.aaoifi, 4), aab: pct(RULES.TAUX.aaoifiBis, 4), jl: numf(RULES.TAUX.jLunaire), js: numf(RULES.TAUX.jSolaire) }), cls: 'small' },
      { p: t('rp.method.mat', { amount: money(S.mat.montant), pct: numf(S.mat.pct) }), cls: 'small' }
    ]);
    sec(t('rp.s.refs'), [{ p: t('ref.intro'), cls: 'small' },
      { head: [T(t('ref.c.text')), T(t('ref.c.read')), T(t('ref.c.res'))], rows: Object.keys(RULES.REFS).map(id => { const x = RULES.REFS[id]; return [refName(id) + (x.url ? ' — ' + x.url : '') + (x.extrait ? ' — ' + t('ref.extrait') + ' : ' + x.extrait : ''), t(x.lu), x.reserve ? t(x.reserve) : '—']; }), cls: 'wide' }]);
    const H = histRows();
    sec(t('rp.s.hist'), [H.length ? { head: [T(t('hi.c.at')), T(t('hi.c.by')), T(t('hi.c.type')), T(t('hi.c.obj')), T(t('hi.c.ch')), T(t('hi.c.just'))], rows: H.map(x => [x.at, x.by, x.type, x.objet, x.ch, x.just || '—']), cls: 'wide hist' } : { p: t('hi.none') }]);
    const params = [[t('per.t'), perTxt()], [t(j ? 'p.date' : 'p.date.balance'), fmtDate(S.cutoff) + (h ? ' · ' + h : '')], [t('p.rate'), tauxLabel()], [t('p.nisab'), t(silver ? 'p.nisab.silver' : 'p.nisab.gold')],
      [t(silver ? 'p.silver' : 'p.gold'), np ? '—' : money(silver ? p.prixArgent : p.prixOr) + pxNote()], [t('p.currency'), S.cur], [t('p.form'), t('form.' + S.forme)], [t('f.file'), S.name], [t('f.kind'), t('f.kind.' + S.kind)]];
    if (metierTxt()) params.push([t('p.metier'), metierTxt()]);
    if (S.p.complementStocks > 0 && S.valo.taux > 0 && !toutVente()) params.push([t('vv.t'), valoTxt()]);
    if (S.pl) params.push([t('pn.src.t'), plSource() + ' ' + plNotes().map(x => x[1]).join(' ')]);
    if (j) params.push([t('f.period'), fmtDate(f.dmin) + ' – ' + fmtDate(f.dmax)]);
    params.push([t('s1.chart'), t('chart.' + S.chart)], [t('f.accounts'), numf(new Set(S.bals.map(b => b.compte)).size)], [t('f.lines'), numf(f.lines)], [t('f.debit'), money(f.totD)], [t('f.credit'), money(f.totC)]);
    sec(t('rp.s.params'), [{ kv: params }, { h4: t('rp.s.checks') }, L.length ? { list: L.map(c => '[' + stLabel(c) + '] ' + c.title + ' — ' + c.body + (decision(c) ? ' → ' + t('k.dec', { x: decision(c) }) : '')) } : { p: t('rp.checks.none') }]);
    return model;
  }
  function hawlText(v) {
    if (v.msg) return [v.msg];
    const L = [v.concl]; if (v.ecole) L.push(v.ecole);
    v.kpis.forEach(([k, x]) => L.push(k + ' : ' + x));
    const cs = hawlCats(v);
    v.rows.forEach(x => L.push('- ' + x.label + ' : ' + money0(x.v) + ' — ' + x.st.label + (x.flag ? ' (' + t('hw.flag') + ')' : '') + ' [' + cs.map(c => t('sc.c.' + c) + ' ' + catVal(x, c)).join(' ; ') + ']'));
    v.vars.forEach(x => { L.push(x.title); if (x.warn) L.push(x.warn); x.x.comptes.forEach(c => L.push('  · ' + c.compte + ' ' + c.lib + ' : ' + sgn(c.delta) + ' — ' + t('ctl.' + c.ctl))); });
    L.push(t('hw.lim.h') + ' :'); v.limits.forEach(x => L.push('- ' + x));
    return L;
  }
  function blockHTML(b) {
    const cell = (v, n) => `<td${n ? ' class="n"' : ''}>${n ? esc(v) : `<bdi>${esc(v)}</bdi>`}</td>`;
    if (b.p != null) return `<p${b.cls ? ` class="${b.cls}"` : ''}>${esc(b.p)}</p>`;
    if (b.h4) return `<h4>${esc(b.h4)}</h4>`;
    if (b.formula) return `<p class="rp-formula">${esc(b.formula)}</p>`;
    if (b.kpis) return `<div class="rp-kpis">${b.kpis.map(([k, v, m]) => `<div class="rp-kpi${m ? ' main' : ''}"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
    if (b.list) return `<ul class="rp-list">${b.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    if (b.kv) return `<div class="rp-scroll"><table>${b.kv.map(([k, v, u]) => `<tr><td class="k">${esc(k)}</td><td>${u ? `<a href="${esc(v)}">${esc(v)}</a>` : esc(v)}</td></tr>`).join('')}</table></div>`;
    if (b.calc) return `<div class="rp-scroll"><table>${b.calc.map(([sg, lbl, src, v, cls]) => `<tr class="${cls === 'tot' || cls === 'fin' ? cls : ''}"><td class="sg">${sg}</td><td>${esc(lbl)}${src ? `<span class="src">${esc(src)}</span>` : ''}</td><td class="n">${esc(money(v))}</td></tr>`).join('')}</table></div>`;
    if (b.head) return `<div class="rp-scroll"><table class="${b.cls || ''}"><tr>${b.head.map(([l, a]) => `<th${a ? ' class="n"' : ''}>${esc(l)}</th>`).join('')}</tr>` +
      b.rows.map((r, i) => `<tr${b.rowCls && b.rowCls[i] ? ` class="${b.rowCls[i]}"` : ''}>${r.map((v, k) => cell(v, b.head[k] && b.head[k][1] && !(b.acc && k === 0))).join('')}</tr>`).join('') + '</table></div>';
    if (b.cards) return b.cards.map(c => `<div class="rp-card ${c.cls || ''}"><div class="rp-card-h"><b><bdi>${esc(c.title)}</bdi></b><span class="rp-tag">${esc(c.tag)}</span></div><p class="rp-card-s">${esc(c.sub)}</p>` +
      `<div class="rp-facts">${c.facts.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>` +
      c.lines.map(([k, v]) => `<p class="rp-card-l"><span>${esc(k)}</span> ${esc(v)}</p>`).join('') + '</div>').join('');
    if (b.html) return b.html;
    return '';
  }
  function reportHTML(d) {
    const meta = d.by ? t('rp.generated.by', { date: d.date, name: d.by }) : t('rp.generated', { date: d.date });
    const logo = document.querySelector('header.top .logo');
    return `<header class="rp-head"><div><h2>${esc(t('rp.title'))}</h2><p class="rp-co"><bdi>${esc(d.company || t('rp.noname'))}</bdi></p><p class="rp-meta">${d.id ? esc(t('f.id')) + ' ' + esc(d.id) + ' · ' : ''}${esc(meta)}</p></div>` +
      (logo ? `<img class="rp-logo" src="${logo.src}" alt="Binomial">` : '') + '</header>' +
      (d.empty ? '' : `<div class="rp-status ${d.statut}"><b>${esc(t('fs.' + d.statut))}</b><span>${esc(t('fs.' + d.statut + '.rp'))}</span></div>`) +
      d.warns.map(w => `<p class="rp-warn">${esc(w)}</p>`).join('') +
      d.secs.map(s => `<section class="rp-sec${s.page ? ' rp-page' : ''}"><h3>${esc(s.title)}</h3>${s.blocks.map(blockHTML).join('')}</section>`).join('') +
      `<p class="rp-foot">${esc(t('foot'))}</p>`;
  }
  function reportText(d) {
    const clean = s => String(s).replace(/[⁨⁩‏]/g, '').replace(/[  ]/g, ' '), pad = (s, n) => s + ' '.repeat(Math.max(1, n - s.length));
    const L = [t('rp.title').toUpperCase(), d.company || t('rp.noname'), (d.id ? t('f.id') + ' ' + d.id + ' · ' : '') + (d.by ? t('rp.generated.by', { date: d.date, name: d.by }) : t('rp.generated', { date: d.date }))];
    if (!d.empty) L.push('', '*** ' + t('fs.' + d.statut).toUpperCase() + ' *** ' + t('fs.' + d.statut + '.rp'));
    d.warns.forEach(w => L.push(w));
    for (const s of d.secs) {
      L.push('', s.title.toUpperCase(), '-'.repeat(Math.min(60, s.title.length)));
      for (const b of s.blocks) {
        if (b.p != null) L.push(b.p); else if (b.h4) L.push('', b.h4 + ' :'); else if (b.formula) L.push('  ' + b.formula);
        else if (b.kpis) b.kpis.forEach(([k, v]) => L.push(pad(k, 34) + v)); else if (b.list) b.list.forEach(x => L.push('- ' + x));
        else if (b.kv) b.kv.forEach(([k, v]) => L.push(pad(k, 42) + v)); else if (b.calc) b.calc.forEach(([sg, lbl, , v]) => L.push(pad((sg || ' ') + ' ' + lbl, 50) + money0(v).padStart(18)));
        else if (b.head) { L.push(b.head.map(x => x[0]).join(' | ')); b.rows.forEach(r => L.push(r.join(' | '))); }
        else if (b.cards) b.cards.forEach(c => { L.push('• ' + c.title + ' — ' + c.sub + ' [' + c.tag + ']'); L.push('    ' + c.facts.map(f => f[0] + ' : ' + f[1]).join(' · ')); c.lines.forEach(f => L.push('    ' + f[0] + ' : ' + f[1])); });
        else if (b.text) b.text.forEach(x => L.push(x));
      }
    }
    L.push('', t('foot'));
    return L.map(clean).join('\n');
  }
  function reportFile() {
    const rtl = S.lang === 'ar';
    return `<!doctype html><html lang="${S.lang}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(t('rp.title'))} — ${esc(S.company.trim() || t('rp.noname'))}</title><style>${RP_FILE_CSS}\n${RP_CSS}</style></head><body><main class="report">${reportHTML(reportModel())}</main></body></html>`;
  }
  /* PDF : la feuille est photographiée page par page, puis les images sont assemblées en A4. Les coupes tombent entre deux lignes ou deux blocs.
     Chaque grande partie commence sur une nouvelle page, sauf si la page en cours est encore peu remplie : pas de page presque vide. */
  const loadScript = src => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(); s.onerror = () => ko(new Error('load')); document.head.appendChild(s); });
  let pdfLibs = null;
  const ensurePdf = () => window.html2canvas && window.jspdf ? Promise.resolve() : (pdfLibs = pdfLibs || Promise.all([
    window.html2canvas || loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'),
    window.jspdf || loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')]).catch(e => { pdfLibs = null; throw e; }));
  function pageCuts(sheet, pageH) {
    const top = sheet.getBoundingClientRect().top, total = Math.ceil(sheet.getBoundingClientRect().height), ends = [], pos = el => Math.ceil(el.getBoundingClientRect().bottom - top) + 3;
    sheet.querySelectorAll('.rp-head, .rp-status, .rp-warn, .rp-kpis, .rp-sec > p, .rp-sec > ul > li, .rp-formula, .hw-fig, .hw-var > p, .lim > li, .nis-v, tr, .rp-card, .rp-foot').forEach(el => { if (el.querySelector('th')) return; const nx = el.tagName === 'TR' && el.nextElementSibling; if (nx && !nx.nextElementSibling && el.previousElementSibling) return;   /* pas de coupe juste avant la dernière ligne d'un tableau : elle ne part pas seule en haut de page */
      ends.push(pos(el)); });
    ends.sort((a, b) => a - b);
    const starts = [...sheet.querySelectorAll('.rp-page')].map(el => Math.floor(el.getBoundingClientRect().top - top) - 8), figs = [...sheet.querySelectorAll('.hw-fig')].map(el => [Math.floor(el.getBoundingClientRect().top - top), pos(el)]);
    const cuts = []; let start = 0;
    while (start < total) {
      const limit = start + pageH; let end = total;
      const ms = starts.find(s => s > start + 40 && s <= limit);
      if (ms != null && (ms - start >= pageH * 0.5 || start === 0)) end = ms;          /* page assez remplie : la partie suivante ouvre une nouvelle page */
      else if (limit < total) { end = 0; for (const e of ends) { if (e > limit) break; if (e > start + 40 && !figs.some(([a, b]) => e > a && e < b)) end = e; } if (!end) end = limit;
        const m2 = starts.find(s => s > start + pageH * 0.5 && s <= end); if (m2 != null) end = m2; }
      cuts.push([start, Math.min(end, total)]); start = end;
    }
    return cuts;
  }
  async function reportPdf() {
    await ensurePdf();
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
    const host = document.createElement('div'); host.className = 'pdf-host'; host.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
    const model = reportModel(); host.innerHTML = `<div class="report">${reportHTML(model)}</div>`;
    document.body.appendChild(host);
    try {
      const sheet = host.firstElementChild, M = 14, W = 210 - 2 * M, H = 297 - 2 * M - 8, k = PDF_W / W;      /* k : pixels par millimètre */
      const img = sheet.querySelector('img'); if (img && !img.complete) await new Promise(r => { img.onload = img.onerror = r; });
      /* dernière page presque vide : le rapport est très légèrement réduit (8 % au plus) pour l'absorber */
      let cuts = pageCuts(sheet, Math.floor(H * k)), f = 1;
      const tail = c => c[c.length - 1][1] - c[c.length - 1][0];
      if (cuts.length > 1 && tail(cuts) < H * k * 0.3) for (const g of [1.02, 1.04, 1.06, 1.08]) { const c2 = pageCuts(sheet, Math.floor(H * k * g)); if (c2.length < cuts.length) { cuts = c2; f = g; break; } }
      const kf = k * f, Wf = W / f, Mx = M + (W - Wf) / 2, doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
      const foot = t('fs.' + model.statut), ascii = /^[\x20-\x7e\u00a0-\u00ff]*$/.test(foot);
      for (let i = 0; i < cuts.length; i++) {
        const [y0, y1] = cuts[i];
        const canvas = await window.html2canvas(sheet, { scale: 2, backgroundColor: '#ffffff', logging: false, x: 0, y: y0, width: PDF_W, height: y1 - y0, windowWidth: PDF_W,
          ignoreElements: el => el.id === 'app' || el.id === 'drawer' || el.id === 'drawer-bg' || el.tagName === 'SCRIPT' });
        if (i) doc.addPage();
        doc.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', Mx, M, Wf, (y1 - y0) / kf, undefined, 'FAST');
        doc.setFontSize(8); doc.setTextColor(110); doc.text(`${i + 1} / ${cuts.length}`, 105, 297 - 8, { align: 'center' });
        if (ascii && !model.empty) doc.text(foot, 210 - M, 297 - 8, { align: 'right' });            /* statut rappelé sur chaque page (caractères latins seulement) */
      }
      return doc.output('arraybuffer');
    } finally { host.remove(); }
  }
  const rpClient = () => (S.rpMode || store.get('rpmode')) !== 'detail';
  const reportFilename = ext => { const slug = (S.company.trim() || 'entreprise').replace(/[\\/:*?"<>|.\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'entreprise'; return `rapport-zakat-${rpClient() || ext === 'xlsx' ? '' : 'detaille-'}${slug}-${iso(S.cutoff)}.${ext || 'html'}`; };
  function renderReport() { if (S.ds && S.res && S.fia) { const el = $('report'), c = rpClient(); el.className = c ? 'cl' : 'report'; el.innerHTML = c ? clientHTML(clientModel()) : reportHTML(reportModel()); } }
  function renderCompany() { const c = $('res-company'); c.textContent = S.company.trim(); c.hidden = !S.company.trim(); }

  /* Export Excel du détail des calculs : mêmes chiffres que le rapport, en vrais nombres. */
  function reportXlsx() {
    const r = S.res, p = S.p, syn = S.syn, fia = S.fia, P = methP(), M = RULES.methode(S.meth), rtl = S.lang === 'ar', H = a => a.map(v => ({ v, s: 'h' })), B = v => ({ v, s: 'b' }), W = v => ({ v, s: 'w' });
    const plain = s => String(s == null ? '' : s).replace(/[⁨⁩‏]/g, ''), sl = soldesAssoc(), hv = S.kind === 'journal' ? hawlData() : null;
    const sh1 = [[{ v: t('rp.title'), s: 't' }], [S.company.trim() || t('rp.noname')], [t('fs.' + fia.statut) + ' — ' + plain(t('fs.' + fia.statut + '.rp'))], [],
      H([t('rp.x.item'), t('rp.col.amount')]), [B(t('r.due')), { v: r.zakatDue, s: 'bn' }], [t('r.fz'), r.fczCorrigee], [t('r.nisab'), r.nisabConnu ? r.nisab : t('r.nogold')], [t('rp.k.rate'), { v: r.taux, s: 'p' }],
      [t('per.t'), plain(perTxt())], [t('rp.k.date'), { v: S.cutoff, s: 'd' }], [t('rp.k.open'), fia.controles.length ? (S.dos.filter(d => ['todo', 'reco'].includes(dosEtat(d).st)).length) : 0], [],
      H([t('sy.h'), t('rp.col.amount')]), [t('sy.init'), syn.initiale], [t('sy.pos'), syn.positifs], [t('sy.neg'), syn.negatifs], [B(t('sy.corr')), { v: syn.corrigee, s: 'bn' }], [t('sy.zmin'), syn.zMin], [B(t('sy.zret')), { v: syn.zRetenue, s: 'bn' }], [t('sy.zmax'), syn.zMax], [],
      H([t('rp.s.fia'), t('rp.arb.col.st'), t('rp.fia.f')])].concat(fia.controles.map(c => [t('fc.' + c.id + '.t'), t('fst.' + c.st), W(plain(fiaText(c)))]));
    const sh2 = [H(['', t('rp.x.item'), t('rp.x.src'), t('rp.col.amount')])].concat(calcRows().map(([sg, lbl, src, v, cls]) => [sg, cls ? B(lbl) : lbl, plain(src), cls ? { v, s: 'bn' } : v]),
      stkActif() ? (q => [[], H([t('rp.col.account'), t('stk.h'), t('stk.c.book'), t('stk.c.real')])].concat(q.lignes.map(l => [l.compte, l.lib || '', l.livre, l.reel]), q.hors ? [['', t('stk.hors'), 0, q.hors]] : [], [['', B(t('stk.total')), { v: q.livre, s: 'bn' }, { v: q.reel, s: 'bn' }], ['', W(plain(t('stk.rp', { base: t('stk.base.' + (stkActif().base || 'cout')), just: (stkActif().just || '').trim() || t('rp.nojust') })))]]))(stkData()) : [],
      [[]], [H([t('rp.as.pass'), '', '', t('rp.col.amount')])].map(x => x), [['', t('sy.init'), '', syn.initiale]], syn.retraitements.map(x => ['', plain(retrLabel(x)), t('rc.type.' + x.type), x.montant]), [['', B(t('sy.corr')), '', { v: syn.corrigee, s: 'bn' }]]);
    const reel = ZAKAT.retenus(S.rows, r.p.stk);
    const sh3 = [H([t('rp.col.account'), t('rp.col.label'), t('rp.x.side'), t('rp.col.balance'), t('rp.col.cat'), t('rp.x.weight'), t('rp.x.inbase'), t('rp.col.origin')])].concat(
      S.rows.filter(x => Math.abs(x.solde) >= 0.005).map(x => [x.compte, x.lib || '', t(x.solde >= 0 ? 'ds.debit' : 'ds.credit'), Math.abs(x.solde), t('cat.' + x.cat), { v: ZAKAT.poids(x.cat, P), s: 'p' }, reel.has(x) ? (reel.get(x) || { montant: 0 }).montant : ZAKAT.r2(ZAKAT.poids(x.cat, P) * x.solde), plain(reel.get(x) ? fzLivre(reel.get(x)) : rowOrigin(x))]));
    const sh4 = [H([t('rp.col.account'), t('rp.col.label'), t('rp.x.type'), t('rp.x.level'), t('rp.as.book'), t('rp.arb.col.st'), t('rp.arb.col.dec'), t('rp.as.kept'), t('rp.x.dbase'), t('rp.arb.col.just'), t('hi.c.at'), t('hi.c.by')])].concat(
      S.dos.map(d => { const e = dosEtat(d), u = S.dec[d.id] || {}, x = syn.retraitements.find(q => q.id === d.id); return [d.compte, d.lib || '', t('dt.' + d.tx), t('lv.' + d.level), d.montant, t('ds.' + e.st), plain(decText(d, e)), e.retenu || 0, x ? x.montant : 0, W(u.just || ''), u.at ? fmtDT(u.at) : '', u.by || '']; }));
    const sh5 = [H([t('nis.y.col.date'), t('nis.y.col.fz'), t('r.nisab'), t('nis.y.col.pos')])];
    if (hv && hv.s) { if (hv.s.ouverture != null) sh5.push([{ v: hv.s.debut, s: 'd' }, hv.s.ouverture, r.nisab, t('hw.c.open')]);
      for (const x of hv.s.pts) sh5.push([{ v: x.d, s: 'd' }, x.fz, r.nisab, r.nisab > 0 ? t(x.fz > 0 && x.fz >= r.nisab ? 'nis.y.above' : 'nis.y.below') : '']); }
    const sh6 = [H([t('a.name'), t('a.pct'), t('a.share'), t('a.zshare'), t('pa.col.paid'), t('pa.col.rest'), t('a.private'), t('a.ztotal')])].concat(
      r.associes.map((a, i) => [nomAssoc(S.associes[i], i), { v: a.pct / 100, s: 'p' }, a.part, a.zakatPart, sl[i].paye, sl[i].solde, a.fpz || 0, a.zakatTotale]));
    const sh7 = [H([t('hi.c.at'), t('hi.c.by'), t('hi.c.type'), t('hi.c.obj'), t('hi.c.ch'), t('hi.c.just')])].concat(histRows().map(x => [x.at, x.by, x.type, plain(x.objet), W(plain(x.ch)), W(x.just)]));
    const sh8 = [[{ v: t('rp.s.method'), s: 't' }], [plain(t('rp.method.v', { v: RULES.VERSION, state: t(RULES.estDefaut(S.meth) ? 'ru.tag.def' : 'ru.tag.mod') }))], [], H([t('rp.method.topic'), t('rp.method.opt'), t('rp.method.div')])].concat(
      RULES.TOPICS.map(tp => [t('ru.' + tp.id + '.t'), W(t('ru.' + tp.id + '.' + M[tp.id])), W(tp.div ? t('ru.' + tp.id + '.div') : '')]), [[]], [H([t('ref.c.text'), t('ref.c.read'), t('ref.c.res')])],
      Object.keys(RULES.REFS).map(id => { const x = RULES.REFS[id]; return [W(refName(id) + (x.url ? ' — ' + x.url : '') + (x.extrait ? ' — ' + t('ref.extrait') + ' : ' + x.extrait : '')), W(t(x.lu)), W(x.reserve ? t(x.reserve) : '')]; }),
      (aa => [[], H([t('og.c.m'), t('og.c.fz'), t('og.c.zk')])].concat(aa.cmp.map(x => [W(x[0]), x[1], x[2]]), [[W(plain(aa.ratio))], [], H([t('og.c.dette'), t('og.c.or'), t('og.c.mt'), t('og.c.ded')])], aa.dettes, [[], H(aaTete())], aaLignes().map(x => x.map(W))))(aaRapport()),
      [[]], [H([t('px.h'), ''])], pxRows().map(([k, v]) => [k, W(plain(v))]));
    const sheets = [[t('rp.x.s1'), [34, 22, 70], sh1], [t('rp.x.s2'), [4, 48, 30, 18], sh2], [t('rp.x.s3'), [14, 40, 10, 16, 26, 10, 16, 44], sh3], [t('rp.x.s4'), [14, 34, 28, 22, 16, 20, 40, 16, 16, 44, 18, 18], sh4],
      [t('rp.x.s5'), [14, 18, 16, 16], sh5], [t('rp.x.s6'), [28, 10, 16, 16, 16, 16, 16, 16], sh6], [t('rp.x.s7'), [18, 18, 16, 36, 50, 50], sh7], [t('rp.x.s8'), [60, 60, 60, 50, 24], sh8]];
    return XLSXW.build(sheets.map(([name, cols, rows]) => ({ name: plain(name).slice(0, 31), cols, rtl, rows })));
  }
