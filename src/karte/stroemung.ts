/** Windströmung: Teilchen ziehen mit dem Wind und hinterlassen eine verblassende Spur. */
import { leere } from "./ansicht";
import { FARBEN } from "./farben";
import type { Szene } from "./szene";

const HOECHSTENS = 3200;
const FLAECHE_JE_TEILCHEN = 420;
/** Windtempo bis 6, bis 12 und darüber in m/s */
const STUFEN = [
  { bis: 6, deckung: 0.16, dicke: 0.9 },
  { bis: 12, deckung: 0.3, dicke: 1.1 },
  { bis: Infinity, deckung: 0.5, dicke: 1.4 },
];
const BLEIBT = { dunkel: 0.945, hell: 0.93 };
const WEG = 0.085;
const STANDBILD_SCHRITTE = 26;

type Teilchen = [x: number, y: number, rest: number];

export class Stroemung {
  private teilchen: Teilchen[] = [];
  private neueSpur = true;
  private zoom = 0;
  private standbild = "";

  constructor(
    private readonly x: CanvasRenderingContext2D,
    private readonly ruhig: boolean,
  ) {}

  /** Der Ausschnitt hat sich geändert, alte Spuren lägen falsch. */
  verwirf(): void {
    this.neueSpur = true;
  }

  zeichne(s: Szene, dt: number): void {
    if (!s.ebenen.has("stroemung") || !s.feld) {
      if (this.teilchen.length) leere(this.x);
      this.teilchen = [];
      return;
    }
    const { v } = s.ansicht;
    if (this.neueSpur) {
      leere(this.x);
      if (this.zoom !== v.k) this.teilchen = [];
      this.zoom = v.k;
      this.neueSpur = false;
    }
    if (!this.ruhig) return this.schritt(s, dt);
    const stand = [s.ms, v.k, v.x, v.y, s.thema].join();
    if (stand === this.standbild) return;
    this.standbild = stand;
    leere(this.x);
    for (let i = 0; i < STANDBILD_SCHRITTE; i++) this.schritt(s, 16);
  }

  private schritt(s: Szene, dt: number): void {
    const { x } = this;
    const { ansicht, ms } = s;
    const feld = s.feld!;
    const { k } = ansicht.v;
    const b = ansicht.breite / k;
    const h = ansicht.hoehe / k;
    const x0 = ansicht.v.x - b / 2;
    const y0 = ansicht.v.y - h / 2;
    const irgendwo = (rest: number): Teilchen => [x0 + Math.random() * b, y0 + Math.random() * h, rest];
    const anzahl = Math.min(HOECHSTENS, Math.round(((ansicht.breite * ansicht.hoehe) / FLAECHE_JE_TEILCHEN) * s.dichte));
    while (this.teilchen.length < anzahl) this.teilchen.push(irgendwo(Math.random() * 90));

    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = "destination-in";
    x.fillStyle = `rgba(0,0,0,${BLEIBT[s.thema]})`;
    x.fillRect(0, 0, x.canvas.width, x.canvas.height);
    x.globalCompositeOperation = "source-over";
    const spuren = STUFEN.map(() => new Path2D());
    const weite = ((WEG / k) * dt) / 16;
    this.teilchen.forEach((p, i) => {
      if (p[2]-- < 0 || p[0] < x0 || p[0] > x0 + b || p[1] < y0 || p[1] > y0 + h) {
        this.teilchen[i] = irgendwo(40 + Math.random() * 70);
        return;
      }
      const u = feld.wert("u", p[0], p[1], ms);
      const w = feld.wert("v", p[0], p[1], ms);
      const tempo = Math.hypot(u, w);
      const spur = spuren[STUFEN.findIndex((q) => tempo < q.bis)];
      spur.moveTo(ansicht.sx(p[0]), ansicht.sy(p[1]));
      p[0] += u * weite;
      p[1] += w * weite;
      spur.lineTo(ansicht.sx(p[0]), ansicht.sy(p[1]));
    });
    STUFEN.forEach(({ deckung, dicke }, i) => {
      x.strokeStyle = `rgba(${FARBEN[s.thema].stroemung},${deckung})`;
      x.lineWidth = dicke;
      x.stroke(spuren[i]);
    });
  }
}
