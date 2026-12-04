// Fernwaffen am Helden (Grafik-Chat, von Harry am 2.12.2026 freigegeben, Vorschau „Waffen mit Rüstung“ Version 5).
// Bilder in bilder/fern/ (verkleinert, Haltepunkte bleiben in Pixeln der Original-Bilder, Maße in ORIG).
// Regeln von Harry: Gewehre mit zwei Händen, Einhand-Waffen doppelt (eine je Hand). Die Waffe liegt immer VOR der
// Faust, die sie hält. Reihenfolge: hintere Faust, Held, Waffe, vordere Faust. Fäuste = Handschuhe des Zeitalters.
// Zeitalter 1, 3 und 6 haben noch keine Fernwaffe (Bilder kommen noch), dort bleibt das Schwert.
//
// Umrechnung: Die Vorlagen zeichnen den Helden „Held-ohne-Haende.png“ (465 x 753, Kopf oben y≈38, Sohle y≈705,
// Mitte x≈258) auf 255 Bühnen-Pixel Bildhöhe. Im Spiel ist der Held 1534 lokale Einheiten groß
// (Kopf 179, Fuß 1713, Mitte 964). Also 1 Held-Pixel = 2,3 lokal, 1 Bühnen-Pixel = 6,79 lokal.
// Alle Punkte hier sind im Rahmen von held.js nach translate(0, -115) (Fuß bei y = 1828).

const K = 2.3; // lokal je Held-Pixel
const ST = K / (255 / 753); // lokal je Bühnen-Pixel (6,79)
const P65 = K / 0.65; // lokal je Bühnen-Pixel in der Pistolen-Vorlage (Maßstab 0,65)
const H = (x, y) => ({ x: 964 + (x - 258) * K, y: 1828 + (y - 705) * K });
export const BODEN = 1828;

const ORIG = {
  "z2-haengend": [197, 1067], "z2-gestreckt": [1072, 316], "z2-stein": [225, 159],
  "z4-bogen-ruhe": [184, 983], "z4-bogen-gespannt": [550, 950], "z4-pfeil": [650, 91],
  "z4-zwille-ruhe": [510, 806], "z4-zwille-gespannt": [824, 806], "z4-stein": [271, 243],
  "z5-gespannt": [1179, 560], "z5-entspannt": [1214, 561], "z5-bolzen": [840, 134],
  "z7-pistole": [1569, 818], "z7-muskete": [2373, 508], "z8-donnerbuechse": [1653, 727],
  "z9-repetiergewehr": [1959, 469], "z10-gatling": [1826, 884], "z10-dreibein": [1202, 1145],
  "z11-sturmgewehr": [2311, 715], "z11-huelse": [469, 142], "z12-plasmagewehr": [1469, 612],
  // Grafik-Chat 4.12.2026: eigene Fernwaffen für Zeitalter 1, 3 und 6
  "z1-speerschleuder": [1622, 241], "z1-speer": [1995, 213],
  "z3-kompositbogen-ruhe": [325, 1332], "z3-kompositbogen-gespannt": [558, 1331], "z3-pfeil": [742, 129],
  "z6-armbrust-gespannt": [1238, 594], "z6-armbrust-entspannt": [1205, 575], "z6-bolzen": [693, 127],
};

