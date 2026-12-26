import "./bunker-bild.js?v=171";
// Sammel-Drohne gezeichnet wie in der abgenommenen Vorschau (TASK-210, 23.12.2026): ruhige Rotoren, Neigung, Lichtspur.
const leinwand = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
// Naben je Drohne in Bild-Pixeln: linker Rotor, rechter Rotor, halbe Blattlänge, Linse
const NABEN = [
  [[48.5, 16], [137, 16], 35, [147, 60]], [[40.5, 37.5], [126.5, 35.5], 36, [129, 77]], [[41, 37.5], [126.5, 35.5], 36, [129, 77]],
  [[41.5, 37.5], [127, 35.5], 36, [129, 76]], [[41.5, 37.5], [127, 35.5], 36, [129, 76]], [[41.5, 37.5], [127, 35.5], 36, [129, 76]],
  [[41.5, 37.5], [127, 35.5], 36, [130, 76]], [[41.5, 37.5], [127, 35.5], 36, [130, 76]], [[41.5, 37], [127, 35.5], 36, [130, 76]],
  [[41, 37], [127, 35.5], 36, [130, 77]], [[41, 37], [126.5, 35.5], 36, [130, 77]], [[41, 37], [126.5, 35.5], 36, [130, 77]],
];
// Drohne 10 bis 12 haben Hörner und Stacheln: Rotoren sitzen auf einem längeren Mast darüber (so viele Bild-Pixel höher)
const HOCH = { 9: 7, 10: 12, 11: 25 };
// Körper-Hörner, die durch das alte Rotorband laufen, bleiben stehen (Umriss in Bild-Pixeln)
const HOERNER = {
  9: [],
  10: [[[106.1, 33.7], [107.7, 37.3], [108.6, 41], [109.3, 45.2], [101.8, 45.2], [103.3, 40.2], [104.6, 36]],
       [[150, 40], [150.7, 41], [149.8, 44.8], [145.8, 44.8], [147.9, 41.8]]],
  11: [[[106.8, 24.2], [108.3, 27.7], [108.8, 36.8], [109.3, 46], [102.3, 46], [102.9, 40.2], [104.2, 32.7], [105.4, 26.8]],
       [[153.7, 21.5], [154.8, 25.2], [154.5, 34.3], [152.3, 42.7], [147.5, 48.5], [144.6, 51], [143.3, 47.7], [146.7, 42.7], [149.2, 36.8], [150.8, 30.2], [152.3, 24.3]]],
};
const B = 184, H = 150;
// Drohne 1 bis 3 neu (24.12.2026): Bild bleibt ganz, der Antrieb bewegt sich darüber. Bild-Pixel.
const NEU = [
  { scheiben: [[91, 21, 83, 8]] },                                  // großer Rotor
  { scheiben: [[34, 64, 17, 5], [153, 46, 16, 4.5]] },              // zwei Mantel-Rotoren
  { duesen: [[27, 66], [33, 103], [112, 30], [157, 93]] },          // vier Triebwerke
];
function antrieb(g, teil, t) {
  for (const [x, y, rx, ry] of teil.scheiben || []) {
    g.fillStyle = "rgba(200,220,240,.14)"; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
    g.strokeStyle = "rgba(235,245,255,.55)"; g.lineWidth = 2; g.lineCap = "round";
    for (const a of [0, Math.PI]) { g.beginPath(); g.ellipse(x, y, rx * .85, ry * .7, 0, t * 11 + a, t * 11 + a + .7); g.stroke(); }
  }
  g.globalCompositeOperation = "lighter";
  (teil.duesen || []).forEach(([x, y], i) => {
    const r = 13 + 3 * Math.sin(t * 14 + i * 1.7), v = g.createRadialGradient(x, y, 0, x, y, r);
    v.addColorStop(0, "rgba(255,150,90,.65)"); v.addColorStop(1, "rgba(255,80,60,0)");
    g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  });
}
let drohnen = [], rotoren = [];

