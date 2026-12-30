"use strict";
const $ = id => document.getElementById(id), M = Quete, C = 16, HAUT = 32;
const cv = $("jeu"), c = cv.getContext("2d"), { dessin } = Dessins;
const STOCK = "quete-jade";
const lireSauve = () => { try { const s = JSON.parse(localStorage.getItem(STOCK)); return s && M.CARTES[s.m]?.salles[s.r] && s.f && s.cles && s.max >= 6 ? s : null; } catch { return null; } };
const ecrire = v => { try { v ? localStorage.setItem(STOCK, JSON.stringify(v)) : localStorage.removeItem(STOCK); } catch { /* stockage indisponible */ } };
let s = M.creer(), mode = "menu", attente = 0, action = null, autre = null, vues = new Set(), glisse = null;
const touches = { haut: false, bas: false, gauche: false, droite: false, a: false, b: false };
const DIRS = ["haut", "droite", "bas", "gauche"];

let audio = null, son = false;
const NOTES = { epee: [600, 200, .08], tir: [900, 300, .1], coup: [250, 120, .1], pare: [1200, 1100, .06], ennemi: [300, 60, .18], mal: [180, 90, .2], mort: [400, 50, .8], cacao: [800, 1200, .08], objet: [440, 1320, .5], porte: [150, 300, .25], feu: [120, 80, .12], gagne: [440, 880, 1] };
function bip(n) {
  if (!son || !audio || !NOTES[n]) return;
  const [a, b, d] = NOTES[n], o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = "square"; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d);
  g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d);
}

function relacher() { for (const k in touches) touches[k] = false; document.querySelectorAll("#manette .appui").forEach(b => b.classList.remove("appui")); }
function panneau(titre, texte, bouton, f, bouton2, f2) {
  $("p-titre").textContent = titre; $("p-texte").textContent = texte; $("p-bouton").textContent = bouton; action = f;
  $("p-autre").hidden = !bouton2; $("p-autre").textContent = bouton2 || ""; autre = f2; $("panneau").hidden = false; $("p-bouton").focus({ preventScroll: true });
}
function jouer() { $("panneau").hidden = true; document.activeElement?.blur(); relacher(); mode = "jeu"; }
function lancer(sauve) { s = M.creer(sauve); vues = new Set(sauve?.vues); vues.add(s.m + s.r); glisse = null; jouer(); enregistrer(); }
const enregistrer = () => ecrire({ ...M.sauver(s), vues: [...vues] });
function menu() {
  const q = lireSauve(), neuf = () => lancer(null);
  if (q) panneau("La quête du soleil de jade", "Une partie est enregistrée.", "Continuer", () => lancer(q), "Nouvelle partie", () => panneau("Tout recommencer ?", "La partie enregistrée sera effacée.", "Annuler", menu, "Effacer", neuf));
  else panneau("La quête du soleil de jade", "L'oiseau Vucub Caquix a volé la lumière. Deux temples vous séparent de lui.", "Commencer", neuf);
}
function pause() { if (mode === "jeu") { mode = "pause"; relacher(); panneau("Pause", M.CARTES[s.m].nom, "Reprendre", jouer); } else if (mode === "pause") jouer(); }

