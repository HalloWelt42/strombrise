/** Regenradar des Deutschen Wetterdienstes, bereitgestellt von Bright Sky (CC BY 4.0). Nur geladen, wenn der Regen an ist. */
import { holeJson } from "../abruf";
import { gemerkt } from "../bestand";
import { iso, STUNDE } from "../rechnung/zeit";
import type { Bildfolge, Wertbild } from "../typen";
import { RADARKASTEN, type Radarausschnitt } from "../rechnung/radarbild";
import type { Radarantwort, Radarauftrag } from "./radarwerk";

const BASIS = "https://api.brightsky.dev/radar?lat=51.2&lon=10.4&distance=450000&format=compressed";
export const TAKT_MS = 10 * 60_000;
const RUECKBLICK_H = 8;
/** von den Bildern im 5-Minuten-Schritt genügt jedes zweite */
const JEDES = 2;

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

const vorschau = () =>
  gemerkt("radar/vorschau", TAKT_MS, async () => {
    const a = await holeJson<Antwort>(BASIS);
    return umrechnen({ ...a, radar: a.radar.filter((_, i) => i % JEDES === 0) });
  });

const rueckblick = (t: number) =>
  gemerkt(`radar/${t}`, 24 * STUNDE, async () => umrechnen(await holeJson<Antwort>(`${BASIS}&date=${iso(t)}&last_date=${iso(t)}`)));

export async function ladeRadar(): Promise<Bildfolge> {
  const voll = Math.floor(Date.now() / STUNDE) * STUNDE;
  const zeiten = Array.from({ length: RUECKBLICK_H }, (_, h) => voll - (h + 1) * STUNDE);
  const [jetzt, ...frueher] = await Promise.all([vorschau(), ...zeiten.map((t) => rueckblick(t).catch(() => [] as Wertbild[]))]);
  const bilder = [...new Map([...frueher.flat(), ...jetzt].map((b) => [b.t, b])).values()].sort((a, b) => a.t - b.t);
  return { kasten: RADARKASTEN, bilder };
}
