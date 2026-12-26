import { reiseExp, reisePunkte } from "./perma.js?v=171";

// Tech-Baum aus dem Artefakt (TASK-039, FRAGE-133/134): 12 Zeitalter × 12 Knoten × 12 Stufen, jede Stufe kostet Geld (FRAGE-159).
// Der alte Baum (tech.js) bleibt im Spielstand; seine Stufen wirken weiter, neue Forschung gibt es nur hier.
const ANZAHL = 12, MAX = 12;
// Marken eines Durchlaufs (FRAGE-148): je Zeitalter die Level 10 bis 100, danach der Boss. Sie bestimmen die Belohnung der Zeitreise.
const MARKEN = 11;

// wirkt: Wirkungs-Id -> Wert je Stufe. „ohne“ = gesperrt (den Bunker gibt es im Spiel noch nicht).
export const KNOTEN = [
  { name: "Angriff", prozent: 2, text: "Schaden", x: 202, y: 430, vor: [], wirkt: { schaden: 0.02 } },
  { name: "Leben", prozent: 2, text: "Leben", x: 118, y: 338, vor: [0], wirkt: { leben: 0.02 } },
  { name: "Feuerrate", prozent: 1, text: "Feuerrate", x: 287, y: 338, vor: [0], wirkt: { feuerrate: 0.01 } },
  { name: "Geld", prozent: 2, text: "Geld", x: 66, y: 241, vor: [1], wirkt: { beute: 0.02, produktion: 0.02 } },
  { name: "Beute", prozent: 1, text: "Glück bei Beute", x: 66, y: 144, vor: [3], wirkt: { beuteGlueck: 0.01 } },
  { name: "Dungeons", prozent: 1, text: "Chance auf 1 Bauplan mehr", x: 202, y: 144, vor: [6], wirkt: { setSelten: 0.01, leben: 0.005 }, dazu: "Leben", dazuJe: 0.5, neu: true, vorab: { bis: 3, name: "Baupläne", text: "Chance auf 1 Bauplan mehr", bild: 4 } },
  { name: "Krit", prozent: 1, text: "kritische Treffer", x: 202, y: 241, vor: [1, 2], wirkt: { kritFaktor: 0.01 } },
  { name: "Offline", prozent: 0.2, text: "Offline-Ertrag", x: 66, y: 48, vor: [4], wirkt: { offlineBeute: 0.002 } },
  { name: "Bunker", prozent: 0.7, text: "Bunker-Ertrag", x: 339, y: 144, vor: [10], wirkt: { bunkerErtrag: 0.007 } },
  { name: "Zeitreise", prozent: 1, text: "Zeitreise-Punkte", x: 202, y: 48, vor: [5], wirkt: { zeitreise: 0.01, bossSchaden: 0.005 }, dazu: "Boss-Schaden", dazuJe: 0.5, neu: true, vorab: { bis: 12, name: "Boss-Jäger", text: "Boss-Schaden", prozent: 0.5, bild: 6 } },
  { name: "Energie", prozent: 2, text: "weniger Stromkosten", x: 339, y: 241, vor: [2], wirkt: { stromSparen: 0.02, nachladen: 0.003 }, dazu: "Nachladezeit", dazuJe: -0.3, neu: true, vorab: { bis: 12, name: "Nachladen", text: "kürzere Nachladezeit", prozent: 0.3 } },
  { name: "Mining", prozent: 2, text: "Mining", x: 339, y: 48, vor: [10], wirkt: { rechenleistung: 0.02, schaden: 0.005 }, dazu: "Schaden", dazuJe: 0.5, neu: true, vorab: { bis: 12, name: "Feuerkraft", text: "Schaden", prozent: 0.5, bild: 0 } },
];

// Harry 25.12.2026: Kein Feld zeigt ein System vor seiner Freischaltung (Mining). Bis dahin heißt und zeigt es nur das,
// was jetzt schon wirkt (Nachtliste 3: alle 12 Felder sinnvoll). „spaeter“ = Zeitalter, ab dem es zum eigentlichen Feld wird.
export function anzeige(k, za = ANZAHL) {
  const n = KNOTEN[k], v = n.vorab;
  return v && za < v.bis ? { ...n, dazu: null, ...v, bild: v.bild ?? k, spaeter: v.bis, wird: n.name } : { ...n, bild: k };
}

