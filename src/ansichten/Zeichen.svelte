<script lang="ts">
  /** Legende der Zeichnungen; zeigt je Zoom dasselbe Zeichen wie die Karte und führt zur Erklärung. */
  import Rinne from "../bausteine/Rinne.svelte";
  import Zeichnung from "../bausteine/Zeichnung.svelte";
  import type { Bauart } from "../typen";
  import { BAUARTEN } from "../wissen/bezeichnungen";
  import { zustand } from "../zustand.svelte";

  const arten = Object.entries(BAUARTEN) as [Bauart, string][];
</script>

<header class="kopfzeile"><h2>Zeichen</h2></header>
<div class="zeichenliste">
  {#each arten as [art, name] (art)}
    <button type="button" class="zeichenzeile" title="So funktioniert {name}" onclick={() => zustand.oeffne("technik", art)}>
      <Zeichnung bauart={art} groesse={24} wieKarte /><span>{name}</span>
    </button>
  {/each}
</div>
<div class="balkenzeile"><Rinne anteil={0.6} farbe="var(--k-gas)" />Auslastung, geschätzt</div>
