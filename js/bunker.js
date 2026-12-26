// Bunker (TASK-210 Paket C): 12 Module mit je 12 Stufen. Zahlen aus der Balancing-Notiz Abschnitt 4 (Vorschlag, außer Q57–59).
// Stufe n gibt es ab Zeitalter n, Preis 6 × Tech-Preis. Bleibt bei Zeitreisen.
import { oberwelt } from "./oberwelt.js?v=170";
import { roboterStarten } from "./roboter.js?v=170";

// Oberwelt: Geschütz und Mauer, je 12 Stufen (Zahlen Vorschlag Bau-Chat, Balancing offen).
export const WEHR = [["Geschütz", (n) => "Überfall-Abwehr +" + n + " %"], ["Mauer", (n) => "Überfall nimmt " + 4 * n + " % weniger"]];
export const wehrPruefen = (roh) => WEHR.map((_, i) => Math.min(12, Math.max(0, Math.floor(Number(Array.isArray(roh) && roh[i])) || 0)));
const p = (x) => String(+x.toFixed(2)).replace(".", ",");
export const MODULE = [
  ["01-hauptgebaeude", "Bunker-Quartier", (n) => "Schild " + p(8 + (n - 1) * 16 / 11) + " Std."],
  ["02-energie", "Energie", (n) => "Energie-Tempo +" + 5 * n + " % länger", 4],
  ["03-lager", "Vorratslager", (n) => "Überfall nimmt höchstens " + p(12 - 0.5 * n) + " %, Offline-Geld +" + p(0.5 * n) + " %", 2],
  ["04-sicherheit", "Auto-Geschütz", (n) => "Abwehr " + (20 + 5 * n) + " %, Boss-Schaden +" + p(0.5 * n) + " %", 3],
  ["05-arbeitsplatz", "Epochen-Schürfer", (n) => "+" + p(0.25 * n) + " % Tageseinkommen am Tag", 5],
  ["06-firma", "Widerstands-Depot", (n) => "+" + p(0.25 * n) + " % Tageseinkommen am Tag", 6],
  ["07-tresor", "Tresor", (n) => p(0.25 * n) + " % Zinsen am Tag", 7],
  ["08-handels-terminal", "Handels-Terminal", (n) => "Trading-Gewinn +" + 2 * n + " %", 8],
  ["09-mining-rack", "Mining-Rack", (n) => "Bitcoin-Ertrag +" + 2 * n + " %", 9],
  ["10-missions-zentrale", "Missions-Zentrale", (n) => "Geld aus Belohnungen +" + 3 * n + " %", 10],
  ["11-auto-sammler", "Sammler-Station", (n) => "Geld aus Beute +" + p(0.5 * n) + " %", 11],
  ["12-dungeon-kommando", "Kommandostand", (n) => p(8.3 * n) + " % Chance auf 1 Bauplan mehr", 12],
];
// Reihenfolge im Bild wie in der Notiz. n(nr) zählt dagegen nach der Liste oben (2 Energie, 3 Lager, 4 Geschütz).
const REIHE = [0, 2, 3, 1, 4, 5, 6, 7, 8, 9, 10, 11];
export const MAX = 12;
// Zeitalter, ab dem ein Raum ausgebaut werden kann: Depot 4; Handels-Terminal und Mining-Rack erst mit Bitcoin (einstellungen.freischalten.bitcoin).
export const AB = { 5: 4, 7: 12, 8: 12 };
// Funksprüche von Frau und Tochter (Blatt „Spieltexte & Story“, F2): einer je Stufe des Bunker-Quartiers
const FUNK = ["Hallo mein Schatz... die Notbeleuchtung summt wieder, dank deinen Satoshis. Pass da draußen auf dich auf!", "Papa! Ich habe ein Bild von dir mit der dicken Minigun gemalt. Es hängt jetzt direkt über meinem Bett!", "Die Frischluftfilter laufen wieder ruhig. Das Knacken der Zeitstrahlung draußen macht mir weniger Angst, wenn ich deine Stimme höre.", "Papa, wann kommst du wieder runter? Mama hat gesagt, wenn du alle Kampfmaschinen besiegt hast, backen wir Pfannkuchen!", "Die hydroponischen Beete schlagen erste grüne Triebe. Echte Vitamine für die Kleine – du vollbringst da oben Wunder.", "Ich habe heute durchs Periskop geschaut! Der Himmel hat für eine Sekunde ganz blau geleuchtet, genau wie in meinem Märchenbuch!", "Unser Trinkwasser-Recycler ist jetzt voll isoliert. Die Kleine schläft endlich wieder durch, ohne Husten. Danke, mein Held.", "Papa! Schau mal, ich habe einen kleinen Roboter aus Draht gebaut! Er passt auf die Funkstation auf, solange du kämpfst.", "Die seismischen Sensoren melden ruhigere Messwerte. Dein Vorstoß drängt den Zeitsturm spürbar zurück.", "Mama sagt, du bist der mutigste Zeitspringer der ganzen Welt! Ich flechte dir ein Glücks-Armband für deinen nächsten Run!", "Die Strahlungsmesser vor der Bunkertür fallen zum ersten Mal ins Grüne. Wir spüren, dass die Befreiung kurz bevorsteht.", "Papa! Wir hören den Zeitriss leiser werden! Du hast das 21M-Netzwerk stabilisiert – komm bald nach Hause, wir lieben dich!"];
export const funkspruch = (n) => (n > 0 ? (n === MAX ? "Frau & Tochter" : n % 2 ? "Ehefrau" : "Tochter") + ": „" + FUNK[n - 1] + "“" : "Funk still. Bau das Bunker-Quartier aus.");
export const bunkerPruefen = (roh) => Array.from({ length: MAX }, (_, i) => Math.min(MAX, Math.max(0, Math.floor(Number(Array.isArray(roh) && roh[i])) || 0)));

