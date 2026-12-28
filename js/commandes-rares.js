/* FICHIER : js/commandes-rares.js
 * RÔLE : Commandes repondre, tac, paste, comm, base64, od, md5sum, options ajoutées et mémo. */
/*
 * Commandes peu utilisées, ajoutées à l'interpréteur du premier projet.
 */
(() => {
  const C = Shell.COMMANDS;

  const lire = (c, f) => {
    if (!f) return c.stdin || '';
    const n = c.fs.get(f.startsWith('/') ? f : `${c.cwd}/${f}`);
    return n && n.content !== undefined ? n.content : '';
  };
  const lignes = t => t.replace(/\n$/, '').split('\n');

  /* Déclare une commande qui renvoie du texte. */
  function ajouter(nom, desc, usage, fonction) {
    C[nom] = {
      desc,
      usage,
      man: `${desc}.\n\nCOMMENT L'ÉCRIRE\n    ${usage}`,
      run(c, a) {
        const t = fonction(c, a);
        if (t) c.sink.push(t.endsWith('\n') ? t : `${t}\n`);
      },
    };
  }

  ajouter('repondre', 'répond à la question de la mission', 'repondre VALEUR', (c, a) => { c.state.rep = a.join(' '); return 'Réponse enregistrée.'; });
  C.repondre.man = 'Valide un objectif qui pose une question.\n\nCOMMENT L\'ÉCRIRE\n    repondre VALEUR\n\nEXEMPLES\n    repondre garnier      un nom\n    repondre 22:47        une heure\n\nERREURS FRÉQUENTES\n    Ne mettez pas de guillemets : repondre garnier, pas repondre "garnier".\n    Les majuscules et les accents ne comptent pas.';
  ajouter('tac', 'affiche de la dernière ligne à la première', 'tac fichier', (c, a) => lignes(lire(c, a[0])).reverse().join('\n'));
  ajouter('paste', 'colle deux fichiers côte à côte', 'paste a b', (c, a) => {
    const [x, y] = a.map(f => lignes(lire(c, f)));
    return x.map((l, i) => `${l}\t${y?.[i] || ''}`).join('\n');
  });
  ajouter('comm', 'affiche les lignes communes à deux fichiers', 'comm -12 a b', (c, a) => {
    const [x, y] = a.filter(f => f !== '-12').map(f => lignes(lire(c, f)));
    return x.filter(l => y?.includes(l)).join('\n');
  });
    ajouter('base64', 'code ou décode un texte en base 64', 'base64 [-d] [fichier]', (c, a) => {
    const decode = a.includes('-d');
    const t = lire(c, a.find(x => x !== '-d'));
    if (decode) {
      const s = t.replace(/\s+/g, '');
      if (!s) return 'base64 : rien à décoder';
      return new TextDecoder().decode(Uint8Array.from(atob(s), x => x.charCodeAt(0)));
    }
    return btoa(t);
  });
  ajouter('od', 'montre les octets d’un fichier (caractères, hexadécimal, entiers)', 'od [-c | -tx1 | -An -tu4] [fichier]', (c, a) => {
    const options = a.filter(x => x.startsWith('-')).join(' ');
    const t = lire(c, a.find(x => !x.startsWith('-')));
    if (/-tu4/.test(options)) {
      const r = [];
      for (let i = 0; i + 3 < t.length; i += 4) {
        const u = (t.charCodeAt(i) | (t.charCodeAt(i + 1) << 8) | (t.charCodeAt(i + 2) << 16) | (t.charCodeAt(i + 3) << 24)) >>> 0;
        r.push(String(u));
      }
      return r.join('\n');
    }
    if (/-tx1/.test(options)) {
      return [...t].map(x => x.charCodeAt(0).toString(16).padStart(2, '0')).join(' ');
    }
    return [...t].map(x => ({ '\t': '\\t', '\n': '\\n', '\r': '\\r' })[x]
      || (x.charCodeAt(0) < 32 || x.charCodeAt(0) > 126 ? `\\${x.charCodeAt(0).toString(8).padStart(3, '0')}` : x)).join(' ');
  });
  ajouter('md5sum', 'calcule une empreinte (simulée)', 'md5sum fichier...', (c, a) => a.map(f => {
    let h = 2166136261;
    for (const x of lire(c, f)) h = Math.imul(h ^ x.charCodeAt(0), 16777619) >>> 0;
    return `${h.toString(16).padStart(8, '0')}  ${f}`;
  }).join('\n'));

  /*
   * Options que le premier projet ne connaissait pas : wc -w -c -m -L, grep -c et -v, head -c et tail -c.
   * Sans ces options, la commande d'origine est appelée telle quelle.
   */
  /* Ajoute des options à une commande existante. */
  function etendre(nom, concerne, fonction) {
    const origine = C[nom].run;
    C[nom].run = (c, a) => {
      if (!concerne(a)) return origine(c, a);
      const t = fonction(c, a);
      if (t) c.sink.push(t.endsWith('\n') ? t : `${t}\n`);
    };
  }

  const mesures = {
    l: t => t.split('\n').length - 1,
    w: t => t.split(/\s+/).filter(Boolean).length,
    c: t => new TextEncoder().encode(t).length,
    m: t => [...t].length,
    L: t => Math.max(0, ...t.split('\n').map(x => x.length)),
  };

  etendre('wc', a => a.some(x => /^-[lwcmL]*[wcmL]/.test(x)), (c, a) => {
    const options = a.filter(x => x.startsWith('-')).join('').replace(/-/g, '');
    const fichiers = a.filter(x => !x.startsWith('-'));
    return (fichiers.length ? fichiers : ['']).map(f =>
      [...options].map(o => mesures[o](lire(c, f))).join(' ') + (f ? ` ${f}` : '')).join('\n');
  });

  etendre('grep', a => a.some(x => /^-[in]*[cv]/.test(x)), (c, a) => {
    const options = a.filter(x => x.startsWith('-')).join('');
    const [mot, ...fichiers] = a.filter(x => !x.startsWith('-'));
    const casse = t => (options.includes('i') ? t.toLowerCase() : t);

    return (fichiers.length ? fichiers : ['']).map(f => {
      const prefixe = fichiers.length > 1 ? `${f}:` : '';
      const trouve = lignes(lire(c, f)).filter(l => casse(l).includes(casse(mot)) !== options.includes('v'));
      return options.includes('c') ? prefixe + trouve.length : trouve.map(l => prefixe + l).join('\n');
    }).join('\n');
  });

  const octets = a => a.includes('-c');
  const fichierDe = a => a.filter((x, i) => x !== '-c' && a[i - 1] !== '-c')[0];
  const nombre = a => Number(a[a.indexOf('-c') + 1]);
  etendre('head', octets, (c, a) => lire(c, fichierDe(a)).slice(0, nombre(a)));
  etendre('tail', octets, (c, a) => lire(c, fichierDe(a)).slice(-nombre(a)));

  /* Le mémo est rempli avec toutes les commandes disponibles. */
  /* Rempli à l'ouverture : les commandes des scripts suivants y figurent aussi. */
  const remplirMemo = () => {
    const corps = document.querySelector('#memo-table tbody');
    corps.replaceChildren();
    for (const [nom, cmd] of Object.entries(C)) {
      if (cmd.secret) continue;
      const ligne = corps.insertRow();
      [nom, cmd.desc, cmd.usage].forEach(t => { ligne.insertCell().textContent = t || ''; });
    }
  };
  remplirMemo();
  document.getElementById('memo-btn')?.addEventListener('click', remplirMemo);

  /* Arborescence : le dossier de l'élève, sans les fichiers cachés. */
  /* Arbre du dossier de l'élève pour la fenêtre Arborescence. */
  const dessiner = (n, retrait = '') => Object.entries(n.children || {})
    .filter(([k]) => !k.startsWith('.'))
    .map(([k, x]) => `${retrait}└── ${k}\n${dessiner(x, `${retrait}    `)}`).join('');
  document.getElementById('tree-btn').addEventListener('click', () => {
    const jeu = window.jeuCourant;
    document.getElementById('arbre').textContent = jeu ? `~\n${dessiner(jeu.fs.get('/home/etudiant'))}` : '';
  });
})();
