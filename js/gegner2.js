// Neue Gegner aus der Grafik-Vorschau: je Zeitalter ein Gegner mit Krallen-Händen.
// Die Bewegung wurde aus der Vorschau als Bilderstreifen berechnet (bilder/gegner2/z{nr}.webp, Maße in data/gegner2.json):
// Laufen, Atmen, Schlag V2 (vordere Kralle von oben, dann Aufwärtshaken der hinteren) und als eigener Streifen
// der Tod V2 (z{nr}-tod.webp: Kopf löst sich, fliegt weg und rollt aus, Rumpf sackt zusammen). Stand V80, 1.12.2026.
// Gespiegelt, damit der Gegner nach links zum Helden schaut.

let meta = null;
export const GEGNER2_MASS = 0.05; // CSS-Pixel je Vorschau-Einheit (Held: 0.056)

export async function gegner2Laden(version) {
  if (meta) return meta;
  meta = await fetch("data/gegner2.json?v=" + version).then((r) => r.json());
  meta.version = version;
  return meta;
}
export const gegner2Da = () => !!meta;

// Getöntes Bild (Elite rot, Boss violett) wie in der Vorschau: Farbe zu 30 % über die Figur gelegt.
// Wird einmal je Datei und Farbe im Browser berechnet.
const getoent = {};
function getoentesBild(datei, farbe) {
  const k = datei + "|" + farbe;
  if (!getoent[k])
    getoent[k] = new Promise((ok) => {
      const i = new Image();
      i.onload = () => {
        const c = document.createElement("canvas");
        c.width = i.naturalWidth;
        c.height = i.naturalHeight;
        const g = c.getContext("2d");
        g.drawImage(i, 0, 0);
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = farbe;
        g.fillRect(0, 0, c.width, c.height);
        c.toBlob((b) => ok(b ? `url("${URL.createObjectURL(b)}")` : null));
      };
      i.onerror = () => ok(null);
      i.src = `bilder/gegner2/${datei}.webp?v=${meta.version}`;
    });
  return getoent[k];
}

// Kampf-Takt: Gegner, die gerade zuschlagen, zeigen das Bild passend zur Angriffs-Uhr des Spiels.
// Der Schlag V2 hat zwei Treffer (vordere Kralle bei 40 %, hintere bei 76 % des Ablaufs).
// Zwischen zwei Spiel-Treffern läuft genau der Weg von einem Treffer zum nächsten, so fällt der Schaden
// mit dem Aufprall der Kralle zusammen.
const kaempfer = new Set();
let schleife = 0;
function takt() {
  schleife = 0;
  const jetzt = performance.now();
  for (const f of kaempfer) f._takt(jetzt);
  if (kaempfer.size) schleife = requestAnimationFrame(takt);
}

