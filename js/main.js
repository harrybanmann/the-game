import { zahl, btc, dauer } from "./format.js?v=171";
import * as speicher from "./speicher.js?v=171";
import { kampfSystem } from "./kampf.js?v=171";
import { tierSystem } from "./tiere.js?v=171";
import { dungeonSystem } from "./dungeons.js?v=171";
import { ANZAHL as SKILL_ANZAHL, faehigkeitenSystem } from "./faehigkeiten.js?v=171";
import { loginTag } from "./login.js?v=171";
import { eventRest, eventSekunden, taeglichSystem } from "./taeglich.js?v=171";
import { techSystem } from "./tech.js?v=171";
import { forschungSystem, anzeige, tagNummer } from "./forschung.js?v=171";
import { abwehrErstatten, ueberErstatten, geldDaten, geldFaktor, geldUmstellen, umtauschen, zeitalterWechseln, zurueckAufAnfang } from "./geld.js?v=171";
import { drohnenSystem } from "./drohne.js?v=171";
import { zielSystem } from "./zieldrohne.js?v=171";
import { bauteilSystem, BAUTEILE } from "./bauteile.js?v=171";
import { tonSystem, tonWerte } from "./ton.js?v=171";
import { erfolgeSystem } from "./erfolge.js?v=171";
import { rgb } from "./farben.js?v=171";
import { mechLevel } from "./statistik.js?v=171";
import { ranglisteDienst, ranglisteSeite } from "./rangliste.js?v=171";
import { bauplanSystem } from "./bauplaene.js?v=171";
import { kampfAnzeige, mechSeite, techSeite, haushaltSeite, tradingSeite, miningSeite, zeitreiseSeite, blitzen } from "./artefakt-ui.js?v=171";
import { teileSystem } from "./teile.js?v=171";
import * as grafik from "./grafik.js?v=171";
import { haushaltSystem } from "./haushalt.js?v=171";
import { auftrittOffen, auftrittZeigen, bossZeigen, kartenOffen, kartenPruefen, kartenQuelle, medailleMerken, medaillenZeile, neuAn, neuListe, satzLeiste, GOLD, goldZeigen, goldBeute, ueberStand, ueberTempo, ueberZeigen, ziele, zielZeigen } from "./neu.js?v=171";
import { bunkerSystem, bunkerSeite } from "./bunker.js?v=171";
import { farmSystem } from "./farm.js?v=171";
import * as Rig from "./rigs.js?v=171";
import * as Handel from "./handel.js?v=171";
import { reittierSystem } from "./reittiere.js?v=171";
import { permaSystem } from "./perma.js?v=171";
import { G } from "./gemini.js?v=171";
import { drohneMalen } from "./drohne-bild.js?v=171";
import { buehneStarten, buehneZeigen } from "./buehne.js?v=171";

const $ = (id) => document.getElementById(id);

let daten; // { einstellungen, zeitalter[], upgrades[], gegner{} }
let stand; // Spielstand

// ---------- Zeitraffer für den „Echten Test“ (Test-Werkzeug für den Balancing-Chat, 3.12.2026) ----------
// Nur im Echten Test: Date.now läuft schneller (×1/×10/×20/×50), damit beschleunigt alles, was nach der Uhr geht
// (Kampf, Einkommen, Sammler, Forschung, Brüten, Energie, Haushalt, Farm, Endlos-Turm). Der echte Spielstand liegt solange
// in einer Sicherung und kommt beim Beenden zurück. Bilder und Bewegungen laufen weiter in normaler Zeit.
const ECHT_TEST = "the-game-echter-test";
const ECHT_SICHERUNG = "the-game-echter-test-sicherung";
const ECHT_PROTOKOLL = "the-game-echter-test-protokoll";
const echtJetzt = Date.now.bind(Date);
let raffer = null; // { faktor, auffuellen, start (virtuelle Zeit), versatz }
try {
  raffer = JSON.parse(localStorage.getItem(ECHT_TEST) || "null");
} catch {}
let rafferEcht = echtJetzt();
let rafferVirt = rafferEcht + ((raffer && raffer.versatz) || 0);
if (raffer) Date.now = () => rafferVirt + (echtJetzt() - rafferEcht) * raffer.faktor;
let speichernGesperrt = false;
let kampf; // Kampf-System
let tiere; // Tiere und Eier
let dungeons; // Dungeons und Tickets
let bauplaene; // Baupläne für Mech und Tech-Baum
let seitSieg = 0; // Spielzeit in Sekunden seit dem letzten Sieg
let taeglich; // Tages-Aufgaben, Truhe, Blitz-Auftrag, Gratis-Schlüssel
let faehigkeiten; // Fähigkeiten
let tech; // alter Tech-Baum: Stufen wirken weiter, neue gibt es in forschung
let forschung; // Tech-Baum 12 × 12 × 12 aus dem Artefakt
let sammelDrohne, erfolge; // js/drohne.js
let zielDrohne; // js/zieldrohne.js
let teile; // Zeitmaschine und Mining-Zubehör (1.12.2026)
let haushalt; // Haushalt und Firma
let bunker, bunkerZeichnen;
const bunkerStufe = (nr) => (bunker ? bunker.n(nr) : 0);
let farm; // Trading, Mining Farm, BTC-Markt
let reittiere; // Reittiere (Angriffstempo)
// Harry 18.11.2026: Reittiere sind im Kampf nicht zu sehen (Held als Puppe); ihre Boni gelten weiter.
let perma; // Perma-Baum (Punkte nur durch Zeitreisen)
let sammelTakt = 0;
let kartenGeladen = () => false; // erst wenn die Texte da sind, sonst gilt ein Zeitalter ungesehen als gesehen
let letzterTick = Date.now();
let letztesSpeichern = Date.now();

// ---------- Daten laden (alle Inhalte kommen aus JSON) ----------

async function json(pfad) {
  const antwort = await fetch(pfad, { cache: "no-cache" });
  if (!antwort.ok) throw new Error(pfad + " konnte nicht geladen werden");
  return antwort.json();
}

async function datenLaden() {
  const [einstellungen, zeitalter, upgrades, gegner, waffenDaten, tierDaten, dungeonDaten, faehigkeitDaten, btcDaten, techDaten, haushaltDaten, farmDaten, reittierDaten, permaDaten, teileDaten, neuigkeiten] = await Promise.all([
    json("data/einstellungen.json"),
    json("data/zeitalter.json"),
    json("data/upgrades.json"),
    json("data/gegner.json"),
    json("data/waffen.json"),
    json("data/tiere.json"),
    json("data/dungeons.json"),
    json("data/faehigkeiten.json"),
    json("data/bitcoin.json"),
    json("data/tech.json"),
    json("data/haushalt.json"),
    json("data/farm.json"),
    json("data/reittiere.json"),
    json("data/perma.json"),
    json("data/teile.json"),
    json("data/neuigkeiten.json"),
  ]);
  return {
    einstellungen,
    zeitalter,
    upgrades,
    gegner,
    waffen: waffenDaten,
    tiere: tierDaten,
    dungeons: dungeonDaten,
    faehigkeiten: faehigkeitDaten,
    bitcoin: btcDaten,
    tech: techDaten,
    haushalt: haushaltDaten,
    farm: farmDaten,
    reittiere: reittierDaten,
    perma: permaDaten,
    zeitmaschine: teileDaten.zeitmaschine,
    mining: teileDaten.mining,
    teileProzent: teileDaten.teileProzent,
    teileKosten: teileDaten.teileKosten,
    teileAb: teileDaten.teileAb,
    neuigkeiten,
  };
}

// ---------- Rechnen ----------

const seite = () => stand.seiten[stand.aktiveSeite];
const zeitalter = () => daten.zeitalter.find((z) => z.id === seite().zeitalter) || daten.zeitalter[0];
const waehrung = () => zeitalter().waehrung;
// Höchstes je erreichtes Zeitalter. Bei der Zeitreise geht nichts verloren (Q40): Freischaltungen, Höchststufen und Preise
// richten sich danach, nur Gegner und Reise nach dem jetzigen Zeitalter.
const hoechstes = () => Math.max(zeitalter().nummer, stand.gemeinsam.forschung.za);
// Das Sammeln per Fingertipp gibt es nicht mehr (Harry 16.11.2026), deshalb fehlen die Tipp-Upgrades in der Liste.
// Harry 16.11.2026: 10 Kampf-Werte als Upgrades; die neuen kommen nach und nach (abZeitalter).
const upgradesHier = () =>
  daten.upgrades.filter((u) => u.wirkung !== "klick" && (!u.zeitalter || u.zeitalter === zeitalter().id) && hoechstes() >= (u.abZeitalter || 1));
const upgradeName = (u) => (u.namen && u.namen[zeitalter().id]) || u.name;
const upgradeText = (u) =>
  u.jeZeitalterFaktor && zeitalter().nummer > 1
    ? u.text.replace(/^\+[\d,]+/, "+" + zahl(upgradeWert(u))).replace("{w}", waehrung().name)
    : u.text.replace("{w}", waehrung().name);
const stufe = (u) => seite().upgrades[u.id] || 0;
// Harry 17.11.2026: Jedes Zeitalter erweitert die Upgrades um 100 Stufen (1. bis 100, 2. bis 200 …), die alten Stufen bleiben.
// Jede Stufe zählt mit dem Wert ihres Zeitalters.
// Harry 4.12.2026: alle Upgrades gehen bis 10 × Zeitalter, auch später dazugekommene.
const capOf = (u) => Math.min(u.grenze || Infinity, u.zeitalter ? u.maxStufe : u.maxStufe * hoechstes()); // grenze: darüber wirkt es nicht
const bandVon = (u, st) => (u.zeitalter ? 0 : Math.floor(st / u.maxStufe));
// Harry 4.12.2026: jede Stufe kostet ×1,25 der vorigen, ohne Rückfall beim Zeitalter-Wechsel. Die Beute wächst mit (js/geld.js).
const kosten = (u) =>
  Math.ceil(u.grundKosten * Math.pow(u.kostenFaktor, stufe(u)) * (1 - Math.min(0.6, tech ? tech.wert("rabatt") : 0)));
const guthaben = () => seite().waehrungen[waehrung().id] || 0;

// Inhalte kommen nach und nach (Harry 16.11.2026): je System ein Zeitalter oder Level, ab dem es offen ist.
// Harry 1.12.2026 (Balancing-Dokument): Reittiere sind aus dem Spiel. Dungeons öffnen sich erst nach der ersten
// Zeitreise und bleiben dann für immer offen. Die Zeitreise selbst öffnet der erste Sieg über den Boss von Zeitalter 12 (Q40).
const zeitreisen = () => (stand && stand.gemeinsam && stand.gemeinsam.perma ? stand.gemeinsam.perma.neustarts || 0 : 0);
const zeitreiseFrei = () => !!seite().endbossBesiegt || zeitreisen() > 0;
function frei(name) {
  if (name === "reittiere" || name === "tiere") return false; // pausiert (FRAGE-095)
  if (name === "dungeons") return hoechstes() >= 3; // FRAGE-196
  const f = daten.einstellungen.freischalten[name];
  if (!f) return true;
  return seite().level >= (f.level || 1) && hoechstes() >= (f.zeitalter || 1);
}
const freiListe = () => Object.keys(daten.einstellungen.freischalten).filter((n) => n[0] !== "_" && frei(n));
let freiVorher = null;

// Meldet neu freigeschaltete Systeme (z. B. durch ein Level) und zeichnet die Leiste neu.
function freiPruefen() {
  const jetzt = freiListe();
  const k = jetzt.join(",");
  if (k === freiVorher) return;
  const alt = freiVorher === null ? null : freiVorher.split(",");
  freiVorher = k;
  leisteZeichnen();
  if (!alt) return;
  const neu = jetzt.filter((n) => !alt.includes(n));
  if (!neu.length) return;
  const f = daten.einstellungen.freischalten;
  hinweis("Neu: " + neu.map((n) => f[n].name).join(", "), neu.map((n) => f[n].text).join(" "), "");
}


// Schaden und Leben aus Upgrades bringen je Zeitalter 10× mehr (Harry 16.11.2026: neue Währung ist 10× mehr wert).
const upgradeWert = (u) => u.wertProStufe * Math.pow(u.jeZeitalterFaktor || 1, (u.zeitalter ? zeitalter().nummer : (u.abZeitalter || 1)) - 1 + bandVon(u, Math.min(stufe(u), capOf(u) - 1)));
// Gesamtwert aller gekauften Stufen: jede Stufe zählt mit dem Faktor des Zeitalters, in dem sie gekauft wurde.
function upgradeSumme(u) {
  const f = u.jeZeitalterFaktor || 1;
  const b0 = (u.zeitalter ? zeitalter().nummer : u.abZeitalter || 1) - 1;
  if (u.zeitalter) return u.wertProStufe * f ** b0 * stufe(u);
  let rest = stufe(u);
  let summe = 0;
  for (let b = 0; rest > 0; b++) {
    const c = Math.min(u.maxStufe, rest);
    summe += c * f ** (b0 + b);
    rest -= c;
  }
  return summe * u.wertProStufe;
}
function summe(wirkung) {
  return upgradesHier()
    .filter((u) => u.wirkung === wirkung)
    .reduce((s, u) => s + upgradeSumme(u), 0);
}
// Fortschritt zum Aufstieg: alle Upgrades des Zeitalters auf Höchststufe (Harry 16.11.2026: Lv 100).
function upgradeFortschritt() {
  const liste = upgradesHier();
  const hat = liste.reduce((s, u) => s + Math.min(stufe(u), capOf(u)), 0);
  const max = liste.reduce((s, u) => s + capOf(u), 0);
  return { hat, max, voll: liste.filter((u) => stufe(u) >= capOf(u)).length, anzahl: liste.length };
}

const klickWert = () => (zeitalter().klickGrundwert + summe("klick")) * (1 + tech.wert("produktion"));
const proSekunde = () => summe("proSekunde") * (1 + tech.wert("produktion")) * perma.ertrag();
// Harry 17.11.2026: Dauerhafte Aufstiegs-Boni (Perma-Baum) wirken im ersten Zeitalter voll und nehmen bis zum letzten ab.
const fruehAnteil = () => (13 - Math.min(12, Math.max(1, zeitalter().nummer))) / 12;
const tempoFaktor = () => 1 + (perma ? perma.wert("zeitalterTempo") * fruehAnteil() : 0);
const fruehFaktor = () => 1 + (perma ? perma.wert("fruehStaerke") * fruehAnteil() : 0);
// Reaktor-Kern, Evo und Feuerleit-Chip (der Artefakt-Mech verfehlt 17 % der Schüsse, der Chip senkt das; hier als mehr Schaden).
const mechSchaden = () => (1 + bauteile.anteil(0)) * (1 + bauteile.muniSchaden()) * bauteile.evoFaktor() * ((1 - 0.17 * Math.max(0, 1 - bauteile.anteil(5))) / 0.83);
// Haustiere sind pausiert (FRAGE-095): Daten bleiben im Spielstand, wirken aber nicht.
const KEIN_TIER = { schaden: 0, leben: 0, schadenProzent: 0, lebenProzent: 0 };
const tierBonus = () => (frei("tiere") ? tiere.bonus() : KEIN_TIER);
const skillAuto = () => stand.gemeinsam.einstellungen.skillAuto !== false;
function schaden() {
  const tb = tierBonus();
  const grund = daten.einstellungen.kampf.grundSchaden + summe("schaden") + tb.schaden;
  // Fernkampf-Ast (3.12.2026): Feuer- und Gift-Munition machen jeden Schuss stärker.
  const element = 1 + tech.wert("feuer") + tech.wert("gift");
  return grund * (1 + tb.schadenProzent) * (1 + tech.wert("schaden")) * fruehFaktor() * element * mechSchaden() * (1 + erfolge.bonus("schaden"));
}
// Zweiter Bonus des gesattelten Reittiers (Heilung, Schlüssel, Eier, Fähigkeitspunkte).
const reittierBonus = (art) => (reittiere && frei("reittiere") ? reittiere.bonus(art) : 0);
const REITTIER_BONUS = {
  heilung: (w) => "Heilung +" + prozent(w) + " Leben/Sek.",
  schluessel: (w) => "Schlüssel-Chance +" + prozent(w),
  eier: (w) => "Eier-Chance +" + prozent(w),
  fpunkte: (w) => "★-Chance +" + prozent(w),
};
function kampfWerte() {
  // Werte aus Upgrades, gedeckelt (Grenzen in waffen.json).
  const deckel = (id) => ((daten.waffen.zusatzWerte || []).find((x) => x.id === id) || { max: 1 }).max;
  const wert = (id) => Math.min(deckel(id), summe(id));
  const kritAlt = (wert("krit") + tech.wert("fernKrit")) * (1 + tech.wert("kritFaktor")); // ohne Mech; der Deckel 75 % nimmt davon nichts weg
  return {
    art: "nah",
    muni: bauteile.muniWirkung(),
    krit: Math.max(kritAlt, Math.min(0.75, kritAlt + (bauteile.anteil(1) + (bauteile.muniWirkung().krit || 0)) * (1 + tech.wert("kritFaktor")))),
    raub: wert("raub"),
    ablenkung: bauteile.anteil(11),
    tempo: wert("tempo") + tech.wert("feuerrate") + bauteile.anteil(4),
    // Munitionskiste und Fernkampf-Ast (Fehlerliste BAL-003/BAL-011, Harry 3.12.2026)
    magazin: Math.max(1, Math.round((daten.einstellungen.kampf.munition || { schuss: 1e9 }).schuss + tech.wert("magazin"))),
    nachladen: ((daten.einstellungen.kampf.munition || { nachladenSek: 0 }).nachladenSek || 0) * (1 - Math.min(0.6, tech.wert("nachladen"))),
    mehrfach: Math.min(1, tech.wert("mehrfachschuss")),
    durchschlag: tech.wert("durchschlag"),
    abpraller: Math.min(1, tech.wert("abpraller")),
    explosiv: tech.wert("explosiv"),
    kaelte: Math.min(0.4, tech.wert("kaelte")),
    kritSchaden: summe("kritSchaden") + bauteile.anteil(10),
    regeneration: summe("regeneration") + reittierBonus("heilung") + bauteile.anteil(6),
    zweihandReichweite: daten.waffen.zweihandReichweite,
    zweihandNebenschaden: daten.waffen.zweihandNebenschaden,
  };
}
const angriffsTempo = () => (reittiere && frei("reittiere") ? reittiere.tempo() : 0) + kampfWerte().tempo;
// Die 6 Kernwerte (Q52) für Mech-Seite und Kopfzeile: [Name, Wert].
function kernwerte() {
  const w = kampfWerte();
  return [
    ["Schaden", zahl(schaden())],
    ["Feuerrate", "×" + zahl2(1 + angriffsTempo())],
    ["Krit-Chance", prozent(w.krit)],
    ["Krit-Schaden", "×" + zahl2(2 + w.kritSchaden)],
    ["Leben / Rüstung", zahl(maxLeben()) + " / " + prozent(bauteile.anteil(3))],
    ["Beute-Bonus", "+" + prozent(beuteBonus() * perma.ertrag() - 1)],
  ];
}
const zahl2 = (x) => x.toFixed(2).replace(".", ",");
// Eine Zahl für die Gesamtstärke (wie beim Vergleich der Stücke: Schaden zählt fünffach).
const staerke = () => schaden() * 5 * (1 + angriffsTempo()) + maxLeben();
function maxLeben() {
  const tb = tierBonus();
  const grund = daten.einstellungen.kampf.grundLeben + summe("leben") + tb.leben;
  return grund * (1 + tb.lebenProzent) * (1 + tech.wert("leben")) * fruehFaktor() * (1 + bauteile.anteil(2));
}
const gegnerDaten = () => daten.gegner[zeitalter().id];
const xpBedarf = (level) =>
  Math.round(daten.einstellungen.level.grundXp * Math.pow(daten.einstellungen.level.faktor, level - 1));

function gutschreiben(menge) {
  if (!(menge > 0)) return;
  const s = seite();
  s.waehrungen[waehrung().id] = guthaben() + menge;
  s.gesamtVerdient += menge;
}

const beuteBonus = () => 1 + tech.wert("beute") + summe("beute") + sammelDrohne.geld() + zielDrohne.geld() + erfolge.bonus("geld") + 0.005 * bunkerStufe(11);
// Geld je Sekunde für Offline-Zeit, Belohnungen und doppelte Baupläne: bestes gemessenes Kampf-Tempo mit demselben Beute-Bonus wie aktiv (V148).
const einkommen = () => proSekunde() + Math.max(seite().kampf.rate, seite().bestTempo) * beuteBonus();
// Über etwa 1 Minute geglättet, damit eine einzelne schnelle Welle nicht zählt.
function tempoMerken(sekunden) {
  const s = seite();
  s.bestTempo += Math.max(0, s.kampf.rate - s.bestTempo) * Math.min(1, sekunden / 60);
}
// Stände vor V148: ★ (je 0,3 Sekunden Einkommen) und Forschungspunkte (je 5) werden einmal zu Geld. Danach stehen beide auf 0.
function punkteUmrechnen() {
  const s = seite(), f = stand.gemeinsam.forschung, sekunden = s.faehigkeiten.punkte * 0.3 + f.punkte * 5;
  if (testModus || !sekunden) return 0;
  const tempo = Math.max(s.kampf.rate, ...Object.values(s.zaKampf || {}).map((k) => (k && k.rate) || 0));
  const menge = (tempo || 120 * geldFaktor(hoechstes()) * perma.ertrag()) * beuteBonus() * sekunden;
  s.waehrungen[waehrung().id] = guthaben() + menge;
  s.faehigkeiten.punkte = f.punkte = 0;
  return menge;
}

function bezahlen(preis) {
  if (guthaben() < preis) return false;
  seite().waehrungen[waehrung().id] = guthaben() - preis;
  return true;
}

function xpGeben(menge) {
  menge *= (1 + (perma ? perma.wert("xp") : 0)) * tempoFaktor();
  const s = seite();
  s.xp += menge;
  while (s.xp >= xpBedarf(s.level)) {
    s.xp -= xpBedarf(s.level);
    s.level += 1;
    ton.spielen("level");
    effekt(document.getElementById("spieler-box"), "effekte-treffer/stufe-auf", { groesse: "120px", dauer: 700 });
  }
}

// ---------- Zeit: aktiv und offline ----------

function tick() {
  if (testModus || (raffer && raffer.auffuellen)) testAuffuellen();
  if (testModus || raffer) stand.gemeinsam.probe = true; // Test-Stände nie in die Rangliste
  if (kartenGeladen() && $("hinweis").hidden) kartenPruefen(seite().endbossBesiegt ? 13 : zeitalter().nummer);
  const jetzt = Date.now();
  const vorher = letzterTick;
  const sekunden = Math.max(0, (jetzt - vorher) / 1000);
  letzterTick = jetzt;
  if (!tagGesperrt() && taeglich.schritt(jetzt)) {
    if (!loginTag(stand.gemeinsam.login, tagNummer(jetzt))) tagZaehlen("login", 1); // heute schon abgeholt
    sichern();
  }
  const off = daten.einstellungen.offline;

  const energieVorher = stand.gemeinsam.energie.wert;
  energieSchritt(jetzt);
  if (++sammelTakt % 20 === 0) sammelbuchPruefen(), erfolgePruefen();
  if (sekunden >= off.abSekunden * (raffer ? raffer.faktor : 1)) {
    // Spiel war zu oder im Hintergrund: Formel statt Einzel-Schritte, mit Obergrenze.
    const gezaehlt = Math.min(sekunden, offlineMaxStunden() * 3600);
    const extra = eventSekunden(vorher, vorher + gezaehlt * 1000); // 12:21-Event zählt auch in der Pause doppelt
    const menge = einkommen() * (gezaehlt + extra) * offlineAnteil();
    gutschreiben(menge);
    let ueberfall = 0;
    if (!testModus) {
      gutschreiben(bunker.proSekunde(einkommen(), guthaben(), tech.wert("bunkerErtrag")) * gezaehlt);
      // Überfall auf Offline-Geld, das nach dem Schild entstanden ist; abgewehrt gibt Geld
      const d = (ueberfall = bunker.ueberfall(menge, gezaehlt, einkommen()));
      if (d > 0) gutschreiben(d);
      else if (d < 0) bezahlen(Math.min(-d, guthaben()));
    }
    const beute = offlineBeute(gezaehlt, extra);
    statZaehlen("gegner", beute.siege);
    beute.energie = stand.gemeinsam.energie.wert - energieVorher;
    beute.ueberfall = ueberfall;
    if (sekunden >= off.meldungAbSekunden) offlineMeldung(sekunden, gezaehlt, menge, beute);
    sichern();
  } else {
    gutschreiben(proSekunde() * sekunden * eventMal() + bunker.proSekunde(einkommen(), guthaben(), tech.wert("bunkerErtrag")) * sekunden);
    tagZaehlen("minuten", sekunden / 60);
    drohneSchritt(sekunden);
    tempoMerken(sekunden);
    // Zeitraffer: der Kampf rechnet in kleinen Schritten, damit große Sprünge nichts überspringen.
    let rest = (kartenOffen() || auftrittOffen() ? 0 : sekunden) * spielTempo() * (tempoRest() > 0 ? daten.einstellungen.energie.tempo.faktor : 1);
    do {
      const d = Math.min(0.3, rest);
      seitSieg += d;
      kampf.schritt(d);
      rest -= d;
    } while (rest > 1e-9);
    dungeonLeisteZeichnen();
  }
  messTick();
  statZaehlen("btc", Math.max(0, btcBesitz() - btcVorher));
  btcVorher = btcBesitz();
  einfuehrungSchritt();

  const nachrichten = farm.schritt(jetzt);
  if (!$("trading-fenster").hidden) tradingZeichnen(nachrichten[0]);
  if (!$("mining-fenster").hidden) miningZeichnen();
  rigsVerdienen(jetzt);
  handelTick(jetzt);
  if (!$("rigs-fenster").hidden) $("rigs-btc").textContent = "₿ " + btc(seite().btc.menge);
  for (const name of tech.schritt(jetzt)) {
    kurzMeldung("Forschung fertig: " + name);
    if (!$("tech-fenster").hidden) techZeichnen();
    sichern();
  }
  mechPlaeneHolen();
  forschung.schritt(zeitalter().nummer);
  fortschrittZaehlen();
  for (const tier of frei("tiere") ? tiere.schritt(jetzt) : []) {
    kurzMeldung((tier.reittier ? "Neues Reittier: " : "Geschlüpft: ") + tier.seltenheit.name + " – " + tier.name);
    if (tier.reittier) reittierAnzeigen();
    if (!$("reittiere-fenster").hidden) reittiereZeichnen();
    if (!$("tiere-fenster").hidden) tiereZeichnen();
    sichern();
  }

  freiPruefen();
  loginAnbieten(jetzt);
  eventBandZeichnen(jetzt);
  if (jetzt - letztesSpeichern >= daten.einstellungen.speichern.alleSekunden * 1000) sichern();
  anzeigeAktualisieren();
}

const KEIN_PLATZ = "Speicher voll: nichts geändert. Bitte im Menü „Als Datei sichern“.";
const DATEI_ERINNERT = "the-game-datei-erinnert";
let woanders = false, fehlerGemeldet = 0;
const dateiGemerkt = () => {
  try {
    localStorage.setItem(DATEI_ERINNERT, String(Date.now()));
  } catch {}
};
// Zweites Fenster speichert: hier nichts mehr speichern, sonst ersetzt der ältere Stand den neueren.
function speicherWache() {
  window.addEventListener("storage", (e) => {
    if (woanders || e.key !== "the-game-spielstand") return;
    woanders = true;
    const box = el("div");
    box.id = "woanders";
    box.setAttribute("role", "alertdialog");
    box.style.cssText = "position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;background:#06131ff5;color:#d6fbff;text-align:center";
    const knopf = el("button", "knopf", "Hier weiterspielen (neu laden)");
    knopf.addEventListener("click", () => location.reload());
    box.append(el("p", "", "Das Spiel ist in einem anderen Fenster offen."), knopf);
    document.body.append(box);
  });
  // Einmal pro Woche an die Datei-Sicherung erinnern
  const zuletzt = Number(localStorage.getItem(DATEI_ERINNERT));
  if (!zuletzt) return dateiGemerkt();
  if (Date.now() - zuletzt > 7 * 86400000) setTimeout(() => (dateiGemerkt(), kurzMeldung("Tipp: Im Menü „Als Datei sichern“, dann geht nichts verloren.")), 8000);
}

