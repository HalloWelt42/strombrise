/** Zwischenspeicher im Browser (IndexedDB). Jeder Eintrag trägt seinen Stand, damit nichts doppelt geladen wird. Ohne Speicher läuft alles weiter, nur ohne Vorrat. */
interface Eintrag<T> {
  stand: number;
  wert: T;
}

const NAME = "strombrise";
const LAGER = "daten";
const HALTBAR_MS = 3 * 24 * 3_600_000;

let verbindung: Promise<IDBDatabase | null> | undefined;

function oeffnen(): Promise<IDBDatabase | null> {
  return (verbindung ??= new Promise((fertig) => {
    if (typeof indexedDB === "undefined") return fertig(null);
    const anfrage = indexedDB.open(NAME, 1);
    anfrage.onupgradeneeded = () => anfrage.result.createObjectStore(LAGER);
    anfrage.onsuccess = () => fertig(anfrage.result);
    anfrage.onerror = anfrage.onblocked = () => fertig(null);
  }));
}

async function lauf<T>(art: IDBTransactionMode, tun: (lager: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const db = await oeffnen();
  if (!db) return undefined;
  return new Promise((fertig) => {
    try {
      const anfrage = tun(db.transaction(LAGER, art).objectStore(LAGER));
      anfrage.onsuccess = () => fertig(anfrage.result);
      anfrage.onerror = () => fertig(undefined);
    } catch {
      fertig(undefined);
    }
  });
}

/** Nimmt den Vorrat, solange er jung genug ist; wie alt er sein darf, kann vom Inhalt abhängen. Schlägt der Abruf fehl, hilft auch ein älterer Stand. */
export async function gemerkt<T>(schluessel: string, hoechstalterMs: number | ((wert: T) => number), holen: () => Promise<T>): Promise<T> {
  const alt = await lauf<Eintrag<T> | undefined>("readonly", (l) => l.get(schluessel));
  const grenze = alt && typeof hoechstalterMs === "function" ? hoechstalterMs(alt.wert) : (hoechstalterMs as number);
  if (alt && Date.now() - alt.stand < grenze) return alt.wert;
  try {
    const wert = await holen();
    void lauf("readwrite", (l) => l.put({ stand: Date.now(), wert } satisfies Eintrag<T>, schluessel));
    return wert;
  } catch (f) {
    if (alt) return alt.wert;
    throw f;
  }
}

/** Entfernt, was seit drei Tagen nicht mehr erneuert wurde. */
export async function aufraeumen(): Promise<void> {
  const db = await oeffnen();
  if (!db) return;
  const anfrage = db.transaction(LAGER, "readwrite").objectStore(LAGER).openCursor();
  anfrage.onsuccess = () => {
    const zeiger = anfrage.result;
    if (!zeiger) return;
    if (Date.now() - (zeiger.value as Eintrag<unknown>).stand > HALTBAR_MS) zeiger.delete();
    zeiger.continue();
  };
}
