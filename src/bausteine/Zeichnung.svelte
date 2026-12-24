<script lang="ts">
  /** Zeichnung einer Bauart. Mit wieKarte sieht sie aus wie das Zeichen auf der Karte beim aktuellen Zoom. */
  import { FARBEN } from "../karte/farben";
  import { stempleFluegel } from "../karte/windrad";
  import type { Zeichner } from "../karte/zeichner";
  import type { Bauart } from "../typen";
  import { zustand } from "../zustand.svelte";

  let { bauart, groesse, wieKarte = false }: { bauart: Bauart; groesse: number; wieKarte?: boolean } = $props();
  let leinwand: HTMLCanvasElement;
  const kante = $derived(groesse * 1.2);

  type Malen = (x: CanvasRenderingContext2D, z: Zeichner) => void;

  const windrad: Malen = (x, z) => {
    const R = Math.round(groesse * 0.44);
    const t = z.turm(R, 0.5);
    x.drawImage(t.c, kante / 2 - t.fx, kante - 3 - t.fy, t.w, t.hoch);
    stempleFluegel(x, z.fluegel(R), 5, kante / 2, kante - 3 - t.h);
  };
  const lichtpunkte: Malen = (x, z) => {
    const punkte = [[0.36, 0.4, 0.34], [0.66, 0.56, 0.28], [0.38, 0.74, 0.2]].map((p) => p.map((v) => v * kante)); // prettier-ignore
    x.globalCompositeOperation = z.thema === "hell" ? "multiply" : "lighter";
    for (const [a, b, r] of punkte) x.drawImage(z.licht("wind"), a - r, b - r, r * 2, r * 2);
    x.globalCompositeOperation = "source-over";
    x.fillStyle = `rgb(${FARBEN[z.thema].wind})`;
    for (const [a, b] of punkte) {
      x.beginPath();
      x.arc(a, b, 2.2, 0, Math.PI * 2);
      x.fill();
    }
  };
  const quadrate: Malen = (x, z) => {
    x.fillStyle = `rgb(${FARBEN[z.thema].solar})`;
    for (const [a, b, s] of [[0.3, 0.3, 5], [0.62, 0.44, 7], [0.34, 0.68, 4]]) x.fillRect(a * kante - s / 2, b * kante - s / 2, s, s); // prettier-ignore
  };
  const werk =
    (art: Exclude<Bauart, "wind">): Malen =>
    (x, z) => {
      const q = z.werk(art, groesse);
      x.drawImage(q.c, kante / 2 - q.w / 2, kante - 2 - q.fuss, q.w, q.h);
    };

  function malen(): Malen {
    if (bauart === "wind") return wieKarte && !zustand.nah ? lichtpunkte : windrad;
    return bauart === "solar" && wieKarte ? quadrate : werk(bauart);
  }

  $effect(() => {
    const z = zustand.zeichner;
    leinwand.width = leinwand.height = Math.ceil(kante * z.dpr);
    const x = leinwand.getContext("2d")!;
    x.scale(z.dpr, z.dpr);
    malen()(x, z);
  });
</script>

<canvas class="zeichnung" bind:this={leinwand} style:width="{kante}px" style:height="{kante}px" aria-hidden="true"></canvas>
