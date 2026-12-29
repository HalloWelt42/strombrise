/** Alle Datenquellen der App mit Lizenz und Takt. */
export interface Quelle {
  was: string;
  wer: string;
  adresse: string;
  lizenz: [name: string, adresse: string];
  takt: string;
}
const CC: Quelle["lizenz"] = ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/deed.de"];
const DL: Quelle["lizenz"] = ["Datenlizenz Deutschland 2.0", "https://www.govdata.de/dl-de/by-2-0"];
const OFL: Quelle["lizenz"] = ["SIL OFL 1.1", "https://openfontlicense.org"];
const EUMETSAT: Quelle["lizenz"] = ["mit Namensnennung", "https://user.eumetsat.int/resources/user-guides/data-registration-and-licensing"];
const GISCO: Quelle["lizenz"] = ["mit Namensnennung", "https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units/countries"];

const quelle = (was: string, wer: string, adresse: string, lizenz: Quelle["lizenz"], takt: string): Quelle => ({
  was,
  wer,
  adresse,
  lizenz,
  takt,
});

export const QUELLEN: { name: string; symbol: string; liste: Quelle[] }[] = [
  {
    name: "Strom",
    symbol: "f0e7",
    liste: [
      quelle(
        "Erzeugung, Verbrauch, Prognose, Preise, Handel",
        "Bundesnetzagentur, SMARD.de",
        "https://www.smard.de",
        CC,
        "alle 15 Minuten",
      ),
    ],
  },
  {
    name: "Wetter",
    symbol: "f743",
    liste: [
      quelle("Regenradar", "Deutscher Wetterdienst, bereitgestellt von Bright Sky", "https://brightsky.dev", CC, "alle 15 Minuten"),
      quelle("Wolken", "EUMETSAT Meteosat 2026, umgefärbt", "https://view.eumetsat.int", EUMETSAT, "alle 15 Minuten, ab 1 Stunde Alter"),
      quelle("Blitze", "EUMETSAT Meteosat 2026, umgefärbt", "https://view.eumetsat.int", CC, "alle 15 Minuten"),
      quelle("Wind, Temperatur, Sonne, Bewölkung", "Open-Meteo", "https://open-meteo.com", CC, "alle 3 Stunden"),
      quelle("Pollen", "CAMS ENSEMBLE über Open-Meteo", "https://open-meteo.com/en/docs/air-quality-api", CC, "alle 3 Stunden"),
    ],
  },
  {
    name: "Kraftwerke",
    symbol: "f275",
    liste: [
      quelle(
        "Standorte, Leistung und Bauart",
        "Bundesnetzagentur, Marktstammdatenregister",
        "https://www.marktstammdatenregister.de/MaStR",
        DL,
        "Stand 23.12.2026",
      ),
      quelle("Ortsnamen für Anlagen ohne Koordinaten", "GeoNames", "https://www.geonames.org", CC, "Stand 23.12.2026"),
    ],
  },
  {
    name: "Karte",
    symbol: "f279",
    liste: [
      quelle("Grenzen in Deutschland, Orte, Einwohner", "© BKG 2026, vereinfacht", "https://www.bkg.bund.de", DL, "fest eingebaut"),
      quelle(
        "Grenzen der Nachbarländer",
        "© EuroGeographics, Eurostat GISCO",
        "https://ec.europa.eu/eurostat/web/gisco",
        GISCO,
        "fest eingebaut",
      ),
    ],
  },
  {
    name: "Schrift und Symbole",
    symbol: "f031",
    liste: [
      quelle("Barlow", "The Barlow Project Authors", "https://github.com/jpt/barlow", OFL, "fest eingebaut"),
      quelle("Symbole", "Font Awesome Free", "https://fontawesome.com", CC, "fest eingebaut"),
    ],
  },
];

export const GERECHNET: [titel: string, text: string][] = [
  [
    "Leistung einzelner Anlagen",
    "Aus dem Wetter am Ort geschätzt und auf die gemessene Summe von SMARD gebracht. Bei Kraftwerken gilt für alle einer Klasse derselbe Wert.",
  ],
  [
    "Lage der Kraftwerke",
    "Für Kohle-, Gas-, Öl- und Abfallkraftwerke nennt das Register nur den Landkreis. Steht der Ort im Namen, liegt das Zeichen dort, in kreisfreien Städten in der Stadtmitte. Alle übrigen sind je Landkreis zusammengefasst und so gekennzeichnet.",
  ],
  ["CO2 je Kilowattstunde", "Aus dem Strommix und den Werten des Umweltbundesamts je Brennstoff gerechnet."],
  [
    "Alter der Daten",
    "Neben dem Diagramm steht je Datensatz, wie viele Stunden sein letzter Messwert zurückliegt. Etwa eine Stunde ist üblich. Ab drei Stunden gilt ein Wert als veraltet und trägt eine kleine Uhr, bis SMARD neue Werte liefert. Summen gelten für den letzten Zeitpunkt, an dem alle Teile bekannt sind.",
  ],
  [
    "Fehlende Regelzone",
    "SMARD bildet die Summe für Deutschland erst, wenn alle vier Regelzonen geliefert haben. Fehlt eine länger als drei Stunden, addiert die Karte die übrigen selbst. Für die fehlende stehen bei Wind, Solar und Verbrauch die Prognose und sonst ihr letzter Messwert. Solche Werte tragen eine kleine Kurve.",
  ],
  ["Günstigste 3 Stunden", "Das billigste zusammenhängende Fenster im Börsenpreis. Steuern und Netzentgelte sind nicht enthalten."],
  [
    "Wolken",
    "Satellitenbilder zeigt die Karte erst, wenn sie eine Stunde alt sind. Danach und in der Vorschau kommt die Bewölkung aus dem Wettermodell.",
  ],
];
