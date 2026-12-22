// Pult – Lern-App (Grundstein). Alles läuft im Browser, der Lernstand bleibt auf diesem Gerät (localStorage).
(function () {
  "use strict";
  const K = window.PULT_KURS;
  const E = window.PULT_EINSTUFUNG || { themen: [] };

  // =========================================================
  // 1. Helfer
  // =========================================================
  const $ = s => document.querySelector(s);
  const h = (tag, attrs, ...kinder) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") e.className = v; else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kinder.flat(Infinity)) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
    return e;
  };
  const ikon = (pfad, g = 22) => h("span", { html: `<svg width="${g}" height="${g}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${pfad}</svg>` });
  const I = {
    lernen: '<path d="M4 19V8l8-4 8 4v11"/><path d="M9 19v-6h6v6"/>',
    trainer: '<rect x="4" y="5" width="13" height="15" rx="2"/><path d="M8 3h10a2 2 0 0 1 2 2v12"/>',
    grammatik: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>',
    ich: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    schule: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.5v4.5c3 2 7 2 10 0v-4.5"/>',
    pfeil: '<path d="M9 6l6 6-6 6"/>', zurueck: '<path d="M15 6l-6 6 6 6"/>',
    zu: '<path d="M6 6l12 12M18 6L6 18"/>', haken: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    schloss: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  };
  const hakenKlein = g => `<svg width="${g}" height="${g}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${I.haken}</svg>`;
  const mischen = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Vergleich ohne Akzente, Groß/klein, Satzzeichen; ς = σ
  const norm = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/ς/g, "σ")
    .replace(/[.,!?;:·;«»"()/–-]/g, " ").replace(/\s+/g, " ").trim();
  const genau = s => String(s).toLowerCase().replace(/ς/g, "σ").replace(/[.,!?;:·;«»"()/–-]/g, " ").replace(/\s+/g, " ").trim();
  // Wie nah ist eine getippte Antwort? "gleich" · "endung" (nur das Wortende anders) · "tippfehler" (ein Buchstabe) · "nein"
  function abstand(a, b) { const d = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) { let vor = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, vor + (a[i - 1] === b[j - 1] ? 0 : 1)); vor = t; } }
    return d[b.length]; }
  function naehe(versuch, ziel) {
    const a = norm(versuch), b = norm(ziel); if (a === b) return "gleich";
    const wa = a.split(" "), wb = b.split(" "); if (wa.length !== wb.length) return "nein";
    const anders = wa.map((w, i) => [w, wb[i]]).filter(([x, y]) => x !== y); if (anders.length !== 1) return "nein";
    const [x, y] = anders[0]; let n = 0; while (n < x.length && n < y.length && x[n] === y[n]) n++;
    if (n >= 2 && y.length - n <= 4 && x.length - n <= 4 && n >= y.length - 4) return "endung";
    return y.length >= 4 && abstand(x, y) === 1 ? "tippfehler" : "nein";
  }
  // Übersetzung: weggelassenes/zusätzliches Personalpronomen (εγώ, εσύ …) gilt; ein einzelnes umgestelltes Wort auch.
  // Stimmen alle Wörter, aber die Reihenfolge ist durcheinander → "reihenfolge" (Hinweis + zweiter Versuch)
  const PRONOMEN = new Set(["εγω", "εσυ", "αυτοσ", "αυτη", "αυτο", "εμεισ", "εσεισ", "αυτοι", "αυτεσ", "αυτα"]);
  function satzVergleich(versuch, ziel) {
    const ohne = t => norm(t).split(" ").filter(w => w && !PRONOMEN.has(w)), a = ohne(versuch), b = ohne(ziel);
    if (a.length !== b.length || a.slice().sort().join(" ") !== b.slice().sort().join(" ")) return "nein";
    const lcs = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) lcs[i][j] = a[i - 1] === b[j - 1] ? lcs[i - 1][j - 1] + 1 : Math.max(lcs[i - 1][j], lcs[i][j - 1]);
    return lcs[a.length][b.length] >= b.length - 1 ? "gleich" : "reihenfolge";
  }
  const tag = (d = new Date()) => d.toLocaleDateString("sv-SE");               // 2026-12-12
  const plusTage = (n, d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() + n); return tag(x); };
  const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  const WT = ["M", "D", "M", "D", "F", "S", "S"];
  const zahlwort = (n, ein, mehr) => n + " " + (n === 1 ? ein : mehr);
  // Griechische Großschrift ohne Akzente (ΑΘΗΝΑ statt ΑΘΉΝΑ)
  const gross = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

  // =========================================================
  // 2. Gedächtnis (Lernstand)
  // =========================================================
  const SCHLUESSEL = "pult.v1";
  const ABSTAND = [0, 1, 2, 4, 7, 14];                // Tage bis zur nächsten Wiederholung je Stufe
  const leer = () => ({ tage: {}, lektionen: {}, woerter: {}, postkarten: {}, teile: {}, schule: {} });   // schule["la:silva silvae"] = { b, f }   // teile[id] = 1: Teil 1 geschafft
  let S;
  try { S = Object.assign(leer(), JSON.parse(localStorage.getItem(SCHLUESSEL) || "{}")); } catch { S = leer(); }
  const speichern = () => { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(S)); } catch {} };
  // Postkarten: S.postkarten[einheit] = { k: Karten-ID, t: Datum }. Alter Stand (Datum, Karte fest pro Einheit) wird übernommen.
  const ALTE_KARTE = { e1: "athen", e2: "nafplio" };
  Object.keys(S.postkarten).forEach(e => { const v = S.postkarten[e];
    if (typeof v === "string") { if (ALTE_KARTE[e]) S.postkarten[e] = { k: ALTE_KARTE[e], t: v }; else delete S.postkarten[e]; } });
  const meineKarten = () => Object.entries(S.postkarten).filter(([, v]) => K.postkarten[v.k]).sort((a, b) => b[1].t.localeCompare(a[1].t));
  // Zufällige Karte, die man noch nicht hat (null, wenn der Stapel leer ist)
  const karteZiehen = () => { const da = new Set(Object.values(S.postkarten).map(v => v.k)), frei = Object.keys(K.postkarten).filter(k => !da.has(k));
    return frei.length ? frei[Math.floor(Math.random() * frei.length)] : null; };

  // Lernzeit: zwischen zwei Antworten zählt höchstens 1 Minute (falls man kurz weg war)
  let letzteAktion = 0;
  function zeitZaehlen() {
    const jetzt = Date.now();
    if (letzteAktion) { const d = Math.min(60, (jetzt - letzteAktion) / 1000); S.tage[tag()] = (S.tage[tag()] || 0) + d; }
    letzteAktion = jetzt; speichern();
  }
  const minutenAm = t => Math.round((S.tage[t] || 0) / 60);
  const gelernt = t => (S.tage[t] || 0) >= 30;      // ab 30 Sekunden zählt ein Tag als Lerntag

  // =========================================================
  // 3. Kurs ordnen
  // =========================================================
  const LEKTIONEN = [];                                // alle Lektionen mit Inhalt, in Reihenfolge
  K.einheiten.forEach((e, ei) => e.lektionen.forEach((l, li) => LEKTIONEN.push(Object.assign(l, { einheit: e, nr: li + 1, enr: ei + 1 }))));
  const lektion = id => LEKTIONEN.find(l => l.id === id);
  const WORT = {};                                     // griechisch → Eintrag
  LEKTIONEN.forEach(l => l.woerter.forEach(([g, u, d]) => { WORT[g] = { g, u, d, lektion: l }; }));
  const woerterVon = l => l.wiederholen ? l.wiederholen.flatMap(id => lektion(id).woerter) : l.woerter;
  const fertig = id => !!S.lektionen[id];
  // Übungslektion ohne eigene Regel → Spickzettel der zuletzt geübten Lektion
  const mitRegel = l => !l ? null : l.regel ? l : l.wiederholen ? lektion(l.wiederholen.at(-1)) : null;
  const naechste = () => LEKTIONEN.find(l => !fertig(l.id));
  const einheitFertig = e => e.lektionen.length > 0 && e.lektionen.every(l => fertig(l.id));
  const bekannteWoerter = () => Object.keys(S.woerter).filter(g => WORT[g]);
  // Leere Einheiten zählen mit der geplanten Größe (etwa 9 Lektionen, Entscheidung 13.12.)
  const geplant = e => e.lektionen.length || 9;
  const A1_LEKTIONEN = K.einheiten.filter(e => e.stufe === "A1").reduce((n, e) => n + geplant(e), 0);
  const ALLE_LEKTIONEN = K.einheiten.reduce((n, e) => n + geplant(e), 0);

  // =========================================================
  // 4. Seiten-Gerüst
  // =========================================================
  const navi = h("aside", { class: "navi" },
    h("div", { class: "marke" }, h("b", {}, "P"), h("span", {}, "Pult")),
    h("div", { class: "kurswahl" }, h("i", { lang: "el" }, "Ελ"), h("div", {}, "Griechisch", h("small", {}, "Neugriechisch · A1"))),
    h("nav", {}, [["lernen", "Lernen"], ["schule", "Schule"], ["trainer", "Trainer"], ["grammatik", "Grammatik"], ["ich", "Ich"]].map(([k, t]) =>
      h("a", { href: "#" + k, "data-reiter": k }, ikon(I[k]), t))),
    h("div", { class: "fuss" }, "Dein Lernstand bleibt auf diesem Gerät."));
  const seite = h("main", { class: "seite" });
  document.body.append(navi, seite);

  function zeigen(reiter, ...inhalt) {
    document.body.classList.toggle("fokus", reiter === null);
    if (reiter !== null) document.body.classList.remove("mit-umschrift");
    navi.querySelectorAll("a").forEach(a => a.toggleAttribute("aria-current", a.dataset.reiter === reiter));
    seite.replaceChildren(h("div", { class: "inhalt" }, inhalt));
    window.scrollTo(0, 0);
  }

  // =========================================================
  // 5. Bausteine für den Start
  // =========================================================
  function begruessung() {
    const d = new Date(), heute = d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    return h("div", { class: "kopf" },
      h("div", {}, h("div", { class: "datum" }, heute.charAt(0).toUpperCase() + heute.slice(1)), h("h1", { lang: "el" }, d.getHours() < 12 ? "Καλημέρα!" : "Καλησπέρα!")),
      h("a", { class: "ich", href: "#ich", "aria-label": "Ich" }, ikon(I.ich, 20)));
  }

  function wocheKarte() {
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    const montag = new Date(heute); montag.setDate(heute.getDate() - (heute.getDay() + 6) % 7);
    const tage = Array.from({ length: 7 }, (_, i) => { const d = new Date(montag); d.setDate(montag.getDate() + i); return tag(d); });
    const min = tage.map(minutenAm), lernTage = tage.filter(gelernt).length, summe = min.reduce((a, b) => a + b, 0);
    const wocheAnsicht = () => {
      const max = Math.max(...min, 15);
      return h("div", { class: "w-balken" }, tage.map((t, i) => h("div", { class: "tag" + (t === tag() ? " heute" : ""), title: min[i] + " Min" },
        h("div", { class: "saeule" + (gelernt(t) ? " an" : ""), style: `height:${Math.max(6, min[i] / max * 52)}px` }), h("span", {}, WT[i]))));
    };
    const verlaufAnsicht = () => {
      const alle = Object.keys(S.tage).filter(gelernt).sort();
      if (!alle.length) return h("div", { class: "leer-hinweis" }, "Hier erscheinen alle Monate, in denen du gelernt hast – zurück bis zu deinem ersten Tag.");
      const beginn = new Date(alle[0] + "T00:00"), box = h("div", { class: "verlauf" });
      for (let jahr = heute.getFullYear(); jahr >= beginn.getFullYear(); jahr--) {
        const monate = h("div", { class: "monate" }); let jahrTage = 0;
        for (let mo = 11; mo >= 0; mo--) {
          const erster = new Date(jahr, mo, 1), letzter = new Date(jahr, mo + 1, 0);
          if (erster > heute || letzter < new Date(beginn.getFullYear(), beginn.getMonth(), 1)) continue;
          const netz = h("div", { class: "netz" }); let n = 0;
          for (let i = 0; i < (erster.getDay() + 6) % 7; i++) netz.append(h("i", { class: "leer" }));
          for (let t = 1; t <= letzter.getDate(); t++) {
            const d = new Date(jahr, mo, t), ts = tag(d), an = gelernt(ts); if (an) n++;
            netz.append(h("i", { class: (d > heute ? "spaeter" : an ? "an" : "") + (ts === tag() ? " heute" : ""), title: d.toLocaleDateString("de-DE") + (an ? " · " + minutenAm(ts) + " Min" : "") }));
          }
          jahrTage += n;
          monate.append(h("div", { class: "monat" }, h("b", {}, MONATE[mo], h("span", {}, zahlwort(n, "Tag", "Tage"))), netz));
        }
        box.append(h("div", { class: "jahr" }, String(jahr), h("span", {}, zahlwort(jahrTage, "Tag", "Tage") + " gelernt")), monate);
      }
      return box;
    };
    const titelWoche = () => [h("b", {}, "Diese Woche"), h("small", {}, lernTage + " von 5 Lerntagen · " + summe + " Min")];
    const titel = h("div", {}, titelWoche()), inhalt = h("div", {}, wocheAnsicht());
    const knopf = (name, an) => h("button", { "aria-pressed": an ? "true" : "false", onclick: e => {
      e.currentTarget.parentNode.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === e.currentTarget ? "true" : "false"));
      const v = name === "Verlauf", alle = Object.keys(S.tage).filter(gelernt).sort();
      titel.replaceChildren(...(v ? [h("b", {}, "Dein Verlauf"), h("small", {}, alle.length ? "seit " + new Date(alle[0] + "T00:00").toLocaleDateString("de-DE", { month: "long", year: "numeric" }) + " · " + zahlwort(alle.length, "Tag", "Tage") : "noch leer")] : titelWoche()));
      inhalt.replaceChildren(v ? verlaufAnsicht() : wocheAnsicht());
    } }, name);
    return h("section", { class: "woche" }, h("div", { class: "woche-kopf" }, titel, h("div", { class: "umschalter" }, knopf("Woche", 1), knopf("Verlauf", 0))), inhalt);
  }

  function lektionsFenster() {
    const l = naechste();
    const muster = h("div", { class: "muster", "aria-hidden": "true" }, Array.from({ length: 25 }, () => h("i")));
    const zuletzt = K.einheiten.filter(e => e.lektionen.length).length;   // letzte Einheit mit Inhalt
    if (!l) return h("section", { class: "held" }, muster, h("div", { class: "ueber" }, "Einheit " + zuletzt + " geschafft"),
      h("h2", {}, "Einheit " + (zuletzt + 1) + " ist in Arbeit"), h("div", { class: "gr-zeile" }, "Bis dahin: deine Wörter im Trainer wiederholen."),
      h("a", { class: "los", href: "#trainer" }, "Zum Trainer", h("span", {}, ikon(I.pfeil, 18))));
    const e = l.einheit, ersteMal = !Object.keys(S.lektionen).length && !Object.keys(S.teile).length;
    return h("section", { class: "held" }, muster,
      h("div", { class: "ueber" }, ersteMal ? "Willkommen · dein erster Schritt" : `Einheit ${l.enr} · Lektion ${l.nr} von ${e.lektionen.length}` + (S.teile[l.id] ? " · Teil 2" : "")),
      h("h2", {}, l.titel), h("div", { class: "gr-zeile", lang: "el" }, l.kurz),
      h("div", { class: "lektionen", "aria-hidden": "true" }, e.lektionen.map(x => h("i", { class: fertig(x.id) ? "an" : null }))),
      h("a", { class: "los", href: "#lektion/" + l.id }, ersteMal ? "Los geht's" : "Weiter lernen", h("span", {}, "ca. 3 Min")));
  }

  // Einstufung: vorher Einladung, danach Kurzfassung des Ergebnisses
  const EIN_STUFEN = [["gut", "kann ich"], ["halb", "wackelt"], ["neu", "neu für dich"], ["offen", "nicht getestet"]];
  function einStufe(id) { const r = S.einstufung && S.einstufung.ergebnis[id]; if (!r) return "offen"; return r[0] === r[1] ? "gut" : r[0] ? "halb" : "neu"; }
  function einstufungKarte() {
    if (!E.themen.length) return null;
    if (!S.einstufung) return h("a", { class: "post-zeile einst-zeile", href: "#einstufung" },
      h("div", { class: "ein-punkte", "aria-hidden": "true" }, ["gut", "halb", "neu", "gut", "neu", "halb"].map(k => h("i", { class: k }))),
      h("div", {}, h("b", {}, "Was kannst du schon?"), h("span", {}, E.themen.length + " Grammatik-Themen · ca. 10 Min · zeigt deine Lücken")), h("div", { class: "r" }, ikon(I.pfeil, 18)));
    const n = k => E.themen.filter(t => einStufe(t.id) === k).length;
    return h("a", { class: "post-zeile einst-zeile", href: "#einstufung/ergebnis" },
      h("div", { class: "ein-punkte", "aria-hidden": "true" }, E.themen.map(t => h("i", { class: einStufe(t.id) }))),
      h("div", {}, h("b", {}, "Deine Einstufung"), h("span", {}, [n("gut") + " kann ich", n("halb") + " wackelt", n("neu") + " neu"].join(" · "))), h("div", { class: "r" }, ikon(I.pfeil, 18)));
  }

  function niveauKarte() {
    const n = Object.keys(S.lektionen).length, w = bekannteWoerter().length;
    const alltag = w ? Math.max(1, Math.round(w / 10)) : 0;     // gemessen an ~1000 Alltagswörtern
    const l = naechste();
    return h("section", { class: "karte niveau" },
      h("div", { class: "oben" }, h("div", { class: "stufe" }, n >= A1_LEKTIONEN ? "A2" : "A1"),
        h("div", { class: "satz" }, w ? ["Du kennst schon ", h("b", {}, zahlwort(w, "Wort", "Wörter")), " – das sind ", h("b", {}, alltag + " %"), " von dem, was man im Alltag braucht."]
          : "Nach deiner ersten Lektion siehst du hier, wie viel Alltags-Griechisch du schon kannst.")),
      h("div", { class: "leiste", title: n + " von " + ALLE_LEKTIONEN + " Lektionen" }, h("i", { style: `width:${n / ALLE_LEKTIONEN * 100}%` }), h("span", { class: "marke" })),
      h("div", { class: "stufen" }, h("span", { class: "da" }, "A1"), h("span", {}, "A2"), h("span", {}, "B1")),
      h("div", { class: "naechstes" }, h("span", {}, "Als Nächstes: ", h("b", {}, l ? l.einheit.kann : "Einheit " + (K.einheiten.filter(e => e.lektionen.length).length + 1))), h("span", {}, l ? "Einheit " + l.enr : "")));
  }

  function postkartenZeile() {
    const haben = meineKarten();
    if (haben.length) {
      const p = K.postkarten[haben[0][1].k];
      return h("a", { class: "post-zeile", href: "#ich" }, h("div", { class: "bild", style: `background-image:url(${p.bild})` }),
        h("div", {}, h("b", { lang: "el" }, p.text[0].split("!")[0] + "!"), h("span", {}, "Postkarte aus " + p.ortDe)), h("div", { class: "r" }, ikon(I.pfeil, 18)));
    }
    // Noch keine Karte: Ort bleibt geheim
    return h("div", { class: "post-zeile zu" }, h("div", { class: "bild geheim" }, "?"),
      h("div", {}, h("b", {}, "Deine erste Postkarte"), h("span", {}, "Schaffe Einheit 1 – woher die Post kommt, siehst du erst dann.")), h("div", { class: "r" }, ikon(I.schloss, 18)));
  }

  function kursListe() {
    const teile = [], jetzt = naechste();
    K.stufen.forEach((s, si) => {
      const einheiten = K.einheiten.filter(e => e.stufe === s.id), block = h("div", { class: "weg" });
      einheiten.forEach(e => {
        const nr = K.einheiten.indexOf(e) + 1, n = e.lektionen.filter(l => fertig(l.id)).length, stand = e.lektionen.length ? n / e.lektionen.length : 0;
        const aktiv = jetzt && jetzt.einheit === e, an = Math.round(stand * 9);
        block.append(h("div", { class: "einheit" + (aktiv ? " jetzt" : "") + (!e.lektionen.length ? " zu" : "") },
          h("div", { class: "mini", "aria-hidden": "true" }, Array.from({ length: 9 }, (_, i) => h("i", { class: i < an ? "an" : null }))),
          h("div", {}, h("b", {}, nr + " · " + e.titel), h("small", {}, "Danach kannst du " + e.kann)),
          h("div", { class: "r" }, stand === 1 ? "fertig" : e.lektionen.length ? n + " / " + e.lektionen.length : "in Arbeit")));
        if (e.lektionen.length && (aktiv || (!jetzt && einheitFertig(e) && nr === 1)))
          block.append(h("ul", { class: "lektionsliste" }, e.lektionen.map(l => h("li", { class: fertig(l.id) ? "fertig" : l === jetzt ? "jetzt" : null },
            h("a", { href: "#lektion/" + l.id }, h("i", { html: fertig(l.id) ? hakenKlein(10) : "" }), l.titel, fertig(l.id) ? h("span", { class: "lmin" }, "wiederholen") : S.teile[l.id] ? h("span", { class: "lmin" }, "Teil 2 offen") : null)))));
      });
      const kopf = h("div", { class: "stufe-titel" }, h("span", {}, h("b", {}, s.id), " · " + s.name),
        h("span", {}, si === 0 ? einheiten.filter(einheitFertig).length + " von " + einheiten.length + " fertig" : "Einheit " + (K.einheiten.indexOf(einheiten[0]) + 1) + "–" + (K.einheiten.indexOf(einheiten.at(-1)) + 1)));
      if (si === 0) { teile.push(kopf, block); return; }
      const klapp = h("button", { class: "zu-klapp", onclick: () => klapp.replaceWith(kopf, block) }, h("b", {}, s.id + " · " + s.name), h("span", {}, einheiten.length + " Einheiten · aufklappen"));
      teile.push(klapp);
    });
    return teile;
  }

  // =========================================================
  // 6. Reiter
  // =========================================================
  // Startseite: die nächste Arbeit (und eine zweite, wenn sie höchstens 7 Tage weg ist). Ohne Arbeit oder ohne Netz bleibt der Platz leer.
  function arbeitBald() {
    const platz = h("div", { class: "b-schule", hidden: true });
    schuleLaden().then(ok => {
      if (!ok || !platz.isConnected) return;
      const kommend = AV.arbeiten.filter(a => a.datum >= tag()).sort((a, b) => a.datum < b.datum ? -1 : 1).filter((a, i) => i === 0 || (i === 1 && tageBis(a.datum) <= 7));
      if (!kommend.length) return;
      platz.append(...kommend.map(a => h("a", { class: "bald", href: "#schule/" + a.id, "data-fach": a.sprache }, h("i", { class: "punkt" }),
        h("div", {}, h("b", {}, a.fach + " " + bisText(a.datum)), h("small", {}, a.titel + " · " + datumKurz(a.datum))), ikon(I.pfeil, 18))));
      platz.hidden = false;
    });
    return platz;
  }
  function seiteLernen() {
    zeigen("lernen", h("div", { class: "start" },
      h("div", { class: "spalte links" }, begruessung(), lektionsFenster(), h("div", { class: "b-einst" }, einstufungKarte()),
        h("div", { class: "b-kurs" }, h("div", { class: "abschnitt" }, "Kurs Griechisch", h("span", {}, K.einheiten.length + " Einheiten")), kursListe())),
      h("div", { class: "spalte rechts" }, wocheKarte(), arbeitBald(),
        h("div", { class: "b-niveau" }, h("div", { class: "abschnitt" }, "Dein Niveau"), niveauKarte()),
        h("div", { class: "b-post" }, h("div", { class: "abschnitt" }, "Postkarten", h("span", {}, meineKarten().length + " von " + Object.keys(K.postkarten).length)), postkartenZeile()))));
  }

  function stufeVon(g) { const x = S.woerter[g]; return x ? x.b : -1; }
  function faellige() { const t = tag(); return bekannteWoerter().filter(g => S.woerter[g].f <= t); }

  function seiteTrainer() {
    const alle = bekannteWoerter(), fae = faellige();
    const proStufe = [0, 1, 2, 3, 4, 5].map(b => alle.filter(g => S.woerter[g].b === b).length);
    const halb = "color-mix(in srgb,var(--akzent) 45%,var(--karte2))", farben = ["var(--nein)", "var(--nein)", halb, halb, "var(--akzent)", "var(--akzent)"];
    const morgen = alle.filter(g => S.woerter[g].f === plusTage(1)).length;
    const links = h("div", {},
      h("h2", { class: "titel" }, "Vokabeltrainer"), h("p", { class: "unter" }, "Wörter kommen wieder, kurz bevor du sie vergessen würdest."),
      !alle.length ? h("div", { class: "karte" }, h("b", {}, "Noch keine Wörter"), h("p", { class: "klein", style: "margin:6px 0 16px" }, "Sobald du deine erste Lektion geschafft hast, tauchen die Wörter hier auf."), h("a", { class: "knopf", href: "#lektion/" + (naechste() || LEKTIONEN[0]).id }, "Erste Lektion starten"))
        : h("div", { class: "karte" },
          h("div", { style: "display:flex;justify-content:space-between;align-items:baseline" }, h("b", { style: "font-size:40px;letter-spacing:-.04em" }, fae.length), h("span", { class: "klein" }, fae.length === 1 ? "Wort ist fällig" : "Wörter sind fällig")),
          h("div", { class: "stufen-balken" }, proStufe.map((n, b) => n ? h("i", { style: `width:${n / alle.length * 100}%;background:${farben[b]}`, title: "Stufe " + b + ": " + n }) : null)),
          h("div", { class: "legende" }, h("span", {}, h("i", { style: "background:var(--nein)" }), "wackelt"), h("span", {}, h("i", { style: `background:${halb}` }), "im Kopf"), h("span", {}, h("i", { style: "background:var(--akzent)" }), "sitzt")),
          h("div", { style: "margin-top:18px" }, fae.length ? h("a", { class: "knopf", href: "#trainer/runde" }, "Jetzt wiederholen · " + Math.min(15, fae.length))
            : [h("p", { class: "klein", style: "margin:0 0 12px" }, "Alles wiederholt. " + (morgen ? "Morgen sind " + zahlwort(morgen, "Wort", "Wörter") + " dran." : "")), h("a", { class: "knopf leise", href: "#trainer/frei" }, "Trotzdem üben")])));
    const rechts = h("div", { class: "rechts" }, h("div", { class: "abschnitt", style: "margin-top:0" }, "Deine Wörter", h("span", {}, alle.length)),
      alle.length ? h("div", { class: "wortliste" }, alle.sort((a, b) => stufeVon(a) - stufeVon(b)).map(g => { const w = WORT[g];
        return h("div", { class: "wort" }, h("div", {}, h("div", { class: "g", lang: "el" }, g), h("small", {}, w.d)),
          h("div", { class: "punkte", title: "Stufe " + stufeVon(g) + " von 5" }, [1, 2, 3, 4, 5].map(i => h("i", { class: i <= stufeVon(g) ? "an" : null })))); }))
        : h("div", { class: "karte klein" }, "Hier stehen später alle Wörter, die du gelernt hast, mit ihrer Stufe."));
    zeigen("trainer", h("div", { class: "zwei" }, links, rechts));
  }

  function seiteGrammatik(suche = "") {
    const feld = h("input", { class: "suche", type: "search", placeholder: "Regel oder Wort suchen … (z. B. sein, σας, Sie)", value: suche, "aria-label": "Suchen" });
    const liste = h("div", {});
    const malen = () => {
      const q = norm(feld.value);
      const regeln = LEKTIONEN.filter(l => !q || norm(l.regel.titel + " " + l.regel.text.replace(/<[^>]+>/g, "") + " " + l.titel).includes(q));
      const woerter = q ? Object.values(WORT).filter(w => norm(w.g + " " + w.u + " " + w.d).includes(q)) : [];
      liste.replaceChildren(...[
        h("div", { class: "abschnitt" }, q ? "Regeln" : "Alle Regeln", h("span", {}, regeln.length)),
        regeln.length ? h("div", { class: "weg" }, regeln.map(l => h("a", { class: "regel-zeile" + (fertig(l.id) ? " offen" : ""), href: "#regel/" + l.id },
          h("div", { class: "nr" }, l.enr + "." + l.nr), h("div", {}, h("b", {}, l.regel.titel), h("small", {}, l.titel)), h("div", { class: "r" }, ikon(I.pfeil, 18)))))
          : h("div", { class: "karte klein" }, "Keine Regel gefunden."),
        q ? [h("div", { class: "abschnitt" }, "Wörter", h("span", {}, woerter.length)),
          woerter.length ? h("div", { class: "wortliste" }, woerter.map(w => h("a", { class: "wort", href: "#regel/" + w.lektion.id },
            h("div", {}, h("div", { class: "g", lang: "el" }, w.g), h("small", {}, w.u + " · " + w.d))))) : h("div", { class: "karte klein" }, "Kein Wort gefunden.")] : null].flat().filter(Boolean));
    };
    feld.addEventListener("input", malen); malen();
    zeigen("grammatik", h("h2", { class: "titel" }, "Grammatik"), h("p", { class: "unter" }, "Zu jeder Lektion ein kurzes Regelblatt. Die Suche findet Regeln und Wörter."), feld, liste);
    setTimeout(() => { if (matchMedia("(hover:hover)").matches) feld.focus(); }, 0);
  }

  // Spickzettel: kompakte Zeilen „Formel | Bedeutung“; [x] = farbig, + = → ↔ · als Zeichen
  function spickzettel(l, antwort) {
    const ziel = antwort ? " " + norm(antwort) + " " : null;
    const zeilen = (l.regel.kurz || []).map(([f, m, ton]) => {
      const sauber = f.replace(/[\[\]]/g, ""), sprechen = ton === undefined ? sauber : ton;
      const passt = ziel && (" " + sauber.split(/\s+/).map(norm).join(" ") + " ").includes(ziel);
      const formel = h("span", { class: "f", lang: "el" }, f.split(" ").map((t, i) => [i ? " " : null,
        /^[+=→↔·]$/.test(t) ? h("span", { class: "op" }, t)
          : t.split(/(\[[^\]]+\])/).filter(Boolean).map(x => x[0] === "[" ? h("span", { class: "hl" }, x.slice(1, -1)) : x)]));
      const z = h("div", { class: "sz-zeile" + (passt ? " passt" : "") + (sprechen && tonVon(sprechen) ? " hoerbar" : ""), onclick: () => { if (sprechen) { sprich(sprechen, { immer: true }); z.classList.add("spielt"); setTimeout(() => z.classList.remove("spielt"), 900); } } },
        formel, h("span", { class: "m" }, m));
      return { z, passt };
    });
    const ausf = h("div", { class: "sz-ausf" }, h("div", { class: "regeltext", html: l.regel.text }),
      h("div", { class: "weg", style: "margin-top:14px" }, l.regel.beispiele.map(([g, d]) => h("div", { class: "beispiel" }, h("div", { class: "g", lang: "el" }, g), h("span", {}, d)))));
    const mehr = h("button", { class: "sz-mehr", onclick: () => { ausf.classList.toggle("offen"); mehr.textContent = ausf.classList.contains("offen") ? "Weniger" : "Ausführlich lesen"; } }, "Ausführlich lesen");
    return h("div", { class: "spick" }, h("div", { class: "sz-liste" }, zeilen.map(x => x.z)),
      zeilen.some(x => x.passt) ? h("div", { class: "sz-hinweis" }, h("i", {}), "passt zu deiner Aufgabe") : null, mehr, ausf);
  }

  function seiteRegel(id) {
    const l = lektion(id); if (!l) return seiteGrammatik();
    zeigen("grammatik", h("div", { class: "zwei" },
      h("div", {}, h("a", { class: "zurueck", href: "#grammatik" }, ikon(I.zurueck, 16), "Grammatik"),
        h("div", { class: "art" }, `Einheit ${l.enr} · Lektion ${l.nr} · ${l.titel}`),
        h("h2", { class: "titel" }, l.regel.titel),
        h("div", { style: "margin-top:20px" }, spickzettel(l)),
        h("div", { style: "margin-top:20px" }, h("a", { class: "knopf", href: "#lektion/" + l.id }, fertig(l.id) ? "Lektion wiederholen" : "Lektion starten"))),
      h("div", { class: "rechts" }, h("div", { class: "abschnitt", style: "margin-top:0" }, "Wörter der Lektion", h("span", {}, woerterVon(l).length)),
        h("div", { class: "wortliste" }, woerterVon(l).map(([g, u, d]) => h("div", { class: "wort" }, h("div", {}, h("div", { class: "g", lang: "el" }, g), h("small", {}, u + " · " + d))))))));
  }

  function seiteIch() {
    const tage = Object.keys(S.tage).filter(gelernt).length, min = Math.round(Object.values(S.tage).reduce((a, b) => a + b, 0) / 60);
    // Gezogene Karten mit Foto; der Rest des Stapels nur als graue Rückseiten (Ort geheim)
    const haben = meineKarten(), stapel = Object.keys(K.postkarten).length;
    const karten = [...haben.slice().reverse().map(([e, v]) => { const p = K.postkarten[v.k];
        return h("button", { class: "pk", onclick: () => postkarteZeigen(v.k) }, h("div", { class: "bild", style: `background-image:url(${p.bild})` }),
          h("div", {}, h("b", {}, p.ortDe), h("span", {}, "für Einheit " + (K.einheiten.findIndex(x => x.id === e) + 1)))); }),
      ...Array.from({ length: Math.max(0, stapel - haben.length) }, () => h("div", { class: "pk zu" }, h("div", { class: "bild geheim" }, "?"),
          h("div", {}, h("b", {}, "Noch verschlossen"), h("span", {}, "Ort geheim"))))];
    const grossKarte = h("div", {});
    function postkarteZeigen(id) { const p = K.postkarten[id];
      grossKarte.replaceChildren(h("div", { class: "grosse-karte", style: "margin-top:16px" }, h("div", { class: "foto", style: `background-image:url(${p.bild})` }, h("span", { class: "stempel", lang: "el" }, gross(p.ort))),
        h("div", { class: "text" }, h("p", { lang: "el" }, p.text[0]), h("span", { class: "klein" }, p.text[1]), h("small", {}, p.quelle)))); }
    if (haben.length) postkarteZeigen(haben[0][1].k);
    zeigen("ich", h("div", { class: "zwei" },
      h("div", {}, h("h2", { class: "titel" }, "Ich"), h("p", { class: "unter" }, "Dein Weg mit Griechisch."),
        h("div", { class: "zahlen" }, h("div", {}, h("b", {}, tage), h("span", {}, "Lerntage")), h("div", {}, h("b", {}, min), h("span", {}, "Minuten")), h("div", {}, h("b", {}, bekannteWoerter().length), h("span", {}, "Wörter"))),
        h("div", { class: "abschnitt" }, "Verlauf"), wocheKarte(),
        h("div", { class: "abschnitt" }, "Postkarten", h("span", {}, haben.length + " von " + stapel)), h("div", { class: "postkarten" }, karten), grossKarte),
      h("div", { class: "rechts" }, h("div", { class: "abschnitt", style: "margin-top:0" }, "Niveau"), niveauKarte(),
        h("div", { class: "abschnitt" }, "Entwurf"),
        h("div", { class: "einstellungen" },
          h("button", { class: "knopf leise", onclick: beispielLaden }, "Beispiel-Stand laden (zum Anschauen)"),
          h("button", { class: "knopf leise", onclick: () => { if (confirm("Wirklich den ganzen Lernstand auf diesem Gerät löschen?")) { S = leer(); speichern(); location.hash = "#lernen"; route(); } } }, "Lernstand zurücksetzen"),
          h("p", { class: "klein", style: "margin:4px 2px" }, "Der Lernstand bleibt nur auf diesem Gerät und in diesem Browser.")))));
    seite.querySelector(".woche .umschalter button:last-child").click();
  }

  function seiteEinstufung() {
    if (!S.einstufung) { location.hash = "#einstufung"; return; }
    const datum = new Date(S.einstufung.t + "T00:00").toLocaleDateString("de-DE", { day: "numeric", month: "long" });
    const zeilen = E.themen.map(t => { const k = einStufe(t.id), r = S.einstufung.ergebnis[t.id];
      return h("div", { class: "ein-zeile " + k }, h("i", { class: "ein-punkt" }), h("b", {}, t.titel),
        h("span", { class: "r" }, EIN_STUFEN.find(x => x[0] === k)[1] + (r ? " · " + r[0] + "/" + r[1] : ""))); });
    const n = k => E.themen.filter(t => einStufe(t.id) === k).length;
    const text = "Einstufung Griechisch vom " + datum + ":\n" + E.themen.map(t => { const r = S.einstufung.ergebnis[t.id];
      return "- " + t.titel + ": " + (r ? r[0] + "/" + r[1] : "nicht getestet"); }).join("\n");
    const kopieren = h("button", { class: "knopf", onclick: () => {
      const fertig = () => { kopieren.textContent = "Kopiert"; setTimeout(() => { kopieren.textContent = "Ergebnis kopieren"; }, 2000); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(fertig, () => feld.hidden = false); else feld.hidden = false; } }, "Ergebnis kopieren");
    const feld = h("textarea", { class: "ein-text", readonly: true, hidden: true, rows: 6 }, text);
    zeigen("lernen", h("div", { class: "zwei" },
      h("div", {}, h("a", { class: "zurueck", href: "#lernen" }, ikon(I.zurueck, 16), "Lernen"),
        h("h2", { class: "titel" }, "Deine Einstufung"),
        h("p", { class: "unter" }, "vom " + datum + " · " + n("gut") + " kann ich, " + n("halb") + " wackelt, " + n("neu") + " neu für dich"),
        h("div", { class: "karte ein-liste" }, zeilen)),
      h("div", { class: "rechts" }, h("div", { class: "abschnitt", style: "margin-top:0" }, "Und jetzt?"),
        h("div", { class: "karte" }, h("p", { class: "klein", style: "margin:0 0 16px" }, "Die roten und gelben Themen werden die nächsten Einheiten. Was grün ist, musst du nicht noch einmal von vorn lernen."),
          kopieren, feld, h("a", { class: "knopf leise", href: "#einstufung", style: "margin-top:8px" }, "Test noch einmal machen")))));
  }
  function schritteEinstufung() { return E.themen.flatMap(t => t.aufgaben.map(a => ({ typ: "test", thema: t, a }))); }

  // Beispiel-Stand: zeigt, wie die App nach ein paar Wochen aussieht
  function beispielLaden() {
    if (Object.keys(S.lektionen).length && !confirm("Dein echter Lernstand wird durch den Beispiel-Stand ersetzt. Weiter?")) return;
    S = leer(); const heute = new Date();
    for (let i = 1; i < 95; i++) { const d = new Date(heute); d.setDate(heute.getDate() - i); const z = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; if (z > .35) S.tage[tag(d)] = Math.round(240 + z * 900); }
    ["e1l1", "e1l2", "e1l3", "e1l4"].forEach((id, i) => { S.lektionen[id] = plusTage(-12 + i * 3); lektion(id).woerter.forEach(([g], j) => { const b = 1 + (j + i) % 5; S.woerter[g] = { b, f: plusTage((j % 3) - 1) }; }); });
    speichern(); location.hash = "#lernen"; route();
  }

  // =========================================================
  // 7. Lektion und Wiederholung
  // =========================================================
  // =========================================================
  // Schule: liest die Arbeitsvorbereitung (arbeiten.js, je Arbeit inhalt.js + vokabeln.js) und ändert dort nichts
  // =========================================================
  const AV_BASIS = location.protocol === "file:" ? "../../vorbereitung/" : "/exams/";
  const skripte = {};
  const ladeSkript = src => skripte[src] = skripte[src] || new Promise(ok => { const e = document.createElement("script"); e.src = src + "?v=" + tag(); e.onload = () => ok(true); e.onerror = () => ok(false); document.head.append(e); });
  async function schuleLaden(id) {
    window.AV = window.AV || { arbeiten: [], inhalte: {}, vokabeln: {} };
    if (!await ladeSkript(AV_BASIS + "arbeiten.js")) return false;
    const a = id && AV.arbeiten.find(x => x.id === id);
    if (a) await Promise.all([ladeSkript(`${AV_BASIS}arbeiten/${a.id}/inhalt.js`), a.vokabeln === false ? null : ladeSkript(`${AV_BASIS}arbeiten/${a.id}/vokabeln.js`)]);
    return true;
  }
  const md = t => String(t || "").replace(/&(?![a-z#0-9]+;)/gi, "&amp;").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>");
  const ohneMd = t => String(t).replace(/\*\*?/g, "");
  const tageBis = d => Math.round((new Date(d + "T12:00") - new Date(tag() + "T12:00")) / 864e5);
  const datumKurz = d => new Date(d + "T12:00").toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" });
  const bisText = d => { const n = tageBis(d); return n < 0 ? "vorbei" : n === 0 ? "heute" : n === 1 ? "morgen" : n === 2 ? "übermorgen" : "in " + n + " Tagen"; };
  const vokabelnVon = id => { const v = AV.vokabeln[id]; return v ? v.lektionen.flatMap(l => l.vokabeln).filter(x => x.fw && x.de && x.de.length) : []; };
  const vokSchluessel = (sp, v) => sp + ":" + v.fw;
  // Latein: nur die Grundform (silva silvae → silva, vivere,vivo,vixi → vivere); sonst ohne Klammern
  const vokZiel = (v, sp) => sp === "la" ? v.fw.split(/[ ,]/)[0] : v.fw.replace(/\s*\(.*?\)/g, "").trim();
  function schulMerken(sp, v, ok) {
    const k = vokSchluessel(sp, v), x = S.schule[k] || { b: 0 };
    x.b = ok ? Math.min(5, x.b + 1) : 1; x.f = plusTage(ok ? [1, 1, 2, 4, 7, 14][x.b] : 1); S.schule[k] = x; speichern();
    // Ein Gedächtnis: falsche Wörter landen auch in der Lückenliste der Arbeitsvorbereitung (3× richtig → raus, wie dort)
    try { const lk = "av:luecken:" + sp, l = JSON.parse(localStorage.getItem(lk) || "{}");
      if (!ok) { if (!l[v.fw]) l[v.fw] = { de: v.de.join("; "), richtig: 0, seit: tag(), herkunft: "Pult" }; else l[v.fw].richtig = 0; }
      else if (l[v.fw]) { l[v.fw].richtig = (l[v.fw].richtig || 0) + 1; if (l[v.fw].richtig >= 3) delete l[v.fw]; }
      localStorage.setItem(lk, JSON.stringify(l)); } catch (e) {}
  }
  const vokStand = (sp, v) => S.schule[vokSchluessel(sp, v)];
  const auswahlVon = ab => (ab.bloecke || []).filter(b => b.typ === "uebung" && b.art === "auswahl" && Array.isArray(b.items)).flatMap(b => b.items.map(it => {
    const o = it.o || b.kategorien; return o && typeof it.a === "number" && o[it.a] != null ? { f: Object.assign({}, it, { o, fest: it.fest || !it.o }), auftrag: b.auftrag } : null; }).filter(Boolean));
  const original = (id, ab) => AV_BASIS + "index.html#a/" + id + (ab ? "/" + ab : "");

  function seiteSchule() {
    const heute = tag(), alle = AV.arbeiten.slice().sort((a, b) => a.datum < b.datum ? -1 : 1);
    const kommend = alle.filter(a => a.datum >= heute), vorbei = alle.filter(a => a.datum < heute).reverse(), n = kommend[0];
    const zeile = a => h("a", { class: "arbeit-zeile", href: "#schule/" + a.id }, h("i", { class: "punkt", "data-fach": a.sprache }),
      h("div", {}, h("b", {}, a.fach + " · " + a.titel), h("small", {}, datumKurz(a.datum) + (a.datum >= heute ? " · " + bisText(a.datum) : ""))), ikon(I.pfeil, 18));
    zeigen("schule", h("div", { class: "schule" },
      h("h2", { class: "titel" }, "Schule"), h("p", { class: "unter" }, "Deine Arbeiten mit Vokabeln und Übungen."),
      n ? h("a", { class: "schul-held", href: "#schule/" + n.id, "data-fach": n.sprache },
        h("div", { class: "ueber" }, "Nächste Arbeit · " + n.fach), h("h2", {}, n.titel), h("div", { class: "bis" }, h("b", {}, bisText(n.datum)), " · " + datumKurz(n.datum)))
        : h("div", { class: "karte" }, "Gerade ist keine Arbeit eingetragen."),
      kommend.length > 1 ? [h("div", { class: "abschnitt" }, "Danach", h("span", {}, kommend.length - 1)), h("div", { class: "arbeit-liste" }, kommend.slice(1).map(zeile))] : null,
      vorbei.length ? h("details", { class: "vorbei" }, h("summary", { class: "abschnitt" }, "Vorbei", h("span", {}, vorbei.length)), h("div", { class: "arbeit-liste" }, vorbei.map(zeile))) : null));
  }

  function seiteArbeit(id) {
    const a = AV.arbeiten.find(x => x.id === id);
    if (!a) return seiteSchule();
    const inh = AV.inhalte[id], vok = vokabelnVon(id), t = tag();
    const sitzt = vok.filter(v => (vokStand(a.sprache, v) || {}).b >= 4).length, faellig = vok.filter(v => { const x = vokStand(a.sprache, v); return !x || x.f <= t; }).length;
    zeigen("schule", h("div", { class: "schule arbeit", "data-fach": a.sprache },
      h("a", { class: "zurueck-link", href: "#schule" }, ikon(I.zurueck, 16), "Schule"),
      h("div", { class: "arbeit-kopf" }, h("i", { class: "punkt" }), a.fach, h("span", {}, " · " + datumKurz(a.datum) + (a.datum >= t ? " · " + bisText(a.datum) : ""))),
      h("h2", { class: "titel" }, a.titel),
      !inh ? h("div", { class: "karte" }, h("p", { class: "klein", style: "margin:0 0 12px" }, "Die Inhalte konnten nicht geladen werden."), h("a", { class: "knopf leise", href: original(id) }, "In der Arbeitsvorbereitung öffnen")) : [
        inh.tipp ? h("div", { class: "karte tipp-karte", html: md(inh.tipp) }) : null,
        vok.length ? h("div", { class: "karte vok-karte" },
          h("div", { class: "vok-zahlen" }, h("div", {}, h("b", {}, vok.length), h("span", {}, "Vokabeln")), h("div", {}, h("b", {}, sitzt), h("span", {}, "sitzen")), h("div", {}, h("b", {}, faellig), h("span", {}, "heute dran"))),
          h("a", { class: "knopf", href: "#schulvok/" + id }, faellig ? "Vokabeln üben" : "Trotzdem üben")) : null,
        inh.lernplan && inh.lernplan.length ? [h("div", { class: "abschnitt" }, "Was drankommt"), h("ul", { class: "lernplan" }, inh.lernplan.map(x => h("li", { html: md(x) })))] : null,
        h("div", { class: "abschnitt" }, "Abschnitte", h("span", {}, (inh.abschnitte || []).length)),
        h("div", { class: "abschnitt-liste" }, (inh.abschnitte || []).map(ab => { const n = schritteSchulrunde(id, ab.id).length;
          return h("div", { class: "ab-zeile" }, h("i", { class: "ab-symbol" }, ab.symbol || "·"),
            h("div", { class: "ab-text" }, h("b", {}, ab.titel), ab.kurz ? h("small", {}, ab.kurz) : null),
            n ? h("a", { class: "ab-knopf", href: "#schulrunde/" + id + "/" + ab.id }, "Lernen") : null,
            h("a", { class: "ab-knopf leise", href: original(id, ab.id) }, "Öffnen")); })),
        h("p", { class: "klein hinweis-original" }, "„Lernen“ läuft hier in Pult: Erklärungen, Fragen, Lückensätze, Tabellen und freie Antworten. Texte zum Übersetzen und Markieren öffnen vorerst noch in der Arbeitsvorbereitung.")]));
  }

  // Tipps, die nur die Bedienung der alten Seite erklären, fallen weg
  const bedienTipp = b => b.typ === "tipp" && /So geht's|Lückenliste|Minuten|Lösung zeigen|auswerten/.test(b.html || "");
  const erklBlock = b => (b.typ === "regel" && b.html) || (b.typ === "tafel" && Array.isArray(b.zeilen)) || (b.typ === "bild" && b.html) || (b.typ === "tipp" && b.html && !bedienTipp(b));
  // Eine Übung → Schritte. „mischen: false“ heißt: die Sätze gehören zusammen, also alle und in Reihenfolge
  function uebungSchritte(b, id) {
    const items = Array.isArray(b.items) ? b.items : [], wahl = n => b.mischen === false ? items : mischen(items).slice(0, n);
    if (b.typ !== "uebung") return [];
    if (b.art === "auswahl") return mischen(auswahlVon({ bloecke: [b] })).slice(0, 6).map(x => Object.assign({ typ: "schulfrage" }, x));
    if (b.art === "luecke") return wahl(6).filter(it => /\{\{.+?\}\}/.test(it.s || "")).map(it => ({ typ: "schulluecke", it, auftrag: b.auftrag }));
    if (b.art === "tabelle" && Array.isArray(b.zeilen)) return [{ typ: "schultabelle", t: b, auftrag: b.auftrag }];
    if (b.art === "frei") return wahl(3).filter(it => it.q && it.m).map(it => ({ typ: "schulfrei", it, auftrag: b.auftrag, schluessel: id + "/" + b.id + "/" + items.indexOf(it) }));
    return [];
  }
  // Vergleich im Schulteil: Akzente und Umlaute zählen (anders als im Griechischen), Groß/klein, Satzzeichen und Längenstriche nicht
  const schulNorm = s => String(s).normalize("NFD").replace(/[\u0304\u0306]/g, "").normalize("NFC").toLowerCase().replace(/[–−]/g, "-").replace(/[’‘´`]/g, "'")
    .replace(/[.,;:!?¡¿"„“”()]/g, " ").replace(/\s+/g, " ").trim();
  const ohneZeichen = s => schulNorm(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const auftragText = (t, sonst) => ohneMd(t || "").replace(/\s*Enter springt weiter\./g, "").trim() || sonst;
  // Lernen: der Abschnitt in seiner Reihenfolge – erst die Erklärung, dann die Fragen dazu (höchstens 6 je Übung)
  function schritteSchulrunde(id, abId) {
    const inh = AV.inhalte[id], ab = inh && (inh.abschnitte || []).find(x => x.id === abId);
    if (!ab) return [];
    const vorher = [];                                     // Erklärungen und Material davor: in jeder Übung über „Nachschauen“ erreichbar
    return (ab.bloecke || []).flatMap(b => {
      if (erklBlock(b)) { vorher.push(b); return [{ typ: "erklaerung", b }]; }
      return uebungSchritte(b, id).map(x => Object.assign(x, { vorher: vorher.slice() })); });
  }
  function schritteSchulvok(id) {
    const a = AV.arbeiten.find(x => x.id === id), vok = vokabelnVon(id), t = tag();
    const rang = v => { const x = vokStand(a.sprache, v); return !x ? 1 : x.f <= t ? 0 : 2 + x.b; };
    const wahl = mischen(vok).sort((x, y) => rang(x) - rang(y)).slice(0, 12);
    return mischen(wahl).map(v => { const x = vokStand(a.sprache, v);
      return { typ: "schulvok", v, sp: a.sprache, andere: vok, richtung: x && x.b >= 2 ? "fw" : "de" }; });
  }

  const satzVon = x => Array.isArray(x) ? { g: x[0], d: x[1], luecke: x[2] } : x;
  function schritteFuer(l) {
    const s = [], pool = woerterVon(l), saetze = l.saetze.map(satzVon);
    if (!l.wiederholen) {
      for (let i = 0; i < l.woerter.length; i += 3) {
        const gruppe = l.woerter.slice(i, i + 3);
        gruppe.forEach(w => s.push({ typ: "neu", w }));
        if (gruppe.length >= 2) s.push({ typ: "zuordnen", paare: gruppe.length === 3 ? gruppe : l.woerter.slice(Math.max(0, i - 1), i + 2) });
        // Nur eine Auswahl-Frage pro Gruppe (das Paare-Finden prüft die Wörter schon; mehr wäre zu leicht)
        s.push({ typ: "auswahl", w: mischen(gruppe)[0], richtung: (i / 3) % 2 ? "de" : "gr" });
      }
    } else {
      // Übungs-/Wiederholungslektion: keine neuen Wörter; Gespräch nur, wenn eins da ist
      if (l.gespraech) { s.push({ typ: "lesen" }); (l.fragen || []).forEach(f => s.push({ typ: "frage", f })); }
      s.push({ typ: "zuordnen", paare: mischen(pool).slice(0, 4) });
      mischen(pool).slice(0, 4).forEach((w, j) => s.push({ typ: "auswahl", w, richtung: j % 2 ? "de" : "gr" }));
    }
    // Erst entdecken, dann erklären (Kursregel 2): kommt vor den Sätzen und vor dem Spickzettel
    if (l.entdecken) s.push({ typ: "entdecken", e: l.entdecken });
    // Sätze: Auswahl → Legen → Lücke tippen → Übersetzen. In Übungslektionen zuerst die Tipp-Übungen (dort ist alles schon bekannt).
    const MUSTER = l.wiederholen ? ["lueckeTippen", "uebersetzen", "bauen", "luecke"] : ["luecke", "bauen", "lueckeTippen", "uebersetzen"];
    saetze.forEach((x, i) => { let t = MUSTER[i % 4]; if (t === "uebersetzen" && x.g.split(" ").length > 7) t = "bauen"; s.push({ typ: t, satz: x }); });
    // Hören und Sprechen: je 2 Sätze (kurze zuerst zum Sprechen); fallen beim Abspielen weg, wenn Ton/Mikrofon fehlen
    const mitTon = mischen(saetze.filter(x => tonVon(x.g)));
    mitTon.slice(0, 2).forEach(x => s.push({ typ: "hoeren", satz: x }));
    saetze.slice().sort((a, b) => a.g.split(" ").length - b.g.split(" ").length).slice(0, 4)
      .sort(() => Math.random() - .5).slice(0, 2).forEach(x => s.push({ typ: "sprechen", satz: x }));
    mischen(pool.filter(w => !w[0].includes(" ") && w[0].length <= 9)).slice(0, 2).forEach(w => s.push({ typ: "tippen", w }));
    return s;
  }

  // Lange Lektionen in zwei Teile (je etwa 2–3 Minuten). Nie mitten in einer Wortgruppe oder zwischen Gespräch und Fragen teilen.
  const TEIL_AB = 16;
  function teilen(s) {
    if (s.length <= TEIL_AB) return [s];
    const gruppe = t => ["neu", "zuordnen", "auswahl", "lesen", "frage"].includes(t);
    let k = Math.ceil(s.length / 2);
    while (k < s.length - 4 && gruppe(s[k].typ) && gruppe(s[k - 1].typ)) k++;
    return [s.slice(0, k), s.slice(k)];
  }

  // Spracherkennung (Chrome: webkitSpeechRecognition, Safari: ebenso). Pause per „Kann gerade nicht sprechen“ (1 Stunde).
  const ERKENNER = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const sprechenMoeglich = () => !!ERKENNER && !(S.einst && S.einst.ohneSprechenBis > Date.now());
  // Vergleich: welche Wörter des Zielsatzes wurden gehört? (ohne Akzente, Reihenfolge egal, jedes gehörte Wort zählt einmal)
  function sprechVergleich(ziel, gehoert) {
    const rest = norm(gehoert).split(" ").filter(Boolean);
    const woerter = ziel.split(" ").map(t => { const n = norm(t), i = rest.indexOf(n); if (n && i >= 0) rest.splice(i, 1); return { t, ok: !n || i >= 0 }; });
    const zaehlen = woerter.filter(w => norm(w.t)), treffer = zaehlen.filter(w => w.ok).length;
    return { woerter, anteil: zaehlen.length ? treffer / zaehlen.length : 0 };
  }

  function trainerSchritte(frei) {
    const auswahl = frei ? mischen(bekannteWoerter()).slice(0, 10) : mischen(faellige()).slice(0, 15);
    return auswahl.map(g => { const w = WORT[g], wt = [w.g, w.u, w.d];
      return stufeVon(g) >= 2 && !g.includes(" ") && Math.random() < .35 ? { typ: "tippen", w: wt } : { typ: "auswahl", w: wt, richtung: Math.random() < .5 ? "gr" : "de" }; });
  }

  // Ablenker: bevorzugt aus derselben Lektion und mit ähnlich vielen Wörtern (sonst zu leicht)
  function ablenker(eintrag, feld, n = 3) {
    const [g] = eintrag, l = WORT[g] && WORT[g].lektion, richtig = feld === "g" ? g : eintrag[2];
    const woerterZahl = x => x.split(" ").length, ziel = woerterZahl(richtig);
    const alle = Object.values(WORT).filter(w => norm(feld === "g" ? w.g : w.d) !== norm(richtig) && w.d !== eintrag[2]);
    const wert = w => (w.lektion === l ? 0 : w.lektion.einheit === (l && l.einheit) ? 1 : 2) + Math.abs(woerterZahl(feld === "g" ? w.g : w.d) - ziel) * .6 + Math.random() * .9;
    return [...new Set(alle.sort((a, b) => wert(a) - wert(b)).map(w => feld === "g" ? w.g : w.d))].slice(0, n);
  }
  function satzWoerter() { const t = new Set(); LEKTIONEN.forEach(l => l.saetze.map(satzVon).forEach(x => x.g.split(" ").forEach(w => t.add(w.replace(/[.,!;;?]/g, ""))))); return [...t].filter(Boolean); }

  // Umschrift (ungefähre heutige Aussprache)
  function umschrift(text) {
    let s = text.toLowerCase();
    const paare = [["ου", "u"], ["αι", "e"], ["ει", "i"], ["οι", "i"], ["υι", "i"], ["αυ", "af"], ["ευ", "ef"], ["μπ", "b"], ["ντ", "d"], ["γκ", "g"], ["γγ", "ng"], ["τσ", "ts"], ["τζ", "dz"],
      ["ού", "ú"], ["αί", "é"], ["εί", "í"], ["οί", "í"], ["αύ", "áf"], ["εύ", "éf"]];
    const einzel = { α: "a", ά: "á", β: "v", δ: "d", ε: "e", έ: "é", ζ: "z", η: "i", ή: "í", θ: "th", ι: "i", ί: "í", ϊ: "i", κ: "k", λ: "l", μ: "m", ν: "n", ξ: "x", ο: "o", ό: "ó", π: "p", ρ: "r", σ: "s", ς: "s", τ: "t", υ: "i", ύ: "í", φ: "f", χ: "ch", ψ: "ps", ω: "o", ώ: "ó" };
    let aus = "";
    for (let i = 0; i < s.length;) {
      const zwei = s.slice(i, i + 2), p = paare.find(([a]) => a === zwei);
      if (s[i] === "γ") { const n = s[i + 1] || ""; if ("εέιίηήυύ".includes(n) || ["αι", "ει", "οι"].includes(s.slice(i + 1, i + 3))) { aus += "j"; i++; if ("ιί".includes(s[i]) && "αάεέοόουύ".includes(s[i + 1] || "")) i++; else if (s.slice(i, i + 2) === "ει" && "αάοόουύ".includes(s[i + 2] || "")) i += 2; continue; } aus += "g"; i++; continue; }
      if (p && ["μπ", "ντ", "γκ"].includes(p[0]) && i > 0 && /\p{L}/u.test(s[i - 1])) { aus += { μπ: "mb", ντ: "nd", γκ: "ng" }[p[0]]; i += 2; continue; }   // Wortmitte: mit n/m
      if (p) { aus += p[1]; i += 2; continue; }
      aus += einzel[s[i]] !== undefined ? einzel[s[i]] : s[i]; i++;
    }
    return aus;
  }

  // Griechischer Text, in dem jedes Wort antippbar ist (zeigt Bedeutung und Umschrift)
  let blase = null;
  function blaseZu() { if (blase) { blase.remove(); blase = null; } }
  document.addEventListener("click", e => { if (blase && !e.target.closest(".tw, .tw-blase")) blaseZu(); });
  function bedeutung(wort) {
    const n = norm(wort); if (!n) return null;
    if (K.glossar && K.glossar[n]) return K.glossar[n];
    const w = Object.values(WORT).find(x => norm(x.g) === n || norm(x.g.replace(/^(ο|η|το|οι|τα) /, "")) === n);
    return w ? w.d : null;
  }
  function griechisch(text, { klasse = "" } = {}) {
    const box = h("span", { class: "gt " + klasse, lang: "el" });
    text.split(/(\s+)/).forEach(teil => {
      if (/^\s+$/.test(teil) || !teil) { box.append(teil); return; }
      const b = bedeutung(teil);
      if (!b) { box.append(teil); return; }
      box.append(h("span", { class: "tw", tabindex: "0", onclick: e => {
        e.stopPropagation(); const ziel = e.currentTarget; if (blase && blase.dataset.fuer === teil) return blaseZu(); blaseZu();
        blase = h("div", { class: "tw-blase", "data-fuer": teil }, h("b", { lang: "el" }, teil.replace(/[.,!;;?]/g, "")), h("span", { class: "um" }, umschrift(teil.replace(/[.,!;;?]/g, ""))), h("span", {}, b));
        document.body.append(blase);
        const r = ziel.getBoundingClientRect(), bw = blase.offsetWidth;
        blase.style.left = Math.max(8, Math.min(innerWidth - bw - 8, r.left + r.width / 2 - bw / 2)) + "px";
        blase.style.top = (r.top + scrollY - blase.offsetHeight - 10) + "px";
        if (r.top - blase.offsetHeight < 70) { blase.style.top = (r.bottom + scrollY + 10) + "px"; blase.classList.add("unten"); }
      } }, teil));
    });
    return box;
  }
  const umLinie = text => h("div", { class: "umschrift" }, umschrift(text));

  // Vorlesen mit der Stimme des Geräts (nur wenn eine griechische Stimme da ist)
  let stimme = null;
  // Unter Linux kommen die Stimmen von eSpeak (Roboterklang) – die nehmen wir nicht. Gute Stimmen: Apple (Melina), Google, Microsoft.
  const guteStimme = v => /^el/i.test(v.lang) && (!/Linux/.test(navigator.userAgent) || /Android/.test(navigator.userAgent) || /Google|Microsoft/i.test(v.name)) && !/espeak/i.test(v.name + v.voiceURI);
  const stimmeSuchen = () => { stimme = (speechSynthesis.getVoices() || []).find(guteStimme) || null; document.documentElement.classList.toggle("hat-stimme", !!stimme); };
  if (window.speechSynthesis) { stimmeSuchen(); speechSynthesis.onvoiceschanged = stimmeSuchen; }
  // Aufnahmen (Athina) aus daten/ton-el.js; sonst Gerätestimme
  const TON = window.PULT_TON || {}, TON_NORM = {};
  Object.keys(TON).forEach(t => { TON_NORM[norm(t)] = TON[t]; });
  const tonVon = text => TON[text] || TON_NORM[norm(text)] || null;
  let laeuft = null;
  const tonAn = () => !(S.einst && S.einst.ton === false);
  function sprich(text, { immer = false } = {}) {
    if (!immer && !tonAn()) return;
    const datei = tonVon(text);
    if (laeuft) { laeuft.pause(); laeuft = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (datei) { laeuft = new Audio(datei); laeuft.play().catch(() => {}); return; }
    if (!stimme) return;
    const u = new SpeechSynthesisUtterance(text); u.voice = stimme; u.lang = stimme.lang; u.rate = .9; speechSynthesis.speak(u);
  }
  const sprichKnopf = (text, klein) => h("button", { class: "sprich" + (tonVon(text) ? " da" : "") + (klein ? " klein" : ""), "aria-label": "Vorlesen", onclick: e => { e.stopPropagation(); sprich(text, { immer: true }); }, html: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>' });

  function ablauf(titel, schritte, { lektionId = null, test = false, teil = 1, teile = 1, schule = null } = {}) {
    const liste = schritte.slice(), fehlerWoerter = new Set(), wiederholt = new Set();
    const testErg = {}; let roteSerie = 0;        // Einstufung: Antworten je Thema, Themen ganz ohne Treffer in Folge
    let pos = 0, aufAnhieb = 0, gesamt = 0, serie = 0, besteSerie = 0, aktion = null;
    const start = Date.now(); letzteAktion = Date.now();
    S.einst = S.einst || {};
    const balken = h("i", { style: "width:0" }), zaehler = h("div", { class: "zaehler" }), serieEl = h("div", { class: "serie", hidden: true });
    const umKnopf = h("button", { class: "um-knopf", title: "Umschrift ein/aus", "aria-pressed": S.einst.umschrift ? "true" : "false", onclick: () => {
      S.einst.umschrift = !S.einst.umschrift; speichern(); umKnopf.setAttribute("aria-pressed", S.einst.umschrift ? "true" : "false");
      document.body.classList.toggle("mit-umschrift", !!S.einst.umschrift); } }, "Aa");
    document.body.classList.toggle("mit-umschrift", !!S.einst.umschrift);
    const aktLektion = () => { const st = liste[pos]; if (lektionId) return lektion(lektionId); const g = st && st.w && st.w[0]; return g && WORT[g] ? WORT[g].lektion : null; };
    const spickKnopf = h("button", { class: "um-knopf spick-knopf", title: "Spickzettel", hidden: test, onclick: () => regelBlatt(aktLektion()),
      html: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6M9 11h4"/></svg>' });
    const tonKnopf = h("button", { class: "um-knopf ton-knopf", title: "Ton ein/aus", "aria-pressed": tonAn() ? "true" : "false", onclick: () => {
      S.einst.ton = !tonAn(); speichern(); tonKnopf.setAttribute("aria-pressed", tonAn() ? "true" : "false"); if (!tonAn() && laeuft) laeuft.pause(); },
      html: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>' });
    const flaeche = h("div", { class: "flaeche" }), fuss = h("div", { class: "fuss" }), fussInnen = h("div", { class: "fuss-innen" });
    fuss.append(fussInnen);
    const ziel = schule ? schule.zurueck : lektionId || test ? "#lernen" : "#trainer";
    if (schule) spickKnopf.hidden = umKnopf.hidden = tonKnopf.hidden = true;
    const abbrechen = () => { if (pos === 0 || confirm(test ? "Einstufung abbrechen? Deine Antworten gehen verloren." : schule ? "Runde abbrechen?" : "Lektion abbrechen? Dein Fortschritt in dieser Lektion geht verloren.")) location.hash = ziel; };
    zeigen(null, h("div", { class: "lektion-oben" }, h("button", { class: "zu-knopf", "aria-label": "Schließen", onclick: abbrechen }, ikon(I.zu, 20)),
      h("div", { class: "balken" }, balken), serieEl, spickKnopf, tonKnopf, umKnopf, zaehler), flaeche, fuss);

    const tasten = e => {
      if (e.target.matches("textarea")) return;
      if (e.target.matches("input") && e.key !== "Enter") return;
      if (e.key === "Enter" && aktion) { e.preventDefault(); aktion(); return; }
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 4) { const b = flaeche.querySelectorAll(".antwort:not(:disabled)")[n - 1]; if (b) b.click(); }
      if (e.key === "Escape") { if (blase) blaseZu(); else if ($(".blatt")) $(".blatt").remove(); else abbrechen(); }
    };
    document.addEventListener("keydown", tasten);
    window.addEventListener("hashchange", () => { document.removeEventListener("keydown", tasten); blaseZu(); }, { once: true });

    // Fuß unten: entweder „Prüfen“ (anfangs gesperrt) oder die Rückmeldung
    function fussKnopf(text, beiKlick, aktiv = true) {
      const k = h("button", { class: "knopf", disabled: !aktiv, onclick: () => { if (!k.disabled) beiKlick(); } }, text);
      fuss.className = "fuss"; fussInnen.replaceChildren(h("div", { class: "fuss-zeile" }, k));
      aktion = () => { if (!k.disabled) beiKlick(); };
      return k;
    }
    function weiter() { aktion = null; blaseZu(); pos++; zeitZaehlen(); naechster(); }
    function malenFortschritt() {
      balken.style.width = (pos / liste.length * 100) + "%"; zaehler.textContent = Math.min(pos + 1, liste.length) + " / " + liste.length;
      balken.classList.remove("glanz"); void balken.offsetWidth; if (pos) balken.classList.add("glanz");
    }
    function regelBlatt(l, antwort) {
      l = mitRegel(l);
      if (!l || !l.regel) return;
      const blatt = h("div", { class: "blatt", onclick: e => { if (e.target === blatt) blatt.remove(); } },
        h("div", { class: "blatt-innen" }, h("div", { class: "sz-kopf" }, h("h2", {}, l.regel.titel),
          h("button", { class: "zu-knopf", "aria-label": "Schließen", onclick: () => blatt.remove() }, ikon(I.zu, 20))), spickzettel(l, antwort)));
      document.body.append(blatt);
    }

    // Rückmeldung: färbt den Fuß, nennt Lösung und Grund
    function rueckmeldung(richtig, { loesung = null, warum = null, fast = false, titel: eigenerTitel = null } = {}, schritt, wort) {
      gesamt++;
      if (test) { const t = schritt.thema, r = (testErg[t.id] = testErg[t.id] || []); r.push(richtig);
        if (r.length === t.aufgaben.length) roteSerie = r.some(Boolean) ? 0 : roteSerie + 1; }
      if (richtig && !schritt.nochmal) aufAnhieb++;
      serie = richtig ? serie + 1 : 0; besteSerie = Math.max(besteSerie, serie);
      serieEl.hidden = serie < 3; if (serie >= 3) { serieEl.textContent = serie + " in Folge"; serieEl.classList.remove("pop"); void serieEl.offsetWidth; serieEl.classList.add("pop"); }
      if (!richtig && !test) { if (wort) fehlerWoerter.add(wort); if (!schritt.nochmal && !wiederholt.has(schritt)) { wiederholt.add(schritt); liste.push(Object.assign({}, schritt, { nochmal: true })); } }
      if (!lektionId && wort) trainerMerken(wort, richtig && !schritt.nochmal);
      const l = wort && WORT[wort] ? WORT[wort].lektion : lektionId ? lektion(lektionId) : null;
      const titelText = eigenerTitel || richtig ? eigenerTitel || (fast ? "Fast perfekt!" : mischen(["Richtig!", "Genau!", "Sehr gut!", "Stimmt!"])[0]) : "Nicht ganz.";
      const knopf = h("button", { class: "knopf", onclick: weiter }, "Weiter");
      fuss.className = "fuss zeigen " + (richtig ? "gut" : "nein");
      fussInnen.replaceChildren(h("div", { class: "fuss-zeile" },
        h("div", { class: "meldung" },
          h("div", { class: "symbol", html: richtig ? hakenKlein(18) : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">${I.zu}</svg>` }),
          h("div", {}, h("strong", {}, titelText),
            loesung ? h("div", { class: "loesung" }, richtig ? "" : "Richtig: ", loesung) : null,
            warum ? h("div", { class: "warum" }, warum) : null,
            mitRegel(l) ? h("button", { class: "regel-link", onclick: () => regelBlatt(l, (schritt.satz && schritt.satz.luecke) || wort) }, "Spickzettel") : null)),
        knopf));
      aktion = weiter; knopf.focus({ preventScroll: true });
      zeitZaehlen();
    }

    function naechster() {
      malenFortschritt();
      if (pos >= liste.length) return ende();
      const s = liste[pos];
      // Hören ohne Ton / Sprechen ohne Erkenner: still überspringen (zählt nicht als Fehler)
      // Einstufung: nach 3 Themen ohne Treffer fragen, ob man aufhören möchte
      if (s.typ === "test" && roteSerie >= 3 && s.a === s.thema.aufgaben[0]) return testPause();
      if ((s.typ === "hoeren" && (!tonAn() || !tonVon(s.satz.g))) || (s.typ === "sprechen" && !sprechenMoeglich())) { liste.splice(pos, 1); return naechster(); }
      flaeche.replaceChildren(); aktion = null;
      ({ neu, auswahl, luecke, bauen, hoeren: bauen, sprechen, entdecken, tippen, lueckeTippen, uebersetzen, schulfrage, schulluecke, schultabelle, schulfrei, schulvok, erklaerung, zuordnen, lesen, frage, test: testAufgabe })[s.typ](s);
      const kasten = flaeche.firstElementChild; if (kasten) kasten.classList.add("rein");
      const erstes = flaeche.querySelector("input"); if (erstes && matchMedia("(hover:hover)").matches) erstes.focus();
    }
    const anweisung = (text, extra) => h("div", { class: "anweisung" }, h("span", {}, text), schritteNochmal(), extra || null);
    const schritteNochmal = () => liste[pos] && liste[pos].nochmal ? h("span", { class: "nochmal" }, "Noch einmal") : null;

    // --- Übungsarten ---
    function neu(s) {
      const [g, u, d] = s.w, satz = LEKTIONEN.flatMap(l => l.saetze.map(satzVon)).find(x => norm(x.g).includes(norm(g)));
      flaeche.append(h("div", { class: "aufgabe" }, anweisung("Neues Wort"),
        h("div", { class: "neu-karte" }, h("div", { class: "neu-kopf" }, h("div", { class: "g", lang: "el" }, g), sprichKnopf(g)), h("div", { class: "um" }, u), h("div", { class: "bed" }, d),
          satz ? h("div", { class: "beispielsatz" }, h("small", {}, "Im Satz"), h("div", { class: "satz-zeile" }, griechisch(satz.g), sprichKnopf(satz.g, true)), h("span", {}, satz.d)) : null)));
      fussKnopf("Merke ich mir", weiter);
      setTimeout(() => sprich(g), 350);
    }

    // Antwort-Knöpfe: erst auswählen, dann prüfen
    function knoepfe(optionen, richtig, beiPruefen, lang, fest = false) {
      const box = h("div", { class: "antworten" + (optionen.some(o => o.length > 16) ? " eine-spalte" : "") });
      let wahl = null;
      const pruefen = fussKnopf("Prüfen", () => {
        const ok = norm(wahl.dataset.wert) === norm(richtig);
        box.querySelectorAll(".antwort").forEach(b => { b.disabled = true; b.classList.remove("gewaehlt"); if (norm(b.dataset.wert) === norm(richtig)) b.classList.add("gut"); });
        if (!ok) wahl.classList.add("nein");
        beiPruefen(ok, wahl.dataset.wert);
      }, false);
      (fest ? optionen : mischen(optionen)).forEach((o, i) => box.append(h("button", { class: "antwort", lang, "data-wert": o, onclick: e => {
        box.querySelectorAll(".antwort").forEach(b => b.classList.toggle("gewaehlt", b === e.currentTarget));
        wahl = e.currentTarget; pruefen.disabled = false;
      } }, h("span", { class: "taste" }, i + 1), o)));
      return box;
    }

    function auswahl(s) {
      const [g, u, d] = s.w, zuGr = s.richtung === "de", richtig = zuGr ? g : d;
      flaeche.append(h("div", { class: "aufgabe" },
        anweisung(zuGr ? "Wie sagt man das auf Griechisch?" : "Was bedeutet das?"),
        zuGr ? h("p", { class: "frage de-frage" }, d)
          : h("div", { class: "frage-zeile" }, h("div", {}, h("p", { class: "frage", lang: "el" }, g), umLinie(g)), sprichKnopf(g)),
        knoepfe([richtig, ...ablenker(s.w, zuGr ? "g" : "d")], richtig, ok => {
          if (zuGr && ok) sprich(g);
          rueckmeldung(ok, { loesung: h("span", {}, h("span", { class: "g", lang: "el" }, g), " · " + u + " · " + d) }, s, g); }, zuGr ? "el" : "de")));
    }

    function luecke(s) {
      const x = s.satz, teile = x.g.split(" "), idx = teile.findIndex(t => norm(t) === norm(x.luecke));
      const zeichen = teile[idx].replace(norm(teile[idx]) ? /^[^.,!;;?]+/ : /^$/, "");
      const lueckenEl = h("span", { class: "luecke" }, x.luecke);
      const satz = h("p", { class: "frage", lang: "el" }, teile.map((t, i) => i === idx ? [lueckenEl, zeichen, " "] : [griechisch(t), " "]));
      const andere = x.falsch && x.falsch.length ? x.falsch.slice(0, 3) : mischen(satzWoerter().filter(w => norm(w) !== norm(x.luecke))).slice(0, 3);
      flaeche.append(h("div", { class: "aufgabe" }, anweisung(x.frage || "Ergänze den Satz"), satz, umLinie(teile.map((t, i) => i === idx ? "___" : t).join(" ")), h("p", { class: "de" }, x.d),
        knoepfe([x.luecke, ...andere], x.luecke, ok => { lueckenEl.classList.add(ok ? "gut" : "nein", "gefuellt"); if (ok) sprich(x.g);
          rueckmeldung(ok, { loesung: ok ? null : h("span", { class: "g", lang: "el" }, x.g), warum: x.warum }, s); }, "el")));
    }

    function bauen(s) {
      const x = s.satz, teile = x.g.split(" ");
      const extra = mischen(satzWoerter().filter(w => !teile.some(t => norm(t) === norm(w)))).slice(0, teile.length > 4 ? 2 : 1);
      const zeile = h("div", { class: "bau-zeile", lang: "el" }), vorrat = h("div", { class: "bau-vorrat", lang: "el" });
      let fertigGeprueft = false, tippGenutzt = false;
      const pruefen = fussKnopf("Prüfen", () => {
        fertigGeprueft = true; const versuch = [...zeile.children].map(k => k.textContent).join(" "), ok = norm(versuch) === norm(x.g);
        zeile.classList.add(ok ? "gut" : "nein"); if (ok) sprich(x.g);
        rueckmeldung(ok, { loesung: ok ? h("span", { class: "g", lang: "el" }, x.g) : h("span", { class: "g", lang: "el" }, x.g), warum: ok ? (tippGenutzt ? "Mit Tipp geschafft." : null) : x.warum }, s);
      }, false);
      const aktual = () => { pruefen.disabled = !zeile.children.length; };
      const legen = k => { if (fertigGeprueft || k.classList.contains("weg")) return;
        const kopie = h("button", { class: "wort-kachel rein-klein" }, k.textContent);
        kopie.onclick = () => { if (fertigGeprueft) return; kopie.remove(); k.classList.remove("weg"); aktual(); };
        zeile.append(kopie); k.classList.add("weg"); aktual(); };
      mischen([...teile, ...extra]).forEach(t => { const k = h("button", { class: "wort-kachel" }, t); k.onclick = () => legen(k); vorrat.append(k); });
      const tipp = h("button", { class: "tipp", onclick: () => {
        if (fertigGeprueft) return; tippGenutzt = true;
        const gelegt = [...zeile.children].map(k => k.textContent); let n = 0; while (n < gelegt.length && gelegt[n] === teile[n]) n++;
        [...zeile.children].slice(n).forEach(k => k.click());
        const naechstes = [...vorrat.children].find(k => !k.classList.contains("weg") && k.textContent === teile[n]); if (naechstes) legen(naechstes);
      } }, "Tipp: nächstes Wort");
      if (s.typ === "hoeren") {
        // Hören: Satz nicht zeigen, nur abspielen (normal oder langsam)
        const spiel = (rate = 1) => { const d = tonVon(x.g); if (!d) return; if (laeuft) laeuft.pause(); laeuft = new Audio(d); laeuft.playbackRate = rate; laeuft.play().catch(() => {}); };
        const hoerBox = h("div", { class: "hoer-box" },
          h("button", { class: "hoer-knopf", "aria-label": "Abspielen", onclick: () => spiel(1), html: '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>' }),
          h("button", { class: "hoer-knopf langsam", "aria-label": "Langsam abspielen", onclick: () => spiel(.7) }, "langsam"));
        flaeche.append(h("div", { class: "aufgabe" }, anweisung("Hör zu und lege den Satz", tipp), hoerBox, zeile, vorrat));
        setTimeout(() => spiel(1), 300);
        return;
      }
      flaeche.append(h("div", { class: "aufgabe" }, anweisung("Übersetze ins Griechische", tipp), h("p", { class: "frage de-frage" }, x.d), zeile, vorrat));
    }

    function sprechen(s) {
      const x = s.satz;
      let versuche = 0, erk = null, fertig = false;
      const satzEl = h("p", { class: "frage sprech-satz", lang: "el" }, griechisch(x.g));
      const gehoertEl = h("div", { class: "gehoert" }, "");
      const mikro = h("button", { class: "mikro", "aria-label": "Sprechen", html: '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>' });
      const status = t => { gehoertEl.textContent = t; };
      const stopp = () => { if (erk) { try { erk.abort(); } catch {} erk = null; } mikro.classList.remove("hoert"); };
      window.addEventListener("hashchange", stopp, { once: true });
      const auswerten = alternativen => {
        // beste der erkannten Möglichkeiten nehmen
        const best = alternativen.map(t => ({ t, v: sprechVergleich(x.g, t) })).sort((a, b) => b.v.anteil - a.v.anteil)[0];
        const ok = best.v.anteil >= .8; versuche++;
        status("Gehört: „" + best.t + "“");
        if (!ok && versuche < 2) { status("Gehört: „" + best.t + "“ – versuch es noch einmal."); return; }
        fertig = true; mikro.disabled = true;
        satzEl.replaceChildren(...best.v.woerter.flatMap((w, i) => [i ? " " : "", h("span", { class: "sw " + (w.ok ? "gut" : "nein") }, w.t)]).filter(Boolean));
        rueckmeldung(ok, { loesung: ok ? null : h("span", { class: "g", lang: "el" }, x.g),
          warum: ok ? (best.v.anteil < 1 ? "Ein Wort war undeutlich – zählt trotzdem." : null) : "Die rot markierten Wörter hat die Erkennung nicht verstanden. Hör dir den Satz noch einmal an." }, s);
      };
      mikro.onclick = () => {
        if (fertig) return;
        if (erk) { erk.stop(); return; }
        if (laeuft) laeuft.pause();
        erk = new ERKENNER(); erk.lang = "el-GR"; erk.interimResults = true; erk.maxAlternatives = 3; erk.continuous = false;
        let ergebnis = null;
        erk.onresult = e => { const r = e.results[e.results.length - 1]; status(r[0].transcript);
          if (r.isFinal) ergebnis = [...r].map(a => a.transcript); };
        erk.onerror = e => { const t = { "not-allowed": "Das Mikrofon ist nicht erlaubt. Erlaube es oben in der Adressleiste.", "service-not-allowed": "Das Mikrofon ist nicht erlaubt.",
          network: "Die Erkennung braucht Internet (Chrome schickt die Aufnahme an Google).", "no-speech": "Ich habe nichts gehört – tippe und sprich.", "audio-capture": "Kein Mikrofon gefunden." }[e.error];
          ergebnis = null; status(t || "Erkennung fehlgeschlagen (" + e.error + ")."); };
        erk.onend = () => { mikro.classList.remove("hoert"); erk = null; if (ergebnis && !fertig) auswerten(ergebnis); };
        try { erk.start(); mikro.classList.add("hoert"); status("Ich höre zu …"); } catch { status("Erkennung konnte nicht starten."); erk = null; }
      };
      const nichtJetzt = h("button", { class: "tipp", onclick: () => {
        // 1 Stunde Pause; naechster() lässt diesen und alle weiteren Sprechschritte weg (zählt nicht als Fehler)
        stopp(); S.einst.ohneSprechenBis = Date.now() + 3600000; speichern(); aktion = null; blaseZu(); naechster(); } }, "Kann gerade nicht sprechen");
      flaeche.append(h("div", { class: "aufgabe" }, anweisung("Sprich den Satz", nichtJetzt),
        h("div", { class: "frage-zeile" }, h("div", {}, satzEl, umLinie(x.g)), sprichKnopf(x.g)), h("p", { class: "de" }, x.d),
        h("div", { class: "mikro-box" }, mikro, gehoertEl)));
      fuss.className = "fuss"; fussInnen.replaceChildren(h("div", { class: "fuss-zeile" }, h("div", { class: "fuss-info" }, "Tippe aufs Mikrofon und sprich. Nochmal tippen = fertig.")));
    }

    // Griechisches Eingabefeld mit Bildschirm-Tastatur (für alle Tipp-Übungen)
    function tippEingabe(platzhalter, beiEnter) {
      const feld = h("input", { class: "eingabe", lang: "el", autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", placeholder: platzhalter, "aria-label": "Antwort" });
      // Griechische Standardbelegung: lateinische Taste → griechischer Buchstabe
      const REIHEN = [["w", "e", "r", "t", "y", "u", "i", "o", "p"], ["a", "s", "d", "f", "g", "h", "j", "k", "l"], ["z", "x", "c", "v", "b", "n", "m"]];
      const BELEGUNG = { w: "ς", e: "ε", r: "ρ", t: "τ", y: "υ", u: "θ", i: "ι", o: "ο", p: "π", a: "α", s: "σ", d: "δ", f: "φ", g: "γ", h: "η", j: "ξ", k: "κ", l: "λ", z: "ζ", x: "χ", c: "ψ", v: "ω", b: "β", n: "ν", m: "μ" };
      const AKZENT = { α: "ά", ε: "έ", η: "ή", ι: "ί", ο: "ό", υ: "ύ", ω: "ώ", ά: "α", έ: "ε", ή: "η", ί: "ι", ό: "ο", ύ: "υ", ώ: "ω" };
      const knopfVon = {};
      const aufleuchten = z => { const k = knopfVon[z.toLowerCase()] || knopfVon[{ ά: "α", έ: "ε", ή: "η", ί: "ι", ό: "ο", ύ: "υ", ώ: "ω" }[z]];
        if (k) { k.classList.remove("leuchtet"); void k.offsetWidth; k.classList.add("leuchtet"); } };
      const geaendert = () => feld.dispatchEvent(new Event("input"));
      // Schluss-σ: am Wortende σ → ς (nur vor Leerzeichen/Satzzeichen, damit Tippen mitten im Wort nicht springt)
      const schlussSigma = () => { const pos = feld.selectionStart, alt = feld.value, neu = alt.replace(/σ(?=[\s.,!;;?])/g, "ς");
        if (neu !== alt) { feld.value = neu; feld.setSelectionRange(pos, pos); } };
      const einfuegen = z => { const a = feld.selectionStart ?? feld.value.length, b = feld.selectionEnd ?? a;
        feld.setRangeText(z, a, b, "end"); if (z === " ") schlussSigma(); aufleuchten(z); geaendert(); };
      const loeschen = () => { const a = feld.selectionStart, b = feld.selectionEnd;
        if (a !== b) feld.setRangeText("", a, b, "end"); else if (a > 0) feld.setRangeText("", a - 1, a, "end"); geaendert(); };
      // Akzent auf den Vokal vor dem Cursor (sonst den nächsten Vokal davor im selben Wort); nochmal = wieder weg
      const akzent = () => { const pos = feld.selectionStart ?? feld.value.length, v = feld.value;
        for (let i = pos - 1; i >= 0 && !/\s/.test(v[i]); i--) if (AKZENT[v[i]]) { feld.setRangeText(AKZENT[v[i]], i, i + 1, "preserve"); feld.setSelectionRange(pos, pos); geaendert(); return; } };
      const taste = (z, unter, klick, klasse = "") => h("button", { class: klasse, tabindex: "-1", onmousedown: e => e.preventDefault(), onclick: () => { if (!feld.disabled) { klick(); feld.focus(); } } },
        h("span", {}, z), unter ? h("small", {}, unter) : null);
      const tastatur = h("div", { class: "tastatur", lang: "el" }, REIHEN.map((reihe, r) => h("div", { class: "reihe" },
        r === 2 ? taste("´", "'", akzent, "breit akzent") : null,
        reihe.map(t => { const k = taste(BELEGUNG[t], t, () => einfuegen(BELEGUNG[t])); knopfVon[BELEGUNG[t]] = k; return k; }),
        r === 2 ? taste("⌫", null, loeschen, "breit") : null)),
        h("div", { class: "reihe" }, taste("Leertaste", null, () => einfuegen(" "), "leer")));
      feld.addEventListener("keydown", e => {
        if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (!feld.disabled) beiEnter(); return; }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key.length === 1 ? e.key.toLowerCase() : "";
        if (BELEGUNG[k]) { e.preventDefault(); einfuegen(e.key === e.key.toUpperCase() && e.key !== k ? BELEGUNG[k].toUpperCase() : BELEGUNG[k]); return; }
        if (k === "'" || k === "´" || k === ";" || k === "#") { e.preventDefault(); akzent(); return; }
        if (k === " ") { e.preventDefault(); einfuegen(" "); return; }
        if (e.key.length === 1 && /[α-ωάέήίόύώς]/i.test(e.key)) aufleuchten(e.key);   // griechische Tastatur schon eingestellt
        if (e.key === "Backspace") { const kk = tastatur.querySelector(".breit:not(.akzent)"); if (kk) { kk.classList.remove("leuchtet"); void kk.offsetWidth; kk.classList.add("leuchtet"); } }
      });
      feld.addEventListener("blur", () => { if (!feld.disabled) { const p = feld.selectionStart; schlussSigma(); feld.setSelectionRange(p, p); } });
      const hinweis = h("div", { class: "hinweis-tasten" }, matchMedia("(hover:hover)").matches
        ? "Tipp einfach auf deiner Tastatur: d → δ, u → θ, v → ω. Akzent: ' hinter dem Vokal."
        : "Akzent: erst den Vokal, dann ´ – er landet auf dem Vokal vor dem Cursor.");
      const wert = () => (feld.value = feld.value.replace(/σ(?=[\s.,!;;?]|$)/g, "ς"));
      const fertig = () => { wert(); feld.disabled = true; tastatur.remove(); hinweis.remove(); };
      return { feld, tastatur, hinweis, wert, fertig };
    }

    // Prüfen mit „Fast!“: Ist nur die Endung falsch oder ein Buchstabe vertippt, gibt es einmal einen Hinweis und noch einen Versuch
    function tippPruefen(ein, ziel, { satz = false, fertig }) {
      let zweiter = false;
      const fastEl = h("div", { class: "fast-hinweis", hidden: true });
      const pruefen = fussKnopf("Prüfen", () => {
        const v = ein.wert(), sv = satz ? satzVergleich(v, ziel) : "nein", nah = sv !== "nein" ? sv : naehe(v, ziel), richtig = nah === "gleich";
        if (!richtig && !zweiter && nah !== "nein") {
          zweiter = true; fastEl.hidden = false;
          fastEl.textContent = { endung: "Fast – nur die Endung stimmt nicht.", tippfehler: "Fast – ein Buchstabe stimmt nicht.", reihenfolge: "Alle Wörter stimmen – nur die Reihenfolge nicht." }[nah] + " Versuch's noch einmal.";
          fastEl.classList.remove("pop"); void fastEl.offsetWidth; fastEl.classList.add("pop"); ein.feld.focus(); return;
        }
        ein.fertig(); fastEl.hidden = true; fertig(richtig, v, { zweiter, nah });
      }, false);
      ein.feld.addEventListener("input", () => { pruefen.disabled = !ein.feld.value.trim(); });
      return { pruefen, fastEl };
    }
    const akzentWarum = (v, ziel) => genau(v) !== genau(ziel) ? "Achte auf den Akzent – zählt trotzdem." : null;

    function tippen(s) {
      const [g, u, d] = s.w;
      let p; const ein = tippEingabe("auf Griechisch …", () => !p.pruefen.disabled && p.pruefen.click());
      let hilfe = 0;
      const tipp = h("button", { class: "tipp", onclick: () => { hilfe = Math.min(g.length, hilfe + 1); ein.feld.placeholder = g.slice(0, hilfe) + "…"; tipp.textContent = hilfe >= g.length ? "ganz verraten" : "Tipp: noch ein Buchstabe"; } }, "Tipp: erster Buchstabe");
      p = tippPruefen(ein, g, { fertig: (ok, v, { zweiter }) => { tipp.remove();
        const akz = ok ? akzentWarum(v, g) : null; if (ok) sprich(g);
        rueckmeldung(ok, { fast: !!akz, titel: ok && zweiter ? "Jetzt stimmt's!" : null, loesung: h("span", {}, h("span", { class: "g", lang: "el" }, g), " · " + u), warum: akz }, s, g); } });
      flaeche.append(h("div", { class: "aufgabe" }, anweisung("Schreib es auf Griechisch", tipp), h("p", { class: "frage de-frage" }, d), ein.feld, p.fastEl, ein.tastatur, ein.hinweis));
    }

    // Lücke selbst eintippen (statt auswählen)
    function lueckeTippen(s) {
      const x = s.satz, teile = x.g.split(" "), idx = teile.findIndex(t => norm(t) === norm(x.luecke));
      if (idx < 0) return luecke(s);
      const ziel = teile[idx].replace(/[.,!;;?]+$/, ""), zeichen = teile[idx].slice(ziel.length);
      const lueckenEl = h("span", { class: "luecke" }, ziel);
      const satz = h("p", { class: "frage", lang: "el" }, teile.map((t, i) => i === idx ? [lueckenEl, zeichen, " "] : [griechisch(t), " "]));
      let p; const ein = tippEingabe("fehlendes Wort …", () => !p.pruefen.disabled && p.pruefen.click());
      let hilfe = 0;
      const tipp = h("button", { class: "tipp", onclick: () => { hilfe = Math.min(ziel.length, hilfe + 1); ein.feld.placeholder = ziel.slice(0, hilfe) + "…"; tipp.textContent = hilfe >= ziel.length ? "ganz verraten" : "Tipp: noch ein Buchstabe"; } }, "Tipp: erster Buchstabe");
      p = tippPruefen(ein, ziel, { fertig: (ok, v, { zweiter }) => { tipp.remove();
        lueckenEl.classList.add(ok ? "gut" : "nein", "gefuellt"); const akz = ok ? akzentWarum(v, ziel) : null; if (ok) sprich(x.g);
        rueckmeldung(ok, { fast: !!akz, titel: ok && zweiter ? "Jetzt stimmt's!" : null, loesung: ok ? null : h("span", { class: "g", lang: "el" }, x.g), warum: ok ? akz : x.warum }, s); } });
      flaeche.append(h("div", { class: "aufgabe" }, anweisung(x.frage ? x.frage + " – tippe es ein" : "Tippe das fehlende Wort", tipp), satz,
        umLinie(teile.map((t, i) => i === idx ? "___" : t).join(" ")), h("p", { class: "de" }, x.d), ein.feld, p.fastEl, ein.tastatur, ein.hinweis));
    }

    // Ganzen Satz ins Griechische übersetzen
    function uebersetzen(s) {
      const x = s.satz, woerter = x.g.split(" ");
      let p; const ein = tippEingabe("auf Griechisch …", () => !p.pruefen.disabled && p.pruefen.click());
      let tippGenutzt = false;
      // Tipp: richtigen Anfang behalten, das nächste Wort dazuschreiben
      const tipp = h("button", { class: "tipp", onclick: () => {
        tippGenutzt = true; const da = norm(ein.feld.value).split(" ").filter(Boolean); let n = 0;
        while (n < da.length && n < woerter.length && da[n] === norm(woerter[n])) n++;
        ein.feld.value = woerter.slice(0, Math.min(n + 1, woerter.length)).join(" ") + (n + 1 < woerter.length ? " " : "");
        ein.feld.dispatchEvent(new Event("input")); ein.feld.focus();
        if (n + 1 >= woerter.length) tipp.textContent = "ganz verraten"; else tipp.textContent = "Tipp: nächstes Wort"; } }, "Tipp: erstes Wort");
      p = tippPruefen(ein, x.g, { satz: true, fertig: (ok, v, { zweiter }) => { tipp.remove();
        if (ok) sprich(x.g);
        const anders = ok && norm(v) !== norm(x.g), akz = ok && !anders ? akzentWarum(v, x.g) : null;
        rueckmeldung(ok, { fast: !!akz, titel: ok && zweiter ? "Jetzt stimmt's!" : null,
          loesung: ok && !anders ? null : h("span", { class: "g", lang: "el" }, x.g),
          warum: ok ? (anders ? "Deine Version geht auch – oben steht die aus dem Kurs." : tippGenutzt ? "Mit Tipp geschafft." : akz) : x.warum }, s); } });
      flaeche.append(h("div", { class: "aufgabe" }, anweisung("Übersetze ins Griechische", tipp), h("p", { class: "frage de-frage" }, x.d),
        ein.feld, p.fastEl, ein.tastatur, ein.hinweis));
    }

    // --- Schule: Erklärung (Regel, Tafel, Bild, Tipp aus der Arbeitsvorbereitung) – lesen, dann weiter ---
    const erklInhalt = b => b.typ === "tafel"
        ? h("div", { class: "tafel-rahmen" }, h("table", { class: "tafel" }, b.kopf ? h("tr", {}, b.kopf.map(k => h("th", { html: md(k) }))) : null,
            b.zeilen.map(z => h("tr", {}, z.map((c, j) => h(j ? "td" : "th", { html: md(c), "data-k": j && b.kopf ? ohneMd(b.kopf[j] || "") : null }))))))
        : h("div", { class: "erkl-text" + (b.typ === "bild" ? " erkl-bild" : ""), html: md(b.html) });
    function erklaerung(s) {
      const b = s.b, inhalt = erklInhalt(b);
      flaeche.append(h("div", { class: "aufgabe erkl" }, anweisung(b.typ === "tipp" ? "Tipp" : "Erklärung"),
        b.titel ? h("h3", { class: "erkl-titel", html: md(b.titel) }) : null, inhalt, b.unter ? h("p", { class: "klein", html: md(b.unter) }) : null));
      fussKnopf("Verstanden", weiter);
    }
    // „Nachschauen“: Erklärungen und Material dieses Abschnitts über der Aufgabe öffnen
    const nachschauen = s => s.vorher && s.vorher.length ? h("button", { class: "tipp", onclick: () => {
      const blatt = h("div", { class: "blatt", onclick: e => { if (e.target === blatt) blatt.remove(); } }, h("div", { class: "blatt-innen" },
        h("div", { class: "sz-kopf" }, h("h2", {}, "Nachschauen"), h("button", { class: "zu-knopf", "aria-label": "Schließen", onclick: () => blatt.remove() }, ikon(I.zu, 20))),
        s.vorher.map(b => h("div", { class: "nachschau-teil" }, b.titel ? h("h3", { class: "erkl-titel", html: md(b.titel) }) : null, erklInhalt(b)))));
      document.body.append(blatt); } }, "Nachschauen") : null;
    // --- Schule: Felder zum Eintippen (Lücken und Tabellen). felder = [{ inp, ans: [Lösung, Varianten …], loes }]
    // Stimmen nur Akzente/Umlaute nicht, gibt es einmal einen Hinweis und noch einen Versuch.
    const schulFeld = (platzhalter = "") => h("input", { class: "schul-feld", type: "text", autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", placeholder: platzhalter, "aria-label": platzhalter || "Lücke" });
    function schulFelder(felder, fertig) {
      let zweiter = false;
      const fastEl = h("div", { class: "fast-hinweis", hidden: true });
      const stimmt = f => f.ans.some(a => schulNorm(a) === schulNorm(f.inp.value)), nurZeichen = f => !stimmt(f) && f.ans.some(a => ohneZeichen(a) === ohneZeichen(f.inp.value));
      const pruefen = fussKnopf("Prüfen", () => {
        const fast = felder.filter(nurZeichen);
        if (fast.length && !zweiter) { zweiter = true; fastEl.hidden = false; fastEl.textContent = "Fast – achte auf Akzente und Umlaute. Versuch's noch einmal.";
          fast.forEach(f => f.inp.classList.add("fast")); fast[0].inp.focus(); return; }
        fastEl.hidden = true;
        felder.forEach(f => { f.ok = stimmt(f); f.inp.disabled = true; f.inp.classList.remove("fast"); f.inp.classList.add(f.ok ? "gut" : "nein"); if (!f.ok) { f.loes.textContent = f.ans[0]; f.loes.hidden = false; } });
        fertig(felder.filter(f => f.ok).length, zweiter);
      });
      felder.forEach((f, i) => f.inp.addEventListener("keydown", e => {
        if (e.key !== "Enter") return;
        e.preventDefault(); e.stopPropagation();
        const leer = felder.slice(i + 1).concat(felder.slice(0, i)).find(x => !x.inp.value.trim());
        if (leer) leer.inp.focus(); else if (f.inp.value.trim()) pruefen.click();
      }));
      return fastEl;
    }
    // --- Schule: Lückensatz {{Lösung|Variante::Hinweis}} ---
    function schulluecke(s) {
      const felder = [], satz = h("p", { class: "frage de-frage schul-frage schul-satz" });
      s.it.s.split(/(\{\{.+?\}\})/).forEach(teil => {
        const m = teil.match(/^\{\{(.+?)\}\}$/);
        if (!m) { satz.append(h("span", { html: md(teil) })); return; }
        const [a, hinweis] = m[1].split("::"), ans = a.split("|"), inp = schulFeld(hinweis), loes = h("span", { class: "schul-loesung", hidden: true });
        inp.style.width = Math.max(ans[0].length, (hinweis || "").length, 5) + 4 + "ch"; felder.push({ inp, ans, loes }); satz.append(inp, loes);
      });
      const fastEl = schulFelder(felder, (r, zweiter) => { const ok = r === felder.length;
        rueckmeldung(ok, { titel: ok ? (zweiter ? "Jetzt stimmt's!" : null) : felder.length > 1 ? r + " von " + felder.length + " richtig" : null,
          loesung: ok ? null : felder.map(f => f.ans[0]).join(" · "), warum: s.it.why ? h("span", { html: md(s.it.why) }) : null }, s); });
      flaeche.append(h("div", { class: "aufgabe" }, anweisung(auftragText(s.auftrag, "Füll die Lücke"), nachschauen(s)), satz, fastEl));
    }
    // --- Schule: Tabelle ausfüllen. „=…“ ist vorgegeben; in der Wiederholung sind nur noch die falschen Felder offen ---
    function schultabelle(s) {
      const t = s.t, felder = [], kopf = t.kopf || [];
      const lang = Math.max(...t.zeilen.flatMap(z => z.slice(1).map(c => c.split("|")[0].length)));
      const zeilen = t.zeilen.map((z, i) => h("tr", {}, h("th", { html: md(z[0]) }), z.slice(1).map((c, j) => {
        const k = i + ":" + j, ort = { "data-k": kopf[j + 1] ? ohneMd(kopf[j + 1]) : null };
        if (c.startsWith("=")) return h("td", ort, h("b", { html: md(c.slice(1)) }));
        if (s.offen && !s.offen.has(k)) return h("td", ort, h("b", { class: "schon" }, c.split("|")[0]));
        const inp = schulFeld(), loes = h("span", { class: "schul-loesung", hidden: true });
        inp.setAttribute("aria-label", ohneMd([z[0], kopf[j + 1]].filter(Boolean).join(", ")) || "Feld"); felder.push({ k, inp, ans: c.split("|"), loes });
        return h("td", ort, inp, loes); })));
      const fastEl = schulFelder(felder, (r, zweiter) => { const ok = r === felder.length;
        if (!ok) s.offen = new Set(felder.filter(f => !f.ok).map(f => f.k));
        rueckmeldung(ok, { titel: ok ? (zweiter ? "Jetzt stimmt's!" : null) : r + " von " + felder.length + " richtig",
          warum: ok ? null : s.nochmal ? "Die Lösungen stehen grün in der Tabelle." : "Die Lösungen stehen grün in der Tabelle. Die falschen Felder kommen am Ende noch einmal." }, s); });
      flaeche.append(h("div", { class: "aufgabe breit" }, anweisung(auftragText(s.auftrag, "Füll die Tabelle aus"), nachschauen(s)),
        t.titel ? h("h3", { class: "erkl-titel", html: md(t.titel) }) : null,
        h("div", { class: "tafel-rahmen" }, h("table", { class: "tafel schul-tabelle" + (lang > 20 ? " lange" : "") }, kopf.length ? h("tr", {}, kopf.map(k => h("th", { html: md(k) }))) : null, zeilen)), fastEl));
    }
    // --- Schule: frei schreiben, dann mit dem Muster vergleichen und selbst bewerten ---
    // Entwürfe liegen getrennt vom Lernstand in „pult.frei“, damit beim Abbrechen kein Text verloren geht; nach dem Bewerten weg.
    function schulfrei(s) {
      const it = s.it, lesen = () => { try { return JSON.parse(localStorage.getItem("pult.frei") || "{}"); } catch { return {}; } };
      const merken = v => { const alle = lesen(); if (v) alle[s.schluessel] = v; else delete alle[s.schluessel]; try { localStorage.setItem("pult.frei", JSON.stringify(alle)); } catch {} };
      const feld = h("textarea", { class: "schul-feld schul-text", rows: it.hoch ? 9 : 4, placeholder: typeof it.platz === "string" ? it.platz : "Deine Antwort …", "aria-label": "Deine Antwort", spellcheck: "false" });
      feld.value = lesen()[s.schluessel] || "";
      feld.addEventListener("input", () => { merken(feld.value.trim() ? feld.value : ""); if (Date.now() - letzteAktion > 20000) zeitZaehlen(); });
      const muster = h("div", { class: "schul-muster", hidden: true });
      const bewerten = (ok, teils) => {
        merken(""); muster.querySelectorAll(".antwort").forEach(b => { b.disabled = true; });
        wiederholt.add(s);                                 // lange Texte nicht in derselben Runde noch einmal verlangen
        rueckmeldung(ok, { titel: teils ? "Schon nah dran." : ok ? null : "Gut, dass du ehrlich bist.", warum: ok && !teils ? null : "Schau dir an, was im Muster steht und bei dir fehlt." }, teils ? Object.assign({}, s, { nochmal: true }) : s);
      };
      flaeche.append(h("div", { class: "aufgabe breit" }, anweisung(auftragText(s.auftrag, "Schreib deine Antwort"), nachschauen(s)),
        h("div", { class: "frage de-frage schul-frage", html: md(it.q) }), feld, muster));
      fussKnopf("Muster zeigen", () => {
        aktion = null; feld.readOnly = true; feld.blur();
        muster.append(h("small", {}, "Muster"), h("div", { class: "erkl-text", html: md(it.m) }), h("p", { class: "muster-frage" }, "Wie gut war deine Antwort?"),
          h("div", { class: "antworten eine-spalte" }, [["Passt", () => bewerten(true)], ["Teilweise", () => bewerten(true, true)], ["Noch nicht", () => bewerten(false)]].map(([text, tu], i) =>
            h("button", { class: "antwort", onclick: tu }, h("span", { class: "taste" }, i + 1), text))));
        muster.hidden = false;
        fuss.className = "fuss"; fussInnen.replaceChildren(h("div", { class: "fuss-zeile" }, h("div", { class: "fuss-info" }, "Vergleiche und bewerte dich selbst.")));
        muster.scrollIntoView({ block: "start" });
      });
    }
    // --- Schule: Auswahl-Fragen aus der Arbeitsvorbereitung ---
    function schulfrage(s) {
      const f = s.f, richtig = f.o[f.a];
      flaeche.append(h("div", { class: "aufgabe" }, anweisung(auftragText(s.auftrag, "Wähle die richtige Antwort"), nachschauen(s)),
        h("p", { class: "frage de-frage schul-frage", html: md(f.q) }),
        knoepfe(f.o.map(ohneMd), ohneMd(richtig), ok => rueckmeldung(ok, { loesung: ok ? null : ohneMd(richtig), warum: f.why ? h("span", { html: md(f.why) }) : null }, s), "de", !!f.fest)));
    }
    // --- Schule: Vokabeln (Navigium) – erst auswählen, ab Stufe 2 selbst schreiben ---
    function schulvok(s) {
      const v = s.v, sp = s.sp, de = v.de.join("; ");
      const merken = ok => { schulMerken(sp, v, ok); };
      if (s.richtung === "de") {
        const andere = mischen(s.andere.filter(x => x.de[0] !== v.de[0])).slice(0, 3).map(x => x.de[0]);
        flaeche.append(h("div", { class: "aufgabe" }, anweisung("Was bedeutet das?"), h("p", { class: "frage", lang: sp }, v.fw),
          knoepfe([v.de[0], ...andere], v.de[0], ok => { merken(ok); rueckmeldung(ok, { loesung: h("span", {}, h("b", {}, v.fw), " · " + de) }, s); }, "de")));
        return;
      }
      const ziel = vokZiel(v, sp);
      const feld = h("input", { class: "eingabe", lang: sp, autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", placeholder: "Wort …", "aria-label": "Antwort" });
      let p;
      const ein = { feld, wert: () => feld.value.trim(), fertig: () => { feld.disabled = true; } };
      feld.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (!p.pruefen.disabled && !feld.disabled) p.pruefen.click(); } });
      let hilfe = 0;
      const tipp = h("button", { class: "tipp", onclick: () => { hilfe = Math.min(ziel.length, hilfe + 1); feld.placeholder = ziel.slice(0, hilfe) + "…"; tipp.textContent = hilfe >= ziel.length ? "ganz verraten" : "Tipp: noch ein Buchstabe"; } }, "Tipp: erster Buchstabe");
      p = tippPruefen(ein, ziel, { fertig: (ok, wert, { zweiter }) => { tipp.remove(); merken(ok);
        rueckmeldung(ok, { titel: ok && zweiter ? "Jetzt stimmt's!" : null, loesung: h("span", {}, h("b", {}, v.fw), " · " + de) }, s); } });
      flaeche.append(h("div", { class: "aufgabe" }, anweisung(sp === "la" ? "Schreib das Wort (Grundform)" : "Schreib das Wort", tipp), h("p", { class: "frage de-frage" }, de), feld, p.fastEl));
    }

    function zuordnen(s) {
      const paare = s.paare, links = h("div", { class: "spalte", lang: "el" }), rechts = h("div", { class: "spalte" });
      let gewaehlt = null, offen = paare.length, fehler = false;
      fuss.className = "fuss"; fussInnen.replaceChildren(h("div", { class: "fuss-zeile" }, h("div", { class: "fuss-info" }, "Tippe ein griechisches Wort und dann seine Bedeutung.")));
      const wahl = k => {
        if (k.classList.contains("fertig")) return;
        if (!gewaehlt || gewaehlt.parentNode === k.parentNode) { if (gewaehlt) gewaehlt.classList.remove("gewaehlt"); gewaehlt = k; k.classList.add("gewaehlt"); if (k.parentNode === links) sprich(k.textContent); return; }
        const a = gewaehlt, b = k; gewaehlt = null; a.classList.remove("gewaehlt");
        if (a.dataset.paar === b.dataset.paar) { [a, b].forEach(x => x.classList.add("treffer")); setTimeout(() => [a, b].forEach(x => x.classList.add("fertig")), 380); offen--; zeitZaehlen();
          if (!offen) setTimeout(() => rueckmeldung(!fehler, { warum: fehler ? "Am Ende alle gefunden – die Paare kommen gleich noch einmal." : "Alle Paare gefunden." }, s), 420); }
        else { fehler = true; [a, b].forEach(x => { x.classList.add("falsch"); setTimeout(() => x.classList.remove("falsch"), 450); }); }
      };
      mischen(paare).forEach(w => links.append(h("button", { class: "kachel", "data-paar": w[0], onclick: e => wahl(e.currentTarget) }, w[0])));
      mischen(paare).forEach(w => rechts.append(h("button", { class: "kachel", "data-paar": w[0], onclick: e => wahl(e.currentTarget) }, w[2])));
      flaeche.append(h("div", { class: "aufgabe" }, anweisung("Finde die " + paare.length + " Paare"), h("div", { class: "paare" }, links, rechts)));
    }

    function lesen() {
      const l = lektion(lektionId), namen = [...new Set(l.gespraech.map(x => x[0]))];
      const box = h("div", { class: "gespraech" }, l.gespraech.map(([wer, g, d], i) => h("div", { class: "sprechblase" + (wer === namen[1] ? " rechts" : ""), style: `animation-delay:${i * 90}ms` },
        h("small", {}, wer), h("div", { class: "satz-zeile" }, h("div", { class: "g" }, griechisch(g)), sprichKnopf(g, true)), umLinie(g), h("div", { class: "ue" }, d))));
      const ueber = h("button", { class: "tipp", onclick: () => { box.classList.toggle("uebersetzt"); ueber.textContent = box.classList.contains("uebersetzt") ? "Übersetzung ausblenden" : "Übersetzung zeigen"; } }, "Übersetzung zeigen");
      flaeche.append(h("div", { class: "aufgabe" }, anweisung("Lies das Gespräch – tippe unbekannte Wörter an", ueber), l.gespraechTitel ? h("p", { class: "frage de-frage" }, l.gespraechTitel) : null, box));
      fussKnopf("Weiter zu den Fragen", weiter);
    }

    // Was fällt dir auf? Drei Sätze, das wichtige Wort farbig; danach eine Frage zum Muster
    function entdecken(s) {
      const x = s.e;
      const zeile = ([g, d, mark]) => h("div", { class: "ent-zeile" },
        h("div", { class: "satz-zeile" }, h("p", { class: "g", lang: "el" }, g.split(" ").map((t, i) => [i ? " " : "",
          mark && norm(t) === norm(mark) ? (m => [h("span", { class: "markiert" }, m[1]), m[2]])(t.match(/^(.*?)([.,!;;?]*)$/)) : griechisch(t)])), sprichKnopf(g, true)),
        umLinie(g), h("div", { class: "de" }, d));
      flaeche.append(h("div", { class: "aufgabe" }, anweisung("Was fällt dir auf?"),
        h("div", { class: "ent-liste" }, x.saetze.map(zeile)), h("p", { class: "frage de-frage ent-frage" }, x.frage),
        knoepfe([x.richtig, ...x.falsch], x.richtig, ok => rueckmeldung(ok, { loesung: ok ? null : h("span", {}, x.richtig), warum: x.warum }, s), "de")));
    }

    function frage(s) {
      const [f, richtig, falsch] = s.f;
      flaeche.append(h("div", { class: "aufgabe" }, anweisung("Frage zum Gespräch"), h("p", { class: "frage de-frage" }, f),
        knoepfe([richtig, ...falsch], richtig, ok => rueckmeldung(ok, { loesung: ok ? null : h("span", { class: "g" }, richtig) }, s))));
    }

    // Einstufung: Lücke mit fester Breite (verrät nicht die Länge), 4 Formen, „Weiß ich nicht“ statt Raten
    function testAufgabe(s) {
      const [satz, de, richtig, falsch, warum] = s.a, [vor, nach = ""] = satz.split("___");
      const lueckenEl = h("span", { class: "luecke test-luecke" }, "\u2003\u2003");
      const loesung = h("span", { class: "g", lang: "el" }, satz.replace("___", richtig));
      const aufdecken = ok => { lueckenEl.textContent = richtig; lueckenEl.classList.add(ok ? "gut" : "nein", "gefuellt"); weissNicht.remove(); };
      const box = knoepfe([richtig, ...falsch], richtig, ok => { aufdecken(ok); rueckmeldung(ok, { loesung: ok ? null : loesung, warum }, s); }, "el");
      const weissNicht = h("button", { class: "tipp", onclick: () => {
        box.querySelectorAll(".antwort").forEach(b => { b.disabled = true; b.classList.remove("gewaehlt"); if (b.dataset.wert === richtig) b.classList.add("gut"); });
        aufdecken(false); rueckmeldung(false, { titel: "Gut, dass du es sagst.", loesung, warum }, s); } }, "Weiß ich nicht");
      flaeche.append(h("div", { class: "aufgabe" }, anweisung(s.thema.titel, weissNicht),
        h("p", { class: "frage", lang: "el" }, griechisch(vor), lueckenEl, griechisch(nach)), umLinie(satz), h("p", { class: "de" }, de), box));
    }
    function testPause() {
      fuss.className = "fuss"; fussInnen.replaceChildren(); aktion = null;
      flaeche.replaceChildren(h("div", { class: "aufgabe ende rein" },
        h("h2", {}, "Ab hier wird es neu für dich"),
        h("p", { class: "klein", style: "font-size:16px;margin:0 auto 28px;max-width:420px" }, "Die letzten 3 Themen kanntest du noch nicht. Das ist völlig in Ordnung, genau das soll der Test herausfinden. Die restlichen Themen sind wahrscheinlich auch neu."),
        h("div", { class: "weg", style: "max-width:420px;margin:0 auto;display:grid;gap:8px" },
          h("button", { class: "knopf", onclick: ende }, "Hier aufhören und Ergebnis sehen"),
          h("button", { class: "knopf leise", onclick: () => { roteSerie = 0; naechster(); } }, "Trotzdem weitermachen"))));
    }

    // --- Ende ---
    // Neue Postkarte liegt erst umgedreht da; Antippen deckt Foto und Ort auf
    function postUmschlag(p) {
      const offen = () => h("div", { class: "grosse-karte aufdecken" }, h("div", { class: "foto", style: `background-image:url(${p.bild})` }, h("span", { class: "stempel", lang: "el" }, gross(p.ort))),
        h("div", { class: "text" }, h("p", { lang: "el" }, griechisch(p.text[0])), h("span", { class: "klein" }, p.text[1]), h("small", {}, p.quelle)));
      const zu = h("button", { class: "grosse-karte umschlag aufdecken", onclick: () => { const o = offen(); zu.replaceWith(o); sprich(p.text[0]); } },
        h("b", {}, "?"), h("span", {}, "Woher kommt sie? Tippe zum Umdrehen."));
      return zu;
    }
    function ende() {
      zeitZaehlen(); blaseZu();
      if (test) {
        const ergebnis = {};
        E.themen.forEach(t => { const r = testErg[t.id]; if (r && r.length === t.aufgaben.length) ergebnis[t.id] = [r.filter(Boolean).length, r.length]; });
        S.einstufung = { t: tag(), ergebnis }; speichern(); location.hash = "#einstufung/ergebnis"; return;
      }
      fuss.className = "fuss"; fussInnen.replaceChildren();
      const minuten = Math.max(1, Math.round((Date.now() - start) / 60000));
      let neuePostkarte = null, einheitNeuFertig = null;
      const letzterTeil = teil === teile;
      if (lektionId) {
        const l = lektion(lektionId);
        if (letzterTeil) {
          if (!einheitFertig(l.einheit) && !fertig(lektionId) && l.einheit.lektionen.every(x => x.id === lektionId || fertig(x.id))) einheitNeuFertig = l.einheit;
          S.lektionen[lektionId] = S.lektionen[lektionId] || tag(); delete S.teile[lektionId];
        } else S.teile[lektionId] = 1;
        woerterVon(l).forEach(([g]) => { const alt = S.woerter[g], schwach = fehlerWoerter.has(g);
          if (!alt) S.woerter[g] = { b: schwach ? 1 : 2, f: plusTage(schwach ? 1 : 2) };
          else if (schwach) Object.assign(alt, { b: 1, f: plusTage(1) }); });
        const e = l.einheit;
        if (einheitFertig(e) && !S.postkarten[e.id]) { const k = karteZiehen(); if (k) { S.postkarten[e.id] = { k, t: tag() }; neuePostkarte = K.postkarten[k]; } }
        speichern();
      }
      const quote = gesamt ? Math.round(aufAnhieb / gesamt * 100) : 100;
      const zahl = (wert, text, suffix = "") => { const b = h("b", { "data-ziel": wert, "data-suffix": suffix }, "0" + suffix); return h("div", {}, b, h("span", {}, text)); };
      const lob = quote >= 90 ? "Stark – fast alles auf Anhieb." : quote >= 70 ? "Gut gemacht." : "Geschafft – Übung macht's.";
      const schwach = [...fehlerWoerter].filter(g => WORT[g]);
      flaeche.replaceChildren(h("div", { class: "ende" },
        h("div", { class: "haken", html: '<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path class="zug" d="M5 12.5l4.5 4.5L19 7.5"/></svg>' }),
        h("h2", {}, schule ? "Runde geschafft!" : !lektionId ? "Wiederholung geschafft!" : letzterTeil ? "Lektion geschafft!" : "Teil 1 geschafft!"), h("p", { class: "klein", style: "font-size:16px;margin:0" }, titel + " · " + lob),
        h("div", { class: "zahlen" }, zahl(minuten, minuten === 1 ? "Minute" : "Minuten"), zahl(quote, "auf Anhieb", " %"), zahl(besteSerie, "beste Serie")),
        schwach.length ? h("div", { class: "karte schwach" }, h("div", { class: "klein", style: "margin-bottom:8px" }, "Diese Wörter kommen morgen noch einmal:"),
          h("div", { class: "chips" }, schwach.map(g => h("span", { class: "chip", lang: "el" }, g)))) : null,
        lektionId && !letzterTeil ? h("div", { class: "teil2" }, h("p", { class: "klein" }, "Teil 2 wartet – jetzt oder später, wann du willst."),
          h("button", { class: "knopf leise", onclick: () => { document.removeEventListener("keydown", tasten); route(); } }, "Gleich weiter mit Teil 2")) : null,
        einheitNeuFertig ? h("p", { class: "kann" }, "Einheit geschafft! Du kannst jetzt " + einheitNeuFertig.kann + ".") : null,
        neuePostkarte ? [h("div", { class: "abschnitt", style: "justify-content:center;color:var(--akzent)" }, "Post für dich!"), postUmschlag(neuePostkarte)] : null));
      flaeche.firstElementChild.classList.add("rein");
      // Neue Postkarte nicht unter dem Fuß verstecken
      const umschlag = flaeche.querySelector(".umschlag");
      if (umschlag) setTimeout(() => umschlag.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" }), 1100);
      fussKnopf("Weiter", () => { location.hash = ziel; });
      // Zahlen hochzählen
      flaeche.querySelectorAll("[data-ziel]").forEach(b => { const z = +b.dataset.ziel, suf = b.dataset.suffix, t0 = performance.now();
        const schritt = t => { const p = Math.min(1, (t - t0) / 700); b.textContent = Math.round(z * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(schritt); };
        requestAnimationFrame(schritt); });
    }
    naechster();
  }

  function trainerMerken(g, richtig) {
    const w = S.woerter[g]; if (!w) return;
    if (richtig) { w.b = Math.min(5, w.b + 1); w.f = plusTage(ABSTAND[w.b]); } else { w.b = 1; w.f = plusTage(1); }
    speichern();
  }

  // =========================================================
  // 8. Wegweiser
  // =========================================================
  const fachSetzen = sp => { if (sp) document.body.dataset.fach = sp; else delete document.body.dataset.fach; };

  function route() {
    const [teil, id, id2] = location.hash.replace(/^#/, "").split("/");
    delete document.body.dataset.fach;
    const imSchulbereich = ["schule", "schulrunde", "schulvok"].includes(teil);
    document.body.classList.toggle("schulbereich", imSchulbereich);
    document.body.classList.toggle("lernzone", teil === "schulrunde" || teil === "schulvok" || (teil === "schule" && !!id));   // Fachstreifen: Arbeit-Seite und beim Lernen, nicht in der Übersicht
    if (imSchulbereich) {
      zeigen("schule", h("p", { class: "klein", style: "padding:24px 0" }, "Lade …"));
      schuleLaden(id).then(ok => {
        if (location.hash.split("/")[0].slice(1) !== teil) return;
        if (!ok) return zeigen("schule", h("div", { class: "schule" }, h("h2", { class: "titel" }, "Schule"), h("div", { class: "karte" }, "Die Arbeiten konnten nicht geladen werden. Bist du online?")));
        const a = id && AV.arbeiten.find(x => x.id === id);
        const naechsteArbeit = AV.arbeiten.filter(x => x.datum >= tag()).sort((x, y) => x.datum < y.datum ? -1 : 1)[0];
        fachSetzen(a ? a.sprache : naechsteArbeit && naechsteArbeit.sprache);
        if (teil === "schulrunde" && a) { const s = schritteSchulrunde(id, id2), ab = AV.inhalte[id] && AV.inhalte[id].abschnitte.find(x => x.id === id2);
          return s.length ? ablauf(a.fach + " · " + (ab ? ab.titel : ""), s, { schule: { sprache: a.sprache, zurueck: "#schule/" + id } }) : seiteArbeit(id); }
        if (teil === "schulvok" && a) { const s = schritteSchulvok(id);
          return s.length ? ablauf(a.fach + " · Vokabeln", s, { schule: { sprache: a.sprache, zurueck: "#schule/" + id } }) : seiteArbeit(id); }
        return a ? seiteArbeit(id) : seiteSchule();
      });
      return;
    }
    if (teil === "lektion" && lektion(id)) { const l = lektion(id), stuecke = teilen(schritteFuer(l)), nr = stuecke.length > 1 && S.teile[id] ? 2 : 1;
      return ablauf(l.titel + (stuecke.length > 1 ? " · Teil " + nr : ""), stuecke[nr - 1], { lektionId: id, teil: nr, teile: stuecke.length }); }
    if (teil === "einstufung") return id === "ergebnis" ? seiteEinstufung() : ablauf("Einstufung", schritteEinstufung(), { test: true });
    if (teil === "trainer" && (id === "runde" || id === "frei")) { const s = trainerSchritte(id === "frei"); return s.length ? ablauf(id === "frei" ? "Freies Üben" : "Fällige Wörter", s) : seiteTrainer(); }
    if (teil === "trainer") return seiteTrainer();
    if (teil === "grammatik") return seiteGrammatik();
    if (teil === "regel") return seiteRegel(id);
    if (teil === "ich") return seiteIch();
    return seiteLernen();
  }
  window.addEventListener("hashchange", route);
  route();
})();
