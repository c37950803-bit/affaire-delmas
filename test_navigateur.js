/* FICHIER : test_navigateur.js
 * RÔLE : Test dans Chrome piloté par son protocole de débogage. */
// Test dans le vrai navigateur (Chrome headless, file://) :
// 1. ouvre index.html, s'identifie, vérifie le dossier 1/16
// 2. joue les dossiers 1 à 3 par la ligne de commande (commandes, carnet, indice, sauvegarde)
// 3. rejoue les dossiers réparés 12, 13, 15, 16 (droits, urandom, services, shuf, accusation, certificat PDF)
// 4. vérifie le passage aux dossiers suivants et l'absence d'erreur JS
"use strict";
const fs = require("fs");
const path = require("path");
const os = require("os");
const http = require("http");
const { spawn } = require("child_process");

const HTML = process.argv[2] || path.join(__dirname, "index.html");
const URL = "file:///" + path.resolve(HTML).replace(/\\/g, "/");
const CHROME = process.env.CHROME || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9346;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "delmas-e2e-"));
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* Démarre Chrome sans fenêtre. */
const chrome = spawn(CHROME, [
  "--headless=new", "--remote-debugging-port=" + PORT,
  "--user-data-dir=" + profile, "--no-first-run", "--no-default-browser-check",
  "--disable-gpu", "--mute-audio", "--allow-file-access-from-files", "about:blank",
], { stdio: "ignore" });

const getJson = p => new Promise((resolve, reject) => {
  http.get({ host: "127.0.0.1", port: PORT, path: p }, res => {
    let d = "";
    res.on("data", c => (d += c));
    res.on("end", () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
  }).on("error", reject);
});

async function pageTarget() {
  for (let i = 0; i < 80; i++) {
    try {
      const list = await getJson("/json/list");
      const page = list.find(t => t.type === "page");
      if (page && page.webSocketDebuggerUrl) return page;
    } catch {}
    await sleep(250);
  }
  throw new Error("page introuvable");
}

/* Envoie des ordres au navigateur. */
function cdp(ws, onEvent) {
  let id = 0;
  const pending = {};
  ws.addEventListener("message", ev => {
    const msg = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString());
    if (msg.id && pending[msg.id]) { pending[msg.id](msg); delete pending[msg.id]; }
    else if (msg.method && onEvent) onEvent(msg);
  });
  return (method, params) => new Promise(resolve => {
    const mid = ++id;
    pending[mid] = resolve;
    ws.send(JSON.stringify({ id: mid, method, params: params || {} }));
  });
}

const erreurs = [];
let ok = 0;
const check = (nom, bon, detail) => {
  console.log((bon ? "✔ " : "✘ ") + nom + (detail ? " — " + detail : ""));
  if (bon) ok++; else erreurs.push(nom + (detail ? " : " + detail : ""));
};

