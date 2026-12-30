"use strict";
const $ = id => document.getElementById(id), NS = "http://www.w3.org/2000/svg";
const MOIS_G = "janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre".split("|");
const SEMAINE = "lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche".split("|");
const deux = n => String(n).padStart(2, "0");
const imgJour = i => `glyphes/jour-${deux(i)}.svg`, imgMois = i => `glyphes/mois-${deux(i)}.png`;
const svg = (tag, attrs, parent, texte) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (texte !== undefined) e.textContent = texte;
  parent?.append(e);
  return e;
};
const texteDate = d => {
  const g = Maya.versGregorien(d);
  return `${g.j === 1 ? "1er" : g.j} ${MOIS_G[g.m - 1]} ${g.a > 0 ? g.a : 1 - g.a + " av. J.-C."}`;
};

// Nombre en barres (5) et points (1), centré sur l'origine, dans une boîte de 40 de large
function nombre(n, parent) {
  const g = svg("g", { fill: "#2b2418" }, parent);
  if (!n) { svg("ellipse", { rx: 18, ry: 10, fill: "none", stroke: "#2b2418", "stroke-width": 3 }, g); svg("path", { d: "M-18 0Q0 -9 18 0M-18 0Q0 9 18 0", fill: "none", stroke: "#2b2418", "stroke-width": 2 }, g); return g; }
  const b = Math.floor(n / 5), p = n % 5, h = b * 9 + (p ? 9 : 0);
  let y = -h / 2 + 4.5;
  if (p) { for (let i = 0; i < p; i++) svg("circle", { cx: (i - (p - 1) / 2) * 10, cy: y, r: 3.6 }, g); y += 9; }
  for (let i = 0; i < b; i++, y += 9) svg("rect", { x: -20, y: y - 3, width: 40, height: 6, rx: 1.5 }, g);
  return g;
}

function roue(parent, n, rayon, taille, dessiner) {
  const g = svg("g", { class: "roue" }, parent), cases = [];
  for (let i = 0; i < n; i++) {
    const c = svg("g", { transform: `rotate(${i * 360 / n}) translate(0 ${-rayon})` }, g);
    svg("rect", { class: "case", x: -taille / 2, y: -taille / 2, width: taille, height: taille, rx: 6 }, c);
    dessiner(c, i); cases.push(c);
  }
  let angle = 0;
  return i => {
    const cible = -i * 360 / n;
    angle += ((cible - angle) % 360 + 540) % 360 - 180; // chemin le plus court
    g.style.transform = `rotate(${angle}deg)`;
    cases.forEach((c, k) => c.classList.toggle("actif", k === i));
  };
}
const image = (c, href, t) => svg("image", { href, x: -t / 2, y: -t / 2, width: t, height: t }, c);
const repere = s => svg("path", { class: "repere", d: "M-14 -326L14 -326L0 -300Z" }, s);

const T = $("tzolkin"), H = $("haab");
svg("circle", { class: "fond", r: 296 }, T); svg("circle", { class: "fond", r: 212 }, T);
const tourneJour = roue(T, 20, 254, 66, (c, i) => image(c, imgJour(i), 60));
const tourneNum = roue(T, 13, 170, 62, (c, i) => nombre(i + 1, c));
const centreT = svg("text", { style: "font-size:24px", y: 8 }, T); repere(T);
svg("circle", { class: "fond", r: 296 }, H); svg("circle", { class: "fond", r: 212 }, H);
const tourneMois = roue(H, 19, 254, 66, (c, i) => image(c, imgMois(i), 60));
const tourneJm = roue(H, 20, 178, 48, (c, i) => nombre(i, c));
const centreH = svg("text", { style: "font-size:24px", y: 8 }, H); repere(H);

const options = (s, valeurs, debut = 0) => valeurs.forEach((v, i) => s.add(new Option(v, i + debut)));
options($("g-m"), MOIS_G, 1);
options($("c-num"), Array.from({ length: 13 }, (_, i) => i + 1), 1);
options($("c-jour"), Maya.JOURS.map((j, i) => `${j} (${Maya.KICHE[i]})`));
options($("c-jm"), Array.from({ length: 20 }, (_, i) => i));
options($("c-mois"), Maya.MOIS);
const champsLong = [["Bak'tun", 19], ["K'atun", 19], ["Tun", 19], ["Winal", 17], ["K'in", 19]].map(([nom, max]) => {
  const l = document.createElement("label"), i = document.createElement("input");
  Object.assign(i, { type: "number", min: 0, max, required: true }); l.append(nom, i); $("long").append(l);
  return i;
});

