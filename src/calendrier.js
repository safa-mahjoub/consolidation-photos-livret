/* Calendrier lunaire : dates de l'hégire (calendrier d'Oumm al-Qoura, celui du navigateur) et année lunaire entre deux dates.
   Dates au format aaaammjj. Si le navigateur ne connaît pas ce calendrier, une année lunaire vaut 354 jours. */
const CALENDRIER = (() => {
  const jd = d => Date.UTC(Math.floor(d / 10000), Math.floor(d / 100) % 100 - 1, d % 100) / 864e5;
  const dj = n => { const x = new Date(n * 864e5); return x.getUTCFullYear() * 10000 + (x.getUTCMonth() + 1) * 100 + x.getUTCDate(); };
  let f = null; try { f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }); if (!/umalqura/.test(f.resolvedOptions().calendar)) f = null; } catch (e) {}
  const lire = n => { const o = {}; for (const p of f.formatToParts(new Date(n * 864e5))) if (/^(day|month|year)$/.test(p.type)) o[p.type] = parseInt(p.value, 10); return { a: o.year, m: o.month, j: o.day }; };
  const hegire = d => f ? lire(jd(d)) : null;
  /* date civile d'un jour de l'hégire ; un 30 absent du mois devient le 29 */
  function civil(a, m, j) {
    if (!f) return 0;
    let n = Math.round((a - 1) * 354.36708 + (m - 1) * 29.530589 + j - 1) - 492148;                /* 1er mouharram de l'an 1, compté depuis 1970 */
    const cle = x => x.a * 10000 + x.m * 100 + x.j, vise = a * 10000 + m * 100 + j;
    for (let k = -8; k <= 8; k++) if (cle(lire(n + k)) === vise) return dj(n + k);
    return j === 30 ? civil(a, m, 29) : 0;
  }
  const decaler = (d, s) => { const h = hegire(d), r = h ? civil(h.a + s, h.m, h.j) : 0; return r || dj(jd(d) + 354 * s); };
  /* l'année lunaire qui commence le jour du, dernier jour compris ; et le premier jour de celle qui finit le jour au */
  const finAnnee = du => dj(jd(decaler(du, 1)) - 1), debutAnnee = au => decaler(dj(jd(au) + 1), -1);
  const jours = (du, au) => Math.round(jd(au) - jd(du)) + 1;
  /* une période est-elle une année ? lunaire (354 ou 355 jours), civile ou d'exercice (52 à 53 semaines), autre */
  const nature = n => n >= 353 && n <= 356 ? 'lun' : n >= 363 && n <= 371 ? 'sol' : 'autre';
  return { hegire, civil, finAnnee, debutAnnee, jours, nature, jour: (d, k) => dj(jd(d) + k) };
})();
if (typeof module !== 'undefined') module.exports = CALENDRIER;
