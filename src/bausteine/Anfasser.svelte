<script lang="ts">
  /** Schmaler Griff am Rand eines Fensters: schiebt es zur Seite weg und holt es zurück. */
  import { zustand, type Fenster } from "../zustand.svelte";
  import Symbol from "./Symbol.svelte";

  const FENSTER: Record<Fenster, [string, "links" | "rechts" | "unten"]> = {
    seite: ["Werte", "links"],
    zeichen: ["Zeichen", "links"],
    legende: ["Farben", "rechts"],
    zeit: ["Diagramm", "unten"],
  };
  const PFEIL = { links: ["f053", "f054"], rechts: ["f054", "f053"], unten: ["f078", "f077"] };

  let { fenster, gefaltet }: { fenster: Fenster; gefaltet: boolean } = $props();
  const [name, rand] = $derived(FENSTER[fenster]);
  const hinweis = $derived(`${name} ${gefaltet ? "einblenden" : "ausblenden"}`);
</script>

<button
  type="button"
  class="anfasser"
  data-rand={rand}
  title={hinweis}
  aria-label={hinweis}
  aria-expanded={!gefaltet}
  onclick={() => zustand.klappe(fenster, gefaltet)}
>
  <Symbol code={PFEIL[rand][gefaltet ? 1 : 0]} />
</button>