// --- Dessin ---
const rect = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(Math.round(x), Math.round(y), w, h); };
const PAL = {
  foret: { sol: "#d9b872", point: "#c4a05a", mur: "arbre", a: "#1f7a3f", b: "#125230", eau: "#3b8fd0" },
  mont: { sol: "#c99f6b", point: "#b08650", mur: "roche", a: "#8b6247", b: "#5c3f2e", eau: "#3b8fd0" },
  d1: { sol: "#2c2540", point: "#393052", mur: "bloc", a: "#6d5a9c", b: "#463a6b", eau: "#27406e" },
  d2: { sol: "#3d2420", point: "#4f302a", mur: "bloc", a: "#b0603a", b: "#733b26", eau: "#e2602a" }
};
const palette = (m, r) => PAL[m !== "monde" ? m : r[1] === "0" ? "mont" : "foret"];
function tuile(t, x, y, p, tx, ty) {
  if (t === "P") { rect("#a8946a", x, y, 16, 16); rect("#d3bd8b", x, y, 16, 4); rect("#6f6044", x, y + 14, 16, 2); if (tx % 2) rect("#8d7a55", x + 5, y + 6, 6, 6); return; }
  if (t === "E") { rect("#000", x, y, 16, 16); rect("#d3bd8b", tx === 7 ? x : x + 14, y, 2, 16); return; }
  rect(p.sol, x, y, 16, 16); if ((tx * 5 + ty * 3) % 4 === 0) { rect(p.point, x + 4, y + 5, 2, 2); rect(p.point, x + 11, y + 10, 2, 2); }
  if (t === "#") {
    if (p.mur === "arbre") { rect("#6b4324", x + 6, y + 11, 4, 5); rect(p.b, x + 1, y + 2, 14, 10); rect(p.a, x + 3, y, 10, 9); rect("#4fae5c", x + 4, y + 2, 3, 2); rect("#4fae5c", x + 9, y + 5, 2, 2); }
    else if (p.mur === "roche") { rect(p.b, x, y + 3, 16, 13); rect(p.a, x + 2, y + 1, 11, 11); rect("#b98a68", x + 4, y + 2, 4, 3); }
    else { rect(p.b, x, y, 16, 16); rect(p.a, x + 1, y + 1, 13, 13); rect(p.b, x + 4, y + 4, 7, 7); rect(p.a, x + 6, y + 6, 3, 3); }
  } else if (t === "~") { rect(p.eau, x, y, 16, 16); const k = Math.floor(s.t / 20 + tx) % 3 * 3; rect("#fff8", x + 2 + k, y + 4, 5, 1); rect("#fff8", x + 9 - k, y + 11, 5, 1); }
  else if ("LST".includes(t)) {
    rect("#5a3a20", x, y, 16, 16); rect("#8a5c30", x + 1, y + 1, 14, 14);
    if (t === "L") { rect("#f0a830", x + 4, y + 4, 8, 8); rect("#000", x + 7, y + 6, 2, 4); }
    if (t === "S") { rect("#fff4dc", x + 4, y + 3, 8, 7); rect("#fff4dc", x + 6, y + 10, 4, 3); rect("#000", x + 5, y + 5, 2, 3); rect("#000", x + 9, y + 5, 2, 3); }
    if (t === "T") { rect("#fff4dc", x + 2, y + 5, 12, 6); rect("#1f9d6b", x + 6, y + 5, 4, 6); rect("#000", x + 7, y + 7, 2, 2); }
  }
}
function fond(grille, m, r) { const p = palette(m, r); grille.forEach((l, y) => l.forEach((t, x) => tuile(t, x * C, y * C, p, x, y))); }
function heros() {
  const h = s.h, bas = h.att > 3;
  if (bas) { const d = h.dir, x = h.x + 8 + M.DX[d] * 14, y = h.y + 8 + M.DY[d] * 14; if (M.DX[d]) { rect("#e8ecf2", x - 7, y - 1, 14, 3); rect("#8a4b2a", x - M.DX[d] * 7 - 1, y - 3, 3, 7); } else { rect("#e8ecf2", x - 1, y - 7, 3, 14); rect("#8a4b2a", x - 3, y - M.DY[d] * 7 - 1, 7, 3); } }
  if (h.inv && h.inv % 6 < 3) return;
  const pas = Math.floor(h.marche / 7) % 2; dessin(c, h.dir === 0 ? "heros_dos" : "heros", h.x, h.y - pas, { miroir: h.dir === 3 });
  if (h.dir === 1 || h.dir === 3) rect("#8a4b2a", h.x + (h.dir === 1 ? 12 : 1), h.y + 9 - pas, 3, 3);
}
function acteurs() {
  if (s.pnj) dessin(c, s.pnj.t, s.pnj.x, s.pnj.y);
  for (const o of s.objets) if ((!o.tue || s.vide) && !(o.vie < 120 && o.vie % 10 < 5)) dessin(c, o.t === "coeurmax" ? "coeur" : o.t, o.x, o.y - (o.fixe ? Math.floor(s.t / 20) % 2 : 0));
  for (const e of s.en) {
    const nom = e.nom === "chauve" ? "chauve" + Math.floor(e.t / 8) % 2 : e.nom;
    dessin(c, nom, e.x, e.y - (e.vole ? 0 : Math.floor(e.t / 10) % 2), { taille: e.l, miroir: e.nom === "serpent" && e.dir === 3, blanc: e.inv % 6 > 3 });
    if (e.etourdi && e.etourdi % 16 < 10) { rect("#ffe14d", e.x + 4, e.y - 3, 3, 3); rect("#ffe14d", e.x + e.l - 8, e.y - 5, 3, 3); }
  }
  for (const p of s.pr) if (p.t === "feu") { rect("#e2602a", p.x - 1, p.y - 1, 8, 8); rect("#ffe14d", p.x + 1, p.y + 1, 4, 4); } else rect(p.t === "os" ? "#fff4dc" : "#e8ecf2", p.x, p.y, Math.abs(p.vx) > 1 ? 8 : 3, Math.abs(p.vx) > 1 ? 3 : 8);
  if (s.etat === "mort" && attente % 10 < 4) return; heros();
}
function hud() {
  rect("#000", 0, 0, 256, HAUT);
  for (const r of Object.keys(M.CARTES[s.m].salles)) rect(r === s.r ? "#f0a830" : vues.has(s.m + r) ? "#1f9d6b" : "#333", 8 + r[0] * 11, 4 + r[1] * 8, 9, 6);
  c.textBaseline = "top"; c.font = "bold 8px ui-monospace,monospace"; c.fillStyle = "#fff";
  dessin(c, "cacao", 54, 0); c.fillText("x" + s.cacao, 68, 5); if (s.m !== "monde") { dessin(c, "cle", 54, 15); c.fillText("x" + s.cles[s.m], 68, 19); }
  [["B", 92, s.f.od101 && "sarbacane"], ["A", 116, s.f.epee && "epee"]].forEach(([l, x, o]) => { c.strokeStyle = "#4cc9c0"; c.strokeRect(x + .5, 8.5, 19, 21); c.fillStyle = "#fff"; c.fillText(l, x + 7, 0); if (o === "epee") { rect("#e8ecf2", x + 9, 11, 3, 11); rect("#8a4b2a", x + 6, 21, 9, 2); rect("#8a4b2a", x + 9, 23, 3, 4); } else if (o) dessin(c, o, x + 2, 11); });
  if (s.f.od110) dessin(c, "jade", 138, 11);
  for (let i = 0; i < s.h.max / 2; i++) { const x = 160 + i % 6 * 15, y = 2 + Math.floor(i / 6) * 14, n = s.h.pv - i * 2; c.globalAlpha = .25; dessin(c, "coeur", x, y); c.globalAlpha = 1; if (n > 0) { c.save(); c.beginPath(); c.rect(x, y, n > 1 ? 16 : 8, 16); c.clip(); dessin(c, "coeur", x, y); c.restore(); } }
  const b = s.en.find(e => e.boss); if (b) { rect("#000", 60, 200, 136, 6); rect("#c8322e", 61, 201, Math.ceil(134 * b.pv / b.max), 4); }
}
function dessiner() {
  c.setTransform(3, 0, 0, 3, 0, 0); c.imageSmoothingEnabled = false; c.save(); c.translate(0, HAUT);
  if (glisse) {
    const k = glisse.n / 24, ox = Math.round(M.DX[glisse.d] * 256 * k), oy = Math.round(M.DY[glisse.d] * 176 * k);
    c.save(); c.translate(-ox, -oy); fond(glisse.grille, s.m, glisse.r); c.translate(M.DX[glisse.d] * 256, M.DY[glisse.d] * 176); fond(s.grille, s.m, s.r); heros(); c.restore();
  } else { fond(s.grille, s.m, s.r); acteurs(); }
  c.restore(); hud();
}

