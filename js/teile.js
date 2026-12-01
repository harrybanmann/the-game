// Zeitmaschine und Mining-Zubehör (Harry 1.12.2026, Balancing-Dokument; Regeln und Zahlen sind Vorschläge des Bau-Chats).
// Beide sind Welt-Drops: Zeitmaschinen-Teile ab Zeitalter 10, Mining-Zubehör ab Zeitalter 12, nach dem Sieg über den
// Zeitalter-12-Boss in allen Zeitaltern. 3 gleiche Teile derselben Qualität werden zu 1 Teil der nächsten Qualität
// (12 Qualitäten, Primitiv bis Genesis). Auf Genesis geben 3 gleiche Teile +1 Stern (höchstens 5, je Stern +10 %).
// Von jedem Teil zählt das beste Stück. Alles liegt im Fach „gemeinsam“ und bleibt bei Zeitreisen erhalten.

export function teileSystem(api) {
  const d = () => api.daten();
  const st = () => {
    const g = api.stand().gemeinsam;
    if (!g.teile || typeof g.teile !== "object") g.teile = {};
    if (!g.teile.anzahl) g.teile.anzahl = {}; // "typ" -> [Anzahl je Qualität 0..11]
    if (!g.teile.sterne) g.teile.sterne = {}; // "typ" -> 0..5
    return g.teile;
  };
  const alle = () => [...d().zeitmaschine.map((t) => ({ ...t, gruppe: "zeit" })), ...d().mining.map((t) => ({ ...t, gruppe: "mining" }))];
  const liste = (typ) => {
    const a = st().anzahl;
    if (!Array.isArray(a[typ]) || a[typ].length !== 12) a[typ] = Array(12).fill(0);
    return a[typ];
  };
  const besteQ = (typ) => {
    const l = liste(typ);
    for (let q = 11; q >= 0; q--) if (l[q] > 0) return q;
    return -1;
  };
  const sterne = (typ) => Math.max(0, Math.min(5, st().sterne[typ] || 0));
  // Wirkung eines Teils in Prozent (Vorschlag): steigt mit der Qualität, Sterne geben je +10 % darauf.
  const prozent = (typ) => {
    const q = besteQ(typ);
    if (q < 0) return 0;
    return d().teileProzent[q] * (1 + 0.1 * sterne(typ));
  };
  return {
    alle,
    liste,
    besteQ,
    sterne,
    prozent,
    // Summe der Boni für eine Wirkung (gleiche Namen wie im Tech-Baum), als Anteil (0.05 = +5 %).
    bonus(wirkung) {
      let s = 0;
      for (const t of alle()) if (t.wirkung === wirkung) s += prozent(t.id) / 100;
      return s;
    },
    // Drop nach einem Sieg. art: "schwach" | "normal" | "elite" | "boss". Gibt [{typ, q, name}] zurück.
    drop(art, zeitalterNr, endbossBesiegt, bonus = 0) {
      const funde = [];
      const c = d().teileDrop;
      for (const gruppe of ["zeit", "mining"]) {
        const ab = gruppe === "zeit" ? c.zeitAbZeitalter : c.miningAbZeitalter;
        if (zeitalterNr < ab && !endbossBesiegt) continue;
        const chance = (c.chance[art] || 0) * (1 + bonus);
        if (Math.random() >= chance) continue;
        const typen = alle().filter((t) => t.gruppe === gruppe);
        const t = typen[Math.floor(Math.random() * typen.length)];
        // Qualität: bis höchstens zur Stufe des Zeitalters, niedrige häufiger
        const maxQ = Math.min(11, Math.max(0, zeitalterNr - 1));
        const q = Math.min(maxQ, Math.floor(Math.pow(Math.random(), 2) * (maxQ + 1)));
        liste(t.id)[q] += 1;
        funde.push({ typ: t.id, q, name: t.name });
      }
      return funde;
    },
    // 3 gleiche zu 1 besseren, Genesis zu Sternen. Gibt die Zahl der Verschmelzungen zurück.
    allesMergen() {
      let n = 0;
      for (const t of alle()) {
        const l = liste(t.id);
        for (let q = 0; q < 11; q++)
          while (l[q] >= 3) {
            l[q] -= 3;
            l[q + 1] += 1;
            n++;
          }
        while (l[11] >= 3 && sterne(t.id) < 5) {
          l[11] -= 2;
          st().sterne[t.id] = sterne(t.id) + 1;
          n++;
        }
      }
      return n;
    },
    mergbar: () => alle().some((t) => liste(t.id).slice(0, 11).some((x) => x >= 3) || (liste(t.id)[11] >= 3 && sterne(t.id) < 5)),
  };
}