export function bunkerSystem(api) {
  const n = (nr) => api.stand()[nr - 1]; // nr = Modul in der Liste MODULE, 1 bis 12
  const preis = (stufe) => 6 * api.kosten(stufe);
  const darf = (i) => api.stand()[i] < MAX && api.stand()[i] < api.hoechstes() && api.hoechstes() >= (AB[i] || 1);
  return {
    // Zusatz ohne Überfall (Balancing 24.12.2026, Vorschlag): je Stufe +0,5 %.
    offlinePlus: () => 0.005 * (n(3) || 0),
    bossPlus: () => 0.005 * (n(4) || 0),
    n,
    preis,
    darf,
    wehrDarf: (i) => api.wehr()[i] < MAX && api.wehr()[i] < api.hoechstes(),
    wehrKaufen(i) {
      if (!this.wehrDarf(i) || !api.bezahlen(preis(api.wehr()[i]))) return false;
      api.wehr()[i] += 1;
      return true;
    },
    kaufen(i) {
      if (!darf(i) || !api.bezahlen(preis(api.stand()[i]))) return false;
      api.stand()[i] += 1;
      return true;
    },
    // Module 5, 6, 7: Geld je Sekunde
    proSekunde(einkommen, guthaben, bonus) {
      return (einkommen * 0.0025 * (n(5) + n(6)) + (Math.min(guthaben, 86400 * einkommen) * 0.0025 * n(7)) / 86400) * (1 + bonus);
    },
    // Überfall: nur auf Offline-Geld nach Schild-Ende + 1 Stunde. Gibt die Änderung am Offline-Geld zurück.
    ueberfall(menge, sekunden, einkommen, zufall = Math.random) {
      if (!n(1)) return 0;
      const sicher = (8 + (n(1) - 1) * 16 / 11 + 1) * 3600;
      if (sekunden <= sicher) return 0;
      const [geschuetz, mauer] = api.wehr ? api.wehr() : [0, 0];
      const abwehr = (n(4) ? 0.2 + 0.05 * n(4) : 0) + 0.01 * geschuetz;
      if (abwehr && zufall() < abwehr) return einkommen * 600; // abgewehrt
      return -menge * ((sekunden - sicher) / sekunden) * (0.12 - 0.005 * n(3)) * (1 - 0.04 * mauer);
    },
  };
}

