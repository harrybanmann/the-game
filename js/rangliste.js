// Rangliste (Harry 26.12.2026) über Supabase (EU), ohne Bibliothek. Leere Zugangsdaten = Rangliste aus und unsichtbar.
// Ohne Zustimmung geht KEINE Anfrage raus. Test-Stände (probe) werden nie gesendet.
// Hier nur den öffentlichen Schlüssel eintragen (sb_publishable_… oder anon), nie sb_secret_ / service_role.
// frei: erst nach Harrys Abnahme (und mit Datenschutz-Kontakt) auf true; bis dahin bleibt der Knopf versteckt.
export const ZUGANG = { url: "https://ghjbatbqycnvhstvsgpe.supabase.co", key: "sb_publishable__iIExxDEKDpCzA9gIMLDyQ_pvSc8CXs", frei: false };

const MERKER = "the-game-rangliste"; // eigener Schlüssel: Name, Zustimmung und Anmeldung gehören nicht in den Spielstand
const SPERRE = /hitler|nazi|siegheil|nigg|fuck|shit|hure|fotze|wichs|arschloch|schlampe|penis|vagina|porn|admin|moderator|hblabs/;
export const POWER_MAX = 1e21; // wie in der SQL-Datei; gemessen 1,7e14 mit allen Upgrades in Zeitalter 12

export const nameSauber = (roh) => String(roh || "").replace(/\s+/g, " ").trim();
export function nameFehler(roh) {
  const n = nameSauber(roh);
  if (n.length < 3 || n.length > 16) return "Der Name braucht 3 bis 16 Zeichen.";
  if (!/^[A-Za-z0-9ÄÖÜäöüß _.-]+$/.test(n)) return "Nur Buchstaben, Zahlen, Leerzeichen, Punkt, _ und -.";
  const zahlen = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t" };
  if (SPERRE.test(n.toLowerCase().replace(/[ _.-]/g, "").replace(/[013457]/g, (z) => zahlen[z]))) return "Dieser Name geht nicht.";
  return "";
}
export const avatarZahl = (a) => Math.min(12, Math.max(1, Math.floor(Number(a)) || 1));