function sichern() {
  if (speichernGesperrt || woanders) return;
  letztesSpeichern = Date.now();
  if (raffer) rafferMerken();
  const ok = speicher.speichern(stand);
  if (!ok && Date.now() - fehlerGemeldet > 60000) (fehlerGemeldet = Date.now()), kurzMeldung("Speichern nicht möglich! Bitte im Menü „Als Datei sichern“.");
  $("speicher-hinweis").textContent = ok
    ? "Gespeichert " + new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })
    : "Speichern nicht möglich! Bitte exportieren.";
}

// ---------- Anzeige ----------

function el(tag, klasse, text) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text !== undefined) e.textContent = text;
  return e;
}

// Böse-Look (Grafik-Chat): gleiche Palette, dunkler und mit Violett/Schwarz gemischt.
function mischen(hex, mit, anteil) {
  const a = hex.match(/\w\w/g).map((x) => parseInt(x, 16));
  const b = mit.match(/\w\w/g).map((x) => parseInt(x, 16));
  return "#" + a.map((v, i) => Math.round(v * (1 - anteil) + b[i] * anteil).toString(16).padStart(2, "0")).join("");
}

function farbenSetzen() {
  grafik.stueckeMelden(daten.waffen.waffen);
  const f = zeitalter().farben;
  const boese = stand.aktiveSeite === "boese";
  const ton = (c) => (boese ? mischen(c, "#2b1a3d", 0.5) : c);
  const stil = document.documentElement.style;
  document.body.classList.toggle("boese", boese);
  stil.setProperty("--haupt", ton(f.haupt));
  stil.setProperty("--zweit", ton(f.zweit));
  stil.setProperty("--akzent", ton(f.akzent));
  stil.setProperty("--symbol", f.symbol || "#6f7780");
  const au = stand.gemeinsam.figur.aussehen;
  const umhang = daten.haushalt.aussehen.find((a) => a.id === au.aktiv);
  const spielerFarbe = umhang ? umhang.farbe : "#3c8fe0";
  stil.setProperty("--spieler", spielerFarbe);
  spielerBildSetzen();
  stil.setProperty("--geld-bild", grafik.waehrungBild(zeitalter()));
}


// Die Figur trägt sichtbar, was angelegt ist (Helm, Rüstung, Handschuhe, Stiefel).
function spielerBildSetzen() {
  $("chip-held-bild").style.backgroundImage = mechBild || "";
}

// Akku: nur schreiben, wenn sich der Text geändert hat (sonst rechnet der Browser die Seite bei jedem Takt neu).
const schreib = (id, text) => {
  const e = $(id);
  if (e.textContent !== text) e.textContent = text;
};
function anzeigeAktualisieren() {
  if (document.hidden) return;
  const s = seite();
  schreib("zaehler-zahl", zahl(guthaben()));
  const btcDa = frei("bitcoin");
  $("zaehler-btc").hidden = !btcDa;
  // Harry 1.12.2026: Bitcoin gibt es nur in Zeitalter 12. Vorher zeigt der Geld-Zähler die Währung des Zeitalters, nicht die ₿-Münze.
  $("chip-geld").classList.toggle("ohne-btc", !btcDa);
  if (btcDa) schreib("zaehler-btc", "₿ " + btc(s.btc.menge) + (farm.imCrash() ? " 📉" : ""));
  schreib("chip-staerke", "⚔ " + zahl(staerke()));
  schreib("chip-level", "Lv " + s.level);
  $("energie-chip").textContent = tempoRest() > 0 ? "×" + daten.einstellungen.energie.tempo.faktor + " " + Math.floor(tempoRest() / 60) + ":" + String(Math.floor(tempoRest() % 60)).padStart(2, "0") : stand.gemeinsam.energie.wert; // Blitz steckt im Gemini-Bild (3.12.2026)
  const f = upgradeFortschritt();
  $("aufstieg-fuellung").style.width = (f.max ? (100 * f.hat) / f.max : 0) + "%";
  $("aufstieg-balken").title = "Aufstieg: Upgrades " + f.voll + "/" + f.anzahl + " auf Höchststufe";
  $("chip-xp").style.width = Math.min(100, (100 * s.xp) / xpBedarf(s.level)) + "%";
  for (const u of upgradesHier()) {
    const knopf = document.querySelector(`[data-upgrade="${u.id}"]`);
    if (knopf) knopf.classList.toggle("matt", stufe(u) >= capOf(u) || guthaben() < kosten(u));
  }
  kampfZeichnen();
  abzeichenZeichnen();
  sammlerBildSetzen();
  if (!$("mech-fenster").hidden) mechZeichnen();
  if (!$("tech-fenster").hidden) techZeichnen();
  if (!$("bunker-fenster").hidden) bunkerZeichnen();
  zieleKnopfZeichnen();
  if (!$("tiere-fenster").hidden) brutZeichnen();
}

// ---------- Info-Fenster: ploppt beim Antippen auf (Harry 16.11.2026: weniger Text, Infos erst auf Wunsch) ----------
// bauen() liefert { titel, titelFarbe, bild, farbe, rund, zeilen: [Text oder Element], knoepfe: [{ text, aktion, aus, rot, zu }] }.
// Nach einem Knopfdruck wird das Fenster neu gebaut, damit die Zahlen stimmen.
let infoBauen = null;

function infoZeigen(bauen) {
  infoBauen = bauen;
  if (infoZeichnen()) $("info").hidden = false;
}

function infoZu() {
  infoBauen = null;
  $("info").hidden = true;
  // Nach einer Änderung im Info-Fenster die Listen im Upgrade-Bereich auffrischen.
  if (!$("upgrades-fenster").hidden) upgradeKategorienZeichnen();
}

function infoZeichnen() {
  if (!infoBauen) return false;
  const o = infoBauen();
  if (!o) {
    infoZu();
    return false;
  }
  const bild = $("info-bild");
  bild.hidden = !o.bild;
  bild.style.backgroundImage = o.bild || "";
  bild.style.backgroundColor = o.farbe || "transparent";
  bild.classList.toggle("rund", !!o.rund);
  $("info-titel").textContent = o.titel;
  $("info-titel").style.color = o.titelFarbe || "";
  const inhalt = $("info-inhalt");
  inhalt.replaceChildren();
  for (const z of o.zeilen || []) if (z) inhalt.append(typeof z === "string" ? el("p", "hinweis", z) : z);
  const knoepfe = $("info-knoepfe");
  knoepfe.replaceChildren();
  for (const k of o.knoepfe || []) {
    if (!k) continue;
    const b = el("button", "knopf" + (k.rot ? " rot" : "") + (k.still ? " still" : "") + (k.aus ? " matt" : ""), k.text);
    b.type = "button";
    b.disabled = !!k.aus;
    b.addEventListener("click", () => {
      k.aktion();
      if (k.zu) infoZu();
      else infoZeichnen();
    });
    knoepfe.append(b);
  }
  return true;
}

// Eine Zeile aus kleinen Marken (z. B. Werte oder Chancen).
function marken(liste) {
  const reihe = el("div", "werte-reihe");
  for (const [text, farbe] of liste) {
    const m = el("span", "wert-marke", text);
    if (farbe) m.style.color = farbe;
    reihe.append(m);
  }
  return reihe;
}

let spielerLebenVorher = 0;

// Leuchtender Ring um eine Figur (Fähigkeit löst aus).
// Gemini-Effekte (3.12.2026): Bildfolgen als waagerechte Streifen (6 Bilder, Zustände 8) in bilder/gemini/<pfad>.webp.
function effekt(box, pfad, o = {}) {
  if (!box || document.hidden) return null;
  const n = pfad.startsWith("effekte-gegner-zustand") ? 8 : pfad.startsWith("effekte-gegner-neu") || pfad.startsWith("effekte-faehigkeiten-neu") ? 4 : 6;
  const e = el("span", "effekt" + (o.klasse ? " " + o.klasse : ""));
  e.style.backgroundImage = G(pfad);
  e.style.backgroundSize = n * 100 + "% 100%";
  if (o.groesse) e.style.setProperty("--groesse", o.groesse);
  if (o.hinten) box.prepend(e);
  else box.append(e);
  const a = e.animate([{ backgroundPositionX: "0%" }, { backgroundPositionX: "100%" }], { duration: o.dauer || 420, easing: `steps(${n - 1}, jump-none)`, iterations: o.schleife ? Infinity : 1, fill: "forwards" });
  if (!o.schleife) a.onfinish = () => e.remove();
  return e;
}

// Der Mech des Zeitalters als kleines Bild für die Kopfzeile, gemalt von der Bühne.
let mechBild = "", mechBildFuer = 0, buehneFenster = null;
function mechBildHolen() {
  const b = buehneFenster;
  if (!b || !b.BUEHNE) return;
  const nr = bauteile.evo();
  if (mechBildFuer === nr || !b.BUEHNE.fertig(nr)) return;
  const c = document.createElement("canvas");
  c.width = 163;
  c.height = 152;
  b.MECHBILD(c);
  mechBildFuer = nr;
  mechBild = `url(${c.toDataURL()})`;
  spielerBildSetzen();
  leisteZeichnen();
}

function kampfZeichnen() {
  const z = kampf.zustand();
  const s = seite();
  const ko = z.kosmos;
  $("stufe-text").textContent = z.boss
    ? "Boss · " + Math.ceil(z.bossRest) + " Sek."
    : ko
      ? "Stockwerk " + ko.welle + (ko.art === "zwischen" ? " · Turm-Wächter" : ko.art === "elite" ? " · Elite" : "") + " · ×" + ko.mult.toFixed(2).replace(".", ",")
      : "Level " + z.stufe + (z.elite ? " · Elite" : "");
  document.body.classList.toggle("im-kosmos", !!ko); // Kosmos heißt seit 3.12.2026 „Endlos-Turm“ (Harry), Kennungen bleiben
  $("stufe-text").classList.toggle("turm-waechter", !!ko && ko.art === "zwischen");
  // Im Kosmos: 10 Punkte je Zehner-Block (die 10. Welle ist der Wächter), die beste Welle ist markiert.
  const punkte = $("wellen-punkte");
  const kp = z.boss ? "boss" : ko ? "k|" + ko.welle + "|" + ko.beste : "";
  if (punkte.dataset.k !== kp) {
    punkte.dataset.k = kp;
    punkte.replaceChildren();
    if (ko) {
      const ab = Math.floor((ko.welle - 1) / 10) * 10;
      for (let i = ab + 1; i <= ab + 10; i++)
        punkte.append(el("span", "punkt klein" + (i < ko.welle ? " fertig" : i === ko.welle ? " jetzt" : "") + (i === ko.beste ? " beste" : "")));
    }
  }
  $("spieler-balken").style.width = (100 * z.spielerLeben) / z.maxLeben + "%";
  $("spieler-leben").textContent = zahl(Math.ceil(z.spielerLeben)) + "/" + zahl(Math.ceil(z.maxLeben));

  ueberZeigen($("arena"), () => ton.spielen("fund"));
  const beute = Math.max(0, ...z.gegner.filter((g) => !g.boss && !g.zwischen).map((g) => g.beute || 0));
  if (beute) goldZeigen($("arena"), (c) => !!buehneFenster?.GOLDBILD?.(c, zeitalter().nummer), () => goldLohn(beute));
  // Der Vorschau-Chip „Evo n ▶“ gehört nur in den Kampf.
  const chip = $("evo-chip");
  if (chip) chip.hidden = !schauEvo || (!!offenerReiter && offenerReiter !== "arena" && offenerReiter !== "kosmos-buehne") || !!document.querySelector(".fenster:not([hidden])");

  // Welt, Mech, Gegner und Bosse zeichnet die Bühne (buehne/index.html, Artefakt-Stand 22.12.2026).
  buehneZeigen(z, {
    marken: z.marken, // Ziel-Drohne: diese Gegner bekommen Laser und Fadenkreuz
    zieldrohne: zielDrohne.ausbau(),
    za: zeitalter().nummer,
    dungeon: kampf.imDungeon(),
    evo: aussehenEvo(),
    muniBild: stand.gemeinsam.figur.muniBild,
    raketen: daten.faehigkeiten.aktiv.map((a) => a.id),
    mitRaketen: frei("faehigkeiten") && faehigkeiten.aktive().length > 0,
    zeitreisen: zeitreisen(),
    befreit: !!s.endbossBesiegt,
    tempo: (1 + ueberTempo(angriffsTempo())) / daten.einstellungen.kampf.sekundenProSchlag,
    schaden: spielerLebenVorher <= z.maxLeben ? spielerLebenVorher - z.spielerLeben : 0,
    spielTempo: spielTempo() * (tempoRest() > 0 ? daten.einstellungen.energie.tempo.faktor : 1),
    ohneZahlen: stand.gemeinsam.einstellungen.schadenszahlen === false,
    verdeckt: !imKampf(),
  });
  const gross = z.gegner.find((g) => (g.boss || g.zwischen) && g.leben > 0);
  $("boss-leben").hidden = !gross;
  if (gross) {
    $("boss-name").textContent = gross.boss ? "Boss Zeitalter " + zeitalter().nummer : "Anführer";
    $("boss-fuellung").style.width = (100 * gross.leben) / gross.maxLeben + "%";
  }
  mechBildHolen();
  kampfAnzeigen(z);
  kampfToene(z);
  muniZeichnen(z);
  spielerLebenVorher = z.spielerLeben;

  // Boss-Knopf: Schloss, solange noch etwas fehlt (Antippen zeigt, was), sonst Krone.
  const fehlt = aufstiegFehlt();
  const bereit = !z.boss && fehlt !== null && !fehlt.length;
  const kb = z.boss ? "laeuft" : bereit ? "bereit" : "zu";
  const knopf = $("boss-knopf");
  if (knopf.dataset.k !== kb) {
    knopf.dataset.k = kb;
    $("boss-bild").style.backgroundImage = G("obere-leiste/" + (bereit || z.boss ? "boss" : "boss-gesperrt")); // Gemini (3.12.2026)
    $("boss-text").textContent = z.boss ? "läuft" : "Boss";
    knopf.classList.toggle("bereit", bereit);
  }
}

// Munitionskiste (Fehlerliste BAL-011, Harry 3.12.2026): Kugeln über dem Helden; beim Nachladen ist die Kiste
// ausgeblendet und ein Balken füllt sich.
function muniZeichnen(z) {
  const box = $("muni-anzeige");
  if (!box || z.magazin === undefined) return;
  const laden = z.nachladen > 0;
  box.classList.toggle("laedt", laden);
  const kiste = box.querySelector(".muni-kiste");
  const bildK = grafik.stueckBild("schild", zeitalter(), "", false);
  if (kiste._b !== bildK) kiste.style.backgroundImage = kiste._b = bildK;
  const reihe = box.querySelector(".muni-reihe");
  const zeigen = Math.min(10, z.magazin);
  const voll = Math.ceil((z.muni / z.magazin) * zeigen - 1e-9);
  const k = zeigen + "|" + voll + "|" + (z.magazin > 10 ? z.muni : "");
  if (reihe.dataset.k !== k) {
    reihe.dataset.k = k;
    reihe.replaceChildren();
    for (let i = 0; i < zeigen; i++) reihe.append(el("span", "muni-kugel" + (i < voll ? "" : " leer")));
    if (z.magazin > 10) reihe.append(el("span", "muni-zahl", String(z.muni)));
  }
  box.querySelector(".muni-fuellung").style.width = Math.round(z.nachladen * 100) + "%";
}

function bossTippen() {
  if (kampf.istBoss()) return;
  if (kampf.imDungeon()) return kurzMeldung("Erst den laufenden Dungeon beenden.");
  const fehlt = aufstiegFehlt();
  const boss = gegnerDaten().boss;
  if (fehlt !== null && !fehlt.length) {
    document.getElementById("neu-boss")?.remove(); // alte „Boss hatte noch“-Karte (Fund 24)
    kampf.bossStarten();
    return kampfZeichnen();
  }
  infoZeigen(() => ({
    titel: boss ? boss.name[stand.aktiveSeite] || boss.name.gut : "Boss",
    bild: grafik.symbolBild("schloss"),
    zeilen: fehlt === null ? ["Das nächste Zeitalter kommt später."] : ["Der Boss öffnet das nächste Zeitalter. Dafür brauchst du noch:", marken(fehlt.map((f) => [f]))],
  }));
}

// Bedingungen für den Boss: Level (Schmied-Hürde entfällt, Harry 25.11.2026).
// null = es gibt noch kein nächstes Zeitalter; [] = alles erfüllt.
function aufstiegFehlt() {
  const boss = gegnerDaten().boss;
  if (!boss || (!boss.endboss && !daten.zeitalter.some((x) => x.id === boss.naechstesZeitalter))) return null;
  const a = daten.einstellungen.aufstieg;
  const nr = zeitalter().nummer;
  const s = seite();
  const fehlt = [];
  if (a.levelJeZeitalter && s.level < a.levelJeZeitalter * nr) fehlt.push("Level " + a.levelJeZeitalter * nr + " (du: " + s.level + ")");
  if (a.stufe && s.kampf.stufe < a.stufe) fehlt.push("Level " + a.stufe + " (du: " + s.kampf.stufe + ")");
  if (a.alleUpgradesMax) {
    const f = upgradeFortschritt();
    if (f.voll < f.anzahl) fehlt.push("Alle Upgrades auf Höchststufe (fertig: " + f.voll + " von " + f.anzahl + ")");
  }
  return fehlt;
}



// Eine Kachel mit Bild statt Text: Farbe = Seltenheit, unten Sterne, oben links Level, oben rechts Anzahl.
function bildKachel(o) {
  const k = el("button", "kachel" + (o.leer ? " leer" : "") + (o.rund ? " rund" : "") + (o.gewaehlt ? " gewaehlt" : "") + (o.glanz ? " glanz" : ""));
  k.type = "button";
  if (o.titel) k.title = o.titel;
  if (o.farbe && !o.leer) {
    // Gemini-Kachel je Seltenheit (Grafik-Chat 3.12.2026), sonst die Farbe
    const sel = daten.waffen.seltenheiten.find((s) => s.farbe === o.farbe);
    k.style.background = sel ? `${G("lager-kacheln/" + sel.id)} center / 100% 100% no-repeat` : o.farbe;
    if (sel) k.classList.add("gemini-kachel");
  }
  // Harry 17.11.2026: jede Qualitätsstufe leuchtet, je höher, desto kräftiger.
  if (o.leucht && o.leucht.q > 0) {
    k.classList.add("leucht");
    k.style.setProperty("--leucht", o.leucht.farbe);
    k.style.setProperty("--leucht-r", 4 + o.leucht.q * 3 + "px");
    k.style.setProperty("--leucht-s", o.leucht.q * 0.7 + "px");
  }
  const bild = el("span", "kachel-bild");
  if (o.bild) bild.style.backgroundImage = o.bild;
  k.append(bild);
  if (o.marke) k.append(el("span", "kachel-name", o.marke));
  if (o.sterne > 0) k.append(el("span", "sterne", "★".repeat(o.sterne)));
  if (o.lv) k.append(el("span", "kachel-lv", o.lv));
  if (o.anzahl > 1) k.append(el("span", "kachel-anzahl", "×" + o.anzahl));
  if (o.punkt) k.append(el("span", "kachel-punkt"));
  if (o.stufe) k.dataset.stufe = o.stufe; // Nachtliste 12: Rahmen und „n/12“ (css/style.css)
  if (o.klick) k.addEventListener("click", o.klick);
  else k.disabled = true;
  return k;
}

const zeitalterVon = (id) => daten.zeitalter.find((x) => x.id === id) || zeitalter();





// Harry 17.11.2026: Im Upgrade-Bereich stehen alle Dinge, die man aufwerten kann, nach Kategorien getrennt und
// jeweils nach Qualität sortiert (Göttlich oben, dann Zeitalter, dann Sterne). Fähigkeiten gibt es nur hier.
function upgradeKategorienZeichnen() {
  const fbox = $("faehigkeiten-box");
  fbox.hidden = !frei("faehigkeiten");
  if (!fbox.hidden) faehigkeitenZeichnen();
}

function upgradesZeichnen() {
  const liste = $("upgrades");
  liste.replaceChildren();
  for (const u of upgradesHier()) {
    const voll = stufe(u) >= capOf(u);
    const k = bildKachel({
      titel: upgradeName(u),
      farbe: "var(--a-tafel)",
      bild: grafik.upgradeBild(u.wirkung),
      lv: "Lv. " + stufe(u),
      marke: voll ? "Max" : zahl(kosten(u)),
      klick: () => upgradeInfo(u),
    });
    k.dataset.upgrade = u.id;
    liste.append(k);
  }
  upgradeKategorienZeichnen();
  anzeigeAktualisieren();
}

// Was die nächste Stufe bringt: probeweise eine Stufe höher rechnen. Die übrigen Upgrades nennen ihren Wert schon im Text.
const GEWINN = { schaden: ["Schaden", schaden], leben: ["Leben", () => maxLeben()], tempo: ["Schüsse", () => 1 + angriffsTempo()] };
function upgradeGewinn(u) {
  const [name, wert] = GEWINN[u.wirkung] || [];
  if (!wert) return "";
  const vorher = wert(), liste = seite().upgrades, alt = liste[u.id];
  liste[u.id] = stufe(u) + 1;
  const nachher = wert();
  liste[u.id] = alt;
  const z = u.wirkung === "tempo" ? (x) => "×" + zahl2(x) : zahl;
  return nachher > vorher ? name + " " + z(vorher) + " → " + z(nachher) + " (+" + ((nachher / vorher - 1) * 100).toFixed(1).replace(".", ",") + " %)" : "";
}

function upgradeInfo(u) {
  infoZeigen(() => {
    const voll = stufe(u) >= capOf(u);
    return {
      titel: upgradeName(u),
      bild: grafik.upgradeBild(u.wirkung),
      farbe: "var(--a-tafel)",
      zeilen: [upgradeText(u) + " je Stufe.", ...(voll ? [] : [upgradeGewinn(u)].filter(Boolean)), marken([["Stufe " + stufe(u) + "/" + capOf(u)]])],
      knoepfe: [
        {
          text: voll ? "Maximum" : "Kaufen · " + zahl(kosten(u)) + " " + waehrung().name,
          aus: voll,
          aktion: () => {
            if (guthaben() < kosten(u)) return kurzMeldung("Zu wenig " + waehrung().name + ".");
            kaufen(u);
          },
        },
      ],
    };
  });
}

// Unten 5 Knöpfe. Jeder öffnet eine ganze Seite; darüber liegen die Reiter der Gruppe (wie bei Forge Master).
// Harry 16.11.2026: unten ein Hauptmenü, darüber die Unterpunkte des gewählten Bereichs als Reiter.
// "arena" ist kein Fenster: der Reiter zeigt einfach den Kampf.
// UI-Redesign (Harry 1.12.2026, Gemini-Vorlage): 5 Reiter unten. Das Menü ist das Zahnrad oben rechts.
const GRUPPEN = [
  {
    id: "kampf",
    name: "Kampf",
    reiter: [
      ["arena", "Kampf", () => kosmosUmschalten(false)],
      // Kosmos (kein Fenster): dieselbe Bühne, aber endlose Wellen, offen nach dem Boss von Zeitalter 12 (TASK-043).
      ["kosmos-buehne", "Endlos-Turm", () => kosmosUmschalten(true), "zeitreise"],
      ["dungeon-fenster", "Dungeons", dungeonsZeichnen, "dungeons"],
    ],
  },
  {
    id: "held",
    name: "Mech",
    reiter: [
      ["mech-fenster", "Mech", () => mechZeichnen()],
      ["upgrades-fenster", "Upgrades", () => upgradesZeichnen()],
      ["tiere-fenster", "Haustiere", () => tiereZeichnen(), "tiere"],
      ["reittiere-fenster", "Reittiere", () => reittiereZeichnen(), "reittiere"],
    ],
  },
  {
    id: "fortschritt",
    name: "Tech",
    reiter: [
      ["tech-fenster", "Tech-Baum", () => techZeichnen(), "tech"],
      ["sammelbuch", "Sammelbuch", () => (sammelbuchPruefen(), sammelbuchZeichnen()), "tiere"],
    ],
  },
  {
    id: "geld",
    name: "Geld",
    reiter: [
      ["bunker-fenster", "Bunker", () => bunkerZeichnen()],
      ["handel-fenster", "BTC-Handel", () => handelZeichnen(), "bitcoin"],
      ["mining-fenster", "Mining", () => miningZeichnen(), "bitcoin"],
      ["rigs-fenster", "Rig-Shop", () => rigsZeichnen(), "bitcoin"],
    ],
  },
  { id: "zeitreise", name: "Zeitreise", reiter: [["zeitmaschine-fenster", "Zeitreise", () => zeitreiseZeichnen(), "zeitreise"], ["perma-fenster", "Perma-Baum", () => permaSeiteZeichnen(), "zeitreise"]] },
  { id: "menue", name: "Menü", versteckt: true, reiter: [["menue", "Einstellungen", () => {}]] },
];
// Symbole der unteren Leiste (einfache Linien-Symbole aus der Gemini-Vorlage)
const NAV_SVG = {
  kampf: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/>',
  held: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  fortschritt: '<path d="M9 3h6"/><path d="M10 3v6l-4 8a2 2 0 0 0 1.8 3h8.4a2 2 0 0 0 1.8-3l-4-8V3"/>',
  geld: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10.5c0-1 1.1-1.5 2.5-1.5s2.5.5 2.5 1.5-1.1 1.5-2.5 1.5-2.5.5-2.5 1.5 1.1 1.5 2.5 1.5 2.5-.5 2.5-1.5"/>',
  zeitreise: '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
};
let offeneGruppe = null;
let offenerReiter = null;
const imKampf = () => !offenerReiter || offenerReiter === "arena" || offenerReiter === "kosmos-buehne";
// Kampf-Effekte (Kisten, Meldung) gehören nur auf die Kampf-Seite (Harry 26.12.: „Im Menü tauchen irgendwelche Kisten auf“).
const seiteGewechselt = () => {
  document.body.classList.toggle("im-menue", !imKampf());
  if (!imKampf()) $("kurzmeldung").hidden = true;
};
const letzterReiter = {};
// Ein Reiter ist nur da, wenn sein System freigeschaltet ist (4. Eintrag = Name in einstellungen.freischalten).
const reiterOffen = (r) => !r[3] || (r[3] === "zeitreise" ? zeitreiseFrei() : frei(r[3]));
const reiterVon = (g) => (g.reiter || []).filter(reiterOffen);
const gruppeVon = (fensterId) => GRUPPEN.find((g) => g.reiter && g.reiter.some((r) => r[0] === fensterId));

// "arena" ist der Kampf selbst, kein Fenster: der darf nie versteckt oder zur Seite gemacht werden.
const fensterVerstecken = () => {
  $("beute-streifen").hidden = true;
  for (const g of GRUPPEN) for (const r of g.reiter || []) if (r[0] !== "arena" && $(r[0])) $(r[0]).hidden = true;
};

function kosmosUmschalten(an) {
  if (an === kampf.istKosmos()) return;
  if (an && kampf.istBoss()) return kurzMeldung("Erst den Boss-Kampf beenden.");
  if (an && kampf.imDungeon()) return kurzMeldung("Erst den laufenden Dungeon beenden.");
  kampf.kosmos(an);
  const st = kampf.kosmosStand();
  if (an) kurzMeldung("Endlos-Turm: Stockwerk " + st.welle + " · Geld ×" + st.mult.toFixed(2).replace(".", ",") + (st.beste ? " · Bestes Stockwerk " + st.beste : ""));
  kampfZeichnen();
}

function seiteSchliessen() {
  fensterVerstecken();
  offeneGruppe = null;
  offenerReiter = null;
  seiteGewechselt();
  $("reiter").hidden = true;
  leisteZeichnen();
}