// Je Zeitalter die Fernwaffe(n). Bei zwei Waffen (Zeitalter 4 und 7) entscheidet die Vorlage des Stücks (item in data/waffen.json).
export const FERN = {
  // Zeitalter 1, 3 und 6: eigene Gemini-Bilder (Grafik-Chat 4.12.2026). Die Kennungen bleiben, damit Spielstände passen.
  // Speerschleuder wie die Balliste: der Speer liegt auf und fliegt beim Wurf los.
  1: [{ id: "z1-schleuder", name: "Speerschleuder", typ: "gewehr", icon: "icon-z1", bilder: ["z1-speerschleuder", "z1-speerschleuder", "z1-speer"],
    faust: H(322, 464), griff: [250, 135], stuetze: [700, 110], muendung: [1600, 135], laenge: 170 * ST,
    bolzen: { auf: [380, 92], laenge: 190 * ST, tempo: 1100 * ST, nachladen: 0.9 }, kick: 8 * ST, neigung: 0.05, abklingen: 6, blitz: 0 }],
  3: [{ id: "z3-bogen", name: "Kompositbogen", typ: "bogen", icon: "icon-z3", bilder: ["z3-kompositbogen-ruhe", "z3-kompositbogen-gespannt", "z3-pfeil"],
    griff: H(440, 420), hoehe: 200 * ST, ruhe: { g: [240, 665], n: [22, 665] }, gespannt: { g: [470, 665], n: [12, 665] }, pfeilNocke: [8, 64], tempo: 1500 * ST }],
  6: [{ id: "z6-armbrust", name: "Armbrust", typ: "gewehr", icon: "icon-z6", bilder: ["z6-armbrust-gespannt", "z6-armbrust-entspannt", "z6-bolzen"],
    faust: H(322, 464), griff: [400, 330], stuetze: [800, 330], muendung: [1120, 245], laenge: 150 * ST,
    bolzen: { auf: [470, 238], laenge: 110 * ST, tempo: 1250 * ST, nachladen: 0.9 }, kick: 10 * ST, neigung: 0.05, abklingen: 6, blitz: 0 }],
  2: [{ id: "schleuder", name: "Steinschleuder", typ: "schleuder", icon: "z2-gestreckt", bilder: ["z2-haengend", "z2-gestreckt", "z2-stein"] }],
  4: [
    { id: "bogen", item: "xiphos", name: "Bogen", typ: "bogen", icon: "z4-bogen-ruhe", bilder: ["z4-bogen-ruhe", "z4-bogen-gespannt", "z4-pfeil"],
      griff: H(440, 420), hoehe: 200 * ST, ruhe: { g: [137, 487], n: [12, 487] }, gespannt: { g: [494, 475], n: [6, 475] }, pfeilNocke: [6, 46], tempo: 1500 * ST },
    { id: "zwille", item: "zwille", name: "Zwille", typ: "zwille", icon: "z4-zwille-ruhe", bilder: ["z4-zwille-ruhe", "z4-zwille-gespannt", "z4-stein"],
      griff: H(430, 470), hoehe: 115 * ST, ruhe: { g: [350, 600], n: [110, 550] }, gespannt: { g: [680, 600], n: [110, 436] }, stein: 17 * ST, tempo: 1100 * ST },
  ],
  5: [{ id: "balliste", name: "Hand-Balliste", typ: "gewehr", icon: "z5-gespannt", bilder: ["z5-gespannt", "z5-entspannt", "z5-bolzen"],
    faust: H(322, 464), griff: [270, 309], stuetze: [650, 350], muendung: [1173, 250], laenge: 150 * ST,
    bolzen: { auf: [451, 234], laenge: 120 * ST, tempo: 1250 * ST, nachladen: 0.9 }, kick: 10 * ST, neigung: 0.05, abklingen: 6, blitz: 0 }],
  7: [
    { id: "pistole", item: "banken-w0", name: "Radschloss-Pistolen", typ: "pistolen", icon: "icon-z7-pistole", bilder: ["z7-pistole"],
      breite: 330 * K, griff: [0.19, 0.62], muendung: [0.99, 0.26], pfanne: [0.46, 0.17], blitzBreit: 1 },
    { id: "muskete", item: "banken-w1", name: "Muskete", typ: "gewehr", icon: "icon-z7-muskete", bilder: ["z7-muskete"],
      faust: H(242, 444), griff: [558, 249], stuetze: [1330, 205], muendung: [2361, 112], laenge: 200 * ST,
      kick: 18 * ST, neigung: 0.045, abklingen: 6.5, blitz: 0.16, rauch: 26, pfanne: [925, 119], nachladen: 1.75, senken: 7 * ST },
  ],
  8: [{ id: "donnerbuechse", name: "Donnerbüchsen", typ: "pistolen", icon: "icon-z8", bilder: ["z8-donnerbuechse"],
    breite: 380 * K, griff: [0.13, 0.59], muendung: [0.965, 0.34], pfanne: [0.4, 0.25], blitzBreit: 2.2 }],
  9: [{ id: "repetiergewehr", name: "Repetiergewehr", typ: "gewehr", icon: "icon-z9", bilder: ["z9-repetiergewehr"],
    faust: H(242, 444), griff: [607, 206], stuetze: [1273, 118], muendung: [1949, 63], laenge: 175 * ST,
    kick: 18 * ST, neigung: 0.045, abklingen: 7.5, blitz: 0.12, rauch: 14, nachladen: 0.7, senken: 5 * ST, huelse: { an: [921, 47], nach: 0.28 } }],
  10: [{ id: "gatling", name: "Gatling", typ: "gatling", icon: "icon-z10", bilder: ["z10-gatling", "z10-dreibein"],
    faust: H(322, 464), griff: [110, 530], kurbel: [470, 690], muendung: [1808, 493], laeufe: [995, 365, 1780, 603], halter: [820, 470],
    auswurf: [640, 650], laenge: 290 * ST, dreibein: { oben: [653, 212], fuss: 1140 } }],
  11: [{ id: "sturmgewehr", name: "Sturmgewehr", typ: "gewehr", icon: "z11-sturmgewehr", bilder: ["z11-sturmgewehr", "z11-huelse"],
    faust: H(322, 464), griff: [681, 348], stuetze: [1483, 215], muendung: [2301, 154], laenge: 165 * ST,
    kick: 8 * ST, neigung: 0.03, abklingen: 14, blitz: 0.06, rauch: 4, stoss: { n: 6, abstand: 0.09 }, leuchtspur: true, huelse: { an: [1109, 96], nach: 0, bild: "z11-huelse" } }],
  12: [{ id: "plasmagewehr", name: "Plasmagewehr", typ: "gewehr", icon: "z12-plasmagewehr", bilder: ["z12-plasmagewehr"],
    faust: H(322, 464), griff: [383, 380], stuetze: [975, 545], muendung: [1465, 150], laenge: 150 * ST,
    kick: 12 * ST, neigung: 0.04, abklingen: 6, blitz: 0.14, plasma: { laden: 0.35, zelle: [203, 161] } }],
};

// Welche Fernwaffe zu Zeitalter nr gehört; item = Kennung der Vorlage des Stücks (bei zwei Waffen je Zeitalter).
export function fernVon(nr, item) {
  const l = FERN[nr];
  return l ? l.find((x) => x.item === item) || l[0] : null;
}

const geladen = {};
function bild(src) {
  return new Promise((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });
}
// Lädt die Bilder einer Fernwaffe. Für die hintere Einhand-Waffe eine um 20 % dunklere Kopie (Vorlage: brightness 0.8).
export function fernBilderLaden(w, version) {
  if (!geladen[w.id])
    geladen[w.id] = Promise.all(w.bilder.map((n) => bild(`bilder/fern/${n}.webp?v=${version}`))).then((b) => {
      if (b.some((x) => !x)) return null;
      const t = {};
      w.bilder.forEach((n, i) => (t[n] = b[i]));
      if (w.typ === "pistolen") {
        const i = b[0], c = document.createElement("canvas");
        c.width = i.naturalWidth;
        c.height = i.naturalHeight;
        const g = c.getContext("2d");
        g.drawImage(i, 0, 0);
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = "rgba(0,0,0,0.2)";
        g.fillRect(0, 0, c.width, c.height);
        t.dunkel = c;
      }
      return t;
    });
  return geladen[w.id];
}

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeIO = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const lerp = (a, b, k) => a + (b - a) * k;

