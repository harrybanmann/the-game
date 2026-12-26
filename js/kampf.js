// Automatischer Kampf (V134, TASK-201 Paket 3): Jedes Zeitalter hat die Level 1 bis 99 und auf Level 100 den Boss.
// Je Level kommen 3 bis 6 Gegner; Level 5, 15, 25 … bringen 1, 2, 3 … Elite-Gegner, jedes 10. Level bringt fünf (Q42).
// Tod: zurück zum letzten 10er-Level (Q44). Boss: 30 Sekunden Zeit und Wut-Leiste, sonst zurück auf Level 99 (Q43, Q55).

import { zielFolge } from "./zieldrohne.js?v=170";

export function kampfSystem(api) {
  let gegner = []; // aktuelle Welle
  let bossKampf = false;
  let spielerLeben = 0;
  let takt = 0;
  let seitWelle = 0;
  let beuteWelle = 0;
  let siegeWelle = { schwach: 0, normal: 0, elite: 0, xp: 0, kopf: 0 }; // für die Offline-Beute
  let traenkeDabei = 0;
  // Boss-Fähigkeiten (lösen automatisch aus, im Kampf als Hinweis sichtbar) und Tier-Angriff.
  let bossUhren = {};
  let bossWutBis = 0;
  let bossSchildBis = 0;
  let bossPhase = 1;
  let bossWut = 0; // 0 bis 1, bei 1 kommt der Wut-Angriff
  let aussetzen = 0;
  let kampfZeit = 0;
  let tierUhr = 0;
  let spielerUhr = 0;
  const staerker = () => (api.gegnerFaktor ? api.gegnerFaktor() : 1); // Zeitreise
  let heldX = 0;
  let heldLaeuft = false;
  let anfahrt = false; // nach besiegter Welle fährt der Mech, bis die nächsten Gegner in Reichweite sind (Harry 26.12.)
  let effekte = []; // nur für die Anzeige: Schüsse und Schläge seit dem letzten Zeichnen

  const k = () => api.seite().kampf;
  const w = () => api.wellen();

  // Harry 2.12.2026: alle Gegner laufen gleichzeitig los (nicht nacheinander). Wer in der Reihe weiter hinten steht,
  // startet gleich an seinem Platz (außerhalb des Bildes) und rückt nach, wenn vorne einer fällt.
  // Harry 2.12.2026 (zweite Fassung): als Gruppe nebeneinander und hintereinander, in l.reihen Spuren (vorne/hinten im Bild).
  const spuren = (l) => Math.max(1, l.reihen || 1);
  const startOrt = (l, i) => {
    if (!l.gleichzeitig) return 1 + l.startAbstand * i;
    const spalte = Math.floor(i / spuren(l)), spur = i % spuren(l);
    return Math.max(l.nahReichweite + l.nahAbstand * spalte, 1.02 + 0.05 * spalte) + spur * (l.spurVersatz || 0);
  };
  function machGegner(vorlage, typ, faktor, beuteFaktor, boss, art, x, halt) {
    // Harry 2.12.2026: Gegner haben mehr Leben und machen mehr Schaden (Faktoren in einstellungen.kampf, Vorschlag ×2 / ×1,5).
    const ek = (api.einstellungen && api.einstellungen().kampf) || {};
    // Balancing-Bericht 3.12.2026: zusätzlich eine Staffel je Zeitalter (einstellungen.kampf.gegnerJeZeitalter).
    const st = ek.gegnerJeZeitalter, za = Math.max(1, Math.min(12, api.zeitalterNummer ? api.zeitalterNummer() : 1)) - 1;
    const mL = (ek.gegnerLebenFaktor || 1) * ((st && (boss && st.bossLeben ? st.bossLeben[za] : st.leben && st.leben[za])) || 1), mS = (ek.gegnerSchadenFaktor || 1) * ((st && st.schaden && st.schaden[za]) || 1) * ((boss && st && st.bossSchadenMal && st.bossSchadenMal[za]) || 1);
    return {
      boss,
      typ,
      art, // "nah" oder "fern"
      x,
      halt, // hier bleibt der Gegner stehen und greift an
      uhr: 0,
      name: vorlage.name[api.seitenName()] || vorlage.name.gut,
      // Prestige (Harry 1.12.2026): jede Zeitreise macht Gegner stärker (einstellungen.zeitreise), das Zeitreise-Level bringt mehr Geld (js/perma.js).
      leben: vorlage.leben * faktor * staerker() * mL,
      maxLeben: vorlage.leben * faktor * staerker() * mL,
      schaden: vorlage.schaden * faktor * staerker() * mS,
      beute: vorlage.beute * beuteFaktor * (ek.beuteMal ?? 1) * (api.ertrag ? api.ertrag() : 1),
      xp: vorlage.xp * beuteFaktor,
      naechstesZeitalter: vorlage.naechstesZeitalter,
      endboss: !!vorlage.endboss,
      faehigkeiten: vorlage.faehigkeiten || [],
    };
  }

  let ereignis = null, meteorIn = 0;
  let angreiferMax = 1; // so viele Gegner greifen höchstens zugleich an

  const elite = (s) => (s % 10 === 0 ? w().eliteAnzahl : s % 5 === 0 ? Math.ceil(s / 10) : 0);
  const anzahl = (s) => (s % 10 === 0 ? elite(s) : Math.max(elite(s), Math.min(w().gegnerMax, w().gegnerMin + Math.floor((s - 1) / 25))));

  // Kosmos (Harry 25.11. und 1.12.2026): endlose Wellen auf der Bühne. Grundstärke = aktuelle Kampfstufe des Zeitalters,
  // jede Welle stärker; das Geld steigt mit (höchstens ×2) und wächst langsamer als die Gegner. Kein Überspringen.
  // Zahlen in einstellungen.kosmos sind Vorschläge des Bau-Chats (2.12.2026).
  let kosmos = false;
  const ks = () => {
    const s = api.seite();
    if (!s.kosmos || typeof s.kosmos !== "object") s.kosmos = { welle: 1, beste: 0, niederlagen: 0 };
    return s.kosmos;
  };
  const kc = () => api.einstellungen().kosmos || {};
  const kosmosMult = (welle) => Math.min(kc().multMax || 2, 1 + (kc().multJeWelle || 0.02) * (welle - 1));
  const kosmosArt = (welle) => (kc().anfuehrerAlle && welle % kc().anfuehrerAlle === 0 ? "zwischen" : kc().eliteAlle && welle % kc().eliteAlle === 0 ? "elite" : "");

  function kosmosWelle() {
    const d = api.gegnerDaten();
    const c = w();
    const K = kc();
    const wl = ks().welle;
    const basis = Math.max(1, k().stufe);
    const art0 = kosmosArt(wl);
    const normalN = Math.min(K.gegnerMax || 100, (K.gegnerStart || 3) + Math.floor((K.gegnerJeWelle || 1) * (wl - 1)));
    const n = art0 === "zwischen" ? 1 : art0 === "elite" ? Math.min(c.eliteMax || 10, (c.eliteAnzahl || 5) + Math.floor(wl / 20)) : normalN;
    const voll = K.angreiferMax || 10;
    const anteil = art0 ? 1 : Math.min(1, voll / n);
    angreiferMax = n; // BAL-004: die ganze Gruppe greift an (vorher höchstens 'voll')
    const faktor = Math.pow(c.staerkeFaktor, basis - 1) * Math.pow(K.staerkeJeWelle || 1.05, wl - 1);
    const beuteFaktor = Math.pow(c.beuteFaktor, basis - 1) * kosmosMult(wl);
    const zeitalterNr = api.zeitalterNummer ? api.zeitalterNummer() : 1;
    const l = api.lauf();
    gegner = [];
    let nahe = 0;
    for (let i = 0; i < n; i++) {
      const typ = art0 ? "elite" : i % 2 ? "normal" : "schwach";
      const halt = art0 === "zwischen" ? l.bossHalt : l.nahHalt + l.nahAbstand * nahe++;
      const g = machGegner(d.typen[typ], typ, faktor, beuteFaktor, false, "nah", startOrt(l, i), halt);
      g.sorte = i;
      g.spur = i % spuren(l);
      g.bild = 1 + Math.floor(Math.random() * zeitalterNr);
      g.kosmos = true;
      if (anteil < 1) {
        g.leben *= anteil;
        g.maxLeben *= anteil;
        g.schaden *= anteil; // Fehlerliste BAL-004 (3.12.2026): alle greifen zugleich an, dafür teilt sich auch der Schaden
      }
      if (art0 === "zwischen") {
        const z = c.zwischenBoss || { leben: 6, schaden: 1.5, beute: 10 };
        g.zwischen = true;
        g.name = "Turm-Wächter";
        g.leben *= z.leben;
        g.maxLeben *= z.leben;
        g.schaden *= z.schaden;
        g.beute *= z.beute;
        g.xp *= z.beute;
      }
      gegner.push(g);
    }
  }

  // Dungeon-Kampf (TASK-213): 3 Kammern mit derselben Kampf-Rechnung. Leben und Schaden kommen aus der Dungeon-Formel.
  let dg = null;
  const KAMMERN = [["normal", 3, 0.25], ["elite", 2, 0.35], ["elite", 1, 0.4]]; // Art, Anzahl, Anteil an Leben und Schaden
  function kammerStellen() {
    const [typ, n, anteil] = KAMMERN[dg.kammer - 1], d = api.gegnerDaten(), l = api.lauf();
    gegner = Array.from({ length: n }, (_, i) => {
      const g = machGegner(d.typen[typ], typ, 1, 0, false, "nah", startOrt(l, i), l.nahHalt + l.nahAbstand * i);
      g.leben = g.maxLeben = (dg.leben * anteil) / n;
      g.schaden = (dg.schaden * anteil) / n;
      g.beute = g.xp = g.einheiten = 0;
      g.dungeon = true; // gibt keine Welt-Beute, sonst brachte der Wächter mehr Schlüssel als der Eintritt
      g.sorte = i;
      g.spur = i % spuren(l);
      g.bild = api.zeitalterNummer ? api.zeitalterNummer() : 1;
      if (dg.kammer === 3) (g.zwischen = true), (g.name = "Wächter");
      return g;
    });
    angreiferMax = n;
    spielerUhr = 0;
    heldX = 0;
  }
  function dungeonEnde(sieg) {
    const fertig = dg.ende;
    dg = null;
    api.faehigkeiten().kampfStart();
    welleStellen("voll");
    fertig(sieg);
  }

  function welleStellen(heilen) {
    anfahrt = false;
    if (dg || kosmos) (ereignis = null), (meteorIn = 0);
    if (dg) return kammerStellen();
    if (kosmos) {
      kosmosWelle();
      spielerUhr = 0;
      heldX = 0;
      bossKampf = false;
      const max = api.maxLeben();
      spielerLeben = heilen === "voll" ? max : Math.min(max, spielerLeben + max * (kc().heilung ?? 0.25));
      seitWelle = 0;
      beuteWelle = 0;
      siegeWelle = { schwach: 0, normal: 0, elite: 0, xp: 0, kopf: 0 };
      return;
    }
    const d = api.gegnerDaten();
    const c = w();
    if (k().stufe > c.maxStufe) {
      k().stufe = c.maxStufe; // alte Spielstände auf Level 100: der Boss wartet auf den Knopf
      k().bossWartet = true;
    }
    const s = k().stufe;
    const eliteN = elite(s);
    // Nachtliste 15b: jedes 7. Level ein Ereignis, der Reihe nach (nie auf Anführer-Levels). Zahlen sind Bau-Annahmen.
    ereignis = !k().halten && s % 7 === 0 && s % 5 !== 0 ? { art: EREIGNISSE[(s / 7 - 1) % 3], nr: (ereignis ? ereignis.nr : 0) + 1 } : null;
    meteorIn = ereignis && ereignis.art === "meteor" ? 2 + (api.lauf().fahrtSekunden || 0) : 0;
    const n = anzahl(s) * (ereignis && ereignis.art === "horde" ? 2 : 1); // Horde: doppelt so viele, zusammen gleich stark
    angreiferMax = n;
    if (ereignis) api.hinweis("NEW · " + EREIGNIS_TEXT[ereignis.art]);
    // Ein Gegner zählt bei Beute und Erfahrung so viel wie früher mehrere, damit ein Level gleich viel einbringt.
    const einheiten = (c.beuteJeLevel * s) / n;
    // Leben und Schaden der ganzen Gruppe: 1 Einheit auf Level 1, ab Level 19 immer 10, verteilt auf n Gegner.
    const gruppe = Math.min(10, (s + 1) / 2);
    const zeitalterNr = api.zeitalterNummer ? api.zeitalterNummer() : 1;
    const faktor = Math.pow(c.staerkeFaktor, s - 1);
    const beuteFaktor = Math.pow(c.beuteFaktor, s - 1);
    gegner = [];
    const l = api.lauf();
    let nahe = 0;
    for (let i = 0; i < n; i++) {
      const el = i < eliteN;
      const typ = el ? "elite" : s < 3 ? "schwach" : i % 2 ? "normal" : "schwach";
      // Jeder dritte Gegner ist ein Fernkämpfer; Elite kämpft immer nah.
      // Harry 25.11.2026 (FINAL Nr. 10): Kein Fernkampf mehr.
      // Zauberer (Gemini 3.12.2026): ab Stufe zaubererAb jeder zaubererAlle-te Gegner bleibt auf Abstand und zaubert.
      const zauberer = !el && l.zaubererAlle > 0 && s >= (l.zaubererAb || 1) && i % l.zaubererAlle === l.zaubererAlle - 1;
      const art = zauberer ? "fern" : "nah";
      const halt = l.nahHalt + l.nahAbstand * nahe++;
      const g = machGegner(d.typen[typ], typ, faktor, beuteFaktor, false, art, startOrt(l, i), halt);
      g.leben = g.maxLeben *= el ? (c.eliteLebenMal * gruppe) / 10 : (c.lebenMal * gruppe) / n;
      g.schaden *= el ? (c.eliteSchadenMal * gruppe) / 10 : (c.schadenMal * gruppe) / n;
      g.einheiten = el ? c.eliteBeuteMal : einheiten;
      g.beute *= g.einheiten;
      g.xp *= g.einheiten;
      g.sorte = i; // welches Gegner-Bild (Version 51: 5 Bilder je Zeitalter)
      g.spur = i % spuren(l);
      if (ereignis && ereignis.art === "nachschub") g.beute *= 1.5;
      // Nachtliste 15a: Gräber tauchen erst nach 3 s auf (vorher unverwundbar), Schildträger haben 30 % des Lebens als Schild.
      if (!el && s >= 6 && i % 3 === 1) (g.art2 = "graeber"), (g.graebt = 3);
      if (!el && s >= 12 && i % 3 === 2) {
        g.art2 = "schild";
        g.schildVoll = g.maxLeben * 0.3;
        g.schild = 1;
        g.leben = g.maxLeben -= g.schildVoll;
      }
      // Harry 29.11.2026: In Zeitalter n kommen Gegner aus den Zeitaltern 1 bis n (nur das Bild, die Stärke ist die von n).
      g.bild = 1 + Math.floor(Math.random() * zeitalterNr);
      gegner.push(g);
    }
    // die neue Welle startet weiter draußen: so lange dauert die Fahrt (nie beim Start mitten im Turm oder Dungeon)
    if (l.fahrtSekunden) {
      anfahrt = true;
      for (const g of gegner) (g.x += l.tempo * l.fahrtSekunden), g.graebt > 0 && (g.graebt += l.fahrtSekunden);
    }
    spielerUhr = 0;
    heldX = 0; // jede Welle beginnt am Startplatz: Held und Gegner laufen neu aufeinander zu
    bossKampf = false;
    const max = api.maxLeben();
    if (heilen === "voll") spielerLeben = max;
    else spielerLeben = Math.min(max, spielerLeben + max * c.heilungZwischen);
    seitWelle = 0;
    beuteWelle = 0;
    siegeWelle = { schwach: 0, normal: 0, elite: 0, xp: 0, kopf: 0 };
  }

  const EREIGNISSE = ["horde", "nachschub", "meteor"];
  const EREIGNIS_TEXT = { horde: "Horde!", nachschub: "Nachschub-Abwurf: +50 % Beute", meteor: "Meteorregen!" };
  const lebende = () => gegner.filter((g) => g.leben > 0);

  function besiegt(g) {
    api.gutschreiben(g.beute);
    api.xpGeben(g.xp);
    beuteWelle += g.beute;
    if (!g.boss && siegeWelle[g.typ] !== undefined) siegeWelle[g.typ] += g.einheiten || 1;
    if (!g.boss) (siegeWelle.xp += g.xp), siegeWelle.kopf++; // kopf: echte Zahl der Gegner, ohne Einheiten
    api.ereignis("sieg", g);
  }

  function welleGeschafft() {
    if (bossKampf) {
      const boss = gegner[0];
      boss.dauer = kampfZeit;
      bossKampf = false;
      bossZurueck();
      api.ereignis("bossSieg", boss);
      welleStellen("voll");
      return;
    }
    if (dg) {
      if (dg.kammer === KAMMERN.length) return dungeonEnde(true);
      dg.kammer += 1;
      return kammerStellen();
    }
    if (kosmos) {
      const st = ks();
      if (st.welle > (st.beste || 0)) st.niederlagen = 0; // nur eine neue Bestwelle zählt als „nicht mehr festhängen“
      st.beste = Math.max(st.beste || 0, st.welle);
      api.ereignis("kosmosWelle", { welle: st.welle, mult: kosmosMult(st.welle) });
      st.welle += 1;
      welleStellen("teil");
      return;
    }
    // Geglätteter Ertrag pro Sekunde, wird für die Offline-Berechnung gebraucht.
    const jetzt = beuteWelle / Math.max(1, seitWelle);
    k().rate = k().rate > 0 ? k().rate * 0.7 + jetzt * 0.3 : jetzt;
    // Gemessene Siege und Erfahrung pro Sekunde je Gegnerart, geglättet: daraus wird die Offline-Beute gewürfelt.
    const r = k().raten || {};
    for (const [art, n] of Object.entries(siegeWelle)) {
      const neu = n / Math.max(1, seitWelle);
      r[art] = r[art] > 0 ? r[art] * 0.7 + neu * 0.3 : neu;
    }
    k().raten = r;
    const vorher = k().stufe;
    if (k().halten) {
      // Farmen: dieses Level wird wiederholt, bis man es abschaltet.
    } else if (vorher < w().maxStufe) {
      k().stufe += 1; // jedes Level wird gespielt (Harry 23.12.2026, FRAGE-156)
    } else if (!k().bossWartet) return bossStarten(); // beim ersten Mal kommt der Boss von selbst
    welleStellen("voll");
  }

  // Nach dem Boss-Kampf wird auf Level 99 gefarmt, bis man den Boss per Knopf herausfordert (Q43).
  function bossZurueck() {
    k().stufe = w().maxStufe;
    k().bossWartet = true;
    k().halten = false;
  }

  // Fehlerliste SPR-008 (Harry 3.12.2026): Der Held stirbt sichtbar. Kurze Pause, dann geht es weiter.
  let todPause = 0;
  function niederlage() {
    todPause = 1.4;
    api.faehigkeiten().kampfStart();
    heldTod();
    if (dg) return dungeonEnde(false);
    if (kosmos) {
      // Überforderung: zurück um einige Wellen (Vorschlag 5), Hinweis auf Ausrüstung und Tech-Baum.
      const st = ks();
      const war = st.welle;
      st.niederlagen = (st.niederlagen || 0) + 1;
      st.welle = Math.max(1, war - (kc().zurueckBeiNiederlage ?? 5));
      api.ereignis("kosmosNiederlage", { welle: war, zurueck: st.welle, mal: st.niederlagen });
      welleStellen("voll");
      heldTod();
      return;
    }
    if (bossKampf) {
      bossZurueck();
      api.ereignis("bossNiederlage", gegner[0]);
    } else {
      // Q44: zurück zum letzten 10er-Level. Fiel dort kein einziger Gegner, noch 10 tiefer, sonst gäbe es nie wieder Geld.
      const s = k().stufe, fest = s % 10 === 0 && lebende().length === gegner.length;
      k().weit = Math.max(k().weit || 1, s);
      k().stufe = Math.max(1, Math.floor(s / 10) * 10 - (fest ? 10 : 0));
    }
    welleStellen("voll");
    heldTod();
  }
  function heldTod() {
    if (!effekte.some((e) => e.art === "heldTod")) effekte.push({ art: "heldTod" });
  }

  // Harry 23.12.2026: immer ein Gegner nach dem anderen. Das Ziel bleibt, bis es besiegt ist, auch wenn es zurückgestoßen wird.
  let festesZiel = null;
  // Ziel-Drohne (js/zieldrohne.js): welche Gegner gerade markiert sind, und wie lange das Umschalten noch dauert
  let marken = new Set(), markenZiel = null, markenUhr = 0;
  const naechster = () => {
    if (!festesZiel || festesZiel.leben <= 0 || !gegner.includes(festesZiel)) {
      const oben = () => lebende().filter((g) => !(g.graebt > 0));
      const zd = api.ziel && api.ziel(), vorn = oben().reduce((a, g) => (!a || g.x < a.x ? g : a), null);
      if (!zd || !zd.aktiv()) return (festesZiel = vorn);
      const weit = api.lauf().mechReichweite ?? 1.02, nah = oben().filter((g) => g.x <= weit);
      if (!nah.length) return vorn; // noch niemand in Reichweite: nicht festlegen
      festesZiel = zielFolge(nah, zd.wahl())[0];
    }
    return festesZiel;
  };
  const merken = (e) => {
    if (effekte.length < 40) effekte.push(e);
  };

  // was: optionaler Name für die Anzeige (z. B. die Art der Fähigkeit). ziel: bestimmter Gegner, sonst der nächste.
  function treffen(menge, wie, ziel, was) {
    ziel = ziel || naechster();
    if (!ziel || ziel.leben <= 0 || ziel.graebt > 0) return 0; // Überschuss kann ein Ziel der laufenden Runde schon besiegt haben
    if (marken.has(ziel)) menge *= 1 + api.ziel().marke() + api.ziel().gegenGross(ziel);
    if (ziel.schild > 0) {
      const ab = Math.min(menge, ziel.schild * ziel.schildVoll);
      ziel.schild = Math.max(0, ziel.schild - ab / ziel.schildVoll);
      menge -= ab;
      if (menge <= 0) {
        if (wie) merken({ art: wie, i: gegner.indexOf(ziel), g: ziel, was: "schild" });
        return ab;
      }
    }
    const vorher = Math.max(0, ziel.leben);
    ziel.leben -= menge;
    const m = api.kampfWerte().muni;
    if (m && m.hinrichten && !ziel.boss && !ziel.zwischen && ziel.leben < ziel.maxLeben * m.hinrichten) ziel.leben = 0;
    if (wie) merken({ art: wie, i: gegner.indexOf(ziel), g: ziel, was });
    if (ziel.leben <= 0) besiegt(ziel);
    // Balancing Testlauf 2 (3.12.2026): Überschuss-Schaden geht auf den nächsten Gegner über (Horde), nicht bei Bossen.
    const rest = menge - vorher;
    const ek = (api.einstellungen && api.einstellungen().kampf) || {};
    if (rest > 0 && ek.ueberschuss && !bossKampf && !ziel.boss) {
      const weiter = naechster();
      if (weiter) return vorher + treffen(rest, wie ? "mitSchlag" : "", weiter, "ueberschuss");
    }
    return Math.min(vorher, menge);
  }

  // Ein Angriff des Helden mit seiner Waffe: kritische Treffer, Lebensraub, Zweihänder trifft alle in Reichweite.
  function heldAngriff(art, faktor) {
    const w = api.kampfWerte();
    const ziele = art === "nah" && w.hand === "zweihand" ? lebende().filter((g) => g.x - heldX <= w.zweihandReichweite) : [naechster()];
    const krit = Math.random() < w.krit + (marken.has(ziele[0]) ? api.ziel().krit() : 0);
    if (bossKampf && api.bossSchaden) faktor *= 1 + api.bossSchaden(); // Perma-Baum: Bossjäger
    // Munition der Mech-Evo (js/bauteile.js)
    const m = w.muni || {};
    const erster = ziele[0];
    if (erster && (erster.boss || erster.zwischen)) faktor *= 1 + (m.riesen || 0);
    let gemacht = 0;
    ziele.forEach((ziel, n) => {
      // Der Zweihänder trifft die weiteren Gegner nur mit einem Teil des Schadens.
      const anteil = n === 0 ? 1 : w.zweihandNebenschaden;
      gemacht += treffen(api.schaden() * faktor * anteil * (1 + (m.ziel || 0)) * (krit ? 2 + (w.kritSchaden || 0) : 1), n === 0 ? (art === "nah" ? "schlag" : "schuss") : "mitSchlag", ziel, krit ? "krit" : "");
    });
    if (krit && erster) api.ereignis("krit", api.schaden() * faktor * (1 + (m.ziel || 0)) * (2 + (w.kritSchaden || 0)));
    // Fernkampf-Ast (3.12.2026): Durchschlag, Abpraller, Mehrfachschuss und Explosiv.
    const kf = krit ? 2 + (w.kritSchaden || 0) : 1;
    const andere = () => lebende().filter((g) => !ziele.includes(g)).sort((a, b) => a.x - b.x);
    if (erster && erster.leben > 0) {
      if (m.stoss && !erster.boss && !erster.zwischen) erster.x += m.stoss;
      if (m.brand && Math.random() < m.brand) erster.brand = { rest: 3, jeSekunde: (api.schaden() * faktor) / 3 };
    }
    if (m.doppelt && Math.random() < m.doppelt && naechster()) gemacht += treffen(api.schaden() * faktor * kf, "mitSchlag", naechster(), "mehrfach");
    if (m.nachbar) andere().slice(0, 3).forEach((g, j) => m.nachbar[j] > 0 && (gemacht += treffen(api.schaden() * faktor * m.nachbar[j] * kf, "mitSchlag", g, "durchschlag")));
    if (w.durchschlag > 0 && andere()[0]) gemacht += treffen(api.schaden() * faktor * w.durchschlag * kf, "mitSchlag", andere()[0], "durchschlag");
    if (w.abpraller > 0 && Math.random() < w.abpraller) {
      const rest = andere();
      if (rest.length) gemacht += treffen(api.schaden() * faktor * 0.5 * kf, "mitSchlag", rest[Math.floor(Math.random() * rest.length)], "abpraller");
    }
    if (w.mehrfach > 0 && Math.random() < w.mehrfach) {
      const z2 = naechster(); // kein Flächenschaden: auch die Zusatz-Schüsse gehen auf dasselbe Ziel
      if (z2) gemacht += treffen(api.schaden() * faktor * kf, "mitSchlag", z2, "mehrfach");
    }
    // Passiver Flächenschaden: alle anderen Gegner bekommen einen Teil des Schadens, egal ob nah oder fern.
    const flaeche = Math.min(1, api.faehigkeiten().flaeche(art) + (w.explosiv || 0));
    if (flaeche > 0)
      for (const g of lebende().slice())
        if (!ziele.includes(g)) gemacht += treffen(api.schaden() * faktor * flaeche * (krit ? 2 + (w.kritSchaden || 0) : 1), "mitSchlag", g, "flaeche");
    if (w.raub > 0 && gemacht > 0) spielerLeben = Math.min(api.maxLeben(), spielerLeben + gemacht * w.raub * bossHeil());
  }

  // Boss-Phasen: unter 2/3 und 1/3 Leben wird der Boss wütender (mehr Schaden, schnellere Fähigkeiten, kurz ein Schild).
  const phaseRegel = () => (bossPhase > 1 ? (api.bossRegeln().phasen || [])[bossPhase - 2] : null) || { schaden: 1, tempo: 1 };
  function bossZug(dt) {
    const boss = gegner[0];
    const phasen = api.bossRegeln().phasen || [];
    const anteil = boss.leben / boss.maxLeben;
    const soll = 1 + phasen.filter((p) => anteil <= p.ab).length;
    if (soll > bossPhase) {
      bossPhase = soll;
      bossSchildBis = kampfZeit + (api.bossRegeln().schildSekunden || 0);
      merken({ art: "bossPhase", phase: bossPhase });
      api.hinweis(boss.name + " wird wütend: Phase " + bossPhase + "!");
    }
    dt *= phaseRegel().tempo;
    for (const f of boss.faehigkeiten) {
      bossUhren[f.id] = (bossUhren[f.id] || 0) + dt;
      if (bossUhren[f.id] < f.alle) continue;
      bossUhren[f.id] = 0;
      if (f.art === "heilen") boss.leben = Math.min(boss.maxLeben, boss.leben + boss.maxLeben * f.wert);
      else if (f.art === "wut") bossWutBis = kampfZeit + f.dauer;
      else if (f.art === "schild") bossSchildBis = kampfZeit + f.dauer;
      else if (f.art === "betaeuben") aussetzen = f.dauer;
      api.hinweis(f.text);
    }
  }

  // FRAGE-166: Lebensraub und Erholung sind im Zeitalter-Boss gedrosselt, sonst wirkt sein Schaden nicht.
  const bossHeil = () => (bossKampf ? api.bossRegeln().heilMal?.[api.zeitalterNummer() - 1] ?? 1 : 1);

  function spielerTreffen(g, mal) {
    const w = api.kampfWerte();
    const wut = g.boss && kampfZeit < bossWutBis ? 1 + (g.faehigkeiten.find((f) => f.art === "wut") || { wert: 0 }).wert : 1;
    g.schlaege = (g.schlaege || 0) + 1; // für die Bewegung: Treffer wechseln zwischen vorderer und hinterer Kralle
    merken({ art: g.art === "fern" ? "gegnerSchuss" : "gegnerSchlag", i: gegner.indexOf(g) });
    // Das Deflektor-Feld lenkt den Treffer ganz ab.
    if (Math.random() < w.ablenkung) return;
    spielerLeben -= mal * g.schaden * api.faehigkeiten().schutzFaktor() * (api.schutz ? api.schutz() : 1) * (g.boss ? wut * phaseRegel().schaden : 1);
  }

  // Ein kleiner Zeitschritt. Gibt true zurück, wenn die Welle gewechselt hat.
  let heldArtJetzt = null;
  let muni = null; // Schüsse in der Munitionskiste
  let nachladen = 0; // Sekunden, bis die Kiste wieder voll ist
  function zeitschritt(dt) {
    if (todPause > 0) return void (todPause -= dt), false;
    const schlag = api.schlagZeit();
    const l = api.lauf();
    kampfZeit += dt;
    const w = api.kampfWerte();
    // Held: Nahkämpfer läuft dem nächsten sichtbaren Gegner entgegen, sonst geht er zum Startplatz zurück.
    const vorn = naechster();
    const sichtbar = vorn && vorn.x <= 1.02;
    // Nah und fern zugleich (Stil "Egal"): erst aus der Ferne schießen, kommt der nächste Gegner nah, läuft der Held ihm entgegen.
    // Harry 18.11.2026: der Held kämpft immer im Nahkampf, er läuft zum Gegner vor (kein Fernkampf mehr).
    heldArtJetzt = "nah";
    // Harry 2.12.2026: nur noch Fernkampf. Der Held bleibt am Startplatz stehen und schießt auf jeden sichtbaren Gegner,
    // alle Gegner (auch Anführer und Boss) laufen auf ihn zu. lauf.nurFernkampf = false holt den alten Nahkampf zurück.
    const fern = l.nurFernkampf !== false;
    let zielX = 0;
    const reichweite = (g) => (g && (g.boss || g.zwischen) && l.bossReichweite ? l.bossReichweite : l.nahReichweite);
    if (!fern && sichtbar) zielX = Math.min(l.heldMax, Math.max(0, vorn.x - reichweite(vorn)));
    const altX = heldX;
    if (heldX < zielX) heldX = Math.min(zielX, heldX + l.heldTempo * dt);
    else if (heldX > zielX && !sichtbar) heldX = Math.max(zielX, heldX - l.heldZurueck * dt);
    // Gegner: Nahkämpfer laufen bis vor den Helden, Fernkämpfer bleiben auf Abstand stehen.
    // Nahkämpfer rücken auf: Fällt der vordere, nimmt der nächste seinen Platz ein (sonst käme der Held nie an ihn heran).
    const naheReihe = lebende().filter((g) => g.art !== "fern").sort((a, b) => a.x - b.x);
    const ferneReihe = lebende().filter((g) => g.art === "fern").sort((a, b) => a.x - b.x);
    if (meteorIn > 0 && (meteorIn -= dt) <= 0) for (const g of lebende()) treffen(g.maxLeben * 0.3, "mitSchlag", g, "meteor");
    for (const g of lebende()) {
      if (g.graebt > 0) g.graebt -= dt;
      // Gruppe: jede Spur ist eine eigene Reihe; der Platz zählt nur innerhalb der Spur.
      const platz = fern && l.gleichzeitig ? naheReihe.filter((x) => (x.spur || 0) === (g.spur || 0)).indexOf(g) : naheReihe.indexOf(g);
      const versatz = fern && l.gleichzeitig ? (g.spur || 0) * (l.spurVersatz || 0) : 0;
      const halt =
        g.art === "fern"
          ? l.fernHalt + l.fernAbstand * ferneReihe.indexOf(g)
          : heldX + (g.boss || g.zwischen ? (fern ? Math.max(g.halt, reichweite(g)) : g.halt) : (fern ? l.nahReichweite : l.nahHalt) + l.nahAbstand * platz + versatz);
      g.laeuft = (fern || !g.steht) && g.x > halt + 1e-6;
      if (g.laeuft) g.x = Math.max(halt, g.x - l.tempo * dt * (1 - ((w.muni || {}).frost || 0)));
    }
    if (anfahrt && lebende().some((g) => g.x <= (l.mechReichweite ?? 1.02))) anfahrt = false;
    // erst kurz stehen: sonst gehen zwei Fahrten ineinander über, wenn die Welle sofort fällt
    heldLaeuft = (anfahrt && !bossKampf && seitWelle >= (l.standSekunden || 0)) || Math.abs(heldX - altX) > 1e-6;
    if (bossKampf && gegner[0] && gegner[0].leben > 0) {
      const g = gegner[0], r = api.bossRegeln();
      if (kampfZeit >= r.sekunden) {
        bossZurueck();
        api.ereignis("bossNiederlage", { ...g, zeitUm: true });
        api.faehigkeiten().kampfStart();
        return welleStellen("voll"), true;
      }
      bossZug(dt);
      if (!g.laeuft && g.x <= 1.02) bossWut += dt / r.wutSekunden;
      if (bossWut >= 1) {
        bossWut = 0;
        spielerTreffen(g, r.wutSchaden);
        api.hinweis("Wut-Angriff!");
      }
    }
    for (const g of lebende())
      if (g.brand && g.brand.rest > 0) {
        g.brand.rest -= dt;
        treffen(g.brand.jeSekunde * dt, "", g);
      }
    const schild = () => (kampfZeit < bossSchildBis ? 0.5 : 1);
    // Kämpfer-Tier greift alle paar Sekunden selbst an (mehr Sterne = mehr Schaden).
    const tier = api.tierAngriff();
    if (tier) {
      tierUhr += dt;
      if (tierUhr >= tier.alle) {
        tierUhr = 0;
        treffen(tier.schaden * schild(), "tier");
      }
    }
    const zd = api.ziel && api.ziel();
    marken.clear();
    const erstes = zd && zd.aktiv() ? naechster() : null;
    if (erstes && erstes.x <= (l.mechReichweite ?? 1.02)) {
      if (erstes !== markenZiel) (markenZiel = erstes), (markenUhr = zd.umschalten());
      markenUhr -= dt;
      if (markenUhr <= 0) {
        marken = new Set([erstes, ...zielFolge(lebende().filter((g) => g !== erstes), zd.wahl()).slice(0, zd.mehr())]);
        for (const g of marken) if (!g.gescannt) (g.gescannt = true), (g.beute *= 1 + zd.beute());
        if (zd.laser()) treffen(api.schaden() * zd.laser() * dt, "", erstes, "laser");
      }
    }
    const fae = api.faehigkeiten();
    fae.schritt(dt, {
      // Erst das feste Ziel, dann die anderen Gegner von vorne nach hinten; leer, solange keiner in Reichweite ist.
      ziele: () => {
        const z = naechster();
        return z && z.x <= (l.mechReichweite ?? 1.02) ? [z, ...lebende().filter((g) => g !== z).sort((a, b) => a.x - b.x)] : [];
      },
      treffen: (m, was, ziel, wie = "zauber") => treffen(m * (1 + (api.ziel ? api.ziel().rakete() : 0)), wie, ziel, was),
      heilen: (anteil, was, id) => {
        const max = api.maxLeben();
        spielerLeben = Math.min(max, spielerLeben + max * anteil);
        merken({ art: "heldZauber", was, id });
      },
      zeigen: (was, id) => merken({ art: "heldZauber", was, id }),
      voll: () => spielerLeben >= api.maxLeben(),
    });
    if (!lebende().length) return welleGeschafft(), true;
    // Held: Reittier und Ausrüstung machen ihn schneller. Die Uhr läuft immer, zugeschlagen wird nur in Reichweite.
    const abstand = schlag / (1 + api.tempo() + (api.ziel ? api.ziel().feuerrate() : 0));
    const ziel = naechster();
    const inReichweite = !!ziel && (!fern ? ziel.x - heldX <= reichweite(ziel) + 0.005 : ziel.x <= (l.mechReichweite ?? 1.02));
    // Munitionskiste (Fehlerliste BAL-011, Harry 3.12.2026): nach dem letzten Schuss wird nachgeladen.
    if (muni === null || muni > w.magazin) muni = w.magazin;
    if (aussetzen > 0) aussetzen -= dt; // betäubt: so viele Sekunden lang kein Schuss
    // Überladung: Waffen-Uhr und Nachladen laufen doppelt so schnell
    const heiss = api.heiss ? api.heiss() : 1;
    if (nachladen > 0) {
      nachladen -= dt * heiss;
      spielerUhr = 0;
      if (nachladen <= 0) {
        nachladen = 0;
        muni = w.magazin;
      }
    } else if (aussetzen <= 0) {
      spielerUhr = Math.min(abstand, spielerUhr + dt * heiss);
      if (spielerUhr >= abstand && inReichweite) {
        spielerUhr = 0;
        heldAngriff(heldArtJetzt, fae.schadenFaktor() * schild());
        muni -= 1;
        if (muni <= 0 && w.nachladen > 0) {
          nachladen = w.nachladen;
          merken({ art: "nachladen" });
        } else if (muni <= 0) muni = w.magazin;
      }
    }
    if (!lebende().length) return welleGeschafft(), true;
    // Nur die vorderen Gegner greifen an (so viele wie früher auf der Ebene), die übrigen warten in der Reihe.
    const vorne = lebende().sort((a, b) => a.x - b.x).slice(0, angreiferMax);
    for (const g of vorne) {
      if (g.laeuft || g.x > 1.02) continue; // noch unterwegs oder außerhalb des Bildes
      g.uhr += dt * (1 - Math.max(w.kaelte || 0, (w.muni || {}).frost || 0)); // Kälte-Munition: Gegner schlagen langsamer
      if (g.uhr < schlag) continue;
      g.uhr -= schlag;
      spielerTreffen(g, 1);
    }
    // Erholung (Upgrade): ein kleiner Teil des Lebens kommt jede Sekunde zurück.
    if (w.regeneration > 0 && spielerLeben > 0) spielerLeben = Math.min(api.maxLeben(), spielerLeben + api.maxLeben() * w.regeneration * bossHeil() * dt);
    if (spielerLeben <= 0) return niederlage(), true;
    // Heiltrank: nur im Boss-Kampf, automatisch unter der Schwelle.
    const regel = api.trank();
    const max = api.maxLeben();
    if (bossKampf && traenkeDabei > 0 && spielerLeben < max * regel.schwelle) {
      spielerLeben = Math.min(max, spielerLeben + max * regel.heilung);
      traenkeDabei -= 1;
      api.seite().traenke = Math.max(0, api.seite().traenke - 1);
    }
    return false;
  }

  function bossStarten() {
    const boss = api.gegnerDaten().boss;
    if (!boss || bossKampf || dg) return;
    kosmos = false; // der Zeitalter-Boss beendet den Kosmos
    ereignis = null;
    meteorIn = 0;
    takt = 0;
    traenkeDabei = Math.min(api.seite().traenke, api.trank().bossMax);
    // Harry 16.11.2026: Der Zeitalter-Boss auf Stufe 100 ist sehr stark (so stark wie Stufe 100, mal lebenFaktor).
    const r = api.bossRegeln();
    const c = w();
    const bs = Math.max(1, r.stufe || 100);
    const faktor = Math.pow(c.staerkeFaktor, bs - 1);
    const lb = api.lauf();
    const g = machGegner(boss, "boss", faktor, Math.pow(c.beuteFaktor, bs - 1), true, "nah", Number.isFinite(lb.stehenAb) ? lb.stehenAb + (lb.bossExtra || 0) : 1, lb.bossHalt);
    g.leben *= r.lebenFaktor;
    g.maxLeben *= r.lebenFaktor;
    g.schaden *= r.schadenFaktor;
    g.steht = Number.isFinite(lb.stehenAb);
    gegner = [g];
    angreiferMax = 1;
    bossPhase = 1;
    heldX = 0;
    spielerUhr = 0;
    effekte = [];
    bossKampf = true;
    bossWut = 0;
    k().stufe = bs;
    bossUhren = {};
    bossWutBis = 0;
    bossSchildBis = 0;
    aussetzen = 0;
    kampfZeit = 0;
    spielerLeben = api.maxLeben();
    seitWelle = 0;
    beuteWelle = 0;
    api.faehigkeiten().kampfStart();
  }

  return {
    schritt(sekunden) {
      if (!gegner.length) welleStellen("voll");
      seitWelle += sekunden;
      let rest = Math.min(sekunden, 20 * api.schlagZeit()); // nie mehr als 20 Schläge auf einmal nachholen
      while (rest > 1e-9) {
        const dt = Math.min(0.1, rest);
        rest -= dt;
        zeitschritt(dt);
      }
    },
    bossStarten,
    // Farmen (Harry 23.12.2026): höchstes erreichtes Level dieses Zeitalters und freie Wahl darunter.
    weit: () => (k().bossWartet ? w().maxStufe : Math.max(k().weit || 1, Math.min(w().maxStufe, k().stufe))),
    levelWaehlen(n) {
      if (bossKampf || kosmos) return false;
      k().weit = this.weit();
      k().stufe = Math.min(k().weit, Math.max(1, Math.round(n)));
      k().welle = 1;
      this.neuStarten();
      return true;
    },
    neuStarten() {
      dg = null; // Zeitreise oder Zeitalter-Wechsel: der Dungeon ist vorbei, der Schlüssel bleibt
      globalThis.document?.getElementById("dungeon-leiste")?.remove();
      effekte = [];
      aussetzen = 0;
      api.faehigkeiten().kampfStart(); // nicht bei jeder Welle, sonst lädt bei kurzen Wellen keine Fähigkeit auf
      takt = 0;
      heldX = 0;
      welleStellen("voll");
    },
    // Nur Abfrage, ob gerade ein Boss-Kampf läuft. zustand() verbraucht die Effekte (Schüsse, Hiebe)
    // und darf deshalb nur vom Zeichnen aufgerufen werden, sonst fehlen Pfeile und Schläge.
    istBoss: () => bossKampf,
    istKosmos: () => kosmos,
    imDungeon: () => (dg ? { nummer: dg.nummer, kammer: dg.kammer, waechter: dg.kammer === KAMMERN.length } : null),
    // werte: { nummer, leben, schaden }, ende(sieg). Die normale Welle beginnt danach auf demselben Level neu.
    dungeon(werte, ende) {
      if (dg || bossKampf || kosmos) return false;
      dg = { ...werte, ende, kammer: 1 };
      api.faehigkeiten().kampfStart();
      spielerLeben = api.maxLeben();
      takt = 0;
      kammerStellen();
      return true;
    },
    dungeonVerlassen: () => dg && dungeonEnde(null), // null = selbst verlassen
    kosmosStand: () => ({ ...ks(), mult: kosmosMult(ks().welle), naechsteMult: kosmosMult(ks().welle + 1), art: kosmosArt(ks().welle) }),
    // an = true: Kosmos betreten (ab der gespeicherten Welle), false: zurück zum normalen Kampf.
    kosmos(an) {
      an = !!an;
      if (an === kosmos || (an && (bossKampf || dg))) return;
      kosmos = an;
      api.faehigkeiten().kampfStart();
      takt = 0;
      heldX = 0;
      welleStellen("voll");
    },
    // nurLesen: für Messungen, die Effekte bleiben für das Zeichnen liegen.
    zustand(nurLesen) {
      if (!gegner.length) welleStellen("voll");
      const max = api.maxLeben();
      return {
        gegner,
        ereignis,
        marken: gegner.flatMap((g, i) => (marken.has(g) && g.leben > 0 ? [i] : [])),
        ziel: naechster(),
        effekte: nurLesen ? [] : effekte.splice(0),
        boss: bossKampf,
        kosmos: kosmos ? { welle: ks().welle, beste: ks().beste || 0, mult: kosmosMult(ks().welle), art: kosmosArt(ks().welle), lebend: lebende().length, gesamt: gegner.length } : null,
        bossPhase,
        bossRest: bossKampf ? Math.max(0, api.bossRegeln().sekunden - kampfZeit) : 0,
        bossWut,
        elite: !bossKampf && elite(k().stufe) > 0,
        bossWartet: !bossKampf && !kosmos && !!k().bossWartet && k().stufe >= w().maxStufe,
        stufe: k().stufe,
        haelt: !bossKampf && !kosmos && !!k().halten, // „Hier bleiben“ ist an
        gesamt: gegner.length,
        lebend: lebende().length,
        heldX,
        heldLaeuft,
        heldArt: heldArtJetzt || api.kampfWerte().art,
        ladung: Math.min(1, spielerUhr / (api.schlagZeit() / (1 + api.tempo()))),
        spielerLeben: Math.min(max, Math.max(0, spielerLeben)),
        maxLeben: max,
        traenkeDabei: bossKampf ? traenkeDabei : null,
        muni: muni === null ? api.kampfWerte().magazin : muni,
        magazin: api.kampfWerte().magazin,
        nachladen: nachladen > 0 ? 1 - nachladen / Math.max(0.01, api.kampfWerte().nachladen) : 0,
      };
    },
  };
}
