// Automatischer Kampf: Jedes Zeitalter hat 100 Stufen, jede Stufe 10 Ebenen (intern „Welle“), Ebene n hat n Gegner.
// Harry 29.11.2026: dazu wächst die Horde mit der Stufe bis 100 Gegner (Stufe × Ebene / 10), sie laufen auf den Helden zu.
// Alle 5 Stufen ist die letzte Ebene 5 Elite-Gegner, alle 10 Stufen ein Zwischen-Boss (Harry 16.11.2026).
// Je höher die Stufe, desto stärkere Gegner. Boss per Knopf (mit Aufstiegs-Bedingungen).
// Verlieren kostet nichts, aber die Stufe beginnt wieder bei Ebene 1.
// Ablauf (Harry 16.11.2026): Gegner laufen von rechts heran. Der Held trägt EINE Waffe:
// Nahkämpfer laufen den Gegnern entgegen und schlagen zu, Fernkämpfer bleiben stehen und schießen.
// Jeder Gegner ist entweder Nahkämpfer (läuft heran, schlägt) oder Fernkämpfer (bleibt auf Abstand, schießt), nie beides.
// x = Ort auf dem Weg: 0 = Startplatz des Helden, 1 = rechter Rand. heldX = wo der Held gerade steht.

export function kampfSystem(api) {
  let gegner = []; // aktuelle Welle
  let bossKampf = false;
  let spielerLeben = 0;
  let takt = 0;
  let seitWelle = 0;
  let beuteWelle = 0;
  let siegeWelle = { schwach: 0, normal: 0, elite: 0, xp: 0 }; // für die Offline-Beute
  let traenkeDabei = 0;
  // Boss-Fähigkeiten (lösen automatisch aus, im Kampf als Hinweis sichtbar) und Tier-Angriff.
  let bossUhren = {};
  let bossWutBis = 0;
  let bossSchildBis = 0;
  let bossPhase = 1;
  let aussetzen = 0;
  let kampfZeit = 0;
  let tierUhr = 0;
  let spielerUhr = 0;
  const prestige = (art) => {
    const z = api.zeitreisen ? api.zeitreisen() : 0;
    const f = (api.einstellungen().zeitreise || {})[art === "gegner" ? "gegnerJeReise" : "geldJeReise"] || 1;
    return Math.pow(f, z);
  };
  let welleMaxLeben = 0; // höchstes Leben eines Gegners der aktuellen Ebene (für das Überspringen von Stufen)
  let stufeBeute = 0; // Geld und Erfahrung der laufenden Stufe: übersprungene Stufen zahlen das aus
  let stufeXp = 0;
  let heldX = 0;
  let heldLaeuft = false;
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
    const mL = (ek.gegnerLebenFaktor || 1) * ((st && (boss && st.bossLeben ? st.bossLeben[za] : st.leben && st.leben[za])) || 1), mS = (ek.gegnerSchadenFaktor || 1) * ((st && st.schaden && st.schaden[za]) || 1);
    return {
      boss,
      typ,
      art, // "nah" oder "fern"
      x,
      halt, // hier bleibt der Gegner stehen und greift an
      uhr: 0,
      name: vorlage.name[api.seitenName()] || vorlage.name.gut,
      // Prestige (Harry 1.12.2026): jede Zeitreise macht Gegner stärker und bringt mehr Geld (Faktoren in einstellungen.zeitreise).
      leben: vorlage.leben * faktor * prestige("gegner") * mL,
      maxLeben: vorlage.leben * faktor * prestige("gegner") * mL,
      schaden: vorlage.schaden * faktor * prestige("gegner") * mS,
      beute: vorlage.beute * beuteFaktor * prestige("geld"),
      xp: vorlage.xp * beuteFaktor,
      naechstesZeitalter: vorlage.naechstesZeitalter,
      endboss: !!vorlage.endboss,
      faehigkeiten: vorlage.faehigkeiten || [],
    };
  }

  // Ebene n hat n Gegner.
  const anzahl = (stufe, welle) => Math.max(1, Math.min(w().maxGegner, welle));
  // Harry 29.11.2026: Je näher Stufe 100, desto mehr Gegner, am Ende 100. Stufe × Ebene / 10 (Stufe 1–10 wie bisher).
  const horde = (stufe, welle, alt) => Math.min(w().hordeMax || 100, Math.max(alt, Math.ceil((stufe * welle) / 10)));
  let angreiferMax = 1; // so viele Gegner greifen höchstens zugleich an (wie viele es vor der Horde auf der Ebene waren)

  // Was auf der aktuellen Ebene kommt: "zwischen" (Zwischen-Boss), "elite" (5 Elite-Gegner) oder "" (normal).
  function besondere(s, nr) {
    const c = w();
    if (nr !== c.proStufe) return "";
    if (c.zwischenBossAlle && s % c.zwischenBossAlle === 0 && s < (c.maxStufe || 1e9)) return "zwischen";
    if (c.eliteAlleStufen && s % c.eliteAlleStufen === 0) return "elite";
    return "";
  }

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
    welleMaxLeben = 0;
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

  function welleStellen(heilen) {
    if (kosmos) {
      kosmosWelle();
      spielerUhr = 0;
      heldX = 0;
      effekte = [];
      bossKampf = false;
      const max = api.maxLeben();
      spielerLeben = heilen === "voll" ? max : Math.min(max, spielerLeben + max * (kc().heilung ?? 0.25));
      seitWelle = 0;
      beuteWelle = 0;
      siegeWelle = { schwach: 0, normal: 0, elite: 0, xp: 0 };
      api.faehigkeiten().kampfStart();
      return;
    }
    const d = api.gegnerDaten();
    const c = w();
    if (c.maxStufe && k().stufe > c.maxStufe) k().stufe = c.maxStufe; // alte Spielstände: höchstens Stufe 100
    const s = k().stufe;
    const nr = k().welle;
    const art0 = besondere(s, nr);
    const alt = art0 === "zwischen" ? 1 : art0 === "elite" ? c.eliteAnzahl || 5 : anzahl(s, nr);
    // Harry 29.11.2026: Elite wächst bis höchstens 10 (Stufe 100), jeder Elite-Gegner bleibt voll stark.
    const eliteN = Math.min(c.eliteMax || alt, Math.max(alt, Math.ceil(s / 10)));
    const n = art0 === "elite" ? eliteN : art0 || !w().hordeMax ? alt : horde(s, nr, alt);
    // Die Horde hat zusammen so viel Leben wie die alte Ebene; Beute je Gegner bleibt. Elite nicht geteilt.
    const anteil = art0 === "elite" ? 1 : alt / n;
    angreiferMax = n; // Fehlerliste BAL-004 (Harry 3.12.2026): die ganze Gruppe greift gemeinsam an
    const zeitalterNr = api.zeitalterNummer ? api.zeitalterNummer() : 1;
    const faktor = Math.pow(c.staerkeFaktor, s - 1);
    const beuteFaktor = Math.pow(c.beuteFaktor, s - 1);
    gegner = [];
    welleMaxLeben = 0;
    const l = api.lauf();
    let nahe = 0;
    for (let i = 0; i < n; i++) {
      let typ = s < 3 ? "schwach" : i % 2 ? "normal" : "schwach";
      if (art0) typ = "elite";
      // Jeder dritte Gegner ist ein Fernkämpfer; Elite kämpft immer nah.
      // Harry 25.11.2026 (FINAL Nr. 10): Kein Fernkampf mehr.
      // Harry 29.11.2026: Gegner laufen wieder von rechts auf den Helden zu; nur der Anführer steht (wie der Boss).
      const steht = Number.isFinite(l.stehenAb) && art0 === "zwischen";
      // Zauberer (Gemini 3.12.2026): ab Stufe zaubererAb jeder zaubererAlle-te Gegner bleibt auf Abstand und zaubert.
      const zauberer = !art0 && l.zaubererAlle > 0 && s >= (l.zaubererAb || 1) && i % l.zaubererAlle === l.zaubererAlle - 1;
      const art = zauberer ? "fern" : "nah";
      const halt = art0 === "zwischen" ? l.bossHalt : l.nahHalt + l.nahAbstand * nahe++;
      const startX = steht ? l.stehenAb + (l.bossExtra || 0) : startOrt(l, i);
      const g = machGegner(d.typen[typ], typ, faktor, beuteFaktor, false, art, startX, halt);
      g.sorte = i; // welches Gegner-Bild (Version 51: 5 Bilder je Zeitalter)
      g.spur = art0 === "zwischen" ? 0 : i % spuren(l);
      g.steht = steht;
      // Harry 29.11.2026: In Zeitalter n kommen Gegner aus den Zeitaltern 1 bis n (nur das Bild, die Stärke ist die von n).
      g.bild = 1 + Math.floor(Math.random() * zeitalterNr);
      if (anteil < 1) {
        g.leben *= anteil;
        g.maxLeben *= anteil;
        g.schaden *= anteil; // Fehlerliste BAL-004 (3.12.2026): alle greifen zugleich an, dafür teilt sich auch der Schaden
      }
      if (art0 === "zwischen") {
        // Zwischen-Boss: ein Anführer, viel mehr Leben und Schaden, mehr Beute.
        const z = c.zwischenBoss || { leben: 6, schaden: 1.5, beute: 10 };
        g.zwischen = true;
        g.name = "Anführer " + g.name;
        g.leben *= z.leben;
        g.maxLeben *= z.leben;
        g.schaden *= z.schaden;
        g.beute *= z.beute;
        g.xp *= z.beute;
      }
      gegner.push(g);
      welleMaxLeben = Math.max(welleMaxLeben, g.maxLeben / anteil);
    }
    spielerUhr = 0;
    heldX = 0; // jede Welle beginnt am Startplatz: Held und Gegner laufen neu aufeinander zu
    effekte = [];
    bossKampf = false;
    const max = api.maxLeben();
    if (heilen === "voll") spielerLeben = max;
    else spielerLeben = Math.min(max, spielerLeben + max * c.heilungZwischen);
    seitWelle = 0;
    beuteWelle = 0;
    siegeWelle = { schwach: 0, normal: 0, elite: 0, xp: 0 };
    api.faehigkeiten().kampfStart();
  }

  const lebende = () => gegner.filter((g) => g.leben > 0);

  function besiegt(g) {
    api.gutschreiben(g.beute);
    api.xpGeben(g.xp);
    beuteWelle += g.beute;
    stufeBeute += g.beute;
    stufeXp += g.xp;
    if (!g.boss && siegeWelle[g.typ] !== undefined) siegeWelle[g.typ] += 1;
    if (!g.boss) siegeWelle.xp += g.xp;
    api.ereignis("sieg", g);
  }

  // Harry 17.11.2026: Ist der Held viel stärker als die Gegner, überspringt er Stufen. Er springt aber nie direkt auf
  // Stufe 100 (nur Schritt für Schritt) und nie über den nächsten Anführer (alle 10 Stufen) hinweg.
  function sprung(stufe) {
    const u = api.ueberspringen ? api.ueberspringen() : null;
    if (!u || !(welleMaxLeben > 0)) return 0;
    const schlag = api.schaden() * api.faehigkeiten().schadenFaktor();
    const verhaeltnis = schlag / welleMaxLeben;
    if (verhaeltnis < u.abFaktor) return 0;
    let n = Math.min(u.maxSprung, Math.floor(verhaeltnis / u.abFaktor));
    const c = w();
    const naechsterAnfuehrer = c.zwischenBossAlle ? (Math.floor(stufe / c.zwischenBossAlle) + 1) * c.zwischenBossAlle : 1e9;
    const grenze = Math.min(u.hoechsteStufe, naechsterAnfuehrer);
    // Nächste Stufe ist ohnehin schon der Anführer oder die 100: dann kein Sprung.
    if (stufe + 1 >= grenze) return 0;
    n = Math.min(n, grenze - (stufe + 1));
    return Math.max(0, n);
  }

  function welleGeschafft() {
    if (bossKampf) {
      const boss = gegner[0];
      bossKampf = false;
      api.ereignis("bossSieg", boss);
      welleStellen("voll");
      return;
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
    k().welle += 1;
    if (k().welle > w().proStufe) {
      k().welle = 1;
      // Auf Stufe 100 bleibt man stehen; weiter geht es nur über den Zeitalter-Boss.
      if (!w().maxStufe || k().stufe < w().maxStufe) {
        const vorher = k().stufe;
        const n = sprung(vorher);
        k().stufe += 1 + n;
        if (n > 0) {
          // Belohnung fürs Überspringen (Harry 17.11.2026): jede übersprungene Stufe zahlt Geld, Erfahrung und Beute wie die eben gespielte.
          api.gutschreiben(stufeBeute * n);
          api.xpGeben(stufeXp * n);
          api.ereignis("sprung", { n, stufe: vorher });
          api.hinweis("Stufen übersprungen: " + vorher + " → " + k().stufe + " (Belohnung ×" + (n + 1) + ")");
        }
      }
      stufeBeute = 0;
      stufeXp = 0;
      welleStellen("voll");
    } else {
      welleStellen("teil");
    }
  }

  // Fehlerliste SPR-008 (Harry 3.12.2026): Der Held stirbt sichtbar. Kurze Pause, dann geht es weiter.
  let todPause = 0;
  function niederlage() {
    todPause = 1.4;
    heldTod();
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
    if (bossKampf) api.ereignis("bossNiederlage", gegner[0]);
    k().welle = 1;
    welleStellen("voll");
    heldTod();
  }
  // nach welleStellen erneut merken, falls die Welle die Effekte geleert hat
  function heldTod() {
    if (!effekte.some((e) => e.art === "heldTod")) effekte.push({ art: "heldTod" });
  }

  const naechster = () => lebende().reduce((a, g) => (!a || g.x < a.x ? g : a), null);
  const merken = (e) => {
    if (effekte.length < 40) effekte.push(e);
  };

  // was: optionaler Name für die Anzeige (z. B. die Art der Fähigkeit). ziel: bestimmter Gegner, sonst der nächste.
  function treffen(menge, wie, ziel, was) {
    ziel = ziel || naechster();
    if (!ziel) return 0;
    const vorher = Math.max(0, ziel.leben);
    ziel.leben -= menge;
    if (wie) merken({ art: wie, i: gegner.indexOf(ziel), was });
    if (ziel.leben <= 0) besiegt(ziel);
    // Balancing Testlauf 2 (3.12.2026): Überschuss-Schaden geht auf den nächsten Gegner über (Horde), nicht bei Bossen.
    const rest = menge - vorher;
    const ek = (api.einstellungen && api.einstellungen().kampf) || {};
    if (rest > 0 && ek.ueberschuss && !bossKampf && !ziel.boss) {
      const weiter = lebende().sort((a, b) => a.x - b.x)[0];
      if (weiter) return vorher + treffen(rest, wie ? "mitSchlag" : "", weiter, "ueberschuss");
    }
    return Math.min(vorher, menge);
  }

  // Ein Angriff des Helden mit seiner Waffe: kritische Treffer, Lebensraub, Zweihänder trifft alle in Reichweite.
  function heldAngriff(art, faktor) {
    const w = api.kampfWerte();
    const ziele = art === "nah" && w.hand === "zweihand" ? lebende().filter((g) => g.x - heldX <= w.zweihandReichweite) : [naechster()];
    const krit = Math.random() < w.krit;
    if (bossKampf && api.bossSchaden) faktor *= 1 + api.bossSchaden(); // Perma-Baum: Bossjäger
    let gemacht = 0;
    ziele.forEach((ziel, n) => {
      // Der Zweihänder trifft die weiteren Gegner nur mit einem Teil des Schadens.
      const anteil = n === 0 ? 1 : w.zweihandNebenschaden;
      gemacht += treffen(api.schaden() * faktor * anteil * (krit ? 2 + (w.kritSchaden || 0) : 1), n === 0 ? (art === "nah" ? "schlag" : "schuss") : "mitSchlag", ziel, krit ? "krit" : "");
    });
    // Fernkampf-Ast (3.12.2026): Durchschlag, Abpraller, Mehrfachschuss und Explosiv.
    const kf = krit ? 2 + (w.kritSchaden || 0) : 1;
    const andere = () => lebende().filter((g) => !ziele.includes(g)).sort((a, b) => a.x - b.x);
    if (w.durchschlag > 0 && andere()[0]) gemacht += treffen(api.schaden() * faktor * w.durchschlag * kf, "mitSchlag", andere()[0], "durchschlag");
    if (w.abpraller > 0 && Math.random() < w.abpraller) {
      const rest = andere();
      if (rest.length) gemacht += treffen(api.schaden() * faktor * 0.5 * kf, "mitSchlag", rest[Math.floor(Math.random() * rest.length)], "abpraller");
    }
    if (w.mehrfach > 0 && Math.random() < w.mehrfach) {
      const z2 = andere()[0] || naechster();
      if (z2) gemacht += treffen(api.schaden() * faktor * kf, "mitSchlag", z2, "mehrfach");
    }
    // Passiver Flächenschaden: alle anderen Gegner bekommen einen Teil des Schadens, egal ob nah oder fern.
    const flaeche = Math.min(1, api.faehigkeiten().flaeche(art) + (w.explosiv || 0));
    if (flaeche > 0)
      for (const g of lebende().slice())
        if (!ziele.includes(g)) gemacht += treffen(api.schaden() * faktor * flaeche * (krit ? 2 + (w.kritSchaden || 0) : 1), "mitSchlag", g, "flaeche");
    if (w.raub > 0 && gemacht > 0) spielerLeben = Math.min(api.maxLeben(), spielerLeben + gemacht * w.raub);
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
    heldLaeuft = Math.abs(heldX - altX) > 1e-6;
    // Gegner: Nahkämpfer laufen bis vor den Helden, Fernkämpfer bleiben auf Abstand stehen.
    // Nahkämpfer rücken auf: Fällt der vordere, nimmt der nächste seinen Platz ein (sonst käme der Held nie an ihn heran).
    const naheReihe = lebende().filter((g) => g.art !== "fern").sort((a, b) => a.x - b.x);
    const ferneReihe = lebende().filter((g) => g.art === "fern").sort((a, b) => a.x - b.x);
    for (const g of lebende()) {
      // Gruppe: jede Spur ist eine eigene Reihe; der Platz zählt nur innerhalb der Spur.
      const platz = fern && l.gleichzeitig ? naheReihe.filter((x) => (x.spur || 0) === (g.spur || 0)).indexOf(g) : naheReihe.indexOf(g);
      const versatz = fern && l.gleichzeitig ? (g.spur || 0) * (l.spurVersatz || 0) : 0;
      const halt =
        g.art === "fern"
          ? l.fernHalt + l.fernAbstand * ferneReihe.indexOf(g)
          : heldX + (g.boss || g.zwischen ? (fern ? Math.max(g.halt, reichweite(g)) : g.halt) : (fern ? l.nahReichweite : l.nahHalt) + l.nahAbstand * platz + versatz);
      g.laeuft = (fern || !g.steht) && g.x > halt + 1e-6;
      if (g.laeuft) g.x = Math.max(halt, g.x - l.tempo * dt);
    }
    if (bossKampf && gegner[0] && gegner[0].leben > 0) bossZug(dt);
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
    const fae = api.faehigkeiten();
    fae.schritt(dt, {
      treffen: (m, was) => treffen(m, "zauber", null, was),
      heilen: (anteil, was, id) => {
        const max = api.maxLeben();
        spielerLeben = Math.min(max, spielerLeben + max * anteil);
        merken({ art: "heldZauber", was, id });
      },
      zeigen: (was, id) => merken({ art: "heldZauber", was, id }),
    });
    if (!lebende().length) return welleGeschafft(), true;
    // Held: Reittier und Ausrüstung machen ihn schneller. Die Uhr läuft immer, zugeschlagen wird nur in Reichweite.
    const abstand = schlag / (1 + api.tempo());
    const ziel = naechster();
    const inReichweite = !fern ? ziel.x - heldX <= reichweite(ziel) + 0.005 : ziel.x <= 1.02;
    // Munitionskiste (Fehlerliste BAL-011, Harry 3.12.2026): nach dem letzten Schuss wird nachgeladen.
    if (muni === null || muni > w.magazin) muni = w.magazin;
    if (nachladen > 0) {
      nachladen -= dt;
      spielerUhr = 0;
      if (nachladen <= 0) {
        nachladen = 0;
        muni = w.magazin;
      }
    } else {
      spielerUhr = Math.min(abstand, spielerUhr + dt);
      if (spielerUhr >= abstand && inReichweite) {
        spielerUhr = 0;
        if (aussetzen > 0) aussetzen -= 1;
        else {
          heldAngriff(heldArtJetzt, fae.schadenFaktor() * schild());
          muni -= 1;
          if (muni <= 0 && w.nachladen > 0) {
            nachladen = w.nachladen;
            merken({ art: "nachladen" });
          } else if (muni <= 0) muni = w.magazin;
        }
      }
    }
    if (!lebende().length) return welleGeschafft(), true;
    const wut = kampfZeit < bossWutBis ? 1 + (gegner[0].faehigkeiten.find((f) => f.art === "wut") || { wert: 0 }).wert : 1;
    // Nur die vorderen Gegner greifen an (so viele wie früher auf der Ebene), die übrigen warten in der Reihe.
    const vorne = lebende().sort((a, b) => a.x - b.x).slice(0, angreiferMax);
    for (const g of vorne) {
      if (g.laeuft || g.x > 1.02) continue; // noch unterwegs oder außerhalb des Bildes
      g.uhr += dt * (1 - (w.kaelte || 0)); // Kälte-Munition: Gegner schlagen langsamer
      if (g.uhr < schlag) continue;
      g.uhr -= schlag;
      g.schlaege = (g.schlaege || 0) + 1; // für die Bewegung: Treffer wechseln zwischen vorderer und hinterer Kralle
      const i = gegner.indexOf(g);
      merken({ art: g.art === "fern" ? "gegnerSchuss" : "gegnerSchlag", i });
      // Block und Ausweichen wehren den Treffer ganz ab.
      if (Math.random() < w.block) merken({ art: "block" });
      else if (Math.random() < w.ausweichen) merken({ art: "ausweichen" });
      else spielerLeben -= g.schaden * fae.schutzFaktor() * (api.schutz ? api.schutz() : 1) * (g.boss ? wut * phaseRegel().schaden : 1);
    }
    // Erholung (Upgrade): ein kleiner Teil des Lebens kommt jede Sekunde zurück.
    if (w.regeneration > 0 && spielerLeben > 0) spielerLeben = Math.min(api.maxLeben(), spielerLeben + api.maxLeben() * w.regeneration * dt);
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
    bossStarten() {
      const boss = api.gegnerDaten().boss;
      if (!boss || bossKampf) return;
      kosmos = false; // der Zeitalter-Boss beendet den Kosmos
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
      bossUhren = {};
      bossWutBis = 0;
      bossSchildBis = 0;
      aussetzen = 0;
      kampfZeit = 0;
      spielerLeben = api.maxLeben();
      seitWelle = 0;
      beuteWelle = 0;
      api.faehigkeiten().kampfStart();
    },
    neuStarten() {
      takt = 0;
      heldX = 0;
      welleStellen("voll");
    },
    // Nur Abfrage, ob gerade ein Boss-Kampf läuft. zustand() verbraucht die Effekte (Schüsse, Hiebe)
    // und darf deshalb nur vom Zeichnen aufgerufen werden, sonst fehlen Pfeile und Schläge.
    istBoss: () => bossKampf,
    istKosmos: () => kosmos,
    kosmosStand: () => ({ ...ks(), mult: kosmosMult(ks().welle), naechsteMult: kosmosMult(ks().welle + 1), art: kosmosArt(ks().welle) }),
    // an = true: Kosmos betreten (ab der gespeicherten Welle), false: zurück zum normalen Kampf.
    kosmos(an) {
      an = !!an;
      if (an === kosmos || (an && bossKampf)) return;
      kosmos = an;
      takt = 0;
      heldX = 0;
      welleStellen("voll");
    },
    zustand() {
      if (!gegner.length) welleStellen("voll");
      const max = api.maxLeben();
      return {
        gegner,
        effekte: effekte.splice(0),
        boss: bossKampf,
        kosmos: kosmos ? { welle: ks().welle, beste: ks().beste || 0, mult: kosmosMult(ks().welle), art: kosmosArt(ks().welle), lebend: lebende().length, gesamt: gegner.length } : null,
        bossPhase,
        besondere: bossKampf ? "" : besondere(k().stufe, k().welle),
        maxStufe: w().maxStufe || 0,
        stufe: k().stufe,
        welle: k().welle,
        wellenProStufe: w().proStufe,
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