// Ablauf und Zeichnen einer Fernwaffe für einen Helden. Wird je Bild aufgerufen:
//   schritt(t, dt, k)  k = { kampf: Gegner in Reichweite, vor: Sekunden bis zum nächsten Treffer, abstand: Sekunden je Treffer }
//   schuss(t, zielX)   bei jedem Treffer des Helden (zielX = Gegner in lokalen Einheiten)
//   zeichnen: hinten(cx, faust), vorn(cx, faust), effekte(cx). faust(vorn, x, y, drehung) zeichnet den Handschuh.
// Gibt in schritt() eine Verschiebung des Körpers zurück ({x, rot}) für den Rückstoß.
export function fernAnim(w, B) {
  const S = { r: 0, f: 0, nach: 0, schuss: -99, t: 0, zielX: 2800, teile: [], flug: [], huelsen: [], funken: [], stoss: [], laden: 0, geladen: 1, drehen: 0, phase: 0, takt: 0 };
  const P2 = { f: 0, t: -99 }; // zweite Einhand-Waffe
  let lage = null; // berechnete Lage für das Zeichnen
  const O = (n) => ORIG[n];

  // Teilchen
  function rauch(x, y, n, s, dick) {
    for (let i = 0; i < n; i++) {
      const a = -0.55 + (Math.random() - 0.5) * 1.1, v = (dick ? 28 + Math.random() * 115 : 25 + Math.random() * 45) * s;
      S.teile.push({ x: x + (Math.random() - 0.5) * 10 * s, y: y + (Math.random() - 0.5) * 8 * s, vx: Math.cos(a) * v + 20 * s, vy: Math.sin(a) * v - (18 + Math.random() * 24) * s,
        r: (dick ? 12 + Math.random() * 18 : 6 + Math.random() * 7) * s, wachs: (dick ? 24 + Math.random() * 34 : 16) * s, a: dick ? 0.42 + Math.random() * 0.28 : 0.35, leben: 0, max: dick ? 1.1 + Math.random() * 0.85 : 0.6 + Math.random() * 0.4, ton: 165 + Math.floor(Math.random() * 65) });
    }
  }
  function zuendfunke(x, y, s) {
    S.funken.push({ x, y, t0: S.t, s, pfanne: true });
    for (let i = 0; i < 5; i++) S.teile.push({ x, y, vx: (-12 + Math.random() * 24) * s, vy: (-30 - Math.random() * 30) * s, r: (3 + Math.random() * 2) * s, wachs: 10 * s, a: 0.5, leben: 0, max: 0.6 + Math.random() * 0.3, ton: 205 });
  }
  function treffer(y, plasma) {
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * (0.62 + Math.random() * 0.76), v = (90 + Math.random() * 220) * ST;
      S.funken.push({ x: S.zielX, y: y + (Math.random() - 0.5) * 100, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50 * ST, leben: 1, plasma });
    }
  }
  function huelseWerfen(p, bildN) {
    S.huelsen.push({ x: p.x, y: p.y, vx: (-110 - Math.random() * 50) * ST, vy: (-250 - Math.random() * 60) * ST, rot: 0, vr: -14, leben: 0, bild: bildN });
  }

  // Punkt im Original-Bild -> Rahmen, um den Griff gedreht
  const wl = (fx, fy, gx, gy, s, a) => (px, py) => {
    const dx = (px - gx) * s, dy = (py - gy) * s, c = Math.cos(a), si = Math.sin(a);
    return { x: fx + dx * c - dy * si, y: fy + dx * si + dy * c };
  };

  function gewehrSchuss() {
    const L = lage;
    S.r = 1;
    S.f = 1;
    S.nach = w.nachladen || 0;
    if (w.bolzen) {
      S.geladen = 0;
      S.nach = w.bolzen.nachladen;
      const a = L.w2(w.bolzen.auf[0], w.bolzen.auf[1]);
      S.flug.push({ x: a.x, y: a.y, vx: w.bolzen.tempo, vy: -30 * ST, g: 120 * ST, bild: w.bilder[2], bolzen: true, laenge: w.bolzen.laenge });
      return;
    }
    if (w.plasma) {
      S.flug.push({ x: L.m.x, y: L.m.y, vx: 1500 * ST, vy: 0, g: 0, plasma: true });
      return;
    }
    if (w.leuchtspur) S.flug.push({ x: L.m.x, y: L.m.y, vx: 2600 * ST, vy: 0, g: 0, spur: true });
    else treffer(L.m.y, false);
    if (w.rauch) rauch(L.m.x, L.m.y, w.rauch, ST, w.rauch > 10);
    if (w.pfanne) { const p = L.w2(w.pfanne[0], w.pfanne[1]); zuendfunke(p.x, p.y, ST); }
    if (w.huelse) S.huelseNach = w.huelse.nach;
  }

  return {
    w,
    zustand: () => S,
    schuss(t, zielX) {
      if (zielX) S.zielX = zielX;
      S.schuss = t;
      if (!lage) return;
      if (w.typ === "gewehr") {
        if (w.stoss) { S.stoss = []; for (let i = 0; i < w.stoss.n; i++) S.stoss.push(t + i * w.stoss.abstand); }
        else gewehrSchuss();
      } else if (w.typ === "pistolen") {
        S.f = 1;
        S.pt = t;
        const m = lage.m1;
        rauch(m.x, m.y, 12, P65, false);
        zuendfunke(lage.p1.x, lage.p1.y, P65);
        treffer(m.y, false);
        P2.warte = t + Math.min(0.35, (S.abstand || 1) * 0.45);
      } else if (w.typ === "bogen" || w.typ === "zwille") {
        const n = lage.vollNocke;
        if (w.typ === "bogen") S.flug.push({ x: n.x, y: n.y, vx: w.tempo, vy: 0, g: 0, bild: w.bilder[2], pfeil: true });
        else S.flug.push({ x: n.x, y: n.y, vx: w.tempo, vy: -60 * ST, g: 160 * ST, bild: "z4-stein", stein: w.stein, rot: 0, vr: 14 });
      } else if (w.typ === "schleuder") {
        const p = lage.tasche;
        S.flug.push({ x: p.x, y: p.y, vx: 950 * ST, vy: -40 * ST, g: 420 * ST, bild: "z2-stein", stein: 14 * ST, rot: 0, vr: 12 });
      }
    },
    // Rechnet den nächsten Zustand und die Lage aller Teile. Gibt Körper-Verschiebung zurück.
    schritt(t, dt, k, atem) {
      S.t = t;
      S.abstand = k.abstand;
      const zeit = Math.max(0.2, k.abstand || 1);
      // Teilchen bewegen
      for (const p of S.teile) { p.leben += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; }
      S.teile = S.teile.filter((p) => p.leben < p.max);
      for (const s of S.funken) if (!s.pfanne) { s.vy += 420 * ST * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.leben -= dt * 3.2; }
      S.funken = S.funken.filter((s) => (s.pfanne ? t - s.t0 < 0.18 : s.leben > 0));
      for (const h of S.huelsen) {
        h.leben += dt; h.vy += 700 * ST * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt;
        if (h.y > BODEN - 20) { h.y = BODEN - 20; h.vy = -Math.abs(h.vy) * 0.3; h.vx *= 0.6; h.vr *= 0.5; }
      }
      S.huelsen = S.huelsen.filter((h) => h.leben < 1.4);
      for (const f of S.flug) {
        f.x += f.vx * dt; f.vy += (f.g || 0) * dt; f.y += f.vy * dt; if (f.vr) f.rot += f.vr * dt;
        if (!f.weg && f.x >= S.zielX - 60) { f.weg = true; treffer(f.y, !!f.plasma); }
        if (f.y > BODEN) f.weg = true;
      }
      S.flug = S.flug.filter((f) => !f.weg);
      S.r = Math.max(0, S.r - dt * (w.abklingen || 6));
      S.f = Math.max(0, S.f - dt / (w.blitz || 0.09));
      const L = (lage = { atem });
      let koerper = { x: 0, rot: 0 };

      if (w.typ === "gewehr") {
        if (S.nach > 0) { S.nach -= dt; if (S.nach <= 0) { S.nach = 0; S.geladen = 1; } }
        if (w.bolzen && S.nach <= 0) S.geladen = 1;
        if (S.huelseNach != null && w.huelse) { S.huelseNach -= dt; if (S.huelseNach < 0) { S.huelseNach = null; huelseWerfen(lage.ausw || { x: 0, y: 0 }, w.huelse.bild); } }
        // Plasma lädt kurz vor dem Treffer auf
        S.laden = w.plasma && k.kampf ? clamp01(1 - (k.vor || 9) / Math.min(w.plasma.laden, zeit * 0.8)) : 0;
        const kick = -S.r * w.kick, neig = -S.r * w.neigung;
        const dip = w.nachladen && S.nach > 0 ? Math.sin((1 - S.nach / w.nachladen) * Math.PI) * (w.senken || 0) : 0;
        const fx = w.faust.x + kick * 0.85, fy = w.faust.y - S.r * 3 * ST + atem * 1.2 + dip;
        const s = w.laenge / (w.muendung[0] - w.griff[0]), a = neig * 0.75;
        L.s = s; L.a = a; L.fx = fx; L.fy = fy;
        L.w2 = wl(fx, fy, w.griff[0], w.griff[1], s, a);
        L.m = L.w2(w.muendung[0], w.muendung[1]);
        L.h = L.w2(w.stuetze[0], w.stuetze[1]);
        if (w.huelse) L.ausw = L.w2(w.huelse.an[0], w.huelse.an[1]);
        // Feuerstoß: weitere Schüsse im Abstand
        while (S.stoss.length && S.stoss[0] <= t) { S.stoss.shift(); gewehrSchuss(); }
        koerper = { x: kick * 0.5, rot: (neig * 180) / Math.PI };
      } else if (w.typ === "pistolen") {
        const tempo = Math.max(1, 1.34 / (zeit * 0.95));
        const ruck = (t0) => {
          const ft = (t - t0) * tempo;
          if (ft < 0 || ft > 1.34) return { x: 0, y: 0, a: 0 };
          if (ft < 0.14) { const q = Math.sin((ft / 0.14) * Math.PI); return { x: -24 * q * K, y: -6 * q * K, a: -0.26 * q }; }
          if (ft >= 0.59) { const u = Math.min(1, (ft - 0.59) / 0.75), q = Math.sin(u * Math.PI); return { x: -6 * q * K, y: 8 * q * K, a: 0.22 * q }; }
          return { x: 0, y: 0, a: 0 };
        };
        const zweiteLos = P2.warte && t >= P2.warte;
        if (zweiteLos) { P2.warte = 0; P2.t = t; P2.f = 1; }
        P2.f = Math.max(0, P2.f - dt * 11);
        const [iw, ih] = O(w.bilder[0]);
        const bw = w.breite, bh = (bw * ih) / iw;
        const r1 = ruck(S.pt ?? -99), r2 = ruck(P2.t);
        const f1 = H(242, 444), f2 = H(330, 520);
        const lagePistole = (f, r) => {
          const x = f.x + r.x, y = f.y + r.y + atem;
          const zu = (fr) => { const dx = (fr[0] - w.griff[0]) * bw, dy = (fr[1] - w.griff[1]) * bh, c = Math.cos(r.a), si = Math.sin(r.a); return { x: x + dx * c - dy * si, y: y + dx * si + dy * c }; };
          return { x, y, a: r.a, m: zu(w.muendung), p: zu(w.pfanne) };
        };
        L.v = lagePistole(f1, r1);
        L.h = lagePistole(f2, r2);
        L.m1 = L.v.m; L.p1 = L.v.p;
        L.bw = bw; L.bh = bh;
        if (zweiteLos) { rauch(L.h.m.x, L.h.m.y, 12, P65, false); zuendfunke(L.h.p.x, L.h.p.y, P65); treffer(L.h.m.y, false); }
      } else if (w.typ === "gatling") {
        S.drehen = k.kampf ? Math.min(1, S.drehen + dt * 2.8) : Math.max(0, S.drehen - dt * 1.4);
        S.phase += S.drehen * 30 * dt;
        const zittern = S.drehen * (Math.random() - 0.5) * 2.2;
        const kx = (-S.r * 6 - S.drehen * 3) * ST, ky = (-S.r * 1.5 + zittern) * ST, a = -S.r * 0.02 + zittern * 0.003;
        const fx = w.faust.x + kx, fy = w.faust.y + ky + atem * (1 - S.drehen * 0.6);
        const s = w.laenge / (w.muendung[0] - w.griff[0]);
        L.s = s; L.a = a; L.fx = fx; L.fy = fy;
        L.w2 = wl(fx, fy, w.griff[0], w.griff[1], s, a);
        L.m = L.w2(w.muendung[0], w.muendung[1]);
        const kb = L.w2(w.kurbel[0], w.kurbel[1]), cr = 1.5 * ST * S.drehen;
        L.h = { x: kb.x + Math.cos(S.phase) * cr, y: kb.y + Math.sin(S.phase) * cr };
        if (k.kampf && S.drehen > 0.55) {
          S.takt += dt;
          while (S.takt >= 0.085) {
            S.takt -= 0.085;
            S.f = 1; S.r = 1;
            const e = L.w2(w.auswurf[0], w.auswurf[1]);
            if (S.huelsen.length < 30) S.huelsen.push({ x: e.x, y: e.y, vx: (-30 + Math.random() * 70) * ST, vy: (40 + Math.random() * 60) * ST, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 20, leben: 0 });
            for (let i = 0; i < 2; i++) S.teile.push({ x: L.m.x, y: L.m.y + (Math.random() - 0.5) * 8 * ST, vx: (30 + Math.random() * 50) * ST, vy: (-20 - Math.random() * 30) * ST, r: (5 + Math.random() * 6) * ST, wachs: 16 * ST, a: 0.3, leben: 0, max: 0.5 + Math.random() * 0.3, ton: 200 });
            S.flug.push({ x: L.m.x, y: L.m.y + (Math.random() - 0.5) * 30 * ST, vx: 2600 * ST, vy: 0, g: 0, spur: true });
          }
        } else S.takt = 0;
        S.r = Math.max(0, S.r - dt * 14);
        S.f = Math.max(0, S.f - dt * 10);
        koerper = { x: kx * 0.4, rot: 0 };
      } else if (w.typ === "bogen" || w.typ === "zwille") {
        // Spannen 0,22 s und Halten 0,35 s vor dem Treffer, Loslassen beim Treffer (bei schnellem Angriff kürzer).
        const T = { d: 0.22, h: 0.35 }, sk = Math.min(1, (zeit * 0.8) / (T.d + T.h));
        const vor = k.kampf ? k.vor : 99, seit = t - S.schuss;
        let zug = 0;
        if (vor <= T.h * sk) zug = 1;
        else if (vor <= (T.d + T.h) * sk) zug = easeOut(((T.d + T.h) * sk - vor) / (T.d * sk));
        if (seit < 0.3 * sk) zug = 0;
        const aufgelegt = seit > 0.42 * sk;
        const rueck = Math.max(0, 1 - seit / 0.15);
        const atemB = atem * (1 - zug * 0.7);
        const g = { x: w.griff.x - rueck * 4 * ST, y: w.griff.y + atemB };
        const ruheB = w.bilder[0], gespB = w.bilder[1];
        const bs = w.hoehe / O(ruheB)[1];
        const rN = { x: g.x - (w.ruhe.g[0] - w.ruhe.n[0]) * bs, y: g.y - (w.ruhe.g[1] - w.ruhe.n[1]) * bs };
        const fN = { x: g.x - (w.gespannt.g[0] - w.gespannt.n[0]) * bs, y: g.y - (w.gespannt.g[1] - w.gespannt.n[1]) * bs };
        L.g = g; L.bs = bs; L.zug = zug; L.aufgelegt = aufgelegt;
        L.nocke = { x: lerp(rN.x, fN.x, zug), y: lerp(rN.y, fN.y, zug) };
        L.vollNocke = fN;
        L.gespannt = zug > 0.5;
      } else if (w.typ === "schleuder") {
        const T = { spin: 0.6, zur: 0.35 }, sk = Math.min(1, (zeit * 0.85) / T.spin);
        const vor = k.kampf ? k.vor : 99, seit = t - S.schuss;
        let heben = 0, wink = 0, dreht = false, stein = true;
        if (vor <= T.spin * sk && seit > T.zur * sk) {
          const q = clamp01(1 - vor / (T.spin * sk));
          heben = Math.min(1, q / 0.2);
          dreht = true;
          wink = Math.PI / 2 + easeIO(q) * (Math.PI * 3 + 0.25);
        } else if (seit < T.zur * sk) {
          heben = 1 - seit / (T.zur * sk);
          stein = false;
        }
        const f0 = H(420, 440), f1 = H(410, 330);
        L.faust = { x: lerp(f0.x, f1.x, heben), y: lerp(f0.y, f1.y, heben) + atem };
        L.dreht = dreht; L.wink = wink; L.stein = stein;
        L.sc = 0.085 * ST;
        const STR = { l: [32, 39], t: [999, 297] };
        if (dreht) {
          const r = Math.hypot(STR.t[0] - STR.l[0], STR.t[1] - STR.l[1]) * L.sc;
          L.tasche = { x: L.faust.x + Math.cos(wink) * r, y: L.faust.y + Math.sin(wink) * r };
          L.r = r;
        } else {
          L.schwank = Math.sin(t * 2.2) * 0.05 * (1 - heben);
          L.tasche = { x: L.faust.x - Math.sin(L.schwank) * 80 * ST, y: L.faust.y + 80 * ST };
        }
      }
      return koerper;
    },

    // Hintere Faust (und was sie hält, wenn es hinter dem Körper liegt)
    hinten(cx, faust) {
      const L = lage;
      if (!L) return;
      if (w.typ === "gewehr" || w.typ === "gatling") faust(false, L.h.x, L.h.y, L.a);
      else if (w.typ === "pistolen") {
        faust(false, L.h.x, L.h.y, L.h.a * 0.8);
        pistole(cx, L.h, B.dunkel);
      } else if (w.typ === "bogen" || w.typ === "zwille") faust(false, L.g.x, L.g.y, 0);
      else if (w.typ === "schleuder") { const p = H(396, 475); faust(false, p.x, p.y + L.atem, 0); }
    },
    // Waffe und vordere Faust vor dem Körper
    vorn(cx, faust) {
      const L = lage;
      if (!L) return;
      if (w.typ === "gewehr") {
        const n = w.bolzen && !S.geladen ? w.bilder[1] : w.bilder[0], [iw, ih] = O(n);
        cx.save(); cx.translate(L.fx, L.fy); cx.rotate(L.a);
        cx.drawImage(B[n], -w.griff[0] * L.s, -w.griff[1] * L.s, iw * L.s, ih * L.s);
        cx.restore();
        if (w.bolzen && S.geladen) {
          const p = B[w.bilder[2]], [pw0, ph0] = O(w.bilder[2]), pw = w.bolzen.laenge, ph = (pw * ph0) / pw0, a = L.w2(w.bolzen.auf[0], w.bolzen.auf[1]);
          cx.save(); cx.translate(a.x, a.y); cx.rotate(L.a); cx.drawImage(p, 0, -ph / 2, pw, ph); cx.restore();
        }
        faust(true, L.fx, L.fy, L.a);
      } else if (w.typ === "gatling") {
        // Dreibein steht auf dem Boden, Halterung unter der Gatling
        const D = w.dreibein, [tw, th] = O("z10-dreibein"), m = L.w2(w.halter[0], w.halter[1]), ts = (BODEN - m.y) / (D.fuss - D.oben[1]);
        cx.drawImage(B["z10-dreibein"], m.x - D.oben[0] * ts, m.y - D.oben[1] * ts, tw * ts, th * ts);
        const [iw, ih] = O("z10-gatling");
        cx.save(); cx.translate(L.fx, L.fy); cx.rotate(L.a);
        cx.drawImage(B["z10-gatling"], -w.griff[0] * L.s, -w.griff[1] * L.s, iw * L.s, ih * L.s);
        if (S.drehen > 0.05) {
          const [x0, y0, x1, y1] = w.laeufe, bx = (x0 - w.griff[0]) * L.s, by = (y0 - w.griff[1]) * L.s, bw = (x1 - x0) * L.s, bh = (y1 - y0) * L.s;
          cx.beginPath(); cx.rect(bx, by, bw, bh); cx.clip();
          cx.globalCompositeOperation = "lighter";
          for (let i = 0; i < 3; i++) {
            const yy = by + ((((S.phase * 0.35 + i / 3) % 1) + 1) % 1) * bh, d = 5 * ST;
            const g = cx.createLinearGradient(0, yy - d, 0, yy + d);
            g.addColorStop(0, "rgba(255,220,140,0)"); g.addColorStop(0.5, `rgba(255,220,140,${0.22 * S.drehen})`); g.addColorStop(1, "rgba(255,220,140,0)");
            cx.fillStyle = g; cx.fillRect(bx, yy - d, bw, 2 * d);
          }
        }
        cx.restore();
        faust(true, L.fx, L.fy, L.a);
      } else if (w.typ === "pistolen") {
        pistole(cx, L.v, B[w.bilder[0]]);
        faust(true, L.v.x, L.v.y, L.v.a * 0.8);
      } else if (w.typ === "bogen" || w.typ === "zwille") {
        const n = L.gespannt ? w.bilder[1] : w.bilder[0], P = L.gespannt ? w.gespannt : w.ruhe, [iw, ih] = O(n);
        cx.drawImage(B[n], L.g.x - P.g[0] * L.bs, L.g.y - P.g[1] * L.bs, iw * L.bs, ih * L.bs);
        if (L.aufgelegt) {
          if (w.typ === "bogen") {
            const [pw, ph] = O(w.bilder[2]);
            cx.drawImage(B[w.bilder[2]], L.nocke.x - w.pfeilNocke[0] * L.bs, L.nocke.y - w.pfeilNocke[1] * L.bs, pw * L.bs, ph * L.bs);
          } else cx.drawImage(B["z4-stein"], L.nocke.x + 2 * ST - w.stein / 2, L.nocke.y - w.stein / 2, w.stein, w.stein);
        }
        faust(true, L.nocke.x - 4 * ST, L.nocke.y + 2 * ST, 0);
      } else if (w.typ === "schleuder") {
        const sc = L.sc;
        if (L.dreht) {
          const [iw, ih] = O("z2-gestreckt"), base = Math.atan2(297 - 39, 999 - 32);
          cx.save(); cx.translate(L.faust.x, L.faust.y); cx.rotate(L.wink - base);
          cx.drawImage(B["z2-gestreckt"], -32 * sc, -39 * sc, iw * sc, ih * sc);
          cx.restore();
          cx.save(); cx.globalAlpha = 0.18; cx.strokeStyle = "#d9c9a0"; cx.lineWidth = 6 * ST; cx.beginPath(); cx.arc(L.faust.x, L.faust.y, L.r, L.wink - 0.9, L.wink - 0.15); cx.stroke(); cx.restore();
        } else {
          const [iw, ih] = O("z2-haengend");
          cx.save(); cx.translate(L.faust.x, L.faust.y); cx.rotate(L.schwank);
          cx.drawImage(B["z2-haengend"], -78 * sc, -20 * sc, iw * sc, ih * sc);
          cx.restore();
        }
        if (L.stein) { const st = 14 * ST, [sw, sh] = O("z2-stein"); cx.drawImage(B["z2-stein"], L.tasche.x - st / 2, L.tasche.y - st / 2 - 2 * ST, st, (st * sh) / sw); }
        faust(true, L.faust.x, L.faust.y, 0);
      }
    },
    // Blitze, Rauch, Geschosse, Hülsen, Funken (über allem)
    effekte(cx) {
      const L = lage;
      if (!L) return;
      for (const h of S.huelsen) {
        cx.save(); cx.globalAlpha = Math.max(0, 1 - h.leben / 1.4); cx.translate(h.x, h.y); cx.rotate(h.rot);
        if (h.bild && B[h.bild]) { const [hw, hh] = O(h.bild), cw = 13 * ST, ch = (cw * hh) / hw; cx.drawImage(B[h.bild], -cw / 2, -ch / 2, cw, ch); }
        else { cx.fillStyle = "#f4be46"; cx.strokeStyle = "#5d3f0a"; cx.lineWidth = ST; cx.fillRect(-4 * ST, -1.8 * ST, 8 * ST, 3.6 * ST); cx.strokeRect(-4 * ST, -1.8 * ST, 8 * ST, 3.6 * ST); }
        cx.restore();
      }
      for (const f of S.flug) {
        if (f.pfeil) { const [pw, ph] = O(f.bild), s = L.bs || 1; cx.drawImage(B[f.bild], f.x - w.pfeilNocke[0] * s, f.y - w.pfeilNocke[1] * s, pw * s, ph * s); }
        else if (f.bolzen) { const [pw0, ph0] = O(f.bild), pw = f.laenge, ph = (pw * ph0) / pw0; cx.save(); cx.translate(f.x, f.y); cx.rotate(Math.atan2(f.vy, f.vx)); cx.drawImage(B[f.bild], -pw * 0.2, -ph / 2, pw, ph); cx.restore(); }
        else if (f.stein) { const [sw, sh] = O(f.bild); cx.save(); cx.translate(f.x, f.y); cx.rotate(f.rot); cx.drawImage(B[f.bild], -f.stein / 2, -f.stein / 2, f.stein, (f.stein * sh) / sw); cx.restore(); }
        else if (f.plasma) {
          cx.save(); cx.globalCompositeOperation = "lighter";
          const g = cx.createLinearGradient(f.x - 70 * ST, f.y, f.x + 8 * ST, f.y);
          g.addColorStop(0, "rgba(247,147,26,0)"); g.addColorStop(0.75, "rgba(255,170,50,.85)"); g.addColorStop(1, "rgba(255,250,235,1)");
          cx.fillStyle = g; cx.beginPath(); cx.ellipse(f.x - 30 * ST, f.y, 40 * ST, 6 * ST, 0, 0, 7); cx.fill();
          const h = cx.createRadialGradient(f.x, f.y, 1, f.x, f.y, 16 * ST);
          h.addColorStop(0, "rgba(255,255,240,1)"); h.addColorStop(0.4, "rgba(255,180,60,.8)"); h.addColorStop(1, "rgba(247,147,26,0)");
          cx.fillStyle = h; cx.beginPath(); cx.arc(f.x, f.y, 16 * ST, 0, 7); cx.fill(); cx.restore();
        } else if (f.spur) { cx.save(); cx.strokeStyle = "rgba(255,230,150,.85)"; cx.lineWidth = 2 * ST; cx.beginPath(); cx.moveTo(f.x - 40 * ST, f.y); cx.lineTo(f.x, f.y); cx.stroke(); cx.restore(); }
      }
      for (const p of S.teile) {
        const q = p.leben / p.max, r = p.r + p.wachs * q, a = p.a * Math.pow(1 - q, 1.35);
        if (a <= 0.01) continue;
        const g = cx.createRadialGradient(p.x, p.y, r * 0.1, p.x, p.y, r);
        g.addColorStop(0, `rgba(${p.ton},${p.ton},${p.ton + 6},${a})`); g.addColorStop(1, `rgba(${p.ton - 40},${p.ton - 40},${p.ton - 35},0)`);
        cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 7); cx.fill();
      }
      for (const s of S.funken) {
        if (s.pfanne) {
          const k = 1 - (S.t - s.t0) / 0.18;
          if (k <= 0) continue;
          cx.save(); cx.globalCompositeOperation = "lighter";
          const r = (14 * k + 4) * s.s, g = cx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
          g.addColorStop(0, "rgba(255,250,210," + k + ")"); g.addColorStop(0.5, "rgba(255,170,40," + 0.7 * k + ")"); g.addColorStop(1, "rgba(255,90,0,0)");
          cx.fillStyle = g; cx.beginPath(); cx.arc(s.x, s.y, r, 0, 7); cx.fill(); cx.restore();
          continue;
        }
        cx.save(); cx.globalAlpha = Math.max(0, s.leben); cx.lineCap = "round"; cx.lineWidth = 2.5 * ST;
        cx.strokeStyle = s.plasma ? (s.leben > 0.5 ? "#fff3d6" : "#f7931a") : s.leben > 0.5 ? "#fff2a6" : "#ff7b1c";
        cx.beginPath(); cx.moveTo(s.x, s.y); cx.lineTo(s.x - s.vx * 0.025, s.y - s.vy * 0.025); cx.stroke(); cx.restore();
      }
      // Mündungsfeuer
      if (w.typ === "pistolen") {
        blitzOval(cx, L.v.m, Math.min(1, S.f * 1.2), P65, w.blitzBreit);
        blitzOval(cx, L.h.m, P2.f, P65, w.blitzBreit);
      } else if (w.typ === "gewehr" && L.m) {
        if (w.plasma) {
          const zelle = L.w2(w.plasma.zelle[0], w.plasma.zelle[1]), puls = 0.35 + 0.15 * Math.sin(S.t * 6) + S.laden * 0.6;
          cx.save(); cx.globalCompositeOperation = "lighter";
          let g = cx.createRadialGradient(zelle.x, zelle.y, 1, zelle.x, zelle.y, 16 * ST);
          g.addColorStop(0, `rgba(255,190,90,${puls})`); g.addColorStop(1, "rgba(247,147,26,0)");
          cx.fillStyle = g; cx.beginPath(); cx.arc(zelle.x, zelle.y, 16 * ST, 0, 7); cx.fill();
          if (S.laden > 0) {
            const r = (4 + S.laden * 12) * ST;
            g = cx.createRadialGradient(L.m.x + 3 * ST, L.m.y, 1, L.m.x + 3 * ST, L.m.y, r * 1.8);
            g.addColorStop(0, `rgba(255,250,235,${0.9 * S.laden})`); g.addColorStop(0.4, `rgba(255,170,50,${0.8 * S.laden})`); g.addColorStop(1, "rgba(247,147,26,0)");
            cx.fillStyle = g; cx.beginPath(); cx.arc(L.m.x + 3 * ST, L.m.y, r * 1.8, 0, 7); cx.fill();
          }
          cx.restore();
          blitzZunge(cx, L.m, S.f, ST, true);
        } else if (!w.bolzen) blitzZunge(cx, L.m, S.f, ST, false);
      } else if (w.typ === "gatling" && S.f > 0.02) {
        const f = S.f, len = (60 + Math.random() * 25) * f * ST;
        cx.save(); cx.translate(L.m.x, L.m.y); cx.rotate(L.a); cx.globalCompositeOperation = "screen";
        const g = cx.createRadialGradient(4 * ST, 0, 1, len * 0.4, 0, len);
        g.addColorStop(0, `rgba(255,252,220,${f})`); g.addColorStop(0.35, `rgba(255,195,55,${0.88 * f})`); g.addColorStop(0.75, `rgba(255,85,15,${0.45 * f})`); g.addColorStop(1, "rgba(255,40,0,0)");
        cx.fillStyle = g; cx.beginPath(); cx.ellipse(len * 0.42, 0, len * 0.65, 20 * f * ST, 0, 0, 7); cx.fill(); cx.restore();
      }
    },
  };

  function pistole(cx, P, img) {
    if (!img) return;
    cx.save(); cx.translate(P.x, P.y); cx.rotate(P.a);
    cx.drawImage(img, -w.griff[0] * lage.bw, -w.griff[1] * lage.bh, lage.bw, lage.bh);
    cx.restore();
  }
}

