/** Vorgezeichnetes Bild; w und h in Bildpunkten der Seite, fuss ist die Höhe der Standlinie */
export interface Stempel {
  c: HTMLCanvasElement;
  w: number;
  h: number;
  fuss: number;
}

export function flaeche2d(breite: number, hoehe: number, lesen = false): CanvasRenderingContext2D {
  const c = document.createElement("canvas");
  c.width = Math.ceil(breite);
  c.height = Math.ceil(hoehe);
  return c.getContext("2d", { willReadFrequently: lesen })!;
}
