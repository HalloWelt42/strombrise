import { describe, expect, it } from "vitest";
import { breite, kart, laenge, radarzelle } from "../src/rechnung/projektion";
import { regenAus, regenZu, umrechnen, BREITE, HOEHE } from "../src/rechnung/radarbild";
import {
  erzeugtBis,
  guenstigstes,
  handelMit,
  handelsstelle,
  mitUhr,
  saldo,
  schaetze,
  standZu,
  veraltet,
  alterJeSatz,
} from "../src/rechnung/strom";
import { baueGitter, fuegeZusammen, LAT, LON, type Ortswetter } from "../src/rechnung/wettergitter";
import { Wetterfeld } from "../src/rechnung/wetterfeld";
import { de } from "../src/rechnung/zahlen";
import { STUNDE, TAG, VIERTEL } from "../src/rechnung/zeit";
import { addiere, raster, wochenalter } from "../src/quellen/smard";
import { radarzeiten } from "../src/quellen/radar";
import { MINDESTALTER_MS, wolkenzeiten } from "../src/quellen/satellit";
import { haengt, setzeFort, type Zonenwerte } from "../src/rechnung/ersatz";
import { abRunde, DICHT_MS, seitRunde } from "../src/rechnung/takt";
import { NACHBARN, REIHEN, type Nachbar, type Reihe, type Reihenname, type Standorte, type Strom } from "../src/typen";

const T0 = Date.UTC(2026, 11, 24, 0);

function strom(n: number, jetzt: number, werte: Partial<Record<Reihenname, Reihe>>): Strom {
  const leer = () => new Array<number | null>(n).fill(null);
  const reihen = Object.fromEntries(REIHEN.map((r) => [r, werte[r] ?? leer()])) as Record<Reihenname, Reihe>;
  const handel = Object.fromEntries(NACHBARN.map((l) => [l, new Array(n).fill(1)])) as Record<Nachbar, Reihe>;
  return { t0: T0, n, ab: 0, jetzt, reihen, ersatz: {}, handel, zonen: {} };
}

/** Alle Reihen bekannt und null; einzelne überschreibt der Test */
const nullen = (n: number) => Object.fromEntries(REIHEN.map((r) => [r, new Array(n).fill(0)])) as Record<Reihenname, Reihe>;

/** Gitter, in dem jeder Ort dasselbe Wetter hat */
function wetter(tempo: number, sonne: number): Ortswetter[] {
  const time = Array.from({ length: 96 }, (_, i) => new Date(T0 - 48 * STUNDE + i * STUNDE).toISOString().slice(0, 16));
  const fest = (v: number) => time.map(() => v);
  const hourly = { time, temperature_2m: fest(4.24), precipitation: fest(0), cloud_cover: fest(50), shortwave_radiation: fest(sonne), wind_speed_120m: fest(tempo), wind_direction_120m: fest(270) }; // prettier-ignore
  return Array.from({ length: LAT.length * LON.length }, () => ({ hourly }));
}

describe("Projektion", () => {
  it("rechnet hin und zurück", () => {
    const [x, y] = kart(13.4, 52.5);
    expect(laenge(x)).toBeCloseTo(13.4, 6);
    expect(breite(y)).toBeCloseTo(52.5, 6);
  });
  it("trifft dieselbe Radarzelle wie die Schnittstelle selbst", () => {
    // Ort, dann Spalte und Zeile aus bbox + latlon_position der Radarabfrage
    const proben = [[51.2, 10.4, 572.514, 576.695], [54.3, 13.1, 750.912, 212.754], [47.7, 7.9, 374.191, 986.441]]; // prettier-ignore
    for (const [lat, lon, spalte, zeile] of proben) {
      const [s, z] = radarzelle(lon, lat);
      expect(s).toBeCloseTo(spalte, 2);
      expect(z).toBeCloseTo(zeile, 2);
    }
  });
});

