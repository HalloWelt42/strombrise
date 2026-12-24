import type { Kasten } from "../typen";

/** halber Erdumfang der Web-Mercator-Karte in Metern */
export const M = 20037508.342789244;
const EINHEIT = 100;

/** Länge und Breite in Karteneinheiten (100 m) */
export const kart = (lon: number, lat: number): [number, number] => [
  (lon * M) / 180 / EINHEIT,
  ((Math.log(Math.tan(((90 + lat) * Math.PI) / 360)) / Math.PI) * M) / EINHEIT,
];
export const laenge = (x: number) => (x * EINHEIT * 180) / M;
export const breite = (y: number) => (Math.atan(Math.exp(((y * EINHEIT) / M) * Math.PI)) * 360) / Math.PI - 90;

export const kasten = (west: number, sued: number, ost: number, nord: number): Kasten => [...kart(west, sued), ...kart(ost, nord)];
/** Kasten in Metern, wie ihn Kartendienste erwarten */
export const inMetern = (k: Kasten) => k.map((v) => Math.round(v * EINHEIT)).join(",");

/* Polarstereografisches Gitter DE1200 des Regenradars: 1 km je Zelle, WGS84, Bezug 60 Grad Nord und 10 Grad Ost, Zeile 0 im Norden */
const A = 6378137;
const B = 6356752.3142451802;
const E = Math.sqrt(1 - (B / A) ** 2);
const rad = Math.PI / 180;
const isometrisch = (p: number) => Math.tan(Math.PI / 4 - p / 2) / ((1 - E * Math.sin(p)) / (1 + E * Math.sin(p))) ** (E / 2);
const FAKTOR = (A * (Math.cos(60 * rad) / Math.sqrt(1 - (E * Math.sin(60 * rad)) ** 2))) / isometrisch(60 * rad);
const URSPRUNG_X = 543196.835;
const URSPRUNG_Y = 4821588.862;
const ZEILEN = 1200;

/** Spalte und Zeile im Radargitter; ganze Zahlen liegen in der Mitte einer Zelle */
export function radarzelle(lon: number, lat: number): [spalte: number, zeile: number] {
  const r = FAKTOR * isometrisch(lat * rad);
  const d = (lon - 10) * rad;
  return [(r * Math.sin(d) + URSPRUNG_X) / 1000, ZEILEN - 1 - (-r * Math.cos(d) + URSPRUNG_Y) / 1000];
}
