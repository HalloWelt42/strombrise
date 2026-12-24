/** Schicht der Standorte: Lichtpunkte für Wind und Solar, Zeichnungen für Kraftwerke, aus der Nähe einzelne Windräder. */
import { klemme } from "../rechnung/zahlen";
import type { Werkklasse } from "../typen";
import { leere } from "./ansicht";
import { FARBEN } from "./farben";
import { NAH_AB, ueberdeckt, type Rechteck, type Szene, type Ziel } from "./szene";
import { STELLUNGEN, stempleFluegel } from "./windrad";

const TAU = Math.PI * 2;
/** unter diesem Wert in W/m² gilt es als dunkel, dann blinken die Windräder */
const DUNKEL = 8;
const ANLAUF = 3;

interface Windrad {
  x: number;
  y: number;
  r: number;
  /** Drittelumdrehungen je Sekunde mal Bogenmaß */
  dreh: number;
  phase: number;
  /** Stauchung durch die Blickrichtung */
  breit: number;
  seite: number;
  nacht: boolean;
}

export class Anlagen {
  /** anklickbare Stellen und Flächen, die Schrift frei lassen soll; gelten bis zum nächsten Zeichnen */
  ziele: Ziel[] = [];
  hindernisse: Rechteck[] = [];
  private raeder: Windrad[] = [];
  private reihenfolge: number[] | undefined;

  constructor(private readonly x: CanvasRenderingContext2D) {}

  zeichne(s: Szene): void {
    const { x } = this;
    this.ziele = [];
    this.hindernisse = [];
    this.raeder = [];
    leere(x);
    s.ansicht.schirm(x);
    if (s.ebenen.has("solar")) this.punkte(s, "solar");
    if (s.ebenen.has("wind")) {
      if (s.ansicht.v.k > NAH_AB) this.windraeder(s);
      else this.punkte(s, "wind");
    }
    if (s.ebenen.has("kraft")) this.kraftwerke(s);
    this.markiere(s);
  }

  private punkte(s: Szene, art: "wind" | "solar"): void {
    const { x } = this;
    const { ansicht } = s;
    const hell = s.thema === "hell";
    const eckig = art === "solar";
    const licht = s.zeichner.licht(art);
    const groesse = 1 + klemme(ansicht.stufe, 0, 6) * 0.42;
    const kerne = new Path2D();
    x.globalCompositeOperation = hell ? "multiply" : "lighter";
    s.festes.standorte[art].forEach(([, wx, wy, mw], i) => {
      const px = ansicht.sx(wx);
      const py = ansicht.sy(wy);
      if (!ansicht.imBild(px, py, 50)) return;
      const anteil = s.auslastung?.[art][i] ?? 0;
      const ist = mw * anteil;
      const kern = (0.55 + Math.sqrt(mw) * 0.1) * groesse;
      if (ist > 0.4) {
        const r = (2.6 + Math.sqrt(ist) * 0.92) * groesse;
        x.globalAlpha = klemme(0.24 + anteil * 0.6, 0, hell ? 0.55 : 0.85) * (eckig ? 0.75 : 1);
        x.drawImage(licht, px - r, py - r, r * 2, r * 2);
      }
      if (kern > 0.7) {
        if (eckig) kerne.rect(px - kern, py - kern, kern * 2, kern * 2);
        else punkt(kerne, px, py, kern);
      }
      this.ziele.push({ x: px, y: py, r: Math.max(7, kern + 4), wahl: { art, i } });
    });
    x.globalCompositeOperation = "source-over";
    x.globalAlpha = hell ? 0.85 : 0.8;
    x.fillStyle = `rgb(${FARBEN[s.thema][art]})`;
    x.fill(kerne);
    x.globalAlpha = 1;
  }

