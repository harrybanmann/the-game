// Spiel-Effekte (Animations-Chat, Harry 25.12.). Haengt sich nur an Klicks und DOM-Aenderungen an, aendert keinen Spiel-Code.
// Effekte aus: nichts; sparsam: halb so viele Teilchen. Gezeichnet wird nur, solange etwas laeuft (iPhone-Akku).
// Weitere Effekte; nur hier geladen, damit index.html eine Zeile behaelt. ?v ueberall gleich wie in index.html.
import "./anim-dungeon.js?v=170";
import "./anim-belohnung.js?v=170";
import "./anim-seiten.js?v=170";
export const aus = () => window.EFFEKTE === "aus" || matchMedia("(prefers-reduced-motion: reduce)").matches;
// Harry 25.12.: nur gezeichnete Formen sehen billig aus. Diese Effekte bleiben aus, bis gemalte Bilder da sind.
export const OHNE_BILD = false;
// noch nicht von Harry abgenommen (Artefakt "12:21 Abnahme"): nur mit globalThis.ANIM_PROBE
export const probe = () => globalThis.ANIM_PROBE === true;
export const viel = (n) => Math.ceil(window.EFFEKTE === "sparsam" ? n / 2 : n);
const zufall = (a, b) => a + Math.random() * (b - a);
const mitte = (el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };

let cv = null, g = null, laeuft = [];
// Ein Effekt: malen(g, anteil 0..1, breite, hoehe) fuer "dauer" Sekunden
export function effekt(dauer, malen) {
  if (aus()) return;
  if (!cv) {
    cv = document.createElement("canvas");
    cv.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;pointer-events:none;z-index:70";
    cv.setAttribute("aria-hidden", "true");
    document.body.append(cv);
    g = cv.getContext("2d");
  }
  laeuft.push({ dauer, malen, start: performance.now() });
  if (laeuft.length === 1) requestAnimationFrame(bild);
  cv.hidden = false;
}
function bild(jetzt) {
  const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) Object.assign(cv, { width: Math.round(w * d), height: Math.round(h * d) });
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, w, h);
  laeuft = laeuft.filter((e) => {
    const u = Math.max(0, (jetzt - e.start) / 1000 / e.dauer);
    if (u >= 1) return false;
    g.save();
    e.malen(g, u, w, h);
    g.restore();
    return true;
  });
  if (laeuft.length) requestAnimationFrame(bild);
  else cv.hidden = true;
}

// Gemalte Bildstreifen (Grafik 2): n gleich breite Felder nebeneinander. Vorab laden, sonst fehlt der erste Effekt –
// aber erst nach dem Start (6 s), sonst bremsen sie den ersten Bildschirm (rund 1,6 MB).
export const streifen = (name, n) => {
  const b = typeof Image === "undefined" ? null : new Image();
  if (b) setTimeout(() => (b.src = "bilder/effekte/" + name + ".webp"), 6000);
  return { n, b };
};
const SAEULE = streifen("01-lichtsaeule-8x384x768", 8), MUENZE = streifen("04-muenze-8x96x96", 8), FUNKEN = streifen("03-schweissblitz-6x256x256", 6), WELLE = streifen("02-boss-druckwelle-8x512x512", 8), KISTE = streifen("05-raketenkiste-6x192x192", 6), DECKEL = streifen("11-raketenkiste-auf-4x192x192", 4);
export const da = (s) => !!s.b?.complete && s.b.naturalWidth > 0;
export function feld(s, i, x, y, w, h) {
  const fw = s.b.naturalWidth / s.n;
  g.drawImage(s.b, fw * i, 0, fw, s.b.naturalHeight, x, y, w, h);
}

