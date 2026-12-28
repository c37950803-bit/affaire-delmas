/* FICHIER : js/enquete.js
 * RÔLE : Tirage du coupable à partir de la graine, puis commandes carnet et accuser. */
/* Trois suspects, tirage par élève, carnet, accusation et mise en rouge des caractéristiques. */
/* Même graine = même enquête (le corrigé s'appuie sur cette règle). */
function tirerEnquete(graine) {
  let s = graine >>> 0;
  const r = n => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) % n; };
  const mel = a => { for (let i = a.length - 1; i > 0; i--) { const j = r(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const c = r(16), bits = mel([1, 2, 4, 8]);
  /* Chaque innocent partage deux traits avec le coupable. */
  const profils = [c, c ^ bits[0] ^ bits[1], c ^ bits[2] ^ bits[3]].map(p => [p & 1, (p >> 1) & 1, (p >> 2) & 1, (p >> 3) & 1]);
  const noms = mel(['Garnier', 'Morel', 'Rousseau']);
  const liste = noms.map((nom, i) => ({ nom, profil: profils[i] }));
  return { coupable: liste[0], liste: mel(liste.slice()), m: 12 + r(25) };
}
/*  {=>Branche le tirage sur la préparation et la vérification de chaque dossier. */
(() => {
const originaux = DONNEES.missions.map(m => m.texte);
MISSIONS.missions.forEach((m, i) => {
  const d = DONNEES.missions[i], setup = m.setup, check = m.check;
  const appliquer = state => {
    state.graine = state.graine || graineAleatoire();
    const e = tirerEnquete(state.graine);
    d.fichiers = d.gen(e);
    d.buts.forEach(b => {
      if (b.cle === 'heure') b.attendu = '22:51';
      else if (/^trait/.test(b.cle)) { const k = +b.cle[5]; b.attendu = TRAITS[k][1 + e.coupable.profil[k]]; b.aussi = []; }
      else if (/^s:/.test(b.cle)) {
        const [, nom, trait] = b.cle.split(':');
        const k = TRAITS.findIndex(t => t[0] === trait);
        b.attendu = TRAITS[k][1 + profil(e, nom).profil[k]];
        b.aussi = [];
      }
      else if (b.cle) b.attendu = e.coupable.nom === b.cle ? 'non' : 'oui';
      if (b.accuse) b.coupable = e.coupable.nom;
    });
    m.bravo = d.genBravo(e);
    return e;
  };
  m.setup = function (ctx) {
    ctx.state.accuse = '';
    appliquer(ctx.state);
    const bravo = m.bravo;
    setup.call(this, ctx);
    m.bravo = bravo;
  };
  m.check = function (ctx) {
    const e = appliquer(ctx.state), st = ctx.state;
    if (st.rep && d.buts.some(b => b.q) && d.buts.every((b, k) => b.q || st.faits[k]) && !d.buts.some(b => b.q && String(st.rep).toLowerCase().includes(String(b.attendu)))) st.erreurs = (st.erreurs || 0) + 1;
    const fini = check.call(this, ctx);
    if (fini) {
      st.journal = st.journal || [];
      if (!st.journal.some(x => x.n === i + 1)) st.journal.push({ n: i + 1, titre: m.titre, texte: m.bravo, pieces: Object.entries(d.gen(e)) });
    }
    return fini;
  };
});
/* Déclare une commande propre à l'enquête. */
const add = (nom, desc, usage, run) => { Shell.COMMANDS[nom] = { desc, usage, run, man: `À QUOI ÇA SERT\n    ${desc}\n\nCOMMENT L’ÉCRIRE\n    ${usage}` }; };
const non = (c, t) => c.sink.line(t, 'error');
add('carnet', 'Rassemble tout ce que vous avez recueilli (commande du jeu).', 'carnet  |  carnet suspects  |  carnet pieces  |  carnet tirages  |  carnet noter votre remarque', (c, a) => {
  const st = c.state, out = t => c.sink.line(t), j = st.journal || [], vu = n => j.some(x => x.n === n);
  if (a[0] === 'noter') { if (a.length < 2) return non(c, 'carnet noter suivi de votre remarque'); (st.notes = st.notes || []).push(a.slice(1).join(' ')); return out('Note ajoutée au carnet.'); }
  if (a[0] === 'pieces') { for (const x of j) for (const [f, t] of x.pieces) out(`\n=== Dossier ${x.n} · ${f} ===\n${t}`); return j.length ? undefined : out('Aucune pièce classée.'); }
  if (a[0] === 'tirages') return out((st.tirages || []).map(t => `${t.cmd}  (graine ${t.graine})`).join('\n') || 'Aucun tirage.');
  const e = tirerEnquete(st.graine);
  const suspects = () => { out('\nLES SUSPECTS'); if (!vu(3)) return out('  Leurs dossiers ne vous ont pas encore été remis.'); e.liste.forEach(s => out(`  ${s.nom} — ${PASSE[s.nom]}\n     ${s.profil.map((v, k) => TRAITS[k][3 + v]).join(' | ')}`)); };
  if (a[0] === 'suspects') return suspects();
  out(`CARNET D’ENQUÊTE — n° ${st.graine}\n\nCHRONOLOGIE ÉTABLIE\n  2017 : armes déclarées détruites, mort de Paul Sarr`);
  if (vu(6)) out('  12 mars, 21:40 : la casquette de Benali est volée');
  if (vu(1)) out('  12 mars, 22:51 : mort de Delmas');
  suspects();
  out('\nTRACES DU MEURTRIER');
  [4, 5, 6, 7].forEach((n, k) => out(`  ${k + 1}. ${vu(n) ? TRAITS[k][5 + e.coupable.profil[k]] : '(pas encore relevée)'}`));
  out('\nALIBIS'); ['Garnier', 'Morel', 'Rousseau'].forEach((s, k) => out(`  ${s} : ${vu(9 + k) ? (e.coupable.nom === s ? 'ne tient pas' : 'tient') : 'non vérifié'}`));
  out('\nDOSSIERS CLOS'); j.forEach(x => out(`  ${x.n}. ${x.titre} : ${x.texte}`));
  if ((st.notes || []).length) out(`\nMES NOTES\n${st.notes.map(t => `  - ${t}`).join('\n')}`);
  out(`\nRéponses erronées : ${st.erreurs || 0} | Fausses accusations : ${st.fausses || 0}\nVoir aussi : carnet pieces`);
});
add('accuser', 'Désigne le meurtrier (commande du jeu, dernier dossier).', 'accuser NOM', (c, a) => {
  if (!DONNEES.missions[c.state.missionIndex].buts.some(b => b.accuse)) return non(c, 'Il est trop tôt pour accuser.');
  const nom = ['Garnier', 'Morel', 'Rousseau'].find(n => n.toLowerCase() === (a[0] || '').toLowerCase());
  if (!nom) return non(c, 'Accusez Garnier, Morel ou Rousseau.');
  c.state.accuse = nom;
  if (nom !== tirerEnquete(c.state.graine).coupable.nom) { c.state.fausses = (c.state.fausses || 0) + 1; non(c, 'La juge refuse : une trace ou un alibi contredit cette accusation.'); }
});
/* Affichage : ⟦texte⟧ devient rouge, gras, italique, partout à l’écran. */
/* Colore à l'écran les indices entourés de crochets doubles. */
if (typeof MutationObserver !== 'undefined') {
  const css = document.createElement('style'); css.textContent = 'em.trait{color:#ff5a5a;font-weight:700;font-style:italic}'; document.head.appendChild(css);
  const teindre = n => {
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), t = [];
    if (n.nodeType === 3) t.push(n); else while (w.nextNode()) t.push(w.currentNode);
    for (const x of t) {
      if (!x.parentNode || !x.data.includes('⟦') || /TEXTAREA|SCRIPT|STYLE/.test(x.parentNode.nodeName)) continue;
      const f = document.createDocumentFragment();
      x.data.split(/⟦([^⟧]*)⟧/).forEach((p, k) => { if (k % 2) { const em = document.createElement('em'); em.className = 'trait'; em.textContent = p; f.appendChild(em); } else if (p) f.appendChild(document.createTextNode(p)); });
      x.replaceWith(f);
    }
  };
  new MutationObserver(l => l.forEach(m => m.type === 'characterData' ? teindre(m.target) : m.addedNodes.forEach(teindre))).observe(document.body, { childList: true, subtree: true, characterData: true });
}
})();
