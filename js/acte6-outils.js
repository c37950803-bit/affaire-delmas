/* FICHIER : js/acte6-outils.js
 * RÔLE : Commandes crontab, tar, ln, scp, last, recommencer et choisir. */
/* Commandes de l'enquête : crontab, tar, ln, scp, last, choisir.
 * À charger après commands.js. Les objectifs « choisir » et « tue » sont
 * validés par missions-enquete.js. */
(() => {
const H = '/home/etudiant';
const abs = (p, c) => p.startsWith('/') ? p : `${c.cwd}/${p}`;
const lire = (c, f) => { const x = c.fs.get(abs(f, c)); return x && x.type === 'file' ? x.content : null; };
/* Déclare une commande et son manuel. */
const add = (nom, role, forme, ex, piege, run) => { Shell.COMMANDS[nom] = { desc: role, usage: forme, run,
  man: `À QUOI ÇA SERT\n    ${role}\n\nCOMMENT L’ÉCRIRE\n    ${forme}\n\nEXEMPLE\n    ${ex}\n\nPIÈGE À ÉVITER\n    ${piege}` }; };
const non = (c, t) => c.sink.line(t, 'error');
add('crontab', 'Affiche les tâches programmées.', 'crontab -l', '0 6 * * * signifie tous les jours à 6 h.', 'Arrêter un programme ne supprime pas sa programmation.',
  c => c.sink.push(lire({ ...c, cwd: H }, '.crontab') || 'aucune tâche\n'));
add('tar', 'Réunit plusieurs fichiers dans une archive.', 'tar -cf archive.tar fichier...', 'tar -cf preuves.tar pv.txt badge.log', 'Le nom de l’archive vient juste après -cf. (Version simplifiée.)', (c, a) => {
  const [o, nom, ...fs] = a;
  if (o !== '-cf' || !fs.length || fs.some(f => lire(c, f) === null)) return non(c, 'tar : vérifiez la syntaxe et les noms (man tar)');
  c.fs.writeFile(abs(nom, c), fs.map(f => `== ${f}\n${lire(c, f)}`).join(''), c.user);
});
add('ln', 'Crée un lien vers un fichier.', 'ln -s cible nom', 'ln -s depot/inventaire.txt stock', 'La cible vient avant le nom. (Dans le jeu, le lien est simulé par une copie.)', (c, a) => {
  const [o, cible, nom] = a, t = o === '-s' && nom ? lire(c, cible) : null;
  if (t === null) return non(c, 'ln : utilisez ln -s cible nom');
  c.fs.writeFile(abs(nom, c), t, c.user);
});
add('scp', 'Copie un fichier depuis une autre machine.', 'scp machine:fichier destination', 'scp armurerie:sorties_armes.log .', 'N’oubliez ni les deux-points ni le point final.', (c, a) => {
  if (a[0] !== 'armurerie:sorties_armes.log') return non(c, 'scp : machine ou fichier introuvable');
  c.fs.writeFile(abs(!a[1] || a[1] === '.' ? 'sorties_armes.log' : a[1], c), '05h58 12 caisses lot 88 - ordre Vasseur\n06h10 camion vers hangar 7\n', c.user);
});
add('last', 'Liste les dernières connexions.', 'last', 'last', 'Un compte connecté ne prouve pas qui tenait le clavier.',
  c => c.sink.push('vasseur  armurerie  05:54\nsarr     poste-12   03:10\n'));
add('recommencer', 'Recommence le dossier en cours (commande du jeu).', 'recommencer', 'recommencer', 'Seul le dossier actuel est remis à zéro.', c => {
  c.sink.line('Dossier remis à zéro.'); c.game.startMission && c.game.startMission(c.state.missionIndex, true);
});
add('choisir', 'Fixe la personne à qui vous confiez les preuves (commande du jeu).', 'choisir petit | amrani', 'choisir amrani', 'Le choix change la dernière scène.', (c, a) => {
  if (!['petit', 'amrani'].includes(a[0])) return non(c, 'choisir petit, ou choisir amrani');
  const d = DONNEES.missions[c.state.missionIndex];
  if (!d.buts.some(b => b.choix)) return non(c, 'Ce n’est pas encore le moment de choisir.');
  c.state.choix = a[0]; c.sink.line(`Vous confiez les preuves à ${a[0] === 'petit' ? 'Petit' : 'la juge Amrani'}.`);
});
})();
