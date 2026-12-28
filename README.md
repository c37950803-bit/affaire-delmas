# 🕵️ Affaire Delmas — Apprendre Linux en jouant

**Affaire Delmas** est un jeu sérieux d'enquête pour apprendre les commandes Linux.
Le joueur incarne un enquêteur stagiaire en BUT MMI. Il résout une affaire criminelle
en tapant de vraies commandes dans un terminal virtuel : se déplacer, lire, chercher,
comparer, protéger des preuves, consulter des journaux système.

- **Public** : lycéens, étudiants de première année (BUT MMI, BTS, Licence), débutants en Linux.
- **Technique** : HTML, CSS et JavaScript natifs. Aucune dépendance externe, aucun build.
- **Langue** : français.
- **Licences** : MIT pour le code, CC BY-SA 4.0 en complément pour le scénario (voir en fin de page).

---

## 👩‍🏫 Professeur

- Avant de distribuer le jeu aux élèves, retirez `corrige-professeur.html`.
- Numéro de partie : l’élève tape `carnet`, il figure sur la première ligne.
- Mot de passe oublié : définissez un code professeur avant distribution. Calculez `printf '%s' 'votre-code' | sha256sum` et collez l’empreinte dans `codeProfHash` (`js/config.js`). Choisissez un code long : l’empreinte est lisible par les élèves.

---

## 🚀 Lancer le jeu

1. Téléchargez le dossier ou clonez le dépôt.
2. Ouvrez **`index.html`** dans un navigateur récent (Chrome, Firefox, Edge, Safari).
3. Identifiez-vous : la progression est enregistrée dans le navigateur. Un mot de passe est demandé à la première connexion.

Aucune installation n'est nécessaire. Le jeu fonctionne hors ligne.

> Une sauvegarde faite avant la version à 16 dossiers n'est pas reprise : le jeu
> recommence à la première mission.

---

## 📁 Le parcours : 16 dossiers, 156 objectifs

Une mission est un **dossier d'enquête** : plusieurs pièces à lire, à recouper et à
protéger, puis une conclusion. Chaque dossier demande de 5 à 21 objectifs.

| N° | Dossier | Ce que le joueur apprend |
|---|---|---|
| 1 | La montre arrêtée | `pwd`, `whoami`, `hostname`, `ls`, `tree`, `cat`, `wc`, `man`, `repondre` |
| 2 | La lettre sous le tiroir | `cd`, `ls`, `cat`, `head`, `tail`, `grep`, `echo` |
| 3 | Trois dossiers sur la table | `ls`, `tree`, `cat`, `diff`, `nl`, `du` |
| 4 | Ce qu’il a touché | `man`, `find`, `ls`, `cat`, `diff`, `repondre` |
| 5 | La voisine du palier | `wc`, `nl`, `tac`, `head`, `tail`, `cat`, `repondre` |
| 6 | Petit se réveille | `base64`, `grep`, `head`, `tail`, `cat`, `repondre` |
| 7 | Le départ | `grep`, `cut`, `sort`, `awk`, `cal`, `repondre` |
| 8 | Quelqu’un lit par-dessus vous | `find`, `stat`, `du`, `ps`, `kill`, `crontab`, `rm`, `history`, `last` |
| 9 | L’alibi de Garnier | `cat`, `grep`, `diff`, `repondre` |
| 10 | L’alibi de Morel | `cat`, `grep`, `paste`, `repondre` |
| 11 | L’alibi de Rousseau | `cat`, `grep`, `comm`, `repondre` |
| 12 | Mettre la vérité à l’abri | `od`, `md5sum`, `sha256sum`, `mkdir`, `cp`, `chmod`, `tar`, `ln`, `basename` |
| 13 | Hangar 7 — Les 12 caisses | `service`, `sudo`, `systemctl`, `curl`, `echo`, `grep` |
| 14 | Hangar 7 — Les journaux | `scp`, `last`, `journalctl`, `cat`, `repondre` |
| 15 | Le choix | `rm`, `mv`, `rmdir`, `touch`, `chmod`, `shuf`, `choisir` |
| 16 | Le verdict | `carnet`, `accuser`, `repondre`, `cat` |

