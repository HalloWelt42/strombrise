/** Wetterschicht: Farbkarten, Regelzonen, Wolken, Regen, Blitze und darüber die Landesgrenzen. */
import { farbe, FARBEN, SKALEN, type RGB } from "./farben";
import { regenAus } from "../rechnung/radarbild";
import { klemme, misch } from "../rechnung/zahlen";
import { zonenwert } from "../rechnung/strom";
import { REGELZONEN, type Bildfolge, type Feldname, type Flaeche, type Thema, type Wertbild } from "../typen";
import type { Wetterfeld } from "../rechnung/wetterfeld";
import { leere } from "./ansicht";
import type { Grundriss } from "./grund";
import { flaeche2d } from "./leinwand";
import type { Szene } from "./szene";

type RGBA = [r: number, g: number, b: number, deckung: number];
type Faerbung = (wert: number) => RGBA;

/** So lange blendet eine Bildfolge an ihren Enden in das Wettergitter über. */
const AUSLAUF_MS = 90 * 60_000;
const BLITZ_GILT_MS = 10 * 60_000;
const WEICHER_RAND = 0.1;
const GITTERBILD = 150;
const GEFAERBTE_BILDER = 6;

/** Randabstand 0 bis 1 in eine weiche Deckung */
const weich = (r: number) => (r >= 1 ? 1 : r * r * (3 - 2 * r));
const randabstand = (i: number, j: number, b: number, h: number) => Math.min(i / b, 1 - i / b, j / h, 1 - j / h) / WEICHER_RAND;

const FLAECHEN: Record<Flaeche, (f: Wetterfeld, x: number, y: number, ms: number) => number> = {
  temperatur: (f, x, y, ms) => f.wert("t", x, y, ms),
  sonne: (f, x, y, ms) => f.wert("s", x, y, ms),
  staerke: (f, x, y, ms) => f.wind(x, y, ms),
  pollen: (f, x, y, ms) => f.wert("p", x, y, ms),
};
const FLAECHENFELD: Record<Flaeche, Feldname> = { temperatur: "t", sonne: "s", staerke: "u", pollen: "p" };

export class Wetterbild {
  private readonly gefaerbt = new Map<string, HTMLCanvasElement>();
  private readonly gitterbilder = new Map<string, HTMLCanvasElement>();
  private readonly blitzorte = new WeakMap<Wertbild, [number, number, number][]>();

  constructor(
    private readonly x: CanvasRenderingContext2D,
    private readonly grundriss: Grundriss,
  ) {}

  zeichne(s: Szene): void {
    const { x } = this;
    const { ebenen, ansicht, feld, thema } = s;
    const hell = thema === "hell";
    leere(x);
    ansicht.schirm(x);
    if (feld && s.flaeche && feld.hat(FLAECHENFELD[s.flaeche])) {
      const { flaeche } = s;
      this.gitter(s, feld, flaeche, hell ? 0.62 : 0.58, (wx, wy) => FLAECHEN[flaeche](feld, wx, wy, s.ms), (v) => [...farbe(flaeche, v), flaeche === "pollen" ? klemme(v / 8, 0, 1) * 255 : 255]); // prettier-ignore
    }
    if (ebenen.has("zonen")) this.zonen(s);
    if (ebenen.has("wolken")) this.wolken(s);
    if (ebenen.has("regen")) this.regen(s);
    if (ebenen.has("blitze")) this.blitze(s);
    this.grenzen(s);
  }

  private zonen(s: Szene): void {
    const { x } = this;
    if (!s.strom) return;
    s.ansicht.welt(x);
    for (const zone of REGELZONEN) {
      const w = zonenwert(s.strom, zone, s.zeit);
      if (w === null) continue;
      const deckung = klemme(Math.abs(w) / 18, 0.08, 1) * 0.5;
      x.fillStyle = w > 0 ? `rgba(63,150,240,${deckung})` : `rgba(240,120,70,${deckung})`;
      x.fill(this.grundriss.zonen[zone]);
    }
    s.ansicht.schirm(x);
  }

