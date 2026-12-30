"use strict";
// Calculs du calendrier maya. Corrélation GMT 584283 : 0.0.0.0.0 = 11 août 3114 av. J.-C. (grégorien)
const Maya = (() => {
  const GMT = 584283, MAX = 20 * 144000 - 1;
  const JOURS = "Imix|Ik'|Ak'bal|K'an|Chikchan|Kimi|Manik'|Lamat|Muluk|Ok|Chuwen|Eb'|B'en|Ix|Men|Kib'|Kab'an|Etz'nab'|Kawak|Ajaw".split("|");
  const KICHE = "Imox|Iq'|Aq'ab'al|K'at|Kan|Kame|Kej|Q'anil|Toj|Tz'i'|B'atz'|E|Aj|I'x|Tz'ikin|Ajmaq|No'j|Tijax|Kawoq|Ajpu".split("|");
  const MOIS = "Pop|Wo|Sip|Sotz'|Sek|Xul|Yaxk'in|Mol|Ch'en|Yax|Sak|Keh|Mak|K'ank'in|Muwan|Pax|K'ayab|Kumk'u|Wayeb".split("|");
  const UNITES = [144000, 7200, 360, 20, 1];
  const mod = (a, b) => ((a % b) + b) % b, div = Math.floor;
  // a = année astronomique (0 = 1 av. J.-C.)
  const versJours = (a, m, j) => {
    const k = div((14 - m) / 12), y = a + 4800 - k, n = m + 12 * k - 3;
    return j + div((153 * n + 2) / 5) + 365 * y + div(y / 4) - div(y / 100) + div(y / 400) - 32045 - GMT;
  };
  const versGregorien = d => {
    const a = d + GMT + 32044, b = div((4 * a + 3) / 146097), c = a - div(146097 * b / 4);
    const e = div((4 * c + 3) / 1461), f = c - div(1461 * e / 4), m = div((5 * f + 2) / 153);
    return { j: f - div((153 * m + 2) / 5) + 1, m: m + 3 - 12 * div(m / 10), a: 100 * b + e - 4800 + div(m / 10) };
  };
  const valide = (a, m, j) => { const g = versGregorien(versJours(a, m, j)); return g.a === a && g.m === m && g.j === j; };
  const versLong = d => UNITES.map(u => { const q = div(d / u); d -= q * u; return q; });
  const depuisLong = l => l.reduce((s, v, i) => s + v * UNITES[i], 0);
  const cycles = d => {
    const h = mod(d + 348, 365);
    return { num: mod(d + 3, 13) + 1, jour: mod(d + 19, 20), haab: h, mois: div(h / 20), jm: h % 20, nuit: mod(d - 1, 9) + 1 };
  };
  // Toutes les dates d'une combinaison Tzolk'in + Haab' (retour tous les 18 980 jours)
  const rechercher = (num, jour, mois, jm) => {
    let d = 0;
    for (; d < 18980; d++) { const c = cycles(d); if (c.num === num && c.jour === jour && c.mois === mois && c.jm === jm) break; }
    const r = [];
    if (d < 18980) for (; d <= MAX; d += 18980) r.push(d);
    return r;
  };
  return { MAX, JOURS, KICHE, MOIS, versJours, versGregorien, valide, versLong, depuisLong, cycles, rechercher };
})();
if (typeof module !== "undefined") module.exports = Maya;
