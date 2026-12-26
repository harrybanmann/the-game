// Fusions-Effekt (Animations-Chat 2): zwei Raketen holen aus, prallen zusammen, die neue federt heraus.
// Braucht das Ereignis "fusion" mit { nr: 1..6, paar: [i, j], name } – nur beim Anlegen, nie beim Laden.
// ?v wie in index.html, sonst laedt der Browser anim.js doppelt und jeder Effekt spielt zweimal
import { effekt } from "./anim.js?v=170";

const bild = (name) => Object.assign(new Image(), { src: "bilder/faehigkeiten/" + name + ".webp" });
const klemm = (x) => Math.min(1, Math.max(0, x));
const federn = (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2; // schiesst kurz ueber 1 hinaus

export function fusionEffekt({ nr, paar, name }) {
  const teile = paar.map((i) => bild(i)), neu = bild("fusion-" + nr);
  const zeichnen = (g, b, x, y, gr) => b.complete && b.naturalWidth && g.drawImage(b, x - gr / 2, y - gr / 2, gr, gr);
  effekt(2.2, (g, u, w, h) => {
    const x = w / 2, y = h * 0.42, an = klemm(u / 0.1) * klemm((1 - u) / 0.15);
    g.globalAlpha = an;
    g.fillStyle = "rgba(3,8,20,.7)";
    g.fillRect(0, 0, w, h);
    if (u < 0.42) {
      // erst ausholen (nach aussen), dann beschleunigt aufeinander zu
      const weit = u < 0.18 ? 0.26 + 0.09 * Math.sin(klemm(u / 0.18) * Math.PI / 2) : 0.35 * (1 - klemm((u - 0.18) / 0.24) ** 3);
      teile.forEach((b, i) => zeichnen(g, b, x + (i ? 1 : -1) * w * weit, y, 86));
      return;
    }
    const p = klemm((u - 0.42) / 0.28), v = g.createRadialGradient(x, y, 0, x, y, w * 0.6);
    v.addColorStop(0, `rgba(255,235,170,${1 - p * 0.6})`);
    v.addColorStop(1, "rgba(0,0,0,0)");
    g.globalCompositeOperation = "lighter";
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    if (p < 1) {
      g.strokeStyle = `rgba(150,240,255,${1 - p})`;
      g.lineWidth = 8 * (1 - p) + 1;
      g.beginPath();
      g.arc(x, y, 20 + p * w * 0.55, 0, 6.29);
      g.stroke();
    }
    g.globalCompositeOperation = "source-over";
    zeichnen(g, neu, x, y, 150 * federn(p));
    g.textAlign = "center";
    g.font = "700 20px system-ui, sans-serif";
    g.fillStyle = "#ffe9a8";
    g.fillText(name, x, y + 108 + 20 * (1 - p));
  });
}

globalThis.addEventListener?.("fusion", (e) => fusionEffekt(e.detail));
