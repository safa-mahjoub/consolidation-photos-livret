# consolidation-photos-livret

Calculateur de la zakât d’une entreprise à partir de sa comptabilité (FEC, balance, grand livre), en français, anglais et arabe : arbitrages compte par compte, seuil (niṣâb), suivi de l’année lunaire, fiabilité du calcul, rapport PDF et export Excel.

L’application est une seule page HTML. Les fichiers importés et les projets restent dans le navigateur de la personne qui l’utilise.

## Construire et tester

Node.js suffit, sans rien installer.

```sh
node build/build.js   # assemble zakat-entreprise.html
node test/run.js      # lance les tests
```

Un cas de non-régression s’appuie sur un dossier client confidentiel, absent du dépôt. Pour l’exécuter, indiquer son script : `ZAKAT_CAS_REF=/chemin/cas-reference.js node test/run.js`.

## Contenu

| Dossier | Rôle |
|---|---|
| `src/` | Lecture des fichiers (`fec.js`), calcul (`zakat.js`), règles de la méthode (`rules.js`), analyse des comptes (`analyse.js`), arbitrages (`arbitrage.js`), interface (`ui.js`, `pro.js`, `body.html`, `style.css`), rapport (`report.js`), Excel (`xlsx.js`) |
| `i18n/` | Textes en français, anglais et arabe |
| `build/` | Assemblage de la page, logo, comptabilité d’exemple fictive, cours de référence de l’or et de l’argent |
| `test/` | Tests automatiques |

## Confidentialité

Ce dépôt est public. Ne jamais y enregistrer de FEC, balance, projet ou rapport d’un client.
