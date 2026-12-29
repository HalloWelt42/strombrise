/** Strommarktdaten der Bundesnetzagentur (SMARD.de, CC BY 4.0). Je Reihe und Woche eine Datei, Werte in MWh je Viertelstunde. */
import { Abruffehler, holeJson } from "../abruf";
import { gemerkt } from "../bestand";
import { haengt, letzteZeit, setzeFort, vereine, type Werte } from "../rechnung/ersatz";
import { seitRunde } from "../rechnung/takt";
import { STUNDE, TAG, VIERTEL } from "../rechnung/zeit";
import { NACHBARN, REGELZONEN, type Ersatz, type Nachbar, type Regelzone, type Reihe, type Reihenname, type Strom } from "../typen";

const BASIS = "https://www.smard.de/app/chart_data";
const WOCHE = 7 * TAG;
const ZURUECK = TAG;
/** Vorlauf des Rasters: Fällt die Quelle aus, stehen dort die letzten Messwerte */
const VORLAUF = 13 * TAG;
/** so weit reicht das Raster, wenn noch keine Preise für morgen da sind */
const MINDESTENS_VORAUS = 12 * 3_600_000;

const DE = "DE";
const PREISGEBIET = "DE-LU";
const PREIS = 4169;
const LAST = 410;
/** Filternummern je Reihe; mehrere Nummern werden addiert */
const FILTER: Record<Exclude<Reihenname, "preis">, number[]> = {
  braun: [1223],
  stein: [4069],
  erdgas: [4071],
  sonst: [1227],
  kohle: [1223, 4069],
  gas: [4071, 1227],
  bio: [4066, 1226, 1228, 4070],
  windland: [4067],
  windsee: [1225],
  solar: [4068],
  last: [LAST],
  pump: [4387],
  p_alles: [122],
  p_solar: [125],
  p_land: [123],
  p_see: [3791],
  p_last: [411],
};
const NAMEN = Object.keys(FILTER) as (keyof typeof FILTER)[];
const PROGNOSE = NAMEN.filter((name) => name.startsWith("p_"));
const GEMESSEN = NAMEN.filter((name) => !name.startsWith("p_"));
/** Export und Import je Nachbarland */
const HANDEL: Record<Nachbar, [number, number]> = {
  NO: [4988, 4990],
  BE: [4992, 4994],
  LU: [4738, 4882],
  SE: [4742, 4886],
  CH: [4743, 4887],
  CZ: [4744, 4888],
  FR: [4737, 4881],
  NL: [4739, 4883],
  AT: [4740, 4884],
  PL: [4741, 4885],
  DK: [4736, 4880],
};
const ZONENERZEUGUNG = [4067, 4068, 1225, 1223, 4069, 4071, 4066, 1226];
/** Ohne Küste keine Windparks auf See, ohne Tagebau keine Braunkohle: Diese Reihen gibt es nicht. */
const GIBT_ES_NICHT: Partial<Record<Regelzone, number[]>> = { Amprion: [1225], TransnetBW: [1225, 1223] };

type Rohreihe = [zeit: number, wert: number | null][];

const wochen = () =>
  gemerkt("smard/wochen", seitRunde(), async () =>
    (await holeJson<{ timestamps: number[] }>(`${BASIS}/${PREIS}/${PREISGEBIET}/index_quarterhour.json`)).timestamps.slice(-4),
  );

/** Zur Zeitumstellung ist eine Woche eine Stunde kürzer */
const WOCHENENDE_AB = WOCHE - 2 * STUNDE;
/** Nur eine Woche mit Werten bis zum Schluss bleibt einen Tag im Vorrat. Bei Ausfällen reicht SMARD Werte nach, auch für die Vorwoche. */
export function wochenalter(reihe: Rohreihe, beginn: number): number {
  const letzter = reihe.at(-1);
  return letzter && letzter[1] !== null && letzter[0] >= beginn + WOCHENENDE_AB ? TAG : seitRunde();
}

