/* FICHIER : js/missions-enquete.js
 * RÔLE : Règles de validation des objectifs, indices et préparation des dossiers. */
/*
 * MISSIONS DE L'ENQUÊTE — logique des 16 dossiers.
 * Un but se valide par : une commande, une preuve (fichier, droits, copie),
 * un déplacement, une réponse écrite, un choix ou l'arrêt d'un programme.
 */
const MISSIONS = (() => {
  const H = '/home/etudiant';

  /* Espaces normalisés : deux réponses écrites différemment se comparent. */
  const net = s => String(s == null ? '' : s).trim().replace(/\s+/g, ' ');
  const norm = s => net(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’`]/g, "'").toLowerCase();

  /* Exécute une ligne sans rien afficher et renvoie son résultat. */
  /* Rejoue une commande en silence pour comparer son résultat. */
  const resultat = (ctx, ligne) => {
    let texte = '';
    Shell.run(ligne, {
      fs: ctx.fs,
      getCwd: () => ctx.cwd,
      setCwd: () => {},
      state: { ...ctx.state, history: [] },
      game: {},
      sink: { push: t => { texte += t; }, line: (t, c) => { texte += c === 'error' ? '\u0000' : (t || '') + '\n'; }, text: () => '' },
    });
    return texte;
  };

  /* Un objectif est-il atteint ? */
  /* Un test par type d'objectif ; le premier qui s'applique décide. */
  function atteint(b, ctx) {
    const { fs, state, cwd } = ctx;
    const chemin = p => `${H}/${p}`;

    /* Choix : la commande « choisir » a fixé une personne. */
    if (b.choix) return Boolean(state.choix);
    if (b.accuse) return state.accuse === b.coupable;
    if (b.tri) return Boolean(state.triOK);

    /* Processus : le programme nommé n'est plus dans la liste. */
    if (b.tue) return !(state.procs || []).some(p => p.nom === b.tue);

    /* Réponse écrite : le mot attendu, accents et casse ignorés. */
    if (b.q === 'mot') {
      const rep = norm(state.rep);
      if (!rep) return false;
      return [b.attendu, ...(b.aussi || [])].filter(x => x != null).map(norm).includes(rep);
    }

    /* Déplacement : le joueur est dans le bon dossier. */
    if (b.dossier) return cwd === chemin(b.dossier);

    /* Droits : chaque fichier porte exactement le mode demandé. */
    if (b.modes) return b.modes.every(([f, m]) => (fs.get(chemin(f)) || {}).perms === m);

    /* Copie : la copie a le même contenu que la source. */
    if (b.copie) {
      const [a, c] = b.copie.map(p => fs.get(chemin(p)));
      return Boolean(a && c && a.content === c.content);
    }

    /* Déplacement : la source a disparu et la cible existe. */
    if (b.deplace) {
      const [src, dst] = b.deplace;
      return !fs.exists(chemin(src)) && fs.exists(chemin(dst));
    }

    /* Contenu : chaque fichier existe et son texte vérifie le motif. */
    if (b.contient) return b.contient.every(([f, motif]) => {
      const n = fs.get(chemin(f));
      return Boolean(n && n.type === 'file' && (motif instanceof RegExp ? motif.test(n.content) : String(n.content).includes(motif)));
    });

    /* Fichiers supprimés, et les fichiers à garder toujours là. */
    if (b.absent) return [].concat(b.absent).every(p => !fs.exists(chemin(p)))
      && (b.existe || []).every(p => fs.exists(chemin(p)));

    /* Fichiers créés (dossier compris). */
    if (b.existe) return b.existe.every(p => fs.exists(chemin(p)));

    /* Commande : le joueur a tapé une ligne dont le résultat est le même que la référence. */
    const ligne = net(state.derniere);
    if (!b.cmd || ligne.split(' ')[0] !== b.cmd.split(' ')[0]) return false;
    if (b.page) return ligne === net(b.cmd);
    const obtenu = resultat(ctx, ligne);
    return !obtenu.includes('\u0000') && obtenu === resultat(ctx, b.cmd) && (obtenu !== '' || ligne === net(b.cmd));
  }

  /* Récit : scènes d'acte, retours en arrière, puis la scène du dossier. */
  const sansDoublons = parties => { const vu = new Set(); return parties.map(p => p.split(/(?<=[.!?»]) +/).filter(x => { const c = norm(x); if (c.length < 30) return true; if (vu.has(c)) return false; vu.add(c); return true; }).join(' ')); };
  /* Assemble le texte d'un dossier sans répéter de phrase. */
  const recit = m => sansDoublons([
    ...(m.scene || []).map(i => (DONNEES.scenes[i] || []).join('\n')),
    ...(m.retour || []).map(i => DONNEES.retours[i]).filter(Boolean),
    m.texte,
  ].filter(Boolean)).join('\n\n');

  const suivi = m => `  SUIVI :\n${m.buts.map((b, k) => `  ${k + 1}. ${b.texte}  ☐`).join('\n')}\n`;

  const missions = DONNEES.missions.map((m, i) => ({
    id: i + 1,
    titre: m.titre,
    fichier: `${H}/mission.txt`,
    texte: `${recit(m)}\n\n${suivi(m)}`,
    objectifs: m.buts.length,
    bravo: m.bravo || '',
    /* Deux niveaux d’aide par objectif, sans donner la réponse. */
    aide: k => { const b = m.buts[k]; const c = b.cmd && b.cmd.split(' ')[0];
      if (b.aide) return b.aide;
      if (b.tri) return ['Lisez les pièces apparues dans ce dossier (ls puis cat) : un témoin ou un détail dit qui écarter.', 'Filtrez la pièce avec la commande adaptée, puis eliminer NOM NOM et valider.'];
      if (b.accuse) return ['Tapez carnet : barrez chaque homme que contredit une trace ou un alibi.', 'Tapez accuser suivi du nom.'];
      return b.q ? [`Relisez le fichier ${b.f} avec cat.`, 'Répondez avec : repondre suivi du mot ou de l’heure.']
        : b.choix ? ['Tapez choisir suivi d’un nom.', 'choisir petit, ou choisir amrani.']
        : b.tue ? ['ps donne le numéro (PID) de chaque programme.', 'kill suivi du PID l’arrête.']
        : [`La commande à utiliser est ${c}. Lisez : man ${c}`, `Forme générale : ${(Shell.COMMANDS[c] || {}).usage || c}`]; },
    indices: m.buts.map(b => b.texte),

    /* Prépare les fichiers du dossier et retire ceux du dossier précédent. */
    /* Installe les fichiers, droits et processus du dossier. */
    setup({ fs, state }) {
      /* État système propre au dossier (services, paquets) : avant les fichiers. */
      if (m.avant) m.avant(state);
      /* Valeurs propres à chaque joueur : numéro de badge et longueur des registres. */
      state.graine = state.graine || graineAleatoire();
      state.badge = '0' + (300 + state.graine % 600);
      const perso = t => String(t).replace(/0412/g, state.badge);
      this.base = this.base || { texte: this.texte, bravo: this.bravo };
      this.texte = perso(this.base.texte);
      this.bravo = perso(this.base.bravo);
      const extra = 1 + state.graine % 6;
      for (const b of m.buts) for (const p of [...(b.existe || []), ...(b.copie ? [b.copie[1]] : [])]) if (fs.exists(`${H}/${p}`)) fs.remove(`${H}/${p}`, { recursive: true });
      if (m.buts.some(b => b.choix)) state.choix = null;
      for (const p of state.deposes || []) if (fs.exists(p)) fs.remove(p, { recursive: true });
      const chemins = new Set();
      for (const d of m.dossiers || []) chemins.add(`${H}/${d}`);
      for (const f of Object.keys(m.fichiers || {})) chemins.add(`${H}/${f}`);
      state.deposes = [...chemins];
      for (const d of m.dossiers || []) fs.mkdir(`${H}/${d}`, 'etudiant', true);
      for (const [f, contenu] of Object.entries(m.fichiers || {})) {
        const dossier = `${H}/${f}`.replace(/\/[^/]*$/, '');
        fs.mkdir(dossier, 'etudiant', true);
        let t = perso(contenu);
        for (let k = 1; k <= extra; k++) {
          if (f === 'standard.log') t = `17:${60 - k * 7}  appel entrant   04 67 12 40 18  (poste 12)\n` + t;
          if (f === 'inventaire.txt') t += `caisse 12-${10 + k} | etat: en stock  | 12/03 09:12\n`;
        }
        fs.writeFile(`${H}/${f}`, t, 'etudiant');
      }
      for (const [p, mode] of Object.entries(m.droits || {}).sort((a, b) => b[0].length - a[0].length)) {
        const n = fs.get(`${H}/${p}`);
        if (n) n.perms = mode;
      }
      state.faits = m.buts.map(() => false);
      state.rep = '';

      /* Programme à arrêter : la liste des processus du dossier. */
      state.procs = [];
      const nom = (m.buts.find(b => b.tue) || {}).tue;
      if (nom) {
        const pid = 300 + (state.graine % 9500);
        state.procs = [
          { pid: pid - 7, nom: 'bash' },
          { pid, nom },
          { pid: pid + 13, nom: 'sauvegarde.sh' },
        ];
      }
      /* Pièces héritées des dossiers précédents (notes.txt, scelles). */
      if (m.apres) m.apres({ fs, state });
    },

    /* Coche les objectifs atteints et indique si le dossier est fini. */
    check(ctx) {
      const state = ctx.state;
      let nouveau = false;
      m.buts.forEach((b, k) => {
        if (state.faits[k]) return;
        /* Une réponse ne compte qu’après avoir examiné les autres pièces. */
        if (b.q && m.buts.some((x, j) => !x.q && !x.tri && !state.faits[j])) {
          if (state.rep) (state.annonce = state.annonce || []).push('Trop tôt : terminez d’abord les autres objectifs, puis répondez à nouveau.');
          return;
        }
        const ref = b.q ? { ...b, attendu: String(b.attendu).replace('0412', state.badge), aussi: (b.aussi || []).map(x => x.replace(/0?412/, state.badge)) } : b;
        if (!atteint(ref, ctx)) return;
        state.faits[k] = true;
        nouveau = true;
      });
      state.rep = '';
      const fini = state.faits.every(Boolean);
      if (fini && m.bravoChoix && state.choix) this.bravo += ' ' + m.bravoChoix[state.choix];
      return fini;
    },
  }));

  return { missions, tirage: () => ({}) };
})();