Le jeu tire au sort le coupable, ses quatre traces, les alibis et plusieurs détails
à chaque partie. Deux joueurs n'ont donc pas le même coupable ni les mêmes réponses.
Chaque dossier possède son récit et ses documents (rapport de ronde, lettre, audition,
journal du hangar).

---

## 🔎 Ce que le jeu enseigne

- **Navigation** : `pwd`, `ls`, `ls -a`, `ls -l`, `cd`, `tree`.
- **Lecture et recherche** : `cat`, `head`, `tail`, `tac`, `nl`, `wc`, `grep` (`-i`, `-n`, `-c`, `-r`), `find`, `sort`, `uniq`, `diff`, `comm`, `paste`, `cut`, `awk`, `stat`, `base64`, `od`, `md5sum`, `sha256sum`.
- **Création et modification** : `mkdir`, `touch`, `echo`, `>`, `>>`, `cp`, `mv`, `rm`, `rmdir`, `basename`, `nano`.
- **Droits** : `chmod` symbolique et numérique, `sudo`.
- **Archives et liens** : `tar`, `ln -s`.
- **Système et réseau** : `whoami`, `hostname`, `date`, `cal`, `history`, `ps`, `kill`, `crontab`, `journalctl`, `service`, `systemctl`, `curl`, `scp`, `last`.
- **Hasard** : `shuf`, `/dev/urandom`, `/dev/random`.
- **Enquête** : `carnet`, `accuser`, `choisir`, `repondre`.
- **Raisonnement** : chaque dossier demande de lire, comparer, vérifier et conclure.
  Les indices guident sans donner la réponse.

Les commandes du projet d'origine qui ne servent pas l'enquête (`apt`, `openssl`, `uuidgen`…)
restent disponibles et documentées : le joueur peut s'entraîner librement après le parcours.

---

## 🎲 Tirage au sort et corrigé du professeur

- La graine de la partie est tirée avec `crypto.getRandomValues()`. Elle est écrite en tête de la commande `carnet`.
- `js/enquete.js` calcule le coupable, les traces, les alibis et les réponses à partir de cette graine.
- `js/hasard.js` et `js/seedrandom.min.js` (dans `js/`) donnent un hasard reproductible pour `shuf`.
- Le fichier **`corrige-professeur.html`** lit les mêmes fichiers que le jeu. Saisissez le numéro affiché par `carnet` : la page donne le coupable, les traces, les alibis et les commandes de chaque dossier pour cette partie. Un numéro faux donne un corrigé faux.

---

## 🖥️ Terminal et suivi

Le terminal du joueur n'annonce pas les réussites : pas de message « mission réussie », pas de nouvelle mission écrite, et les cases de la liste `SUIVI` ne se cochent pas dans la sortie. Le suivi se fait dans le panneau à droite et dans la barre du haut (dossier en cours, progression). Les commandes demandées par le joueur (`mission`, `indice`, `progression`, `carnet`) restent disponibles.

---

## ✨ Fonctionnalités

- Terminal virtuel complet : tubes, redirections, jokers, guillemets, `sudo`, complétion Tab, historique ↑ / ↓.
- Système de fichiers simulé, propre à chaque joueur, avec `/dev/urandom` et `/dev/random`.
- 16 dossiers d'enquête, 156 objectifs, indices gradués, coupable tiré au sort.
- Progression sauvegardée par étudiant, mot de passe, export/import JSON.
- Certificat PDF de fin de parcours (via jsPDF, embarqué dans `js/vendor/`).
- Panneau de mission, mémo des commandes, arborescence Linux.
- Corrigé dynamique pour le professeur.
- Mode hors ligne : aucune ressource externe n'est nécessaire.

---

## 🗂️ Arborescence