function zerlegen(img, n) {
  const [l, r, halb] = NABEN[n];
  const rumpf = [0, 1].map((haltung) => {
    const c = leinwand(B, H), x = c.getContext("2d");
    x.drawImage(img, haltung * B, 0, B, H, 0, 0, B, H);
    const d = x.getImageData(0, 0, B, H);
    const horn = (HOERNER[n] || []).map((punkte) => { const p = new Path2D(); punkte.forEach(([px, py], i) => p[i ? "lineTo" : "moveTo"](px, py)); p.closePath(); return p; });
    const weg = (px, py) => {
      if (px < 0 || px >= B || horn.some((p) => x.isPointInPath(p, px + 0.5, py + 0.5))) return;
      d.data[(py * B + px) * 4 + 3] = 0;
    };
    // Drohne 11 und 12: alles über der Schnittlinie weg, außer Naben und Hörnern (von Hand vermessen)
    const linie = { 10: 42.5, 11: 41.7 }[n];
    if (linie) {
      for (let py = 0; py < linie; py++)
        for (let px = 0; px < 170; px++)
          if (!((px >= 36 && px < 48) || (px >= 122 && px < 132)) && (px < 80 || px >= 88 || py < 34)) weg(px, py);
      // Reste der Blatt-Umrandung: dünne Streifen direkt unter der Linie, unter denen nichts liegt
      for (let py = Math.ceil(linie) + 4; py >= Math.ceil(linie); py--)
        for (let px = 0; px < 170; px++)
          if (d.data[((py + 3) * B + px) * 4 + 3] < 90) weg(px, py);
      // Drohne 12: flach abgeschnittene Stümpfe links ganz weg
      if (n === 11) for (let py = 38; py < 46; py++) for (let px = 0; px < 76; px++) if (px < 34 || (px >= 55 && py < 44)) weg(px, py);
    } else for (const [hx, hy] of [l, r])
      for (let py = (n in HOCH) ? 16 : Math.floor(hy - 4.5); py <= hy + 6.5; py++)
        for (let px = Math.floor(hx - halb - 4); px <= hx + halb + 4; px++)
          if (Math.abs(px - hx) >= 6 || (n in HOCH && py < hy - 9)) weg(px, py);
    x.putImageData(d, 0, 0);
    return c;
  });
  return rumpf;
}
function blatt(img, n) {
  const [l, , halb] = NABEN[n], oben = l[1] - 5, c = leinwand(halb * 2 + 2, Math.round(l[1] + 5 - oben));
  c.getContext("2d").drawImage(img, l[0] - halb - 1, oben, c.width, c.height, 0, 0, c.width, c.height);
  // Schleier aus vielen Blattstellungen: steht ruhig, nichts flackert
  const s = leinwand(c.width, c.height), g = s.getContext("2d");
  g.globalAlpha = 0.1;
  for (let i = 0; i < 24; i++) {
    const k = Math.cos((i / 24) * Math.PI);
    g.setTransform(Math.abs(k) < 0.03 ? 0.03 : k, 0, 0, 1, c.width / 2, 0);
    g.drawImage(c, -c.width / 2, 0);
  }
  s.dy = oben - l[1];
  return s;
}

// Zeichnet die Drohne mit Mitte (x,y). m = Bildschirm-Pixel je Bild-Pixel
function drohne(g, n, x, y, m, t, neigung, haltung) {
  g.save();
  g.translate(x, y + Math.sin(t * 4.5) * 8 * m);
  g.rotate(neigung);
  g.scale(m, m);
  g.imageSmoothingQuality = "high";
  g.translate(-B / 2, -H / 2);
  if (NEU[n]) {
    g.drawImage(roh[n], haltung * B, 0, B, H, 0, 0, B, H);
    antrieb(g, NEU[n], t);
    return g.restore();
  }
  const [l, r, halb, linse] = NABEN[n];
  const rb = rotoren[n], hoch = HOCH[n] || 0;
  g.drawImage(drohnen[n][haltung], 0, 0);
  [l, r].forEach(([hx, hy], i) => {
    const y = hy - hoch;
    if (hoch) {
      // Mast von der alten Nabe nach oben
      g.fillStyle = "#14161b"; g.fillRect(hx - 4, y, 8, hoch - 2);
      g.fillStyle = "#777d88"; g.fillRect(hx - 2.5, y, 5, hoch - 2);
      g.fillStyle = "#b9bfc9"; g.fillRect(hx - 1.5, y, 1.5, hoch - 2);
    }
    g.drawImage(rb, hx - rb.width / 2, y + rb.dy);
    // Glanzpunkt läuft gleichmäßig auf dem Blattkreis mit
    const w = t * 9 + i * 1.7;
    g.fillStyle = `rgba(235,245,255,${0.45 + 0.2 * Math.sin(w)})`;
    for (const s of [1, -1]) { g.beginPath(); g.ellipse(hx + s * Math.cos(w) * (halb - 6), y + s * Math.sin(w) * 2, 5, 1.6, 0, 0, 7); g.fill(); }
    g.drawImage(roh[n], hx - 6, hy - 9, 12, 12, hx - 6, y - 9, 12, 12); // Nabenkappe obenauf
  });
  g.globalCompositeOperation = "lighter";
  const puls = 0.65 + 0.1 * Math.sin(t * 2.5);
  for (const [px, py, rad, a] of [[linse[0], linse[1], 17, puls], [l[0], l[1] + 40, 9, 0.4]]) {
    const v = g.createRadialGradient(px, py, 0, px, py, rad);
    v.addColorStop(0, `rgba(90,225,255,${a})`); v.addColorStop(1, "rgba(90,225,255,0)");
    g.fillStyle = v; g.beginPath(); g.arc(px, py, rad, 0, 7); g.fill();
  }
  g.restore();
}