function woche(filter: number, gebiet: string, beginn: number): Promise<Rohreihe> {
  const hoechstalter = (r: Rohreihe) => wochenalter(r, beginn);
  return gemerkt(`smard/${filter}/${gebiet}/${beginn}`, hoechstalter, async () => {
    try {
      return (await holeJson<{ series: Rohreihe }>(`${BASIS}/${filter}/${gebiet}/${filter}_${gebiet}_quarterhour_${beginn}.json`)).series;
    } catch (f) {
      if (f instanceof Abruffehler && f.status === 404) return []; // neue Woche, für diese Reihe noch keine Datei
      throw f;
    }
  });
}

/** @param frueher so viele Wochen mehr, als die Anzeige braucht */
async function reihe(filter: number, gebiet: string, frueher = 0): Promise<Werte> {
  const alle = await wochen();
  const erste = alle.findIndex((b) => b + WOCHE > Date.now() - ZURUECK - TAG / 2);
  const teile = await Promise.all(alle.slice(Math.max(0, erste - frueher)).map((b) => woche(filter, gebiet, b)));
  return new Map(teile.flat().filter((p): p is [number, number] => p[1] !== null));
}

/** Lädt gemessene Reihen. Hat eine davon noch gar keinen Wert, kommt für alle die Woche davor dazu: Dort stehen ihre letzten. */
async function gemessene(filter: number[], gebiet: string, jede: (laden: Promise<Werte>) => Promise<Werte> = (l) => l): Promise<Werte[]> {
  const werte = await Promise.all(filter.map((f) => jede(reihe(f, gebiet))));
  return werte.every((w) => w.size) ? werte : Promise.all(filter.map((f) => reihe(f, gebiet, 1)));
}

/**
 * Addiert Reihen im Raster. Fehlt mittendrin eine einzelne, zählt sie null; fehlen alle, bleibt die Lücke. Ist eine Reihe noch
 * nicht so weit wie die anderen, endet die Summe mit ihr: Ein Teil der Summe gälte sonst als letzter Messwert.
 */
export function addiere(reihen: Werte[], t0: number, n: number, faktor: number): Reihe {
  const bis = Math.min(...reihen.filter((r) => r.size).map(letzteZeit));
  return Array.from({ length: n }, (_, i) => {
    const t = t0 + i * VIERTEL;
    if (t > bis) return null;
    const werte = reihen.map((r) => r.get(t)).filter((v) => v !== undefined);
    return werte.length ? werte.reduce((a, b) => a + b, 0) * faktor : null;
  });
}

const MWH_IN_GW = 4 / 1000;
const EURO_JE_MWH_IN_CENT = 0.1;

/** @param fortschritt bekommt den geladenen Anteil von 0 bis 1 */
export async function ladeStrom(fortschritt: (anteil: number) => void = () => {}): Promise<Strom> {
  const messung = [...new Set([...GEMESSEN.flatMap((name) => FILTER[name]), ...Object.values(HANDEL).flat()])];
  const prognose = PROGNOSE.flatMap((name) => FILTER[name]);
  const nummern = [...messung, ...prognose];
  let fertig = 0;
  const zaehle = async (laden: Promise<Werte>) => {
    const werte = await laden;
    fortschritt(++fertig / (nummern.length + 1));
    return werte;
  };
  const [preise, gemessen, vorhergesagt] = await Promise.all([
    zaehle(reihe(PREIS, PREISGEBIET)),
    gemessene(messung, DE, zaehle),
    Promise.all(prognose.map((f) => zaehle(reihe(f, DE)))),
  ]);
  const werte = [...gemessen, ...vorhergesagt];
  const roh = new Map(nummern.map((f, i) => [f, werte[i]]));
  const uhr = Date.now();
  // ohne die Zonen bleibt der letzte Stand der Summe, mit seinem Alter
  const ersatz = await ersetze(roh, uhr).catch(() => new Map<number, Ersatz>());
  return raster(roh, preise, uhr, ersatz);
}

