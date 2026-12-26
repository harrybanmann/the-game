import assert from "node:assert";
import { zustand, treffen, altern } from "../js/mauer.js";
// Harry 26.12.: die Mauer bleibt dauerhaft, auch nach sehr vielen Treffern
const m = zustand();
for (let i = 0; i < 1000; i++) treffen(m);
altern(m, 3);
assert.deepEqual(m, zustand(), "nach Treffern wieder ganz wie neu");