  private wolken(s: Szene): void {
    const hell = s.thema === "hell";
    const ton = FARBEN[s.thema].wolke;
    const da = this.folge(s, "wolken", s.bilder.wolken, (v) => [...ton, weich(klemme((v - 122) / 92, 0, 1)) * (hell ? 140 : 150)]);
    const { feld } = s;
    if (da < 1 && feld)
      this.gitter(s, feld, "wolken", 1 - da, (wx, wy) => feld.wert("w", wx, wy, s.ms), (v) => [...ton, klemme((v - 30) / 70, 0, 1) ** 2.2 * (hell ? 85 : 70)], true); // prettier-ignore
  }

  private regen(s: Szene): void {
    const deckung = (mm: number, ab: number, grund: number) => (mm < ab ? 0 : klemme(grund + Math.log2(mm / ab) * 0.13, 0, 0.9) * 255);
    const da = this.folge(s, "regen", s.bilder.regen, (v) => {
      const mm = regenAus(v);
      return [...farbe("regen", mm), deckung(mm, 0.08, 0.35)];
    });
    const { feld } = s;
    if (da < 1 && feld) this.gitter(s, feld, "regen", 1 - da, (wx, wy) => feld.wert("n", wx, wy, s.ms), (v) => [...farbe("regen", v), deckung(v, 0.05, 0.25)], true); // prettier-ignore
  }

  private blitze(s: Szene): void {
    const bild = blitzbildZu(s.bilder.blitze, s.ms);
    if (!bild) return;
    const { x } = this;
    const { ansicht } = s;
    const [x0, y0, x1, y1] = s.bilder.blitze!.kasten;
    const licht = s.zeichner.licht("blitz");
    x.globalCompositeOperation = s.thema === "hell" ? "multiply" : "lighter";
    for (const [i, j, staerke] of this.orte(bild)) {
      const px = ansicht.sx(x0 + (i / bild.breite) * (x1 - x0));
      const py = ansicht.sy(y1 - (j / bild.hoehe) * (y1 - y0));
      const r = 9 + staerke * 7;
      if (ansicht.imBild(px, py, r)) x.drawImage(licht, px - r, py - r, r * 2, r * 2);
    }
    x.globalCompositeOperation = "source-over";
  }

  /** Fasst benachbarte Bildpunkte zu einem Blitzort zusammen. */
  private orte(bild: Wertbild): [number, number, number][] {
    let orte = this.blitzorte.get(bild);
    if (!orte) {
      const zellen = new Map<number, [number, number, number]>();
      const ZELLE = 4;
      bild.werte.forEach((w, p) => {
        if (!w) return;
        const i = p % bild.breite;
        const j = Math.floor(p / bild.breite);
        const name = Math.floor(j / ZELLE) * bild.breite + Math.floor(i / ZELLE);
        const z = zellen.get(name);
        if (z) z[2] = Math.min(1, z[2] + 0.15);
        else zellen.set(name, [i, j, 0.15]);
      });
      this.blitzorte.set(bild, (orte = [...zellen.values()]));
    }
    return orte;
  }

  private grenzen(s: Szene): void {
    const { x, grundriss } = this;
    const { k } = s.ansicht.v;
    const f = FARBEN[s.thema];
    s.ansicht.welt(x);
    x.lineJoin = "round";
    x.lineWidth = 0.7 / k;
    x.strokeStyle = f.bund;
    x.stroke(grundriss.bundeslaender);
    x.lineWidth = 1.5 / k;
    x.strokeStyle = f.innenrand;
    x.stroke(grundriss.umriss);
  }

  /** Zeichnet die Bildfolge zum Zeitpunkt der Szene, weich zwischen zwei Bildern. Liefert, wie weit sie ihn abdeckt (0 bis 1). */
  private folge(s: Szene, name: string, folge: Bildfolge | undefined, faerbung: Faerbung): number {
    if (!folge) return 0;
    const { bilder, kasten } = folge;
    let i = 0;
    while (i < bilder.length - 1 && bilder[i + 1].t <= s.ms) i++;
    const a = bilder[i];
    const b = bilder[Math.min(i + 1, bilder.length - 1)];
    const daneben = Math.max(a.t - s.ms, s.ms - b.t, 0);
    const da = klemme(1 - daneben / AUSLAUF_MS, 0, 1);
    if (!da) return 0;
    const t = a === b ? 0 : klemme((s.ms - a.t) / (b.t - a.t), 0, 1);
    if (t < 1) this.bild(s, this.faerbe(a, name, s.thema, faerbung), kasten, da * (1 - t));
    if (t > 0) this.bild(s, this.faerbe(b, name, s.thema, faerbung), kasten, da * t);
    return da;
  }

