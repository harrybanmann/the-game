// Neuer Held aus Teilen (Grafik-Chat, Vorschau Version 56, 28.11.2026): je Zeitalter Körper mit Helm/Rüstung/Hose,
// Handschuh vorne und hinten, Schuhe, Schwert und Schild. Die Teile wurden aus der Vorschau fertig berechnet
// (bilder/held2/z{nr}/*.png, Lage in data/held2.json) und hier wie in der Vorschau bewegt: Ruhe, Laufen, Schlag, Block.
// Gleiche Schnittstelle wie heldBlatt() in blatt.js.

// Rechenraum der Vorschau ("lokal"): Fußpunkt bei (1000, 1713), Ausschnitt x 480..2420, y -60..1780.
const AUS = { x0: 480, x1: 7600, y0: -660, y1: 1780 }; // rechts viel Platz: Fernwaffen-Geschosse fliegen bis zum Gegner (bis ~370 CSS-Pixel) // oben 600 mehr Platz: das Schwert holt beim Hieb weit über den Kopf aus
const FUSS = { x: 1000, y: 1713 };
export const HELD_MASS = 0.056; // CSS-Pixel je lokaler Einheit (Held etwa 85 px groß)

import { fernVon, fernAnim, fernBilderLaden } from "./fernwaffen.js?v=103";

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

let m3 = null; // Grundkörper, nackte Hände/Füße, Gesichter, Schichten je Zeitalter (Grafik V70, 29.11.2026)
let nackt = null;
const schichten = {};
const koerper = {};
export async function held2Laden(version) {
  if (meta) return meta;
  [meta, m3] = await Promise.all(["held2", "held3"].map((n) => fetch(`data/${n}.json?v=` + version).then((r) => r.json())));
  meta.version = version;
  return meta;
}
export const gesichtNamen = () => (m3 ? m3.gesichter : []);

