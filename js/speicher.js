import { rigsPruefen } from "./rigs.js?v=170";
import { handelPruefen } from "./handel.js?v=170";
import { neueForschung, forschungPruefen } from "./forschung.js?v=170";
import { reiseExp, permaBaum } from "./perma.js?v=170";
import { loginPruefen } from "./login.js?v=170";
import { erfolgePruefen } from "./erfolge.js?v=170";
import { farbePruefen } from "./farben.js?v=170";
import { raketenPruefen } from "./faehigkeiten.js?v=170";
import { statistikPruefen } from "./statistik.js?v=170";
import { bauplaenePruefen, neueBauplaene } from "./bauplaene.js?v=170";
import { taeglichPruefen } from "./taeglich.js?v=170";
import { drohnePruefen } from "./drohne.js?v=170";
import { zielPruefen } from "./zieldrohne.js?v=170";
import { bunkerPruefen, wehrPruefen } from "./bunker.js?v=170";
import { neuerMech, mechPruefen } from "./bauteile.js?v=170";
// Spielstand: Auto-Speichern im Browser, Export/Import als JSON.
// Aufbau: gemeinsames Fach + je ein Fach für "gut" und "boese".

const SCHLUESSEL = "the-game-spielstand";
const SCHLUESSEL_SICHERUNG = "the-game-spielstand-sicherung";
// Version 51 (Umbau 25.11.2026): Vor dem ersten Laden mit dem neuen Ausrüstungs-System wird der alte Spielstand
// unverändert unter diesem Schlüssel abgelegt und nie wieder überschrieben (Export unter Sicherung möglich).
const SCHLUESSEL_VOR_UMBAU = "the-game-spielstand-vor-v51";
// Ein nicht lesbarer oder zu neuer Stand kommt unverändert unter diesen Schlüssel plus Uhrzeit, bevor neu gespeichert wird.
const SCHLUESSEL_UNLESBAR = "the-game-spielstand-unlesbar-";
// Vor Version 130 (TASK-196: ohne Ausrüstung, Sets, Händler) kommt der alte Text unverändert unter diesen Schlüssel.
const SCHLUESSEL_VOR_130 = "the-game-spielstand-vor-v130";
const SCHLUESSEL_VOR_138 = "the-game-spielstand-vor-v138"; // vor den Bauplänen
const SCHLUESSEL_VOR_139 = "the-game-spielstand-vor-v139"; // vor den Raketen-Fähigkeiten
const SCHLUESSEL_VOR_BUNKER = "the-game-spielstand-vor-bunker"; // Stände mit Schulden oder Firma
const SCHLUESSEL_VOR_148 = "the-game-spielstand-vor-v148"; // vor der Umrechnung von ★ und Forschungspunkten in Geld
export const VERSION = 22;

export function neueSeite(startZeitalter) {
  return {
    zeitalter: startZeitalter,
    waehrungen: {},
    geldV: 2, // Geld je Zeitalter schon umgestellt (js/geld.js)
    upgrades: { _baender: 2 },
    gesamtVerdient: 0,
    bestTempo: 0,
    level: 1,
    xp: 0,
    kampf: { index: 0, rate: 0, raten: {}, stufe: 1, welle: 1 },
    traenke: 0,
    trading: { kurse: {}, positionen: [], letzter: 0, dividendeLetzter: 0 },
    farm: { rechner: {}, teile: {}, letzter: 0 },
    btcMarkt: { faktor: 1, crashBis: 0, vorCrash: 1, letzter: 0 },
    haushalt: { schulden: 0, firma: 0, letzter: 0 },
    btc: { menge: 0 },
    faehigkeiten: { punkte: 0, sammlung: [], ausgeruestet: [] },
    dungeons: { schluessel: 0, stufe: {} },
    tiere: { eier: [], brueten: [], sammlung: [], naechsteNr: 1, kaempfer: null, supporter: [] },
    reittiere: { sammlung: [], naechsteNr: 1, aktiv: null },
  };
}

