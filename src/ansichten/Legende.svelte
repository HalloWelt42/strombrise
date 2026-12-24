<script lang="ts" module>
  import { SKALEN, type Skala, type Skalenname } from "../karte/farben";
  import { blitzbildZu } from "../karte/wetterbild";
  import { zustand } from "../zustand.svelte";

  type Eintrag = { art: "skala"; name: Skalenname; skala: Skala } | { art: "wort"; symbol: string; wort: string };

  function pollen(): Eintrag {
    const { feld } = zustand.daten;
    if (!feld?.hat("p")) return { art: "wort", symbol: "f5bb", wort: "Pollenwerte fehlen gerade" };
    if (feld.hoechstwert("p", zustand.ms) < 1) return { art: "wort", symbol: "f5bb", wort: "Zurzeit keine Pollen" };
    return { art: "skala", name: "pollen", skala: SKALEN.pollen };
  }
  function blitze(): Eintrag {
    const wort = (w: string): Eintrag => ({ art: "wort", symbol: "f0e7", wort: w });
    if (zustand.daten.laedt.has("blitze") && !zustand.daten.bilder.blitze) return wort("Blitze werden geladen");
    if (zustand.daten.fehlt.has("blitze")) return wort("Blitzdaten fehlen gerade");
    const bild = blitzbildZu(zustand.daten.bilder.blitze, zustand.ms);
    if (!bild) return wort("Blitze gibt es für die letzten 2 Stunden");
    return wort(bild.werte.some((w) => w > 0) ? "Blitze in den letzten 5 Minuten" : "Zurzeit keine Blitze");
  }

  /** Was die Farben auf der Karte gerade bedeuten; leer, wenn nichts zu erklären ist */
  export function eintraege(): Eintrag[] {
    const { flaeche, ebenen } = zustand;
    const liste: Eintrag[] = [];
    if (flaeche === "pollen") liste.push(pollen());
    else if (flaeche) liste.push({ art: "skala", name: flaeche, skala: SKALEN[flaeche] });
    if (ebenen.has("regen")) liste.push({ art: "skala", name: "regen", skala: SKALEN.regen });
    if (ebenen.has("blitze")) liste.push(blitze());
    return liste;
  }
</script>

<script lang="ts">
  import Symbol from "../bausteine/Symbol.svelte";

  const verlauf = ({ stufen }: Skala) =>
    `linear-gradient(90deg,${stufen.map(([, r, g, b], i) => `rgb(${r},${g},${b}) ${(i / (stufen.length - 1)) * 100}%`)})`;
</script>

{#each eintraege() as e (e.art === "skala" ? e.name : e.symbol)}
  {#if e.art === "skala"}
    <div class="skala">
      <b>{e.skala.name}, {e.skala.einheit}</b>
      <span class="verlauf" style:background={verlauf(e.skala)}></span>
      <span class="marken">
        {#each e.skala.stufen.filter((_, i) => i % 2 === 0) as [grenze] (grenze)}<span>{String(grenze).replace(".", ",")}</span>{/each}
      </span>
    </div>
  {:else}
    <div class="leer"><Symbol code={e.symbol} />{e.wort}</div>
  {/if}
{/each}
