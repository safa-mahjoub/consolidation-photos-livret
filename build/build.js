const fs = require('fs'), p = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');
const sample = p('build/sample_fec.txt');
if (/<\/script/i.test(sample)) throw new Error('sample');
const [lw, lh] = p('build/logo.size').trim().split(' ');
const i18n = {}; for (const l of ['fr', 'en', 'ar']) i18n[l] = JSON.parse(p(`i18n/${l}.json`));
const draft = process.argv.includes('--draft');            /* brouillon : les textes pas encore traduits s'affichent en français */
for (const l of ['en', 'ar']) for (const k in i18n.fr) if (!(k in i18n[l])) { if (!draft) throw new Error(`clé manquante ${l} : ${k}`); i18n[l][k] = i18n.fr[k]; }
/* la partie cabinet et le rapport vivent dans la même portée que l'interface : ils y sont insérés à l'assemblage */
const ui = p('src/ui.js').replace('/*{{PERIODE}}*/', () => p('src/periode.js')).replace('/*{{PRO}}*/', () => p('src/pro.js')).replace('/*{{ORIGINE}}*/', () => p('src/origine.js')).replace('/*{{REPORT}}*/', () => p('src/report.js')).replace('/*{{LIVRE}}*/', () => p('src/livre.js') + p('src/agent.js') + p('src/formationui.js')).replace('/*{{CLIENT}}*/', () => p('src/client.js')).replace('/*{{GESTION}}*/', () => p('src/gestion.js')).replace('/*{{VERSIONS}}*/', () => p('src/versions.js')).replace('/*{{ENCOURS}}*/', () => p('src/encours.js')).replace('/*{{LOTS}}*/', () => p('src/lots.js')).replace('/*{{UX}}*/', () => p('src/ux.js')).replace('/*{{DOSSIERS}}*/', () => p('src/dossiers.js'));
if (/\{\{(PERIODE|PRO|ORIGINE|REPORT|LIVRE|DOSSIERS|CLIENT|UX|GESTION|VERSIONS|ENCOURS|LOTS)\}\}/.test(ui)) throw new Error('insertion');
/* textes de la formation : un fichier par langue, même plan dans les trois */
const formation = {}; for (const l of ['fr', 'en', 'ar']) formation[l] = JSON.parse(p(`formation/${l}.json`));
const body = p('src/body.html').replace('{{LOGO}}', p('build/logo.b64')).replace('{{LOGOW}}', lw).replace('{{LOGOH}}', lh);
const html = `<title>Zakât d’entreprise</title>
<meta name="claude:search" content="Calculateur de la zakât d’une entreprise à partir de sa comptabilité (FEC, balance, grand livre). On importe le fichier, on tranche les arbitrages compte par compte, puis on édite un rapport en PDF ou en Excel. Outil de cabinet comptable en français, anglais et arabe, avec seuil (nisab), suivi de l’année lunaire, fiabilité du calcul et méthodologie. Zakat calculator for companies.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap">
<style>
${p('src/style.css')}
${p('src/ux.css')}</style>
${body}
<script type="text/plain" id="sample-fec">
${sample}</script>
<script>
const I18N = ${JSON.stringify(i18n).replace(/</g, '\\u003c')};
const PX_REF = ${p('build/px_ref.json').trim()};
const PX_HIST = ${p('build/px_hist.json').trim()};
${p('src/fec.js')}
${p('src/zakat.js')}
${p('src/rules.js')}
${p('src/analyse.js')}
${p('src/arbitrage.js')}
${p('src/xlsx.js')}
${p('src/pennylane.js')}
${p('src/calendrier.js')}
${p('src/sources.js')}
${p('src/formation.js')}
const FORMATION_TXT = ${JSON.stringify(formation).replace(/</g, '\\u003c')};
${ui}</script>
`;
fs.writeFileSync(__dirname + '/../zakat-entreprise.html', html);
console.log('zakat-entreprise.html', html.length, 'octets');
