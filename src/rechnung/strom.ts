/** Werte zu einem Zeitpunkt, günstigstes Preisfenster und geschätzte Leistung einzelner Anlagen. Reine Rechnung ohne Karte und Netz. */
import {
  NACHBARN,
  type Ersatz,
  type Nachbar,
  type Regelzone,
  type Reihe,
  type Reihenname,
  type Standorte,
  type Strom,
  type Werkklasse,
} from "../typen";
import type { Wetterfeld } from "./wetterfeld";
import { vereine } from "./ersatz";
import { klemme, summe } from "./zahlen";
import { VIERTEL } from "./zeit";

export const zeitpunkt = (s: Strom, i: number) => s.t0 + i * VIERTEL;

/** CO2 beim Verbrennen in g/kWh, Umweltbundesamt, Strommix 1990 bis 2025; Sonstige geschätzt */
const CO2: Partial<Record<Reihenname, number>> = { braun: 1119, stein: 860, erdgas: 394, sonst: 700 };
/** Lücken der Prognose schließt der letzte Wert bis zu einer Stunde lang */
const NACHSICHT = 4;
/** SMARD hinkt etwa eine Stunde hinterher; ab drei Stunden (in Viertelstunden) gilt ein Messwert als veraltet */
const VERALTET_AB = 12;
export const veraltet = (alter: number | null | undefined) => alter != null && alter >= VERALTET_AB;

/** Dieselben Daten zu einer neuen Uhrzeit, ohne sie neu zu laden */
export const mitUhr = (s: Strom, uhr: number): Strom => ({ ...s, jetzt: klemme(Math.floor((uhr - s.t0) / VIERTEL), s.ab, s.n - 1) });

/** Letzte Stelle bis i, an der alle Reihen einen Wert haben; -1, wenn es keine gibt */
export function gemeinsam(reihen: Reihe[], i: number): number {
  let j = i;
  while (j >= 0 && reihen.some((r) => r[j] == null)) j--;
  return j;
}
/** Letzter bekannter Wert und wie viele Viertelstunden er zurückliegt. Summen gelten für einen gemeinsamen Zeitpunkt. */
export interface Messung {
  wert: number | null;
  alter: number | null;
}
function letzte(reihen: Reihe[], i: number): Messung {
  const j = gemeinsam(reihen, i);
  return j < 0 ? { wert: null, alter: null } : { wert: summe(reihen.map((r) => r[j]!)), alter: i - j };
}
function vorhergesagt(r: Reihe, i: number): number | null {
  const { wert, alter } = letzte([r], i);
  return alter !== null && alter <= NACHSICHT ? wert : null;
}

export type Mixart = "wind" | "solar" | "bio" | "gas" | "kohle" | "rest";
/** Werte in GW; null heißt: Die Quelle hat dafür nichts. Eine Lücke ist nie eine Null. */
export interface Stand {
  i: number;
  /** gemessen oder vorhergesagt */
  mess: boolean;
  mix: Partial<Record<Mixart, number | null>>;
  land: number | null;
  see: number | null;
  /** nur, wenn alle Teile zum selben Zeitpunkt bekannt sind; gilt auch für erneuerbar und co2 */
  summe: number | null;
  last: number | null;
  preis: number | null;
  /** Anteil von 0 bis 1; in der Prognose nur Wind und Solar */
  erneuerbar: number | null;
  /** g/kWh, nur für Messwerte */
  co2: number | null;
  /** Alter der Messwerte in Viertelstunden, in der Prognose leer */
  alter: Partial<Record<Mixart | "summe" | "last", number | null>>;
  /** Werte, in denen Regelzonen ersetzt sind */
  ersatz: Partial<Record<Mixart | "summe" | "last", Ersatz>>;
}

/** Summe, die es nur gibt, wenn kein Teil fehlt */
export const ganz = (werte: (number | null)[]): number | null => (werte.some((v) => v == null) ? null : summe(werte as number[]));
const anteil = (teil: number | null, alles: number | null) => (teil === null || !alles ? null : teil / alles);

const TEILE: Record<Exclude<Mixart, "rest">, Reihenname[]> = {
  wind: ["windland", "windsee"],
  solar: ["solar"],
  bio: ["bio"],
  gas: ["gas"],
  kohle: ["kohle"],
};
const ERNEUERBAR = [...TEILE.wind, ...TEILE.solar, ...TEILE.bio];
const ERZEUGUNG = Object.values(TEILE).flat();
const reihenAus = (s: Strom, namen: Reihenname[]) => namen.map((name) => s.reihen[name]);

export function standZu(s: Strom, zeit: number): Stand {
  const i = klemme(Math.round(zeit), 0, s.n - 1);
  return i <= s.jetzt ? gemessenZu(s, i) : vorhergesagtZu(s, i);
}

function vorhergesagtZu(s: Strom, i: number): Stand {
  const w = (name: Reihenname) => vorhergesagt(s.reihen[name], i);
  const land = w("p_land");
  const see = w("p_see");
  const wind = ganz([land, see]);
  const solar = w("p_solar");
  const beide = ganz([wind, solar]);
  const gesamt = w("p_alles");
  const alles = gesamt === null || beide === null ? null : Math.max(gesamt, beide);
  const mix = { wind, solar, rest: alles === null || beide === null ? null : alles - beide };
  return { i, mess: false, mix, land, see, summe: alles, last: w("p_last"), preis: s.reihen.preis[i], erneuerbar: anteil(beide, alles), co2: null, alter: {}, ersatz: {} }; // prettier-ignore
}

