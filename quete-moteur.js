"use strict";
// Règles de l'aventure, sans affichage. Écran : 16 x 11 cases de 16 px, 60 pas par seconde.
const Quete = (() => {
  const LX = 16, LY = 11, C = 16, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // haut, droite, bas, gauche
  // Quarts d'écran 6 x 3 : # obstacle, ~ eau. Les allées centrales restent toujours libres.
  const Q = [
    "....../....../......", "....../.#..#./......", "##..../#...../......", "....../.~~~../.~~~..",
    "....../..##../......", ".#.#../....../.#.#..", "###.../##..../#.....", "....../.#.#.#/......"
  ].map(q => q.split("/"));
  // Passages : [salle, salle, type] ; L clé, S vaincre les ennemis, T viser à la sarbacane
  const CARTES = {
    monde: {
      nom: "Terres mayas",
      liens: [["12", "11"], ["12", "02"], ["12", "22"], ["22", "32"], ["22", "21"], ["11", "21"], ["11", "01"], ["01", "02"], ["21", "31"], ["31", "32"], ["11", "10", "T"], ["10", "20"], ["20", "30"], ["10", "00"]],
      salles: {
        12: ["2222", ""], 11: ["1142", "ss"], "02": ["6363", "sc"], 22: ["1414", "sss"], 32: ["3333", "cc"], 21: ["5151", "ssj"], 31: ["1155", "sj"],
        "01": ["6611", "jj"], 10: ["4747", "jss"], 20: ["7474", "jjc"], 30: ["3131", "kk"], "00": ["1144", "jk"]
      },
      temples: { 31: "d1", "00": "d2" }
    },
    d1: {
      nom: "La maison des chauves-souris", entree: "12", retour: "31",
      liens: [["12", "02"], ["12", "22"], ["12", "11", "L"], ["11", "01", "S"], ["11", "21", "L"], ["11", "10", "T"]],
      salles: { 12: ["1111", ""], "02": ["4444", "ccc"], 22: ["5555", "sss"], 11: ["1717", "kk"], "01": ["2222", ""], 21: ["3333", "kc"], 10: ["0000", "Z"] }
    },
    d2: {
      nom: "Le nid de Vucub Caquix", entree: "12", retour: "00",
      liens: [["12", "02", "T"], ["12", "11", "L"], ["11", "01"], ["11", "21", "S"], ["21", "20", "L"], ["20", "10", "T"]],
      salles: { 12: ["5555", "cc"], "02": ["7777", "kkk"], 11: ["4444", "kjk"], "01": ["3333", "cc"], 21: ["1111", "jjj"], 20: ["5151", "kkcc"], 10: ["0000", "V"] }
    }
  };
  const OBJETS = [
    { r: "monde32", t: "coeurmax", x: 12, y: 5 }, { r: "monde30", t: "coeurmax", x: 12, y: 5 },
    { r: "d102", t: "cle", x: 3, y: 5, tue: 1 }, { r: "d122", t: "cle", x: 12, y: 5, tue: 1 }, { r: "d101", t: "sarbacane", x: 4, y: 5 }, { r: "d121", t: "coeurmax", x: 12, y: 5, tue: 1 },
    { r: "d202", t: "cle", x: 3, y: 5, tue: 1 }, { r: "d221", t: "cle", x: 12, y: 5, tue: 1 }, { r: "d201", t: "coeurmax", x: 3, y: 5, tue: 1 },
    { r: "d110", t: "jade", x: 8, y: 5, tue: 1 }, { r: "d210", t: "soleil", x: 8, y: 5, tue: 1 }
  ];
  const PNJ = {
    monde12: { x: 4, y: 5, t: "ancienne" }, monde11: { x: 12, y: 5, t: "marchand" }
  };
  const TYPES = {
    s: { nom: "serpent", pv: 1, v: .45, d: 1 }, j: { nom: "jaguar", pv: 3, v: .6, d: 1 }, c: { nom: "chauve", pv: 1, v: .8, d: 1, vole: 1 }, k: { nom: "squelette", pv: 2, v: .45, d: 1 },
    Z: { nom: "camazotz", pv: 10, v: 1, d: 2, vole: 1, boss: 1 }, V: { nom: "vucub", pv: 12, v: 1.1, d: 2, vole: 1, boss: 1 }
  };
  const PRIX = 15;
  const cle = (m, a, b) => m + ":" + [a, b].sort().join("-");

  function creer(sauve) {
    const s = { m: "monde", r: "12", h: { x: 120, y: 88, dir: 2, pv: 6, max: 6, inv: 0, att: 0, rec: 0, marche: 0, rx: 0, ry: 0, tir: 0 }, f: {}, cles: { d1: 0, d2: 0 }, cacao: 0, morts: {}, g: 7, t: 0, evts: [], dialogue: null, etat: "jeu", a: false, b: false };
    if (sauve) { Object.assign(s, { f: sauve.f, cles: sauve.cles, cacao: sauve.cacao, m: sauve.m, r: sauve.r }); s.h.max = s.h.pv = sauve.max; if (s.m !== "monde") s.h.y = 136; }
    s.seuil = { m: s.m, r: s.r, x: s.h.x, y: s.h.y }; charger(s); return s;
  }
  const sauver = s => ({ f: s.f, cles: s.cles, cacao: s.cacao, max: s.h.max, m: s.seuil.m, r: s.seuil.r });
  const rnd = s => (s.g = (s.g * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

  function charger(s) {
    const k = CARTES[s.m], [quarts, ennemis] = k.salles[s.r], rx = +s.r[0], ry = +s.r[1];
    const g = s.grille = Array.from({ length: LY }, (_, y) => Array.from({ length: LX }, (_, x) => {
      if (!x || !y || x === LX - 1 || y === LY - 1) return "#";
      if (x === 7 || x === 8 || (y >= 4 && y <= 6)) return ".";
      return Q[quarts[(y > 6 ? 2 : 0) + (x > 8 ? 1 : 0)]][y > 6 ? LY - 2 - y : y - 1][x > 8 ? LX - 2 - x : x - 1];
    }));
    s.portes = [];
    for (const [a, b, type] of k.liens) {
      if (a !== s.r && b !== s.r) continue;
      const v = a === s.r ? b : a, ex = +v[0] - rx, ey = +v[1] - ry, d = ex ? (ex > 0 ? 1 : 3) : (ey > 0 ? 2 : 0), id = cle(s.m, a, b);
      const cases = ex ? [4, 5, 6].map(y => [ex > 0 ? LX - 1 : 0, y]) : [7, 8].map(x => [x, ey > 0 ? LY - 1 : 0]);
      const ferme = type && !s.f[id];
      cases.forEach(([x, y]) => g[y][x] = ferme ? type : ".");
      s.portes.push({ d, v, id, type, cases, ferme });
    }
    if (k.entree === s.r) { g[LY - 1][7] = g[LY - 1][8] = "."; }
    if (k.temples?.[s.r]) { for (let x = 5; x <= 10; x++) for (let y = 0; y < 3; y++) g[y][x] = "P"; g[2][7] = g[2][8] = "E"; }
    s.en = []; s.pr = [];
    const id = s.m + s.r;
    s.objets = OBJETS.filter(o => o.r === id && !s.f["o" + o.r]).map(o => ({ ...o, fixe: 1, x: o.x * C, y: o.y * C }));
    s.pnj = PNJ[id] ? { ...PNJ[id], x: PNJ[id].x * C, y: PNJ[id].y * C, parle: 0 } : null;
    if (!s.morts[id]) for (const e of ennemis) {
      const T = TYPES[e];
      if (T.boss) { if (!s.f["b" + id]) s.en.push({ ...T, x: 112, y: 32, l: 32, max: T.pv, vx: T.v, vy: .6, t: 0, inv: 0, dir: 2, etourdi: 0 }); continue; }
      for (let n = 0; n < 200; n++) {
        const x = 2 + Math.floor(rnd(s) * 12), y = 2 + Math.floor(rnd(s) * 7);
        if (g[y][x] !== "." || Math.hypot(x * C - s.h.x, y * C - s.h.y) < 64) continue;
        s.en.push({ ...T, x: x * C, y: y * C, l: 16, max: T.pv, t: Math.floor(rnd(s) * 90), inv: 0, dir: Math.floor(rnd(s) * 4), etourdi: 0 }); break;
      }
    }
    if (!s.en.length) vide(s);
  }
  function vide(s) {
    s.vide = true;
    for (const p of s.portes) if (p.ferme && p.type === "S") ouvrir(s, p);
  }
  function ouvrir(s, p) { p.ferme = false; s.f[p.id] = 1; p.cases.forEach(([x, y]) => s.grille[y][x] = "."); s.evts.push("porte"); }
  const borne = (v, n) => Math.max(0, Math.min(n - 1, v));
  const case_ = (s, x, y) => s.grille[borne(Math.floor(y / C), LY)][borne(Math.floor(x / C), LX)];
  const libre = (s, x, y) => [[3, 6], [12, 6], [3, 15], [12, 15]].every(([a, b]) => ".E".includes(case_(s, x + a, y + b)));
  const pres = (a, b, r) => Math.abs(a.x - b.x) < r && Math.abs(a.y - b.y) < r;

  function aller(s, m, r, x, y) {
    if (m !== s.m) { s.morts = {}; s.seuil = { m, r, x, y }; }
    s.m = m; s.r = r; s.h.x = x; s.h.y = y; s.vide = false; charger(s); s.evts.push("salle");
  }
  function deplacer(s, d) {
    const h = s.h, v = 1.35; h.dir = d; h.marche++;
    const nx = h.x + DX[d] * v, ny = h.y + DY[d] * v;
    if (libre(s, nx, ny)) { h.x = nx; h.y = ny; return; }
    for (let k = 1; k <= 7; k++) for (const e of [k, -k]) { // contourne les coins
      if (libre(s, nx + (DX[d] ? 0 : e), ny + (DX[d] ? e : 0))) { const p = Math.sign(e), x = h.x + (DX[d] ? 0 : p), y = h.y + (DX[d] ? p : 0); if (libre(s, x, y)) { h.x = x; h.y = y; } return; }
    }
    const p = s.portes.find(p => p.ferme && p.type === "L" && p.d === d);
    if (p && s.cles[s.m] > 0 && p.cases.some(([x, y]) => Math.hypot(x * C - h.x, y * C - h.y) < 22)) { s.cles[s.m]--; ouvrir(s, p); }
  }
  function blesser(s, d, sx, sy) {
    const h = s.h; if (h.inv || s.etat !== "jeu") return;
    h.pv -= d; h.inv = 70; h.rec = 8; const n = Math.hypot(h.x - sx, h.y - sy) || 1; h.rx = (h.x - sx) / n * 3; h.ry = (h.y - sy) / n * 3; s.evts.push("mal");
    if (h.pv <= 0) { h.pv = 0; s.etat = "mort"; s.evts.push("mort"); }
  }
  function frapper(s, e, d) {
    if (e.inv) return;
    if (e.nom === "vucub" && !e.etourdi) { e.inv = 15; s.evts.push("pare"); return; }
    e.pv -= d; e.inv = 18; s.evts.push("coup");
    if (e.pv > 0) { if (!e.boss) for (let k = 0; k < 12; k++) avancer(s, e, s.h.dir, 1); return; }
    const id = s.m + s.r; s.en.splice(s.en.indexOf(e), 1); s.evts.push("ennemi");
    if (e.boss) s.f["b" + id] = 1;
    else { const q = rnd(s); if (q < .7) s.objets.push({ t: q < .3 ? "coeur" : "cacao", x: e.x, y: e.y, vie: 600 }); }
    if (!s.en.length) { s.morts[id] = 1; s.pr = []; vide(s); }
  }
  function avancer(s, e, d, v) {
    const x = e.x + DX[d] * v, y = e.y + DY[d] * v;
    if (x < 16 || y < 14 || x > 224 || y > 146 || (!e.vole && !libre(s, x, y))) return false;
    e.x = x; e.y = y; return true;
  }
  const tirer = (s, x, y, a, v, t) => s.pr.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t });

  function penser(s, e) {
    const h = s.h; e.t++; if (e.inv) e.inv--; if (e.etourdi) { e.etourdi--; if (e.etourdi || e.boss) return; }
    if (e.boss) {
      const rage = e.pv <= e.max / 2 ? 1.4 : 1;
      e.x += e.vx * rage; e.y += e.vy * rage;
      if (e.x < 16 || e.x > 208) { e.vx = -e.vx; e.x = borne(e.x - 16, 193) + 16; }
      const bas = e.nom === "vucub" ? 70 : 126; if (e.y < 16 || e.y > bas) { e.vy = -e.vy; e.y = borne(e.y - 16, bas - 15) + 16; }
      if (e.t % Math.round(110 / rage) === 0) { const a = Math.atan2(h.y - e.y - 8, h.x - e.x - 8); for (const k of e.nom === "vucub" ? [-.45, 0, .45] : [0]) tirer(s, e.x + 12, e.y + 16, a + k, 1.5, "feu"); s.evts.push("feu"); }
      return;
    }
    if (e.nom === "chauve") { if (e.t % 40 === 0) e.a = rnd(s) < .5 ? Math.atan2(h.y - e.y, h.x - e.x) : rnd(s) * 6.3; e.a ??= 0; e.x = Math.max(16, Math.min(224, e.x + Math.cos(e.a) * e.v)); e.y = Math.max(14, Math.min(144, e.y + Math.sin(e.a) * e.v)); return; }
    let v = e.v;
    if (e.nom === "jaguar") { const dx = h.x - e.x, dy = h.y - e.y; if (Math.min(Math.abs(dx), Math.abs(dy)) < 12) { e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); v = 1.05; } }
    if (!avancer(s, e, e.dir, v) || e.t % 80 === 0) e.dir = Math.floor(rnd(s) * 4);
    if (e.nom === "squelette" && e.t % 130 === 0) { tirer(s, e.x + 4, e.y + 4, Math.atan2(DY[e.dir], DX[e.dir]), 1.6, "os"); }
  }
  // Rectangle touché par l'épée
  const lame = h => ({ x: h.x + 8 + DX[h.dir] * 14, y: h.y + 9 + DY[h.dir] * 14, rx: DX[h.dir] ? 9 : 8, ry: DX[h.dir] ? 8 : 9 });

  function parler(s) {
    const p = s.pnj; if (!p) return; if (p.parle) { if (!pres(s.h, p, 26)) p.parle = 0; return; } if (!pres(s.h, p, 20)) return; p.parle = 1;
    if (p.t === "ancienne") {
      if (!s.f.epee) { s.f.epee = 1; s.evts.push("objet"); s.dialogue = "Vucub Caquix se prend pour le soleil ! Reçois cette épée d'obsidienne. Cherche d'abord le temple à l'est."; }
      else s.dialogue = s.f.od110 ? "Le jade brille ! Vucub Caquix craint la sarbacane. Son nid est au nord-ouest." : s.f.od101 ? "La sarbacane ouvre les portes marquées d'un œil. Vise bien !" : "Le temple des chauves-souris est à l'est, puis au nord. Méfie-toi de Camazotz.";
    } else if (s.f.achat) s.dialogue = "Merci ! La porte à l'œil, au nord, s'ouvre avec une fléchette.";
    else if (s.cacao >= PRIX) { s.cacao -= PRIX; s.f.achat = 1; s.h.max += 2; s.h.pv = s.h.max; s.evts.push("objet"); s.dialogue = `Marché conclu : ${PRIX} fèves de cacao contre un cœur de plus !`; }
    else s.dialogue = `Un cœur de plus pour ${PRIX} fèves de cacao. Tu en as ${s.cacao}.`;
  }
  const TEXTES = { sarbacane: "La sarbacane ! Bouton B : tire sur les portes à l'œil et sur les ennemis.", jade: "Le jade sacré ! Camazotz est vaincu. Va au nord du marché, puis à l'ouest.", coeurmax: "Un cœur de plus !" };
  function prendre(s, o) {
    const h = s.h; s.objets.splice(s.objets.indexOf(o), 1); if (o.fixe) s.f["o" + o.r] = 1;
    if (o.t === "coeur") h.pv = Math.min(h.max, h.pv + 2); else if (o.t === "cacao") s.cacao++; else if (o.t === "cle") s.cles[s.m]++;
    else if (o.t === "coeurmax") { h.max += 2; h.pv = h.max; } else if (o.t === "jade") h.pv = h.max; else if (o.t === "soleil") { s.etat = "gagne"; s.evts.push("gagne"); return; }
    if (TEXTES[o.t]) s.dialogue = TEXTES[o.t];
    s.evts.push(o.fixe ? "objet" : "cacao");
  }

  function pas(s, e) {
    if (s.etat !== "jeu") return;
    const h = s.h, A = e.a && !s.a, B = e.b && !s.b; s.a = !!e.a; s.b = !!e.b;
    if (s.dialogue) { if (A || B) s.dialogue = null; return; }
    s.t++; if (h.inv) h.inv--; if (h.tir) h.tir--;
    if (h.att) h.att--;
    if (h.rec) { h.rec--; if (libre(s, h.x + h.rx, h.y)) h.x += h.rx; if (libre(s, h.x, h.y + h.ry)) h.y += h.ry; }
    else if (!h.att) {
      if (A && s.f.epee) { h.att = 14; s.evts.push("epee"); }
      else if (B && s.f.od101 && !h.tir) { h.tir = 28; tirer(s, h.x + 5, h.y + 7, Math.atan2(DY[h.dir], DX[h.dir]), 3.2, "flechette"); s.evts.push("tir"); }
      else { const d = e.haut ? 0 : e.bas ? 2 : e.gauche ? 3 : e.droite ? 1 : -1; if (d >= 0) deplacer(s, d); }
    }
    // changement d'écran
    const d = h.x < -5 ? 3 : h.x > 245 ? 1 : h.y < -8 ? 0 : h.y > 165 ? 2 : -1, k = CARTES[s.m];
    if (d >= 0) {
      const p = s.portes.find(p => p.d === d);
      if (p) return aller(s, s.m, p.v, d === 1 ? 2 : d === 3 ? 238 : h.x, d === 2 ? 0 : d === 0 ? 156 : h.y);
      if (d === 2 && k.entree === s.r) return aller(s, "monde", k.retour, 120, 48);
    }
    if (case_(s, h.x + 8, h.y + 8) === "E") { const t = k.temples[s.r]; if (t === "d2" && !s.f.od110) { h.y = 50; h.dir = 2; s.dialogue = "Le nid est scellé. Il faut le jade gardé par Camazotz, dans le temple de l'est."; return; } return aller(s, t, CARTES[t].entree, 120, 142); }
    parler(s);
    if (h.att > 3) { const l = lame(h); for (const q of [...s.en]) { const m = q.l / 2; if (Math.abs(q.x + m - l.x) < m + l.rx - 2 && Math.abs(q.y + m - l.y) < m + l.ry - 2) frapper(s, q, 1); } }
    for (const q of [...s.en]) {
      penser(s, q); const m = q.l / 2;
      if (!q.etourdi && Math.abs(q.x + m - h.x - 8) < m + 3 && Math.abs(q.y + m - h.y - 9) < m + 3) blesser(s, q.d, q.x + m - 8, q.y + m - 8);
    }
    for (const p of [...s.pr]) {
      p.x += p.vx; p.y += p.vy; let fin = p.x < -4 || p.y < -4 || p.x > 256 || p.y > 176; const t = case_(s, p.x + 3, p.y + 3);
      if (p.t === "flechette") {
        if (t === "T") { const q = s.portes.find(q => q.ferme && q.type === "T" && q.cases.some(([x, y]) => Math.hypot(x * C + 8 - p.x, y * C + 8 - p.y) < 20)); if (q) ouvrir(s, q); fin = true; }
        for (const q of [...s.en]) if (!fin && p.x + 6 > q.x && p.x < q.x + q.l && p.y + 6 > q.y && p.y < q.y + q.l) { fin = true; if (q.nom === "vucub") { if (!q.etourdi) { q.etourdi = 160; q.inv = 0; s.evts.push("coup"); } } else frapper(s, q, 1); }
      } else if (Math.abs(p.x + 3 - h.x - 8) < 7 && Math.abs(p.y + 3 - h.y - 9) < 8) { fin = true; blesser(s, 1, p.x - 5, p.y - 5); }
      if (fin || (!".~E".includes(t) && p.t !== "feu")) { const i = s.pr.indexOf(p); if (i >= 0) s.pr.splice(i, 1); }
    }
    for (const o of [...s.objets]) { if (o.vie && --o.vie <= 0) { s.objets.splice(s.objets.indexOf(o), 1); continue; } if ((!o.tue || s.vide) && pres(o, h, 13)) prendre(s, o); if (s.etat !== "jeu") return; }
  }
  function reprendre(s) { const q = s.seuil; s.h.pv = s.h.max; s.h.inv = 60; s.h.att = s.h.rec = 0; s.etat = "jeu"; s.dialogue = null; s.morts = {}; aller(s, q.m, q.r, q.x, q.y); }
  return { LX, LY, C, DX, DY, CARTES, creer, pas, sauver, reprendre, libre, lame };
})();
if (typeof module !== "undefined") module.exports = Quete;
