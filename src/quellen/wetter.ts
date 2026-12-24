/** Wettergitter aus Open-Meteo (CC BY 4.0). Der Ablauf auf GitHub baut es alle drei Stunden vor; bleibt das aus, fragt der Browser selbst. */
import { hole, holeJson } from "../abruf";
import { gemerkt } from "../bestand";
import { STUNDE } from "../rechnung/zeit";
import { baueGitter, fuegeZusammen, wetteradressen, type Ortswetter, type Wetterdatei } from "../rechnung/wettergitter";
import type { Wetter } from "../typen";

export const TAKT_MS = 60 * 60_000;
/** ab diesem Alter gilt das ausgelieferte Gitter als liegengeblieben */
const VERALTET_MS = 15 * STUNDE;

async function direkt(): Promise<Wetterdatei> {
  const teile = await Promise.all(wetteradressen().map((a) => holeJson<Ortswetter[]>(a)));
  return baueGitter(teile.flat(), Date.now());
}

async function ausgeliefert(): Promise<Wetterdatei | null> {
  try {
    return await hole(`${import.meta.env.BASE_URL}daten/wetter.json`, (a) => a.json() as Promise<Wetterdatei>);
  } catch {
    return null;
  }
}

export async function ladeWetter(): Promise<Wetter> {
  const datei = await ausgeliefert();
  if (datei && Date.now() - datei.stand < VERALTET_MS) return fuegeZusammen(datei);
  try {
    return fuegeZusammen(await gemerkt("wetter/direkt", 3 * STUNDE, direkt));
  } catch (f) {
    if (datei) return fuegeZusammen(datei);
    throw f;
  }
}
