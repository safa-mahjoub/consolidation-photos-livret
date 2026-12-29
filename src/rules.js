/* ---------- Référentiel des règles religieuses (versionné) ----------
   Tout ce qui relève d'un choix de méthode est ici, et nulle part ailleurs : les sujets paramétrables, leurs options, l'option retenue par défaut
   (la méthode du cabinet : celle de l'auteur suivi depuis l'origine, sauf les choix propres au cabinet, sujets « cca » et « consommables »), les références citées et les sujets sur lesquels les écoles ou les institutions divergent.
   Modifier une règle = modifier ce fichier et incrémenter VERSION ; chaque rapport cite la version appliquée.

   Références : seuls figurent des textes dont l'existence a été recoupée sur plusieurs sources (vérification de décembre 2026, par extraits : les
   textes officiels AAOIFI sont réservés aux abonnés). Le champ « lu » dit ce qui a été lu dans un extrait ; « reserve » dit ce qui ne l'a pas été.
   La norme AAOIFI n° 35 a été lue en entier dans une copie anglaise (32 pages) qui n'est pas le fichier de l'AAOIFI : ses numéros d'articles sont donnés, à vérifier sur le texte officiel. */
const RULES = (() => {
  const VERSION = '2026.12-7', DATE = '2026-12-29';

  const REFS = {
    methode: { org: 'auteur', titre: 'ref.methode.t', lu: 'ref.methode.lu' },
    aaoifi35: { org: 'AAOIFI', titre: 'Shari’ah Standard No. (35): Zakah', date: '2008', url: 'https://aaoifi.com/shariaa-standards/', extrait: 'https://islamicmarkets.com/publications/zakah-scope-of-standard', lu: 'ref.aaoifi35.lu', reserve: 'ref.aaoifi35.res' },
    cours: { org: 'Institut Addani', titre: 'La zakat — cours complet basé sur la Risâla, parties 1 et 2 (Mualim Najih, fiqh malikite)', lu: 'ref.cours.lu', reserve: 'ref.cours.res' },
    fas39: { org: 'AAOIFI', titre: 'Financial Accounting Standard 39 — Financial Reporting for Zakah (remplace FAS 9 « Zakah »)', date: '2021', url: 'https://aaoifi.com/announcement/aaoifi-issues-financial-accounting-standard-fas-39-financial-reporting-for-zakah/?lang=en', lu: 'ref.fas39.lu' },
    iifa1: { org: 'IIFA', titre: 'Résolution n° 1 (1/2) — Zakât des dettes', date: '1985', url: 'https://iifa-aifi.org/en/32192.html', lu: 'ref.iifa1.lu' },
    iifa28: { org: 'IIFA', titre: 'Résolution n° 28 (3/4) — Zakât des actions de sociétés', date: '1988', url: 'https://iifa-aifi.org/en/32294.html', lu: 'ref.iifa28.lu' },
    iifa121: { org: 'IIFA', titre: 'Résolution n° 121 (3/13) — Zakât des actions détenues pour leur revenu', date: '2001', url: 'https://iifa-aifi.org/en/32840.html', lu: 'ref.iifa121.lu' },
    iifa143: { org: 'IIFA', titre: 'Résolution n° 143 (1/16) — Comptes bloqués, dépôts de garantie, indemnités de fin de service', date: '2005', url: 'https://iifa-aifi.org/en/32897.html', lu: 'ref.iifa143.lu', reserve: 'ref.iifa143.res' },
    bayt: { org: 'Bayt al-Zakat', titre: 'Guide de calcul de la zakât des sociétés (دليل الإرشادات لحساب زكاة الشركات) et fatwas des Nadawât', date: '2019', url: 'https://www.zakathouse.org.kw/pdfencyclopedia/ershad2019.pdf', lu: 'ref.bayt.lu', reserve: 'ref.bayt.res' }
  };

  /* Sujets paramétrables. def : option de la méthode suivie par défaut ; div : sujet de divergence reconnu (texte dans ru.<id>.div) ; refs : textes cités. */
  const TOPICS = [
    { id: 'dettes', def: 'ct', opts: ['ct', 'origine', 'aucune'], div: true, refs: ['methode', 'aaoifi35', 'bayt', 'cours'] },
    { id: 'provisions', def: 'deduire', opts: ['deduire', 'certaines'], div: false, refs: ['methode'] },
    { id: 'douteuses', def: 'exclure', opts: ['exclure', 'inclure'], div: true, refs: ['methode', 'iifa1', 'aaoifi35', 'cours'] },
    { id: 'avances', def: 'exclure', opts: ['exclure', 'nature'], div: false, refs: ['methode', 'aaoifi35'] },
    { id: 'prepaye', def: 'compter', opts: ['compter', 'exclure'], div: true, refs: ['methode', 'aaoifi35'] },
    { id: 'depots', def: 'non', opts: ['non', 'deduire'], div: true, refs: ['methode', 'aaoifi35'] },
    { id: 'retenues', def: 'compter', opts: ['compter', 'exclure'], div: true, refs: ['methode', 'aaoifi35'] },
    { id: 'depreciations', def: 'deduire', opts: ['deduire', 'marche'], div: true, refs: ['methode', 'aaoifi35', 'cours'] },
    { id: 'tauxcivil', def: 'methode', opts: ['methode', 'aaoifi'], div: true, refs: ['methode', 'aaoifi35', 'cours'] },
    { id: 'participations', def: 'ratio', opts: ['ratio', 'transparence'], div: true, refs: ['methode', 'iifa28', 'iifa121'] },
    { id: 'stocks', def: 'vente', opts: ['vente', 'cout'], div: true, refs: ['methode', 'aaoifi35', 'cours'] },
    { id: 'consommables', def: 'compter', opts: ['compter', 'exclure'], div: true, refs: ['methode', 'aaoifi35', 'cours'] },
    { id: 'nisab', def: 'fin', opts: ['fin', 'debutfin', 'continu'], div: true, refs: ['methode', 'cours'] },
    { id: 'cca', def: 'jamais', opts: ['jamais', 'prevu', 'deduire'], div: true, refs: ['methode', 'aaoifi35'] },
    { id: 'interets', def: 'purifier', opts: ['purifier', 'neutre'], div: false, refs: ['methode', 'bayt'] },
    { id: 'personne', def: 'associes', opts: ['associes', 'societe'], div: true, refs: ['methode', 'iifa28'] }
  ];
  const BY_ID = {}; for (const tp of TOPICS) BY_ID[tp.id] = tp;

  /* Taux : année lunaire (référence), année civile (taux ajusté), ou taux saisi et justifié.
     Conversion : 2,5 % × durée de l'année solaire / durée de l'année lunaire = 2,5 % × 365,25 / 354,37 = 2,5768 %. La méthode suivie arrondit à 2,578 % ;
     La norme AAOIFI n° 35 retient 2,577 %, et 2,5775 % pour une année bissextile (article 3/2/3 et sa note). */
  const TAUX = { lunaire: 0.025, solaire: 0.02578, aaoifi: 0.02577, aaoifiBis: 0.025775, jLunaire: 354.37, jSolaire: 365.25 };
  const tauxConverti = () => TAUX.lunaire * TAUX.jSolaire / TAUX.jLunaire;

  /* Grille de déductibilité des dettes, arrêtée par le cabinet, par numéro du plan comptable français (le plus long préfixe l'emporte).
     v : O oui ; C oui si la condition est remplie ; A à analyser ; N non. px : comptes couverts, s'ils ne se limitent pas au numéro affiché. */
  const DETTES = [
    { id: '401', v: 'O', px: ['401', '403'] }, { id: '404', v: 'O', px: ['404', '405', '4084'] }, { id: '408', v: 'C' }, { id: '421', v: 'O' }, { id: '4282', v: 'O' }, { id: '431', v: 'C' }, { id: '437', v: 'C' },
    { id: '4382', v: 'O' }, { id: '4421', v: 'O' }, { id: '444', v: 'C' }, { id: '4455', v: 'O' }, { id: '4486', v: 'A' }, { id: '455', v: 'N' }, { id: '457', v: 'C' }, { id: '467', v: 'A' },
    { id: '164', v: 'C', px: ['16', '17'] }, { id: '519', v: 'C', px: ['519', '512', '514', '517'] }, { id: '15', v: 'N' }, { id: '1688', v: 'N', px: ['1688', '5186', '5198'] }, { id: '487', v: 'A' }
  ];
  function dette(compte) { let b = null, n = 0; for (const g of DETTES) for (const x of g.px || [g.id]) if (x.length > n && String(compte).startsWith(x)) { b = g; n = x.length; } return b; }

  /* Origine d'une dette proposée d'office pour la règle AAOIFI (option « origine » du sujet dettes) :
     e dette courante, déduite : fournisseurs, charges à payer, impôts dus, découverts, dépôts reçus (6/2/1, 6/3/2, 6/3/7, 6/3/8, 6/3/10, 6/3/11) ;
     i immobilisations, non déduite (6/2/2 ; l'article 6/3/2 cite pourtant l'équipement parmi les dettes de l'année à déduire : point à faire valider) ;
     p provision pour congés ou départ, non déduite (7/3/5, 7/3/6) ; x inconnue, au prorata (6/2/3) : emprunts et comptes d'associés. */
  const ORIGINES = ['e', 'i', 'p', 'x'];
  const sansAccent = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f\u0654\u0655]/g, '').toLowerCase();
  /* dépôt de garantie reçu d'un client ou d'un locataire ; retenue de garantie gardée par un client ; dépréciation de titres */
  const cautionRecue = row => row.side !== 'D' && ((row.tags || []).indexOf('cautr') >= 0 || /(depots?|cautionnements?|cautions?|garanties?).{0,30}\brecue?s?\b|deposits? (received|held)|(customer|tenant|client)s?.? deposits?/.test(sansAccent(row.lib)));
  const retenueClient = row => row.side === 'D' && row.defCat === 'CRE' && ((row.tags || []).indexOf('reten') >= 0 || /retenues? de garantie|retention (money|receivable)|retentions? receivable/.test(sansAccent(row.lib)));
  const depTitres = row => row.side === 'C' && (row.defCat === 'TIT' || row.defCat === 'TLT') && !/versement|liberer|unpaid|uncalled/.test(sansAccent(row.lib));
  function origine(row, pcg) {
    const has = t => (row.tags || []).indexOf(t) >= 0, g = pcg ? dette(row.compte) : null;
    if ((g && (g.id === '4282' || g.id === '4382')) || /\bconges?\b|\bleaves?\b|fin de carriere|indemnites? de depart|end of service|اجاز|نهايه الخدمه/.test(sansAccent(row.lib).replace(/ة/g, 'ه').replace(/[إأآ]/g, 'ا'))) return 'p';
    if (cautionRecue(row)) return 'e';
    if ((g && g.id === '404') || /immobilis|fixed asset|اصول ثابت/.test(sansAccent(row.lib))) return 'i';
    return has('emprunt') || has('partct') || has('cc') || (g && g.id === '164') ? 'x' : 'e';
  }

  /* Comparaison de la méthode suivie et de la norme AAOIFI n° 35, sujet par sujet (textes : aa.<id>.t, .a méthode de l'auteur, .n norme, .o outil).
     st : m même règle, d règle différente, v dépend d'une réponse de l'utilisateur, h hors du champ de l'outil. n : articles de la norme. m : rubrique de la méthodologie. */
  const AAOIFI_METH = { dettes: 'origine', prepaye: 'exclure', depots: 'deduire', retenues: 'exclure', depreciations: 'marche', tauxcivil: 'aaoifi', cca: 'prevu', consommables: 'exclure' };      /* sujets où l'option AAOIFI s'écarte de la méthode suivie */
  const AAOIFI = [
    { id: 'orig', st: 'd', n: '6/2/1, 6/2/2', m: 'dettes', cs: 'm', p: '36' }, { id: 'pror', st: 'd', n: '6/2/3', m: 'dettes', cs: 'n' }, { id: 'ccass', st: 'd', n: '6/2/1–6/2/3', m: 'dettes', cs: 'v', p: '35' }, { id: 'cour', st: 'm', n: '6/3/2, 6/3/7, 6/3/8, 6/3/10', m: 'dettes', cs: 'm', p: '35' }, { id: 'ech', st: 'd', n: '2/1/1, 6/1', m: 'dettes', cs: 'd', p: '8, 35, 41' },
    { id: 'conges', st: 'd', n: '7/3/5, 7/3/6', m: 'dettes', cs: 'v', p: '36' }, { id: 'prov', st: 'v', n: '7/2/3, 7/3/11, 8', m: 'dettes', cs: 'v', p: '36' }, { id: 'int', st: 'm', n: '5/1/3, 5/3/3, 6/2/4', m: 'interets', cs: 'n' }, { id: 'cautr', st: 'd', n: '5/1/5/2, 6/3/11', m: 'dettes', cs: 'n' },
    { id: 'pca', st: 'm', n: '6/3/9', m: 'dettes', cs: 'n' }, { id: 'cre', st: 'm', n: '5/3/1, 5/3/2', m: 'creances', cs: 'm', p: '31, 34' }, { id: 'dout', st: 'm', n: '5/3/1, 5/3/2', m: 'creances', cs: 'm', p: '34, 39' }, { id: 'av', st: 'm', n: '5/3/4/5', m: 'creances', cs: 'n' },
    { id: 'cca2', st: 'd', n: '5/3/4/6', m: 'creances', cs: 'n' }, { id: 'reten', st: 'd', n: '5/3/4/4', m: 'creances', cs: 'n' }, { id: 'dep', st: 'm', n: '5/1/5/3', m: 'immobilisations', cs: 'v', p: '39' }, { id: 'stk', st: 'm', n: '5/2/2, 5/2/6/1', m: 'stocks', cs: 'm', p: '33' },
    { id: 'mat', st: 'd', n: '5/2/6/1, 5/2/8', m: 'stocks', cs: 'd', p: '33' }, { id: 'conso', st: 'd', n: '5/2/6/4', m: 'stocks', cs: 'd', p: '33' }, { id: 'lent', st: 'd', n: '5/2/6/1, 7/3/2–7/3/4', m: 'stocks', cs: 'v', p: '32-33' }, { id: 'immo', st: 'm', n: '4/1, 4/2', m: 'immobilisations', cs: 'm', p: '30, 34' }, { id: 'tit', st: 'm', n: '4/2/4, 5/3/4/13', m: 'titres', cs: 'v', p: '39' },
    { id: 'fonds', st: 'd', n: '5/1/4/3', m: 'titres', cs: 'n' }, { id: 'groupe', st: 'm', n: '2/2/3, 4/2/5', m: 'titres', cs: 'n' }, { id: 'seuil', st: 'm', n: '3/2/2', m: 'seuil', cs: 'm', p: '22-23' }, { id: 'taux', st: 'd', n: '3/2/3', m: 'taux', cs: 'm', p: '7, 22' },
    { id: 'qui', st: 'm', n: '2/2', m: 'associes', cs: 'n' }, { id: 'vers', st: 'd', n: '10/1, 10/2', m: 'taux', cs: 'd', p: '25-26, 38' }, { id: 'hors', st: 'h', n: '5/4–5/6, 6/3/3–6/3/5', m: 'limites', cs: 'h', p: '10, 44' },
    { id: 'pret', st: 'm', n: '5/3/1, 5/3/4/2', m: 'creances', cs: 'd', p: '37-38' }, { id: 'exced', st: 'n', n: '', m: 'dettes', cs: 'd', p: '36' }, { id: 'attente', st: 'm', n: '5/2/2', m: 'stocks', cs: 'v', p: '31-32' },
    { id: 'haw', st: 'n', n: '3/2/3', m: 'seuil', cs: 'v', p: '24-25, 31' }, { id: 'emb', st: 'm', n: '5/2/10', m: 'stocks', cs: 'd', p: '33' }
  ];

  /* Seuil de matérialité des arbitrages : montant en monnaie des comptes, ou part de l'assiette provisoire. */
  const MATERIALITE = { montant: 500, pct: 5 };

  /* Dossier enregistré avant les choix du cabinet du 29/12/2026 (REGLES = 2) : il garde les règles sous lesquelles il a été calculé, jusqu'à ce que
     l'utilisateur lui applique les nouvelles. */
  const REGLES = 2, anciennes = m => Object.assign({ cca: 'prevu', consommables: 'exclure' }, m);
  function methode(m) { const out = {}; for (const tp of TOPICS) out[tp.id] = m && tp.opts.includes(m[tp.id]) ? m[tp.id] : tp.def; return out; }
  const estDefaut = m => TOPICS.every(tp => methode(m)[tp.id] === tp.def);
  /* Ce que la méthode change dans le calcul lui-même. */
  function parametres(m) { m = methode(m); return Object.assign({ sansDettes: m.dettes === 'aucune', sansInterets: m.interets === 'neutre', societe: m.personne === 'societe' }, m.stocks === 'cout' ? { complementStocks: 0 } : null); }   /* stocks au coût : aucun complément au prix de vente */
  /* Catégorie par défaut d'un compte repéré par ses étiquettes, quand la méthode s'écarte du classement d'origine. */
  function categorie(m, row) {
    m = methode(m); const has = t => row.tags.indexOf(t) >= 0;
    if (m.douteuses === 'inclure' && (has('douteux') || has('depcre'))) return 'CRE';          /* créances douteuses comptées, nettes de leur dépréciation */
    if (m.prepaye === 'exclure' && has('regula') && row.side === 'D') return 'NZ';
    if (m.retenues === 'exclure' && retenueClient(row)) return 'NZ';
    if (m.depreciations === 'marche' && ((has('depstock') && row.defCat === 'STK') || depTitres(row))) return 'NZ';
    if (m.depots === 'deduire' && cautionRecue(row) && (row.defCat === 'DLT' || row.defCat === 'DCT')) return 'DCT';
    if (m.consommables === 'compter' && row.defCat === 'NZ' && (has('fourniture') || has('depfour'))) return 'STK';      /* consommables au prix d'achat, nets de leur dépréciation */
    if (m.cca === 'deduire' && has('cc') && row.side === 'C') return 'DCT';
    if (m.cca === 'jamais' && has('cc') && row.side === 'C') return 'CP';
    return null;
  }

  return { REGLES, anciennes, cautionRecue, retenueClient, depTitres, ORIGINES, origine, AAOIFI, AAOIFI_METH, VERSION, DATE, REFS, TOPICS, BY_ID, TAUX, tauxConverti, MATERIALITE, DETTES, dette, methode, estDefaut, parametres, categorie };
})();
if (typeof module !== 'undefined') module.exports = RULES;