export function neuerStand(startZeitalter) {
  return {
    spiel: "the-game",
    version: VERSION,
    zuletztGespeichert: Date.now(),
    aktiveSeite: "gut",
    gemeinsam: {
      einstellungen: {},
      figur: { name: "", gesicht: 0, aussehen: {} },
      erfolge: {},
      tech: { punkte: 0, stufen: {}, laeuft: {} },
      forschung: neueForschung(),
      mech: neuerMech(),
      drohne: drohnePruefen(),
      bunker: bunkerPruefen(),
      wehr: wehrPruefen(),
      zieldrohne: zielPruefen(),
      bauplaene: neueBauplaene(),
      perma: { punkte: 0, stufen: {}, baum: permaBaum(), neustarts: 0, exp: 0, durchlaeufe: 0 },
      rigs: rigsPruefen(),
      handel: handelPruefen(),
      energie: { wert: 0, letzter: Date.now(), tempoBis: 0 },
      sammelbuch: { tiere: {}, reittiere: {}, sets: {} },
      login: loginPruefen(),
      taeglich: taeglichPruefen(),
      einfuehrung: 0, // 0 = Geschichte, 1 bis 3 = Hinweise, 4 = fertig
      statistik: { gegner: 0, bosse: 0, bossZeit: 0, krit: 0, dungeons: 0, truhen: 0, btc: 0 },
      syndikat: { clanId: null, clanRole: "NONE", clanContribution: 0, weeklyRaidScore: 0, lastSyncTimestamp: null }, // für später (F8)
    },
    seiten: {
      gut: neueSeite(startZeitalter),
      boese: null,
    },
  };
}

