<script lang="ts">
  /** Kleine Uhr an einem Wert, der schon länger nicht mehr erneuert wurde */
  import { veraltet, zeitpunkt } from "../rechnung/strom";
  import { datum, uhrzeit } from "../rechnung/zeit";
  import { zustand } from "../zustand.svelte";
  import Symbol from "./Symbol.svelte";
  let { alter }: { alter: number | null | undefined } = $props();
  const hinweis = $derived.by(() => {
    if (!zustand.strom || alter == null || !veraltet(alter)) return null;
    const ms = zeitpunkt(zustand.strom, Math.min(zustand.viertel, zustand.jetzt) - alter);
    return `Veraltet, Stand ${datum(ms)} ${uhrzeit(ms)}`;
  });
</script>

{#if hinweis}<span class="veraltet" role="img" title={hinweis} aria-label={hinweis}><Symbol code="f017" /></span>{/if}
