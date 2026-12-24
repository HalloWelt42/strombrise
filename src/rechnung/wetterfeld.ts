import type { Feldname, Wetter } from "../typen";
import { kart } from "./projektion";
import { STUNDE } from "./zeit";
import { klemme } from "./zahlen";

/** Wettergitter, an jedem Ort und zu jeder Zeit abfragbar. Zwischen den Stützstellen wird gemittelt. */
export class Wetterfeld {
  readonly gx: number[];
  readonly gy: number[];

  constructor(private readonly wetter: Wetter) {
    this.gx = wetter.lon.map((o) => kart(o, 0)[0]);
    this.gy = wetter.lat.map((a) => kart(0, a)[1]);
  }

  hat(feld: Feldname): boolean {
    return Boolean(this.wetter.felder[feld]);
  }

  wert(feld: Feldname, x: number, y: number, ms: number): number {
    const reihe = this.wetter.felder[feld];
    if (!reihe) return 0;
    const { gx, gy } = this;
    const s = klemme((ms - this.wetter.t0) / STUNDE, 0, reihe.length - 1.001);
    const h = Math.floor(s);
    const n = gx.length;
    const fx = klemme((x - gx[0]) / (gx[1] - gx[0]), 0, n - 1.001);
    const i = Math.floor(fx);
    let j = 0;
    while (j < gy.length - 2 && gy[j + 1] < y) j++;
    const u = fx - i;
    const v = klemme((y - gy[j]) / (gy[j + 1] - gy[j]), 0, 1);
    const q = j * n + i;
    const w00 = (1 - u) * (1 - v), w10 = u * (1 - v), w01 = (1 - u) * v, w11 = u * v; // prettier-ignore
    const a = reihe[h];
    const b = reihe[h + 1];
    const t = s - h;
    return (
      (a[q] * w00 + a[q + 1] * w10 + a[q + n] * w01 + a[q + n + 1] * w11) * (1 - t) +
      (b[q] * w00 + b[q + 1] * w10 + b[q + n] * w01 + b[q + n + 1] * w11) * t
    );
  }

  wind = (x: number, y: number, ms: number) => Math.hypot(this.wert("u", x, y, ms), this.wert("v", x, y, ms));

  /** größter Wert im ganzen Gitter zur vollen Stunde */
  hoechstwert(feld: Feldname, ms: number): number {
    const reihe = this.wetter.felder[feld];
    if (!reihe) return 0;
    return reihe[Math.round(klemme((ms - this.wetter.t0) / STUNDE, 0, reihe.length - 1))].reduce((a, b) => Math.max(a, b), 0);
  }
}