  private bild(s: Szene, c: HTMLCanvasElement, [x0, y0, x1, y1]: readonly [number, number, number, number], deckung: number): void {
    const { x } = this;
    const { ansicht } = s;
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = "high";
    x.globalAlpha = deckung;
    x.drawImage(c, ansicht.sx(x0), ansicht.sy(y1), (x1 - x0) * ansicht.v.k, (y1 - y0) * ansicht.v.k);
    x.globalAlpha = 1;
  }

  private faerbe(b: Wertbild, name: string, thema: Thema, faerbung: Faerbung): HTMLCanvasElement {
    return behalte(this.gefaerbt, `${name}/${b.t}/${thema}`, () => {
      const tafel = new Uint8ClampedArray(1024);
      for (let v = 0; v < 256; v++) tafel.set(faerbung(v), v * 4);
      const x = flaeche2d(b.breite, b.hoehe);
      const d = x.createImageData(b.breite, b.hoehe);
      const farben = new Uint32Array(tafel.buffer);
      const ziel = new Uint32Array(d.data.buffer);
      for (let i = 0; i < ziel.length; i++) ziel[i] = farben[b.werte[i]];
      this.rand(d);
      x.putImageData(d, 0, 0);
      return x.canvas;
    });
  }

  /** Lässt das Bild an den Kanten auslaufen, damit keine harte Linie steht. */
  private rand({ data, width: b, height: h }: ImageData): void {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < b; i++) {
        const r = randabstand(i, j, b, h);
        if (r < 1) data[(j * b + i) * 4 + 3] *= weich(r);
        else i = Math.max(i, Math.floor(b * (1 - WEICHER_RAND)) - 1);
      }
  }

  /** Farbfläche aus dem Wettergitter. Sie hängt nicht vom Ausschnitt ab und bleibt beim Schieben und Zoomen dieselbe. */
  private gitter(
    s: Szene,
    feld: Wetterfeld,
    name: string,
    deckung: number,
    wert: (x: number, y: number) => number,
    faerbung: Faerbung,
    unscharf = false,
  ): void {
    const { gx, gy } = feld;
    const x0 = gx[0], x1 = gx[gx.length - 1], y0 = gy[0], y1 = gy[gy.length - 1]; // prettier-ignore
    const minute = Math.round(s.ms / 60_000);
    const c = behalte(this.gitterbilder, `${name}/${minute}/${s.thema}`, () => {
      const n = GITTERBILD;
      const x = flaeche2d(n, n);
      const d = x.createImageData(n, n);
      for (let j = 0, p = 0; j < n; j++)
        for (let i = 0; i < n; i++, p += 4) {
          const q = faerbung(wert(misch(x0, x1, (i + 0.5) / n), misch(y1, y0, (j + 0.5) / n)));
          d.data.set([q[0], q[1], q[2], q[3] * weich(randabstand(i, j, n, n))], p);
        }
      x.putImageData(d, 0, 0);
      return x.canvas;
    });
    if (unscharf) this.x.filter = `blur(${Math.min(60, (gx[1] - gx[0]) * s.ansicht.v.k * 0.3)}px)`;
    this.bild(s, c, [x0, y0, x1, y1], deckung);
    this.x.filter = "none";
  }
}

/** Kleiner Vorrat: Das am längsten ungenutzte Bild geht zuerst. */
function behalte(vorrat: Map<string, HTMLCanvasElement>, name: string, zeichne: () => HTMLCanvasElement): HTMLCanvasElement {
  const c = vorrat.get(name) ?? zeichne();
  vorrat.delete(name);
  vorrat.set(name, c);
  if (vorrat.size > GEFAERBTE_BILDER) vorrat.delete(vorrat.keys().next().value!);
  return c;
}

/** Das Blitzbild, das zu einem Zeitpunkt gilt; null, wenn es für ihn keines gibt */
export function blitzbildZu(folge: Bildfolge | undefined, ms: number): Wertbild | null {
  if (!folge) return null;
  const naechstes = folge.bilder.reduce((a, b) => (Math.abs(b.t - ms) < Math.abs(a.t - ms) ? b : a));
  return Math.abs(naechstes.t - ms) <= BLITZ_GILT_MS ? naechstes : null;
}

export const skalaZu = (name: Flaeche | "regen") => SKALEN[name];
export type { RGB };
