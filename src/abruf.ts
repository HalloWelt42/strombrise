/** Holt Daten aus dem Netz. Einzige Stelle mit Fristen, Wiederholungen und Begrenzung gleichzeitiger Abrufe. */
const GLEICHZEITIG = 6;
const FRIST_MS = 25_000;
const PAUSEN_MS = [700, 2500];

let laufend = 0;
const warteschlange: (() => void)[] = [];

async function platz<T>(arbeit: () => Promise<T>): Promise<T> {
  if (laufend >= GLEICHZEITIG) await new Promise<void>((weiter) => warteschlange.push(weiter));
  laufend++;
  try {
    return await arbeit();
  } finally {
    laufend--;
    warteschlange.shift()?.();
  }
}

export class Abruffehler extends Error {
  constructor(
    readonly adresse: string,
    readonly status: number,
  ) {
    super(`${new URL(adresse, location.href).host} antwortet nicht (${status || "keine Verbindung"})`);
  }
}

/** Fehler des Servers und Abbrüche lohnen einen zweiten Versuch, eine falsche Adresse nicht. */
const lohnt = (status: number) => status === 0 || status === 429 || status >= 500;

async function versuch(adresse: string): Promise<Response> {
  try {
    const antwort = await fetch(adresse, { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(FRIST_MS) });
    if (!antwort.ok) throw new Abruffehler(adresse, antwort.status);
    return antwort;
  } catch (f) {
    throw f instanceof Abruffehler ? f : new Abruffehler(adresse, 0);
  }
}

export function hole<T>(adresse: string, lesen: (antwort: Response) => Promise<T>): Promise<T> {
  return platz(async () => {
    for (let n = 0; ; n++) {
      try {
        return await lesen(await versuch(adresse));
      } catch (f) {
        if (n >= PAUSEN_MS.length || (f instanceof Abruffehler && !lohnt(f.status))) throw f;
        await new Promise((r) => setTimeout(r, PAUSEN_MS[n]));
      }
    }
  });
}

export const holeJson = <T>(adresse: string) => hole(adresse, (a) => a.json() as Promise<T>);
