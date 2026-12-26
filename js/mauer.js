// Mauer links und rechts vom Bunker (Harry 25.12.): Treffer nur als Funken.
// Harry 26.12.: „die Mauer sollte dauerhaft bleiben und nicht neu auftauchen“: steht sofort, nimmt keinen Schaden, kein Einsturz.
// Mauer als geschlossenes Viereck um den Bunker (Harry 25.12.), ganz ruhig. Bilder je Stufe: mauer-ring-NN-hinten/-vorne.webp (1280x720),
// dazu bunker-vorn-zNN.webp, weil der Bunker ins Hintergrundbild gemalt ist. Zeichnen: hinten(), dann Turm, dann malen().
export const RING = 210; // aeussere Ecke, Abstand von der Bildmitte (640x360)
export const HALT = 244; // hier bleiben die Gegner stehen und schlagen zu
const HOCH = 105; // Wandhoehe, fuer Funken
const R = Math.random;

export function zustand() {
  return { wackeln: 0, blitz: 0 };
}
export function treffen(m) {
  m.wackeln = 0.3;
  m.blitz = 0.12;
}
export function altern(m, dt) {
  m.wackeln = Math.max(0, m.wackeln - dt);
  m.blitz = Math.max(0, m.blitz - dt);
}

export function mauern(c, bild, boden) {
  const m = zustand(); // ein Schaden fuer den ganzen Ring: er faellt nie halb
  let stufe = 0, teile = [];
  const energie = () => stufe === 3 || stufe === 4 || stufe >= 10; // Energie-Mauern spritzen Licht statt Steine
  function splitter(x, y, n, seite, staub) {
    for (let i = 0; i < n && teile.length < 140; i++) {
      teile.push({
        x: x + (R() - 0.5) * 14, y: y + (R() - 0.5) * 18, vx: seite * (20 + R() * 130) * (staub ? 0.35 : 1), vy: staub ? -10 - R() * 35 : -60 - R() * 150,
        t: 0, ende: staub ? 0.7 + R() * 0.6 : 0.35 + R() * 0.45, staub, r: staub ? 7 + R() * 11 : 2 + R() * 3.5,
        farbe: staub ? "#b9a890" : energie() ? (R() < 0.4 ? "#ffffff" : "#5ff0ff") : ["#c9bfa9", "#8d8579", "#a86a44"][Math.floor(R() * 3)],
      });
    }
  }
  function treffer(seite, hoehe) {
    treffen(m);
    const x = 320 + seite * RING, y = boden - (hoehe ?? 20 + R() * 60);
    splitter(x, y, energie() ? 14 : 10, seite, false);
    splitter(x, y, 2, seite, true);
    teile.push({ x, y, t: 0, ende: 0.16, ring: true, r: 30, farbe: energie() ? "#5ff0ff" : "#ffd27a" });
  }
  function schritt(dt, neu) {
    if (neu !== stufe) (stufe = neu), (teile = []), Object.assign(m, zustand());
    altern(m, dt);
    const seite = R() < 0.5 ? -1 : 1;
    for (const p of teile) {
      p.t += dt;
      if (p.ring) continue;
      p.vy += (p.staub ? -8 : 520) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (!p.staub && p.y > boden) (p.y = boden), (p.vy *= -0.35), (p.vx *= 0.6);
    }
    teile = teile.filter((p) => p.t < p.ende);
  }
  const tafel = document.createElement("canvas"), t = tafel.getContext("2d");
  const bilder = () => {
    const nn = String(stufe).padStart(2, "0");
    const b = ["mauer-ring-" + nn + "-hinten", "mauer-ring-" + nn + "-vorne", "bunker-vorn-z01"].map((n) => bild("bilder/bunker/" + n + ".webp"));
    return b.every((i) => i.complete && i.naturalWidth) ? b : null;
  };
  // eine Wand-Ebene zeichnen, mit kurzem Aufblitzen beim Treffer
  function ebene(img) {
    tafel.width = 1280;
    tafel.height = 720;
    t.drawImage(img, 0, 0, 1280, 720);
    t.globalCompositeOperation = "source-atop";
    if (m.blitz > 0) (t.fillStyle = "rgba(255,255,255," + m.blitz * 2.5 + ")"), t.fillRect(0, 0, 1280, 720);
    c.drawImage(tafel, 0, 0, 640, 360);
  }
  function hinten() {
    const b = bilder();
    if (!b) return;
    ebene(b[0]);
    c.drawImage(b[2], 0, 0, 640, 360);
  }
  function malen() {
    const b = bilder();
    if (b) ebene(b[1]);
  }
  function funken() {
    c.save();
    c.lineCap = "round";
    for (const p of teile) {
      const u = p.t / p.ende;
      if (p.ring) {
        (c.globalAlpha = 1 - u), (c.strokeStyle = p.farbe), (c.lineWidth = 4 * (1 - u));
        c.beginPath(), c.arc(p.x, p.y, p.r * (0.3 + u), 0, 6.29), c.stroke();
      } else {
        (c.globalAlpha = p.staub ? 0.4 * (1 - u) : 1 - u * u), (c.fillStyle = p.farbe);
        c.beginPath(), c.arc(p.x, p.y, p.staub ? p.r * (0.6 + u) : p.r, 0, 6.29), c.fill();
      }
    }
    c.restore();
  }
  return { schritt, hinten, malen, funken, treffer };
}