// Hinweise („… bezahlbar ›“) landen direkt beim ausbaubaren Teil: Seite öffnen, das erste davon auswählen, Ausbauen ins Bild.
function zumAusbau(gruppeId, fensterId) {
  seiteOeffnen(gruppeId, fensterId);
  const seite = $(fensterId)?.querySelector(".karte")?.firstElementChild?.shadowRoot;
  if (!seite) return;
  const mech = fensterId === "mech-fenster";
  let teil = seite.querySelector(mech ? ".pl.up" : ".kt.up");
  // Der Mech-Hinweis zählt die Drohne mit: ist nur sie bezahlbar, geht es in ihren Reiter.
  const drohne = mech && !teil && seite.querySelector(".dr.up");
  if (mech) seite.querySelectorAll(".tab")[drohne ? 2 : 0]?.click();
  if (drohne) teil = drohne;
  if (!teil) return;
  if (!drohne) teil.click();
  teil.scrollIntoView({ block: "nearest" });
  seite.querySelector(drohne ? "#dbauen" : mech ? "#bauen" : "#forschen")?.scrollIntoView({ block: "nearest" });
}
function seiteOeffnen(gruppeId, fensterId) {
  const g = GRUPPEN.find((x) => x.id === gruppeId);
  const offene = g ? reiterVon(g) : [];
  if (!offene.length) return seiteSchliessen();
  const r = offene.find((x) => x[0] === (fensterId || letzterReiter[g.id])) || offene[0];
  fensterVerstecken();
  document.documentElement.style.setProperty("--oben", $("kopf").offsetHeight + "px");
  offeneGruppe = g.id;
  offenerReiter = r[0];
  seiteGewechselt();
  letzterReiter[g.id] = r[0];
  const leiste = $("reiter");
  leiste.replaceChildren();
  leiste.hidden = offene.length < 2;
  for (const rr of offene) {
    const k = el("button", "reiter-knopf" + (rr[0] === r[0] ? " an" : ""), rr[1]);
    k.type = "button";
    k.dataset.reiter = rr[0];
    k.addEventListener("click", () => seiteOeffnen(g.id, rr[0]));
    leiste.append(k);
  }
  r[2]();
  const f = r[0] === "arena" ? null : $(r[0]);
  if (!f) {
    // Reiter „Kampf“: kein Fenster, nur die Reiter-Leiste über dem Kampf
    leisteZeichnen();
    document.documentElement.style.setProperty("--unten", $("leiste").offsetHeight + (leiste.hidden ? 0 : leiste.offsetHeight) + "px");
    return;
  }
  f.classList.add("seite");
  f.hidden = false;
  f.querySelector(".karte").scrollTop = 0;
  leisteZeichnen();
  document.documentElement.style.setProperty("--unten", $("leiste").offsetHeight + (leiste.hidden ? 0 : leiste.offsetHeight) + "px");
}

// Gemini-Bilder (3.12.2026): je Teil ein Bild, die Zeitmaschine ganz (aus, halb, an).
const teilBildDatei = (id) => (id.startsWith("zm-") ? "zeitmaschine-teile/" + id.slice(3) : "mining-teile/" + ({ "mi-oekostrom": "oeko-strom-modul", "mi-rechnerteil": "rechner-teil" }[id] || id.slice(3)));
// Gemini-Symbole der unteren Leiste (Grafik-Chat 3.12.2026)
const LEISTE_BILD = { kampf: "kampf", held: "held", fortschritt: "tech", geld: "geld", zeitreise: "zeitreise" };
function leisteZeichnen() {
  const leiste = $("leiste");
  leiste.replaceChildren();
  for (const g of GRUPPEN) {
    if (g.versteckt) continue;
    if (g.id === "zeitreise" && !zeitreiseFrei()) {
      // gesperrt sichtbar (wie in der Vorlage): Antippen sagt, wann sie kommt
      const k = el("button", "rund gesperrt");
      k.type = "button";
      const r = el("span", "rund-symbol");
      r.style.setProperty("--bild", G("untere-leiste/zeitreise"));
      k.append(r, el("span", "rund-name", g.name));
      k.addEventListener("click", () => kurzMeldung("Die Zeitreise öffnet sich nach dem Boss von Zeitalter 12."));
      leiste.append(k);
      continue;
    }
    if (g.reiter && !reiterVon(g).length) continue; // noch nichts freigeschaltet
    const an = offeneGruppe === g.id;
    const knopf = el("button", "rund" + (an ? " an" : ""));
    knopf.type = "button";
    knopf.dataset.id = g.id;
    const rund = el("span", "rund-symbol");
    if (g.id === "held" && mechBild) rund.style.setProperty("--bild", mechBild);
    else if (LEISTE_BILD[g.id]) rund.style.setProperty("--bild", G("untere-leiste/" + LEISTE_BILD[g.id]));
    else rund.innerHTML = `<svg class="ico" viewBox="0 0 24 24">${NAV_SVG[g.id] || ""}</svg>`;
    knopf.append(rund, el("span", "rund-name", g.name));
    knopf.addEventListener("click", () => (an ? seiteSchliessen() : seiteOeffnen(g.id, g.id === "kampf" ? (kampf.istKosmos() ? "kosmos-buehne" : "arena") : undefined)));
    leiste.append(knopf);
  }
  abzeichenZeichnen();
}
// Rote Zahlen wie im Artefakt: was man gerade ausbauen, erforschen kann.
function abzeichenZeichnen() {
  const bereit = (gruppe) => teile.alle().filter((t) => t.gruppe === gruppe && teile.baubar(t.id)).length;
  const n = {
    held: bauteile.baubar() + (sammelDrohne.kaufbar(1) && guthaben() >= sammelDrohne.preis(1) ? 1 : 0),
    fortschritt: frei("tech") ? forschung.moeglich() : 0,
    geld: (frei("bitcoin") ? bereit("mining") : 0),
    zeitreise: bereit("zeit"),
  };
  zielZeigen($("arena"), kampf.imDungeon() ? [] : ziele(n.held, n.fortschritt), zumAusbau); // im Dungeon liegt dort „Verlassen“
  for (const b of $("leiste").children) {
    const t = n[b.dataset.id] > 99 ? "99+" : String(n[b.dataset.id] || "");
    if (b.dataset.n !== t) b.dataset.n = t;
  }
}

function allesZeichnen() {
  farbenSetzen();
  $("zeitalter-name").classList.toggle("lang", zeitalter().name.length > 20);
  $("zeitalter-name").replaceChildren("Zeitalter " + zeitalter().nummer, el("small", "", zeitalter().name.replace("–", "\u2060–\u2060"))); // Jahreszahlen nicht trennen
  upgradesZeichnen();
  freiVorher = freiListe().join(","); // Seitenwechsel oder Aufstieg: still übernehmen
  leisteZeichnen();
  spielerBildSetzen();
  faehigkeitLeisteZeichnen();
}

// Infos hinter den drei Feldern der Kopfzeile.
function heldInfo() {
  infoZeigen(() => {
    const s = seite();
    return {
      titel: "Mech · Evo " + bauteile.evo(),
      bild: $("chip-held-bild").style.backgroundImage,
      zeilen: [
        marken([["Level " + s.level + " · " + Math.floor((100 * s.xp) / xpBedarf(s.level)) + " %"], ["Stärke " + zahl(staerke())]]),
        marken(kernwerte().map(([name, wert]) => [name + " " + wert])),
      ],
    };
  });
}


function geldInfo() {
  infoZeigen(() => ({
    titel: zahl(guthaben()) + " " + waehrung().name,
    bild: grafik.waehrungBild(zeitalter()),
    zeilen: [
      marken([["+" + zahl(proSekunde()) + " pro Sek."], ["Kampf +" + zahl(seite().kampf.rate) + " pro Sek."]]),
      marken([["⏱ Offline zählen höchstens " + offlineMaxStunden() + " Std."]]),
    ],
  }));
}

// Zeitalter-Auswahl zum Farmen (Q48) mit Nebel (Q51): erreichte und das nächste Zeitalter sind zu sehen, spätere nicht.
const laufZeitalter = () => Math.max(zeitalter().nummer, Math.min(12, Math.floor(stand.gemeinsam.forschung.marke / 11) + 1)); // höchstes in diesem Durchlauf
function zeitalterKarten() {
  const box = el("div", "za-karten"), jetzt = zeitalter().nummer, lauf = laufZeitalter(), sichtbar = hoechstes() + 1;
  for (const z of daten.zeitalter) {
    const nr = z.nummer, nebel = nr > sichtbar, k = seite().zaKampf && seite().zaKampf[nr];
    const b = el("button", "za-karte" + (nebel ? " nebel" : "") + (nr === jetzt ? " jetzt" : "") + (nr > lauf ? " zu" : ""));
    b.type = "button";
    const bild = el("span", "za-bild");
    bild.style.backgroundImage = nebel ? grafik.symbolBild("schloss") : grafik.waehrungBild(z);
    b.append(bild, el("b", "", nebel ? "???" : nr + ". " + z.name), el("small", "", nebel ? "" : nr === jetzt ? "Du bist hier" : nr < lauf ? "Level " + (k ? k.stufe : 99) : nr === lauf ? "Level " + (k ? k.stufe : 1) : "Gesperrt"));
    if (nebel) b.setAttribute("aria-label", "Zeitalter " + nr + ", noch unbekannt");
    b.addEventListener("click", () => {
      if (nr === jetzt) return;
      if (nr > lauf) return kurzMeldung(nebel ? "Dieses Zeitalter liegt noch im Nebel." : "Besiege erst den Boss von Zeitalter " + (nr - 1) + ".");
      zeitalterGehen(z);
    });
    box.append(b);
  }
  return box;
}
function zeitalterGehen(z) {
  fortschrittZaehlen();
  kampf.kosmos(false);
  zeitalterWechseln(seite(), zeitalter(), z, z.nummer < laufZeitalter());
  kampf.neuStarten();
  infoZu();
  allesZeichnen();
  sichern();
  kurzMeldung("Du kämpfst jetzt in Zeitalter " + z.nummer + ": " + z.name);
}

// Farmen (Harry 23.12.2026): ein erreichtes Level wählen und dort bleiben.
function levelWahl() {
  const box = el("div", "level-wahl"), k = seite().kampf, weit = kampf.weit();
  const gehen = (n) => {
    fortschrittZaehlen();
    if (!kampf.levelWaehlen(n)) return kurzMeldung(kampf.istBoss() ? "Erst den Boss-Kampf beenden." : "Im Endlos-Turm gibt es keine Level-Auswahl.");
    sichern();
    infoZeichnen();
  };
  const knopf = (text, name, n) => {
    const b = el("button", "", text);
    b.type = "button";
    b.setAttribute("aria-label", name);
    b.disabled = n < 1 ? k.stufe <= 1 : k.stufe >= weit;
    b.addEventListener("click", () => gehen(Math.max(1, k.stufe + n)));
    return b;
  };
  const halten = el("button", "halten" + (k.halten ? " an" : ""), k.halten ? "Bleibt hier" : "Hier bleiben");
  halten.type = "button";
  halten.setAttribute("aria-pressed", String(!!k.halten));
  halten.addEventListener("click", () => {
    k.halten = !k.halten;
    sichern();
    infoZeichnen();
  });
  box.append(knopf("−10", "10 Level zurück", -10), knopf("−1", "1 Level zurück", -1), el("b", "", "Level " + k.stufe), knopf("+1", "1 Level vor", 1), knopf("+10", "10 Level vor", 10), halten);
  return box;
}

function zeitalterInfo() {
  infoZeigen(() => {
    const fehlt = aufstiegFehlt();
    const f = daten.einstellungen.freischalten;
    // Was als Nächstes aufgeht (das früheste noch gesperrte System).
    // Reittiere gibt es nicht mehr; Dungeons öffnet die erste Zeitreise.
    const ab = (n) => (n === "dungeons" ? 3 : f[n].zeitalter || 1);
    const naechstes = Object.keys(f)
      .filter((n) => n[0] !== "_" && n !== "reittiere" && n !== "tiere" && !frei(n))
      .sort((a, b) => ab(a) - ab(b) || (f[a].level || 1) - (f[b].level || 1))[0];
    return {
      titel: "Zeitalter " + zeitalter().nummer + ": " + zeitalter().name,
      bild: grafik.waehrungBild(zeitalter()),
      zeilen: [
        zeitalter().story,
        fehlt === null ? "" : fehlt.length ? "Für den Boss fehlt noch:" : "Der Boss wartet. Tippe im Kampf auf „Boss herausfordern“.",
        fehlt && fehlt.length ? marken(fehlt.map((x) => [x])) : "",
        naechstes ? "Als Nächstes: " + f[naechstes].name + (naechstes === "dungeons" ? " ab Zeitalter 3" : f[naechstes].zeitalter ? " ab Zeitalter " + f[naechstes].zeitalter : " ab Level " + f[naechstes].level) + "." : "",
        levelWahl(),
        zeitalterKarten(),
        medaillenZeile(),
      ],
    };
  });
}

// ---------- Aktionen ----------

function verdienen(ereignis) {
  const menge = klickWert();
  gutschreiben(menge);
  anzeigeAktualisieren();
  const flug = el("span", "flug", "+" + zahl(menge));
  const rahmen = $("szene").getBoundingClientRect();
  flug.style.left = ereignis.clientX - rahmen.left + "px";
  flug.style.top = ereignis.clientY - rahmen.top + "px";
  $("szene").append(flug);
  flug.addEventListener("animationend", () => flug.remove());
}

// ---------- Schmiede und Waffen ----------

const sterne = (n) => "★".repeat(n) + "☆".repeat(Math.max(0, 5 - n));
const prozent = (anteil) => (anteil * 100).toLocaleString("de-DE", { maximumSignificantDigits: 2 }) + " %";












// ---------- Tiere und Eier ----------

function tierKachel(w, marke, anzahl) {
  if (!w) return bildKachel({ leer: true, marke });
  return bildKachel({
    anzahl: anzahl > 1 ? anzahl : undefined,
    titel: w.name,
    farbe: w.seltenheit.farbe,
    glanz: w.seltenheit.glanz,
    bild: grafik.tierBild(w.id),
    sterne: w.sterne,
    lv: marke,
    punkt: tiere.mergbar(w.nr),
    klick: () => tierInfo(w.nr),
  });
}

function tierInfo(nr) {
  infoZeigen(() => {
    const t = seite().tiere;
    const w = tiere.werte(tiere.finde(nr));
    if (!w) return null;
    const art = w.supporterArt === "schaden" ? "Schaden" : "Leben";
    const tun = (aktion) => () => {
      aktion(nr);
      kampf.neuStarten();
      tiereZeichnen();
      anzeigeAktualisieren();
      sichern();
    };
    const imTeam = t.kaempfer === w.nr || t.supporter.includes(w.nr);
    return {
      titel: w.name + " " + "★".repeat(w.sterne),
      titelFarbe: w.seltenheit.farbe,
      bild: grafik.tierBild(w.id),
      farbe: w.seltenheit.farbe,
      zeilen: [
        el("div", "hinweis", w.seltenheit.name),
        el("div", "hinweis", "Als Kämpfer:"),
        marken([["⚔ +" + zahl(w.schaden)], ["♥ +" + zahl(w.leben)]]),
        el("div", "hinweis", "Als Helfer:"),
        marken([[art + " +" + prozent(w.supporterProzent)]]),
      ],
      knoepfe: [
        { text: "Als Kämpfer", aus: t.kaempfer === w.nr, aktion: tun(tiere.alsKaempfer) },
        { text: "Als Helfer", aus: tiere.plaetze() === 0 || t.supporter.includes(w.nr), aktion: tun(tiere.alsSupporter) },
        imTeam ? { text: "Aus dem Team", rot: true, aktion: tun(tiere.herausnehmen) } : null,
        { text: "Mergen (3 gleiche → nächste Stufe)", aus: !tiere.mergbar(w.nr), aktion: tun((nr) => tiere.mergen(nr)) },
      ],
    };
  });
}

function brutZeichnen() {
  // Oben die Brutplätze (Ei mit Restzeit), darunter die wartenden Eier.
  const brut = tiere.brutListe(Date.now());
  const plaetze = tiere.brutPlaetze();
  const eier = seite().tiere.eier;
  $("brut-text").textContent = brut.length || eier.length ? "" : "Noch kein Ei. Gegner lassen manchmal eins fallen.";
  const nester = $("brut-plaetze");
  const kn = plaetze + "|" + brut.map((b) => b.seltenheit.id).join(",");
  if (nester.dataset.k !== kn) {
    nester.dataset.k = kn;
    nester.replaceChildren();
    for (let i = 0; i < plaetze; i++) {
      const nest = el("div", "nest" + (brut[i] ? "" : " leer"));
      const bild = el("span", "ei gross");
      if (brut[i]) bild.style.backgroundImage = grafik.eiBild(brut[i].seltenheit.farbe);
      nest.append(bild, el("span", "nest-zeit"));
      if (brut[i]) nest.addEventListener("click", () => brutInfo(i));
      nester.append(nest);
    }
  }
  brut.forEach((b, i) => {
    if (nester.children[i]) nester.children[i].querySelector(".nest-zeit").textContent = dauer(Math.ceil(b.restSekunden));
  });
  const reihe = $("eier-reihe");
  const k = eier.map((e) => e.seltenheit).join(",");
  if (reihe.dataset.k === k) return;
  reihe.dataset.k = k;
  reihe.replaceChildren();
  for (const e of eier) {
    const b = el("span", "ei");
    b.style.backgroundImage = grafik.eiBild((daten.waffen.seltenheiten[e.seltenheit] || daten.waffen.seltenheiten[0]).farbe);
    reihe.append(b);
  }
}



function tiereZeichnen() {
  brutZeichnen();
  const t = seite().tiere;
  const team = $("tier-team");
  team.replaceChildren(tierKachel(tiere.werte(tiere.finde(t.kaempfer)), "Kampf"));
  const ab = tiere.plaetzeAbLevel();
  for (let i = 0; i < ab.length - 1; i++) {
    const frei_ = i < tiere.plaetze();
    const w = frei_ ? tiere.werte(tiere.finde(t.supporter[i])) : null;
    team.append(tierKachel(w, frei_ ? "Hilfe" : "Lv. " + ab[i + 1]));
  }
  const alle = t.sammlung.map((x) => tiere.werte(x)).filter(Boolean);
  // Nach Qualität: Seltenheit, Zeitalter, Sterne, Stärke.
  alle.sort((a, b) => b.rang - a.rang || zeitalterVon(b.zeitalter).nummer - zeitalterVon(a.zeitalter).nummer || b.sterne - a.sterne || b.staerke - a.staerke);
  $("sammlung-titel").textContent = "Sammlung (" + alle.length + ")";
  $("tier-mergen").disabled = !alle.some((w) => tiere.mergbar(w.nr));
  const sammlung = $("tier-sammlung");
  // Fehlerliste UI-003 (Harry 3.12.2026): gleiche Haustiere als ein Stapel mit Anzahl (z. B. ×12).
  const stapel = new Map();
  for (const w of alle) {
    const k = w.id + "|" + w.rang + "|" + w.sterne;
    const s = stapel.get(k);
    if (s) s.n += 1;
    else stapel.set(k, { w, n: 1 });
  }
  sammlung.replaceChildren(...[...stapel.values()].map((s) => tierKachel(s.w, "", s.n)));
  if (!alle.length) sammlung.append(el("p", "hinweis", "Noch kein Tier."));
}

// ---------- Dungeons ----------

// Beute-Streifen (Q65): schmal über der Leiste, nichts muss weggetippt werden. nochmal: derselbe Lauf noch einmal.
let streifenZeit;
function dungeonStreifen(text, nochmal) {
  const da = dungeons.schluessel() > 0;
  $("beute-text").textContent = text;
  $("beute-nochmal").hidden = !da;
  $("beute-nochmal").textContent = "Nochmal · " + dungeons.schluessel() + " Schlüssel";
  $("beute-nochmal").onclick = nochmal;
  $("beute-streifen").hidden = false;
  clearTimeout(streifenZeit);
  if (!da) streifenZeit = setTimeout(() => ($("beute-streifen").hidden = true), 6000);
}
function dungeonLauf(art, zId) {
  if (kampf.imDungeon()) return kurzMeldung("Erst den laufenden Dungeon beenden.");
  if (bauplaene.dungeonVoll(tagNummer(Date.now()))) return kurzMeldung("Für heute ist die Beute leer. Morgen gibt es neue, der Schlüssel bleibt dir.");
  if (art !== "kaempfen") return dungeonErgebnis(dungeons[art](zId), () => dungeonLauf(art, zId));
  if (dungeons.schluessel() <= 0) return kurzMeldung("Kein Schlüssel. Um 0:00 Uhr gibt es 3 neue.");
  const stufeVorher = dungeons.stufe(zId), werte = { nummer: zeitalterVon(zId).nummer, ...dungeons.kampfWerte(zId) };
  const start = kampf.dungeon(werte, (gewonnen) => {
    document.getElementById("dungeon-leiste")?.remove();
    dungeonErgebnis(gewonnen ? dungeons.sieg(zId) : { text: gewonnen === null ? "Dungeon verlassen. Der Schlüssel bleibt dir." : "Stufe " + stufeVorher + " war zu stark. Der Schlüssel bleibt dir." }, () => dungeonLauf(art, zId));
  });
  if (!start) return kurzMeldung("Erst den Boss-Kampf beenden.");
  document.querySelectorAll(".fenster:not([hidden])").forEach((f) => (f.hidden = true));
  const leiste = el("button", "knopf klein still", "");
  leiste.id = "dungeon-leiste";
  leiste.type = "button";
  leiste.style.cssText = "position:fixed;left:50%;top:188px;transform:translateX(-50%);z-index:30;white-space:nowrap";
  leiste.onclick = () => kampf.dungeonVerlassen();
  document.body.append(leiste);
  dungeonLeisteZeichnen();
}
function dungeonLeisteZeichnen() {
  const leiste = document.getElementById("dungeon-leiste"), d = kampf.imDungeon();
  if (leiste && d) leiste.textContent = daten.dungeons.sets[d.nummer - 1].name + " · " + (d.waechter ? "Wächter" : "Kammer " + d.kammer) + " · Verlassen ✕";
}
function dungeonErgebnis(r, nochmal) {
  if (r) {
    if (r.text) kurzMeldung(r.text);
    else {
      tagZaehlen("dungeon", 1);
      statZaehlen("dungeons", 1);
      ton.spielen("fund");
      const namen = planText(planFund(bauplaene.dungeon(r.teile, tagNummer(Date.now()))));
      dungeonStreifen(
        (r.auto ? "Auto Stufe " : "Sieg in Stufe ") + r.stufe + ": " + namen,
        nochmal,
      );
    }
  }
  dungeonsZeichnen();
  anzeigeAktualisieren();
  sichern();
}

const offeneDungeons = () => daten.dungeons.sets.filter((x) => zeitalterVon(x.zeitalter).nummer <= hoechstes() && daten.zeitalter.some((z) => z.id === x.zeitalter));

// Ein Dungeon je Zeitalter (bis zum aktuellen).
function dungeonsZeichnen() {
  $("schluessel-text").textContent = "🗝 " + dungeons.schluessel();
  const box = $("dungeon-liste");
  box.replaceChildren();
  for (const s of offeneDungeons()) {
    const z = zeitalterVon(s.zeitalter);
    box.append(
      bildKachel({
        titel: s.name,
        farbe: s.farbe,
        bild: G("dungeon-eingaenge/ausruestung"), // Gemini-Eingang (3.12.2026)
        lv: "Stufe " + dungeons.stufe(s.zeitalter) + " · Zeitalter " + z.nummer,
        klick: () => dungeonInfo(s),
      })
    );
  }
}










function dungeonInfo(s) {
  infoZeigen(() => {
    const st = dungeons.stufe(s.zeitalter);
    const k = dungeons.schluessel();
    return {
      titel: s.name,
      bild: G("dungeon-eingaenge/ausruestung"), // Gemini-Eingang (3.12.2026)
      farbe: s.farbe,
      zeilen: [
        "Dungeon aus Zeitalter " + zeitalterVon(s.zeitalter).nummer + ". Jeder Sieg bringt einen Zufalls-Bauplan (höchstens " + daten.einstellungen.bauplaene.dungeonJeTag + " am Tag, danach Geld).",
        marken([["Stufe " + st], ["🗝 " + k]]),
      ],
      knoepfe: [
        { text: "Stufe " + st + " kämpfen · 🗝 1", aus: k <= 0, zu: true, aktion: () => dungeonLauf("kaempfen", s.zeitalter) },
        st > 1 ? { text: "Auto: Stufe " + (st - 1) + " · 🗝 1", aus: k <= 0, zu: true, aktion: () => dungeonLauf("autoClear", s.zeitalter) } : null,
      ],
    };
  });
}

// ---------- Fähigkeiten ----------

function faehigkeitGeaendert() {
  faehigkeitenZeichnen();
  anzeigeAktualisieren();
  sichern();
}

function faehigkeitenZeichnen() {
  const alle = Array.from({ length: SKILL_ANZAHL }, (_, i) => faehigkeiten.werte(i)), ab = [0, ...faehigkeiten.plaetzeAngriff()];
  const kachel = (w, marke, gewaehlt) =>
    bildKachel({
      rund: !w.passiv && !marke, // in der Liste eckig, sonst schneidet der Kreis den Namen ab
      gewaehlt,
      titel: w.name,
      farbe: w.gefunden ? w.seltenheit.farbe : "",
      glanz: w.gefunden && w.seltenheit.glanz,
      bild: grafik.faehigkeitBild(w),
      lv: !w.gefunden || w.wartet ? "🔒 Plan" : "Lv. " + w.level + (marke ? " · " + w.seltenheit.name : ""),
      marke,
      leer: !w.gefunden,
      stufe: w.gefunden ? w.rang + 1 : 0,
      punkt: w.gefunden && !w.wartet && w.level < 12 && guthaben() >= faehigkeiten.levelKosten(w.nr),
      klick: () => faehigkeitInfo(w.nr),
    });
  for (const [id, passiv] of [["raketen", false], ["passive", true]]) {
    const an = alle.filter((w) => w.passiv === passiv && w.angelegt);
    $(id + "-plaetze").replaceChildren(...ab.map((za, i) => (an[i] ? kachel(an[i], "") : bildKachel({ rund: !passiv, leer: true, marke: i < faehigkeiten.plaetze() ? "frei" : "Angriff " + za }))));
    $(id + "-liste").replaceChildren(...alle.filter((w) => w.passiv === passiv).map((w) => kachel(w, w.name, w.angelegt)));
  }
  satzLeiste($("raketen-plaetze"), faehigkeiten, faehigkeitenZeichnen);
  werkstattZeichnen();
  faehigkeitLeisteZeichnen();
}

function faehigkeitInfo(i) {
  infoZeigen(() => {
    const w = faehigkeiten.werte(i), geld = guthaben();
    const tun = (aktion) => () => {
      aktion();
      faehigkeitGeaendert();
    };
    const kosten = w.gefunden ? faehigkeiten.levelKosten(i) : 0;
    const fehlt = i >= 12 && !faehigkeiten.werte(i - 12).gefunden ? "Zuerst brauchst du: " + faehigkeiten.werte(i - 12).name + "." : hoechstes() < w.abZeitalter ? "Gibt es ab Zeitalter " + w.abZeitalter + "." : "";
    return {
      titel: w.name,
      titelFarbe: w.gefunden ? w.seltenheit.farbe : "",
      bild: grafik.faehigkeitBild(w),
      farbe: w.gefunden ? w.seltenheit.farbe : "",
      rund: !w.passiv,
      zeilen: [
        w.text,
        w.fusion ? "NEW Fusion mit " + w.fusion.mit + (w.fusion.aktiv ? " (aktiv)" : "") + ": " + w.fusion.name + ", 2 Stück. " + w.fusion.text : null,
        w.gefunden ? marken([...(w.sorte ? [[w.sorte]] : []), [w.seltenheit.name, w.seltenheit.farbe], ["Level " + w.level + "/12"], [w.wirkung], w.abklingen ? ["Bauzeit " + w.abklingen + " Sek."] : null].filter(Boolean)) : null,
        w.gefunden && w.naechste ? (w.wartet ? "Nächste Qualitätsstufe (Bauplan nötig): " : "Nächstes Level bringt: ") + w.naechste : null,
        !w.gefunden || w.wartet ? "🔒 Bauplan fehlt. " + (fehlt || "Fundort: Gegner, Bosse und Dungeons.") : null,
      ].filter(Boolean),
      knoepfe: w.gefunden
        ? [
            w.angelegt ? { text: "Ablegen", rot: true, aktion: tun(() => faehigkeiten.ablegen(i)) } : { text: "Anlegen", aktion: tun(() => faehigkeiten.ausruesten(i)) },
            w.level < 12 ? { text: "Level +1 · " + zahl(kosten), aus: geld < kosten, aktion: tun(() => faehigkeiten.levelKaufen(i)) } : null,
            w.level < 11 ? { text: "Bis Level 12 · " + zahl(kosten * (12 - w.level)), aus: geld < kosten, aktion: tun(() => faehigkeiten.levelKaufen(i, 12)) } : null,
          ].filter(Boolean)
        : [],
    };
  });
}

