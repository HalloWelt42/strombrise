/** Alles, was jemand in der Oberfläche eingestellt oder ausgewählt hat. Eine Stelle, alle Bausteine lesen und ändern hier. */
import { SvelteSet } from "svelte/reactivity";
import { Daten } from "./daten.svelte";
import { Karte, type Beschreibung } from "./karte/karte";
import { bildpunktdichte, Zeichner } from "./karte/zeichner";
import { guenstigstes, standZu, zeitpunkt } from "./rechnung/strom";
import { klemme } from "./rechnung/zahlen";
import type { Bauart, Ebene, Flaeche, Thema, Wahl } from "./typen";
import { EBENEN, FLAECHEN } from "./wissen/bezeichnungen";
import { TECHNIK } from "./wissen/technik";

export type Seite = "technik" | "quellen";
export type Fenster = "seite" | "zeichen" | "legende" | "zeit";
export const DARSTELLUNGEN = ["system", "dunkel", "hell"] as const;
export type Darstellung = (typeof DARSTELLUNGEN)[number];

const AB_WERK: Ebene[] = ["wind", "solar", "kraft", "handel", "stroemung", "wolken"];
const SCHRIFT = { klein: 90, gross: 130, schritt: 10, normal: 100 };
/** unter dieser Breite oder Höhe (in Bildpunkten) gilt die Ansicht fürs Telefon */
const HANDY = { breite: 760, hoehe: 480 };
const DICHTE_AM_HANDY = 0.65;
/** Viertelstunden je Sekunde beim Abspielen */
const TEMPO = 6;
/** Messwerte hinken etwa eine Stunde hinterher; ab drei Stunden steht ihr Alter dabei */
const RUECKSTAND_AB = 3;

const merke = (name: string, wert: string) => {
  try {
    localStorage.setItem(`strombrise-${name}`, wert);
  } catch {
    // ohne Speicher gilt die Einstellung bis zum Schließen
  }
};
const erinnere = (name: string) => {
  try {
    return localStorage.getItem(`strombrise-${name}`);
  } catch {
    return null;
  }
};
const aus = <T extends string>(text: string | null, erlaubt: readonly T[]) =>
  text?.split(",").filter((e): e is T => erlaubt.includes(e as T));
const FENSTERNAMEN: Fenster[] = ["seite", "zeichen", "legende", "zeit"];

class Zustand {
  private readonly adresse = new URLSearchParams(location.search);
  readonly ebenen = new SvelteSet<Ebene>(aus(this.adresse.get("ebenen") ?? erinnere("ebenen"), EBENEN) ?? AB_WERK);
  flaeche = $state<Flaeche | null>(
    aus(this.adresse.get("flaeche") ?? erinnere("flaeche"), FLAECHEN.map((f) => f.id))?.[0] ?? null,
  ); // prettier-ignore
  readonly daten = new Daten(() => this.ebenen);

  /** Stelle im Zeitraster; beim Abspielen auch zwischen zwei Viertelstunden */
  zeit = $state(0);
  spielt = $state(false);
  wahl = $state<Wahl | null>(null);

  darstellung = $state<Darstellung>(aus(erinnere("thema"), DARSTELLUNGEN)?.[0] ?? "dunkel");
  schrift = $state(klemme(Number(erinnere("schrift")) || SCHRIFT.normal, SCHRIFT.klein, SCHRIFT.gross));
  private systemHell = $state(matchMedia("(prefers-color-scheme: light)").matches);
  private bildpunkte = $state(bildpunktdichte());
  breite = $state(innerWidth);
  hoehe = $state(innerHeight);

  readonly zu = new SvelteSet<Fenster>(aus(erinnere("zu"), FENSTERNAMEN));
  /** nur die Karte, alle Fenster weg */
  voll = $state(false);
  /** welches der beiden linken Fenster offen bleibt, wenn der Platz nur für eines reicht */
  vorn = $state<"seite" | "zeichen">("seite");
  /** Blatt am Telefon hochgezogen */
  blatt = $state(false);
  /** Karte zeigt einzelne Windräder */
  nah = $state(false);

  seite = $state<Seite | null>(null);
  bauart = $state<Bauart | null>(null);
  karte = $state.raw<Karte | null>(null);

  thema: Thema = $derived(this.darstellung === "system" ? (this.systemHell ? "hell" : "dunkel") : this.darstellung);
  zeichner = $derived(new Zeichner(this.thema, this.bildpunkte));
  handy = $derived(this.breite < HANDY.breite || this.hoehe < HANDY.hoehe);
  /** Anteil der gezeichneten Windräder, Teilchen und Ortsnamen */
  dichte = $derived(this.handy ? DICHTE_AM_HANDY : 1);
  strom = $derived(this.daten.strom);
  jetzt = $derived(this.strom?.jetzt ?? 0);
  ms = $derived(this.strom ? zeitpunkt(this.strom, this.zeit) : Date.now());
  viertel = $derived(Math.round(this.zeit));
  stand = $derived(this.strom && standZu(this.strom, this.viertel));
  /** volle Stunden, die die letzte Messung zurückliegt; 0, solange die Quelle so schnell liefert wie üblich */
  rueckstand = $derived.by(() => {
    if (!this.strom || this.viertel !== this.jetzt) return 0;
    const stunden = Math.floor((Date.now() - zeitpunkt(this.strom, this.jetzt)) / 3_600_000);
    return stunden >= RUECKSTAND_AB ? stunden : 0;
  });
  guenstig = $derived(this.strom && guenstigstes(this.strom, this.aktuelleStelle));