// --- Boucle ---
function tic() {
  if (mode === "attente") { if (--attente <= 0) fin(); return; }
  if (mode !== "jeu") return;
  if (glisse) { if (++glisse.n >= 24) glisse = null; return; }
  const av = { m: s.m, r: s.r, grille: s.grille };
  M.pas(s, touches); const ev = s.evts.splice(0); ev.forEach(bip);
  if (av.r !== s.r || av.m !== s.m) { vues.add(s.m + s.r); if (av.m === s.m) { const x = s.r[0] - av.r[0], y = s.r[1] - av.r[1]; glisse = { n: 0, d: x ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0, r: av.r, grille: av.grille }; } }
  if (ev.some(e => ["salle", "objet", "porte", "cacao", "ennemi"].includes(e))) enregistrer();
  if ($("dialogue").textContent !== (s.dialogue || "")) { $("dialogue").textContent = s.dialogue || ""; $("dialogue").hidden = !s.dialogue; }
  if (s.etat !== "jeu") { mode = "attente"; attente = 80; if (s.etat === "gagne") ecrire(null); }
}
function fin() {
  mode = "menu"; relacher();
  if (s.etat === "gagne") panneau("Le soleil est revenu !", `Vucub Caquix est vaincu en ${Math.floor(s.t / 3600)} min ${Math.floor(s.t / 60) % 60} s, avec ${s.h.max / 2} cœurs.`, "Rejouer", () => lancer(null));
  else panneau("Vous êtes tombé", "Vos objets et vos clés sont conservés.", "Reprendre à l'entrée", () => { M.reprendre(s); glisse = null; jouer(); });
}
let avant = 0, reste = 0;
function boucle(t) { reste += Math.min(t - avant, 100); avant = t; while (reste >= 1000 / 60) { tic(); reste -= 1000 / 60; } dessiner(); requestAnimationFrame(boucle); }

