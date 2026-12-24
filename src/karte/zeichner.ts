import type { Bauart, Thema } from "../typen";
import { FARBEN, type Leuchtart } from "./farben";
import { flaeche2d, type Stempel } from "./leinwand";
import { werkbild } from "./werkbild";
import { fluegelbild, turmbild, type Fluegelbild, type Turmbild } from "./windrad";

const HOECHSTE_DICHTE = 2;
export const bildpunktdichte = () => Math.min(devicePixelRatio || 1, HOECHSTE_DICHTE);

/** Hält alle vorgezeichneten Bilder für ein Farbschema bereit. Jedes entsteht erst, wenn es gebraucht wird. */
export class Zeichner {
  private readonly vorrat = new Map<string, unknown>();

  constructor(
    readonly thema: Thema,
    readonly dpr: number,
  ) {}

  private hole<T>(name: string, zeichne: () => T): T {
    if (!this.vorrat.has(name)) this.vorrat.set(name, zeichne());
    return this.vorrat.get(name) as T;
  }

  werk = (typ: Exclude<Bauart, "wind">, b: number): Stempel => this.hole(`w${typ}${b}`, () => werkbild(typ, b, this.thema, this.dpr));
  fluegel = (R: number): Fluegelbild => this.hole(`f${R}`, () => fluegelbild(R, this.thema, this.dpr));
  turm = (R: number, seite: number): Turmbild => this.hole(`t${R}/${seite}`, () => turmbild(R, seite, this.thema, this.dpr));

  /** weicher Lichtpunkt in der Farbe einer Art */
  licht = (art: Leuchtart): HTMLCanvasElement =>
    this.hole(`l${art}`, () => {
      const x = flaeche2d(64, 64);
      const rgb = FARBEN[this.thema][art].join(",");
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [stelle, deckung] of [[0, 0.95], [0.16, 0.55], [0.42, 0.16], [1, 0]]) g.addColorStop(stelle, `rgba(${rgb},${deckung})`); // prettier-ignore
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return x.canvas;
    });
}
