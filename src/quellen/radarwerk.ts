/** Hintergrundarbeiter: entpackt ein Radarbild und rechnet es in das Gitter der Karte um. */
import { BREITE, HOEHE, umrechnen, type Radarausschnitt } from "../rechnung/radarbild";
import type { Wertbild } from "../typen";

export interface Radarauftrag {
  nummer: number;
  t: number;
  daten: string;
  ausschnitt: Radarausschnitt;
}
export type Radarantwort = { nummer: number; bild: Wertbild } | { nummer: number; fehler: string };

async function entpacke(daten: string): Promise<Uint16Array> {
  const bytes = Uint8Array.from(atob(daten), (z) => z.charCodeAt(0));
  const strom = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint16Array(await new Response(strom).arrayBuffer());
}

const melde = (antwort: Radarantwort) => self.postMessage(antwort);

self.onmessage = async ({ data }: MessageEvent<Radarauftrag>) => {
  try {
    const werte = umrechnen(await entpacke(data.daten), data.ausschnitt);
    melde({ nummer: data.nummer, bild: { t: data.t, breite: BREITE, hoehe: HOEHE, werte } });
  } catch (f) {
    melde({ nummer: data.nummer, fehler: String(f) });
  }
};