// Raketen-Werkstatt (Nachtliste 13): ein Ausbau für Lagerplätze und Bautempo
function werkstattZeichnen() {
  const vor = $("raketen-plaetze");
  let b = vor.parentNode.querySelector("#werkstatt");
  if (!b) {
    b = el("button", "knopf");
    b.id = "werkstatt";
    b.type = "button";
    b.addEventListener("click", () => {
      if (!faehigkeiten.werkstattKaufen()) return;
      ton.spielen("fund");
      sichern();
      faehigkeitenZeichnen();
      anzeigeAktualisieren();
    });
    vor.before(b);
    // Endlos-Video der Produktion (Stahlkiste): läuft nur, solange es zu sehen ist und Effekte an sind
    const v = el("video", "");
    Object.assign(v, { id: "kisten-video", src: "bilder/video/raketen-kiste.mp4", loop: true, muted: true, playsInline: true, preload: "none" }); // 1,4 MB erst, wenn das Video zu sehen ist
    v.style.width = "100%";
    b.before(v);
    new IntersectionObserver(([e]) => (e.isIntersecting && ((v.preload = "auto"), window.EFFEKTE !== "aus") ? v.play().catch(() => {}) : v.pause())).observe(v);
  }
  const w = faehigkeiten.werkstatt(), zu = w.stufe >= w.max;
  b.textContent = "NEW · Raketen-Werkstatt " + w.stufe + "/12: Lager " + w.plaetze + " je Rakete, Bauzeit −" + 3 * w.stufe + " %" + (w.stufe >= 12 ? "" : zu ? " · weiter ab Zeitalter " + (w.stufe + 1) : " · Ausbau " + zahl(w.kosten));
  b.disabled = zu || guthaben() < w.kosten;
}

// Die ausgerüsteten Fähigkeiten als kleine runde Bilder unter dem Kampf.
function faehigkeitLeisteZeichnen() {
  const leiste = $("faehigkeit-leiste");
  const aktiv = frei("faehigkeiten") ? faehigkeiten.feuernd() : [];
  const k = aktiv.join(",");
  if (leiste.dataset.k === k) return;
  leiste.dataset.k = k;
  leiste.replaceChildren();
  for (const id of aktiv) {
    const w = faehigkeiten.werte(id);
    const b = el("span", "faehigkeit-punkt");
    b.style.backgroundImage = grafik.faehigkeitBild(w);
    b.style.backgroundColor = w.seltenheit.farbe;
    leiste.append(b);
  }
}

// ---------- Reittiere ----------

function reittierAnzeigen() {
  spielerBildSetzen(); // im Sattel sitzt die Figur
}

function reittiereZeichnen() {
  const a = reittiere.aktiv();
  $("reittier-tempo").textContent = a ? "Tempo +" + prozent(a.tempo) : "";
  const liste = reittiere.liste();
  $("reittier-mergen").disabled = !liste.some((w) => reittiere.mergbar(w.nr));
  const box = $("reittier-liste");
  box.replaceChildren();
  if (!liste.length) box.append(el("p", "hinweis", "Noch kein Reittier. Aus Eiern schlüpft manchmal eins."));
  for (const w of liste)
    box.append(
      bildKachel({
        titel: w.name,
        farbe: w.seltenheit.farbe,
        glanz: w.seltenheit.glanz,
        bild: grafik.reittierBild(w.id),
        sterne: w.sterne,
        lv: a && a.nr === w.nr ? "an" : "",
        punkt: reittiere.mergbar(w.nr),
        klick: () => reittierInfo(w.nr),
      })
    );
}

function reittierInfo(nr) {
  infoZeigen(() => {
    const a = reittiere.aktiv();
    const w = reittiere.liste().find((x) => x.nr === nr);
    if (!w) return null;
    const tun = (aktion) => () => {
      aktion();
      reittierAnzeigen();
      reittiereZeichnen();
      sichern();
    };
    return {
      titel: w.name + " " + "★".repeat(w.sterne),
      titelFarbe: w.seltenheit.farbe,
      bild: grafik.reittierBild(w.id),
      farbe: w.seltenheit.farbe,
      zeilen: [
        marken([[w.seltenheit.name, w.seltenheit.farbe], ["Zeitalter " + zeitalterVon(w.zeitalter).nummer], ["Tempo +" + prozent(w.tempo)]]),
        w.bonusArt && REITTIER_BONUS[w.bonusArt] ? marken([[REITTIER_BONUS[w.bonusArt](w.bonusWert)]]) : "",
        "Mit Reittier greifst du schneller an. Der zweite Bonus wirkt, solange es gesattelt ist.",
      ],
      knoepfe: [
        { text: a && a.nr === w.nr ? "Gesattelt" : "Satteln", aus: !!a && a.nr === w.nr, aktion: tun(() => reittiere.satteln(w.nr)) },
        { text: "Mergen (3 gleiche → nächste Stufe)", aus: !reittiere.mergbar(w.nr), aktion: tun(() => reittiere.mergen(w.nr)) },
      ],
    };
  });
}






// ---------- Tech-Baum (Aussehen aus dem Artefakt, js/artefakt-ui.js) ----------

let bauteile, kampfAnzeigen, mechZeichnen, techZeichnen, haushaltZeichnen, tradingZeichnen, miningZeichnen, zeitreiseZeichnen;

// Lage der Kreise im Baum-Bild (1536 × 2752 Pixel), automatisch aus dem Bild gemessen.
const BAUM_B = 1536, BAUM_H = 2752;
function baumKnopf(klasse, x, y, r) {
  const b = el("button", klasse);
  b.type = "button";
  b.style.left = ((x - r) / BAUM_B) * 100 + "%";
  b.style.top = ((y - r) / BAUM_H) * 100 + "%";
  b.style.width = ((2 * r) / BAUM_B) * 100 + "%";
  return b;
}

// ---------- Seitenwechsel Gut/Böse (nur in der Zentrale = Menü, nie im Boss-Kampf) ----------


// ---------- Aufgaben-Liste (Harry 25.11.2026: zeigt nächste Ziele, blockiert nichts) ----------
// Nur Punkte, die schon beschlossen sind: Zeitalter-Boss, Dungeon des Zeitalters, Mech, Weg durch die 12 Zeitalter.
// Kosmos-Modus, Neustart-Zeitpunkt und Bitcoin-Meilensteine kommen dazu, sobald sie gebaut sind.
function aufgaben() {
  const liste = [];
  const s = seite();
  const nr = zeitalter().nummer;
  const maxStufe = daten.einstellungen.kampf.wellen.maxStufe || 100;
  // 1. Zeitalter-Boss
  const fehlt = aufstiegFehlt();
  if (gegnerDaten().boss.endboss && s.endbossBesiegt) liste.push({ kopf: "Zeitalter-Boss", text: "Endboss besiegt. Du kannst ihn weiter herausfordern.", fertig: true });
  else if (fehlt === null) liste.push({ kopf: "Zeitalter-Boss", text: "Das nächste Zeitalter kommt später." });
  else if (s.kampf.stufe < maxStufe) liste.push({ kopf: "Zeitalter-Boss", text: "Level " + s.kampf.stufe + " von 100. Auf Level 100 wartet der Boss von Zeitalter " + nr + "." });
  else liste.push({ kopf: "Zeitalter-Boss", text: fehlt.length ? "Boss wartet. Dafür fehlt noch: " + fehlt.join(", ") + "." : "Boss bereit: tippe auf den Boss-Knopf.", neu: !fehlt.length });
  // 2. Dungeon des Zeitalters
  if (frei("dungeons")) {
    const d = offeneDungeons().find((x) => x.zeitalter === zeitalter().id);
    if (d) {
      const st = dungeons.stufe(d.zeitalter);
      liste.push(st > 1 ? { kopf: "Dungeon", text: d.name + " geschafft (jetzt Stufe " + st + "). Weiter Baupläne holen.", fertig: true } : { kopf: "Dungeon", text: "Den Dungeon-Wächter von " + d.name + " noch besiegen (Dungeons, 1 Schlüssel)." });
    }
  }
  // 3. Mech
  const lv = bauteile.summe();
  liste.push(
    bauteile.fertig()
      ? { kopf: "Mech", text: "Evo 12, alle Bauteile auf Level 12.", fertig: true }
      : { kopf: "Mech", text: "Evo " + bauteile.evo() + ", " + lv + " von 144 Bauteil-Leveln." + (bauteile.evo() < 12 ? " Sind alle 12 Bauteile auf Level 12, kommt Evo " + (bauteile.evo() + 1) + "." : "") + (bauplaene.mech() < 144 ? " Nächster Bauplan: " + bauplaene.fundort(bauplaene.mech()) + "." : ""), neu: bauteile.baubar() > 0 }
  );
  // 4. Begleitung durch die 12 Zeitalter
  const naechstes = daten.zeitalter.find((z) => z.nummer === nr + 1);
  liste.push({ kopf: "Weg durch die Zeitalter", text: "Zeitalter " + nr + " von 12: " + zeitalter().name + "." + (naechstes ? " Als Nächstes: " + naechstes.name + " (Währung " + naechstes.waehrung.name + ", Höchststufe " + 10 * naechstes.nummer + ")." : " Das ist das letzte Zeitalter.") });
  return liste;
}

function aufgabenZeigen() {
  if (stand.gemeinsam.einfuehrung === 3) einfuehrungSetzen(4);
  infoZeigen(() => {
    const box = el("div", "ziel-liste");
    for (const a of aufgaben()) {
      const z = el("div", "ziel" + (a.fertig ? " fertig" : ""));
      z.append(el("b", null, (a.fertig ? "✓ " : "") + a.kopf), document.createTextNode(a.text));
      box.append(z);
    }
    return { titel: "Aufgaben-Liste", bild: grafik.symbolBild("stern"), zeilen: [tagGesperrt() ? "Im Test-Modus zählen die Tages-Aufgaben nicht." : null, tagZeilen(), el("div", "hinweis", "Deine nächsten Ziele. Nichts davon ist Pflicht."), box], knoepfe: [{ text: "Weiter", zu: true, aktion: () => {} }] };
  });
}

let zieleTakt = 0;
function zieleKnopfZeichnen() {
  if (++zieleTakt % 8 !== 1) return; // nicht bei jedem Tick neu rechnen
  $("ziele-knopf").classList.toggle("neu", taeglich.truheBereit() || taeglich.blitzBereit(Date.now()) || aufgaben().some((a) => a.neu));
}

// ---------- Kampf: Boss und Aufstieg ----------

// Beute in der freien Welt (Harry 16.11.2026): Dungeon-Schlüssel, Teile und Baupläne.
function weltBeute(gegner) {
  if (gegner.dungeon) return;
  const b = daten.einstellungen.beute;
  const typ = gegner.boss || gegner.zwischen ? "boss" : gegner.typ; // Zwischen-Boss gibt Boss-Beute
  // Je weiter man in den Kampfstufen ist, desto öfter fällt etwas (Harry 17.11.2026).
  const stufenBonus = 1 + ((b.stufenBonus && b.stufenBonus.jeStufe) || 0) * (seite().kampf.stufe - 1);
  const mal = (gegner.einheiten || 1) * eventMal(); // V134: ein Gegner zählt so viel wie früher mehrere, wie bei der Offline-Beute
  const wurf = (art, plus) => Math.random() < mal * (b[art].chance[typ] || 0) * (1 + plus) * stufenBonus;
  const menge = (art) => (b[art].menge && b[art].menge[typ]) || 1;
  if (frei("dungeons") && wurf("schluessel", tech.wert("tickets") + reittierBonus("schluessel"))) {
    dungeons.schluesselGeben(menge("schluessel"));
    beuteZeigen(gegner, grafik.symbolBild("schluessel"), {}, "schluessel");
  }
  // Harry 16.11.2026: Reittiere fallen selten auch bei Gegnern.
  if (frei("reittiere") && b.reittier && wurf("reittier", perma.wert("reittierChance"))) {
    const neu = reittiere.geben(zeitalter().id);
    beuteZeigen(gegner, grafik.reittierBild(neu.id));
    reittierAnzeigen();
    if (!$("reittiere-fenster").hidden) reittiereZeichnen();
  }
}

// Opus-Prüfung 24.12.: der Endboss gibt Teile-Bauplan, 100-fach ₿ und das große Fenster nur beim ersten Sieg je Durchlauf.
const endbossNochmal = (gegner) => !!gegner.endboss && speicher.endbossSchon(seite(), zeitreisen());

function kampfEreignis(name, gegner) {
  if (name === "krit") {
    const st = stand.gemeinsam.statistik;
    if (!tagGesperrt()) st.krit = Math.max(st.krit, gegner);
    return;
  }
  messEreignis(name, gegner);
  if (name === "sieg" || name === "bossSieg") btcBuchen((name === "sieg" || endbossNochmal(gegner) ? 1 : 100) * btcJeGegner());
  if (name === "sieg") {
    tagZaehlen("gegner", 1);
    statZaehlen("gegner", 1);
    if (gegner.typ === "elite") tagZaehlen("elite", 1);
    // ein Boss meldet erst „sieg“, dann „bossSieg“: nur einmal würfeln
    const fund = planFund(bauplaene.sieg(seitSieg, bauplanMal() * eventMal()));
    seitSieg = 0;
    if (fund.neu.length || fund.skills.length || fund.teile.length) {
      ton.spielen("fund");
      ton.vibrieren(20);
    }
    for (const i of fund.skills) beuteZeigen(gegner, grafik.faehigkeitBild(faehigkeiten.werte(i)) + ", " + grafik.bauplanBild("q" + faehigkeiten.werte(i).rang), { backgroundSize: "56%, contain" }, "plan");
    teilZeigen(gegner, fund);
    fund.neu.forEach(() => beuteZeigen(gegner, grafik.bauplanBild("tech"), {}, "plan"));
    weltBeute(gegner);
    waehrungZeigen(gegner);
    if (gegner.boss && frei("tiere") && Math.random() < tech.wert("bossEi")) {
      const extra = tiere.eiGeben(2.5, 0);
    }
    const ei = tiere.eiWurf(gegner.typ);
    if (ei) {
      eiZeigen(gegner, ei.seltenheit.farbe);
      if (!$("tiere-fenster").hidden) tiereZeichnen();
    }
    return;
  }
  if (name === "kosmosWelle") {
    if (gegner.welle % 10 === 0) kurzMeldung("Endlos-Turm: Stockwerk " + gegner.welle + " geschafft! Geld jetzt ×" + Math.min(2, gegner.mult + (daten.einstellungen.kosmos?.multJeWelle || 0.02)).toFixed(2).replace(".", ","));
    return;
  }
  if (name === "kosmosNiederlage") {
    if (document.querySelector(".fenster:not([hidden])")) return; // Menüs nicht alle paar Sekunden verdecken
    // Klare Rückmeldung bei Überforderung (Harry 1.12.2026)
    const rat = gegner.mal >= 3 ? " Du hängst fest: rüste Mech oder Upgrades auf." : " Rüste Mech oder Upgrades auf.";
    kurzMeldung("Zu schwach für Stockwerk " + gegner.welle + "." + (gegner.zurueck < gegner.welle ? " Zurück zu Stockwerk " + gegner.zurueck + "." : "") + rat);
    return;
  }
  if (name === "bossNiederlage") {
    if (neuAn("boss")) bossZeigen(gegner, ziele(bauteile.baubar(), frei("tech") ? forschung.moeglich() : 0), zumAusbau);
    kurzMeldung((gegner.zeitUm ? "Die 30 Sekunden sind um." : gegner.name + " war zu stark.") + " Zurück auf Level 99. Rüste auf und fordere den Boss heraus.");
  } else if (name === "bossSieg") {
    statZaehlen("bosse", 1);
    const st = stand.gemeinsam.statistik;
    medailleMerken(zeitalter().nummer, gegner.dauer, daten.einstellungen.kampf.boss.sekunden);
    if (!tagGesperrt() && gegner.dauer > 0) st.bossZeit = Math.min(st.bossZeit || Infinity, gegner.dauer);
    ton.spielen("sieg");
    ton.vibrieren(80);
    // Ein Teile-Bauplan je Boss des höchsten erreichten Zeitalters
    if (zeitalter().nummer === hoechstes() && !endbossNochmal(gegner)) teilZeigen(gegner, bauplaene.teilBoss());
    aufsteigen(gegner);
  }
}


// Seltener Gegner (Punkt 17): eine von drei Belohnungen
let goldDoppeltBis = 0;
function goldLohn(beute) {
  const art = goldBeute(Math.random());
  let text = "2× Geld für 60 Sekunden";
  if (art === "doppelt") goldDoppeltBis = Date.now() + 60000;
  else if (art === "lager") (faehigkeiten.lagerFuellen(), (text = "Raketen-Lager voll"));
  else if (art === "plan") text = planText(planFund(bauplaene.belohnung(1)));
  if (art === "geld" || !text) {
    const menge = GOLD.lohn * beute * eventMal() * beuteBonus() * tempoFaktor();
    gutschreiben(menge);
    text = "+" + zahl(menge);
  }
  ton.spielen("jackpot");
  kurzMeldung("Seltener Gegner erledigt: " + text);
  anzeigeAktualisieren();
}

// Baupläne (js/bauplaene.js). „Glück bei Beute“ und die Antenne erhöhen die Zufalls-Funde.
const bauplanMal = () => (1 + tech.wert("beuteGlueck")) * (1 + teile.bonus("bauplaene")) * (1 + sammelDrohne.bauplaene()) * (1 + zielDrohne.plaene());
// Bauplan mit dem Bild des Teils darauf
const teilZeigen = (gegner, fund) => fund.teile.forEach((id) => beuteZeigen(gegner, G(teilBildDatei(id)) + ", " + grafik.bauplanBild("tech"), { backgroundSize: "56%, contain" }, "plan"));
function planFund(r) {
  if (r.neu.length && !$("tech-fenster").hidden) techZeichnen();
  if (r.skills.length && !$("upgrades-fenster").hidden) faehigkeitenZeichnen();
  return r;
}
const planText = (r) => r.neu.map(([z, k]) => "Bauplan " + anzeige(k, hoechstes()).name + " (Tech, Zeitalter " + (z + 1) + ")").concat(r.skills.map((i) => "Bauplan " + faehigkeiten.werte(i).name + " (" + faehigkeiten.werte(i).seltenheit.name + ")"), r.geld ? "+" + zahl(r.geld) + " " + waehrung().name : []).join(", ");
function mechPlaeneHolen() {
  const nr = hoechstes(), z = seite().endbossBesiegt || perma.durchlaeufe() ? 13 : nr;
  const weit = zeitalter().nummer === z ? kampf.weit() : 1;
  planFund(bauplaene.skillSchritt(z, weit));
  faehigkeiten.schrittPlaetze();
  const muni = bauplaene.munition(), drohnen = bauplaene.drohnen();
  if (!bauplaene.mechSchritt(z, weit).length) return;
  beuteZeigen({ x: 0.5 }, grafik.bauplanBild("mech"), {}, "plan");
  if (bauplaene.munition() > muni) beuteZeigen({ x: 0.3 }, grafik.bauplanBild("rakete"), {}, "plan");
  if (bauplaene.drohnen() > drohnen) beuteZeigen({ x: 0.7 }, `${drohnenBild(bauplaene.drohnen())}, ${grafik.bauplanBild("tech")}`, { backgroundSize: "180% auto, contain", backgroundPosition: "0 50%, center" }, "plan");
  if (!$("mech-fenster").hidden) mechZeichnen();
}

// Ein Ei fällt sichtbar beim besiegten Gegner auf den Weg und hüpft dann nach unten zum Helden-Knopf.
function eiZeigen(gegner, farbe) {
  beuteZeigen(gegner, grafik.eiBild(farbe));
}

// Die Währung des Zeitalters fällt sichtbar, ohne Text (Harry 23.12.2026). Höchstens 6 zugleich (FRAGE-172), damit Platz für andere Beute bleibt.
function waehrungZeigen(gegner) {
  if ($("arena").querySelectorAll(".ei-beute.geld").length < 6) beuteZeigen(gegner, grafik.waehrungBild(zeitalter()), {}, "geld");
}

// Etwas fällt sichtbar beim besiegten Gegner auf den Weg (Ei, Punkte, Schlüssel) und hüpft dann weg.
function beuteZeigen(gegner, bild, stil = {}, klasse = "") {
  if (document.hidden) return;
  const arena = $("arena");
  const plan = klasse === "plan";
  if (!plan && arena.querySelectorAll(":scope > .ei-beute").length >= 8) return;
  const ei = el("div", ("ei-beute " + klasse).trim());
  ei.style.backgroundImage = bild;
  Object.assign(ei.style, stil);
  const glanz = el("b", "glanz");
  glanz.style.maskImage = glanz.style.webkitMaskImage = bild;
  Object.assign(glanz.style, { maskSize: stil.backgroundSize || "contain", webkitMaskSize: stil.backgroundSize || "contain", maskPosition: stil.backgroundPosition || "center", webkitMaskPosition: stil.backgroundPosition || "center" });
  ei.append(glanz, el("u", "stern"));
  ei.style.left = 27 + Math.min(1.1, Math.max(0, gegner.x)) * 62 + "%";
  arena.append(ei);
  setTimeout(() => ei.classList.add("liegt"), 1200);
  // Baupläne bleiben 6 Sekunden leuchtend liegen, bevor die Drohne sie holt (Harry 23.12.2026)
  setTimeout(() => {
    ei.classList.add("holen");
    sammeln();
  }, plan ? 7200 : 1200);
}

// Sammel-Drohne (TASK-208, FRAGE-163): holt Funde vom Boden und wirft sie in den Rucksack des Mechs.
// Nur Anzeige: Gutgeschrieben ist der Fund schon beim Fallen.
const warten = (ms) => new Promise((r) => setTimeout(r, ms));
const drohnenBild = (nr) => `url("bilder/sammler/${nr}.webp")`;
const sammler = el("div", "sammler");
sammler.dataset.haltung = 0;
// Im Bild ist immer die Drohne, die man gerade hat
function sammlerBildSetzen() {
  if (sammler.dataset.nr === String(sammelDrohne.nr())) return;
  sammler.dataset.nr = sammelDrohne.nr();
}
$("arena").append(sammler);
drohneMalen(sammler);
let sammlerX = 30, sammelt = false;
// Greifer der Drohne sitzt 40 px rechts und 10 px über ihrer unteren linken Ecke
// eile 1 = ruhiger Flug wie bisher (V149), mehr = es liegt viel oder der Kampf läuft schneller
let eile = 1;
async function sammlerFlug(x, y) {
  const ms = Math.max(700, Math.abs(x - sammlerX) * 6) / eile;
  const von = getComputedStyle(sammler).transform;
  sammlerX = x;
  sammler.style.transform = `translate(${x}px, ${-y}px)`;
  // finished statt Zeitgeber: Auf langsamen Geräten greift sie sonst zu, bevor sie da ist
  await sammler.animate([{ transform: von }, { transform: sammler.style.transform }], { duration: ms, easing: "ease-in-out" }).finished;
}
async function sammeln() {
  if (sammelt) return;
  sammelt = true;
  const arena = $("arena");
  let funde;
  while ((funde = [...arena.querySelectorAll(":scope > .ei-beute.holen")]).length) {
    funde.sort((a, b) => a.offsetLeft - b.offsetLeft);
    eile = Math.min(4, spielTempo() * (1 + Math.max(0, funde.length - 3) / 4));
    // Was dicht beieinander liegt, nimmt sie in einem Griff
    const griffe = [];
    for (const f of funde) {
      const g = griffe.at(-1);
      if (g && f.offsetLeft - g[0].offsetLeft <= 48) g.push(f);
      else griffe.push([f]);
    }
    let n = 0;
    for (const griff of griffe) {
      sammler.dataset.haltung = 0;
      await sammlerFlug(griff[0].offsetLeft + griff[0].offsetWidth / 2 - 40, 104);
      sammler.dataset.haltung = 1;
      for (const f of griff) {
        f.classList.add("getragen");
        // Kleiner Stapel im Greifer: je 3 nebeneinander, höchstens 3 Reihen
        Object.assign(f.style, { left: 36 + (n % 3) * 7 + "px", bottom: -8 + Math.min(2, Math.floor(n / 3)) * 7 + "px" });
        n++;
        sammler.append(f);
      }
      await warten(350 / eile);
    }
    await sammlerFlug(-14, 168);
    sammler.dataset.haltung = 0;
    for (const f of funde) (f.style.animationDuration = 0.4 / eile + "s"), f.classList.add("abwurf");
    await warten(420 / eile);
    for (const f of funde) f.remove();
  }
  sammler.dataset.haltung = 0;
  sammelt = false;
  sammlerFlug(30, 188);
}

function aufsteigen(boss) {
  protokoll("aufstieg", { von: zeitalter().nummer, boss: boss.name, endboss: !!boss.endboss });
  if (boss.endboss) {
    const nochmal = endbossNochmal(boss);
    seite().endbossBesiegt = true;
    seite().endbossRunde = zeitreisen();
    fortschritt(true); // immer, sonst zählt der Durchlauf nach der Zeitreise nicht als voll
    sichern();
    leisteZeichnen(); // sonst bleibt der Zeitreise-Knopf bis zum nächsten Antippen gesperrt
    if (nochmal) return kurzMeldung(boss.name + " ist wieder besiegt.");
    return hinweis(
      "Geschafft!",
      boss.name + " ist besiegt. Du hast die ganze Geschichte des Geldes durchgespielt – von Feuerstein bis Bitcoin. Die Zeitreise und der Endlos-Turm sind jetzt offen.",
      "🏆"
    );
  }
  const neu = daten.zeitalter.find((z) => z.id === boss.naechstesZeitalter);
  if (!neu) return;
  const s = seite();
  const alt = waehrung();
  const menge = guthaben();
  // Arbeitsanweisung FINAL (Nr. 2): Schulden werden beim Aufstieg wie die Währung durch 5 geteilt, Aktien ebenso.
  const getauscht = umtauschen(s, alt.id, neu.waehrung.id, neu.nummer <= hoechstes() ? 1 : neu.umtauschVonVorher || 1); // schon bereiste Zeitalter: Geld bleibt 1:1
  const vorher = freiListe();
  s.zeitalter = neu.id;
  // Beim Farmen in einem früheren Zeitalter: dort weiter, wo du im nächsten warst.
  s.kampf = (s.zaKampf && s.zaKampf[neu.nummer]) || { index: 0, rate: 0, stufe: 1, welle: 1 };
  if (s.zaKampf) delete s.zaKampf[neu.nummer];
  // Harry 17.11.2026: Die Upgrade-Stufen bleiben, jedes Zeitalter erweitert sie um 100 Stufen.
  const dazu = freiListe().filter((n) => !vorher.includes(n));
  const f = daten.einstellungen.freischalten;
  kampf.neuStarten();
  allesZeichnen();
  sichern();
  hinweis(
    "Aufstieg!",
    boss.name + " ist besiegt. Willkommen in Zeitalter " + neu.nummer + ": " + neu.name + ". " + neu.story + " Dein Vorrat wurde umgetauscht." +
      dazu.map((n) => " Neu: " + f[n].name + ". " + f[n].text).join(""),
    zahl(menge) + " " + alt.name + " → " + zahl(getauscht) + " " + neu.waehrung.name
  );
}

