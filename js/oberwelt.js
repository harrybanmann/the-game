// Nachtliste 22: Oberwelt des Bunkers. Läuft von selbst: Gegner des Zeitalters (klein) greifen von beiden Seiten an,
// der Geschützturm in der Mitte dreht sich zum Ziel und schießt (Harry 25.12.).
// Ausschnitte [x, Breite, Höhe] aus buehne/img/gegner3-zNN.webp: Fahrzeug und Flieger (die stehen dort in einem Stück), wie GD in buehne/index.html.
const G = [[[294,392,297],[690,262,241]],[[278,385,302],[667,313,220]],[[306,383,296],[693,320,191]],[[240,381,295],[625,256,217]],[[289,384,288],[677,304,239]],[[329,396,319],[729,318,201]],[[299,391,305],[694,307,177]],[[366,385,266],[755,318,201]],[[334,399,194],[737,291,233]],[[311,367,365],[682,329,348]],[[278,398,231],[680,306,220]],[[302,396,286],[702,306,225]]];
const zwei = (n) => String(n).padStart(2, "0");
// Mehr Gegner je Welle, je höher die Mech-Evo ist.
import { mauern, HALT } from "./mauer.js?v=170";
export const wellenGroesse = (evo) => 3 + Math.min(12, Math.max(1, evo));

// Harry 25.12.: nur modern. Bilder 1-3 zeigen Holz und Armbrust, darum Stufe 1-12 auf Bild 4-12.
// Mitte je Zeitalter.
const MITTE_BIS = 12;
export const mitteBild = (za) => "bilder/bunker/oberwelt-mitte-z" + zwei(Math.min(MITTE_BIS, Math.max(1, za))) + ".webp";
export const wehrBild = (stufe) => Math.max(1, stufe);
// Schussart je Turm-Stufe (so sehen die Rohre auf den Bildern aus); "+r" = dazu eine Rakete
const ART = ["kugel", "kugel", "gatling", "kanone", "kanone", "gatling+r", "kanone+r", "schiene", "laser", "laser", "laser+r", "laser"]; // Harry 25.12.: Laser-Tuerme schiessen Strahlen, keine Kugeln
// Ein Eintrag je Rohr: [quer, laengs] zur Muendungsmitte (4-fach Bildpixel, aus lauf-000), bei Lasern dazu die Strahldicke (= Rohrdurchmesser).
// Mehrere Rohre feuern als Salve 1-2-3-4, leicht versetzt (Harry 25.12.).
export const ROHRE = {
  2: [[-27, 0], [32, 0]],
  7: [[-23, 0], [30, 0]],
  8: [[0, 0, 7]],
  9: [[-62, -29, 4], [-30, 0, 4], [9, -29, 4], [34, 0, 4]],
  10: [[0, 0, 10]],
  11: [[0, 0, 10], [54, -63, 3.5]],
  12: [[-40, -24, 4.5], [-17, 0, 4.5], [15, -24, 4.5], [38, 0, 4.5]],
};
// Jede Waffe hat ihre eigene Strahlfarbe, alle Rohre einer Waffe dieselbe (Harry 25.12.)
export const STRAHLFARBE = { 8: "#cfe9ff", 9: "#4ce6ff", 10: "#5dff7a", 11: "#b46bff", 12: "#ffd23f" };
export const VERSATZ = 0.09; // Sekunden zwischen zwei Rohren einer Salve
// Minigun-Laeufe drehen (Harry 25.12.): Drehbilder lauf-WWW-p0/p1/p2.webp, je 20 Grad weiter
export const DREHBILDER = [3, 6];
export const schussArt = (stufe) => ART[Math.min(12, Math.max(1, stufe)) - 1];
// Maße aus bilder/bunker/turm.json: Breite, Höhe, Drehpunkt, Mündung (Bildpixel), Maßstab, Kragenmitte
const TURM = [[150,72,53,43,149,22,1,53],[160,78,64,46,159,20,1,64],[155,81,54,48,154,29,1,54],[180,81,58,48,179,29,1,58],[172,93,58,55,171,39,1,58],[167,88,67,52,166,37,1,67],[182,87,75,52,181,35,1,75],[185,90,66,54,184,38,1,66],[171,91,63,54,170,32,1,63],[171,92,68,55,170,40,1,68],[179,107,74,64,178,53,1,74],[200,121,81,72,199,55,0.92,81]];
// Seite (-1 links, 1 rechts) und Neigung (positiv = nach unten) vom Drehpunkt zum Ziel; der Kragen begrenzt die Neigung
export const zielWinkel = (dx, dy) => ({ seite: dx < 0 ? -1 : 1, neigung: Math.max(-0.6, Math.min(0.6, Math.atan2(dy, Math.abs(dx) || 1))) });
const STRAHL = 0.26; // Sekunden: schiesst heraus, steht, laeuft zum Ziel hin aus
const LADEN = 0.14; // Glut an der Muendung, bevor der Strahl kommt
const typ0 = (art) => art.replace("+r", "");
const DREHKRANZ = 141; // Unterkante des Turms in der 640x360-Fläche, Kragenmitte auf x = 320

