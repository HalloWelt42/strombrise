<script lang="ts">
  /** Werte für ganz Deutschland zum gewählten Zeitpunkt */
  import Rinne from "../bausteine/Rinne.svelte";
  import Symbol from "../bausteine/Symbol.svelte";
  import Zahl from "../bausteine/Zahl.svelte";
  import Zeile from "../bausteine/Zeile.svelte";
  import { FENSTER, saldo, zeitpunkt, type Mixart } from "../rechnung/strom";
  import { de } from "../rechnung/zahlen";
  import { uhrzeit } from "../rechnung/zeit";
  import { MIX } from "../wissen/bezeichnungen";
  import { zustand } from "../zustand.svelte";

  const s = $derived(zustand.stand);
  const mix = $derived((Object.keys(MIX) as Mixart[]).flatMap((art) => (s?.mix[art] === undefined ? [] : [{ art, gw: s.mix[art] }])));
  const groesster = $derived(Math.max(0.1, ...mix.map((m) => m.gw)));
  const handel = $derived(zustand.strom ? saldo(zustand.strom, zustand.viertel) : 0);
  const g = $derived(zustand.guenstig);
</script>

{#if s && zustand.strom}
  <header class="kopfzeile">
    <h2>Deutschland</h2>
    <span class="art">{s.mess ? "Messwert" : "Prognose"}</span>
  </header>
  <div class="paar">
    <div><small>Erzeugung</small><Zahl wert={de(s.summe)} einheit="GW" gross /></div>
    <div><small>Verbrauch</small><Zahl wert={de(s.last)} einheit="GW" gross /></div>
  </div>
  <div class="mix">
    {#each mix as { art, gw } (art)}
      <div class="mixzeile">
        <span>{MIX[art].name}</span><span class="w">{de(gw)}</span><Rinne anteil={gw / groesster} farbe="var(--k-{art})" />
      </div>
    {/each}
  </div>
  <div class="werte">
    <Zeile name={s.mess ? "Erneuerbar" : "Wind und Solar"} wert={de(s.erneuerbar * 100, 0)} einheit="%" />
    {#if s.mess}
      <Zeile name="CO2, geschätzt" wert={s.co2 === null ? "-" : de(s.co2, 0)} einheit="g/kWh" />
      <Zeile name={handel >= 0 ? "Export" : "Import"} wert={de(Math.abs(handel))} einheit="GW" />
    {/if}
  </div>
  <div class="preis">
    <div><small>Börsenpreis</small><Zahl wert={s.preis === null ? "-" : de(s.preis)} einheit="ct/kWh" gross /></div>
    {#if g}
      <button type="button" class="taste fenster" onclick={() => zustand.springe(g.i)}>
        <Symbol code="f1e6" />
        <span>
          <b>{uhrzeit(zeitpunkt(zustand.strom, g.i))} bis {uhrzeit(zeitpunkt(zustand.strom, g.i + FENSTER))}</b>
          Günstigste 3 Stunden, {de(g.preis)} ct
        </span>
      </button>
    {/if}
  </div>
{:else}
  <header class="kopfzeile"><h2>Deutschland</h2></header>
  <p class="hinweis">Die Stromdaten fehlen gerade.</p>
{/if}
