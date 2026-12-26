// Jeden Tag (Harry, TASK-201 Paket 5): 12 Tages-Aufgaben mit Truhe (Q56), Blitz-Auftrag alle 12 Stunden (Q34),
// 12 Gratis-Schlüssel am Tag (Q64) und das 12:21-Event (F7). Nur Rechnen, Belohnung und Anzeige macht main.js.
import { tagNummer } from "./forschung.js?v=170";

const ganz = (x) => Math.max(0, Math.floor(Number(x)) || 0);
// Opus-Prüfung 24.12.: 10 reichen, sonst sperrt eine zu teure Aufgabe die Truhe.
export const TRUHE_AB = 10;
export const taeglichPruefen = (roh) => {
  const t = roh || {}, b = t.blitz || {};
  return {
    tag: ganz(t.tag),
    frei: ganz(t.frei), // Gratis-Schlüssel von heute, verfallen um 0:00 Uhr
    aufgaben: (Array.isArray(t.aufgaben) ? t.aufgaben : []).filter((a) => a && typeof a.id === "string" && a.ziel > 0).slice(0, 12).map((a) => ({ id: a.id, ziel: ganz(a.ziel), n: Math.max(0, Number(a.n) || 0) })),
    truhe: !!t.truhe,
    drohne: Math.min(1800, Math.max(0, Number(t.drohne) || 0)), // Spielsekunden bis zur nächsten Schatz-Drohne, 0 = noch nicht ausgelost
    blitz: { fach: ganz(b.fach), start: ganz(b.start), n: ganz(b.n) },
  };
};

// 12 Aufgaben aus der Liste: zuerst die festen und alles, was gerade geht, dann Ersatz. geht(name) = Bedingung aus main.js.
export function aufgabenWaehlen(liste, geht) {
  const da = liste.filter((a) => !a.ersatz && (!a.wenn || geht(a.wenn)));
  return [...da, ...liste.filter((a) => a.ersatz)].slice(0, 12).map((a) => ({ id: a.id, ziel: a.ziel, n: 0 }));
}

// Halbtag seit 1970 in Ortszeit: 0:00 und 12:00 Uhr beginnt ein neuer Blitz-Auftrag.
export const blitzFach = (ms) => tagNummer(ms) * 2 + (new Date(ms).getHours() >= 12 ? 1 : 0);

// Sekunden zwischen von und bis (ms), die ins 12:21-Event fallen (täglich 12:21 bis 12:33 Uhr Ortszeit).
export function eventSekunden(von, bis) {
  let summe = 0;
  const t = new Date(von);
  t.setHours(12, 21, 0, 0);
  for (; t.getTime() < bis; t.setDate(t.getDate() + 1)) summe += Math.max(0, Math.min(bis, t.getTime() + 720000) - Math.max(von, t.getTime()));
  return summe / 1000;
}
// Restzeit des laufenden Events in Sekunden, 0 = gerade kein Event.
export const eventRest = (ms) => {
  const t = new Date(ms).setHours(12, 21, 0, 0);
  return ms >= t && ms < t + 720000 ? (t + 720000 - ms) / 1000 : 0;
};

export function taeglichSystem(api) {
  const d = () => api.daten();
  const t = () => api.stand();
  const blitzRest = (jetzt) => {
    const b = t().blitz, vorbei = jetzt - b.start;
    return b.start && vorbei >= 0 && vorbei < d().blitz.minuten * 60000 ? d().blitz.minuten * 60 - vorbei / 1000 : 0;
  };
  const fertig = () => t().aufgaben.filter((a) => a.n >= a.ziel).length;
  return {
    // Neuer Kalendertag: Schlüssel und Aufgaben neu. Eine zurückgestellte Uhr bringt nichts.
    schritt(jetzt) {
      const heute = tagNummer(jetzt);
      if (heute <= t().tag) return false;
      Object.assign(t(), { tag: heute, frei: d().schluessel, truhe: false, aufgaben: aufgabenWaehlen(d().aufgaben, api.geht) });
      return true;
    },
    // Fortschritt zählen. Gibt "blitz" zurück, wenn der Blitz-Auftrag damit geschafft ist.
    zaehlen(art, n, jetzt) {
      for (const a of t().aufgaben) if (d().aufgaben.find((x) => x.id === a.id)?.art === art) a.n = Math.min(a.ziel, a.n + n);
      const b = t().blitz;
      if (art !== "gegner" || !blitzRest(jetzt)) return "";
      b.n += n;
      if (b.n < d().blitz.ziel) return "";
      Object.assign(b, { fach: Math.max(b.fach, blitzFach(b.start)), start: 0, n: 0 });
      return "blitz";
    },
    aufgaben: () => t().aufgaben.map((a) => ({ ...a, ...d().aufgaben.find((x) => x.id === a.id), ziel: a.ziel })),
    fertig,
    truheBereit: () => t().aufgaben.length > 0 && fertig() >= Math.min(TRUHE_AB, t().aufgaben.length) && !t().truhe,
    truheGeholt: () => t().truhe,
    truheHolen: () => (t().truhe = true),
    // Schatz-Drohne (Q35): true = jetzt losfliegen. Ist sie fällig, wartet sie, bis der Kampf zu sehen ist (darf).
    drohneSchritt(sekunden, darf) {
      const [min, max] = d().drohne.minuten;
      const neu = () => (min + Math.random() * (max - min)) * 60;
      t().drohne = Math.max(1, (t().drohne || neu()) - sekunden);
      if (t().drohne > 1 || !darf) return false;
      t().drohne = neu();
      return true;
    },
    // Beute: 10- bis 50-mal so viel Geld wie ein Level, dazu manchmal Schlüssel oder Bauplan (Form wie lohnRechnen in main.js)
    drohneLohn() {
      const e = d().drohne;
      return { geld: (e.mal[0] + Math.random() * (e.mal[1] - e.mal[0])) * e.minutenJeMal, schluessel: Math.random() < e.schluessel ? 1 : 0, plaene: Math.random() < e.bauplan ? 1 : 0 };
    },
    blitzRest,
    blitzBereit: (jetzt) => !blitzRest(jetzt) && blitzFach(jetzt) > t().blitz.fach,
    blitzStand: () => t().blitz.n,
    blitzStarten: (jetzt) => Object.assign(t().blitz, { start: jetzt, n: 0 }),
  };
}
