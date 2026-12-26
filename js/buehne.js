// Kampf-Bühne (Artefakt „Hintergründe und Mech“, Harry 22.12.2026): buehne/index.html zeichnet Welt, Mech, Gegner und Bosse.
// Gerechnet wird weiter nur in kampf.js; hier werden Leben, Schaden und Treffer an die Bühne gemeldet.
import { zahl } from "./format.js?v=171";

let rahmen = null, letzte = 0;
const vorher = new WeakMap(); // Gegner -> Leben beim letzten Zeichnen
const B = () => rahmen && rahmen.contentWindow && rahmen.contentWindow.BUEHNE;

export function buehneStarten(szene, fertig) {
  rahmen = document.createElement("iframe");
  rahmen.id = "buehne";
  rahmen.title = "Kampf";
  rahmen.tabIndex = -1;
  rahmen.setAttribute("aria-hidden", "true");
  rahmen.src = "buehne/index.html?v=171";
  rahmen.addEventListener("load", () => {
    rahmen.contentWindow.ZAHL = zahl;
    fertig(rahmen.contentWindow);
  });
  szene.prepend(rahmen);
}

// Heilung der Welt nach Zeitreisen (FRAGE-121: Run 1–2 / 3–6 / 7–14 / 15+), Bild 5 „Befreit“ nach dem Endboss ab Run 15 (FRAGE-122).
export const heilStufe = (zeitreisen, befreit) => {
  const run = zeitreisen + 1;
  return run >= 15 ? (befreit ? 5 : 4) : run >= 7 ? 3 : run >= 3 ? 2 : 1;
};
// Tageszeit nach Kampfstufe: Morgen bis 24, Tag bis 49, Abend bis 74, dann Nacht; Boss hat eigenen Himmel.
export const tagesZeit = (stufe, boss) => (boss ? 4 : stufe < 25 ? 0 : stufe < 50 ? 1 : stufe < 75 ? 2 : 3);

// z = kampf.zustand(); o: za, evo, zeitreisen, befreit, tempo (Schläge je Sekunde), schaden (am Helden), verdeckt, spielTempo (1–3), ohneZahlen, raketen (Kennungen), mitRaketen
export function buehneZeigen(z, o) {
  const b = B();
  if (!b) return;
  const w = rahmen.contentWindow;
  w.NURMENUE = o.verdeckt;
  w.TEMPO = o.spielTempo;
  w.OHNEZAHLEN = o.ohneZahlen;
  w.EFFEKTE = window.EFFEKTE;
  w.WETTER_STUFE = window.WETTER_STUFE;
  const krit = new Set(z.effekte.filter((e) => e.was === "krit").map((e) => e.g));
  const tot = z.effekte.some((e) => e.art === "heldTod");
  if (!document.hidden && !o.verdeckt) {
    // Auch Gegner der letzten Welle, die seit dem letzten Bild gefallen sind.
    for (const g of new Set([...z.effekte.map((e) => e.g).filter(Boolean), ...z.gegner])) {
      const weniger = (vorher.get(g) ?? g.maxLeben) - g.leben;
      if (weniger > 0.001) b.schaden(g, weniger, krit.has(g));
      vorher.set(g, g.leben);
    }
    if (tot) b.tod();
    else if (o.schaden > 0.001 && performance.now() - letzte > 350) {
      letzte = performance.now();
      b.treffer(o.schaden, o.schaden > z.maxLeben * 0.1);
    }
    for (const n of new Set(z.effekte.filter((e) => e.art === "zauber" || e.art === "heldZauber").map((e) => o.raketen.indexOf(e.id || e.was)))) if (n >= 0) b.salve(n);
  }
  b.stand({
    za: o.za,
    evo: o.evo,
    heil: heilStufe(o.zeitreisen, o.befreit),
    zeit: tagesZeit(z.stufe, z.boss),
    turm: !!z.kosmos,
    boss: z.boss,
    gegner: z.gegner,
    muniBild: o.muniBild || 0, // Nachtliste 14: gewähltes Munitions-Aussehen, 0 = wie Mech-Evo
    ereignis: z.ereignis, // Nachtliste 15: Horde, Nachschub, Meteor
    ziel: z.ziel,
    leben: z.spielerLeben / z.maxLeben,
    tempo: o.tempo,
    laden: z.nachladen > 0,
    faehrt: z.heldLaeuft,
    marken: o.marken || [], // Ziel-Drohne: Nummern in z.gegner
    zieldrohne: o.zieldrohne || 0, // Ausbau 1-12, 0 = aus
    raketen: o.mitRaketen, // sonst schießt der Rucksack von selbst
    dungeon: o.dungeon, // TASK-213: {nummer, kammer, waechter} oder leer
  });
}
