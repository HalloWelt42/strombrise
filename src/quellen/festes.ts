import { holeJson } from "../abruf";
import type { Festes, Grenzen, Ort, Standorte } from "../typen";

/** Dateien, die mit der Seite ausgeliefert werden: Grenzen, Orte und Anlagen. */
const datei = (name: string) => `${import.meta.env.BASE_URL}daten/${name}.json`;

export async function ladeFestes(): Promise<Festes> {
  const [grenzen, orte, standorte] = await Promise.all([
    holeJson<Grenzen>(datei("grenzen")),
    holeJson<Ort[]>(datei("orte")),
    holeJson<Standorte>(datei("standorte")),
  ]);
  return { grenzen, orte, standorte };
}
