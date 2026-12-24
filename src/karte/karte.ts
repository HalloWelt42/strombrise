/** Die Karte: ordnet die Zeichenschichten, reagiert auf Eingaben und beschreibt, was angeklickt wurde. Kennt weder Quellen noch Oberfläche. */
import { handelMit, schaetze, standZu, zeitpunkt } from "../rechnung/strom";
import { de, klemme } from "../rechnung/zahlen";
import type { Bauart, Festes, Nachbar, Wahl, Werkklasse } from "../typen";
import { Anlagen } from "./anlagen";
import { Ansicht, leere, type Ausschnitt, type Rand } from "./ansicht";
import { hoereAuf } from "./eingabe";
import { Grundriss, zeichneGrund } from "./grund";
import { schildmass, schildorte, zeichneHandel } from "./handel";
import { Schrift } from "./schrift";
import { Stroemung } from "./stroemung";
import { LAENDER, NAH_AB, type Szene } from "./szene";
import { Wetterbild } from "./wetterbild";
import { bildpunktdichte, Zeichner } from "./zeichner";

const SCHICHTEN = ["grund", "wetter", "stroemung", "anlagen", "fluss", "schrift"] as const;
type Schicht = (typeof SCHICHTEN)[number];
/** längster Zeitschritt, damit nach einer Pause nichts springt */
const HOECHSTENS_MS = 50;

export interface Landwert {
  art: "land";
  i: Nachbar;
  name: string;
  /** GW, Export positiv */
  gw: number | null;
}
export interface Anlagenwert {
  art: "wind" | "solar" | "kraft";
  i: number;
  name: string;
  klasse: "wind" | "solar" | Werkklasse;
  bauart: Bauart;
  mw: number;
  anteil: number | null;
  see: boolean;
  anzahl: number | null;
  /** Das Register nennt nur den Landkreis, das Zeichen steht in dessen Mitte */
  nurLandkreis: boolean;
  /** Wetter am Ort; null, solange das Gitter fehlt */
  wetter: { wind: number; sonne: number; temperatur: number } | null;
  x: number;
  y: number;
}
export type Beschreibung = Landwert | Anlagenwert;

export interface Kartenhoerer {
  /** Ort angetippt oder, mit null, ins Leere */
  wahl(w: Wahl | null): void;
  /** Wechsel zwischen Lichtpunkten und einzelnen Windrädern */
  nah(nah: boolean): void;
}
export type Kartenangaben = Partial<
  Pick<Szene, "strom" | "feld" | "bilder" | "ebenen" | "flaeche" | "zeit" | "zeichner" | "wahl" | "dichte">
>;

export class Karte {
  readonly ansicht: Ansicht;
  /** hält das Zeichnen an, solange eine andere Seite davorliegt */
  pause = false;
  nah = false;
  private readonly szene: Szene;
  private readonly x: Record<Schicht, CanvasRenderingContext2D>;
  private readonly tipp: HTMLElement;
  private readonly grundriss: Grundriss;
  private readonly wetterbild: Wetterbild;
  private readonly anlagen: Anlagen;
  private readonly schrift: Schrift;
  private readonly stroemung: Stroemung;
  private readonly offen = { grund: true, wetter: true, anlagen: true };
  private phase = 0;
  private letztes = 0;
  private schilder!: Record<Nachbar, [number, number]>;
  private readonly ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(
    private readonly el: HTMLElement,
    festes: Festes,
    private readonly hoerer: Kartenhoerer,
  ) {
    this.x = Object.fromEntries(SCHICHTEN.map((n) => [n, this.leinwand()])) as Record<Schicht, CanvasRenderingContext2D>;
    this.tipp = document.createElement("div");
    this.tipp.className = "kartentipp";
    this.tipp.hidden = true;
    el.append(this.tipp);
    this.ansicht = new Ansicht(this.ruhig, () => this.neu());
    this.grundriss = new Grundriss(festes.grenzen);
    this.wetterbild = new Wetterbild(this.x.wetter, this.grundriss);
    this.anlagen = new Anlagen(this.x.anlagen);
    this.schrift = new Schrift(this.x.schrift);
    this.stroemung = new Stroemung(this.x.stroemung, this.ruhig);
    this.szene = {
      ansicht: this.ansicht, festes, thema: "dunkel", zeichner: new Zeichner("dunkel", 1), strom: null, feld: null, bilder: {},
      ebenen: new Set(), flaeche: null, zeit: 0, ms: Date.now(), wahl: null, auslastung: null, dichte: 1,
    }; // prettier-ignore
    hoereAuf(el, {
      schiebe: (dx, dy) => this.ansicht.schiebe(dx, dy),
      zoome: (f, px, py, weich) => this.ansicht.zoome(f, weich, px, py),
      tippe: (px, py) => hoerer.wahl(this.treffer(px, py)),
      schwebe: (px, py) => this.schwebe(px, py),
      verlasse: () => (this.tipp.hidden = true),
    });
    new ResizeObserver(() => this.groesse()).observe(el);
    const lauf = (t: number) => {
      this.takt(t);
      requestAnimationFrame(lauf);
    };
    requestAnimationFrame(lauf);
  }

  setze(a: Kartenangaben): void {
    const s = this.szene;
    const neuerZeichner = a.zeichner !== undefined && a.zeichner !== s.zeichner;
    Object.assign(s, a, { thema: (a.zeichner ?? s.zeichner).thema });
    if (neuerZeichner) this.neu();
    s.ms = s.strom ? zeitpunkt(s.strom, s.zeit) : Date.now();
    this.offen.wetter = this.offen.anlagen = true;
  }