// Jeder Knopf federt beim Tippen, auch in den Schatten-Seiten (Harry 23.12.2026).
const ruhig = matchMedia("(prefers-reduced-motion: reduce)");
document.addEventListener("click", (e) => {
  const k = e.composedPath().find((x) => x.tagName === "BUTTON");
  if (!k || k.disabled || ruhig.matches || k.classList.contains("drohne")) return;
  // Lichtwelle unter dem Finger (Tastatur-Klicks haben keinen Ort)
  if (e.clientX || e.clientY) {
    const w = el("i", "tipp welle");
    w.style.cssText = `left:${e.clientX}px;top:${e.clientY}px`;
    document.body.append(w);
    w.animate([{ scale: 0.2, opacity: 0.9 }, { scale: 1.6, opacity: 0 }], { duration: 380, easing: "ease-out" }).onfinish = () => w.remove();
  }
  // Die Leiste wird beim Tippen neu gezeichnet: dann federt der Knopf am selben Platz
  const eltern = k.parentNode, platz = [...eltern.children].indexOf(k);
  setTimeout(() => (k.isConnected ? k : eltern.children[platz])?.animate([{ scale: 0.9 }, { scale: 1.06, offset: 0.55 }, { scale: 1 }], { duration: 240, easing: "ease-out" }));
}, true);
function kaufen(u) {
  const preis = kosten(u);
  if (stufe(u) >= capOf(u) || guthaben() < preis) return;
  protokoll("upgrade", { id: u.id, name: upgradeName(u), stufe: stufe(u) + 1, preis, waehrung: waehrung().id });
  seite().waehrungen[waehrung().id] = guthaben() - preis;
  seite().upgrades[u.id] = stufe(u) + 1;
  tagZaehlen("upgrades", 1);
  ton.spielen("kauf");
  upgradesZeichnen();
  blitzen(document.querySelector(`#upgrades [data-upgrade="${u.id}"]`));
  sichern();
}

// ---------- Fenster und Meldungen ----------

function fensterZeigen(id) {
  const g = gruppeVon(id);
  if (g) seiteOeffnen(g.id, id);
  else $(id).hidden = false;
}

function fensterSchliessen(id) {
  if (gruppeVon(id)) {
    if (offenerReiter === id) seiteSchliessen();
  } else $(id).hidden = true;
}

let meldungZeit;
// Test: nur die Bühne zeigt eine andere Mech-Evo. Nicht gespeichert, nach Neuladen wieder der eigene Mech.
let schauEvo = 0;
// Nachtliste 14: Mech-Aussehen frei aus den erreichten Evo-Stufen; Werte bleiben von der eigenen Evo.
const mechSkin = () => {
  const s = stand.gemeinsam.figur.skin;
  return s && s <= bauteile.evo() ? s : 0;
};
const aussehenEvo = () => schauEvo || mechSkin() || bauteile.evo();
function evoSchauen(n) {
  schauEvo = n === bauteile.evo() ? 0 : n;
  $("evo-aus").hidden = !schauEvo;
  $("test-fenster").hidden = true;
  let chip = $("evo-chip");
  if (!chip) {
    chip = el("button", "knopf klein");
    chip.id = "evo-chip";
    chip.type = "button";
    chip.addEventListener("click", () => evoSchauen(((schauEvo || bauteile.evo()) % 12) + 1));
    document.body.append(chip);
  }
  chip.hidden = !schauEvo;
  chip.textContent = "Evo " + schauEvo + " ▶";
  kurzMeldung(schauEvo ? "Nur Ansicht: Mech Evo " + n + " von 12" : "Wieder dein Mech (Evo " + n + ")");
}

function kurzMeldung(text) {
  const m = $("kurzmeldung");
  m.textContent = String(text).replaceAll(" %", "\u00a0%"); // Zahl und % nicht trennen
  m.hidden = false;
  clearTimeout(meldungZeit);
  meldungZeit = setTimeout(() => (m.hidden = true), 2500);
}

// Offline (Harry 16.11.2026): Grenze und Anteil, beides im Tech-Baum erhöhbar.
const offlineMaxStunden = () => daten.einstellungen.offline.maxStunden; // FRAGE-190: feste Zeit, die Knoten geben Ertrag
const offlineAnteil = () => Math.min(1.45, daten.einstellungen.offline.anteil + tech.wert("offlineBeute")) + bunker.offlinePlus();

// Aus dem gemessenen Kampf-Tempo wird ausgerechnet, wie viele Gegner man in der Zeit besiegt hätte (im selben
// Anteil wie das Geld). Daraus gibt es Erfahrung, Eier, Punkte und Schlüssel. Die Stufe bleibt stehen.
function offlineBeute(sekunden, extra) {
  const r = seite().kampf.raten || {};
  const anteil = offlineAnteil();
  const b = daten.einstellungen.beute;
  const typen = ["schwach", "normal", "elite"];
  // Erwartungswert ganzzahlig machen: Ganzes sicher, Rest als Wurf.
  const ganz = (x) => Math.floor(x) + (Math.random() < x - Math.floor(x) ? 1 : 0);
  // Gegner je Sekunde (nicht Einheiten): so zählen Bitcoin und Statistik wie beim Spielen. Alte Stände: geschätzt mit 5 je Level.
  const koepfe = r.kopf ?? typen.reduce((s, t) => s + (r[t] || 0), 0) / Math.max(1, (daten.einstellungen.kampf.wellen.beuteJeLevel * seite().kampf.stufe) / 5);
  const erwartet = (chance, plus) => typen.reduce((s, t) => s + (r[t] || 0) * (sekunden + extra) * anteil * (chance[t] || 0), 0) * (1 + plus);
  const ergebnis = { siege: Math.round(koepfe * sekunden * anteil), xp: 0, eier: 0, schluessel: 0, reittiere: 0 };
  const levelVorher = seite().level;
  ergebnis.xp = Math.round((r.xp || 0) * sekunden * anteil);
  if (ergebnis.xp > 0) xpGeben(ergebnis.xp);
  ergebnis.level = seite().level - levelVorher;
  btcBuchen(koepfe * Math.min(sekunden, 86400) * btcJeGegner()); // offline 100 %, höchstens 24 Std.
  if (frei("tiere")) {
    const platz = Math.max(0, daten.tiere.eierLagerMax - seite().tiere.eier.length);
    ergebnis.eier = Math.min(platz, ganz(erwartet(daten.tiere.eiChance, tech.wert("eier") + reittierBonus("eier"))));
    for (let i = 0; i < ergebnis.eier; i++) tiere.eiGeben(daten.tiere.eiRatio.normal, 0);
  }
  if (frei("dungeons")) {
    const vorher = dungeons.schluessel();
    dungeons.schluesselGeben(ganz(erwartet(b.schluessel.chance, tech.wert("tickets") + reittierBonus("schluessel"))));
    ergebnis.schluessel = dungeons.schluessel() - vorher;
  }
  const fund = planFund(bauplaene.offline((sekunden + extra) * anteil, bauplanMal()));
  ergebnis.plaene = fund.neu.length + fund.skills.length + fund.teile.length;
  if (frei("reittiere") && b.reittier) {
    ergebnis.reittiere = Math.min(20, ganz(erwartet(b.reittier.chance, perma.wert("reittierChance"))));
    for (let i = 0; i < ergebnis.reittiere; i++) reittiere.geben(zeitalter().id);
  }
  return ergebnis;
}

// Willkommen-Streifen (Q66): kurz, was die Pause gebracht hat, ein Tipp schließt ihn.
// Gutgeschrieben ist da schon alles (tick), darum geht nichts verloren und nichts zählt doppelt.
function offlineMeldung(wegSekunden, gezaehlt, menge, beute) {
  const liste = $("zurueck-beute");
  liste.replaceChildren();
  const zaehler = [];
  const eintrag = (bild, wert, name) => {
    if (!(wert > 0)) return;
    const e = el("span", "zurueck-teil"), b = el("span", "wert-bild gross"), n = el("b");
    if (bild) b.style.backgroundImage = bild;
    else b.className = "bild-teil";
    e.append(b, n, el("small", null, name));
    liste.append(e);
    zaehler.push([n, wert]);
  };
  eintrag(grafik.waehrungBild(zeitalter()), menge, waehrung().name);
  eintrag(grafik.symbolBild("stern"), beute.xp, beute.level > 0 ? "Erfahrung, +" + beute.level + " Level" : "Erfahrung");
  eintrag(grafik.bauplanBild("mech"), beute.plaene, beute.plaene === 1 ? "Bauplan" : "Baupläne");
  eintrag(grafik.symbolBild("ei"), beute.eier, beute.eier === 1 ? "Ei" : "Eier");
  eintrag(grafik.symbolBild("schluessel"), beute.schluessel, "Schlüssel");
  eintrag(grafik.symbolBild("tiere"), beute.reittiere, beute.reittiere === 1 ? "Reittier" : "Reittiere");
  eintrag(grafik.symbolBild("blitz"), beute.energie, "Energie");
  $("zurueck-zeit").textContent = dauer(gezaehlt).replace(/ \d+ Sek\.$/, "").replace(" 00 Min.", "") + (wegSekunden > gezaehlt + 60 ? " (Höchstzeit)" : "") +
    (beute.ueberfall < 0 ? " · Überfall: −" + zahl(-beute.ueberfall) : beute.ueberfall > 0 ? " · Überfall abgewehrt: +" + zahl(beute.ueberfall) : "");
  $("zurueck").hidden = false;
  const start = performance.now(), lang = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900;
  const zeigen = (jetzt) => {
    const a = lang ? Math.min(1, Math.max(0, (jetzt - start) / lang)) : 1;
    for (const [n, wert] of zaehler) n.textContent = "+" + zahl(a < 1 ? Math.floor(wert * a) : wert);
    if (a < 1) requestAnimationFrame(zeigen);
  };
  zeigen(start);
}

// ---------- Tägliche Login-Serie (js/login.js) ----------
let loginGezeigt = 0; // Kalendertag, an dem das Fenster schon von selbst aufging
function loginAnbieten(jetzt) {
  const heute = tagNummer(jetzt);
  if (testModus || raffer || speichernGesperrt || stand.gemeinsam.einfuehrung < 2 || loginGezeigt === heute || !loginTag(stand.gemeinsam.login, heute)) return;
  if (offeneGruppe || kampf.zustand().boss || document.querySelector(".fenster:not([hidden])")) return; // nichts unterbrechen
  loginGezeigt = heute;
  loginZeigen();
}
// Was ein Tag bringt. Was noch gesperrt ist, wird Geld; am Tag des Abholens auch, was nicht mehr ins Lager passt.
const loginLohn = (nr, abholen) => lohnRechnen(daten.einstellungen.login.tage[nr - 1], abholen);
// Gemeinsame Belohnung für Login-Serie, Tages-Truhe und Blitz-Auftrag.
function lohnRechnen(t, abholen) {
  const l = daten.einstellungen.login;
  const o = { geld: t.geld || 0, plaene: t.plaene || 0, schluessel: t.schluessel || 0, btc: 0 };
  if (o.schluessel && (!frei("dungeons") || (abholen && dungeons.schluesselPlatz() < o.schluessel))) (o.schluessel = 0), (o.geld += l.ersatzGeld);
  if (t.btcStunden && frei("bitcoin")) o.btc = Math.min(Math.max(l.btcMin, farm.btcProStunde() * t.btcStunden), Math.max(0, daten.bitcoin.maxBtc - seite().btc.menge));
  if (o.geld) o.geld = Math.max(l.geldMin, einkommen() * o.geld * 60) * (1 + 0.03 * bunkerStufe(10));
  return o;
}
// Schreibt die Belohnung gut und meldet sie.
function lohnGeben(o, kopf = "") {
  ton.spielen("jackpot");
  const text = kopf + loginZeilen({ ...o, plaene: 0 }).map(([, menge, name]) => "+" + menge + " " + name).concat(o.plaene ? planText(planFund(bauplaene.belohnung(o.plaene))) : []).join(", ");
  gutschreiben(o.geld);
  if (o.schluessel) dungeons.schluesselGeben(o.schluessel);
  seite().btc.menge += o.btc;
  sichern();
  leisteZeichnen();
  anzeigeAktualisieren();
  kurzMeldung(text);
}
function loginZeilen(o) {
  return [
    o.geld && [grafik.waehrungBild(zeitalter()), zahl(o.geld), waehrung().name],
    o.plaene && [grafik.bauplanBild("mech"), String(o.plaene), o.plaene === 1 ? "Bauplan" : "Baupläne"],
    o.schluessel && [grafik.symbolBild("schluessel"), String(o.schluessel), "Schlüssel"],
    o.btc && [G("untere-leiste/geld"), btc(o.btc), "Bitcoin"],
  ].filter(Boolean);
}
function loginZeigen() {
  const st = stand.gemeinsam.login, nr = loginTag(st, tagNummer(Date.now()));
  const heute = nr || st.serie, fertig = nr ? nr - 1 : st.serie;
  $("login-text").textContent = nr === 1 && st.tag ? "Die Serie beginnt neu bei Tag 1." : "Jeden Tag eine Belohnung. Verpasst du einen Tag, beginnt die Serie neu.";
  $("login-tage").replaceChildren(
    ...daten.einstellungen.login.tage.map((_, i) => {
      const k = el("div", "login-tag" + (i < fertig ? " da" : "") + (nr && i + 1 === heute ? " heute" : ""));
      k.append(el("span", null, "Tag " + (i + 1)));
      const reihe = el("div", "login-lohn");
      for (const [bild, menge, name] of loginZeilen(loginLohn(i + 1, i + 1 === nr))) {
        const e = el("span"), b = el("i", bild ? "" : "bild-teil");
        if (bild) b.style.backgroundImage = bild;
        e.title = name;
        e.setAttribute("aria-label", menge + " " + name);
        e.append(b, el("b", null, menge));
        reihe.append(e);
      }
      k.append(reihe);
      return k;
    }),
  );
  $("login-holen").textContent = nr ? "Tag " + nr + " abholen" : "Morgen gibt es mehr";
  $("login-holen").classList.toggle("still", !nr);
  $("login").hidden = false;
}
function loginHolen() {
  const st = stand.gemeinsam.login, heute = tagNummer(Date.now()), nr = loginTag(st, heute);
  $("login").hidden = true;
  if (!nr) return;
  if (testModus || raffer) return kurzMeldung("Im Test-Modus gibt es keine Tagesbelohnung.");
  const o = loginLohn(nr, true);
  Object.assign(st, { tag: heute, serie: nr });
  tagZaehlen("login", 1);
  lohnGeben(o);
}

// ---------- Ton, Einführung, Statistik, Neuigkeiten (TASK-201 Paket 6) ----------
const tonEinst = () => tonWerte(stand && stand.gemeinsam.einstellungen.ton);
const ton = tonSystem(tonEinst);
addEventListener("fusion", () => ton.spielen("jackpot"));
addEventListener("anim-ton", (e) => ton.spielen(e.detail));
function tonAendern(neu) {
  stand.gemeinsam.einstellungen.ton = { ...tonEinst(), ...neu };
  tonZeichnen();
  ton.setzen();
  sichern();
}
function tonZeichnen() {
  const w = tonEinst();
  $("ton-knopf").textContent = w.aus ? "🔇" : "🔊";
  $("ton-knopf").setAttribute("aria-pressed", w.aus);
  $("ton-aus").checked = w.aus;
  for (const k of ["fx", "musik"]) {
    $("ton-" + k).value = w[k];
    $("ton-" + k + "-zahl").textContent = w[k] + " %";
    $("ton-" + k + "-an").checked = !w[k + "Aus"];
  }
  $("vibration").checked = w.vibration;
  $("vibration").parentElement.hidden = !navigator.vibrate;
}
let bossVorher = false;
function kampfToene(z) {
  ton.stillen(!!raffer);
  if (z.boss && !bossVorher) {
    ton.spielen("boss");
    const boss = gegnerDaten().boss;
    if (!raffer && imKampf()) auftrittZeigen((boss && (boss.name[stand.aktiveSeite] || boss.name.gut)) || "Boss");
  }
  bossVorher = z.boss;
  if (offeneGruppe && offeneGruppe !== "kampf") return; // Kampf ist nicht zu sehen
  for (const e of z.effekte) {
    if (e.was === "krit") {
      ton.spielen("krit");
      ton.vibrieren(15);
    } else if (e.art === "schuss" || (e.art === "schlag" && neuAn("sound"))) {
      // Der Mech schießt auch im Nahbereich („schlag“), dort war er bisher stumm
      const waffe = schauEvo || bauteile.evo();
      ton.spielen(waffe > 1 && neuAn("sound") ? "waffe" + waffe : "schuss");
    }
    else if (e.art === "zauber") ton.spielen("rakete");
    else if (e.art === "nachladen") ton.spielen("nachladen");
    else if (e.art === "heldTod") ton.spielen("tod");
  }
}

// Texte: Blatt „Spieltexte & Story“, Block A. Maschinen statt Skelett-Legion (FRAGE-132), Mech auf Ketten statt Mauer (FRAGE-105).
const GESCHICHTE = [
  ["12:21 – Der Zeitriss", "Um genau 12:21 Uhr riss die Weltregierung das Gefüge der Zeit auf, um ihr bröckelndes Fiat-Monopol mit Gewalt zu sichern. Aus dem Riss strömen seither ihre Kampfmaschinen – und verseuchen die Welt mit tödlicher Zeitstrahlung."],
  ["Der Heimat-Bunker", "Tief unter der verstrahlten Oberfläche warten deine Frau und deine Tochter im gesicherten Heimat-Bunker. Jede Sekunde, die du die Linie hältst, hält ihre Luftfilter, Vorräte und Hoffnung am Leben."],
  ["Die Virtuelle Maschine", "Aus deinem verborgenen Unterschlupf verbindest du dich mit der Virtuellen Maschine. Du steuerst deinen Cyborg-Mech auf Ketten draußen im Kampf – kämpfe dich im reinen Fernkampf durch 12 Epochen des Geldes, bis du die Zeit zurückdrehen kannst!"],
];
function geschichteZeigen(nr = 0) {
  const karte = GESCHICHTE[nr];
  $("geschichte").hidden = !karte;
  if (!karte) {
    if (!stand.gemeinsam.einfuehrung) einfuehrungSetzen(1);
    return;
  }
  $("geschichte").style.backgroundImage = "linear-gradient(#0a0d1300 35%, #0a0d13e6 72%), url(bilder/geschichte/" + (nr + 1) + ".webp)";
  $("geschichte-nr").textContent = nr + 1 + " / " + GESCHICHTE.length;
  $("geschichte-titel").textContent = karte[0];
  $("geschichte-text").textContent = karte[1];
  $("geschichte-weiter").textContent = nr === GESCHICHTE.length - 1 ? "Verbindung herstellen" : "Weiter";
  $("geschichte-weiter").onclick = () => geschichteZeigen(nr + 1);
  $("geschichte-weiter").focus();
}
// Drei Hinweise, jeder verschwindet, sobald er erledigt ist
const HINWEISE = [
  null,
  { gruppe: "held", text: "Tippe auf „Mech“, dann auf „Upgrades“ und kaufe dein erstes Upgrade.", bereit: () => upgradesHier().some((u) => guthaben() >= kosten(u)), fertig: () => daten.upgrades.some((u) => stufe(u) > 0) },
  { gruppe: "held", text: "Tippe auf „Mech“, wähle ein Bauteil und tippe unten auf „Ausbauen“.", bereit: () => bauteile.baubar() > 0, fertig: () => mechLevel(stand.gemeinsam.mech) > 0 },
  { gruppe: "kampf", text: "Tippe im Kampf oben rechts auf „Ziele“. Dort stehen deine Aufgaben für heute.", fertig: () => false },
];
let hinweisAb = 0;
let btcVorher = 0; // Zugänge je Tick zählen für „Bitcoin insgesamt“
const btcBesitz = () => Handel.besitz(stand.gemeinsam.handel, seite().btc.menge);
// Neuer Stand: Neuigkeiten gelten als gesehen, dann die Geschichte
function neuBeginnen() {
  btcVorher = btcBesitz();
  if (!stand.gemeinsam.einfuehrung) {
    stand.gemeinsam.einstellungen.gesehen ??= NEUSTE();
    geschichteZeigen();
  }
  neuigkeitenPunkt();
  tonZeichnen();
  ton.setzen();
}
function einfuehrungSetzen(n) {
  stand.gemeinsam.einfuehrung = n;
  hinweisAb = Date.now() + (n === 1 ? 5000 : 0);
  einfuehrungSchritt();
  sichern();
}
function einfuehrungSchritt() {
  const n = stand.gemeinsam.einfuehrung, h = HINWEISE[n];
  if (h && h.fertig()) return einfuehrungSetzen(n + 1);
  const an = !!h && Date.now() >= hinweisAb && (!h.bereit || h.bereit()) && // erst, wenn das Geld reicht
    !document.querySelector(".fenster:not(.seite):not([hidden])");
  $("einfuehrung").hidden = !an;
  $("einfuehrung").classList.toggle("oben", n === 2); // unten läge er auf „Ausbauen“
  if (an) $("einfuehrung-text").textContent = h.text;
  for (const k of document.querySelectorAll("#leiste .rund")) k.classList.toggle("leuchtet", an && k.dataset.id === h.gruppe && offeneGruppe !== h.gruppe);
  $("anzeige")?.classList.toggle("ziele-leuchten", an && n === 3);
}

function statZaehlen(was, n) {
  if (!tagGesperrt()) stand.gemeinsam.statistik[was] += n;
}
const ERFOLG_ART = { geld: "Geld", schaden: "Schaden", btc: "Bitcoin" };
function erfolgePruefen() {
  if (testModus) return; // im Zeitraffer zählen sie mit
  const neu = erfolge.pruefen();
  if (!neu.length) return;
  ton.spielen("jackpot");
  kurzMeldung(neu.length > 1 ? neu.length + " neue Erfolge, zusammen +" + neu.length + " % für immer" : "Erfolg: " + neu[0].name + " " + neu[0].stufe + "/12, +1 % " + ERFOLG_ART[neu[0].art] + " für immer");
  sichern();
}
function erfolgeZeigen() {
  infoZeigen(() => {
    const box = el("div", "ziel-liste tag");
    for (const r of erfolge.reihen()) {
      const z = el("div", "ziel tag-aufgabe" + (r.stufe >= 12 ? " fertig" : "")), text = el("span", null, r.name), bal = el("i"), f = r.id === "btc" ? btc : zahl;
      text.append(el("br"), el("small", null, r.stufe >= 12 ? "Alle Ziele geschafft" : f(r.wert) + " von " + f(r.ziel)));
      bal.style.width = r.stufe >= 12 ? "100%" : Math.min(100, (100 * r.wert) / r.ziel) + "%";
      z.append(text, el("b", null, r.stufe + "/12 · +" + r.stufe + " % " + ERFOLG_ART[r.art]), bal);
      box.append(z);
    }
    return { titel: "Erfolge " + erfolge.anzahl() + "/144", zeilen: [box, "Jede Stufe bringt sofort 1 %, für immer. Auch eine Zeitreise nimmt nichts weg."] };
  });
}
function mechFaerben() {
  const f = stand && stand.gemeinsam.figur.farbe;
  if (!buehneFenster || !buehneFenster.BUEHNE) return;
  buehneFenster.BUEHNE.farbe(...(f ? f.map(rgb) : []));
  mechBildFuer = 0; // kleines Bild in der Leiste neu malen
}
function statistikZeigen() {
  infoZeigen(() => {
    const st = stand.gemeinsam.statistik, liste = el("dl", "statistik");
    const reisen = zeitreisen();
    for (const [name, wert] of [
      ["Besiegte Gegner", zahl(st.gegner)],
      ["Boss-Siege", zahl(st.bosse)],
      ["Schnellster Boss-Sieg", st.bossZeit ? st.bossZeit.toFixed(1).replace(".", ",") + " Sek." : "–"],
      ["Höchster kritischer Treffer", st.krit ? zahl(st.krit) : "–"],
      ["Zeitreisen", zahl(reisen)],
      ["Bitcoin insgesamt", btc(st.btc)],
      ["Höchstes Zeitalter", reisen || seite().endbossBesiegt ? "12, Boss besiegt" : hoechstes() + (zeitalter().nummer === hoechstes() ? ", Level " + kampf.weit() : "")],
      ["Abgewehrte Überfälle", "kommt mit dem Unterschlupf"],
      ["Dungeon-Siege", zahl(st.dungeons)],
      ["Bauteil-Level gebaut", zahl(mechLevel(stand.gemeinsam.mech))],
      ["Tages-Truhen geöffnet", zahl(st.truhen)],
      ["Login-Serie", stand.gemeinsam.login.serie + (stand.gemeinsam.login.serie === 1 ? " Tag" : " Tage")],
    ])
      liste.append(el("dt", "", name), el("dd", "", wert));
    return { titel: "Statistik", zeilen: [liste, "Gegner, schnellster Boss, Treffer, Bitcoin und Truhen zählen seit Version 140."] };
  });
}

const NEUSTE = () => daten.neuigkeiten[0].version;
const neuigkeitenPunkt = () => {
  const neu = !(stand.gemeinsam.einstellungen.gesehen >= NEUSTE());
  for (const id of ["menue-knopf", "neuigkeiten-knopf"]) $(id).classList.toggle("neu-punkt", neu);
};
function neuigkeitenZeigen() {
  stand.gemeinsam.einstellungen.gesehen = NEUSTE();
  neuigkeitenPunkt();
  sichern();
  infoZeigen(() => {
    const box = el("div", "neuigkeiten");
    for (const n of daten.neuigkeiten) {
      const l = el("ul");
      l.append(...n.punkte.map((p) => el("li", "", p)));
      box.append(el("h3", "", "Version " + n.version), l);
    }
    return { titel: "Neuigkeiten", zeilen: [box] };
  });
}
function syndikatZeigen() {
  infoZeigen(() => ({
    titel: "🔒 Syndikat · Kommt bald",
    zeilen: ["Dieses Syndikat-/Zukunfts-Modul wird in einem kommenden Update freigeschaltet.", "Geplant: Syndikate gründen, gemeinsame Zeitrisse, eine Bitcoin-Kasse, wöchentliche Groß-Bosse und Bestenlisten."],
  }));
}
// Nur Spielwerte, nichts Persönliches
const statusText = () =>
  "[12:21] Version " + $("version").textContent + " | Zeitalter " + zeitalter().nummer + " | Level " + seite().kampf.stufe + " | Spieler-Level " + seite().level + " | Mech Evo " + bauteile.evo() + " | Zeitreisen " + zeitreisen() + " | Sprache de";
function feedbackZeigen() {
  const text = statusText();
  infoZeigen(() => ({
    titel: "Feedback / Bug melden",
    zeilen: ["Das hilft uns beim Suchen. Es stehen nur Spielwerte darin:", text, "Kopiere den Text und schreib dazu, was passiert ist."],
    knoepfe: [
      { text: "Text kopieren", aktion: () => navigator.clipboard.writeText(text).then(() => kurzMeldung("Kopiert."), () => kurzMeldung("Kopieren geht hier nicht. Mach bitte ein Bildschirmfoto.")) },
      navigator.share && { text: "Teilen", still: true, aktion: () => navigator.share({ text }).catch(() => {}) },
    ],
  }));
}

