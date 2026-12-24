/** Aufbau des Wettergitters. Ohne Browser und ohne Abhängigkeiten, damit Seite und Bauablauf dieselbe Rechnung nutzen. */
import type { Wetter } from "../typen";

const reihe = (ab: number, schritt: number, n: number) => Array.from({ length: n }, (_, i) => ab + i * schritt);
export const LAT = reihe(42.5, 1, 18);
export const LON = reihe(-9, 1.5, 26);
const ORTE = LAT.flatMap((a) => LON.map((o) => [a, o] as const));
const JE_ABFRAGE = 117;
const STUNDE = 3_600_000;
const ZURUECK_H = 28;
const VORAUS_H = 50;

const GROESSEN = "temperature_2m,precipitation,cloud_cover,shortwave_radiation,wind_speed_120m,wind_direction_120m";
const POLLENARTEN = ["alder_pollen", "birch_pollen", "grass_pollen", "mugwort_pollen", "ragweed_pollen"] as const;

const adressen = (basis: string, angaben: string) =>
  Array.from({ length: Math.ceil(ORTE.length / JE_ABFRAGE) }, (_, k) => ORTE.slice(k * JE_ABFRAGE, (k + 1) * JE_ABFRAGE)).map(
    (teil) =>
      `${basis}?latitude=${teil.map((p) => p[0])}&longitude=${teil.map((p) => p[1])}&${angaben}&past_days=2&forecast_days=3&timezone=UTC`,
  );
export const wetteradressen = () => adressen("https://api.open-meteo.com/v1/forecast", `hourly=${GROESSEN}&wind_speed_unit=ms`);
export const pollenadressen = () =>
  adressen("https://air-quality-api.open-meteo.com/v1/air-quality", `hourly=${POLLENARTEN}&domains=cams_europe`);

type Stundenwerte = (number | null)[];
export interface Ortswetter {
  hourly: { time: string[] } & Record<
    "temperature_2m" | "precipitation" | "cloud_cover" | "shortwave_radiation" | "wind_speed_120m" | "wind_direction_120m",
    Stundenwerte
  >;
}
export interface Ortspollen {
  hourly: { time: string[] } & Partial<Record<(typeof POLLENARTEN)[number], Stundenwerte>>;
}

/** Ganze Zahlen, damit die Datei klein bleibt; TEILER macht daraus wieder die Größe. */
export interface Wetterdatei {
  stand: number;
  t0: number;
  lat: number[];
  lon: number[];
  felder: Record<"t" | "n" | "w" | "s" | "u" | "v", number[][]> & { p?: number[][] };
}
const TEILER = { t: 10, n: 10, w: 1, s: 1, u: 10, v: 10, p: 1 } as const;

const zeitpunkte = (o: { hourly: { time: string[] } }) => o.hourly.time.map((t) => Date.parse(`${t}Z`));

export function baueGitter(orte: Ortswetter[], jetzt: number): Wetterdatei {
  if (orte.length !== ORTE.length) throw new Error(`Wettergitter unvollständig: ${orte.length} von ${ORTE.length} Orten`);
  const alle = zeitpunkte(orte[0]);
  const stunden = alle.map((_, i) => i).filter((i) => alle[i] >= jetzt - ZURUECK_H * STUNDE && alle[i] <= jetzt + VORAUS_H * STUNDE);
  const gitter = (faktor: number, wert: (h: Ortswetter["hourly"], i: number) => number) =>
    stunden.map((i) => orte.map((o) => Math.round(wert(o.hourly, i) * faktor)));
  const wind = (h: Ortswetter["hourly"], i: number, teil: (rad: number) => number) =>
    -(h.wind_speed_120m[i] ?? 0) * teil(((h.wind_direction_120m[i] ?? 0) * Math.PI) / 180);
  return {
    stand: jetzt,
    t0: alle[stunden[0]],
    lat: LAT,
    lon: LON,
    felder: {
      t: gitter(TEILER.t, (h, i) => h.temperature_2m[i] ?? 0),
      n: gitter(TEILER.n, (h, i) => h.precipitation[i] ?? 0),
      w: gitter(TEILER.w, (h, i) => h.cloud_cover[i] ?? 0),
      s: gitter(TEILER.s, (h, i) => h.shortwave_radiation[i] ?? 0),
      u: gitter(TEILER.u, (h, i) => wind(h, i, Math.sin)),
      v: gitter(TEILER.v, (h, i) => wind(h, i, Math.cos)),
    },
  };
}

/** Je Ort und Stunde die Pollenart mit den meisten Körnern je Kubikmeter */
export function ergaenzePollen(datei: Wetterdatei, orte: Ortspollen[]): Wetterdatei {
  if (orte.length !== ORTE.length) throw new Error(`Pollen unvollständig: ${orte.length} von ${ORTE.length} Orten`);
  const alle = zeitpunkte(orte[0]);
  const p = datei.felder.t.map((_, h) => {
    const i = Math.min(alle.length - 1, Math.max(0, Math.round((datei.t0 + h * STUNDE - alle[0]) / STUNDE)));
    return orte.map((o) => Math.round(Math.max(0, ...POLLENARTEN.map((a) => o.hourly[a]?.[i] ?? 0))));
  });
  return { ...datei, felder: { ...datei.felder, p } };
}

export function fuegeZusammen(d: Wetterdatei): Wetter {
  const lies = (name: keyof typeof TEILER, g: number[][]) => g.map((z) => Float32Array.from(z, (v) => v / TEILER[name]));
  const felder = Object.fromEntries(Object.entries(d.felder).map(([k, g]) => [k, lies(k as keyof typeof TEILER, g)])) as Wetter["felder"];
  return { t0: d.t0, stunden: d.felder.t.length, lat: d.lat, lon: d.lon, felder };
}