export function pruefen(stand) {
  if (!stand || typeof stand !== "object") return "Das ist kein Spielstand.";
  if (stand.spiel !== "the-game") return "Das ist kein Spielstand von 12:21.";
  if (typeof stand.version !== "number" || stand.version > VERSION) return "Der Spielstand ist von einer neueren Version.";
  if (!stand.seiten || !stand.seiten.gut || !stand.gemeinsam) return "Im Spielstand fehlen Fächer.";
  if (stand.aktiveSeite !== "gut" && stand.aktiveSeite !== "boese") return "Im Spielstand fehlt die aktive Seite.";
  if (!stand.seiten[stand.aktiveSeite]) return "Die aktive Seite ist leer.";
  for (const seite of [stand.seiten.gut, stand.seiten.boese]) {
    if (!seite) continue;
    if (typeof seite.zeitalter !== "string") return "Im Spielstand fehlt das Zeitalter.";
    seite.waehrungen = seite.waehrungen || {};
    seite.upgrades = seite.upgrades || {};
    seite.gesamtVerdient = Number(seite.gesamtVerdient) || 0;
    seite.level = Math.max(1, Math.floor(Number(seite.level)) || 1);
    seite.xp = Math.max(0, Number(seite.xp) || 0);
    const kampfPruefen = (k) => ({
      index: Math.max(0, Math.floor(Number(k.index)) || 0),
      rate: Math.max(0, Number(k.rate) || 0),
      raten: Object.fromEntries(["schwach", "normal", "elite", "xp", ...(k.raten?.kopf > 0 ? ["kopf"] : [])].map((a) => [a, Math.max(0, Number(k.raten && k.raten[a]) || 0)])),
      stufe: Math.max(1, Math.floor(Number(k.stufe)) || 1),
      welle: 1,
      bossWartet: !!k.bossWartet,
      weit: Math.min(99, Math.max(1, Math.floor(Number(k.weit)) || 1, Math.floor(Number(k.stufe)) || 1)),
      halten: !!k.halten,
    });
    seite.kampf = kampfPruefen(seite.kampf || {});
    // Zeitalter-Auswahl (V135): Kampf-Stand der anderen Zeitalter dieses Durchlaufs.
    if (seite.zaKampf) seite.zaKampf = Object.fromEntries(Object.entries(seite.zaKampf).filter(([nr, k]) => nr >= 1 && nr <= 12 && k).map(([nr, k]) => [nr, kampfPruefen(k)]));
    // TASK-196: Ausrüstung, Lager, Sets und Schmiede gibt es nicht mehr.
    for (const k of ["schmiede", "waffen", "ruestung", "schmuck", "lager", "sets"]) delete seite[k];
    seite.tiere = tierePruefen(seite.tiere);
    const rt = seite.reittiere || {};
    const rtListe = (Array.isArray(rt.sammlung) ? rt.sammlung : [])
      .filter((x) => x && typeof x.id === "string" && Number.isFinite(x.nr))
      .map((x) => ({ nr: x.nr, id: x.id, seltenheit: Math.max(0, Math.floor(Number(x.seltenheit)) || 0), sterne: Math.max(0, Math.floor(Number(x.sterne)) || 0) }));
    seite.reittiere = {
      sammlung: rtListe,
      naechsteNr: Math.max(1, Math.floor(Number(rt.naechsteNr)) || 1, ...rtListe.map((x) => x.nr + 1)),
      aktiv: rtListe.some((x) => x.nr === rt.aktiv) ? rt.aktiv : null,
    };
    seite.traenke = 0; // Heiltränke entfallen (Harry 25.11.2026)
    const zahl = (x, std) => (Number.isFinite(Number(x)) ? Number(x) : std);
    const zaehlen = (o) => {
      const aus = {};
      for (const [k, v] of Object.entries(o || {})) {
        const n = Math.floor(Number(v));
        if (Number.isFinite(n) && n > 0) aus[k] = n;
      }
      return aus;
    };
    const trd = seite.trading || {};
    const kurse = {};
    for (const [id, k] of Object.entries(trd.kurse || {}))
      if (k && Number(k.preis) > 0)
        kurse[id] = { preis: Number(k.preis), verlauf: (Array.isArray(k.verlauf) ? k.verlauf : []).map(Number).filter((x) => x > 0).slice(-60) };
    seite.trading = {
      kurse,
      positionen: (Array.isArray(trd.positionen) ? trd.positionen : [])
        .filter((p) => p && typeof p.wert === "string" && Number(p.einsatz) > 0 && Number(p.einstieg) > 0)
        .map((p) => ({ wert: p.wert, richtung: p.richtung === "short" ? "short" : "long", einsatz: Number(p.einsatz), einstieg: Number(p.einstieg), seit: zahl(p.seit, 0) })),
      letzter: zahl(trd.letzter, 0),
      dividendeLetzter: zahl(trd.dividendeLetzter, 0),
    };
    const frm = seite.farm || {};
    seite.farm = { rechner: zaehlen(frm.rechner), teile: zaehlen(frm.teile), strom: Math.min(3, Math.max(0, Math.floor(zahl(frm.strom, 0)))), letzter: zahl(frm.letzter, 0) };
    const mkt = seite.btcMarkt || {};
    seite.btcMarkt = {
      faktor: Math.max(0.01, zahl(mkt.faktor, 1)),
      crashBis: zahl(mkt.crashBis, 0),
      vorCrash: Math.max(0.01, zahl(mkt.vorCrash, 1)),
      letzter: zahl(mkt.letzter, 0),
    };
    const hh = seite.haushalt || {};
    seite.haushalt = {
      schulden: 0, // TASK-210: der Bunker ersetzt Haushalt und Firma, offene Schulden fallen weg
      firma: Math.max(0, Math.floor(Number(hh.firma)) || 0),
      letzter: Number.isFinite(hh.letzter) ? hh.letzter : 0,
    };
    seite.bestTempo = Math.max(0, Number(seite.bestTempo) || 0); // bestes Kampf-Tempo (Geld je Sekunde), zählt offline
    const bt = seite.btc || {};
    // Händler entfallen (FRAGE-139): was in ihrer Kasse lag, gehört wieder dir.
    seite.btc = { menge: Math.max(0, Number(bt.menge) || 0) + Math.max(0, Number(bt.kasse) || 0) };
    const fa = seite.faehigkeiten || {};
    const ganz = (x, min) => Math.max(min, Math.floor(Number(x)) || 0);
    const sammlung = (Array.isArray(fa.sammlung) ? fa.sammlung : [])
      .filter((x) => x && typeof x.id === "string")
      .map((x) => {
        const e = { id: x.id, level: ganz(x.level, 1), sterne: ganz(x.sterne, 0), kopien: ganz(x.kopien, 0) };
        if (Number.isFinite(x.q)) e.q = ganz(x.q, 0); // Qualität (ab Version 38); alte Einträge bekommen sie beim ersten Laden
        return e;
      });
    // Ab Version 38 heißt jeder Eintrag id@q; ältere Spielstände haben nur die id (das Fähigkeiten-System wandelt sie um).
    const ids = new Set(sammlung.map((x) => (Number.isFinite(x.q) ? x.id + "@" + x.q : x.id)));
    seite.faehigkeiten = {
      punkte: ganz(fa.punkte, 0),
      sammlung,
      ausgeruestet: [...new Set(Array.isArray(fa.ausgeruestet) ? fa.ausgeruestet : [])].filter((id) => ids.has(id)).filter((k, i, a) => !a.slice(i + 1).some((x) => x.split("@")[0] === k.split("@")[0])), // jede Fähigkeit nur einmal (FRAGE-137)
    };
    if (fa.v2) seite.faehigkeiten.v2 = true;
    const raketen = raketenPruefen(fa.raketen);
    if (raketen) seite.faehigkeiten.raketen = raketen; // fehlt: faehigkeiten.js rechnet die alte Sammlung um
    // Dungeons (V30): Schlüssel statt Tages-Tickets, Stufe je Zeitalter. Alte Tickets werden zu Schlüsseln,
    // die alten Dungeons (Eier-Höhle, Waffenkammer, Schatzkammer) und ihre Stufen fallen weg.
    const du = seite.dungeons || {};
    const ALT = ["eier", "ausruestung", "schatz"];
    let schluessel = Math.floor(Number(du.schluessel));
    if (!Number.isFinite(schluessel)) schluessel = Object.values(du.tickets || {}).reduce((a, n) => a + (Math.floor(Number(n)) || 0), 0);
    const dStufe = {};
    for (const [k, v] of Object.entries(du.stufe || {})) {
      const n = Math.floor(Number(v));
      if (!ALT.includes(k) && Number.isFinite(n) && n >= 1) dStufe[k] = n;
    }
    seite.dungeons = { schluessel: Math.max(0, Math.min(Number.isFinite(Number(du.schluessel)) ? 999 : 30, schluessel || 0)), stufe: dStufe };
    for (const k of Object.keys(seite.waehrungen)) {
      const n = Number(seite.waehrungen[k]);
      seite.waehrungen[k] = Number.isFinite(n) && n > 0 ? n : 0;
    }
    for (const k of Object.keys(seite.upgrades)) {
      const n = Math.floor(Number(seite.upgrades[k]));
      seite.upgrades[k] = Number.isFinite(n) && n > 0 ? n : 0;
    }
  }
  // Tech-Baum ist für Gut und Böse gemeinsam (Harry 16.11.2026). Alte Spielstände hatten ihn je Seite:
  // Punkte werden zusammengezählt, je Knoten gilt die höhere Stufe, laufende Forschungen bleiben erhalten.
  const quellen = [stand.gemeinsam.tech, stand.seiten.gut && stand.seiten.gut.tech, stand.seiten.boese && stand.seiten.boese.tech].filter(Boolean);
  const tech = { punkte: 0, stufen: {}, laeuft: {} };
  for (const te of quellen) {
    tech.punkte += Math.max(0, Math.floor(Number(te.punkte)) || 0);
    for (const [id, n] of Object.entries(te.stufen || {})) {
      const v = Math.floor(Number(n));
      if (Number.isFinite(v) && v > 0) tech.stufen[id] = Math.min(5, Math.max(tech.stufen[id] || 0, v));
    }
    for (const [astId, l] of Object.entries(te.laeuft || {}))
      if (!tech.laeuft[astId] && l && typeof l.knoten === "string" && Number.isFinite(l.bis)) tech.laeuft[astId] = { knoten: l.knoten, bis: l.bis };
  }
  stand.gemeinsam.tech = tech;
  stand.gemeinsam.forschung = forschungPruefen(stand.gemeinsam.forschung);
  stand.gemeinsam.mech = mechPruefen(stand.gemeinsam.mech);
  stand.gemeinsam.drohne = drohnePruefen(stand.gemeinsam.drohne);
  stand.gemeinsam.bunker = bunkerPruefen(stand.gemeinsam.bunker);
  stand.gemeinsam.wehr = wehrPruefen(stand.gemeinsam.wehr);
  stand.gemeinsam.zieldrohne = zielPruefen(stand.gemeinsam.zieldrohne);
  stand.gemeinsam.login = loginPruefen(stand.gemeinsam.login);
  stand.gemeinsam.taeglich = taeglichPruefen(stand.gemeinsam.taeglich);
  const est = stand.gemeinsam.einstellungen;
  stand.gemeinsam.einstellungen = est && typeof est === "object" && !Array.isArray(est) ? est : {}; // ohne sie blieb das Spiel leer
  const e = stand.gemeinsam.einfuehrung;
  stand.gemeinsam.einfuehrung = [0, 1, 2, 3].includes(e) ? e : 4; // alte Stände brauchen keine Einführung
  stand.gemeinsam.syndikat = { ...neuerStand("").gemeinsam.syndikat, ...stand.gemeinsam.syndikat };
  stand.gemeinsam.statistik = statistikPruefen(stand.gemeinsam.statistik, stand);
  for (const seite of [stand.seiten.gut, stand.seiten.boese]) if (seite) delete seite.tech;
  stand.gemeinsam.erfolge = erfolgePruefen(stand.gemeinsam.erfolge);
  if (!Number.isFinite(stand.zuletztGespeichert)) stand.zuletztGespeichert = Date.now();
  const fig = stand.gemeinsam.figur || {};
  const au = fig.aussehen || {};
  stand.gemeinsam.figur = {
    name: typeof fig.name === "string" ? fig.name : "",
    farbe: farbePruefen(fig.farbe),
    skin: Number.isInteger(fig.skin) && fig.skin >= 1 && fig.skin <= 12 ? fig.skin : 0, // nur Aussehen, 0 = eigene Evo
    muniBild: Number.isInteger(fig.muniBild) && fig.muniBild >= 1 && fig.muniBild <= 12 ? fig.muniBild : 0, // nur Aussehen, 0 = wie Mech-Evo
    // Harry 29.11.2026: Gesicht wählbar, Start mit dem ersten Gesicht (-1 = kein Gesicht)
    gesicht: Number.isInteger(fig.gesicht) && fig.gesicht >= -1 && fig.gesicht <= 5 ? fig.gesicht : 0,
    aussehen: {
      besitz: Array.isArray(au.besitz) && au.besitz.length ? au.besitz.filter((x) => typeof x === "string") : ["blau"],
      aktiv: typeof au.aktiv === "string" ? au.aktiv : "blau",
    },
  };
  // Version 34 (Harry 16.11.2026): Perma-Baum, Energie und Sammelbuch, für beide Seiten gemeinsam.
  const pe = stand.gemeinsam.perma || {};
  const zahlOder0 = (x) => Math.max(0, Math.floor(Number(x)) || 0);
  stand.gemeinsam.perma = {
    punkte: zahlOder0(pe.punkte),
    baum: permaBaum(pe.baum),
    ...(pe.alt && { alt: pe.alt }),
    neustarts: zahlOder0(pe.neustarts),
    exp: "exp" in pe ? zahlOder0(pe.exp) : zahlOder0(pe.neustarts) * reiseExp(132), // vor V133: jede Reise zählt voll
    durchlaeufe: zahlOder0(pe.durchlaeufe ?? pe.neustarts),
    stufen: Object.fromEntries(Object.entries(pe.stufen || {}).filter(([k, v]) => typeof k === "string" && Number(v) > 0).map(([k, v]) => [k, zahlOder0(v)])),
  };
  const en = stand.gemeinsam.energie || {};
  stand.gemeinsam.energie = { wert: Math.min(100, zahlOder0(en.wert)), letzter: Number.isFinite(en.letzter) ? en.letzter : Date.now(), tempoBis: Math.min(Date.now() + 960000, zahlOder0(en.tempoBis)) }; // höchstens 16 Minuten (voller Perma-Baum + Bunker: 15:41)
  const sb = stand.gemeinsam.sammelbuch || {};
  const fach = (x) => Object.fromEntries(Object.entries(x && typeof x === "object" ? x : {}).filter(([k, v]) => typeof k === "string" && Number.isFinite(v)).map(([k, v]) => [k, zahlOder0(v)]));
  stand.gemeinsam.sammelbuch = { tiere: fach(sb.tiere), reittiere: fach(sb.reittiere), sets: fach(sb.sets) };
  stand.gemeinsam.rigs = rigsPruefen(stand.gemeinsam.rigs);
  stand.gemeinsam.handel = handelPruefen(stand.gemeinsam.handel);
  if (stand.version < 22) {
    // Startmaterial für den Mech-Umbau (FRAGE-106, Vorschlag): jedes Bauteil einmal +1. Böse Seite bleibt gespeichert, aber Pause.
    const mech = stand.gemeinsam.mech;
    stand.gemeinsam.mech = mechPruefen({ evo: mech.evo, lv: mech.lv.map((l) => l + 1) });
    stand.aktiveSeite = "gut";
  }
  const fo = stand.gemeinsam.forschung, fertig = stand.gemeinsam.perma.durchlaeufe > 0 || Object.values(stand.seiten).some((s) => s && s.endbossBesiegt);
  stand.gemeinsam.bauplaene = bauplaenePruefen(stand.gemeinsam.bauplaene, stand.gemeinsam.mech, fo, fertig ? 12 : fo.za - 1);
  stand.version = VERSION; // ältere Spielstände sind jetzt ergänzt
  return null;
}

