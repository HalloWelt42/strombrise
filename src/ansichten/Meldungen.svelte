<script lang="ts">
  import Symbol from "../bausteine/Symbol.svelte";
  import { zustand } from "../zustand.svelte";
</script>

<div id="meldungen" role="status">
  {#each zustand.daten.meldungen as m (m.quelle)}
    <div class="glas meldung">
      <Symbol code="f071" /><span>{m.text}</span>
      <button type="button" class="taste eckig" title="Schließen" aria-label="Schließen" onclick={() => zustand.daten.schliesse(m.quelle)}><Symbol code="f00d" /></button>
    </div>
  {/each}
</div>