function glanz(x, y, r, farbe) {
  const v = g.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
  v.addColorStop(0, farbe);
  v.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = v;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
function blitz(x1, y1, x2, y2, weit, farbe, dick) {
  g.strokeStyle = farbe;
  g.lineWidth = dick;
  g.beginPath();
  g.moveTo(x1, y1);
  for (let i = 1; i < 9; i++) g.lineTo(x1 + ((x2 - x1) * i) / 9 + zufall(-weit, weit), y1 + ((y2 - y1) * i) / 9 + zufall(-weit, weit));
  g.lineTo(x2, y2);
  g.stroke();
}

// Wo die Kampf-Buehne gerade liegt (verdeckt oder nicht da: ganzes Fenster)
function buehne() {
  const f = document.querySelector("iframe");
  const r = f && f.getBoundingClientRect();
  return { f, r: r && r.width ? r : { x: 0, y: 0, width: innerWidth, height: innerHeight } };
}

// 1) Zeitreise: der schraege Zeitriss am Himmel reisst auf und zieht den Mech hinein.
// Riss und Mech werden sofort beim Antippen geholt, danach setzt das Spiel alles zurueck.
export function zeitreise() {
  const { f, r } = buehne(), win = f?.contentWindow, doc = f?.contentDocument;
  const bild = doc?.querySelector("#tz .ri"), riss = new Image();
  riss.src = bild?.getAttribute("src") ? bild.src : "buehne/tz/riss1.webp";
  let mech = document.createElement("canvas");
  Object.assign(mech, { width: 408, height: 380 });
  try {
    win.MECHBILD(mech);
  } catch {
    mech = null; // Buehne noch nicht geladen: nur der Riss
  }
  // das Rissbild deckt die ganze Welt ab, der Spalt liegt bei 50 % / 23 %
  const welt = doc?.getElementById("welt")?.getBoundingClientRect();
  const wb = welt?.width || r.width, wh = welt?.height || r.height;
  const x = r.x + (welt?.x || 0) + wb * 0.5, y = r.y + (welt?.y || 0) + wh * 0.23;
  const mx = r.x + r.width * 0.2, my = r.y + r.height * 0.72;
  const funken = Array.from({ length: viel(80) }, () => ({ a: zufall(0, 6.28), r: zufall(0.2, 1), v: zufall(1, 2.4) }));
  effekt(2.8, (g, u, w, h) => {
    const auf = Math.min(1, u / 0.35), zu = Math.max(0, (u - 0.82) / 0.18), an = auf * (1 - zu);
    g.fillStyle = `rgba(3,8,20,${0.93 * an})`;
    g.fillRect(0, 0, w, h);
    const gross = 1 + 1.6 * auf * auf + Math.sin(u * 55) * 0.03 * an;
    g.globalCompositeOperation = "lighter";
    glanz(x, y, wb * 0.55 * an, "rgba(60,150,255,.55)");
    if (riss.complete && riss.naturalWidth) {
      g.save();
      g.translate(x, y);
      g.scale(gross * (1 - zu), gross * (1 - zu));
      g.globalCompositeOperation = "source-over";
      g.drawImage(riss, -wb * 0.5, -wh * 0.23, wb, wh);
      g.globalCompositeOperation = "lighter";
      // shadowBlur ist auf dem iPhone teuer: sparsam zeichnet nur einmal ohne
      if (window.EFFEKTE !== "sparsam") {
        g.shadowColor = "#4cc9ff";
        g.shadowBlur = 24;
        for (let i = 0; i < 3; i++) g.drawImage(riss, -wb * 0.5 + zufall(-2, 2), -wh * 0.23 + zufall(-2, 2), wb, wh);
      }
      g.restore();
    }
    for (let i = 0; i < viel(4); i++) blitz(x - wb * 0.16 * gross * (1 - zu), y + wh * 0.08 * gross * (1 - zu), x + wb * 0.16 * gross * (1 - zu), y - wh * 0.08 * gross * (1 - zu), 10, i % 2 ? "rgba(143,216,255,.8)" : "rgba(255,255,255,.7)", 1.5);
    for (const t of funken) {
      const p = (t.r - u * t.v + 5) % 1, a = t.a + (1 - p) * 2, R = p * w * 0.8;
      g.fillStyle = `rgba(160,220,255,${(1 - p) * an})`;
      g.fillRect(x + Math.cos(a) * R, y + Math.sin(a) * R * 0.7, 3, 3);
    }
    g.globalCompositeOperation = "source-over";
    const k = Math.max(0, Math.min(1, (u - 0.25) / 0.5)) ** 2, gr = r.width * 0.42 * (1 - k);
    if (mech && gr > 1) {
      g.translate(mx + (x - mx) * k, my + (y - my) * k);
      g.rotate(k * 7);
      g.scale(1 - k * 0.3, 1 + Math.sin(k * Math.PI) * 0.7); // wird in die Laenge gezogen
      g.drawImage(mech, -gr / 2, -gr / 2, gr, gr * (380 / 408));
    }
    if (u > 0.74 && u < 0.86) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = `rgba(230,245,255,${1 - Math.abs(u - 0.8) / 0.06})`;
      g.fillRect(0, 0, cv.width, cv.height);
    }
  });
}

