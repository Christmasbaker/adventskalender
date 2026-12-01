const kalender = document.getElementById("adventskalender");

const leseFenster = document.getElementById("lese-fenster");
const seitenBild = document.getElementById("kapitel-seitenbild");
const seitenzahl = document.getElementById("seitenzahl");
const zurueckButton = document.getElementById("seite-zurueck");
const weiterButton = document.getElementById("seite-weiter");
const leseSchliessen = document.getElementById("lese-schliessen");

let aktuellesKapitel = 1;
let aktuelleSeite = 1;

// Die Seitenzahl pro Kapitel wird automatisch ermittelt:
// Das Script prüft, ob kapitel/kapitel-<Kapitel>-seite-1.png, -seite-2.png ...
// existieren, und zählt, wie viele lückenlos vorhanden sind.
// Neues Kapitel = einfach die PNGs in den Ordner "kapitel" hochladen.
const seitenProKapitel = {};

function anzahlSeiten() {
  return seitenProKapitel[aktuellesKapitel];
}

function bildExistiert(url) {
  return new Promise((resolve) => {
    const test = new Image();
    test.onload = () => resolve(true);
    test.onerror = () => resolve(false);
    test.src = url;
  });
}

async function ermittleSeitenanzahl(kapitel) {
  if (seitenProKapitel[kapitel]) return seitenProKapitel[kapitel];

  let anzahl = 0;
  while (
    anzahl < 200 &&
    await bildExistiert(`kapitel/kapitel-${kapitel}-seite-${anzahl + 1}.png`)
  ) {
    anzahl++;
  }

  if (anzahl > 0) seitenProKapitel[kapitel] = anzahl;
  return anzahl;
}

function zeigeSeite() {
  seitenBild.src = `kapitel/kapitel-${aktuellesKapitel}-seite-${aktuelleSeite}.png`;
  seitenBild.alt = `Kapitel ${aktuellesKapitel}, Seite ${aktuelleSeite}`;
  seitenzahl.textContent = `Seite ${aktuelleSeite} von ${anzahlSeiten()}`;

  zurueckButton.disabled = aktuelleSeite === 1;
  weiterButton.disabled = aktuelleSeite === anzahlSeiten();
  lesezeichenAktualisieren();
}


function oeffneLesefenster(kapitel) {
  aktuellesKapitel = kapitel;

  // Überschrift im Lesefenster an das Kapitel anpassen
  kapitelUeberschrift.textContent = `Kapitel ${kapitel}`;
  const lesekopf = document.querySelector("#lese-fenster .lese-kopf");
  if (lesekopf) lesekopf.dataset.kapitel = kapitel;

  const lesezeichen = lesezeichenLaden();

  if (
    lesezeichen &&
    lesezeichen.kapitel === aktuellesKapitel &&
    Number.isInteger(lesezeichen.seite) &&
    lesezeichen.seite >= 1 &&
    lesezeichen.seite <= anzahlSeiten()
  ) {
    aktuelleSeite = lesezeichen.seite;
  } else {
    aktuelleSeite = 1;
  }

  zeigeSeite();
  leseFenster.showModal();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      leseKopfAusrichten();
    });
  });
}

function schliesseLesefenster() {
  leseFenster.close();
  seitenBild.src = "";
}

// ---- Türchen nach Datum sperren ----
// Türchen N öffnet sich ab 00:00 Uhr (Berliner Zeit) am N. Dezember.
const ADVENTSJAHR = 2026;

function berlinDatum() {
  const teile = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "numeric",
    day: "numeric"
  }).formatToParts(new Date());

  const wert = (typ) => Number(teile.find((t) => t.type === typ).value);
  return { jahr: wert("year"), monat: wert("month"), tag: wert("day") };
}

// Bis zu welchem Türchen ist heute freigeschaltet?
// Zum Testen: an die Adresse ?tag=5 anhängen, dann verhält sich die Seite wie am 5. Dezember.
function aktuellerAdventstag() {
  const vorschau = Number(new URLSearchParams(location.search).get("tag"));
  if (Number.isInteger(vorschau) && vorschau >= 1 && vorschau <= 24) {
    return vorschau;
  }

  const { jahr, monat, tag } = berlinDatum();
  if (jahr > ADVENTSJAHR) return 24;
  if (jahr < ADVENTSJAHR) return 0;
  if (monat < 12) return 0;
  return tag;
}

const tuerchen = [];

for (let nummer = 1; nummer <= 24; nummer++) {
  const plaetzchen = document.createElement("button");

  plaetzchen.type = "button";
  plaetzchen.className = "plaetzchen plaetzchen-mit-bild";
  plaetzchen.setAttribute("aria-label", `Kapitel ${nummer} öffnen`);

  plaetzchen.innerHTML = `
    <img
      src="bilder/plaetzchen-${nummer}.png"
      alt="Plätzchen ${nummer}"
      class="plaetzchen-bild"
    >
  `;

  plaetzchen.addEventListener("click", async () => {
    if (nummer > aktuellerAdventstag()) {
      alert(`Dieses Türchen öffnet sich am ${nummer}. Dezember um 00:00 Uhr.`);
      return;
    }

    const anzahl = await ermittleSeitenanzahl(nummer);

    if (anzahl > 0) {
      oeffneLesefenster(nummer);
    } else {
      alert("Dieses Kapitel wird bald verfügbar sein.");
    }
  });

  kalender.appendChild(plaetzchen);
  tuerchen.push({ nummer, element: plaetzchen });
}