(async () => {
  const page = await pageTarget();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = cdp(ws, msg => {
    if (msg.method === "Runtime.exceptionThrown") {
      const d = msg.params.exceptionDetails;
      erreurs.push("EXCEPTION " + (d.text || "") + " " + ((d.exception && d.exception.description) || ""));
      console.log("[EXCEPTION]", d.text, (d.exception && d.exception.description) || "");
    }
  });
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Page.navigate", { url: URL });
  await sleep(1200);

  const evalExpr = async expr => {
    const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result && r.result.exceptionDetails) throw new Error("JS: " + r.result.exceptionDetails.text);
    return r.result && r.result.result && r.result.result.value;
  };
  const waitFor = async (expr, ms, label) => {
    const t0 = Date.now();
    for (;;) {
      let v = null;
      try { v = await evalExpr(expr); } catch {}
      if (v) return v;
      if (Date.now() - t0 > ms) throw new Error("délai dépassé : " + (label || expr));
      await sleep(200);
    }
  };
  const taper = async ligne => {
    await evalExpr(`(() => {
      const i = document.getElementById('cmdline');
      i.value = ${JSON.stringify(ligne)};
      i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    })()`);
    await sleep(150);
  };
  const label = () => evalExpr("document.getElementById('mission-label').textContent");
  const sortie = () => evalExpr("document.getElementById('output').textContent");

  try {
    await waitFor("document.getElementById('loginmodal').classList.contains('visible')", 8000, "écran d'identification");
    await evalExpr(`document.getElementById('login-prenom').value = 'Test'`);
    await evalExpr(`document.getElementById('login-nom').value = 'Joueur'`);
    await evalExpr(`document.getElementById('login-start').click()`);
    /* Premier démarrage : le jeu demande de choisir un mot de passe de profil. */
    await waitFor("document.getElementById('pwdmodal').classList.contains('visible')", 5000, "fenêtre mot de passe");
    await evalExpr(`document.getElementById('pwd-input').value = 'test1234'`);
    await evalExpr(`document.getElementById('pwd-confirm').value = 'test1234'`);
    await evalExpr(`document.getElementById('pwd-ok').click()`);
    await waitFor("/Mission 1\\/16/.test(document.getElementById('mission-label').textContent)", 10000, "dossier 1");
    check("identification, mot de passe et démarrage du dossier 1/16", true, await label());

    const objectives = await evalExpr("document.querySelectorAll('#panneau .obj').length");
    check("panneau affiche les objectifs du dossier 1", objectives >= 11, objectives + " objectifs");

    /* Dossier 1 — La montre arrêtée */
    for (const l of ["pwd", "man ls", "whoami", "hostname", "ls", "ls -l", "tree",
      "cat constat.txt", "wc -l constat.txt", "cat montre.txt", "repondre 22:51"]) await taper(l);
    await waitFor("/Mission 2\\/16/.test(document.getElementById('mission-label').textContent)", 8000, "dossier 2");
    check("le dossier 1 se termine et le dossier 2 démarre", true, await label());
    check("le terminal n'annonce ni objectif atteint ni mission réussie", !/MISSION \d+ RÉUSSIE|Nouvelle mission débloquée|✔ \d+\//.test(await sortie()));
    check("le panneau affiche le dossier 2", /Mission 2 —/.test(await evalExpr("(document.querySelector('#panneau h2')||{}).textContent||''")));

    /* Carnet, indice et graine de l'élève */
    const graine = await evalExpr("window.jeuCourant.state.graine");
    await taper("carnet");
    const apresCarnet = await sortie();
    check("la commande carnet affiche le dossier d'enquête et le numéro", apresCarnet.includes("CARNET D’ENQUÊTE") && apresCarnet.includes("n° " + graine), "graine " + graine);
    await taper("indice");
    check("la commande indice donne une aide", /💡 Indice/.test(await sortie()));
    await taper("cat mission.txt");
    check("le fichier mission affiche les consignes avec cases non cochees", /SUIVI/.test(await sortie()) && /☐/.test(await sortie()));

    /* Dossier 2 — La lettre sous le tiroir */
    for (const l of ["cd bureau", "ls -a", "cat .lettre_non_envoyee", "head -n 2 .lettre_non_envoyee",
      "tail -n 2 .lettre_non_envoyee", "grep 2017 .lettre_non_envoyee", "cd ..", 'echo "vu" > notes.txt']) await taper(l);
    await waitFor("/Mission 3\\/16/.test(document.getElementById('mission-label').textContent)", 8000, "dossier 3");
    check("le dossier 2 se termine et le dossier 3 démarre", true, await label());
    const casesTerm = await evalExpr("[...document.querySelectorAll('#output [data-objectif]')].map(b => b.textContent).join('')");
    check("le terminal ne coche pas les objectifs", casesTerm.includes('☐') && !casesTerm.includes('✅'), casesTerm.slice(0, 40));

    /* Sauvegarde locale */
    const sauve = await evalExpr(`(() => {
      const k = Object.keys(localStorage).find(x => x.indexOf('delmas-linux-quest-v3:save:') === 0);
      if (!k) return null;
      const d = JSON.parse(localStorage.getItem(k));
      return { missionIndex: d.state.missionIndex, graine: d.state.graine, savedAt: d.savedAt };
    })()`);
    check("la partie est sauvegardée localement", !!sauve && sauve.missionIndex === 2 && sauve.graine === graine, JSON.stringify(sauve));

    /* Dossier 3 — Trois dossiers sur la table */
    for (const l of ["ls fiches", "tree fiches", "cat fiches/garnier.fiche", "cat fiches/morel.fiche",
      "cat fiches/rousseau.fiche", "diff fiches/garnier.fiche fiches/morel.fiche",
      "nl fiches/garnier.fiche", "du -b fiches"]) await taper(l);
    await waitFor("/Mission 4\\/16/.test(document.getElementById('mission-label').textContent)", 8000, "dossier 4");
    check("le dossier 3 se termine et le dossier 4 démarre", true, await label());
    check("le terminal reste silencieux après le dossier 3", !/MISSION \d+ RÉUSSIE|Nouvelle mission débloquée/.test(await sortie()));

    /* Dossiers réparés : 12 (droits, urandom), 13 (services), 15 (shuf, choix), 16 (accusation, certificat). */
    const jouerDossier = async (index, labelApres) => {
      await evalExpr(`window.jeuCourant.startMission(${index})`);
      await waitFor(`/Mission ${index + 1}\\/16/.test(document.getElementById('mission-label').textContent)`, 5000, "dossier " + (index + 1));
      const cmds = JSON.parse(await evalExpr(`(() => {
        const badge = window.jeuCourant.state.badge;
        return JSON.stringify(DONNEES.missions[${index}].buts.map(x => {
          if (x.cmd) return x.cmd;
          if (x.q) return 'repondre ' + String(x.attendu).replace('0412', badge);
          if (x.dossier) return 'cd ' + x.dossier;
          if (x.accuse) return 'accuser ' + x.coupable;
          if (x.choix) return 'choisir amrani';
          if (x.tue) return 'kill ' + window.jeuCourant.state.procs.find(p => p.nom === x.tue).pid;
          return null;
        }));
      })()`));
      for (const l of cmds) {
        if (!l) throw new Error("objectif sans commande au dossier " + (index + 1));
        await taper(l);
      }
      await waitFor(labelApres.expr, 8000, labelApres.nom);
    };

    await jouerDossier(11, { expr: "/Mission 13\\/16/.test(document.getElementById('mission-label').textContent)", nom: "dossier 13" });
    const scelle = await evalExpr("window.jeuCourant.fs.get('/home/etudiant/scelles/numero_scelle.txt').content");
    check("dossier 12 (droits, /dev/urandom) terminé dans Chrome", /\d/.test(scelle), "numéro de scellé " + String(scelle).trim());

    await jouerDossier(12, { expr: "/Mission 14\\/16/.test(document.getElementById('mission-label').textContent)", nom: "dossier 14" });
    check("dossier 13 (services, Apache, curl) terminé dans Chrome", /Mission 14\/16/.test(await label()), await label());

    await jouerDossier(14, { expr: "/Mission 16\\/16/.test(document.getElementById('mission-label').textContent)", nom: "dossier 16" });
    const tirage = await evalExpr("JSON.stringify({caisses: window.jeuCourant.fs.get('/home/etudiant/caisses.txt').content.trim(), temoin: window.jeuCourant.fs.get('/home/etudiant/temoin_tire.txt').content.trim(), choix: window.jeuCourant.state.choix})");
    check("dossier 15 (shuf reproductible, choix) terminé dans Chrome", /^\d+\n\d+$/.test(JSON.parse(tirage).caisses) && JSON.parse(tirage).choix === 'amrani', tirage);

    await jouerDossier(15, { expr: "/16 missions terminées/.test(document.getElementById('mission-label').textContent)", nom: "fin du jeu" });
    check("dossier 16 (accusation) termine le jeu", /16 missions terminées/.test(await label()) && !/MISSION 16 RÉUSSIE|CERTIFICAT AFFAIRE DELMAS/.test(await sortie()), await label());
    const certOuvert = await evalExpr("document.getElementById('certmodal').classList.contains('visible') && document.getElementById('certmodal-title').textContent");
    check("la fenêtre du certificat s'ouvre à la fin", /Certificat de réussite/.test(certOuvert || ""), certOuvert);
    if (certOuvert) {
      await evalExpr("document.getElementById('cert-generate').click()");
      await waitFor("/Certificat PDF généré|Échec de la génération/.test(document.getElementById('output').textContent)", 15000, "génération du certificat");
      const outCert = await sortie();
      check("le certificat PDF se génère", /Certificat PDF généré/.test(outCert) && !/Échec de la génération/.test(outCert));
    }

    check("aucune exception JavaScript", erreurs.filter(e => e.startsWith("EXCEPTION")).length === 0);
  } catch (e) {
    check("parcours navigateur", false, e.message);
    const diag = await evalExpr("JSON.stringify({label: (document.getElementById('mission-label')||{}).textContent, out: (document.getElementById('output')||{}).textContent.slice(-500), graine: window.jeuCourant && window.jeuCourant.state.graine, faits: window.jeuCourant && window.jeuCourant.state.faits, ready: document.readyState, Terminal: typeof Terminal, Game: typeof Game, Miss: typeof MISSIONS, loginErr: (document.getElementById('login-error')||{}).textContent, loginCls: (document.getElementById('loginmodal')||{}).className, pwdCls: (document.getElementById('pwdmodal')||{}).className})");
    console.log("DIAG", diag);
  }

  console.log(erreurs.length ? `\n${erreurs.length} problème(s).` : "\n✔ Le jeu se charge, les dossiers 1 à 3 et les dossiers réparés 12, 13, 15, 16 se jouent dans Chrome.");
  try { ws.close(); } catch {}
  chrome.kill();
  process.exit(erreurs.length ? 1 : 0);
})().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