// Mündungsfeuer als Oval (Pistolen-Vorlage), breit = Feuerfächer der Donnerbüchse
function blitzOval(cx, m, f, s, breit) {
  if (f <= 0.02) return;
  const fl = 68 * f * s, g = cx.createRadialGradient(m.x, m.y, 2, m.x + fl * 0.45, m.y, fl);
  g.addColorStop(0, `rgba(255,255,230,${f})`); g.addColorStop(0.35, `rgba(255,195,55,${f * 0.9})`); g.addColorStop(0.75, `rgba(240,75,15,${f * 0.55})`); g.addColorStop(1, "rgba(240,75,15,0)");
  cx.save(); cx.fillStyle = g; cx.beginPath(); cx.ellipse(m.x + fl * 0.42, m.y, fl * 0.65, 18 * f * s * (breit || 1), 0, 0, 7); cx.fill(); cx.restore();
}
// Mündungsfeuer als Zunge (Gewehr-Vorlagen)
function blitzZunge(cx, m, f, s, plasma) {
  if (f <= 0.02) return;
  const len = (plasma ? 46 : 72) * f * s, rad = (plasma ? 22 : 26) * f * s;
  cx.save(); cx.globalCompositeOperation = "lighter";
  const g = cx.createRadialGradient(m.x + 4 * s, m.y, 1, m.x + len * 0.4, m.y, Math.max(len, rad));
  if (plasma) { g.addColorStop(0, `rgba(255,250,230,${f})`); g.addColorStop(0.35, `rgba(255,180,60,${0.85 * f})`); g.addColorStop(1, "rgba(247,147,26,0)"); }
  else { g.addColorStop(0, `rgba(255,255,240,${f})`); g.addColorStop(0.3, `rgba(255,215,70,${0.9 * f})`); g.addColorStop(0.65, `rgba(255,110,20,${0.6 * f})`); g.addColorStop(1, "rgba(180,25,10,0)"); }
  cx.fillStyle = g; cx.beginPath(); cx.moveTo(m.x - 3 * s, m.y - rad * 0.55);
  cx.quadraticCurveTo(m.x + len * 0.55, m.y - rad, m.x + len, m.y); cx.quadraticCurveTo(m.x + len * 0.55, m.y + rad, m.x - 3 * s, m.y + rad * 0.55);
  cx.closePath(); cx.fill(); cx.restore();
}
