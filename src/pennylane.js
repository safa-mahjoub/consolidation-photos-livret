/* Pennylane : transforme ce que renvoie la connexion (écritures, balance, exercices, associés) en jeu d'écritures pour le calcul.
   Ici, aucun appel et aucun affichage : ce module se teste seul. Les écritures d'origine ne sont jamais corrigées ni complétées. */
const PENNYLANE = (() => {
  const c100 = v => Math.round(Number(v) * 100);
  const d8 = s => parseInt(String(s || '').slice(0, 10).replace(/-/g, ''), 10) || 0;
  const isod = n => { const s = String(n); return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`; };
  const jour = (n, k) => { const s = String(n), d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8) + k)); return d8(d.toISOString()); };

  const exercices = ctx => ((ctx && ctx.fiscal_years) || []).map(f => ({ id: f.id, start: d8(f.start), finish: d8(f.finish), closed: !!f.closed })).filter(f => f.start && f.finish >= f.start).sort((a, b) => a.start - b.start);
  /* date demandée → exercice qui la contient. mode 'dernier' : dernier exercice terminé à ce jour. Rend { err } quand rien ne convient. */
  function choix(fys, mode, date, auj) {
    if (mode === 'dernier') { const L = fys.filter(f => f.finish <= auj); return L.length ? { cutoff: L[L.length - 1].finish, fy: L[L.length - 1] } : { err: 'aucunfini' }; }
    /* une année : l'exercice terminé cette année-là ; à défaut (premier exercice long, exercice décalé), la situation au 31 décembre dans l'exercice qui la contient */
    if (mode === 'annee') {
      const fin = date * 1e4 + 1231, L = fys.filter(f => Math.floor(f.finish / 1e4) === date && f.finish <= auj); if (L.length) { const f = L[L.length - 1]; return { cutoff: f.finish, fy: f }; }
      const f = fin <= auj && fys.find(x => x.start <= fin && x.finish >= fin); return f ? { cutoff: fin, fy: f } : { err: 'horsan' };
    }
    /* exercice en cours, arrêté à aujourd'hui : il n'a pas besoin d'être clôturé */
    if (mode === 'encours') { const f = fys.find(x => x.start <= auj && x.finish >= auj); return f ? { cutoff: auj, fy: f } : { err: 'sansencours' }; }
    if (!(date > 0) || date > auj) return { err: 'date' };
    const fy = fys.find(f => f.start <= date && f.finish >= date);
    return fy ? { cutoff: date, fy } : { err: 'horsexo' };
  }
  const precedent = (fys, fy) => fys.find(f => f.finish === jour(fy.start, -1)) || null;
  /* Des soldes d'ouverture sont-ils passés le premier jour de l'exercice ? */
  const estAN = l => /^(AN|ANO|ANX|RAN|A-?NOUV|OUV|OD?AN)$/i.test(String(l.journal_code || '')) || /nouveau/i.test(String(l.journal_label || ''));
  const ouverture = lines => lines.some(l => estAN(l) && /^[1-5]/.test(String(l.account_number || '')));

  /* Écritures → tableau au format du fichier des écritures, relu ensuite par le lecteur habituel (FEC.build).
     Lettrage : un code n'est repris que si les lignes lettrées se soldent à la date du calcul ; une facture réglée après cette date reste donc ouverte. */
  const COLS = { journal: 0, journalLib: 1, num: 2, date: 3, account: 4, label: 5, entry: 6, debit: 7, credit: 8, let: 9 };
  const HEAD = ['JournalCode', 'JournalLib', 'EcritureNum', 'EcritureDate', 'CompteNum', 'CompteLib', 'EcritureLib', 'Debit', 'Credit', 'EcritureLet'];
  function tableau(lines, labels) {
    const let_ = new Map();
    for (const l of lines) if (l.lettering_id != null) { const k = l.lettering_id + '|' + l.account_number; let_.set(k, (let_.get(k) || 0) + c100(l.amount)); }
    const rows = lines.map(l => {
      const a = c100(l.amount), lt = l.lettering_id != null && let_.get(l.lettering_id + '|' + l.account_number) === 0 ? String(l.lettering_id) : '';
      return [String(l.journal_code || ''), String(l.journal_label || ''), String(l.journal_entry_id == null ? '' : l.journal_entry_id), String(l.date || ''), String(l.account_number || ''),
        (labels && labels.get(String(l.account_number))) || '', String(l.description || ''), a > 0 ? a / 100 : 0, a < 0 ? -a / 100 : 0, lt];
    });
    return { header: HEAD, rows, hasHeader: true };
  }
  /* Lecture d'une liste page par page. Le total annoncé n'est qu'une estimation (il peut être trop bas ou trop haut, et changer d'une page à l'autre) :
     seule une page incomplète ou vide marque la fin. lire(n) rend { items, total, per } ; par : nombre de lectures simultanées. */
  async function toutesPages(lire, par, maxi, suivi) {
    const p1 = await lire(1), per = p1.per || 100, pages = [p1.items], annonce = Math.ceil((p1.total || 0) / per);
    if (annonce > maxi) return { err: 'volume' };
    let fin = p1.items.length < per ? 1 : 0, k = 2, lues = p1.items.length, total = p1.total || 0;
    const dire = () => { if (suivi) suivi(lues, Math.max(lues, fin ? 0 : total)); }; dire();
    const lecteur = async () => {
      while (!fin && k <= maxi + 1) {
        const i = k++, r = await lire(i); pages[i - 1] = r.items; lues += r.items.length; if (r.items.length && r.total) total = r.total;
        if (r.items.length < per) fin = fin ? Math.min(fin, i) : i;
        dire();
      }
    };
    await Promise.all(Array.from({ length: fin ? 0 : Math.min(par, Math.max(1, annonce - 1)) }, lecteur));
    if (!fin) return { err: 'volume' };
    /* avant la dernière page, toutes doivent être pleines ; après, toutes vides */
    const entier = pages.every((p, i) => i < fin - 1 ? p.length === per : i === fin - 1 || !p.length);
    return { items: [].concat(...pages), entier };
  }
  /* Écritures dont les lignes ne se compensent pas : [numéro, date, journal, écart], la plus grosse d'abord. */
  function desequilibres(lines) {
    const m = new Map();
    for (const l of lines) { const k = l.journal_entry_id, e = m.get(k) || { d: l.date, j: l.journal_code, l: l.description, v: 0 }; e.v += c100(l.amount); m.set(k, e); }
    return [...m].filter(([, e]) => e.v).map(([k, e]) => [k, d8(e.d), String(e.j || ''), e.v / 100, String(e.l || '').slice(0, 80)]).sort((a, b) => Math.abs(b[3]) - Math.abs(a[3]));
  }
  /* Dossier récupéré par une ancienne version de l'outil, qui s'arrêtait au nombre de lignes annoncé : il peut lui manquer la fin de la période. */
  const tronque = (pl, ecart) => !!pl && !(pl.lu >= 2) && pl.n >= 95 && (Math.abs(ecart || 0) >= 0.01 || pl.n % 100 === 0 || pl.ctl !== 'ok');
  /* Toutes les lignes sont-elles là, une seule fois, et lisibles ? */
  function complet(lines, total) {
    const ids = new Set(lines.map(l => l.line_id));
    const lisible = lines.every(l => l.line_id != null && l.account_number && d8(l.date) && Number.isFinite(Number(l.amount)));
    return { ok: ids.size === lines.length && lines.length === total && lisible, recues: ids.size, total, lisible };
  }
  const libelles = accounts => { const m = new Map(); for (const a of accounts) { const n = String(a.number || ''); if (n && a.label && (!m.has(n) || a.vat_rate === 'any')) m.set(n, String(a.label)); } return m; };

  /* Balance générale de Pennylane : dernier solde connu de chaque compte (une ligne par compte et par trimestre mouvementé). */
  function balance(rows) {
    const m = new Map();
    for (const r of rows) {
      const q = /^Q(\d) (\d{4})$/.exec(r.period || ''); if (!q) return null;
      const k = +q[2] * 4 + +q[1], c = String(r.account), o = m.get(c), v = c100(r.balance); if (!Number.isFinite(v)) return null;
      if (!o || k > o.k) m.set(c, { k, v }); else if (k === o.k) o.v += v;                     /* même compte ventilé par taux de TVA */
    }
    const R = new Map([...m].map(([c, o]) => [c, o.v])); R.trim = new Map([...m].map(([c, o]) => [c, o.k]));
    R.suite = new Map(); for (const r of rows) { const q = /^Q(\d) (\d{4})$/.exec(r.period), k = +q[2] * 4 + +q[1], c = String(r.account); if (!R.suite.has(c)) R.suite.set(c, new Map()); const s = R.suite.get(c); s.set(k, (s.get(k) || 0) + c100(r.balance)); }
    return R;
  }
  /* Rapprochement, compte de bilan par compte de bilan (classes 1 à 5), au centime. Quand plusieurs exercices non clôturés s'enchaînent,
     la balance peut repartir au début du dernier : les deux lectures sont acceptées.
     Pennylane ne renvoie pas les comptes revenus à zéro : un compte mouvementé après son dernier solde connu est donc soldé. */
  function rapprocher(lines, bal, debutExo, anterieur) {
    if (!bal || !bal.size) return { st: 'indispo', diffs: [] };
    const sommes = min => { const m = new Map(); for (const l of lines) if (d8(l.date) >= min) { const c = String(l.account_number); if (/^[1-5]/.test(c)) m.set(c, (m.get(c) || 0) + c100(l.amount)); } return m; };
    const mvt = new Map(); for (const l of lines) { const c = String(l.account_number), n = d8(l.date), k = Math.floor(n / 1e4) * 4 + Math.ceil(Math.floor(n / 100) % 100 / 3); if (k > (mvt.get(c) || 0)) mvt.set(c, k); }
    const livre = c => bal.trim && (mvt.get(c) || 0) > (bal.trim.get(c) || 0) ? 0 : bal.get(c) || 0;
    const ecarts = gl => { const D = []; for (const c of new Set([...gl.keys(), ...[...bal.keys()].filter(x => /^[1-5]/.test(x))])) { const a = gl.get(c) || 0, b = livre(c); if (a !== b) D.push([c, a / 100, b / 100]); } return D.sort((x, y) => Math.abs(y[1] - y[2]) - Math.abs(x[1] - x[2])); };
    let D = ecarts(sommes(0));
    if (D.length && debutExo && lines.some(l => d8(l.date) < debutExo) && !ecarts(sommes(debutExo)).length) D = [];
    if (D.length && anterieur && bal.suite && ouverture(lines)) { const M = mouvements(lines, bal.suite); if (!M.length) return { st: 'mouv', diffs: [], n: 0 }; D = D.filter(d => M.includes(d[0])); }
    return { st: D.length ? 'ecart' : 'ok', diffs: D.slice(0, 20), n: D.length };
  }
  /* Quand des exercices antérieurs sont dans Pennylane, sa balance les cumule avec les soldes d'ouverture : chaque compte est décalé d'un montant fixe.
     On compare alors les mouvements : le décalage doit rester le même d'un trimestre à l'autre. Rend les comptes où il change. */
  function mouvements(lines, suite) {
    const G = new Map(), KO = [], bilan = c => /^[1-5]/.test(c);
    for (const l of lines) { const c = String(l.account_number), n = d8(l.date), k = Math.floor(n / 1e4) * 4 + Math.ceil(Math.floor(n / 100) % 100 / 3); if (!bilan(c)) continue; if (!G.has(c)) G.set(c, new Map()); const g = G.get(c); g.set(k, (g.get(k) || 0) + c100(l.amount)); }
    for (const c of new Set([...G.keys(), ...[...suite.keys()].filter(bilan)])) {
      const g = G.get(c) || new Map(), s = suite.get(c) || new Map(); let cum = 0, dec = null, ok = true;
      for (const k of [...new Set([...g.keys(), ...s.keys()])].sort((a, b) => a - b)) { if (!g.has(k)) ok = false; cum += g.get(k) || 0; const e = (s.get(k) || 0) - cum; if (dec === null) dec = e; else if (e !== dec) ok = false; }
      if (!ok) KO.push(c);
    }
    return KO;
  }

  /* Registre des associés → quotes-parts. Rien n'est supposé : une répartition absente, incomplète ou démembrée est signalée. */
  function associes(list, fy, fys) {
    const L = (Array.isArray(list) ? list : []).filter(x => x && Array.isArray(x.shareholders));
    const de = f => f && { fin: L.find(x => x.fiscal_year_id === f.id && x.situation === 'finish'), deb: L.find(x => x.fiscal_year_id === f.id && x.situation === 'start') };
    const parts = x => { const T = Number(x && x.share_quantity); if (!(T > 0)) return []; return x.shareholders.filter(s => Number(s.total_shares) > 0).map(s => ({
      nom: (s.category === 'legal' ? String(s.social_reason || '') : [s.first_name, s.last_name].filter(Boolean).join(' ')).replace(/\s+/g, ' ').trim(), pm: s.category === 'legal', pct: Math.round(Number(s.total_shares) / T * 1e8) / 1e6 })); };
    let src = fy, o = de(fy), autre = false, A = o ? parts(o.fin || o.deb) : [];
    if (!A.length) for (const f of (fys || []).filter(f => fy && f.finish < fy.start).reverse()) { o = de(f); A = parts(o.fin || o.deb); if (A.length) { src = f; autre = true; break; } }
    if (!A.length) return { st: 'vide', list: [] };
    const x = o.fin || o.deb, somme = A.reduce((s, a) => s + a.pct, 0), sig = P => JSON.stringify(P.map(a => [a.nom, a.pct]).sort());
    return { st: Math.abs(somme - 100) < 0.005 ? 'ok' : 'partiel', list: A, somme: Math.round(somme * 100) / 100, pm: A.filter(a => a.pm).length, autre: autre ? src.finish : 0,
      change: !!(o.fin && o.deb && parts(o.deb).length && sig(parts(o.deb)) !== sig(parts(o.fin))),
      demembre: x.shareholders.some(s => (s.holdings || []).some(h => h.holding_type !== 'total_ownership' && Number(h.share_quantity) > 0)) };
  }
  /* Mise à jour d'un projet : la répartition n'est remplacée que si personne ne l'a modifiée depuis la dernière récupération. */
  const signature = A => JSON.stringify((A || []).map(a => [a.nom || '', Math.round((a.pct || 0) * 1e6) / 1e6]));
  function fusionner(actuels, sigAvant, nouveaux) {
    if (!nouveaux.length) return { list: actuels, garde: false };
    const vierge = actuels.length === 1 && !actuels[0].nom && actuels[0].pct === 100 && !actuels[0].fpz;
    if (!vierge && signature(actuels) !== sigAvant) return { list: actuels, garde: signature(actuels) !== signature(nouveaux) };
    return { garde: false, list: nouveaux.map(n => { const a = actuels.find(x => x.nom && x.nom === n.nom); return Object.assign({ fpz: 0, concerne: true }, a || {}, { nom: n.nom, pct: n.pct }); }) };
  }

  const nomFichier = (id, nom, cutoff) => `${isod(cutoff)} ${String(nom).replace(/\s+/g, ' ').trim()} (Pennylane ${id})`;
  return { d8, isod, jour, exercices, choix, precedent, ouverture, COLS, tableau, toutesPages, desequilibres, tronque, complet, libelles, balance, rapprocher, associes, signature, fusionner, nomFichier };
})();
if (typeof module !== 'undefined') module.exports = PENNYLANE;
