/** Lädt die Quellen, hält ihren Stand und frischt sie auf, solange die Seite sichtbar ist. */
import { SvelteSet } from "svelte/reactivity";
import { aufraeumen } from "./bestand";
import type { Bildname } from "./karte/szene";
import { ladeFestes } from "./quellen/festes";
import { ladeRadar } from "./quellen/radar";
import { ladeBlitze, ladeWolken } from "./quellen/satellit";
import { ladeStrom, ladeZonen } from "./quellen/smard";
import { ladeWetter } from "./quellen/wetter";
import { abRunde } from "./rechnung/takt";
import { Wetterfeld } from "./rechnung/wetterfeld";
import type { Bildfolge, Ebene, Festes, Strom } from "./typen";

export type Quellname = "strom" | "wetter" | "zonen" | Bildname;
export interface Ladeschritt {
  name: string;
  symbol: string;
  anteil: number;
}
export interface Meldung {
  quelle: Quellname;
  text: string;
}

const PRUEFUNG_MS = 60_000;
/** nach einem Fehlschlag erst wieder nach fünf Minuten fragen */
const ERNEUT_MS = 5 * 60_000;
/** Die Vorhersage ändert sich nur alle paar Stunden, jede vierte Runde genügt. */
const RUNDEN_WETTER = 4;
const BILDER: Record<Bildname, () => Promise<Bildfolge>> = { regen: ladeRadar, wolken: ladeWolken, blitze: ladeBlitze };
const FEHLT: Record<Quellname, string> = {
  strom: "Die Stromdaten sind gerade nicht erreichbar. Die Karte zeigt solange nur das Wetter.",
  wetter: "Die Wettervorhersage ist gerade nicht erreichbar. Wind, Temperatur und Sonne fehlen solange.",
  zonen: "Die Werte der Regelzonen sind gerade nicht erreichbar.",
  regen: "Das Regenradar ist gerade nicht erreichbar. Die Karte zeigt solange den Regen aus der Vorhersage.",
  wolken: "Die Satellitenbilder sind gerade nicht erreichbar. Die Karte zeigt solange die Wolken aus der Vorhersage.",
  blitze: "Die Blitzdaten sind gerade nicht erreichbar.",
};
/** Ebenen, die erst beim Einschalten etwas laden */
const QUELLE_DER_EBENE: Partial<Record<Ebene, Quellname>> = { zonen: "zonen", regen: "regen", wolken: "wolken", blitze: "blitze" };
const LADESCHRITT: Partial<Record<Ebene, [name: string, symbol: string]>> = {
  zonen: ["Regelzonen", "f5fd"],
  regen: ["Regenradar", "f740"],
  wolken: ["Wolken", "f0c2"],
  blitze: ["Blitze", "f0e7"],
};

export class Daten {
  festes = $state.raw<Festes | null>(null);
  strom = $state.raw<Strom | null>(null);
  feld = $state.raw<Wetterfeld | null>(null);
  bilder = $state.raw<Partial<Record<Bildname, Bildfolge>>>({});
  schritte = $state<Ladeschritt[]>([]);
  /** Grenzen und Standorte sind Teil der Seite; fehlen sie, gibt es keine Karte. */
  gescheitert = $state(false);
  bereit = $state(false);
  meldungen = $state<Meldung[]>([]);
  readonly laedt = new SvelteSet<Quellname>();
  readonly fehlt = new SvelteSet<Quellname>();
  private readonly naechste = new Map<Quellname, number>();
  private readonly laufend = new Map<Quellname, Promise<void>>();

  constructor(private readonly ebenen: () => ReadonlySet<Ebene>) {}

  async starte(): Promise<void> {
    const zusatz = [...this.ebenen()].flatMap((e) => (LADESCHRITT[e] ? [{ quelle: QUELLE_DER_EBENE[e]!, titel: LADESCHRITT[e] }] : []));
    this.gescheitert = false;
    this.schritte = [["Karte und Standorte", "f279"], ["Strom und Preise", "f0e7"], ["Wetter", "f743"], ...zusatz.map((z) => z.titel)].map(([name, symbol]) => ({ name, symbol, anteil: 0 })); // prettier-ignore
    const fertig = (i: number) => () => void (this.schritte[i].anteil = 1);
    const strom = this.hole("strom", (anteil) => (this.schritte[1].anteil = anteil)).then(fertig(1));
    try {
      await Promise.all([
        ladeFestes().then((f) => (this.festes = f)).then(fertig(0)),
        strom,
        this.hole("wetter").then(fertig(2)),
        ...zusatz.map(({ quelle }, i) => strom.then(() => this.hole(quelle)).then(fertig(3 + i))),
      ]); // prettier-ignore
    } catch {
      this.gescheitert = true;
      return;
    }
    this.bereit = true;
    void aufraeumen();
    setInterval(() => this.frische(), PRUEFUNG_MS);
    document.addEventListener("visibilitychange", () => this.frische());
  }

  /** Lädt alles Fällige nach. Ausgeschaltete Ebenen und eine Seite im Hintergrund lösen keinen Abruf aus. */
  frische(): void {
    if (!this.bereit || document.hidden) return;
    const gebraucht: Quellname[] = ["strom", "wetter"];
    for (const e of this.ebenen()) {
      const quelle = QUELLE_DER_EBENE[e];
      if (quelle) gebraucht.push(quelle);
    }
    for (const q of gebraucht) if (Date.now() >= (this.naechste.get(q) ?? 0)) void this.hole(q);
  }

  schliesse = (quelle: Quellname) => (this.meldungen = this.meldungen.filter((m) => m.quelle !== quelle));

  /** Scheitert nie nach außen: Eine fehlende Quelle meldet sich, der Rest läuft weiter. */
  private hole(name: Quellname, fortschritt?: (anteil: number) => void): Promise<void> {
    const schon = this.laufend.get(name);
    if (schon) return schon;
    this.laedt.add(name);
    const runde = abRunde(name === "wetter" ? RUNDEN_WETTER : 1);
    const lauf = this.lade(name, fortschritt)
      .then(() => {
        this.naechste.set(name, runde);
        this.fehlt.delete(name);
        this.schliesse(name);
      })
      .catch((f: unknown) => {
        console.warn(name, f);
        this.naechste.set(name, Date.now() + ERNEUT_MS);
        if (!this.fehlt.has(name)) this.meldungen = [...this.meldungen, { quelle: name, text: FEHLT[name] }];
        this.fehlt.add(name);
      })
      .finally(() => {
        this.laedt.delete(name);
        this.laufend.delete(name);
      });
    this.laufend.set(name, lauf);
    return lauf;
  }

  private async lade(name: Quellname, fortschritt?: (anteil: number) => void): Promise<void> {
    if (name === "strom") {
      const neu = await ladeStrom(fortschritt);
      const zonen = this.ebenen().has("zonen") && this.strom ? await ladeZonen(neu).catch(() => ({})) : {};
      this.strom = { ...neu, zonen };
      return;
    }
    if (name === "zonen") {
      const { strom } = this;
      if (!strom) throw new Error("ohne Strom keine Regelzonen");
      const zonen = await ladeZonen(strom);
      this.strom = { ...(this.strom ?? strom), zonen };
      return;
    }
    if (name === "wetter") {
      this.feld = new Wetterfeld(await ladeWetter());
      return;
    }
    // erst laden, dann eintragen: Währenddessen können andere Ebenen fertig geworden sein
    const folge = await BILDER[name]();
    this.bilder = { ...this.bilder, [name]: folge };
  }
}