function nacktLaden() {
  if (!nackt) {
    const namen = ["g", "f", "f2", "fV", "fH", ...m3.gesichter.map((_, i) => "gesicht" + i)];
    nackt = Promise.all(namen.map((n) => bild(`bilder/held3/${n}.webp?v=${meta.version}`))).then((b) => {
      if (b.some((x) => !x)) return null;
      const t = {};
      namen.forEach((n, i) => (t[n] = b[i]));
      return t;
    });
  }
  return nackt;
}
function schichtLaden(nr, lay) {
  const k = nr + lay;
  if (!schichten[k])
    schichten[k] = Promise.all([bild(`bilder/held3/z${nr}/${lay}.webp?v=${meta.version}`), bild(`bilder/held3/z${nr}/${lay}X.webp?v=${meta.version}`)]);
  return schichten[k];
}
// Körper mit Hose, Rüstung und Helm (je eigenes Zeitalter) einmal zusammensetzen und merken.
const LAGEN = ["hose", "ruest", "helm"];
function koerperBauen(a, N) {
  const k = LAGEN.map((l) => a[l] || 0).join("-");
  if (!koerper[k])
    koerper[k] = Promise.all(LAGEN.map((l) => (a[l] ? schichtLaden(a[l], l) : null))).then((sch) => {
      const s = m3.sc, c = document.createElement("canvas");
      c.width = c.height = Math.round(1024 * s);
      const g = c.getContext("2d");
      const r = m3.g;
      g.drawImage(N.g, r.x * s, r.y * s, r.w * s, r.h * s);
      sch.forEach((x, i) => {
        const t = x && m3.teile[a[LAGEN[i]]][LAGEN[i]];
        if (!t || !x[1]) return;
        g.globalCompositeOperation = "destination-out";
        g.drawImage(x[1], t.x * s, t.y * s, t.w * s, t.h * s);
      });
      g.globalCompositeOperation = "source-over";
      sch.forEach((x, i) => {
        const t = x && m3.teile[a[LAGEN[i]]][LAGEN[i]];
        if (t && x[0]) g.drawImage(x[0], t.x * s, t.y * s, t.w * s, t.h * s);
      });
      return c;
    });
  return koerper[k];
}
// Alles, was für eine Ausstattung gebraucht wird: {k: Körper, N: nackte Teile, T: {nr: Teile des Zeitalters}}
async function ausstattungLaden(a) {
  const N = await nacktLaden();
  if (!N) return null;
  const nrs = [...new Set(["hand", "schuh", "waffe", "schild"].map((p) => a[p]).filter(Boolean))];
  const tl = await Promise.all(nrs.map((nr) => teileLaden(nr)));
  const T = {};
  nrs.forEach((nr, i) => (T[nr] = tl[i]));
  if (tl.some((x) => !x)) return null;
  // Fernwaffe (Grafik-Chat 2.12.2026): ersetzt in den Zeitaltern mit Fernwaffe Schwert und Schild am Helden.
  // Ohne Waffe schießt der Held mit der Schleuder aus Zeitalter 1 (Harry 2.12.2026: kein Nahkampf mehr).
  const fw = fernVon(a.waffe || 1, a.fern);
  const FB = fw ? await fernBilderLaden(fw, meta.version) : null;
  return { k: await koerperBauen(a, N), N, T, F: fw && FB ? { w: fw, B: FB } : null };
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

// ===== Held-Bewegung aus der Grafik-Vorschau V80 (1.12.2026, The-Game-Animationen-Code.js) =====
// Ruhe und Block: Geminis HERO_ANIM. Hieb nur von oben nach unten mit Schwungbogen: heroAtk (Ablauf 1,4 s,
// Treffer bei 45 %). Koordinaten wie in der Vorschau: Körper-Drehpunkt (964,1600), Boden y=1713.
const lerp = (a, b, k) => a + (b - a) * k;
const bez = (A, C, B, k) => { const m = 1 - k; return [m * m * A[0] + 2 * m * k * C[0] + k * k * B[0], m * m * A[1] + 2 * m * k * C[1] + k * k * B[1], lerp(A[2], B[2], k)]; };
const eIn = (k) => k * k * k;
const eBack = (k) => { const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const HERO_ANIM = (function () {
  function clamp01(t) { return Math.max(0, Math.min(1, t)); }
  function easeInOutQuad(t) { t = clamp01(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOutBack(t, overshoot = 1.4) { t = clamp01(t); const c1 = overshoot, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function getHeroPose(time, mode = "idle") {
    const pose = { bodyX: 0, bodyY: 0, bodyRot: 0, bodyScaleY: 1, frontHandX: 1123, frontHandY: 1267, frontHandRot: 0, swordAngle: -14, backHandX: 1290, backHandY: 1270, backHandRot: 0, shieldX: 1420, shieldY: 1230, shieldRot: 0, shieldScale: 1, frontFootX: 950, frontFootY: 1713, frontFootRot: 0, rearFootX: 1085, rearFootY: 1701, rearFootRot: 0, swordTrailAlpha: 0, shake: 0 };
    const syncFrontHandRot = () => { pose.frontHandRot = (pose.swordAngle + 14) * 0.85; };
    const syncShieldToBackHand = (offsetX = 130, offsetY = -40) => { const rad = (pose.shieldRot * Math.PI) / 180, cos = Math.cos(rad), sin = Math.sin(rad); pose.shieldX = pose.backHandX + offsetX * cos - offsetY * sin; pose.shieldY = pose.backHandY + offsetX * sin + offsetY * cos; };
    if (mode === "stand") return pose;
    if (mode === "idle") {
      const loop = 2.4, u = (((time % loop) + loop) % loop) / loop, breath = Math.sin(u * Math.PI * 2), breathDelayed = Math.sin((u - 0.12) * Math.PI * 2);
      pose.bodyY = Math.max(-10, -breath * 6); pose.bodyScaleY = 1 + breath * 0.012; pose.bodyRot = -breath * 0.8;
      pose.frontHandX = 1123 + breathDelayed * 4; pose.frontHandY = 1267 - breathDelayed * 8; pose.swordAngle = -14 - breathDelayed * 2.2; syncFrontHandRot();
      pose.backHandX = 1290 + breathDelayed * 3; pose.backHandY = 1270 - breathDelayed * 6; pose.backHandRot = -breathDelayed * 1.2; pose.shieldRot = -breathDelayed * 1.5; syncShieldToBackHand(130, -40);
      return pose;
    }
    // block
    const loop = 1.8, u = (((time % loop) + loop) % loop) / loop;
    if (u < 0.16) { const p = easeOutBack(u / 0.16, 1.35);
      pose.bodyX = lerp(0, -34, p); pose.bodyY = lerp(0, 22, p); pose.bodyRot = lerp(0, -5.5, p); pose.bodyScaleY = lerp(1, 0.95, p);
      pose.frontHandX = lerp(1123, 1015, p); pose.frontHandY = lerp(1267, 1305, p); pose.swordAngle = lerp(-14, -46, p); syncFrontHandRot();
      pose.backHandX = lerp(1290, 1235, p); pose.backHandY = lerp(1270, 1140, p); pose.backHandRot = lerp(0, -8, p); pose.shieldRot = lerp(0, -7, p); pose.shieldScale = lerp(1, 1.07, p); syncShieldToBackHand(125, -45);
    } else if (u < 0.34) { const p = (u - 0.16) / 0.18, impact = Math.sin(p * Math.PI);
      pose.bodyX = -34 - impact * 22; pose.bodyY = 22 + impact * 10; pose.bodyRot = -5.5 - impact * 3.5; pose.bodyScaleY = 0.95 - impact * 0.025;
      pose.frontHandX = 1015 - impact * 16; pose.frontHandY = 1305 + impact * 8; pose.swordAngle = -46 - impact * 6; syncFrontHandRot();
      pose.backHandX = 1235 - impact * 28; pose.backHandY = 1140 + impact * 12; pose.backHandRot = -8 - impact * 5; pose.shieldRot = -7 - impact * 7; pose.shieldScale = 1.07 + impact * 0.04; syncShieldToBackHand(125, -45);
      pose.shake = impact * 0.85;
    } else if (u < 0.68) { const p = easeInOutQuad((u - 0.34) / 0.34), brace = Math.sin(p * Math.PI) * 3;
      pose.bodyX = -34 + brace; pose.bodyY = 22 - brace * 0.5; pose.bodyRot = -5.5 + p * 1.0; pose.bodyScaleY = 0.95 + p * 0.01;
      pose.frontHandX = 1015 + p * 12; pose.frontHandY = 1305 - p * 6; pose.swordAngle = -46 + p * 4; syncFrontHandRot();
      pose.backHandX = 1235 + brace; pose.backHandY = 1140; pose.backHandRot = -8; pose.shieldRot = -7 + p * 1.5; pose.shieldScale = 1.07 - p * 0.02; syncShieldToBackHand(125, -45);
    } else { const p = easeOutBack((u - 0.68) / 0.32, 1.15);
      pose.bodyX = lerp(-34, 0, p); pose.bodyY = lerp(22, 0, p); pose.bodyRot = lerp(-4.5, 0, p); pose.bodyScaleY = lerp(0.96, 1, p);
      pose.frontHandX = lerp(1027, 1123, p); pose.frontHandY = lerp(1299, 1267, p); pose.swordAngle = lerp(-42, -14, p); syncFrontHandRot();
      pose.backHandX = lerp(1235, 1290, p); pose.backHandY = lerp(1140, 1270, p); pose.backHandRot = lerp(-8, 0, p); pose.shieldRot = lerp(-5.5, 0, p); pose.shieldScale = lerp(1.05, 1, p); syncShieldToBackHand(130, -40); }
    const stanceShift = u < 0.68 ? clamp01(u / 0.16) : 1 - easeInOutQuad((u - 0.68) / 0.32);
    pose.frontFootX = 950 - stanceShift * 8; pose.rearFootX = 1085 + stanceShift * 10;
    return pose;
  }
  return getHeroPose;
})();
function heroAtk(t) {
  const T = 1.4, u = (((t % T) + T) % T) / T;
  const R = { bodyX: 0, bodyY: 0, bodyRot: 0, bodyScaleY: 1, fx: 1123, fy: 1267, sa: -14, bx: 1290, by: 1270, br: 0, sr: 0 }, W = { bodyX: -46, bodyY: 12, bodyRot: -9.5, bodyScaleY: 0.97, fx: 965, fy: 950, sa: -108, bx: 1225, by: 1245, br: -6, sr: -8 }, I = { bodyX: 62, bodyY: 18, bodyRot: 10.5, bodyScaleY: 0.95, fx: 1315, fy: 1390, sa: 34, bx: 1345, by: 1260, br: 5, sr: 6 };
  const mix = (A, B, k) => { const o = {}; for (const n in A) o[n] = lerp(A[n], B[n], k); return o; };
  let P, tr = 0, sh = 0;
  if (u < 0.34) { const k = ss(u / 0.34); P = mix(R, W, k); const h = bez([1123, 1267, 0], [1010, 1110, 0], [965, 950, 0], k); P.fx = h[0]; P.fy = h[1]; }
  else if (u < 0.45) { const k = eIn((u - 0.34) / 0.11); P = mix(W, I, k); const h = bez([965, 950, 0], [1285, 1060, 0], [1315, 1390, 0], k); P.fx = h[0]; P.fy = h[1]; tr = Math.min(1, k * 2.5); }
  else if (u < 0.53) { const k = (u - 0.45) / 0.08; P = mix(I, I, 0); tr = 1 - k * 0.5; sh = 1 - k; }
  else { const k = (u - 0.53) / 0.47; P = mix(I, R, eBack(k)); tr = 0.5 * Math.max(0, 1 - k * 4); }
  const a = (P.sr * Math.PI) / 180, sx = P.bx + 130 * Math.cos(a) + 40 * Math.sin(a), sy2 = P.by + 130 * Math.sin(a) - 40 * Math.cos(a);
  return { bodyX: P.bodyX, bodyY: P.bodyY, bodyRot: P.bodyRot, bodyScaleY: P.bodyScaleY, frontHandX: P.fx, frontHandY: P.fy, frontHandRot: (P.sa + 14) * 0.85, swordAngle: P.sa, backHandX: P.bx, backHandY: P.by, backHandRot: P.br, shieldX: sx, shieldY: sy2, shieldRot: P.sr, shieldScale: 1, frontFootX: 950, frontFootY: 1713, frontFootRot: 0, rearFootX: 1085, rearFootY: 1701, rearFootRot: 0, swordTrailAlpha: tr, shake: sh };
}

// Zeichnet den Helden in einer Pose (Ruhe, Block, Hieb). spur(dt): Pose zu einer anderen Zeit (für den Schwungbogen).
function zeichnenPose(cx, A, a, z, HP, spur, fern) {
  const N = A.N, tz = (p) => (a[p] ? A.T[a[p]] : null), mz = (p) => (a[p] ? meta.teile[a[p]] : null);
  const F = meta.F, t = z.t, R = Math.PI / 180;
  cx.save();
  if (HP.shake > 0) cx.translate(Math.sin(t * 95) * 14 * HP.shake, Math.cos(t * 81) * 8 * HP.shake);
  const A0 = [HP.frontFootX - 950, 1713 - HP.frontFootY, HP.frontFootRot], B = [HP.rearFootX - 1085, 1701 - HP.rearFootY, HP.rearFootRot];
  const schatten = (x, p, w, gy) => {
    const kk = Math.max(0.35, 1 - p[1] / (LIFT * 1.3));
    cx.fillStyle = "rgba(0,0,0," + (0.28 * kk).toFixed(3) + ")";
    cx.beginPath();
    cx.ellipse(x + p[0], gy + 6, w * 0.42 * kk, 14 * kk, 0, 0, 7);
    cx.fill();
  };
  const fuss = (img, r, basisB, x, p, sc, gy) => {
    const w = (basisB / F) * sc * 1.06, h = (w * r.h) / r.w;
    const xl = x + p[0] - w / 2, yb = gy - p[1];
    const px = p[2] >= 0 ? xl + w * 0.9 : xl + w * 0.12;
    cx.save(); cx.translate(px, yb); cx.rotate(p[2] * R); cx.drawImage(img, xl - px, -h, w, h); cx.restore();
  };
  schatten(1085, B, (meta.fH / F) * 0.33, GY0 - 12);
  schatten(950, A0, (meta.fV / F) * 0.37, GY0);
  const S = tz("schuh"), sm = mz("schuh");
  fuss(S ? S.sH : N.fH, S ? sm.sH : m3.fH, meta.fH, 1085, B, 0.33, GY0 - 12);
  fuss(S ? S.sV : N.fV, S ? sm.sV : m3.fV, meta.fV, 950, A0, 0.37, GY0);
  cx.translate(0, -115);
  const voll = (img, r, x, y, sc) => cx.drawImage(img, x + (r.x / F) * sc, y + (r.y / F) * sc, (r.w / F) * sc, (r.h / F) * sc);
  const H = tz("hand"), hm = mz("hand");
  // Handschuh (oder nackte Hand) als Faust an einer Stelle: vorne 0,18, hinten 0,14 wie beim Schwert.
  const faust = (vorn, x, y, rot) => {
    cx.save(); cx.translate(x, y); cx.rotate(rot || 0);
    if (vorn) voll(H ? H.h : N.f, H ? hm.h : m3.f, -975 * 0.18, -960 * 0.18, 0.18);
    else voll(H ? H.hh : N.f2, H ? hm.hh : m3.f2, -975 * 0.14, -960 * 0.14, 0.14);
    cx.restore();
  };
  // Fernwaffe: hintere Faust (mit hinterer Waffe) hinter dem Körper
  if (fern) fern.hinten(cx, faust);
  // Körper mit Gesicht
  cx.save();
  cx.translate(964, 1600); cx.rotate(HP.bodyRot * R); cx.scale(1, HP.bodyScaleY); cx.translate(-964, -1600); cx.translate(HP.bodyX, HP.bodyY);
  cx.drawImage(A.k, 0, 0, 1024 / F, 1024 / F);
  if (a.gesicht >= 0 && N["gesicht" + a.gesicht]) {
    const gb = m3.gbox, gr = m3.gesichtGr, s2 = (gb.h / F / 300) * 1.04;
    const w = gr.w * s2, h = gr.h * s2, cxh = (gb.x + gb.w / 2) / F, cyh = (gb.y + gb.h / 2) / F;
    cx.drawImage(N["gesicht" + a.gesicht], cxh - 160 * s2, cyh - h / 2, w, h);
  }
  cx.restore();
  if (fern) {
    fern.vorn(cx, faust);
    fern.effekte(cx);
    cx.restore();
    return;
  }
  // Hintere Hand und Schild
  cx.save(); cx.translate(HP.backHandX, HP.backHandY); cx.rotate(HP.backHandRot * R);
  voll(H ? H.hh : N.f2, H ? hm.hh : m3.f2, -975 * 0.14, -960 * 0.14, 0.14);
  cx.restore();
  const D = tz("schild");
  if (D) {
    const dm = mz("schild").d, wD = 300 * HP.shieldScale, h = (wD * dm.h) / dm.w;
    cx.save(); cx.translate(HP.shieldX, HP.shieldY); cx.rotate(HP.shieldRot * R); cx.drawImage(D.d, -wD / 2, -h / 2, wD, h); cx.restore();
  }
  // Schwert mit Schwungbogen
  const Wf = tz("waffe");
  if (Wf) {
    const w = mz("waffe").w, kk = w.k, wD = w.w * kk, h = w.h * kk, x0 = 5 - w.hg * kk, tipL = x0 + wD;
    const griff = (q) => { const g = q.swordAngle * R; return [q.frontHandX + 110 * Math.cos(g), q.frontHandY + 110 * Math.sin(g)]; };
    const zieh = (q, ang, al) => { const [gX, gY] = griff(q); cx.save(); cx.globalAlpha = al; cx.translate(gX, gY); cx.rotate(ang * R); cx.drawImage(Wf.w, x0, -w.ay * kk, wD, h); cx.restore(); };
    const al = HP.swordTrailAlpha;
    if (spur && al > 0.03) {
      const O = [], I2 = [];
      for (let i = 0; i <= 12; i++) {
        const q = spur(-0.1 + (i * 0.1) / 12), g = q.swordAngle * R, c0 = Math.cos(g), s0 = Math.sin(g), [gX, gY] = griff(q);
        O.push([gX + tipL * c0, gY + tipL * s0]); I2.push([gX + tipL * 0.45 * c0, gY + tipL * 0.45 * s0]);
      }
      cx.save(); cx.beginPath();
      O.forEach((p, i) => (i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])));
      for (let i = I2.length - 1; i >= 0; i--) { const ww = i / (I2.length - 1); cx.lineTo(lerp(O[i][0], I2[i][0], ww), lerp(O[i][1], I2[i][1], ww)); }
      cx.closePath();
      const gr = cx.createLinearGradient(O[0][0], O[0][1], O[O.length - 1][0], O[O.length - 1][1]);
      gr.addColorStop(0, "rgba(255,250,235,0)"); gr.addColorStop(1, "rgba(255,250,235," + (0.75 * al).toFixed(3) + ")");
      cx.fillStyle = gr; cx.fill();
      cx.lineCap = "round";
      for (let i = 1; i < O.length; i++) { const ww = i / (O.length - 1); cx.strokeStyle = "rgba(255,255,255," + (al * ww).toFixed(3) + ")"; cx.lineWidth = 4 + 18 * ww; cx.beginPath(); cx.moveTo(O[i - 1][0], O[i - 1][1]); cx.lineTo(O[i][0], O[i][1]); cx.stroke(); }
      cx.restore();
      const HQ = spur(-0.035), sp = HP.swordAngle - HQ.swordAngle;
      if (al > 0.05) { zieh(HP, HP.swordAngle - sp * 3, 0.12 * al); zieh(HP, HP.swordAngle - sp * 2, 0.2 * al); zieh(HP, HP.swordAngle - sp, 0.32 * al); }
    }
    zieh(HP, HP.swordAngle, 1);
  }
  // Vordere Hand am Schwertgriff
  cx.save(); cx.translate(HP.frontHandX, HP.frontHandY); cx.rotate(HP.frontHandRot * R);
  voll(H ? H.h : N.f, H ? hm.h : m3.f, -975 * 0.18, -960 * 0.18, 0.18);
  cx.restore();
  cx.restore();
}

const SCHLAG_DAUER = 0.6;
const BLOCK_DAUER = 0.7;
const LAUF_TAKT = 0.8;

// Zeichnet den Helden in lokalen Einheiten. z: Zustand {t, laeuft, schlagU (0..1 oder -1), blockK (0..1)}.
function zeichnen(cx, A, a, z) {
  const N = A.N, tz = (p) => (a[p] ? A.T[a[p]] : null), mz = (p) => (a[p] ? meta.teile[a[p]] : null);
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
  let A0 = [0, 0, 0], B = [0, 0, 0];
  if (z.laeuft && !z.standbild) {
    A0 = schritt(wu + 0.05);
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
  schatten(950, A0, (meta.fV / F) * 0.37, GY0);
  // Schuhe nur mit Schuh-Item, sonst nackte Füße
  const S = tz("schuh"), sm = mz("schuh");
  fuss(S ? S.sH : N.fH, S ? sm.sH : m3.fH, meta.fH, 1085, B, 0.33, GY0 - 12);
  fuss(S ? S.sV : N.fV, S ? sm.sV : m3.fV, meta.fV, 950, A0, 0.37, GY0);
  // Körper (leicht mitgedreht beim Schlag, beim Laufen nach vorn geneigt)
  cx.translate(0, -115);
  cx.translate(700, 1500);
  cx.rotate((((z.laeuft && z.schlagU < 0) ? 3 : (sw + 14) * 0.045)) * Math.PI / 180);
  cx.translate(-700, -1500);
  const voll = (img, r, x, y, sc) => cx.drawImage(img, x + (r.x / F) * sc, y + (r.y / F) * sc, (r.w / F) * sc, (r.h / F) * sc);
  cx.drawImage(A.k, 0, 0, 1024 / F, 1024 / F);
  // Gesicht (wählbar, -1 = keins)
  if (a.gesicht >= 0 && N["gesicht" + a.gesicht]) {
    const gb = m3.gbox, gr = m3.gesichtGr, s2 = (gb.h / F / 300) * 1.04;
    const w = gr.w * s2, h = gr.h * s2, cxh = (gb.x + gb.w / 2) / F, cyh = (gb.y + gb.h / 2) / F;
    cx.drawImage(N["gesicht" + a.gesicht], cxh - 160 * s2, cyh - h / 2, w, h);
  }
  // Hintere Hand am Schild (Handschuh nur mit Item)
  const H = tz("hand"), hm = mz("hand");
  voll(H ? H.hh : N.f2, H ? hm.hh : m3.f2, 1290 + bx - 975 * 0.14, sy + by + 40 - 960 * 0.14, 0.14);
  // Schild nur mit Schild-Item
  const D = tz("schild");
  if (D) {
    const dm = mz("schild").d, wD = 300 * bs, h = (wD * dm.h) / dm.w;
    cx.drawImage(D.d, 1420 + bx - wD / 2, sy + by - h / 2, wD, h);
  }
  // Schwert mit Bewegungsspur
  const gx = 1080 + fx, gy = 1240 + fy, thr = (sw * Math.PI) / 180;
  const FX = gx + 150 - 110 * Math.cos(thr), FY = gy - 110 * Math.sin(thr);
  const Wf = tz("waffe");
  if (Wf) {
    const w = mz("waffe").w, kk = w.k, wD = w.w * kk, h = w.h * kk;
    const sp = z.schlagU >= 0 ? sw - pose(Math.max(0, z.schlagU - 0.05))[0] : 0;
    const zieh = (ang, al) => {
      cx.save();
      cx.globalAlpha = al;
      cx.translate(gx + 150, gy);
      cx.rotate((ang * Math.PI) / 180);
      cx.drawImage(Wf.w, 5 - w.hg * kk, -w.ay * kk, wD, h);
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
  voll(H ? H.h : N.f, H ? hm.h : m3.f, -975 * 0.18, -960 * 0.18, 0.18);
  cx.restore();
  cx.restore();
}

// Der Held auf einer Leinwand; Fußpunkt liegt auf der Mitte der Unterkante des Eltern-Elements.
export function held2() {
  let el = null, cv = null, cx = null, za = 0, laeuft = false;
  let schlagSeit = -1, blockSeit = -1, halten = false, T = null, aus = null, bereitCb = [];
  const standbilder = {};
  let schleife = 0;
  const dpr = () => Math.min(3, window.devicePixelRatio || 1);

  // a = Ausstattung {helm, ruest, hose, hand, schuh, waffe, schild: Zeitalter-Nummer oder 0, gesicht: -1..5}
  const schl = (a) => ["helm", "ruest", "hose", "hand", "schuh", "waffe", "schild", "gesicht", "fern"].map((k) => a[k]).join(",");
  function standbildMachen(a, k) {
    ausstattungLaden(a).then((A) => {
      if (!A) return;
      const c = document.createElement("canvas");
      c.width = 200;
      c.height = 260;
      const g = c.getContext("2d");
      // Ausschnitt um den Körper wie beim alten Standbild (Füße unten)
      const s = 260 / 1650;
      g.setTransform(s, 0, 0, s, 100 - 1000 * s, 260 - 1740 * s);
      let fern = null;
      if (A.F) {
        fern = fernAnim(A.F.w, A.F.B);
        fern.schritt(0, 0, { kampf: false, vor: 99, abstand: 1 }, 0);
      }
      zeichnenPose(g, A, a, { t: 0 }, HERO_ANIM(0, "stand"), null, fern);
      standbilder[k] = `url("${c.toDataURL()}")`;
      for (const cb of bereitCb) cb();
    });
  }

  // Kampf-Takt aus dem Spiel: ladung (0..1 bis zum nächsten Schlag) und Abstand zwischen zwei Schlägen.
  let kampfZ = null, letzterTreffer = 0, letzteZeit = 0, fern = null;
  function takt(jetzt) {
    schleife = 0;
    if (!cv || !cv.isConnected || !T) return;
    const t = jetzt / 1000;
    // Maßstab aus der Leinwand selbst (falls sich die Bildschärfe des Geräts seit dem Anlegen geändert hat)
    const d = cv.width / parseFloat(cv.style.width), s = HELD_MASS * d;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.setTransform(s, 0, 0, s, -AUS.x0 * s, -AUS.y0 * s);
    const dt = Math.min(0.05, Math.max(0, t - (letzteZeit || t)));
    letzteZeit = t;
    if (fern) {
      // Fernwaffe: Held steht (oder läuft) und schießt im Takt der Angriffs-Uhr; Treffer = Schuss (siehe schuss()).
      const HP = HERO_ANIM(t, "idle");
      if (laeuft) {
        const wu = (t / LAUF_TAKT) % 1, A0 = schritt(wu + 0.05), B = schritt(wu + 0.55);
        B[1] *= 0.75;
        HP.frontFootX = 950 + A0[0]; HP.frontFootY = 1713 - A0[1]; HP.frontFootRot = A0[2];
        HP.rearFootX = 1085 + B[0]; HP.rearFootY = 1701 - B[1]; HP.rearFootRot = B[2];
        HP.bodyY = Math.cos(4 * Math.PI * wu) * 7; HP.bodyRot = 3;
      }
      let vor = 99;
      const kampf = !!(kampfZ && kampfZ.aktiv && !laeuft);
      if (kampf) vor = Math.max(0, 1 - Math.min(1, kampfZ.p + (jetzt - kampfZ.at) / 1000 / kampfZ.abstand)) * kampfZ.abstand;
      const kp = fern.schritt(t, dt, { kampf, vor, abstand: kampfZ ? kampfZ.abstand : 1 }, HP.bodyY);
      HP.bodyX += kp.x;
      HP.bodyRot += kp.rot;
      zeichnenPose(cx, T, aus, { t }, HP, null, fern);
      schleife = requestAnimationFrame(takt);
      return;
    }
    // Hieb hat Vorrang, solange der Held gerade trifft (auch wenn er dabei nachrückt).
    const trifft = kampfZ && kampfZ.aktiv && letzterTreffer > 0 && jetzt - letzterTreffer < Math.max(1200, 2200 * kampfZ.abstand);
    if (laeuft && !halten && !trifft) {
      zeichnen(cx, T, aus, { t, laeuft: true, schlagU: -1, blockK: 0 });
    } else {
      let HP, spur = null;
      if (halten) HP = HERO_ANIM(0.9, "block"); // Schutz: Schild bleibt vorn
      else if (blockSeit >= 0 && t - blockSeit < 1.0) HP = HERO_ANIM(((t - blockSeit) / 1.0) * 1.8, "block");
      else if (trifft || (kampfZ && kampfZ.aktiv && !laeuft)) {
        // Treffer bei 45 % des Hiebs fällt mit dem Schaden zusammen: nach dem Treffer Ausschwingen, dann neu ausholen.
        const p = Math.min(1, kampfZ.p + (jetzt - kampfZ.at) / 1000 / kampfZ.abstand);
        const HT = ((0.45 + p) % 1) * 1.4;
        HP = heroAtk(HT);
        spur = (dt) => heroAtk(HT + dt);
      } else HP = HERO_ANIM(t, "idle");
      zeichnenPose(cx, T, aus, { t }, HP, spur);
    }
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
    verfuegbar: () => !!(meta && m3),
    zeigen(eltern, a) {
      const nr = schl(a);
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
      aus = a;
      fern = null;
      ausstattungLaden(a).then((t) => {
        if (za !== nr || !t) return;
        T = t;
        fern = t.F ? fernAnim(t.F.w, t.F.B) : null;
        starten();
      });
      if (!standbilder[nr]) standbildMachen(a, nr);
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
    // Ein Treffer des Helden: Hieb-Takt neu ausrichten (Treffer = Aufprall des Schwerts).
    // zielPx: Abstand zum getroffenen Gegner in CSS-Pixeln (für Pfeile, Steine, Bolzen und Funken).
    schlag(zielPx) {
      letzterTreffer = performance.now();
      if (kampfZ) { kampfZ.p = 0; kampfZ.at = letzterTreffer; }
      if (fern) fern.schuss(letzterTreffer / 1000, zielPx > 0 ? FUSS.x + zielPx / HELD_MASS : 0);
    },
    // Welche Fernwaffe der Held gerade trägt (oder null).
    fernwaffe: () => (fern ? fern.w : null),
    fernZustand: () => (fern ? fern.zustand() : null),
    // Wird bei jedem Zeichnen des Kampfes aufgerufen: ladung 0..1, abstand = Sekunden zwischen zwei Schlägen.
    kampf(ladung, abstand, aktiv) {
      kampfZ = { p: Math.max(0, Math.min(1, ladung)), abstand: Math.max(0.15, abstand), at: performance.now(), aktiv: !!aktiv };
    },
    block() {
      blockSeit = jetztS();
    },
    blockHalten(an) {
      halten = !!an;
    },
    standbild: (a) => standbilder[schl(a)] || null,
  };
}
