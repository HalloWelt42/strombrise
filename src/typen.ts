/** Formen der Daten, die zwischen Quellen, Rechnung, Karte und Oberfläche wandern. Orte stehen überall in Karteneinheiten (100 m, Web-Mercator). */

export type Ring = number[];
export type Kasten = readonly [x0: number, y0: number, x1: number, y1: number];

export interface Grenzen {
  laender: Record<string, Ring[]>;
  bundeslaender: Record<string, [name: string, ringe: Ring[]]>;
  zonen: Record<string, Ring[]>;
}

export type Ort = [name: string, x: number, y: number, einwohner: number, abstand: number];
export type Windpark = [name: string, x: number, y: number, mw: number, see: 0 | 1, anzahl: number];
export type Solarpark = [name: string, x: number, y: number, mw: number];
export type Werkklasse = "kohle" | "gas" | "bio";
export type Werktyp = "kohle" | "gas" | "oel" | "muell" | "bio" | "wasser";
export type Kraftwerk = [name: string, x: number, y: number, mw: number, klasse: Werkklasse, typ: Werktyp, nurLandkreis?: 1];
/** Alles, was eine eigene Zeichnung und Erklärung hat */
export type Bauart = "wind" | "solar" | Werktyp;

export interface Standorte {
  stand: string;
  /** je Windrad drei Zahlen: x, y, Leistung in 100 kW */
  turbinen: number[];
  wind: Windpark[];
  solar: Solarpark[];
  kraft: Kraftwerk[];
  /** GW aller Kraftwerke einer Klasse, auch der kleinen */
  leistung: Record<Werkklasse, number>;
}

export interface Festes {
  grenzen: Grenzen;
  orte: Ort[];
  standorte: Standorte;
}

export type Reihe = (number | null)[];
export const REIHEN = [
  "braun",
  "stein",
  "erdgas",
  "sonst",
  "kohle",
  "gas",
  "bio",
  "windland",
  "windsee",
  "solar",
  "last",
  "pump",
  "p_alles",
  "p_solar",
  "p_land",
  "p_see",
  "p_last",
  "preis",
] as const;
export type Reihenname = (typeof REIHEN)[number];

export const NACHBARN = ["NO", "DK", "SE", "PL", "CZ", "AT", "CH", "FR", "LU", "BE", "NL"] as const;
export type Nachbar = (typeof NACHBARN)[number];
export const REGELZONEN = ["50Hertz", "TenneT", "Amprion", "TransnetBW"] as const;
export type Regelzone = (typeof REGELZONEN)[number];

/** Eine Summe, in der Regelzonen ohne aktuelle Messung ersetzt sind */
export interface Ersatz {
  /** Beginn: in den Rohdaten ein Zeitpunkt, in Strom eine Stelle im Raster */
  ab: number;
  /** Zonen, für die die Prognose steht */
  prognose: Regelzone[];
  /** Zonen, für die der letzte Messwert weiter gilt */
  alt: Regelzone[];
}

/** Strom im Viertelstundenraster bis zum Ende der bekannten Preise. Leistung in GW, Preis in ct/kWh. */
export interface Strom {
  t0: number;
  n: number;
  /** Beginn der Anzeige; davor liegt der Vorlauf, in dem sich bei Ausfällen der Quelle die letzten Messwerte finden */
  ab: number;
  /** Viertelstunde der Uhr, unabhängig davon, wie weit die Messwerte reichen */
  jetzt: number;
  reihen: Record<Reihenname, Reihe>;
  ersatz: Partial<Record<Reihenname, Ersatz>>;
  /** Export positiv, Import negativ */
  handel: Record<Nachbar, Reihe>;
  /** Überschuss positiv; leer, solange die Ebene aus ist */
  zonen: Partial<Record<Regelzone, Reihe>>;
}

export const FELDER = ["t", "n", "w", "s", "u", "v", "p"] as const;
/** t Temperatur, n Niederschlag, w Bewölkung, s Sonne, u und v Wind in 120 m, p Pollen */
export type Feldname = (typeof FELDER)[number];

export interface Wetter {
  t0: number;
  stunden: number;
  lat: number[];
  lon: number[];
  /** je Stunde ein Gitter, zeilenweise von Süd nach Nord; Pollen fehlen außerhalb der Vorhersage */
  felder: Record<Exclude<Feldname, "p">, Float32Array[]> & { p?: Float32Array[] };
}

/** Ein Bild aus Werten von 0 bis 255, die Karte färbt es selbst */
export interface Wertbild {
  t: number;
  breite: number;
  hoehe: number;
  werte: Uint8Array;
}
export interface Bildfolge {
  kasten: Kasten;
  bilder: Wertbild[];
}

export type Ebene = "wind" | "solar" | "kraft" | "handel" | "zonen" | "stroemung" | "regen" | "wolken" | "blitze";
export type Flaeche = "temperatur" | "sonne" | "staerke" | "pollen";
export type Thema = "hell" | "dunkel";

export type Wahl = { art: "land"; i: Nachbar } | { art: "wind" | "solar" | "kraft"; i: number };