// Turm aus Einzelteilen (Harry 25.12.: Sockel steht, das Geschuetz dreht sich auf der Platte und nur es geht hoch und runter).
// Masse: bilder/bunker/turm-NN-teile/*.json, Bilder 4-fach.
const DREH = [416, 309];
// Muendung je Ansicht und Stufe (aus den JSON-Dateien). Neue Stufe: Ordner turm-NN-teile + eine Zeile hier.
// Alle 12 Stufen abgenommen (Harry 25.12.).
export const TEILE = {
  1: { "000": [795, 309], "022": [802, 368], "045": [722, 434], "068": [627, 455], "090": [416, 486], "112": [205, 455], "135": [110, 434], "158": [30, 368], "180": [37, 309] },
  2: { "000": [794, 309], "022": [753, 391], "045": [712, 447], "068": [603, 456], "090": [416, 423], "112": [229, 456], "135": [120, 447], "158": [79, 391], "180": [38, 309] },
  3: { "000": [797, 309], "022": [795, 368], "045": [747, 437], "068": [670, 474], "090": [415, 441], "112": [162, 474], "135": [85, 437], "158": [37, 368], "180": [35, 309] },
  4: { "000": [795, 309], "022": [736, 373], "045": [708, 425], "068": [626, 465], "090": [416, 497], "112": [206, 465], "135": [124, 425], "158": [96, 373], "180": [37, 309] },
  5: { "000": [795, 309], "022": [735, 380], "045": [687, 435], "068": [604, 449], "090": [415, 476], "112": [228, 449], "135": [145, 435], "158": [97, 380], "180": [37, 309] },
  6: { "000": [793, 309], "022": [782, 399], "045": [754, 461], "068": [669, 485], "090": [416, 461], "112": [163, 485], "135": [78, 461], "158": [50, 399], "180": [39, 309] },
  8: { "000": [795, 309], "022": [767, 403], "045": [738, 443], "068": [636, 480], "090": [416, 462], "112": [196, 480], "135": [94, 443], "158": [65, 403], "180": [37, 309] },
  9: { "000": [797, 309], "022": [755, 374], "045": [727, 415], "068": [633, 451], "090": [416, 436], "112": [199, 451], "135": [105, 415], "158": [77, 374], "180": [35, 309] },
  10: { "000": [793, 309], "022": [700, 377], "045": [672, 413], "068": [626, 427], "090": [414, 455], "112": [206, 427], "135": [160, 413], "158": [132, 377], "180": [39, 309] },
  11: { "000": [796, 309], "022": [683, 386], "045": [657, 423], "068": [621, 456], "090": [417, 428], "112": [211, 456], "135": [175, 423], "158": [149, 386], "180": [36, 309] },
  7: { "000": [796, 309], "022": [685, 378], "045": [671, 418], "068": [607, 451], "090": [416, 452], "112": [225, 451], "135": [161, 418], "158": [147, 378], "180": [36, 309] },
  12: { "000": [793, 309], "022": [741, 397], "045": [704, 424], "068": [626, 457], "090": [416, 437], "112": [206, 457], "135": [128, 424], "158": [91, 397], "180": [39, 309] },
};
const WINKEL = Object.keys(TEILE[1]).sort(); // 9 Ansichten in 22,5-Grad-Schritten
export const ansicht = (gier) => WINKEL[Math.round(Math.min(180, Math.max(0, gier)) / 22.5)];
// Drehen auf der Platte als gedaempfte Feder: faehrt weich an und bremst weich ab (gier in Grad, 0 = rechts, 180 = links)
export function dreheZu(turm, ziel, dt) {
  for (; dt > 1e-9; dt -= 1 / 60) {
    const h = Math.min(1 / 60, dt);
    turm.gv += ((ziel - turm.gier) * 36 - turm.gv * 12) * h; // ca. 0,6 s fuer eine halbe Drehung
    turm.gier += turm.gv * h;
  }
}
const bilder = {};
const bild = (src) => bilder[src] || (bilder[src] = Object.assign(new Image(), { src }));
const sanft = (ist, soll, dt, tempo) => ist + (soll - ist) * Math.min(1, dt * tempo);