// Baut die Figur in das Element "figur" (Fußpunkt = Mitte der Unterkante). nr = Zeitalter des Bildes (1–12).
// toenung: Farbe mit Deckkraft (z. B. "rgba(170,20,30,.3)") oder leer.
// boss: eigene Boss-Streifen aus den Gemini-Boss-Teilen (Grafik-Chat 3.12.2026), falls für das Zeitalter vorhanden.
export function gegner2Figur(figur, nr, mass, toenung, boss) {
  const eigen = !!(boss && meta.boss && meta.boss.zeitalter.includes(nr));
  const M = eigen ? { ...meta, ...meta.boss } : meta;
  const datei = (eigen ? "boss-z" : "z") + nr;
  if (eigen) toenung = "";
  const s = (mass || GEGNER2_MASS) / meta.pxJeLokal; // CSS-Pixel je Bild-Pixel
  const w = M.fw * s;
  const h = M.fh * s;
  const d = document.createElement("div");
  d.className = "g2";
  const stellen = (fw, fh, fx, fy) => {
    d.style.width = fw + "px";
    d.style.height = fh + "px";
    // Gespiegelt liegt der Fuß bei (1 - fussX) der Breite.
    d.style.left = `calc(50% - ${(1 - fx) * fw}px)`;
    d.style.bottom = -(1 - fy) * fh + "px";
  };
  stellen(w, h, M.fussX, M.fussY);
  d.style.backgroundImage = `url("bilder/gegner2/${datei}.webp?v=${meta.version}")`;
  d.style.backgroundSize = `${M.fw * M.spalten * s}px ${M.fh * 3 * s}px`;
  figur.append(d);
  if (toenung) getoentesBild(datei, toenung).then((u) => u && !tot && (d.style.backgroundImage = u));

  let anim = null;
  let art = "";
  let tot = false;
  const versatz = Math.random(); // nicht alle Gegner im Gleichschritt
  function spielen(name) {
    const [reihe, n, sek] = meta.reihen[name];
    const y = -reihe * h;
    if (anim) anim.cancel();
    art = name;
    anim = d.animate([{ backgroundPosition: `0px ${y}px` }, { backgroundPosition: `${-n * w}px ${y}px` }], {
      duration: sek * 1000,
      iterations: Infinity,
      easing: `steps(${n})`,
    });
    anim.currentTime = versatz * sek * 1000;
  }
  let laeuft = false;
  spielen("ruhe");
  // Kampf-Zustand: Uhr des Gegners (Sekunden seit dem letzten Treffer), Schlagzeit, welche Hälfte als Nächstes.
  let kz = null;
  const figurObj = {
    el: d,
    laufen(an) {
      an = !!an;
      if (art === "kampf") kampfAus();
      if (an === laeuft && art !== "") return;
      laeuft = an;
      if (!tot) spielen(an ? "lauf" : "ruhe");
    },
    // Wird bei jedem Zeichnen des Kampfes aufgerufen, solange der Gegner zuschlägt.
    kampf(uhr, schlag, naechsteVorn) {
      if (tot) return;
      if (art !== "kampf") {
        if (anim) anim.cancel();
        anim = null;
        art = "kampf";
        kaempfer.add(figurObj);
        if (!schleife) schleife = requestAnimationFrame(takt);
      }
      kz = { uhr, schlag: Math.max(0.2, schlag), vorn: naechsteVorn, at: performance.now() };
    },
    _takt(jetzt) {
      if (!kz) return;
      const p = Math.min(1, (kz.uhr + (jetzt - kz.at) / 1000) / kz.schlag);
      // Nächster Treffer vorn: von der hinteren Kralle (0.76) über das Ende bis zur vorderen (1.40).
      // Nächster Treffer hinten: von der vorderen (0.40) bis zur hinteren (0.76).
      const u = kz.vorn ? (0.76 + 0.64 * p) % 1 : 0.4 + 0.36 * p;
      const [reihe, n] = meta.reihen.schlag;
      const bild = Math.min(n - 1, Math.floor(u * n));
      d.style.backgroundPosition = `${-bild * w}px ${-reihe * h}px`;
    },
    // Tod V2: einmal abspielen (2,1 s), am Ende ist die Figur ausgeblendet.
    sterben() {
      if (tot) return;
      tot = true;
      kampfAus();
      if (anim) anim.cancel();
      const T = M.tod;
      const tw = T.fw * s, th = T.fh * s;
      stellen(tw, th, T.fussX, T.fussY);
      d.style.backgroundImage = `url("bilder/gegner2/${datei}-tod.webp?v=${meta.version}")`;
      d.style.backgroundSize = `${T.fw * T.n * s}px ${th}px`;
      if (toenung) getoentesBild(datei + "-tod", toenung).then((u) => u && (d.style.backgroundImage = u));
      anim = d.animate([{ backgroundPosition: "0px 0px" }, { backgroundPosition: `${-T.n * tw}px 0px` }], {
        duration: T.sek * 1000,
        iterations: 1,
        easing: `steps(${T.n})`,
        fill: "forwards",
      });
      anim.onfinish = () => (d.style.visibility = "hidden");
      art = "tod";
    },
    // Alter Einzel-Schlag (nur noch als Rückfall, wenn kein Kampf-Takt kommt).
    schlag() {},
  };
  function kampfAus() {
    kaempfer.delete(figurObj);
    kz = null;
    if (art === "kampf") art = "";
  }
  return figurObj;
}

// Tod-Bilder eines Zeitalters schon vorher laden, damit der erste Tod nicht ruckelt.
export function gegner2TodVorladen(nr) {
  if (!meta) return;
  const i = new Image();
  i.src = `bilder/gegner2/z${nr}-tod.webp?v=${meta.version}`;
  if (meta.boss && meta.boss.zeitalter.includes(nr)) new Image().src = `bilder/gegner2/boss-z${nr}-tod.webp?v=${meta.version}`;
}