function tuerchenAktualisieren() {
  const heute = aktuellerAdventstag();

  for (const { nummer, element } of tuerchen) {
    const gesperrt = nummer > heute;
    element.classList.toggle("plaetzchen-gesperrt", gesperrt);
    element.setAttribute("aria-disabled", String(gesperrt));
  }
}

tuerchenAktualisieren();
// Falls die Seite über Mitternacht offen bleibt, öffnen sich neue Türchen von selbst.
setInterval(tuerchenAktualisieren, 30000);

zurueckButton.addEventListener("click", () => {
  if (aktuelleSeite > 1) {
    aktuelleSeite--;
    zeigeSeite();
  }
});

weiterButton.addEventListener("click", () => {
  if (aktuelleSeite < anzahlSeiten()) {
    aktuelleSeite++;
    zeigeSeite();
  }
});

leseSchliessen.addEventListener("click", schliesseLesefenster);

leseFenster.addEventListener("click", (event) => {
  if (event.target === leseFenster) {
    schliesseLesefenster();
  }
});

const lesezeichenKnopf = document.getElementById("lesezeichen-speichern");
const lesezeichenStatus = document.getElementById("lesezeichen-status");
const kapitelUeberschrift = document.getElementById("kapitel-ueberschrift");


const lesezeichenSchluessel = "weihnachtsbaeckerin-lesezeichen";

function lesezeichenLaden() {
  try {
    const gespeichert = localStorage.getItem(lesezeichenSchluessel);
    return gespeichert ? JSON.parse(gespeichert) : null;
  } catch (fehler) {
    console.error("Lesezeichen konnte nicht geladen werden:", fehler);
    return null;
  }
}

function lesezeichenAktualisieren() {
  const lesezeichen = lesezeichenLaden();

  const istGespeichert =
    lesezeichen !== null &&
    lesezeichen.kapitel === aktuellesKapitel &&
    lesezeichen.seite === aktuelleSeite;

  lesezeichenKnopf.setAttribute(
    "aria-pressed",
    String(istGespeichert)
  );

  lesezeichenKnopf.textContent = istGespeichert
    ? "🔖 Lesezeichen entfernen"
    : "🔖 Lesezeichen setzen";
}

function lesezeichenSpeichern() {
  const lesezeichen = lesezeichenLaden();

  const istBereitsGespeichert =
    lesezeichen !== null &&
    lesezeichen.kapitel === aktuellesKapitel &&
    lesezeichen.seite === aktuelleSeite;

  try {
    if (istBereitsGespeichert) {
      localStorage.removeItem(lesezeichenSchluessel);
    } else {
      localStorage.setItem(
        lesezeichenSchluessel,
        JSON.stringify({
          kapitel: aktuellesKapitel,
          seite: aktuelleSeite
        })
      );
    }

    lesezeichenAktualisieren();
  } catch (fehler) {
    console.error("Lesezeichen konnte nicht geändert werden:", fehler);

    if (lesezeichenStatus) {
      lesezeichenStatus.textContent =
        "Das Lesezeichen konnte nicht geändert werden.";
    }
  }
}

lesezeichenKnopf.addEventListener("click", lesezeichenSpeichern);


function gespeicherteSeiteOeffnen() {
  const lesezeichen = lesezeichenLaden();

  if (
    lesezeichen &&
    lesezeichen.kapitel === aktuellesKapitel &&
    Number.isInteger(lesezeichen.seite) &&
    lesezeichen.seite >= 1 &&
    lesezeichen.seite <= anzahlSeiten()
  ) {
    aktuelleSeite = lesezeichen.seite;
  } else {
    aktuelleSeite = 1;
  }

seitenzahl.textContent = `Seite ${aktuelleSeite} von ${anzahlSeiten()}`;
lesezeichenAktualisieren();
}
function leseKopfAusrichten() {
  const bild = document.querySelector("#kapitel-seitenbild");
  const kopf = document.querySelector("#lese-fenster .lese-kopf");
  const aktionen = document.querySelector("#lese-fenster .lese-aktionen");

  if (!bild || !kopf || !aktionen || !bild.naturalWidth) return;

  const b = bild.getBoundingClientRect();
  const a = aktionen.getBoundingClientRect();

  // Tatsächliche Breite der sichtbaren Kapitelbox ermitteln
  const stil = getComputedStyle(kopf, "::before");
  // Ist die Kapitelbox ausgeblendet, nimmt sie keinen Platz ein
  const kapitelBreite =
    stil.content === "none" || stil.display === "none"
      ? 0
      : (parseFloat(stil.width) || 0) +
        (parseFloat(stil.paddingLeft) || 0) +
        (parseFloat(stil.paddingRight) || 0) +
        (parseFloat(stil.borderLeftWidth) || 0) +
        (parseFloat(stil.borderRightWidth) || 0);

  const links = b.left - kapitelBreite - kopf.getBoundingClientRect().left;
  const rechts = a.left - b.right;
  const abstand = Math.max(8, Math.min(links, rechts));

  kopf.style.position = "fixed";
  kopf.style.top = `${b.top}px`;
  kopf.style.left = `${b.left - kapitelBreite - abstand}px`;
  kopf.style.width = `${kapitelBreite + abstand + b.width + abstand + a.width}px`;
  kopf.style.padding = "0";
  kopf.style.margin = "0";
  kopf.style.justifyContent = "initial";
  kopf.style.gap = "0";

  aktionen.style.position = "absolute";
  aktionen.style.left = `${kapitelBreite + abstand + b.width + abstand}px`;
  aktionen.style.right = "auto";
}

window.addEventListener("resize", leseKopfAusrichten);
document.querySelector("#kapitel-seitenbild")
  ?.addEventListener("load", leseKopfAusrichten);