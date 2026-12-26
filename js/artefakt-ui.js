// Seiten aus dem Artefakt „Hintergründe und Mech“ (Harry 22.12.2026). Jede Seite liegt in einem Schatten-Bereich,
// damit sich ihre Namen und Farben nicht mit css/style.css mischen. Entwurfsbreite 405, wird auf die Fensterbreite skaliert.
import { FARBEN } from "./farben.js?v=171";
import { KNOTEN } from "./forschung.js?v=171";
import { BAUTEILE, MUNITION } from "./bauteile.js?v=171";
import { DROHNEN } from "./drohne.js?v=171";
import { ZIEL_UPDATES } from "./zieldrohne.js?v=171";
import { MECH_PLAENE, TECH_PLAENE } from "./bauplaene.js?v=171";
import "./intro.js?v=171";

// Jeder Knopf leuchtet beim Antippen kurz auf (FRAGE-184), auch in den Schatten-Bereichen
document.addEventListener("pointerdown", (e) => {
  const b = e.composedPath().find((n) => n.tagName === "BUTTON");
  if (!b) return;
  b.getAnimations().forEach((a) => a.id === "tipp" && a.cancel());
  b.animate([{ filter: "brightness(2.3) drop-shadow(0 0 9px #00e5ff)", scale: 0.95 }, { filter: "none", scale: 1 }], { duration: 380, easing: "ease-out", id: "tipp" });
}, true);

function seiteBauen(fenster, html) {
  const karte = fenster.querySelector(".karte");
  karte.classList.add("artefakt");
  const wirt = document.createElement("div");
  karte.replaceChildren(wirt);
  wirt.dataset.effekte = window.EFFEKTE || "";
  wirt.classList.add("effekt-wirt");
  const schatten = wirt.attachShadow({ mode: "open" });
  schatten.innerHTML = '<link rel="stylesheet" href="css/artefakt-ui.css?v=171"><link rel="stylesheet" href="css/holo-b.css?v=171"><div class="uhtml einzeln" hidden>' + html + "</div>";
  const tafel = schatten.querySelector(".uhtml");
  schatten.querySelector("link").addEventListener("load", () => (tafel.hidden = false));
  // erst im nächsten Bild ändern, sonst meldet der Browser „ResizeObserver loop …“
  new ResizeObserver(() => requestAnimationFrame(() => {
    if (!karte.clientWidth) return;
    tafel.style.zoom = karte.clientWidth / 405;
    tafel.style.setProperty("--platz", (karte.clientHeight * 405) / karte.clientWidth + "px"); // sichtbare Höhe in Entwurfs-Punkten
  })).observe(karte);
  return (s) => schatten.querySelector(s);
}
const txt = (e, t) => {
  if (e.textContent !== t) e.textContent = t;
};
const mal12 = (f) => Array.from({ length: 12 }, (_, i) => f(i)).join("");

export function techSeite(fenster, api) {
  const fo = api.forschung;
  const q = seiteBauen(
    fenster,
    '<section id="tech-seite"><div id="tkopf"><span class="ik" style="--i:0"></span><span><b class="go" id="tpunkte"></b><small>Baum fertig = nächster öffnet</small></span><span id="tstand"><b></b><small></small></span></div>' +
      '<div id="treiter" role="tablist">' + mal12((i) => `<button class="tr" role="tab" type="button" aria-label="Zeitalter ${i + 1}"><i style="background-position:${-22 * i}px 0"></i><span>${i + 1}</span></button>`) + "</div>" +
      '<div id="tfeld"><div id="tbaum">' + mal12(() => '<div class="tp"><div class="tin"><svg class="tlinien" viewBox="0 0 405 482" preserveAspectRatio="none" aria-hidden="true">' +
      KNOTEN.map((k, i) => [...k.vor, ...k.vor.flatMap((v) => KNOTEN[v].vor)].map((v) => `<path data-v="${v}" data-n="${i}" d="M${KNOTEN[v].x} ${KNOTEN[v].y - 10}L${k.x} ${k.y + (KNOTEN[v].x === k.x ? 45 : -10)}"/>`).join("")).join("") +
      "</svg>" + KNOTEN.map((k, i) => `<button class="kt" type="button" style="left:${k.x}px;top:${(k.y / 482) * 100}%"><i style="background-position:${-66 * i}px 0"></i><span>${k.name}</span><b></b></button>`).join("") + "</div></div>") + "</div></div>" +
      '<div id="tkarte"><div><span class="h" id="tname"></span><br><span class="mu" id="tinfo"></span></div><button class="mal" type="button">×1</button><button class="mal" type="button">×12</button><button class="mal" type="button">MAX</button><button class="kn" id="forschen" type="button">Forschen<small id="tkosten"></small></button></div></section>',
  );
  let za = null, wahl = 0, menge = 0, wischt = 0;
  const zu = (z) => !fo.offen(z) && !fo.summe(z);
  const zuText = (z) => (z < api.zeitalterNummer() ? "Erst Baum " + (fo.baum() + 1) + " ganz ausbauen" : "Kommt mit Zeitalter " + (z + 1));
  // Warum der gewählte Knoten noch nicht geht, sonst ""
  const sperre = () => (!fo.offen(za) ? "Erst Baum " + (fo.baum() + 1) + " ganz ausbauen" : !fo.hatPlan(za, wahl) ? "🔒 Bauplan fehlt" : fo.erreichbar(za, wahl) ? "" : "Erst " + fo.vor(wahl).map((v) => fo.knoten(v).name).join(" oder ") + " erforschen");
  const MENGEN = [1, 12, Infinity];
  const reiter = [...q("#treiter").children], felder = [...q("#tbaum").children], mengen = [...q("#tkarte").querySelectorAll(".mal")];
  function zeichnen() {
    if (za === null) za = Math.min(fo.baum(), api.zeitalterNummer() - 1);
    const k = fo.knoten(wahl), st = fo.stufe(za, wahl), n = fo.kaufbar(za, wahl, MENGEN[menge]), gz = fo.gesperrt(wahl), frei = !gz && !sperre() && st < 12;
    txt(q("#tpunkte"), api.zahl(api.guthaben()));
    txt(q("#tstand").firstChild, "Level " + fo.summe(za) + "/" + fo.summeMax());
    txt(q("#tstand").lastChild, "Baupläne " + api.bauplaene.tech() + "/" + TECH_PLAENE);
    reiter.forEach((b, i) => {
      b.setAttribute("aria-selected", i === za);
      b.classList.toggle("zu", !fo.offen(i));
    });
    felder.forEach((p, z) => {
      p.classList.toggle("zu", zu(z));
      p.dataset.zu = zuText(z);
      p.querySelectorAll(".kt").forEach((b, i) => {
        const s = fo.stufe(z, i);
        b.hidden = !fo.sichtbar(z, i);
        const a = fo.knoten(i);
        txt(b.children[1], a.name);
        b.firstElementChild.style.backgroundPosition = -66 * a.bild + "px 0";
        txt(b.lastElementChild, fo.gesperrt(i) || fo.hatPlan(z, i) ? s + "/12" : "🔒 Plan");
        b.classList.toggle("leer", !s);
        b.classList.toggle("bereit", fo.kaufbar(z, i, 1) > 0);
        b.classList.toggle("up", fo.kaufbar(z, i, 1) > 0);
        b.classList.toggle("wahl", z === za && i === wahl);
        b.setAttribute("aria-pressed", z === za && i === wahl);
      });
      p.querySelectorAll("path").forEach((l) => {
        const i = +l.dataset.n;
        l.style.display = fo.vor(i).includes(+l.dataset.v) && fo.sichtbar(z, +l.dataset.v) && fo.sichtbar(z, i) ? "" : "none";
        l.classList.toggle("an", fo.stufe(z, i) > 0);
      });
    });
    const baum = q("#tbaum"), ziel = felder[za].offsetLeft - felder[0].offsetLeft;
    if (!wischt && baum.clientWidth && Math.abs(baum.scrollLeft - ziel) > 4) baum.scrollTo({ left: ziel });
    txt(q("#tname"), k.name + " " + st + "/12");
    const platz = wahl === 0 ? api.raketenPlatz() : 0;
    txt(q("#tinfo"), gz || (sperre() ? k.text + ". " : "+" + +(k.prozent * st).toFixed(1) + " % " + k.text + (k.dazu ? ", " + (k.dazuJe > 0 ? "+" : "−") + +Math.abs(k.dazuJe * st).toFixed(1) + " % " + k.dazu : "")) + sperre() + (k.spaeter ? " · ab Zeitalter " + k.spaeter + ": " + k.wird : "") + (platz ? " · Raketen-Platz: Baum " + platz : ""));
    txt(q("#tkosten"), gz ? "Gesperrt" : !fo.hatPlan(za, wahl) ? "🔒 Bauplan fehlt" : st >= 12 ? "Fertig" : !frei ? "Gesperrt" : api.zahl(fo.kosten(za, wahl, Math.max(1, n))));
    q("#forschen").classList.toggle("arm", !n);
    mengen.forEach((m, i) => m.setAttribute("aria-pressed", i === menge));
  }
  reiter.forEach((b, i) =>
    b.addEventListener("click", () => {
      // Schon erforschte Stufen späterer Bäume darf man ansehen
      if (zu(i)) return api.meldung(zuText(i));
      za = i;
      wahl = 0;
      zeichnen();
    }),
  );
  felder.forEach((p, z) => p.querySelectorAll(".kt").forEach((b, i) => b.addEventListener("click", () => (zu(z) ? api.meldung(zuText(z)) : ((za = z), (wahl = i), zeichnen())))));
  q("#tbaum").addEventListener("scroll", () => {
    clearTimeout(wischt);
    wischt = setTimeout(() => {
      const br = felder[1].offsetLeft - felder[0].offsetLeft;
      if (!br) return (wischt = 0);
      const z = Math.max(0, Math.min(11, Math.round(q("#tbaum").scrollLeft / br)));
      if (z !== za) (za = z), (wahl = 0);
      zeichnen();
      wischt = 0;
    }, 160);
  });
  mengen.forEach((b, i) => b.addEventListener("click", () => ((menge = i), zeichnen())));
  q("#forschen").addEventListener("click", () => {
    if (fo.gesperrt(wahl)) return api.meldung(fo.gesperrt(wahl));
    if (fo.stufe(za, wahl) >= 12) return api.meldung("Schon auf Stufe 12");
    if (sperre()) return api.meldung(sperre() + (fo.hatPlan(za, wahl) || !fo.offen(za) ? "" : ". Fundort: Gegner, Bosse und Dungeons"));
    const n = fo.forschen(za, wahl, MENGEN[menge]);
    api.zaehlen("forschung", n);
    if (!n) return api.meldung("Zu wenig Geld");
    const k = fo.knoten(wahl);
    zeichnen();
    blitzen(felder[za].querySelectorAll(".kt")[wahl]);
    api.geaendert();
    api.meldung(k.name + " +" + k.prozent * n + " %");
  });
  return zeichnen;
}

