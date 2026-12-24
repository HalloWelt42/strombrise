<script lang="ts">
  import Symbol from "../bausteine/Symbol.svelte";
  import type { Quellname } from "../daten.svelte";
  import { FLAECHEN, STROMEBENEN, WETTEREBENEN, type Schalter } from "../wissen/bezeichnungen";
  import { zustand } from "../zustand.svelte";

  const laedt = (id: string) => zustand.daten.laedt.has(id as Quellname) && !(id in zustand.daten.bilder);
</script>

{#snippet taste(s: Schalter<string>, an: boolean, schalten: () => void)}
  <button
    type="button"
    class="taste ebene e-{s.id}"
    class:laedt={an && zustand.daten.bereit && laedt(s.id)}
    title={s.name}
    aria-label={s.name}
    aria-pressed={an}
    onclick={schalten}
  >
    <Symbol code={s.symbol} /><span class="wort">{s.wort}</span>
  </button>
{/snippet}

<div class="gruppe" role="group" aria-label="Strom">
  {#each STROMEBENEN as s (s.id)}{@render taste(s, zustand.ebenen.has(s.id), () => zustand.schalte(s.id))}{/each}
</div>
<div class="gruppe" role="group" aria-label="Wetter">
  {#each WETTEREBENEN as s (s.id)}{@render taste(s, zustand.ebenen.has(s.id), () => zustand.schalte(s.id))}{/each}
</div>
<div class="gruppe" role="group" aria-label="Farbkarte">
  {#each FLAECHEN as s (s.id)}{@render taste(s, zustand.flaeche === s.id, () => zustand.schalteFlaeche(s.id))}{/each}
</div>
