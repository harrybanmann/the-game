// Neuer Held aus Teilen (Grafik-Chat, Vorschau Version 56, 28.11.2026): je Zeitalter Körper mit Helm/Rüstung/Hose,
// Handschuh vorne und hinten, Schuhe, Schwert und Schild. Die Teile wurden aus der Vorschau fertig berechnet
// (bilder/held2/z{nr}/*.png, Lage in data/held2.json) und hier wie in der Vorschau bewegt: Ruhe, Laufen, Schlag, Block.
// Gleiche Schnittstelle wie heldBlatt() in blatt.js.

// Rechenraum der Vorschau ("lokal"): Fußpunkt bei (1000, 1713), Ausschnitt x 480..2420, y -60..1780.
const AUS = { x0: 480, x1: 2420, y0: -60, y1: 1780 };
const FUSS = { x: 1000, y: 1713 };
export const HELD_MASS = 0.056; // CSS-Pixel je lokaler Einheit (Held etwa 85 px groß)

let meta = null;
const teile = {};

function bild(src) {
  return new Promise((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });
}

export async function held2Laden(version) {
  if (meta) return meta;
  meta = await fetch("data/held2.json?v=" + version).then((r) => r.json());
  meta.version = version;
  return meta;
}

function teileLaden(nr) {
  if (!teile[nr]) {
    const namen = ["k", "h", "hh", "d", "sV", "sH", "w"];
    teile[nr] = Promise.all(namen.map((n) => bild(`bilder/held2/z${nr}/${n}.png?v=${meta.version}`))).then((b) => {
      if (b.some((x) => !x)) return null;
      const t = {};
      namen.forEach((n, i) => (t[n] = b[i]));
      return t;
    });
  }
  return teile[nr];
}

const ss = (t) => t * t * (3 - 2 * t);
const KF = [[0, -14, "io"], [0.34, -80, "out"], [0.42, -86, "io"], [0.52, 10, "in"], [0.58, 16, "out"], [0.74, 2, "io"], [1, -14, "io"]];
const EZ = { io: ss, in: (u) => u * u * u, out: (u) => 1 - Math.pow(1 - u, 3) };
function pose(t) {
  let th = -14;
  for (let i = 0; i < KF.length - 1; i++) {
    const a = KF[i], b = KF[i + 1];
    if (t <= b[0]) {
      th = a[1] + (b[1] - a[1]) * EZ[b[2]]((t - a[0]) / (b[0] - a[0]));
      break;
    }
  }
  const R = 190, d = Math.PI / 180, p0 = -14 * 0.8 * d, p = th * 0.8 * d;
  return [th, R * (Math.cos(p) - Math.cos(p0)), R * (Math.sin(p) - Math.sin(p0))];
}
const GY0 = 1713, AMP = 110, LIFT = 80;
function schritt(u) {
  u = ((u % 1) + 1) % 1;
  if (u < 0.6) {
    const k = u / 0.6;
    return [AMP - 2 * AMP * k, 0, u > 0.46 ? ss((u - 0.46) / 0.14) * 14 : 0];
  }
  const k = (u - 0.6) / 0.4, e = ss(k);
  const y = LIFT * Math.sin(Math.PI * Math.pow(k, 0.85));
  const r = k < 0.45 ? 14 * (1 - k / 0.45) : -12 * Math.sin((Math.PI * (k - 0.45)) / 0.55);
  return [-AMP + 2 * AMP * e, y, r];
}

const SCHLAG_DAUER = 0.6;
const BLOCK_DAUER = 0.7;
const LAUF_TAKT = 0.8;