/** Ersatz, der in den letzten Werten dieser Reihen bis zur Stelle i steckt */
function ersatzIn(s: Strom, namen: Reihenname[], i: number): Ersatz | undefined {
  const j = gemeinsam(reihenAus(s, namen), i);
  return vereine(namen.map((name) => { const e = s.ersatz[name]; return e && j >= e.ab ? e : undefined; })); // prettier-ignore
}

function gemessenZu(s: Strom, i: number): Stand {
  const letzter = (namen: Reihenname[]) => letzte(reihenAus(s, namen), i);
  const teile = Object.entries(TEILE).map(([art, namen]) => [art, letzter(namen)] as const);
  const je = <T>(lies: (m: Messung) => T) => Object.fromEntries(teile.map(([art, m]) => [art, lies(m)])) as Record<keyof typeof TEILE, T>;
  const alles = letzter(ERZEUGUNG);
  const last = letzter(["last"]);
  const j = alles.alter === null ? -1 : i - alles.alter;
  const dann = (name: Reihenname) => s.reihen[name][j] ?? null;
  const gramm = ganz(Object.entries(CO2).map(([name, g]) => { const v = dann(name as Reihenname); return v === null ? null : v * g; })); // prettier-ignore
  return {
    i,
    mess: true,
    mix: je((m) => m.wert),
    land: letzter(["windland"]).wert,
    see: letzter(["windsee"]).wert,
    summe: alles.wert,
    last: last.wert,
    preis: s.reihen.preis[i],
    erneuerbar: anteil(ganz(ERNEUERBAR.map(dann)), alles.wert),
    co2: anteil(gramm, alles.wert),
    alter: { ...je((m) => m.alter), summe: alles.alter, last: last.alter },
    ersatz: {
      ...Object.fromEntries(Object.entries(TEILE).map(([art, namen]) => [art, ersatzIn(s, namen, i)])),
      summe: ersatzIn(s, ERZEUGUNG, i),
      last: ersatzIn(s, ["last"], i),
    },
  };
}

/** Letzte Stelle, bis zu der die gemessene Erzeugung vollständig ist; -1, wenn es keine gibt */
export const erzeugtBis = (s: Strom) => gemeinsam(reihenAus(s, ERZEUGUNG), s.jetzt);

/** Stelle, ab der in der gemessenen Erzeugung Regelzonen ersetzt sind; ohne Ersatz unendlich */
export const ersetztAb = (s: Strom) => vereine(ERZEUGUNG.map((name) => s.ersatz[name]))?.ab ?? Infinity;

/** Stelle, an der der Handel mit allen Nachbarn bekannt ist, höchstens eine Stunde zurück. Fehlt ein Land länger, warten die übrigen nicht darauf. */
export function handelsstelle(s: Strom, zeit: number): number {
  const ab = klemme(Math.round(zeit), 0, s.jetzt);
  const juengste = Math.max(...NACHBARN.map((land) => gemeinsam([s.handel[land]], ab)));
  const alle = gemeinsam(Object.values(s.handel), ab);
  return alle >= 0 && juengste - alle <= NACHSICHT ? alle : ab;
}
export const handelMit = (s: Strom, land: Nachbar, zeit: number) => letzte([s.handel[land]], handelsstelle(s, zeit)).wert;
/** Export minus Import mit allen Nachbarn zum letzten Zeitpunkt, an dem alle bekannt sind */
export const saldo = (s: Strom, zeit: number) => letzte(Object.values(s.handel), klemme(Math.round(zeit), 0, s.jetzt));
export const zonenwert = (s: Strom, zone: Regelzone, zeit: number) => {
  const r = s.zonen[zone];
  return r ? letzte([r], klemme(Math.round(zeit), 0, s.jetzt)).wert : null;
};

export type Satz = keyof typeof TEILE | "last" | "handel" | "preis";
/** Ersatz je Datensatz zur aktuellen Uhrzeit */
export const ersatzJeSatz = (s: Strom): Partial<Record<Satz, Ersatz>> => {
  const { wind, solar, bio, gas, kohle, last } = gemessenZu(s, s.jetzt).ersatz;
  return { wind, solar, bio, gas, kohle, last };
};
/** Alter jedes Datensatzes zur aktuellen Uhrzeit in Viertelstunden */
export function alterJeSatz(s: Strom): Record<Satz, number | null> {
  const { wind, solar, bio, gas, kohle, last } = gemessenZu(s, s.jetzt).alter;
  const oder = (a: number | null | undefined) => a ?? null;
  return {
    wind: oder(wind),
    solar: oder(solar),
    bio: oder(bio),
    gas: oder(gas),
    kohle: oder(kohle),
    last: oder(last),
    handel: saldo(s, s.jetzt).alter,
    preis: letzte([s.reihen.preis], s.jetzt).alter,
  };
}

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

/** Schätzt je Anlage den Anteil der Nennleistung: Wetter am Ort, auf den Gesamtwert gebracht. Fehlt der oder ist er veraltet, zählt allein das Wetter. */
export function schaetze(stand: Stand, orte: Standorte, feld: Wetterfeld, ms: number): Auslastung {
  const wind = new Float32Array(orte.wind.length);
  for (const see of [0, 1]) {
    const wer = orte.wind.flatMap((w, i) => (w[4] === see ? [i] : []));
    const a = Float32Array.from(wer, (i) => leistungskurve(feld.wind(orte.wind[i][1], orte.wind[i][2], ms)) + 0.004);
    const ziel = see ? stand.see : stand.land;
    if (ziel !== null && !veraltet(stand.alter.wind)) angleichen(a, (n) => orte.wind[wer[n]][3] / 1000, ziel);
    wer.forEach((i, n) => (wind[i] = a[n]));
  }
  const solar = new Float32Array(orte.solar.length);
  const sonne = veraltet(stand.alter.solar) ? null : (stand.mix.solar ?? null);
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
