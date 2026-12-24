import type { Thema, Werkklasse } from "../typen";
import { misch } from "../rechnung/zahlen";

export type RGB = [number, number, number];
export type Leuchtart = "wind" | "solar" | Werkklasse | "blitz";

interface Farbsatz extends Record<Leuchtart, RGB> {
  meer: string;
  land: string;
  landlinie: string;
  innen: string;
  innenrand: string;
  bund: string;
  schrift: string;
  schrift2: string;
  hof: string;
  raus: string;
  rein: string;
  see: string;
  schatten: string;
  stroemung: RGB;
  wolke: RGB;
}

export const FARBEN: Record<Thema, Farbsatz> = {
  dunkel: {
    meer: "#071320", land: "#122236", landlinie: "#24384f", innen: "#1a2f49", innenrand: "#6f93b8", bund: "#2f4967",
    schrift: "#e8eff7", schrift2: "#9db1c6", hof: "rgba(7,17,29,.85)", raus: "#3fc489", rein: "#f0935a", see: "#5a7896", schatten: "rgba(0,0,0,.6)",
    wind: [70, 160, 250], solar: [255, 190, 50], kohle: [165, 148, 250], gas: [240, 95, 155], bio: [45, 205, 85], blitz: [255, 232, 120],
    stroemung: [190, 222, 255], wolke: [214, 226, 240],
  },
  hell: {
    meer: "#dbe6ee", land: "#eef1f2", landlinie: "#c3ced7", innen: "#ffffff", innenrand: "#56718a", bund: "#cbd6de",
    schrift: "#14202c", schrift2: "#526373", hof: "rgba(255,255,255,.9)", raus: "#0d7f50", rein: "#c4551a", see: "#7e9ab0", schatten: "rgba(40,70,100,.28)",
    wind: [28, 108, 205], solar: [225, 145, 0], kohle: [106, 76, 226], gas: [214, 70, 130], bio: [0, 138, 23], blitz: [214, 110, 0],
    stroemung: [30, 78, 130], wolke: [128, 146, 166],
  },
}; // prettier-ignore

export type Skalenname = "temperatur" | "sonne" | "staerke" | "pollen" | "regen";
export interface Skala {
  name: string;
  einheit: string;
  stufen: [grenze: number, r: number, g: number, b: number][];
}

export const SKALEN: Record<Skalenname, Skala> = {
  temperatur: { name: "Temperatur", einheit: "°C", stufen: [[-15, 84, 60, 170], [-8, 52, 92, 208], [-2, 62, 150, 230], [3, 104, 200, 222], [8, 150, 214, 158], [14, 236, 214, 104], [20, 245, 160, 66], [27, 228, 86, 54], [35, 160, 28, 60]] },
  sonne: { name: "Sonnenstrahlung", einheit: "W/m²", stufen: [[0, 26, 38, 66], [60, 92, 66, 84], [180, 190, 104, 52], [350, 240, 164, 40], [600, 253, 214, 92], [900, 255, 244, 190]] },
  staerke: { name: "Wind in 120 m", einheit: "m/s", stufen: [[0, 34, 52, 92], [4, 40, 96, 150], [8, 38, 148, 168], [12, 74, 190, 130], [17, 214, 208, 82], [24, 236, 124, 60], [32, 196, 44, 96]] },
  pollen: { name: "Pollen, stärkste Art", einheit: "Körner/m³", stufen: [[0, 60, 90, 70], [10, 110, 160, 70], [30, 190, 200, 70], [70, 240, 180, 50], [150, 230, 100, 50], [400, 180, 40, 90]] },
  regen: { name: "Regen", einheit: "mm/h", stufen: [[0.1, 120, 224, 200], [0.5, 40, 188, 160], [2, 18, 146, 118], [5, 226, 208, 70], [10, 246, 150, 44], [25, 226, 62, 52], [60, 186, 40, 150]] },
}; // prettier-ignore

export function farbe(name: Skalenname, v: number): RGB {
  const s = SKALEN[name].stufen;
  if (v <= s[0][0]) return [s[0][1], s[0][2], s[0][3]];
  for (let i = 1; i < s.length; i++) {
    if (v > s[i][0]) continue;
    const a = s[i - 1];
    const b = s[i];
    const t = (v - a[0]) / (b[0] - a[0]);
    return [misch(a[1], b[1], t), misch(a[2], b[2], t), misch(a[3], b[3], t)];
  }
  const l = s[s.length - 1];
  return [l[1], l[2], l[3]];
}