// Harry 24.12.2026: Ein Knoten ist erst zu sehen, wenn es sein System gibt („ab“ = Zeitalter). Verdeckte Vorgänger werden übersprungen.
export const verdeckt = (k, za = ANZAHL) => !!KNOTEN[k].ohne || (KNOTEN[k].ab || 1) > za;
export const vorher = (k, za = ANZAHL) => KNOTEN[k].vor.flatMap((v) => (verdeckt(v, za) ? vorher(v, za) : [v]));

const ganz = (x, max = Number.MAX_SAFE_INTEGER) => Math.min(max, Math.max(0, Math.floor(Number(x)) || 0));

// punkte = Forschungspunkte aus Ständen vor V148, main.js macht daraus einmal Geld.
export const neueForschung = () => ({ punkte: 0, frei: 0, tag: 0, marke: 0, belohnt: 0, za: 1, stufen: Array.from({ length: ANZAHL }, () => Array(ANZAHL).fill(0)) });

// Macht aus einem beliebigen (auch fehlenden oder kaputten) Fach ein gültiges.
export function forschungPruefen(roh) {
  const f = neueForschung();
  if (!roh || typeof roh !== "object") return f;
  f.punkte = ganz(roh.punkte);
  f.frei = ganz(roh.frei, ANZAHL);
  f.tag = ganz(roh.tag);
  f.marke = ganz(roh.marke, ANZAHL * MARKEN);
  f.belohnt = ganz(roh.belohnt, f.marke); // bis hierher hat eine Zeitreise schon gezahlt
  f.za = Math.max(1, ganz(roh.za, ANZAHL));
  f.stufen = f.stufen.map((zeile, z) => zeile.map((_, k) => ganz(((roh.stufen || [])[z] || [])[k], MAX)));
  // Stände ohne „frei“ (vor dem Bunker): offene Bäume nach der alten Regel merken, damit nichts wieder zugeht.
  if (!("frei" in roh)) {
    const z = f.stufen.findIndex((zeile) => zeile.some((n, k) => n < MAX && k !== 8 && !KNOTEN[k].ab && !KNOTEN[k].neu));
    f.frei = z < 0 ? ANZAHL : z;
  }
  // Punkte in gesperrten Knoten kommen zurück.
  KNOTEN.forEach((k, i) => k.ohne && f.stufen.forEach((zeile) => ((f.punkte += zeile[i]), (zeile[i] = 0))));
  return f;
}

// Nummer des Kalendertags in Ortszeit, wechselt um 0:00 Uhr.
export const tagNummer = (ms) => Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / 86400000);