// ---------- Jeden Tag (js/taeglich.js) ----------
const eventMal = () => (eventRest(Date.now()) ? 2 : 1);
const tagGesperrt = () => testModus || !!raffer;
function tagZaehlen(art, n) {
  if (tagGesperrt() || !(n > 0)) return;
  if (taeglich.zaehlen(art, n, Date.now()) !== "blitz") return;
  tagZaehlen("blitz", 1);
  lohnGeben(lohnRechnen(daten.einstellungen.taeglich.blitz.lohn, true), "Blitz-Auftrag geschafft! ");
}
// ---------- Schatz-Drohne (Q35, Bilder TASK-205): antippen, bis sie abstürzt. Ohne Text, die Beute fällt sichtbar. ----------
let drohne = null; // { knopf, rest, treffer }
function drohneSchritt(sekunden) {
  const e = daten.einstellungen.taeglich.drohne;
  if (drohne) {
    drohne.rest -= sekunden;
    if (drohne.rest <= 0) {
      drohne.knopf.remove();
      drohne = null;
      return;
    }
    drohne.knopf.querySelector("b").textContent = Math.ceil(drohne.rest);
    drohne.knopf.querySelector("i").style.width = (100 * drohne.rest) / e.sekunden + "%";
    return;
  }
  if (tagGesperrt()) return;
  const darf = !document.hidden && !kampf.istBoss() && $("zurueck").hidden && (!offenerReiter || offenerReiter === "arena") && !document.querySelector(".fenster:not([hidden])");
  if (!taeglich.drohneSchritt(sekunden, darf)) return;
  const knopf = el("button", "drohne");
  knopf.type = "button";
  knopf.setAttribute("aria-label", "Schatz-Drohne abschießen");
  knopf.style.animationDuration = e.sekunden + "s";
  knopf.innerHTML = '<span class="drohne-bild"></span><span class="drohne-zeit"><i></i><b></b></span>';
  knopf.addEventListener("click", drohneTreffen);
  drohne = { knopf, rest: e.sekunden, treffer: 0 };
  document.body.append(knopf);
  ton.spielen("level");
}
function drohneTreffen() {
  if (!drohne) return;
  const { knopf } = drohne;
  drohne.treffer += 1;
  ton.vibrieren(15);
  if (drohne.treffer < daten.einstellungen.taeglich.drohne.treffer) {
    ton.spielen("krit");
    knopf.firstChild.classList.remove("getroffen");
    void knopf.offsetWidth; // Animation neu starten
    knopf.firstChild.classList.add("getroffen");
    return;
  }
  drohne = null;
  // Truhe bleibt, wo die Drohne getroffen wurde
  const r = knopf.getBoundingClientRect();
  knopf.style.animation = "none";
  knopf.style.left = Math.min(innerWidth - r.width, Math.max(0, r.left)) + "px";
  knopf.style.top = r.top + "px";
  knopf.disabled = true;
  knopf.classList.add("ab");
  setTimeout(() => knopf.classList.add("offen"), 500);
  setTimeout(() => knopf.remove(), 2600);
  ton.spielen("jackpot");
  const o = lohnRechnen(taeglich.drohneLohn(), true), ort = { x: Math.min(1, Math.max(0, (r.left / innerWidth) * 1.4 - 0.2)) };
  gutschreiben(o.geld);
  for (const versatz of [0, 0.12, 0.24]) beuteZeigen({ x: ort.x + versatz }, grafik.waehrungBild(zeitalter()), {}, "geld");
  if (o.schluessel) {
    dungeons.schluesselGeben(o.schluessel);
    beuteZeigen(ort, grafik.symbolBild("schluessel"), {}, "schluessel");
  }
  if (o.plaene) {
    const fund = planFund(bauplaene.belohnung(o.plaene));
    if (fund.neu.length || fund.skills.length) beuteZeigen({ x: ort.x + 0.06 }, grafik.bauplanBild(fund.neu.length ? "tech" : "rakete"), {}, "plan");
  }
  sichern();
}
const minSek = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
function eventBandZeichnen(jetzt) {
  const rest = eventRest(jetzt), blitz = taeglich.blitzRest(jetzt);
  $("event-band").hidden = !!offeneGruppe || (!rest && !blitz);
  $("event-band").textContent = [rest && "12:21 · doppelter Ertrag · " + minSek(rest), blitz && "Blitz-Auftrag " + taeglich.blitzStand() + "/" + daten.einstellungen.taeglich.blitz.ziel + " · " + minSek(blitz)].filter(Boolean).join("\n");
}
// Tages-Teil im Ziele-Fenster: Truhe, Blitz-Auftrag, 12 Aufgaben.
function tagZeilen() {
  const jetzt = Date.now(), e = daten.einstellungen.taeglich, box = el("div", "ziel-liste tag");
  const lohn = (l) => loginZeilen(lohnRechnen(l, true)).map(([, menge, name]) => menge + " " + name).join(", ");
  const zeile = (kopf, text, knopf, fertig, aktion) => {
    const z = el("div", "ziel" + (fertig ? " fertig" : ""));
    z.append(el("b", null, kopf), document.createTextNode(text));
    if (knopf) {
      const b = el("button", "knopf klein", knopf);
      b.type = "button";
      b.addEventListener("click", () => (aktion(), infoZeichnen()));
      z.append(b);
    }
    box.append(z);
  };
  const rest = taeglich.blitzRest(jetzt), bereit = taeglich.blitzBereit(jetzt);
  zeile("Tages-Truhe · " + taeglich.fertig() + "/12", taeglich.truheGeholt() ? "Heute schon geöffnet. Um 0:00 Uhr gibt es neue Aufgaben." : "Schaffe 10 von 12 Aufgaben: " + lohn(e.truhe) + ".", taeglich.truheBereit() && !tagGesperrt() && "Truhe öffnen", taeglich.truheGeholt(), () => {
    if (!taeglich.truheBereit() || tagGesperrt()) return;
    const o = lohnRechnen(e.truhe, true);
    taeglich.truheHolen();
    statZaehlen("truhen", 1);
    lohnGeben(o, "Tages-Truhe: ");
  });
  zeile(
    "Blitz-Auftrag",
    rest ? "Läuft: " + taeglich.blitzStand() + " von " + e.blitz.ziel + " Gegnern, noch " + minSek(rest) + "." : bereit ? "Besiege " + e.blitz.ziel + " Gegner in " + e.blitz.minuten + " Minuten: " + lohn(e.blitz.lohn) + "." : "Geschafft. Der nächste kommt um " + (new Date(jetzt).getHours() < 12 ? "12:00" : "0:00") + " Uhr.",
    bereit && !tagGesperrt() && "Starten",
    !rest && !bereit,
    () => {
      if (!taeglich.blitzBereit(Date.now()) || tagGesperrt()) return;
      taeglich.blitzStarten(Date.now());
      sichern();
      infoZu();
    },
  );
  for (const a of taeglich.aufgaben()) {
    const z = el("div", "ziel tag-aufgabe" + (a.n >= a.ziel ? " fertig" : ""));
    const bal = el("i");
    bal.style.width = (100 * a.n) / a.ziel + "%";
    z.append(el("span", null, a.text), el("b", null, a.n >= a.ziel ? "✓" : Math.floor(a.n) + "/" + a.ziel), bal);
    box.append(z);
  }
  return box;
}

// Rückfrage im Spiel-Look statt des Browser-Fensters.
function rueckfrage(titel, text, knopf, aktion) {
  infoZeigen(() => ({ titel, zeilen: [text], knoepfe: [{ text: knopf, rot: true, zu: true, aktion }, { text: "Abbrechen", still: true, zu: true, aktion: () => {} }] }));
}

function hinweis(titel, text, menge) {
  $("hinweis-titel").textContent = titel;
  $("hinweis-text").textContent = text;
  $("hinweis-menge").textContent = menge;
  fensterZeigen("hinweis");
}

// ---------- Export / Import ----------

