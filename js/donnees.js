/* FICHIER : js/donnees.js
 * RÔLE : Contenu du jeu : suspects, récit, documents et objectifs. G = commande attendue, Q et QF = question. */
/* L’Affaire Delmas : trois suspects.
 * Règle du rouge : ⟦ ⟧ marque UNIQUEMENT les observations du tueur
 * (descriptions 6 et 7 de TRAITS). Les portraits des suspects restent en texte normal. */
/* Fabriques d'objectifs ; L assemble des lignes, B64 encode un message. */
const G = (cmd, texte, plus) => ({ cmd, texte, ...plus });
const Q = (f, texte, cle, aide) => ({ q: 'mot', f, texte, cle, attendu: '?', aide });
const QF = (f, texte, attendu, aide) => ({ q: 'mot', f, texte, attendu, aide });
const L = (...a) => a.join('\n') + '\n';
const B64 = s => (typeof btoa === 'function' ? btoa(s) : Buffer.from(s).toString('base64'));
const NOMS = ['Garnier', 'Morel', 'Rousseau'];
/* [clé, réponse 0, réponse 1, portrait 0, portrait 1, scène 0, scène 1]
 * Les portraits (index 3 et 4) sont SANS ⟦ ⟧ : le rouge est réservé au tueur. */
const TRAITS = [
 ['main', 'droitier', 'gaucher', 'droitier : porte son arme à droite', 'gaucher : porte son arme à gauche',
  'La tasse du visiteur est posée à droite de sa chaise, l’anse tournée vers la ⟦droite⟧. Sur le bloc-notes qu’il a déplacé, la trace d’encre file vers la droite, propre.', 'La tasse du visiteur est posée à gauche de sa chaise, l’anse tournée vers la ⟦gauche⟧. Sur le bloc-notes qu’il a annoté, le bord de sa main a ⟦étalé l’encre en avançant⟧.'],
 ['tabac', 'non', 'oui', 'ne fume pas (asthme)', 'fume (tabac brun)',
  '« Delmas lui a tendu son paquet sur le palier. L’autre l’a repoussé : “Tu sais bien que la fumée me ⟦coupe le souffle⟧.” »', '« Ils ont parlé sur le palier. Quand il est parti, ça sentait le ⟦tabac brun⟧, et Marc ne fumait que des blondes. »'],
 ['lunettes', 'non', 'oui', 'ne porte pas de lunettes', 'porte des lunettes',
  '« Il lisait l’étiquette du casier depuis la porte, sans plisser les yeux, ⟦rien sur le nez⟧. »', '« Il est entré du froid au chaud, il s’est arrêté et il a ⟦essuyé ses verres⟧ avec sa cravate. »'],
 ['vehicule', 'voiture', 'moto', 'vient en voiture', 'vient à moto',
  '22:53  rue des Lilas  une ⟦portière claque⟧, deux phares s’éloignent', '22:53  rue des Lilas  un ⟦casque⟧ sous le réverbère, un deux-roues démarre sans phare'],
];
const PASSE = {
 Garnier: 'Capitaine. A appris à Paul Sarr le métier, puis s’est brouillé avec lui au printemps 2017. Endetté cette année-là.',
 Morel: 'Inspecteur des services. Arrivé comme brigadier en 2016. Déteste les indicateurs ; a menacé Delmas devant témoin.',
 Rousseau: 'Archiviste, ancien de la route. A fait équipe avec Paul Sarr. Classe tout, ne jette rien.',
};
/* Alibi : [déclaration, pièce si vraie, pièce si fausse] ; m = minute tirée au sort.
 * Chaque pièce vraie donne une présence vivante ailleurs à 22 h 51.
 * Chaque pièce fausse place le suspect près des Lilas à 22 h 51. */
