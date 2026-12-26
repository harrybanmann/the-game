// Baupläne (Harry 23.12.2026, TASK-202, FRAGE-151 bis 153). Mech: 12 Bauteile × 12 Evos in fester Reihenfolge, sicher von Leveln und Bossen.
// Fähigkeiten: 24 × 12 Qualitäten, Tech-Baum: 1 je Knoten. Beide durch Zufall, von Bossen und aus Belohnungen, Fähigkeiten auch von Leveln.
// Alle Mengen stehen in data/einstellungen.json unter „bauplaene“.
import { KNOTEN, verdeckt, vorher } from "./forschung.js?v=171";

const ganz = (x) => Math.max(0, Math.floor(Number(x)) || 0);
export const MECH_PLAENE = 144;
export const TECH_PLAENE = 12 * KNOTEN.filter((k) => !k.ohne).length;
// skill = schon vergebene Level-Baupläne für Fähigkeiten, nachholen = Boss-Baupläne, die ein alter Stand noch bekommt
export const neueBauplaene = () => ({ mech: 0, tech: ["0-0"], skill: 0, nachholen: 0, tag: 0, dungeon: 0 });

// Tech-Baupläne, die in Baum z (ab 0) jetzt gefunden werden können: am Anfang oder neben einem gefundenen.
export function techSuche(tech, z, za = 12) {
  const da = new Set(tech), l = [];
  KNOTEN.forEach((k, i) => {
    const v = vorher(i, za);
    if (!verdeckt(i, za) && !da.has(z + "-" + i) && (!v.length || v.some((x) => da.has(z + "-" + x)))) l.push(z + "-" + i);
  });
  return l;
}
const einer = (l, zufall) => l[Math.floor(zufall() * l.length)];

// Fehlt das Fach, ist es ein Stand vor V138: Evo und erforschte Knoten gelten als gefunden, je besiegtem Boss kommt 1 Tech-Bauplan dazu.
export function bauplaenePruefen(roh, mech, forschung, bosse, zufall = Math.random) {
  const b = neueBauplaene();
  if (roh && typeof roh === "object") {
    const gibt = (s) => /^(\d|1[01])-(\d|1[01])$/.test(s) && !KNOTEN[+s.split("-")[1]].ohne;
    Object.assign(b, { mech: ganz(roh.mech), skill: ganz(roh.skill), nachholen: "skill" in roh ? ganz(roh.nachholen) : bosse, tag: ganz(roh.tag), dungeon: ganz(roh.dungeon), tech: [...new Set(["0-0", ...(Array.isArray(roh.tech) ? roh.tech : []).filter(gibt)])] });
  }
  b.mech = Math.min(MECH_PLAENE, roh ? b.mech : 12 * mech.evo);
  forschung.stufen.forEach((zeile, z) => zeile.forEach((n, k) => n > 0 && !b.tech.includes(z + "-" + k) && b.tech.push(z + "-" + k)));
  // Bunker-Knoten kam später: für schon geöffnete Bäume gibt es seinen Bauplan dazu.
  for (let z = 0; z < Math.min(12, forschung.frei || 0); z++) if (!b.tech.includes(z + "-8")) b.tech.push(z + "-8");
  if (!roh) b.nachholen = bosse;
  if (!roh)
    for (let i = 0; i < bosse; i++) {
      const l = Array.from({ length: forschung.za }, (_, z) => techSuche(b.tech, z, forschung.za)).flat();
      if (l.length) b.tech.push(einer(l, zufall));
    }
  return b;
}

