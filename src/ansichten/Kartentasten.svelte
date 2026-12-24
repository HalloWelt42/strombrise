<script lang="ts">
  import Symbol from "../bausteine/Symbol.svelte";
  import { zustand } from "../zustand.svelte";

  const SCHRITT = 1.7;
  const voll = $derived(zustand.voll ? "Fenster wieder zeigen" : "Nur die Karte zeigen");
  const zoome = (faktor: number) => zustand.karte?.ansicht.zoome(faktor, true);
</script>

<button type="button" class="taste eckig" id="voll" title={voll} aria-label={voll} aria-pressed={zustand.voll} onclick={() => (zustand.voll = !zustand.voll)}>
  <Symbol code={zustand.voll ? "f78c" : "f31e"} />
</button>
{#if !zustand.handy}
  <button type="button" class="taste eckig ausschnitt" title="Vergrößern" aria-label="Vergrößern" onclick={() => zoome(SCHRITT)}><Symbol code="2b" /></button>
  <button type="button" class="taste eckig ausschnitt" title="Verkleinern" aria-label="Verkleinern" onclick={() => zoome(1 / SCHRITT)}><Symbol code="f068" /></button>
{/if}
<button type="button" class="taste eckig ausschnitt" title="Ganzes Land" aria-label="Ganzes Land" onclick={() => zustand.karte?.ansicht.ganz()}>
  <Symbol code="f066" />
</button>
