/** Regenradar des Deutschen Wetterdienstes, bereitgestellt von Bright Sky (CC BY 4.0). Nur geladen, wenn der Regen an ist. */
import { holeJson } from "../abruf";
import { gemerkt } from "../bestand";
import { DICHT_MS, seitRunde } from "../rechnung/takt";
import { iso, STUNDE, TAG, VIERTEL } from "../rechnung/zeit";
import type { Bildfolge, Wertbild } from "../typen";
import { RADARKASTEN, type Radarausschnitt } from "../rechnung/radarbild";
import type { Radarantwort, Radarauftrag } from "./radarwerk";

const BASIS = "https://api.brightsky.dev/radar?lat=51.2&lon=10.4&distance=450000&format=compressed";
/** Bright Sky hält die letzten sechs Stunden vor; davor zeigt die Karte den Regen aus der Vorhersage. */
const RUECKBLICK_H = 5;
/** so weit reicht die Vorschau des Radars */
const VORAUS_VIERTEL = 3;
/** Jüngere Bilder sind noch gerechnet und werden durch gemessene ersetzt. */
const GEMESSEN_AB_MS = VIERTEL;

interface Antwort {
  radar: { timestamp: string; precipitation_5: string }[];
  bbox: Radarausschnitt;
}

let werk: Worker | undefined;
let nummer = 0;
const offen = new Map<number, { fertig: (b: Wertbild) => void; fehler: (f: Error) => void }>();

/** Rechnet im Hintergrund, damit die Karte dabei flüssig bleibt. */
function rechne(auftrag: Omit<Radarauftrag, "nummer">): Promise<Wertbild> {
  werk ??= starte();
  return new Promise((fertig, fehler) => {
    offen.set(++nummer, { fertig, fehler });
    werk!.postMessage({ ...auftrag, nummer } satisfies Radarauftrag);
  });
}

function starte(): Worker {
  const w = new Worker(new URL("./radarwerk.ts", import.meta.url), { type: "module" });
  w.onmessage = ({ data }: MessageEvent<Radarantwort>) => {
    const o = offen.get(data.nummer);
    offen.delete(data.nummer);
    if ("bild" in data) o?.fertig(data.bild);
    else o?.fehler(new Error(data.fehler));
  };
  return w;
}

const umrechnen = (a: Antwort) =>
  Promise.all(a.radar.map((r) => rechne({ t: Date.parse(r.timestamp), daten: r.precipitation_5, ausschnitt: a.bbox })));

/** Im Raster der Stromwerte: zuletzt und voraus jede Viertelstunde, davor jede volle Stunde */
export function radarzeiten(jetzt: number): number[] {
  const viertel = Math.floor(jetzt / VIERTEL) * VIERTEL;
  const dicht = Array.from({ length: DICHT_MS / VIERTEL + 1 + VORAUS_VIERTEL }, (_, i) => viertel - DICHT_MS + i * VIERTEL);
  const stunde = Math.floor(jetzt / STUNDE) * STUNDE;
  const davor = Array.from({ length: RUECKBLICK_H }, (_, h) => stunde - (h + 1) * STUNDE).filter((t) => t < dicht[0]);
  return [...davor.reverse(), ...dicht];
}

function bilder(t: number): Promise<Wertbild[]> {
  const gemessen = Date.now() - t >= GEMESSEN_AB_MS;
  return gemerkt(`radar/${gemessen ? "" : "vorschau/"}${t}`, gemessen ? TAG : seitRunde(), async () => {
    const antwort = await holeJson<Antwort>(`${BASIS}&date=${iso(t)}&last_date=${iso(t)}`);
    if (!antwort.radar.length) throw new Error("zu diesem Zeitpunkt gibt es kein Radarbild"); // sonst bliebe die Lücke gemerkt
    return umrechnen(antwort);
  });
}

export async function ladeRadar(): Promise<Bildfolge> {
  const teile = await Promise.all(radarzeiten(Date.now()).map((t) => bilder(t).catch(() => [] as Wertbild[])));
  if (!teile.flat().length) throw new Error("Bright Sky liefert gerade keine Radarbilder");
  return { kasten: RADARKASTEN, bilder: teile.flat() };
}