// Zeichnet den Helden in lokalen Einheiten. z: Zustand {t, laeuft, schlagU (0..1 oder -1), blockK (0..1)}.
function zeichnen(cx, T, m, z) {
  const F = meta.F;
  const t = z.t;
  const wu = (t / LAUF_TAKT) % 1;
  let pz = [-14, 0, 0];
  let bob = Math.sin(t * 2.2) * 7;
  if (z.laeuft) {
    bob = Math.cos(4 * Math.PI * wu) * 7;
    const a = Math.sin(2 * Math.PI * wu);
    pz = [-14 + a * 5, a * 22, Math.abs(a) * -4];
  }
  if (z.schlagU >= 0) pz = pose(z.schlagU);
  if (z.standbild) {
    bob = 0;
    pz = [-14, 0, 0];
  }
  const [sw, fx, fy] = pz;
  const k = z.blockK;
  const bx = k * 95, by = -k * 35, bs = 1 + k * 0.22;
  cx.save();
  cx.translate(0, bob); // wie in der Vorschau wippt alles leicht (Füße gleichen das aus)
  // Füße
  const sy = 1230 + (z.laeuft ? -Math.sin(2 * Math.PI * wu) * 10 : z.standbild ? 0 : Math.sin(t * 2.2 + 1.5) * 22);
  let A = [0, 0, 0], B = [0, 0, 0];
  if (z.laeuft && !z.standbild) {
    A = schritt(wu + 0.05);
    B = schritt(wu + 0.55);
    B[1] *= 0.75;
  }
  const schatten = (x, p, w, gy) => {
    const kk = Math.max(0.35, 1 - p[1] / (LIFT * 1.3));
    cx.fillStyle = "rgba(0,0,0," + (0.28 * kk).toFixed(3) + ")";
    cx.beginPath();
    cx.ellipse(x + p[0], gy - bob + 6, w * 0.42 * kk, 14 * kk, 0, 0, 7);
    cx.fill();
  };
  const fuss = (img, r, basisB, x, p, sc, gy) => {
    const w = (basisB / F) * sc * 1.06, h = (w * r.h) / r.w;
    const xl = x + p[0] - w / 2, yb = gy - p[1] - bob;
    const px = p[2] >= 0 ? xl + w * 0.9 : xl + w * 0.12;
    cx.save();
    cx.translate(px, yb);
    cx.rotate((p[2] * Math.PI) / 180);
    cx.drawImage(img, xl - px, -h, w, h);
    cx.restore();
  };
  schatten(1085, B, (meta.fH / F) * 0.33, GY0 - 12);
  schatten(950, A, (meta.fV / F) * 0.37, GY0);
  fuss(T.sH, m.sH, meta.fH, 1085, B, 0.33, GY0 - 12);
  fuss(T.sV, m.sV, meta.fV, 950, A, 0.37, GY0);
  // Körper (leicht mitgedreht beim Schlag, beim Laufen nach vorn geneigt)
  cx.translate(0, -115);
  cx.translate(700, 1500);
  cx.rotate((((z.laeuft && z.schlagU < 0) ? 3 : (sw + 14) * 0.045)) * Math.PI / 180);
  cx.translate(-700, -1500);
  const voll = (img, r, x, y, sc) => cx.drawImage(img, x + (r.x / F) * sc, y + (r.y / F) * sc, (r.w / F) * sc, (r.h / F) * sc);
  voll(T.k, m.k, 0, 0, 1);
  // Hintere Hand am Schild
  voll(T.hh, m.hh, 1290 + bx - 975 * 0.14, sy + by + 40 - 960 * 0.14, 0.14);
  // Schild
  {
    const wD = 300 * bs, h = (wD * m.d.h) / m.d.w;
    cx.drawImage(T.d, 1420 + bx - wD / 2, sy + by - h / 2, wD, h);
  }
  // Schwert mit Bewegungsspur
  const gx = 1080 + fx, gy = 1240 + fy, thr = (sw * Math.PI) / 180;
  const FX = gx + 150 - 110 * Math.cos(thr), FY = gy - 110 * Math.sin(thr);
  {
    const w = m.w, kk = w.k, wD = w.w * kk, h = w.h * kk;
    const sp = z.schlagU >= 0 ? sw - pose(Math.max(0, z.schlagU - 0.05))[0] : 0;
    const zieh = (ang, al) => {
      cx.save();
      cx.globalAlpha = al;
      cx.translate(gx + 150, gy);
      cx.rotate((ang * Math.PI) / 180);
      cx.drawImage(T.w, 5 - w.hg * kk, -w.ay * kk, wD, h);
      cx.restore();
    };
    if (Math.abs(sp) > 4) {
      zieh(sw - sp * 2.2, 0.06);
      zieh(sw - sp * 1.2, 0.12);
    }
    zieh(sw, 1);
  }
  // Vordere Hand (Handschuh) am Schwertgriff
  cx.save();
  cx.translate(FX, FY);
  cx.rotate(thr * 0.5);
  voll(T.h, m.h, -975 * 0.18, -960 * 0.18, 0.18);
  cx.restore();
  cx.restore();
}