// Arbeit sichtbar (Animations-Chat): beim Greifen zieht ein Strahl die Beute hoch, im Stand sucht sie ab und zu den Boden ab
function strahl(g, x, y, unten, t, greift) {
  const zyklus = (t % 5) / 5;
  if (!greift && zyklus > 0.25) return;
  const hell = greift ? 1 : 0.55 * Math.sin((zyklus / 0.25) * Math.PI);
  const mitte = x + (greift ? 0 : Math.sin((zyklus / 0.25) * Math.PI * 2) * 12), weit = greift ? 15 : 10;
  const v = g.createLinearGradient(0, y, 0, unten);
  v.addColorStop(0, `rgba(110,225,255,${0.6 * hell})`);
  v.addColorStop(1, "rgba(110,225,255,0)");
  g.fillStyle = v;
  g.beginPath();
  g.moveTo(x - 3, y); g.lineTo(x + 3, y); g.lineTo(mitte + weit, unten); g.lineTo(mitte - weit, unten);
  g.fill();
  if (!greift) return;
  g.fillStyle = "rgba(255,240,180,.95)";
  for (let i = 0; i < 6; i++) {
    const u = (t * 1.6 + i / 6) % 1; // von unten nach oben, zur Mitte hin
    g.fillRect(x + Math.sin(i * 2.4) * weit * (1 - u) - 1, unten - (unten - y) * u - 1, 2.5, 2.5);
  }
}
const roh = [];
function laden(n) {
  if (roh[n] !== undefined) return;
  roh[n] = null;
  const i = new Image();
  i.onload = () => { roh[n] = i; if (!NEU[n]) { drohnen[n] = zerlegen(i, n); rotoren[n] = blatt(i, n); } };
  i.src = `bilder/sammler/${n + 1}.webp`;
}
// Leinwand liegt ueber dem Kasten der Drohne (62×50) mit Rand fuer Mast, Schein und Spur
export function drohneMalen(kasten) {
  const c = document.createElement("canvas"), RX = 60, RY = 30, W = 62 + 2 * RX, Hh = 50 + 2 * RY, S = Math.min(3, devicePixelRatio || 1);
  c.width = W * S; c.height = Hh * S;
  c.style.cssText = `position:absolute;left:${-RX}px;top:${-RY}px;width:${W}px;height:${Hh}px;pointer-events:none`;
  kasten.append(c);
  const g = c.getContext("2d");
  let spur = [], neigung = 0, vorher = 0, altX = null;
  const bild = (jetzt) => {
    requestAnimationFrame(bild);
    const n = +kasten.dataset.nr || 0;
    laden(n);
    if (!roh[n] || !kasten.offsetParent || jetzt - vorher * 1000 < (window.EFFEKTE === "voll" ? 15 : 30)) return; // Akku: 30 Bilder je Sekunde
    const t = jetzt / 1000, dt = Math.min(0.05, t - vorher) || 0.016;
    vorher = t;
    const m = new DOMMatrix(getComputedStyle(kasten).transform), x = m.m41, y = m.m42;
    const vx = altX === null ? 0 : (x - altX.x) / dt, vy = altX === null ? 0 : (y - altX.y) / dt;
    altX = { x, y };
    neigung += (Math.max(-0.3, Math.min(0.3, vx / 550)) - neigung) * Math.min(1, dt * 9);
    if (Math.hypot(vx, vy) > 30) spur.push({ x, y, t });
    spur = spur.filter((q) => t - q.t < 0.28);
    g.setTransform(S, 0, 0, S, 0, 0);
    g.clearRect(0, 0, W, Hh);
    const mx = RX + 31, my = RY + 25;
    g.globalCompositeOperation = "lighter"; g.lineCap = "round";
    for (let i = 1; i < spur.length; i++) {
      const a = spur[i - 1], b = spur[i], st = 1 - (t - b.t) / 0.28;
      g.strokeStyle = `rgba(70,215,255,${st * 0.65})`; g.lineWidth = 1 + st * 4.5;
      g.beginPath(); g.moveTo(mx + a.x - x, my + a.y - y); g.lineTo(mx + b.x - x, my + b.y - y); g.stroke();
    }
    g.globalCompositeOperation = "source-over";
    const greift = kasten.dataset.haltung === "1";
    if (window.EFFEKTE !== "aus" && (greift || Math.hypot(vx, vy) < 30)) strahl(g, mx, my + 12, Hh, t, greift);
    drohne(g, n, mx, my, 62 / B, t, neigung, greift ? 1 : 0);
  };
  requestAnimationFrame(bild);
}