/** Prognose je gemessener Reihe, soweit SMARD eine hat */
const VORHERSAGE: Record<number, number> = { 4067: 123, 1225: 3791, 4068: 125, [LAST]: 411 };
/** Reihen der Erzeugung und des Verbrauchs; den Handel gibt es nicht je Zone */
const JE_ZONE = [...new Set([...GEMESSEN.filter((name) => name !== "pump").flatMap((name) => FILTER[name])])];

/** Hängt eine Deutschland-Summe, tritt die Summe der Regelzonen an ihre Stelle. Nur dann werden die Zonen geladen. */
async function ersetze(roh: Map<number, Werte>, uhr: number): Promise<Map<number, Ersatz>> {
  const haengend = JE_ZONE.filter((f) => haengt(roh.get(f)!, uhr));
  const ergebnis = new Map<number, Ersatz>();
  await Promise.all(
    haengend.map(async (f) => {
      const gebiete = REGELZONEN.filter((zone) => !GIBT_ES_NICHT[zone]?.includes(f));
      const zonen = gebiete.map(async (zone) => {
        const [gemessen, prognose] = await Promise.all([reihe(f, zone, 1), VORHERSAGE[f] ? reihe(VORHERSAGE[f], zone, 1) : undefined]);
        return { zone, gemessen, prognose };
      });
      const neu = setzeFort(roh.get(f)!, await Promise.all(zonen), uhr);
      if (!neu) return;
      roh.set(f, neu.werte);
      ergebnis.set(f, neu.ersatz);
    }),
  );
  return ergebnis;
}

/** Ordnet die Rohwerte in das gemeinsame Raster ein. */
export function raster(roh: Map<number, Werte>, preise: Werte, uhr: number, ersetzt: ReadonlyMap<number, Ersatz> = new Map()): Strom {
  if (![...roh.values()].some((r) => r.size)) throw new Error("SMARD liefert gerade keine Werte");
  const jetzt = Math.floor(uhr / VIERTEL) * VIERTEL;
  const t0 = jetzt - ZURUECK - VORLAUF;
  const ende = Math.max(jetzt + MINDESTENS_VORAUS, ...preise.keys());
  const n = Math.round((ende - t0) / VIERTEL) + 1;
  const aus = (filter: number[], faktor = MWH_IN_GW) =>
    addiere(
      filter.map((f) => roh.get(f)!),
      t0,
      n,
      faktor,
    );
  const reihen = Object.fromEntries(Object.entries(FILTER).map(([name, filter]) => [name, aus(filter)])) as Record<Reihenname, Reihe>;
  reihen.preis = addiere([preise], t0, n, EURO_JE_MWH_IN_CENT);
  const handel = Object.fromEntries(NACHBARN.map((l) => [l, aus(HANDEL[l])])) as Record<Nachbar, Reihe>;
  const ersatz: Strom["ersatz"] = {};
  for (const name of NAMEN) {
    const e = vereine(FILTER[name].map((f) => ersetzt.get(f)));
    if (e) ersatz[name] = { ...e, ab: (e.ab - t0) / VIERTEL };
  }
  return { t0, n, ab: VORLAUF / VIERTEL, jetzt: (jetzt - t0) / VIERTEL, reihen, ersatz, handel, zonen: {} };
}

/** Erzeugung minus Verbrauch je Regelzone, nur auf Wunsch geladen */
export async function ladeZonen(strom: Strom): Promise<Strom["zonen"]> {
  const zone = async (gebiet: Regelzone): Promise<[Regelzone, Reihe]> => {
    const [last, ...erzeugung] = await gemessene([LAST, ...ZONENERZEUGUNG.filter((f) => !GIBT_ES_NICHT[gebiet]?.includes(f))], gebiet);
    const e = addiere(erzeugung, strom.t0, strom.n, MWH_IN_GW);
    const l = addiere([last], strom.t0, strom.n, MWH_IN_GW);
    return [gebiet, e.map((v, i) => (v === null || l[i] === null ? null : v - l[i]))];
  };
  return Object.fromEntries(await Promise.all(REGELZONEN.map(zone)));
}