// Der Held auf einer Leinwand; Fußpunkt liegt auf der Mitte der Unterkante des Eltern-Elements.
export function held2() {
  let el = null, cv = null, cx = null, za = 0, laeuft = false;
  let schlagSeit = -1, blockSeit = -1, halten = false, T = null, m = null, bereitCb = [];
  const standbilder = {};
  let schleife = 0;
  const dpr = () => Math.min(3, window.devicePixelRatio || 1);

  function standbildMachen(nr) {
    teileLaden(nr).then((t) => {
      if (!t) return;
      const c = document.createElement("canvas");
      c.width = 200;
      c.height = 260;
      const g = c.getContext("2d");
      // Ausschnitt um den Körper wie beim alten Standbild (Füße unten)
      const s = 260 / 1650;
      g.setTransform(s, 0, 0, s, 100 - 1000 * s, 260 - 1740 * s);
      zeichnen(g, t, meta.teile[nr], { t: 0, laeuft: false, schlagU: -1, blockK: 0, standbild: true });
      standbilder[nr] = `url("${c.toDataURL()}")`;
      for (const cb of bereitCb.splice(0)) cb();
    });
  }

  function takt(jetzt) {
    schleife = 0;
    if (!cv || !cv.isConnected || !T) return;
    const t = jetzt / 1000;
    let schlagU = -1;
    if (schlagSeit >= 0) {
      const u = (t - schlagSeit) / SCHLAG_DAUER;
      if (u < 1) schlagU = u;
      else schlagSeit = -1;
    }
    let blockK = 0;
    if (halten) blockK = 1;
    else if (blockSeit >= 0) {
      const u = (t - blockSeit) / BLOCK_DAUER;
      if (u < 1) blockK = u < 0.2 ? ss(u / 0.2) : u < 0.55 ? 1 : 1 - ss((u - 0.55) / 0.45);
      else blockSeit = -1;
    }
    const d = dpr(), s = HELD_MASS * d;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.setTransform(s, 0, 0, s, -AUS.x0 * s, -AUS.y0 * s);
    zeichnen(cx, T, m, { t, laeuft, schlagU, blockK });
    schleife = requestAnimationFrame(takt);
  }
  const starten = () => {
    if (!schleife) schleife = requestAnimationFrame(takt);
  };
  let jetztS = () => performance.now() / 1000;

  return {
    start() {},
    bereit(cb) {
      bereitCb.push(cb);
    },
    verfuegbar: (nr) => !!(meta && meta.teile[nr]),
    zeigen(eltern, nr) {
      if (cv && el === eltern && za === nr && cv.isConnected) return;
      if (cv) cv.remove();
      el = eltern;
      el.classList.add("puppe");
      za = nr;
      const b = (AUS.x1 - AUS.x0) * HELD_MASS, h = (AUS.y1 - AUS.y0) * HELD_MASS;
      cv = document.createElement("canvas");
      cv.className = "held2";
      cv.width = Math.round(b * dpr());
      cv.height = Math.round(h * dpr());
      cv.style.width = b + "px";
      cv.style.height = h + "px";
      cv.style.left = `calc(50% - ${(FUSS.x - AUS.x0) * HELD_MASS}px)`;
      cv.style.bottom = -(AUS.y1 - FUSS.y) * HELD_MASS + "px";
      cx = cv.getContext("2d");
      el.append(cv);
      T = null;
      m = meta.teile[nr];
      teileLaden(nr).then((t) => {
        if (za !== nr || !t) return;
        T = t;
        starten();
      });
      if (!standbilder[nr]) standbildMachen(nr);
    },
    weg() {
      if (el) el.classList.remove("puppe");
      if (cv) cv.remove();
      cv = null;
      za = 0;
    },
    aktiv: () => !!cv,
    laufen(an) {
      laeuft = an;
    },
    schlag() {
      schlagSeit = jetztS();
    },
    block() {
      blockSeit = jetztS();
    },
    blockHalten(an) {
      halten = !!an;
    },
    standbild: (nr) => standbilder[nr] || null,
  };
}
