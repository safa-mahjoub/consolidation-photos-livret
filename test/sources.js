/* Base de connaissance : reconnaissance, découpage, recherche et contrôle des citations. Textes inventés pour l'essai. */
const assert = require('assert'), X = require('../src/sources.js'), R = require('../src/rules.js'), fr = require('../i18n/fr.json');
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); console.log('ok  ', m); }, ok = (x, m) => { assert.ok(x, m); console.log('ok  ', m); };
const norme = ['Shariah Standard AAOIFI 35 Zakah. Contents.', '2/1 Scope The rule applies. 4/1 Fixed assets are not counted. 5/2/8 Raw stock kept for making goods: valued at market. 6/1 Debts General text, see item 5/3/4 The rest. 6/2',
  'Debts of the firm 6/2/1 Debts from goods are deducted. 6/2/2 Debts from fixed assets are not deducted. 8/1 Reserves are kept. 10/1 Payment is due.', 'More on payment. Appendix (A) A short history of 6/2/2 The text.', 'Definitions of words.'];
const cours = ['La zakat, cours complet, Risala', 'Le stock est estimé à sa valeur actuelle.', 'Les dettes exigibles se déduisent des biens. Les dettes lointaines non.', 'La récolte des dattes.'];
eq([X.reconnaitre(norme, 'a.pdf'), X.reconnaitre(cours, 'a.pdf'), X.reconnaitre(['', ''], 'Livre_photos.pdf'), X.reconnaitre(['Facture'], 'scan.pdf')], ['aaoifi', 'cours', 'livre', null], 'Chaque PDF est reconnu à son contenu, sinon à son nom');
eq(X.reconnaitre(['Introduction : la Risala et la norme AAOIFI sur la zakah'], 'Livre_de_la_zakat_texte.pdf'), 'livre', 'Le livre qui cite les deux autres reste le livre');
ok(X.illisible(['', ' ', 'x']) && !X.illisible([norme[1], norme[2]]), 'Un PDF de photos est repéré');
const A = X.articles(norme);
eq(A.map(a => [a.ref, a.p]), [['1', 1], ['2/1', 2], ['4/1', 2], ['5/2/8', 2], ['6/1', 2], ['6/2', 3], ['6/2/1', 3], ['6/2/2', 3], ['8/1', 3], ['10/1', 3], ['4', 4], ['5', 5]], 'Norme découpée par article ; renvois ignorés ; annexes citées par page');
ok(A.find(a => a.ref === '10/1').t.endsWith('More on payment.'), 'Un article se poursuit à la page suivante');
const ia = X.indexer(X.decouper('aaoifi', { txt: norme })), ic = X.indexer(X.decouper('cours', { txt: cours }));
eq(X.chercher(ia, 'Peut-on déduire une dette d’immobilisation ?', 1).map(x => x.ref), ['6/2/2'], 'Question en français, norme en anglais');
eq([X.chercher(ic, 'dette exigible déductible', 1)[0].ref, X.chercher(ic, 'ordinateur', 3).length], ['3', 0], 'Cours : bonne page, et rien quand le sujet est absent');
eq([X.lire(ia, 'art. 6/2').map(x => x.ref), X.lire(ic, 'p. 2').length, X.lire(ic, '40').length], [['6/2', '6/2/1', '6/2/2'], 1, 0], 'Lire un article avec ses alinéas, ou une page');
const lab = X.decouper('livre', { txt: ['a'.repeat(80), 'b'.repeat(80)], lab: [63, 64] }); eq(lab.map(x => [x.ref, x.p]), [['63', 1], ['64', 2]], 'Livre : le numéro imprimé est cité, pas le rang');
const C = X.citations('Un [Livre p. 63-65, 70], deux [AAOIFI 6/2/1–6/2/2] [Cours p. 3 et 4] [Cabinet] [autre]');
eq(C.map(c => [c.s, c.n]), [['livre', ['63', '64', '65', '70']], ['aaoifi', ['6/2/1', '6/2/2']], ['cours', ['3', '4']], ['cabinet', []]], 'Citations reconnues, intervalles compris');
const vus = { aaoifi: new Set(['6/2/2']), cours: new Set(['3']) }, juge = s => X.controlee(X.citations(s)[0], vus);
eq(['[AAOIFI 6/2/2]', '[AAOIFI 6/2]', '[AAOIFI 6/3]', '[Cours p. 3]', '[Cours p. 3-4]', '[Livre p. 1]', '[Cours]', '[Cabinet]'].map(juge), [true, true, false, true, false, false, false, true], 'Une citation non fournie à l’agent est signalée');
ok(R.AAOIFI.every(x => ['m', 'd', 'v', 'h', 'n'].includes(x.cs) && ['t', 'a', 'n', 'o'].every(k => fr['aa.' + x.id + '.' + k]) && (x.cs === 'n' ? !x.p : x.p && fr['aa.' + x.id + '.c'])), 'Comparaison : chaque sujet a ses textes, et chaque règle du cours sa page');
