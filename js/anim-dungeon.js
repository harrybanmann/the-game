// Dungeons (Animations-Chat 2): vor jeder Kammer und vor dem Waechter faehrt die Sicht durch den gemalten Bunker-Gang.
// Liest nur die Leiste #dungeon-leiste; Fackellicht und Kammer-Anzeige macht die Buehne.
import { effekt, aus } from "./anim.js?v=171";

// Welche Stelle steht in der Leiste? "" = kein Dungeon
export const stelle = (text) => (/Wächter/.test(text || "") ? "w" : (/Kammer (\d+)/.exec(text || "") || [])[1] || "");

let ort = "", gang = null, glut = null;
const bildVon = (name) => Object.assign(new Image(), { src: "bilder/effekte/" + name + ".webp" });
const laden = () => ((glut ||= bildVon("10-glut-rauch-8x256x256")), (gang ||= bildVon("09-bunker-gang-750x1624")));

export function gangLauf(waechter) {
  const bild = laden();
  effekt(1.4, (g, u, w, h) => {
    if (!bild.complete || !bild.naturalWidth) return;
    g.globalAlpha = Math.max(0, Math.min(1, u / 0.12, (1 - u) / 0.25));
    // weich anfahren und abbremsen, auf das Tor am Ende zu (im Bild bei 50 % / 49 %)
    const nah = 1 + 1.5 * u * u * (3 - 2 * u), mass = Math.max(w / bild.naturalWidth, h / bild.naturalHeight) * nah;
    const fx = bild.naturalWidth * 0.5, fy = bild.naturalHeight * 0.49;
    g.drawImage(bild, w * 0.5 - fx * mass, h * 0.49 - fy * mass, bild.naturalWidth * mass, bild.naturalHeight * mass);
    if (waechter) {
      g.fillStyle = `rgba(255,40,30,${0.22 * u * (1 + Math.sin(u * 30) * 0.4)})`;
      g.fillRect(0, 0, w, h);
    }
    // gemalte Glut links und rechts unten, als Schleife mit 10 Bildern pro Sekunde
    if (!glut.complete || !glut.naturalWidth) return;
    const fw = glut.naturalWidth / 8, gr = w * 0.6, i = Math.floor(u * 14);
    for (const [x, versatz] of [[-gr * 0.3, 0], [w - gr * 0.7, 3]]) g.drawImage(glut, fw * ((i + versatz) % 8), 0, fw, glut.naturalHeight, x, h - gr, gr, gr);
  });
}

function pruefen() {
  if (document.hidden) return; // Stelle merken, sonst liefe der Gang nach jeder Rueckkehr neu
  const leiste = document.getElementById("dungeon-leiste");
  const neu = stelle(leiste?.textContent);
  if (neu === ort) return;
  ort = neu;
  if (ort && !aus()) gangLauf(ort === "w");
}
if (typeof document !== "undefined") {
  laden(); // vorab, damit schon der erste Gang ein Bild hat
  setInterval(pruefen, 100);
}
