/** Werte zu einem Zeitpunkt, günstigstes Preisfenster und geschätzte Leistung einzelner Anlagen. Reine Rechnung ohne Karte und Netz. */
import type { Nachbar, Regelzone, Reihe, Reihenname, Standorte, Strom, Werkklasse } from "../typen";
import type { Wetterfeld } from "./wetterfeld";
import { klemme, summe } from "./zahlen";
import { VIERTEL } from "./zeit";

export const zeitpunkt = (s: Strom, i: number) => s.t0 + i * VIERTEL;

/** CO2 beim Verbrennen in g/kWh, Umweltbundesamt, Strommix 1990 bis 2025; Sonstige geschätzt */
const CO2: Partial<Record<Reihenname, number>> = { braun: 1119, stein: 860, erdgas: 394, sonst: 700 };
/** Reihen kommen unterschiedlich schnell; bis zu einer Stunde gilt der letzte bekannte Wert weiter */
const NACHSICHT = 4;

/** Letzter bekannter Wert bis zur Stelle i */
export function zuletzt(r: Reihe, i: number, nachsicht = NACHSICHT): number | null {
  for (let j = i; j >= Math.max(0, i - nachsicht); j--) if (r[j] != null) return r[j];
  return null;
}

export type Mixart = "wind" | "solar" | "bio" | "gas" | "kohle" | "rest";
export interface Stand {
  i: number;
  /** gemessen oder vorhergesagt */
  mess: boolean;
  mix: Partial<Record<Mixart, number>>;
  land: number;
  see: number;
  summe: number;
  last: number;
  preis: number | null;
  /** Anteil von 0 bis 1; in der Prognose nur Wind und Solar */
  erneuerbar: number;
  /** g/kWh, nur für Messwerte */
  co2: number | null;
}

export function standZu(s: Strom, zeit: number): Stand {
  const i = klemme(Math.round(zeit), 0, s.n - 1);
  const mess = i <= s.jetzt;
  const w = (name: Reihenname) => zuletzt(s.reihen[name], i) ?? 0;
  const preis = s.reihen.preis[i];
  if (!mess) {
    const land = w("p_land");
    const see = w("p_see");
    const wind = land + see;
    const solar = w("p_solar");
    const alles = Math.max(w("p_alles"), wind + solar);
    const mix = { wind, solar, rest: alles - wind - solar };
    return { i, mess, mix, land, see, summe: alles, last: w("p_last"), preis, erneuerbar: alles ? (wind + solar) / alles : 0, co2: null };
  }
  const land = w("windland");
  const see = w("windsee");
  const mix = { wind: land + see, solar: w("solar"), bio: w("bio"), gas: w("gas"), kohle: w("kohle") };
  const alles = summe(Object.values(mix));
  const gramm = summe(Object.entries(CO2).map(([name, g]) => w(name as Reihenname) * g));
  return {
    i, mess, mix, land, see, summe: alles, last: w("last"), preis,
    erneuerbar: alles ? (mix.wind + mix.solar + mix.bio) / alles : 0,
    co2: alles ? gramm / alles : null,
  }; // prettier-ignore
}

/** Letzte Stelle, an der der Handel mit allen Nachbarn bekannt ist */
export function handelsstelle(s: Strom, zeit: number): number {
  let i = klemme(Math.round(zeit), 0, s.jetzt);
  while (i > 0 && Object.values(s.handel).some((r) => r[i] == null)) i--;
  return i;
}
export const handelMit = (s: Strom, land: Nachbar, zeit: number) => s.handel[land][handelsstelle(s, zeit)];
export const saldo = (s: Strom, zeit: number) => {
  const i = handelsstelle(s, zeit);
  return summe(Object.values(s.handel).map((r) => r[i] ?? 0));
};
export const zonenwert = (s: Strom, zone: Regelzone, zeit: number) => {
  const r = s.zonen[zone];
  const i = klemme(Math.round(zeit), 0, s.jetzt);
  return r ? zuletzt(r, i, i) : null;
};

export const FENSTER = 12;
/** Günstigstes zusammenhängendes Fenster von drei Stunden ab der aktuellen Viertelstunde */
export function guenstigstes(s: Strom, ab: number): { i: number; preis: number } | null {
  const p = s.reihen.preis;
  let best: { i: number; preis: number } | null = null;
  for (let i = Math.max(0, ab); i + FENSTER <= p.length; i++) {
    const f = p.slice(i, i + FENSTER);
    if (f.some((v) => v == null)) continue;
    const m = summe(f as number[]) / FENSTER;
    if (!best || m < best.preis - 1e-9) best = { i, preis: m };
  }
  return best;
}

export interface Auslastung {
  wind: Float32Array;
  solar: Float32Array;
  /** in der Prognose unbekannt */
  klasse: Record<Werkklasse, number | null>;
}

/** Anteil der Nennleistung bei einem Windtempo in m/s: Anlauf bei 3, volle Leistung ab 12,5 */
const leistungskurve = (v: number) => klemme((v ** 3 - 27) / (12.5 ** 3 - 27), 0, 1);

/** Streckt die Anteile, bis die Summe über alle Anlagen dem Zielwert (GW) entspricht. */
function angleichen(anteile: Float32Array, gw: (i: number) => number, ziel: number): void {
  let faktor = 1;
  for (let runde = 0; runde < 4; runde++) {
    let s = 0;
    for (let i = 0; i < anteile.length; i++) s += Math.min(1, anteile[i] * faktor) * gw(i);
    if (s > 0) faktor *= klemme(ziel / s, 0.05, 20);
  }
  for (let i = 0; i < anteile.length; i++) anteile[i] = Math.min(1, anteile[i] * faktor);
}

/** GW aller Solaranlagen in Deutschland; die Karte zeigt nur die großen Parks */
const SOLAR_GESAMT = 115;

/** Schätzt je Anlage den Anteil der Nennleistung: Wetter am Ort, auf den Gesamtwert gebracht. */
export function schaetze(stand: Stand, orte: Standorte, feld: Wetterfeld, ms: number): Auslastung {
  const wind = new Float32Array(orte.wind.length);
  for (const see of [0, 1]) {
    const wer = orte.wind.flatMap((w, i) => (w[4] === see ? [i] : []));
    const a = Float32Array.from(wer, (i) => leistungskurve(feld.wind(orte.wind[i][1], orte.wind[i][2], ms)) + 0.004);
    angleichen(a, (n) => orte.wind[wer[n]][3] / 1000, see ? stand.see : stand.land);
    wer.forEach((i, n) => (wind[i] = a[n]));
  }
  const solar = new Float32Array(orte.solar.length);
  const sonne = stand.mix.solar ?? 0;
  if (sonne > 0.02) {
    const gw = summe(orte.solar.map((p) => p[3])) / 1000;
    orte.solar.forEach((p, i) => (solar[i] = feld.wert("s", p[1], p[2], ms)));
    angleichen(solar, (i) => orte.solar[i][3] / 1000, (sonne * gw) / SOLAR_GESAMT);
  }
  const klasse = (k: Werkklasse) => (stand.mess ? klemme((stand.mix[k] ?? 0) / orte.leistung[k], 0, 1) : null);
  return { wind, solar, klasse: { kohle: klasse("kohle"), gas: klasse("gas"), bio: klasse("bio") } };
}
