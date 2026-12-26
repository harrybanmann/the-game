// Seiten und Knoepfe (Animations-Chat 2): jeder Knopf federt kurz, Seiten gleiten aus der Richtung der Hauptleiste herein.
// Nur element.animate auf translate/scale, keine eigene Schleife (Akku).
import { aus } from "./anim.js?v=170";

const SEITEN = ["Kampf", "Mech", "Tech", "Geld", "Zeitreise"];
export const richtung = (von, nach) => Math.sign(SEITEN.indexOf(nach) - SEITEN.indexOf(von));

function anschliessen() {
  let jetzt = "Kampf";
  addEventListener("pointerdown", (ev) => {
    const b = ev.composedPath()[0].closest?.("button");
    if (b && !b.disabled && !aus()) b.animate([{ scale: 1 }, { scale: 0.94, offset: 0.25 }, { scale: 1.04, offset: 0.65 }, { scale: 1 }], { duration: 280, easing: "ease-out" });
  }, { capture: true, passive: true });
  addEventListener("click", (ev) => {
    const b = ev.composedPath()[0].closest?.("nav button");
    const name = b && SEITEN.find((s) => b.textContent.trim().startsWith(s));
    if (!name) return;
    const r = richtung(jetzt, name);
    jetzt = name;
    if (!r || aus()) return;
    setTimeout(() => {
      for (const k of document.querySelectorAll(".fenster.seite:not([hidden]) > .karte"))
        k.animate([{ translate: `${r * 46}px 0`, opacity: 0.3 }, { translate: `${-r * 5}px 0`, opacity: 1, offset: 0.75 }, { translate: "0 0" }], { duration: 320, easing: "ease-out" });
    }, 0);
  }, true);
}
if (typeof document !== "undefined") anschliessen();
