/** Stromhandel mit den Nachbarn: Lage der Länderschilder und die fließenden Pfeile. */
import { handelsstelle } from "../rechnung/strom";
import { klemme } from "../rechnung/zahlen";
import { NACHBARN, type Nachbar } from "../typen";
import { FARBEN } from "./farben";
import { LAENDER, type Szene } from "./szene";

type Punkt = [number, number];
/** Auf schmalen Karten steht nur das Länderkürzel, sonst verdeckten die Schilder das halbe Land. */
const KURZ_UNTER = 600;
export interface Schildmass {
  kurz: boolean;
  b: number;
  h: number;
}
export const schildmass = (s: Szene): Schildmass =>
  s.ansicht.breite < KURZ_UNTER ? { kurz: true, b: 60, h: 40 } : { kurz: false, b: 144, h: 46 };
/** darunter in GW fließt so wenig, dass kein Pfeil steht */
export const KAUM = 0.05;

/** Ein Schild bleibt am sichtbaren Rand stehen, solange der Grenzübergang im Bild ist. */
function schildort(s: Szene, land: Nachbar, mass: Schildmass): Punkt {
  const { ansicht } = s;
  const { rand } = ansicht;
  const { schild, grenze } = LAENDER[land];
  const x = ansicht.sx(schild[0]);
  const y = ansicht.sy(schild[1]);
  const gx = ansicht.sx(grenze[0]);
  const gy = ansicht.sy(grenze[1]);
  const sichtbar = gx >= rand.l && gx <= ansicht.breite - rand.r && gy >= rand.o && gy <= ansicht.hoehe - rand.u;
  if (!sichtbar) return [x, y];
  return [klemme(x, rand.l + mass.b / 2, ansicht.breite - rand.r - mass.b / 2), klemme(y, rand.o + 28, ansicht.hoehe - rand.u - 28)];
}

/** Alle Schilder; sich überdeckende rücken auf dem kürzeren Weg auseinander. */
export function schildorte(s: Szene): Record<Nachbar, Punkt> {
  const mass = schildmass(s);
  const orte = Object.fromEntries(NACHBARN.map((l) => [l, schildort(s, l, mass)])) as Record<Nachbar, Punkt>;
  const liste = Object.values(orte);
  for (let runde = 0; runde < 6; runde++)
    for (let i = 0; i < liste.length; i++)
      for (let j = i + 1; j < liste.length; j++) {
        const p = liste[i];
        const q = liste[j];
        const dx = q[0] - p[0];
        const dy = q[1] - p[1];
        const fx = mass.b - Math.abs(dx);
        const fy = mass.h - Math.abs(dy);
        if (fx <= 0 || fy <= 0) continue;
        const achse = fy < fx && Math.abs(dy) > 12 ? 1 : 0;
        const weg = (achse ? fy * Math.sign(dy) : fx * (Math.sign(dx) || 1)) / 2;
        p[achse] -= weg;
        q[achse] += weg;
      }
  return orte;
}

export function zeichneHandel(x: CanvasRenderingContext2D, s: Szene, orte: Record<Nachbar, Punkt>, phase: number): void {
  if (!s.strom) return;
  const { ansicht } = s;
  const farben = FARBEN[s.thema];
  const i = handelsstelle(s.strom, s.zeit);
  const { b: schildB, h: schildH } = schildmass(s);
  x.lineCap = "round";
  for (const land of NACHBARN) {
    const w = s.strom.handel[land][i];
    if (w == null || Math.abs(w) < KAUM) continue;
    const grenze: Punkt = [ansicht.sx(LAENDER[land].grenze[0]), ansicht.sy(LAENDER[land].grenze[1])];
    const [bx, by] = orte[land];
    const weite = Math.hypot(bx - grenze[0], by - grenze[1]);
    const winkel = Math.atan2(by - grenze[1], bx - grenze[0]);
    const halbesSchild = 1 / Math.hypot(Math.cos(winkel) / (schildB / 2 + 12), Math.sin(winkel) / (schildH / 2 + 13));
    const kurz = Math.max(0.3, 1 - (halbesSchild + (w > 0 ? 8 : 0)) / weite);
    const vorSchild: Punkt = [grenze[0] + (bx - grenze[0]) * kurz, grenze[1] + (by - grenze[1]) * kurz];
    const [von, nach] = w > 0 ? [grenze, vorSchild] : [vorSchild, grenze];
    pfeil(x, von, nach, Math.abs(w), w > 0 ? farben.raus : farben.rein, phase);
  }
}

function pfeil(x: CanvasRenderingContext2D, von: Punkt, nach: Punkt, gw: number, farbe: string, phase: number): void {
  const mx = (von[0] + nach[0]) / 2 - (nach[1] - von[1]) * 0.16;
  const my = (von[1] + nach[1]) / 2 + (nach[0] - von[0]) * 0.16;
  const dicke = 2.5 + Math.sqrt(gw) * 3.4;
  x.strokeStyle = x.fillStyle = farbe;
  x.beginPath();
  x.moveTo(...von);
  x.quadraticCurveTo(mx, my, ...nach);
  x.globalAlpha = 0.3;
  x.lineWidth = dicke;
  x.stroke();
  x.globalAlpha = 1;
  x.lineWidth = Math.max(1.6, dicke * 0.42);
  x.setLineDash([5, 13]);
  x.lineDashOffset = -phase * (14 + gw * 9);
  x.stroke();
  x.setLineDash([]);
  const winkel = Math.atan2(nach[1] - my, nach[0] - mx);
  const spitze = 5 + dicke * 0.85;
  x.beginPath();
  for (const dreh of [0, 2.35, -2.35]) x.lineTo(nach[0] + Math.cos(winkel + dreh) * spitze, nach[1] + Math.sin(winkel + dreh) * spitze);
  x.fill();
}
