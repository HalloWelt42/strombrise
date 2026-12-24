/** Kleine Zeichnungen der Kraftwerke für Karte, Legende und Technikseite, in einem Raster von 32 mal 32 Einheiten. */
import type { Bauart, Thema } from "../typen";
import { FARBEN, type RGB } from "./farben";
import { flaeche2d, type Stempel } from "./leinwand";

type Punkt = [number, number];
type Fuellung = string | CanvasGradient;

const KLASSE: Partial<Record<Bauart, "gas" | "bio">> = { oel: "gas", muell: "gas", wasser: "bio" };

/** Zeichnet ein Kraftwerk in der Breite b (Bildpunkte). Solar kommt nur in Legende und Technik vor. */
export function werkbild(typ: Exclude<Bauart, "wind">, b: number, thema: Thema, dpr: number): Stempel {
  const hell = thema === "hell",
    d = dpr,
    e = b / 32,
    rand = 6,
    w = b * 1.1 + rand * 2,
    h = b + rand * 2,
    fuss = h - rand,
    x = flaeche2d(w * d, h * d),
    c = x.canvas;
  const klasse = KLASSE[typ] ?? (typ as "kohle" | "gas" | "bio" | "solar"),
    [r, g, bl] = FARBEN[thema][klasse],
    ton = (m: number, z: RGB) => `rgb(${[r, g, bl].map((v, i) => Math.round(v * (1 - m) + z[i] * m))})`,
    weiss: RGB = [255, 255, 255],
    nacht: RGB = [14, 24, 38],
    fein = b >= 26;
  x.setTransform(d * e, 0, 0, d * e, (w / 2) * d, fuss * d);
  x.lineJoin = x.lineCap = "round";
  const verlauf = (a: number, z: number, f1: string, f2: string, f3: string) => {
      const q = x.createLinearGradient(a, 0, z, 0);
      q.addColorStop(0, f1);
      q.addColorStop(0.4, f2);
      q.addColorStop(1, f3);
      return q;
    },
    hellteil = (a: number, z: number) => verlauf(a, z, "#ffffff", ton(0.8, weiss), ton(0.25, [120, 134, 150])),
    farbteil = (a: number, z: number) => verlauf(a, z, ton(0.45, weiss), ton(0.08, weiss), ton(0.4, nacht)),
    dunkelteil = (a: number, z: number) => verlauf(a, z, ton(0.1, weiss), ton(0.22, nacht), ton(0.55, nacht));
  const weg = (...q: Punkt[]) => {
      const p = new Path2D();
      q.forEach(([a, y], i) => (i ? p.lineTo(a, -y) : p.moveTo(a, -y)));
      p.closePath();
      return p;
    },
    kasten = (a: number, y: number, br: number, ho: number) => weg([a, y], [a + br, y], [a + br, y + ho], [a, y + ho]);
  const kuehlturm = (m: number, u: number, o: number, ho: number) => {
      const p = new Path2D(),
        t = o * 0.86;
      p.moveTo(m - u, 0);
      p.bezierCurveTo(m - t, -ho * 0.45, m - t, -ho * 0.7, m - o, -ho);
      p.lineTo(m + o, -ho);
      p.bezierCurveTo(m + t, -ho * 0.7, m + t, -ho * 0.45, m + u, 0);
      p.closePath();
      return p;
    },
    kuppel = (m: number, ra: number, wand: number, ho: number) => {
      const p = new Path2D();
      p.moveTo(m - ra, 0);
      p.lineTo(m - ra, -wand);
      p.quadraticCurveTo(m - ra * 0.7, -wand - ho, m, -wand - ho);
      p.quadraticCurveTo(m + ra * 0.7, -wand - ho, m + ra, -wand);
      p.lineTo(m + ra, 0);
      p.closePath();
      return p;
    },
    schlot = (m: number, u: number, o: number, y: number, ho: number) => weg([m - u, y], [m + u, y], [m + o, y + ho], [m - o, y + ho]);
  const teile: [Path2D, Fuellung][] = [];
  /* [Form, Füllung], von hinten nach vorn */ const extra: [Path2D, Fuellung][] = [];
  const ring = (m: number, hw: number, y: number, ho: number) => extra.push([kasten(m - hw, y, hw * 2, ho), "#d8332c"]);
  if (typ === "kohle") {
    teile.push(
      [schlot(13, 1.5, 1, 0, 30), hellteil(11.5, 14.5)],
      [kuehlturm(-1, 6, 3.9, 20), dunkelteil(-7, 5)],
      [kuehlturm(-9, 7, 4.6, 24), farbteil(-16, -2)],
      [weg([3, 0], [16, 0], [16, 9], [11, 9], [11, 14], [3, 14]), hellteil(3, 16)],
    );
    ring(13, 1.2, 25.5, 2.4);
    if (fein)
      extra.push(
        [new Path2D("M-13.2 -24a4.2 1.1 0 1 0 8.4 0a4.2 1.1 0 1 0 -8.4 0"), ton(0.65, nacht)],
        [kasten(5, 4, 2, 2.4), ton(0.3, nacht)],
        [kasten(8.4, 4, 2, 2.4), ton(0.3, nacht)],
        [kasten(11.8, 4, 2, 2.4), ton(0.3, nacht)],
        [kasten(5, 9, 2, 2.4), ton(0.3, nacht)],
      );
  }
  if (typ === "solar") {
    teile.push(
      [kasten(-9.5, 0, 1.8, 8), hellteil(-9.5, -7.7)],
      [kasten(7, 0, 1.8, 8), hellteil(7, 8.8)],
      [weg([-16, 5], [10, 5], [16, 22], [-10, 22]), farbteil(-16, 16)],
    );
    for (const i of [1, 2, 3])
      extra.push([weg([-16 + i * 6.5, 5], [-15.2 + i * 6.5, 5], [-9.2 + i * 6.5, 22], [-10 + i * 6.5, 22]), ton(0.55, nacht)]);
    for (const i of [1, 2])
      extra.push([
        weg([-16 + i * 2, 5 + i * 5.6], [10 + i * 2, 5 + i * 5.6], [10.3 + i * 2, 6 + i * 5.6], [-15.7 + i * 2, 6 + i * 5.6]),
        ton(0.55, nacht),
      ]);
  }
  if (typ === "gas") {
    teile.push(
      [schlot(6, 1.6, 1.3, 0, 28), hellteil(4.4, 7.6)],
      [schlot(11.6, 1.6, 1.3, 0, 28), hellteil(10, 13.2)],
      [weg([1, 0], [16, 0], [16, 12], [1, 12]), farbteil(1, 16)],
      [weg([-16, 0], [2, 0], [2, 10], [-3, 14], [-3, 10], [-9.5, 14], [-9.5, 10], [-16, 14]), hellteil(-16, 2)],
    );
    ring(6, 1.4, 23, 2.4);
    ring(11.6, 1.4, 23, 2.4);
    extra.push([
      new Path2D("M-7 -1.2c-3 0 -4 -2 -3.2 -4c.6 -1.4 1.8 -2 1.7 -4c2.6 .9 5.2 3.2 5 5.4c-.1 1.7 -1.6 2.6 -3.5 2.600z"),
      ton(0, weiss),
    ]);
  }
  if (typ === "oel") {
    teile.push(
      [schlot(12.5, 1.8, 1.3, 0, 29), hellteil(10.7, 14.3)],
      [kuppel(-9, 7, 13, 2.6), hellteil(-16, -2)],
      [kuppel(4, 6, 10, 2.4), farbteil(-2, 10)],
    );
    ring(12.5, 1.5, 24, 2.4);
    extra.push([kasten(-16, 8, 14, 2.4), ton(0, weiss)]);
  }
  if (typ === "muell") {
    teile.push(
      [schlot(11, 2.4, 1.9, 0, 29), farbteil(8.6, 13.4)],
      [weg([-16, 0], [15, 0], [15, 8], [6, 8], [2, 17], [-16, 17]), hellteil(-16, 15)],
    );
    ring(11, 2.1, 24, 2.6);
    extra.push(
      [kasten(-13.5, 0, 5, 7), ton(0.15, nacht)],
      [kasten(-6.5, 0, 5, 7), ton(0.15, nacht)],
      [weg([-16, 11], [4.7, 11], [3.8, 13], [-16, 13]), ton(0, weiss)],
    );
  }
  if (typ === "bio") {
    teile.push([kuppel(6.5, 9, 6, 9), dunkelteil(-2.5, 15.5)], [kuppel(-7, 9, 6, 11), farbteil(-16, 2)]);
    extra.push(
      [kasten(-16, 5, 18, 1.2), ton(0.8, weiss)],
      [new Path2D("M-10.5 -8.200c-.5 -4 2.5 -6.3 7.5 -6c0 4.8 -3 7.6 -7.5 6z"), ton(0.88, weiss)],
    );
  }
  if (typ === "wasser") {
    teile.push(
      [weg([-16, 0], [-16, 17], [-5, 17], [-5, 0]), verlauf(-16, -5, "#8fe0ff", "#39b4e6", "#1b83b8")],
      [weg([-6, 0], [-6, 21], [-1, 21], [11, 0]), hellteil(-7, 9)],
      [weg([1.5, 0], [16, 0], [16, 7.5], [1.5, 7.5]), farbteil(1.5, 16)],
    );
    extra.push(
      [weg([1.5, 7.5], [16, 7.5], [14.5, 10], [3, 10]), ton(0.35, nacht)],
      [weg([-16, 17], [-5, 17], [-5, 15.4], [-16, 15.4]), "#d8f5ff"],
    );
    if (fein)
      extra.push(
        [kasten(4, 2.5, 2.2, 2.6), ton(0.85, weiss)],
        [kasten(8, 2.5, 2.2, 2.6), ton(0.85, weiss)],
        [kasten(12, 2.5, 2.2, 2.6), ton(0.85, weiss)],
      );
  }
  x.strokeStyle = hell ? "#2b3f52" : "#050d17";
  x.lineWidth = 2.6 / e;
  x.shadowColor = hell ? "rgba(24,44,64,.5)" : "rgba(0,6,14,.95)";
  x.shadowBlur = 4 * d;
  x.shadowOffsetY = d;
  for (const [p] of teile) x.stroke(p);
  x.shadowColor = "transparent";
  x.shadowBlur = x.shadowOffsetY = 0;
  x.lineWidth = 0.9 / e;
  for (const [p, f1] of teile) {
    x.fillStyle = f1;
    x.fill(p);
    x.stroke(p);
  }
  for (const [p, f1] of extra) {
    x.fillStyle = f1;
    x.fill(p);
  }
  return { c, w: c.width / d, h: c.height / d, fuss };
}
