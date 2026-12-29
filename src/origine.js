  /* ===================== Règles AAOIFI (norme n° 35) =====================
     Deux sujets changent le calcul : une dette n'est déduite que si elle n'a pas financé d'immobilisations (au prorata si on ne sait pas), et les charges
     payées d'avance ne sont pas comptées. S.orig = { « compte|sens » ou « partCT » : 'e' | 'i' | 'x' } garde les origines choisies ; à défaut, celle
     que propose le référentiel. Les deux calculs sont toujours faits côte à côte ; un seul est retenu. */
  const planFr = () => !S.custom && (S.chart === 'pcg' || S.chart === 'dz');
  const oriK = r => r.key.split('#')[0];
  const oriDe = r => S.orig[oriK(r)] || RULES.origine(r, planFr());
  const aaoifiOn = () => { const M = RULES.methode(S.meth); return Object.keys(RULES.AAOIFI_METH).every(k => M[k] === RULES.AAOIFI_METH[k]); };
  const parOrigine = () => RULES.methode(S.meth).dettes === 'origine';
  /* comptes de charges payées d'avance selon l'un ou l'autre traitement ; un reclassement fait à la main est gardé */
  const lignesPrepaye = opt => S.rows.map(r => {
    if (r.tags.indexOf('regula') < 0 || r.side !== 'D' || r.via || S.overrides[r.key]) return r;
    const cat = opt === 'exclure' ? 'NZ' : 'CRE'; return r.cat === cat ? r : Object.assign({}, r, { cat, montant: r.solde * ZAKAT.CATS[cat].sens || 0 });
  });
  /* a : dettes à court terme et charges payées d'avance comptées (méthode de l'auteur) ; n : règles AAOIFI. Tout le reste est identique. */
  function comparer() {
    if (S.empty) return null; const P = Object.assign(methP(), { sansDettes: false });
    return { a: ZAKAT.compute(lignesPrepaye('compter'), Object.assign({}, P, { orig: null })), n: ZAKAT.compute(lignesPrepaye('exclure'), Object.assign({}, P, { orig: oriDe })) };
  }
  const cmpActif = () => aaoifiOn() ? 'n' : RULES.methode(S.meth).dettes === 'ct' && RULES.methode(S.meth).prepaye === 'compter' ? 'a' : '';
  /* part déductible d'une dette (1 si la règle de l'origine n'est pas retenue) */
  const partDed = r => { const q = S.res && S.res.origine; if (!q) return 1; const o = oriDe(r); return o === 'e' ? 1 : o === 'i' ? 0 : q.ratio; };
  const oriVide = () => !S.cmp || !S.cmp.n.origine.lignes.length;
  const oriNom = l => l.key === 'partCT' ? t('rc.ct') : (l.compte + ' ' + (l.lib || '')).trim();
  /* dettes d'origine inconnue dont le montant compte et que personne n'a confirmée */
  const oriOuvertes = () => !S.cmp ? [] : S.cmp.n.origine.lignes.filter(l => l.o === 'x' && !S.orig[oriK(l)] && materiel(l.montant));
  function renderOri() {
    const box = $('ori-box'), C = S.cmp, el = $('cmp'); box.hidden = $('cmp-box').hidden = !!S.empty || !C; if (S.empty || !C) return;
    const act = cmpActif(), row = (k, r) => `<tr${act === k ? ' class="tot"' : ''}><td>${esc(t('og.m.' + k))}${act === k ? `<span class="src">${esc(t('og.retenu'))}</span>` : ''}</td><td class="amt num">${money(r.fczCorrigee)}</td><td class="amt num">${money(r.zakatDue)}</td></tr>`;
    el.innerHTML = `<thead><tr><th></th><th class="amt">${esc(t('og.c.fz'))}</th><th class="amt">${esc(t('og.c.zk'))}</th></tr></thead><tbody>${row('a', C.a)}${row('n', C.n)}</tbody>`;
    $('cmp-note').textContent = act ? '' : t('og.autre');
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
  const aaLignes = () => RULES.AAOIFI.map(x => [t('aa.' + x.id + '.t'), t('aa.' + x.id + '.a'), t('aa.' + x.id + '.n') + (x.n ? ' (' + x.n + ')' : ''), t('aa.' + x.id + '.o'), t('aa.st.' + x.st)]);
  const aaTete = () => [t('aa.c.t'), t('aa.c.a'), t('aa.c.n'), t('aa.c.o'), t('aa.c.st')];
  const aaoifiHTML = () => `<div class="scroll"><table class="grille aa"><thead><tr>${aaTete().slice(0, 4).map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${aaLignes().map((r, i) => `<tr>${r.slice(0, 4).map((c, j) => `<td>${j ? esc(c) : `<b>${esc(c)}</b><br><span class="tag ${{ m: 'ok', d: 'warn', v: 'neutre' }[RULES.AAOIFI[i].st]}">${esc(r[4])}</span>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="small">${esc(t('aa.note'))}</p>`;
  /* rapport détaillé : les deux calculs, l'origine de chaque dette, puis les règles comparées */
  function aaRapport() {
    const C = S.cmp, o = C.n.origine, act = cmpActif(), lib = k => t('og.m.' + k) + (act === k ? ' — ' + t('og.retenu') : '');
    return { cmp: [[lib('a'), C.a.fczCorrigee, C.a.zakatDue], [lib('n'), C.n.fczCorrigee, C.n.zakatDue]], ratio: oriVide() ? t('og.vide') : t('og.ratio', { pct: pct(o.ratio, 2), z: money(o.zakatables), tot: money(o.total) }),
      dettes: o.lignes.slice().sort((a, b) => b.montant - a.montant).map(l => [oriNom(l), t('og.o.' + l.o) + ' — ' + t(S.orig[oriK(l)] ? 'og.choisi' : 'og.auto'), l.montant, l.deduit]) };
  }
