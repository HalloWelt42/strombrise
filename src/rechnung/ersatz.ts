/**
 * Ersatz für die Deutschland-Summe. SMARD bildet sie erst, wenn alle vier Regelzonen geliefert haben; fehlt eine, bleibt sie
 * stehen. Dann addiert die App die Zonen selbst und setzt für die fehlenden die Prognose ein, ohne Prognose ihren letzten Messwert.
 */
import { REGELZONEN, type Ersatz, type Regelzone } from "../typen";
import { STUNDE, VIERTEL } from "./zeit";

export type Werte = Map<number, number>;
export interface Zonenwerte {
  zone: Regelzone;
  gemessen: Werte;
  /** fehlt bei Energieträgern, die SMARD nicht vorhersagt */
  prognose?: Werte;
}

/** So weit darf eine Reihe hinterherhinken, ohne dass etwas fehlt. */
export const UEBLICH_MS = 3 * STUNDE;
export const letzteZeit = (r: Werte) => Math.max(...r.keys());
export const haengt = (r: Werte, uhr: number) => letzteZeit(r) <= uhr - UEBLICH_MS;

/** Setzt eine hängende Summe fort. null, wenn sie nicht hängt oder weniger als die Hälfte der Zonen liefert. */
export function setzeFort(summe: Werte, zonen: Zonenwerte[], uhr: number): { werte: Werte; ersatz: Ersatz } | null {
  if (!summe.size || !haengt(summe, uhr)) return null;
  const liefern = zonen.filter((z) => z.gemessen.size && !haengt(z.gemessen, uhr));
  if (!liefern.length || liefern.length < zonen.length / 2) return null;
  const ab = letzteZeit(summe) + VIERTEL;
  const bis = Math.min(...liefern.map((z) => letzteZeit(z.gemessen)));
  const werte = new Map(summe);
  const stand = new Map<Regelzone, number>();
  for (const z of zonen) {
    const davor = [...z.gemessen.keys()].filter((t) => t < ab);
    if (davor.length) stand.set(z.zone, z.gemessen.get(Math.max(...davor))!);
  }
  for (let t = ab; t <= bis; t += VIERTEL) {
    let gesamt: number | null = 0;
    for (const { zone, gemessen, prognose } of zonen) {
      const wert = gemessen.get(t);
      if (wert !== undefined) stand.set(zone, wert);
      const zaehlt = wert ?? prognose?.get(t) ?? stand.get(zone);
      gesamt = gesamt === null || zaehlt === undefined ? null : gesamt + zaehlt;
    }
    if (gesamt !== null) werte.set(t, gesamt);
  }
  const fehlen = zonen.filter((z) => !liefern.includes(z));
  return {
    werte,
    ersatz: {
      ab,
      prognose: fehlen.filter((z) => z.prognose).map((z) => z.zone),
      alt: fehlen.filter((z) => !z.prognose).map((z) => z.zone),
    },
  };
}

/** Fasst den Ersatz mehrerer Teile zusammen, etwa Wind an Land und auf See. */
export function vereine(teile: (Ersatz | undefined)[]): Ersatz | undefined {
  const da = teile.filter((e) => e !== undefined);
  if (!da.length) return undefined;
  const zonen = (art: "prognose" | "alt") => REGELZONEN.filter((z) => da.some((e) => e[art].includes(z)));
  return { ab: Math.min(...da.map((e) => e.ab)), prognose: zonen("prognose"), alt: zonen("alt") };
}
