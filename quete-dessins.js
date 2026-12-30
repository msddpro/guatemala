"use strict";
// Pixel art original. Demi-dessins de 8 colonnes, complétés par symétrie.
const Dessins = (() => {
  const COUL = { k: "#1a1016", b: "#8a4b2a", r: "#c8322e", o: "#f0a830", v: "#1f9d6b", V: "#0f5c46", w: "#fff4dc", g: "#8f8f9c", n: "#4a3428", j: "#e8a23a", m: "#6b3f8f", c: "#4cc9c0" };
  const D = {
    heros: ["......vv", "....v.vv", "....vvvr", "....oooo", "....nbbb", "....nbkb", "....nbbb", ".....bbb", "...wwwwo", "..bwwwwo", "..bwwwww", "..brrrrr", "....wwww", "....wwww", "....bb..", "....nn.."],
    heros_dos: ["......vv", "....v.vv", "....vvvr", "....oooo", "....nnnn", "....nnnn", "....nnnn", ".....nnn", "...wwwwn", "..bwwwww", "..bwwwww", "..brrrrr", "....wwww", "....wwww", "....bb..", "....nn.."],
    ancienne: ["........", ".....ggg", "....gggg", "....gggg", "....gbbb", "....gbkb", "....gbbb", ".....bbb", "...mmmmo", "..mmmmoo", "..bmmmmm", "..bmoomo", "...mmmmm", "...moomo", "...mmmmm", "....bb.."],
    marchand: ["........", "...wwwww", "..wwwwww", "....nnnn", "....nbbb", "....nbkb", "....nbbb", ".....bbb", "...ccccw", "..cccccw", "..bccccc", "..bnnnnn", "....wwww", "....wwww", "....bb..", "....nn.."],
    jaguar: ["........", "..jj....", "..jkjjjj", "..jjjjjj", "..jjkkjj", "..jjwkjj", "..jkjjjk", "...jjjww", "...jjjwr", "..jjjjjj", ".jjkjjkj", ".jjjjjjj", ".jkjjkjj", ".jjj.jjj", ".jj...jj", ".kk...kk"],
    squelette: ["........", "....wwww", "...wwwww", "...wkkww", "...wkkww", "...wwwwk", "....wwww", "....wkwk", "......ww", "..wwwwww", "..w.wwww", "..w...ww", "..w.wwww", "....w...", "....w...", "...ww..."],
    chauve0: ["........", "........", "m.......", "mm...m..", "mmm..mm.", "mmmm.mmm", "mmmmmmmm", "mkmmmrmm", "m.mmmmmm", "...mmmwm", "....mmmm", "......mm", "........", "........", "........", "........"],
    chauve1: ["........", "........", "........", ".....m..", ".....mm.", ".....mmm", "...mmmmm", "..mmmrmm", ".mmmmmmm", "mmmkmmwm", "mm..mmmm", "m.....mm", "........", "........", "........", "........"],
    camazotz: ["......m.", "m.....mm", "mm...mmm", "mmm..mmm", "mmmmmoom", "mmmmmorm", "mkmmmmmm", "mkmmmkkk", "m.mmmwkw", "m.kmmmmm", "..k.mooo", "....mmom", "....mmmm", ".....mmm", ".....m.m", "....oo.."],
    vucub: ["......rr", "....rrrr", "...rrrrr", "...rwwrr", "c..rwkro", "cc.rrroo", "ccvrrroo", "cvvrrrro", "cvvorrrr", "cvvoorrr", "cv.oorrr", "cv..orrr", "c....rrr", ".....rcr", "....oocc", "......cc"],
    coeur: ["........", "........", "........", "...rr...", "..rrrr..", "..rwrrrr", "..rrrrrr", "...rrrrr", "....rrrr", ".....rrr", "......rr", ".......r", "........", "........", "........", "........"],
    jade: ["........", "........", ".....VVV", "....Vvvv", "...Vvvcc", "..Vvvccc", "..VvvVVv", "..VvvVkv", "..Vvvvvv", "..Vvvvvv", "..VvvVkk", "...Vvvvv", "....Vvvv", ".....VVV", "........", "........"],
    soleil: ["......oo", ".o....oo", "..o..ooo", "...ooooo", "...owwww", "..oowwww", ".ooowkww", "oooowwww", "oooowwww", ".ooowkkk", "..oowwww", "...owwww", "...ooooo", "..o..ooo", ".o....oo", "......oo"]
  };
  const PLEINS = {
    serpent: ["................", "................", "...........rr...", "..........rvvv..", ".........vvvkvv.", ".........vvvvvvr", ".........ovv....", "..vvv....vv.....", ".vvovv..vvo.....", ".vo.ovvvvv......", ".vv..vovvo......", "..v...vvv.......", "................", "................", "................", "................"],
    cle: ["................", "................", "................", ".....oooo.......", "....oo..oo......", "....o....o......", "....oo..oo......", ".....oooo.......", "......oo........", "......oo........", "......oooo......", "......oo........", "......oooo......", "................", "................", "................"],
    cacao: ["................", "................", "................", ".......nn.......", "......nbbn......", ".....nbbbbn.....", ".....nbjbbn.....", ".....nbjbbn.....", ".....nbbbbn.....", ".....nbbbbn.....", "......nbbn......", ".......nn.......", "................", "................", "................", "................"],
    sarbacane: ["................", "................", ".............oo.", "............ojo.", "...........ojo..", "..........rrr...", ".........ojo....", "........ojo.....", ".......ojo......", "......rrr.......", ".....ojo........", "....ojo.........", "...ojo..........", "...oo...........", "................", "................"]
  };
  const lignes = { ...PLEINS }; for (const k in D) lignes[k] = D[k].map(l => l + [...l].reverse().join(""));
  const cache = {};
  function toile(nom, blanc) {
    const k = nom + (blanc ? "!" : ""); if (cache[k]) return cache[k];
    const t = document.createElement("canvas"), c = t.getContext("2d"); t.width = t.height = 16;
    lignes[nom].forEach((l, y) => [...l].forEach((p, x) => { if (COUL[p]) { c.fillStyle = blanc ? "#fff" : COUL[p]; c.fillRect(x, y, 1, 1); } }));
    return cache[k] = t;
  }
  function dessin(c, nom, x, y, { taille = 16, miroir, blanc } = {}) {
    x = Math.round(x); y = Math.round(y); const t = toile(nom, blanc);
    if (miroir) { c.save(); c.translate(x + taille, y); c.scale(-1, 1); c.drawImage(t, 0, 0, taille, taille); c.restore(); } else c.drawImage(t, x, y, taille, taille);
  }
  return { dessin, lignes };
})();
