"use strict";
const $ = id => document.getElementById(id), M = Moteur, C = M.C;
const cv = $("jeu"), c = cv.getContext("2d"), W = cv.width, HT = cv.height;
const THEMES = {
  jungle: { ciel: ["#8fd3c8", "#e9f2c9"], loin: "#5f9f7d", pres: "#2f6f4e", pierre: "#8a8468", bord: "#4f9a3d", danger: "#5b4630" },
  volcan: { ciel: ["#3b2145", "#e8793f"], loin: "#6b3440", pres: "#3a2230", pierre: "#5a4a4c", bord: "#8c5a44", danger: "#ff7a1a" },
  temple: { ciel: ["#131c42", "#5a5b92"], loin: "#39406f", pres: "#232a50", pierre: "#a08f6c", bord: "#c9b483", danger: "#ddd6c4" }
};
const images = {};
new Set(M.NIVEAUX.flatMap(n => n.glyphes.map(g => g[2]))).forEach(k => { images[k] = new Image(); images[k].src = `glyphes/jour-${String(k).padStart(2, "0")}.svg`; });
const lire = () => { try { return +localStorage.getItem("itzel-record") || 0; } catch { return 0; } };
const ecrire = v => { try { localStorage.setItem("itzel-record", v); } catch { /* stockage indisponible */ } };

let s = M.creer(0), vies = 3, total = 0, glyphes = 0, mode = "menu", attente = 0, record = lire(), action = null;
const touches = { gauche: false, droite: false, saut: false };
$("record").textContent = record;

// Son, coupé au départ
let audio = null, son = false;
const NOTES = { saut: [330, 480, .1], cacao: [700, 900, .08], glyphe: [520, 1040, .3], ennemi: [220, 110, .12], mort: [300, 80, .4], stele: [440, 660, .25], gagne: [520, 780, .5] };
function bip(nom) {
  if (!son || !audio) return;
  const [a, b, d] = NOTES[nom], o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = "triangle"; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d);
  g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d);
}

function panneau(titre, texte, bouton, f) {
  $("p-titre").textContent = titre; $("p-texte").textContent = texte; $("p-bouton").textContent = bouton;
  action = f; $("panneau").hidden = false; $("p-bouton").focus({ preventScroll: true });
}
function relacher() { for (const k in touches) touches[k] = false; document.querySelectorAll("[data-t]").forEach(b => b.classList.remove("appui")); }
function jouer() { $("panneau").hidden = true; $("p-bouton").blur(); relacher(); mode = "jeu"; }
function niveau(i) { s = M.creer(i); jouer(); }
function nouvelle() { vies = 3; total = 0; glyphes = 0; niveau(0); }
function sauver() { const p = total + s.points; if (p > record) { record = p; ecrire(p); $("record").textContent = p; } }
function pause() {
  if (mode === "jeu") { mode = "pause"; relacher(); panneau("Pause", s.n.nom, "Reprendre", jouer); }
  else if (mode === "pause") jouer();
}
function suite() {
  sauver();
  if (s.etat === "mort") {
    if (--vies > 0) { M.reprendre(s); mode = "jeu"; relacher(); return; }
    mode = "menu"; panneau("Partie terminée", `Score : ${total + s.points}. Les glyphes attendent encore Itzel.`, "Rejouer", nouvelle); return;
  }
  total += s.points; glyphes += s.glyphes; s.points = 0; mode = "menu";
  const i = s.i + 1;
  if (i < M.NIVEAUX.length) panneau("Niveau réussi !", `Glyphes : ${s.glyphes}/3. Score : ${total}. Prochaine étape : ${M.NIVEAUX[i].nom}.`, "Continuer", () => niveau(i));
  else panneau("Victoire !", `Itzel rapporte ${glyphes} glyphes sur 9. Score final : ${total}.`, "Rejouer", nouvelle);
}