// --- Commandes (positions physiques : ZQSD et WASD sont les mêmes touches) ---
const CODES = { ArrowUp: "haut", ArrowDown: "bas", ArrowLeft: "gauche", ArrowRight: "droite", KeyW: "haut", KeyS: "bas", KeyA: "gauche", KeyD: "droite", Space: "a", KeyJ: "a", KeyB: "b", KeyK: "b" };
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.toLowerCase() === "p") { if (!e.repeat) pause(); return; }
  const k = CODES[e.code]; if (k && (mode === "jeu" || mode === "attente")) { touches[k] = true; e.preventDefault(); }
});
addEventListener("keyup", e => { const k = CODES[e.code]; if (k) touches[k] = false; });
document.querySelectorAll("[data-t]").forEach(b => {
  const f = v => e => { e.preventDefault(); touches[b.dataset.t] = v; b.classList.toggle("appui", v); };
  b.addEventListener("pointerdown", f(true)); ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => b.addEventListener(n, f(false))); b.addEventListener("contextmenu", e => e.preventDefault());
});
const croix = $("croix");
function viser(e) {
  const r = croix.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
  const d = Math.hypot(x, y) < 12 ? null : Math.abs(x) > Math.abs(y) ? (x > 0 ? "droite" : "gauche") : (y > 0 ? "bas" : "haut"); DIRS.forEach(k => touches[k] = k === d);
}
let doigt = null;
croix.addEventListener("pointerdown", e => { e.preventDefault(); doigt = e.pointerId; try { croix.setPointerCapture(doigt); } catch { /* sans capture */ } viser(e); });
croix.addEventListener("pointermove", e => { if (e.pointerId === doigt) viser(e); });
["pointerup", "pointercancel"].forEach(n => croix.addEventListener(n, e => { if (e.pointerId === doigt) { doigt = null; DIRS.forEach(k => touches[k] = false); } }));
$("p-bouton").onclick = () => action?.(); $("p-autre").onclick = () => autre?.();
$("pause").onclick = e => { e.currentTarget.blur(); pause(); };
$("son").onclick = e => { son = !son; if (son) { audio ??= new AudioContext(); audio.resume(); } e.currentTarget.textContent = `Son : ${son ? "oui" : "non"}`; e.currentTarget.setAttribute("aria-pressed", son); e.currentTarget.blur(); };
addEventListener("blur", () => mode === "jeu" ? pause() : relacher());
document.addEventListener("visibilitychange", () => { if (document.hidden && mode === "jeu") pause(); });
menu(); requestAnimationFrame(t => { avant = t; boucle(t); });