const ALIBI = {
 Garnier: ['« J’étais au dîner de départ, à une heure de route, jusqu’à minuit. »',
  m => L('AUBERGE DU PONT — notes du serveur, 12 mars', `21:${m}  le capitaine commande le plat`, `22:${m}  il renverse son verre, je change la nappe`, '22:49  il me réclame l’addition et discute le prix', '22:51  il se lève et va régler au comptoir : je le vois de face', `23:${m}  il signe le reçu devant moi, la voix pâteuse`, 'Il m’a demandé de ne pas parler de l’alcool à ses hommes.'),
  m => L('AUBERGE DU PONT — notes du serveur, 12 mars', `20:${m}  le capitaine arrive, ne quitte pas son manteau`, `21:0${m % 10}  un appel ; il sort sur le parking`, `21:${m}  sa place est vide, son assiette intacte`, '22:51  caméra de la rue des Lilas : un homme au manteau long entre au 14', '23:40  un collègue règle pour lui et signe « p.o. Garnier »', 'Personne ne l’a revu à table.')],
 Morel: ['« J’étais en planque dans ma voiture, de l’autre côté de la ville. »',
  m => L('BOÎTIER DU VÉHICULE DE MOREL — 12 mars', `21:${m}  moteur en marche, boulevard Nord (12 km des Lilas)`, `22:${m}  radio : « rien à signaler, je reste »`, '22:51  photo prise depuis l’habitacle, boulevard Nord', `23:${m}  départ du boulevard Nord`),
  m => L('BOÎTIER DU VÉHICULE DE MOREL — 12 mars', `21:${m}  moteur coupé, garage du commissariat`, `22:${m}  aucune radio, aucun mouvement`, '22:51  le véhicule est toujours au garage', '22:51  caméra du carrefour des Lilas : véhicule de service, gyrophare éteint, passe lentement', `23:${m}  Morel rédige à la main « planque boulevard Nord »`)],
 Rousseau: ['« J’ai classé des dossiers aux archives toute la soirée. »',
  m => L('LOGICIEL DES ARCHIVES — compte rousseau, 12 mars', `22:0${m % 10}  ouvre dossier 1998-114, annote « page manquante »`, '22:23  imprime 3 pages, bourrage, relance', '22:44  corrige une faute dans sa propre note', '22:51  capteur de la lampe : mouvement dans la salle, dossier 2017-088 ouvert', '22:52  ouvre dossier 2017-088, referme, rouvre', `23:${m}  éteint la lampe (capteur)`),
  m => L('LOGICIEL DES ARCHIVES — compte rousseau, 12 mars', '22:00:00  ouvre dossier 1998-114', '22:10:00  ouvre dossier 1998-115', '22:20:00  ouvre dossier 1998-116', '22:30:00  ouvre dossier 1998-117', '22:40:00  ouvre dossier 1998-118', '22:50:00  ouvre dossier 1998-119', 'Capteur de la lampe : aucune présence de 21 h 50 à 23 h 30.', '22:51  caméra de la rue des Lilas : silhouette en imperméable, badge visible')],
};
/* Questions posées sur les quatre traces du tueur. */
const DEMANDE = ['De quelle main se sert le meurtrier ? (droitier ou gaucher)', 'Le meurtrier fume-t-il ? (oui ou non)', 'Le meurtrier porte-t-il des lunettes ? (oui ou non)', 'Le meurtrier repart-il en voiture ou à moto ? (voiture ou moto)'];
const trait = (k, f, aide) => Q(f, `Que prouve cette trace ? ${DEMANDE[k]}`, `trait${k}`, aide);
const obs = (e, k) => TRAITS[k][5 + e.coupable.profil[k]];
const profil = (e, nom) => e.liste.find(s => s.nom === nom);
const portrait = (e, nom, k) => TRAITS[k][3 + profil(e, nom).profil[k]];
/* Déclaration et pièce de contrôle d'un suspect (fausse s'il est coupable). */
const alibiFichiers = (n, e) => ({
  [`audition_${n.toLowerCase()}.txt`]: L(`AUDITION — ${n}`, ALIBI[n][0], 'Signé, relu, confirmé.', 'Rappel : ne rien croire sur parole, confronter à la trace matérielle.'),
  [`controle_${n.toLowerCase()}.log`]: ALIBI[n][e.coupable.nom === n ? 2 : 1](e.m),
});
const alibi3 = n => [
  G(`cat audition_${n.toLowerCase()}.txt`, `Lisez ce que ${n} déclare.`),
  G(`grep 22 controle_${n.toLowerCase()}.log`, 'Isolez dans le relevé les lignes autour de 22 heures. N’en trouver aucune est aussi un fait.'),
  G(`cat controle_${n.toLowerCase()}.log`, 'Lisez ensuite le relevé en entier, jusqu’à la dernière ligne.'),
];
const alibiQ = n => Q(`controle_${n.toLowerCase()}.log`, `L’alibi de ${n} tient-il à 22 h 51 ? (oui ou non)`, n, ['Un alibi tient si la trace prouve une présence vivante ailleurs à 22 h 51.', 'Méfiez-vous des absences, des signatures « pour ordre » et des régularités trop parfaites.']);
const traitSuspect = (nom, k, question, aide) => Q(`fiches/${nom.toLowerCase()}_2.fiche`, question,
  `s:${nom}:${TRAITS[k][0]}`, aide);
const fiche2 = (nom, e, k1, k2) => L(`COMPLÉMENT DE DOSSIER — ${nom.toUpperCase()}`,
  PASSE[nom], 'SIGNALEMENT COMPLÉMENTAIRE', `  - ${portrait(e, nom, k1)}`, `  - ${portrait(e, nom, k2)}`,
  'Ces deux traits restent à confronter aux traces du tueur.');

