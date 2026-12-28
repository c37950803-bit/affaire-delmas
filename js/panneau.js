/* FICHIER : js/panneau.js
 * RÔLE : Panneau latéral : récit, objectifs cochés et rappels espacés. */
/*
 * FICHIER : js/panneau.js
 * CE QU'IL FAIT : Affiche le cadre de mission et les rappels espacés (SM-2).
 * SA FONCTION : Met les objectifs à jour en direct.
 */
/* Cadre de mission en direct + rappels espacés (SM-2, l'unité de temps est la mission). */
const Panneau = (() => {
  /* Cartes de révision : nom, question, expression reconnue, réponse. */
  const CARTES = [];
  let cartes, cle, active, essais = 0, retour = '';
  const el = (tag, texte, cls) => { const e = document.createElement(tag); e.textContent = texte || ''; if (cls) e.className = cls; return e; };
  /* Relit les rappels de l'élève dans le navigateur. */
  function charger(game) {
    const k = 'mmi.sm2.' + game.idFor(game.player.prenom, game.player.nom);
    if (k === cle) return;
    cle = k; active = null; retour = '';
    try { cartes = JSON.parse(localStorage.getItem(k)) || {}; } catch { cartes = {}; }
  }
  const sauver = () => { try { localStorage.setItem(cle, JSON.stringify(cartes)); } catch {} };
  /* SM-2 : note q de 0 à 5 ; ef = facilité, n = réussites d'affilée, i = intervalle en missions. */
  function noter(game, q) {
    const c = cartes[active[0]];
    if (q < 3) { c.n = 0; c.i = 1; } else { c.i = c.n === 0 ? 1 : c.n === 1 ? 6 : Math.round(c.i * c.ef); c.n++; }
    c.ef = Math.max(1.3, c.ef + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    c.due = game.state.missionIndex + c.i;
    retour = (q < 3 ? `À revoir. Réponse : ${active[3]}. ` : 'Bien retenu ! ') + `Prochain rappel dans ${c.i} mission(s).`;
    active = null; essais = 0; sauver();
  }
  /* Après chaque commande : corrige le rappel et découvre de nouvelles cartes. */
  function commande(game, ligne) {
    if (!game.state) return;
    charger(game);
    const l = ligne.trim();
    if (active) {
      if (active[2].test(l)) noter(game, Math.max(3, 5 - essais));
      else if (l.split(' ')[0] === active[3].split(' ')[0]) essais++;
    }
    for (const c of CARTES) if (!cartes[c[0]] && c[2].test(l)) cartes[c[0]] = { ef: 2.5, n: 0, i: 1, due: game.state.missionIndex + 1 };
    sauver(); maj(game);
  }
  /* Redessine le cadre : histoire, cases des objectifs, rappel. */
  /* Reconstruit le panneau. */
  function maj(game) {
    const p = document.getElementById('panneau');
    if (!p || !game.state || !game.player) return;
    charger(game);
    p.replaceChildren();
    const m = game.currentMission();
    if (game.finished || !m) { p.append(el('h2', '🏆 Toutes les missions sont terminées')); return; }
    const texte = (game.fs.get(m.fichier) || {}).content || m.texte;
    const [histoire, suivi = ''] = texte.split(/\n\s*SUIVI :\n/);
    p.append(el('h2', `Mission ${m.id} — ${m.titre}`), el('pre', histoire.replace(/^[╔╚].*$\n?|^\s*MISSION \d+.*$\n?/gm, '').trim()), el('h3', 'Objectifs'));
    suivi.trim().split('\n').forEach((l, k) => {
      const fait = (game.state.faits || [])[k];
      p.append(el('div', l.replace(/^\s*\d+\.\s*|\s*[✅☐]\s*$/g, ''), fait ? 'obj fait' : 'obj'));
    });
    if (!active) active = CARTES.find(c => cartes[c[0]] && cartes[c[0]].due <= game.state.missionIndex) || null;
    if (active || retour) {
      const r = el('section', '', 'rappel');
      r.append(el('h3', '🔁 Rappel (facultatif)'));
      if (retour) r.append(el('p', retour));
      if (active) {
        const b = el('button', 'Voir la réponse');
        b.onclick = () => { noter(game, 2); maj(game); };
        r.append(el('p', active[1]), b);
      }
      p.append(r);
    }
  }
  return { maj, commande };
})();
