<script lang="ts">
  /** Telefon: Zeit und wichtigste Werte immer unten, der Rest kommt als Blatt von unten hoch. */
  import Zahl from "../bausteine/Zahl.svelte";
  import { de } from "../rechnung/zahlen";
  import { zustand } from "../zustand.svelte";
  import Diagramm from "./Diagramm.svelte";
  import Einzelwert from "./Einzelwert.svelte";
  import Werte from "./Werte.svelte";
  import Zeichen from "./Zeichen.svelte";
  import Zeitkopf from "./Zeitkopf.svelte";

  const WISCH_PX = 24;
  let beginn: number | null = null;
  let gewischt = false;
  const hinweis = $derived(zustand.blatt ? "Werte ausblenden" : "Werte einblenden");
  const s = $derived(zustand.stand);

  function ziehe(e: PointerEvent): void {
    if (beginn === null || Math.abs(e.clientY - beginn) < WISCH_PX) return;
    zustand.blatt = e.clientY < beginn;
    gewischt = true;
    beginn = null;
  }
  function tippe(): void {
    if (!gewischt) zustand.blatt = !zustand.blatt;
    gewischt = false;
  }
</script>

<section id="blatt" class="glas" data-offen={zustand.blatt ? "ja" : "nein"} aria-label="Werte">
  <div
    class="blattkopf"
    role="presentation"
    onpointerdown={(e) => {
      beginn = e.clientY;
      gewischt = false;
    }}
    onpointermove={ziehe}
    onpointerup={() => (beginn = null)}
    onpointercancel={() => (beginn = null)}
  >
    <button type="button" class="griff" title={hinweis} aria-label={hinweis} aria-expanded={zustand.blatt} onclick={tippe}><span></span></button>
    <div class="blattzeile">
      <Zeitkopf />
      {#if s}
        <div class="kurzwerte">
          <Zahl wert={de(s.summe)} einheit="GW" /><Zahl wert={s.preis === null ? "-" : de(s.preis)} einheit="ct" />
        </div>
      {/if}
    </div>
  </div>
  <div class="blattinhalt" inert={!zustand.blatt}>
    <Diagramm />
    <div class="blattwerte">{#if zustand.wahl}<Einzelwert />{:else}<Werte />{/if}</div>
    <div class="blattzeichen"><Zeichen /></div>
  </div>
</section>
