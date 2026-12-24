/** Windräder: Turm und Flügel als vorgezeichnete Bilder, damit sich viele auf einmal flüssig drehen. */
import type { Thema } from "../typen";
import { FARBEN } from "./farben";
import { flaeche2d } from "./leinwand";

const TAU = Math.PI * 2;
const SPALTEN = 8;
/** Stellungen auf einem Drittel der Umdrehung, der Rest sieht gleich aus */
export const STELLUNGEN = 40;

export interface Fluegelbild {
  c: HTMLCanvasElement;
  kante: number;
  m: number;
}
export interface Turmbild {
  c: HTMLCanvasElement;
  fx: number;
  fy: number;
  h: number;
  w: number;
  hoch: number;
}

/** Zeichnet eine Flügelstellung um den Punkt (px, py); schmal staucht das Rad, wenn es schräg steht. */
export function stempleFluegel(x: CanvasRenderingContext2D, f: Fluegelbild, stellung: number, px: number, py: number, schmal = 1): void {
  const spalte = stellung % SPALTEN;
  const zeile = Math.floor(stellung / SPALTEN);
  x.drawImage(f.c, spalte * f.kante, zeile * f.kante, f.kante, f.kante, px - f.m * schmal, py - f.m, f.m * 2 * schmal, f.m * 2);
}

export function fluegelbild(R: number, thema: Thema, dpr: number): Fluegelbild {
  const hell = thema === "hell",
    d = dpr,
    m = R + 5,
    kante = Math.ceil(m * 2 * d),
    x = flaeche2d(kante * SPALTEN, kante * (STELLUNGEN / SPALTEN)),
    c = x.canvas,
    dick = Math.max(R * 0.085, 1.25);
  const blatt = new Path2D();
  blatt.moveTo(R * 0.05, -dick * 0.42);
  blatt.bezierCurveTo(R * 0.16, -dick * 0.55, R * 0.5, -dick * 0.42, R, -dick * 0.02);
  blatt.bezierCurveTo(R * 0.97, dick * 0.22, R * 0.62, dick * 0.55, R * 0.27, dick * 1.12);
  blatt.bezierCurveTo(R * 0.17, dick * 1.15, R * 0.1, dick * 0.5, R * 0.05, dick * 0.42);
  blatt.closePath();
  const licht = x.createLinearGradient(0, -dick * 0.5, 0, dick * 1.1);
  licht.addColorStop(0, "#ffffff");
  licht.addColorStop(0.45, hell ? "#f4f7f9" : "#eef3f7");
  licht.addColorStop(1, hell ? "#a9b8c5" : "#9db0c1");
  for (let i = 0; i < STELLUNGEN; i++) {
    const mx = ((i % SPALTEN) + 0.5) * kante,
      my = (Math.floor(i / SPALTEN) + 0.5) * kante;
    for (const durch of [0, 1])
      for (let k = 0; k < 3; k++) {
        const w = ((i / STELLUNGEN + k) * TAU) / 3;
        x.setTransform(d * Math.cos(w), d * Math.sin(w), -d * Math.sin(w), d * Math.cos(w), mx, my);
        if (!durch) {
          x.shadowColor = hell ? "rgba(24,44,64,.55)" : "rgba(0,8,16,.9)";
          x.shadowBlur = 3 * d;
          x.shadowOffsetY = d;
          x.lineWidth = hell ? 1.7 : 1.5;
          x.lineJoin = "round";
          x.strokeStyle = hell ? "#2f475d" : "#06121e";
          x.stroke(blatt);
          x.shadowColor = "transparent";
          x.shadowBlur = x.shadowOffsetY = 0;
        } else {
          x.fillStyle = licht;
          x.fill(blatt);
          if (R >= 15) {
            x.save();
            x.clip(blatt);
            x.fillStyle = "#d8332c";
            x.fillRect(R * 0.9, -R, R * 0.1, R * 2);
            x.fillRect(R * 0.7, -R, R * 0.1, R * 2);
            x.restore();
          }
        }
      }
    x.setTransform(d, 0, 0, d, mx, my);
    const nr = Math.max(1.5, R * 0.075),
      g = x.createRadialGradient(-nr * 0.35, -nr * 0.4, 0, 0, 0, nr);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(1, "#8fa2b3");
    x.beginPath();
    x.arc(0, 0, nr, 0, TAU);
    x.fillStyle = g;
    x.fill();
    x.lineWidth = 0.7;
    x.strokeStyle = hell ? "#40586e" : "#25394b";
    x.stroke();
  }
  return { c, kante, m };
}