function tierePruefen(roh) {
  const t = roh || {};
  const stufe = (x) => Math.max(0, Math.floor(Number(x)) || 0);
  const ei = (x) => (x && typeof x.zeitalter === "string" ? { zeitalter: x.zeitalter, seltenheit: stufe(x.seltenheit) } : null);
  const sammlung = (Array.isArray(t.sammlung) ? t.sammlung : [])
    .filter((x) => x && typeof x.id === "string" && Number.isFinite(x.nr))
    .map((x) => ({ nr: x.nr, id: x.id, seltenheit: stufe(x.seltenheit), sterne: stufe(x.sterne) }));
  const nummern = new Set(sammlung.map((x) => x.nr));
  // Früher gab es nur einen Brutkasten (brut), jetzt mehrere Plätze (brueten).
  const roheBrut = (Array.isArray(t.brueten) ? t.brueten : []).concat(t.brut ? [t.brut] : []);
  const brueten = roheBrut
    .map((b) => (b && ei(b.ei) && Number.isFinite(b.fertigUm) ? { ei: ei(b.ei), fertigUm: b.fertigUm } : null))
    .filter(Boolean);
  return {
    eier: (Array.isArray(t.eier) ? t.eier : []).map(ei).filter(Boolean),
    brueten,
    sammlung,
    naechsteNr: Math.max(1, stufe(t.naechsteNr), ...sammlung.map((x) => x.nr + 1)),
    kaempfer: nummern.has(t.kaempfer) ? t.kaempfer : null,
    supporter: (Array.isArray(t.supporter) ? t.supporter : []).filter((nr) => nummern.has(nr)),
  };
}