function exportDatei() {
  const text = speicher.alsText(stand);
  const datum = new Date().toISOString().slice(0, 10);
  const link = el("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  link.download = "12-21-spielstand-" + datum + ".json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  dateiGemerkt();
  kurzMeldung("Spielstand als Datei gespeichert.");
}

async function exportText() {
  const text = speicher.alsText(stand);
  $("import-text").value = text;
  try {
    await navigator.clipboard.writeText(text);
    kurzMeldung("Spielstand kopiert.");
  } catch {
    $("import-klappe").open = true;
    kurzMeldung("Text steht im Feld unten, bitte dort kopieren.");
  }
}

function importieren(text) {
  const ergebnis = speicher.ausText(text);
  if (ergebnis.fehler) {
    kurzMeldung(ergebnis.fehler);
    return;
  }
  rueckfrage("Spielstand laden?", "Der jetzige Spielstand wird durch den geladenen ersetzt. Vorher entsteht eine Sicherung.", "Laden", () => importUebernehmen(ergebnis));
}
function importUebernehmen(ergebnis) {
  if (testModus) testSchalten(false); // sonst ersetzt die Test-Sicherung später den geladenen Stand
  if (!speicher.sichern(stand)) return kurzMeldung(KEIN_PLATZ); // alter Stand bleibt als Sicherung im Browser
  stand = ergebnis.stand;
  speichernGesperrt = false;
  upgradeBaenderUebernehmen();
  perma.erstatten();
  punkteUmrechnen();
  letzterTick = Date.now(); // Import zählt nicht als Offline-Zeit
  kampf.neuStarten();
  sichern();
  allesZeichnen();
  $("import-text").value = "";
  fensterSchliessen("menue");
  neuBeginnen();
  kurzMeldung("Spielstand importiert.");
}

// Sicherung zurückholen: tauscht den jetzigen Stand mit der Sicherung (so lässt sich auch das wieder rückgängig machen).
function sicherungInfo(nr = 1) {
  const alt = speicher.sicherungLaden(nr);
  infoZeigen(() => {
    const vorUmbau = [148, 139, 138, 130, 51].filter((v) => speicher.vorUmbauText(v)).map((v) => ({ text: "Stand vor Version " + v + " als Datei", aktion: () => altStandHerunterladen(v) }));
    if (speicher.unlesbarText()) vorUmbau.push({ text: "Nicht lesbaren Stand als Datei", aktion: unlesbarHerunterladen });
    if (!alt) return { titel: "Keine Sicherung", bild: grafik.symbolBild("schloss"), zeilen: ["Es gibt noch keine Sicherung. Sie entsteht beim Löschen und bei jeder Zeitreise."], knoepfe: vorUmbau };
    const s = alt.seiten[alt.aktiveSeite];
    const z = daten.zeitalter.find((x) => x.id === s.zeitalter) || daten.zeitalter[0];
    const wann = new Date(alt.zuletztGespeichert || Date.now()).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" });
    return {
      titel: "Sicherung zurückholen",
      bild: grafik.symbolBild("uhr"),
      zeilen: [
        marken([["Zeitalter " + z.nummer], ["Level " + ((s.kampf && s.kampf.stufe) || 1)], ["Lv " + (s.level || 1)]]),
        "Gespeichert am " + wann + ". Dein jetziger Stand wird dafür zur neuen Sicherung, du kannst also zurücktauschen.",
      ],
      knoepfe: [
        {
          text: "Zurückholen",
          zu: true,
          aktion: () => {
            if (testModus) testSchalten(false);
            const jetzt = JSON.parse(JSON.stringify(stand));
            if (!speicher.sichern(jetzt)) return kurzMeldung(KEIN_PLATZ);
            stand = alt;
            speicher.speichern(stand);
            location.reload();
          },
        },
        ...(nr === 1 && speicher.sicherungLaden(2) ? [{ text: "Ältere Sicherung ansehen", zu: true, aktion: () => setTimeout(() => sicherungInfo(2)) }] : []),
        ...vorUmbau,
      ],
    };
  });
}

// Unveränderte Stände von vor einem Umbau (Version 51 und 130) als Datei.
const altStandHerunterladen = (v) => alsDatei(speicher.vorUmbauText(v), "12-21-spielstand-vor-version-" + v + ".json");
const unlesbarHerunterladen = () => alsDatei(speicher.unlesbarText(), "12-21-spielstand-nicht-lesbar.json");
function alsDatei(text, name) {
  if (!text) return kurzMeldung("Diesen alten Spielstand gibt es nicht mehr.");
  const link = el("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// Der gespeicherte Stand war beschädigt oder von einer neueren Version: sagen, was passiert ist, und den alten Text anbieten.
function unlesbarHinweis(u) {
  infoZeigen(() => ({
    titel: "Spielstand nicht lesbar",
    bild: grafik.symbolBild("schloss"),
    zeilen: [
      u.grund + " Darum startet das Spiel neu.",
      u.gesichert ? "Dein alter Stand ist im Browser gesichert. Du kannst ihn auch als Datei speichern." : "Der Browser-Speicher ist voll. Es wird nichts gespeichert, damit dein alter Stand erhalten bleibt. Speichere ihn jetzt als Datei.",
      u.grund.includes("neueren Version") ? "Lade die Seite neu, um die neueste Version zu holen. Dann kannst du die Datei im Menü importieren." : "",
    ],
    knoepfe: [
      { text: "Alten Stand als Datei speichern", aktion: unlesbarHerunterladen },
      { text: "Weiter", zu: true, aktion: () => {} },
    ],
  }));
}

// Version 130 (TASK-196): Ausrüstung, Sets und Händler sind weg. Sagen, was passiert ist.
function mechUmbauHinweis(gesichert) {
  infoZeigen(() => ({
    titel: "Neu: Jetzt zählt dein Mech",
    bild: mechBild || grafik.symbolBild("stern"),
    zeilen: [
      "Ausrüstung, Lager, Sets und Händler gibt es nicht mehr. Haustiere machen Pause, sie bleiben gespeichert.",
      "Als Ausgleich ist jedes Bauteil deines Mechs 1 Level gestiegen. Neue Baupläne für den Mech gibt es alle 10 Level und von Zeitalter-Bossen.",
      gesichert ? "Dein alter Spielstand ist unverändert im Browser gesichert." : "Der Browser-Speicher ist voll, darum konnte dein alter Stand nicht gesichert werden. Speichere ihn jetzt als Datei. Solange du unten nicht zustimmst, wird nichts gespeichert.",
    ],
    knoepfe: [
      { text: "Alten Stand als Datei speichern", aktion: () => altStandHerunterladen(130) },
      gesichert
        ? { text: "Weiter", zu: true, aktion: () => {} }
        : { text: "Ohne Sicherung weiterspielen", zu: true, aktion: () => ((speichernGesperrt = false), sichern()) },
    ],
  }));
}

// Version 138 (TASK-202): Baupläne statt Mech-Teile.
function bauplanHinweis({ version, gesichert }, geld) {
  infoZeigen(() => ({
    titel: version === 148 ? "Neu: Alles kostet Geld" : "Neu: Baupläne und Raketen",
    bild: mechBild || grafik.symbolBild("stern"),
    zeilen: [
      ...(version === 148
        ? ["Fähigkeiten und Tech-Baum levelst du jetzt mit Geld. Sterne und Forschungspunkte gibt es nicht mehr.", "Der nächste Tech-Baum öffnet sich, wenn alle Knoten des vorigen auf 12/12 stehen. Was du schon erforscht hast, wirkt weiter."]
        : [
      "Jedes Bauteil braucht für jede Evo einen Bauplan. Mech-Baupläne gibt es sicher alle 10 Level und von neuen Zeitalter-Bossen.",
      "Im Tech-Baum schaltet ein Bauplan den Knoten frei, Geld levelt ihn. Tech-Baupläne lassen Gegner und Bosse fallen.",
      "Fähigkeiten sind jetzt 12 Raketen und 12 Verbesserungen. Deine alten sind umgerechnet. Ziehen und Mergen gibt es nicht mehr, Geld levelt sie.",
      ]),
      geld ? "Für deine gesparten Punkte bekommst du " + zahl(geld) + " " + waehrung().name + "." : "",
      "Alles, was du schon hast, bleibt. " + (gesichert ? "Dein alter Spielstand ist unverändert im Browser gesichert." : "Der Browser-Speicher ist voll, darum konnte dein alter Stand nicht gesichert werden. Speichere ihn jetzt als Datei. Solange du unten nicht zustimmst, wird nichts gespeichert."),
    ],
    knoepfe: [
      gesichert
        ? { text: "Weiter", zu: true, aktion: () => {} }
        : { text: "Ohne Sicherung weiterspielen", zu: true, aktion: () => ((speichernGesperrt = false), sichern()) },
      { text: "Alten Stand als Datei speichern", aktion: () => altStandHerunterladen(version) },
    ],
  }));
}

function umbauHinweis() {
  infoZeigen(() => ({
    titel: "Neues Spiel: Version 51",
    bild: grafik.symbolBild("stern"),
    zeilen: [
      "Das Spiel ist umgebaut (12 Ausrüstungs-Plätze, Beute statt Schmiede, neue Helden, Gegner und Bosse). Darum startest du neu.",
      "Dein alter Spielstand ist im Browser gesichert. Tippe auf den Knopf, um ihn zusätzlich als Datei zu speichern.",
    ],
    knoepfe: [
      { text: "Alten Stand als Datei speichern", aktion: () => altStandHerunterladen(51) },
      { text: "Los geht's", zu: true, aktion: () => {} },
    ],
  }));
}

const neuFragen = () => rueckfrage("Alles löschen?", "Dein Fortschritt wird gelöscht und das Spiel beginnt neu. Vorher entsteht eine Sicherung. Du bekommst sie mit „Sicherung holen“ zurück.", "Ja, alles löschen", neuAnfangen);
// 300 Startgeld bei neuem Spiel (Balancing 24.12.2026): sonst ist minutenlang nichts kaufbar.
function mitStartgeld(neu) {
  const z = daten.zeitalter.find((x) => x.id === neu.seiten.gut.zeitalter);
  if (z) neu.seiten.gut.waehrungen[z.waehrung.id] = 300;
  return neu;
}
function neuAnfangen() {
  if (testModus) testSchalten(false);
  if (!speicher.sichern(stand)) return kurzMeldung(KEIN_PLATZ);
  stand = mitStartgeld(speicher.neuerStand(daten.einstellungen.startZeitalter));
  loginGezeigt = 0;
  speichernGesperrt = false;
  letzterTick = Date.now();
  kampf.neuStarten();
  allesZeichnen();
  fensterSchliessen("menue");
  neuBeginnen();
  sichern();
}

// ---------- Version 34: Energie, Neustart, Perma-Baum, Sammelbuch (Harry 16.11.2026) ----------

// Millisekunden je Punkt Energie; der Kondensator der Zeitmaschine macht es schneller (FRAGE-145).
const energieTakt = () => (daten.einstellungen.energie.alleSekunden * 1000) / (1 + teile.bonus("energieTempo"));
// Alle 10 Minuten 1 Energie, höchstens 100 (läuft auch offline über die Uhrzeit).
function energieSchritt(jetzt) {
  const e = daten.einstellungen.energie;
  const en = stand.gemeinsam.energie;
  const takt = energieTakt();
  if (en.wert >= e.max) {
    en.letzter = jetzt;
    return;
  }
  const n = Math.floor((jetzt - en.letzter) / takt);
  if (n > 0) {
    en.wert = Math.min(e.max, en.wert + n);
    en.letzter += n * takt;
  }
}
const energieMinuten = () => daten.einstellungen.energie.minutenJePunkt;
// Doppeltes Kampf-Tempo (FRAGE-141): Restzeit und Dauer in Sekunden.
const tempoRest = () => Math.max(0, ((stand.gemeinsam.energie.tempoBis || 0) - Date.now()) / 1000);
// Tempo-Knopf im Kampf (Q49): 1× und 2× immer, 3× ab der ersten Zeitreise. Gilt nur für den Kampf, nicht für das Einkommen.
const spielTempo = () => Math.min(zeitreisen() ? 3 : 2, Math.max(1, Math.floor(Number(stand.gemeinsam.einstellungen.tempo)) || 1));
function tempoWechseln() {
  const t = spielTempo(), max = zeitreisen() ? 3 : 2;
  stand.gemeinsam.einstellungen.tempo = t >= max ? 1 : t + 1;
  if (t === 2 && max === 2) kurzMeldung("Tempo 3× gibt es ab der ersten Zeitreise.");
  kampfZeichnen();
  sichern();
}
const tempoDauer = () => (daten.einstellungen.energie.tempo.minuten * 60 + perma.wert("energieZeit")) * (1 + 0.05 * bunkerStufe(2));
// Knopf für ein Info-Fenster: verbraucht so viel Energie wie nötig (höchstens alles), um die Restzeit zu verkürzen.
function energieKnopf(restSek, anwenden) {
  const en = stand.gemeinsam.energie;
  const proPunkt = energieMinuten() * 60;
  const nutzen = Math.min(en.wert, Math.ceil(Math.max(0, restSek) / proPunkt));
  const gespart = Math.min(Math.max(0, restSek), nutzen * proPunkt);
  return {
    text: nutzen > 0 ? "⚡ " + nutzen + " Energie · −" + dauer(Math.ceil(gespart)) : "⚡ Keine Energie",
    aus: nutzen < 1 || !(restSek > 0),
    aktion: () => {
      en.wert -= nutzen;
      anwenden(gespart);
      kurzMeldung("⚡ " + dauer(Math.ceil(gespart)) + " gespart");
      anzeigeAktualisieren();
      sichern();
    },
  };
}
function energieInfo() {
  infoZeigen(() => {
    const e = daten.einstellungen.energie;
    const en = stand.gemeinsam.energie;
    const naechste = en.wert >= e.max ? null : Math.max(0, Math.ceil((en.letzter + energieTakt() - Date.now()) / 1000));
    return {
      titel: "Energie " + en.wert + "/" + e.max,
      bild: grafik.symbolBild("blitz"),
      zeilen: [
        "Alle " + zahl(Math.round(energieTakt() / 6000) / 10) + " Minuten kommt 1 Energie dazu, höchstens " + e.max + ".",
        marken([[tempoRest() > 0 ? "Tempo ×" + e.tempo.faktor + " noch " + dauer(Math.ceil(tempoRest())) : "Tempo normal"], [naechste === null ? "voll" : "nächste in " + dauer(naechste)]]),
        "Kampf-Tempo ×" + e.tempo.faktor + " hält " + dauer(tempoDauer()) + " Es läuft nur, solange das Spiel offen ist, und die Zeit läuft auch in der Pause ab.",
      ],
      knoepfe: [
        {
          text: tempoRest() > 0 ? "Läuft schon" : en.wert < e.tempo.kosten ? "Zu wenig Energie · ⚡ " + e.tempo.kosten : "Tempo ×" + e.tempo.faktor + " starten · ⚡ " + e.tempo.kosten,
          aus: tempoRest() > 0 || en.wert < e.tempo.kosten,
          aktion: () => {
            en.wert -= e.tempo.kosten;
            en.tempoBis = Date.now() + tempoDauer() * 1000;
            tagZaehlen("energie", 1);
            anzeigeAktualisieren();
            sichern();
          },
        },
      ],
    };
  });
}
function brutInfo(i) {
  infoZeigen(() => {
    const b = seite().tiere.brueten[i];
    if (!b) return null;
    const selten = daten.waffen.seltenheiten[b.ei.seltenheit] || daten.waffen.seltenheiten[0];
    const rest = Math.max(0, (b.fertigUm - Date.now()) / 1000);
    return {
      titel: "Ei im Nest",
      bild: grafik.eiBild(selten.farbe),
      zeilen: [marken([[selten.name, selten.farbe], ["⏱ " + dauer(Math.ceil(rest))]])],
      knoepfe: [energieKnopf(rest, (sek) => (b.fertigUm -= sek * 1000))],
    };
  });
}

// Vor der ersten Reise zählt ein besiegter Endboss immer, auch wenn der Sieg älter ist als die Marken.
const fortschrittZaehlen = () => fortschritt(!!seite().endbossBesiegt && !zeitreisen());
// Je neu besiegtem Boss dieses Durchlaufs gibt es auch Baupläne; die Marken verhindern, dass kurze Zeitreisen sie abfarmen.
function fortschritt(boss) {
  const bosse = () => Math.floor(stand.gemeinsam.forschung.marke / 11), vorher = bosse();
  forschung.fortschritt(zeitalter().nummer, seite().kampf.stufe, boss);
  if (bosse() > vorher) planFund(bauplaene.boss(bosse() - vorher));
}
// FRAGE-149: Belohnung nach dem Fortschritt seit der letzten Zeitreise (Marken in js/forschung.js), voll erst nach dem Boss von Zeitalter 12.
const zeitreisePunkte = () => Math.round(forschung.reise().punkte * (1 + tech.wert("zeitreise")));
// Gegner werden nur nach ganzen Durchläufen stärker, sonst könnte man sich mit schnellen Zeitreisen festfahren.
const gegnerFaktor = (n = perma.durchlaeufe()) => {
  const z = daten.einstellungen.zeitreise;
  return Math.min(z.gegnerHoechstens, z.gegnerJeReise ** n);
};
const naechsterFaktor = () => gegnerFaktor(perma.durchlaeufe() + (forschung.reise().voll ? 1 : 0)) / gegnerFaktor();
// Zeitreise (Q40): Alles bleibt, nur die Reise beginnt wieder in Zeitalter 1 mit stärkeren Gegnern.
function zeitreiseInfo() {
  infoZeigen(() => {
    const p = zeitreisePunkte();
    return {
      titel: "Zeitreise",
      bild: grafik.symbolBild("krone"),
      zeilen: [
        marken([["+" + p + " Perma-Punkte"], [naechsterFaktor() > 1 ? "Gegner ×" + naechsterFaktor().toFixed(2).replace(".", ",") : "Gegner gleich stark"], ["Zeitreise-Level " + perma.levelNach(forschung.reise().exp)]]),
        "Alles bleibt: Level, Geld, Upgrades, Fähigkeiten, Mech, Firma, Mining, Aktien, Bitcoin, Dungeons und alle Bäume.",
        "Deine Reise beginnt wieder in Zeitalter 1." + (zeitreisen() ? "" : " Die Dungeons öffnen sich."),
        forschung.reise().voll ? "Du hast den Boss von Zeitalter 12 besiegt: volle Belohnung, und beim nächsten Mal gibt es sie noch einmal." : "Es lohnt sich am meisten nach dem Boss von Zeitalter 12. Erst danach zählt der ganze Weg noch einmal.",
        "Jedes Zeitreise-Level bringt 12 % mehr Geld und Bitcoin.",
      ],
      knoepfe: [{ text: "Zeitreise starten" + (p > 0 ? " · +" + p + " 👑" : ""), zu: true, aktion: zeitreiseMachen }],
    };
  });
}

function zeitreiseMachen() {
  if (!zeitreiseFrei()) return kurzMeldung("Die Zeitreise öffnet sich nach dem Boss von Zeitalter 12.");
  if (!speicher.sichern(stand)) return kurzMeldung(KEIN_PLATZ); // Sicherung des alten Stands
  sammelbuchPruefen();
  const nr = zeitalter().nummer, f = stand.gemeinsam.forschung;
  f.za = Math.max(f.za, nr);
  fortschrittZaehlen();
  const p = zeitreisePunkte();
  perma.gutschreiben(p, forschung.reise());
  forschung.neueReise();
  zurueckAufAnfang(seite(), waehrung().id, daten.zeitalter[0]);
  letzterTick = Date.now();
  kampf.neuStarten();
  sichern();
  allesZeichnen();
  seiteSchliessen();
  hinweis("Zeitreise!", "Du bist wieder in Zeitalter 1, alles ist noch da. +" + p + " Perma-Punkte, Zeitreise-Level " + perma.reiseLevel() + ".", "👑");
}

let permaReiter = 0;
const PERMA_BILD = {
  produktion: "beutel", teilGlueck: "schatz", rechenleistung: "tech", tradingGewinn: "muenze", schaden: "schwert", leben: "herz", xp: "stern", zeitalterTempo: "uhr", fruehStaerke: "herz", bossSchaden: "krone", beute: "muenze", tickets: "schluessel", eier: "ei",
  reittierChance: "tiere", fpunkte: "stern", techpunkte: "tech", schmiedeSelten: "amboss", autoSchmiede: "uhr", rabatt: "upgrades",
  energieZeit: "blitz", offline: "uhr", offlineBeute: "beutel", schluepfen: "nest", supporter: "tiere", setStaerke: "schild", setSelten: "schatz",
};
// Rig-Shop (Paket 9): eigene Seite neben der alten Mining-Farm.
const rigsOffen = () => !!seite().endbossBesiegt || perma.durchlaeufe() > 0;
function rigsVerdienen(jetzt) {
  if (!rigsOffen()) return;
  const menge = Rig.rigSchritt(stand.gemeinsam.rigs, jetzt, tech.wert("rechenleistung"));
  const b = seite().btc;
  b.menge += Math.max(0, Math.min(menge, daten.bitcoin.maxBtc - b.menge));
}
function rigsZeichnen() {
  $("rigs-btc").textContent = "₿ " + btc(seite().btc.menge);
  const box = $("rigs-inhalt");
  box.replaceChildren();
  if (!rigsOffen()) return box.append(el("div", "tech-ast-name", "Noch gesperrt."));
  const r = stand.gemeinsam.rigs;
  const knopf = (text, preis, was, i) => {
    const b = el("button", "reiter-knopf", text + "\n" + (preis === null ? "fertig" : preis === 0 ? "Gratis" : "₿ " + btc(preis)));
    b.style.whiteSpace = "pre-line";
    b.disabled = preis === null || preis > seite().btc.menge;
    b.addEventListener("click", () => {
      const bezahlt = Rig.kaufen(r, seite().btc.menge, was, i);
      if (bezahlt === null) return;
      seite().btc.menge -= bezahlt;
      sichern();
      rigsZeichnen();
    });
    return b;
  };
  const gitter = el("div", "kachel-raster drei");
  r.stufen.forEach((n, i) => gitter.append(knopf("R" + (i + 1) + " · " + n + "/" + Rig.MAX_STUFE, Rig.preis(r, "rig", i), "rig", i)));
  box.append(
    el("div", "tech-ast-name", "₿ " + btc(Rig.btcJeTag(r, tech.wert("rechenleistung"))) + " je Tag · Strom " + Math.round(Rig.stromAnteil(r) * 100) + " %"),
    gitter,
    knopf("Strom " + r.strom + "/" + Rig.MAX_STROM, Rig.preis(r, "strom"), "strom"),
    knopf("Familie " + r.familie + "/12", Rig.preis(r, "familie"), "familie"),
    knopf("Signal " + r.signal + "/12", Rig.preis(r, "signal"), "signal"),
  );
  const heute = tagNummer(Date.now()), preis = Rig.splitterPreis(r);
  const s = el("button", "reiter-knopf", r.splitterTag >= heute ? "Perma-Splitter: morgen wieder" : "1 Perma-Punkt · ₿ " + btc(preis));
  s.disabled = r.splitterTag >= heute || preis > seite().btc.menge;
  s.addEventListener("click", () => {
    if (r.splitterTag >= heute || preis > seite().btc.menge) return;
    seite().btc.menge -= preis;
    r.splitter++;
    r.splitterTag = heute;
    stand.gemeinsam.perma.punkte++;
    sichern();
    rigsZeichnen();
  });
  box.append(s);
}

// BTC-Handel (Paket 9). Offene Positionen aus dem alten Aktien-Trading werden einmal zum Kurs ausgezahlt.
const handelWahl = { anteil: 0.5, hebel: 1, stopp: 0.1 };
const tagesErtrag = () => Rig.btcJeTag(stand.gemeinsam.rigs, tech.wert("rechenleistung"));
// Bitcoin je besiegtem Gegner: 9 × 2,6^(Zeitalter−1) Satoshi, Boss ×100 (Balancing 24.12.; simuliert 21.000 ₿ nach 3 bis 20 Monaten je nach Stärke). Erst nach dem Boss von Zeitalter 12 (F5, FRAGE-143).
const btcJeGegner = () => (rigsOffen() ? 9e-8 * 2.6 ** (zeitalter().nummer - 1) : 0);
const btcBuchen = (menge) => {
  if (!Number.isFinite(menge)) return; // nie „keine Zahl“ ins Guthaben schreiben
  const b = seite().btc;
  b.menge = Math.max(0, b.menge + Math.min(menge, daten.bitcoin.maxBtc - b.menge));
};
function handelTick(jetzt) {
  while (farm.positionen().length) farm.schliessen(0);
  if (!rigsOffen()) return;
  const h = stand.gemeinsam.handel, kurs = h.kurs, netto = h.netto;
  btcBuchen(Handel.handelSchritt(h, { jetzt, tag: tagNummer(jetzt), tagesErtrag: tagesErtrag(), bonus: tech.wert("tradingGewinn"), botFrei: perma.wert("tradingGewinn") > 0 }));
  if (!$("handel-fenster").hidden && (kurs !== h.kurs || netto !== h.netto)) handelZeichnen();
}
function handelZeichnen() {
  $("handel-btc").textContent = "₿ " + btc(seite().btc.menge);
  const box = $("handel-inhalt");
  box.replaceChildren();
  if (!rigsOffen()) return box.append(el("div", "tech-ast-name", "Noch gesperrt: erst den Boss von Zeitalter 12 besiegen."));
  const h = stand.gemeinsam.handel;
  const reihe = (liste, aktiv, text, wahl) => {
    const r = el("div", "kachel-raster drei");
    for (const x of liste) {
      const b = el("button", "reiter-knopf" + (x === aktiv ? " an" : ""), text(x));
      b.addEventListener("click", () => (wahl(x), sichern(), handelZeichnen()));
      r.append(b);
    }
    return r;
  };
  const tun = (text, fn) => {
    const b = el("button", "knopf", text);
    b.addEventListener("click", () => {
      const fehler = fn();
      if (fehler) return kurzMeldung(fehler);
      sichern();
      handelZeichnen();
    });
    return b;
  };
  const v = h.verlauf.length ? h.verlauf : [h.kurs], tief = Math.min(...v), hoch = Math.max(...v);
  const kerzen = el("div", "tech-ast-name", v.map((k) => "▁▂▃▄▅▆▇█"[Math.round(((k - tief) / (hoch - tief || 1)) * 7)]).join(""));
  box.append(el("div", "tech-ast-name", "Kurs " + h.kurs.toFixed(2).replace(".", ",") + " · Trades heute " + h.trades + "/" + Handel.MAX_TRADES), kerzen);
  if (h.trade) {
    const g = Handel.gewinn(h);
    box.append(
      el("div", "tech-ast-name", "Einsatz ₿ " + btc(h.trade.einsatz) + " · Hebel " + h.trade.hebel + "× · " + (g < 0 ? "−" : "+") + "₿ " + btc(Math.abs(g))),
      tun("Schließen", () => void btcBuchen(Handel.schliessen(h))),
    );
  } else {
    const einsatz = () => Math.min(seite().btc.menge, tagesErtrag() * handelWahl.anteil);
    const ohneRig = !(tagesErtrag() > 0); // Einsatz hängt am Tages-Ertrag der Rigs (Opus Fund 14)
    box.append(
      reihe([0.25, 0.5, 1], handelWahl.anteil, (x) => x * 100 + " % Einsatz", (x) => (handelWahl.anteil = x)),
      reihe(Handel.HEBEL, handelWahl.hebel, (x) => "Hebel " + x + "×", (x) => (handelWahl.hebel = x)),
      reihe(Handel.STOPPS, handelWahl.stopp, (x) => "Stop −" + x * 100 + " %", (x) => (handelWahl.stopp = x)),
      tun(ohneRig ? "Erst ein Rig kaufen" : "Kaufen · ₿ " + btc(einsatz()), () => {
        const n = einsatz();
        const fehler = Handel.eroeffnen(h, n, handelWahl.hebel, handelWahl.stopp, tagesErtrag(), seite().btc.menge);
        if (!fehler) btcBuchen(-n);
        return fehler;
      }),
    );
    if (ohneRig) box.lastElementChild.disabled = true;
  }
  if (perma.wert("tradingGewinn") > 0)
    box.append(el("div", "tech-ast-name", "Auto-Bot (einmal am Tag)"), reihe(Object.keys(Handel.BOTS), h.bot, (x) => x, (x) => (h.bot = x)));
  else box.append(el("div", "tech-ast-name", "Auto-Bot: öffnet mit Stufe 1 „Trading“ im Perma-Baum."));
}

// Eigene Seite „Perma“ unter Forschung, mit den Perma-Punkten ganz oben.
function permaSeiteZeichnen() {
  $("perma-punkte").textContent = "👑 " + perma.punkte();
  const box = $("perma-inhalt");
  box.replaceChildren();
  permaZeichnen(box);
}
function permaZeichnen(box) {
  box.append(el("div", "tech-ast-name", perma.neustarts() + (perma.neustarts() === 1 ? " Zeitreise bisher" : " Zeitreisen bisher")));
  const reiter = el("div", "kachel-raster sechs");
  for (let r = 0; r < perma.reiter(); r++) {
    const b = el("button", "reiter-knopf" + (r === permaReiter ? " an" : ""), String(r + 1));
    b.addEventListener("click", () => ((permaReiter = r), permaSeiteZeichnen()));
    reiter.append(b);
  }
  const gitter = el("div", "kachel-raster vier namen");
  perma.knoten().forEach((k, i) => {
    const st = perma.stufe(permaReiter, i);
    const offen = perma.offen(permaReiter);
    const knopf = bildKachel({ farbe: st >= perma.max() ? "#4fc46a" : "#b8862e", bild: grafik.symbolBild(offen ? PERMA_BILD[k.wirkung] || "krone" : "schloss"), marke: k.name, lv: st + "/" + perma.max(), titel: k.name, klick: () => permaInfo(permaReiter, i) });
    if (offen && st < perma.max() && perma.punkte() >= perma.preis(permaReiter)) knopf.dataset.upgrade = "perma"; // Gold-Leuchten wie bei ausbaubaren Kacheln (CSS)
    gitter.append(knopf);
  });
  box.append(reiter, gitter);
}
function permaInfo(r, i) {
  infoZeigen(() => {
    const k = perma.knoten()[i];
    const st = perma.stufe(r, i);
    const voll = st >= perma.max();
    const offen = perma.offen(r);
    const jeStufe = k.voll / (perma.reiter() * perma.max());
    const zahl = (k.wirkung === "energieZeit" ? "+" + jeStufe + " " : (k.wirkung === "rabatt" ? "" : "+") + (jeStufe * 100).toFixed(2).replace(".", ",") + " % ") + k.text;
    return {
      titel: k.name + " · Reiter " + (r + 1),
      bild: grafik.symbolBild(PERMA_BILD[k.wirkung] || "krone"),
      farbe: voll ? "#4fc46a" : "#b8862e",
      rund: true,
      zeilen: [
        zahl + " je Stufe.",
        marken([["Stufe " + st + "/" + perma.max()], voll ? ["fertig"] : ["👑 " + perma.preis(r)], ["Du hast 👑 " + perma.punkte()]]),
        offen ? "Bleibt für immer, auch nach jeder Zeitreise." : "Gesperrt: erst alle Knoten im Reiter davor auf 12 bringen.",
      ],
      knoepfe: [
        {
          text: voll ? "Maximum" : "Kaufen · 👑 " + perma.preis(r),
          aus: voll || !offen || perma.punkte() < perma.preis(r),
          aktion: () => {
            const fehler = perma.kaufen(r, i);
            if (fehler) return kurzMeldung(fehler);
            permaSeiteZeichnen();
            anzeigeAktualisieren();
            sichern();
          },
        },
      ],
    };
  });
}

// Sammelbuch: merkt sich die beste Seltenheit jedes Tiers, Reittiers und Set-Teils, das man je hatte.
function sammelbuchPruefen() {
  const sb = stand.gemeinsam.sammelbuch;
  const merk = (fach, key, rang) => {
    if (!(fach[key] >= rang)) fach[key] = rang;
  };
  const s = seite();
  for (const t of s.tiere.sammlung) merk(sb.tiere, t.id, t.seltenheit);
  for (const r of s.reittiere.sammlung) merk(sb.reittiere, r.id, r.seltenheit);
}
function sammelbuchZeichnen() {
  const sb = stand.gemeinsam.sammelbuch;
  const box = $("sammelbuch-inhalt");
  box.replaceChildren();
  const selten = (rang) => daten.waffen.seltenheiten[rang] || daten.waffen.seltenheiten[0];
  const abschnitt = (titel, eintraege) => {
    const gefunden = eintraege.filter((e) => e.rang !== undefined).length;
    box.append(el("h3", "", titel + " (" + gefunden + "/" + eintraege.length + ")"));
    const raster = el("div", "kachel-raster sammel-raster");
    for (const e of eintraege) {
      const da = e.rang !== undefined;
      raster.append(
        bildKachel({
          leer: !da,
          farbe: da ? selten(e.rang).farbe : "",
          bild: e.bild,
          titel: e.name,
          klick: () =>
            infoZeigen(() => ({
              titel: e.name,
              bild: e.bild,
              farbe: da ? selten(e.rang).farbe : "#cfd3da",
              zeilen: [da ? marken([["Beste: " + selten(e.rang).name, selten(e.rang).farbe], ["Zeitalter " + e.za]]) : "Noch nicht gefunden · Zeitalter " + e.za],
            })),
        })
      );
    }
    box.append(raster);
  };
  const za = (id) => zeitalterVon(id).nummer;
  abschnitt("Haustiere", daten.tiere.tiere.map((t) => ({ name: t.name, bild: grafik.tierBild(t.id), rang: sb.tiere[t.id], za: za(t.zeitalter) })));
  // Reittiere sind pausiert (FINAL Frage 18): im Sammelbuch ausgeblendet (Fehlersuche V116, 4.12.2026).
  if (false) abschnitt("Reittiere", daten.reittiere.liste.map((t) => ({ name: t.name, bild: grafik.reittierBild(t.id), rang: sb.reittiere[t.id], za: za(t.zeitalter) })));
}

// ---------- Test-Modus (Harry 17.11.2026) ----------
// Nur lokal auf diesem Gerät (eigener localStorage-Schlüssel, nicht im Spielstand und nicht im Export). Solange er an ist, werden
// Währungen, Punkte und Schlüssel immer wieder aufgefüllt, also kostet alles nichts. Beim Ausschalten kommen die echten Vorräte zurück.
const TEST_AN = "the-game-testmodus";
const TEST_SICHERUNG = "the-game-testmodus-sicherung";
let testModus = false;
try {
  testModus = localStorage.getItem(TEST_AN) === "an";
} catch {}
const GROSS = 1e24;
// Ganzer Spielstand, damit nichts aus dem Test hängen bleibt (Opus-Prüfung 24.12.). false = nicht gesichert.
function testSicherung() {
  try {
    localStorage.setItem(TEST_SICHERUNG, speicher.alsText(stand));
    return true;
  } catch {
    return false;
  }
}
function testAuffuellen() {
  for (const s of Object.values(stand.seiten)) {
    if (!s) continue;
    for (const id of Object.keys(s.waehrungen)) if (s.waehrungen[id] < GROSS) s.waehrungen[id] = GROSS;
    s.waehrungen[(daten.zeitalter.find((z) => z.id === s.zeitalter) || daten.zeitalter[0]).waehrung.id] = Math.max(GROSS, s.waehrungen[(daten.zeitalter.find((z) => z.id === s.zeitalter) || daten.zeitalter[0]).waehrung.id] || 0);
    if (s.btc.menge < 1) s.btc.menge = Math.min(daten.bitcoin.maxBtc * 0.5, 1e6);
    if (s.dungeons.schluessel < 30) s.dungeons.schluessel = 30;
  }
  stand.gemeinsam.energie.wert = Math.max(stand.gemeinsam.energie.wert, 100);
}
function testSchalten(an) {
  if (an === testModus) return;
  if (an) {
    if (!testSicherung()) return kurzMeldung("Test-Modus geht nicht: kein Platz für die Sicherung.");
    testModus = true;
    stand.gemeinsam.probe = true; // nach der Sicherung: Test-Stände kommen nie in die Rangliste
    try {
      localStorage.setItem(TEST_AN, "an");
    } catch {}
    testAuffuellen();
  } else {
    testModus = false;
    try {
      const text = localStorage.getItem(TEST_SICHERUNG);
      const ganz = text ? speicher.ausText(text) : null;
      const sicher = ganz && ganz.fehler ? JSON.parse(text) : null; // alte Teil-Sicherung von vor diesem Umbau
      if (ganz && !ganz.fehler) {
        stand = ganz.stand;
        letzterTick = Date.now();
        upgradeBaenderUebernehmen();
        punkteUmrechnen();
        kampf.neuStarten();
      } else if (sicher) {
        for (const [name, s] of Object.entries(stand.seiten)) {
          const alt = s && sicher[name];
          if (!alt) continue;
          geldUmstellen(Object.assign(alt, { zeitalter: s.zeitalter, waehrungen: alt.w, ...alt.kauf }), daten.zeitalter);
          s.waehrungen = { ...alt.w };
          s.faehigkeiten.punkte = alt.fp;
          if (alt.raketen) s.faehigkeiten.raketen = alt.raketen;
          s.btc.menge = alt.btc;
          s.dungeons.schluessel = alt.schluessel;
          s.traenke = alt.traenke;
          if (alt.kauf) Object.assign(s, alt.kauf);
        }
        if (sicher.stufen) stand.gemeinsam.forschung.stufen = sicher.stufen;
        if (sicher.teile) stand.gemeinsam.teile = sicher.teile;
        if (sicher.drohne) stand.gemeinsam.drohne = sicher.drohne;
        if (sicher.bunker) stand.gemeinsam.bunker = sicher.bunker;
        if (sicher.mech) stand.gemeinsam.mech = sicher.mech;
        if (sicher.taeglich) stand.gemeinsam.taeglich = sicher.taeglich;
        if (sicher.bauplaene) stand.gemeinsam.bauplaene = sicher.bauplaene;
        // Sicherungen vor V126 kennen nur die alten Tech-Punkte.
        if ("forschung" in sicher) stand.gemeinsam.forschung.punkte = sicher.forschung;
        else stand.gemeinsam.tech.punkte = sicher.tech;
        punkteUmrechnen(); // Sicherung aus der Zeit vor V148
      }
      localStorage.removeItem(TEST_AN);
      localStorage.removeItem(TEST_SICHERUNG);
    } catch {}
  }
  testAnzeige();
  allesZeichnen();
  sichern();
}
function testAnzeige() {
  $("test-schalter").textContent = testModus ? "Test-Modus: AN (antippen zum Ausschalten)" : "Test-Modus einschalten";
  $("test-schalter").classList.toggle("rot", testModus);
  $("test-knoepfe").hidden = !testModus;
}
function testAktion(was) {
  const s = seite();
  if (was === "upgrades") {
    for (const u of upgradesHier()) s.upgrades[u.id] = capOf(u);
    kurzMeldung("Alle Upgrades auf der Höchststufe.");
  } else if (was === "zeit") {
    for (const l of Object.values(stand.gemeinsam.tech.laeuft || {})) if (l) l.bis = Date.now();
    for (const b of s.tiere.brueten) b.fertigUm = Date.now();
    kurzMeldung("Alle Wartezeiten sind gleich fertig.");
  } else if (was === "zeitalter") {
    const naechstes = daten.zeitalter.find((z) => z.nummer === zeitalter().nummer + 1);
    if (!naechstes) return kurzMeldung("Das ist schon das letzte Zeitalter.");
    aufsteigen({ naechstesZeitalter: naechstes.id, name: "Test" });
  } else if (was === "stufe99") {
    s.kampf.stufe = 99;
    s.kampf.welle = 1;
    kampf.neuStarten();
    kurzMeldung("Level 99.");
  } else if (was === "level") {
    s.level += 10;
    s.xp = 0;
    kurzMeldung("Level " + s.level);
  } else if (was === "boss") {
    const a = daten.einstellungen.aufstieg;
    const nr = zeitalter().nummer;
    s.level = Math.max(s.level, a.levelJeZeitalter * nr);
    s.kampf.stufe = Math.max(s.kampf.stufe, a.stufe || 100);
    for (const u of upgradesHier()) s.upgrades[u.id] = capOf(u);
    kampf.neuStarten();
    kurzMeldung("Boss ist freigeschaltet.");
  }
  allesZeichnen();
  sichern();
}

// ---------- Echter Test, Messung und Protokoll (Test-Werkzeug für den Balancing-Chat, 3.12.2026) ----------
// window.theGameMessung: nur lesbar, aktuelle Werte und Zähler. Das Protokoll (Boss-Ergebnis, Aufstieg, Upgrade-Kauf,
// Merge) wird nur im Echten Test geführt und lässt sich als JSON-Datei sichern.
let protokollListe = [];
try {
  if (raffer) protokollListe = JSON.parse(localStorage.getItem(ECHT_PROTOKOLL) || "[]");
} catch {}
const mess = { kills: 0, drops: 0, merges: 0, boss: null, bossLetzter: null, stufenZeit: {}, zeitalterZeit: {}, lauf: null, einkommen: null };
function spielMinuten() {
  return raffer ? +((Date.now() - raffer.start) / 60000).toFixed(2) : null;
}
function protokoll(art, daten2) {
  if (!raffer) return;
  protokollListe.push({ art, spielMin: spielMinuten(), zeitalter: zeitalter().nummer, stufe: seite().kampf.stufe, level: seite().level, ...daten2 });
  if (protokollListe.length > 5000) protokollListe.splice(0, protokollListe.length - 5000);
}
function rafferMerken() {
  raffer.versatz = Date.now() - echtJetzt();
  try {
    localStorage.setItem(ECHT_TEST, JSON.stringify(raffer));
    localStorage.setItem(ECHT_PROTOKOLL, JSON.stringify(protokollListe));
  } catch {}
}
// Jeder Tick: Spielzeit je Kampfstufe und Zeitalter, Boss-Kampf, Einkommen je Minute.
function messTick() {
  const s = seite(), jetzt = Date.now();
  const k = zeitalter().nummer + "-" + s.kampf.stufe;
  if (!mess.lauf) mess.lauf = { k, za: zeitalter().nummer, seit: jetzt, zaSeit: jetzt };
  if (mess.lauf.k !== k) {
    mess.stufenZeit[mess.lauf.k] = +(((mess.stufenZeit[mess.lauf.k] || 0) + (jetzt - mess.lauf.seit) / 60000)).toFixed(3);
    mess.lauf.k = k;
    mess.lauf.seit = jetzt;
  }
  if (mess.lauf.za !== zeitalter().nummer) {
    mess.zeitalterZeit[mess.lauf.za] = +(((mess.zeitalterZeit[mess.lauf.za] || 0) + (jetzt - mess.lauf.zaSeit) / 60000)).toFixed(2);
    mess.lauf.za = zeitalter().nummer;
    mess.lauf.zaSeit = jetzt;
  }
  if (kampf.istBoss()) {
    const z = kampf.zustand(true);
    const g = z.gegner.find((x) => x.boss) || z.gegner[0];
    if (!mess.boss) mess.boss = { start: jetzt, name: g ? g.name : "" };
    mess.boss.restLeben = z.spielerLeben / z.maxLeben;
    mess.boss.bossRest = g ? g.leben / g.maxLeben : 0;
    mess.boss.phase = z.bossPhase;
  }
  if (!mess.einkommen) mess.einkommen = { seit: jetzt, verdient: s.gesamtVerdient || 0, proMinute: null };
  else if (jetzt - mess.einkommen.seit >= 60000) {
    mess.einkommen.proMinute = ((s.gesamtVerdient || 0) - mess.einkommen.verdient) / ((jetzt - mess.einkommen.seit) / 60000);
    mess.einkommen.seit = jetzt;
    mess.einkommen.verdient = s.gesamtVerdient || 0;
  }
}
function messEreignis(name, gegner) {
  if (name === "sieg") mess.kills += 1;
  if (name === "bossSieg" || name === "bossNiederlage") {
    const b = mess.boss || { start: Date.now(), name: gegner.name };
    mess.bossLetzter = { name: gegner.name || b.name, sieg: name === "bossSieg", dauerSek: +((Date.now() - b.start) / 1000).toFixed(1), restLeben: name === "bossSieg" ? b.restLeben : 0, bossRest: name === "bossSieg" ? 0 : b.bossRest, phase: b.phase };
    protokoll("boss", mess.bossLetzter);
    mess.boss = null;
  }
}
// Merges und Drops zählen: die Merge- und Beute-Funktionen der Systeme werden einmal umwickelt.
function messHaken() {
  const wickeln = (obj, fn, art) => {
    const alt = obj && obj[fn];
    if (typeof alt !== "function") return;
    obj[fn] = (...a) => {
      const r = alt.apply(obj, a);
      if (art === "drop") { if (r >= 0) mess.drops += 1; return r; }
      const n = typeof r === "number" ? r : r ? 1 : 0;
      if (n > 0) { mess.merges += n; protokoll("merge", { was: art, anzahl: n }); }
      return r;
    };
  };
  for (const [o, n] of [[tiere, "tier"], [reittiere, "reittier"]]) {
    wickeln(o, "mergen", n);
    wickeln(o, "allesMergen", n);
  }
}
const nurLesen = (o) => JSON.parse(JSON.stringify(o));
Object.defineProperty(window, "theGameMessung", {
  get() {
    if (!stand || !kampf) return null;
    const kw = kampfWerte(), z = kampf.zustand(true), s = seite();
    return nurLesen({
      zeit: { echterTest: !!raffer, zeitraffer: raffer ? raffer.faktor : 1, spielMinuten: spielMinuten(), auffuellen: !!(raffer && raffer.auffuellen) || testModus },
      held: { schaden: schaden(), leben: maxLeben(), lebenJetzt: z.spielerLeben, tempo: angriffsTempo(), krit: kw.krit, ablenkung: kw.ablenkung, magazin: kw.magazin, nachladen: kw.nachladen },
      gegner: z.gegner.filter((g) => g.leben > 0).slice(0, 12).map((g) => ({ name: g.name, typ: g.typ, boss: !!g.boss, leben: g.leben, maxLeben: g.maxLeben, schaden: g.schaden })),
      boss: { laeuft: mess.boss, letzter: mess.bossLetzter },
      einkommenProMinute: { gesamtGemessen: mess.einkommen && mess.einkommen.proMinute, sammler: proSekunde() * 60, kampf: (s.kampf.rate || 0) * 60, endlosTurm: kampf.istKosmos() ? (s.kampf.rate || 0) * 60 : 0, waehrung: waehrung().id },
      fortschritt: { zeitalter: zeitalter().nummer, kampfstufe: s.kampf.stufe, welle: s.kampf.welle, level: s.level, guthaben: guthaben() },
      spielzeitMinuten: { jeKampfstufe: mess.stufenZeit, jeZeitalter: mess.zeitalterZeit },
      zaehler: { kills: mess.kills, drops: mess.drops, merges: mess.merges },
      protokollEintraege: protokollListe.length,
    });
  },
});
window.theGameProtokoll = () => nurLesen(protokollListe);
function protokollSichern() {
  const text = JSON.stringify({ erstellt: new Date(echtJetzt()).toISOString(), messung: window.theGameMessung, protokoll: protokollListe }, null, 1);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = "12-21-test-protokoll.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function echtTestStarten(neu) {
  if (raffer) return;
  if (testModus) testSchalten(false);
  sichern();
  try {
    localStorage.setItem(ECHT_SICHERUNG, localStorage.getItem("the-game-spielstand") || "");
    localStorage.setItem(ECHT_TEST, JSON.stringify({ faktor: 1, auffuellen: $("raffer-auffuellen").checked, start: echtJetzt(), echtStart: echtJetzt(), versatz: 0, neu }));
    localStorage.setItem(ECHT_PROTOKOLL, "[]");
    if (neu) localStorage.removeItem("the-game-spielstand");
  } catch {
    return kurzMeldung("Speicher nicht verfügbar.");
  }
  speichernGesperrt = true;
  location.reload();
}
function echtTestBeenden() {
  if (!raffer) return;
  try {
    const alt = localStorage.getItem(ECHT_SICHERUNG);
    if (alt) localStorage.setItem("the-game-spielstand", alt);
    else localStorage.removeItem("the-game-spielstand");
    localStorage.removeItem(ECHT_TEST);
    localStorage.removeItem(ECHT_SICHERUNG);
    localStorage.removeItem(ECHT_PROTOKOLL);
  } catch {}
  speichernGesperrt = true;
  location.reload();
}
function rafferSetzen(f) {
  if (!raffer) return;
  rafferVirt = Date.now();
  rafferEcht = echtJetzt();
  raffer.faktor = f;
  rafferMerken();
  rafferAnzeige();
}
// 1:05:09 oder 12:34 (Minuten:Sekunden), ab einem Tag mit „T“.
function uhrText(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), t = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sek = s % 60;
  const zwei = (n) => String(n).padStart(2, "0");
  return (t ? t + " T " : "") + (h || t ? h + ":" + zwei(m) : m) + ":" + zwei(sek);
}
function rafferAnzeige() {
  $("test-knopf").textContent = raffer ? "⏩ ×" + raffer.faktor : "⏩ Test";
  $("test-knopf").classList.toggle("an", !!raffer);
  $("raffer-aus").hidden = !!raffer;
  $("raffer-an").hidden = !raffer;
  let band = $("raffer-band");
  if (raffer && !band) {
    band = el("div", "");
    band.id = "raffer-band";
    document.body.append(band);
  }
  if (band) band.hidden = !raffer;
  if (!raffer) return;
  // Harry 4.12.2026: Uhr – wie lange läuft der Test in echt, und wie viel Spielzeit ist das.
  const echtMs = echtJetzt() - (raffer.echtStart || raffer.start), spielMs = Date.now() - raffer.start;
  band.textContent = "TEST ×" + raffer.faktor + " · echt " + uhrText(echtMs) + " · Spiel " + uhrText(spielMs);
  $("raffer-uhr").innerHTML = `<div><span>Echte Zeit</span><b>${uhrText(echtMs)}</b></div><div><span>Spielzeit</span><b>${uhrText(spielMs)}</b></div><div><span>Tempo</span><b>×${raffer.faktor}</b></div>`;
  $("raffer-status").textContent = "Läuft seit " + spielMinuten() + " Spiel-Minuten, Zeitraffer ×" + raffer.faktor + (raffer.auffuellen ? ", Vorräte werden aufgefüllt." : ", echte Kosten.");
  for (const b of document.querySelectorAll("[data-raffer]")) b.classList.toggle("an", +b.dataset.raffer === raffer.faktor);
}

// ---------- Start ----------

// Einstellung „Effekte“, je Gerät (nicht im Spielstand)
function effekteSetzen(wert) {
  window.EFFEKTE = ["voll", "aus"].includes(wert) ? wert : "sparsam";
  document.documentElement.dataset.effekte = window.EFFEKTE;
  for (const w of document.querySelectorAll(".effekt-wirt")) w.dataset.effekte = window.EFFEKTE;
  try {
    localStorage.setItem("the-game-effekte", window.EFFEKTE);
  } catch {}
}
effekteSetzen((() => {
  try {
    return localStorage.getItem("the-game-effekte");
  } catch {
    return null;
  }
})());

// Einstellung „Wetter-Effekte“, je Gerät (Standard: selten)
function wetterSetzen(wert) {
  window.WETTER_STUFE = ["keine", "wenig", "viel"].includes(wert) ? wert : "selten";
  try {
    localStorage.setItem("the-game-wetter", window.WETTER_STUFE);
  } catch {}
}
wetterSetzen((() => {
  try {
    return localStorage.getItem("the-game-wetter");
  } catch {
    return null;
  }
})());

function knoepfeVerbinden() {
  $("boss-knopf").addEventListener("click", bossTippen);
  $("evo-weiter").addEventListener("click", () => evoSchauen(((schauEvo || bauteile.evo()) % 12) + 1));
  $("evo-aus").addEventListener("click", () => evoSchauen(bauteile.evo()));
  $("chip-held").addEventListener("click", heldInfo);
  // Zahnrad oben rechts: Menü (Harry 1.12.2026, UI-Redesign)
  $("menue-knopf").addEventListener("click", () => (offeneGruppe === "menue" ? seiteSchliessen() : seiteOeffnen("menue")));
  $("chip-geld").addEventListener("click", geldInfo);
  $("chip-zeit").addEventListener("click", zeitalterInfo);
  $("info-zu").addEventListener("click", infoZu);
  $("info").addEventListener("click", (e) => {
    if (e.target === $("info")) infoZu();
  });
  $("zaehler-btc").addEventListener("click", () => seiteOeffnen("geld", "mining-fenster"));
  $("tier-mergen").addEventListener("click", () => {
    const n = tiere.allesMergen();
    kurzMeldung(n + " Mal gemergt.");
    kampf.neuStarten();
    tiereZeichnen();
    sichern();
  });
  $("reittier-mergen").addEventListener("click", () => {
    const n = reittiere.allesMergen();
    kurzMeldung(n + " Mal gemergt.");
    reittierAnzeigen();
    reittiereZeichnen();
    sichern();
  });
  $("ziele-knopf").addEventListener("click", aufgabenZeigen);
  $("export-datei").addEventListener("click", exportDatei);
  $("export-text").addEventListener("click", exportText);
  $("import-knopf").addEventListener("click", () => importieren($("import-text").value));
  $("import-datei").addEventListener("change", async (e) => {
    const datei = e.target.files[0];
    if (datei) importieren(await datei.text());
    e.target.value = "";
  });
  $("neu-anfangen").addEventListener("click", neuFragen);
  $("beute-zu").addEventListener("click", () => {
    $("beute-streifen").hidden = true;
    seiteSchliessen();
  });
  const effekteWahl = $("effekte-wahl");
  effekteWahl.value = window.EFFEKTE;
  effekteWahl.addEventListener("change", () => effekteSetzen(effekteWahl.value));
  const wetterWahl = $("wetter-wahl");
  wetterWahl.value = window.WETTER_STUFE;
  wetterWahl.addEventListener("change", () => wetterSetzen(wetterWahl.value));
  const zahlenSchalter = $("zahlen-schalter");
  zahlenSchalter.checked = stand.gemeinsam.einstellungen.schadenszahlen !== false;
  zahlenSchalter.addEventListener("change", () => {
    stand.gemeinsam.einstellungen.schadenszahlen = zahlenSchalter.checked;
    sichern();
  });
  $("login-knopf").addEventListener("click", loginZeigen);
  $("ton-knopf").addEventListener("click", () => tonAendern({ aus: !tonEinst().aus }));
  $("ton-aus").addEventListener("change", (e) => tonAendern({ aus: e.target.checked }));
  for (const k of ["fx", "musik"]) {
    $("ton-" + k).addEventListener("input", (e) => tonAendern({ [k]: +e.target.value }));
    $("ton-" + k + "-an").addEventListener("change", (e) => tonAendern({ [k + "Aus"]: !e.target.checked }));
  }
  $("ton-fx").addEventListener("change", () => ton.spielen("fund")); // Hörprobe
  $("vibration").addEventListener("change", (e) => tonAendern({ vibration: e.target.checked }));
  tonZeichnen();
  $("geschichte-zu").addEventListener("click", () => geschichteZeigen(GESCHICHTE.length));
  $("einfuehrung-zu").addEventListener("click", () => einfuehrungSetzen(4));
  $("statistik-knopf").addEventListener("click", statistikZeigen);
  ranglisteStarten();
  $("erfolge-knopf").addEventListener("click", erfolgeZeigen);
  neuListe(document.querySelector("#menue .karte"), () => ({ evo: bauteile.evo(), za: zeitalter().nummer }));
  // 3 Karten je Zeitalter (Story von Brainstorming), Nummer 13 ist die Schluss-Karte nach dem Boss von Zeitalter 12.
  let karten = {};
  json("data/karten.json").then((k) => (karten = k)).catch(() => {});
  kartenGeladen = () => !!karten[1];
  kartenQuelle((nr) => karten[nr] || []);
  $("neuigkeiten-knopf").addEventListener("click", neuigkeitenZeigen);
  $("geschichte-knopf").addEventListener("click", () => geschichteZeigen());
  $("feedback-knopf").addEventListener("click", feedbackZeigen);
  $("syndikat-knopf").addEventListener("click", syndikatZeigen);
  $("login-holen").addEventListener("click", loginHolen);
  $("zurueck-knopf").addEventListener("click", () => ($("zurueck").hidden = true));
  $("version").textContent = new URL(import.meta.url).searchParams.get("v");
  $("test-schalter").addEventListener("click", () => testSchalten(!testModus));
  for (const b of document.querySelectorAll("[data-raffer]")) b.addEventListener("click", () => rafferSetzen(+b.dataset.raffer));
  $("raffer-start").addEventListener("click", () => echtTestStarten(false));
  $("raffer-neu").addEventListener("click", () => echtTestStarten(true));
  $("raffer-ende").addEventListener("click", echtTestBeenden);
  $("raffer-protokoll").addEventListener("click", protokollSichern);
  $("raffer-messung-knopf").addEventListener("click", () => {
    const p = $("raffer-messung");
    p.hidden = !p.hidden;
    if (!p.hidden) p.textContent = JSON.stringify(window.theGameMessung, null, 1);
  });
  for (const k of document.querySelectorAll("[data-test]")) k.addEventListener("click", () => testAktion(k.dataset.test));
  testAnzeige();
  messHaken();
  rafferAnzeige();
  if (raffer) setInterval(rafferAnzeige, 1000);
  $("test-knopf").addEventListener("click", () => fensterZeigen("test-fenster"));
  $("test-menue-knopf").addEventListener("click", () => {
    fensterSchliessen("menue");
    fensterZeigen("test-fenster");
  });
  $("sicherung-knopf").addEventListener("click", () => sicherungInfo());
  $("energie-chip").addEventListener("click", energieInfo);
  $("aufstieg-balken").addEventListener("click", bossTippen);
  for (const knopf of document.querySelectorAll("[data-schliessen]")) {
    knopf.addEventListener("click", () => fensterSchliessen(knopf.dataset.schliessen));
  }
  // Beim Verlassen sofort speichern, beim Zurückkommen sofort nachrechnen.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) sichern();
    else tick();
  });
  window.addEventListener("pagehide", sichern);
  speicherWache();
}