// Evo-Strahl dorthin, wo man den Mech gerade sieht: Mech-Seite oder Kampf
function evoHier() {
  const m = document.querySelector("#mech-fenster:not([hidden]) .effekt-wirt")?.shadowRoot?.getElementById("mechbild");
  if (m?.getClientRects().length) {
    const r = m.getBoundingClientRect();
    return evoStrahl(r.x + r.width / 2, r.y + r.height * 0.6);
  }
  const { r } = buehne();
  evoStrahl(r.x + r.width * 0.2, r.y + r.height * 0.72);
}

// 2) Evo-Aufstieg: gemalte Lichtsaeule, Fuss an der Stelle y, Spitze am oberen Rand
export function evoStrahl(x, y) {
  effekt(2, (g, u) => {
    if (!da(SAEULE)) return;
    // im Bild beginnt die Saeule bei 150 von 768
    const h = ((y + 30) / (768 - 150)) * 768, w = h * 0.36, t = u * SAEULE.n, i = Math.floor(t), misch = t - i;
    // weich von Phase zu Phase ueberblenden statt zu springen
    g.globalAlpha = 1 - misch * misch;
    feld(SAEULE, i, x - w / 2, y + 30 - h, w, h);
    if (i + 1 < SAEULE.n) {
      g.globalAlpha = misch;
      feld(SAEULE, i + 1, x - w / 2, y + 30 - h, w, h);
    }
  });
}

// 3) Boss-Auftritt: gemalte rote Druckwelle, das Bild wackelt
export function bossAuftritt(fenster) {
  if (!aus()) effekt(1, (g, u, w, h) => {
    const gr = w * 1.5;
    if (da(WELLE)) feld(WELLE, Math.floor(u * WELLE.n), (w - gr) / 2, (h - gr) / 2, gr, gr);
  });
  if (aus() || !fenster) return;
  fenster.animate([{ translate: "0 0" }, { translate: "-12px 6px" }, { translate: "10px -7px" }, { translate: "-8px 3px" }, { translate: "5px -2px" }, { translate: "0 0" }], { duration: 480, delay: 120 });
}

// Kauf: gemalter Schweissblitz am Knopf
export function kauf(x, y) {
  effekt(0.5, (g, u) => {
    if (da(FUNKEN)) feld(FUNKEN, Math.floor(u * FUNKEN.n), x - 70, y - 70, 140, 140);
  });
}

// Geld fliegt in die Anzeige
export function geldFlug(x, y, ziel) {
  const [zx, zy] = mitte(ziel), stuecke = Array.from({ length: viel(12) }, (_, i) => ({ start: i * 0.035, dx: zufall(-90, 90), dy: zufall(-70, 50) }));
  effekt(1.1, (g, u) => {
    for (const s of stuecke) {
      const p = Math.min(1, Math.max(0, (u - s.start) / 0.55));
      if (p <= 0 || p >= 1) continue;
      const e = p * p, px = (1 - e) * (1 - e) * x + 2 * (1 - e) * e * (x + s.dx * 2) + e * e * zx, py = (1 - e) * (1 - e) * y + 2 * (1 - e) * e * (y + s.dy * 2) + e * e * zy;
      // gemalte Muenze dreht sich, jede etwas versetzt
      if (da(MUENZE)) feld(MUENZE, Math.floor(u * 22 + s.start * 60) % MUENZE.n, px - 13, py - 13, 26, 26);
    }
    if (u > 0.55) {
      g.globalCompositeOperation = "lighter";
      glanz(zx, zy, 34 * Math.sin(((u - 0.55) / 0.45) * Math.PI), "rgba(255,210,80,.8)");
    }
  });
}

