/** Namen und Symbole, die an mehreren Stellen der Oberfläche stehen. Symbole sind Zeichen aus Font Awesome Free. */
import type { Bauart, Ebene, Ersatz, Flaeche } from "../typen";
import type { Mixart, Satz } from "../rechnung/strom";

export const MIX: Record<Mixart, { name: string; symbol: string }> = {
  wind: { name: "Wind", symbol: "f863" },
  solar: { name: "Solar", symbol: "f185" },
  bio: { name: "Biomasse und Wasser", symbol: "f06c" },
  gas: { name: "Gas und Sonstige", symbol: "f06d" },
  kohle: { name: "Kohle", symbol: "f275" },
  rest: { name: "Übrige", symbol: "f0e7" },
};

/** Datensätze mit eigenem Alter, in der Reihenfolge der Anzeige */
export const SAETZE: Record<Satz, { name: string; symbol: string; farbe: string }> = {
  wind: { ...MIX.wind, farbe: "var(--k-wind)" },
  solar: { ...MIX.solar, farbe: "var(--k-solar)" },
  bio: { ...MIX.bio, farbe: "var(--k-bio)" },
  gas: { ...MIX.gas, farbe: "var(--k-gas)" },
  kohle: { ...MIX.kohle, farbe: "var(--k-kohle)" },
  last: { name: "Verbrauch", symbol: "f1e6", farbe: "var(--text)" },
  handel: { name: "Handel", symbol: "f362", farbe: "var(--raus)" },
  preis: { name: "Börsenpreis", symbol: "f153", farbe: "var(--preis)" },
};

/** Sagt, welche Regelzone fehlt und was an ihrer Stelle steht. */
export const ersatzhinweis = ({ prognose, alt }: Ersatz) =>
  [prognose.length && `${prognose.join(" und ")} aus der Prognose`, alt.length && `${alt.join(" und ")} mit dem letzten Messwert`]
    .filter(Boolean)
    .join(", ");

export const BAUARTEN: Record<Bauart, string> = {
  wind: "Windkraft",
  solar: "Solar",
  kohle: "Kohle",
  gas: "Gas",
  oel: "Öl",
  muell: "Abfall",
  bio: "Biomasse",
  wasser: "Wasserkraft",
};

export interface Schalter<T extends string> {
  id: T;
  wort: string;
  symbol: string;
  /** voller Name als Hinweis */
  name: string;
}
const schalter = <T extends string>(id: T, wort: string, symbol: string, name = wort): Schalter<T> => ({ id, wort, symbol, name });

export const STROMEBENEN: Schalter<Ebene>[] = [
  schalter("wind", "Wind", "f863", "Windparks"),
  schalter("solar", "Solar", "f5ba", "Solarparks"),
  schalter("kraft", "Kraftwerke", "f275"),
  schalter("handel", "Handel", "f362", "Stromhandel mit den Nachbarn"),
  schalter("zonen", "Regelzonen", "f5fd"),
];
export const WETTEREBENEN: Schalter<Ebene>[] = [
  schalter("stroemung", "Strömung", "f72e", "Windströmung"),
  schalter("regen", "Regen", "f740", "Regenradar"),
  schalter("wolken", "Wolken", "f0c2"),
  schalter("blitze", "Blitze", "f0e7"),
];
/** Farbkarten liegen flächig über dem Land, deshalb ist immer nur eine an. */
export const FLAECHEN: Schalter<Flaeche>[] = [
  schalter("temperatur", "Temperatur", "f2c9"),
  schalter("sonne", "Sonne", "f185", "Sonnenstrahlung"),
  schalter("staerke", "Windstärke", "f624", "Wind in 120 m"),
  schalter("pollen", "Pollen", "f5bb"),
];
export const EBENEN = [...STROMEBENEN, ...WETTEREBENEN].map((e) => e.id);
