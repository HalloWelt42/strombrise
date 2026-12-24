import { describe, expect, it, vi } from "vitest";
import type { Bildfolge, Ebene, Festes, Strom, Wetter } from "../src/typen";

/** Jede Bildquelle antwortet unterschiedlich schnell, wie im echten Netz. */
const nach = <T>(ms: number, wert: T) => new Promise<T>((fertig) => setTimeout(() => fertig(wert), ms));
const folge = (t: number): Bildfolge => ({ kasten: [0, 0, 1, 1], bilder: [{ t, breite: 1, hoehe: 1, werte: new Uint8Array(1) }] });

vi.mock("../src/quellen/festes", () => ({ ladeFestes: () => nach(1, {} as Festes) }));
vi.mock("../src/quellen/smard", () => ({ ladeStrom: () => nach(1, {} as Strom), ladeZonen: () => nach(1, {}) }));
vi.mock("../src/quellen/wetter", () => ({ ladeWetter: () => nach(1, { lat: [], lon: [], felder: {} } as unknown as Wetter) }));
vi.mock("../src/quellen/radar", () => ({ ladeRadar: () => nach(30, folge(1)) }));
vi.mock("../src/quellen/satellit", () => ({ ladeWolken: () => nach(15, folge(2)), ladeBlitze: () => nach(5, folge(3)) }));
vi.mock("../src/bestand", () => ({ aufraeumen: () => Promise.resolve() }));

describe("Daten", () => {
  it("behält alle Bildebenen, auch wenn sie gleichzeitig laden", async () => {
    vi.stubGlobal("document", { hidden: false, addEventListener: () => {} });
    const { Daten } = await import("../src/daten.svelte");
    const daten = new Daten(() => new Set<Ebene>(["regen", "wolken", "blitze"]));
    await daten.starte();
    expect(daten.bereit).toBe(true);
    expect(Object.keys(daten.bilder).sort()).toEqual(["blitze", "regen", "wolken"]);
  });
});