  setzeRand = (rand: Rand, weich: boolean) => this.ansicht.setzeRand(rand, weich);
  zeige = (a: Ausschnitt) => this.ansicht.fahre(a, false);

  neu(): void {
    this.offen.grund = this.offen.wetter = this.offen.anlagen = true;
    this.stroemung.verwirf();
  }

  private leinwand(): CanvasRenderingContext2D {
    const c = document.createElement("canvas");
    c.className = "leinwand";
    this.el.append(c);
    return c.getContext("2d")!;
  }

  private groesse(): void {
    const { width, height } = this.el.getBoundingClientRect();
    if (!width) return;
    const dpr = bildpunktdichte();
    for (const [name, x] of Object.entries(this.x)) {
      const d = name === "stroemung" ? 1 : dpr;
      x.canvas.width = Math.round(width * d);
      x.canvas.height = Math.round(height * d);
    }
    this.ansicht.setzeGroesse(width, height, dpr);
  }

  private takt(t: number): void {
    if (!this.ansicht.breite || this.pause) return;
    const dt = Math.min(HOECHSTENS_MS, t - (this.letztes || t));
    this.letztes = t;
    this.ansicht.takt();
    const { x, szene, offen } = this;
    if (offen.grund) zeichneGrund(x.grund, this.grundriss, szene);
    if (offen.wetter) this.wetterbild.zeichne(szene);
    if (offen.anlagen) this.standorte();
    offen.grund = offen.wetter = offen.anlagen = false;
    if (!this.ruhig) this.phase += dt / 1000;
    this.stroemung.zeichne(szene, dt);
    this.bewegtes();
  }

  private standorte(): void {
    const { szene } = this;
    const { strom, feld } = szene;
    szene.auslastung = strom && feld ? schaetze(standZu(strom, szene.zeit), szene.festes.standorte, feld, szene.ms) : null;
    this.schilder = schildorte(szene);
    this.anlagen.zeichne(szene);
    this.schrift.zeichne(szene, this.anlagen, this.schilder);
    const nah = this.ansicht.v.k > NAH_AB;
    if (nah === this.nah) return;
    this.nah = nah;
    this.hoerer.nah(nah);
  }

  private bewegtes(): void {
    const { fluss } = this.x;
    leere(fluss);
    this.ansicht.schirm(fluss);
    if (this.szene.ebenen.has("handel")) zeichneHandel(fluss, this.szene, this.schilder, this.phase);
    this.anlagen.drehe(fluss, this.szene, this.phase);
  }

  private treffer(px: number, py: number): Wahl | null {
    const { b, h } = schildmass(this.szene);
    const schild = this.schrift.ziele.find((z) => Math.abs(px - z.x) < b / 2 && Math.abs(py - z.y) < h / 2);
    if (schild) return schild.wahl;
    let beste: Wahl | null = null;
    let naechster = Infinity;
    for (const z of this.anlagen.ziele) {
      const d = Math.hypot(px - z.x, py - z.y) - (z.wahl.art === "kraft" ? 3 : 0);
      if (d < z.r && d < naechster) [beste, naechster] = [z.wahl, d];
    }
    return beste;
  }

  beschreibe(w: Wahl): Beschreibung {
    const { szene } = this;
    if (w.art === "land") return { ...w, name: LAENDER[w.i].name, gw: szene.strom && handelMit(szene.strom, w.i, szene.zeit) };
    const { standorte } = szene.festes;
    const { feld, ms, auslastung } = szene;
    const [name, x, y, mw] = standorte[w.art][w.i];
    const wetter = feld && { wind: feld.wind(x, y, ms), sonne: feld.wert("s", x, y, ms), temperatur: feld.wert("t", x, y, ms) };
    const grund = { i: w.i, name, mw, wetter, x, y, see: false, anzahl: null, nurLandkreis: false };
    if (w.art === "kraft") {
      const [, , , , klasse, typ, nurLandkreis] = standorte.kraft[w.i];
      return { ...grund, art: "kraft", klasse, bauart: typ, anteil: auslastung?.klasse[klasse] ?? null, nurLandkreis: nurLandkreis === 1 };
    }
    const anteil = auslastung?.[w.art][w.i] ?? null;
    if (w.art === "solar") return { ...grund, art: "solar", name: `Solarpark ${name}`, klasse: "solar", bauart: "solar", anteil };
    const [, , , , see, anzahl] = standorte.wind[w.i];
    return { ...grund, art: "wind", klasse: "wind", bauart: "wind", anteil, see: see === 1, anzahl };
  }

  private schwebe(px: number, py: number): void {
    const w = this.treffer(px, py);
    this.el.style.cursor = w ? "pointer" : "";
    this.tipp.hidden = !w;
    if (!w) return;
    const b = this.beschreibe(w);
    const name = document.createElement("b");
    const wert = document.createElement("span");
    name.textContent = b.name;
    wert.textContent = kurzwert(b);
    this.tipp.replaceChildren(name, wert);
    const x = klemme(px + 16, 4, this.ansicht.breite - this.tipp.offsetWidth - 8);
    this.tipp.style.transform = `translate(${Math.round(x)}px,${Math.round(Math.max(4, py - 54))}px)`;
  }
}

function kurzwert(b: Beschreibung): string {
  if (b.art === "land") return b.gw === null ? "" : `${de(Math.abs(b.gw))} GW ${b.gw > 0 ? "Export" : "Import"}`;
  if (b.anteil === null) return `${de(b.mw, b.mw < 100 ? 1 : 0)} MW`;
  return `${de(b.mw * b.anteil, 0)} von ${de(b.mw, 0)} MW`;
}