// true, wenn beim Laden ein alter Stand (vor V51) gesichert und durch einen Neustart ersetzt wurde.
let altGesichert = false;
// Nach laden(): null oder { gesichert }, wenn ein Stand vor Version 130 umgestellt wurde.
let umbau130 = null;
export const mechUmbau = () => umbau130;
// Nach laden(): null oder { version, gesichert }, wenn der Stand noch keine Baupläne oder noch die alten Fähigkeiten hatte.
let umbau138 = null;
export const bauplanUmbau = () => umbau138;
export const altWurdeGesichert = () => altGesichert;

// Nach laden(): null oder { grund, gesichert }. gesichert = false: Der alte Text liegt nur noch am alten Platz.
let unlesbar = null;
export const unlesbarerStand = () => unlesbar;
function unlesbarSichern(text, grund) {
  unlesbar = { grund, gesichert: false };
  try {
    localStorage.setItem(SCHLUESSEL_UNLESBAR + Date.now(), text);
    unlesbar.gesichert = true;
  } catch {
    /* Speicher voll: main.js speichert dann nicht, damit der alte Text erhalten bleibt */
  }
  return null;
}

// Der zuletzt gesicherte nicht lesbare Stand als Text, oder null.
export function unlesbarText() {
  try {
    if (unlesbar && !unlesbar.gesichert) return localStorage.getItem(SCHLUESSEL);
    const namen = Object.keys(localStorage).filter((k) => k.startsWith(SCHLUESSEL_UNLESBAR)).sort();
    return namen.length ? localStorage.getItem(namen.pop()) : null;
  } catch {
    return null;
  }
}

