/* Historique des cours intégré à la page. */
const assert = require('assert'), H = require('../build/px_hist.json'), j = Object.keys(H.j);
const dit = m => console.log('ok  ', m);
assert.deepStrictEqual(j, j.slice().sort()); assert.ok(j.every(d => /^\d{4}-\d\d-\d\d$/.test(d))); dit('Cours : jours datés et dans l’ordre');
let trou = 0; for (let i = 1; i < j.length; i++) trou = Math.max(trou, (Date.parse(j[i]) - Date.parse(j[i - 1])) / 864e5); assert.ok(trou <= 7, 'trou de ' + trou + ' jours'); dit('Cours : aucun trou de plus de sept jours');
assert.ok(j.every(d => H.j[d].length === H.cur.length + 2 && H.j[d].every(x => x > 0))); dit('Cours : or, argent et toutes les monnaies présents chaque jour');
const g = d => Math.round(H.j[d][0] * H.j[d][2 + H.cur.indexOf('EUR')] / 31.1034768 * 100) / 100;
assert.deepStrictEqual([g('2024-12-31'), g('2025-12-31'), g('2026-11-30')], [80.62, 119.66, 107.84]); dit('Cours : prix du gramme à trois dates');