export function forschungSystem(api) {
  const f = () => api.stand();
  const stufe = (z, k) => f().stufen[z][k];
  // Nummer des offenen Baums ab 0: Der nächste öffnet erst, wenn alle Knoten auf 12 stehen (FRAGE-160). 12 = alles fertig.
  // Gesperrt: noch nicht im Spiel („ohne“) oder erst ab einem Zeitalter („ab“). Gesperrte Knoten zählen nicht für den nächsten Baum.
  const za = () => api.hoechstes?.() ?? ANZAHL;
  const gesperrt = (k) => (verdeckt(k, za()) ? KNOTEN[k].ohne || "Ab Zeitalter " + KNOTEN[k].ab : "");
  const vor = (k) => vorher(k, za());
  // Ein geöffneter Baum geht nicht wieder zu, wenn später ein Knoten freigeschaltet wird (f.frei merkt ihn).
  const baum = () => {
    // Später aufgetauchte Knoten in schon verlassenen Bäumen bleiben kaufbar, halten aber den nächsten Baum nicht auf.
    const z = f().stufen.findIndex((zeile, i) => i >= (f().frei || 0) && zeile.some((n, k) => n < MAX && !gesperrt(k)));
    return (f().frei = Math.max(f().frei || 0, z < 0 ? ANZAHL : z));
  };
  const offen = (z) => z < f().za && z <= baum();
  // Der Bauplan schaltet frei, Geld levelt. Gezeigt wird auch, was als Nächstes gesucht wird.
  const erreichbar = (z, k) => stufe(z, k) > 0 || !vor(k).length || vor(k).some((v) => stufe(z, v) > 0);
  // Später aufgetauchte Knoten in schon fertigen Bäumen brauchen keinen Bauplan mehr
  const hatPlan = (z, k) => api.hatPlan(z, k) || ((!!KNOTEN[k].ab || !!KNOTEN[k].neu) && !gesperrt(k) && z < f().frei);
  const sichtbar = (z, k) => !gesperrt(k) && (erreichbar(z, k) || hatPlan(z, k) || vor(k).some((v) => hatPlan(z, v)));
  // n Stufen ab der jetzigen: Start × 2^s × (2^n − 1)
  const preis = (z, k, n = 1) => api.kosten(z) * 2 ** stufe(z, k) * (2 ** n - 1);
  const kaufbar = (z, k, wunsch) => (offen(z) && !gesperrt(k) && hatPlan(z, k) && erreichbar(z, k) ? Math.min(wunsch, MAX - stufe(z, k), Math.floor(Math.log2(api.guthaben() / preis(z, k) + 1))) : 0);
  return {
    stufe,
    sichtbar,
    erreichbar,
    hatPlan,
    kaufbar,
    baum,
    offen,
    knoten: (k) => anzeige(k, za()),
    gesperrt,
    vor,
    summeMax: () => MAX * KNOTEN.filter((_, k) => !gesperrt(k)).length,
    kosten: preis,
    // Zahl der Knoten, die jetzt bezahlbar sind
    moeglich: () => f().stufen.reduce((s, _, z) => s + KNOTEN.filter((_, k) => kaufbar(z, k, 1) > 0).length, 0),
    voll: (z, k) => stufe(z, k) >= MAX,
    // Wie summeMax: Stufen in verdeckten Knoten zählen nicht (sie wirken weiter).
    summe: (z) => f().stufen[z].reduce((a, b, k) => a + (gesperrt(k) ? 0 : b), 0),
    wert(id) {
      let summe = 0;
      KNOTEN.forEach((k, i) => {
        if (k.wirkt[id]) for (const zeile of f().stufen) summe += zeile[i] * k.wirkt[id];
      });
      return summe;
    },
    forschen(z, k, wunsch) {
      const n = kaufbar(z, k, wunsch);
      if (!n || !api.bezahlen(preis(z, k, n))) return 0;
      f().stufen[z][k] += n;
      return n;
    },
    // Es zählt nur die höchste Marke, deshalb bringt Zurückfallen nichts.
    fortschritt(zeitalter, level, boss) {
      const bis = (zeitalter - 1) * MARKEN + (boss ? MARKEN : Math.min(MARKEN - 1, Math.floor(level / 10)));
      f().marke = Math.max(f().marke, bis);
    },
    // Was die Zeitreise jetzt bringt: 1 Perma-Punkt je Zeitalter-Boss (26 je Durchlauf) und die EXP dazu, jede Marke zahlt nur einmal.
    reise: () => ({ punkte: reisePunkte(f().marke) - reisePunkte(f().belohnt), exp: reiseExp(f().marke) - reiseExp(f().belohnt), voll: f().marke === ANZAHL * MARKEN }),
    // Erst nach dem Boss von Zeitalter 12 zählen alle Marken neu, sonst wären kurze Reisen die schnellste Quelle für Perma-Punkte (FRAGE-149).
    neueReise() {
      if (f().marke === ANZAHL * MARKEN) f().marke = 0;
      f().belohnt = f().marke;
    },
    // Einmal erreichte Zeitalter bleiben nach der Zeitreise offen.
    schritt: (zeitalter) => void (f().za = Math.max(f().za, zeitalter)),
  };
}
