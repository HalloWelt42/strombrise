import { FARBEN } from "./farben";
import type { Grenzen, Regelzone, Ring } from "../typen";
import type { Szene } from "./szene";

function pfad(ringe: Ring[]): Path2D {
  const p = new Path2D();
  for (const r of ringe) {
    p.moveTo(r[0], r[1]);
    for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], r[i + 1]);
    p.closePath();
  }
  return p;
}

/** Grenzen als fertige Pfade in Karteneinheiten */
export class Grundriss {
  readonly laender: Path2D;
  readonly bundeslaender: Path2D;
  readonly umriss: Path2D;
  readonly zonen: Record<Regelzone, Path2D>;

  constructor(g: Grenzen) {
    this.laender = pfad(Object.values(g.laender).flat());
    this.bundeslaender = pfad(Object.values(g.bundeslaender).flatMap((b) => b[1]));
    this.umriss = pfad(g.laender.DE);
    this.zonen = Object.fromEntries(Object.entries(g.zonen).map(([name, ringe]) => [name, pfad(ringe)])) as Record<Regelzone, Path2D>;
  }
}

/** Meer, Nachbarländer und Deutschland, das leicht über der Karte schwebt */
export function zeichneGrund(x: CanvasRenderingContext2D, g: Grundriss, s: Szene): void {
  const f = FARBEN[s.thema];
  const { ansicht } = s;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = f.meer;
  x.fillRect(0, 0, x.canvas.width, x.canvas.height);
  ansicht.welt(x);
  x.lineJoin = "round";
  x.fillStyle = f.land;
  x.fill(g.laender);
  x.lineWidth = 0.8 / ansicht.v.k;
  x.strokeStyle = f.landlinie;
  x.stroke(g.laender);
  x.fillStyle = f.innen;
  x.save();
  x.shadowColor = f.schatten;
  x.shadowBlur = 26 * ansicht.dpr;
  x.shadowOffsetY = 5 * ansicht.dpr;
  x.fill(g.umriss);
  x.restore();
  x.fill(g.umriss);
}