describe("Radarbild", () => {
  it("behält die Regenmenge über die Verdichtung", () => {
    for (const mm of [0.2, 1, 5, 20]) expect(regenAus(regenZu(mm))).toBeCloseTo(mm, mm > 5 ? -0.5 : 0);
  });
  it("lässt fehlende Messungen trocken und zeigt Regen flächig", () => {
    const ausschnitt = [127, 123, 1027, 1023] as [number, number, number, number];
    const feld = (v: number) => umrechnen(new Uint16Array(901 * 901).fill(v), ausschnitt);
    expect(Math.max(...feld(65535).slice(0, 5000))).toBe(0);
    const mitte = Math.floor(HOEHE / 2) * BREITE + BREITE / 2;
    expect(regenAus(feld(50)[mitte])).toBeCloseTo(6, 0);
  });
});

describe("Strom", () => {
  it("addiert Reihen und lässt nur echte Lücken", () => {
    const a = new Map([[T0, 10], [T0 + VIERTEL, 20]]); // prettier-ignore
    const b = new Map([[T0, 5]]);
    expect(addiere([a, b], T0, 3, 1)).toEqual([15, null, null]); // b ist noch nicht so weit
    expect(addiere([a, new Map([[T0 + VIERTEL, 5]])], T0, 3, 1)).toEqual([10, 25, null]);
    expect(addiere([a, new Map()], T0, 3, 1)).toEqual([10, 20, null]);
  });
  it("richtet das Raster nach der Uhr, nicht nach der letzten Messung", () => {
    const roh = new Map(Array.from({ length: 6000 }, (_, f) => [f, new Map([[T0, 1000]])]));
    const s = raster(roh, new Map([[T0 + 50 * STUNDE, 50]]), T0 + 30 * STUNDE + 60_000);
    expect(s.t0 + s.jetzt * VIERTEL).toBe(T0 + 30 * STUNDE);
    expect(s.jetzt - s.ab).toBe(96);
    expect(s.n).toBe(s.jetzt + 80 + 1);
    const stand = standZu(s, s.jetzt);
    expect(stand.last).toBeCloseTo(4); // älter als die Anzeige, trotzdem da
    expect(stand.alter.last).toBe(120);
    expect(alterJeSatz(s).handel).toBe(120);
    expect(s.reihen.preis[s.n - 1]).toBeCloseTo(5);
  });
  it("hebt nur vollständige Wochen einen Tag lang auf", () => {
    const ende = T0 + 7 * TAG - VIERTEL;
    expect(wochenalter([[ende, 5]], T0)).toBe(TAG);
    for (const luecke of [[], [[ende, null]], [[T0, 5]]] as [number, number | null][][])
      expect(wochenalter(luecke, T0)).toBeLessThan(VIERTEL);
  });
  it("rechnet Mix, Anteil und CO2", () => {
    const s = standZu(strom(4, 3, { ...nullen(4), windland: [10, 10, 10, 10], solar: [0, 0, 0, 0], bio: [5, 5, 5, null], kohle: [5, 5, 5, 5], braun: [5, 5, 5, 5], gas: [0, 0, 0, 0] }), 3); // prettier-ignore
    expect(s.summe).toBe(20);
    expect(s.erneuerbar).toBeCloseTo(0.75);
    expect(s.co2).toBeCloseTo((5 * 1119) / 20);
  });
  it("zeigt nach der letzten Messung die Prognose", () => {
    const s = standZu(strom(4, 1, { p_land: [9, 9, 9, 9], p_see: [1, 1, 1, 1], p_solar: [2, 2, 2, 2], p_alles: [20, 20, 20, 20] }), 3); // prettier-ignore
    expect(s.mess).toBe(false);
    expect(s.mix).toEqual({ wind: 10, solar: 2, rest: 8 });
  });
  it("lässt die Uhr weiterlaufen, ohne neu zu laden", () => {
    const s = strom(8, 2, {});
    expect(mitUhr(s, T0 + 5 * VIERTEL + 1).jetzt).toBe(5);
    expect(mitUhr(s, T0 + 50 * VIERTEL).jetzt).toBe(7);
  });
  it("nennt einen Messwert ab drei Stunden veraltet", () => {
    expect([null, 0, 11, 12].map(veraltet)).toEqual([false, false, false, true]);
  });
  it("findet das günstigste Fenster, auch bei negativen Preisen", () => {
    const preis = Array.from({ length: 40 }, (_, i) => (i >= 20 && i < 32 ? -1 : 8));
    expect(guenstigstes(strom(40, 0, { preis }), 0)).toEqual({ i: 20, preis: -1 });
    expect(guenstigstes(strom(40, 0, { preis }), 35)).toBeNull();
  });
  it("wartet beim Handel auf alle Nachbarn", () => {
    const s = strom(5, 4, {});
    s.handel.FR[4] = null;
    expect(handelsstelle(s, 4)).toBe(3);
  });
  it("zeigt den letzten Messwert mit seinem Alter und summiert nur zum selben Zeitpunkt", () => {
    const n = 8;
    const s = standZu(strom(n, 7, { ...nullen(n), kohle: [3, ...Array(n - 1).fill(4)], solar: [1, ...Array(n - 1).fill(null)] }), 7);
    expect([s.mix.solar, s.alter.solar]).toEqual([1, 7]);
    expect([s.mix.kohle, s.alter.kohle]).toEqual([4, 0]);
    expect([s.summe, s.erneuerbar, s.alter.summe]).toEqual([4, 0.25, 7]);
    const ohne = standZu(strom(n, 7, { ...nullen(n), solar: Array(n).fill(null) }), 7);
    expect([ohne.mix.solar, ohne.summe, ohne.erneuerbar, ohne.co2]).toEqual([null, null, null, null]);
  });
  it("lässt ein Land ohne Daten nicht alle anderen aufhalten", () => {
    const s = strom(12, 11, {});
    s.handel.FR = Array.from({ length: 12 }, (_, i) => i);
    s.handel.NL = [5, ...new Array(11).fill(null)];
    expect(handelMit(s, "FR", 11)).toBe(11);
    expect(handelMit(s, "NL", 11)).toBe(5);
    expect(saldo(s, 11)).toEqual({ wert: 14, alter: 11 });
  });
  it("findet die letzte vollständige Messung", () => {
    const n = 12;
    const s = strom(n, 11, { ...nullen(n), solar: [0, 0, ...Array(n - 2).fill(null)] });
    expect(erzeugtBis(s)).toBe(1);
    s.reihen.windsee = Array(n).fill(null);
    expect(erzeugtBis(s)).toBe(-1);
  });
});

