/* FICHIER : js/hasard.js
 * RÔLE : Hasard : reproductible pour shuf, imprévisible pour la graine et /dev/urandom. */
/* js/hasard.js — hasard reproductible (seedrandom) et hasard imprévisible
 * (crypto.getRandomValues). À charger après js/seedrandom.min.js.
 * Règle : seedrandom pour shuf / variantes rejouables ; crypto pour la graine
 * initiale et /dev/urandom. Math.random ne sert qu'au repli ou à la décoration. */
const Hasard = (() => {
  /* js/seedrandom.min.js attache son générateur à Math.seedrandom (script classique).
   * Le rappel « pass » renvoie le générateur sans remplacer Math.random. */
  const rngDe = (graine) => Math.seedrandom(String(graine), { pass: r => r });
  /* Mélange de Fisher-Yates avec une graine lisible : même graine = même ordre. */
  const melanger = (liste, graine) => {
    const rng = rngDe(graine);
    const a = liste.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const tirer = (liste, graine) => melanger(liste, graine)[0];
  /* Un compteur par partie : chaque appel à shuf reste reproductible et tracé. */
  const graineShuf = (state) => {
    state.shufN = (state.shufN || 0) + 1;
    return `${state.graine}:shuf:D${(state.missionIndex || 0) + 1}:${state.shufN}`;
  };
  /* Graine initiale imprévisible (crypto si présent, sinon Math.random). */
  const graineAleatoire = () => {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const t = new Uint32Array(1);
      crypto.getRandomValues(t);
      return 1 + (t[0] % 2147483646);
    }
    return 1 + Math.floor(Math.random() * 2147483646);
  };
  /* Octets aléatoires bruts (chaîne de caractères code 0-255), pour /dev/urandom. */
  const octets = (n) => {
    const a = new Uint8Array(n);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    let s = '';
    for (const b of a) s += String.fromCharCode(b);
    return s;
  };
  return { rngDe, melanger, tirer, graineShuf, graineAleatoire, octets };
})();
/* Alias global pour les autres modules. */
/* Raccourcis utilisés par les autres fichiers. */
const graineAleatoire = Hasard.graineAleatoire;
const octetsAleatoires = Hasard.octets;
