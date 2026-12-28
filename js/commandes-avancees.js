/* FICHIER : js/commandes-avancees.js
 * RÔLE : Versions simplifiées de tee, nl, basename, diff, du, stat, awk, xargs et shuf. */
/* Commandes avancées (versions pédagogiques simplifiées) : tee nl basename diff du stat awk xargs shuf. */
(() => {
const S = typeof module !== 'undefined' ? require('./commands.js') : Shell;
const abs = (p, cwd) => {
  const o = [];
  p = p.replace(/^~/, '/home/etudiant');
  for (const s of (p[0] === '/' ? p : cwd + '/' + p).split('/'))
    if (s === '..') o.pop(); else if (s && s !== '.') o.push(s);
  return '/' + o.join('/');
};
const err = (c, m) => c.sink.line(m, 'error');
const lire = (c, cmd, f) => {
  const x = c.fs.get(abs(f, c.cwd));
  if (x && x.type === 'file') return x.content;
  err(c, `${cmd}: ${f}: fichier introuvable`);
  return null;
};
const lignes = t => t ? t.replace(/\n$/, '').split('\n') : [];
const entree = (c, cmd, f) => lignes(f ? lire(c, cmd, f) : c.stdin);
const out = (c, l) => { if (l.length) c.sink.push(l.join('\n') + '\n'); };
const taille = x => x.type === 'file' ? new TextEncoder().encode(x.content).length
  : Object.values(x.children).reduce((s, y) => s + taille(y), 0);
/* Déclare une commande avec exemple et mise en garde. */
const add = (nom, desc, usage, exemple, piege, run) => {
  S.COMMANDS[nom] = { desc, usage, run, man: `${desc}.\n\nCOMMENT L'ÉCRIRE\n    ${usage}\n\nEXEMPLE\n    ${exemple}\n\nATTENTION\n    ${piege}\n    Version simplifiée pour le jeu : seules les formes ci-dessus sont gérées.` };
};

add('tee', 'affiche et enregistre en même temps', 'commande | tee [-a] fichier', 'sort noms.txt | tee tri.txt', 'Sans -a, le fichier est écrasé ; avec -a, on ajoute à la fin.', (c, a) => {
  const t = c.stdin || '';
  for (const f of a.filter(x => x !== '-a')) {
    const r = c.fs.writeFile(abs(f, c.cwd), t, c.user, a.includes('-a'));
    if (r && r.error) err(c, r.error);
  }
  c.sink.push(t);
});
add('nl', 'numérote les lignes', 'nl fichier', 'nl script.txt', 'Les lignes vides ne reçoivent pas de numéro.', (c, a) => {
  let n = 0;
  out(c, entree(c, 'nl', a[0]).map(l => l ? `${String(++n).padStart(6)}\t${l}` : ''));
});
add('basename', 'garde le nom sans le chemin', 'basename chemin [.extension]', 'basename ~/rushs/clip.mp4 .mp4   -> clip', 'Aucun fichier n’est renommé.', (c, a) => {
  if (!a[0]) return err(c, 'basename: chemin manquant');
  let n = a[0].replace(/\/+$/, '').split('/').pop();
  if (a[1] && n !== a[1] && n.endsWith(a[1])) n = n.slice(0, -a[1].length);
  out(c, [n]);
});
add('diff', 'compare deux fichiers ligne par ligne', 'diff ancien nouveau', 'diff v1.txt v2.txt', '« < » vient du premier fichier, « > » du second. Aucune sortie : fichiers identiques.', (c, a) => {
  if (a.length < 2) return err(c, 'diff: il faut deux fichiers');
  const x = lire(c, 'diff', a[0]), y = lire(c, 'diff', a[1]);
  if (x === null || y === null) return;
  const p = lignes(x), q = lignes(y), r = [];
  for (let i = 0; i < Math.max(p.length, q.length); i++) if (p[i] !== q[i]) {
    r.push(`ligne ${i + 1}`);
    if (p[i] !== undefined) r.push('< ' + p[i]);
    if (q[i] !== undefined) r.push('> ' + q[i]);
  }
  out(c, r);
});
add('du', 'mesure la taille des fichiers en octets', 'du -b fichier ...', 'du -b *', 'Le vrai du sans -b compte la place occupée sur le disque.', (c, a) => {
  const f = a.filter(x => x[0] !== '-');
  for (const p of f.length ? f : ['.']) {
    const x = c.fs.get(abs(p, c.cwd));
    if (x) out(c, [`${taille(x)}\t${p}`]); else err(c, `du: ${p}: introuvable`);
  }
});
add('stat', 'affiche les informations d’un fichier', 'stat fichier', 'stat script.sh', 'stat ne montre pas le contenu (voir cat).', (c, a) => {
  const x = a[0] && c.fs.get(abs(a[0], c.cwd));
  if (!x) return err(c, 'stat: fichier introuvable');
  out(c, [`Fichier : ${a[0]}`, `Type    : ${x.type === 'file' ? 'fichier' : 'dossier'}`, `Taille  : ${taille(x)} octets`, `Droits  : ${x.perms}`, `Modifié : ${dateModif(abs(a[0], c.cwd))}`, `Proprio : ${x.owner}`]);
});
add('awk', 'filtre et affiche des colonnes', "awk -F';' 'condition {print $1}' fichier", "awk -F';' '$2 > 30 {print $1}' clips.csv", 'Gardez les apostrophes. $0 désigne la ligne entière.', (c, a) => {
  let sep = null, i = 0;
  if (a[0] && a[0].startsWith('-F')) { sep = a[0].slice(2) || a[1]; i = a[0].length > 2 ? 1 : 2; }
  const m = (a[i] || '').match(/^\s*(?:\$(\d+)\s*(>=|<=|==|!=|>|<)\s*"?([^"{]*?)"?|\/(.*)\/)?\s*(?:\{\s*print\s*(.*?)\s*\})?\s*$/);
  if (!a[i] || !m) return err(c, "awk: forme non gérée. Lisez : man awk");
  const [, col, op, val, motif, liste] = m;
  const vrai = v => {
    const num = v !== '' && val !== '' && !isNaN(v) && !isNaN(val);
    const x = num ? +v : v, y = num ? +val : val;
    return { '>': x > y, '<': x < y, '>=': x >= y, '<=': x <= y, '==': x === y, '!=': x !== y }[op];
  };
  const r = [];
  entree(c, 'awk', a[i + 1]).forEach(l => {
    const f = sep ? l.split(sep) : l.trim().split(/\s+/);
    const champ = n => +n === 0 ? l : f[n - 1] || '';
    if (col !== undefined && !vrai(champ(col))) return;
    if (motif !== undefined && !l.includes(motif)) return;
    r.push(!liste ? l : liste.split(',').map(t => { t = t.trim(); return t[0] === '$' ? champ(t.slice(1)) : t.replace(/^"|"$/g, ''); }).join(' '));
  });
  out(c, r);
});
add('xargs', 'transforme une liste reçue en arguments', 'cat liste | xargs commande', 'cat a_supprimer.txt | xargs rm', 'Regardez toujours la liste avec cat avant de supprimer.', (c, a) => {
  const nom = a[0] || 'echo', cmd = S.COMMANDS[nom];
  if (!cmd || ['xargs', 'sudo'].includes(nom)) return err(c, `xargs: ${nom}: commande non autorisée`);
  const args = (c.stdin || '').split(/\s+/).filter(Boolean);
  if (args.length) cmd.run({ ...c, stdin: null }, a.slice(1).concat(args));
});
add('shuf', 'mélange des lignes au hasard (reproductible)', 'shuf [-n N] [-i A-B] [-e] [-r] [fichier]', 'shuf -n 3 temoins.txt', 'Le résultat change à chaque appel. carnet tirages donne la graine pour le rejouer.', (c, a) => {
  let n = Infinity, avecRemise = false, depuisArgs = false, intervalle = null, fichiers = [];
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (x === '-n') n = +(a[++i]);
    else if (/^-n\d+$/.test(x)) n = +x.slice(2);
    else if (x === '-r') avecRemise = true;
    else if (x === '-e') depuisArgs = true;
    else if (x === '-i') intervalle = a[++i];
    else if (x.startsWith('-i')) intervalle = x.slice(2);
    else if (x[0] === '-') { err(c, `shuf: option inconnue « ${x} ». Lisez : man shuf`); return; }
    else fichiers.push(x);
  }
  if (isNaN(n)) { err(c, 'shuf: -n attend un nombre (ex. : shuf -n 3 temoins.txt)'); return; }
  let source;
  if (intervalle !== null) {
    const m = String(intervalle).match(/^(\d+)-(\d+)$/);
    if (!m || +m[2] < +m[1]) { err(c, 'shuf: intervalle invalide (ex. : -i 1-12)'); return; }
    source = []; for (let k = +m[1]; k <= +m[2]; k++) source.push(String(k));
  } else if (depuisArgs) {
    source = fichiers;
    if (!source.length) { err(c, 'shuf: -e attend au moins un mot à mélanger'); return; }
  } else {
    source = entree(c, 'shuf', fichiers[0]);
  }
  if (!source.length) { err(c, 'shuf: rien à mélanger (fichier vide ou absent)'); return; }
  const st = c.state || {};
  const graine = Hasard.graineShuf(st);
  const nombre = isFinite(n) ? Math.min(n, avecRemise ? Infinity : source.length) : source.length;
  let res;
  if (avecRemise) {
    const rng = Hasard.rngDe(graine);
    res = Array.from({ length: nombre }, () => source[Math.floor(rng() * source.length)]);
  } else {
    res = Hasard.melanger(source, graine).slice(0, nombre);
  }
  (st.tirages = st.tirages || []).push({ graine, cmd: 'shuf ' + a.join(' ') });
  out(c, res.filter(x => x !== undefined));
});
})();