  constructor() {
    matchMedia("(prefers-color-scheme: light)").addEventListener("change", (e) => (this.systemHell = e.matches));
    addEventListener("resize", () => {
      this.breite = innerWidth;
      this.hoehe = innerHeight;
      this.bildpunkte = bildpunktdichte();
    });
    addEventListener("popstate", () => this.ausAdresse());
    this.ausAdresse();
  }

  /** Viertelstunde der Uhr. Die Messwerte hinken etwa eine Stunde hinterher, Vergangenes ist kein günstiges Fenster mehr. */
  private get aktuelleStelle(): number {
    return this.strom ? Math.max(this.strom.jetzt, Math.floor((Date.now() - this.strom.t0) / 900_000)) : 0;
  }

  /* --- Ebenen --- */
  schalte(e: Ebene): void {
    if (!this.ebenen.delete(e)) this.ebenen.add(e);
    merke("ebenen", [...this.ebenen].join(","));
    this.daten.frische();
  }
  schalteFlaeche(f: Flaeche): void {
    this.flaeche = this.flaeche === f ? null : f;
    merke("flaeche", this.flaeche ?? "");
  }

  /* --- Zeit --- */
  setzeZeit(i: number): void {
    this.zeit = klemme(i, 0, (this.strom?.n ?? 1) - 1);
  }
  springe(i: number): void {
    this.halte();
    this.setzeZeit(i);
  }
  /** Neue Daten verschieben das Raster. Wer auf jetzt stand, bleibt auf jetzt; sonst bleibt der Zeitpunkt. */
  ordneZeit(vorher: { ms: number; aufJetzt: boolean } | null): void {
    if (!this.strom) return;
    this.setzeZeit(!vorher || vorher.aufJetzt ? this.strom.jetzt : (vorher.ms - this.strom.t0) / 900_000);
  }
  spiele(): void {
    if (!this.strom) return;
    if (this.zeit >= this.strom.n - 2) this.setzeZeit(0);
    this.spielt = true;
    let vorher = performance.now();
    const schritt = (t: number) => {
      if (!this.spielt || !this.strom) return;
      const weiter = this.zeit + (Math.max(0, t - vorher) / 1000) * TEMPO;
      vorher = t;
      if (weiter >= this.strom.n - 1) return this.halte();
      this.setzeZeit(weiter);
      requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
  }
  halte(): void {
    if (!this.spielt) return;
    this.spielt = false;
    this.setzeZeit(Math.round(this.zeit));
  }

  /* --- Auswahl --- */
  waehle(w: Wahl | null): void {
    this.wahl = w;
    if (!w) return;
    this.vorn = "seite";
    this.zu.delete("seite");
    this.blatt = true;
  }
  beschreibe(): Beschreibung | null {
    return this.wahl && this.karte ? this.karte.beschreibe(this.wahl) : null;
  }
  /** Von der Technikseite zu einer Anlage auf der Karte */
  aufKarte(w: Exclude<Wahl, { art: "land" }>): void {
    this.oeffne(null);
    if (!this.ebenen.has(w.art)) this.schalte(w.art);
    this.waehle(w);
    const [, x, y] = this.daten.festes!.standorte[w.art][w.i];
    this.karte?.ansicht.zu(x, y, 1.2);
  }

  /* --- Darstellung --- */
  get naechsteDarstellung(): Darstellung {
    return DARSTELLUNGEN[(DARSTELLUNGEN.indexOf(this.darstellung) + 1) % DARSTELLUNGEN.length];
  }
  wechsleDarstellung(): void {
    this.darstellung = this.naechsteDarstellung;
    merke("thema", this.darstellung);
  }
  kleinste = $derived(this.schrift <= SCHRIFT.klein);
  groesste = $derived(this.schrift >= SCHRIFT.gross);
  aendereSchrift(richtung: 1 | -1): void {
    this.schrift = klemme(this.schrift + richtung * SCHRIFT.schritt, SCHRIFT.klein, SCHRIFT.gross);
    merke("schrift", String(this.schrift));
  }
  klappe(f: Fenster, offen: boolean): void {
    if (offen) this.zu.delete(f);
    else this.zu.add(f);
    if (offen && (f === "seite" || f === "zeichen")) this.vorn = f;
    merke("zu", [...this.zu].join(","));
  }

  /* --- Seiten, jede mit eigener Adresse --- */
  oeffne(seite: Seite | null, bauart: Bauart | null = null): void {
    const q = new URLSearchParams(location.search);
    q.delete("seite");
    q.delete("typ");
    if (seite) q.set("seite", seite);
    if (bauart) q.set("typ", bauart);
    history.pushState(null, "", `${location.pathname}${q.size ? `?${q}` : ""}`);
    this.ausAdresse();
  }
  private ausAdresse(): void {
    const q = new URLSearchParams(location.search);
    const seite = q.get("seite");
    const typ = q.get("typ");
    this.seite = seite === "technik" || seite === "quellen" ? seite : null;
    this.bauart = typ && typ in TECHNIK ? (typ as Bauart) : null;
    if (this.seite) this.halte();
  }
}

export const zustand = new Zustand();
