/* ---------- Base de connaissance : lire, découper et chercher dans les trois sources ----------
   Aucun texte protégé n'est ici ni dans la page : chaque utilisateur ajoute ses exemplaires, gardés dans son navigateur.
   Une source = { txt: [texte de chaque page], lab: [numéro imprimé] ou null }. Un passage = { s: source, p: rang de la page, ref: numéro à citer, t: texte }. */
const SOURCES = (() => {
  const IDS = ['livre', 'aaoifi', 'cours'], NOM = { livre: 'Livre', aaoifi: 'AAOIFI', cours: 'Cours' };
  const norm = s => String(s).normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’‘ʼʿʾ`´]/g, "'").toLowerCase();

  /* De quelle source s'agit-il ? D'après les premières pages, puis le nom du fichier (photos sans texte). null si rien ne le dit. */
  function reconnaitre(txt, nom) {
    const tete = norm(txt.slice(0, 12).join(' ')), n = norm(nom || '');
    if (/livre|brahimi/.test(n) && !/aaoifi|cours/.test(n)) return 'livre';                       /* l'introduction du livre peut citer les deux autres */
    if (/aaoifi/.test(tete) && /shari'?a'?h? standard|ss ?35|zakah/.test(tete)) return 'aaoifi';
    if (/addani|mualim|cours complet/.test(tete) && /zakat/.test(tete)) return 'cours';
    if (/brahimi/.test(tete) || /livre de la zak/.test(tete)) return 'livre';
    if (/aaoifi|ss ?35/.test(n)) return 'aaoifi'; if (/cours|risala|rissala/.test(n)) return 'cours'; if (/livre|brahimi/.test(n)) return 'livre';
    return null;
  }
  const illisible = txt => txt.join('').length < txt.length * 60;           /* pages photographiées : presque aucun texte */

  /* Norme : un passage par article (« 6/2/1 »). Un numéro d'article ouvre un passage s'il suit l'ordre du texte et n'est pas un renvoi (« item 5/3/4 »). */
  const cle = a => a.split('/').map(Number), avant = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] === undefined ? -1 : a[i]) - (b[i] === undefined ? -1 : b[i]); if (d) return d < 0; } return false; };
  function articles(txt) {
    const out = []; let cur = null, last = [0], fin = false;
    txt.forEach((page, i) => {
      const re = /(^|\s)(\d{1,2}(?:\/\d{1,2}){1,3})(?=\s+[A-Z(“"‘]|\s*$)/g; let m, pos = 0;
      const pousse = s => { s = s.trim(); if (!s) return; if (cur) { if (!cur.t) cur.p = i + 1; cur.t += (cur.t ? ' ' : '') + s; } else out.push({ p: i + 1, ref: String(i + 1), t: s }); };
      /* date d'adoption et annexes, après le dernier article : citées par page */
      const an = !fin && last[0] >= 10 ? page.search(/(12\. )?Date of Issuance|Adoption of the Standard|Appendix \(A\)/) : -1, corps = fin ? '' : an >= 0 ? page.slice(0, an) : page;
      while ((m = re.exec(corps))) {
        const k = cle(m[2]), renvoi = /(\bitems?|\bparagraphs?|\band|\bto|\bsee|\bor|\bclause|\bin|,)\s*$/i.test(corps.slice(Math.max(0, m.index - 14), m.index + m[1].length));
        if (renvoi || k[0] > 12 || !avant(last, k) || k[0] > last[0] + 2) continue;
        pousse(corps.slice(pos, m.index)); cur = { p: i + 1, ref: m[2], t: '' }; out.push(cur); last = k; pos = m.index + m[0].length;
      }
      pousse(corps.slice(pos)); if (an >= 0) { fin = true; cur = null; }
      if (fin) pousse(page.slice(Math.max(0, an)));
    });
    return out.filter(x => x.t);
  }
  /* Livre et cours : un passage par page, coupé en deux ou trois quand elle est longue (avec un léger recouvrement). */
  function parPage(txt, lab) {
    const out = [], L = 1500;
    txt.forEach((t, i) => { const ref = lab ? lab[i] : i + 1; if (!t || !ref) return; for (let a = 0; a < t.length; a += L - 200) { out.push({ p: i + 1, ref: String(ref), t: t.slice(a, a + L) }); if (a + L >= t.length) break; } });
    return out;
  }
  /* l'arabe de ces PDF ressort en lettres éparses et inversées : illisible, il est retiré des passages, comme les en-têtes répétés du cours */
  const propre = t => t.replace(/[\u0000-\u001f\u0600-\u06ff\ufb50-\ufdff\ufe70-\ufeff\u200e\u200f\u202a-\u202e]+/g, ' ').replace(/^\s*FIQH MALIKITE.{0,40}LA ZAKAT\s+[–-]\s+COURS COMPLET\s+\d*/i, '').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim();
  const decouper = (s, rec) => (s === 'aaoifi' ? articles(rec.txt) : parPage(rec.txt.map(propre), rec.lab)).map(x => Object.assign({ s }, x));

  /* Mots : sans accents, sans mots vides, ramenés à leur début (« déductible », « déductibles » → deduct). */
  const VIDES = new Set(('a ai au aux avec ce ces cet cette c d dans de des du elle en est et eux il ils je l la le les leur leurs lui m ma mais me mes meme moi mon n ne nos notre nous on ou par pas pour qu que qui quoi quel quelle quels quelles s sa sans se ses si son sont sur ta te tes toi ton tu un une vos votre vous y ete etre fait faut il comment combien pourquoi quand dit dire doit dois peut peuvent plus moins ' +
    'the of to and in is are be by for on at as it its an or if from that this with which what how when does do shall should may not no has have been was were than then also any such can their there these those zakat zakah zakatable zakatables zaka').split(' '));
  const mots = s => (norm(s).match(/[a-z0-9]+|[\u0600-\u06ff]{2,}/g) || []).filter(w => !VIDES.has(w) && (w.length > 1)).map(w => w.length > 4 ? w.replace(/(es|s|x|e)$/, '').slice(0, 6) : w.replace(/s$/, ''));
  /* La norme est en anglais : équivalents des mots de la question. */
  const EN = { dett: 'debt liabil', dette: 'debt liabil', passif: 'liabil', creanc: 'receiv debtor debt', stock: 'commod goods trade invent', marcha: 'goods trade articl', emprun: 'loan borrow', pret: 'loan', matier: 'raw materi', seuil: 'nisab', taux: 'rate', annee: 'year hawl', interet: 'intere', associ: 'shareh partne', action: 'share shareh', salari: 'employ salar wage', conge: 'leave vacati', provis: 'provis alloca', deprec: 'provis alloca', avance: 'advanc', acompt: 'advanc', immobi: 'fixed asset', titre: 'share secur', filial: 'subsid parent', garant: 'guaran insura', consom: 'fuel spare materi', emball: 'packag', loyer: 'lease rent income', locati: 'lease', caiss: 'cash', banqu: 'bank cash', tresor: 'cash', versem: 'paymen disbur', payer: 'pay paymen', benefi: 'profit recipi', impot: 'tax', fourni: 'suppli credit', douteu: 'doubtf', reserv: 'reserv', fonds: 'fund', client: 'custom debtor', deduir: 'deduct', deduct: 'deduct', societ: 'instit compan', entrep: 'instit compan', vente: 'sale sellin', achat: 'purcha cost', prix: 'price', argent: 'silver cash', reveni: 'income', revenu: 'income' };
  function indexer(P) { const df = new Map(); let tot = 0; for (const x of P) { x.w = new Map(); const M = mots(x.t); x.n = M.length; tot += x.n; for (const w of M) x.w.set(w, (x.w.get(w) || 0) + 1); for (const w of x.w.keys()) df.set(w, (df.get(w) || 0) + 1); } return { P, df, moy: tot / (P.length || 1) }; }
  function extrait(t, Q, L) {
    if (t.length <= L) return t; const n = norm(t); let best = 0, sc = -1;
    if (n.length === t.length || Math.abs(n.length - t.length) < t.length * .2) for (let a = 0; a < t.length - L / 2; a += 120) { const M = new Set(mots(t.slice(a, a + L))); let k = 0; for (const w of Q) if (M.has(w)) k++; if (k > sc) { sc = k; best = a; } }
    return (best ? '… ' : '') + t.slice(best, best + L).trim() + (best + L < t.length ? ' …' : '');
  }
  /* Les passages les plus proches d'une question, dans un index (BM25) ; au plus un passage par page ou par article. */
  function chercher(ix, q, n, L) {
    const s0 = ix.P[0] && ix.P[0].s, Q = new Set(mots(q)); if (s0 === 'aaoifi') for (const w of [...Q]) if (EN[w]) for (const e of EN[w].split(' ')) Q.add(e.length > 4 ? e.replace(/(es|s|x|e)$/, '').slice(0, 6) : e);
    if (!Q.size) return [];
    const N = ix.P.length, R = ix.P.map(x => { let k = 0; for (const w of Q) { const f = x.w.get(w); if (f) k += Math.log(1 + (N - ix.df.get(w) + .5) / (ix.df.get(w) + .5)) * f * 2.2 / (f + 1.2 * (.25 + .75 * x.n / ix.moy)); } if (/(\. ?){12,}|…/.test(x.t) && x.t.split('…').length > 5) k *= .3; return [k, x]; }).filter(r => r[0] > 0).sort((a, b) => b[0] - a[0]);
    const vu = new Set(), out = []; for (const [k, x] of R) { const c = x.ref || 'p' + x.p; if (vu.has(c)) continue; vu.add(c); out.push({ s: x.s, p: x.p, ref: x.ref, score: k, t: extrait(x.t, Q, L || 700) }); if (out.length >= n) break; }
    return out;
  }
  /* Texte entier d'une page (livre, cours) ou d'un article et de ses alinéas (norme). */
  function lire(ix, ref) {
    ref = String(ref).replace(/^(p\.?|page|art\.?|article|item)\s*/i, '').trim();
    const L = ix.P.filter(x => x.ref && (x.ref === ref || (x.s === 'aaoifi' && x.ref.startsWith(ref + '/'))));
    return L;
  }

  /* Citations d'une réponse : [Livre p. 63], [AAOIFI 6/2/2], [Cours p. 35-36], [Cabinet]. */
  const RE = /\[(Livre|AAOIFI|Cours|Cabinet)((?:\s*,?\s*(?:pp?\.|art\.)?\s*[\d/][\d/.,;\s–-]*(?:et\s+[\d/]+)?)?)\]/g;
  function numeros(s, brut) {
    const out = []; for (const m of brut.matchAll(/(\d+(?:\/\d+)*)(?:\s*[–-]\s*(\d+(?:\/\d+)*))?/g)) { out.push(m[1]); if (m[2]) { if (s !== 'aaoifi' && +m[2] > +m[1] && +m[2] - +m[1] < 12) for (let i = +m[1] + 1; i <= +m[2]; i++) out.push(String(i)); else out.push(m[2]); } }
    return out;
  }
  const citations = txt => [...txt.matchAll(RE)].map(m => { const s = IDS.find(k => NOM[k] === m[1]) || 'cabinet'; return { a: m.index, z: m.index + m[0].length, brut: m[0], s, n: numeros(s, m[2] || '') }; });
  /* Une citation est contrôlée si chacun de ses numéros a vraiment été fourni à l'agent (ou figure dans les fiches). */
  const controlee = (c, vus) => c.s === 'cabinet' || (c.n.length > 0 && c.n.every(n => [...(vus[c.s] || [])].some(v => v === n || (c.s === 'aaoifi' && (v.startsWith(n + '/') || n.startsWith(v + '/'))))));

  return { IDS, NOM, norm, reconnaitre, illisible, articles, decouper, indexer, chercher, lire, numeros, citations, controlee, mots };
})();
if (typeof module !== 'undefined') module.exports = SOURCES;