```
affaire-delmas/
├── index.html              # Page unique du jeu
├── corrige-professeur.html # Corrigé dynamique (numéro du carnet)
├── README.md
├── LICENSE
├── test_missions.js        # Test Node : joue les 16 dossiers objectif par objectif
├── test_navigateur.js      # Test Chrome : connexion, dossiers, sauvegarde, certificat
├── css/
│   └── style.css
└── js/
    ├── config.js           # Identité du jeu
    ├── seedrandom.min.js   # Hasard reproductible (bibliothèque MIT)
    ├── hasard.js           # Enrobage : rngDe, melanger, tirer, graines
    ├── donnees.js          # Les 16 dossiers, scènes et retours
    ├── enquete.js          # Tirage du coupable, traces, alibis, carnet, accuser
    ├── missions-enquete.js # Objectifs, dossier, indices
    ├── vfs.js              # Système de fichiers virtuel
    ├── commands.js         # Interpréteur de commandes
    ├── acte6.js            # sha256sum, md5sum…
    ├── acte7.js            # journalctl
    ├── acte6-outils.js     # crontab, tar, ln, scp, last, choisir
    ├── nouvelles-commandes.js
    ├── commandes-avancees.js
    ├── commandes-rares.js
    ├── manuels.js / manuels-naturels.js
    ├── game.js             # Moteur du jeu, sauvegarde
    ├── panneau.js          # Panneau de mission
    ├── terminal.js         # Terminal, saisie, complétion
    ├── certificate.js      # Certificat PDF
    ├── cloud.js            # Sauvegarde en ligne optionnelle
    └── vendor/
        └── jspdf.umd.min.js
```

Pour ajouter un dossier : copiez un bloc de `js/donnees.js`, donnez-lui un
`titre`, un `texte`, des `fichiers` et des `buts`, puis lancez les tests.

---

## 🧪 Vérifier le jeu

```bash
node test_missions.js        # 10 parties par défaut
node test_missions.js 50     # 50 parties
node test_navigateur.js      # test dans Chrome (chef de file headless)
```

- `test_missions.js` charge les mêmes fichiers que `index.html`, calcule les vraies réponses du tirage, tape les commandes de chaque objectif et vérifie que les 16 dossiers se terminent, avec plusieurs coupables différents.
- `test_navigateur.js` pilote Chrome : identification, dossiers 1 à 3 et 12, 13, 15, 16, sauvegarde locale, silence du terminal, certificat PDF. Le chemin de Chrome se règle avec la variable `CHROME` (par défaut `C:\Program Files\Google\Chrome\Application\chrome.exe`).

---

## 🎓 Intention pédagogique

1. **Faire avant de comprendre** : le joueur tape la commande, voit le résultat, puis lit l'explication.
2. **Erreur utile** : chaque erreur courante est anticipée avec un message et une piste.
3. **Transfert** : les commandes sont celles d'un vrai système Linux, pas des équivalents inventés.
4. **Autonomie** : `man`, `aide` et le mémo restent accessibles à tout moment.
5. **Sens** : chaque commande sert l'enquête ; rien n'est décoratif.

---

## 🛠️ Développement

Le projet n'utilise ni framework ni outil de build. Pour modifier :

- Éditez les fichiers du dossier `js/` ou `css/style.css`.
- Rechargez la page dans le navigateur.
- Respectez l'ordre des scripts défini dans `index.html` : les commandes
  doivent être définies avant les missions qui les utilisent.

---

## 📜 Licences et crédits

- **Scénario et histoire :** c37950803-bit, seul auteur.
- **Code :** développé par c37950803-bit avec l’aide de l’IA Claude (Anthropic), en partie à partir du code de MMI Linux Quest de Nicolas Maurin.

### Licence MIT (code)

Même texte que le fichier [`LICENSE`](LICENSE).

```text
MIT License

Copyright (c) 2026 Nicolas Maurin (nico3807)
Copyright (c) 2026 Contributeurs du projet MMI Linux Quest (c37950803-bit)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### CC BY-SA 4.0 (scénario, en complément)

© 2026 c37950803-bit. Le scénario de l’Affaire Delmas (récit, personnages, documents et dossiers d’enquête, principalement dans `js/donnees.js`) est aussi mis à disposition selon la licence Creative Commons Attribution - Partage dans les Mêmes Conditions 4.0 International.

- Résumé : https://creativecommons.org/licenses/by-sa/4.0/deed.fr
- Texte juridique : https://creativecommons.org/licenses/by-sa/4.0/legalcode.fr

Les éléments provenant d’autres auteurs gardent leur licence (jsPDF : `js/vendor/jspdf.LICENSE.txt`). Les personnages et les faits sont fictifs.
