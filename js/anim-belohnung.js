// Belohnungen (Animations-Chat 2): Truhe, Level-Aufstieg, Erfolg, Offline-Rueckkehr.
// Haengt nur an Klicks und DOM-Aenderungen; Toene spielt das Spiel an diesen Stellen schon selbst.
import { effekt, aus, streifen, da, feld } from "./anim.js?v=171";

export const levelWert = (text) => +(/Lv\s*(\d+)/.exec(text || "") || [0, 0])[1];
const klemm = (x) => Math.min(1, Math.max(0, x));
const federn = (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;

// Truhe (gemalt: zu, halb, offen): springt herein, duckt sich, stoesst auf; Licht steigt
let kiste = null;
const laden = () => (kiste ||= streifen("08-truhe-zu-halb-offen-3x360x360", 3));
let emblem = null;
const ladenEmblem = () => (emblem ||= streifen("06-level-emblem-6x384x384", 6));
let orden = null;
const ladenMedaille = () => (orden ||= streifen("07-medaille-5x256x256", 5));
export function truhe(x, y) {
  laden();
  effekt(1.8, (g, u) => {
    g.globalAlpha = klemm((1 - u) / 0.2);
    const da_ = federn(klemm(u / 0.18)), auf = klemm((u - 0.34) / 0.16), duck = u > 0.18 && u < 0.34 ? Math.sin(((u - 0.18) / 0.16) * Math.PI) : 0;
    g.translate(x, y);
    if (auf) {
      g.save();
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.32 + Math.sin(u * 4) * 0.05;
        g.fillStyle = `rgba(255,220,120,${0.22 * auf})`;
        g.beginPath();
        g.moveTo(0, -10);
        g.lineTo(Math.cos(a - 0.08) * 160 * auf, Math.sin(a - 0.08) * 160 * auf - 10);
        g.lineTo(Math.cos(a + 0.08) * 160 * auf, Math.sin(a + 0.08) * 160 * auf - 10);
        g.fill();
      }
      g.restore();
    }
    if (da(kiste)) {
      g.translate(0, 45);
      const stoss = auf && auf < 1 ? Math.sin(auf * Math.PI) * 0.16 : 0;
      g.scale(da_ * (1 + duck * 0.12 - stoss * 0.5), da_ * (1 - duck * 0.18 + stoss));
      feld(kiste, auf >= 0.5 ? 2 : auf ? 1 : 0, -75, -145, 150, 150);
    }
  });
}

// Level-Aufstieg: gemaltes Emblem mit der Stufe darunter
export function levelAuf(stufe) {
  const bild = ladenEmblem();
  effekt(1.6, (g, u, w, h) => {
    if (!da(bild)) return;
    g.globalAlpha = klemm((1 - u) / 0.25);
    g.translate(w / 2, h * 0.26);
    feld(bild, Math.min(bild.n - 1, Math.floor((u / 0.5) * bild.n)), -105, -105, 210, 210);
    g.font = "800 30px Rajdhani, system-ui, sans-serif";
    g.textAlign = "center";
    g.lineWidth = 6;
    g.strokeStyle = "#04121a";
    g.fillStyle = "#8ff6ff";
    g.strokeText("LEVEL " + stufe, 0, 92);
    g.fillText("LEVEL " + stufe, 0, 92);
  });
}

// Medaille (gemalt) faellt herein und pendelt aus, dann laeuft der Glanz (Feld 2-5) darueber
export function medaille() {
  const bild = ladenMedaille();
  effekt(2.2, (g, u, w) => {
    if (!da(bild)) return;
    const rein = federn(klemm(u / 0.22)), pendel = Math.sin(u * 22) * 0.5 * (1 - klemm(u / 0.7));
    const glanz = (u - 0.4) / 0.4;
    g.globalAlpha = klemm((1 - u) / 0.2);
    // unter der Erfolgsmeldung landen, damit der Text lesbar bleibt (Fund 22)
    const unten = document.getElementById("kurzmeldung")?.getBoundingClientRect().bottom || 60;
    g.translate(w / 2, unten + 45 + 45 * rein); // faellt nie durch den Text
    g.scale(klemm(u / 0.22), klemm(u / 0.22));
    g.rotate(pendel);
    feld(bild, glanz > 0 && glanz < 1 ? 1 + Math.floor(glanz * (bild.n - 1)) : 0, -70, 0, 140, 140);
  });
}

function anschliessen() {
  const $ = (id) => document.getElementById(id);
  const mitte = () => [innerWidth / 2, innerHeight * 0.42];
  addEventListener("click", (ev) => {
    const b = ev.composedPath()[0].closest?.("button");
    if (!b) return;
    if ((b.id === "login-holen" && /abholen/.test(b.textContent)) || b.id === "zurueck-knopf") truhe(...mitte());
  }, true);

  const bei = (id, tun) => {
    const el = $(id);
    if (el) new MutationObserver(() => aus() || tun(el)).observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  };
  let level = 0, zuletzt = -1e9; // erste Anzeige ist der Spielstand, kein Aufstieg
  bei("chip-held", (el) => {
    const neu = levelWert(el.textContent);
    // fruehe Level kommen schnell: hoechstens alle 10 s ein Banner
    if (level && neu > level && performance.now() - zuletzt > 10000 && !document.body.classList.contains("im-menue")) {
      zuletzt = performance.now();
      levelAuf(neu);
    }
    level = neu;
  });
  let meldung = "";
  bei("kurzmeldung", (el) => {
    const text = el.hidden ? "" : el.textContent;
    if (text !== meldung && /^Erfolg:|neue Erfolge/.test(text)) medaille();
    meldung = text;
  });
  let zurueckDa = false;
  bei("zurueck", (el) => {
    if (!el.hidden && !zurueckDa)
      [...el.querySelectorAll(".zurueck-teil")].forEach((t, i) => t.animate([{ opacity: 0, translate: "-18px 0" }, { opacity: 1, translate: "4px 0", offset: 0.7 }, { opacity: 1, translate: "0 0" }], { duration: 420, delay: 180 + i * 130, fill: "backwards" }));
    zurueckDa = !el.hidden;
  });
  bei("beute-text", (el) => {
    if (!/Bauplan/.test(el.textContent)) return;
    setTimeout(() => {
      const r = $("beute-streifen")?.getBoundingClientRect();
      if (r?.width) truhe(r.x + r.width / 2, r.y - 50);
    }, 30);
  });
}
if (typeof document !== "undefined") {
  anschliessen();
  setTimeout(() => (laden(), ladenEmblem(), ladenMedaille())); // erst nach anim.js (Kreis-Import), dann liegen die Bilder bereit
}
