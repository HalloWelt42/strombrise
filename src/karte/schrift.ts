/** Beschriftung: Schilder der Nachbarn, Regelzonen, Städte, Kraftwerke und Windparks. Was nicht frei Platz findet, bleibt weg. */
import { handelsstelle, zonenwert } from "../rechnung/strom";
import { kart } from "../rechnung/projektion";
import { de } from "../rechnung/zahlen";
import { NACHBARN, REGELZONEN, type Nachbar } from "../typen";
import type { Anlagen } from "./anlagen";
import { leere } from "./ansicht";
import { FARBEN } from "./farben";
import { KAUM, schildmass } from "./handel";
import { LAENDER, ueberdeckt, ZONENMITTE, type Rechteck, type Szene, type Ziel } from "./szene";

const SCHRIFT = "Barlow, sans-serif";
const ZEILE = 18;
const MEERE = [
  { name: "Nordsee", ort: kart(5.2, 55.2) },
  { name: "Ostsee", ort: kart(13.4, 54.95) },
];
type Stelle = [x: number, y: number];

export class Schrift {
  ziele: Ziel[] = [];
  private belegt: Rechteck[] = [];
  private windNachGroesse: number[] | undefined;

  constructor(private readonly x: CanvasRenderingContext2D) {}

  zeichne(s: Szene, anlagen: Anlagen, schilder: Record<Nachbar, Stelle>): void {
    this.belegt = [];
    this.ziele = [];
    leere(this.x);
    s.ansicht.schirm(this.x);
    this.x.lineJoin = "round";
    if (s.ebenen.has("handel")) this.nachbarn(s, schilder);
    if (s.ebenen.has("zonen")) this.zonen(s);
    this.staedte(s, anlagen);
    if (s.ebenen.has("kraft") && s.ansicht.stufe > 0.7) this.kraftwerke(s, anlagen);
    if (s.ebenen.has("wind") && s.ansicht.stufe > 2.2) this.windparks(s, anlagen);
    if (!s.ebenen.has("handel") || s.ansicht.stufe < 0.8) this.meere(s, schilder);
  }

  private text(s: Szene, t: string, a: number, b: number, groesse: number, staerke: number, farbe: string, mittig = true): void {
    const { x } = this;
    x.font = `${staerke} ${groesse}px ${SCHRIFT}`;
    x.textAlign = mittig ? "center" : "left";
    x.textBaseline = "middle";
    x.lineWidth = 4.5;
    x.strokeStyle = FARBEN[s.thema].hof;
    x.strokeText(t, a, b);
    x.fillStyle = farbe;
    x.fillText(t, a, b);
  }

  private breite(t: string, groesse: number, staerke: number): number {
    this.x.font = `${staerke} ${groesse}px ${SCHRIFT}`;
    return this.x.measureText(t).width;
  }

  /** Belegt die erste freie Stelle. Zuerst zählt auch, dass keine Zeichnung verdeckt wird. */
  private lege(breite: number, stellen: Stelle[], anlagen: Anlagen, nurNeben = false): Stelle | null {
    for (const streng of nurNeben ? [true] : [true, false])
      for (const [a, b] of stellen) {
        const r: Rechteck = [a, b, a + breite, b + ZEILE];
        if (this.belegt.some((q) => ueberdeckt(r, q)) || (streng && anlagen.verdeckt(r))) continue;
        this.belegt.push(r);
        return [a, b];
      }
    return null;
  }

  private nachbarn(s: Szene, schilder: Record<Nachbar, Stelle>): void {
    if (!s.strom) return;
    const f = FARBEN[s.thema];
    const i = handelsstelle(s.strom, s.zeit);
    const { kurz, b: breit, h: hoch } = schildmass(s);
    for (const land of NACHBARN) {
      const w = s.strom.handel[land][i];
      if (w == null) continue;
      const [a, b] = schilder[land];
      const wenig = Math.abs(w) < KAUM;
      this.text(s, kurz ? land : LAENDER[land].name, a, b - 9, 16, 600, f.schrift);
      this.text(
        s,
        wenig ? "0,0 GW" : `${de(Math.abs(w))} GW${kurz ? "" : w > 0 ? " Export" : " Import"}`,
        a,
        b + 10,
        15,
        600,
        wenig ? f.schrift2 : w > 0 ? f.raus : f.rein,
      );
      this.belegt.push([a - breit / 2 + 12, b - hoch / 2, a + breit / 2 - 12, b + hoch / 2]);
      this.ziele.push({ x: a, y: b, r: 0, wahl: { art: "land", i: land } });
    }
  }

  private zonen(s: Szene): void {
    if (!s.strom) return;
    const f = FARBEN[s.thema];
    for (const zone of REGELZONEN) {
      const w = zonenwert(s.strom, zone, s.zeit);
      if (w === null) continue;
      const a = s.ansicht.sx(ZONENMITTE[zone][0]);
      const b = s.ansicht.sy(ZONENMITTE[zone][1]);
      this.text(s, zone, a, b - 10, 17, 700, f.schrift);
      this.text(s, `${de(Math.abs(w))} GW ${w > 0 ? "Überschuss" : "Bedarf"}`, a, b + 10, 15, 600, f.schrift);
      this.belegt.push([a - 70, b - 22, a + 70, b + 22]);
    }
  }