export function bauplanSystem(api) {
  const zufall = api.zufall || Math.random;
  const b = () => api.stand(), d = () => api.daten();
  const jeZa = () => d().mechLevel.length + d().mechBoss;
  const leer = () => ({ neu: [], skills: [], teile: [], geld: 0 });
  // Nur der offene Baum, und nur wenn sein Zeitalter erreicht ist (FRAGE-160)
  const suche = () => (api.baum() < Math.min(12, api.zeitalter()) ? techSuche(b().tech, api.baum(), api.zeitalter()) : []);
  // Je zur Hälfte Fähigkeit oder Tech. Ist ein Bereich voll, geht alles an den anderen.
  function neu(r, art) {
    const k = art === "tech" ? [] : api.skills.suche(api.zeitalter()), l = art === "skill" ? [] : suche();
    if (k.length && (!l.length || zufall() < 0.5)) {
      const i = einer(k, zufall);
      api.skills.bauplan(i);
      r.skills.push(i);
      return true;
    }
    if (!l.length) return false;
    const s = einer(l, zufall);
    b().tech.push(s);
    r.neu.push(s.split("-").map(Number));
    return true;
  }
  // Zeitmaschine und Mining-Zubehör
  function teil(r) {
    const l = api.teile ? api.teile.suche(api.zeitalter()) : [];
    if (!l.length) return false;
    const id = einer(l, zufall);
    api.teile.bauplan(id);
    r.teile.push(id);
    return true;
  }
  // Ein Drittel der Funde im Kampf und offline geht an die Teile, solange welche zu finden sind.
  const weltFund = (r) => (zufall() < d().teileAnteil * (1 + (api.teile ? api.teile.bonus("teileDrop") : 0)) && teil(r)) || fund(r);
  // Doppelter Bauplan: Geld wie einige Minuten Offline-Einkommen
  function doppelt(r) {
    const n = Math.max(1, api.geldJeMinute() * d().doppeltMinuten);
    api.geldGeben(n);
    r.geld += n;
  }
  const fund = (r) => (zufall() < d().fehlendAnteil && neu(r)) || doppelt(r);
  const mehrere = (n, was) => {
    const r = leer();
    for (let i = 0; i < n; i++) was(r);
    return r;
  };
  const wurf = (x) => Math.floor(x) + (zufall() < x % 1 ? 1 : 0);
  return {
    mech: () => b().mech,
    tech: () => b().tech.length,
    hatTech: (z, k) => b().tech.includes(z + "-" + k),
    // Es zählt das weiteste Level des höchsten Zeitalters, deshalb bringt Wiederholen nichts. Gibt die neuen Nummern zurück.
    mechSchritt(za, weit) {
      const soll = Math.min(MECH_PLAENE, d().mechStart + (za - 1) * jeZa() + d().mechLevel.filter((l) => weit > l).length);
      const neue = [];
      while (b().mech < soll) neue.push(b().mech++);
      return neue;
    },
    // Fähigkeits-Baupläne: 5 Level je Zeitalter, nur beim ersten Mal; dazu die nachgeholten von Bossen
    skillSchritt(za, weit) {
      const soll = Math.min(12, za - 1) * d().skillLevel.length + (za > 12 ? 0 : d().skillLevel.filter((l) => weit > l).length);
      const n = Math.max(0, soll - b().skill) + b().nachholen;
      b().skill = Math.max(b().skill, soll);
      b().nachholen = 0;
      return mehrere(n, (r) => neu(r, "skill") || doppelt(r));
    },
    // Sicher, kein Zufall: Munition n+1 nach Level 90 von Zeitalter n, Drohne n+1 nach seinem Boss. Beides steht im Mech-Fortschritt.
    munition: () => Math.min(12, Math.max(1, Math.floor((b().mech - d().mechStart + d().mechBoss) / jeZa()) + 1)),
    drohnen: () => Math.min(12, Math.max(1, Math.floor((b().mech - d().mechStart) / jeZa()) + 1)),
    teilBoss: () => mehrere(1, teil),
    // Wo der Mech-Bauplan mit dieser Nummer liegt
    fundort(nr) {
      const n = nr - d().mechStart, za = Math.floor(n / jeZa()) + 1, level = d().mechLevel[n % jeZa()];
      return level ? "Zeitalter " + za + ", Level " + level : "Boss von Zeitalter " + za;
    },
    // Nach Spielzeit statt nach Gegnern: schnelle Spieler finden nicht mehr als langsame.
    sieg: (sekunden, mal) => mehrere(wurf((d().jeStunde * mal * Math.min(d().hoechstSekunden, sekunden)) / 3600), weltFund),
    offline: (sekunden, mal) => mehrere(wurf((d().jeStunde * mal * sekunden) / 3600), weltFund),
    belohnung: (n) => mehrere(n, fund),
    boss: (n) => mehrere(n, (r) => ["tech", "skill"].forEach((art) => neu(r, art) || doppelt(r))),
    // Dungeons geben nur einige Baupläne am Tag, danach einige Male Geld, danach nichts mehr
    dungeonVoll: (heute) => heute <= b().tag && b().dungeon >= d().dungeonJeTag + d().dungeonGeldJeTag,
    dungeon(n, heute) {
      if (heute > b().tag) Object.assign(b(), { tag: heute, dungeon: 0 });
      return mehrere(n, (r) => (b().dungeon++ < d().dungeonJeTag ? fund(r) : b().dungeon <= d().dungeonJeTag + d().dungeonGeldJeTag && doppelt(r)));
    },
  };
}
