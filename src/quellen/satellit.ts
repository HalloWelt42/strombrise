/**
 * Wolken und Blitze vom Satelliten Meteosat (EUMETSAT, Kartendienst EUMETView).
 *
 * Bilder des Instruments FCI sind mit Namensnennung für jeden Zweck frei, sobald sie eine Stunde alt sind; jüngere brauchen
 * eine Lizenz. MINDESTALTER hält das ein. Für die letzte Stunde und die Vorschau zeichnet die Karte die Bewölkung aus dem
 * Wettergitter. Blitze gehören zu den freien Kerndaten (CC BY 4.0) und kommen ohne Wartezeit.
 */
import { hole } from "../abruf";
import { gemerkt } from "../bestand";
import { inMetern, kasten } from "../rechnung/projektion";
import { iso, STUNDE } from "../rechnung/zeit";
import type { Bildfolge, Kasten, Wertbild } from "../typen";

const DIENST = "https://view.eumetsat.int/geoserver/wms?service=WMS&version=1.3.0&request=GetMap&styles=&crs=EPSG:3857";
const EUROPA: Kasten = kasten(-9, 42.5, 28.5, 59.5);
const BREITE = 1200;
const HOEHE = Math.round((BREITE * (EUROPA[3] - EUROPA[1])) / (EUROPA[2] - EUROPA[0]));

export const TAKT_WOLKEN_MS = 20 * 60_000;
export const TAKT_BLITZE_MS = 10 * 60_000;
export const MINDESTALTER_MS = STUNDE;
const WOLKEN_RUECKBLICK_H = 12;
const WOLKEN_SCHRITT_H = 2;
const BLITZE_SCHRITT = 10 * 60_000;
const BLITZE_BILDER = 7;

const MIN_BLITZ_DECKUNG = 40;

type Lesart = (r: number, g: number, b: number, deckung: number) => number;
const helligkeit: Lesart = (r, g, b) => (r + g + b) / 3;
const deckkraft: Lesart = (_r, _g, _b, a) => (a >= MIN_BLITZ_DECKUNG ? a : 0);

async function bild(ebene: string, format: string, t: number, lesart: Lesart): Promise<Wertbild> {
  const adresse = `${DIENST}&layers=${ebene}&format=${format}&transparent=${format === "image/png"}&width=${BREITE}&height=${HOEHE}&bbox=${inMetern(EUROPA)}&time=${iso(t)}`;
  const blob = await hole(adresse, async (a) => {
    if (!a.headers.get("content-type")?.startsWith("image/")) throw new Error("Der Kartendienst liefert kein Bild");
    return a.blob();
  });
  const b = await createImageBitmap(blob);
  const flaeche = Object.assign(document.createElement("canvas"), { width: BREITE, height: HOEHE }).getContext("2d", {
    willReadFrequently: true,
  })!;
  flaeche.drawImage(b, 0, 0);
  b.close();
  const p = flaeche.getImageData(0, 0, BREITE, HOEHE).data;
  const werte = new Uint8Array(BREITE * HOEHE);
  for (let i = 0; i < werte.length; i++) werte[i] = lesart(p[i * 4], p[i * 4 + 1], p[i * 4 + 2], p[i * 4 + 3]);
  return { t, breite: BREITE, hoehe: HOEHE, werte };
}

async function folge(name: string, zeiten: number[], holen: (t: number) => Promise<Wertbild>): Promise<Bildfolge> {
  const ergebnis = await Promise.allSettled(zeiten.map((t) => gemerkt(`${name}/${t}`, 48 * STUNDE, () => holen(t))));
  const bilder = ergebnis.flatMap((e) => (e.status === "fulfilled" ? [e.value] : [])).sort((a, b) => a.t - b.t);
  if (!bilder.length) throw new Error("EUMETView liefert gerade keine Bilder");
  return { kasten: EUROPA, bilder };
}

/** Zeitpunkte der Wolkenbilder: das jüngste erlaubte, davor volle Stunden */
export function wolkenzeiten(jetzt: number): number[] {
  const juengstes = Math.floor((jetzt - MINDESTALTER_MS) / BLITZE_SCHRITT) * BLITZE_SCHRITT - BLITZE_SCHRITT;
  const voll = Math.floor(juengstes / STUNDE) * STUNDE;
  const frueher = Array.from({ length: WOLKEN_RUECKBLICK_H / WOLKEN_SCHRITT_H + 1 }, (_, i) => voll - i * WOLKEN_SCHRITT_H * STUNDE);
  return [...new Set([juengstes, ...frueher])];
}

export const ladeWolken = () => folge("wolken", wolkenzeiten(Date.now()), (t) => bild("mtg_fd:ir105_hrfi", "image/jpeg", t, helligkeit));

export function ladeBlitze(): Promise<Bildfolge> {
  const juengstes = Math.floor((Date.now() - BLITZE_SCHRITT) / BLITZE_SCHRITT) * BLITZE_SCHRITT;
  const zeiten = Array.from({ length: BLITZE_BILDER }, (_, i) => juengstes - i * BLITZE_SCHRITT);
  return folge("blitze", zeiten, (t) => bild("mtg_fd:li_afa", "image/png", t, deckkraft));
}