// Alte Spielstände: Upgrades galten nur im jeweiligen Zeitalter (Stufe 0–100). Jetzt bleiben alle Stufen und jedes Zeitalter
// erweitert um 100. Damit die schon gekauften Stufen ihren Wert behalten, gelten die früheren Zeitalter als „gekauft“.
// Die Marke "_baender" steht im Upgrade-Eintrag der Seite.
function upgradeBaenderUebernehmen() {
  for (const seiteStand of Object.values(stand.seiten)) {
    if (!seiteStand || !seiteStand.upgrades) continue;
    geldUmstellen(seiteStand, daten.zeitalter);
    abwehrErstatten(seiteStand, (daten.zeitalter.find((z) => z.id === seiteStand.zeitalter) || daten.zeitalter[0]).waehrung.id);
    ueberErstatten(seiteStand, (daten.zeitalter.find((z) => z.id === seiteStand.zeitalter) || daten.zeitalter[0]).waehrung.id, daten.upgrades);
    if (seiteStand.upgrades._baender === 2) continue;
    const alt = seiteStand.upgrades._baender === 1; // schon auf „100 Stufen je Zeitalter“ umgestellt
    const nr = (daten.zeitalter.find((z) => z.id === seiteStand.zeitalter) || daten.zeitalter[0]).nummer;
    for (const u of daten.upgrades) {
      if (u.zeitalter) continue;
      const ab = u.abZeitalter || 1;
      // Version 44 (Harry 17.11.2026): nur noch 10 Stufen je Zeitalter (10, 20, 30 …) statt 100. Alte Stufen zählen durch 10.
      const vorher = Math.round((seiteStand.upgrades[u.id] || 0) / 10);
      seiteStand.upgrades[u.id] = alt ? vorher : vorher + (nr > ab ? u.maxStufe * (nr - ab) : 0);
    }
    seiteStand.upgrades._baender = 2;
  }
}

// Rangliste: ohne Zugangsdaten bleibt der Knopf versteckt und es passiert nichts.
function ranglisteStarten() {
  const spieler = () => {
    return { power: staerke(), probe: testModus || !!raffer || !!stand.gemeinsam.probe || speichernGesperrt || localStorage.getItem(TEST_AN) === "an" };
  };
  const dienst = ranglisteDienst({ spieler });
  if (!dienst.aktiv) return;
  const zeigen = ranglisteSeite({ box: $("rangliste-inhalt"), dienst, el, zahl, spieler, evo: () => bauteile.evo() });
  $("rangliste-knopf").hidden = false;
  $("rangliste-knopf").addEventListener("click", () => (fensterZeigen("rangliste-fenster"), zeigen()));
  const senden = () => document.hidden || dienst.senden().catch(() => {});
  setTimeout(senden, 5000);
  setInterval(senden, 10 * 60 * 1000);
}

async function start() {
  try {
    daten = geldDaten(await datenLaden());
  } catch (fehler) {
    $("lade-fehler").textContent = "Das Spiel konnte nicht geladen werden: " + fehler.message;
    $("lade-fehler").hidden = false;
    return;
  }
  buehneStarten($("szene"), (b) => {
    buehneFenster = b;
    mechFaerben();
  });
  stand = speicher.laden() || mitStartgeld(speicher.neuerStand(daten.einstellungen.startZeitalter));
  const altErsetzt = speicher.altWurdeGesichert();
  const unlesbar = speicher.unlesbarerStand();
  const mechUmbau = speicher.mechUmbau(), bauplanUmbau = speicher.bauplanUmbau();
  if ([mechUmbau, bauplanUmbau].some((u) => u && !u.gesichert)) speichernGesperrt = true;
  if (unlesbar && !unlesbar.gesichert) speichernGesperrt = true; // sonst ginge der alte Text verloren
  upgradeBaenderUebernehmen();
  letzterTick = stand.zuletztGespeichert; // so rechnet der erste Tick die Offline-Zeit aus
  bauteile = bauteilSystem({ stand: () => stand.gemeinsam.mech, guthaben, bezahlen, rabatt: () => tech.wert("rabatt"), plaene: () => stand.gemeinsam.bauplaene.mech, muniPlaene: () => bauplaene.munition() });
  erfolge = erfolgeSystem({
    stand: () => stand.gemeinsam.erfolge,
    daten: () => daten.einstellungen.erfolge,
    wert: (id) => {
      const g = stand.gemeinsam, summe = (l) => l.reduce((a, b) => a + b, 0);
      if (id === "tech") return summe(g.forschung.stufen.flat());
      if (id === "plaene") return bauplaene.mech() + bauplaene.tech();
      if (id === "drohne") return g.drohne.stufe - 1;
      if (id === "bauteile") return mechLevel(g.mech);
      if (id === "raketen") return summe(((seite().faehigkeiten.raketen || {}).stufe || []).map((n) => n + 1));
      if (id === "munition") return summe(g.mech.muni) - 12;
      if (id === "zeitreisen") return zeitreisen();
      return g.statistik[id];
    },
  });
  sammelDrohne = drohnenSystem({ stand: () => stand.gemeinsam.drohne, daten: () => daten.einstellungen.drohne, kosten: (l, evo) => bauteile.basisKosten(l, evo), plaene: () => bauplaene.drohnen(), bezahlen });
  zielDrohne = zielSystem({ stand: () => stand.gemeinsam.zieldrohne, hoechstes: () => hoechstes(), kosten: (n) => 2 * daten.einstellungen.tech.kosten[n - 1], bezahlen });
  kampf = kampfSystem({
    ziel: () => zielDrohne,
    seite,
    seitenName: () => stand.aktiveSeite,
    gegnerDaten,
    schaden,
    maxLeben,
    schlagZeit: () => daten.einstellungen.kampf.sekundenProSchlag,
    gegnerFaktor,
    ertrag: () => perma.ertrag(),
    einstellungen: () => daten.einstellungen,
    lauf: () => daten.einstellungen.kampf.lauf,
    tempo: angriffsTempo,
    heiss: () => (neuAn("ueberladung") && ueberStand().heiss ? 2 : 1),
    kampfWerte,
    wellen: () => daten.einstellungen.kampf.wellen,
    gutschreiben: (m) => gutschreiben(m * eventMal() * beuteBonus() * tempoFaktor() * (Date.now() < goldDoppeltBis ? 2 : 1)),
    schutz: () => (1 - bauteile.anteil(3)),
    bossRegeln: () => daten.einstellungen.kampf.boss,
    bossSchaden: () => zielDrohne.boss() + (perma ? perma.wert("bossSchaden") : 0) + (bunker ? bunker.bossPlus() : 0) + (forschung ? forschung.wert("bossSchaden") : 0),
    zeitalterNummer: () => zeitalter().nummer,
    xpGeben,
    ereignis: kampfEreignis,
    trank: () => daten.dungeons.heiltrank,
    faehigkeiten: () => faehigkeiten,
    hinweis: (text) => imKampf() && $("bunker-fenster").hidden && kurzMeldung(text), // Kampf-Hinweise nur auf der Kampf-Seite, nicht über Menüs oder Bunker
    tierAngriff: () => {
      const k = frei("tiere") && tiere.werte(tiere.finde(seite().tiere.kaempfer));
      if (!k) return null;
      const a = daten.tiere.tierAngriff;
      return { alle: a.alle, schaden: k.schaden * (a.grund + a.jeStern * k.sterne) * (1 + tech.wert("schaden")) };
    },
  });
  tech = techSystem({
    daten: () => daten.tech,
    techStand: () => stand.gemeinsam.tech,
    zeitalterNummer: hoechstes,
    systemOffen: (name) =>
      // Äste öffnen sich erst, wenn ihr System nach dem Freischalt-Plan da ist (alte Spielstände hatten Farm und Firma schon früher).
      name === "immer" ||
      (name === "dungeons" && frei("dungeons")) ||
      (name === "farm" && frei("trading")),
  });
  // Perma-Baum: wirkt auf dieselben Werte wie der Tech-Baum (Schaden, Leben, Beute, Chancen …).
  perma = permaSystem({ daten: () => daten.perma, permaStand: () => stand.gemeinsam.perma });
  bauplaene = bauplanSystem({
    daten: () => daten.einstellungen.bauplaene,
    stand: () => stand.gemeinsam.bauplaene,
    zeitalter: hoechstes,
    baum: () => forschung.baum(),
    geldJeMinute: () => 60 * einkommen(),
    geldGeben: (n) => gutschreiben(n),
    skills: { suche: (za) => faehigkeiten.suche(za), bauplan: (i) => faehigkeiten.bauplan(i) },
    teile: { suche: (za) => teile.suche(za), bauplan: (id) => teile.bauplan(id), bonus: (w) => teile.bonus(w) },
  });
  bauplaene.mechSchritt(hoechstes(), 1);
  forschung = forschungSystem({ hoechstes: () => hoechstes(), stand: () => stand.gemeinsam.forschung, hatPlan: bauplaene.hatTech, kosten: (z) => daten.einstellungen.tech.start[z], guthaben, bezahlen });
  const techWert = tech.wert;
  // Zeitmaschine und Mining-Zubehör wirken auf dieselben Werte wie Tech- und Perma-Baum.
  bunker = bunkerSystem({ stand: () => stand.gemeinsam.bunker, wehr: () => stand.gemeinsam.wehr, hoechstes: () => hoechstes(), kosten: (s) => daten.einstellungen.tech.kosten[s], bezahlen });
  teile = teileSystem({ daten: () => daten, stand: () => stand, guthaben, bezahlen });
  // Bunker-Module 8, 9 und 12 wirken auf vorhandene Werte.
  const bunkerWert = { tradingGewinn: () => 0.02 * bunkerStufe(8), rechenleistung: () => 0.02 * bunkerStufe(9), teilGlueck: () => 0.083 * bunkerStufe(12) };
  tech.wert = (id) => techWert(id) + forschung.wert(id) + perma.wert(id) + teile.bonus(id) + (bunkerWert[id]?.() || 0) + (rigBonus[id]?.() || 0);
  // Familie bringt mehr Zeitreise-Ertrag, der Signal-Verstärker Krit und Feuerrate (F1, F2).
  const rigBonus = { fernKrit: () => Rig.boni(stand.gemeinsam.rigs).krit, feuerrate: () => Rig.boni(stand.gemeinsam.rigs).feuerrate };
  const reiseErtrag = perma.ertrag;
  perma.ertrag = () => reiseErtrag() * (1 + Rig.boni(stand.gemeinsam.rigs).zeitreise);
  haushalt = haushaltSystem({
    tagesEinkommen: () => 86400 * einkommen(),
    daten: () => daten.haushaltIn(hoechstes()),
    seite,
    zeitalterId: () => daten.zeitalter[hoechstes() - 1].id,
    ertrag: () => perma.ertrag(),
    tech: (id) => tech.wert(id),
    guthaben,
    gutschreiben,
    bezahlen,
    aussehen: () => stand.gemeinsam.figur.aussehen,
    offen: frei,
  });
  farm = farmSystem({
    tagesEinkommen: () => 86400 * einkommen(),
    daten: () => daten.farmIn(hoechstes()),
    seite,
    zeitalterNummer: hoechstes,
    endspiel: () => rigsOffen(),
    ertrag: () => perma.ertrag() * (1 + erfolge.bonus("btc")),
    tech: (id) => tech.wert(id),
    jetzt: () => Date.now(),
    guthaben,
    bezahlen,
    gutschreiben,
    btcOffen: () => frei("bitcoin"),
    eventStunden: (von, bis) => eventSekunden(von, bis) / 3600,
    btcVerteilt: () => seite().btc.menge,
    maxBtc: () => daten.bitcoin.maxBtc,
    btcGeben: (menge) => {
      const b = seite().btc;
      b.menge += Math.max(0, Math.min(menge, daten.bitcoin.maxBtc - b.menge));
    },
    meldung: (text) => kurzMeldung(text),
  });
  // Seiten aus dem Artefakt (Harry 22.12.2026): zeichnen nur, gerechnet wird in den Systemen oben.
  const seitenApi = {
    // Nächster Baum, dessen Angriff-Knoten wirklich noch einen Platz bringt (alte Stände haben schon mehr)
    raketenPlatz: () => {
      const alle = daten.faehigkeiten.plaetzeAngriff, offen = alle.filter((z) => !forschung.voll(z - 1, 0));
      return faehigkeiten.plaetze() > alle.length ? 0 : offen[faehigkeiten.plaetze() - 1 - (alle.length - offen.length)] || 0;
    },
    bauteile, bauplaene, drohne: sammelDrohne, forschung, haushalt, farm, teile, zahl, btc, guthaben, frei, zeitreisen, zeitreiseFrei,
    abZeitalter: (name) => daten.einstellungen.freischalten[name].zeitalter,
    zeitalterNummer: hoechstes,
    zeitalterName: (nr) => daten.zeitalter[nr - 1].name,
    stand: () => seite().haushalt,
    farbe: (q) => daten.waffen.seltenheiten[q].farbe,
    qualitaet: (q) => daten.waffen.seltenheiten[q].name,
    permaPunkte: () => perma.punkte(),
    neuePunkte: zeitreisePunkte,
    gegnerFaktor: naechsterFaktor,
    zeitreise: zeitreiseInfo,
    reise: () => ({ level: perma.reiseLevel(), ertrag: perma.ertrag() }),
    meldung: (t) => kurzMeldung(t),
    zaehlen: tagZaehlen,
    geaendert: () => {
      anzeigeAktualisieren();
      sichern();
    },
  };
  kampfAnzeigen = kampfAnzeige($("szene"), {
    boss: bossTippen,
    tempo: spielTempo,
    tempoWechseln,
    levelWeiter: () => {
      seite().kampf.halten = false;
      sichern();
      anzeigeAktualisieren();
    },
    ...seitenApi,
    zeitalterNummer: () => zeitalter().nummer,
    ziele: aufgabenZeigen,
    zieleNeu: () => $("ziele-knopf").classList.contains("neu"),
    schluessel: () => dungeons.schluessel(),
    fortschritt: () => {
      const f = upgradeFortschritt();
      return f.max ? f.hat / f.max : 0;
    },
    auto: skillAuto,
    autoSetzen: (an) => (stand.gemeinsam.einstellungen.skillAuto = an),
    skills: () =>
      (frei("faehigkeiten") ? faehigkeiten.feuernd() : []).map((i) => {
        const w = faehigkeiten.werte(i);
        return { key: i, name: faehigkeiten.fusion(i)?.name || w.name, bild: grafik.faehigkeitBild(w), rest: faehigkeiten.rest(i) };
      }),
    skillTippen: (key, name) => {
      const r = faehigkeiten.rest(key);
      if (skillAuto()) return kurzMeldung(name + ": läuft automatisch");
      if (r.anteil > 0) return kurzMeldung(name + ": wird gerade gebaut");
      faehigkeiten.ausloesen(key);
    },
  });
  mechZeichnen = mechSeite($("mech-fenster"), {
    ...seitenApi,
    zielDrohne,
    ansicht: aussehenEvo,
    malen: (c) => buehneFenster && buehneFenster.BUEHNE && buehneFenster.BUEHNE.fertig(aussehenEvo()) && buehneFenster.MECHBILD(c),
    skin: mechSkin,
    muniBild: () => stand.gemeinsam.figur.muniBild,
    muniBildSetzen: (n) => {
      stand.gemeinsam.figur.muniBild = n;
      sichern();
    },
    skinSetzen: (n) => {
      stand.gemeinsam.figur.skin = n === bauteile.evo() ? 0 : n;
      sichern();
    },
    werte: () => {
      const w = kampfWerte(), prosek = (schaden() * (1 + angriffsTempo()) * (1 + w.krit * (1 + w.kritSchaden))) / daten.einstellungen.kampf.sekundenProSchlag;
      return { dps: prosek, kraft: staerke() };
    },
    kernwerte,
    mechFarbe: () => stand.gemeinsam.figur.farbe,
    mechFarbeSetzen: (f) => {
      stand.gemeinsam.figur.farbe = f;
      mechFaerben();
      sichern();
    },
  });
  techZeichnen = techSeite($("tech-fenster"), seitenApi);
  haushaltZeichnen = haushaltSeite($("haushalt-fenster"), seitenApi);
  tradingZeichnen = tradingSeite($("trading-fenster"), seitenApi);
  miningZeichnen = miningSeite($("mining-fenster"), seitenApi);
  bunkerZeichnen = bunkerSeite($("bunker-fenster"), bunker, { stand: () => stand.gemeinsam.bunker, wehr: () => stand.gemeinsam.wehr, za: () => zeitalter().nummer, evo: () => bauteile.evo(), zahl, guthaben, gekauft: () => sichern() });
  zeitreiseZeichnen = zeitreiseSeite($("zeitmaschine-fenster"), seitenApi);
  tiere = tierSystem({
    daten: () => daten.tiere,
    seltenheiten: () => daten.waffen.seltenheiten,
    seite,
    zeitalterId: () => zeitalter().id,
    zeitalterNummer: () => zeitalter().nummer,
    zeitalterStaerke: (id) => (daten.zeitalter.find((z) => z.id === id) || {}).staerke || 1,
    level: () => seite().level,
    schluepfFaktor: () => 1 - Math.min(0.75, tech.wert("schluepfen")),
    eiChanceFaktor: () => (1 + tech.wert("eier") + reittierBonus("eier")) * (1 + (((daten.einstellungen.beute.stufenBonus || {}).jeStufe) || 0) * (seite().kampf.stufe - 1)),
    lagerPlus: () => 0,
    brutPlaetze: () => 1 + Math.floor(tech.wert("brutplatz") + 1e-9),
    offen: () => frei("tiere"),
    sterneOffen: () => frei("sterne"),
    supporterFaktor: () => 1 + tech.wert("supporter"),
    reittierAusEi: (ei) => (frei("reittiere") ? reittiere.ausEi(ei) : null),
    haendlerFaktor: () => 1,
  });
  reittiere = reittierSystem({
    daten: () => daten.reittiere,
    seltenheiten: () => daten.waffen.seltenheiten,
    seite,
    zeitalterNummerVon: (id) => (daten.zeitalter.find((z) => z.id === id) || { nummer: 1 }).nummer,
    zeitalterNummer: () => zeitalter().nummer,
    sterneOffen: () => frei("sterne"),
    haendlerFaktor: () => 1,
  });
  faehigkeiten = faehigkeitenSystem({
    hoechstes: () => hoechstes(),
    werkstattKosten: (n) => 6 * daten.einstellungen.tech.kosten[n - 1],
    daten: () => daten.faehigkeiten,
    seltenheiten: () => daten.waffen.seltenheiten,
    seite,
    seitenName: () => stand.aktiveSeite,
    level: () => seite().level,
    angriffPlaetze: () => daten.faehigkeiten.plaetzeAngriff.filter((z) => forschung.voll(z - 1, 0)).length,
    bezahlen,
    grundSchaden: schaden,
    // Mech: Kühl-System kürzt die Abklingzeit, Getriebe gibt Schadens-Fähigkeiten (Raketen) mehr Takt, Energie-Magazin verlängert die Wirkung.
    auto: skillAuto,
    takt: (art) => (1 + (art === "schaden" ? bauteile.anteil(7) : 0)) / (1 + bauteile.anteil(9)),
    dauer: () => 1 + bauteile.anteil(8),
  });
  dungeons = dungeonSystem({
    daten: () => daten.dungeons,
    seite,
    spieler: () => ({ schaden: schaden(), leben: maxLeben() }),
    gegnerBasis: (zId) => {
      const typen = (daten.gegner[zId] || gegnerDaten()).typen;
      return { leben: typen.elite.leben, schaden: typen.elite.schaden };
    },
    teilGlueck: () => tech.wert("setSelten") + tech.wert("teilGlueck"),
    schluesselPlus: () => tech.wert("schluesselPlatz"),
    gratis: () => stand.gemeinsam.taeglich,
  });
  taeglich = taeglichSystem({
    daten: () => daten.einstellungen.taeglich,
    stand: () => stand.gemeinsam.taeglich,
    // Geht die Aufgabe heute? Volle oder gesperrte Systeme bekommen Ersatz.
    geht: (was) =>
      was === "dungeon" ? frei("dungeons")
      : was === "mech" ? bauteile.plan(null, 12).length >= 3
      : was === "forschung" ? frei("tech") && forschung.moeglich()
      : upgradeFortschritt().max - upgradeFortschritt().hat >= 3,
  });
  perma.erstatten();
  const punkteGeld = punkteUmrechnen();
  knoepfeVerbinden();
  neuBeginnen();
  allesZeichnen();
  tick();
  setInterval(tick, 150);
  if (altErsetzt) {
    sichern();
    umbauHinweis();
  }
  if (mechUmbau) {
    sichern();
    mechUmbauHinweis(mechUmbau.gesichert);
  }
  if (bauplanUmbau) {
    sichern();
    bauplanHinweis(bauplanUmbau, punkteGeld);
  }
  if (unlesbar) unlesbarHinweis(unlesbar);
}

start();
