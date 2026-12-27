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
  /* Toutes les lignes annoncées sont-elles là, une seule fois, et lisibles ? */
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
    return new Map([...m].map(([c, o]) => [c, o.v]));
  }
  /* Rapprochement, compte de bilan par compte de bilan (classes 1 à 5), au centime. Quand plusieurs exercices non clôturés s'enchaînent,
     la balance peut repartir au début du dernier : les deux lectures sont acceptées. */
  function rapprocher(lines, bal, debutExo) {
    if (!bal || !bal.size) return { st: 'indispo', diffs: [] };
    const sommes = min => { const m = new Map(); for (const l of lines) if (d8(l.date) >= min) { const c = String(l.account_number); if (/^[1-5]/.test(c)) m.set(c, (m.get(c) || 0) + c100(l.amount)); } return m; };
    const ecarts = gl => { const D = []; for (const c of new Set([...gl.keys(), ...[...bal.keys()].filter(x => /^[1-5]/.test(x))])) { const a = gl.get(c) || 0, b = bal.get(c) || 0; if (a !== b) D.push([c, a / 100, b / 100]); } return D.sort((x, y) => Math.abs(y[1] - y[2]) - Math.abs(x[1] - x[2])); };
    let D = ecarts(sommes(0));
    if (D.length && debutExo && lines.some(l => d8(l.date) < debutExo) && !ecarts(sommes(debutExo)).length) D = [];
    return { st: D.length ? 'ecart' : 'ok', diffs: D.slice(0, 20), n: D.length };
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
  return { d8, isod, jour, exercices, choix, precedent, ouverture, COLS, tableau, complet, libelles, balance, rapprocher, associes, signature, fusionner, nomFichier };
})();
if (typeof module !== 'undefined') module.exports = PENNYLANE;