// ---------- Geld ----------

const G44 = (x, y, art = "") => `<i class="g ${art}" style="--x:${x};--y:${y}"></i>`;
// Ausgebautes leuchtet kurz auf
export function blitzen(b) {
  if (!b || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  b.animate([{ filter: "brightness(2.2)", scale: 1.1 }, { filter: "none", scale: 1 }], { duration: 600, easing: "ease-out" });
  // Goldener Rahmen und Funken liegen auf der ganzen Seite, damit kein Fenster sie abschneidet
  const r = b.getBoundingClientRect(), teile = [["ring", 0, 0]];
  if (!r.width) return;
  for (let i = 0; i < 10; i++) teile.push(["funke", Math.cos(i * 0.63) * (r.width / 2 + 22), Math.sin(i * 0.63) * (r.height / 2 + 22)]);
  for (const [art, x, y] of teile) {
    const f = document.createElement("i"), ring = art === "ring";
    f.className = "tipp " + art;
    f.style.cssText = ring ? `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px` : `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
    document.body.append(f);
    f.animate(ring ? [{ scale: 0.9, opacity: 1 }, { scale: 1.25, opacity: 0 }] : [{ translate: "0 0", opacity: 1 }, { translate: `${x}px ${y}px`, scale: 0.2, opacity: 0 }], { duration: ring ? 500 : 650, easing: "ease-out" }).onfinish = () => f.remove();
  }
}
const kachel = (x, y, name) => `<button class="kl" type="button">${G44(x, y)}<span>${name}</span><b></b></button>`;
const kinder = (e) => [...e.children];
const vorzeichen = (e, v) => {
  e.classList.toggle("plus", v >= 0);
  e.classList.toggle("minus", v < 0);
};
const proz = (v) => (v < 0 ? "−" : "+") + Math.abs(v).toFixed(1).replace(".", ",") + " %";

export function haushaltSeite(fenster, api) {
  const { haushalt, zahl } = api;
  const wert = (x, name) => `<div class="wt">${G44(x, 0)}<div><span class="mu">${name}</span><br><b></b></div></div>`;
  const q = seiteBauen(
    fenster,
    '<section id="geld-seite"><div class="gs an" id="haushalt"><div id="strasse"><div id="hhaus"><i class="hb"></i><span class="h">Zuhause</span></div><div id="hfirma"><i class="hb"></i><span class="h"></span></div></div>' +
      '<div class="zl" id="hjob"><i class="hb"></i><div><span class="h"></span><br><span class="mu"></span></div><b></b></div>' +
      `<div class="zl" id="hfkarte">${G44(1, 0)}<div><span class="h"></span><br><span class="mu"></span></div><button class="kn" id="hbau" type="button"><span></span><small></small></button></div>` +
      `<div id="hwerte">${wert(0, "Einnahmen")}${wert(2, "")}${wert(3, "Sparzins")}${wert(4, "Schulden")}</div>` +
      '<div class="fuss" id="hsumme"><span>Übrig pro Stunde</span><b class="go"></b></div></div></section>',
  );
  q("#hbau").addEventListener("click", () => {
    if (!api.frei("firma")) return api.meldung("Die Firma kommt mit Zeitalter " + api.abZeitalter("firma"));
    if (haushalt.firmaVoll()) return api.meldung("Höchste Stufe");
    if (!haushalt.firmaAusbauen()) return api.meldung("Zu wenig Geld");
    zeichnen();
    api.geaendert();
  });
  function zeichnen() {
    const z = api.zeitalterNummer(), j = haushalt.job(), h = api.stand(), bremse = 1 - haushalt.bremse();
    const lohn = haushalt.gehaltProMinute() * 60, ertrag = haushalt.firmaEinkommenProMinute() * 60, zins = haushalt.zinsProTag();
    const ein = (lohn + ertrag) * bremse, firmaDa = api.frei("firma"), voll = haushalt.firmaVoll();
    q("#haushalt").style.setProperty("--za", z - 1);
    txt(q("#hfirma .h"), j.firma);
    q("#hfirma").style.filter = h.firma ? "" : "grayscale(1) brightness(.45)";
    txt(q("#hjob .h"), j.job);
    txt(q("#hjob .mu"), "Dein Job in Zeitalter " + z);
    txt(q("#hjob>b"), "+" + zahl(lohn) + " / Std.");
    txt(q("#hfkarte .h"), j.firma);
    txt(q("#hfkarte .mu"), !firmaDa ? "Kommt mit Zeitalter " + api.abZeitalter("firma") : h.firma ? "Stufe " + h.firma + ", +" + zahl(ertrag) + " / Std." : "Noch nicht gegründet");
    txt(q("#hbau span"), h.firma ? "Ausbauen" : "Gründen");
    txt(q("#hbau small"), !firmaDa ? "Gesperrt" : voll ? "Fertig" : zahl(haushalt.firmaKosten()));
    q("#hbau").classList.toggle("arm", !firmaDa || voll || api.guthaben() < haushalt.firmaKosten());
    const w = kinder(q("#hwerte")).map((e) => e.querySelector("b"));
    txt(w[0], zahl(ein) + " / Std.");
    txt(q("#hwerte").children[1].querySelector(".mu"), j.rechnungen);
    txt(w[1], zahl(haushalt.rechnungProStunde()) + " / Std.");
    txt(w[2], api.frei("bank") ? (zins * 100).toFixed(1).replace(".", ",") + " % am Tag" : "ab Zeitalter " + api.abZeitalter("bank"));
    txt(w[3], h.schulden > 0 ? zahl(h.schulden) : "Keine");
    const rest = ein + haushalt.zinsenProTag() / 24 - haushalt.rechnungProStunde();
    txt(q("#hsumme b"), (rest < 0 ? "−" : "+") + zahl(Math.abs(rest)));
  }
  return zeichnen;
}

const AKTIEN = ["Feuerstein", "Mammut Milch", "Muschel & S.", "Banana Bank", "Kuhfladen", "Bronze-Bros", "Krösus Gold", "MoonCoin"];

export function tradingSeite(fenster, api) {
  const { farm, zahl } = api;
  const q = seiteBauen(
    fenster,
    '<section id="geld-seite"><div class="gs an" id="trading"><div id="twerte">' + AKTIEN.map((n, i) => kachel(i, 1, n)).join("") + "</div>" +
      '<div id="tchart"><div id="tkurs"><span class="h"></span><b></b><em></em></div><i class="g" id="ttier"></i><svg viewBox="0 0 389 190" preserveAspectRatio="none" aria-hidden="true"><path class="fl"/><path class="ln"/></svg></div>' +
      `<div id="tnews">${G44(7, 0)}<span>Der Markt ist ruhig</span></div>` +
      '<div class="zl" id="tdepot"><div><span class="h"></span><br><span class="mu"></span></div><b></b></div>' +
      '<div id="tknopf"><button class="mal" type="button">×1</button><button class="mal" type="button">×12</button><button class="mal" type="button">MAX</button><button class="kn kauf" id="tkauf" type="button">Kaufen<small></small></button><button class="kn verk" id="tverk" type="button">Verkaufen<small></small></button></div></div></section>',
  );
  const MENGEN = [1, 12, Infinity], tasten = kinder(q("#twerte")), mengen = [...q("#tknopf").querySelectorAll(".mal")];
  let wahl = 0, menge = 0;
  const komma = (n) => (n < 1000 ? n.toFixed(2).replace(".", ",") : zahl(n));
  const wandel = (id) => {
    const v = farm.verlauf(id);
    return v.length > 1 ? (v[v.length - 1] / v[0] - 1) * 100 : 0;
  };
  const kaufbar = (w) => Math.min(MENGEN[menge], Math.floor(api.guthaben() / farm.preis(w.id)));
  const verkaufbar = (w) => Math.min(MENGEN[menge], farm.depot(w.id).stueck);
  function zeichnen() {
    const alle = farm.alleWerte(), w = alle[wahl], p = farm.preis(w.id), d = wandel(w.id), v = farm.verlauf(w.id), depot = farm.depot(w.id);
    tasten.forEach((b, i) => {
      const offen = farm.offen(alle[i]), x = wandel(alle[i].id);
      b.classList.toggle("leer", !offen);
      txt(b.lastElementChild, offen ? proz(x) : "ab ZA " + alle[i].ab);
      vorzeichen(b.lastElementChild, x);
      b.classList.toggle("wahl", i === wahl);
      b.setAttribute("aria-pressed", i === wahl);
    });
    txt(q("#tkurs .h"), w.name);
    txt(q("#tkurs b"), komma(p));
    txt(q("#tkurs em"), proz(d));
    vorzeichen(q("#tkurs em"), d);
    q("#ttier").style.cssText = "--x:" + (d >= 0 ? 5 : 6) + ";--y:0";
    const lo = Math.min(...v), hi = Math.max(...v);
    const l = v.map((y, i) => ((i * 389) / Math.max(1, v.length - 1)).toFixed(1) + " " + (180 - ((y - lo) / (hi - lo || 1)) * 165).toFixed(1)).join("L");
    q("#tchart").style.setProperty("--f", d >= 0 ? "#34d399" : "#f87171");
    q("#tchart .ln").setAttribute("d", l ? "M" + l : "");
    q("#tchart .fl").setAttribute("d", l ? "M" + l + "L389 190L0 190Z" : "");
    txt(q("#tdepot .h"), depot.short ? "Alte Short-Wette" : "Depot: " + zahl(depot.stueck) + " Stück");
    txt(q("#tdepot .mu"), depot.short ? "Verkaufen schließt sie" : depot.stueck ? "Gekauft für " + komma(depot.einstieg) + " je Stück" : "Noch nichts gekauft");
    txt(q("#tdepot>b"), (depot.gewinn < 0 ? "−" : depot.gewinn > 0 ? "+" : "") + zahl(Math.abs(depot.gewinn)));
    vorzeichen(q("#tdepot>b"), depot.gewinn);
    mengen.forEach((m, i) => m.setAttribute("aria-pressed", i === menge));
    const k = kaufbar(w), n = verkaufbar(w);
    txt(q("#tkauf small"), !farm.offen(w) ? "ab Zeitalter " + w.ab : k ? zahl(k) + " für " + komma(k * p) : "Zu wenig Geld");
    txt(q("#tverk small"), depot.short ? "Short schließen" : n ? zahl(n) + " für " + komma(n * p) : "Nichts da");
  }
  tasten.forEach((b, i) => b.addEventListener("click", () => ((wahl = i), zeichnen())));
  mengen.forEach((b, i) => b.addEventListener("click", () => ((menge = i), zeichnen())));
  const fertig = () => (zeichnen(), api.geaendert());
  q("#tkauf").addEventListener("click", () => {
    const w = farm.alleWerte()[wahl], n = kaufbar(w);
    if (!farm.offen(w)) return api.meldung("Kommt mit Zeitalter " + w.ab);
    if (!n || !farm.eroeffnen(w.id, "long", n * farm.preis(w.id))) return api.meldung("Zu wenig Geld");
    fertig();
  });
  q("#tverk").addEventListener("click", () => {
    const w = farm.alleWerte()[wahl], erg = farm.verkaufen(w.id, verkaufbar(w));
    if (erg === null) return api.meldung("Du hast keine Stücke");
    api.meldung("Verkauft: " + (erg < 0 ? "−" : "+") + zahl(Math.abs(erg)) + " Gewinn");
    fertig();
  });
  return (nachricht) => {
    if (nachricht) txt(q("#tnews span"), nachricht);
    zeichnen();
  };
}

// Text und Knopf eines Teils (Bauplan schaltet frei, Geld levelt), gleich für Mining und Zeitmaschine.
function teilZustand({ teile, zahl }, id) {
  const g = teile.besteQ(id), l = teile.level(id);
  return { g, l, bereit: teile.baubar(id), knopf: g < 0 ? "Gesperrt" : "Ausbauen", klein: teile.fertig(id) ? "Fertig" : teile.fehltPlan(id) ? "🔒 Bauplan fehlt" : zahl(teile.kosten(id)),
    prozent: String(Math.round(teile.prozent(id) * 10) / 10).replace(".", ","), name: g < 0 ? "🔒 Plan" : "Lv " + l };
}
function teilAusbauen(api, id, danach) {
  if (api.teile.fertig(id)) return api.meldung("Schon auf höchster Stufe");
  if (api.teile.fehltPlan(id)) return api.meldung("🔒 Bauplan fehlt. Fundort: Gegner und Bosse, Zeitmaschine ab Zeitalter 10, Mining ab Zeitalter 12");
  if (!api.teile.ausbauen(id)) return api.meldung("Zu wenig Geld");
  danach();
  api.geaendert();
}

export function miningSeite(fenster, api) {
  const { farm, teile, zahl } = api;
  const RECHNER = ["Laptop", "Büro-PC", "Gaming-PC", "Grafik-Rig", "Server", "Miner"], STROM = ["Steckdose", "Solar", "Wasser", "Kraftwerk"], TEILE = ["Öko-Strom", "Rechnerteil", "Netzteil", "Kühlung", "Internet", "Regal"];
  const TEIL_ID = ["mi-oekostrom", "mi-rechnerteil", "mi-netzteil", "mi-kuehlung", "mi-internet", "mi-regal"], AUSBAU = [null, null, "netzteil", "kuehlung", "internet", "regale"];
  const q = seiteBauen(
    fenster,
    '<section id="geld-seite"><div class="gs an" id="mining"><div id="mraum"></div><div id="mzeile"><span><span class="mu">Ertrag</span> <b class="go"></b></span><span><span class="mu">Strom</span> <b></b></span><span><span class="mu">Plätze</span> <b></b></span></div>' +
      '<div class="kr" id="mrechner">' + RECHNER.map((n, i) => kachel(i, 2, n)).join("") + '</div><div class="kr vier" id="mstrom">' + STROM.map((n, i) => kachel([6, 7, 0, 1][i], i < 2 ? 2 : 3, n)).join("") + '</div><div class="kr" id="mteile">' + TEILE.map((n, i) => kachel(2 + i, 3, n)).join("") + "</div>" +
      '<div class="zl" id="mkarte"><div><span class="h"></span><br><span class="mu"></span></div><button class="kn" id="mkauf" type="button"><span></span><small></small></button></div></div></section>',
  );
  let wahl = 0, raum = null;
  const tasten = [...kinder(q("#mrechner")), ...kinder(q("#mstrom")), ...kinder(q("#mteile"))];
  function zeichnen() {
    // Strompreise liegen oft unter 1, zahl() würde sie auf 0 runden.
    const preisText = (x) => (x >= 100 ? zahl(x) : x.toLocaleString("de-DE", { maximumSignificantDigits: 3 }));
    const re = farm.rechnerListe(), strom = farm.energieListe(), z = kinder(q("#mzeile")).map((e) => e.lastElementChild);
    txt(z[0], api.btc(farm.btcProStunde()) + " ₿ / Std.");
    txt(z[1], farm.stromFehlt() ? "Geld fehlt" : "−" + zahl(farm.stromProStunde()) + " / Std.");
    txt(z[2], farm.anzahlRechner() + " / " + farm.plaetze());
    const jetzt = re.map((r) => r.anzahl).join();
    if (jetzt !== raum) {
      raum = jetzt;
      let platz = 0, html = "";
      // 4 Regale mit je 5 Böden und 2 Rechnern je Boden, die stärksten zuerst
      for (let i = 5; i >= 0; i--)
        for (let m = 0; m < re[i].anzahl && platz < 40; m++, platz++) {
          const s = platz >> 1;
          html += `<i class="g lauf" style="--x:${i};--y:2;left:${[0.207, 0.402, 0.6, 0.796][s % 4] * 405 + (platz % 2 ? 12 : -12)}px;top:${[0.387, 0.4975, 0.608, 0.719, 0.82][4 - (s >> 2)] * 225.8}px;animation-delay:-${(platz * 0.37) % 1.6}s"></i>`;
        }
      q("#mraum").innerHTML = html;
    }
    tasten.forEach((b, i) => {
      b.classList.toggle("wahl", i === wahl);
      b.setAttribute("aria-pressed", i === wahl);
    });
    kinder(q("#mrechner")).forEach((b, i) => {
      txt(b.lastElementChild, re[i].offen ? "×" + re[i].anzahl : "ZA " + re[i].ab);
      b.classList.toggle("leer", !re[i].anzahl);
    });
    kinder(q("#mstrom")).forEach((b, i) => {
      txt(b.lastElementChild, preisText(strom[i].preisJeWattStunde) + " / Wh");
      b.classList.toggle("leer", i > farm.energieStufe());
      b.style.setProperty("--q", i === farm.energieStufe() ? "#10B981" : "#2A3346");
    });
    kinder(q("#mteile")).forEach((b, i) => {
      const t = teilZustand(api, TEIL_ID[i]);
      txt(b.lastElementChild, t.name);
      b.style.setProperty("--q", t.g < 0 ? "#3a465c" : api.farbe(t.g));
    });
    const [name, info, knopf, klein, arm] = karte();
    txt(q("#mkarte .h"), name);
    txt(q("#mkarte .mu"), info);
    txt(q("#mkauf span"), knopf);
    txt(q("#mkauf small"), klein);
    q("#mkauf").classList.toggle("arm", arm);
  }
  function karte() {
    const geld = api.guthaben();
    if (wahl < 6) {
      const r = farm.rechnerListe()[wahl], p = farm.rechnerPreis(r);
      return [r.name, "Leistung " + zahl(r.hash) + ", braucht " + r.watt + " W", "Kaufen", r.offen ? zahl(p) : "ab Zeitalter " + r.ab, !r.offen || geld < p];
    }
    if (wahl < 10) {
      const i = wahl - 6, s = farm.energieListe()[i], da = i <= farm.energieStufe();
      return [s.name, "Strom kostet " + String(s.preisJeWattStunde).replace(".", ",") + " je Wattstunde", da ? "Gekauft" : "Kaufen", da ? "Fertig" : zahl(s.kauf), da || geld < s.kauf];
    }
    const i = wahl - 10, t = teilZustand(api, TEIL_ID[i]), aus = AUSBAU[i], name = teile.alle().find((x) => x.id === TEIL_ID[i]).name;
    const bonus = t.g < 0 ? "Bauplan fehlt" : "Qualität " + (t.g + 1) + ", Level " + t.l + "/12, +" + t.prozent + " % Leistung";
    if (t.bereit || !aus) return [name, bonus, t.knopf, t.klein, !t.bereit];
    const st = farm.teilStufe(aus), voll = st >= farm.teilMax();
    return [name + " Stufe " + st, farm.teileListe().find((x) => x.id === aus).text + ", " + bonus, voll ? "Fertig" : "Ausbauen", voll ? "Höchste Stufe" : zahl(farm.teilKosten(aus)), voll || geld < farm.teilKosten(aus)];
  }
  tasten.forEach((b, i) => b.addEventListener("click", () => ((wahl = i), zeichnen())));
  q("#mkauf").addEventListener("click", () => {
    let fehler;
    if (wahl < 6) fehler = farm.rechnerKaufen(farm.rechnerListe()[wahl]);
    else if (wahl < 10) fehler = farm.energieKaufen(wahl - 6);
    else {
      const i = wahl - 10;
      if (!AUSBAU[i] || teile.baubar(TEIL_ID[i])) return teilAusbauen(api, TEIL_ID[i], zeichnen);
      fehler = farm.teilKaufen(AUSBAU[i]);
    }
    if (fehler) return api.meldung(fehler);
    zeichnen();
    api.geaendert();
  });
  return zeichnen;
}

// ---------- Zeitreise ----------

export function zeitreiseSeite(fenster, api) {
  const { teile } = api, ids = teile.alle().filter((t) => t.gruppe === "zeit");
  const q = seiteBauen(
    fenster,
    '<section id="zeit-seite"><div id="zkopf"><span class="h go"></span><span id="zperma" style="margin-left:auto"></span></div><div id="zbuehne"><i id="zmaschine"></i><i id="zwirbel"></i><span class="h" id="zstand"></span></div>' +
      '<div class="kr" id="zteile">' + ids.map((t) => `<button class="kl" type="button">${G44(t.nr % 8, t.nr < 8 ? 4 : 5)}<span>${t.name}</span><em></em><small>${t.kurz || t.text}</small><b></b></button>`).join("") + "</div>" +
      '<div class="zl" id="zkarte"><div><span class="h"></span><br><span class="mu"></span></div><button class="kn" id="zbau" type="button"><span></span><small></small></button></div>' +
      '<div id="zsprung"><div><span id="zpunkte"></span><span>Alles bleibt</span><span id="zgegner"></span><span>Start in Zeitalter 1</span></div><button class="kn" id="zstart" type="button">Zeitreise<small></small></button></div></section>',
  );
  let wahl = 0;
  const karten = kinder(q("#zteile"));
  function zeichnen() {
    const da = ids.filter((t) => teile.besteQ(t.id) >= 0).length, auf = api.zeitreiseFrei();
    txt(q("#zkopf .h"), "Zeitreisen: " + api.zeitreisen() + (api.zeitreisen() ? ", Level " + api.reise().level + " (Ertrag +" + Math.round((api.reise().ertrag - 1) * 100) + " %)" : ""));
    txt(q("#zperma"), api.permaPunkte() + " Perma-Punkte");
    q("#zmaschine").style.setProperty("--m", da === ids.length ? 2 : da ? 1 : 0);
    q("#zwirbel").classList.toggle("an", da === ids.length);
    txt(q("#zstand"), da === ids.length ? "Zeitmaschine läuft" : da + "/" + ids.length + " Teile");
    karten.forEach((b, i) => {
      const t = teilZustand(api, ids[i].id);
      txt(b.lastElementChild, t.name);
      txt(b.children[2], "+" + (t.g < 0 ? 0 : t.prozent) + " %");
      b.classList.toggle("leer", t.g < 0);
      b.classList.toggle("up", !!t.bereit);
      b.style.setProperty("--q", t.g < 0 ? "#3a465c" : api.farbe(t.g));
      b.classList.toggle("wahl", wahl === i);
      b.setAttribute("aria-pressed", wahl === i);
    });
    const t = teilZustand(api, ids[wahl].id);
    txt(q("#zkarte .h"), ids[wahl].name);
    txt(q("#zkarte .mu"), t.g < 0 ? "Bauplan fehlt noch, bringt " + ids[wahl].text : "Qualität " + (t.g + 1) + ", Level " + t.l + "/12, +" + t.prozent + " % " + ids[wahl].text);
    txt(q("#zbau span"), t.knopf);
    txt(q("#zbau small"), t.klein);
    q("#zbau").classList.toggle("arm", !t.bereit);
    txt(q("#zpunkte"), "+" + api.neuePunkte() + " Perma-Punkte");
    txt(q("#zgegner"), api.gegnerFaktor() > 1 ? "Gegner ×" + api.gegnerFaktor().toFixed(2).replace(".", ",") : "Gegner gleich stark");
    q("#zstart").classList.toggle("zu", !auf);
    txt(q("#zstart small"), auf ? "starten" : "nach Boss 12");
  }
  karten.forEach((b, i) => b.addEventListener("click", () => ((wahl = i), zeichnen())));
  q("#zbau").addEventListener("click", () => teilAusbauen(api, ids[wahl].id, zeichnen));
  q("#zstart").addEventListener("click", () => (api.zeitreiseFrei() ? api.zeitreise() : api.meldung("Die Zeitreise öffnet sich nach dem Boss von Zeitalter 12")));
  return zeichnen;
}

// ---------- Mech ----------

export function mechSeite(fenster, api) {
  const { bauteile: bt, drohne: dr, zahl } = api;
  const dez = (v) => (v < 0 ? "−" : "+") + String(Math.round(Math.abs(v) * 100) / 100).replace(".", ",") + " %";
  const p = (v) => String(Math.round(v * 1000) / 10).replace(".", ",") + " %";
  const q = seiteBauen(
    fenster,
    '<section id="ausruestung-bereich"><div id="werte-zeile"><span><span class="go">DPS</span> <b id="dps"></b></span><span><span class="go">Kampfkraft</span> <b id="kk2"></b></span></div>' +
      '<div id="buehne"><canvas id="mechbild" width="810" height="692" role="img" aria-label="Dein Mech"></canvas><video id="mechdreh" muted playsinline preload="none" aria-hidden="true"></video><span id="funken" aria-hidden="true"><i style="--x:-34px;--y:22px;--t:0s"></i><i style="--x:-22px;--y:-18px;--t:0.04s"></i><i style="--x:-40px;--y:4px;--t:0.08s"></i><i style="--x:14px;--y:-24px;--t:0.02s"></i><i style="--x:26px;--y:10px;--t:0.1s"></i><i style="--x:-8px;--y:30px;--t:0.06s"></i></span></div>' +
      '<div id="tabs" role="tablist">' + ["Bauteile", "Munition", "Drohne", "Farbe", "Werte", "Ziel"].map((n) => `<button class="tab" role="tab" type="button">${n}</button>`).join("") + "</div>" +
      '<div class="seite" id="bauteile"><div id="raster">' + BAUTEILE.map((b, i) => `<button class="pl" type="button"><i style="background-position:${-38 * i}px 0"></i><span>${b[0]}</span><em></em><small>${b[1]}</small><b></b></button>`).join("") + "</div>" +
      '<div id="karte"><div><span class="h" id="kname"></span><br><span class="mu" id="kinfo"></span></div><button class="mal" type="button">×1</button><button class="mal" type="button">×12</button><button class="mal" type="button">MAX</button><button class="kn" id="bauen" type="button">Ausbauen<small id="kosten"></small></button></div>' +
      '<div id="evo"><b class="go" id="evotext"></b><div class="bal"><i id="evobalken"></i></div><span id="evozahl"></span></div></div>' +
      '<div class="seite" id="munition"><div id="munis">' + MUNITION.map((m, i) => `<button class="mu12" type="button"><span class="kug" style="background-position:${-60 * i}px 0"></span><b>${m.name}</b><span></span><small></small></button>`).join("") + "</div>" +
      '<div id="mkarte"><div><span class="h" id="mname"></span><br><span class="mu" id="minfo"></span></div><button class="mal" type="button">×1</button><button class="mal" type="button">×12</button><button class="kn" id="mbauen" type="button">Ausbauen<small id="mkosten"></small></button></div><button id="mbild" type="button" style="width:100%;margin-top:6px;padding:8px;border-radius:8px;border:1px solid #2b6c8f;background:#0d2236;color:inherit;font:inherit"></button></div>' +
      '<div class="seite" id="drohne"><div id="drohnen">' + Array.from({ length: DROHNEN }, (_, i) => `<div class="mu12 dr"><span class="kug" style="background-image:url(bilder/sammler/${i + 1}.webp)"></span><b>${api.qualitaet(i)}</b><span></span></div>`).join("") + "</div>" +
      '<div id="dkarte"><div><span class="h" id="dname"></span><br><span class="mu" id="dinfo"></span></div><button class="mal" type="button">×1</button><button class="mal" type="button">×12</button><button class="kn" id="dbauen" type="button">Ausbauen<small id="dkosten"></small></button></div></div>' +
      '<div class="seite" id="farbe"><div class="h" style="padding:6px 8px 0"><b style="background:#e0312e;color:#fff;border-radius:4px;padding:0 4px;font-size:10px">NEW</b> Dein Mech-Aussehen</div><div id="skins" style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:6px 8px">' + Array.from({ length: 12 }, (_, i) => `<button class="mu12 sk" type="button" style="height:64px"><img loading="lazy" alt="" src="bilder/album/mech-${i + 1}.webp" style="max-width:100%;height:40px;object-fit:contain"><b>Evo ${i + 1}</b></button>`).join("") + '</div><div id="farben">' + [["Original", "#74747f", "#3a6f86"], ...FARBEN].map(([n, p, a]) => `<button class="mu12 fa" type="button" style="--p:${p};--a:${a}"><i></i><b>${n}</b></button>`).join("") + "</div>" +
      '<div id="fkarte"><span class="h">Eigene Farbe</span><label>Panzer <input type="color" id="fpanzer"></label><label>Waffen, Visier <input type="color" id="fakzent"></label></div></div>' +
      '<div class="seite" id="werte"><dl></dl></div>' +
      '<div class="seite" id="ziel" style="overflow-y:auto"><div class="h" style="padding:6px 8px"><b style="background:#e0312e;color:#fff;border-radius:4px;padding:0 4px;font-size:10px">NEW</b> Ziel-Drohne: markiert Gegner, der Mech greift sie an</div>' +
      ZIEL_UPDATES.map((_, i) => '<button class="zu1" type="button" style="background:#0d2236 url(bilder/drohne/ziel-' + String(i + 1).padStart(2, "0") + '.webp) 6px center/28px no-repeat!important;padding-left:40px!important;display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;text-align:left;padding:9px 10px;margin:0 0 6px;border:1px solid #2a6f8f;border-radius:8px;background:#0d2236;color:#dff6ff;font:inherit"><span></span><b></b></button>').join("") + "</div></section>",
  );
  const alle = (w) => [...q(".uhtml").querySelectorAll(w)];
  const teile = alle(".pl"), reiter = alle(".tab"), seiten = alle(".seite"), mengen = alle("#karte .mal"), mMengen = alle("#mkarte .mal"), munis = alle("#munis .mu12"), dMengen = alle("#dkarte .mal"), drohnen = alle(".dr"), farben = alle(".fa"), skins = alle(".sk");
  let tab = 0, wahl = 0, menge = 0, malt = false, mWahl = bt.muniOffen() - 1, mMenge = 1, dMenge = 1;
  // ×1 und ×12 bauen das gewählte Teil, MAX alle Teile (billige zuerst)
  const auftrag = () => (menge === 2 ? [null, 12] : [wahl, [1, 12][menge]]);
  const gesucht = (evo) => "Nächster Bauplan: " + api.bauplaene.fundort(bt.nummer(wahl, evo));
  // Warum die gewählte Munition noch fehlt
  const muniZu = () => (mWahl >= bt.evo() ? "Kommt mit Evo " + (mWahl + 1) : "Bauplan: Zeitalter " + mWahl + ", Level 90");
  const fehlt = () => (menge === 2 ? api.bauplaene.mech() < Math.min(MECH_PLAENE, 12 * bt.evo()) : !bt.hatPlan(wahl));
  let gemalt = 0;
  function malen(jetzt = performance.now()) {
    if (fenster.hidden || document.hidden) {
      // Werkstatt-Video läuft einmal je Öffnen (Harry 24.12.): beim Schließen zurückspulen
      const v = q("#mechdreh");
      v.pause();
      if (fenster.hidden && v.currentTime) v.currentTime = 0;
      return void (malt = false);
    }
    malt = true;
    requestAnimationFrame(malen);
    const v = q("#mechdreh");
    if (jetzt - gemalt < (window.EFFEKTE === "voll" ? 15 : 30) || (v.classList.contains("an") && !v.paused)) return; // Akku: 30 Bilder, unter dem Video gar nicht
    gemalt = jetzt;
    api.malen(q("#mechbild"));
  }
  // TASK-216: Wartungs-Video, nur bei offener Mech-Seite geladen; ohne Video, bei eigener Farbe oder "weniger Bewegung" bleibt das Standbild
  function dreh(evo) {
    const v = q("#mechdreh"), datei = { 1: "bilder/video/mech-evo1-wartung.mp4", 2: "bilder/video/mech-evo2-wartung.mp4", 3: "bilder/video/mech-evo3-wartung.mp4", 4: "bilder/video/mech-evo4-wartung.mp4", 5: "bilder/video/mech-evo5-wartung.mp4", 6: "bilder/video/mech-evo6-wartung.mp4", 7: "bilder/video/mech-evo7-wartung.mp4", 8: "bilder/video/mech-evo8-wartung.mp4", 9: "bilder/video/mech-evo9-wartung.mp4", 10: "bilder/video/mech-evo10-wartung.mp4", 11: "bilder/video/mech-evo11-wartung.mp4", 12: "bilder/video/mech-evo12-wartung.mp4" }[evo];
    if (fenster.hidden || !datei || window.EFFEKTE === "aus" || api.mechFarbe() || matchMedia("(prefers-reduced-motion: reduce)").matches) return v.pause(), v.classList.remove("an");
    if (v.dataset.datei !== datei) {
      v.muted = true;
      if (!v.dataset.datei) v.addEventListener("playing", () => v.classList.add("an"));
      v.classList.remove("an");
      v.src = v.dataset.datei = datei;
    }
    if (v.paused && !v.ended) v.play().catch(() => {});
  }
  function zeichnen() {
    if (!malt) malen();
    const w = api.werte(), e = bt.evo(), l = bt.level(wahl), plan = bt.plan(...auftrag()), name = BAUTEILE[wahl];
    dreh(api.ansicht());
    txt(q("#dps"), zahl(w.dps));
    txt(q("#kk2"), zahl(w.kraft));
    reiter.forEach((t, i) => t.setAttribute("aria-selected", i === tab));
    seiten.forEach((s, i) => s.classList.toggle("an", i === tab));
    teile.forEach((b, i) => {
      txt(b.lastElementChild, bt.hatPlan(i) ? "Lv " + bt.level(i) : "🔒");
      txt(b.children[2], dez(bt.wert(i)));
      b.style.setProperty("--q", api.farbe(bt.level(i) - 1));
      b.classList.toggle("ohne", !bt.hatPlan(i));
      const bau = bt.plan(i, 1);
      b.classList.toggle("up", bau.length > 0 && api.guthaben() >= bt.kosten(bau[0][1]));
      b.classList.toggle("wahl", i === wahl && menge !== 2);
      b.setAttribute("aria-pressed", i === wahl);
    });
    const jetzt = name[1] + " " + dez(bt.wert(wahl));
    txt(q("#kname"), menge === 2 ? "Alle Bauteile" : name[0] + " " + l + "/12");
    txt(q("#kinfo"), menge === 2 ? "Bis das Geld reicht, billige zuerst" : !bt.hatPlan(wahl) ? gesucht(e) : l >= 12 ? jetzt + (e >= 12 ? ", fertig" : bt.hatPlan(wahl, e + 1) ? ", Bauplan Evo " + (e + 1) + " da" : ". " + gesucht(e + 1)) : jetzt + " auf " + dez(bt.wert(wahl, menge ? 12 : l + 1)));
    txt(q("#kosten"), plan.length ? zahl(bt.preis(plan)) : fehlt() ? "🔒 Bauplan fehlt" : "Fertig");
    q("#bauen").classList.toggle("arm", !plan.length || api.guthaben() < bt.kosten(plan[0][1]));
    mengen.forEach((m, i) => m.setAttribute("aria-pressed", i === menge));
    txt(q("#evotext"), "Evo " + e);
    q("#evobalken").style.width = (bt.summe() - 12) / 1.32 + "%";
    txt(q("#evozahl"), e < 12 ? teile.filter((_, i) => bt.level(i) >= 12).length + "/12 Teile für Evo " + (e + 1) : "Höchste Evo");
    const offen = bt.muniOffen();
    munis.forEach((m, i) => {
      m.style.setProperty("--q", api.farbe(i));
      m.classList.toggle("aus", i >= offen);
      const mp = i < offen && bt.muniPreis(i, 1);
      m.classList.toggle("up", !!mp && api.guthaben() >= mp);
      m.classList.toggle("an", i === offen - 1);
      m.classList.toggle("wahl", i === mWahl);
      m.setAttribute("aria-pressed", i === mWahl);
      txt(m.children[2], bt.munition(i).text);
      txt(m.children[3], i < offen ? "Lv " + bt.muniLevel(i) + (i < offen - 1 ? " · 30 %" : "") : i < e ? "Bauplan" : "Evo " + (i + 1));
    });
    const ml = bt.muniLevel(mWahl), zu = mWahl >= offen, preis = bt.muniPreis(mWahl, mMenge);
    txt(q("#mname"), bt.munition(mWahl).name + (zu ? "" : " " + ml + "/12"));
    txt(q("#minfo"), zu ? muniZu() : ml >= 12 ? bt.munition(mWahl).text + ", fertig" : "Lv " + Math.min(12, ml + mMenge) + ": " + bt.munition(mWahl, Math.min(12, ml + mMenge)).text + ", " + dez(0.5 * Math.min(12 - ml, mMenge)) + " Schaden für immer");
    txt(q("#mkosten"), zu ? "Gesperrt" : ml >= 12 ? "Fertig" : zahl(preis));
    const bild = api.muniBild() || bt.evo();
    txt(q("#mbild"), zu ? "Aussehen: erst freischalten" : bild === mWahl + 1 ? "✓ NEW · Schüsse sehen so aus" : "NEW · Dieses Aussehen benutzen");
    q("#mbauen").classList.toggle("arm", !preis || api.guthaben() < bt.muniPreis(mWahl, 1));
    mMengen.forEach((b, i) => b.setAttribute("aria-pressed", mMenge === [1, 12][i]));
    const nr = dr.nr(), kann = dr.kaufbar(dMenge), je = (f) => dez(f() * 100) + (kann ? " auf " + dez(f(kann) * 100) : "");
    drohnen.forEach((d, i) => {
      d.style.setProperty("--q", api.farbe(i));
      d.classList.toggle("aus", i > nr);
      d.classList.toggle("up", i === nr && !!dr.kaufbar(1) && api.guthaben() >= dr.preis(1));
      d.classList.toggle("wahl", i === nr);
      txt(d.children[2], i < nr ? "Lv 12/12" : i === nr ? "Lv " + dr.level() + "/12" : i < dr.plaene() ? "Bauplan da" : "Boss Zeitalter " + i);
    });
    txt(q("#dname"), api.qualitaet(nr) + " " + dr.level() + "/12");
    txt(q("#dinfo"), ("Geld " + je(dr.geld) + ", Baupläne " + je(dr.bauplaene) + (kann ? "" : dr.fertig() ? ", fertig" : ". Nächste: Boss Zeitalter " + (nr + 1))).replaceAll(" %", "\u00a0%")); // Zahl und % nicht trennen
    txt(q("#dkosten"), kann ? zahl(dr.preis(dMenge)) : dr.fertig() ? "Fertig" : "🔒 Bauplan fehlt");
    q("#dbauen").classList.toggle("arm", !kann || api.guthaben() < dr.preis(1));
    dMengen.forEach((b, i) => b.setAttribute("aria-pressed", dMenge === [1, 12][i]));
    const sk = api.skin() || bt.evo();
    skins.forEach((b, i) => ((b.hidden = i >= bt.evo()), b.classList.toggle("wahl", i + 1 === sk), b.setAttribute("aria-pressed", i + 1 === sk)));
    const fa = api.mechFarbe(), fw = fa ? FARBEN.findIndex((f) => f[1] === fa[0] && f[2] === fa[1]) + 1 || -1 : 0;
    farben.forEach((b, i) => (b.classList.toggle("wahl", i === fw), b.setAttribute("aria-pressed", i === fw)));
    q("#fkarte").classList.toggle("wahl", fw < 0);
    // Nicht überschreiben, während die Farbauswahl offen ist
    [q("#fpanzer"), q("#fakzent")].forEach((f, i) => f === f.getRootNode().activeElement || (f.value = (fa || FARBEN[0].slice(1))[i]));
    zielKnoepfe.forEach((b, i) => {
      const zd = api.zielDrohne, s = zd.stufe(i), zu = s >= zd.max();
      txt(b.firstChild, ZIEL_UPDATES[i][0] + " " + s + "/12 · " + ZIEL_UPDATES[i][1](s || 1) + (s ? "" : " (ab Stufe 1)"));
      txt(b.lastChild, s >= 12 ? "Fertig" : zu ? "ab Zeitalter " + (s + 1) : zahl(zd.preis(i)));
      b.style.opacity = !zu && api.guthaben() >= zd.preis(i) ? 1 : 0.55;
    });
    if (tab !== 4) return;
    const zeilen = [...api.kernwerte(), ["Munition", bt.munition().name + " Lv " + bt.muniLevel(offen - 1) + ": " + bt.munition().text]];
    const html = zeilen.map((z) => `<div><dt>${z[0]}</dt><dd>${z[1]}</dd></div>`).join("");
    if (q("#werte dl").dataset.t !== html) q("#werte dl").innerHTML = q("#werte dl").dataset.t = html;
  }
  reiter.forEach((b, i) => b.addEventListener("click", () => ((tab = i), zeichnen())));
  const zielKnoepfe = alle(".zu1");
  zielKnoepfe.forEach((b, i) =>
    b.addEventListener("click", () => {
      if (!api.zielDrohne.kaufen(i)) return;
      blitzen(b);
      api.geaendert();
    }),
  );
  teile.forEach((b, i) =>
    b.addEventListener("click", () => {
      wahl = i;
      if (menge === 2) menge = 0;
      zeichnen();
    }),
  );
  mengen.forEach((b, i) => b.addEventListener("click", () => ((menge = i), zeichnen())));
  munis.forEach((b, i) => b.addEventListener("click", () => ((mWahl = i), zeichnen())));
  mMengen.forEach((b, i) => b.addEventListener("click", () => ((mMenge = [1, 12][i]), zeichnen())));
  dMengen.forEach((b, i) => b.addEventListener("click", () => ((dMenge = [1, 12][i]), zeichnen())));
  skins.forEach((b, i) => b.addEventListener("click", () => (api.skinSetzen(i + 1), blitzen(q("#mechbild")), zeichnen())));
  farben.forEach((b, i) => b.addEventListener("click", () => (api.mechFarbeSetzen(i ? FARBEN[i - 1].slice(1) : null), blitzen(q("#mechbild")), zeichnen())));
  for (const f of [q("#fpanzer"), q("#fakzent")]) f.addEventListener("change", () => (api.mechFarbeSetzen([q("#fpanzer").value, q("#fakzent").value]), f.blur(), zeichnen()));
  q("#dbauen").addEventListener("click", () => {
    if (dr.fertig()) return api.meldung("Schon auf höchster Stufe");
    if (!dr.kaufbar(1)) return api.meldung("Der Bauplan der nächsten Drohne kommt vom Boss von Zeitalter " + (dr.nr() + 1));
    const alt = dr.nr(), n = dr.bauen(dMenge);
    if (!n) return api.meldung("Zu wenig Geld. Besiegte Gegner bringen Beute");
    api.zaehlen("mech", n);
    blitzen(drohnen[dr.nr()]);
    api.meldung(dr.nr() > alt ? "Neue Drohne: " + api.qualitaet(dr.nr()) : "Drohne +" + n + " Level");
    zeichnen();
    api.geaendert();
  });
  // Nur Aussehen; die Munition der eigenen Evo heißt 0 und wandert beim nächsten Evo mit
  q("#mbild").addEventListener("click", () => {
    if (mWahl >= bt.muniOffen()) return api.meldung(muniZu());
    api.muniBildSetzen(mWahl + 1 === bt.evo() ? 0 : mWahl + 1);
    zeichnen();
  });
  q("#mbauen").addEventListener("click", () => {
    if (mWahl >= bt.muniOffen()) return api.meldung(muniZu());
    if (bt.muniLevel(mWahl) >= 12) return api.meldung("Schon auf Level 12");
    const n = bt.muniBauen(mWahl, mMenge);
    if (!n) return api.meldung("Zu wenig Geld. Besiegte Gegner bringen Beute");
    api.zaehlen("mech", n);
    blitzen(munis[mWahl]);
    api.meldung(bt.munition(mWahl).name + " +" + n + " Level");
    zeichnen();
    api.geaendert();
  });
  q("#bauen").addEventListener("click", () => {
    const [teil, n] = auftrag();
    if (!bt.plan(teil, n).length) return api.meldung(fehlt() ? "🔒 Bauplan fehlt. Fundort: " + api.bauplaene.fundort(teil === null ? api.bauplaene.mech() : bt.nummer(teil)) : "Schon auf Level 12");
    const altMuni = bt.muniOffen(), { gebaut, evo } = bt.bauen(teil, n), neuMuni = bt.muniOffen() > altMuni;
    api.zaehlen("mech", gebaut);
    if (neuMuni) mWahl = bt.muniOffen() - 1;
    if (!gebaut) return api.meldung("Zu wenig Geld. Besiegte Gegner bringen Beute");
    for (const b of teil === null ? teile : [teile[teil]]) blitzen(b);
    blitzen(q("#mechbild"));
    api.meldung(evo ? "EVO " + evo + "!" + (neuMuni ? " Neue Munition: " + bt.munition().name : "") : gebaut + " Level gebaut");
    zeichnen();
    api.geaendert();
  });
  return zeichnen;
}

// ---------- Kampf-Anzeige ----------

// Liegt über der Bühne. Obere Kante = Kopfzeile des Entwurfs (42 px), untere = seine Leiste (48 px).
export function kampfAnzeige(szene, api) {
  const { bauteile: bt, zahl } = api;
  const wirt = document.createElement("div");
  wirt.id = "anzeige";
  szene.append(wirt);
  const schatten = wirt.attachShadow({ mode: "open" });
  schatten.innerHTML =
    '<link rel="stylesheet" href="css/artefakt-ui.css?v=171"><link rel="stylesheet" href="css/holo-b.css?v=171"><div class="uhtml kampf" hidden><div id="spiel">' +
    '<button id="ziele-knopf" type="button" aria-label="Ziele"><span><span id="zielwort">Gegner</span> <b class="go" id="zielzahl"></b></span><span id="zielrechts"></span><div class="bal"><i id="zielbalken"></i></div></button>' +
    '<div id="stufe"><span class="h" id="stufe-text"></span><div class="bal"><i id="wellenbalken"></i></div></div>' +
    '<button id="tempo" class="h" type="button"></button>' +
    '<div id="boss-knopf" hidden><div><span id="bossname"></span><span id="bosszahl"></span></div><div class="bal"><i id="bossbalken"></i></div><div class="bal" id="wutleiste" title="Wut"><i id="wutbalken"></i></div></div>' +
    '<button id="herausfordern" class="h" type="button" hidden>Boss herausfordern</button>' +
    '<button id="weiter" class="h" type="button" hidden>Level bleibt stehen<br><b>Antippen: weiter</b></button>' +
    '<div id="leben"><div><b class="h" id="lebenevo"></b><span id="lebenzahl"></span></div><div class="bal"><i></i><u></u></div><div id="evoseg">' + "<s></s>".repeat(12) + '</div></div>' +
    '<div id="muni-anzeige"><span id="muniname"></span><span id="munisym"></span></div>' +
    '<div id="skills"><button id="auto" class="h" type="button">Auto<br><span id="autotext"></span></button></div></div></div>';
  let lebenVorher = 1, evoVorher = 0;
  const q = (s) => schatten.querySelector(s), tafel = q(".uhtml");
  q("link").addEventListener("load", () => (tafel.hidden = false));
  new ResizeObserver(() => requestAnimationFrame(() => {
    const f = szene.clientWidth / 405;
    if (!f) return;
    const hoch = szene.clientHeight / f + 90;
    tafel.style.zoom = f;
    tafel.style.height = q("#spiel").style.height = hoch + "px";
    q("#spiel").style.setProperty("--mech", hoch - 98 + "px");
  })).observe(szene);
  q("#ziele-knopf").addEventListener("click", api.ziele);
  q("#herausfordern").addEventListener("click", api.boss);
  q("#weiter").addEventListener("click", api.levelWeiter);
  q("#tempo").addEventListener("click", api.tempoWechseln);
  q("#auto").addEventListener("click", () => (api.autoSetzen(!api.auto()), api.geaendert()));
  let gezeigt = "";
  return (z) => {
    const ko = z.kosmos, m = z.spielerLeben / z.maxLeben, evo = bt.evo();
    txt(q("#zielzahl"), ko ? "Bestes " + ko.beste : z.lebend + "/" + z.gesamt);
    q("#zielwort").hidden = !!ko;
    txt(q("#zielrechts"), api.frei("dungeons") ? "Schlüssel " + api.schluessel() : "Ziele");
    q("#zielrechts").classList.toggle("neu", api.zieleNeu());
    txt(q("#tempo"), api.tempo() + "×");
    q("#tempo").setAttribute("aria-label", "Kampf-Tempo " + api.tempo() + "-fach, antippen zum Wechseln");
    q("#zielbalken").style.width = api.fortschritt() * 100 + "%";
    txt(q("#stufe-text"), z.boss ? "Boss · " + Math.ceil(z.bossRest) + " Sek." : ko ? "Stockwerk " + ko.welle : "Level " + z.stufe + "/100" + (z.elite ? " · Elite" : ""));
    q("#wellenbalken").style.width = (z.boss ? (100 * z.bossRest) / 30 : Math.min(100, ko ? ((ko.welle - 1) % 10) * 10 + 10 : z.stufe)) + "%";
    const g = z.gegner.find((x) => (x.boss || x.zwischen) && x.leben > 0);
    q("#boss-knopf").hidden = !g;
    q("#herausfordern").hidden = !z.bossWartet;
    q("#weiter").hidden = !z.haelt || z.bossWartet;
    if (g) {
      const p = Math.ceil((100 * g.leben) / g.maxLeben);
      txt(q("#bossname"), g.boss ? "Boss Zeitalter " + api.zeitalterNummer() : "Anführer");
      txt(q("#bosszahl"), p + " %");
      q("#bossbalken").style.width = p + "%";
      q("#wutleiste").hidden = !g.boss;
      q("#wutbalken").style.width = z.bossWut * 100 + "%";
    }
    txt(q("#lebenevo"), "Evo " + evo);
    txt(q("#lebenzahl"), zahl(Math.ceil(z.spielerLeben)) + " / " + zahl(Math.ceil(z.maxLeben)));
    for (const b of ["i", "u"]) q("#leben .bal " + b).style.width = m * 100 + "%";
    q("#leben").classList.toggle("not", m < 0.25);
    // Heilen: Lichtlauf. Evo-Aufstieg: kurzes Aufleuchten. 12 Abschnitte = Teile auf Level 12.
    const anstoss = (k) => { const l = q("#leben"); l.classList.remove(k); void l.offsetWidth; l.classList.add(k); };
    if (m > lebenVorher + 0.04) anstoss("heilt");
    if (evoVorher && evo > evoVorher) anstoss("auf");
    lebenVorher = m;
    evoVorher = evo;
    const voll = Array.from({ length: 12 }, (_, i) => bt.level(i)).filter((l) => l >= 12).length;
    q("#evoseg").childNodes.forEach((e, i) => { e.className = evo >= 12 || i < voll ? "voll" : i === voll ? "naechst" : ""; });
    txt(q("#muniname"), z.nachladen > 0 ? "…" : String(z.muni));
    const sym = q("#munisym");
    const n = bt.muniOffen(); // wirkt nur, was Evo erreicht und Bauplan hat
    if (sym.childElementCount !== n) sym.innerHTML = Array.from({ length: n }, (_, i) => `<i class="mz${i === n - 1 ? " neu" : ""}" style="background-position-x:${-22 * i}px" title="${MUNITION[i].name}"></i>`).join("");
    const skills = api.skills(), auto = api.auto(), k = skills.map((s) => s.key).join();
    q("#auto").hidden = !skills.length;
    q("#auto").setAttribute("aria-pressed", auto);
    txt(q("#autotext"), auto ? "an" : "aus");
    if (k !== gezeigt) {
      gezeigt = k;
      q("#skills").querySelectorAll(".sk").forEach((b) => b.remove());
      for (const s of skills) {
        const b = document.createElement("button");
        b.className = "sk";
        b.type = "button";
        b.setAttribute("aria-label", s.name);
        b.innerHTML = '<span class="bild"></span><i></i><em></em>';
        b.firstChild.style.backgroundImage = s.bild;
        b.addEventListener("click", () => api.skillTippen(s.key, s.name));
        q("#auto").before(b);
      }
    }
    q("#skills").querySelectorAll(".sk").forEach((b, i) => {
      const r = skills[i].rest;
      b.classList.toggle("an", !r.passiv && r.anteil === 0);
      b.children[1].style.height = r.anteil * 100 + "%";
      txt(b.lastChild, r.vorrat + "/" + r.lager);
    });
  };
}
