/* ---------- Interface : trois onglets (avant de commencer, simulation, méthodologie), trois langues ---------- */
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k) { try { return localStorage.getItem('zakat.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('zakat.' + k, v); } catch (e) {} } };
  const LANGS = ['fr', 'en', 'ar'], LOC = { fr: 'fr-FR', en: 'en-GB', ar: 'ar-u-nu-latn' };
  const TABS = ['guide', 'dossiers', 'simulation', 'rapport', 'methode', 'formation'];
  const MSEC = ['principes', 'formule', 'liquidites', 'creances', 'stocks', 'titres', 'immobilisations', 'dettes', 'interets', 'seuil', 'taux', 'associes', 'prive', 'licite', 'aaoifi', 'compta', 'limites'];
  const CURS = ['EUR', 'USD', 'GBP', 'CHF', 'CAD', 'MAD', 'DZD', 'TND', 'XOF', 'XAF', 'EGP', 'SAR', 'AED', 'QAR', 'KWD', 'BHD', 'OMR', 'JOD', 'TRY', 'MYR', 'IDR', 'PKR'];
  const LUN = ZAKAT.TAUX_LUNAIRE, SOL = ZAKAT.TAUX_SOLAIRE;
  const NOTES = { vente: ['n.vente', 'STK'], matiere: ['n.matiere', 'STK'], fourniture: ['n.fourniture', 'NZ', 'n.matiere', 'STK'], emballage: ['n.emballage', 'NZ'], services: ['n.services', 'NZ'], transit: ['n.transit', 'STK'],
    depstock: ['n.depstock', 'STK'], douteux: ['n.douteux', 'NZ'], depcre: ['n.depcre', 'NZ'], avv: ['n.avv', 'NZ'], avr: ['n.avr', 'NZ'], pret: ['n.pret', 'CRE'], oblig: ['n.oblig', 'CRE'], depot: ['n.depot', 'IMF'],
    emprunt: ['n.emprunt', 'DLT'], partct: ['n.partct', 'DCT'], intcourus: ['n.intcourus', 'INT'], cc: ['n.cc', 'CP'], depfour: ['n.depstock', 'STK'], div: ['n.div', 'NZ'], regula: ['n.regula', 'CRE'], regulp: ['n.regulp', 'DCT'], attente: ['n.attente', 'NZ'], prov: ['n.prov', 'CP'] };

  const navLang = (navigator.language || 'fr').slice(0, 2);
  const S = { arb: {}, lang: LANGS.includes(store.get('lang')) ? store.get('lang') : (LANGS.includes(navLang) ? navLang : 'fr'), tab: 'guide', cur: /^[A-Z]{3}$/.test(store.get('cur') || '') ? store.get('cur') : 'EUR',
    ds: null, tbl: null, cols: null, name: '', sample: false, kind: 'journal', id: '', chart: 'pcg', chartUser: null, custom: null, chartSeen: false, firstYear: false, per: { m: 'ex', du: 0 }, showInfos: null,
    cutoff: 0, cloture: 0, tauxAuto: true, gold: null, silver: null, bals: null, cls: null, det: null, lic: null, res: null, overrides: {},
    p: Object.assign({}, ZAKAT.DEFAULTS), forme: 'cap', associes: [], fpzWho: 0, rc: { ac: 0, ai: 0, dct: 0 }, act: { nct: 0, nlt: 0, v: 0, d: 0, r: 50, f: 0 },
    company: store.get('company') || '', by: store.get('by') || '', needs: {}, open: new Set(['LIQ', 'CRE', 'STK', 'DCT']), back: null };
  S.chartUser = ZAKAT.CHART_IDS.includes(store.get('chart')) ? store.get('chart') : (S.lang === 'fr' ? 'pcg' : 'gen');
  try { S.needs = JSON.parse(store.get('needs') || '{}') || {}; } catch (e) { S.needs = {}; }
  /* version cabinet : méthode par sujet, seuils de matérialité, décisions par dossier, journal des décisions, contrôles confirmés, origine du prix */
  const proReset = () => Object.assign(S, { regles: RULES.REGLES, clos: '', aj: {}, fr: null, pl: null, orig: {}, cmp: null, meth: {}, mat: Object.assign({}, RULES.MATERIALITE), dec: {}, hist: [], rapproche: false, anomVues: false, pxm: {}, pxRefOk: false, paye: 0, loan: null, loanErr: false,
    tauxPerso: false, tauxJust: '', dosOpen: new Set(), dosAuto: false, dos: [], anom: [], anomAll: [], stk: {}, metier: { lib: '', type: '', src: '' }, valo: null, rows: [], hw: null, dosKey: null });
  proReset();

  /* ----- Langue et formats ----- */
  const t = (k, v) => { let s = I18N[S.lang] && I18N[S.lang][k]; if (s == null) s = I18N.fr[k]; if (s == null) return k; return v ? s.replace(/\{(\w+)\}/g, (m, n) => n in v ? v[n] : m) : s; };
  let nf, nfx, nfIn, cf, df;
  function setLocale() {
    const loc = LOC[S.lang];
    nf = new Intl.NumberFormat(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    nfx = new Intl.NumberFormat(loc, { maximumFractionDigits: 2 });
    nfIn = new Intl.NumberFormat(S.lang === 'fr' ? 'fr-FR' : 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    df = new Intl.DateTimeFormat(loc, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
    cf = null;
    try { cf = new Intl.NumberFormat(loc, { style: 'currency', currency: S.cur, currencyDisplay: 'narrowSymbol' }); } catch (e) { try { cf = new Intl.NumberFormat(loc, { style: 'currency', currency: S.cur }); } catch (e2) { cf = null; } }
  }
  const money0 = n => cf ? cf.format(n) : nf.format(n) + '\u00a0' + S.cur;
  /* en arabe, le montant est isolé pour ne pas être réordonné au milieu d'une phrase écrite de droite à gauche */
  const money = n => S.lang === 'ar' ? '\u2068' + money0(n) + '\u2069' : money0(n);
  const numf = n => nfx.format(n);
  const pctf = (x, d) => new Intl.NumberFormat(LOC[S.lang], { maximumFractionDigits: d == null ? 1 : d }).format(x);
  const pct = (x, d) => new Intl.NumberFormat(LOC[S.lang], { style: 'percent', maximumFractionDigits: d == null ? 1 : d }).format(x);
  const fmtIn = n => n ? nfIn.format(n) : '';
  const amt = s => { const n = FEC.num(s, S.lang === 'fr' ? ',' : '.'); return Number.isFinite(n) ? n : 0; };
  const utc = d => { const s = String(d); return new Date(Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), 12)); };
  const iso = d => { const s = String(d); return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`; };
  const fmtDate = d => d ? df.format(utc(d)) : '—';
  const today = () => { const n = new Date(); return n.getFullYear() * 10000 + (n.getMonth() + 1) * 100 + n.getDate(); };
  const moisEntre = (a, b) => Math.round(((utc(b) - utc(a)) / 864e5 + 1) / 30.4375);
  function hijri(d) {
    try {
      const loc = S.lang === 'ar' ? 'ar-u-ca-islamic-umalqura-nu-latn' : LOC[S.lang] + '-u-ca-islamic-umalqura';
      return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(utc(d)).replace(/\s*(AH|ap\. H\.?)$/i, ' H');
    } catch (e) { return ''; }
  }
  const tauxLabel = () => S.p.moisActivite ? `${pct(LUN)} × ${numf(S.p.moisActivite)}/12` : pct(tauxEff(), 4);
  const ib = m => `<button type="button" class="i" data-m="${m}">i</button>`;
  const nomAssoc = (a, i) => a.nom || t('a.default', { n: i + 1 });

  function applyStatic() {
    document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('button.i[data-m]').forEach(el => { const s = t('x.info', { topic: t('m.' + el.dataset.m + '.t') }); el.title = s; el.setAttribute('aria-label', s); });
    document.querySelectorAll('#lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === S.lang)));
    $('lang').setAttribute('aria-label', t('x.lang')); $('drawer-close').setAttribute('aria-label', t('x.close'));
    fillSelects(); renderProjects(); uxSync();
  }
  function setLang(l) {
    S.lang = l; store.set('lang', l); setLocale(); applyStatic(); renderGuide(); renderMethod(); foRendre(); renderMeth();
    if (S.ds) { setInputs(); refresh(false); renderAccounts(); renderAssoc(); renderCols(); renderRatioCalc(); renderAct(); }
    applyStatic(); renderReport(); renderDos(); uxSync();
  }

  /* ----- Champs générés une fois ----- */
  const F = (id, label, o) => { o = o || {}; return `<div class="field" id="f-${id}"><label for="${id}"><span ${o.lid ? `id="${o.lid}"` : `data-i18n="${label}"`}></span>${o.m ? ib(o.m) : ''}</label>` +
    (o.html || `<input type="text" inputmode="decimal" class="amt" id="${id}"${o.f ? ` data-f="${o.f}"` : ''}>`) + (o.dyn ? `<span class="hint" id="${o.dyn}"></span>` : '') + (o.hint ? `<span class="hint" data-i18n="${o.hint}"></span>` : '') + (o.after || '') + '</div>'; };
  function buildFields() {
    $('params').innerHTML =
      F('p-company', 'p.company', { html: '<input type="text" id="p-company" autocomplete="organization" maxlength="120">', hint: 'p.company.hint' }) +
      F('p-metier', 'p.metier', { html: '<input type="text" id="p-metier" autocomplete="off" maxlength="160">', dyn: 'h-metier' }) +
      F('p-mtype', 'p.mtype', { m: 'stocks', html: '<select id="p-mtype"></select>', dyn: 'h-mtype' }) +
      `<fieldset class="per"><legend><span data-i18n="per.t"></span>${ib('taux')}</legend><div class="per-g">` +
      F('p-per', 'per.m', { html: '<select id="p-per"></select>' }) + F('p-lun', 'per.l', { html: '<select id="p-lun"></select>' }) +
      F('p-du', 'per.du', { html: '<input type="date" id="p-du">' }) + F('p-date', '', { lid: 'l-date', html: '<input type="date" id="p-date">' }) +
      '</div><p class="hint" id="p-hijri"></p><p class="note-box small" id="per-inter" hidden></p><p class="hint" id="per-note" hidden></p><p class="error small" id="per-err" role="alert" hidden></p></fieldset>' +
      F('p-clos', 'p.clos', { html: '<select id="p-clos"></select>', hint: 'p.clos.hint' }) +
      F('p-taux', 'p.rate', { m: 'taux', html: '<select id="p-taux"></select>', hint: 'p.rate.hint' }) +
      F('p-tauxp', 'p.ratep', { hint: 'p.ratep.hint' }) + F('p-tauxj', 'p.ratej', { html: '<input type="text" id="p-tauxj" maxlength="300">', hint: 'p.ratej.hint' }) +
      F('p-or', 'p.gold', { m: 'seuil', dyn: 'h-or', hint: 'p.gold.hint' }) +
      F('p-pxjust', 'p.pxjust', { html: '<input type="text" id="p-pxjust" maxlength="300">', hint: 'p.pxjust.hint' }) +
      F('p-cur', 'p.currency', { html: `<input type="text" id="p-cur" list="curs" maxlength="3" autocomplete="off"><datalist id="curs">${CURS.map(c => `<option value="${c}">`).join('')}</datalist>` }) +
      F('p-base', 'p.nisab', { m: 'seuil', html: '<select id="p-base"></select>' }) +
      F('p-ag', 'p.silver', { dyn: 'h-ag', hint: 'p.silver.hint' }) +
      F('p-forme', 'p.form', { m: 'associes', html: '<select id="p-forme"></select>', hint: 'p.form.hint' }) +
      F('p-mois', 'p.months', { m: 'taux', hint: 'p.months.hint' });
    $('corrections').innerHTML =
      F('p-stock', 'c.stock', { m: 'stocks', dyn: 'h-stock' }) +
      F('p-invendus', 'c.unsold', { m: 'stocks', hint: 'c.unsold.hint' }) +
      F('p-perdues', 'c.lost', { m: 'creances', hint: 'c.lost.hint' }) +
      F('p-ct', 'c.ct', { m: 'dettes', dyn: 'h-ct' }) +
      F('p-intpay', 'c.intpay', { m: 'interets', dyn: 'h-intpay', hint: 'c.intpay.hint' }) +
      F('p-intrec', 'c.intrec', { m: 'interets', dyn: 'h-intrec', hint: 'c.intrec.hint' }) +
      F('p-vtit', 'c.vtit', { m: 'titres', dyn: 'h-vtit', hint: 'c.vtit.hint' }) +
      F('p-vtlt', 'c.vtlt', { m: 'titres', dyn: 'h-vtlt', hint: 'c.vtlt.hint' }) +
      F('p-ratio', 'c.ratio', { m: 'titres', hint: 'c.ratio.hint', after: `<div class="tri"><label><span data-i18n="c.ratio.ac"></span><input type="text" inputmode="decimal" class="amt" id="r-ac"></label><label><span data-i18n="c.ratio.ai"></span><input type="text" inputmode="decimal" class="amt" id="r-ai"></label><label><span data-i18n="c.ratio.dct"></span><input type="text" inputmode="decimal" class="amt" id="r-dct"></label></div><span class="hint" id="h-rcalc"></span><div class="row"><button type="button" id="btn-ratio" hidden></button></div>` });
    $('fpz-fields').innerHTML =
      F('fpz-who', 'fp.who', { html: '<select id="fpz-who"></select>', hint: 'fp.who.hint' }) +
      F('fpz-eco', 'fp.eco', { f: 'eco', hint: 'fp.eco.hint' }) +
      F('fpz-orG', 'fp.gold', { html: '<div class="pair"><input type="text" inputmode="decimal" class="amt" id="fpz-orG" data-f="orG"><select id="fpz-orK" data-f="orK"></select></div>', dyn: 'fpz-or-h', hint: 'fp.gold.hint' }) +
      F('fpz-agG', 'fp.silver', { html: '<div class="pair"><input type="text" inputmode="decimal" class="amt" id="fpz-agG" data-f="agG"><select id="fpz-agT" data-f="agT"></select></div>', dyn: 'fpz-ag-h', hint: 'fp.silver.hint' }) +
      F('fpz-or', 'fp.metal', { f: 'or', hint: 'fp.metal.hint' }) + F('fpz-cre', 'fp.cre', { f: 'cre', hint: 'fp.cre.hint' }) +
      F('fpz-tct', 'fp.tct', { f: 'tct', hint: 'fp.tct.hint' }) + F('fpz-tlt', 'fp.tlt', { f: 'tlt', hint: 'fp.tlt.hint' }) +
      F('fpz-det', 'fp.det', { f: 'det', hint: 'fp.det.hint' }) + F('fpz-ipay', 'fp.ipay', { f: 'ipay', hint: 'fp.ipay.hint' }) + F('fpz-irec', 'fp.irec', { f: 'irec', hint: 'fp.irec.hint' });
    $('act-fields').innerHTML = ['nct', 'nlt', 'v', 'd', 'r', 'f'].map(k => F('act-' + k, 'ac.' + k)).join('');
  }
  function fillSelects() {
    const fill = (id, opts) => { const el = $(id); if (!el) return; const v = el.value; el.innerHTML = opts.map(([val, lab]) => `<option value="${esc(val)}">${esc(lab)}</option>`).join(''); if (v) el.value = v; };
    fill('p-chart', ZAKAT.CHART_IDS.map(id => [id, t('chart.' + id)]));
    fill('p-taux', [[String(LUN), t('p.rate.lunar')], [String(SOL), t('p.rate.solar', vSol())], ['perso', t('p.rate.custom')]]);
    fill('p-base', [['or', t('p.nisab.gold')], ['argent', t('p.nisab.silver')]]);
    fill('p-forme', [['cap', t('form.cap')], ['pers', t('form.pers')], ['ind', t('form.ind')]]);
    fill('fpz-orK', [24, 22, 21, 18, 16, 14, 12, 10].map(n => [n, t('fp.carats', { n })]));
    fill('fpz-agT', [999, 958, 925, 835, 800].map(n => [n, t('fp.mill', { n })]));
  }

  /* ----- Onglets, méthodologie, volet ----- */
  function goTab(name, quiet) {
    if (!TABS.includes(name)) name = 'guide';
    S.tab = name;
    if (name === 'rapport') renderReport();
    TABS.forEach(n => { $('tab-' + n).hidden = n !== name; });
    document.querySelectorAll('#tabs a').forEach(a => { if (a.dataset.tab === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    saveState();
    if (!quiet) { try { if (location.hash !== '#' + name) location.hash = name; } catch (e) {} window.scrollTo(0, 0); }
    uxSync();
  }
  function renderGuide() {
    const steps = [1, 2, 3, 4].map(i => `<li><span class="sn">${i}</span><div><b>${esc(t('g.s' + i + '.t'))}</b><p>${esc(t('g.s' + i + '.p'))}</p></div></li>`).join('');
    const needs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(i => `<li><label><input type="checkbox" id="need-${i}" data-need="${i}"${S.needs[i] ? ' checked' : ''}><span><b>${esc(t('g.n' + i + '.t'))}</b><span class="d">${esc(t('g.n' + i + '.d'))}</span></span></label></li>`).join('');
    $('guide').innerHTML = `<div class="g-head"><h2>${esc(t('g.h'))}</h2><p class="lead">${esc(t('g.lead'))}</p></div>` +
      `<div class="g-grid"><section class="card"><h3>${esc(t('g.who.h'))}${ib('principes')}</h3><p>${esc(t('g.who.p1'))}</p><p>${esc(t('g.who.p2'))}</p><p class="formula">${esc(t('g.formula'))}</p></section>` +
      `<section class="card"><h3>${esc(t('g.steps.h'))}${ib('formule')}</h3><ol class="steps">${steps}</ol></section></div>` +
      `<section class="card"><h3>${esc(t('g.need.h'))}</h3><p class="muted">${esc(t('g.need.p'))}</p><ul class="needs">${needs}</ul></section>` +
      `<section class="note-box"><h3>${esc(t('g.limits.h'))}${ib('limites')}</h3><p>${esc(t('g.limits.p'))}</p></section>` +
      `<div class="row cta"><a class="btn primary big" href="#simulation" data-go="simulation">${esc(t('g.start'))}</a><a class="btn" href="#methode" data-go="methode">${esc(t('g.read'))}</a></div>`;
  }
  function renderMethod() {
    $('method').innerHTML = `<nav class="toc"><h3>${esc(t('m.toc'))}</h3>${['agent', 'livre'].concat(MSEC, 'refs').map(m => `<button type="button" data-sec="${m}">${esc(t('m.' + m + '.t'))}</button>`).join('')}</nav>` +
      `<div class="m-list"><div class="m-head"><h2>${esc(t('m.h'))}</h2><p class="lead">${esc(t('m.lead'))}</p></div><section class="card" id="m-agent">${agCard()}</section><section class="card" id="m-livre">${lvCard()}</section>` +
      MSEC.map(m => `<section class="card" id="m-${m}"><h3>${esc(t('m.' + m + '.t'))}</h3><div class="prose">${t('m.' + m + '.b')}${m === 'dettes' ? grilleHTML() : m === 'aaoifi' ? aaoifiHTML() : ''}</div>${lvRefs(m)}</section>`).join('') +
      /* références citées par le référentiel des règles, avec ce qui a été lu et ce qui ne l'a pas été ; sujets de divergence */
      `<section class="card" id="m-refs"><h3>${esc(t('m.refs.t'))}</h3><div class="prose"><p>${esc(t('ref.intro'))}</p><ul class="refs">${Object.keys(RULES.REFS).map(id => { const x = RULES.REFS[id];
        return `<li><b>${esc(refName(id))}</b>${x.url ? ` — <a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.url)}</a>` : ''}${x.extrait ? ` · <a href="${esc(x.extrait)}" target="_blank" rel="noopener noreferrer">${esc(t('ref.extrait'))}</a>` : ''}<br><span>${esc(t(x.lu))}</span>${x.reserve ? `<br><em>${esc(t(x.reserve))}</em>` : ''}</li>`; }).join('')}</ul>` +
      `<h4>${esc(t('ref.div.h'))}</h4><ul>${RULES.TOPICS.filter(tp => tp.div).map(tp => `<li><b>${esc(t('ru.' + tp.id + '.t'))}</b> — ${esc(t('ru.' + tp.id + '.div'))}</li>`).join('')}</ul><p>${esc(t('ref.version', { v: RULES.VERSION }))}</p></div></section>` + '</div>';
  }
  function showSection(m) {
    goTab('methode');
    const el = $('m-' + m); if (!el) return;
    el.scrollIntoView({ block: 'start' }); el.classList.add('hl'); setTimeout(() => el.classList.remove('hl'), 1800);
  }
  function openDrawer(m, from) {
    if (!MSEC.includes(m)) return;
    S.back = from || null; S.drawer = m;
    $('drawer-title').textContent = t('m.' + m + '.t'); $('drawer-body').innerHTML = t('m.' + m + '.b') + lvRefs(m);
    $('drawer').hidden = false; $('drawer-bg').hidden = false; $('drawer').scrollTop = 0; $('drawer-close').focus();
  }
  function closeDrawer() { $('drawer').hidden = true; $('drawer-bg').hidden = true; if (S.back && S.back.focus) S.back.focus(); }

  /* ----- Chargement d'un fichier ----- */
  function showError(code) { const e = $('import-error'); e.textContent = code ? t(I18N.fr[code] ? code : 'err.read') : ''; e.hidden = !code; }
  /* ----- Conservation du travail en cours : une nouvelle version de la page la recharge, il ne faut pas perdre le fichier importé.
     Les données restent dans le navigateur (session de l'onglet) ; elles sont effacées à la fermeture de l'onglet. ----- */
  /* Projets : chaque calcul (fichier importé + saisies) est enregistré dans le navigateur sous son propre identifiant, et se retrouve dans
     la liste des projets. Les données vont dans IndexedDB (assez de place pour de gros fichiers) ; à défaut, dans le stockage simple du
     navigateur. Rien ne quitte le navigateur. L'ancien emplacement (un seul fichier) n'est plus lu que pour le reprendre comme projet. */
  const stores = () => { const o = []; try { o.push(window.localStorage); } catch (e) {} try { o.push(window.sessionStorage); } catch (e) {} return o.filter(Boolean); };
  const sess = {
    get(k) { for (const st of stores()) { try { const v = st.getItem('zakat.' + k); if (v != null) return v; } catch (e) {} } return null; },
    del(k) { for (const st of stores()) { try { st.removeItem('zakat.' + k); } catch (e) {} } }
  };
  const forget = () => { sess.del('state'); sess.del('data'); sess.del('saved'); };
  const PJ = { db: null, list: [], trash: [], id: null, timer: null, nom: '' };
  const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const rq = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const txDone = tx => new Promise((ok, ko) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => ko(tx.error || new Error('tx')); });
  const lsk = (id, s) => 'zakat.pj.' + id + '.' + s;
  /* Enregistrement des dossiers, du plus sûr au moins sûr :
     1. IndexedDB ; un navigateur (surtout sur téléphone) peut couper cette connexion en cours de route : elle est alors rouverte et l'opération refaite une fois ;
     2. localStorage, comptabilité compressée ;
     3. à défaut, la mémoire de la page (PJ.mem) : le dossier reste ouvert et exportable, et la page dit qu'il n'est pas enregistré.
     Un échec d'écriture n'efface jamais une version déjà enregistrée. PJ.err : dernière cause d'échec. */
  PJ.mem = new Map(); PJ.err = ''; PJ.idb = false;
  const delai = (p, ms) => { let h; return Promise.race([p, new Promise((_, ko) => { h = setTimeout(() => ko(Object.assign(new Error('delai'), { name: 'TimeoutError' })), ms); })]).finally(() => clearTimeout(h)); };
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  const flux = async (src, T) => new Uint8Array(await new Response(new Blob([src]).stream().pipeThrough(T)).arrayBuffer());
  const presser = async o => { const s = JSON.stringify(o); try { if (typeof CompressionStream === 'function') return 'gz:' + b64(await flux(s, new CompressionStream('gzip'))); } catch (e) {} return s; };
  const lire = async s => s == null ? null : s.startsWith('gz:') ? JSON.parse(new TextDecoder().decode(await flux(Uint8Array.from(atob(s.slice(3)), c => c.charCodeAt(0)), new DecompressionStream('gzip')))) : JSON.parse(s);
  const lsHas = id => { try { return localStorage.getItem(lsk(id, 'm')) != null; } catch (e) { return false; } };
  const lsCles = id => { const L = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(lsk(id, ''))) L.push(k); } } catch (e) {} return L; };
  const DB = {
    init() { return new Promise(ok => {
      let fini = false; const fin = () => { if (!fini) { fini = true; ok(); } }, h = setTimeout(fin, 8000);
      try {
        const o = indexedDB.open('zakat-projets', 1);
        o.onupgradeneeded = () => { const d = o.result; if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' }); if (!d.objectStoreNames.contains('data')) d.createObjectStore('data'); };
        o.onsuccess = () => { const d = PJ.db = o.result; PJ.idb = true; d.onclose = () => { if (PJ.db === d) PJ.db = null; }; clearTimeout(h); if (fini) DB.list().then(L => { ranger(L); renderProjects(); }, () => {}); fin(); };
        o.onerror = () => { PJ.err = (o.error && o.error.name) || ''; clearTimeout(h); fin(); }; o.onblocked = () => { clearTimeout(h); fin(); };
      } catch (e) { PJ.err = e.name || ''; clearTimeout(h); fin(); }
    }); },
    /* opération sur IndexedDB, refaite une fois sur une connexion neuve si elle échoue autrement que par manque de place */
    async op(fn, ms) {
      if (!PJ.idb) throw new Error('absent');
      try { if (!PJ.db) throw new Error('fermee'); return await delai(fn(PJ.db), ms || 15000); }
      catch (e) {
        PJ.err = (e && e.name) || ''; if (/Quota/i.test(PJ.err)) throw e;
        try { if (PJ.db) PJ.db.close(); } catch (x) {} PJ.db = null; await DB.init(); if (!PJ.db) throw e;
        try { return await delai(fn(PJ.db), ms || 15000); } catch (x) { PJ.err = (x && x.name) || PJ.err; throw x; }
      }
    },
    async list() {
      const M = new Map(), add = m => { const o = M.get(m.id); if (!o || (m.updated || 0) >= (o.updated || 0)) M.set(m.id, m); };
      let rate = null; if (PJ.idb) try { (await DB.op(d => rq(d.transaction('meta').objectStore('meta').getAll()))).forEach(add); } catch (e) { rate = e; }
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^zakat\.pj\..+\.m$/.test(k)) try { add(JSON.parse(localStorage.getItem(k))); } catch (e) {} } } catch (e) {}
      for (const x of PJ.mem.values()) M.set(x.meta.id, x.meta);
      if (rate && !M.size) throw rate; return [...M.values()];
    },
    async get(id) {
      const x = PJ.mem.get(id); if (x) return { state: x.meta.state, data: x.data };
      let r = null, rate = null;
      if (PJ.idb) try { const [m, d] = await DB.op(db => { const tx = db.transaction(['meta', 'data']); return Promise.all([rq(tx.objectStore('meta').get(id)), rq(tx.objectStore('data').get(id))]); }); if (m && d) r = { m, d }; } catch (e) { rate = e; }
      if (lsHas(id)) { const m = JSON.parse(localStorage.getItem(lsk(id, 'm'))); if (!r || (m.updated || 0) >= (r.m.updated || 0)) { const d = await lire(localStorage.getItem(lsk(id, 'd'))); if (d) r = { m, d }; } }
      if (!r && rate) throw rate; return r ? { state: r.m.state, data: r.d } : null;
    },
    async put(meta, data) {
      const id = meta.id, x = PJ.mem.get(id);
      if (x && !data) { x.meta = meta; if (Date.now() - (x.t || 0) < 30000) return; x.t = Date.now(); data = x.data; try { await DB.poserVrai(meta, data); } catch (e) { return; } if (PJ.id === id && !S.empty) { S.kept = true; renderInfo(); } renderProjects(); return; }
      return DB.poserVrai(meta, data);
    },
    async poserVrai(meta, data) {
      const id = meta.id;
      if (PJ.idb && (data || !lsHas(id))) try { await DB.op(d => { const tx = d.transaction(data ? ['meta', 'data'] : ['meta'], 'readwrite'), f = txDone(tx); tx.objectStore('meta').put(meta); if (data) tx.objectStore('data').put(data, id); return f; }, 30000); PJ.mem.delete(id); if (data) for (const k of ['m', 'd']) try { localStorage.removeItem(lsk(id, k)); } catch (e) {} return; } catch (e) { if (!data) throw e; }
      try {
        if (data) { const s = await presser(data), av = localStorage.getItem(lsk(id, 'd')); localStorage.setItem(lsk(id, 'd'), s); try { localStorage.setItem(lsk(id, 'm'), JSON.stringify(meta)); } catch (e) { if (av == null) localStorage.removeItem(lsk(id, 'd')); else localStorage.setItem(lsk(id, 'd'), av); throw e; } }
        else localStorage.setItem(lsk(id, 'm'), JSON.stringify(meta));
      } catch (e) { PJ.err = (e && e.name) || PJ.err; throw e; }
      PJ.mem.delete(id);
    },
    async del(id) {
      PJ.mem.delete(id); let rate = null;
      if (PJ.idb) try { await DB.op(d => { const tx = d.transaction(['meta', 'data'], 'readwrite'), f = txDone(tx); tx.objectStore('meta').delete(id); tx.objectStore('data').delete(id); tx.objectStore('data').delete(IDBKeyRange.bound(id + '#', id + '#\uffff')); return f; }); } catch (e) { rate = e; }
      lsCles(id).forEach(k => localStorage.removeItem(k)); if (rate) throw rate;
    },
    /* versions d'un dossier : saisies d'une version, ou comptabilité remplacée, sous une clé qui commence par celle du dossier */
    async putV(id, k, o) {
      if (PJ.idb && !lsHas(id)) try { return await DB.op(d => { const tx = d.transaction('data', 'readwrite'), f = txDone(tx); tx.objectStore('data').put(o, id + '#' + k); return f; }, 30000); } catch (e) {}
      localStorage.setItem(lsk(id, 'v' + k), await presser(o));
    },
    async getV(id, k) { let s = null; try { s = localStorage.getItem(lsk(id, 'v' + k)); } catch (e) {} return s != null ? lire(s) : PJ.idb ? DB.op(d => rq(d.transaction('data').objectStore('data').get(id + '#' + k))) : null; },
    async delV(id, k) { try { localStorage.removeItem(lsk(id, 'v' + k)); } catch (e) {} if (PJ.idb) await DB.op(d => { const tx = d.transaction('data', 'readwrite'), f = txDone(tx); tx.objectStore('data').delete(id + '#' + k); return f; }); }
  };
  /* enregistre un dossier complet ; rend la comptabilité retenue, et ok = false s'il ne tient que dans la mémoire de la page */
  async function poser(meta, data, ds) {
    try { await DB.put(meta, data); return { ok: true, data }; } catch (e) {}
    if (ds && data && data.v === 2) try { const light = packLight(ds); await DB.put(meta, light); return { ok: true, data: light }; } catch (e) {}
    PJ.mem.set(meta.id, { meta, data, t: Date.now() }); return { ok: false, data };
  }
  const causeStock = () => t(/Quota/i.test(PJ.err) ? 'st.plein' : /Security|NotAllowed/i.test(PJ.err) ? 'st.bloque' : 'st.autre') + (PJ.err ? ' [' + PJ.err + ']' : '');
  const isSaved = id => PJ.list.some(m => m.id === id);
  const byRecent = () => PJ.list.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));
  const metaObj = () => JSON.parse(JSON.stringify({ id: PJ.id, file: S.name, company: S.company.trim(), cutoff: S.cutoff, updated: Date.now(), sum: resume(), vers: versionsDe(PJ.id), state: stateObj() }));
  const upsert = m => { if (PJ.trash.some(x => x.id === m.id)) return; m.vers = versionsDe(m.id); const i = PJ.list.findIndex(x => x.id === m.id); if (i >= 0) PJ.list[i] = m; else PJ.list.push(m); renderProjects(); };
  /* enregistre le fichier et les saisies du projet courant */
  function keepProject() {
    const id = PJ.id, meta = metaObj(); S.kept = null; store.set('active', id);
    poser(meta, S.packed, S.ds).then(r => {
      upsert(meta); if (PJ.id !== id || S.sample || S.empty) return;
      if (r.ok) S.packed = r.data; S.kept = r.ok; renderInfo();
    });
  }
  /* enregistre les saisies du projet courant (le fichier, lui, ne change pas) */
  function flushNow() {
    clearTimeout(PJ.timer); PJ.timer = null;
    if (S.sample || S.empty || !S.packed || !isSaved(PJ.id)) return;
    const meta = metaObj(); DB.put(meta).then(() => upsert(meta), () => {});
  }
  function saveState() {
    if (S.sample || S.empty || !S.packed) return;
    try { localStorage.setItem('zakat.last', JSON.stringify({ id: PJ.id, state: stateObj() })); } catch (e) {}    /* copie immédiate des saisies, en cas de rechargement brusque */
    clearTimeout(PJ.timer); PJ.timer = setTimeout(flushNow, 400);
  }
  async function openProject(id) {
    flushNow();
    let sv = null; try { sv = await DB.get(id); } catch (e) { pjMsg('st.lecture', true); if (PJ.id === id && !courant()) PJ.id = newId(); return false; }      /* lecture impossible : rien n'est effacé */
    if (!sv) { try { await DB.del(id); } catch (e) {} PJ.list = PJ.list.filter(m => m.id !== id); renderProjects(); return false; }
    try { const last = JSON.parse(localStorage.getItem('zakat.last')); if (last && last.id === id && last.state && (last.state.ts || 0) > ((sv.state && sv.state.ts) || 0)) sv.state = last.state; } catch (e) {}
    PJ.id = id; store.set('active', id); S.madeNew = false; showError('');
    const ok = tryRestore(sv);
    if (ok) { renderRatioCalc(); renderAct(); applyStatic(); }
    renderProjects();
    return ok;
  }
  /*{{GESTION}}*/
  /*{{VERSIONS}}*/
  /*{{ENCOURS}}*/
  /*{{LOTS}}*/

  const pjLabel = m => t('pj.opt', { name: m.company || m.file || t('pj.noname'), date: fmtDate(m.cutoff) }) + (m.company && m.file ? ' — ' + m.file : '');
  function renderProjects() {
    const sel = $('pj-select'); if (!sel) return;
    const list = byRecent(), saved = isSaved(PJ.id), opts = [];
    if (S.sample) opts.push(['__sample', t('pj.sample')]);
    if (!saved) opts.push([PJ.id || '', t('pj.empty')]);
    for (const m of list) opts.push([m.id, pjLabel(m)]);
    sel.innerHTML = opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
    sel.value = S.sample ? '__sample' : PJ.id || '';
    $('pjbar').classList.toggle('sans', S.sample || !saved); for (const id of ['pj-his', 'pj-ren', 'pj-exp', 'pj-del']) $(id).hidden = S.sample || !saved || (id === 'pj-exp' && !PJ.dl);
    renderVue();
  }
  /* Projet en fichier : le fichier comptable importé et toutes les saisies, pour le reprendre sur un autre poste ou le transmettre. Rien n'est envoyé. */
  const PJ_APP = 'zakat-binomial';
  /* message bref en bas de l'écran, avec au besoin un bouton (annuler une suppression) */
  function pjMsg(k, err, act) {
    const e = $('pj-msg'); e.className = 'gd-msg' + (err ? ' error' : ''); e.textContent = ''; const s = document.createElement('span'); s.textContent = t(k); e.append(s);
    if (act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = act.t; b.addEventListener('click', () => { e.hidden = true; act.f(); }); e.append(b); }
    e.hidden = false; clearTimeout(PJ.msg); PJ.msg = setTimeout(() => { e.hidden = true; }, act ? 15000 : 8000);
  }
  /* un fichier de projet vient de l'extérieur : textes neutralisés, nombres vérifiés, structure contrôlée avant toute reprise */
  function readProject(text) {
    const o = JSON.parse(text); if (!o || o.app !== PJ_APP || !o.state || !packed(o.data)) throw new Error('format');
    return Object.assign(nettoyer(o.state, o.data), { H: hvLire(o, nettoyer) });
  }
  function nettoyer(state, data) {
    if (!state || typeof state !== 'object') throw new Error('format');
    const propre = x => typeof x === 'string' ? x.replace(/[<>"]/g, c => ({ '<': '‹', '>': '›', '"': '”' }[c])) : Array.isArray(x) ? x.map(propre) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== '__proto__').map(([k, v]) => [k, propre(v)])) : x;
    const nb = (v, d) => v == null || v === '' || !Number.isFinite(+v) ? d : +v, st = propre(state), d = data, p = {};
    for (const k in ZAKAT.DEFAULTS) if (st.p && k in st.p) { const def = ZAKAT.DEFAULTS[k], v = st.p[k]; p[k] = typeof def === 'boolean' ? !!v : k === 'baseNisab' ? (v === 'argent' ? 'argent' : 'or') : def === null || typeof def === 'number' ? nb(v, def) : v; }
    { const q = st.pl; st.pl = q && typeof q === 'object' && Number.isInteger(q.id) ? Object.assign(q, { du: nb(q.du, 0), au: nb(q.au, 0), fin: nb(q.fin, 0), n: nb(q.n, 0), nDiff: nb(q.nDiff, 0), as: q.as && typeof q.as === 'object' ? Object.assign(q.as, { n: nb(q.as.n, 0), pm: nb(q.as.pm, 0), somme: nb(q.as.somme, 0), autre: nb(q.as.autre, 0) }) : {} }) : null; }
    st.p = p; st.cutoff = nb(st.cutoff, 0); st.cloture = nb(st.cloture, st.cutoff); st.gold = nb(st.gold, null); st.silver = nb(st.silver, null); st.paye = nb(st.paye, 0); st.ts = Date.now();
    if (!/^20\d{6}$/.test(String(st.cutoff))) throw new Error('date');
    if (Array.isArray(st.associes)) st.associes = st.associes.map(a => Object.assign({}, a, { nom: String((a && a.nom) || ''), pct: nb(a && a.pct, 0), fpz: nb(a && a.fpz, 0) }));
    if (!Array.isArray(d.A) || !Array.isArray(d.X) || !d.m) throw new Error('data');
    for (const g of d.E || d.R) if (!d.A[g[0]] || (g[1] && !d.X[g[1] - 1]) || ![g[2], g[3], g[4]].every(Number.isFinite)) throw new Error('data');
    return { state: st, data: d };
  }
  async function importProject(text) {
    let sv; try { sv = readProject(text); } catch (e) { pjMsg('pj.bad', true); return false; }
    flushNow();
    const st = sv.state, co = String(st.company || '').trim(), meme = PJ.list.find(m => m.cutoff === st.cutoff && m.file === (st.name || '') && (m.company || '') === co); let id = newId();
    if (meme) {
      const r = await demander({ titre: t('gd.dej.t'), large: true, html: `<p>${esc(t('gd.dej.p', { name: pjCourt(meme) }))}</p>`, choix: [{ id: 'maj', t: t('gd.dej.maj'), d: t('gd.dej.maj.d') }, { id: 'neuf', t: t('gd.dej.deux'), d: t('gd.dej.deux.d'), cls: 'primary' }] });
      if (!r) return false;
      if (r === 'maj') { id = meme.id; if (!(courant() && PJ.id === id) && !(await openProject(id))) return false; await figerDonnees('avant'); quitterCourant(); st.ts = Date.now(); }
    }
    const meta = { id, file: st.name || '', company: String(st.company || '').trim(), cutoff: st.cutoff, updated: Date.now(), vers: versionsDe(id), state: st };
    const pose = await poser(meta, sv.data);
    upsert(meta);
    await hvReposer(id, sv.H);
    const ok = await openProject(id); pjMsg(ok ? 'pj.imported' : 'pj.bad', !ok);
    if (ok) goTab('simulation');
    return ok;
  }
  /* Fichier conservé en entier : comptes, tiers, journaux et libellés sont rangés dans des tables, chaque écriture n'en garde que les numéros.
     Les écritures d'origine ne sont jamais modifiées. */
  function packData(ds) {
    const acc = new Map(), aux = new Map(), jm = new Map(), lm = new Map(), A = [], X = [], J = [], L = [], E = [];
    const str = (m, arr, v) => { let i = m.get(v); if (i == null) { i = arr.length; m.set(v, i); arr.push(v); } return i; };
    for (const e of ds.entries) {
      let ai = acc.get(e.c); if (ai == null) { ai = A.length; acc.set(e.c, ai); A.push([e.c, e.cl || '', e.ty || '']); } else if (!A[ai][1] && e.cl) A[ai][1] = e.cl;
      let xi = 0; if (e.a) { xi = aux.get(e.a); if (xi == null) { X.push([e.a, e.al || '']); xi = X.length; aux.set(e.a, xi); } }
      E.push([ai, xi, e.d, e.db, e.cr, e.an ? 1 : 0, str(jm, J, e.j || ''), str(lm, L, e.l || ''), str(lm, L, e.n || ''), str(lm, L, e.lt || '')]);
    }
    return { v: 2, A, X, J, JL: J.map(j => (ds.journals && ds.journals.get && ds.journals.get(j)) || ''), L, E, m: { totD: ds.totD, totC: ds.totC, ecart: ds.ecart, dmin: ds.dmin, dmax: ds.dmax, joint: ds.joint || 0, hasAN: ds.hasAN, bad: ds.bad, lines: ds.lines, kind: ds.kind, fec: !!ds.fec } };
  }
  /* forme allégée (écritures regroupées par compte, tiers et date : mêmes soldes, sans journaux ni libellés) : ancien format, et repli quand la place manque */
  function packLight(ds) {
    const acc = new Map(), aux = new Map(), agg = new Map(), A = [], X = [];
    for (const e of ds.entries) {
      let ai = acc.get(e.c); if (ai == null) { ai = A.length; acc.set(e.c, ai); A.push([e.c, e.cl || '', e.ty || '']); } else if (!A[ai][1] && e.cl) A[ai][1] = e.cl;
      let xi = 0; if (e.a) { xi = aux.get(e.a); if (xi == null) { X.push([e.a, e.al || '']); xi = X.length; aux.set(e.a, xi); } }
      const k = ai + '|' + xi + '|' + e.d + '|' + (e.an ? 1 : 0); let g = agg.get(k);
      if (!g) { g = [ai, xi, e.d, 0, 0, e.an ? 1 : 0]; agg.set(k, g); }
      g[3] += e.db; g[4] += e.cr;
    }
    const R = [...agg.values()]; for (const g of R) { g[3] = Math.round(g[3] * 100) / 100; g[4] = Math.round(g[4] * 100) / 100; }
    return { A, X, R, m: { totD: ds.totD, totC: ds.totC, ecart: ds.ecart, dmin: ds.dmin, dmax: ds.dmax, joint: ds.joint || 0, hasAN: ds.hasAN, bad: ds.bad, lines: ds.lines, kind: ds.kind, fec: !!ds.fec } };
  }
  const packed = pk => !!pk && ((pk.E && pk.E.length) || (pk.R && pk.R.length));
  const unpackData = pk => { const A = pk.A, X = pk.X, base = g => ({ d: g[2], c: A[g[0]][0], cl: A[g[0]][1], ty: A[g[0]][2], a: g[1] ? X[g[1] - 1][0] : '', al: g[1] ? X[g[1] - 1][1] : '', db: g[3], cr: g[4], an: !!g[5] });
    return pk.E ? Object.assign({ journals: new Map(pk.J.map((j, i) => [j, pk.JL[i]])), entries: pk.E.map(g => Object.assign(base(g), { j: pk.J[g[6]], l: pk.L[g[7]], n: pk.L[g[8]], lt: pk.L[g[9]] })) }, pk.m)
      : Object.assign({ journals: new Map(), entries: pk.R.map(g => Object.assign(base(g), { j: '', l: '' })) }, pk.m); };
  const stateObj = () => ({ v: 2, ts: Date.now(), company: S.company, cur: S.cur, name: S.name, id: S.id, chart: S.chart, custom: S.custom ? [...S.custom.values()] : null, overrides: S.overrides, arb: S.arb, cutoff: S.cutoff, cloture: S.cloture, tauxAuto: S.tauxAuto,
    gold: S.gold, silver: S.silver, p: S.p, forme: S.forme, associes: S.associes, rc: S.rc, firstYear: S.firstYear, per: S.per, chartSeen: S.chartSeen, tab: S.tab,
    regles: S.regles, meth: S.meth, mat: S.mat, dec: S.dec, hist: S.hist, rapproche: S.rapproche, anomVues: S.anomVues, pxm: S.pxm, pxRefOk: S.pxRefOk, paye: S.paye, loan: S.loan, tauxPerso: S.tauxPerso, tauxJust: S.tauxJust, stk: S.stk, metier: S.metier, pl: S.pl, clos: S.clos, aj: S.aj, orig: S.orig, rules: RULES.VERSION });
  const readSession = () => {                 /* ancien emplacement : un seul fichier */
    try { const b = sess.get('data'); if (!b) return null; let state = null; try { state = JSON.parse(sess.get('state')); } catch (e) {} return { state, data: JSON.parse(b) }; } catch (e) { return null; }
  };
  function tryRestore(sv) {
    if (!sv || !packed(sv.data)) return false;
    try { if (restoreAll(sv)) return true; } catch (e) {}
    S.restoring = true;
    try { S.tbl = null; S.cols = null; S.name = ''; load(unpackData(sv.data), (sv.state && sv.state.name) || '', false); return true; } catch (e) { return false; } finally { S.restoring = false; }
  }
  function restoreAll(sv) {
    {
      if (!sv.state) return false;
      const st = sv.state, ds = unpackData(sv.data);
      S.ds = ds; S.packed = sv.data; S.tbl = null; S.cols = null; S.sample = false; S.empty = false; S.kept = !PJ.mem.has(PJ.id); S.name = st.name || ''; S.kind = ds.kind; S.id = st.id || '';
      S.chart = ZAKAT.CHART_IDS.includes(st.chart) ? st.chart : 'pcg'; S.custom = st.custom && st.custom.length ? new Map(st.custom.map(r => [r[0], r])) : null; S.overrides = st.overrides || {}; S.arb = st.arb || {};
      S.cutoff = st.cutoff; S.cloture = st.cloture; S.tauxAuto = !!st.tauxAuto; S.gold = st.gold || null; S.silver = st.silver || null;
      if ('company' in st) setCompany(st.company || '');
      if (/^[A-Z]{3}$/.test(st.cur || '') && st.cur !== S.cur) { S.cur = st.cur; store.set('cur', S.cur); setLocale(); }
      S.p = Object.assign({}, ZAKAT.DEFAULTS, st.p); S.forme = st.forme || 'cap'; S.associes = st.associes && st.associes.length ? st.associes : [{ nom: '', pct: 100, fpz: 0, concerne: true }];
      if (st.rc) S.rc = st.rc; S.firstYear = !!st.firstYear; S.chartSeen = !!st.chartSeen; S.showInfos = null; S.fpzWho = 0; S.cls = null; S.restoredTab = st.tab;
      /* dossiers enregistrés avant la version cabinet : ces champs manquent, ils prennent leur valeur de départ */
      proReset(); Object.assign(S, { regles: st.regles >= 2 ? st.regles : 1, meth: st.regles >= 1 ? st.meth || {} : RULES.anciennes(st.meth), mat: Object.assign({}, RULES.MATERIALITE, st.mat || {}), dec: st.dec || {}, hist: Array.isArray(st.hist) ? st.hist : [], rapproche: !!st.rapproche, anomVues: !!st.anomVues,
        pxm: st.pxm || {}, pxRefOk: !!st.pxRefOk, paye: st.paye || 0, loan: st.loan || null, tauxPerso: !!st.tauxPerso, tauxJust: st.tauxJust || '', stk: st.stk || {}, metier: litMetier(st.metier), pl: st.pl && typeof st.pl === 'object' ? st.pl : null, clos: ['oui', 'non'].includes(st.clos) ? st.clos : '', aj: litAj(st.aj), per: litPer(st.per, st), orig: Object.fromEntries(Object.entries(st.orig || {}).filter(x => RULES.ORIGINES.includes(x[1]))) });
      refresh(true); setInputs(); renderAssoc(); renderCols(); renderMeth(); loadPx(true);
      if (S.custom) { $('btn-mapclear').hidden = false; const ms = $('map-status'); ms.hidden = false; ms.textContent = t('s1.map.ok', { n: S.custom.size }); }
      return true;
    }
  }

  const emptyDs = () => ({ entries: [], totD: 0, totC: 0, ecart: 0, dmin: null, dmax: null, hasAN: true, bad: 0, lines: 0, kind: 'balance', fec: false });
  /* état de départ : aucun fichier, tous les montants à zéro */
  const loadEmpty = () => { showError(''); S.tbl = null; S.cols = null; load(emptyDs(), '', false, true); };
  /* le nom de l'entreprise suit le projet */
  const setCompany = v => { S.company = v; store.set('company', v); for (const id of ['p-company', 'rp-company']) { const el = $(id); if (el) el.value = v; } renderCompany(); };
  function load(ds, name, sample, empty) {
    /* même fichier rechargé (version corrigée de la comptabilité) : on garde les paramètres, les corrections, les associés et le classement */
    const rempl = !!name && S.remplace === name; if (!empty) S.remplace = null;            /* mise à jour demandée par l'utilisateur, même si le fichier porte un autre nom */
    if (!sample && !empty && !S.sample && !S.empty && S.ds && (rempl || (S.name === name && S.kind === ds.kind))) {
      ds = rejoindre(ds); const pk = packData(ds), pareil = memePack(pk, S.packed); if (!pareil) figerDonnees(PN.muet ? 'pennylane' : 'fichier');      /* l'ancienne comptabilité reste dans l'historique du dossier */
      const auBout = S.cutoff === S.cloture, avant = S.cutoff;
      if (rempl && S.name !== name) { log('import', ['gd.log'], S.name, name); const f2 = FEC.fromFilename(name); S.name = name; S.id = (f2 && f2.siren) || S.id; S.pl = null; if (ds.kind !== 'journal' && f2 && f2.cloture) S.cutoff = S.cloture = f2.cloture; }
      S.kind = ds.kind; S.ds = ds; S.showInfos = null; S.reloaded = true;
      if (ds.kind === 'journal') { const fn = FEC.fromFilename(name); S.cloture = fn && fn.cloture >= ds.dmin && fn.cloture <= ds.dmax ? fn.cloture : ds.dmax; if (auBout || !(avant >= ds.dmin && avant <= dateMax(ds))) { S.cutoff = S.cloture; if (avant > S.cloture && avant <= dateMax(ds)) S.cutoff = S.cloture = avant; } }
      if (S.cutoff !== avant) perSuit();
      S.packed = pareil ? S.packed : pk; S.kept = null; S.hw = null;
      refresh(true); setInputs(); renderAssoc(); renderCols(); flashResult(); if (!PN.muet) { loadPx(); keepProject(); }
      return;
    }
    S.reloaded = false;
    /* un autre fichier importé alors que le projet courant est enregistré : c'est un nouveau projet, le précédent reste dans la liste */
    S.madeNew = false;
    if (!sample && !empty && !S.restoring && isSaved(PJ.id)) { flushNow(); PJ.id = newId(); S.madeNew = true; setCompany(''); }
    else if (!S.booting && !S.restoring && (sample || empty || (!sample && S.ds && !S.sample && !S.empty && S.name !== name))) setCompany('');
    if (!sample && !S.booting) { S.gold = null; S.silver = null; }            /* un prix saisi à la main appartient à son projet */
    S.ds = ds; S.name = name; S.sample = !!sample; S.empty = !!empty; S.kind = ds.kind; S.overrides = {}; S.arb = {}; S.chartSeen = false; S.firstYear = false; S.showInfos = null; proReset();
    const fn = FEC.fromFilename(name);
    S.id = (fn && fn.siren) || '';
    if (ds.kind === 'journal') S.cutoff = fn && fn.cloture >= ds.dmin && fn.cloture <= ds.dmax ? fn.cloture : ds.dmax;
    else S.cutoff = fn && fn.cloture ? fn.cloture : today();
    S.cloture = S.cutoff; S.per = { m: 'ex', du: 0 }; S.tauxAuto = !sample;
    S.chart = sample || ds.fec ? 'pcg' : S.chartUser;
    Object.assign(S.p, { taux: sample ? LUN : SOL, moisActivite: null, ratioTitresLT: ZAKAT.DEFAULTS.ratioTitresLT, valeurTIT: null, valeurTLT: null, complementStocks: 0, partCT: 0, creancesPerdues: 0, stocksInvendus: 0,
      interetsAutres: 0, interetsRecus: 0, prixOr: sample ? 50 : S.gold, prixArgent: sample ? 0.6 : S.silver });
    S.associes = sample ? [{ nom: '', pct: 40, fpz: 3000, concerne: true }, { nom: '', pct: 60, fpz: 6000, concerne: true }] : [{ nom: '', pct: 100, fpz: 0, concerne: true }];
    S.forme = sample ? 'ind' : 'cap'; S.fpzWho = 0;
    refresh(true);
    if (!sample && !empty && !S.restoring && deduit() === 'revente') S.metier = { lib: '', type: 'revente', src: 'comptes' };      /* à confirmer par l'utilisateur */
    S.p.interetsRecus = S.det.interetsRecus;
    /* le fichier importé devient un projet enregistré dans le navigateur ; l'exemple et l'état vide ne sont pas enregistrés */
    if (sample || empty) S.packed = null; else { S.packed = packData(ds); S.kept = null; }
    setInputs(); refresh(false); renderAssoc(); renderCols(); renderMeth(); if (!PN.muet) loadPx(true);
    if (!sample && !empty) { if (!PN.muet) keepProject(); } else if (empty && PJ.id && !S.booting) store.set('active', PJ.id);
    renderProjects();
  }
  function loadTable(tbl, name) {
    const g = FEC.guess(tbl);
    S.tbl = tbl; S.cols = g.cols; S.pendingName = name;
    if (!g.ok) { renderCols(); $('cols').open = true; showError('err.cols'); return; }
    load(Object.assign(FEC.build(tbl, g.cols, g.kind), { fec: g.fec }), name, false);
  }
  let xlsxLoading = null;
  const ensureXLSX = () => window.XLSX ? Promise.resolve() : (xlsxLoading = xlsxLoading || new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = () => ok(); s.onerror = () => { xlsxLoading = null; ko(new Error('err.xlsx')); }; document.head.appendChild(s);
  }));
  async function openFile(file) {
    showError('');
    try {
      const buf = await file.arrayBuffer();
      if (/\.json$/i.test(file.name)) { await importProject(new TextDecoder().decode(buf)); return; }
      if (/\.(xlsx|xlsm|xls|ods)$/i.test(file.name)) {
        try { await ensureXLSX(); } catch (e) { showError('err.xlsx'); return; }
        const wb = XLSX.read(buf, { type: 'array', cellDates: true }), ws = wb.Sheets[wb.SheetNames[0]];
        loadTable(FEC.fromRows(XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' })), file.name);
      } else loadTable(FEC.table(FEC.decode(buf)), file.name);
    } catch (err) { showError(err && err.code ? err.code : 'err.read'); }
  }
  const loadSample = () => { showError(''); const ds = FEC.parse($('sample-fec').textContent.replace(/^\r?\n/, '')); S.tbl = ds.table; S.cols = ds.cols; load(ds, '552100554FEC20251231.txt', true); };

  const ROLE_KEYS = [['account', 'col.account'], ['label', 'col.label'], ['date', 'col.date'], ['debit', 'col.debit'], ['credit', 'col.credit'], ['balance', 'col.balance'], ['sens', 'col.sens'], ['type', 'col.type'], ['journal', 'col.journal'], ['aux', 'col.aux']];
  function renderCols() {
    const tbl = S.tbl; if (!tbl) { $('cols').hidden = true; return; }
    $('cols').hidden = false;
    const names = tbl.header.map((h, i) => h || t('col.n', { n: i + 1 }));
    $('cols-form').innerHTML = ROLE_KEYS.map(([r, k]) => `<div class="field"><label for="col-${r}">${esc(t(k))}</label><select id="col-${r}" data-role="${r}"><option value="">${esc(t('col.none'))}</option>` +
      names.map((n, i) => `<option value="${i}"${S.cols && S.cols[r] === i ? ' selected' : ''}>${esc(n)}</option>`).join('') + '</select></div>').join('');
    $('cols-preview').innerHTML = '<tr>' + names.map(n => `<th>${esc(n)}</th>`).join('') + '</tr>' +
      tbl.rows.slice(0, 4).map(r => '<tr>' + names.map((n, i) => `<td>${esc(r[i] instanceof Date ? iso(FEC.date(r[i])) : r[i] == null ? '' : r[i])}</td>`).join('') + '</tr>').join('');
  }
  function applyCols() {
    const cols = {}; document.querySelectorAll('#cols-form select').forEach(s => { if (s.value !== '') cols[s.dataset.role] = +s.value; });
    for (const k of ['journalLib', 'auxLib', 'entry']) if (S.cols && S.cols[k] != null) cols[k] = S.cols[k];
    if (cols.account == null || !((cols.debit != null && cols.credit != null) || cols.balance != null)) { showError('err.cols'); return; }
    showError('');
    try { S.cols = cols; load(FEC.build(S.tbl, cols), S.pendingName || S.name, false); } catch (err) { showError(err && err.code ? err.code : 'err.read'); }
  }
  function importMapping(text) {
    let rows; try { rows = FEC.table(text).rows; } catch (e) { rows = []; }
    const valid = new Set(ZAKAT.ORDER.concat('RES')), map = new Map();
    for (const r of rows) {
      const k = String(r[0] == null ? '' : r[0]).trim(), cats = r.slice(1).map(c => String(c == null ? '' : c).trim().toUpperCase()).filter(c => valid.has(c));
      if (k && cats.length) map.set(k, [k, cats[0], cats[1] || cats[0], []]);
    }
    const st = $('map-status'); st.hidden = false;
    if (!map.size) { st.textContent = t('s1.map.ko'); return; }
    S.custom = map; S.overrides = {}; st.textContent = t('s1.map.ok', { n: map.size }); $('btn-mapclear').hidden = false;
    if (S.ds) refresh(true);
  }

  function setInputs() {
    renderPer();
    $('p-taux').value = S.tauxPerso ? 'perso' : String(S.p.taux); $('f-p-tauxp').hidden = $('f-p-tauxj').hidden = !S.tauxPerso;
    $('p-tauxp').value = S.tauxPerso ? new Intl.NumberFormat(S.lang === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 4 }).format(S.p.taux * 100) : ''; $('p-tauxj').value = S.tauxJust; $('p-paye').value = fmtIn(S.paye);
    $('p-mois').value = S.p.moisActivite ? String(S.p.moisActivite) : '';
    $('p-or').value = fmtIn(S.p.prixOr); $('p-ag').value = fmtIn(S.p.prixArgent); $('p-base').value = S.p.baseNisab; $('p-cur').value = S.cur;
    $('p-forme').value = S.forme; $('p-chart').value = S.chart; if (document.activeElement !== $('p-metier')) $('p-metier').value = S.metier.lib;
    $('p-mtype').innerHTML = ['', ...ZAKAT.TYPES].map(k => `<option value="${k}">${esc(t('mt.' + (k || 'vide')))}</option>`).join(''); $('p-mtype').value = S.metier.type;
    $('p-stock').value = fmtIn(S.p.complementStocks); $('p-ct').value = fmtIn(S.p.partCT); $('p-perdues').value = fmtIn(S.p.creancesPerdues); $('p-invendus').value = fmtIn(S.p.stocksInvendus);
    $('p-intpay').value = fmtIn(S.p.interetsAutres); $('p-intrec').value = fmtIn(S.p.interetsRecus);
    $('p-ratio').value = String(Math.round(S.p.ratioTitresLT * 100));
    $('p-vtit').value = S.p.valeurTIT != null ? nfIn.format(S.p.valeurTIT) : ''; $('p-vtlt').value = S.p.valeurTLT != null ? nfIn.format(S.p.valeurTLT) : '';
    for (const k of ['ac', 'ai', 'dct']) $('r-' + k).value = fmtIn(S.rc[k]);
  }

  /* ----- Calcul et affichage ----- */
  const noPrice = () => S.p.baseNisab === 'argent' ? !(S.p.prixArgent > 0) : !(S.p.prixOr > 0);
  function refresh(recalc) {
    S.associes.forEach((a, i) => {
      if (!a.detail) return;
      a.fpz = Math.max(0, ZAKAT.fpz(a.detail, S.p));
      const inp = $('as-fpz-' + i); if (inp && document.activeElement !== inp) inp.value = fmtIn(a.fpz);
    });
    pipeline(recalc); afterCompute();
    renderInfo(); renderResult(); renderCalc(); renderHints(); renderStock(); renderOri(); renderEnc(); renderDossiers(); renderChecks(); renderSyn(); renderFia(); renderLoan(); renderForme(); renderLicite(); renderNisab(); updateAssoc(); renderPaye(); renderHist();
    $('fpz-total').textContent = fpzTotal(); fpzHints();
    renderAccounts();
    if (S.tab === 'rapport') renderReport();
    saveState(); stamp(); uxSync();
  }
  /* heure du dernier calcul, et surlignage bref du résultat quand il vient d'être refait à la demande */
  function stamp() { let h = ''; try { h = new Intl.DateTimeFormat(LOC[S.lang], { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date()); } catch (e) {} $('res-updated').textContent = t('r.updated', { time: h }); }
  function flashResult() { const r = document.querySelector('.result'); r.classList.add('flash'); setTimeout(() => r.classList.remove('flash'), 900); }
  function renderInfo() {
    const f = S.ds, n = new Set(S.bals.map(b => b.compte)).size, item = (k, v, cls) => `<div><dt>${esc(t(k))}</dt><dd${cls ? ` class="${cls}"` : ''}>${v}</dd></div>`;
    if (S.empty) { $('fileinfo').innerHTML = `<p class="small">${esc(t('s1.empty'))}</p>`; return; }
    $('fileinfo').innerHTML = (S.sample ? `<p><span class="tag">${esc(t('x.example'))}</span> <span class="small">${esc(t('s1.sample'))}</span></p>` : '') + '<dl>' +
      item('f.file', esc(S.name)) + item('f.kind', esc(t('f.kind.' + S.kind))) + (S.id ? item('f.id', esc(S.id), 'num') : '') +
      (S.kind === 'journal' ? item('f.period', `${fmtDate(f.dmin)} – ${fmtDate(f.dmax)}`, 'num') : '') +
      item('f.lines', numf(f.lines), 'num') + item('f.accounts', numf(n), 'num') +
      item('f.debit', money(f.totD), 'num') + item('f.credit', money(f.totC), 'num') +
      item('f.check', Math.abs(f.ecart) < 0.01 ? `<span class="tag ok">${esc(t('f.ok'))}</span>` : `<span class="tag">${esc(t('f.gap', { amount: money(f.ecart) }))}</span>`) + '</dl>' +
      (S.reloaded ? `<p class="small"><span class="tag ok">${esc(t('st.done'))}</span> ${esc(t('f.reloaded'))}</p>` : '') +
      (f.bad ? `<p class="error small">${esc(t('w.skipped', { n: f.bad }))}</p>` : '') +
      (S.madeNew ? `<p class="small">${esc(t('f.newpj'))}</p>` : '') +
      precInfo() + plInfo() + (S.sample || S.kept == null ? '' : S.kept ? `<p class="small muted">${esc(t('f.kept'))}</p>` : `<div class="note-box small" id="non-garde"><p>${esc(t('f.notkept'))} ${esc(causeStock())}</p>${PJ.dl ? `<button type="button" data-gd="exp">${esc(t('pj.export1'))}</button>` : ''}</div>`);
  }
  function renderResult() {
    const r = S.res, h = hijri(S.cutoff), np = noPrice();
    $('res-sample').textContent = t(S.empty ? 'r.empty' : 'r.sample'); $('res-sample').hidden = !S.sample && !S.empty;
    $('res-zakat').textContent = money(r.zakatDue);
    $('res-sub').textContent = S.empty ? t('r.sub.empty') : !r.auDessus ? t('r.sub.below') : r.quoteConcernee < 1 ? t('r.sub.part', { rate: tauxLabel(), pct: pctf(r.quoteConcernee * 100, 2) }) : t('r.sub.rate', { rate: tauxLabel() });
    $('res-fz').textContent = money(r.fczCorrigee); $('res-fz').title = t('fz.open'); $('res-fz').disabled = !!S.empty; $('fz-open').hidden = !!S.empty;
    $('res-date').textContent = t('r.at', { date: fmtDate(S.cutoff) }) + (h ? ' · ' + h : '');
    $('res-nisab').textContent = np ? '—' : money(r.nisab);
    $('res-seuil').innerHTML = S.empty ? '' : np ? `<span class="tag">${esc(t('r.nogold'))}</span>` : r.auDessus ? `<span class="tag ok">${esc(t('r.above'))}</span>` : `<span class="tag">${esc(t('r.below'))}</span>`;
    renderPer();
  }
  function calcRows() {
    const r = S.res, tt = r.t, p = r.p, cnt = c => { const n = S.rows.filter(x => x.cat === c).length; return n === 1 ? t('l.src.one') : t('l.src.n', { n }); };
    const rows = [['', t('l.liq'), cnt('LIQ'), tt.LIQ, '', 'liquidites']];
    if (r.ajLiq) rows.push([r.ajLiq > 0 ? '+' : '–', t('rc.ajliq'), t('l.src.entered'), Math.abs(r.ajLiq), '', 'liquidites']);
    if (tt.TIT || p.valeurTIT != null) rows.push(['+', t('l.tit'), p.valeurTIT != null ? t('l.src.market') : cnt('TIT'), r.titresCT, '', 'titres']);
    rows.push(['+', t('l.cre'), cnt('CRE'), tt.CRE, '', 'creances']);
    if (r.ajCre) rows.push(['+', t('rc.ajcre'), t('l.src.entered'), r.ajCre, '', 'creances']);
    rows.push(['+', t('l.stk'), stkActif() ? (tt.STK ? t(stkActif().hors > 0 && stkActif().ajout ? 'stk.src.plus' : 'stk.src', { amount: money(tt.STK) }) : t('stk.src.seul')) : cnt('STK'), ZAKAT.r2(tt.STK + r.stockCorr), '', 'stocks']);
    if (p.complementStocks) rows.push(['+', t('l.stkadj'), S.arb.stockRule ? t('l.src.marge', { pct: pct(S.valo.taux, 2) }) : t('l.src.entered'), p.complementStocks, '', 'stocks']);
    rows.push(['=', t('l.ac'), '', r.actifsCirculants, 'tot']);
    if (p.creancesPerdues) rows.push(['–', t('l.lost'), t('l.src.entered'), p.creancesPerdues, '', 'creances']);
    if (p.stocksInvendus) rows.push(['–', t('l.unsold'), t('l.src.entered'), p.stocksInvendus, '', 'stocks']);
    if (tt.TLT || p.valeurTLT != null) rows.push(['+', t('l.tlt'), t('l.src.ratio', { pct: Math.round(p.ratioTitresLT * 100), amount: money(r.titresLTBase) }), r.titresLT, '', 'titres']);
    rows.push(['–', t('l.dct'), cnt('DCT') + (tt.INT ? ' · ' + t('l.src.accr', { amount: money(tt.INT) }) : ''), r.dctBilan, '', 'dettes']);
    if (p.partCT) rows.push(['–', t('l.ct'), t('l.src.entered'), p.partCT, '', 'dettes']);
    if (r.ajDet) rows.push(['–', t('rc.ajdet'), t('l.src.entered'), r.ajDet, '', 'dettes']);
    if (r.origine && r.origine.nonDeduit) rows.push(['+', t('rc.origine'), t('l.src.ori', { pct: pct(r.origine.ratio, 2) }), r.origine.nonDeduit, '', 'aaoifi']);
    rows.push(['=', t('l.fz'), '', r.fcz, 'tot']);
    rows.push(['+', t('l.intpay'), '', r.interetsAPayer, r.interetsAPayer ? '' : 'zero', 'interets']);
    rows.push(['–', t('l.intrec'), '', p.interetsRecus, p.interetsRecus ? '' : 'zero', 'interets']);
    rows.push(['=', t('l.fzc'), '', r.fczCorrigee, 'tot']);
    rows.push(['', t('l.zakat', { rate: tauxLabel() }), r.auDessus ? '' : t('l.src.below'), r.auDessus ? r.zakat : r.zakatTheorique, 'fin', 'taux']);
    return rows;
  }
  function renderCalc() {
    $('calc').innerHTML = calcRows().map(([sg, lbl, src, v, cls, m]) =>
      `<tr class="${cls || ''}"><td class="sg">${sg}</td><td>${esc(lbl)}${m ? ib(m) : ''}${src ? `<span class="src">${esc(src)}</span>` : ''}</td><td class="amt num">${!S.empty && (lbl === t('l.fz') || lbl === t('l.fzc')) ? `<button type="button" class="num amtbtn" data-fz aria-haspopup="dialog" title="${esc(t('fz.open'))}">${money(v)}</button>` : money(v)}</td></tr>`).join('');
    labelInfos($('calc'));
  }
  /* ----- Composition de la fortune zakatable : ouverte depuis le montant ----- */
  /* composition de la fortune : libellé d'une correction, et état d'un compte (arbitrage encore attendu, sinon décision prise). Sert au panneau et au rapport. */
  const FZ_AJ = { valeurTIT: 'rc.tit', creancesPerdues: 'rc.depcre', stockHors: 'stk.hors', ajliq: 'rc.ajliq', ajcre: 'rc.ajcre', ajdet: 'rc.ajdet', complementStocks: 'rc.stock', stocksInvendus: 'rc.invendus', valeurTLT: 'fz.tlt', partCT: 'rc.ct', origine: 'rc.origine', interetsCourus: 'fz.intcourus', interetsAutres: 'rc.intpaid', interetsRecus: 'rc.intrec' };
  const fzAjout = a => a.id === 'ratioTLT' ? t('fz.ratio', { pct: pctf(S.res.p.ratioTitresLT * 100, 1) }) : t(FZ_AJ[a.id]);
  const fzEtat = x => { const e = x.via ? S.ap.etats.get(x.via) : null; return e && (e.st === 'todo' || e.st === 'reco') ? t('ds.' + e.st) : x.partie || x.modifie || (e && e.src === 'user') ? rowOrigin(x) : ''; };
  const fzLivre = l => l.livre == null ? '' : t('stk.remp', { amount: money(l.livre) });      /* stock réel à la place du montant comptable */
  const fzNom = id => id === 'INTERETS' ? t('fz.int') : t('cat.' + id);
  function renderFz() {
    const r = S.res, C = ZAKAT.composition(S.rows, r), neg = v => v < 0 ? sgn(v) : money(v);
    const lien = x => { const d = S.dos.find(q => q.id === x.via || q.key === x.key.split('#')[0]); return d ? 'dos:' + d.id : 'acc:' + x.compte; };
    const cpt = (x, v, why) => `<tr><td><button type="button" class="link" data-go="${esc(lien(x))}"><b class="num">${esc(x.compte)}</b> <bdi>${esc(x.lib || '—')}</bdi></button>${why ? `<span class="src">${esc(why)}</span>` : ''}</td><td class="amt num">${v}</td></tr>`;
    const aj = a => `<tr class="aj"><td>${esc(fzAjout(a))}<span class="src">${esc(t(a.id === 'interetsCourus' || a.id === 'ratioTLT' || a.id === 'origine' ? 'fz.rule' : 'l.src.entered'))}</span></td><td class="amt num">${sgn(a.montant)}</td></tr>`;
    const why = fzEtat, par = (a, b) => Math.abs(b.montant) - Math.abs(a.montant);
    $('fz-date').textContent = t('r.at', { date: fmtDate(S.cutoff) }) + ' · ' + (S.sample ? t('r.sample') : $('p-company').value.trim() || S.name || '');
    $('fz-total').textContent = money(r.fczCorrigee);
    $('fz-body').innerHTML = C.groupes.map(g => `<section><h3><span>${esc(fzNom(g.id))}</span><span class="num">${neg(g.total)}</span></h3><table class="calc fz">${g.lignes.sort(par).map(l => cpt(l.row, neg(l.montant), [fzLivre(l), why(l.row)].filter(Boolean).join(' · '))).join('')}${g.ajouts.map(aj).join('')}</table></section>`).join('') +
      (C.groupes.length ? `<table class="calc fz"><tr class="tot"><td>${esc(t('l.fzc'))}</td><td class="amt num">${money(C.total)}</td></tr></table>` : `<p class="small">${esc(t('fz.none'))}</p>`) +
      (C.hors.length ? `<details class="sub"><summary><span>${esc(t('fz.out', { n: C.hors.length }))}</span></summary><p class="small muted">${esc(t('fz.out.p'))}</p>${ZAKAT.ORDER.map(c => { const L = C.hors.filter(x => x.cat === c); return !L.length ? '' : `<h4>${esc(t('cat.' + c))}</h4><table class="calc fz">${L.sort(par).map(x => cpt(x, neg(x.montant), ZAKAT.CATS[c].zak ? t('fz.nodebt') : rowOrigin(x))).join('')}</table>`; }).join('')}</details>` : '');
  }
  function openFz() { if (S.empty) return; renderFz(); const d = $('fz-dlg'); if (!d.open) d.showModal(); d.scrollTop = 0; }
  function labelInfos(root) { root.querySelectorAll('button.i[data-m]').forEach(el => { const s = t('x.info', { topic: t('m.' + el.dataset.m + '.t') }); el.title = s; el.setAttribute('aria-label', s); }); }

  function renderHints() {
    renderPx();
    const d = S.det, p = S.p, show = (id, on) => { $('f-' + id).hidden = !on; };
    $('h-stock').textContent = d.stockVente > 0 ? t(stkActif() ? 'h.stock.corr' : 'h.stock.have', { amount: money(d.stockVente) }) + (RULES.methode(S.meth).stocks === 'vente' ? ' ' + valoTxt() : '') : t('h.stock.none');
    if (S.arb.stockRule && document.activeElement !== $('p-stock')) $('p-stock').value = fmtIn(p.complementStocks);
    if (document.activeElement !== $('p-metier')) $('p-metier').value = S.metier.lib; $('p-mtype').value = S.metier.type;
    $('h-metier').textContent = S.empty ? '' : t('p.metier.' + (S.metier.src === 'pennylane' ? 'pl' : S.pl ? 'plno' : 'hint'));
    $('h-mtype').textContent = S.empty ? '' : (S.metier.src === 'comptes' ? t('p.mtype.comptes') + ' ' : '') + (S.metier.type ? t('p.mtype.' + S.metier.type) : t('p.mtype.vide'));
    $('h-ct').textContent = d.emprunts > 0 ? t('h.ct.have', { amount: money(d.emprunts) }) + (d.partCT > 0 ? ' ' + t('h.ct.est', { est: money(d.partCT) }) : '') : t('h.ct.none');
    $('h-intpay').textContent = d.interetsCharges > 0 ? t('h.intpay.have', { amount: money(d.interetsCharges), net: money(d.interetsPayes) }) : t('h.intpay.none');
    $('h-intrec').textContent = d.interetsRecus > 0 ? t('h.intrec.have', { amount: money(d.interetsRecus) }) : t('h.intrec.none');
    $('h-vtit').textContent = d.titresCT ? t('h.tit.have', { amount: money(d.titresCT) }) : t('h.tit.none');
    $('h-vtlt').textContent = d.titresLT ? t('h.tlt.have', { amount: money(d.titresLT) }) : t('h.tlt.none');
    show('p-stock', (d.stockVente > 0 || p.complementStocks) && !toutVente()); show('p-invendus', S.res.t.STK + S.res.stockCorr > 0 || p.stocksInvendus); show('p-ct', d.emprunts > 0 || p.partCT);
    show('p-vtit', d.titresCT || p.valeurTIT != null); show('p-vtlt', d.titresLT || p.valeurTLT != null); show('p-ratio', d.titresLT || p.valeurTLT != null);
    show('p-ag', p.baseNisab === 'argent' || S.associes.some(a => a.detail && a.detail.agG));
  }
  function renderRatioCalc() {
    const c = S.rc, q = ZAKAT.ratioTitres(c.ac, c.ai, c.dct);
    $('h-rcalc').textContent = q == null ? '' : t('c.ratio.res', { fz: money(Math.max(0, c.ac - c.dct)), total: money(c.ac + c.ai), pct: Math.round(q * 100) });
    $('btn-ratio').hidden = q == null;
    if (q != null) $('btn-ratio').textContent = t('c.ratio.apply', { pct: Math.round(q * 100) });
  }

  /* Retraitements arbitrables par reclassement : comptes repérés par leur étiquette et leur catégorie d'origine ;
     le traitement de la méthode s'applique par défaut, l'autre traitement se choisit d'un clic (il reclasse ces comptes). */
  const consoOn = () => RULES.methode(S.meth).consommables === 'compter';
  const RECL = {
    doubtful: { tags: ['douteux'], def: 'NZ', alt: () => 'CRE', m: 'creances' },
    depstock: { tags: ['depstock'], def: 'STK', alt: () => 'NZ', m: 'stocks' },
    supplies: { tags: ['fourniture', 'depfour'], get def() { return consoOn() ? 'STK' : 'NZ'; }, alt: () => consoOn() ? 'NZ' : 'STK', m: 'stocks' },
    packaging: { tags: ['emballage'], def: 'NZ', alt: () => 'STK', m: 'stocks' },
    loans: { tags: ['pret'], def: 'CRE', alt: () => 'NZ', m: 'creances' },
    transit: { tags: ['transit'], def: 'STK', alt: () => 'NZ', m: 'stocks' },
    deposits: { def: 'IMF', alt: () => 'CRE', m: 'immobilisations' },
    suspense: { tags: ['attente'], def: 'NZ', alt: r => r.side === 'D' ? 'CRE' : 'DCT', m: 'compta' }
  };
  const reclRows = id => { const c = RECL[id]; return S.cls.rows.filter(r => r.defCat === c.def && (!c.tags || c.tags.some(x => r.tags.indexOf(x) >= 0))); };
  const reclNet = (rows, tag) => ZAKAT.r2(rows.reduce((s, r) => s + (!tag || r.tags.indexOf(tag) >= 0 ? r.solde : 0), 0));
  /* Retraitements chiffrés : paramètre de correction et estimation tirée du fichier. */
  const AMT = {
    stock: ['complementStocks', d => d.coef && d.complementStocks > 0 ? d.complementStocks : 0],
    ct: ['partCT', d => d.partCT],
    intpaid: ['interetsAutres', d => d.interetsPayes],
    depcre: ['creancesPerdues', d => d.douteux < 0.005 ? d.depCreances : 0],
    tit: ['valeurTIT', () => 0]
  };
  function checks() {
    if (S.empty) return [];
    const d = S.det, r = S.res, f = S.ds, p = S.p, A = S.arb, L = [], j = S.kind === 'journal';
    const add = (st, id, m, body, x) => L.push(Object.assign({ st, id, m, title: t('k.' + id + '.t'), body }, x || {}));
    const b = (id, v) => t('k.' + id + '.b', v);
    const O = (id, vals, v) => vals.map(k => ({ v: k, label: t('o.' + id + '.' + k, v) }));
    /* retraitement chiffré : oui (avec un montant) ou non ; « defNo » = la méthode ne retraite pas tant qu'on ne le demande pas */
    const amount = (on, id, m, body, defNo) => {
      if (!on) return;
      const key = AMT[id][0], val = p[key], has = key === 'valeurTIT' ? val != null : val > 0;
      const sel = has ? 'yes' : A[id] || (defNo ? 'no' : null);
      const regle = id === 'stock' && A.stockRule && S.valo.taux > 0 ? (S.valo.alertes.length ? 'todo' : 'def') : null;      /* traitement appliqué d'office : à confirmer si la marge est fragile */
      add(regle || (has ? 'done' : sel === 'no' ? (A[id] ? 'done' : 'def') : 'todo'), id, m, body, { arb: 1, opts: O(id, ['yes', 'no']), sel, field: sel === 'yes' ? { key, val } : null, act: id === 'stock' && !stkActif() ? ['stk', t('stk.open')] : null });
    };
    /* retraitement par reclassement : traitement de la méthode, ou l'autre */
    const recl = (id, vars) => {
      const rows = reclRows(id); if (!rows.length) return;
      const c = RECL[id], nDef = rows.filter(x => x.cat === x.defCat).length, nAlt = rows.filter(x => x.cat === c.alt(x)).length;
      const sel = nDef === rows.length ? 'def' : nAlt === rows.length ? 'alt' : 'mixed';
      add(sel === 'def' ? 'def' : 'done', id, c.m, b(id + (id === 'supplies' && consoOn() ? '.c' : ''), vars(rows)) + (sel === 'mixed' ? ' ' + t('k.mixed') : ''), { arb: 1, opts: O(id === 'supplies' && consoOn() ? 'suppliesc' : id, ['def', 'alt']), sel });
    };
    const one = rows => ({ amount: money(Math.abs(reclNet(rows))) });
    if (PENNYLANE.tronque(S.pl, f.ecart)) add('todo', 'tronque', 'compta', b('tronque'));
    else if (Math.abs(f.ecart) >= 0.01) add('todo', 'unbalanced', 'compta', b('unbalanced', { amount: money(f.ecart) }));
    if (j && !f.hasAN && !p.moisActivite) add(S.firstYear ? 'done' : 'todo', 'noan', 'compta', b('noan'), { act: S.firstYear ? null : ['first', t('k.noan.a')] });
    if (d.inconnus) add('todo', 'unknown', 'compta', b('unknown', { n: d.inconnus, amount: money(d.inconnusMontant) }), { act: ['accounts', t('k.unknown.a')] });
    if (S.chart !== 'pcg' && !S.custom) add(S.chartSeen ? 'done' : 'todo', 'chart', 'compta', b('chart'), { act: S.chartSeen ? null : ['seen', t('k.chart.a')] });
    { const pi = pxInfo(), want = fmtDate(S.cutoff), px = money((p.baseNisab === 'argent' ? p.prixArgent : p.prixOr) || 0);
      if (noPrice()) add('todo', 'gold', 'seuil', b('gold'));
      else if (pi.src === 'autredate') add('todo', 'goldref', 'seuil', b('goldref', { price: px, date: fmtDate(pi.date), want }));
      else if (pi.src === 'manuel' && !pi.just) add('todo', 'goldjust', 'seuil', b('goldjust', { price: px }));
      else if (pi.src === 'anterieur') add('info', 'goldprev', 'seuil', b('goldprev', { date: fmtDate(pi.date), want })); }
    const Mt = RULES.methode(S.meth);
    /* dossier calculé avant les choix du cabinet : on demande s'il faut les lui appliquer */
    if (S.regles < 2 || A.regles) add(A.regles ? 'done' : 'todo', 'regles', 'principes', b('regles'), { arb: 1, opts: O('regles', ['yes', 'no']), sel: A.regles || null });
    if (!S.sample && !A.stock && Mt.stocks === 'vente' && S.regles < 2) {
      const M = S.metier, ch = { arb: 1, opts: O('metier', ZAKAT.TYPES) }, vm = { sales: money(d.ventesM) };
      if (A.metier) { if (d.stockMarch > 0) add('done', 'metier', 'stocks', b('metier', { x: metierTxt() }), Object.assign(ch, { sel: M.type })); }
      else if (M.src === 'comptes') add('todo', 'metier', 'stocks', t('k.metier.comptes', vm), Object.assign(ch, { sel: M.type }));
      else if (!M.type && d.stockMarch > 0) add('todo', 'metier', 'stocks', t('k.metier.vide'), Object.assign(ch, { sel: null }));
      else if (M.type === 'autre' && deduit()) add('todo', 'metier', 'stocks', t('k.metier.ecart', Object.assign({ x: metierTxt() }, vm)), Object.assign(ch, { sel: M.type }));
    }
    if (stkActif()) { const q = stkData(); add(stkReport() ? 'todo' : 'done', 'stockreel', 'stocks', b('stockreel', { book: money(q.livre), real: money(q.reel), gap: sgn(q.corr) || money(0) }) + (stkReport() ? ' ' + t('stk.n.date', { date: fmtDate(stkReport()), now: fmtDate(S.cutoff) }) : ''), { act: ['stk', t('stk.open')] }); }
    if (d.stockVente > 0 && Mt.stocks === 'cout') add('info', 'stockcout', 'stocks', b('stockcout', { amount: money(d.stockVente) }));
    amount(d.stockVente > 0 && Mt.stocks === 'vente', 'stock', 'stocks', b('stock', { amount: money(d.stockVente) }) + (valoTxt() ? ' ' + valoTxt() : '') + (A.stockRule && S.valo.taux > 0 ? ' ' + t('k.stock.regle') : ''));
    amount(d.emprunts > 0, 'ct', 'dettes', b('ct', { amount: money(d.emprunts) }) + (d.partCT > 0 ? ' ' + t('k.ct.est', { est: money(d.partCT) }) : ''));
    if (d.partCTIsolee > 0) add('info', 'ctiso', 'dettes', b('ctiso', { amount: money(d.partCTIsolee) }));
    if (parOrigine() && !oriVide()) { const q = oriOuvertes(), v = { n: q.length, amount: money(ZAKAT.r2(q.reduce((s, l) => s + l.montant, 0))), nd: money(S.res.origine ? S.res.origine.nonDeduit : 0) }; add(q.length ? 'todo' : 'done', 'origdet', 'aaoifi', t('k.origdet.' + (q.length ? 'b' : 'ok'), v), { act: ['ori', t('og.open')] }); }
    if (Mt.depreciations === 'marche' && p.stocksInvendus > 0) add('info', 'aalent', 'aaoifi', b('aalent', { amount: money(p.stocksInvendus) }));
    const aaS = f => ZAKAT.r2(S.rows.filter(f).reduce((s, q) => s + Math.abs(q.solde), 0));
    if (Mt.depreciations === 'marche') { const x = aaS(q => q.cat === 'NZ' && q.tags.indexOf('depstock') >= 0); if (x) add(stkActif() ? 'done' : 'todo', 'aadep', 'aaoifi', b('aadep', { amount: money(x) }), { act: ['stk', t('stk.h')] }); }
    if (Mt.depots === 'deduire') { const x = aaS(q => q.cat === 'DCT' && RULES.cautionRecue(q)); if (x) add('info', 'aacaut', 'aaoifi', b('aacaut', { amount: money(x) })); }
    if (Mt.retenues === 'exclure') { const x = aaS(q => q.cat === 'NZ' && q.regle === 'CRE' && RULES.retenueClient(Object.assign({}, q, { defCat: q.regle }))); if (x) add('info', 'aaret', 'aaoifi', b('aaret', { amount: money(x) })); }
    amount(d.interetsPayes > 0, 'intpaid', 'interets', b('intpaid', { amount: money(d.interetsCharges), net: money(d.interetsPayes) }));
    if (d.titresLT) {
      const ch = p.valeurTLT != null || p.ratioTitresLT !== ZAKAT.DEFAULTS.ratioTitresLT, sel = ch ? 'yes' : A.tlt || null;
      add(ch || sel === 'no' ? 'done' : 'todo', 'tlt', 'titres', b('tlt', { amount: money(d.titresLT), pct: Math.round(p.ratioTitresLT * 100), base: money(r.titresLTBase), value: money(r.titresLT) }), { arb: 1, opts: O('tlt', ['yes', 'no']), sel });
    }
    amount(d.titresCT, 'tit', 'titres', b('tit', { amount: money(d.titresCT) }));
    amount(d.depCreances > 0, 'depcre', 'creances', b('depcre', { amount: money(d.depCreances) }) + ' ' + t(d.douteux > 0 ? 'k.depcre.b3' : 'k.depcre.b2'), d.douteux > 0);
    const mois = j ? moisEntre(f.dmin, S.cutoff) : 12;
    if (p.moisActivite) add('done', 'shortdone', 'taux', b('shortdone', { n: numf(p.moisActivite) }), { arb: 1, opts: O('short', ['yes', 'no'], { n: numf(p.moisActivite) }), sel: 'yes' });
    else if (j && !f.hasAN && mois > 0 && mois < 12) add(A.short === 'no' ? 'done' : 'todo', 'short', 'taux', b('short', { n: mois }), { arb: 1, opts: O('short', ['yes', 'no'], { n: mois }), sel: A.short === 'no' ? 'no' : null });
    const natP = perNature(), nP = perJours();
    if (nP > 372 && !p.moisActivite && !S.sample) { const v = { n: numf(nP), date: fmtDate(CALENDRIER.finAnnee(perDu())) }; add(A.longyear === 'fait' ? 'done' : 'todo', 'longyear', 'taux', b('longyear', v), { arb: 1, opts: O('longyear', ['fait', 'reste'], v), sel: A.longyear || null }); }
    if (natP === 'autre' && nP < 353 && !p.moisActivite && (A.perlib === 'prorata' || !S.tauxPerso)) { const v = { n: numf(nP), rate: pct(prorataJ(), 4) }; add(A.perlib ? 'done' : 'todo', 'perlib', 'taux', b('perlib', v), { arb: 1, opts: O('perlib', ['plein', 'prorata'], v), sel: A.perlib || 'plein' }); }
    if (S.tauxPerso) add(S.tauxJust.trim() ? 'done' : 'todo', 'ratecustom', 'taux', b('ratecustom', { rate: pct(p.taux, 4) }));
    if (!p.moisActivite && !S.tauxPerso) {
      const lun = p.taux === LUN, rate = O('rate', ['sol', 'lun'], vSol());
      if (lun && natP === 'sol') add(A.rate === 'lun' ? 'done' : 'todo', 'lunar', 'taux', t('k.lunar.b2'), { arb: 1, opts: rate, sel: A.rate === 'lun' ? 'lun' : null });
      else if (!lun && natP === 'lun') add(A.rate === 'sol' ? 'done' : 'todo', 'solar', 'taux', t('k.solar.b2'), { arb: 1, opts: rate, sel: A.rate === 'sol' ? 'sol' : null });
      else if (lun && natP === 'ex' && S.cutoff === S.cloture && !S.sample) add(A.rate === 'lun' ? 'done' : 'todo', 'lunar', 'taux', b('lunar'), { arb: 1, opts: rate, sel: A.rate === 'lun' ? 'lun' : null });
      else if (!lun) add(A.rate === 'sol' ? 'done' : 'def', 'solar', 'taux', b('solar', vSol()), { arb: 1, opts: rate, sel: 'sol' });
    }
    recl('doubtful', one); recl('depstock', one);
    recl('supplies', one); recl('packaging', one); recl('loans', one); recl('transit', one); recl('deposits', one);
    recl('suspense', rows => ({ amount: money(reclNet(rows)) }));
    if (d.plusValuesTitres > 0) add(A.gains === 'yes' ? 'done' : 'def', 'gains', 'interets', b('gains', { amount: money(d.plusValuesTitres) }), { arb: 1, opts: O('gains', ['no', 'yes'], { amount: money(d.plusValuesTitres) }), sel: A.gains === 'yes' ? 'yes' : 'no' });
    const info = (on, id, m, v) => { if (on) add('info', id, m, b(id, v)); };
    info(d.jetons, 'crypto', 'titres', { amount: money(d.jetons) });
    const qd = ty => S.dos.some(x => x.type === ty);
    info(d.dividendes > 0 && !qd('divp'), 'div', 'dettes', { amount: money(d.dividendes) });
    if (qd('pca')) { if (d.regulActif) add('info', 'regul', 'creances', t('k.regul.a', { asset: money(d.regulActif) })); }
    else info(d.regulActif || d.regulPassif, 'regul', 'creances', { asset: money(d.regulActif), liab: money(d.regulPassif) });
    { const x = S.rows.filter(q => q.tags.indexOf('regula') >= 0 && q.side === 'D' && q.cat === 'NZ'); info(x.length && Mt.prepaye === 'exclure', 'prepaye', 'aaoifi', { amount: money(ZAKAT.r2(x.reduce((s, q) => s + q.solde, 0))) }); }
    info(d.enCoursServices > 0, 'services', 'stocks', { amount: money(d.enCoursServices) });
    info(d.provisions > 0 && !qd('prov15'), 'prov', 'dettes', { amount: money(d.provisions) });
    info(r.t.INT, 'accr', 'interets', { amount: money(r.t.INT) });
    info(d.interetsRecus > 0, 'intrec', 'interets', { amount: money(d.interetsRecus) });
    info(j && S.cutoff < f.dmax, 'mid', 'taux', { date: fmtDate(S.cutoff), end: fmtDate(f.dmax) });
    const rank = { todo: 0, done: 1, def: 2, info: 3 };
    return L.sort((a, c) => rank[a.st] - rank[c.st]);
  }
  /* Appliquer une décision prise sur un point. */
  function arbitrate(id, v) {
    const p = S.p, A = S.arb, d = S.det; let recalc = false, focus = null;
    { const ok = id === 'lunar' || id === 'solar' ? 'rate' : id === 'shortdone' ? 'short' : id, c = checks().find(x => x.id === id), o = c && c.opts && c.opts.find(x => x.v === v);
      log('point', ['k.' + id + '.t'], c ? decision(c) : '', o ? o.label : ['o.' + ok + '.' + v]); }
    if (id === 'metier') { choisirMetier(v); return; }
    if (id === 'lunar' || id === 'solar') { p.taux = v === 'lun' ? LUN : SOL; S.tauxAuto = false; A.rate = v; }
    else if (id === 'short' || id === 'shortdone') { A.short = v; if (v === 'no') p.moisActivite = null; else if (!p.moisActivite) p.moisActivite = moisEntre(S.ds.dmin, S.cutoff); }
    else if (id === 'perlib') { finProrata(); if (v === 'prorata') { S.tauxPerso = true; p.taux = prorataJ(); S.tauxJust = t('per.just', { n: numf(perJours()) }); } else { p.taux = tauxDePer(); } A.perlib = v; }
    else if (id === 'regles') { A.regles = v; if (v === 'yes') { S.regles = RULES.REGLES; delete S.meth.cca; delete S.meth.consommables; } else { S.regles = 1; S.meth = RULES.anciennes(S.meth); } recalc = true; renderMeth(); }
    else if (id === 'tlt') { A.tlt = v; if (v === 'no') { p.valeurTLT = null; p.ratioTitresLT = ZAKAT.DEFAULTS.ratioTitresLT; } else focus = '#p-vtlt'; }
    else if (id === 'gains') {
      const on = A.gains === 'yes';
      if (v === 'yes' && !on) { p.interetsRecus = ZAKAT.r2(p.interetsRecus + d.plusValuesTitres); A.gains = 'yes'; }
      if (v === 'no' && on) { p.interetsRecus = Math.max(0, ZAKAT.r2(p.interetsRecus - d.plusValuesTitres)); delete A.gains; }
    }
    else if (AMT[id]) {
      const key = AMT[id][0]; A[id] = v; if (id === 'stock') { delete A.stockAuto; delete A.stockRule; }
      if (v === 'no') p[key] = key === 'valeurTIT' ? null : 0;
      else { if (!p[key]) { const e = AMT[id][1](d); if (e > 0) p[key] = e; } focus = `#checks input[data-arbkey="${key}"]`; }
    }
    else if (RECL[id]) { for (const r of reclRows(id)) { if (v === 'alt') S.overrides[r.key] = RECL[id].alt(r); else delete S.overrides[r.key]; } recalc = true; }
    setInputs(); refresh(recalc);
    if (focus) { const el = document.querySelector(focus); if (el) { el.focus(); if (el.select) el.select(); } }
  }
  const stLabel = c => t(c.st === 'done' && c.arb ? 'st.arb' : 'st.' + c.st);
  const decision = c => { const o = c.opts && c.opts.find(x => x.v === c.sel); return o ? o.label + (c.field && c.field.val ? ' — ' + money(c.field.val) : '') : ''; };
  const ST_TAG = { todo: '', done: 'ok', def: 'info', info: 'info' };
  function countTodo(L) { const n = L.filter(c => c.st === 'todo').length + [...S.ap.etats.values()].filter(e => e.st === 'todo').length, tc = $('todo-count'); tc.hidden = !!S.empty; tc.textContent = n ? t('s3.todo', { n }) : t('s3.alldone'); tc.className = 'tag' + (n ? '' : ' ok'); }
  function renderChecks() {
    const L = checks(); countTodo(L);
    if (S.typing && $('checks').contains(S.typing)) {     /* saisie d'un montant dans un point : on ne reconstruit pas la liste, seul l'état du point change */
      const li = S.typing.closest('li'), c = L.find(x => x.id === li.dataset.id), tg = li.querySelector('.tag');
      if (c) { li.className = c.st; tg.className = 'tag ' + ST_TAG[c.st]; tg.textContent = stLabel(c); }
      return;
    }
    const infos = L.filter(c => c.st === 'info'), showInfos = S.showInfos == null ? infos.length <= 3 : S.showInfos;
    const list = L.filter(c => c.st !== 'info' || showInfos);
    $('checks').innerHTML = list.length ? list.map(c => `<li class="${c.st}" data-id="${c.id}"><span class="tag ${ST_TAG[c.st]}">${esc(stLabel(c))}</span><div><p><strong>${esc(c.title)}</strong>${ib(c.m)}</p><p class="small">${esc(c.body)}</p>` +
      (c.opts ? `<div class="arb" role="group" aria-label="${esc(t('k.choice'))}">${c.opts.map(o => `<button type="button" data-arb="${c.id}" data-v="${o.v}" aria-pressed="${o.v === c.sel}">${esc(o.label)}</button>`).join('')}</div>` : '') +
      (c.field ? `<label class="arb-amt"><span>${esc(t('k.amount'))}</span><input type="text" inputmode="decimal" class="amt" data-arbkey="${c.field.key}" data-arbid="${c.id}" value="${esc(fmtIn(c.field.val))}"></label>` : '') +
      (c.act ? `<p class="act"><button type="button" data-act="${c.act[0]}">${esc(c.act[1])}</button></p>` : '') + '</div></li>').join('')
      : S.empty ? `<li><span class="tag info">${esc(t('st.info'))}</span><div><p class="small">${esc(t('s3.empty'))}</p></div></li>`
      : (infos.length ? '' : `<li><span class="tag ok">${esc(t('st.done'))}</span><div><p class="small">${esc(t('s3.none'))}</p></div></li>`);
    const bi = $('btn-infos'); bi.hidden = showInfos || !infos.length; bi.textContent = t('s3.showinfo', { n: infos.length });
    labelInfos($('checks'));
  }

  function renderForme() {
    const r = S.res;
    $('forme-note').textContent = t('form.note.' + S.forme);
    $('ratio-info').textContent = r.ratioBilan != null ? t('a.ratio', { pct: pctf(r.ratioBilan * 100), fz: money(r.fczCorrigee), total: money(r.totalBilan) }) : '';
    const fp = ZAKAT.fondsPropres(S.cls.rows, S.cls.resultat + r.stockCorr + r.ajLiq + r.ajCre - (r.p.aj ? r.p.aj.det || 0 : 0));
    $('fp-info').textContent = fp ? t('a.equity', { amount: money(fp) }) : '';
  }
  function renderLicite() {
    const l = S.lic, row = (lbl, detail, q, max) => `<tr><td>${esc(lbl)}<span class="src">${esc(detail)}</span></td><td class="amt num">${q == null ? '—' : pct(q)}</td><td class="amt num">≤ ${pct(max / 100, 0)}</td>` +
      `<td>${q == null ? `<span class="tag info">${esc(t('lic.na'))}</span>` : q <= max / 100 + 1e-9 ? `<span class="tag ok">${esc(t('lic.ok'))}</span>` : `<span class="tag">${esc(t('lic.ko'))}</span>`}</td></tr>`;
    $('licite').innerHTML = `<thead><tr><th>${esc(t('lic.crit'))}</th><th class="amt">${esc(t('lic.val'))}</th><th class="amt">${esc(t('lic.max'))}</th><th></th></tr></thead><tbody>` +
      row(t('lic.c1'), t('lic.c1.d', { debt: money(l.detteInt), claims: money(l.creanceInt), total: money(l.bilan) }), l.q1, 30) +
      row(t('lic.c2'), t('lic.c2.d', { cash: money(l.liquidites), debts: money(l.dettes) }), l.q2, 50) +
      row(t('lic.c3'), t('lic.c3.d', { income: money(l.prodFin), result: money(l.resultat) }), l.q3, 10) + '</tbody>';
  }

  /* ----- Analyse du seuil (niṣâb) ; l'évolution au fil de l'exercice (ḥawl) est dans la partie cabinet ----- */
  function nisabData() {
    if (S.empty) return { msg: t('nis.empty') };
    if (noPrice()) return { msg: t('nis.noprice') };
    const r = S.res, n = ZAKAT.nisabAnalyse(r), g = x => t('nis.k.grams', { g: pctf(x, x < 100 ? 1 : 0) }), tag = (ok, k) => ({ cls: ok ? 'ok' : '', label: t(k || (ok ? 'nis.st.above' : 'nis.st.below')) });
    const d = { n, tag: tag(r.auDessus, r.auDessus ? 'r.above' : 'r.below'), text: t(r.auDessus ? 'nis.v.above' : n.fz <= 0 ? 'nis.v.neg' : 'nis.v.below'),
      near: n.proche ? t('nis.v.near', { pct: pct(Math.abs(n.ecart) / n.seuil, 0) }) : '' };
    d.kpis = [[t('nis.k.fz'), t('nis.k.fz.d'), money(n.fz)], [t('nis.k.seuil'), t('nis.k.seuil.' + n.base, { price: money(n.prix) }), money(n.seuil)], [t('nis.k.ecart'), '', (n.ecart > 0 ? '+ ' : '') + money(n.ecart)]];
    if (n.fz > 0) d.kpis.push([t('nis.k.mult'), '', t('nis.k.mult.v', { n: pctf(n.multiple, n.multiple < 10 ? 2 : 1) })], [t('nis.k.metal.' + n.base), t('nis.k.metal.d', { g: numf(n.grammes) }), g(n.enMetal)],
      [t(r.auDessus ? 'nis.k.be.above' : 'nis.k.be.below'), t('nis.k.be.d', { price: money(n.prix) }), money(n.prixEquilibre)]);
    d.metals = ['or', 'argent'].map(k => { const m = n[k]; return { name: t('nis.m.' + k), w: g(m.grammes), px: m.prix ? money(m.prix) : '—', seuil: m.seuil != null ? money(m.seuil) : '—', used: n.base === k,
      st: m.atteint == null ? { cls: 'info', label: t('nis.st.na') } : tag(m.atteint) }; });
    d.parity = n.parite ? t('nis.m.parity', { n: pctf(n.parite, 0) }) : ''; d.diff = n.divergent ? t('nis.m.diff') : '';
    /* par associé */
    d.assocIntro = t(r.auDessus ? 'nis.a.p.above' : 'nis.a.p.below');
    d.assoc = r.associes.map((a, i) => {
      const alone = a.part > 0 && a.part >= n.seuil, tot = a.total > 0 && a.total >= n.seuil;
      const res = !a.concerne ? ['info', 'nis.a.notliable'] : r.auDessus ? ['ok', 'nis.a.due.khulta'] : tot ? ['ok', 'nis.a.due.total'] : ['', a.fpz ? 'nis.a.nodue' : 'nis.a.nodue.nofp'];
      return { name: nomAssoc(S.associes[i], i), part: money(a.part), alone: tag(alone), total: a.fpz ? money(a.total) : '—', res: { cls: res[0], label: t(res[1]) } };
    });
    return d;
  }
  function renderNisab() {
    if (!$('nis-card').open) return;                     /* carte repliée : rien à dessiner, et pas de calcul mois par mois */
    const box = $('nis'), d = nisabData(), tg = x => `<span class="tag ${x.cls}">${esc(x.label)}</span>`, th = (k, c) => `<th${c ? ' class="amt"' : ''}>${esc(t(k))}</th>`;
    if (d.msg) { box.innerHTML = `<p class="muted">${esc(d.msg)}</p>`; return; }
    const n = d.n, max = Math.max(n.fz, n.seuil, 1), w = v => Math.max(0, Math.min(100, v / max * 100)).toFixed(1);
    let h = `<p class="nis-v">${tg(d.tag)}<span>${esc(d.text)}</span></p>` + (d.near ? `<p class="error small">${esc(d.near)}</p>` : '') +
      `<div class="nis-bars"><span>${esc(t('nis.bar.fz'))}</span><div class="track"><i style="width:${w(n.fz)}%"></i></div><b class="num">${money(n.fz)}</b>` +
      `<span>${esc(t('nis.bar.seuil'))}</span><div class="track"><i class="s" style="width:${w(n.seuil)}%"></i></div><b class="num">${money(n.seuil)}</b></div>` +
      `<div class="scroll"><table class="calc lic nis-t"><tbody>${d.kpis.map(([k, s2, v]) => `<tr><td>${esc(k)}${s2 ? `<span class="src">${esc(s2)}</span>` : ''}</td><td class="amt num">${v}</td></tr>`).join('')}</tbody></table></div>`;
    h += `<h3>${esc(t('nis.m.h'))}</h3><div class="scroll"><table class="calc lic"><thead><tr>${th('nis.m.col.metal')}${th('nis.m.col.w', 1)}${th('nis.m.col.px', 1)}${th('nis.m.col.seuil', 1)}${th('nis.m.col.st')}</tr></thead><tbody>` +
      d.metals.map(m => `<tr><td>${esc(m.name)}${m.used ? ` <span class="tag info">${esc(t('nis.m.used'))}</span>` : ''}</td><td class="amt num">${esc(m.w)}</td><td class="amt num">${m.px}</td><td class="amt num">${m.seuil}</td><td>${tg(m.st)}</td></tr>`).join('') +
      `</tbody></table></div>` + (d.diff ? `<p class="error small">${esc(d.diff)}</p>` : '') + `<p class="small muted">${esc((d.parity ? d.parity + ' ' : '') + t('nis.m.note'))}</p>`;
    h += `<h3>${esc(t('nis.y.h'))}</h3><p class="small muted">${esc(t('nis.y.p'))}</p>` + hawlHTML(hawlView());
    h += `<h3>${esc(t('nis.a.h'))}</h3><p class="small muted">${esc(d.assocIntro)}</p><div class="scroll"><table class="calc lic nis-a"><thead><tr>${th('a.name')}${th('nis.a.col.part', 1)}${th('nis.a.col.alone')}${th('nis.a.col.total', 1)}${th('nis.a.col.res')}</tr></thead><tbody>` +
      d.assoc.map(a => `<tr><td><bdi>${esc(a.name)}</bdi></td><td class="amt num">${a.part}</td><td>${tg(a.alone)}</td><td class="amt num">${a.total}</td><td><span class="nis-res ${a.res.cls}">${esc(a.res.label)}</span></td></tr>`).join('') + `</tbody></table></div>`;
    box.innerHTML = h;
  }

  /* ----- Associés et fortune privée ----- */
  const FPZ_FIELDS = ['eco', 'or', 'orG', 'agG', 'cre', 'tct', 'tlt', 'det', 'ipay', 'irec'];
  function fpzTotal() {
    const a = S.associes[S.fpzWho];
    if (!a) return '—';
    if (a.detail) { const v = ZAKAT.fpz(a.detail, S.p); return money(v) + (v < 0 ? ' — ' + t('fp.neg') : ''); }
    return a.fpz ? money(a.fpz) + ' — ' + t('fp.direct') : '—';
  }
  function fpzHints() {
    const a = S.associes[S.fpzWho], d = (a && a.detail) || {}, m = ZAKAT.metal(d, S.p);
    $('fpz-or-h').textContent = d.orG ? t('fp.or.calc', { g: numf(m.orPur), amount: money(m.orVal) }) : t('fp.or.rule');
    $('fpz-ag-h').textContent = d.agG ? t('fp.ag.calc', { g: numf(m.agPur), amount: money(m.agVal) }) : t('fp.ag.rule');
  }
  function renderFpz() {
    const a = S.associes[S.fpzWho] || {};
    $('fpz-who').innerHTML = S.associes.map((x, i) => `<option value="${i}"${i === S.fpzWho ? ' selected' : ''}>${esc(nomAssoc(x, i))}</option>`).join('');
    for (const f of FPZ_FIELDS) $('fpz-' + f).value = a.detail && a.detail[f] ? fmtIn(a.detail[f]) : '';
    $('fpz-orK').value = String((a.detail && a.detail.orK) || 18); $('fpz-agT').value = String((a.detail && a.detail.agT) || 925);
    $('fpz-total').textContent = fpzTotal(); fpzHints();
  }
  function renderAssoc() {
    $('assoc').innerHTML = `<thead><tr><th>${esc(t('a.name'))}</th><th>${esc(t('a.liable'))}</th><th>${esc(t('a.pct'))}</th><th>${esc(t('a.share'))}</th><th>${esc(t('a.zshare'))}</th><th>${esc(t('a.private'))}</th><th>${esc(t('a.ztotal'))}</th><th></th></tr></thead><tbody>` +
      S.associes.map((a, i) => `<tr><td><input type="text" id="as-nom-${i}" data-i="${i}" data-k="nom" value="${esc(a.nom)}" placeholder="${esc(t('a.default', { n: i + 1 }))}" aria-label="${esc(t('a.name'))}"></td>` +
        `<td class="ck"><input type="checkbox" id="as-ok-${i}" data-i="${i}" data-k="concerne"${a.concerne !== false ? ' checked' : ''} aria-label="${esc(t('a.liable'))}"></td>` +
        `<td><input type="text" inputmode="decimal" class="amt pct" id="as-pct-${i}" data-i="${i}" data-k="pct" value="${esc(numf(a.pct).replace(/[\u202f\u00a0 ]/g, ''))}" aria-label="${esc(t('a.pct'))}"></td>` +
        `<td class="num" data-o="part"></td><td class="num" data-o="zp"></td>` +
        `<td><input type="text" inputmode="decimal" class="amt fpz" id="as-fpz-${i}" data-i="${i}" data-k="fpz" value="${fmtIn(a.fpz)}" aria-label="${esc(t('a.private'))}"></td>` +
        `<td class="num" data-o="zt"></td><td>${S.associes.length > 1 ? `<button type="button" class="x" data-del="${i}" aria-label="${esc(t('a.remove'))}">×</button>` : ''}</td></tr>`).join('') +
      `</tbody><tfoot><tr><td>${esc(t('a.total'))}</td><td></td><td class="num" data-o="tp"></td><td class="num" data-o="tpart"></td><td class="num" data-o="tzp"></td><td></td><td class="num" data-o="tzt"></td><td></td></tr></tfoot>`;
    if (S.fpzWho >= S.associes.length) S.fpzWho = 0;
    updateAssoc(); renderFpz();
  }
  function updateAssoc() {
    const tb = $('assoc'); if (!tb.tBodies.length || !S.res) return;
    const A = S.res.associes; let tp = 0, tpart = 0, tzp = 0, tzt = 0;
    [...tb.tBodies[0].rows].forEach((tr, i) => {
      const a = A[i]; if (!a) return;
      tr.querySelector('[data-o=part]').textContent = money(a.part);
      tr.querySelector('[data-o=zp]').textContent = a.concerne ? money(a.zakatPart) : t('a.notliable');
      tr.querySelector('[data-o=zt]').textContent = a.concerne ? money(a.zakatTotale) : '—';
      tp += a.pct; tpart += a.part; tzp += a.zakatPart; tzt += a.zakatTotale;
    });
    const q = k => tb.tFoot.querySelector(`[data-o=${k}]`);
    q('tp').innerHTML = Math.abs(tp - 100) < 0.005 ? pct(1, 0) : `<span class="tag">${esc(t('a.sum', { pct: numf(tp) }))}</span>`;
    q('tpart').textContent = money(tpart); q('tzp').textContent = money(tzp); q('tzt').textContent = money(tzt);
  }
  const actCalc = () => ZAKAT.actions({ nCT: S.act.nct, nLT: S.act.nlt, valeur: S.act.v, dividende: S.act.d, ratio: S.act.r / 100, frais: S.act.f });
  function renderAct() {
    const c = actCalc(), any = (S.act.nct || S.act.nlt) && S.act.v;
    $('act-res').textContent = any ? t('ac.res', { ct: money(c.ct), lt: money(c.lt), div: money(c.dividendes), fees: money(c.frais), total: money(c.total) }) : t('ac.rule');
    $('btn-act').hidden = !any;
  }

/*{{PERIODE}}*/
/*{{PRO}}*/
/*{{ORIGINE}}*/
/*{{REPORT}}*/
/*{{CLIENT}}*/
/*{{LIVRE}}*/
/*{{DOSSIERS}}*/
  /* ----- Détail par compte ----- */
  function renderAccounts() {
    const rows = S.rows && S.rows.length ? S.rows : S.cls.rows, reel = ZAKAT.retenus(rows, stkActif()), val = r => reel.has(r) ? (reel.get(r) || { montant: 0 }).montant : r.montant, C = ZAKAT.CATS, viaUser = r => { if (!r.via) return false; const e = S.ap.etats.get(r.via); return !!e && (e.src === 'user' || !!r.partie); };
    const stkNote = r => [r.refus ? t('d.stkrefus', { cat: t('cat.' + r.refus) }) : '', reel.get(r) ? fzLivre(reel.get(r)) : ''].filter(Boolean).join(' · ');
    const opts = r => ZAKAT.choix(r).map(c => `<option value="${c}"${c === r.cat ? ' selected' : ''}>${esc(t('cat.' + c))}${c === r.defCat && !r.inconnu ? ' ' + esc(t('d.default')) : ''}</option>`).join('');
    const note = r => { if (viaUser(r)) return rowOrigin(r); if (r.modifie) return t('d.changed'); if (r.inconnu) return t('d.unknown'); for (const tg of r.tags) { const n = NOTES[tg]; if (n && n[1] === r.cat) return t(n[0]); if (n && n[3] === r.cat) return t(n[2]); } return ''; };
    const line = r => `<tr class="${r.modifie || viaUser(r) ? 'mod' : ''}"><td class="c">${esc(r.compte)}</td><td>${esc(r.lib || '—')}<span class="note">${[stkNote(r), r.tiers ? t(r.side === 'D' ? 'd.tiers.d' : 'd.tiers.c', { n: r.tiers }) : '', note(r)].filter(Boolean).map(esc).join(' · ')}</span></td>` +
      `<td class="a num">${money(val(r))}</td><td class="s">${viaUser(r) ? `<span class="tag ok">${esc(t('d.via'))}</span>` : `<select data-key="${esc(r.key)}" data-def="${r.defCat}" aria-label="${esc(t('d.pick', { account: r.compte }))}">${opts(r)}</select>`}</td></tr>`;
    const group = (id, label, list, cls, total) => !list.length ? '' : `<details class="grp ${cls}" data-cat="${id}"${S.open.has(id) ? ' open' : ''}><summary><span class="lbl">${esc(label)} <span class="cnt">· ${esc(t('d.count', { n: list.length }))}</span></span><span class="num">${money(total)}</span></summary><div class="scroll"><table class="acc">${list.map(line).join('')}</table></div></details>`;
    const unk = rows.filter(r => r.inconnu);
    $('accounts').innerHTML = group('UNK', t('k.unknown.t'), unk, 'unk', ZAKAT.r2(unk.reduce((s, r) => s + Math.abs(r.solde), 0))) +
      ZAKAT.ORDER.map(cat => { const list = rows.filter(r => r.cat === cat && !r.inconnu); return group(cat, t('cat.' + cat), list, C[cat].zak ? 'zak' : '', ZAKAT.r2(list.reduce((s, r) => s + val(r), 0))); }).join('');
    $('btn-reset').hidden = !Object.keys(S.overrides).length;
  }
  function mappingText() {
    const seen = new Map();
    for (const r of S.cls.rows) { const e = seen.get(r.compte) || { lib: r.lib }; e[r.side] = r.cat; seen.set(r.compte, e); }
    const out = ['account;label;debit_balance;credit_balance'];
    for (const [c, e] of [...seen].sort((a, b) => a[0] < b[0] ? -1 : 1)) {
      const rule = ZAKAT.ruleFor(c, S.chart, e.lib, '', S.custom);
      out.push([c, String(e.lib || '').replace(/;/g, ','), e.D || rule[1], e.C || rule[2]].join(';'));
    }
    return out.join('\n');
  }
  function summaryText() {
    const pad = (s, n) => s + ' '.repeat(Math.max(1, n - s.length)), m = x => money0(x).replace(/[\u00a0\u202f]/g, ' ');
    const lines = [t('sum.title', { file: S.name }), t('sum.date', { date: fmtDate(S.cutoff) + (hijri(S.cutoff) ? ' (' + hijri(S.cutoff) + ')' : '') }), ''];
    for (const [sg, lbl, , v] of calcRows()) lines.push(pad((sg || ' ') + ' ' + lbl, 50) + m(v).padStart(18));
    if (!noPrice()) lines.push('', t('sum.nisab', { base: t(S.p.baseNisab === 'argent' ? 'p.nisab.silver' : 'p.nisab.gold'), price: m(S.p.baseNisab === 'argent' ? S.p.prixArgent : S.p.prixOr), amount: m(S.res.nisab), state: t(S.res.auDessus ? 'r.above' : 'r.below') }));
    if (S.res.associes.length > 1) { lines.push('', t('sum.split')); S.res.associes.forEach((a, i) => lines.push('  ' + t('sum.line', { name: nomAssoc(S.associes[i], i), pct: numf(a.pct), share: m(a.part), zakat: m(a.zakatPart) }))); }
    return lines.join('\n');
  }
  function copyText(text, okId, fbId) {
    const done = () => { $(okId).hidden = false; setTimeout(() => { $(okId).hidden = true; }, 2000); };
    const fallback = () => { const ta = $(fbId); ta.hidden = false; ta.value = text; ta.focus(); ta.select(); };
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch (err) { fallback(); }
  }

  /* ----- Événements ----- */
  document.addEventListener('click', e => {
    const i = e.target.closest('button.i[data-m]');
    if (i) { e.preventDefault(); e.stopPropagation(); openDrawer(i.dataset.m, i); return; }
    const go = e.target.closest('[data-go]'); if (go) { e.preventDefault(); goTab(go.dataset.go); return; }
    const tab = e.target.closest('#tabs a'); if (tab) { e.preventDefault(); goTab(tab.dataset.tab); return; }
    const lg = e.target.closest('#lang button'); if (lg) { setLang(lg.dataset.lang); return; }
    const sec = e.target.closest('.toc button'); if (sec) { showSection(sec.dataset.sec); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('drawer').hidden) closeDrawer(); });
  $('drawer-close').addEventListener('click', closeDrawer); $('drawer-bg').addEventListener('click', closeDrawer);
  $('drawer-all').addEventListener('click', () => { const m = S.drawer; S.back = null; closeDrawer(); showSection(m); });
  window.addEventListener('hashchange', () => { const h = location.hash.replace('#', ''); if (TABS.includes(h) && h !== S.tab) goTab(h, true); });
  $('guide').addEventListener('change', e => { const n = e.target.dataset.need; if (n) { S.needs[n] = e.target.checked; store.set('needs', JSON.stringify(S.needs)); } });

  $('file').addEventListener('change', e => { if (e.target.files[0]) importer(e.target.files[0]); e.target.value = ''; });
  const drop = $('drop');
  ['dragenter', 'dragover'].forEach(n => drop.addEventListener(n, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(n => drop.addEventListener(n, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) importer(f); });
  $('btn-sample').addEventListener('click', loadSample);
  /* dossiers : la barre ouvre un dossier ; créer, renommer, exporter, supprimer sont dans gestion.js */
  $('pj-select').addEventListener('change', e => { const v = e.target.value; if (v === '__sample') return; if (isSaved(v)) openProject(v); else { PJ.id = v || newId(); loadEmpty(); } });
  $('pj-file').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) try { await importProject(new TextDecoder().decode(await f.arrayBuffer())); } catch (x) { pjMsg('pj.bad', true); } });
  window.addEventListener('pagehide', flushNow);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); });
  /* mise à jour à la demande : tout est relu depuis le fichier chargé (soldes, classement, points à vérifier, résultat, rapport) */
  $('btn-recalc').addEventListener('click', () => { if (!S.ds) return; S.cls = null; refresh(true); renderAssoc(); renderReport(); flashResult(); });
  $('btn-cols').addEventListener('click', applyCols);
  $('p-chart').addEventListener('change', e => { S.chart = S.chartUser = e.target.value; store.set('chart', S.chart); S.overrides = {}; S.chartSeen = false; refresh(true); });
  $('mapfile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) importMapping(FEC.decode(await f.arrayBuffer())); });
  $('btn-mapclear').addEventListener('click', () => { S.custom = null; S.overrides = {}; $('btn-mapclear').hidden = true; $('map-status').hidden = true; refresh(true); });

  function bindAll() {
    const sync = (key, ids) => ids.forEach(id => { const el = $(id); el.value = S[key]; el.addEventListener('input', e => { S[key] = e.target.value; store.set(key, S[key]); ids.forEach(o => { if (o !== id) $(o).value = S[key]; }); renderCompany(); if (S.tab === 'rapport') renderReport(); }); });
    sync('company', ['p-company', 'rp-company']); sync('by', ['rp-by']); for (const id of ['p-company', 'rp-company']) $(id).addEventListener('input', () => saveState()); renderCompany();
    const flash = id => { $(id).hidden = false; setTimeout(() => { $(id).hidden = true; }, 2500); };
    $('btn-rp-copy').addEventListener('click', () => copyText(rpClient() ? clientText(clientModel()) : reportText(reportModel()), 'rp-copied', 'rp-fallback'));
    /* enregistrement du rapport : seulement là où la page a reçu la capacité « downloads » */
    /* copie de la page ouverte hors de Claude : le fichier est enregistré par le navigateur */
    let dl = window.claude && window.claude.use ? null : { save: async ({ filename, data }) => {
      const mime = { pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', html: 'text/html;charset=utf-8', json: 'application/json;charset=utf-8' }[filename.split('.').pop().toLowerCase()] || 'application/octet-stream';
      const url = URL.createObjectURL(new Blob([data], { type: mime })), a = document.createElement('a'); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    } };
    document.querySelectorAll('input[name=rp-mode]').forEach(i => { i.checked = (i.value === 'client') === rpClient(); i.addEventListener('change', () => { S.rpMode = i.value; store.set('rpmode', i.value); renderReport(); }); });
    const showSave = on => { $('btn-rp-save').hidden = !on; $('btn-rp-pdf').hidden = !on; $('btn-rp-xlsx').hidden = !on; $('rp-save-hint').hidden = !on; };
    try { if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { dl = d; PJ.dl = d; if (d) { showSave(true); renderProjects(); } }, () => {}); } catch (e) {}
    if (dl) { PJ.dl = dl; showSave(true); }
    const saveFail = e => { const err = $('rp-error'), code = e && e.code; if (code === 'declined') return; err.textContent = t(code === 'rate_limited' ? 'rp.wait' : 'rp.nosave'); err.hidden = false; if (code !== 'rate_limited' && code !== 'bad_request') showSave(false); };
    $('btn-rp-pdf').addEventListener('click', async () => {
      const b = $('btn-rp-pdf'), err = $('rp-error'); if (!dl || b.disabled) return;
      err.hidden = true; b.disabled = true; b.textContent = t('rp.pdf.busy');
      let data = null;
      try { data = await (rpClient() ? clientPdf() : reportPdf()); } catch (e) { err.textContent = t('rp.pdf.fail'); err.hidden = false; }
      b.disabled = false; b.textContent = t('rp.pdf');
      if (data) dl.save({ filename: reportFilename('pdf'), data }).then(() => { flash('rp-saved'); versionner('rapport'); }, saveFail);
    });
    $('btn-rp-xlsx').addEventListener('click', () => {
      if (!dl || S.empty) return; const err = $('rp-error'); err.hidden = true;
      let data = null; try { data = reportXlsx(); } catch (e) { err.textContent = t('rp.xlsx.fail'); err.hidden = false; return; }
      dl.save({ filename: reportFilename('xlsx'), data }).then(() => { flash('rp-saved'); versionner('rapport'); }, saveFail);
    });
    $('btn-rp-save').addEventListener('click', () => {
      if (!dl) return;
      const err = $('rp-error'); err.hidden = true;
      dl.save({ filename: reportFilename(), data: rpClient() ? clientFile() : reportFile() }).then(() => { flash('rp-saved'); versionner('rapport'); }, saveFail);
    });
    bindPer();
    $('p-taux').addEventListener('change', e => {
      const de = tauxLabel(); S.tauxAuto = false; delete S.arb.perlib; S.tauxPerso = e.target.value === 'perso';
      if (!S.tauxPerso) { S.p.taux = parseFloat(e.target.value); S.arb.rate = S.p.taux === LUN ? 'lun' : 'sol'; }
      log('taux', ['p.rate'], de, S.tauxPerso ? ['p.rate.custom'] : tauxLabel()); setInputs(); refresh();
    });
    /* activité : le type se déduit du libellé tant que l'utilisateur ne l'a pas choisi lui-même */
    { let de = ''; const suite = () => { S.arb.metier = 'ok'; refresh(); };
      $('p-metier').addEventListener('focus', () => { de = metierTxt(); });
      $('p-metier').addEventListener('input', e => { const lib = e.target.value, ty = S.metier.choisi ? '' : ZAKAT.typeActivite(lib); S.metier = litMetier({ lib, type: ty || S.metier.type, src: 'user', choisi: S.metier.choisi }); suite(); });
      $('p-metier').addEventListener('change', () => { const a = metierTxt(); if (a !== de) log('correction', ['p.metier'], de, a); de = a; saveState(); renderHist(); });
      $('p-mtype').addEventListener('change', e => choisirMetier(e.target.value)); }
    $('p-mois').addEventListener('input', e => { const m = amt(e.target.value); S.p.moisActivite = m > 0 && m < 12 ? m : null; refresh(); });
    $('p-base').addEventListener('change', e => { S.p.baseNisab = e.target.value; refresh(); });
    $('p-forme').addEventListener('change', e => { S.forme = e.target.value; renderForme(); });
    /* appliquée pendant la saisie : à la sortie du champ, rien n'est redessiné, pour ne pas avaler le clic suivant */
    $('p-cur').addEventListener('input', e => { const c = e.target.value.trim().toUpperCase(); if (/^[A-Z]{3}$/.test(c) && c !== S.cur) { S.cur = c; store.set('cur', c); setLocale(); applyPx(); refresh(false); renderAccounts(); renderRatioCalc(); renderAct(); } });
    $('p-cur').addEventListener('change', e => { e.target.value = S.cur; });
    const bind = (id, key, after) => $(id).addEventListener('input', e => { S.p[key] = Math.max(0, amt(e.target.value)); if (after) after(); refresh(); });
    const stampPx = k => { const m = S.pxm[k] || {}; S.pxm[k] = { just: m.just || '', at: nowIso(), by: S.by.trim(), jour: S.cutoff }; };
    bind('p-or', 'prixOr', () => { S.p.prixOr = S.p.prixOr || null; S.gold = S.p.prixOr; stampPx('or'); });
    bind('p-ag', 'prixArgent', () => { S.p.prixArgent = S.p.prixArgent || null; S.silver = S.p.prixArgent; stampPx('ag'); });
    /* champ vidé : on revient au cours prérempli en quittant le champ ; lien « Reprendre le cours » : idem */
    for (const id of ['p-or', 'p-ag']) $(id).addEventListener('change', () => { const k = id === 'p-or' ? 'or' : 'ag', v = k === 'or' ? S.gold : S.silver;
      if (v) log('prix', [k === 'or' ? 'p.gold' : 'p.silver'], '', money(v), { just: (S.pxm[k] || {}).just || '' }); applyPx(); refresh(); });
    $('params').addEventListener('click', e => {
      const b = e.target.closest('button[data-px]');
      if (b) { if (b.dataset.px === 'or') { S.gold = null; delete S.pxm.or; } else { S.silver = null; delete S.pxm.ag; } applyPx(); refresh(); return; }
      const bk = e.target.closest('button[data-pxback]');
      if (bk) { const k = bk.dataset.pxback, m = S.pxm[k]; S[k === 'or' ? 'gold' : 'silver'] = S.p[k === 'or' ? 'prixOr' : 'prixArgent'] = m.anc; S.pxm[k] = Object.assign({}, m.ancM, { jour: S.cutoff }); log('prix', [k === 'or' ? 'p.gold' : 'p.silver'], '', money(m.anc), { just: S.pxm[k].just || '' }); applyPx(); refresh(); return; }
      /* cours de référence d'une autre date : jamais appliqué sans ce clic, et le calcul reste alors provisoire */
      const r = e.target.closest('button[data-pxref]');
      if (r) { S.pxRefOk = r.dataset.pxref === '1'; log('prix', ['p.px.ref.h'], '', [S.pxRefOk ? 'hi.on' : 'hi.off']); if (!S.pxRefOk) { if (!S.gold) S.p.prixOr = null; if (!S.silver) S.p.prixArgent = null; } applyPx(); refresh(); }
    });
    for (const [id, key, lbl] of [['p-stock', 'complementStocks', 'c.stock'], ['p-ct', 'partCT', 'c.ct'], ['p-perdues', 'creancesPerdues', 'c.lost'], ['p-invendus', 'stocksInvendus', 'c.unsold'], ['p-intpay', 'interetsAutres', 'c.intpay'], ['p-intrec', 'interetsRecus', 'c.intrec'], ['p-vtit', 'valeurTIT', 'c.vtit'], ['p-vtlt', 'valeurTLT', 'c.vtlt']]) {
      let avant = null; $(id).addEventListener('focus', () => { avant = S.p[key]; });
      $(id).addEventListener('change', () => { if (avant !== S.p[key]) log('correction', [lbl], avant == null ? '—' : money(avant), S.p[key] == null ? '—' : money(S.p[key])); avant = S.p[key]; saveState(); });
    }
    bind('p-stock', 'complementStocks', () => { delete S.arb.stockAuto; stockSaisi(); }); bind('p-ct', 'partCT'); bind('p-perdues', 'creancesPerdues'); bind('p-invendus', 'stocksInvendus'); bind('p-intpay', 'interetsAutres'); bind('p-intrec', 'interetsRecus');
    $('p-ratio').addEventListener('input', e => { S.p.ratioTitresLT = Math.min(1, Math.max(0, amt(e.target.value) / 100)); refresh(); });
    const bindOpt = (id, key) => $(id).addEventListener('input', e => { S.p[key] = e.target.value.trim() === '' ? null : Math.max(0, amt(e.target.value)); refresh(); });
    bindOpt('p-vtit', 'valeurTIT'); bindOpt('p-vtlt', 'valeurTLT');
    for (const k of ['ac', 'ai', 'dct']) $('r-' + k).addEventListener('input', e => { S.rc[k] = Math.max(0, amt(e.target.value)); renderRatioCalc(); });
    $('btn-ratio').addEventListener('click', () => { const q = ZAKAT.ratioTitres(S.rc.ac, S.rc.ai, S.rc.dct); if (q == null) return; S.p.ratioTitresLT = Math.round(q * 100) / 100; setInputs(); refresh(); });
    for (const k of Object.keys(S.act)) $('act-' + k).addEventListener('input', e => { S.act[k] = Math.max(0, amt(e.target.value)); renderAct(); });
    $('act-r').value = '50';
    $('btn-act').addEventListener('click', () => {
      const a = S.associes[S.fpzWho], c = actCalc(); if (!a) return;
      a.detail = a.detail || { orK: 18, agT: 925 };
      a.detail.tct = ZAKAT.r2((a.detail.tct || 0) + Math.max(0, c.ct + c.dividendes - c.frais)); a.detail.tlt = ZAKAT.r2((a.detail.tlt || 0) + c.lt);
      for (const k of ['nct', 'nlt', 'v', 'd', 'f']) { S.act[k] = 0; $('act-' + k).value = ''; }
      renderAct(); refresh(); renderFpz();
    });
    $('fpz-who').addEventListener('change', e => { S.fpzWho = +e.target.value; renderFpz(); });
    const onFpz = e => {
      const f = e.target.dataset.f, a = S.associes[S.fpzWho]; if (!f || !a) return;
      a.detail = a.detail || { orK: 18, agT: 925 }; a.detail[f] = Math.max(0, amt(e.target.value));
      a.fpz = Math.max(0, ZAKAT.fpz(a.detail, S.p));
      const inp = $('as-fpz-' + S.fpzWho); if (inp) inp.value = fmtIn(a.fpz);
      refresh();
    };
    $('fpz-fields').addEventListener('input', onFpz); $('fpz-fields').addEventListener('change', onFpz);
  }
  $('checks').addEventListener('click', e => {
    const o = e.target.closest('button[data-arb]'); if (o) { arbitrate(o.dataset.arb, o.dataset.v); return; }
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'stk' || a === 'ori') { allerA(a); return; }
    if (a === 'first') S.firstYear = true;
    if (a === 'seen' || a === 'accounts') { S.chartSeen = true; $('acc-card').open = true; if (a === 'accounts') S.open.add('UNK'); renderAccounts(); $('acc-card').scrollIntoView({ block: 'start' }); }
    setInputs(); refresh();
  });
  /* montant saisi directement dans un point : il alimente la correction correspondante */
  $('checks').addEventListener('input', e => {
    const el = e.target.closest('input[data-arbkey]'); if (!el) return;
    const k = el.dataset.arbkey, v = el.value.trim();
    S.p[k] = k === 'valeurTIT' && v === '' ? null : Math.max(0, amt(v)); S.arb[el.dataset.arbid] = 'yes'; if (k === 'complementStocks') { delete S.arb.stockAuto; stockSaisi(); }
    S.typing = el; setInputs(); refresh(); S.typing = null;
  });
  $('btn-infos').addEventListener('click', () => { S.showInfos = true; renderChecks(); });
  $('assoc').addEventListener('input', e => {
    const el = e.target, i = +el.dataset.i, k = el.dataset.k; if (!k) return;
    S.associes[i][k] = k === 'nom' ? el.value : k === 'concerne' ? el.checked : Math.max(0, amt(el.value));
    if (k === 'fpz') delete S.associes[i].detail;
    if (k === 'nom' || k === 'fpz') renderFpz();
    refresh();
  });
  $('assoc').addEventListener('click', e => { const b = e.target.closest('button[data-del]'); if (!b) return; S.associes.splice(+b.dataset.del, 1); refresh(); renderAssoc(); });
  $('btn-add-assoc').addEventListener('click', () => { const reste = Math.max(0, 100 - S.associes.reduce((s, a) => s + a.pct, 0)); S.associes.push({ nom: '', pct: reste, fpz: 0, concerne: true }); refresh(); renderAssoc(); });
  $('accounts').addEventListener('change', e => {
    const s = e.target.closest('select[data-key]'); if (!s) return;
    const row = S.cls.rows.find(r => r.key === s.dataset.key);
    if (row) log('reclassement', row.compte + ' ' + (row.lib || ''), ['cat.' + row.cat], ['cat.' + s.value], { montant: row.montant });
    for (const d of S.dos) if (d.key === s.dataset.key) delete S.dec[d.id];
    if (s.value === s.dataset.def && !(row && row.inconnu)) delete S.overrides[s.dataset.key]; else S.overrides[s.dataset.key] = s.value;
    refresh(true);
  });
  $('nis-card').addEventListener('toggle', renderNisab);
  $('res-fz').addEventListener('click', openFz); $('fz-open').addEventListener('click', openFz);
  $('calc').addEventListener('click', e => { if (e.target.closest('[data-fz]')) openFz(); });
  $('fz-close').addEventListener('click', () => $('fz-dlg').close());
  $('fz-dlg').addEventListener('click', e => { if (e.target === $('fz-dlg')) $('fz-dlg').close(); });      /* clic en dehors du panneau */
  $('nis-open').addEventListener('click', () => { const c = $('nis-card'); c.open = true; renderNisab(); c.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  $('accounts').addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.cat) d.open ? S.open.add(d.dataset.cat) : S.open.delete(d.dataset.cat); }, true);
  $('btn-reset').addEventListener('click', () => { log('reclassement', ['d.reset'], String(Object.keys(S.overrides).length), '0'); S.overrides = {}; refresh(true); });
  $('btn-copy').addEventListener('click', () => copyText(summaryText(), 'copied', 'copy-fallback'));
  $('btn-copymap').addEventListener('click', () => copyText(mappingText(), 'copied-map', 'map-fallback'));

  /*{{UX}}*/

  /* ----- Démarrage ----- */
  { const st = document.createElement('style'); st.textContent = RP_CSS + PDF_CSS + CL_CSS + CLP_CSS; document.head.appendChild(st); }
  setLocale(); buildFields(); bindAll(); bindPro(); bindLivre(); bindAgent(); bindFormation(); foRendre(); bindDossiers(); bindGestion(); bindLots(); bindVersions(); bindEnc(); bindOri(); applyStatic(); renderGuide(); renderMethod();
  let restored = false;
  PJ.id = store.get('active') || newId();
  S.booting = true; loadEmpty(); S.booting = false;                    /* départ à zéro, le temps de retrouver le projet en cours */
  renderRatioCalc(); renderAct(); applyStatic();
  (async () => {
    await DB.init();
    const old = readSession();                                         /* ancien fichier conservé : il devient un projet */
    if (old && packed(old.data)) {
      const id = newId(), st = Object.assign({ company: S.company }, old.state || {});
      try { await DB.put(JSON.parse(JSON.stringify({ id, file: st.name || '', company: (st.company || '').trim(), cutoff: st.cutoff || today(), updated: Date.now(), state: st })), old.data); store.set('active', id); forget(); }
      catch (e) { restored = tryRestore(old); }
    }
    try { ranger(await DB.list()); } catch (e) { PJ.list = []; }
    const act = store.get('active');
    if (!restored) { if (act && isSaved(act)) restored = await openProject(act); else if (!act && PJ.list.length) restored = await openProject(byRecent()[0].id); }
    if (restored && S.restoredTab && !TABS.includes(location.hash.replace('#', ''))) goTab(S.restoredTab, true);
    renderProjects();
  })();
  try { if (window.matchMedia('(max-width: 980px)').matches) $('calc-box').open = false; } catch (e) {}
  goTab(TABS.includes(location.hash.replace('#', '')) ? location.hash.replace('#', '') : 'guide', true);
  uxInit();
  window.__zakat = S; window.__zakatTest = { FO, clientModel, clientText, clientFile, clientPages, reportModel, reportHTML, reportText, reportFile, reportPdf, reportXlsx, reportFilename, checks, hawlView, pxInfo, decide, undecide, refresh };
})();
