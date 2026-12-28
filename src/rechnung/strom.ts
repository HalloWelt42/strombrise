/** Werte zu einem Zeitpunkt, günstigstes Preisfenster und geschätzte Leistung einzelner Anlagen. Reine Rechnung ohne Karte und Netz. */
import { NACHBARN, type Nachbar, type Regelzone, type Reihe, type Reihenname, type Standorte, type Strom, type Werkklasse } from "../typen";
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
/** Werte in GW; null heißt: Die Quelle hat dafür gerade nichts. Eine Lücke ist nie eine Null. */
export interface Stand {
  i: number;
  /** gemessen oder vorhergesagt */
  mess: boolean;
  mix: Partial<Record<Mixart, number | null>>;
  land: number | null;
  see: number | null;
  /** nur, wenn alle Teile bekannt sind */
  summe: number | null;
  last: number | null;
  preis: number | null;
  /** Anteil von 0 bis 1; in der Prognose nur Wind und Solar */
  erneuerbar: number | null;
  /** g/kWh, nur für Messwerte */
  co2: number | null;
}

/** Summe, die es nur gibt, wenn kein Teil fehlt */
export const ganz = (werte: (number | null)[]): number | null => (werte.some((v) => v == null) ? null : summe(werte as number[]));
const anteil = (teil: number | null, alles: number | null) => (teil === null || !alles ? null : teil / alles);

export function standZu(s: Strom, zeit: number): Stand {
  const i = klemme(Math.round(zeit), 0, s.n - 1);
  const mess = i <= s.jetzt;
  const w = (name: Reihenname) => zuletzt(s.reihen[name], i);
  const preis = s.reihen.preis[i];
  if (!mess) {
    const land = w("p_land");
    const see = w("p_see");
    const wind = ganz([land, see]);
    const solar = w("p_solar");
    const beide = ganz([wind, solar]);
    const gesamt = w("p_alles");
    const alles = gesamt === null || beide === null ? null : Math.max(gesamt, beide);
    const mix = { wind, solar, rest: alles === null || beide === null ? null : alles - beide };
    return { i, mess, mix, land, see, summe: alles, last: w("p_last"), preis, erneuerbar: anteil(beide, alles), co2: null };
  }
  const land = w("windland");
  const see = w("windsee");
  const mix = { wind: ganz([land, see]), solar: w("solar"), bio: w("bio"), gas: w("gas"), kohle: w("kohle") };
  const alles = ganz(Object.values(mix));
  const gramm = ganz(Object.entries(CO2).map(([name, g]) => { const v = w(name as Reihenname); return v === null ? null : v * g; })); // prettier-ignore
  return {
    i, mess, mix, land, see, summe: alles, last: w("last"), preis,
    erneuerbar: anteil(ganz([mix.wind, mix.solar, mix.bio]), alles),
    co2: anteil(gramm, alles),
  }; // prettier-ignore
}

const ERZEUGUNG: Reihenname[] = ["windland", "windsee", "solar", "bio", "gas", "kohle"];
/** Letzte Stelle, bis zu der die gemessene Erzeugung vollständig ist; -1, wenn es im Zeitraum keine gibt */
export function erzeugtBis(s: Strom): number {
  let i = s.jetzt;
  while (i >= 0 && ERZEUGUNG.some((name) => zuletzt(s.reihen[name], i) === null)) i--;
  return i;
}

/** Stelle, an der der Handel mit allen Nachbarn bekannt ist, höchstens eine Stunde zurück. Fehlt ein Land länger, warten die übrigen nicht darauf. */
export function handelsstelle(s: Strom, zeit: number): number {
  const ab = klemme(Math.round(zeit), 0, s.jetzt);
  for (let i = ab; i >= Math.max(0, ab - NACHSICHT); i--) if (Object.values(s.handel).every((r) => r[i] != null)) return i;
  return ab;
}
export const handelMit = (s: Strom, land: Nachbar, zeit: number) => zuletzt(s.handel[land], handelsstelle(s, zeit));
/** Export minus Import mit allen Nachbarn; null, solange einer fehlt */
export const saldo = (s: Strom, zeit: number) => ganz(NACHBARN.map((land) => handelMit(s, land, zeit)));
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
  /** in der Prognose und ohne Messwert unbekannt */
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

/** Einstrahlung in W/m², bei der eine Solaranlage ihre Nennleistung erreicht */
const VOLLE_SONNE = 1000;

/** Schätzt je Anlage den Anteil der Nennleistung: Wetter am Ort, auf den Gesamtwert gebracht. Fehlt der, zählt allein das Wetter. */
export function schaetze(stand: Stand, orte: Standorte, feld: Wetterfeld, ms: number): Auslastung {
  const wind = new Float32Array(orte.wind.length);
  for (const see of [0, 1]) {
    const wer = orte.wind.flatMap((w, i) => (w[4] === see ? [i] : []));
    const a = Float32Array.from(wer, (i) => leistungskurve(feld.wind(orte.wind[i][1], orte.wind[i][2], ms)) + 0.004);
    const ziel = see ? stand.see : stand.land;
    if (ziel !== null) angleichen(a, (n) => orte.wind[wer[n]][3] / 1000, ziel);
    wer.forEach((i, n) => (wind[i] = a[n]));
  }
  const solar = new Float32Array(orte.solar.length);
  const sonne = stand.mix.solar ?? null;
  if (sonne === null) {
    orte.solar.forEach((p, i) => (solar[i] = klemme(feld.wert("s", p[1], p[2], ms) / VOLLE_SONNE, 0, 1)));
  } else if (sonne > 0.02) {
    const gw = summe(orte.solar.map((p) => p[3])) / 1000;
    orte.solar.forEach((p, i) => (solar[i] = feld.wert("s", p[1], p[2], ms)));
    angleichen(solar, (i) => orte.solar[i][3] / 1000, (sonne * gw) / SOLAR_GESAMT);
  }
  const klasse = (k: Werkklasse) => {
    const gw = stand.mess ? stand.mix[k] : null;
    return gw == null ? null : klemme(gw / orte.leistung[k], 0, 1);
  };
  return { wind, solar, klasse: { kohle: klasse("kohle"), gas: klasse("gas"), bio: klasse("bio") } };
}