// Dessin
const poly = (coul, pts) => { c.fillStyle = coul; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill(); };
const rect = (coul, x, y, w, h) => { c.fillStyle = coul; c.fillRect(x, y, w, h); };
const rond = (coul, x, y, rx, ry = rx) => { c.fillStyle = coul; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
function pyramide(x, base, t, coul) {
  for (let i = 0; i < 6; i++) rect(coul, x - (6 - i) * 11 * t, base - (i + 1) * 17 * t, (6 - i) * 22 * t, 17 * t + 1);
  rect(coul, x - 9 * t, base - 126 * t, 18 * t, 26 * t); rect(coul, x - 5 * t, base - 142 * t, 10 * t, 17 * t);
}
function decor(cam, th) {
  const g = c.createLinearGradient(0, 0, 0, HT); g.addColorStop(0, th.ciel[0]); g.addColorStop(1, th.ciel[1]); c.fillStyle = g; c.fillRect(0, 0, W, HT);
  if (s.n.theme === "temple") for (let i = 0; i < 50; i++) rect("#fff9", (i * 137) % W, (i * 71) % 190, 2, 2);
  rond(s.n.theme === "temple" ? "#f4edcf" : "#ffe9a0", 520, 70, 28);
  for (let i = -1; i < 5; i++) {
    const x = i * 300 - (cam * .2) % 300 + 100;
    if (s.n.theme === "volcan") { poly(th.loin, [[x - 170, HT], [x - 25, 120], [x + 25, 120], [x + 170, HT]]); poly("#ff8a3a", [[x - 25, 120], [x + 25, 120], [x + 8, 165], [x - 4, 140], [x - 14, 175]]); }
    else pyramide(x, HT - 30, 1.5, th.loin);
  }
  for (let i = -1; i < 9; i++) {
    const x = i * 110 - (cam * .5) % 110 + 40;
    if (s.n.theme === "jungle") { rect(th.pres, x - 5, 210, 10, 180); rond(th.pres, x, 205, 48, 30); rond(th.pres, x + 24, 228, 36, 22); }
    else poly(th.pres, [[x - 75, HT], [x, 260], [x + 75, HT]]);
  }
}
function tuiles(cam, th) {
  for (let x = Math.floor(cam / C); x <= (cam + W) / C && x < s.n.larg; x++) for (let y = 0; y < M.LIG; y++) {
    const t = s.n.g[y][x], X = x * C, Y = y * C;
    if (t === "#") {
      rect(th.pierre, X, Y, C, C); c.strokeStyle = "#0003"; c.strokeRect(X + .5, Y + .5, C - 1, C - 1);
      if ((x * 7 + y * 3) % 5 === 0) { c.strokeStyle = "#0004"; c.lineWidth = 2; c.strokeRect(X + 9, Y + 9, 14, 14); c.lineWidth = 1; }
      if (s.n.g[y - 1]?.[x] !== "#") rect(th.bord, X, Y, C, 7);
    } else if (t === "=") { rect(th.pierre, X, Y, C, 12); rect(th.bord, X, Y, C, 4); rect("#0003", X + 14, Y + 4, 2, 8); }
    else if (t === "^") {
      if (s.n.theme === "volcan") { rect(th.danger, X, Y + 18 + Math.sin(s.t / 12 + x) * 2, C, 14); rect("#ffd23f", X + 6, Y + 21, 12, 3); }
      else for (let k = 0; k < 3; k++) poly(th.danger, [[X + k * 11, Y + C], [X + 5 + k * 11, Y + 10], [X + 10 + k * 11, Y + C]]);
    }
  }
}
function heroine(j) {
  c.save(); c.translate(j.x + M.L / 2, j.y); c.scale(j.dir, 1);
  const p = j.sol && Math.abs(j.vx) > .5 ? Math.sin(s.t / 3) * 5 : 0;
  poly("#2aa37a", [[-3, 1], [-15, -8], [-5, -3], [-9, -13], [0, -3], [0, -14], [5, 0]]);
  rect("#8a5230", -6 + p, 21, 5, 7); rect("#8a5230", 1 - p, 21, 5, 7);
  poly("#fff6e3", [[-6, 10], [6, 10], [9, 23], [-9, 23]]); rect("#a32638", -8, 19, 16, 3); rect("#e0a526", -6, 11, 12, 2);
  rect("#8a5230", 2, 13 + (j.sol ? 0 : -5), 8, 4);
  rond("#23160f", -1, 5, 8, 7.5); rond("#a5673f", 2, 6, 6.5, 6); rect("#e0a526", -8, 0, 16, 3); rect("#1a1208", 4, 5, 2, 3);
  c.restore();
}
function ennemi(q) {
  if (q.mort > 24) return;
  c.save(); c.translate(q.x + 15, q.y + 20); c.scale(q.v > 0 ? 1 : -1, q.mort ? .3 : 1);
  if (q.type === "serpent") {
    for (let k = 0; k < 6; k++) rond(k % 2 ? "#e0a526" : "#1f7a4d", -13 + k * 4.5, -5 + Math.sin(s.t / 6 + k) * 2, 4.5);
    rond("#1f7a4d", 13, -10, 6, 5); poly("#c0392b", [[8, -13], [2, -21], [11, -17], [13, -23], [15, -14]]); rect("#fff", 14, -12, 3, 3);
  } else {
    const p = Math.sin(s.t / 4) * 3;
    rect("#b9771f", -11 + p, -7, 4, 7); rect("#b9771f", 6 - p, -7, 4, 7); rond("#d9932e", -1, -11, 13, 6); rond("#d9932e", 12, -15, 6, 5.5);
    poly("#d9932e", [[7, -18], [9, -24], [12, -19]]); [[-8, -12], [-2, -14], [3, -10], [-4, -8]].forEach(([x, y]) => rond("#3a230d", x, y, 1.8)); rect("#111", 13, -17, 2, 2);
    c.strokeStyle = "#d9932e"; c.lineWidth = 3; c.beginPath(); c.moveTo(-13, -12); c.quadraticCurveTo(-20, -14, -18, -21); c.stroke();
  }
  c.restore();
}
function dessiner() {
  const th = THEMES[s.n.theme], cam = Math.round(Math.max(0, Math.min(s.j.x - W * .4, s.n.larg * C - W)));
  c.lineWidth = 1; decor(cam, th); c.save(); c.translate(-cam, 0);
  const [px, py] = s.n.porte, X = px * C + 16, Y = (py + 1) * C;
  for (let i = 0; i < 4; i++) rect(i % 2 ? "#c9b483" : "#b39e6e", X - 52 + i * 9, Y - 24 * (i + 1), 104 - i * 18, 24);
  rect("#1c130b", X - 14, Y - 44, 28, 44); rect("#e0a526", X - 18, Y - 50, 36, 6);
  tuiles(cam, th);
  for (const [x, y] of s.n.steles) { rect(s.cp ? "#e0a526" : "#8d8a80", x * C + 5, y * C - 14, 22, 46); c.strokeStyle = "#0007"; c.strokeRect(x * C + 10, y * C - 8, 12, 12); c.strokeRect(x * C + 10, y * C + 9, 12, 12); }
  for (const o of s.cacaos) if (!o.pris) { const y = o.y + Math.sin(s.t / 15 + o.x) * 2; rond("#4a2411", o.x, y, 6, 8.5); rond("#a5673f", o.x - 1.5, y - 2, 1.6, 4); }
  for (const o of s.gl) if (!o.pris) { const y = o.y + Math.sin(s.t / 20) * 3; rond("#f3c766", o.x, y, 19); const im = images[o.k]; if (im.complete && im.naturalWidth) { c.save(); c.beginPath(); c.arc(o.x, y, 15, 0, 7); c.clip(); c.drawImage(im, o.x - 15, y - 15, 30, 30); c.restore(); } }
  s.en.forEach(ennemi); if (s.etat !== "mort" || attente % 8 < 5) heroine(s.j);
  c.restore();
  rect("#0c1e16cc", 0, 0, W, 28); c.fillStyle = "#fff"; c.font = "600 15px system-ui,sans-serif"; c.textBaseline = "middle";
  c.textAlign = "left"; c.fillText(`Vies ${vies}   Glyphes ${s.glyphes}/3   Score ${total + s.points}`, 10, 15);
  c.textAlign = "right"; c.fillText(`${s.i + 1}/${M.NIVEAUX.length}  ${s.n.nom}`, W - 10, 15);
}

function tic() {
  if (mode === "jeu") {
    M.pas(s, touches); s.evts.splice(0).forEach(bip);
    if (s.etat !== "jeu") { mode = "attente"; attente = 45; }
  } else if (mode === "attente" && --attente <= 0) suite();
}
// Vitesse identique sur tous les écrans (60, 120 Hz...)
let avant = 0, reste = 0;
function boucle(t) {
  reste += Math.min(t - avant, 100); avant = t;
  while (reste >= 1000 / 60) { tic(); reste -= 1000 / 60; }
  dessiner(); requestAnimationFrame(boucle);
}

const CLAVIER = { ArrowLeft: "gauche", q: "gauche", a: "gauche", ArrowRight: "droite", d: "droite", ArrowUp: "saut", " ": "saut", z: "saut", w: "saut" };
const nomTouche = e => CLAVIER[e.key.length === 1 ? e.key.toLowerCase() : e.key];
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.toLowerCase() === "p" && !e.repeat) return pause();
  const k = nomTouche(e); if (k && mode !== "menu" && mode !== "pause") { touches[k] = true; e.preventDefault(); }
});
addEventListener("keyup", e => { const k = nomTouche(e); if (k) touches[k] = false; });
document.querySelectorAll("[data-t]").forEach(b => {
  const f = v => e => { e.preventDefault(); touches[b.dataset.t] = v; b.classList.toggle("appui", v); };
  b.addEventListener("pointerdown", f(true));
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => b.addEventListener(n, f(false)));
  b.addEventListener("contextmenu", e => e.preventDefault());
});
$("p-bouton").onclick = () => action?.();
$("pause").onclick = e => { e.currentTarget.blur(); pause(); };
$("son").onclick = e => {
  son = !son; if (son) { audio ??= new AudioContext(); audio.resume(); }
  e.currentTarget.textContent = `Son : ${son ? "oui" : "non"}`; e.currentTarget.setAttribute("aria-pressed", son); e.currentTarget.blur();
};
addEventListener("blur", () => mode === "jeu" ? pause() : relacher());
document.addEventListener("visibilitychange", () => { if (document.hidden && mode === "jeu") pause(); });
panneau("Itzel et les glyphes perdus", "Aidez Itzel à retrouver 9 glyphes, de la jungle du Petén au temple de Tikal.", "Jouer", nouvelle);
requestAnimationFrame(t => { avant = t; boucle(t); });