export function oberwelt(canvas, werte) {
  const c = canvas.getContext("2d"), BODEN = 300;
  let gegner = [], schuesse = [], salve = [], blitze = [], funken = [], offen = 0, pause = 0, takt = 0, feuer = 0, alt = 0, laeuft = false, nr = 0;
  const turm = { seite: 1, neigung: 0, ruck: 0, ziel: null, gier: 0, gv: 0, dreh: 0, tempo: 0, rohr: 0 };
  const stufe = (w) => Math.min(12, wehrBild(w.geschuetz));
  const einzeln = (w) => !!TEILE[stufe(w)]; // Harry 25.12.: alle 12 Stufen abgenommen
  const drehpunkt = (w) => {
    if (einzeln(w)) return [320, DREHKRANZ - (500 - DREH[1]) / 4];
    const [, h, px, py, , , mal, mitteX] = TURM[stufe(w) - 1];
    return [320 + (px - mitteX) * mal * turm.seite, DREHKRANZ - (h - py) * mal];
  };
  let wall = null; // Mauer nur in der Probe (werte().mauerStufe)
  const muendung = (w, [quer, laengs] = [0, 0]) => {
    if (einzeln(w)) {
      const [x, y] = drehpunkt(w), l = (TEILE[stufe(w)]["000"][0] - DREH[0] + laengs) / 4 - turm.ruck, n = turm.neigung;
      return [x + (l * Math.cos(n) - (quer / 4) * Math.sin(n)) * turm.seite, y + l * Math.sin(n) + (quer / 4) * Math.cos(n)];
    }
    const [, , px, py, mx, my, mal] = TURM[stufe(w) - 1], [x, y] = drehpunkt(w), n = turm.neigung;
    const dx = (mx - px - turm.ruck) * mal, dy = (my - py) * mal;
    return [x + (dx * Math.cos(n) - dy * Math.sin(n)) * turm.seite, y + dx * Math.sin(n) + dy * Math.cos(n)];
  };
  const mitte = (g) => [g.x, BODEN - (g.art ? 108 : 32)];
  function schritt(dt, w) {
    if (!offen && !gegner.length && (pause -= dt) <= 0) (offen = wellenGroesse(w.evo)), (pause = 2);
    if (offen && (takt -= dt) <= 0) {
      const seite = nr++ % 2 ? -1 : 1, art = Math.random() < 0.3 ? 1 : 0;
      offen--, (takt = 0.55);
      // ganz von außen; Halt mit Abstand zum Bunker (der reicht von 185 bis 455)
      gegner.push({ art, seite, x: 320 + seite * 390, halt: 320 + seite * (w.mauerStufe ? HALT + Math.random() * 12 : 190 + Math.random() * 90), leben: (2 + Math.random() * 2) * (w.mauerStufe ? 5 : 1), tot: 0, hieb: Math.random() });
    }
    if (w.mauerStufe) {
      wall ??= mauern(c, bild, BODEN);
      wall.schritt(dt, w.mauerStufe);
    }
    for (const g of gegner) {
      if (w.mauerStufe && !g.tot && Math.abs(g.x - g.halt) < 6) {
        // am Ziel: ausholen und zuschlagen; Flieger rammen weiter oben
        if ((g.hieb += dt) >= 1) (g.hieb = Math.random() * 0.2), wall.treffer(g.seite, g.art ? 75 + Math.random() * 20 : 14 + Math.random() * 30);
      }
      if (g.tot) g.tot += dt;
      else g.x += Math.sign(g.halt - g.x) * Math.min(Math.abs(g.halt - g.x), Math.max(12, Math.min(75 + 25 * g.art, Math.abs(g.halt - g.x) * 1.6)) * dt); // bremst weich ab
    }
    // Ziel halten, bis es stirbt: so schwenkt der Turm nicht dauernd hin und her
    if (!turm.ziel || turm.ziel.tot || !gegner.includes(turm.ziel)) turm.ziel = gegner.filter((g) => !g.tot && Math.abs(g.x - 320) < 300).sort((a, b) => Math.abs(a.x - 320) - Math.abs(b.x - 320))[0] || null;
    const art = schussArt(stufe(w)), z = turm.ziel;
    turm.ruck = sanft(turm.ruck, 0, dt, 9);
    turm.tempo = sanft(turm.tempo, z ? 420 : 0, dt, z ? 8 : 2.5); // Walze laeuft an und trudelt aus
    turm.dreh = (turm.dreh + turm.tempo * dt) % 100000;
    if (z) {
      const [px, py] = drehpunkt(w), [zx, zy] = mitte(z), soll = zielWinkel(zx - px, zy - py);
      let dreht = false;
      if (einzeln(w)) {
        const gier = soll.seite > 0 ? 0 : 180;
        dreheZu(turm, gier, dt);
        dreht = Math.abs(turm.gier - gier) > 6;
        turm.seite = turm.gier < 90 ? 1 : -1;
      } else turm.seite = sanft(turm.seite, soll.seite, dt, 9);
      if (einzeln(w)) soll.neigung = Math.min(0.42, soll.neigung); // Rohr nicht ins Dach tauchen
      turm.neigung = sanft(turm.neigung, dreht ? 0 : soll.neigung, dt, 7); // beim Drehen liegt das Rohr waagerecht
      if ((feuer -= dt) <= 0 && !dreht && Math.abs(turm.seite - soll.seite) < 0.12 && Math.abs(turm.neigung - soll.neigung) < 0.12) {
        const schnell = art.startsWith("gatling") ? 0.45 : art.startsWith("kanone") || art.startsWith("plasma") ? 1.35 : 1;
        feuer = (0.6 - 0.03 * w.geschuetz) * schnell;
        const rohre = (einzeln(w) && ROHRE[stufe(w)]) || [[0, 0]];
        const laser = /laser|schiene/.test(art);
        const kraft = (1 + w.geschuetz * 0.15) * schnell;
        feuer = Math.max(feuer, rohre.length * VERSATZ + (laser ? LADEN + 0.3 : 0.2)); // Pause nach der Salve
        rohre.forEach((rohr, i) => salve.push({ rohr, i, n: rohre.length, warte: i * VERSATZ + (laser ? LADEN : 0), ziel: z, kraft: kraft / rohre.length, typ: art.replace("+r", ""), laser }));
        if (art.endsWith("+r") && Math.random() < 0.4) schuesse.push({ typ: "rakete", x: px, y: py - 14, ziel: z, kraft, v: 60, rx: turm.seite * 40, ry: -200 });
      }
    } else turm.neigung = sanft(turm.neigung, 0, dt, 3);
    for (const a of salve) {
      if ((a.warte -= dt) > 0) continue;
      const [x, y] = muendung(w, a.rohr), farbe = STRAHLFARBE[stufe(w)] || "#4ce6ff", dick = a.rohr[2] || 6;
      turm.ruck = a.typ === "gatling" ? 5 : a.typ === "kanone" ? 16 : 11; // jeder Schuss der Salve stoesst einzeln zurueck
      if (a.laser) {
        const [zx, zy] = mitte(a.ziel);
        schuesse.push({ typ: a.typ, x, y, zx, zy: zy + (a.i - (a.n - 1) / 2) * 9, t: 0, farbe, dick }); // am Ziel leicht versetzt, damit man jeden Strahl sieht
        blitze.push({ x, y, t: 0, r: dick + 2, farbe });
        spritzen(zx, schuesse.at(-1).zy, farbe, 7 + dick);
        treffer(a.ziel, a.kraft);
      } else {
        blitze.push({ x, y, t: 0, r: a.typ === "kanone" ? 16 : 10, blau: a.typ === "plasma" });
        schuesse.push({ typ: a.typ, x, y, ziel: a.ziel, kraft: a.kraft, v: a.typ === "plasma" ? 330 : a.typ === "kanone" ? 430 : 620 });
      }
    }
    salve = salve.filter((a) => a.warte > 0);
    for (const s of schuesse) {
      if (s.t !== undefined) {
        s.weg = (s.t += dt) > STRAHL;
        continue;
      }
      const [zx, zy] = mitte(s.ziel), dx = zx - s.x, dy = zy - s.y, d = Math.hypot(dx, dy) || 1;
      if (s.typ === "rakete") {
        // steigt erst, kippt dann ins Ziel und wird schneller
        s.v = Math.min(520, s.v + 520 * dt);
        s.rx = sanft(s.rx, (dx / d) * s.v, dt, 5);
        s.ry = sanft(s.ry, (dy / d) * s.v, dt, 5);
      } else (s.rx = (dx / d) * s.v), (s.ry = (dy / d) * s.v);
      if (d <= Math.max(14, Math.hypot(s.rx, s.ry) * dt)) {
        s.weg = true;
        blitze.push({ x: zx, y: zy, t: 0, r: s.typ === "kanone" || s.typ === "rakete" ? 24 : 9, blau: s.typ === "plasma" });
        spritzen(zx, zy, s.typ === "plasma" ? "#5adcff" : "#ffb84a", s.typ === "kanone" || s.typ === "rakete" ? 16 : 7);
        treffer(s.ziel, s.kraft);
      } else (s.x += s.rx * dt), (s.y += s.ry * dt);
    }
    schuesse = schuesse.filter((s) => !s.weg);
    for (const b of blitze) b.t += dt;
    blitze = blitze.filter((b) => b.t < 0.18);
    for (const p of funken) (p.t += dt), (p.vy += 420 * dt), (p.x += p.vx * dt), (p.y += p.vy * dt);
    funken = funken.filter((p) => p.t < p.ende);
    gegner = gegner.filter((g) => g.tot < 0.35);
  }
  // Funken am Einschlag
  function spritzen(x, y, farbe, n) {
    for (let i = 0; i < n && funken.length < 90; i++) {
      const w = Math.random() * 6.28, v = 60 + Math.random() * 180;
      funken.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 80, t: 0, ende: 0.2 + Math.random() * 0.3, farbe });
    }
  }
  // weicher Lichtfleck: weisser Kern, farbiger Rand, laeuft ins Nichts aus
  function glut(x, y, radius, farbe, deck) {
    if (radius <= 0 || deck <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.25, farbe);
    g.addColorStop(1, farbe + "00");
    (c.globalAlpha = Math.min(1, deck)), (c.fillStyle = g);
    c.beginPath(), c.arc(x, y, radius, 0, 6.29), c.fill();
  }
  function strahlMalen(s) {
    const u = s.t / STRAHL, kopf = Math.min(1, u / 0.18), schwanz = Math.max(0, (u - 0.5) / 0.5), voll = 1 - schwanz * schwanz;
    const punkt = (p) => [s.x + (s.zx - s.x) * p, s.y + (s.zy - s.y) * p], [ax, ay] = punkt(schwanz * 0.85), [bx, by] = punkt(kopf);
    const flimmer = 1 + 0.12 * Math.sin(s.t * 90);
    for (const [mal, farbe, deck] of [[4, s.farbe, 0.1], [2.2, s.farbe, 0.28], [1.1, s.farbe, 0.9], [0.45, "#fff", 1]]) {
      (c.lineWidth = s.dick * mal * voll * flimmer), (c.strokeStyle = farbe), (c.globalAlpha = deck * Math.min(1, voll * 1.6));
      c.beginPath(), c.moveTo(ax, ay), c.lineTo(bx, by), c.stroke();
    }
    for (let i = 0; i < 5; i++) { // Lichtperlen, die den Strahl entlanglaufen
      const [px, py] = punkt(Math.min(kopf, (i / 5 + s.t * 5) % 1));
      glut(px, py, s.dick * 1.1 * voll, s.farbe, 0.8 * voll);
    }
    glut(s.x, s.y, s.dick * 4.5 * (1 - u), s.farbe, 1 - u); // Muendungsblitz
    if (u < 0.45) { // Blitzstern an der Muendung
      const l = s.dick * 5 * (1 - u / 0.45);
      (c.strokeStyle = "#fff"), (c.lineWidth = 1.5), (c.globalAlpha = 1 - u / 0.45);
      for (const [dx, dy] of [[1, 0], [0, 1], [0.6, 0.6], [0.6, -0.6]]) c.beginPath(), c.moveTo(s.x - dx * l, s.y - dy * l), c.lineTo(s.x + dx * l, s.y + dy * l), c.stroke();
    }
    if (kopf === 1) { // Einschlag: Glut und Ring
      glut(s.zx, s.zy, s.dick * 3.5 * voll * flimmer, s.farbe, voll);
      (c.strokeStyle = s.farbe), (c.lineWidth = 2 * (1 - u)), (c.globalAlpha = 1 - u);
      c.beginPath(), c.arc(s.zx, s.zy, s.dick * (1 + u * 5), 0, 6.29), c.stroke();
    }
  }
  function treffer(g, kraft) {
    g.blitz = 0.12;
    if (!g.tot && (g.leben -= kraft) <= 0) g.tot = 0.001;
  }
  function teileMalen(n) {
    const v = ansicht(turm.gier), teil = (name) => bild("bilder/bunker/turm-" + zwei(n) + "-teile/" + name + ".webp");
    const phasen = DREHBILDER.includes(n) ? ["-p0", "-p1", "-p2"] : [""]; // hoechstens 21 Bilder je Sekunde
    const stueck = [teil("sockel"), teil("lafette-" + v), teil("geschuetz-" + v), teil("lauf-" + v + phasen[Math.floor(turm.dreh / 20) % phasen.length])];
    for (const k of WINKEL) teil("lafette-" + k), teil("geschuetz-" + k), phasen.forEach((p) => teil("lauf-" + k + p)); // alle Ansichten vorab, sonst fehlt der Turm kurz beim ersten Drehen
    if (stueck.some((i) => !i.complete || !i.naturalWidth)) return;
    const [sockel, lafette, geschuetz, lauf] = stueck, [mx, my] = TEILE[n][v];
    const lang = Math.hypot(mx - DREH[0], my - DREH[1]), zurueck = (turm.ruck * 4) / lang; // Rueckstoss: nur der Lauf, zur Drehachse hin
    // Neigen: Geschuetz und Lauf um den Zapfen; links gespiegelt, von vorn nur ein paar Pixel schieben
    const rohr = (img, x, y) => {
      c.save();
      c.translate(DREH[0], DREH[1] + (v === "090" ? turm.neigung * 30 : 0));
      if (v !== "090") c.rotate(turm.neigung * (v > "090" ? -1 : 1));
      c.drawImage(img, x - DREH[0], y - DREH[1]);
      c.restore();
    };
    c.save();
    c.translate(320, DREHKRANZ);
    c.scale(0.25, 0.25);
    c.translate(-DREH[0], -500);
    c.drawImage(sockel, 0, 0);
    c.drawImage(lafette, 0, 0);
    const rueck = () => rohr(lauf, (DREH[0] - mx) * zurueck, (DREH[1] - my) * zurueck);
    if (v === "000" || v === "180") rueck(), rohr(geschuetz, 0, 0);
    else rohr(geschuetz, 0, 0), rueck();
    c.restore();
  }
  function turmMalen(w) {
    if (einzeln(w)) return teileMalen(stufe(w));
    const n = stufe(w), [b, h, px, py, , , mal, mitteX] = TURM[n - 1], img = bild("bilder/bunker/turm-" + zwei(n) + ".webp");
    if (!img.complete || !img.naturalWidth) return;
    const kragen = Math.round(h * 0.78);
    const breit = Math.abs(turm.seite) < 0.15 ? 0.15 * Math.sign(turm.seite || 1) : turm.seite; // beim Umdrehen nie ganz flach
    c.save();
    c.translate(320, DREHKRANZ);
    c.scale(breit * mal, mal); // gespiegelt um die Kragenmitte
    // Drehkragen (untere 22 %) steht still
    c.drawImage(img, 0, kragen, b, h - kragen, -mitteX, kragen - h, b, h - kragen);
    c.translate(px - mitteX, py - h);
    c.rotate(turm.neigung);
    c.drawImage(img, 0, 0, b, kragen + 2, -px - turm.ruck, -py, b, kragen + 2);
    c.restore();
  }
  function malen(w, t) {
    const grund = bild(mitteBild(w.za));
    c.clearRect(0, 0, 640, 360);
    if (grund.complete && grund.naturalWidth) c.drawImage(grund, 0, 0, 640, 360);
    if (w.mauerStufe && wall) wall.hinten();
    turmMalen(w);
    if (w.mauerStufe && wall) wall.malen();
    const blatt = bild("buehne/img/gegner3-z" + zwei(w.za) + ".webp");
    for (const g of gegner) {
      const [x, b, h] = G[w.za - 1][g.art], hoch = g.art ? 50 : 62, breit = (hoch * b) / h, faehrt = Math.abs(g.halt - g.x) > 1;
      // Flieger schweben deutlich höher, Fahrzeuge rumpeln nur beim Fahren
      const huepf = g.tot ? -g.tot * 60 : g.art ? 95 + Math.sin(t / 260 + g.halt) * 7 : faehrt ? Math.abs(Math.sin(t / 90 + g.x / 12)) * 2 : 0;
      g.blitz = Math.max(0, (g.blitz || 0) - 0.05);
      c.save();
      c.globalAlpha = g.tot ? Math.max(0, 1 - g.tot / 0.35) : 1;
      // Hieb: kurz zurueck, dann nach vorn gegen die Mauer
      const hb = w.mauerStufe && !faehrt && !g.tot ? g.hieb : 0, stoss = hb > 0.85 ? -(hb - 0.85) * 130 : hb > 0.6 ? (hb - 0.6) * 40 : hb < 0.12 ? -(0.12 - hb) * 160 : 0;
      c.translate(g.x + g.seite * (g.blitz * 30 + stoss), BODEN - huepf);
      if (g.seite < 0) c.scale(-1, 1); // Bild schaut nach links: links kommende spiegeln
      if (blatt.complete && blatt.naturalWidth) c.drawImage(blatt, x, 0, b, h, -breit / 2, -hoch, breit, hoch);
      c.restore();
    }
    if (w.mauerStufe && wall) wall.funken();
    c.save();
    c.lineCap = "round";
    for (const s of schuesse) {
      if (s.t !== undefined) {
        c.globalCompositeOperation = "lighter";
        strahlMalen(s);
        (c.globalAlpha = 1), (c.globalCompositeOperation = "source-over");
        continue;
      }
      const d = Math.hypot(s.rx || 1, s.ry || 0), lang = s.typ === "rakete" ? 12 : s.typ === "kanone" ? 8 : 14;
      c.strokeStyle = s.typ === "plasma" ? "#5fe0ff" : s.typ === "rakete" ? "#d8dde3" : "#ffd66b";
      c.lineWidth = s.typ === "plasma" ? 10 : s.typ === "kanone" ? 7 : s.typ === "rakete" ? 5 : 3;
      c.beginPath(), c.moveTo(s.x, s.y), c.lineTo(s.x - ((s.rx || 0) / d) * (s.typ === "plasma" ? 1 : lang), s.y - ((s.ry || 0) / d) * (s.typ === "plasma" ? 1 : lang)), c.stroke();
      if (s.typ === "rakete") (c.fillStyle = "#ff9a3c"), c.fillRect(s.x - ((s.rx || 0) / d) * 15 - 2, s.y - ((s.ry || 0) / d) * 15 - 2, 5, 5);
    }
    c.globalCompositeOperation = "lighter";
    for (const b of blitze) {
      const u = b.t / 0.18;
      glut(b.x, b.y, b.r * (1 + u * 1.2), b.farbe || (b.blau ? "#5adcff" : "#ffbe50"), 1 - u);
    }
    for (const p of funken) { // Funken als kurze Striche
      (c.strokeStyle = p.farbe), (c.lineWidth = 2.2), (c.globalAlpha = 1 - p.t / p.ende);
      c.beginPath(), c.moveTo(p.x, p.y), c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03), c.stroke();
    }
    for (const a of salve) if (a.laser && a.warte < LADEN) { // Glut sammelt sich an jeder Muendung
      const [x, y] = muendung(werte(), a.rohr), v = 1 - a.warte / LADEN;
      glut(x, y, (a.rohr[2] || 6) * 2.5 * v, STRAHLFARBE[stufe(werte())] || "#4ce6ff", v);
    }
    c.globalAlpha = 1;
    c.restore();
  }
  function bildlauf(t) {
    // Akku: nur solange sichtbar, etwa 25 Bilder je Sekunde; bei Effekte „aus“ ein Standbild.
    if (!canvas.offsetParent || document.hidden) return void (laeuft = false);
    if (window.EFFEKTE !== "aus") requestAnimationFrame(bildlauf);
    else laeuft = false;
    const w = werte();
    if (t - alt < (einzeln(w) ? 15 : 39)) return; // Turm aus Teilen: volle Bildrate, sonst ruckelt das Drehen
    const dt = Math.min(0.1, (t - alt) / 1000);
    alt = t;
    if (window.EFFEKTE !== "aus") schritt(dt, w);
    malen(w, t);
  }
  return () => {
    if (laeuft) return;
    laeuft = true;
    requestAnimationFrame(bildlauf);
    if (window.EFFEKTE === "aus") setTimeout(() => ((alt = 0), requestAnimationFrame(bildlauf)), 600); // Bilder nachladen
  };
}
