/** Strommarktdaten der Bundesnetzagentur (SMARD.de, CC BY 4.0). Je Reihe und Woche eine Datei, Werte in MWh je Viertelstunde. */
import { Abruffehler, holeJson } from "../abruf";
import { gemerkt } from "../bestand";
import { seitRunde } from "../rechnung/takt";
import { VIERTEL, TAG } from "../rechnung/zeit";
import { NACHBARN, REGELZONEN, type Nachbar, type Regelzone, type Reihe, type Reihenname, type Strom } from "../typen";

const BASIS = "https://www.smard.de/app/chart_data";
const WOCHE = 7 * TAG;
const ZURUECK = TAG;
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
type Werte = Map<number, number>;

const wochen = () =>
  gemerkt("smard/wochen", seitRunde(), async () =>
    (await holeJson<{ timestamps: number[] }>(`${BASIS}/${PREIS}/${PREISGEBIET}/index_quarterhour.json`)).timestamps.slice(-4),
  );

function woche(filter: number, gebiet: string, beginn: number): Promise<Rohreihe> {
  const vorbei = beginn + WOCHE + TAG < Date.now();
  return gemerkt(`smard/${filter}/${gebiet}/${beginn}`, vorbei ? TAG : seitRunde(), async () => {
    try {
      return (await holeJson<{ series: Rohreihe }>(`${BASIS}/${filter}/${gebiet}/${filter}_${gebiet}_quarterhour_${beginn}.json`)).series;
    } catch (f) {
      if (f instanceof Abruffehler && f.status === 404) return []; // neue Woche, für diese Reihe noch keine Datei
      throw f;
    }
  });
}

async function reihe(filter: number, gebiet: string, ab: number): Promise<Werte> {
  const noetig = (await wochen()).filter((b) => b + WOCHE > ab);
  const teile = await Promise.all(noetig.map((b) => woche(filter, gebiet, b)));
  return new Map(teile.flat().filter((p): p is [number, number] => p[0] >= ab && p[1] !== null));
}

/** Addiert Reihen im Raster. Fehlt eine einzelne, zählt sie null; fehlen alle, bleibt die Lücke. */
export function addiere(reihen: Werte[], t0: number, n: number, faktor: number): Reihe {
  return Array.from({ length: n }, (_, i) => {
    const werte = reihen.map((r) => r.get(t0 + i * VIERTEL)).filter((v) => v !== undefined);
    return werte.length ? werte.reduce((a, b) => a + b, 0) * faktor : null;
  });
}

const MWH_IN_GW = 4 / 1000;
const EURO_JE_MWH_IN_CENT = 0.1;

/** @param fortschritt bekommt den geladenen Anteil von 0 bis 1 */
export async function ladeStrom(fortschritt: (anteil: number) => void = () => {}): Promise<Strom> {
  const ab = Date.now() - ZURUECK - TAG / 2;
  const nummern = [...new Set([...Object.values(FILTER).flat(), ...Object.values(HANDEL).flat()])];
  let fertig = 0;
  const zaehle = async (laden: Promise<Werte>) => {
    const werte = await laden;
    fortschritt(++fertig / (nummern.length + 1));
    return werte;
  };
  const [preise, ...werte] = await Promise.all([zaehle(reihe(PREIS, PREISGEBIET, ab)), ...nummern.map((f) => zaehle(reihe(f, DE, ab)))]);
  const roh = new Map(nummern.map((f, i) => [f, werte[i]]));
  return raster(roh, preise);
}

/** Ordnet die Rohwerte in das gemeinsame Raster ein. */
export function raster(roh: Map<number, Werte>, preise: Werte): Strom {
  const gemessen = [...roh.get(LAST)!.keys()];
  if (!gemessen.length) throw new Error("SMARD liefert gerade keinen Verbrauch");
  const jetzt = Math.max(...gemessen);
  const t0 = jetzt - ZURUECK;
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
  return { t0, n, jetzt: Math.round((jetzt - t0) / VIERTEL), reihen, handel, zonen: {} };
}

/** Erzeugung minus Verbrauch je Regelzone, nur auf Wunsch geladen */
export async function ladeZonen(strom: Strom): Promise<Strom["zonen"]> {
  const zone = async (gebiet: Regelzone): Promise<[Regelzone, Reihe]> => {
    const [last, ...erzeugung] = await Promise.all(
      [LAST, ...ZONENERZEUGUNG.filter((f) => !GIBT_ES_NICHT[gebiet]?.includes(f))].map((f) => reihe(f, gebiet, strom.t0)),
    );
    const e = addiere(erzeugung, strom.t0, strom.n, MWH_IN_GW);
    const l = addiere([last], strom.t0, strom.n, MWH_IN_GW);
    return [gebiet, e.map((v, i) => (v === null || l[i] === null ? null : v - l[i]))];
  };
  return Object.fromEntries(await Promise.all(REGELZONEN.map(zone)));
}