// 4) Raketen-Werkstatt: Kisten fallen ins Lager
export function kisten(el, n = 4) {
  const r = el.getBoundingClientRect(), gr = 96, dauer = 1.9;
  const imMenue = () => document.body.classList.contains("im-menue");
  const vomKampf = !!el.closest(".sk"); // Raketen-Lager im Kampf; die Werkstatt liegt selbst im Menü
  if (vomKampf && imMenue()) return;
  effekt(dauer, (g, u) => {
    if ((vomKampf && imMenue()) || !da(KISTE) || !da(DECKEL)) return;
    for (let i = 0; i < n; i++) {
      const t = u * dauer - i * 0.12;
      if (t <= 0) continue;
      g.globalAlpha = Math.min(1, (1 - u) / 0.15);
      // die Bodenlinie liegt im Bild bei 91 % der Hoehe, sie sitzt auf der Knopf-Oberkante
      const x = r.x + (r.width * (i + 1)) / (n + 1) - gr / 2, y = r.y - gr * 0.91;
      // Fall (beschleunigt), Aufprall mit Staub und Hopser, dann springt der Deckel auf
      if (t < 0.36) {
        const p = t / 0.36;
        feld(KISTE, Math.floor(p * 3), x, y - (1 - p * p) * 110, gr, gr);
      } else if (t < 0.66) feld(KISTE, 3 + Math.floor((t - 0.36) / 0.1), x, y, gr, gr);
      else feld(DECKEL, Math.min(3, Math.floor((t - 0.66) / 0.09)), x, y, gr, gr);
    }
  });
}

function energie(baum, langsam) {
  if (aus()) return;
  for (const p of baum.querySelectorAll(".tlinien path")) {
    if (p.style.display === "none") continue;
    // <line> statt Pfad-Kopie: die Tech-Seite zaehlt alle <path> als echte Verbindungen
    const [x1, y1, x2, y2] = p.getAttribute("d").match(/-?[\d.]+/g), l = Math.hypot(x2 - x1, y2 - y1);
    const k = document.createElementNS("http://www.w3.org/2000/svg", "line");
    for (const [n, v] of Object.entries({ x1, y1, x2, y2, class: "anim-strom" })) k.setAttribute(n, v);
    k.style.cssText = `fill:none;stroke:#8ff6ff;stroke-width:4;stroke-linecap:round;pointer-events:none;stroke-dasharray:${langsam ? l : 14} ${l + 20}`;
    p.after(k);
    k.animate([{ strokeDashoffset: langsam ? l : 14 }, { strokeDashoffset: langsam ? 0 : -l }], { duration: langsam ? 1100 : 700, easing: "ease-in-out" }).onfinish = () => k.remove();
  }
}

// Ton spielt js/main.js (Einstellung). Wo das Spiel selbst schon klingt, nicht noch einmal melden.
const ton = (name) => dispatchEvent(new CustomEvent("anim-ton", { detail: name }));

// ---------- Anschluesse ----------
export const zahlWert = (el) => {
  // Einheiten wie js/format.js: K M B T, danach aa, ab, ... (je x1000)
  const m = (el?.textContent || "").match(/([\d.]*\d(?:,\d+)?)\s*([KMBT]|[a-z]{2})?(?![a-z])/);
  if (!m) return 0;
  const e = m[2] || "", stufe = e.length === 2 ? 5 + (e.charCodeAt(0) - 97) * 26 + e.charCodeAt(1) - 97 : "KMBT".indexOf(e) + 1;
  return parseFloat(m[1].replace(/\./g, "").replace(",", ".")) * 1000 ** (e ? stufe : 0);
};
const sichtbar = (el) => !!el && el.getClientRects().length > 0;
const imBild = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.left > -r.width / 2 && r.left < innerWidth - r.width / 2; };

