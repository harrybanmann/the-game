import assert from "node:assert/strict";
import { ZUGANG, ranglisteDienst, nameFehler, nameSauber, avatarZahl } from "../js/rangliste.js";
import { neuerStand, alsText, ausText } from "../js/speicher.js";

// Nie einen geheimen Schlüssel ausliefern.
assert.ok(!/^sb_secret_/.test(ZUGANG.key));
if (ZUGANG.key.startsWith("eyJ")) assert.equal(JSON.parse(Buffer.from(ZUGANG.key.split(".")[1], "base64url")).role, "anon");

assert.equal(nameSauber("  Max   M "), "Max M");
assert.equal(nameFehler("Jäger_7"), "");
for (const n of ["ab", "x".repeat(17), "<img src=x>", "H1tler", "f.u.c.k", "Admin"]) assert.ok(nameFehler(n), n);
assert.deepEqual([avatarZahl("x"), avatarZahl(99), avatarZahl(3.7)], [1, 12, 3]);

const speicher = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
};
const rufe = [];
let tokenFehler = null;
const holen = async (url, o) => {
  rufe.push({ url, body: JSON.parse(o.body), kopf: o.headers });
  if (url.includes("refresh_token") && tokenFehler) {
    if (tokenFehler === "netz") throw new Error("netz");
    return { ok: false, status: 400, text: async () => JSON.stringify({ error_code: tokenFehler }) };
  }
  const daten = url.includes("/auth/") ? { access_token: "a", refresh_token: "r", expires_in: 3600, user: { id: "u" + rufe.length } } : url.endsWith("/rpc/rangliste") ? { top: [], platz: 1, anzahl: 1 } : "";
  return { ok: true, status: 200, text: async () => (daten === "" ? "" : JSON.stringify(daten)) };
};
const zugang = { url: "https://x", key: "sb_publishable_test" };
let ich = { power: 50, probe: false };
const neu = (extra) => ranglisteDienst({ zugang, platz: speicher(), holen, spieler: () => ich, ...extra });

// Ohne Zugangsdaten oder ohne Zustimmung: keine einzige Anfrage.
const aus = neu({ zugang: { url: "", key: "" } });
assert.equal(aus.aktiv, false);
await aus.beitreten("Spieler", 1);
await neu().senden();
assert.equal(await neu().liste(), null);
await neu().loeschen();
assert.equal(rufe.length, 0);

// Test-Stand: kein Beitritt, keine Anfrage.
ich = { power: 50, probe: true };
assert.equal(await neu().beitreten("Spieler", 1), false);
assert.equal(rufe.length, 0);

// Beitritt sendet genau Name, Power, Avatar, Kennung; gleichzeitige Aufrufe melden nur einmal an.
ich = { power: 50, probe: false };
const platz = speicher();
const d = neu({ platz });
await d.beitreten(" Spieler  Eins ", 3);
assert.deepEqual(rufe.at(-1).body, { id: "u1", name: "Spieler Eins", power: 50, avatar: 3 });
await Promise.all([d.senden(), d.liste()]);
assert.equal(rufe.filter((r) => r.url.includes("signup")).length, 1);
ich = { power: 9, probe: true };
const vorher = rufe.length;
assert.equal(await d.senden(), false);
assert.equal(rufe.length, vorher);
ich = { power: Infinity, probe: false };
assert.equal(await d.senden(), false);

// Abgelaufene Anmeldung: Netzfehler legt keinen zweiten Spieler an, unbekanntes Token schon.
ich = { power: 60, probe: false };
const alt = () => platz.setItem("the-game-rangliste", JSON.stringify({ ...d.daten(), bis: 0 }));
alt();
tokenFehler = "netz";
await assert.rejects(d.senden());
assert.equal(rufe.filter((r) => r.url.includes("signup")).length, 1);
tokenFehler = "refresh_token_not_found";
await d.senden();
assert.equal(rufe.filter((r) => r.url.includes("signup")).length, 2);
tokenFehler = null;
await d.loeschen();
assert.ok(rufe.at(-1).url.endsWith("/rpc/rangliste_loeschen"));
assert.equal(platz.getItem("the-game-rangliste"), null);
// Die Test-Marke überlebt Export und Import.
const mitProbe = neuerStand("steinzeit");
mitProbe.gemeinsam.probe = true;
assert.equal(ausText(alsText(mitProbe)).stand.gemeinsam.probe, true);
console.log("rangliste ok");
