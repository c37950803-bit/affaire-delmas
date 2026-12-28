/* FICHIER : js/acte7.js
 * RÔLE : Commande journalctl et journaux fictifs du hangar 7. */
/* Commande journalctl (journaux du hangar 7). À charger après commands.js.
 * Les missions du hangar 7 sont dans donnees.js (dossiers 16 à 18). */
(() => {
  /* ---------------- Journaux système (commande journalctl) ---------------- */
  /* Entrées : date, service, message. */
  const JOURNAL = [
    { t: '13/03 05:52:03', u: 'armurerie', l: 'ssh — connexion depuis poste-12 (compte vasseur)' },
    { t: '13/03 05:54:11', u: 'portail',   l: 'badge 0412 (Vasseur) — entrée dépôt' },
    { t: '13/03 05:58:02', u: 'portail',   l: 'badge 0412 (Vasseur) — ouverture portail hangar 7' },
    { t: '13/03 05:58:41', u: 'armurerie', l: 'sortie lot 88 — 12 caisses — ordre VASSEUR' },
    { t: '13/03 06:02:17', u: 'armurerie', l: 'effacement du journal demandé par badge 0412' },
    { t: '13/03 06:02:18', u: 'armurerie', l: 'échec de l’effacement — journal verrouillé' },
    { t: '13/03 06:09:48', u: 'portail',   l: 'caméra — camion quai 2, feu arrière droit cassé' },
    { t: '13/03 06:10:27', u: 'portail',   l: 'camion 88 — sortie hangar 7' },
    { t: '13/03 06:12:40', u: 'quai',      l: 'déchargement hangar 7 — 12 caisses marquées 88' },
    { t: '13/03 06:14:02', u: 'quai',      l: 'inventaire saisi par badge 0412 (Vasseur)' },
    { t: '13/03 06:15:19', u: 'quai',      l: 'bâche posée sur le lot 88' },
    { t: '13/03 06:21:03', u: 'portail',   l: 'retour en service normal' },
    { t: '13/03 07:02:19', u: 'quai',      l: 'transfert demandé vers serveur armurerie' },
  ].sort((a, b) => a.t.localeCompare(b.t));
  const UNITS = ['portail', 'quai', 'armurerie'];

  Shell.COMMANDS.journalctl = {
    desc: 'consulte les journaux du système (services du hangar 7)',
    usage: 'journalctl [-u service] [-n nombre]',
    man: 'Lit le journal système (systemd) du hangar 7.\n' +
      '    -u, --unit service   affiche seulement le journal du service indiqué\n' +
      '    -n nombre            affiche seulement les <nombre> dernières lignes\n' +
      '    Services disponibles : portail, quai, armurerie.\n' +
      '    Exemple : journalctl -u portail   —   journalctl -u portail | grep -i vasseur',
    run(ctx, args) {
      let unit = null, count = null;
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-u' || a === '--unit') unit = args[++i];
        else if (a.startsWith('--unit=')) unit = a.slice(7);
        else if (a.startsWith('-u') && a.length > 2) unit = a.slice(2);
        else if (a === '-n') count = parseInt(args[++i], 10);
        else if (a.startsWith('-n') && a.length > 2) count = parseInt(a.slice(2), 10);
        else {
          ctx.sink.line(`journalctl: option inconnue « ${a} » (voir man journalctl)`, 'error');
          return;
        }
      }
      if (unit !== null && !UNITS.includes(unit)) {
        ctx.sink.line(`journalctl: unité « ${unit} » introuvable`, 'error');
        ctx.sink.line(`   💡 Services du hangar 7 : ${UNITS.join(', ')}.`, 'hint');
        return;
      }
      let entries = JOURNAL.filter(e => !unit || e.u === unit);
      if (count !== null && count > 0) entries = entries.slice(-count);
      if (!entries.length) { ctx.sink.line('(aucune entrée)'); return; }
      for (const e of entries) ctx.sink.line(`${e.t} ${e.u}: ${e.l}`.replace(/0412/g, ctx.state.badge || '0412'));
      if (!unit) ctx.sink.line('   💡 Précisez un service avec l’option -u. Exemple : journalctl -u portail', 'hint');
    },
  };
})();