function anschliessen() {
  // Klick: vorher/nachher vergleichen, was sich getan hat
  addEventListener("click", (ev) => {
    const b = ev.composedPath()[0].closest?.("button"); // die Spiel-Seiten liegen im Shadow DOM
    if (!b) return;
    const text = b.textContent.trim();
    if (text.startsWith("Zeitreise starten")) {
      ton("jackpot");
      return zeitreise();
    }
    const chip = document.getElementById("chip-geld"), vorher = zahlWert(chip), [bx, by] = mitte(b), x = ev.clientX || bx, y = ev.clientY || by;
    const lager = b.id === "werkstatt" ? text : null;
    setTimeout(() => {
      const nachher = zahlWert(chip);
      if (lager !== null) return b.textContent.trim() !== lager && kisten(b);
      const einsammeln = /einsammeln|abholen|verkaufen/i.test(text);
      if (einsammeln && sichtbar(chip)) geldFlug(x, y, chip);
      // spaet im Spiel aendert ein Kauf die gerundete Geld-Anzeige nicht: beim Forschen zaehlt der neue Preis
      else if (nachher < vorher * 0.999 || (b.id === "forschen" && b.textContent.trim() !== text)) {
        if (!b.closest("[data-upgrade]")) ton("kauf");
        kauf(x, y);
        for (const baum of b.getRootNode().querySelectorAll("#tbaum .tp")) if (imBild(baum)) energie(baum);
      }
    }, 60);
  }, true);

  // 5) Neuer Tech-Baum: beim ersten Ansehen zeichnen sich die Linien
  const gesehen = new IntersectionObserver((e) => e.forEach((x) => x.intersectionRatio > 0.5 && (gesehen.unobserve(x.target), energie(x.target, true))), { threshold: 0.6 });
  const baeumeSuchen = (n) => n.querySelectorAll?.("#tbaum .tp").forEach((x) => gesehen.observe(x));

  // Ruhe im Tech-Baum vermeiden: alle 5 s ein Impuls durch die sichtbaren Linien (bei Sparsam nicht)
  setInterval(() => {
    if (document.hidden || window.EFFEKTE === "sparsam") return;
    for (const wirt of document.querySelectorAll(".effekt-wirt"))
      for (const baum of wirt.shadowRoot?.querySelectorAll("#tbaum .tp") || []) if (imBild(baum) && !baum.classList.contains("zu")) energie(baum);
  }, 5000);

  // Boss-Einblendung, Evo-Aufstieg und neue Baeume erkennen, auch in den Shadow-DOM-Seiten
  const waechter = new MutationObserver((liste) => {
    let evo = false;
    for (const m of liste) {
      for (const n of m.addedNodes) {
        if (n.id === "neu-auftritt") bossAuftritt(n);
        baeumeSuchen(n);
      }
      const t = m.target;
      if (m.type === "attributes") {
        const alt = m.oldValue || "";
        if (t.id === "leben" && t.classList.contains("auf") && !/\bauf\b/.test(alt)) evo = true;
        // Tech-Baum geht auf: beim (naechsten) Ansehen laeuft wieder Energie durch
        if (t.classList.contains("tp") && /\bzu\b/.test(alt) && !t.classList.contains("zu")) gesehen.observe(t);
      } else if (t.tagName === "EM" && t.parentElement?.classList.contains("sk")) {
        // Raketen-Lager im Kampf fuellt sich: Kiste faellt auf den Knopf
        if (parseInt(t.textContent) > parseInt(m.removedNodes[0]?.textContent) && sichtbar(t)) kisten(t.parentElement, 1);
      }
    }
    if (evo) ton("sieg"), evoHier(); // "auf" wird per weg+dran gesetzt, das sind mehrere Meldungen
  });
  const beobachten = (w) => {
    waechter.observe(w, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
    baeumeSuchen(w);
  };
  beobachten(document.body);
  document.querySelectorAll("*").forEach((e) => e.shadowRoot && beobachten(e.shadowRoot));
  const anhaengen = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (o) {
    const w = anhaengen.call(this, o);
    beobachten(w);
    return w;
  };

  // 7) Story-Karte: Titel und Text kommen nacheinander herein (das Bild bewegt die CSS schon)
  const karte = document.getElementById("geschichte");
  const titel = document.getElementById("geschichte-titel");
  if (karte && titel)
    new MutationObserver(() => {
      if (karte.hidden || aus()) return;
      for (const [i, id] of ["geschichte-titel", "geschichte-text", "geschichte-weiter"].entries())
        document.getElementById(id)?.animate([{ opacity: 0, translate: "0 22px" }, { opacity: 1, translate: "0 0" }], { duration: 450, delay: i * 220, fill: "backwards", easing: "ease-out" });
    }).observe(titel, { childList: true, characterData: true, subtree: true });

  // Dungeon-Ergebnis: Aufleuchten an der Meldung
  const beute = document.getElementById("beute-text");
  if (beute) new MutationObserver(() => setTimeout(() => sichtbar(beute) && kauf(...mitte(beute)), 30)).observe(beute, { childList: true, characterData: true, subtree: true });
}
if (typeof document !== "undefined") anschliessen();