export function bunkerSeite(wurzel, bunker, api) {
  const karte = wurzel.querySelector(".karte");
  const neu = '<b style="background:#e0312e;color:#fff;border-radius:4px;padding:0 4px;font-size:10px">NEW</b> ';
  karte.innerHTML = '<h2>Bunker</h2><style>.wehr{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}.ow{width:100%;border-radius:9px;display:block}.raum{position:relative;aspect-ratio:1;border-radius:9px;overflow:hidden;background:center/cover}</style>' +
    '<p class="hinweis">' + neu + 'Verteidigung</p><canvas class="ow" width="640" height="360" role="img" aria-label="Angriff auf den Bunker"></canvas><div class="wehr">' + WEHR.map((w, i) => '<button type="button" class="bunker-modul" data-w="' + i + '"><b>' + w[0] + "</b><span></span><i></i><em></em></button>").join("") + "</div>" +
    '<p class="hinweis bunker-funk" style="font-family:monospace;border:3px ridge #3b4a66;border-radius:8px"></p><div class="ansicht" hidden></div><div class="bunker-raster">' + REIHE.map((i) => '<button type="button" class="bunker-modul" data-i="' + i + '"><img src="bilder/bunker/' + MODULE[i][0] + '.webp" alt=""><b>' + MODULE[i][1] + "</b><span></span><i></i><em></em></button>").join("") + "</div>";
  const knoepfe = [...karte.querySelectorAll(".bunker-modul[data-i]")], wehr = [...karte.querySelectorAll(".bunker-modul[data-w]")];
  const ansicht = karte.querySelector(".ansicht"), raster = karte.querySelector(".bunker-raster");
  const starten = oberwelt(karte.querySelector(".ow"), () => ({ za: api.za(), evo: api.evo(), geschuetz: api.wehr()[0], mauer: api.wehr()[1], mauerStufe: Math.min(1, api.wehr()[1]) })); // Mauer: erst Stufe 1 gezeichnet und abgenommen
  let offen = -1;
  const text = (b, i) => {
    const s = api.stand()[i];
    b.querySelector("span").textContent = "Stufe " + s + "/" + MAX;
    b.querySelector("i").textContent = MODULE[i][2](Math.max(1, s));
    b.querySelector("em").textContent = s >= MAX ? "Fertig" : bunker.darf(i) ? api.zahl(bunker.preis(s)) : "Ab Zeitalter " + Math.max(s + 1, AB[i] || 1);
    b.classList.toggle("leer", !s);
    b.classList.toggle("bereit", bunker.darf(i) && api.guthaben() >= bunker.preis(s));
  };
  const zeichnen = () => {
    // Vor Zeitalter 12 gibt es noch keine Satoshis.
    const funk = funkspruch(api.stand()[0]);
    karte.querySelector(".bunker-funk").textContent = "🖥 " + (api.za() < 12 ? funk.replace("dank deinen Satoshis", "dank dir") : funk);
    knoepfe.forEach((b) => text(b, +b.dataset.i));
    wehr.forEach((b) => {
      const i = +b.dataset.w, s = api.wehr()[i];
      b.querySelector("span").textContent = "Stufe " + s + "/" + MAX;
      b.querySelector("i").textContent = WEHR[i][1](Math.max(1, s));
      b.querySelector("em").textContent = s >= MAX ? "Fertig" : bunker.wehrDarf(i) ? api.zahl(bunker.preis(s)) : "Ab Zeitalter " + (s + 1);
      b.classList.toggle("bereit", bunker.wehrDarf(i) && api.guthaben() >= bunker.preis(s));
    });
    raster.hidden = offen >= 0;
    raster.style.display = offen >= 0 ? "none" : "";
    ansicht.hidden = offen < 0;
    if (offen >= 0) text(ansicht.querySelector(".bunker-modul"), offen);
    starten();
  };
  // Antippen öffnet den Raum; dort laufen Roboter und dort wird ausgebaut.
  const raum = (i) => {
    offen = i;
    const nr = MODULE[i][0].slice(0, 2);
    ansicht.innerHTML = '<div class="raum" style="background-image:url(bilder/bunker/raum-' + nr + '.webp)"></div><div class="wehr"><button type="button" class="bunker-modul" data-i="' + i + '"><b>' + MODULE[i][1] + ' ausbauen</b><span></span><i></i><em></em></button><button type="button" class="bunker-modul zurueck"><b>← Alle Räume</b></button></div>';
    ansicht.querySelector(".bunker-modul").addEventListener("click", () => bunker.kaufen(i) && (api.gekauft(), zeichnen()));
    roboterStarten(ansicht.querySelector(".raum"), i); // Raum lebt, jeder Roboter hat eine Aufgabe
    ansicht.querySelector(".zurueck").addEventListener("click", () => ((offen = -1), zeichnen()));
    zeichnen();
  };
  knoepfe.forEach((b) => b.addEventListener("click", () => raum(+b.dataset.i)));
  wehr.forEach((b) => b.addEventListener("click", () => bunker.wehrKaufen(+b.dataset.w) && (api.gekauft(), zeichnen())));
  return zeichnen;
}