  /** Ein Name erscheint, sobald Größe und Abstand zur nächstgrößeren Stadt es zulassen. */
  private staedte(s: Szene, anlagen: Anlagen): void {
    const { x } = this;
    const { ansicht } = s;
    const f = FARBEN[s.thema];
    const stufe = ansicht.stufe;
    for (const [name, wx, wy, einwohner, abstand] of s.festes.orte) {
      if (einwohner < 85_000 / 2 ** (stufe * 1.15)) break;
      if (abstand * ansicht.v.k < 50 / s.dichte) continue;
      const px = ansicht.sx(wx);
      const py = ansicht.sy(wy);
      if (px < -40 || py < 0 || px > ansicht.breite + 40 || py > ansicht.hoehe) continue;
      const gross = einwohner > 5e5;
      const groesse = gross ? 17 : einwohner > 2e5 || stufe > 2 ? 16 : 15;
      const staerke = gross ? 700 : 600;
      const w = this.breite(name, groesse, staerke);
      const werk = this.zeichnungAn(anlagen, px, py);
      const [l, o, r, u] = werk ?? [px - 6, py - 6, px + 6, py + 6];
      const m = werk ? (o + u) / 2 : py;
      const stelle = this.lege(w + 4, [[r, m - 9], [l - w - 4, m - 9], [px - w / 2 - 2, o - ZEILE], [px - w / 2 - 2, u]], anlagen); // prettier-ignore
      if (!stelle) continue;
      if (!werk) {
        x.beginPath();
        x.arc(px, py, gross ? 3.2 : 2.5, 0, Math.PI * 2);
        x.lineWidth = 3.5;
        x.strokeStyle = f.hof;
        x.stroke();
        x.fillStyle = f.schrift;
        x.fill();
      }
      this.text(s, name, stelle[0] + 2, stelle[1] + 9, groesse, staerke, f.schrift, false);
    }
  }

  /** Steht an der Stelle ein Kraftwerk, ersetzt dessen Zeichnung den Ortspunkt. */
  private zeichnungAn(anlagen: Anlagen, px: number, py: number): Rechteck | undefined {
    const weit = (q: Rechteck) => Math.hypot((q[0] + q[2]) / 2 - px, (q[1] + q[3]) / 2 - py);
    return anlagen.hindernisse
      .filter((q) => px > q[0] - 2 && px < q[2] + 2 && py > q[1] - 2 && py < q[3] + 2)
      .sort((p, q) => weit(p) - weit(q))[0];
  }

  private kraftwerke(s: Szene, anlagen: Anlagen): void {
    const { ansicht } = s;
    const radien = new Map(anlagen.ziele.flatMap((z) => (z.wahl.art === "kraft" ? [[z.wahl.i, z.r] as const] : [])));
    for (let i = s.festes.standorte.kraft.length - 1; i >= 0; i--) {
      // die Liste ist aufsteigend nach Leistung sortiert
      const [name, wx, wy, mw] = s.festes.standorte.kraft[i];
      if (mw < 1600 / 2 ** (ansicht.stufe * 1.5)) break;
      const a = ansicht.sx(wx);
      const b = ansicht.sy(wy);
      if (!ansicht.imBild(a, b, 0)) continue;
      const w = this.breite(name, 15, 500);
      const h = radien.get(i) ?? 12;
      const stelle = this.lege(w + 4, [[a - w / 2 - 2, b + h + 1], [a + h + 2, b - 9], [a - h - w - 6, b - 9], [a - w / 2 - 2, b - h - ZEILE]], anlagen, true); // prettier-ignore
      if (stelle) this.text(s, name, stelle[0] + 2, stelle[1] + 9, 15, 500, FARBEN[s.thema].schrift2, false);
    }
  }

  private windparks(s: Szene, anlagen: Anlagen): void {
    const { ansicht } = s;
    const { wind } = s.festes.standorte;
    this.windNachGroesse ??= wind.map((_, i) => i).sort((a, b) => wind[b][3] - wind[a][3]);
    for (const i of this.windNachGroesse) {
      const [name, wx, wy, mw] = wind[i];
      if (mw < 420 / 2 ** (ansicht.stufe * 1.02)) break;
      const a = ansicht.sx(wx);
      const b = ansicht.sy(wy);
      if (name === "Windpark" || !ansicht.imBild(a, b, 0)) continue;
      const w = this.breite(name, 15, 500);
      const stellen = [8, 26, 44, -26, 62, -44, 80].flatMap((o): Stelle[] => [[a - w / 2 - 2, b + o], [a + 8, b + o], [a - w - 12, b + o]]); // prettier-ignore
      const stelle = this.lege(w + 4, stellen, anlagen, true);
      if (stelle) this.text(s, name, stelle[0] + 2, stelle[1] + 9, 15, 500, FARBEN[s.thema].schrift2, false);
    }
  }

  private meere(s: Szene, schilder: Record<Nachbar, Stelle>): void {
    const { x } = this;
    x.font = `italic 500 16px ${SCHRIFT}`;
    x.fillStyle = FARBEN[s.thema].see;
    x.textAlign = "center";
    for (const { name, ort } of MEERE) {
      const a = s.ansicht.sx(ort[0]);
      const b = s.ansicht.sy(ort[1]);
      if (s.ebenen.has("handel") && Object.values(schilder).some(([p, q]) => Math.abs(p - a) < 100 && Math.abs(q - b) < 40)) continue;
      x.fillText(name, a, b);
    }
  }
}