  /** Wählt so viele Räder, dass keines das andere verdeckt. Die übrigen stehen als Punkt an ihrem Ort. */
  private windraeder(s: Szene): void {
    const { ansicht, feld, ms } = s;
    const { v } = ansicht;
    const t = s.festes.standorte.turbinen;
    const stufe = 2 ** (Math.round(Math.log2(v.k) * 3) / 3);
    const gross = klemme(11 + 6.5 * Math.log2(stufe / NAH_AB), 11, 44);
    const abstand = (gross * 1.9) / stufe / s.dichte;
    const halbeBreite = (ansicht.breite / 2 + 60) / v.k;
    const halbeHoehe = (ansicht.hoehe / 2 + 120) / v.k;
    this.reihenfolge ??= Array.from({ length: t.length / 3 }, (_, i) => i * 3).sort((p, q) => t[q + 2] - t[p + 2] || p - q);
    const zellen = new Map<number, [number, number][]>();
    const zelle = (p: number, q: number) => p * 100003 + q;
    const punkte = new Path2D();

    for (const i of this.reihenfolge) {
      const px = t[i];
      const py = t[i + 1];
      if (Math.abs(px - v.x) > halbeBreite || Math.abs(py - v.y) > halbeHoehe) continue;
      const zx = Math.floor(px / abstand);
      const zy = Math.floor(py / abstand);
      if (!this.frei(zellen, zelle, zx, zy, px, py, abstand)) {
        punkt(punkte, ansicht.sx(px), ansicht.sy(py), 1.7);
        continue;
      }
      const name = zelle(zx, zy);
      const nachbarn = zellen.get(name);
      if (nachbarn) nachbarn.push([px, py]);
      else zellen.set(name, [[px, py]]);
      const u = feld?.wert("u", px, py, ms) ?? 0;
      const w = feld?.wert("v", px, py, ms) ?? 0;
      const tempo = Math.hypot(u, w);
      this.raeder.push({
        x: px,
        y: py,
        r: Math.max(8, Math.round((gross * (0.68 + Math.sqrt(t[i + 2] / 10) * 0.17)) / 2) * 2),
        dreh: tempo > ANLAUF ? klemme(tempo, ANLAUF, 13) * 0.17 : 0,
        phase: (px * 7 + py * 3) % TAU,
        breit: 0.6 + (0.4 * Math.abs(w)) / (tempo || 1),
        seite: Math.round((u / (tempo || 1)) * 2) / 2,
        nacht: feld ? feld.wert("s", px, py, ms) < DUNKEL : false,
      });
    }
    this.raeder.sort((p, q) => q.y - p.y);
    for (const { x, y, r } of this.raeder) {
      const a = ansicht.sx(x);
      const b = ansicht.sy(y);
      this.hindernisse.push([a - r * 0.8, b - r * 2.5, a + r * 0.8, b + 3]);
    }
    this.x.fillStyle = `rgb(${FARBEN[s.thema].wind})`;
    this.x.globalAlpha = 0.9;
    this.x.fill(punkte);
    this.x.globalAlpha = 1;
    s.festes.standorte.wind.forEach(([, wx, wy], i) => {
      const a = ansicht.sx(wx);
      const b = ansicht.sy(wy);
      if (ansicht.imBild(a, b, 20)) this.ziele.push({ x: a, y: b, r: 26, wahl: { art: "wind", i } });
    });
  }

  private frei(
    zellen: Map<number, [number, number][]>,
    zelle: (p: number, q: number) => number,
    zx: number,
    zy: number,
    px: number,
    py: number,
    abstand: number,
  ): boolean {
    for (let p = -1; p < 2; p++)
      for (let q = -1; q < 2; q++)
        for (const o of zellen.get(zelle(zx + p, zy + q)) ?? [])
          if ((o[0] - px) ** 2 + ((o[1] - py) * 0.8) ** 2 < abstand * abstand) return false;
    return true;
  }

  /** Dreht die Räder; läuft in jedem Bild auf der obersten Zeichenfläche. */
  drehe(x: CanvasRenderingContext2D, s: Szene, phase: number): void {
    const { ansicht, zeichner } = s;
    const lampen: [number, number, number][] = [];
    const lampeAn = phase % 1.5 < 0.9;
    for (const q of this.raeder) {
      const R = q.r;
      const px = ansicht.sx(q.x);
      const py = ansicht.sy(q.y);
      if (px < -R * 2 || py < -R || px > ansicht.breite + R * 2 || py > ansicht.hoehe + R * 3) continue;
      const turm = zeichner.turm(R, q.seite);
      const drittel = ((((phase * q.dreh + q.phase) / (TAU / 3)) % 1) + 1) % 1;
      const nabe = py - turm.h;
      x.drawImage(turm.c, px - turm.fx, py - turm.fy, turm.w, turm.hoch);
      stempleFluegel(x, zeichner.fluegel(R), Math.floor(drittel * STELLUNGEN) % STELLUNGEN, px, nabe, q.breit);
      if (q.nacht && lampeAn) lampen.push([px + q.seite * R * 0.1, nabe - R * 0.1, Math.max(1.1, R * 0.05)]);
    }
    if (!lampen.length) return;
    for (const [farbe, weite] of [
      ["rgba(255,40,30,.3)", 2.6],
      ["#ff3226", 1],
    ] as const) {
      const p = new Path2D();
      for (const [a, b, r] of lampen) punkt(p, a, b, r * weite);
      x.fillStyle = farbe;
      x.fill(p);
    }
  }