// Nie überschreiben: der erste alte Stand bleibt. false = Speicher voll.
function vorherSichern(schluessel, text) {
  try {
    if (!localStorage.getItem(schluessel)) localStorage.setItem(schluessel, text);
    return true;
  } catch {
    return false;
  }
}

export function laden() {
  let text = null;
  unlesbar = null;
  try {
    text = localStorage.getItem(SCHLUESSEL);
    if (!text) return null;
    const stand = JSON.parse(text);
    // Version 51 (Arbeitsanweisung FINAL 25.11.2026): Ein alter Stand (vor V51) wird unverändert gesichert
    // (im Browser und als Download-Datei, siehe main.js) und das Spiel startet sauber neu.
    if (stand && Number(stand.version) < 21) {
      if (!localStorage.getItem(SCHLUESSEL_VOR_UMBAU)) localStorage.setItem(SCHLUESSEL_VOR_UMBAU, text);
      altGesichert = true;
      return null;
    }
    const alt = stand && Number(stand.version) < 22, ohnePlaene = stand && stand.gemeinsam && !stand.gemeinsam.bauplaene;
    const ohneRaketen = stand && Object.values(stand.seiten || {}).some((s) => s && s.faehigkeiten && (s.faehigkeiten.sammlung || []).length && !s.faehigkeiten.raketen);
    const mitPunkten = stand && (((stand.gemeinsam || {}).forschung || {}).punkte > 0 || Object.values(stand.seiten || {}).some((s) => s && s.faehigkeiten && s.faehigkeiten.punkte > 0));
    const mitHaushalt = Object.values((stand && stand.seiten) || {}).some((s) => s && s.haushalt && (s.haushalt.schulden > 0 || s.haushalt.firma > 0));
    const fehler = pruefen(stand);
    if (fehler) return unlesbarSichern(text, fehler);
    if (mitHaushalt) vorherSichern(SCHLUESSEL_VOR_BUNKER, text); // vor dem Bunker-Umbau
    if (alt) umbau130 = { gesichert: vorherSichern(SCHLUESSEL_VOR_130, text) };
    else if (ohnePlaene) umbau138 = { version: 138, gesichert: vorherSichern(SCHLUESSEL_VOR_138, text) };
    else if (ohneRaketen) umbau138 = { version: 139, gesichert: vorherSichern(SCHLUESSEL_VOR_139, text) };
    else if (mitPunkten) umbau138 = { version: 148, gesichert: vorherSichern(SCHLUESSEL_VOR_148, text) };
    return stand;
  } catch {
    return text ? unlesbarSichern(text, "Der Spielstand ist beschädigt.") : null;
  }
}