describe("Ersatz", () => {
  const uhr = T0 + 10 * STUNDE;
  const reihe = (wert: number, bis: number) => new Map(Array.from({ length: bis * 4 + 1 }, (_, i) => [T0 + i * VIERTEL, wert]));
  const zonen = (prognose?: Map<number, number>): Zonenwerte[] => [
    { zone: "50Hertz", gemessen: reihe(1, 9) },
    { zone: "Amprion", gemessen: reihe(2, 9.25) },
    { zone: "TenneT", gemessen: reihe(4, 2), prognose },
  ];
  it("ersetzt nur die fehlende Zone, durch die Prognose", () => {
    const neu = setzeFort(reihe(7, 2), zonen(reihe(5, 24)), uhr)!;
    expect(neu.werte.get(T0 + 2 * STUNDE)).toBe(7);
    expect(neu.werte.get(T0 + 9 * STUNDE)).toBe(1 + 2 + 5);
    expect(neu.werte.has(T0 + 9 * STUNDE + VIERTEL)).toBe(false); // so weit sind noch nicht alle
    expect(neu.ersatz).toEqual({ ab: T0 + 2 * STUNDE + VIERTEL, prognose: ["TenneT"], alt: [] });
  });
  it("nimmt ohne Prognose den letzten Messwert der Zone", () => {
    const neu = setzeFort(reihe(7, 2), zonen(), uhr)!;
    expect(neu.werte.get(T0 + 9 * STUNDE)).toBe(1 + 2 + 4);
    expect(neu.ersatz.alt).toEqual(["TenneT"]);
  });
  it("lässt eine laufende Summe in Ruhe und schätzt nicht, wenn die meisten Zonen fehlen", () => {
    expect(haengt(reihe(7, 9), uhr)).toBe(false);
    expect(setzeFort(reihe(7, 9), zonen(), uhr)).toBeNull();
    expect(
      setzeFort(
        reihe(7, 2),
        zonen()
          .slice(1)
          .concat({ zone: "TransnetBW", gemessen: reihe(1, 1) }),
        uhr,
      ),
    ).toBeNull();
  });
  it("kennzeichnet nur Werte aus der Zeit des Ersatzes", () => {
    const s = strom(8, 7, nullen(8));
    s.ersatz.windland = { ab: 4, prognose: ["TenneT"], alt: [] };
    expect(standZu(s, 3).ersatz.wind).toBeUndefined();
    expect(standZu(s, 5).ersatz.wind?.prognose).toEqual(["TenneT"]);
    expect(standZu(s, 5).ersatz.summe?.prognose).toEqual(["TenneT"]);
    expect(standZu(s, 5).ersatz.kohle).toBeUndefined();
  });
});

