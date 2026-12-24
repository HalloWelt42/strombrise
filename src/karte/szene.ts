import type { Bildfolge, Ebene, Festes, Flaeche, Nachbar, Regelzone, Strom, Thema, Wahl } from "../typen";
import type { Auslastung } from "../rechnung/strom";
import type { Wetterfeld } from "../rechnung/wetterfeld";
import { kart } from "../rechnung/projektion";
import type { Ansicht } from "./ansicht";
import type { Zeichner } from "./zeichner";

export type Bildname = "regen" | "wolken" | "blitze";

/** Was gerade zu sehen sein soll. Die Karte füllt sie, die Zeichenschichten lesen nur. */
export interface Szene {
  readonly ansicht: Ansicht;
  readonly festes: Festes;
  thema: Thema;
  zeichner: Zeichner;
  strom: Strom | null;
  feld: Wetterfeld | null;
  bilder: Partial<Record<Bildname, Bildfolge>>;
  ebenen: ReadonlySet<Ebene>;
  flaeche: Flaeche | null;
  /** Stelle im Zeitraster und derselbe Zeitpunkt in Millisekunden */
  zeit: number;
  ms: number;
  wahl: Wahl | null;
  auslastung: Auslastung | null;
  /** Anteil der gezeichneten Einzelheiten, am Telefon kleiner als 1 */
  dichte: number;
}

/** Ab diesem Zoom stehen einzelne Windräder auf der Karte. */
export const NAH_AB = 0.75;

export type Rechteck = [x0: number, y0: number, x1: number, y1: number];
export interface Ziel {
  x: number;
  y: number;
  r: number;
  wahl: Wahl;
}
export const ueberdeckt = (a: Rechteck, b: Rechteck) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** Name, Lage des Schilds und Lage des Grenzübergangs */
export const LAENDER: Record<Nachbar, { name: string; schild: [number, number]; grenze: [number, number] }> = {
  NO: { name: "Norwegen", schild: kart(6.9, 57.6), grenze: kart(7.0, 53.7) },
  DK: { name: "Dänemark", schild: kart(9.7, 56.4), grenze: kart(9.3, 54.85) },
  SE: { name: "Schweden", schild: kart(13.6, 56.2), grenze: kart(11.2, 53.95) },
  PL: { name: "Polen", schild: kart(17.4, 52.4), grenze: kart(14.6, 52.4) },
  CZ: { name: "Tschechien", schild: kart(15.4, 49.9), grenze: kart(12.9, 50.2) },
  AT: { name: "Österreich", schild: kart(13.7, 47.3), grenze: kart(12.4, 47.8) },
  CH: { name: "Schweiz", schild: kart(8.0, 46.7), grenze: kart(8.3, 47.7) },
  FR: { name: "Frankreich", schild: kart(5.1, 48.4), grenze: kart(7.8, 48.7) },
  LU: { name: "Luxemburg", schild: kart(4.0, 49.55), grenze: kart(6.45, 49.75) },
  BE: { name: "Belgien", schild: kart(3.9, 50.75), grenze: kart(6.2, 50.6) },
  NL: { name: "Niederlande", schild: kart(4.3, 52.4), grenze: kart(7.0, 52.3) },
};
export const ZONENMITTE: Record<Regelzone, [number, number]> = {
  "50Hertz": kart(13.0, 52.95),
  TenneT: kart(9.9, 53.35),
  Amprion: kart(7.3, 50.6),
  TransnetBW: kart(9.0, 48.45),
};
