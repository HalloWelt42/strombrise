/** Ordnet die Fenster am großen Bildschirm so, dass keines ein anderes verdeckt, und meldet der Karte den freien Bereich. */
import type { Rand } from "../karte/ansicht";

export interface Teile {
  kopf: HTMLElement;
  seite: HTMLElement;
  zeichen: HTMLElement;
  unten: HTMLElement;
  ebenen: HTMLElement;
  zeit: HTMLElement;
  legende?: HTMLElement;
}
export interface Wunsch {
  zu: ReadonlySet<string>;
  voll: boolean;
  vorn: "seite" | "zeichen";
}
export interface Ordnung {
  rand: Rand;
  /** beide linken Fenster passen nicht übereinander, dieses muss weichen */
  weicht: "seite" | "zeichen" | null;
}

const LUECKE = 8;
/** darunter bleibt für die Karte neben den linken Fenstern kein Platz mehr unter ihnen */
const BREIT_AB = 1250;

/**
 * Gerechnet wird mit den Ruhelagen. Die Fenster schieben sich weich an ihren Platz, gemessene Lagen wären unterwegs falsch.
 */
export function ordne(t: Teile, w: Wunsch): Ordnung {
  const { seite, zeichen, unten, ebenen, zeit, legende } = t;
  const zeitZu = w.voll || w.zu.has("zeit");
  const zeitOben = unten.offsetTop + zeit.offsetTop;
  const weg = zeitZu ? innerHeight - zeitOben : 0;
  const ebenenOben = unten.offsetTop + ebenen.offsetTop + weg;
  const ebenenLinks = unten.offsetLeft + ebenen.offsetLeft;
  unten.style.setProperty("--weg", `${weg}px`);

  /** So tief darf ein Fenster an der Seite reichen: bis zu den Leisten in der Mitte, falls sie dort stehen, sonst bis zum Diagramm. */
  const tief = (links: number, rechts: number) => {
    if (ebenenLinks < rechts + LUECKE && ebenenLinks + ebenen.offsetWidth > links - LUECKE) return ebenenOben;
    return zeitZu ? innerHeight - seite.offsetLeft + LUECKE : zeitOben;
  };
  const ende = tief(zeichen.offsetLeft, zeichen.offsetLeft + zeichen.offsetWidth);
  zeichen.style.bottom = `${innerHeight - ende + LUECKE}px`;
  if (legende) {
    const rechts = innerWidth - seite.offsetLeft;
    legende.style.bottom = `${unten.offsetTop + unten.offsetHeight - tief(rechts - legende.offsetWidth, rechts) + LUECKE}px`;
  }

  const beideOffen = !w.voll && !w.zu.has("seite") && !w.zu.has("zeichen");
  const zuHoch = seite.offsetTop + seite.offsetHeight + zeichen.offsetHeight + LUECKE * 2 > ende;
  const weicht = beideOffen && zuHoch ? (w.vorn === "seite" ? "zeichen" : "seite") : null;
  const linksOffen = !(w.zu.has("seite") && w.zu.has("zeichen"));
  const rand = w.voll
    ? { l: 0, r: 0, o: LUECKE, u: LUECKE }
    : {
        l: innerWidth < BREIT_AB && linksOffen ? seite.offsetLeft + seite.offsetWidth : 0,
        r: 0,
        o: t.kopf.offsetHeight,
        u: innerHeight - ebenenOben,
      };
  return { rand, weicht };
}