let courant = 0;
const erreur = m => { $("erreur").textContent = m; $("erreur").hidden = !m; };
function barres(id, n) {
  const s = svg("svg", { viewBox: "-24 -22 48 44", role: "img", "aria-label": n });
  nombre(n, s); $(id).replaceChildren(s);
}
function afficher(d, garderChoix) {
  if (!Number.isInteger(d) || d < 0 || d > Maya.MAX) return erreur("Date hors limites : choisissez entre le 11 août 3114 av. J.-C. et le 12 octobre 4772.");
  erreur(""); courant = d;
  if (!garderChoix) $("choix-bloc").hidden = true;
  const g = Maya.versGregorien(d), l = Maya.versLong(d), c = Maya.cycles(d);
  const tz = `${c.num} ${Maya.JOURS[c.jour]}`, ha = `${c.jm} ${Maya.MOIS[c.mois]}`;
  $("g-j").value = g.j; $("g-m").value = g.m; $("g-a").value = g.a > 0 ? g.a : 1 - g.a; $("g-ere").value = g.a > 0 ? 1 : -1;
  champsLong.forEach((e, i) => e.value = l[i]);
  $("c-num").value = c.num; $("c-jour").value = c.jour; $("c-jm").value = c.jm; $("c-mois").value = c.mois;
  $("r-greg").textContent = `${SEMAINE[(d + 584283) % 7]} ${texteDate(d)}`;
  $("r-maya").textContent = `${l.join(".")}  ${tz}  ${ha}`;
  $("r-detail").textContent = `En k'iche' : ${c.num} ${Maya.KICHE[c.jour]}. Seigneur de la nuit : G${c.nuit}. Jours écoulés depuis 0.0.0.0.0 : ${d.toLocaleString("fr-FR")}.`;
  $("i-jour").src = imgJour(c.jour); $("i-jour").alt = `Glyphe du jour ${Maya.JOURS[c.jour]}`; $("l-jour").textContent = `Tzolk'in : ${tz}`;
  $("i-mois").src = imgMois(c.mois); $("i-mois").alt = `Glyphe du mois ${Maya.MOIS[c.mois]}`; $("l-mois").textContent = `Haab' : ${ha}`;
  barres("b-num", c.num); barres("b-jm", c.jm);
  tourneJour(c.jour); tourneNum(c.num - 1); tourneMois(c.mois); tourneJm(c.jm);
  centreT.textContent = tz; centreH.textContent = ha;
  T.setAttribute("aria-label", `Roue du Tzolk'in : ${tz}`); H.setAttribute("aria-label", `Roue du Haab' : ${ha}`);
}
const aujourdhui = () => { const n = new Date(); afficher(Maya.versJours(n.getFullYear(), n.getMonth() + 1, n.getDate())); };

$("f-greg").onsubmit = e => {
  e.preventDefault();
  const j = +$("g-j").value, m = +$("g-m").value, n = +$("g-a").value, a = $("g-ere").value === "1" ? n : 1 - n;
  if (!Maya.valide(a, m, j)) return erreur("Cette date n'existe pas dans le calendrier grégorien.");
  afficher(Maya.versJours(a, m, j));
};
$("f-long").onsubmit = e => { e.preventDefault(); afficher(Maya.depuisLong(champsLong.map(i => +i.value))); };
$("f-cr").onsubmit = e => {
  e.preventDefault();
  const r = Maya.rechercher(+$("c-num").value, +$("c-jour").value, +$("c-mois").value, +$("c-jm").value);
  if (!r.length) { $("choix-bloc").hidden = true; return erreur("Cette combinaison n'existe pas : chaque jour du Tzolk'in ne tombe que sur certains jours du Haab', et Wayeb n'a que 5 jours (0 à 4)."); }
  $("choix").replaceChildren(...r.map(d => new Option(`${texteDate(d)} (${Maya.versLong(d).join(".")})`, d)));
  const n = new Date(), auj = Maya.versJours(n.getFullYear(), n.getMonth() + 1, n.getDate());
  const proche = r.reduce((a, b) => Math.abs(b - auj) < Math.abs(a - auj) ? b : a);
  $("choix").value = proche; $("choix-bloc").hidden = false; afficher(proche, true);
};
$("choix").onchange = () => afficher(+$("choix").value, true);
$("aujourdhui").onclick = aujourdhui;
document.querySelectorAll("[data-pas]").forEach(b => b.onclick = () => afficher(courant + +b.dataset.pas));
aujourdhui();
