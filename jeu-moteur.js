"use strict";
// Règles du jeu, sans affichage (60 pas par seconde)
const Moteur = (() => {
  const C = 32, LIG = 12, L = 20, H = 28;
  // Le niveau est une grille : # pierre, = plateforme fine, ^ danger
  function construire(nom, theme, larg, f) {
    const g = Array.from({ length: LIG }, () => Array(larg).fill(" "));
    const n = { nom, theme, larg, g, cacaos: [], glyphes: [], ennemis: [], steles: [], porte: null };
    const o = {
      sol: (a, b, h = 2) => { for (let x = a; x <= b; x++) for (let y = LIG - h; y < LIG; y++) g[y][x] = "#"; },
      plat: (a, b, y) => { for (let x = a; x <= b; x++) g[y][x] = "="; },
      pic: (a, b, y = 9) => { for (let x = a; x <= b; x++) g[y][x] = "^"; },
      cacao: (a, b, y) => { for (let x = a; x <= b; x++) n.cacaos.push([x, y]); },
      glyphe: (x, y, i) => n.glyphes.push([x, y, i]),
      ennemi: (type, a, b, y = 9) => n.ennemis.push([type, a, b, y]),
      stele: (x, y = 9) => n.steles.push([x, y]),
      porte: (x, y = 9) => { n.porte = [x, y]; }
    };
    f(o); return n;
  }
  const NIVEAUX = [
    construire("La jungle du Petén", "jungle", 92, o => {
      o.sol(0, 15); o.cacao(5, 8, 9); o.plat(10, 13, 7); o.cacao(10, 13, 6);
      o.sol(18, 34); o.ennemi("serpent", 21, 27); o.plat(22, 24, 7); o.plat(26, 29, 5); o.glyphe(28, 4, 0); o.cacao(30, 33, 9);
      o.sol(37, 47, 3); o.cacao(39, 42, 8); o.pic(44, 44, 8); o.stele(38, 8);
      o.plat(49, 51, 8); o.plat(53, 55, 6); o.cacao(53, 55, 5); o.plat(57, 59, 4); o.glyphe(58, 3, 7);
      o.sol(56, 74); o.ennemi("serpent", 61, 67); o.pic(69, 70); o.cacao(63, 66, 9); o.plat(71, 73, 7); o.glyphe(72, 6, 13);
      o.sol(77, 91); o.ennemi("serpent", 79, 84); o.cacao(80, 84, 8); o.porte(88);
    }),
    construire("Les pentes du volcan", "volcan", 104, o => {
      o.sol(0, 10); o.cacao(4, 7, 9); o.plat(13, 15, 8); o.plat(18, 20, 7); o.cacao(18, 20, 6);
      o.sol(23, 36); o.ennemi("jaguar", 25, 34); o.plat(27, 29, 7); o.plat(31, 33, 5); o.glyphe(32, 4, 16); o.cacao(25, 28, 9);
      o.plat(39, 40, 8); o.plat(43, 44, 6); o.plat(47, 48, 8); o.cacao(43, 44, 5);
      o.sol(51, 64, 3); o.stele(52, 8); o.pic(56, 57, 8); o.ennemi("serpent", 59, 63, 8); o.cacao(59, 62, 7);
      o.plat(60, 62, 6); o.plat(64, 66, 4); o.glyphe(65, 3, 18);
      o.sol(67, 80); o.pic(70, 71); o.pic(75, 76); o.cacao(72, 74, 9); o.ennemi("serpent", 77, 80);
      o.plat(83, 84, 8); o.plat(86, 87, 6); o.glyphe(87, 5, 17); o.plat(90, 91, 8);
      o.sol(93, 103); o.cacao(94, 97, 9); o.porte(100);
    }),
    construire("Le temple de Tikal", "temple", 112, o => {
      o.sol(0, 9); o.sol(10, 13, 4); o.sol(14, 17, 6); o.cacao(10, 13, 7); o.cacao(14, 17, 5); o.sol(18, 22, 3);
      o.ennemi("serpent", 18, 22, 8); o.plat(25, 27, 7); o.plat(29, 31, 5); o.glyphe(30, 4, 4);
      o.sol(31, 48); o.ennemi("jaguar", 33, 40); o.pic(43, 44); o.cacao(35, 39, 9); o.stele(47);
      o.plat(51, 52, 8); o.plat(55, 56, 7); o.plat(59, 60, 5); o.plat(63, 64, 7); o.cacao(55, 56, 6); o.glyphe(60, 4, 11);
      o.sol(66, 82, 3); o.pic(69, 70, 8); o.pic(74, 75, 8); o.ennemi("serpent", 77, 82, 8); o.cacao(71, 73, 8); o.plat(76, 78, 6); o.cacao(76, 78, 5);
      o.plat(85, 86, 7); o.plat(88, 90, 5); o.glyphe(89, 4, 19);
      o.sol(91, 111); o.ennemi("jaguar", 93, 101); o.cacao(94, 99, 8); o.sol(103, 105, 3); o.sol(106, 111, 4); o.porte(108, 7);
    })
  ];
  function creer(i) {
    const n = NIVEAUX[i], sy = v => (v + 1) * C;
    return {
      i, n, t: 0, etat: "jeu", points: 0, evts: [], cp: null, glyphes: 0,
      j: { x: 2 * C, y: 10 * C - H, vx: 0, vy: 0, sol: true, air: 0, tampon: 0, tenu: false, dir: 1 },
      cacaos: n.cacaos.map(([x, y]) => ({ x: x * C + 16, y: y * C + 16, pris: false })),
      gl: n.glyphes.map(([x, y, k]) => ({ x: x * C + 16, y: y * C + 16, k, pris: false })),
      en: n.ennemis.map(([type, a, b, y]) => ({ type, a: a * C, b: (b + 1) * C - 30, x: b * C - 8, y: sy(y) - 20, v: type === "jaguar" ? -1.7 : -.9, mort: 0 }))
    };
  }
  const plein = (n, x, y) => x < 0 || x >= n.larg || (y >= 0 && y < LIG && n.g[y][x] === "#");
  const touche = (n, x, y, ch) => y >= 0 && y < LIG && x >= 0 && x < n.larg && n.g[y][x] === ch;
  const F = Math.floor;
  function pas(s, e) {
    if (s.etat !== "jeu") return;
    const { n, j } = s; s.t++;
    const d = (e.droite ? 1 : 0) - (e.gauche ? 1 : 0);
    j.vx += (d * 3.4 - j.vx) * .3; if (Math.abs(j.vx) < .05) j.vx = 0;
    if (d) j.dir = d;
    if (e.saut && !j.tenu) j.tampon = 7;
    j.tenu = e.saut;
    j.air = j.sol ? 0 : j.air + 1;
    if (j.tampon > 0) { j.tampon--; if (j.air < 7) { j.vy = -10.8; j.sol = false; j.air = 99; j.tampon = 0; s.evts.push("saut"); } }
    if (!e.saut && j.vy < -4.5) j.vy = -4.5;
    j.vy = Math.min(j.vy + .55, 11);
    // horizontal
    j.x += j.vx;
    for (let y = F(j.y / C); y <= F((j.y + H - 1) / C); y++) {
      if (j.vx > 0 && plein(n, F((j.x + L) / C), y)) { j.x = F((j.x + L) / C) * C - L - .01; j.vx = 0; }
      else if (j.vx < 0 && plein(n, F(j.x / C), y)) { j.x = (F(j.x / C) + 1) * C; j.vx = 0; }
    }
    // vertical
    const bas = j.y + H; j.y += j.vy; j.sol = false;
    const a = F(j.x / C), b = F((j.x + L - .1) / C);
    for (let x = a; x <= b; x++) {
      if (j.vy >= 0) {
        const y = F((j.y + H) / C);
        if (plein(n, x, y) || (touche(n, x, y, "=") && bas <= y * C + .01)) { j.y = y * C - H; j.vy = 0; j.sol = true; break; }
      } else if (plein(n, x, F(j.y / C))) { j.y = (F(j.y / C) + 1) * C; j.vy = 0; break; }
    }
    // dangers
    const mourir = () => { s.etat = "mort"; s.evts.push("mort"); };
    if (j.y > LIG * C - 14) return mourir();
    const py = F((j.y + H - 1) / C);
    if ((j.y + H) - py * C > 12) for (let x = F((j.x + 5) / C); x <= F((j.x + L - 5) / C); x++) if (touche(n, x, py, "^")) return mourir();
    for (const q of s.en) {
      if (q.mort) { q.mort++; continue; }
      q.x += q.v; if (q.x < q.a) { q.x = q.a; q.v = -q.v; } else if (q.x > q.b) { q.x = q.b; q.v = -q.v; }
      if (j.x + L > q.x + 3 && j.x < q.x + 27 && j.y + H > q.y && j.y < q.y + 20) {
        if (j.vy > 0 && bas <= q.y + 10) { q.mort = 1; j.vy = -7.5; s.points += 50; s.evts.push("ennemi"); }
        else return mourir();
      }
    }
    const pres = (o, r) => Math.abs(j.x + L / 2 - o.x) < r && Math.abs(j.y + H / 2 - o.y) < r + 4;
    for (const o of s.cacaos) if (!o.pris && pres(o, 18)) { o.pris = true; s.points += 10; s.evts.push("cacao"); }
    for (const o of s.gl) if (!o.pris && pres(o, 22)) { o.pris = true; s.glyphes++; s.points += 100; s.evts.push("glyphe"); }
    for (const [x, y] of n.steles) if (!s.cp && pres({ x: x * C + 16, y: y * C + 16 }, 24)) { s.cp = [x, y]; s.evts.push("stele"); }
    if (pres({ x: n.porte[0] * C + 16, y: n.porte[1] * C + 16 }, 14)) { s.etat = "gagne"; s.evts.push("gagne"); }
  }
  function reprendre(s) {
    const [x, y] = s.cp || [2, 9];
    s.j = { x: x * C + 6, y: (y + 1) * C - H, vx: 0, vy: 0, sol: true, air: 0, tampon: 0, tenu: true, dir: 1 };
    s.etat = "jeu";
  }
  return { C, LIG, L, H, NIVEAUX, creer, pas, reprendre };
})();
if (typeof module !== "undefined") module.exports = Moteur;
