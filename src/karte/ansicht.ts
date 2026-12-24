import { kart } from "../rechnung/projektion";
import { klemme, misch } from "../rechnung/zahlen";

export interface Ausschnitt {
  x: number;
  y: number;
  /** Bildpunkte je Karteneinheit */
  k: number;
}
export interface Rand {
  l: number;
  r: number;
  o: number;
  u: number;
}

const FAHRT_MS = 520;
const WEITESTES = 0.55;
const NAECHSTES = 7;
const LAND = [...kart(5.6, 46.75), ...kart(15.3, 55.9)];

/** Ausschnitt der Karte: Lage, Zoom und weiche Fahrten. Rechnet zwischen Karteneinheiten und Bildpunkten um. */
export class Ansicht {
  breite = 0;
  hoehe = 0;
  dpr = 1;
  v: Ausschnitt = { x: 0, y: 0, k: 1 };
  /** Zoom, bei dem das ganze Land in den freien Bereich passt */
  k0 = 1;
  /** Bereich, den Fenster verdecken */
  rand: Rand = { l: 0, r: 0, o: 0, u: 0 };
  /** Solange niemand die Karte bewegt hat, bleibt das ganze Land im Bild. */
  anfang = true;
  private fahrt: { von: Ausschnitt; nach: Ausschnitt; ab: number } | null = null;

  constructor(
    private readonly ruhig: boolean,
    private readonly neu: () => void,
  ) {}

  setzeGroesse(breite: number, hoehe: number, dpr: number): void {
    Object.assign(this, { breite, hoehe, dpr });
    if (this.anfang) this.ganz(false);
    else this.neu();
  }

  setzeRand(rand: Rand, weich: boolean): void {
    this.rand = rand;
    if (this.breite && this.anfang) this.ganz(weich);
  }

  /** Zoomstufe über der Ansicht des ganzen Landes, je Verdopplung eins */
  get stufe(): number {
    return Math.log2(this.v.k / this.k0);
  }

  ganz(weich = true): void {
    const [x0, y0, x1, y1] = LAND;
    const { l, r, o, u } = this.rand;
    const k = Math.min((this.breite - l - r) / (x1 - x0), (this.hoehe - o - u) / (y1 - y0)) * 0.97;
    this.k0 = k;
    this.fahre({ x: (x0 + x1) / 2 - (l - r) / 2 / k, y: (y0 + y1) / 2 + (o - u) / 2 / k, k }, weich);
    this.anfang = true;
  }

  fahre(nach: Ausschnitt, weich: boolean): void {
    this.anfang = false;
    if (weich && !this.ruhig) {
      this.fahrt = { von: { ...this.v }, nach, ab: performance.now() };
      return;
    }
    this.v = { ...nach };
    this.fahrt = null;
    this.neu();
  }

  /** Zoomt um einen Bildpunkt, ohne Angabe um die Mitte des freien Bereichs. */
  zoome(
    faktor: number,
    weich = false,
    px = (this.breite + this.rand.l - this.rand.r) / 2,
    py = (this.hoehe + this.rand.o - this.rand.u) / 2,
  ): void {
    const b = this.fahrt?.nach ?? this.v;
    const k = klemme(b.k * faktor, this.k0 * WEITESTES, NAECHSTES);
    const dx = px - this.breite / 2;
    const dy = py - this.hoehe / 2;
    this.fahre({ x: b.x + dx / b.k - dx / k, y: b.y - dy / b.k + dy / k, k }, weich);
  }

  /** Bringt einen Ort in die Mitte des freien Bereichs. */
  zu(x: number, y: number, k = this.v.k): void {
    const { l, r, o, u } = this.rand;
    this.fahre({ x: x - (l - r) / 2 / k, y: y + (o - u) / 2 / k, k }, true);
  }

  /** Rückt einen Ort nur dann in die Mitte des freien Bereichs, wenn ihn etwas verdeckt. */
  holeHervor(x: number, y: number, { l, r, o, u }: Rand): void {
    const [a, b] = [this.sx(x), this.sy(y)];
    if (a > l && a < this.breite - r && b > o && b < this.hoehe - u) return;
    const { k } = this.v;
    this.fahre({ x: x - (l - r) / 2 / k, y: y + (o - u) / 2 / k, k }, true);
  }

  schiebe(dx: number, dy: number): void {
    this.fahre({ x: this.v.x - dx / this.v.k, y: this.v.y + dy / this.v.k, k: this.v.k }, false);
  }

  /** Führt eine laufende Fahrt einen Schritt weiter. */
  takt(): void {
    if (!this.fahrt) return;
    const { von, nach, ab } = this.fahrt;
    const p = klemme((performance.now() - ab) / FAHRT_MS, 0, 1);
    const e = 1 - (1 - p) ** 3;
    this.v = { k: Math.exp(misch(Math.log(von.k), Math.log(nach.k), e)), x: misch(von.x, nach.x, e), y: misch(von.y, nach.y, e) };
    if (p >= 1) this.fahrt = null;
    this.neu();
  }

  sx = (x: number) => (x - this.v.x) * this.v.k + this.breite / 2;
  sy = (y: number) => this.hoehe / 2 - (y - this.v.y) * this.v.k;
  imBild = (sx: number, sy: number, rand: number) => sx > -rand && sy > -rand && sx < this.breite + rand && sy < this.hoehe + rand;

  /** Zeichenfläche in Karteneinheiten */
  welt(x: CanvasRenderingContext2D): void {
    const k = this.v.k * this.dpr;
    x.setTransform(k, 0, 0, -k, (this.breite / 2 - this.v.x * this.v.k) * this.dpr, (this.hoehe / 2 + this.v.y * this.v.k) * this.dpr);
  }
  /** Zeichenfläche in Bildpunkten der Seite */
  schirm(x: CanvasRenderingContext2D): void {
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }
}

export function leere(x: CanvasRenderingContext2D): void {
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, x.canvas.width, x.canvas.height);
}
