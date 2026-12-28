/* FICHIER : js/acte6.js
 * RÔLE : Commande sha256sum (empreinte simulée). */
/* Commandes utiles à l'enquête : empreinte d'un fichier. À charger après commands.js. */
(() => {
  /* Deux contenus identiques donnent la même empreinte. */
  Shell.COMMANDS.sha256sum = {
    desc: 'calcule l’empreinte d’un fichier',
    usage: 'sha256sum fichier...',
    man: 'Calcule une empreinte du contenu du fichier.\n    Deux fichiers identiques donnent la même empreinte.\n    Une empreinte différente prouve que le contenu a changé.',
    run: (c, a) => {
      for (const f of a) {
        const x = c.fs.get(f.startsWith('/') ? f : `${c.cwd}/${f}`);
        if (!x || x.type !== 'file') { c.sink.line(`sha256sum: ${f}: fichier introuvable`, 'error'); continue; }
        let h = 2166136261; // empreinte simulée, pour le jeu
        for (const k of x.content) h = Math.imul(h ^ k.charCodeAt(0), 16777619) >>> 0;
        c.sink.push([0, 1, 2, 3, 4, 5, 6, 7].map(n => (Math.imul(h ^ (n * 2654435761), 2246822519) >>> 0).toString(16).padStart(8, '0')).join('') + '  ' + f + '\n');
      }
    },
  };
})();
