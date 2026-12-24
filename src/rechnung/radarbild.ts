/** Rechnet ein Radarbild vom Gitter des Wetterdienstes in das der Karte um. */
import { breite, kasten, laenge, radarzelle } from "./projektion";

export type Radarausschnitt = [oben: number, links: number, unten: number, rechts: number];

export const RADARKASTEN = kasten(3.2, 46.8, 17.6, 55.1);
export const BREITE = 800;
export const HOEHE = Math.round((BREITE * (RADARKASTEN[3] - RADARKASTEN[1])) / (RADARKASTEN[2] - RADARKASTEN[0]));
/** Rohwerte sind 0,01 mm je 5 Minuten; darüber steht der Platzhalter für fehlende Messung */
const JE_STUNDE = 0.01 * 12;
const FEHLT_AB = 4000;

/** Regen in mm/h als Zahl von 0 bis 255, logarithmisch. Gegenstück: regenAus */
export const regenZu = (mm: number) => Math.min(255, Math.round(Math.log2(mm / 0.1 + 1) * 28));
export const regenAus = (wert: number) => (2 ** (wert / 28) - 1) * 0.1;

/** Für jeden Bildpunkt die Stelle im Radargitter; einmal gerechnet, für alle Bilder gleich */
let stellen: Float32Array | undefined;
function plan(): Float32Array {
  if (stellen) return stellen;
  const p = new Float32Array(BREITE * HOEHE * 2);
  const [x0, y0, x1, y1] = RADARKASTEN;
  for (let j = 0, k = 0; j < HOEHE; j++) {
    const lat = breite(y1 - ((j + 0.5) * (y1 - y0)) / HOEHE);
    for (let i = 0; i < BREITE; i++) {
      const [s, z] = radarzelle(laenge(x0 + ((i + 0.5) * (x1 - x0)) / BREITE), lat);
      p[k++] = s;
      p[k++] = z;
    }
  }
  return (stellen = p);
}

export function umrechnen(roh: Uint16Array, [oben, links, unten, rechts]: Radarausschnitt): Uint8Array<ArrayBuffer> {
  const spalten = rechts - links + 1;
  const zeilen = unten - oben + 1;
  const p = plan();
  const aus = new Uint8Array(BREITE * HOEHE);
  const wert = (z: number, s: number) => {
    const v = roh[z * spalten + s];
    return v > FEHLT_AB ? 0 : v;
  };
  for (let k = 0; k < aus.length; k++) {
    const s = p[k * 2] - links;
    const z = p[k * 2 + 1] - oben;
    if (!(s >= 0 && z >= 0 && s < spalten - 1 && z < zeilen - 1)) continue;
    const s0 = Math.floor(s);
    const z0 = Math.floor(z);
    const fs = s - s0;
    const fz = z - z0;
    const v = (wert(z0, s0) * (1 - fs) + wert(z0, s0 + 1) * fs) * (1 - fz) + (wert(z0 + 1, s0) * (1 - fs) + wert(z0 + 1, s0 + 1) * fs) * fz;
    if (v > 0) aus[k] = regenZu(v * JE_STUNDE);
  }
  return aus;
}