// spieler(): { power, probe }
export function ranglisteDienst({ zugang = ZUGANG, platz = globalThis.localStorage, holen = (...a) => fetch(...a), spieler }) {
  const aktiv = !!(zugang.url && zugang.key) && zugang.frei !== false;
  const lesen = () => {
    try {
      return JSON.parse(platz.getItem(MERKER)) || {};
    } catch {
      return {};
    }
  };
  const merken = (d) => platz.setItem(MERKER, JSON.stringify(d));

  async function anfrage(pfad, { token, body, kopf } = {}) {
    const antwort = await holen(zugang.url + pfad, {
      method: "POST",
      headers: { apikey: zugang.key, "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}), ...kopf },
      body: JSON.stringify(body || {}),
      signal: AbortSignal.timeout(8000),
    });
    const text = await antwort.text();
    let daten = null;
    try {
      daten = JSON.parse(text);
    } catch {}
    if (!antwort.ok) throw Object.assign(new Error("Rangliste " + antwort.status), { status: antwort.status, daten });
    return daten;
  }

  let laeuft = null; // nur eine Anmeldung zur Zeit, sonst entstehen doppelte Spieler
  const anmelden = () =>
    (laeuft ||= (async () => {
      const d = lesen();
      if (d.access && Date.now() < d.bis) return d;
      let s = null;
      if (d.refresh) {
        try {
          s = await anfrage("/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: d.refresh } });
        } catch (e) {
          // Nur wenn der Server die Anmeldung wirklich nicht mehr kennt, gibt es eine neue; nie bei Netzfehlern.
          const code = e.daten && (e.daten.error_code || e.daten.code);
          if (!["refresh_token_not_found", "refresh_token_already_used", "session_not_found"].includes(code)) throw e;
        }
      }
      s ||= await anfrage("/auth/v1/signup", { body: { data: {} } });
      const neu = { ...lesen(), access: s.access_token, refresh: s.refresh_token, id: s.user.id, bis: Date.now() + (s.expires_in - 60) * 1000 };
      merken(neu);
      return neu;
    })().finally(() => (laeuft = null)));

  async function senden() {
    const d = lesen(), s = spieler();
    if (!aktiv || !d.ja || s.probe || !(s.power >= 0) || !Number.isFinite(s.power)) return false;
    const a = await anmelden();
    await anfrage("/rest/v1/rangliste?on_conflict=id", {
      token: a.access,
      kopf: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: { id: a.id, name: d.name, power: Math.min(POWER_MAX, s.power), avatar: avatarZahl(d.avatar) },
    });
    return true;
  }

  return {
    aktiv,
    daten: lesen,
    senden,
    async beitreten(name, avatar) {
      const fehler = nameFehler(name);
      if (fehler) throw new Error(fehler);
      if (!aktiv || spieler().probe) return false;
      merken({ ...lesen(), ja: true, name: nameSauber(name), avatar: avatarZahl(avatar) });
      return senden();
    },
    // { top: [{name, power, avatar, ich}], platz, anzahl } oder null ohne Zustimmung
    async liste() {
      if (!aktiv || !lesen().ja) return null;
      const a = await anmelden();
      return anfrage("/rest/v1/rpc/rangliste", { token: a.access });
    },
    // Löscht Eintrag und anonymes Konto auf dem Server, dann alles auf dem Gerät.
    async loeschen() {
      if (!aktiv || !lesen().ja) return;
      const a = await anmelden();
      await anfrage("/rest/v1/rpc/rangliste_loeschen", { token: a.access });
      platz.removeItem(MERKER);
    },
  };
}

// Seite. el und zahl kommen aus main.js; Namen anderer Spieler werden nur als Text eingesetzt.
export function ranglisteSeite({ box, dienst, el, zahl, spieler, evo }) {
  const bild = (n) => Object.assign(el("img", "rang-bild"), { src: "bilder/album/mech-" + avatarZahl(n) + ".webp", alt: "" });
  const knopf = (text, klasse, tun) => {
    const k = Object.assign(el("button", "knopf " + klasse, text), { type: "button" });
    k.addEventListener("click", tun);
    return k;
  };
  const hinweis = (t) => el("p", "hinweis", t);

  function formular(fehler) {
    const d = dienst.daten();
    const name = Object.assign(el("input", "feld"), { type: "text", maxLength: 16, placeholder: "Dein Spielername", value: d.name || "", autocomplete: "off" });
    let avatar = avatarZahl(d.avatar || evo());
    const wahl = el("div", "rang-wahl");
    for (let n = 1; n <= avatarZahl(evo()); n++) {
      const k = knopf("", "still klein" + (n === avatar ? " gewaehlt" : ""), () => {
        avatar = n;
        for (const x of wahl.children) x.classList.toggle("gewaehlt", x === k);
      });
      k.setAttribute("aria-label", "Avatar " + n);
      k.append(bild(n));
      wahl.append(k);
    }
    const ja = Object.assign(el("input"), { type: "checkbox", checked: !!d.ja });
    const schalter = el("label", "schalter");
    schalter.append(ja, " Ja, ich will in die Rangliste.");
    schalter.hidden = !!d.ja; // Zurückziehen nur über „Eintrag löschen“
    const meldung = hinweis(fehler || "");
    box.replaceChildren(
      name,
      wahl,
      hinweis("Datenschutz: Erst wenn du mitmachst, werden Spielername, Power, Avatar-Nummer und eine zufällige Kennung an unseren Speicher bei Supabase (EU) gesendet. Dabei wird technisch auch deine IP-Adresse verarbeitet. Name, Power und Avatar sehen alle Mitspieler. Nimm nicht deinen echten Namen. Du kannst deinen Eintrag hier jederzeit löschen. Fragen zum Datenschutz: HB Labs, 1221game.hblabs@gmail.com"),
      schalter,
      knopf(d.ja ? "Speichern" : "Mitmachen", "", async () => {
        const f = nameFehler(name.value) || (ja.checked ? "" : "Ohne dein Ja wird nichts gesendet.");
        if (f) return (meldung.textContent = f);
        meldung.textContent = "Sende …";
        try {
          await dienst.beitreten(name.value, avatar);
          zeigen();
        } catch {
          meldung.textContent = "Keine Verbindung. Bitte später nochmal.";
        }
      }),
      meldung,
    );
  }

  async function zeigen() {
    const loeschen = () =>
      knopf("Meinen Eintrag löschen", "rot", async (e) => {
        if (e.target.dataset.sicher !== "1") return ((e.target.dataset.sicher = "1"), (e.target.textContent = "Wirklich löschen? Nochmal tippen"));
        try {
          await dienst.loeschen();
          zeigen();
        } catch {
          e.target.textContent = "Keine Verbindung. Nochmal tippen";
        }
      });
    if (spieler().probe) return box.replaceChildren(hinweis("Test-Modus und Test-Spielstände zählen nicht in der Rangliste."), ...(dienst.daten().ja ? [loeschen()] : []));
    if (!dienst.daten().ja) return formular();
    box.replaceChildren(hinweis("Lade …"));
    try {
      await dienst.senden();
      const r = await dienst.liste();
      if (!r) return formular();
      const liste = el("ol", "rang-liste");
      r.top.forEach((z, i) => {
        const zeile = el("li", z.ich ? "ich" : "");
        zeile.append(el("span", "", i + 1 + "."), bild(z.avatar), el("span", "rang-name", String(z.name)), el("b", "", "⚔ " + zahl(Number(z.power) || 0)));
        liste.append(zeile);
      });
      box.replaceChildren(
        hinweis("Spieler in der Rangliste: " + r.anzahl + (r.platz ? " · Dein Platz: " + r.platz : "")),
        liste,
        knopf("Name oder Avatar ändern", "still", () => formular()),
        loeschen(),
      );
    } catch {
      box.replaceChildren(hinweis("Keine Verbindung zur Rangliste."), knopf("Nochmal", "still", zeigen), loeschen());
    }
  }
  return zeigen;
}