  /** Kleine Zeichnung je Bauart, darunter ein Balken mit der Auslastung. Wo es eng wird, bleibt ein Punkt. */
  private kraftwerke(s: Szene): void {
    const { x } = this;
    const { ansicht } = s;
    const f = FARBEN[s.thema];
    const hell = s.thema === "hell";
    const stufe = klemme(ansicht.stufe, 0, 6);
    const mindestens = stufe < 0.5 ? 300 : stufe < 1.1 ? 100 : stufe < 2 ? 25 : 0;
    const bilder: { px: number; py: number; b: number; i: number }[] = [];
    const punkte: Partial<Record<Werkklasse, Path2D>> = {};
    const liste = s.festes.standorte.kraft;
    for (let i = liste.length - 1; i >= 0; i--) {
      const [, wx, wy, mw, klasse] = liste[i];
      if (mw < mindestens) continue;
      const px = ansicht.sx(wx);
      const py = ansicht.sy(wy);
      if (!ansicht.imBild(px, py, 60)) continue;
      const b = klemme(Math.round(((12 + Math.sqrt(mw) * 0.27) * (1 + stufe * 0.22)) / 2) * 2, 16, 60);
      if (bilder.some((o) => Math.abs(o.px - px) < (o.b + b) * 0.46 && Math.abs(o.py - py) < (o.b + b) * 0.42)) {
        punkt((punkte[klasse] ??= new Path2D()), px, py, 2 + stufe * 0.25);
        this.ziele.push({ x: px, y: py, r: 7, wahl: { art: "kraft", i } });
        continue;
      }
      bilder.push({ px, py, b, i });
      this.ziele.push({ x: px, y: py, r: b * 0.55, wahl: { art: "kraft", i } });
    }
    for (const [klasse, pfad] of Object.entries(punkte)) {
      x.lineWidth = 2;
      x.strokeStyle = f.hof;
      x.stroke(pfad);
      x.fillStyle = `rgb(${f[klasse as Werkklasse]})`;
      x.fill(pfad);
    }
    bilder.sort((a, b) => a.py - b.py);
    for (const { px, py, b, i } of bilder) {
      const [, , , , klasse, typ] = liste[i];
      const stempel = s.zeichner.werk(typ, b);
      const anteil = s.auslastung?.klasse[klasse];
      const bw = Math.round(b * 0.84);
      const bh = Math.max(3, Math.round(b * 0.1));
      const x0 = Math.round(px - bw / 2);
      const y = Math.round(py + b * 0.4) + 1;
      x.drawImage(stempel.c, px - stempel.w / 2, py + b * 0.4 - stempel.fuss, stempel.w, stempel.h);
      x.fillStyle = hell ? "#33475a" : "#040b13";
      x.fillRect(x0 - 1, y, bw + 2, bh + 2);
      x.fillStyle = hell ? "#dfe6ec" : "#2a3a4b";
      x.fillRect(x0, y + 1, bw, bh);
      if (anteil) {
        x.fillStyle = `rgb(${f[klasse]})`;
        x.fillRect(x0, y + 1, bw * anteil, bh);
      }
      this.hindernisse.push([px - b * 0.52, py - b * 0.5, px + b * 0.52, y + bh + 2]);
    }
  }

  private markiere(s: Szene): void {
    if (!s.wahl || s.wahl.art === "land") return;
    const q = s.festes.standorte[s.wahl.art][s.wahl.i];
    const { x } = this;
    x.lineWidth = 2;
    x.strokeStyle = FARBEN[s.thema].schrift;
    x.beginPath();
    x.arc(s.ansicht.sx(q[1]), s.ansicht.sy(q[2]), 15, 0, TAU);
    x.stroke();
  }

  verdeckt = (r: Rechteck) => this.hindernisse.some((h) => ueberdeckt(r, h));
}

function punkt(p: Path2D, x: number, y: number, r: number): void {
  p.moveTo(x + r, y);
  p.arc(x, y, r, 0, TAU);
}
