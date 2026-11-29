// Neue Gegner aus der Grafik-Vorschau (Version 67, 29.11.2026): je Zeitalter ein Gegner mit Krallen-Händen.
// Die Bewegung (Laufen, Atmen, Kratzen) wurde einmal aus der Vorschau als Bilderstreifen berechnet
// (bilder/gegner2/z{nr}.webp, Maße in data/gegner2.json). Hier wird nur das passende Bild gezeigt,
// gespiegelt, damit der Gegner nach links zum Helden schaut. Kein eigener Zeichen-Takt: das macht der Browser.

let meta = null;
export const GEGNER2_MASS = 0.05; // CSS-Pixel je Vorschau-Einheit (Held: 0.056)

export async function gegner2Laden(version) {
  if (meta) return meta;
  meta = await fetch("data/gegner2.json?v=" + version).then((r) => r.json());
  meta.version = version;
  return meta;
}
export const gegner2Da = () => !!meta;

// Getöntes Bild (Elite rot, Boss violett) wie in der Vorschau V70: Farbe zu 30 % über die Figur gelegt.
// Wird einmal je Zeitalter und Farbe im Browser berechnet.
const getoent = {};
function getoentesBild(nr, farbe) {
  const k = nr + "|" + farbe;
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
      i.src = `bilder/gegner2/z${nr}.webp?v=${meta.version}`;
    });
  return getoent[k];
}

// Baut die Figur in das Element "figur" (Fußpunkt = Mitte der Unterkante). nr = Zeitalter des Bildes (1–12).
// toenung: Farbe mit Deckkraft (z. B. "rgba(170,20,30,.3)") oder leer.
export function gegner2Figur(figur, nr, mass, toenung) {
  const s = (mass || GEGNER2_MASS) / meta.pxJeLokal; // CSS-Pixel je Bild-Pixel
  const w = meta.fw * s;
  const h = meta.fh * s;
  const d = document.createElement("div");
  d.className = "g2";
  d.style.width = w + "px";
  d.style.height = h + "px";
  // Gespiegelt liegt der Fuß bei (1 - fussX) der Breite.
  d.style.left = `calc(50% - ${(1 - meta.fussX) * w}px)`;
  d.style.bottom = -(1 - meta.fussY) * h + "px";
  d.style.backgroundImage = `url("bilder/gegner2/z${nr}.webp?v=${meta.version}")`;
  d.style.backgroundSize = `${meta.fw * meta.spalten * s}px ${meta.fh * 3 * s}px`;
  figur.append(d);
  if (toenung) getoentesBild(nr, toenung).then((u) => u && (d.style.backgroundImage = u));

  let anim = null;
  let art = "";
  const versatz = Math.random(); // nicht alle Gegner im Gleichschritt
  function spielen(name, einmal, dauer) {
    const [reihe, n, sek] = meta.reihen[name];
    const y = -reihe * h;
    if (anim) anim.cancel();
    art = name;
    anim = d.animate(
      [{ backgroundPosition: `0px ${y}px` }, { backgroundPosition: `${-n * w}px ${y}px` }],
      { duration: (dauer || sek) * 1000, iterations: einmal ? 1 : Infinity, easing: `steps(${n})`, fill: einmal ? "forwards" : "none" },
    );
    if (!einmal) anim.currentTime = versatz * sek * 1000;
    else anim.onfinish = () => {
      if (art === name) spielen(laeuft ? "lauf" : "ruhe");
    };
  }
  let laeuft = false;
  spielen("ruhe");
  return {
    el: d,
    laufen(an) {
      an = !!an;
      if (an === laeuft) return;
      laeuft = an;
      if (art !== "schlag") spielen(an ? "lauf" : "ruhe");
    },
    // Ein Kratz-Angriff (beide Hände) in der Zeit eines Gegner-Schlags.
    schlag(dauer) {
      spielen("schlag", true, dauer || 1);
    },
  };
}
