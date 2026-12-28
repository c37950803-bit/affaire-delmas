/* FICHIER : test_missions.js
 * RÔLE : Test automatique sous Node : joue les 16 dossiers. */
/* Joue des parties complètes avec les vraies commandes. Usage : node test_missions.js [nombre] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const lire = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const rien = () => ({ addEventListener() {}, replaceChildren() {}, insertRow: () => ({ insertCell: () => ({}) }) });
const bac = { console, TextEncoder, TextDecoder, atob: s => Buffer.from(s, 'base64').toString('binary'), btoa: s => Buffer.from(s, 'binary').toString('base64'), document: { querySelector: rien, getElementById: rien, querySelectorAll: () => [] } };
vm.createContext(bac);
const scripts = [...lire('index.html').matchAll(/<script src="([^"]+)"/g)].map(x => x[1]).filter(f => !/vendor|certificate|game|panneau|cloud|terminal/.test(f));
/* Charge les scripts du jeu dans un bac à sable. */
vm.runInContext(scripts.map(lire).join('\n;') + `
globalThis.jouer = graine => {
  const F = new VFS.FileSystem();
  F.mkdir('/home', 'root', true); F.mkdir('/home/etudiant', 'root', true); F.get('/home/etudiant').owner = 'etudiant';
  /* Mêmes fichiers virtuels que game.js : flux neuf à chaque lecture. */
  F.mkdir('/dev', 'root', true);
  for (const nom of ['urandom', 'random']) F.root.children.dev.children[nom] = { type: 'file', content: '', perms: '444', owner: 'root', source: 'urandom' };
  const st = { graine, used: new Set(), catted: new Set(), history: [] }, H = '/home/etudiant';
  let cwd = H, sortie = '';
  const run = l => { sortie = ''; st.derniere = l; Shell.run(l, { fs: F, getCwd: () => cwd, setCwd: p => { cwd = p; }, state: st, game: {}, user: 'etudiant', sink: { push: t => { sortie += t; }, line: t => { sortie += t + '\\n'; }, text: () => '' } }); return sortie; };
  const e = tirerEnquete(graine);

  /* Réponse attendue, recalculée depuis l'enquête et non lue dans le jeu. */
  const reponse = b => {
    if (!b.cle) return b.attendu;
    if (b.cle === 'heure') return '22:51';
    const t = /^trait(\\d)$/.exec(b.cle);
    if (t) return TRAITS[+t[1]][1 + e.coupable.profil[+t[1]]];
    const s = /^s:([^:]+):(.+)$/.exec(b.cle);
    if (s) { const k = TRAITS.findIndex(x => x[0] === s[2]); return TRAITS[k][1 + profil(e, s[1]).profil[k]]; }
    return e.coupable.nom === b.cle ? 'non' : 'oui';
  };

  const total = MISSIONS.missions.reduce((n, m) => n + m.objectifs, 0);
  let vus = 0;
  MISSIONS.missions.forEach((m, i) => {
    st.missionIndex = i; cwd = H; m.setup({ fs: F, state: st });
    DONNEES.missions[i].buts.forEach((b, k) => {
      const ou = 'dossier ' + (i + 1) + '.' + (k + 1) + ' [' + (b.cmd || b.q || '?') + ']';
      if (b.cmd) {
        const mots = b.cmd.split('|')[0].trim().split(' ').filter(Boolean);
        const c = mots[0] === 'sudo' ? mots[1] : mots[0];
        if (!Shell.COMMANDS[c]) throw new Error('commande inconnue « ' + c + ' » : ' + ou);
        run(b.cmd);
      } else if (b.q) {
        const r = reponse(b);
        if (String(b.attendu).toLowerCase() !== String(r).toLowerCase()) throw new Error('réponse du jeu fausse : ' + ou + ' attendu=' + b.attendu + ' vrai=' + r);
        run('repondre ' + r);
      } else if (b.dossier) run('cd ' + b.dossier);
      else if (b.accuse) run('accuser ' + e.coupable.nom);
      else if (b.choix) run('choisir amrani');
      else if (b.tue) run('kill ' + st.procs.find(x => x.nom === b.tue).pid);
      else throw new Error('objectif sans outil : ' + ou);
      m.check({ fs: F, state: st, cwd });
      if (!st.faits[k]) throw new Error(ou + ' non coché');
      vus++;
    });
    if (!m.check({ fs: F, state: st, cwd }) || !st.faits.every(Boolean)) throw new Error('dossier ' + (i + 1) + ' incomplet');
  });

  const compatibles = e.liste.filter(x => x.profil.join() === e.coupable.profil.join());
  if (compatibles.length !== 1) throw new Error('coupable ambigu');
  if (st.erreurs || st.fausses) throw new Error('erreurs=' + st.erreurs + ' fausses=' + st.fausses);
  if (st.accuse !== e.coupable.nom) throw new Error('accusation non enregistrée');
  if (!run('carnet').includes('TRACES') || !run('carnet pieces').includes('Dossier 1')) throw new Error('carnet');
  return [MISSIONS.missions.length, vus, total, st.accuse];
};`, bac);
/* Lance plusieurs parties et contrôle le résultat. */
const n = +process.argv[2] || 50, noms = new Set();
let objectifs = 0;
for (let g = 1; g <= n; g++) {
  const [dossiers, vus, total, coupable] = bac.jouer(g * 7919);
  noms.add(coupable);
  objectifs = total;
  if (dossiers !== 16) throw new Error(`partie ${g} : ${dossiers} dossiers`);
  if (vus !== total) throw new Error(`partie ${g} : ${vus}/${total} objectifs joués`);
}
if (noms.size !== 3) throw new Error('les trois suspects ne sortent pas comme coupables');
console.log(`✔ ${n} parties complètes, 16 dossiers, ${objectifs} objectifs, ${noms.size} coupables différents.`);
