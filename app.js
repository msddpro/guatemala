"use strict";
const $ = id => document.getElementById(id);
// Recherche sans tenir compte des accents ni du type d'apostrophe
const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘ʼ]/g, "'");
const el = (tag, texte, classe) => {
  const e = document.createElement(tag);
  if (texte) e.textContent = texte;
  if (classe) e.className = classe;
  return e;
};
const carte = (titre, texte, etiquette, latin) => {
  const c = el("article", "", "carte");
  if (etiquette) c.append(el("span", etiquette, "etiquette"));
  c.append(el("h3", titre));
  if (latin) c.append(el("em", latin));
  c.append(el("p", texte));
  return c;
};
const options = (select, valeurs) => new Set(valeurs).forEach(v => select.add(new Option(v, v)));

async function charger() {
  if (location.protocol !== "file:") {
    try {
      const r = await fetch("/api/donnees");
      if (r.ok) return await r.json();
    } catch { /* pas de serveur Python : on utilise data.js */ }
  }
  return window.DONNEES;
}

charger().then(d => {
  $("liste-guides").append(...d.guides.map(g => carte(g.titre, g.texte)));
  $("liste-lieux").append(...d.lieux.map(l => carte(l.nom, l.description)));
  $("liste-nawales").append(...d.nawales.map(n => el("li", n.nom)));
  options($("categorie"), d.plantes.map(p => p.categorie));
  options($("cite"), d.rois.map(r => r.cite));
  options($("departement"), d.volcans.flatMap(v => v.departements.split(", ")).sort((a, b) => a.localeCompare(b, "fr")));
  options($("theme"), d.dictionnaire.map(m => m.theme));

  const plantes = () => {
    const q = norm($("q-plantes").value.trim()), c = $("categorie").value;
    const r = d.plantes.filter(p => (!c || p.categorie === c) && norm(`${p.nom} ${p.scientifique} ${p.description}`).includes(q));
    $("n-plantes").textContent = `${r.length} résultat(s)`;
    $("liste-plantes").replaceChildren(...r.map(p => carte(p.nom, p.description, p.categorie, p.scientifique)));
  };
  const rois = () => {
    const q = norm($("q-rois").value.trim()), c = $("cite").value;
    const r = d.rois.filter(x => (!c || x.cite === c) && norm(`${x.nom} ${x.cite} ${x.pays} ${x.regne} ${x.histoire}`).includes(q));
    $("n-rois").textContent = `${r.length} résultat(s)`;
    $("liste-rois").replaceChildren(...r.map(x => carte(x.nom, x.histoire, `${x.cite} (${x.pays})`, x.regne)));
  };
  const volcans = () => {
    const q = norm($("q-volcans").value.trim()), dep = $("departement").value;
    const r = d.volcans.filter(v => (!dep || v.departements.split(", ").includes(dep)) && norm(`${v.nom} ${v.departements} ${v.zone} ${v.description}`).includes(q));
    $("n-volcans").textContent = `${r.length} résultat(s)`;
    $("liste-volcans").replaceChildren(...r.map(v => carte(v.nom, v.description, v.zone, `${v.altitude.toLocaleString("fr-FR")} m, ${v.departements}`)));
  };
  const dico = () => {
    const q = norm($("q-dico").value.trim()), t = $("theme").value;
    const r = d.dictionnaire.filter(m => (!t || m.theme === t) && norm(`${m.kiche} ${m.espagnol}`).includes(q));
    $("n-dico").textContent = `${r.length} résultat(s)`;
    $("liste-dico").replaceChildren(...r.map(m => {
      const tr = el("tr");
      tr.append(el("td", m.kiche), el("td", m.espagnol), el("td", m.theme));
      return tr;
    }));
  };
  $("q-plantes").oninput = $("categorie").onchange = plantes;
  $("q-rois").oninput = $("cite").onchange = rois;
  $("q-volcans").oninput = $("departement").onchange = volcans;
  $("q-dico").oninput = $("theme").onchange = dico;
  plantes(); rois(); volcans(); dico();
});
