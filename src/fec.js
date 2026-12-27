/* ---------- Lecture de la comptabilité : écritures (journal, grand livre, FEC) ou balance générale, texte / CSV / Excel ---------- */
const FEC = (() => {
  const COLS = ['journalcode','journallib','ecriturenum','ecrituredate','comptenum','comptelib','compauxnum','compauxlib',
                'pieceref','piecedate','ecriturelib','debit','credit','ecriturelet','datelet','validdate','montantdevise','idevise'];
  const fail = code => { const e = new Error(code); e.code = code; return e; };

  function decode(buf) {
    const bytes = new Uint8Array(buf);
    if (bytes.length >= 2 && bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder('utf-16le').decode(bytes);
    if (bytes.length >= 2 && bytes[0] === 0xFE && bytes[1] === 0xFF) return new TextDecoder('utf-16be').decode(bytes);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch (e) { return new TextDecoder('windows-1252').decode(bytes); }
  }

  /* Montant : virgule ou point décimal (dec), séparateurs de milliers, négatifs entre parenthèses ou suivis de « - », suffixe DR / CR. */
  function num(s, dec) {
    if (typeof s === 'number') return s;
    if (s == null) return 0;
    s = String(s).trim();
    if (!s) return 0;
    let neg = false;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    const m = /\s*(cr|dr)\.?$/i.exec(s);
    if (m) { if (m[1].toLowerCase() === 'cr') neg = !neg; s = s.slice(0, m.index); }
    s = s.replace(/[\s\u00a0\u202f'’]/g, '');
    if (/-$/.test(s)) { neg = !neg; s = s.slice(0, -1); }
    s = s.replace(/[^\d.,\-+]/g, '');
    if (!/\d/.test(s)) return NaN;
    const nc = (s.match(/,/g) || []).length, nd = (s.match(/\./g) || []).length;
    if (nc && nd) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (nc) s = dec === '.' || nc > 1 ? s.replace(/,/g, '') : s.replace(',', '.');
    else if (nd > 1) s = s.replace(/\./g, '');
    const n = Number(s);
    return Number.isFinite(n) ? (neg ? -n : n) : NaN;
  }
  /* Convention décimale d'un fichier, d'après ses montants. */
  function detectDecimal(samples) {
    let c = 0, d = 0;
    for (const v of samples) {
      if (typeof v !== 'string') continue;
      const s = v.replace(/[\s\u00a0\u202f]/g, '');
      const ic = s.lastIndexOf(','), id = s.lastIndexOf('.');
      if (ic >= 0 && id >= 0) { if (ic > id) c += 2; else d += 2; }
      else if (ic >= 0 && /,\d{1,2}$/.test(s)) c++;
      else if (id >= 0 && /\.\d{1,2}$/.test(s)) d++;
    }
    return d > c ? '.' : ',';
  }

  /* Date → entier aaaammjj. order : 'dmy' (défaut) ou 'mdy'. */
  function date(s, order) {
    if (s instanceof Date) return isNaN(s) ? 0 : s.getUTCFullYear() * 10000 + (s.getUTCMonth() + 1) * 100 + s.getUTCDate();
    if (typeof s === 'number') {
      if (s > 19000101 && s < 21991231) return Math.round(s);
      if (s > 20000 && s < 80000) return date(new Date(Math.round((s - 25569) * 864e5)));
      return 0;
    }
    s = String(s || '').trim();
    let m;
    if ((m = /^(\d{4})(\d{2})(\d{2})$/.exec(s))) return +m[1] * 10000 + +m[2] * 100 + +m[3];
    if ((m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(s))) return +m[1] * 10000 + +m[2] * 100 + +m[3];
    if ((m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(s))) {
      let y = +m[3]; if (y < 100) y += 2000;
      const a = +m[1], b = +m[2], dd = order === 'mdy' ? b : a, mm = order === 'mdy' ? a : b;
      return mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31 ? y * 10000 + mm * 100 + dd : 0;
    }
    return 0;
  }
  function detectDateOrder(samples) {
    for (const v of samples) {
      const m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-]\d{2,4}/.exec(String(v || '').trim());
      if (!m) continue;
      if (+m[1] > 12) return 'dmy';
      if (+m[2] > 12) return 'mdy';
    }
    return 'dmy';
  }

  /* Découpe d'une ligne. Les guillemets ne protègent un champ que dans les fichiers à virgules ou points-virgules, et seulement en début de champ :
     dans un FEC à tabulations ou à barres verticales, un guillemet isolé dans un libellé (12" par exemple) est un caractère comme un autre. */
  function splitLine(line, sep) {
    if ((sep !== ',' && sep !== ';') || line.indexOf('"') < 0) return line.split(sep);
    const out = [], n = line.length; let i = 0;
    while (i <= n) {
      let cur = '';
      if (line[i] === '"') {
        i++;
        while (i < n) { if (line[i] === '"') { if (line[i + 1] === '"') { cur += '"'; i += 2; } else { i++; break; } } else cur += line[i++]; }
      }
      const k = line.indexOf(sep, i);
      if (k < 0) { out.push(cur + line.slice(i)); break; }
      out.push(cur + line.slice(i, k)); i = k + 1;
    }
    return out;
  }
  /* Champ nettoyé : espaces et guillemets d'encadrement retirés (certains exports encadrent tous les champs). */
  const cell = c => { c = c.trim(); return c.length > 1 && c.charCodeAt(0) === 34 && c.charCodeAt(c.length - 1) === 34 ? c.slice(1, -1).split('""').join('"').trim() : c; };

  /* En-têtes reconnus (français, anglais, arabe, quelques autres), après normalisation. */
  const H = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ئ/g, 'ي').replace(/[^a-z0-9؀-ۿ]/g, '');
  const ROLES = [
    ['account', /^(comptenum|compte|numcompte|numerocompte|ncompte|nocompte|numerodecompte|codecompte|comptegeneral|account|accountno|accountnumber|accountnum|accountcode|accountid|acctno|acct|glaccount|glcode|code|konto|kontonummer|cuenta|numero|رقمالحساب|رمزالحساب|كودالحساب|الحساب|حساب)$/],
    ['label', /^(comptelib|libellecompte|libelleducompte|intitule|intituleducompte|intitulecompte|accountname|accountdescription|accounttitle|nomducompte|اسمالحساب)$/],
    ['label2', /^(libelle|name|description|designation|label|bezeichnung|nom|البيان|الوصف|الاسم)$/],
    ['date', /^(ecrituredate|date|dateecriture|datecomptable|datedecomptabilisation|postingdate|transactiondate|entrydate|datum|fecha|التاريخ|تاريخ)$/],
    ['sens', /^(sens|dc|drcr|debitcredit|side)$/],
    ['journalLib', /^(journallib|libellejournal|journalname)$/],
    ['journal', /^(journalcode|journal|codejournal|jnl|book|اليوميه)$/],
    ['auxLib', /^(compauxlib|nomtiers|partnername|libelletiers)$/],
    ['aux', /^(compauxnum|tiers|comptetiers|auxiliaire|compteauxiliaire|partner|partnerid|subaccount)$/],
    ['num', /^(ecriturenum|numecriture|numeroecriture|numerodecriture|entryno|entrynumber|entryid|journalentry|numpiece|voucher|voucherno|رقمالقيد)$/],
    ['let', /^(ecriturelet|lettrage|lettre|codelettrage|matching|matchingcode|reconcile)$/],
    ['entry', /^(ecriturelib|libelleecriture|libelleoperation|memo|narration|reference|particulars)$/],
    ['type', /^(accounttype|type|typedecompte|nature|category|categorie|classification|class|النوع|نوعالحساب)$/],
    ['balance', /^(solde|soldefinal|soldefin|balance|closingbalance|endingbalance|netbalance|net|amount|montant|saldo|الرصيد|رصيد|المبلغ)$/]
  ];
  const isDebit = h => /debit|debe|soll|مدين/.test(h), isCredit = h => /credit|haber|haben|داين|دائن/.test(h);
  const roleOf = h => { if (!h) return null; if (isDebit(h)) return 'debit'; if (isCredit(h)) return 'credit'; for (const [r, re] of ROLES) if (re.test(h)) return r; return null; };

  /* Tableau brut → { header, rows }. La ligne d'en-tête est la première qui contient au moins deux intitulés reconnus. */
  function fromRows(all) {
    const rows = all.filter(r => r && r.some(c => c !== '' && c != null));
    let hi = -1;
    for (let i = 0; i < Math.min(rows.length, 30) && hi < 0; i++) {
      let n = 0; for (const c of rows[i]) if (typeof c === 'string' && roleOf(H(c))) n++;
      if (n >= 2) hi = i;
    }
    const width = rows.reduce((w, r) => Math.max(w, r.length), 0);
    const header = hi >= 0 ? rows[hi].map(c => String(c == null ? '' : c).trim()) : [];
    while (header.length < width) header.push('');
    return { header, rows: hi >= 0 ? rows.slice(hi + 1) : rows, hasHeader: hi >= 0 };
  }
  function table(text) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    const lines = text.split(/\r\n|\n|\r/).filter(l => l.trim());
    if (!lines.length) throw fail('err.table');
    const cnt = { '\t': 0, '|': 0, ';': 0, ',': 0 };
    for (const l of lines.slice(0, 20)) for (const s in cnt) cnt[s] += l.split(s).length - 1;
    const sep = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    if (!cnt[sep]) throw fail('err.table');
    return fromRows(lines.map(l => splitLine(l, sep).map(cell)));
  }

  /* Colonnes d'un tableau : par les intitulés, sinon par le contenu. */
  function guess(tbl) {
    const cols = {}, h = tbl.header.map(H), deb = [], cre = [];
    h.forEach((x, i) => {
      const r = roleOf(x);
      if (r === 'debit') deb.push(i); else if (r === 'credit') cre.push(i);
      else if (r && !(r in cols)) cols[r] = i;
    });
    if (cols.label == null && cols.label2 != null) cols.label = cols.label2;
    if (cols.entry == null && cols.label2 != null && cols.label !== cols.label2) cols.entry = cols.label2;
    delete cols.label2;
    const pick = list => { const f = list.filter(i => /solde|balance|closing|final|fin|cloture|ending|رصيد/.test(h[i])); return f.length ? f[f.length - 1] : list[list.length - 1]; };
    if (deb.length && cre.length) { cols.debit = pick(deb); cols.credit = pick(cre); }
    if (cols.account == null) {                                   /* pas d'en-tête exploitable : on regarde le contenu */
      const sample = tbl.rows.slice(0, 200), w = tbl.header.length, numeric = [], codes = [], texts = [];
      for (let i = 0; i < w; i++) {
        let n = 0, k = 0, t = 0, tot = 0;
        for (const r of sample) { const v = r[i]; if (v === '' || v == null) continue; tot++; const s = String(v).trim();
          if (typeof v === 'number' || (/\d/.test(s) && /^[\d\s.,()\-+'’\u00a0\u202f]+$/.test(s) && /[.,]\d{2}\)?$|^\(?-?\d+\)?$/.test(s) && !/^\d{3,10}$/.test(s))) n++;
          if (/^[0-9][0-9A-Za-z.\-]{1,11}$/.test(s)) k++;
          if (/[^\d\s.,()\-+]/.test(s)) t++; }
        if (!tot) continue;
        if (k / tot > 0.7 && n / tot < 0.5) codes.push(i); else if (n / tot > 0.6) numeric.push(i); else if (t / tot > 0.6) texts.push(i);
      }
      if (codes.length) cols.account = codes[0];
      if (cols.label == null && texts.length) cols.label = texts[0];
      if (cols.debit == null && cols.balance == null) {
        if (numeric.length >= 2) { cols.debit = numeric[numeric.length - 2]; cols.credit = numeric[numeric.length - 1]; }
        else if (numeric.length === 1) cols.balance = numeric[0];
      }
    }
    const ok = cols.account != null && ((cols.debit != null && cols.credit != null) || cols.balance != null);
    const fec = h.indexOf('comptenum') >= 0 && h.indexOf('journalcode') >= 0 && h.indexOf('ecrituredate') >= 0;
    return { cols, kind: cols.date != null ? 'journal' : 'balance', ok, fec };
  }

  const AN_J = /^(AN|ANO|ANX|RAN|A-?NOUV|OUV|OD?AN|OB)$/i, AN_L = /nouveau|ouverture|opening|brought forward|افتتاح/i;
  /* Tableau + colonnes → jeu d'écritures. Une balance donne une ligne par compte, sans date. */
  function build(tbl, cols, kind) {
    kind = kind || (cols.date != null ? 'journal' : 'balance');
    const cell = (r, k) => { const i = cols[k]; return i == null || r[i] == null ? '' : r[i]; };
    const txt = (r, k) => String(cell(r, k)).trim();
    const amounts = []; for (const r of tbl.rows.slice(0, 300)) for (const k of ['debit', 'credit', 'balance']) if (cols[k] != null) amounts.push(r[cols[k]]);
    const dec = detectDecimal(amounts), order = cols.date != null ? detectDateOrder(tbl.rows.slice(0, 500).map(r => r[cols.date])) : 'dmy';
    const two = cols.debit != null && cols.credit != null, entries = [], journals = new Map();
    let totD = 0, totC = 0, dmin = 99999999, dmax = 0, bad = 0, hasAN = false;
    for (const r of tbl.rows) {
      const compte = txt(r, 'account');
      if (!compte || /^(total|totaux|sous-?total|somme|solde|المجموع|الاجمالي)/i.test(compte)) continue;
      let db, cr;
      if (two) { db = num(cell(r, 'debit'), dec); cr = num(cell(r, 'credit'), dec); }
      else {
        const v = num(cell(r, 'balance'), dec), s = txt(r, 'sens').toUpperCase();
        if (cols.sens != null && s) { const d = /^(D|DR|DEBIT|DÉBIT|\+1|1|مدين)/.test(s); db = d ? v : 0; cr = d ? 0 : v; }
        else { db = v > 0 ? v : 0; cr = v < 0 ? -v : 0; }
      }
      const d = kind === 'journal' ? date(cell(r, 'date'), order) : 0;
      if (Number.isNaN(db) || Number.isNaN(cr) || (kind === 'journal' && !d)) { bad++; continue; }
      if (!db && !cr) continue;
      const j = txt(r, 'journal'), jl = txt(r, 'journalLib'), l = txt(r, 'entry');
      const an = kind === 'journal' && (AN_J.test(j) || AN_L.test(jl) || /^(a.?nouveau|report a nouveau|ouverture|opening balance|solde d.?ouverture|رصيد افتتاحي)/i.test(l));
      if (an) hasAN = true;
      if (j && !journals.has(j)) journals.set(j, jl);
      /* n : numéro d'écriture (pour retrouver les contreparties) ; lt : code de lettrage (pour l'ancienneté des montants non soldés) */
      entries.push({ j, d, c: compte, cl: txt(r, 'label'), a: txt(r, 'aux'), al: txt(r, 'auxLib'), l, db, cr, ty: txt(r, 'type'), an, n: txt(r, 'num'), lt: txt(r, 'let') });
      totD += Math.round(db * 100); totC += Math.round(cr * 100);
      if (d) { if (d < dmin) dmin = d; if (d > dmax) dmax = d; }
    }
    if (!entries.length) throw fail('err.empty');
    /* totaux tenus en centimes entiers : aucune dérive d'arrondi, quel que soit le nombre de lignes */
    const ecart = (totD - totC) / 100; totD /= 100; totC /= 100;
    return { entries, journals, totD, totC, ecart, dmin: dmax ? dmin : 0, dmax, hasAN, bad, lines: entries.length, kind };
  }
  /* Raccourci : texte → jeu d'écritures. */
  function parse(text) {
    const tbl = table(text), g = guess(tbl);
    if (!g.ok) throw fail('err.cols');
    return Object.assign(build(tbl, g.cols, g.kind), { table: tbl, cols: g.cols, fec: g.fec });
  }

  /* Soldes par compte et par tiers à une date donnée (toutes les écritures jusqu'à cette date incluse). mvtD : débits hors soldes d'ouverture. */
  function balances(entries, cutoff) {
    const map = new Map();
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (e.d > cutoff) continue;
      const k = e.c + '\u0001' + e.a;
      let b = map.get(k);
      if (!b) { b = { compte: e.c, lib: e.cl, type: e.ty || '', aux: e.a, auxLib: e.al, debit: 0, credit: 0, mvtD: 0, mvtC: 0, an: 0, n: 0, last: 0 }; map.set(k, b); }
      const d = Math.round(e.db * 100), c = Math.round(e.cr * 100);      /* centimes entiers */
      b.debit += d; b.credit += c;
      if (!e.an) { b.mvtD += d; b.mvtC += c; b.n++; if (e.d > b.last) b.last = e.d; } else b.an += d - c;
      if (!b.lib && e.cl) b.lib = e.cl;
    }
    const out = [];
    for (const b of map.values()) { b.solde = (b.debit - b.credit) / 100; for (const k of ['debit', 'credit', 'mvtD', 'mvtC', 'an']) b[k] /= 100; out.push(b); }
    out.sort((x, y) => x.compte < y.compte ? -1 : x.compte > y.compte ? 1 : x.aux < y.aux ? -1 : x.aux > y.aux ? 1 : 0);
    return out;
  }

  /* Deux exercices qui se suivent, le second sans soldes d'ouverture : écritures mises bout à bout. joint : premier jour du second. Les fichiers d'origine ne changent pas. */
  function joindre(a, b) {
    if (a.kind !== 'journal' || b.kind !== 'journal') throw fail('err.join.kind');
    if (b.hasAN) throw fail('err.join.an');
    if (!(a.dmax < b.dmin)) throw fail('err.join.ordre');
    const j = n => Date.UTC(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100) / 864e5; if (j(b.dmin) - j(a.dmax) > 190) throw fail('err.join.trou');
    const c = v => Math.round(v * 100), som = k => (c(a[k]) + c(b[k])) / 100, journals = new Map([...(a.journals || []), ...(b.journals || [])]);
    return { entries: a.entries.concat(b.entries), journals, totD: som('totD'), totC: som('totC'), ecart: Math.round(c(a.totD) + c(b.totD) - c(a.totC) - c(b.totC)) / 100, dmin: a.dmin, dmax: b.dmax, hasAN: !!a.hasAN, bad: (a.bad || 0) + (b.bad || 0), lines: a.entries.length + b.entries.length, kind: 'journal', fec: !!b.fec, joint: b.joint || b.dmin };
  }

  /* Identifiant et date de clôture d'après un nom de fichier normalisé : 123456789FEC20251231.txt */
  function fromFilename(name) {
    const m = /(\d{9})FEC(\d{8})/i.exec(name || '');
    if (m) return { siren: m[1], cloture: +m[2] };
    const d = /(20\d{2})[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])/.exec(name || '');
    return d ? { siren: '', cloture: +d[1] * 10000 + +d[2] * 100 + +d[3] } : null;
  }

  return { joindre, decode, parse, table, fromRows, guess, build, balances, fromFilename, num, date, detectDecimal, COLS };
})();
if (typeof module !== 'undefined') module.exports = FEC;
