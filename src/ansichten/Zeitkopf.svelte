<script lang="ts">
  import Symbol from "../bausteine/Symbol.svelte";
  import { datum, uhrzeit } from "../rechnung/zeit";
  import { zustand } from "../zustand.svelte";

  const hinweis = $derived(zustand.spielt ? "Anhalten" : "Abspielen");
</script>

<div id="zeitkopf">
  <button
    type="button"
    class="taste haupt"
    id="spiel"
    title={hinweis}
    aria-label={hinweis}
    disabled={!zustand.strom}
    onclick={() => (zustand.spielt ? zustand.halte() : zustand.spiele())}
  >
    <Symbol code={zustand.spielt ? "f04c" : "f04b"} />
  </button>
  <div class="stand"><b id="uhr">{uhrzeit(zustand.ms)}</b><span id="tag">{datum(zustand.ms)}</span></div>
  <button type="button" class="taste" id="jetzt" disabled={Math.abs(zustand.zeit - zustand.jetzt) < 1} onclick={() => zustand.springe(zustand.jetzt)}>
    Jetzt
  </button>
</div>
