import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { breite, laenge } from "../src/rechnung/projektion";
import type { Standorte } from "../src/typen";

const { kraft } = JSON.parse(readFileSync("public/daten/standorte.json", "utf8")) as Standorte;

describe("Lage der Kraftwerke", () => {
  // Orte aus dem amtlichen Ortsverzeichnis, auf rund zwei Kilometer genau
  it.each([
    ["Niederaußem", 50.984, 6.67],
    ["Neurath F", 51.039, 6.596],
    ["Weisweiler", 50.828, 6.317],
    ["Kraftwerk Lippendorf", 51.18, 12.37],
    ["Boxberg", 51.4, 14.57],
  ])("%s steht an seinem Ort", (name, lat, lon) => {
    const k = kraft.find((e) => e[0] === name && e[4] === "kohle");
    expect(k).toBeDefined();
    expect(Math.abs(breite(k![2]) - lat)).toBeLessThan(0.03);
    expect(Math.abs(laenge(k![1]) - lon)).toBeLessThan(0.03);
  });

  it("nennt den Landkreis, wenn nur der bekannt ist", () => {
    const ungenau = kraft.filter((e) => e[6]);
    expect(ungenau.length).toBeGreaterThan(0);
    for (const e of ungenau) expect(e[0]).toMatch(/kreis|verband|region/i);
  });
});