/** Turm mit Schatten, Sockel und Gondel; seite von -1 bis 1 sagt, wohin die Gondel zeigt */
export function turmbild(R: number, seite: number, thema: Thema, dpr: number): Turmbild {
  const hell = thema === "hell",
    d = dpr,
    h = R * 1.62,
    bb = R * 1.5 + 14,
    x = flaeche2d(bb * 2 * d, (h + R * 0.5 + 16) * d),
    c = x.canvas,
    fx = bb,
    fy = h + R * 0.16 + 6;
  x.scale(d, d);
  /* Schatten auf dem Boden, dann der Sockel in der Farbe der Windkraft */
  x.save();
  x.translate(fx, fy);
  x.transform(1, 0, -1.25, 0.34, 0, 0);
  const sg = x.createLinearGradient(0, 0, 0, -h);
  sg.addColorStop(0, hell ? "rgba(30,50,70,.42)" : "rgba(0,0,0,.6)");
  sg.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = sg;
  x.beginPath();
  x.moveTo(-R * 0.08, 0);
  x.lineTo(-R * 0.04, -h);
  x.lineTo(R * 0.04, -h);
  x.lineTo(R * 0.08, 0);
  x.fill();
  x.restore();
  const [r, g, b] = FARBEN[thema].wind;
  x.beginPath();
  x.ellipse(fx, fy, Math.max(3.2, R * 0.24), Math.max(1.5, R * 0.1), 0, 0, TAU);
  x.fillStyle = `rgba(${r},${g},${b},.95)`;
  x.fill();
  x.lineWidth = 1;
  x.strokeStyle = hell ? "rgba(20,60,110,.8)" : "rgba(4,14,26,.9)";
  x.stroke();
  const o = Math.max(0.55, R * 0.032),
    u = Math.max(0.95, R * 0.068),
    turm = new Path2D();
  turm.moveTo(fx - o, fy - h);
  turm.lineTo(fx + o, fy - h);
  turm.lineTo(fx + u, fy);
  turm.quadraticCurveTo(fx, fy + u * 0.7, fx - u, fy);
  turm.closePath();
  x.lineJoin = "round";
  x.lineWidth = hell ? 1.7 : 1.5;
  x.strokeStyle = hell ? "#2f475d" : "#06121e";
  x.shadowColor = hell ? "rgba(24,44,64,.5)" : "rgba(0,8,16,.9)";
  x.shadowBlur = 3 * d;
  x.stroke(turm);
  x.shadowColor = "transparent";
  const tg = x.createLinearGradient(fx - u, 0, fx + u, 0);
  tg.addColorStop(0, "#ffffff");
  tg.addColorStop(0.45, "#eef3f6");
  tg.addColorStop(1, "#8c9fb1");
  x.fillStyle = tg;
  x.fill(turm);
  if (R >= 18) {
    x.save();
    x.clip(turm);
    x.fillStyle = "#d8332c";
    x.fillRect(fx - u, fy - h * 0.42, u * 2, h * 0.045);
    x.restore();
    x.fillStyle = "#4b5f70";
    x.fillRect(fx - R * 0.018, fy - R * 0.1, R * 0.036, R * 0.08);
  }
  /* Gondel zeigt mit dem Wind nach hinten */
  const gl = R * (0.13 + 0.15 * Math.abs(seite)),
    gh = Math.max(1.8, R * 0.12),
    gx = fx + seite * R * 0.1 - gl / 2,
    gy = fy - h - gh / 2,
    gg = x.createLinearGradient(0, gy, 0, gy + gh);
  gg.addColorStop(0, "#ffffff");
  gg.addColorStop(0.5, "#dfe7ed");
  gg.addColorStop(1, "#8598a9");
  x.beginPath();
  x.roundRect(gx, gy, gl, gh, gh * 0.32);
  x.lineWidth = 1.4;
  x.strokeStyle = hell ? "#2f475d" : "#06121e";
  x.stroke();
  x.fillStyle = gg;
  x.fill();
  return { c, fx, fy, h, w: c.width / d, hoch: c.height / d };
}
