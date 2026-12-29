<script lang="ts">
  /** Zeigt an einem Wert, dass er veraltet ist (Uhr) oder dass eine Regelzone darin ersetzt wurde (Kurve). */
  import { veraltet, zeitpunkt } from "../rechnung/strom";
  import { datum, uhrzeit } from "../rechnung/zeit";
  import type { Ersatz } from "../typen";
  import { ersatzhinweis } from "../wissen/bezeichnungen";
  import { zustand } from "../zustand.svelte";
  import Symbol from "./Symbol.svelte";
  let { alter, ersatz }: { alter?: number | null; ersatz?: Ersatz } = $props();
  const zeichen = $derived.by(() => {
    if (zustand.strom && alter != null && veraltet(alter)) {
      const ms = zeitpunkt(zustand.strom, Math.min(zustand.viertel, zustand.jetzt) - alter);
      return { code: "f017", hinweis: `Veraltet, Stand ${datum(ms)} ${uhrzeit(ms)}` };
    }
    return ersatz ? { code: "f201", hinweis: ersatzhinweis(ersatz) } : null;
  });
</script>

{#if zeichen}
  <span class="kennzeichen" class:alt={zeichen.code === "f017"} role="img" title={zeichen.hinweis} aria-label={zeichen.hinweis}>
    <Symbol code={zeichen.code} />
  </span>
{/if}
