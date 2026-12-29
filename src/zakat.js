/* ---------- Moteur de calcul de la zakât d'entreprise ----------
   Fortune zakatable = Liquidités + Titres de placement + Créances sûres + Stocks + Titres de participation (valeur zakatable) – Dettes à court terme
   Fortune zakatable corrigée = Fortune zakatable + Intérêts payés ou à payer – Intérêts reçus
   Zakât = 2,5 % (année lunaire), 2,578 % (clôture d'une année civile), 2,5 % x mois / 12 (activité de moins d'un an), si le seuil de 85 g d'or est atteint */
const ZAKAT = (() => {
  /* sens : +1 actif, –1 passif ; zak : entre dans la formule ; m : rubrique de la méthodologie */
  const CATS = {
    LIQ: { sens: 1, zak: true, m: 'liquidites' }, TIT: { sens: 1, zak: true, m: 'titres' }, CRE: { sens: 1, zak: true, m: 'creances' },
    STK: { sens: 1, zak: true, m: 'stocks' }, TLT: { sens: 1, zak: true, m: 'titres' }, DCT: { sens: -1, zak: true, m: 'dettes' },
    INT: { sens: -1, zak: true, m: 'interets' }, DLT: { sens: -1, zak: false, m: 'dettes' }, IMF: { sens: 1, zak: false, m: 'immobilisations' },
    NZ: { sens: 1, zak: false, m: 'compta' }, IMM: { sens: 1, zak: false, m: 'immobilisations' }, CP: { sens: -1, zak: false, m: 'dettes' }
  };
  const ORDER = ['LIQ', 'TIT', 'CRE', 'STK', 'TLT', 'DCT', 'INT', 'DLT', 'IMF', 'NZ', 'IMM', 'CP'];
  const CHOICES = ORDER;
  const ACTIFS = { LIQ: 1, TIT: 1, CRE: 1, STK: 1, TLT: 1, IMF: 1, IMM: 1 };
  const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
  /* Montants : les sommes se font en centimes entiers, donc sans erreur d'arrondi binaire. Le produit par un taux se fait en entiers longs
     (taux porté à 12 décimales) et s'arrondit au centime le plus proche, le demi-centime vers le haut : 48 210,35 × 2,578 % = 1 242,86. */
  const cents = x => Math.round((Number(x) || 0) * 100);
  function fois(montant, taux) {
    const c = BigInt(cents(montant)), q = BigInt(Math.round(taux * 1e12)), D = 1000000000000n, n = c * q, neg = n < 0n, a = neg ? -n : n;
    const v = Number((a + D / 2n) / D) / 100;
    return neg ? -v : v;
  }

  /* Plans comptables : « préfixe=CAT » ou « préfixe=CAT_débit/CAT_crédit », suivi de « #étiquette+étiquette ». Le préfixe le plus long l'emporte.
     Étiquettes : vente (stock à évaluer au prix de vente), march (marchandises), matiere, fourniture, emballage, services, transit, depstock,
     douteux, depcre, avv / avr (avances versées / reçues), pret, oblig, creint (créance portant intérêt), depot, emprunt, partct, banque, intcourus,
     cc (compte courant d'associé), div, regula / regulp, attente, prov, jeton ; résultat : ventem, achat, intch, intrec, gain, prodfin. */
  const SPEC = {
    pcg: `1=CP 15=CP#prov 16=DLT#emprunt 165=DLT#emprunt+cautr 1688=INT#intcourus 17=DLT#emprunt 2=IMM 26=TLT 267=IMF 268=IMF 27=IMF 271=TLT 272=CRE#oblig 273=TLT 274=CRE#pret+creint 275=IMF#depot 296=TLT 297=IMF 2971=TLT 2972=CRE 2973=TLT
      31=STK#matiere 32=NZ#fourniture 321=STK#matiere 326=NZ#emballage 33=STK#vente 34=NZ#services 35=STK#vente 37=STK#vente+march 38=STK#transit 39=STK#depstock 392=NZ#depfour 3926=NZ 3921=STK#depstock 393=STK#depstock+vente 394=NZ 395=STK#depstock+vente 397=STK#depstock+vente+march
      40=CRE/DCT 4091=NZ#avv 41=CRE/DCT 4117=CRE/DCT#reten 416=NZ#douteux 4191=NZ#avr 42=CRE/DCT 43=CRE/DCT 44=CRE/DCT 45=CRE/DLT#cc 456=NZ 457=CRE/NZ#div 46=CRE/DCT 47=NZ#attente 48=NZ#attente 486=CRE#regula 487=DCT#regulp 49=CRE 491=NZ#depcre
      50=TIT 506=CRE#oblig 52=TIT#jeton 59=TIT 51=LIQ/DCT#banque 518=CRE/INT#intcourus 519=DCT#banque 5198=CRE/INT#intcourus 53=LIQ 54=LIQ 58=LIQ
      6=RES 7=RES 8=NZ 9=NZ 607=RES#achat 6087=RES#achat 6097=RES#achat 6037=RES#achat+varm 707=RES#ventem 7097=RES#ventem 661=RES#intch 762=RES#prodfin 763=RES#intrec+prodfin 764=RES#intrec+prodfin 767=RES#gain+prodfin 768=RES#intrec+prodfin`,
    ohada: `1=CP 16=DLT#emprunt 166=INT#intcourus 17=DLT#emprunt 18=DLT#emprunt 19=CP#prov 2=IMM 26=TLT 27=IMF 271=CRE#pret+creint 272=CRE#pret 273=CRE#pret 274=TLT 275=IMF#depot 296=TLT 297=IMF
      31=STK#vente+march 32=STK#matiere 33=NZ#fourniture 335=NZ#emballage 34=STK#vente 35=NZ#services 36=STK#vente 37=STK#vente 38=STK#transit 39=STK#depstock 391=STK#depstock+vente+march 393=NZ 394=STK#depstock+vente 395=NZ 396=STK#depstock+vente 397=STK#depstock+vente
      40=CRE/DCT 4091=NZ#avv 41=CRE/DCT 416=NZ#douteux 4191=NZ#avr 42=CRE/DCT 43=CRE/DCT 44=CRE/DCT 45=CRE/DCT 46=CRE/DLT#cc 461=NZ 465=CRE/NZ#div 47=CRE/DCT 476=CRE#regula 477=DCT#regulp 478=NZ#attente 479=NZ#attente 48=CRE/DCT 49=CRE 491=NZ#depcre 499=CP#prov
      50=TIT 506=CRE#oblig 51=LIQ 52=LIQ/DCT#banque 53=LIQ/DCT#banque 54=TIT#jeton 55=LIQ 56=DCT#banque 57=LIQ 58=LIQ 59=TIT
      6=RES 7=RES 8=RES 9=NZ 601=RES#achat 6031=RES#achat+varm 701=RES#ventem 67=RES#intch 771=RES#intrec+prodfin 774=RES#intrec+prodfin 777=RES#gain+prodfin`,
    ma: `1=CP 14=DLT#emprunt 15=CP#prov 16=NZ 17=NZ 2=IMM 24=IMF 241=CRE#pret+creint 248=IMF#depot 25=TLT 27=NZ 294=IMF 295=TLT
      31=STK 311=STK#vente+march 312=STK#matiere 3122=NZ#fourniture 3123=NZ#emballage 313=STK#vente 314=STK#vente 315=STK#vente
      34=CRE/DCT 3411=NZ#avv 3424=NZ#douteux 3491=CRE#regula 35=TIT 3504=CRE#oblig 37=NZ 39=CRE 391=STK#depstock 3911=STK#depstock+vente+march 3913=STK#depstock+vente 3914=STK#depstock+vente 3915=STK#depstock+vente 3942=NZ#depcre 395=TIT
      44=CRE/DCT 4421=NZ#avr 4463=CRE/DLT#cc 4465=CRE/NZ#div 4491=DCT#regulp 4493=CRE/INT#intcourus 45=CP#prov 47=NZ 51=LIQ/DCT#banque 55=DCT#banque 59=NZ
      6=RES 7=RES 8=RES 611=RES#achat 711=RES#ventem 631=RES#intch 7381=RES#intrec+prodfin 7384=RES#prodfin 7385=RES#gain+prodfin`,
    dz: `1=CP 15=CP#prov 16=DLT#emprunt 1688=INT#intcourus 17=DLT#emprunt 18=NZ 2=IMM 26=TLT 266=IMF 267=IMF 268=IMF 27=IMF 271=TLT 272=CRE#oblig 273=TLT 274=CRE#pret+creint 275=IMF#depot 296=TLT 297=IMF
      30=STK#vente+march 31=STK#matiere 32=NZ#fourniture 326=NZ#emballage 33=STK#vente 34=NZ#services 35=STK#vente 36=NZ 37=STK#transit 38=NZ#attente 39=STK#depstock 390=STK#depstock+vente+march 392=NZ#depfour 3926=NZ 393=STK#depstock+vente 394=NZ 395=STK#depstock+vente
      40=CRE/DCT 4091=NZ#avv 41=CRE/DCT 416=NZ#douteux 4191=NZ#avr 42=CRE/DCT 43=CRE/DCT 44=CRE/DCT 45=CRE/DLT#cc 456=NZ 457=CRE/NZ#div 46=CRE/DCT 47=NZ#attente 48=NZ#attente 481=CP#prov 486=CRE#regula 487=DCT#regulp 49=CRE 491=NZ#depcre
      50=TIT 506=CRE#oblig 51=LIQ/DCT#banque 518=CRE/INT#intcourus 519=DCT#banque 5198=CRE/INT#intcourus 52=TIT#jeton 53=LIQ 54=LIQ 58=LIQ 59=TIT
      6=RES 7=RES 8=NZ 9=NZ 600=RES#achat 700=RES#ventem 661=RES#intch 762=RES#prodfin 763=RES#intrec+prodfin 767=RES#gain+prodfin 768=RES#intrec+prodfin`,
    tn: `1=CP 15=CP#prov 16=DLT#emprunt 17=NZ 18=DLT 2=IMM 25=TLT 257=IMF 258=IMF 26=IMF 261=TLT 262=CRE#oblig 295=TLT 296=IMF
      31=STK#matiere 32=NZ#fourniture 326=NZ#emballage 33=STK#vente 34=NZ#services 35=STK#vente 37=STK#vente+march 39=STK#depstock 392=NZ#depfour 3926=NZ 393=STK#depstock+vente 394=NZ 395=STK#depstock+vente 397=STK#depstock+vente+march
      40=CRE/DCT 4091=NZ#avv 41=CRE/DCT 416=NZ#douteux 4191=NZ#avr 42=CRE/DCT 43=CRE/DCT 44=CRE/DLT#cc 45=CRE/DCT 46=NZ#attente 47=CRE/DCT 471=CRE#regula 472=DCT#regulp 48=CP#prov 49=CRE 491=NZ#depcre
      50=DCT#banque 505=DCT#partct 508=INT#intcourus 51=CRE#pret+creint 52=TIT 53=LIQ/DCT#banque 54=LIQ 55=LIQ 58=LIQ 59=TIT
      6=RES 7=RES 607=RES#achat 6037=RES#achat+varm 707=RES#ventem 651=RES#intch 753=RES#intrec+prodfin 754=RES#prodfin 757=RES#gain+prodfin`,
    be: `1=CP 16=CP#prov 17=DLT#emprunt 2=IMM 28=IMF 280=TLT 281=CRE#pret+creint 282=TLT 283=CRE#pret+creint 284=TLT 285=CRE#pret+creint 288=IMF#depot 29=CRE
      30=STK#matiere 309=STK#depstock 31=NZ#fourniture 32=STK#vente 329=STK#depstock+vente 33=STK#vente 339=STK#depstock+vente 34=STK#vente+march 349=STK#depstock+vente+march 35=STK#vente 359=STK#depstock+vente 36=NZ#avv 37=NZ#services
      40=CRE/DCT 406=NZ#avv 407=NZ#douteux 409=NZ#depcre 41=CRE/DCT 417=NZ#douteux 418=IMF#depot 419=NZ#depcre 42=DCT#partct 43=DCT#banque 44=CRE/DCT 45=CRE/DCT 46=NZ#avr 47=CRE/NZ#div 48=CRE/DCT 49=CRE/DCT 490=CRE#regula 493=DCT#regulp 499=NZ#attente
      50=NZ 51=TIT 52=CRE#oblig 53=LIQ 54=LIQ 55=LIQ/DCT#banque 56=LIQ 57=LIQ 58=LIQ
      6=RES 7=RES 604=RES#achat 6094=RES#achat 650=RES#intch 751=RES#intrec+prodfin 752=RES#gain+prodfin`,
    ch: `10=LIQ/DCT#banque 106=TIT 11=CRE/DCT 1109=NZ#depcre 1140=CRE#pret 12=STK 120=STK#vente+march 121=STK#matiere 122=NZ#fourniture 123=NZ#fourniture 125=STK#transit 126=STK#vente 127=STK#vente 128=NZ#services 13=CRE 1300=CRE#regula
      14=IMF 140=TLT 144=CRE#pret+creint 148=TLT 15=IMM 16=IMM 17=IMM 18=NZ 20=CRE/DCT 2030=NZ#avr 21=DCT#banque 22=CRE/DCT 2261=NZ#div 23=DCT 2301=DCT#regulp 233=CP#prov 24=DLT#emprunt 25=DLT 26=CP#prov 27=DLT 28=CP 29=CP
      3=RES 4=RES 5=RES 6=RES 7=RES 8=RES 9=NZ 3200=RES#ventem 4200=RES#achat 6800=RES#intch 6900=RES#intch 6850=RES#intrec+prodfin 6950=RES#intrec+prodfin`,
    gen: ``
  };
  const parseSpec = s => s.trim().split(/\s+/).filter(Boolean).map(x => { const [k, rest] = x.split('='); const [cats, tags] = rest.split('#'); const [d, c] = cats.split('/'); return [k, d, c || d, tags ? tags.split('+') : []]; });
  const CHARTS = {}; for (const id in SPEC) CHARTS[id] = new Map(parseSpec(SPEC[id]).map(r => [r[0], r]));
  const CHART_IDS = Object.keys(SPEC);

  /* Classement par libellé et type de compte, pour les plans sans numérotation normalisée (français, anglais, arabe). */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ئ/g, 'ي').replace(/ؤ/g, 'و');
  const K = (re, d, c, tags) => [re, d, c || d, tags ? tags.split('+') : []];
  const KW_PL = [
    K(/interest (income|received|earned)|finance income|interets? recus|produits? d.?interets|produits financiers|ايرادات? (ال)?فوايد|فوايد دايني?ه|فوايد بنكيه دايني?ه/, 'RES', 0, 'intrec+prodfin'),
    K(/interest (expense|paid)|finance (cost|charge|expense)|charges? d.?interets?|charges financieres|interets (des emprunts|bancaires)|مصاريف (ال)?فوايد|فوايد مديني?ه|تكاليف (ال)?تمويل|مصاريف (ال)?تمويل/, 'RES', 0, 'intch'),
    K(/cost of (goods|sales|revenue)|\bcogs\b|purchases|achats? de marchandises|تكلفه (ال)?(مبيعات|بضاعه)|مشتريات/, 'RES', 0, 'achat'),
    K(/^sales|sales of goods|sales revenue|ventes? de marchandises|مبيعات/, 'RES', 0, 'ventem')
  ];
  const KW_BS = [
    K(/(allowance|provision|impairment|depreciation|reduction|مخصص).*(doubtful|bad debt|receivable|creances|clients|ديون|مشكوك|ذمم)|ducroire/, 'NZ', 0, 'depcre'),
    K(/doubtful|douteu|litigieu|مشكوك في/, 'NZ', 0, 'douteux'),
    K(/accumulated (depreciation|amortis|amortiz)|amortissements?|مجمع (ال)?(اهلاك|استهلاك|اطفا)/, 'IMM'),
    K(/interests? payable|accrued interest|interets courus|فوايد مستحقه/, 'CRE', 'INT', 'intcourus'),
    K(/capital stock|common stock|preferred stock|share capital|capital social/, 'CP'),
    K(/(bank|credit card) (charges|fees)|frais bancaires|agios|رسوم بنكيه|عمولات بنكيه/, 'RES'),
    K(/advances? (to|paid)|supplier advances?|acomptes? verses?|avances? versees?|دفعات مقدمه (ل|الي)/, 'NZ', 0, 'avv'),
    K(/advances? (from|received)|customer deposits?|deposits? from customers|acomptes? recus?|avances? recues?|دفعات مقدمه من|عربون/, 'NZ', 0, 'avr'),
    K(/prepaid|prepayment|constatees? d.?avance|payees? d.?avance|مدفوعه? مقدما/, 'CRE', 0, 'regula'),
    K(/deferred (revenue|income)|unearned|produits constates|ايرادات (موجله|مقبوضه مقدما)/, 'DCT', 0, 'regulp'),
    K(/dividends? (payable|to pay)|dividendes a payer|توزيعات (ارباح )?مستحقه/, 'CRE', 'NZ', 'div'),
    K(/(shareholder|partner|director|owner|member)s?.{0,3}(current account|loan|drawing)|due (to|from) (shareholder|partner|director|related)|comptes? courants? d.?associe|جاري (ال)?(شريك|شركا|مساهم)|اطراف ذات علاقه/, 'CRE', 'DLT', 'cc'),
    K(/overdraft|decouvert|سحب علي المكشوف/, 'DCT', 0, 'banque'),
    K(/current (portion|maturit)|short.term (loan|borrowing|debt)|part (courante|a moins d.?un an)|الجز المتداول|قروض قصيره/, 'DCT', 0, 'partct'),
    K(/loans? (to|receivable|granted)|prets? (accorde|au personnel)|قروض ممنوحه|سلف (ال)?(موظفين|عاملين)/, 'CRE', 0, 'pret+creint'),
    K(/loan|borrowing|mortgage|lease liabilit|emprunt|hypotheque|bonds? payable|debenture|قرض|قروض|تمويل|مرابحه/, 'DLT', 0, 'emprunt'),
    K(/end of service|gratuity|(?:^|[^a-z])provision|مخصص|نهايه الخدمه/, 'CP', 0, 'prov'),
    K(/payable|creditors?|accrued|accruals|fournisseurs?|a payer|داينون|دايني?ن|ذمم داينه|موردون|موردين|مستحقه? الدفع|مستحقات|مصاريف مستحقه/, 'CRE', 'DCT'),
    K(/\bvat\b|\btax|\btva\b|impots?|ضريبه|ضرايب|زكاه مستحقه/, 'CRE', 'DCT'),
    K(/receivable|debtors?|customers?|clients?|مدينون|مديني?ن|ذمم مدينه|عملا/, 'CRE', 'DCT'),
    K(/raw material|matieres? premieres?|مواد (خام|اوليه)/, 'STK', 0, 'matiere'),
    K(/supplies|consumables|fournitures|spare parts|pieces de rechange|لوازم|قطع غيار|مواد مستهلكه/, 'NZ', 0, 'fourniture'),
    K(/work in (progress|process)|\bwip\b|en.?cours de production|تحت التشغيل|انتاج تحت/, 'STK', 0, 'vente'),
    K(/inventor|\bstocks?\b|merchandise|finished goods|goods|marchandises|produits finis|مخزون|بضاعه|بضايع/, 'STK', 0, 'vente+march'),
    K(/(term|fixed|time) deposits?|depots? a terme|comptes? a terme|وديعه|ودايع/, 'LIQ'),
    K(/security deposits?|guarantee|deposits?|cautions?|cautionnements?|تامين|تامينات|ضمان/, 'IMF', 0, 'depot'),
    K(/crypto|bitcoin|عملات (رقميه|مشفره)/, 'TIT', 0, 'jeton'),
    K(/subsidiar|associates?|participations?|long.term invest|investments? in|filiales?|شركات (تابعه|زميله|شقيقه)|استثمارات طويله/, 'TLT'),
    K(/marketable|trading|short.term invest|securities|investments?|placements?|\btitres\b|valeurs mobilieres|اوراق ماليه|استثمار/, 'TIT'),
    K(/\bcash\b|\bbank|petty|caisse|banque|checking|savings?|current account|نقد|صندوق|بنك|بنوك|مصرف|حساب جاري/, 'LIQ', 'DCT', 'banque'),
    K(/\bland\b|buildings?|plant|equipment|machin|vehicles?|furniture|fixtures?|computers?|software|goodwill|intangible|right.of.use|leasehold|property|terrains?|batiments?|constructions?|materiel|mobilier|vehicules?|logiciels?|fonds commercial|installations?|اراضي|مباني|معدات|الات|سيارات|مركبات|اثاث|اجهزه|برامج|شهره|اصول ثابته|ممتلكات/, 'IMM'),
    K(/capital|equity|reserves?|retained|share premium|drawings|treasury shares|resultat|report a nouveau|راس (ال)?مال|احتياطي|ارباح (مبقاه|محتجزه|مدوره)|خساير|مسحوبات|حقوق (ال)?ملكيه/, 'CP'),
    K(/revenue|income|expenses?|\bcosts?\b|salaries|wages|\brent\b|charges|produits|ventes|achats|ايراد|مصروف|مصاريف|رواتب|اجور|ايجار/, 'RES')
  ];
  const TYPE_PL = /income|revenue|expense|cost of|\bcogs\b|profit|loss|produits?$|charges?$|ايراد|مصروف|مصاريف|تكلفه/;
  const KW_TYPE = [
    K(/bank|cash|نقد|بنك/, 'LIQ', 'DCT', 'banque'), K(/receivable|debtor|مدين/, 'CRE', 'DCT'), K(/inventor|stock|مخزون/, 'STK', 0, 'vente+march'),
    K(/fixed asset|non.?current asset|اصول ثابته|اصول غير متداوله/, 'IMM'), K(/payable|credit card|current liabilit|creditor|خصوم متداوله|التزامات متداوله|داين/, 'CRE', 'DCT'),
    K(/long.?term liabilit|non.?current liabilit|التزامات (طويله|غير متداوله)|خصوم (طويله|غير متداوله)/, 'DLT', 0, 'emprunt'), K(/equity|capital|حقوق/, 'CP')
  ];
  const firstKw = (list, s) => { for (const k of list) if (k[0].test(s)) return k; return null; };
  function generic(lib, type) {
    const l = norm(lib), ty = norm(type);
    if (ty && TYPE_PL.test(ty) && !/accumulated/.test(ty)) { const k = firstKw(KW_PL, l); return ['', 'RES', 'RES', k ? k[3] : []]; }
    let k = firstKw(KW_PL, l) || firstKw(KW_BS, l) || (ty && firstKw(KW_TYPE, ty));
    return k ? ['', k[1], k[2], k[3]] : ['', 'NZ', 'NZ', [], true];
  }

  /* Règle d'un compte : table importée par l'utilisateur, puis plan comptable choisi, puis libellé et type. */
  function ruleFor(compte, chart, lib, type, custom) {
    compte = String(compte);
    for (const map of [custom, CHARTS[chart || 'pcg']]) {
      if (!map || !map.size) continue;
      for (let n = Math.min(compte.length, 10); n >= 1; n--) { const r = map.get(compte.slice(0, n)); if (r) return r; }
    }
    return generic(lib, type);
  }

  /* Regroupe les soldes (par compte et par tiers) en lignes « compte + sens du solde ». Un client créditeur devient une dette,
     un fournisseur débiteur une créance. Les comptes de charges et de produits forment le résultat. */
  /* Un compte de stock ne peut être que compté en stocks ou laissé hors calcul : l'y mettre en titres, créances ou dettes n'a pas de sens
     et le ferait échapper à la correction du stock. Un ancien reclassement de ce type est ignoré. */
  const estStock = (def, tags) => def === 'STK' || tags.some(x => x === 'fourniture' || x === 'depfour' || x === 'emballage' || x === 'services');
  const permis = (def, rule, cat) => !(rule[0] && estStock(def, rule[3]) && cat !== 'STK' && (CATS[cat].zak || cat === 'INT'));
  const choix = r => r.numero && estStock(r.defCat, r.tags) ? ['STK', 'NZ'].concat(r.cat === 'STK' || r.cat === 'NZ' ? [] : [r.cat]) : CHOICES;
  function classify(bals, overrides, chart, custom) {
    overrides = overrides || {};
    const map = new Map(), pl = [];
    let resultat = 0;
    for (const b of bals) {
      if (Math.abs(b.solde) < 0.005) continue;
      const rule = ruleFor(b.compte, chart, b.lib, b.type, custom);
      const side = b.solde > 0 ? 'D' : 'C', key = b.compte + '|' + side, def = side === 'D' ? rule[1] : rule[2];
      if (def === 'RES') { resultat = (cents(resultat) - cents(b.solde)) / 100; pl.push({ compte: b.compte, lib: b.lib, solde: b.solde, tags: rule[3] }); continue; }
      let row = map.get(key);
      if (!row) {
        const voulu = overrides[key], refus = voulu && !permis(def, rule, voulu) ? voulu : '', cat = refus ? def : voulu || def;
        row = { key, compte: b.compte, lib: b.lib, side, solde: 0, tiers: 0, mvtD: 0, mvtC: 0, an: 0, n: 0, last: 0, regle: def, defCat: def, cat, tags: rule[3], numero: !!rule[0], refus, inconnu: !!rule[4] && !overrides[key], modifie: cat !== def };
        map.set(key, row);
      }
      row.solde += cents(b.solde); row.mvtD += cents(b.mvtD); row.mvtC += cents(b.mvtC); row.an += cents(b.an); row.n += b.n || 0; if (b.last > row.last) row.last = b.last;
      if (b.aux) row.tiers++;
    }
    const rows = [...map.values()];
    for (const r of rows) { for (const k of ['solde', 'mvtD', 'mvtC', 'an']) r[k] /= 100; r.montant = r.solde * CATS[r.cat].sens || 0; }
    return { rows, pl, resultat: r2(resultat) };
  }

  /* ----- Stock corrigé par l'utilisateur -----
     stk = { v: { « compte|sens » : montant réel }, hors: stock destiné à la vente absent de la comptabilité, base: 'cout' | 'vente' }.
     Le solde du fichier n'est jamais remplacé : la correction est l'écart entre le montant saisi et la part du compte comptée en stocks.
     Une dépréciation se saisit en positif et reste une déduction. Un compte qui n'est pas compté en stocks n'est pas corrigé. */
  const cleBase = k => { const i = k.indexOf('#'); return i < 0 ? k : k.slice(0, i); };
  const estDepStock = r => r.tags.indexOf('depstock') >= 0;
  /* montant saisi pour un compte, signé, en centimes ; null si le compte n'est pas corrigé */
  function stockSaisi(r, stk) { const v = stk && stk.v ? stk.v[cleBase(r.key)] : null; return v == null ? null : (estDepStock(r) ? -1 : 1) * cents(v) || 0; }
  /* Un stock saisi globalement (hors) remplace celui de la comptabilité : les comptes non corrigés passent à zéro, ou, s'il n'y a qu'un compte de stock,
     c'est lui qui porte le montant. Il ne s'ajoute que si l'utilisateur l'a demandé (ajout), ou si la comptabilité n'a aucun stock. */
  function normStk(rows, stk) {
    if (!stk || !(stk.hors > 0) || stk.ajout) return stk;
    const m = new Map(); for (const r of rows) if (r.cat === 'STK' && estStock(r.defCat, r.tags)) m.set(cleBase(r.key), r);      /* un immeuble à revendre n'est pas concerné */
    const libres = [...m.keys()].filter(k => !stk.v || stk.v[k] == null); if (!libres.length) return stk;
    const v = Object.assign({}, stk.v), seuls = [...m].filter(([, r]) => !estDepStock(r)).map(([k]) => k); let hors = stk.hors;
    for (const k of libres) v[k] = 0;
    if (seuls.length === 1 && libres.includes(seuls[0])) { v[seuls[0]] = hors; hors = 0; }
    return Object.assign({}, stk, { v, hors });
  }
  function stocks(rows, stk) {
    const m = new Map();
    for (const r of rows) if (r.cat === 'STK') { const k = cleBase(r.key), e = m.get(k) || { key: k, compte: r.compte, lib: r.lib, dep: estDepStock(r), livre: 0, saisi: stockSaisi(r, stk) }; e.livre += cents(r.montant); m.set(k, e); }
    const hors = stk && stk.hors > 0 ? cents(stk.hors) : 0; let livre = 0, corr = hors, n = hors ? 1 : 0;
    const lignes = [...m.values()].map(e => { const reel = e.saisi == null ? e.livre : e.saisi; livre += e.livre; corr += reel - e.livre; if (e.saisi != null) n++; return { key: e.key, compte: e.compte, lib: e.lib, dep: e.dep, livre: e.livre / 100, reel: reel / 100, corrige: e.saisi != null, ecart: (reel - e.livre) / 100 }; });
    return { lignes, hors: hors / 100, livre: livre / 100, corr: corr / 100, reel: (livre + corr) / 100, n };
  }
  /* Montant retenu pour chaque ligne de stock : le montant réel saisi prend la place de celui de la comptabilité (livre). Un compte partagé
     en plusieurs lignes ne porte le montant réel qu'une fois. */
  function retenus(rows, stk) {
    const out = new Map(), q = stk ? new Map(stocks(rows, stk).lignes.filter(l => l.corrige).map(l => [l.key, l])) : new Map(), vus = new Set();
    for (const r of rows) { const k = cleBase(r.key), l = r.cat === 'STK' ? q.get(k) : null; if (!l) continue; out.set(r, vus.has(k) ? null : { montant: l.reel, livre: l.livre }); vus.add(k); }
    return out;
  }

  /* Ce que la comptabilité permet d'estimer ou de signaler automatiquement. Avec un stock corrigé, l'estimation du prix de vente part du stock réel :
     le coût des ventes est ajusté de l'écart, et ce qui est déjà saisi au prix de vente n'est pas réévalué. */
  function detect(cls, stk) {
    const rows = cls.rows, pl = cls.pl || [];
    const has = (r, t) => r.tags.indexOf(t) >= 0;
    const sum = f => r2(rows.filter(f).reduce((t, r) => t + r.solde, 0));
    const tag = (t, cat) => sum(r => has(r, t) && (!cat || r.cat === cat));
    const plsum = t => pl.reduce((s, r) => s + (has(r, t) ? r.solde : 0), 0);
    const ventes = -plsum('ventem'), achats = plsum('achat');
    /* solde de stock à évaluer au prix de vente : stock corrigé s'il est saisi au coût, rien s'il est déjà au prix de vente */
    const auVente = !!stk && stk.base === 'vente', horsStk = stk && stk.hors > 0 ? stk.hors : 0;
    const stkTag = t => { let s = 0; for (const r of rows) if (r.cat === 'STK' && has(r, t)) { const v = stockSaisi(r, stk); s += v == null ? cents(r.solde) : auVente ? 0 : v; } return r2(s / 100 + (auVente ? 0 : horsStk)); };
    const stockMarch = stkTag('march'), cout = achats - (stk && !auVente ? stockMarch - tag('march', 'STK') : 0);
    const coef = cout > 0 && ventes > 0 ? ventes / cout : null;
    const emprunts = -tag('emprunt', 'DLT');
    const remb = rows.reduce((t, r) => t + (r.cat === 'DLT' && has(r, 'emprunt') ? r.mvtD : 0), 0);
    const intCourus = rows.reduce((t, r) => t + (r.cat === 'INT' ? r.montant : 0), 0);
    const interetsCharges = r2(Math.max(0, plsum('intch')));
    const inc = rows.filter(r => r.inconnu);
    const ca = r2(-pl.reduce((s, r) => s + (/^70/.test(r.compte) ? r.solde : 0), 0)), aVar = pl.some(r => has(r, 'varm'));
    return {
      ventesM: r2(ventes), coutM: r2(cout), ca, varM: aVar ? r2(plsum('varm')) : null, stockLivre: tag('march', 'STK'),
      coef, stockMarch, complementStocks: coef && coef > 1 ? r2(stockMarch * (coef - 1)) : 0,
      interetsRecus: r2(Math.max(0, -plsum('intrec'))), plusValuesTitres: r2(Math.max(0, -plsum('gain'))),
      emprunts, partCT: r2(Math.max(0, Math.min(remb, emprunts))), partCTIsolee: -tag('partct', 'DCT'),
      interetsCharges, interetsPayes: r2(Math.max(0, interetsCharges - intCourus)), intCourus: r2(intCourus),
      stockVente: stkTag('vente'), depStocks: -tag('depstock', 'STK'), fournitures: tag('fourniture', 'NZ'), emballages: tag('emballage', 'NZ'),
      enCoursServices: tag('services', 'NZ'), transit: tag('transit', 'STK'),
      douteux: tag('douteux', 'NZ'), depCreances: -tag('depcre', 'NZ'), avancesVersees: tag('avv', 'NZ'), avancesRecues: -tag('avr', 'NZ'), prets: tag('pret', 'CRE'),
      ccAssocies: -tag('cc', 'DLT'), dividendes: -tag('div', 'NZ'), regulActif: tag('regula', 'CRE'), regulPassif: -tag('regulp', 'DCT'), attente: tag('attente', 'NZ'),
      provisions: -tag('prov'), jetons: tag('jeton', 'TIT'), titresCT: sum(r => r.cat === 'TIT'), titresLT: sum(r => r.cat === 'TLT'), immoFin: sum(r => r.cat === 'IMF'),
      inconnus: inc.length, inconnusMontant: r2(inc.reduce((t, r) => t + Math.abs(r.solde), 0))
    };
  }

  /* ----- Activité et valeur de vente des marchandises -----
     La comptabilité porte toujours les stocks au prix d'achat. Pour l'achat-revente, la valeur de vente est estimée avec la marge de la période :
     stock au prix d'achat / (1 − taux de marge brute), le taux étant (ventes − coût des marchandises vendues) / ventes, variation de stock comprise. */
  const TYPES = ['revente', 'production', 'autre'];
  /* libellé d'activité (nomenclature française) → type ; '' si le libellé est vide */
  function typeActivite(lib) {
    const s = String(lib || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\u2019`]/g, "'").trim(); if (!s) return '';
    if (/intermediaire|centrales? d'achat|agents? commercia/.test(s)) return 'autre';
    if (/^(autres? )?(commerces?|ventes?|negoce|supermarches?|hypermarches?|superettes?|grands? magasins?|magasins?)\b|\bcommerces? de (gros|detail)\b|achat.{0,12}revente|\bnegoce\b/.test(s)) return 'revente';
    if (/restaura(tion|nt)|traiteur|cafeteria|debits? de boissons|fabrication|\bproduction\b|transformation|boulangerie|patisserie|charcuterie|industri|confection|imprimerie|\bculture\b|elevage/.test(s)) return 'production';
    return 'autre';
  }
  /* alertes : rate (marge non calculable), neg (marge nulle ou négative), haut (marge très élevée), ouv (stock d'ouverture nul), var (variation de stock absente), pf (produits finis non couverts) */
  function valeurVente(d, x) {
    x = x || {}; const achat = d.stockMarch, A = [];
    if (!(achat > 0.004)) return { achat: 0, taux: null, valeur: 0, complement: 0, alertes: A };
    const taux = d.ventesM > 0.004 && d.coutM > 0.004 ? 1 - d.coutM / d.ventesM : null, ok = taux != null && taux > 0;
    if (taux == null) A.push('rate'); else if (taux <= 0) A.push('neg');
    if (ok) {
      if (taux > 0.7) A.push('haut');
      if (d.varM == null) { if (x.varAttendue) A.push('var'); }
      else if (!x.premier && Math.abs(d.varM + d.stockLivre) < 1) A.push('ouv');      /* la variation de l'exercice est égale au stock final : il n'y avait pas de stock au départ */
    }
    if (d.stockVente - achat > 0.01) A.push('pf');
    const complement = ok ? r2(achat * taux / (1 - taux)) : 0;
    return { achat, taux, valeur: r2(achat + complement), complement, alertes: A };
  }

  const TAUX_LUNAIRE = 0.025, TAUX_SOLAIRE = 0.02578;        /* 2,5 % x 365,25 / 354,25 = 2,5776 %, arrondi à 2,578 %  */
  /* aucun prix de l'or ou de l'argent par défaut : sans cours, le seuil est « non vérifié » */
  const DEFAULTS = { sansDettes: false, sansInterets: false, societe: false, taux: TAUX_LUNAIRE, moisActivite: null, prixOr: null, prixArgent: null, baseNisab: 'or', ratioTitresLT: 0.5, valeurTIT: null, valeurTLT: null, complementStocks: 0, partCT: 0, creancesPerdues: 0, stocksInvendus: 0, interetsAutres: 0, interetsRecus: 0, stk: null, aj: null, orig: null };
  const NISAB_GRAMMES = 85, NISAB_ARGENT = 595;             /* 20 dinars = 85 g d'or ; 200 dirhams = 595 g d'argent  */

  /* Un compte est-il un actif ? Les dépréciations (soldes créditeurs) viennent en déduction de l'actif. */
  const estActif = r => r.cat in ACTIFS ? true : r.cat === 'NZ' ? (r.side === 'D' || r.tags.indexOf('depcre') >= 0 || r.tags.indexOf('depstock') >= 0) : false;
  /* Total de l'actif net du bilan. */
  function totalBilan(rows) { let t = 0; for (const r of rows) if (estActif(r)) t += r.solde; return r2(t); }
  /* Fonds propres : capital, réserves, provisions et résultat de l'exercice. */
  function fondsPropres(rows, resultat) { let t = 0; for (const r of rows) if (r.cat === 'CP') t -= r.solde; return r2(t + (resultat || 0)); }

  /* ----- Origine des dettes (règle AAOIFI n° 35) -----
     Une dette n'est déduite que si elle a financé des biens zakatables ou l'exploitation. orig(ligne) → 'e' : dette courante, déduite ; 'i' : immobilisations et
     'p' : provision, non déduites ; 'x' : origine inconnue, déduite dans la proportion actifs zakatables / total de l'actif. La règle ne porte que sur les dettes déjà
     admises à court terme : elle rajoute à l'assiette la part qui n'est pas déductible. Les intérêts courus sont traités à part. */
  function origineDettes(rows, p, zakatables, total) {
    if (!p.orig || p.sansDettes) return null;
    const ratio = total > 0 ? Math.min(1, Math.max(0, zakatables / total)) : 1, lignes = []; let nd = 0;
    const add = (key, compte, lib, m, o) => { const n = o === 'i' || o === 'p' ? m : o === 'x' ? m - Math.round(m * ratio) : 0; nd += n; lignes.push({ key, compte, lib, montant: m / 100, o, nonDeduit: n / 100, deduit: (m - n) / 100 }); };
    for (const r of rows) if (r.cat === 'DCT' && cents(r.montant)) add(r.key, r.compte, r.lib, cents(r.montant), p.orig(r));
    if (p.partCT) add('partCT', '', null, cents(p.partCT), p.orig({ key: 'partCT', compte: '', lib: '', tags: ['emprunt'] }));
    return { ratio, zakatables: r2(zakatables), total: r2(total), lignes, nonDeduit: nd / 100 };
  }

  function compute(rows, p) {
    p = Object.assign({}, DEFAULTS, p || {});
    const t = {}; for (const k of ORDER) t[k] = 0;
    for (const r of rows) if (r.cat in t) t[r.cat] += cents(r.montant);
    for (const k of ORDER) t[k] = t[k] / 100;
    /* titres de placement : comme des marchandises, à leur valeur de cours au jour du calcul  */
    const titresCT = p.valeurTIT != null ? r2(p.valeurTIT) : t.TIT;
    const stockCorr = p.stk ? stocks(rows, p.stk).corr : 0;     /* écart entre le stock réel saisi et celui de la comptabilité */
    /* montants saisis, pas encore comptabilisés à la date du calcul (exercice en cours) : trésorerie, créances, dettes à court terme */
    const aj = p.aj || {}, ajLiq = r2(aj.liq || 0), ajCre = r2(aj.cre || 0), ajDet = p.sansDettes ? 0 : r2(aj.det || 0);
    const actifsCirculants = r2(t.LIQ + ajLiq + titresCT + t.CRE + ajCre + t.STK + stockCorr + p.complementStocks);
    /* titres de participation : VZA = VA × ratio, ratio = FZE / Bilan de la société émettrice  */
    const titresLTBase = p.valeurTLT != null ? r2(p.valeurTLT) : t.TLT;
    const titresLT = fois(titresLTBase, p.ratioTitresLT);
    /* règles de méthode : dettes non déduites (p.sansDettes), intérêts laissés tels quels (p.sansInterets), zakât due par la société entière (p.societe) */
    const dctBilan = p.sansDettes ? 0 : r2(t.DCT + t.INT), partCT = p.sansDettes ? 0 : p.partCT;
    const bilan = r2(totalBilan(rows) + stockCorr + ajLiq + ajCre);
    const zakatables = actifsCirculants - p.creancesPerdues - p.stocksInvendus + titresLT;
    /* dépréciations de stocks laissées hors calcul : l'actif total est alors pris sans elles, comme l'actif zakatable */
    const depHors = r2(rows.reduce((s, r) => s - (r.cat === 'NZ' && r.tags && r.tags.indexOf('depstock') >= 0 ? r.solde : 0), 0));
    const origine = origineDettes(rows, p, zakatables, bilan + depHors + titresCT - t.TIT + titresLTBase - t.TLT + p.complementStocks - p.creancesPerdues - p.stocksInvendus);
    const fcz = r2(zakatables - dctBilan - partCT - ajDet + (origine ? origine.nonDeduit : 0));
    const interetsAPayer = p.sansInterets || p.sansDettes ? 0 : r2(t.INT + p.interetsAutres);     /* intérêts courus (retirés des dettes) + intérêts payés rajoutés */
    const fczCorrigee = r2(fcz + interetsAPayer - (p.sansInterets ? 0 : p.interetsRecus));
    /* 85 g d'or dans les pays riches (préconisé), 595 g d'argent dans les pays pauvres  */
    const prixSeuil = p.baseNisab === 'argent' ? p.prixArgent : p.prixOr, nisabConnu = prixSeuil > 0;
    const nisab = nisabConnu ? r2((p.baseNisab === 'argent' ? NISAB_ARGENT : NISAB_GRAMMES) * prixSeuil) : 0;
    const auDessus = fczCorrigee >= nisab && fczCorrigee > 0;
    /* activité commencée depuis moins d'un an : 2,5 % au prorata des mois d'activité  */
    const taux = p.moisActivite > 0 && p.moisActivite < 12 ? TAUX_LUNAIRE * p.moisActivite / 12 : p.taux;
    const zakatTheorique = fois(Math.max(0, fczCorrigee), taux);
    const liste = p.associes || [];
    const associes = liste.map(a => {
      const concerne = a.concerne !== false;                /* un associé non musulman n'a pas de zakât à donner  */
      const part = fois(fczCorrigee, (a.pct || 0) / 100), fpz = a.fpz || 0;
      const total = r2(part + fpz);
      const due = concerne && (auDessus || total >= nisab);
      /* la fortune privée reste au taux de l'année lunaire, à sa propre échéance  */
      const zt = part >= 0 ? part * taux + Math.max(0, fpz) * TAUX_LUNAIRE : Math.max(0, total) * TAUX_LUNAIRE;
      return { nom: a.nom, pct: a.pct || 0, fpz, concerne, part, zakatPart: due ? fois(Math.max(0, part), taux) : 0, total, zakatTotale: due ? r2(zt) : 0 };
    });
    const totPct = liste.reduce((s, a) => s + (a.pct || 0), 0), pctConc = liste.reduce((s, a) => s + (a.concerne !== false ? (a.pct || 0) : 0), 0);
    const quoteConcernee = !p.societe && liste.length && Math.abs(totPct - 100) < 0.005 ? pctConc / 100 : 1;
    const zakat = auDessus ? zakatTheorique : 0;
    return { t, p, rows, origine, taux, stockCorr, ajLiq, ajCre, ajDet, actifsCirculants, titresCT, titresLTBase, titresLT, dctBilan, fcz, interetsAPayer, fczCorrigee, nisab, nisabConnu, auDessus, zakat, zakatDue: fois(zakat, quoteConcernee), quoteConcernee, zakatTheorique,
             totalBilan: bilan, ratioBilan: bilan > 0 ? fczCorrigee / bilan : null, associes };
  }

  /* Zakât due pour une assiette donnée, toutes choses égales par ailleurs (seuil, taux, part des associés redevables) : sert aux scénarios. */
  function zakatPour(fz, res) { return fois(fz > 0 && fz >= res.nisab ? fois(fz, res.taux) : 0, res.quoteConcernee); }

  /* Poids d'un solde (débiteur positif, créditeur négatif) dans la fortune zakatable corrigée selon sa catégorie : 1 pour les actifs circulants
     et les dettes à court terme, le ratio pour les titres de participation, 0 sinon (les intérêts courus sont déduits puis rajoutés). */
  const poids = (cat, p) => cat === 'DCT' ? (p && p.sansDettes ? 0 : 1) : cat === 'LIQ' || cat === 'TIT' || cat === 'CRE' || cat === 'STK' ? 1 : cat === 'TLT' ? (p && p.ratioTitresLT != null ? p.ratioTitresLT : DEFAULTS.ratioTitresLT) : 0;

  /* Ratio = FZE / Bilan, avec FZE = Actifs circulants – Dettes à court terme et Bilan = AC + Actifs immobilisés  */
  function ratioTitres(ac, ai, dct) {
    const bilan = (ac || 0) + (ai || 0);
    return bilan > 0 ? Math.min(1, Math.max(0, ((ac || 0) - (dct || 0)) / bilan)) : null;
  }
  /* Valeur comptable d'une action = Fonds propres / nombre total d'actions  */
  function valeurComptableAction(fondsPropres, nombreTotal) { return nombreTotal > 0 ? fondsPropres / nombreTotal : null; }
  /* Fortune zakatable des actions = valeur des actions CT + valeur zakatable des actions LT + dividendes reçus  ;
     frais de vente, impôts et taxes prélevés déduits . Valeur zakatable d'une action LT = valeur × ratio . */
  function actions(d) {
    d = d || {};
    const v = d.valeur || 0, ct = r2((d.nCT || 0) * v), lt = r2((d.nLT || 0) * v * (d.ratio == null ? 0.5 : d.ratio));
    const dividendes = r2(((d.nCT || 0) + (d.nLT || 0)) * (d.dividende || 0)), frais = r2(d.frais || 0);
    return { ct, lt, dividendes, frais, total: r2(ct + lt + dividendes - frais) };
  }

  /* Poids d'or pur = (carats / 24) × poids ; poids d'argent pur = (millièmes / 1 000) × poids  */
  function metal(d, p) {
    d = d || {}; p = Object.assign({}, DEFAULTS, p || {});
    const orPur = (d.orG || 0) * (d.orK || 24) / 24, agPur = (d.agG || 0) * (d.agT || 1000) / 1000;
    const orVal = r2(orPur * p.prixOr), agVal = r2(agPur * p.prixArgent);
    return { orPur, agPur, orVal, agVal, valeur: r2(orVal + agVal) };
  }
  /* FPZ = économies + or et argent visés par la zakât + créances sûres – dettes à court terme , titres en plus  */
  function fpz(d, p) {
    d = d || {};
    /* FPZ corrigée = FPZ calculée + intérêts à payer – intérêts reçus  */
    return r2((d.eco || 0) + (d.or || 0) + metal(d, p).valeur + (d.cre || 0) + (d.tct || 0) + (d.tlt || 0) - (d.det || 0) + (d.ipay || 0) - (d.irec || 0));
  }

  /* Limites couramment retenues pour détenir les actions d'une société à activité licite qui reçoit ou verse des intérêts :
     créances et dettes portant intérêt ≤ 30 % du bilan ; liquidités et dettes ≤ 50 % du bilan ; produits financiers ≤ 10 % du résultat. */
  function licite(cls, resultat) {
    const rows = cls.rows, has = (r, t) => r.tags.indexOf(t) >= 0, bilan = totalBilan(rows);
    if (resultat == null) resultat = cls.resultat;
    let detteInt = 0, creanceInt = 0, liquidites = 0, creances = 0, dettes = 0;
    for (const r of rows) {
      const passif = !estActif(r) && r.cat !== 'CP';
      if (passif) { dettes -= r.solde; if (r.cat === 'INT' || has(r, 'emprunt') || has(r, 'partct') || has(r, 'banque') || has(r, 'intcourus')) detteInt -= r.solde; }
      else if (estActif(r) && (has(r, 'oblig') || has(r, 'creint'))) creanceInt += r.solde;
      if (r.cat === 'LIQ') liquidites += r.montant;
      if (r.cat === 'CRE') creances += r.montant;
    }
    const prodFin = Math.max(0, -(cls.pl || []).reduce((s, r) => s + (has(r, 'prodfin') ? r.solde : 0), 0));
    const q = x => bilan > 0 ? x / bilan : null;
    return { bilan, detteInt: r2(detteInt), creanceInt: r2(creanceInt), liquidites: r2(liquidites), creances: r2(creances), dettes: r2(dettes), prodFin: r2(prodFin), resultat,
             q1: q(detteInt + creanceInt), q2: q(liquidites + dettes), q2b: q(liquidites + creances), q3: prodFin < 0.005 ? 0 : resultat > 0 ? prodFin / resultat : null };
  }

  /* ---------- Analyse du seuil (niṣâb) ---------- */
  /* Les deux seuils (20 dinars = 85 g d'or, 200 dirhams = 595 g d'argent), leur parité actuelle (7 à l'origine), la marge par rapport au seuil
     retenu, la fortune exprimée en métal et le prix du gramme pour lequel la fortune vaudrait exactement le seuil. */
  function nisabAnalyse(res) {
    const p = Object.assign({}, res.p), fz = res.fczCorrigee, pos = x => x > 0 ? x : null;
    const m = (g, px) => { const seuil = pos(px) ? r2(g * px) : null; return { grammes: g, prix: pos(px), seuil, atteint: seuil == null ? null : fz > 0 && fz >= seuil }; };
    const or = m(NISAB_GRAMMES, p.prixOr), argent = m(NISAB_ARGENT, p.prixArgent), base = p.baseNisab === 'argent' ? 'argent' : 'or', b = base === 'argent' ? argent : or;
    return { base, grammes: b.grammes, prix: b.prix, seuil: b.seuil, atteint: b.atteint, fz, or, argent,
      ecart: b.seuil == null ? null : r2(fz - b.seuil), multiple: b.seuil ? fz / b.seuil : null, enMetal: b.prix ? fz / b.prix : null,
      prixEquilibre: fz > 0 ? fz / b.grammes : null, parite: or.prix && argent.prix ? or.prix / argent.prix : null,
      proche: !!b.seuil && fz > 0 && Math.abs(fz - b.seuil) / b.seuil < 0.2, divergent: or.atteint != null && argent.atteint != null && or.atteint !== argent.atteint };
  }
  /* Position par rapport au seuil au fil de l'exercice. pts : [{ fz, ouverture? }] dans l'ordre des dates, le dernier étant l'échéance.
     A : seuil toujours dépassé (zakât due pour toutes les écoles) ; C : dépassé au début et à la fin (Abû Ḥanîfa, Mâlik, Shâfi'î) ;
     B : dépassé à la fin seulement (Mâlik et Shâfi'î, avis retenu pour le commerce) ; B0 : idem, ouverture inconnue ; N : non atteint à l'échéance. */
  function nisabCas(pts, seuil) {
    const flags = pts.map(x => x.fz > 0 && x.fz >= seuil), n = flags.filter(Boolean).length, fin = flags.length ? flags[flags.length - 1] : false;
    const debut = pts.length && pts[0].ouverture ? flags[0] : null;
    return { cas: !fin ? 'N' : n === flags.length ? 'A' : debut === true ? 'C' : debut === false ? 'B' : 'B0', debut, fin, auDessus: n, total: flags.length, flags };
  }

  /* Composition de la fortune zakatable corrigée : chaque compte retenu et chaque montant saisi, avec son signe, puis les comptes laissés de côté.
     Mêmes règles que compute() ; la somme des groupes redonne r.fczCorrigee au centime. */
  function composition(rows, r) {
    const p = r.p, t = r.t, reel = retenus(rows, p.stk), groupes = [], hors = rows.filter(x => !CATS[x.cat].zak || (p.sansDettes && (x.cat === 'DCT' || x.cat === 'INT')));
    const groupe = (id, cats, signe, ajouts) => {
      const lignes = cats.length ? rows.filter(x => cats.includes(x.cat) && reel.get(x) !== null).map(x => reel.has(x) ? { row: x, montant: reel.get(x).montant, livre: reel.get(x).livre } : { row: x, montant: (signe * cents(x.montant) || 0) / 100 }) : [];
      const aj = ajouts.map(([k, v]) => ({ id: k, montant: r2(v) || 0 })).filter(a => a.montant);
      if (lignes.length || aj.length) groupes.push({ id, lignes, ajouts: aj, total: (lignes.concat(aj).reduce((s, x) => s + cents(x.montant), 0) || 0) / 100 });
    };
    groupe('LIQ', ['LIQ'], 1, [['ajliq', r.ajLiq]]);
    groupe('TIT', ['TIT'], 1, [['valeurTIT', r.titresCT - t.TIT]]);
    groupe('CRE', ['CRE'], 1, [['ajcre', r.ajCre], ['creancesPerdues', -p.creancesPerdues]]);
    groupe('STK', ['STK'], 1, [['stockHors', p.stk && p.stk.hors > 0 ? p.stk.hors : 0], ['complementStocks', p.complementStocks], ['stocksInvendus', -p.stocksInvendus]]);
    groupe('TLT', ['TLT'], 1, [['valeurTLT', r.titresLTBase - t.TLT], ['ratioTLT', r.titresLT - r.titresLTBase]]);
    if (!p.sansDettes) groupe('DCT', ['DCT', 'INT'], -1, [['partCT', -p.partCT], ['ajdet', -r.ajDet], ['origine', r.origine ? r.origine.nonDeduit : 0]]);
    if (!p.sansInterets) groupe('INTERETS', [], 1, (p.sansDettes ? [] : [['interetsCourus', t.INT], ['interetsAutres', p.interetsAutres]]).concat([['interetsRecus', -p.interetsRecus]]));
    return { groupes, hors, total: (groupes.reduce((s, g) => s + cents(g.total), 0) || 0) / 100 };
  }

  return { TYPES, typeActivite, valeurVente, CATS, ORDER, CHOICES, CHART_IDS, ruleFor, classify, detect, stocks, normStk, retenus, choix, permis, stockSaisi, compute, composition, totalBilan, licite, fpz, metal, ratioTitres, valeurComptableAction, actions, fondsPropres,
           nisabAnalyse, nisabCas, poids, zakatPour, cents, fois, generic, norm, estActif, TAUX_LUNAIRE, TAUX_SOLAIRE, DEFAULTS, NISAB_GRAMMES, NISAB_ARGENT, r2 };
})();
if (typeof module !== 'undefined') module.exports = ZAKAT;
