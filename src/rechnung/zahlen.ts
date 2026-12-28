export const klemme = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const misch = (a: number, b: number, t: number) => a + (b - a) * t;
export const summe = (werte: Iterable<number>) => {
  let s = 0;
  for (const w of werte) s += w;
  return s;
};
/** Zahl in deutscher Schreibweise mit fester Stellenzahl */
export const de = (v: number, stellen = 1) =>
  (Math.abs(v) < 0.5 / 10 ** stellen ? 0 : v).toLocaleString("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
/** Wie `de`, fehlt der Wert, ein Strich. */
export const oderStrich = (v: number | null, stellen = 1, mal = 1) => (v === null ? "-" : de(v * mal, stellen));
