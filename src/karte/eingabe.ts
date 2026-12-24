/** Maus, Finger und Mausrad auf der Karte. Meldet nur, was gemeint ist. */
export interface Eingaben {
  schiebe(dx: number, dy: number): void;
  zoome(faktor: number, px: number, py: number, weich?: boolean): void;
  tippe(px: number, py: number): void;
  schwebe(px: number, py: number): void;
  verlasse(): void;
}

/** so weit darf ein Finger wandern, bis aus dem Tippen ein Schieben wird */
const SPIEL_PX = 6;
const DOPPELT_MS = 320;

export function hoereAuf(el: HTMLElement, an: Eingaben): void {
  const finger = new Map<number, [number, number]>();
  let gewandert = 0;
  let abstand = 0;
  let getippt = { ab: 0, x: 0, y: 0 };

  const stelle = (e: MouseEvent): [number, number] => {
    const r = el.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const mitte = () => {
    const p = [...finger.values()];
    return [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2] as const;
  };

  el.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      an.zoome(Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0022)), ...stelle(e));
    },
    { passive: false },
  );
  el.addEventListener("pointerdown", (e) => {
    el.setPointerCapture(e.pointerId);
    finger.set(e.pointerId, stelle(e));
    if (finger.size === 1) gewandert = 0;
    abstand = 0;
  });
  el.addEventListener("pointermove", (e) => {
    const jetzt = stelle(e);
    const vorher = finger.get(e.pointerId);
    if (!vorher) {
      if (e.pointerType === "mouse") an.schwebe(...jetzt);
      return;
    }
    const [mx, my] = finger.size === 2 ? mitte() : [0, 0];
    finger.set(e.pointerId, jetzt);
    const dx = jetzt[0] - vorher[0];
    const dy = jetzt[1] - vorher[1];
    gewandert += Math.abs(dx) + Math.abs(dy);
    if (finger.size === 2) {
      const [a, b] = [...finger.values()];
      const [nx, ny] = mitte();
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (abstand) {
        an.schiebe(nx - mx, ny - my);
        an.zoome(d / abstand, nx, ny);
      }
      abstand = d;
      gewandert = Infinity;
    } else if (gewandert > SPIEL_PX) {
      el.classList.add("zieht");
      an.verlasse();
      an.schiebe(dx, dy);
    }
  });
  const los = (e: PointerEvent) => {
    if (!finger.delete(e.pointerId)) return;
    abstand = 0;
    if (finger.size) return;
    el.classList.remove("zieht");
    if (e.type === "pointercancel" || gewandert > SPIEL_PX) return;
    const [px, py] = stelle(e);
    const doppelt = e.timeStamp - getippt.ab < DOPPELT_MS && Math.hypot(px - getippt.x, py - getippt.y) < 24;
    getippt = { ab: doppelt ? 0 : e.timeStamp, x: px, y: py };
    if (doppelt) an.zoome(2, px, py, true);
    else an.tippe(px, py);
  };
  el.addEventListener("pointerup", los);
  el.addEventListener("pointercancel", los);
  el.addEventListener("pointerleave", () => an.verlasse());
}