export function speichern(stand) {
  stand.zuletztGespeichert = Date.now();
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(stand));
    return true;
  } catch {
    return false;
  }
}

// Zwei Plätze im Wechsel: die vorige Sicherung bleibt als „-2“. false = nicht gesichert, dann nichts Zerstörendes tun.
export function sichern(stand) {
  try {
    const vorige = localStorage.getItem(SCHLUESSEL_SICHERUNG);
    try {
      if (vorige) localStorage.setItem(SCHLUESSEL_SICHERUNG + "-2", vorige);
    } catch {
      /* kein Platz für zwei: die neue Sicherung geht vor */
    }
    localStorage.setItem(SCHLUESSEL_SICHERUNG, JSON.stringify(stand));
    return true;
  } catch {
    return false;
  }
}

// Die Sicherung (wird vor „Alles löschen“ und vor jeder Zeitreise angelegt) lesen; null, wenn keine da ist.
// Endboss in diesem Durchlauf schon besiegt? endbossBesiegt bleibt für immer, endbossRunde merkt den Durchlauf.
export const endbossSchon = (seite, reisen) => (seite.endbossRunde ?? (seite.endbossBesiegt && !reisen ? 0 : -1)) === reisen;

export function sicherungLaden(nr = 1) {
  try {
    const text = localStorage.getItem(SCHLUESSEL_SICHERUNG + (nr === 2 ? "-2" : ""));
    if (!text) return null;
    const stand = JSON.parse(text);
    return pruefen(stand) ? null : stand;
  } catch {
    return null;
  }
}

// Der unveränderte Stand von vor dem Umbau auf Version 51 oder 130 als Text, oder null.
export function vorUmbauText(version) {
  try {
    if (version === 130 && umbau130 && !umbau130.gesichert) return localStorage.getItem(SCHLUESSEL);
    return localStorage.getItem(version === 148 ? SCHLUESSEL_VOR_148 : version === 139 ? SCHLUESSEL_VOR_139 : version === 138 ? SCHLUESSEL_VOR_138 : version === 130 ? SCHLUESSEL_VOR_130 : SCHLUESSEL_VOR_UMBAU);
  } catch {
    return null;
  }
}

export function alsText(stand) {
  stand.zuletztGespeichert = Date.now();
  return JSON.stringify(stand, null, 2);
}

export function ausText(text) {
  let stand;
  try {
    stand = JSON.parse(text);
  } catch {
    return { fehler: "Der Text ist kein gültiges JSON." };
  }
  try {
    const fehler = pruefen(stand);
    return fehler ? { fehler } : { stand };
  } catch {
    return { fehler: "Der Spielstand ist beschädigt." };
  }
}

export function loeschen() {
  try {
    localStorage.removeItem(SCHLUESSEL);
  } catch {
    /* nichts zu tun */
  }
}