describe("Wetter", () => {
  const feld = new Wetterfeld(fuegeZusammen(baueGitter(wetter(8, 200), T0)));
  const [x, y] = kart(10, 51);
  it("liest das Gitter an jedem Ort", () => {
    expect(feld.wert("t", x, y, T0)).toBeCloseTo(4.2);
    expect(feld.wind(x, y, T0)).toBeCloseTo(8);
    expect(feld.wert("u", x, y, T0)).toBeCloseTo(8); // Westwind weht nach Osten
  });
  it("verlangt ein vollständiges Gitter", () => expect(() => baueGitter(wetter(8, 0).slice(1), T0)).toThrow());
  it("bringt die geschätzte Leistung der Windparks auf die gemessene Summe", () => {
    const orte: Standorte = { stand: "", turbinen: [], wind: [["A", x, y, 6000, 0, 1], ["B", x, y, 4000, 0, 1]], solar: [["S", x, y, 1000]], kraft: [], leistung: { kohle: 30, gas: 40, bio: 10 } }; // prettier-ignore
    const s = standZu(strom(2, 1, { ...nullen(2), windland: [4, 4], solar: [11.5, 11.5], kohle: [15, 15], gas: [50, 50] }), 1);
    const a = schaetze(s, orte, feld, T0);
    expect(a.wind[0] * 6 + a.wind[1] * 4).toBeCloseTo(4, 1);
    expect(a.solar[0]).toBeCloseTo(0.1, 2);
    expect(a.klasse).toEqual({ kohle: 0.5, gas: 1, bio: 0 });
  });
});

describe("Satellit", () => {
  it("fragt nie nach Wolkenbildern, die jünger als eine Stunde sind", () => {
    for (let m = 0; m < 120; m += 7) {
      const jetzt = T0 + m * 60_000;
      expect(Math.max(...wolkenzeiten(jetzt))).toBeLessThanOrEqual(jetzt - MINDESTALTER_MS);
    }
  });
});

describe("Takt", () => {
  const minuten = Array.from({ length: 180 }, (_, m) => T0 + m * 60_000 + 1);
  it("legt jede Viertelstunde eine Runde fest, die für alle gleich beginnt", () => {
    for (const jetzt of minuten) {
      expect(seitRunde(jetzt)).toBeGreaterThanOrEqual(0);
      expect(seitRunde(jetzt)).toBeLessThan(VIERTEL);
      expect(abRunde(1, jetzt)).toBe(jetzt - seitRunde(jetzt) + VIERTEL);
    }
    expect(new Set(minuten.map((jetzt) => abRunde(1, jetzt))).size).toBeLessThanOrEqual(180 / 15 + 1);
  });
  it("hat für jeden Stromwert der letzten zwei Stunden ein Radarbild zur selben Viertelstunde", () => {
    for (const jetzt of minuten) {
      const zeiten = radarzeiten(jetzt);
      expect(zeiten).toEqual([...new Set(zeiten)].sort((a, b) => a - b));
      for (let t = Math.floor(jetzt / VIERTEL) * VIERTEL; t >= jetzt - DICHT_MS; t -= VIERTEL) expect(zeiten).toContain(t);
    }
  });
});

describe("Zahlen", () => {
  it("schreibt deutsch und ohne minus null", () => {
    expect(de(1234.56)).toBe("1.234,6");
    expect(de(-0.01)).toBe("0,0");
  });
});