/* Récit par acte, retours en arrière, puis les 16 dossiers. */
const DONNEES = { scenes: [
 ['Acte I · La rue des Lilas', '23 h 52. La pluie colle votre chemise de stagiaire. Marc Delmas, indicateur, est assis à sa table, une balle dans la poitrine, sa montre fêlée au poignet. Le commandant Vasseur parle de cambriolage sans regarder le corps. Sur le sol, la casquette d’un petit dealer, Benali. C’est trop simple.'],
 ['Acte II · Trois hommes', 'La juge Amrani ferme sa porte et pose trois dossiers. « Ils ont servi avec votre père. L’un d’eux a signé à sa place un papier qu’il refusait de signer. Je ne vous demande pas qui vous soupçonnez. Je vous demande ce que vous pouvez prouver. »'],
 ['Acte III · Les traces', 'Un homme ne peut pas traverser une pièce sans y laisser sa manière d’être. Relevez-la, détail après détail.'],
 ['Acte IV · Les alibis', 'Trois déclarations, trois signatures. Deux hommes mentent peut-être sans avoir tué.'],
 ['Acte V · Le verdict', 'La salle d’audience est pleine d’uniformes. Au premier rang, les trois hommes évitent de se regarder.'],
], retours: {
 2: 'Trois semaines plus tôt. Delmas pose une photo sur une table de café : un policier, un enfant sur les épaules. « Son fils entre chez vous lundi. Si je disparais, c’est à lui qu’il faut parler. »',
 8: 'Neuf ans plus tôt. Votre père dîne sans retirer sa veste. « Ils écrivent soixante armes détruites. J’en ai compté quarante-huit. » Votre mère demande qui le sait. Il répond : « Un ami. »',
}, missions: [
 /* Dossier 1 : se repérer et lire la scène. */
 { titre: 'La montre arrêtée', scene: [0],
  fichiers: () => ({
   'constat.txt': L('CONSTAT — 12 mars, 23 h 05, brigadier Lopez',
    'Porte : aucune trace d’effraction. La victime a ouvert elle-même.',
    'Table : deux tasses, un bloc-notes, un portefeuille garni.',
    'Sol : une casquette bleue, sèche malgré la pluie.',
    'Fenêtre : fermée de l’intérieur, pas de traces sur le loquet.',
    'Remarque : la patrouille du quartier avait été envoyée ailleurs.',
    'Nota : aucun voisin ne s’est plaint du bruit.',
    'Le médecin légiste confirme : une seule balle, tir à bout portant.'),
   'montre.txt': L('Montre de M. Delmas.',
    'Verre éclaté par la chute du poignet sur l’arête de la table.',
    'Aiguilles immobiles : 22 h 51.',
    'Le bracelet est intact : la montre n’a pas été arrachée.'),
  }),
  texte: 'Avant de toucher à la scène, situez-vous. Lisez d’abord le manuel de ls (man ls) : il vous servira toute l’enquête. Puis demandez-vous pourquoi une casquette serait sèche un soir de pluie.',
  buts: [
   G('pwd', 'Affichez l’endroit où vous travaillez.'),
   G('man ls', 'Lisez d’abord le manuel de ls : il vous servira toute l’enquête.'),
   G('whoami', 'Quel utilisateur êtes-vous ?'),
   G('hostname', 'Sur quelle machine travaillez-vous ?'),
   G('ls', 'Faites l’inventaire des pièces disponibles.'),
   G('ls -l', 'Détaillez-les : droits, taille, date.'),
   G('tree', 'Voyez l’arborescence de votre dossier.'),
   G('cat constat.txt', 'Lisez le constat.'),
   G('wc -l constat.txt', 'Le constat a-t-il été tronqué ? Comptez ses lignes.'),
   G('cat montre.txt', 'Lisez le fichier de la montre.'),
   Q('montre.txt', 'À quelle heure Delmas est-il tombé ? (format 00:00)', 'heure', ['La réponse est sur l’objet que la victime portait.', 'Lisez le fichier de la montre.']),
  ],
  bravo: () => 'Delmas a ouvert à quelqu’un qu’il connaissait. La casquette sèche a été apportée. Mort à 22 h 51.' },

 /* Dossier 2 : fichiers cachés et recherche. */
 { titre: 'La lettre sous le tiroir', retour: [2],
  fichiers: () => ({
   'bureau/.lettre_non_envoyee': L('Petit,',
    'Tu ne me connais pas. Ton père, lui, me donnait une cigarette et me croyait.',
    'Trois hommes l’entouraient en 2017 : Garnier, Morel, Rousseau.',
    'L’un a signé la destruction des armes. J’ai vendu mon silence trop longtemps.',
    'S’il vient ce soir, je lui offrirai à boire. Regarde bien ce qu’il touchera.',
    'Ne te fie pas à la montre : elle s’est arrêtée quand il l’a frappée.'),
   'bureau/quittances.txt': L('Loyer : payé. Électricité : payée.', 'Eau : payée.', 'Rien d’autre.',
    'Loyer : payé. — février', 'Loyer : payé. — janvier', 'Électricité : payée. — janvier'),
   'brouillon.txt': L('Brouillon sans intérêt.', 'Ne pas classer.', 'À jeter.'),
  }),
  texte: 'Delmas rangeait ses factures en vue. Ce qui comptait, il le cachait à la vue ordinaire, près d’elles. Pour voir un fichier caché, ls -a ; pour lire le début ou la fin, head et tail ; pour chercher un mot, grep.',
  buts: [
   G('cd bureau', 'Entrez dans le bureau de la victime.', { dossier: 'bureau' }),
   G('ls -a', 'Faites apparaître aussi ce qui est caché.'),
   G('cat .lettre_non_envoyee', 'Lisez la lettre jamais envoyée.'),
   G('head -n 2 .lettre_non_envoyee', 'Lisez seulement les deux premières lignes de la lettre.'),
   G('tail -n 2 .lettre_non_envoyee', 'Puis les deux dernières.'),
   G('grep 2017 .lettre_non_envoyee', 'Cherchez l’année 2017 dans la lettre.'),
   G('cd ..', 'Remontez d’un niveau.'),
   G('echo "vu" > notes.txt', 'Notez dans notes.txt ce que vous avez compris (par exemple : echo "vu" > notes.txt).', { contient: [['notes.txt', /\S/]] }),
  ],
  bravo: () => 'Trois noms. Et une consigne laissée par un mort : regarder ce que le visiteur a touché.' },

 /* Dossier 3 : comparer les fiches des suspects. */
 { titre: 'Trois dossiers sur la table', scene: [1],
  fichiers: e => Object.fromEntries(e.liste.map(s => [`fiches/${s.nom.toLowerCase()}.fiche`,
   L(`DOSSIER — ${s.nom.toUpperCase()}`, PASSE[s.nom], 'SIGNALEMENT (fiche remise par la juge)',
     `  - ${TRAITS[0][3 + s.profil[0]]}`,
     'Autres traits : à verser au dossier au fil des pièces.')])),
  texte: 'La juge vous remet une fiche par suspect. Chaque fiche ne donne que la main : les autres traits arriveront avec les pièces. Comparer (diff), numéroter (nl), peser (du -b) et voir l’arbre (tree fiches).',
  buts: [
   G('ls fiches', 'Voyez les dossiers remis par la juge, sans vous déplacer.'),
   G('tree fiches', 'Affichez-les en arbre.'),
   ...NOMS.map(n => G(`cat fiches/${n.toLowerCase()}.fiche`, `Étudiez le dossier de ${n}.`)),
   G('diff fiches/garnier.fiche fiches/morel.fiche', 'Comparez Garnier et Morel : qu’est-ce qui les sépare ?'),
   G('nl fiches/garnier.fiche', 'Numérotez les lignes de la fiche de Garnier.'),
   G('du -b fiches', 'Mesurez le poids des fiches.'),
  ],
  bravo: () => 'Chaque fiche ne donne qu’un trait : la main. Les signalements complets restent à découvrir.' },

 /* Dossier 4 : première trace (main). */
 { titre: 'Ce qu’il a touché', scene: [2],
  fichiers: e => ({
   'labo/releve_table.txt': L('RELEVÉ DE LA TABLE — laboratoire, 13 mars',
    'Chaise de la victime : dos à la fenêtre.',
    obs(e, 0),
    'Aucune empreinte exploitable : le visiteur a gardé des gants fins.',
    'Deux tasses : l’une porte du rouge à lèvres, l’autre non.',
    'Bloc-notes déplacé de quelques centimètres.',
    'Conclusion provisoire : geste de la main droite ou gauche à confirmer.'),
   'labo/releve_brouillon.txt': L('RELEVÉ DE LA TABLE — brouillon, laboratoire, 13 mars',
    'Chaise de la victime : dos à la fenêtre.',
    obs(e, 0),
    'Mention raturée : « le visiteur aurait ôté ses gants ».',
    'Deux tasses : l’une porte du rouge à lèvres, l’autre non.',
    'Bloc-notes déplacé de quelques centimètres.',
    'Conclusion provisoire : geste de la main droite ou gauche à confirmer.'),
  }),
  texte: 'Le relevé est rangé dans un sous-dossier. Lisez man find, essayez find . -name "*.txt", puis find . -name "releve*" pour le retrouver. Ne cherchez pas un nom : cherchez une habitude.',
  buts: [
   G('man find', 'Le relevé est rangé dans un sous-dossier. Lisez le manuel de find.'),
   G('find . -name "*.txt"', 'Essayez : trouvez tous les fichiers .txt à partir d’ici.'),
   G('find . -name "releve*"', 'Retrouvez le relevé du laboratoire.'),
   G('ls labo', 'Que contient le dossier du labo ?'),
   G('cat labo/releve_table.txt', 'Lisez le relevé.'),
   G('cat labo/releve_brouillon.txt', 'Lisez aussi le brouillon du laboratoire.'),
   G('diff labo/releve_table.txt labo/releve_brouillon.txt', 'Le relevé final a-t-il été modifié ? Comparez-les.'),
   trait(0, 'labo/releve_table.txt', ['De quel côté la main du visiteur agissait-elle ?', 'Regardez l’anse et le sens de l’encre.']),
  ],
  bravo: e => `Trace retenue : ${obs(e, 0)}` },

 /* Dossier 5 : deuxième trace (tabac). */
 { titre: 'La voisine du palier',
  fichiers: e => ({
   'voisine.txt': L('AUDITION — Mme Ekambi, voisine, 71 ans',
    '« Je ne dors pas. Je regarde la rue jusqu’à minuit. »',
    '« Vers dix heures et demie, on a frappé doucement. »',
    '« Marc a dit : tiens, toi. Comme à un vieux camarade. »',
    '« Je n’ai pas bien vu son visage, il tournait le dos. »',
    '« Il portait un imperméable sombre, des chaussures propres. »',
    obs(e, 1),
    '« Je l’ai entendu monter puis redescendre. »',
    '« Ensuite la télévision. Puis un bruit sec. J’ai cru à une porte. »',
    '« Le chien du deuxième a aboyé. »',
    '« La lumière du couloir s’est éteinte après. »',
    '« Je ne connais pas les trois policiers que vous montrez. »'),
  }),
  texte: 'Elle n’a rien vu. Elle a entendu et senti, ce qui ment moins. Comptez ses lignes (wc -l), ses mots (wc -w), numérotez (nl), lisez à l’envers (tac), puis le début et la fin (head, tail).',
  buts: [
   G('wc -l voisine.txt', 'Combien de lignes compte sa déposition ?'),
   G('wc -w voisine.txt', 'Combien de mots ?'),
   G('nl voisine.txt', 'Numérotez les lignes pour la relire.'),
   G('tac voisine.txt', 'Relisez-la de la dernière ligne à la première : un détail saute aux yeux.'),
   G('head -n 2 voisine.txt', 'Lisez les deux premières lignes.'),
   G('tail -n 2 voisine.txt', 'Puis les deux dernières.'),
   G('cat voisine.txt', 'Écoutez la voisine jusqu’au bout.'),
   trait(1, 'voisine.txt', ['Le visiteur supporte-t-il la fumée ?', 'Comparez ce qu’elle décrit avec les habitudes de Delmas.']),
  ],
  bravo: e => `Trace retenue : ${obs(e, 1)}` },

 /* Dossier 6 : troisième trace (lunettes), message codé. */
 { titre: 'Petit se réveille', retour: [8],
  fichiers: e => ({
   'petit.txt': L('TÉMOIGNAGE — agent Petit, hôpital',
    '« J’ai pris un coup près des casiers. Avant, j’ai vu un dos en imperméable. »',
    '« Il était 21 h 40. Il a ouvert le casier de Benali avec un badge de prêt. »',
    obs(e, 2),
    '« Il a pris la casquette. Il m’a appelé par mon prénom. »',
    '« Je n’ai pas retenu son visage, j’avais mal à la tête. »',
    '« Il est parti vers la sortie de service. »',
    '« Il a laissé un post-it que j’ai glissé dans ma poche. »'),
   'postit.txt': B64('GARDE CE POSTIT : IL A ESSUYE SES VERRES. 21H40, CASIER BENALI.') + '\n',
  }),
  texte: 'Petit connaît la voix mais refuse de la nommer tant qu’il a peur. Il accepte de décrire un geste. Son post-it est codé : base64 -d le décode, tr le met en majuscules, grep -n retrouve l’heure.',
  buts: [
   G('cat postit.txt', 'Lisez le post-it de Petit.'),
   G('base64 -d postit.txt', 'Le texte est illisible. Décodez-le.'),
   G("base64 -d postit.txt | tr 'a-z' 'A-Z'", 'Passez le message décodé en majuscules.'),
   G('grep -n "21" petit.txt', 'À quelle ligne parle-t-on de 21 heures ?'),
   G('head -n 3 petit.txt', 'Lisez d’abord les trois premières lignes du témoignage.'),
   G('tail -n 2 petit.txt', 'Puis les deux dernières.'),
   G('cat petit.txt', 'Lisez le témoignage en entier.'),
   trait(2, 'petit.txt', ['Cet homme voit-il net sans aide ?', 'Que fait-il, ou que ne fait-il pas, pour y voir ?']),
  ],
  bravo: e => `La casquette a été volée à 21 h 40 pour accuser Benali. Trace retenue : ${obs(e, 2)}` },

 /* Dossier 7 : quatrième trace (véhicule). */
 { titre: 'Le départ',
  fichiers: e => ({
   'camera_lilas.log': L(
    '20:58  rue des Lilas  passant, parapluie rouge',
    '21:12  rue des Lilas  voiture garée, moteur éteint',
    '21:40  rue des Lilas  un homme entre au 14, capuche',
    '21:55  rue des Lilas  personne',
    '22:02  rue des Lilas  un chien, puis personne',
    '22:11  rue des Lilas  deux passants pressés',
    '22:19  rue des Lilas  vélo, feu arrière',
    '22:31  rue des Lilas  une silhouette en imperméable entre au numéro 14',
    '22:38  rue des Lilas  rien',
    '22:44  rue des Lilas  averse, image brouillée',
    '22:47  rue des Lilas  averse, image brouillée',
    '22:51  rue des Lilas  bruit sec, une fenêtre s’éclaire',
    obs(e, 3),
    '22:58  rue des Lilas  riverain sur le pas de sa porte',
    '23:05  rue des Lilas  gyrophares de la patrouille',
    '23:14  rue des Lilas  ambulancier, brancard',
    '23:30  rue des Lilas  ruban de police',
    '00:10  rue des Lilas  aucune circulation'),
   'passants.txt': L('passant A', 'passant B', 'passant A', 'passant C', 'passant B', 'passant A', 'passant D', 'passant B', 'passant A', 'passant C', 'passant E', 'passant B', 'passant D', 'passant A'),
  }),
  texte: 'Une caméra de commerçant couvre le trottoir. Le meurtrier est parti après le tir. Isolez 22 heures (grep 22:), comptez (grep -c, grep -v), coupez (cut, awk), triez (sort) et comparez les passants (uniq -c). Vérifiez le jour : cal 3 2026.',
  buts: [
   G('grep 22: camera_lilas.log', 'Ne gardez que les événements de 22 heures.'),
   G('grep -c 22: camera_lilas.log', 'Combien y en a-t-il ?'),
   G('grep -v 22: camera_lilas.log', 'Que s’est-il passé en dehors de 22 heures ?'),
   G("cut -d' ' -f1 camera_lilas.log", 'N’affichez que l’heure de chaque ligne.'),
   G('sort camera_lilas.log', 'Triez la caméra dans l’ordre.'),
   G('sort passants.txt | uniq -c', 'Combien de fois chaque passant apparaît-il ?'),
   G("awk -F' ' '{print $1}' camera_lilas.log", 'Extrayez la première colonne avec awk.'),
   G('cal 3 2026', 'Le 12 mars 2026 était-il un week-end ? Vérifiez le calendrier.'),
   trait(3, 'camera_lilas.log', ['Comment quitte-t-il la rue ?', 'Cherchez ce qui se passe juste après 22:51.']),
  ],
  bravo: e => `Trace retenue : ${obs(e, 3)}` },

 /* Dossier 8 : neutraliser le script espion. */
 { titre: 'Quelqu’un lit par-dessus vous',
  fichiers: () => ({
   'armurerie.txt': L('REGISTRE DE L’ARMURERIE — 12 mars',
    '22:49  cdt Vasseur entre, demande l’inventaire du lot 88',
    '22:51  cdt Vasseur signe, devant l’armurier',
    '22:55  cdt Vasseur repart par la cour'),
   'cache/enregistreur.sh': L('# enregistreur.sh',
    '# recopie chaque commande de l’élève-enquêteur',
    '# destinataire : poste du commandant Vasseur',
    'while true; do history > /tmp/fuite.txt; sleep 300; done'),
   'cache/notes.txt': L('Notes de l’espion :', '— l’élève a trouvé le relevé.', '— l’élève a lu la lettre.'),
   '.crontab': L('*/5 * * * * /home/etudiant/cache/enregistreur.sh', '# relance l’espion toutes les 5 minutes'),
  }),
  texte: 'Vos découvertes fuient. Trouvez le script (find), lisez-le (cat), regardez ses droits et son poids (ls -l, stat, du -b), puis coupez-le (ps, kill). Rien ne le relance ? Regardez crontab -l, lisez .crontab et supprimez-le (rm). Relisez ce qui a fuité (history) et qui s’est connecté (last).',
  buts: [
   G('find . -name "*.sh"', 'Cherchez les scripts cachés dans vos dossiers.'),
   G('cat cache/enregistreur.sh', 'Lisez le script avant de l’arrêter.'),
   G('ls -l cache', 'Quels droits porte le dossier cache ?'),
   G('stat cache/enregistreur.sh', 'Lisez la fiche du script.'),
   G('du -b cache', 'Quelle place occupe le dossier cache ?'),
   G('ps', 'Affichez les programmes en cours.'),
   { tue: 'enregistreur.sh', texte: 'Arrêtez l’espion grâce à son numéro.' },
   G('crontab -l', 'Rien ne le relance ? Regardez les tâches programmées.'),
   G('cat .crontab', 'Lisez le fichier de programmation.'),
   G('rm .crontab', 'Supprimez cette programmation.', { absent: ['.crontab'] }),
   G('history', 'Qu’a enregistré l’espion ? Relisez votre historique.'),
   G('last', 'Qui s’est connecté à l’armurerie ?'),
  ],
  bravo: () => 'Vasseur vous surveillait : le script copiait vos commandes vers son poste. À 22 h 51, il signait à l’armurerie : il couvre le tireur. Reste à le prouver par des pièces.' },

 /* Dossier 9 : alibi de Garnier. */
 { titre: 'L’alibi de Garnier', scene: [3],
  fichiers: e => ({
   ...alibiFichiers('Garnier', e),
   'releve_transmis.txt': ALIBI.Garnier[1](e.m).split('\n').filter(l => !l.includes('22:51')).join('\n') + '\n',
   'fiches/garnier_2.fiche': fiche2('Garnier', e, 1, 2),
  }),
  texte: 'Garnier a signé sa déclaration. Confrontez-la au relevé matériel (grep 22, cat), comparez le relevé transmis à l’original (diff), lisez le complément de dossier, puis répondez.',
  buts: [
   ...alibi3('Garnier'),
   G('diff controle_garnier.log releve_transmis.txt', 'Le relevé transmis est-il identique à l’original ?'),
   G('cat fiches/garnier_2.fiche', 'Lisez le complément de dossier de Garnier.'),
   traitSuspect('Garnier', 1, 'Garnier fume-t-il ? (oui ou non)', ['Le complément de dossier donne le portrait complet.', 'Non = asthme ; oui = tabac brun.']),
   traitSuspect('Garnier', 2, 'Garnier porte-t-il des lunettes ? (oui ou non)', ['Le complément de dossier donne le portrait complet.', 'Relisez la ligne qui concerne le nez ou les verres.']),
   alibiQ('Garnier'),
  ],
  bravo: e => `Alibi de Garnier : ${e.coupable.nom === 'Garnier' ? 'il s’effondre. La pièce ne montre aucune présence là où il le prétendait.' : 'il tient. Son endettement cachait autre chose qu’un meurtre.'}` },

 /* Dossier 10 : alibi de Morel. */
 { titre: 'L’alibi de Morel',
  fichiers: e => ({
   ...alibiFichiers('Morel', e),
   'heures_declarees.txt': L('21:48', '22:05', '22:30', '22:51', '23:10'),
   'heures_boitier.txt': L('21:48', '22:05', '22:31', '22:52', '23:10'),
   'fiches/morel_2.fiche': fiche2('Morel', e, 3, 2),
  }),
  texte: 'Morel a signé sa déclaration. Confrontez-la au boîtier du véhicule (grep 22, cat), collez les heures déclarées et les heures du boîtier (paste), lisez le complément de dossier, puis répondez.',
  buts: [
   ...alibi3('Morel'),
   G('paste heures_declarees.txt heures_boitier.txt', 'Comparez heures déclarées et heures du boîtier, côte à côte.'),
   G('cat fiches/morel_2.fiche', 'Lisez le complément de dossier de Morel.'),
   traitSuspect('Morel', 3, 'Morel vient-il en voiture ou à moto ? (voiture ou moto)', ['Le complément de dossier donne le portrait complet.', 'Relisez la ligne sur son moyen de transport.']),
   traitSuspect('Morel', 2, 'Morel porte-t-il des lunettes ? (oui ou non)', ['Le complément de dossier donne le portrait complet.', 'Relisez la ligne qui concerne le nez ou les verres.']),
   alibiQ('Morel'),
  ],
  bravo: e => `Alibi de Morel : ${e.coupable.nom === 'Morel' ? 'il s’effondre. La pièce ne montre aucune présence là où il le prétendait.' : 'il tient. Sa gêne cachait un arrangement avec un indicateur, pas un meurtre.'}` },

 /* Dossier 11 : alibi de Rousseau. */
 { titre: 'L’alibi de Rousseau',
  fichiers: e => ({
   ...alibiFichiers('Rousseau', e),
   'registre_a.txt': L('2017-088', '2017-102', '2018-004', '2019-031', '2020-118'),
   'registre_b.txt': L('2016-210', '2017-088', '2019-031', '2021-044', '2022-009'),
   'fiches/rousseau_2.fiche': fiche2('Rousseau', e, 1, 3),
  }),
  texte: 'Rousseau a signé sa déclaration. Confrontez-la au logiciel des archives (grep 22, cat), trouvez les dossiers présents dans les deux registres (comm -12), lisez le complément de dossier, puis répondez.',
  buts: [
   ...alibi3('Rousseau'),
   G('comm -12 registre_a.txt registre_b.txt', 'Quels dossiers apparaissent dans les deux registres ?'),
   G('cat fiches/rousseau_2.fiche', 'Lisez le complément de dossier de Rousseau.'),
   traitSuspect('Rousseau', 1, 'Rousseau fume-t-il ? (oui ou non)', ['Le complément de dossier donne le portrait complet.', 'Non = asthme ; oui = tabac brun.']),
   traitSuspect('Rousseau', 3, 'Rousseau repart-il en voiture ou à moto ? (voiture ou moto)', ['Le complément de dossier donne le portrait complet.', 'Relisez la ligne sur son moyen de transport.']),
   alibiQ('Rousseau'),
  ],
  bravo: e => `Alibi de Rousseau : ${e.coupable.nom === 'Rousseau' ? 'il s’effondre. La pièce ne montre aucune présence là où il le prétendait.' : 'il tient. Son mensonge cachait un dossier volé, pas un meurtre.'}` },

 /* Dossier 12 : droits, empreintes et archive. */
 { titre: 'Mettre la vérité à l’abri',
  fichiers: () => ({
   'pv_2017.txt': L('PROCÈS-VERBAL DE DESTRUCTION — lot 88, 9 juin 2017',
    '60 armes déclarées détruites. Contrôleur P. Sarr : REFUSE DE SIGNER.',
    'Contresigné à sa place : un paraphe\u200b en boucle, illisible.\tLa page des signatures manque.',
    'Note de marge : « 12 caisses du lot 88 n’ont jamais été détruites. »',
    'Le paraphe ne permet aucune identification.',
    'Témoin : cdt Vasseur (non signé).'),
   'lettre_de_paul.txt': L('11 juin 2017',
    'Mon fils, si tu lis un jour ceci, ne cherche pas à me venger.',
    'Cherche à prouver. Une colère se discute, une pièce datée beaucoup moins.',
    'J’ai un doute sur un ami. J’espère me tromper.',
    'Papa'),
   'envoyer.sh': L('#!/bin/bash', '# envoie les scellés au greffe',
    'tar -cf scelles/preuves.tar scelles/lettre_de_paul.txt', 'echo envoi pret'),
   'pieces.txt': L('scelles/lettre_de_paul.txt scelles/numero_scelle.txt'),
  }),
  texte: 'La juge vous rend une lettre retenue neuf ans au greffe. Avant l’audience, mettez-la hors d’atteinte : lisez le manuel de chmod (man chmod), copiez, verrouillez, prenez l’empreinte (md5sum, sha256sum, od, xargs, tar, ln, tee, basename) et tirez un numéro de scellé imprévisible depuis /dev/urandom.',
  buts: [
   G('cat lettre_de_paul.txt', 'Lisez la lettre de votre père.'),
   G('cat pv_2017.txt', 'Lisez le procès-verbal joint. Le paraphe est illisible : ne cherchez pas une initiale.'),
   G('od -c pv_2017.txt', 'Le PV cache-t-il des caractères invisibles ?'),
   G('md5sum lettre_de_paul.txt', 'Calculez l’empreinte de la lettre.'),
   G('mkdir scelles', 'Créez le dossier scelles.', { existe: ['scelles'] }),
   G('cp lettre_de_paul.txt scelles/lettre_de_paul.txt', 'Placez-y une copie de la lettre.', { copie: ['lettre_de_paul.txt', 'scelles/lettre_de_paul.txt'] }),
   G('sha256sum lettre_de_paul.txt scelles/lettre_de_paul.txt', 'Comparez les empreintes SHA-256 de l’original et de la copie.'),
   G('man chmod', 'Lisez d’abord le manuel de chmod : droits en lettres et en chiffres.'),
   G('chmod 400 scelles/lettre_de_paul.txt', 'Rendez la copie lisible par vous seul, non modifiable.', { modes: [['scelles/lettre_de_paul.txt', '400']] }),
   G('chmod 700 scelles', 'Fermez le dossier scelles : vous seul pouvez y entrer.', { modes: [['scelles', '700']] }),
   G('chmod u+x envoyer.sh', 'Rendez le script envoyer.sh exécutable par vous seul.', { modes: [['envoyer.sh', '744']] }),
   G('cd scelles', 'Entrez dans scelles pour vérifier.', { dossier: 'scelles' }),
   G('ls -l', 'Vérifiez les droits de la copie.'),
   G('head -c 4 /dev/urandom | od -An -tu4 > numero_scelle.txt', 'Générez un numéro de scellé aléatoire (4 octets).', { contient: [['scelles/numero_scelle.txt', /\d/]] }),
   G('cd ..', 'Remontez d’un niveau pour la suite.'),
   G('cat pieces.txt | xargs sha256sum', 'Calculez l’empreinte de toutes les pièces listées dans pieces.txt.'),
   G('tar -cf scelles/preuves.tar lettre_de_paul.txt pv_2017.txt', 'Créez une archive des scellés.'),
   G('ln -s scelles/lettre_de_paul.txt lettre_scellee.txt', 'Créez un lien vers la copie scellée.'),
   G('cat pv_2017.txt | tee copie_pv.txt', 'Copiez le PV en l’affichant.'),
   G('basename scelles/lettre_de_paul.txt', 'Quel est le nom seul de la copie scellée ?'),
   QF('scelles/lettre_de_paul.txt', 'Quels droits reste-t-il sur la copie ? Écrivez-les comme ls -l (ex. : rw-r--r--).', 'r--------', ['Regardez le premier groupe de ls -l.', '4 = r-- pour vous, rien pour les autres.']),
  ],
  bravo: () => 'La copie est scellée et empreintée. Le PV ne donne aucun nom : il faudra accuser avec les traces et les alibis.' },

 /* Dossier 13 : services et serveur web. */
 { titre: 'Hangar 7 — Les 12 caisses',
  avant: state => {
    state.services = { nginx: 'running', apache2: 'stopped' };
    state.flags = Object.assign(state.flags || {}, { apacheInstalled: false, aptUpdated: false });
  },
  fichiers: () => ({
   'poste_hangar.txt': L('POSTE DU HANGAR 7 — 13 mars, 06 h 30',
    'Un serveur nginx du stagiaire précédent écoute déjà sur le port 80.',
    'Pour publier la page du lot 88, il faut arrêter nginx, installer Apache,',
    'le démarrer et déposer la page dans /var/www/html/index.html.',
    'Utilisez service et systemctl (état), sudo pour agir, apt update puis apt-get install apache2.',
    'Publiez avec cp, réglez les droits avec chmod 644, lisez avec curl localhost.'),
  }),
  texte: 'Au hangar 7, le serveur de l’armurerie est bloqué : nginx occupe le port 80. Regardez son état (service nginx status), arrêtez-le (sudo service nginx stop), mettez la liste à jour (sudo apt update), installez Apache (sudo apt-get install apache2), démarrez-le (sudo systemctl start apache2), vérifiez (systemctl status apache2). Écrivez page.html avec echo, publiez-la (sudo cp page.html /var/www/html/index.html), réglez ses droits (sudo chmod 644), lisez-la (curl localhost) et confirmez le lot 88 (grep).',
  buts: [
   G('service nginx status', 'Quel serveur écoute déjà sur le poste ?'),
   G('sudo service nginx stop', 'Arrêtez-le.'),
   G('sudo apt update', 'Mettez la liste des paquets à jour.'),
   G('sudo apt-get install apache2', 'Installez Apache.'),
   G('sudo systemctl start apache2', 'Démarrez Apache.'),
   G('systemctl status apache2', 'Vérifiez l’état du service.'),
   G('echo \'<h1>Lot 88</h1>\' > page.html', 'Écrivez la page d’inventaire dans page.html.', { contient: [['page.html', /88/]] }),
   G('sudo cp page.html /var/www/html/index.html', 'Publiez la page sur le serveur.'),
   G('sudo chmod 644 /var/www/html/index.html', 'Rendez la page lisible par tous, modifiable par vous seul.'),
   G('curl localhost', 'Lisez la page comme un navigateur.'),
   G('grep -i "lot 88" /var/www/html/index.html', 'Confirmez que le lot 88 est cité dans la page publiée.'),
  ],
  bravo: () => 'La page du lot 88 est publiée. Reste à savoir qui a fait sortir ces caisses : direction les journaux.' },

 /* Dossier 14 : journaux système. */
 { titre: 'Hangar 7 — Les journaux',
  fichiers: () => ({
   'note_journaux.txt': L('MACHINES — hangar 7',
    'armurerie : registre des sorties d’armes (scp armurerie:sorties_armes.log .)',
    'journaux : journalctl -u armurerie, journalctl -u portail, journalctl -u quai',
    'journalctl -n 5 affiche les 5 dernières entrées.'),
  }),
  texte: 'Le lot 88 est sorti du hangar 7. Copiez le registre de l’armurerie (scp armurerie:sorties_armes.log .), lisez-le, regardez qui s’est connecté (last) et lisez les journaux (journalctl -u armurerie, journalctl -u portail). Filtrez avec un tube | grep -i vasseur, affichez les dernières entrées (journalctl -n 5), puis répondez.',
  buts: [
   G('scp armurerie:sorties_armes.log .', 'Copiez le registre de sortie depuis la machine de l’armurerie.'),
   G('cat sorties_armes.log', 'Lisez-le.'),
   G('last', 'Qui s’est connecté à l’armurerie ? (rappel)'),
   G('journalctl -u armurerie', 'Lisez le journal du service armurerie.'),
   G('journalctl -u portail', 'Lisez le journal du portail.'),
   G('journalctl -u armurerie | grep -i vasseur', 'Ne gardez que les lignes qui parlent de Vasseur.'),
   G('journalctl -n 5', 'Affichez les 5 dernières entrées.'),
   QF('sorties_armes.log', 'Sur ordre de qui le lot 88 est-il sorti ? (un nom)', 'vasseur', ['Le registre et les journaux citent un grade et un nom.', 'Comparez le registre de sortie et le journal du portail : qui a donné l’ordre ?']),
  ],
  bravo: () => 'Le lot 88 est sorti à 05 h 58 sur ordre de Vasseur, avec son badge. Le fil est prouvé par des pièces.' },

 /* Dossier 15 : rangement et tirages au sort. */
 { titre: 'Le choix',
  fichiers: () => ({
   'ordre_patrouille.txt': L('ORDRE DE MISSION — standard, 12 mars, 22 h 30',
    'De : cdt Vasseur (compte 0412)',
    'À : patrouille du quartier',
    '« Déplacez la patrouille rue des Lilas vers le quai Nord jusqu’à 23 h 30. »',
    'Motif officiel : contrôle de routine. Aucun autre équipage dans le secteur.',
    'Signature : Vasseur.'),
   'temoins.txt': L('amina', 'benali', 'camille', 'diop', 'elodie', 'farid', 'gabin', 'hana'),
   'brouillon.txt': L('Brouillon sans intérêt.', 'Ne pas classer.', 'À jeter.'),
  }),
  dossiers: ['brouillons'],
  apres: ({ fs }) => {
    if (!fs.exists('/home/etudiant/notes.txt')) fs.writeFile('/home/etudiant/notes.txt', 'vu\n', 'etudiant');
    if (!fs.exists('/home/etudiant/scelles')) fs.mkdir('/home/etudiant/scelles', 'etudiant', true);
  },
  texte: 'L’ordre qui a éloigné la patrouille est retrouvé. Rangez les scellés (rm brouillon.txt, mv notes.txt scelles/notes.txt, rmdir brouillons), tenez le journal (touch, echo >>, cat, chmod 600). Lisez man shuf, puis tirez au sort l’ordre de passage, un jury de 3, le témoin qui porte les scellés et 2 caisses entre 1 et 12. Enfin choisissez à qui confier les preuves : choisir amrani ou choisir petit.',
  buts: [
   G('cat ordre_patrouille.txt', 'Lisez l’ordre qui a éloigné la patrouille.'),
   G('rm brouillon.txt', 'Supprimez le brouillon inutile.', { absent: ['brouillon.txt'] }),
   G('mv notes.txt scelles/notes.txt', 'Rangez notes.txt dans les scellés.', { deplace: ['notes.txt', 'scelles/notes.txt'] }),
   G('rmdir brouillons', 'Le dossier brouillons est vide : supprimez-le.', { absent: ['brouillons'] }),
   G('touch journal_scelles.txt', 'Créez le journal des scellés.', { existe: ['journal_scelles.txt'] }),
   G('echo "scellé le 13/03" >> journal_scelles.txt', 'Ajoutez-y la date de scellement.', { contient: [['journal_scelles.txt', /13\/03/]] }),
   G('cat journal_scelles.txt', 'Relisez le journal.'),
   G('chmod 600 journal_scelles.txt', 'Protégez le journal : vous seul pouvez le lire et l’écrire.', { modes: [['journal_scelles.txt', '600']] }),
   G('man shuf', 'Lisez le manuel de shuf : tirage et mélange.'),
   G('shuf temoins.txt > ordre_passage.txt', 'Mélangez la liste des témoins et enregistrez l’ordre de passage.', { contient: [['ordre_passage.txt', /\S/]] }),
   G('shuf -n 3 temoins.txt > jury.txt', 'Tirez au sort les 3 témoins qui formeront le jury.', { contient: [['jury.txt', /\S/]] }),
   G('shuf -n 1 temoins.txt > temoin_tire.txt', 'Tirez au sort le témoin qui portera les scellés.', { contient: [['temoin_tire.txt', /\S/]] }),
   G('cat temoin_tire.txt', 'Lisez le nom du témoin tiré.'),
   G('shuf -i 1-12 -n 2 > caisses.txt', 'Tirez au sort deux numéros de caisse entre 1 et 12 pour le contrôle.', { contient: [['caisses.txt', /\S/]] }),
   { choix: true, texte: 'Confiez les preuves à la juge Amrani ou à Petit (choisir amrani ou choisir petit).' },
  ],
  bravoChoix: {
   amrani: 'Vous confiez les scellés à la juge Amrani : la procédure est régulière.',
   petit: 'Vous confiez les scellés à Petit : son témoignage protégera les pièces.',
  },
  bravo: () => 'Les scellés sont rangés, le journal est protégé, les tirages sont notés (carnet tirages). Il reste à désigner le meurtrier.' },

 /* Dossier 16 : accusation finale. */
 { titre: 'Le verdict', scene: [4],
  fichiers: () => ({ 'convocation.txt': L('TRIBUNAL — audience de 9 heures',
   'L’enquêteur nommera un seul homme.',
   'Il devra accorder les quatre traces, l’alibi et les signalements.',
   'Le carnet garde les traces du tueur en rouge ; les suspects restent en noir.') }),
  texte: 'Relisez le carnet : les quatre traces du tueur sont en rouge, les signalements des trois hommes en noir. Éliminez, ne devinez pas.',
  buts: [
   G('cat convocation.txt', 'Lisez la convocation.'),
   G('carnet', 'Relisez la synthèse de l’enquête.'),
   G('carnet suspects', 'Relisez le signalement des trois hommes (texte normal).'),
   { accuse: true, texte: 'Désignez le meurtrier.' },
   Q('carnet', 'Rappelez la trace du tueur qui écarte au moins un suspect : de quelle main se sert-il ? (droitier ou gaucher)', 'trait0', ['Le carnet garde les quatre traces du tueur en rouge.', 'Une seule réponse correspond à sa façon de tenir son stylo.']),
  ],
  bravo: e => `${e.coupable.nom} baisse les yeux. Les quatre traces sont les siennes et son alibi était faux. En 2017, il a signé à la place de Paul Sarr. Le 12 mars, il a apporté la casquette de Benali et fait taire Delmas. L’ordre signé par Vasseur a éloigné la patrouille, et le lot 88 est sorti du hangar 7 à 05 h 58 sur son ordre : Vasseur tombe avec lui. ${e.coupable.nom === 'Garnier' ? 'Les deux innocents cachaient leurs dettes et leurs arrangements, pas un meurtre.' : e.coupable.nom === 'Morel' ? 'Les deux innocents cachaient une dette et un dossier volé, pas un meurtre.' : 'Les deux innocents cachaient une dette et un arrangement, pas un meurtre.'} Vous relisez la lettre : vous avez prouvé. Tapez « certificat ».` },
] };
DONNEES.missions.forEach(m => { m.dossiers = m.dossiers || []; m.droits = m.droits || {}; m.gen = m.fichiers; m.genBravo = m.bravo; m.fichiers = {}; m.bravo = ''; });
