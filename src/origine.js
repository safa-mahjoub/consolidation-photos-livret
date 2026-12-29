  /* ===================== Règles AAOIFI (norme n° 35) =====================
     Les sujets de RULES.AAOIFI_METH changent le calcul : origine des dettes, charges payées d'avance, dépôts reçus, retenues de garantie, dépréciations,
     taux de l'année civile. S.orig = { « compte|sens » ou « partCT » : 'e' | 'i' | 'p' | 'x' } garde les origines choisies ; à défaut, celle que propose
     le référentiel. Les deux calculs sont toujours faits côte à côte ; un seul est retenu. */
  const planFr = () => !S.custom && (S.chart === 'pcg' || S.chart === 'dz');
  const oriK = r => r.key.split('#')[0];
  const oriDe = r => S.orig[oriK(r)] || RULES.origine(r, planFr());
  const aaoifiOn = () => { const M = RULES.methode(S.meth); return Object.keys(RULES.AAOIFI_METH).every(k => M[k] === RULES.AAOIFI_METH[k]); };
  const parOrigine = () => RULES.methode(S.meth).dettes === 'origine';
  /* taux d'une année civile : 2,578 % selon la méthode suivie ; 2,577 % selon l'AAOIFI, 2,5775 % si la période contient un 29 février */
  function bissextile() {
    for (let a = Math.floor(perDu() / 10000); a <= Math.floor(S.cutoff / 10000); a++) if ((a % 4 === 0 && a % 100 !== 0) || a % 400 === 0) { const d = a * 10000 + 229; if (d >= perDu() && d <= S.cutoff) return true; }
    return false;
  }
  const tauxCivil = m => RULES.methode(m || S.meth).tauxcivil === 'aaoifi' ? (S.cutoff && bissextile() ? RULES.TAUX.aaoifiBis : RULES.TAUX.aaoifi) : SOL;
  const tauxEff = m => S.p.taux === SOL && !S.tauxPerso ? tauxCivil(m) : S.p.taux;
  const vSol = v => Object.assign({ sol: pct(tauxCivil(), 4) }, v);
  /* lignes reclassées selon une autre méthode ; un reclassement ou une décision de l'utilisateur est gardé */
  const lignesSelon = (rows, M) => rows.map(r => {
    if (RULES.methode(M).cca === 'jamais' && r.cat !== 'CP' && r.side === 'C' && (r.tags || []).indexOf('cc') >= 0 && !S.overrides[r.key.split('#')[0]]) return Object.assign({}, r, { cat: 'CP', montant: 0 });
    const e = r.via && S.ap ? S.ap.etats.get(r.via) : null; if (r.partie || (e && e.src !== 'def') || S.overrides[r.key]) return r;
    const cat = RULES.categorie(M, Object.assign({}, r, { defCat: r.regle })) || r.regle; return !r.regle || r.cat === cat ? r : Object.assign({}, r, { cat, montant: r.solde * ZAKAT.CATS[cat].sens || 0 });
  });
  function calculSelon(cadre) {
    const M = Object.assign({}, S.meth); for (const id in RULES.AAOIFI_METH) M[id] = cadre === 'n' ? RULES.AAOIFI_METH[id] : RULES.BY_ID[id].def;
    const P = Object.assign(methP(), { sansDettes: false, taux: tauxEff(M), orig: cadre === 'n' ? oriDe : null, stocksInvendus: cadre === 'n' ? 0 : S.p.stocksInvendus });
    /* stock revalorisé d'office avec la marge : l'estimation suit le stock retenu par la méthode */
    if (S.arb.stockRule && P.complementStocks) P.complementStocks = ZAKAT.valeurVente(ZAKAT.detect({ rows: lignesSelon(S.cls.rows, M), pl: S.cls.pl }, P.stk), { premier: S.firstYear }).complement;
    return ZAKAT.compute(lignesSelon(S.rows, M), P);
  }
  /* a : méthode du cabinet ; n : règles AAOIFI. Tout le reste est identique. */
  const comparer = () => S.empty ? null : { a: calculSelon('a'), n: calculSelon('n') };
  const cmpActif = () => { const M = RULES.methode(S.meth); return aaoifiOn() ? 'n' : Object.keys(RULES.AAOIFI_METH).every(id => M[id] === RULES.BY_ID[id].def) ? 'a' : ''; };
  /* part déductible d'une dette (1 si la règle de l'origine n'est pas retenue) */
  const partDed = r => { const q = S.res && S.res.origine; if (!q) return 1; const o = oriDe(r); return o === 'e' ? 1 : o === 'x' ? q.ratio : 0; };
  const oriVide = () => !S.cmp || !S.cmp.n.origine.lignes.length;
  const oriNom = l => l.key === 'partCT' ? t('rc.ct') : (l.compte + ' ' + (l.lib || '')).trim();
  /* dettes d'origine inconnue dont le montant compte et que personne n'a confirmée */
  const oriOuvertes = () => !S.cmp ? [] : S.cmp.n.origine.lignes.filter(l => l.o === 'x' && !S.orig[oriK(l)] && materiel(l.montant));
  function renderOri() {
    const box = $('ori-box'), C = S.cmp, el = $('cmp'); box.hidden = $('cmp-box').hidden = !!S.empty || !C; if (S.empty || !C) return;
    const act = cmpActif(), row = (k, r) => `<tr${act === k ? ' class="tot"' : ''}><td>${esc(t('og.m.' + k))}${act === k ? `<span class="src">${esc(t('og.retenu'))}</span>` : ''}</td><td class="amt num">${money(r.fczCorrigee)}</td><td class="amt num">${money(r.zakatDue)}</td></tr>`;
    el.innerHTML = `<thead><tr><th></th><th class="amt">${esc(t('og.c.fz'))}</th><th class="amt">${esc(t('og.c.zk'))}</th></tr></thead><tbody>${row('a', C.a)}${row('n', C.n)}</tbody>`;
    $('cmp-note').textContent = act ? '' : t('og.autre');
    const solO = [...$('p-taux').options].find(x => x.value === String(SOL)); if (solO) solO.textContent = t('p.rate.solar', vSol());
    const o = C.n.origine, tb = $('ori-table'), foc = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.ori : null, lb = k => ` data-l="${esc(t(k))}"`;
    $('ori-sum').textContent = money(o.nonDeduit); $('ori-ratio').textContent = oriVide() ? t('og.vide') : t('og.ratio', { pct: pct(o.ratio, 2), z: money(o.zakatables), tot: money(o.total) });
    tb.hidden = oriVide();
    tb.innerHTML = `<thead><tr><th>${esc(t('rp.col.account'))}</th><th class="amt">${esc(t('og.c.mt'))}</th><th>${esc(t('og.c.or'))}</th><th class="amt">${esc(t('og.c.ded'))}</th></tr></thead><tbody>` +
      o.lignes.slice().sort((a, b) => b.montant - a.montant).map(l => { const k = oriK(l), auto = !S.orig[k];
        return `<tr><td>${esc(oriNom(l))}</td><td class="amt num"${lb('og.c.mt')}>${money(l.montant)}</td><td${lb('og.c.or')}><select data-ori="${esc(k)}" aria-label="${esc(t('og.c.or') + ' — ' + oriNom(l))}">${RULES.ORIGINES.map(x => `<option value="${x}"${x === l.o ? ' selected' : ''}>${esc(t('og.o.' + x))}</option>`).join('')}</select>` +
          `<span class="src">${esc(t(auto ? 'og.auto' : 'og.choisi'))}</span></td><td class="amt num"${lb('og.c.ded')}>${money(l.deduit)}</td></tr>`; }).join('') +
      `<tr class="tot"><td>${esc(t('og.total'))}</td><td class="amt num"${lb('og.c.mt')}>${money(ZAKAT.r2(o.lignes.reduce((s, l) => s + l.montant, 0)))}</td><td></td><td class="amt num"${lb('og.c.ded')}>${money(ZAKAT.r2(o.lignes.reduce((s, l) => s + l.deduit, 0)))}</td></tr></tbody>`;
    if (foc) { const s = [...tb.querySelectorAll('select')].find(x => x.dataset.ori === foc); if (s) s.focus({ preventScroll: true }); }
    $('btn-aaoifi').textContent = t(aaoifiOn() ? 'og.b.auteur' : 'og.b.aaoifi');
  }
  function cadreAaoifi(on) {
    const M = RULES.methode(S.meth);
    for (const id in RULES.AAOIFI_METH) {
      const v = on ? RULES.AAOIFI_METH[id] : RULES.BY_ID[id].def; if (M[id] === v) continue;
      log('methode', ['ru.' + id + '.t'], ['ru.' + id + '.' + M[id]], ['ru.' + id + '.' + v]);
      if (v === RULES.BY_ID[id].def) delete S.meth[id]; else S.meth[id] = v;
    }
    refresh(true); renderMeth();
  }
  function bindOri() {
    $('btn-aaoifi').addEventListener('click', () => cadreAaoifi(!aaoifiOn()));
    $('ori-table').addEventListener('change', e => {
      const k = e.target.dataset.ori; if (!k) return; const l = S.cmp.n.origine.lignes.find(x => oriK(x) === k); if (!l || !RULES.ORIGINES.includes(e.target.value)) return;
      log('correction', oriNom(l), ['og.o.' + l.o], ['og.o.' + e.target.value], { montant: l.montant }); S.orig[k] = e.target.value; refresh();
    });
  }
  /* comparaison règle par règle : méthodologie et rapport détaillé */
  /* règles comparées : méthode du cabinet, norme AAOIFI n° 35, cours malikite ; l'écart avec le cabinet est écrit en tête de chaque colonne */
  const aaCours = x => t(x.cs === 'n' ? 'aa.co.non' : 'aa.' + x.id + '.c');
  const aaTete = () => [t('aa.c.t'), t('aa.c.a'), t('aa.c.n'), t('aa.c.co'), t('aa.c.o')];
  const aaCases = () => RULES.AAOIFI.map(x => ({ x, t: t('aa.' + x.id + '.t'), a: t('aa.' + x.id + '.a'), n: t('aa.' + x.id + '.n') + (x.n ? ' (' + x.n + ')' : ''), c: aaCours(x) + (x.p ? ' (' + t('src.p') + ' ' + x.p + ')' : ''), o: t('aa.' + x.id + '.o') }));
  const aaLignes = () => aaCases().map(r => [r.t, r.a, (r.x.st === 'n' ? '' : t('aa.st.' + r.x.st) + ' — ') + r.n, (r.x.cs === 'n' ? '' : t('aa.st.' + r.x.cs) + ' — ') + r.c, r.o]);
  const aaTag = st => st === 'n' ? '' : `<span class="tag ${{ m: 'ok', d: 'warn', v: 'neutre', h: 'neutre' }[st]}">${esc(t('aa.st.' + st))}</span><br>`;
  const aaoifiHTML = () => `<div class="scroll"><table class="grille aa"><thead><tr>${aaTete().map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${aaCases().map(r => `<tr><td><b>${esc(r.t)}</b></td><td>${esc(r.a)}</td><td>${aaTag(r.x.st)}${esc(r.n)}</td><td>${aaTag(r.x.cs)}${esc(r.c)}</td><td>${esc(r.o)}</td></tr>`).join('')}</tbody></table></div><p class="small">${esc(t('aa.note'))}</p>`;
  /* rapport détaillé : les deux calculs, l'origine de chaque dette, puis les règles comparées */
  function aaRapport() {
    const C = S.cmp, o = C.n.origine, act = cmpActif(), lib = k => t('og.m.' + k) + (act === k ? ' — ' + t('og.retenu') : '');
    return { cmp: [[lib('a'), C.a.fczCorrigee, C.a.zakatDue], [lib('n'), C.n.fczCorrigee, C.n.zakatDue]], ratio: oriVide() ? t('og.vide') : t('og.ratio', { pct: pct(o.ratio, 2), z: money(o.zakatables), tot: money(o.total) }),
      dettes: o.lignes.slice().sort((a, b) => b.montant - a.montant).map(l => [oriNom(l), t('og.o.' + l.o) + ' — ' + t(S.orig[oriK(l)] ? 'og.choisi' : 'og.auto'), l.montant, l.deduit]) };
  }
