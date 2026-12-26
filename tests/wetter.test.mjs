import assert from "node:assert";
globalThis.window = {};
await import("../buehne/wetter.js");
const { staerke, weiter, ARTEN } = globalThis.WETTERTEST;
assert.equal(staerke(0, 40), 0);
assert.equal(staerke(20, 40), 1);
assert.equal(staerke(40, 40), 0); // laesst wieder nach
let s = { art: null, t: 0, ende: 1, wahl: "zufall" }, gesehen = new Set(), pausen = 0;
for (let i = 0; i < 20000; i++) {
  const vorher = s.art;
  s = weiter(s, 0.5, ARTEN[4], "zufall", 1);
  if (s.art) gesehen.add(s.art);
  if (vorher && !s.art) pausen++;
}
assert.equal(gesehen.size, ARTEN[4].length);
assert.ok(pausen > 10, "zwischen zwei Wettern ist Pause");
assert.equal(weiter(s, 0.1, ARTEN[4], "nebel", 1).art, "nebel");
const { STUFEN } = globalThis.WETTERTEST;
assert.equal(STUFEN.keine, null);
assert.ok(STUFEN.selten.pause > STUFEN.wenig.pause && STUFEN.selten.menge < STUFEN.wenig.menge && STUFEN.wenig.menge < STUFEN.viel.menge);
assert.ok(weiter({ art: "regen", t: 9, ende: 9, wahl: "zufall" }, 1, ARTEN[1], "zufall", 1, 4).ende >= 120, "selten: lange Pause");
for (let za = 1; za <= 12; za++) assert.ok(ARTEN[za]?.length >= 3, "Wetter Zeitalter " + za);
assert.ok(ARTEN[4].includes("schnee") && ARTEN[4].includes("schneeregen"));
assert.equal(new Set(Object.values(ARTEN).map(String)).size, 12, "je Zeitalter verschieden");
