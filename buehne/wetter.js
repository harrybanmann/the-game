// Wetter in der Welt (Harry 25.12.): je Zeitalter eigene Arten, startet zufaellig und laesst wieder nach.
// Aus, bis Harry die Probe abgenommen hat: nur mit window.WETTER ('zufall' oder eine Art) sichtbar.
(() => {
  // je Zeitalter verschieden (Harry 25.12.)
  const ARTEN = {
    1: ['schnee', 'regen', 'nebel'], 2: ['sand', 'regen', 'gewitter'], 3: ['regen', 'gewitter', 'blaetter'],
    4: ['regen', 'gewitter', 'nebel', 'schnee', 'schneeregen'], 5: ['blaetter', 'regen', 'nebel'], 6: ['smog', 'regen', 'asche'],
    7: ['schnee', 'schneeregen', 'nebel'], 8: ['smog', 'gewitter', 'schneeregen'], 9: ['sauerregen', 'smog', 'sand'],
    10: ['regen', 'nebel', 'schneeregen'], 11: ['asche', 'funken', 'gewitter'], 12: ['schnee', 'funken', 'regen'],
  };
  // Flug-Teilchen: fall/quer = Tempo, pendel = Schaukeln, r = Groesse, tint = Faerbung des Himmels
  const FLUG = {
    schnee: { n: 230, fall: 85, quer: 30, pendel: 26, r: [2.5, 8], farben: ['255,255,255'], tint: ['200,215,240', 0.16] },
    sand: { n: 420, fall: 40, quer: 620, pendel: 10, r: [1.4, 3.2], farben: ['150,105,55', '246,214,150'], tint: ['176,122,62', 0.42] },
    blaetter: { n: 120, fall: 80, quer: 110, pendel: 60, r: [7, 14], farben: ['214,140,52', '176,84,40', '224,178,70'], blatt: true, tint: ['120,80,40', 0.14] },
    asche: { n: 260, fall: 55, quer: 30, pendel: 24, r: [3, 7], farben: ['200,194,188', '60,54,52', '255,150,80'], tint: ['52,40,36', 0.36] },
    funken: { n: 190, fall: -95, quer: 30, pendel: 30, r: [3.5, 9], farben: ['255,190,80', '255,120,40'], hell: true, tint: ['90,30,10', 0.16] },
  };
  const DUNST = { nebel: '214,222,230', smog: '164,128,78' };
  // im Spiel nur das Abgenommene; die Probe setzt window.WETTER_ALLE und zeigt alles
  const FREI = ARTEN; // Harry 25.12.: Wetter in allen 12 Zeitaltern passt
  // Einstellung „Wetter-Effekte“ (Harry 26.12.): pause = Faktor für die Pause dazwischen, menge = Anteil der Teilchen
  const STUFEN = { keine: null, selten: { pause: 4, menge: 0.4 }, wenig: { pause: 2, menge: 0.65 }, viel: { pause: 1, menge: 1 } };
  const BLENDE = 6, R = Math.random, zwischen = (a, b) => a + R() * (b - a);
  let st = { art: null, t: 0, ende: zwischen(15, 45), wahl: null }, teile = [], blitz = 0, naechster = 4, wolke = null;
  // Staerke 0..1: blendet ein, steht, blendet aus
  const staerke = (t, ende) => Math.max(0, Math.min(1, t / BLENDE, (ende - t) / BLENDE));
  function weiter(s, dt, arten, wahl, tempo, pause = 1) {
    if (wahl !== s.wahl) s = { art: wahl === 'zufall' ? null : wahl, t: 0, ende: wahl === 'zufall' ? (pause > 1 ? zwischen(30, 90) * pause : 2) : Infinity, wahl };
    s.t += dt * tempo;
    if (s.t >= s.ende) s = s.art ? { art: null, t: 0, ende: zwischen(30, 90) * pause, wahl } : { art: arten[Math.floor(R() * arten.length)], t: 0, ende: zwischen(30, 70), wahl };
    return s;
  }
  const flocken = {}; // weiche Flocken je Farbe
  let nass = [];
  function flocke(farbe) {
    if (!flocken[farbe]) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 32;
      const g = cv.getContext('2d'), v = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      v.addColorStop(0, 'rgba(' + farbe + ',1)');
      v.addColorStop(0.5, 'rgba(' + farbe + ',.85)');
      v.addColorStop(1, 'rgba(' + farbe + ',0)');
      g.fillStyle = v;
      g.fillRect(0, 0, 32, 32);
      flocken[farbe] = cv;
    }
    return flocken[farbe];
  }
  function flug(c, dt, wind, k, halb, a, liste = teile) {
    c.globalAlpha = a.tint[1] * k;
    c.fillStyle = 'rgb(' + a.tint[0] + ')';
    c.fillRect(0, 0, 540, 960);
    const soll = Math.ceil(a.n * halb * k);
    while (liste.length < soll) liste.push({ x: R() * 640 - 50, y: R() * 900 - 20, z: zwischen(0.35, 1), p: R() * 6.28, f: Math.floor(R() * a.farben.length) });
    if (liste.length > soll) liste.length = soll;
    if (a.hell) c.globalCompositeOperation = 'lighter';
    for (const p of liste) {
      p.p += dt * (1.2 + p.z);
      p.x += (a.quer * wind * p.z + Math.sin(p.p) * a.pendel) * dt;
      p.y += a.fall * p.z * dt;
      if (p.y > 900) (p.y = -20), (p.x = R() * 640 - 50);
      if (p.y < -30) (p.y = 890), (p.x = R() * 640 - 50);
      if (p.x > 570) p.x = -30;
      if (p.x < -40) p.x = 560;
      const d = (a.r[0] + (a.r[1] - a.r[0]) * p.z) * 2;
      c.globalAlpha = k * (0.45 + 0.55 * p.z);
      if (a.blatt) {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.p * 0.7);
        c.scale(1, 0.25 + 0.75 * Math.abs(Math.sin(p.p)));
        c.fillStyle = 'rgb(' + a.farben[p.f] + ')';
        c.beginPath();
        c.moveTo(-d / 2, 0);
        c.quadraticCurveTo(0, -d / 2, d / 2, 0);
        c.quadraticCurveTo(0, d / 2, -d / 2, 0);
        c.fill();
        c.restore();
      } else {
        const lang = a.quer > 200 ? 8 : 1; // Sand fliegt als Streifen
        c.drawImage(flocke(a.farben[p.f]), p.x - (d * lang) / 2, p.y - d / 2, d * lang, d);
      }
    }
    c.globalCompositeOperation = 'source-over';
  }
  let eigen = null; // eigene Ebene: die Lagen der Welt sind je nach Tageszeit ausgeblendet
  function flaeche() {
    if (!eigen) {
      const cv = document.createElement('canvas');
      cv.className = 'wetter';
      cv.width = 540;
      cv.height = 960;
      cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;pointer-events:none';
      document.getElementById('tz').after(cv);
      eigen = cv.getContext('2d');
    }
    eigen.clearRect(0, 0, 540, 960);
    return eigen;
  }
  function malen(dt, wind, z) {
    const wahl = window.WETTER, arten = (window.WETTER_ALLE ? ARTEN : FREI)[z], E = window.EFFEKTE, c = wahl || eigen ? flaeche() : null;
    const stufe = STUFEN[window.WETTER_STUFE === undefined ? 'selten' : window.WETTER_STUFE];
    if (!stufe || !wahl || !arten || E === 'aus' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const vorher = st.art;
    st = weiter(st, dt, arten, wahl, window.WETTER_TEMPO || 1, stufe.pause);
    if (st.art !== vorher) (teile = []), (nass = []);
    if (!st.art) return;
    const k = window.WETTER_SOFORT && wahl !== 'zufall' ? 1 : staerke(st.t, st.ende), halb = (E === 'sparsam' ? 0.5 : 1) * stufe.menge;
    c.save();
    c.globalCompositeOperation = 'source-over';
    if (DUNST[st.art]) nebel(c, dt, wind, k, halb, st.art);
    else if (FLUG[st.art]) flug(c, dt, wind, k, halb, FLUG[st.art]);
    else if (st.art === 'schneeregen') { // Regen mit nassen Flocken dazwischen
      regen(c, dt, wind, k, halb * 0.6, false);
      flug(c, dt, wind, k, halb * 0.45, { ...FLUG.schnee, fall: 260, pendel: 8 }, nass);
    } else regen(c, dt, wind, k, halb, st.art === 'gewitter', st.art === 'sauerregen');
    c.restore();
  }
  function regen(c, dt, wind, k, halb, sturm, sauer) {
    c.globalAlpha = (sturm ? 0.42 : 0.22) * k; // Himmel wird dunkel
    c.fillStyle = sauer ? '#1c2a10' : '#141c2e';
    c.fillRect(0, 0, 540, 960);
    const soll = (sturm ? 300 : 190) * halb * k, schraeg = (sturm ? 190 : 80) * wind;
    while (teile.length < soll) teile.push({ x: R() * 700 - 160, y: R() * 900 - 100, z: zwischen(0.45, 1), boden: zwischen(700, 880), auf: 0 });
    if (teile.length > soll) teile.length = Math.ceil(soll);
    c.lineCap = 'round';
    c.strokeStyle = sauer ? '#b6f25a' : '#cfe0f5';
    for (const p of teile) {
      if (p.auf > 0) { // Spritzer am Boden
        p.auf -= dt;
        c.globalAlpha = Math.max(0, p.auf / 0.18) * 0.5 * k;
        c.lineWidth = 1;
        c.beginPath();
        c.ellipse(p.x, p.boden, (8 - p.auf * 30) * p.z, (3 - p.auf * 11) * p.z, 0, 0, 6.29);
        c.stroke();
        if (p.auf <= 0) (p.x = R() * 700 - 160), (p.y = -zwischen(0, 120));
        continue;
      }
      const vy = (sturm ? 980 : 760) * p.z, vx = schraeg * p.z;
      p.x += vx * dt;
      p.y += vy * dt;
      if (p.y >= p.boden) { p.y = p.boden; p.auf = 0.18; continue; }
      c.globalAlpha = (sauer ? 1 : 0.8) * Math.max(0.55, p.z) * k;
      c.lineWidth = (sauer ? 3.6 : 2.6) * p.z;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x - (vx / vy) * 30 * p.z, p.y - 30 * p.z);
      c.stroke();
    }
    if (!sturm) return;
    if ((naechster -= dt) <= 0) (naechster = window.WETTER_SOFORT ? zwischen(2, 3.5) : zwischen(4, 10)), (blitz = 0.45), (window.BLITZ_X = zwischen(60, 480));
    if (blitz <= 0) return;
    blitz -= dt;
    const hell = Math.max(0, blitz / 0.45) * (blitz > 0.3 || blitz < 0.2 ? 1 : 0.25) * k; // flackert zweimal
    c.globalAlpha = 0.45 * hell;
    c.fillStyle = '#dfe8ff';
    c.fillRect(0, 0, 540, 960);
    let x = window.BLITZ_X, y = 0, i = 0;
    const zacken = [[x, y]];
    while (y < 420) (x += Math.sin(window.BLITZ_X * ++i) * 22), (y += 42), zacken.push([x, y]); // gleiche Form, solange der Blitz steht
    for (const [breit, farbe, deck] of [[9, '#8fb4ff', 0.35], [3, '#fff', 1]]) {
      c.globalAlpha = deck * hell;
      c.strokeStyle = farbe;
      c.lineWidth = breit;
      c.beginPath();
      zacken.forEach(([a, b], j) => (j ? c.lineTo(a, b) : c.moveTo(a, b)));
      c.stroke();
    }
  }
  function nebel(c, dt, wind, k, halb, art) {
    if (!wolke || wolke.art !== art) {
      wolke = document.createElement('canvas');
      wolke.width = wolke.height = 128;
      wolke.art = art;
      const g = wolke.getContext('2d'), v = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      v.addColorStop(0, 'rgba(' + DUNST[art] + ',.9)');
      v.addColorStop(0.6, 'rgba(' + DUNST[art] + ',.45)');
      v.addColorStop(1, 'rgba(' + DUNST[art] + ',0)');
      g.fillStyle = v;
      g.fillRect(0, 0, 128, 128);
    }
    const soll = Math.round(34 * halb);
    while (teile.length < soll) teile.push({ x: R() * 900 - 180, y: zwischen(430, 800), w: zwischen(220, 420), v: zwischen(5, 18), p: R() * 6 });
    c.globalAlpha = (art === 'smog' ? 0.38 : 0.22) * k; // Dunst ueber alles
    c.fillStyle = 'rgb(' + DUNST[art] + ')';
    c.fillRect(0, 0, 540, 960);
    for (const p of teile) {
      p.x += p.v * wind * dt;
      p.p += dt * 0.3;
      if (p.x - p.w / 2 > 560) p.x = -p.w / 2 - 20;
      c.globalAlpha = k * (0.3 + 0.1 * Math.sin(p.p));
      c.drawImage(wolke, p.x - p.w / 2, p.y - p.w / 6, p.w, p.w / 3);
    }
  }
  const api = { malen, staerke, weiter, ARTEN, STUFEN };
  // Eigene Schleife: das Wetter haengt nicht daran, ob die Welt-Bilder schon geladen sind. Zeitalter steht in body[data-wetter].
  window.wetterMalen = () => {};
  if (typeof requestAnimationFrame === 'function') {
    let alt = 0;
    const lauf = (jetzt) => {
      requestAnimationFrame(lauf);
      if (window.NURMENUE || jetzt - alt < 32 || !(window.WETTER || eigen) || !document.getElementById('tz')) return;
      const dt = Math.min(0.1, (jetzt - alt) / 1000);
      alt = jetzt;
      malen(dt, 0.75 + 0.45 * Math.sin((jetzt / 1000) * 0.23), +document.body.dataset.wetter);
    };
    requestAnimationFrame(lauf);
  }
  globalThis.WETTERTEST = api;
})();
