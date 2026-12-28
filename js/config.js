/* FICHIER : js/config.js
 * RÔLE : Réglages modifiables sans toucher au moteur : titre, public, code professeur. */
/* Identité du jeu : modifier ici pour un autre public.
 * Jeu original : Nicolas Maurin (IUT de Béziers), licence MIT (voir LICENSE).
 * https://github.com/nico3807/linux_learning */
/* Objet lu par le jeu et le certificat. */
const CONFIG = {
  jeu: 'Affaire Delmas',
  departement: 'MMI',
  formation: 'BUT MMI',
  /* Empreinte SHA-256 du code professeur (vide = désactivé). Voir README. */
  codeProfHash: '',
};
if (typeof module !== 'undefined') module.exports = CONFIG;
/* Dans le navigateur, reporte le nom du jeu sur la page. */
if (typeof document !== 'undefined') {
  document.title = `${CONFIG.jeu} — Apprends Linux en jouant`;
  document.querySelectorAll('#brand, #loginmodal-window h2').forEach(e => { e.textContent = `🕵️ ${CONFIG.jeu}`; });
}
