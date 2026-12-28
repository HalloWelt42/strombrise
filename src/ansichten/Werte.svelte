<script lang="ts">
  /** Werte für ganz Deutschland zum gewählten Zeitpunkt */
  import Rinne from "../bausteine/Rinne.svelte";
  import Symbol from "../bausteine/Symbol.svelte";
  import Zahl from "../bausteine/Zahl.svelte";
  import Zeile from "../bausteine/Zeile.svelte";
  import { FENSTER, saldo, zeitpunkt, type Mixart } from "../rechnung/strom";
  import { de, oderStrich } from "../rechnung/zahlen";
  import { uhrzeit } from "../rechnung/zeit";
  import { MIX } from "../wissen/bezeichnungen";
  import { zustand } from "../zustand.svelte";

  const s = $derived(zustand.stand);
  const mix = $derived((Object.keys(MIX) as Mixart[]).flatMap((art) => {
    const gw = s?.mix[art];
    return gw === undefined ? [] : [{ art, gw }];
  }));
  const groesster = $derived(Math.max(0.1, ...mix.map((m) => m.gw ?? 0)));
  const handel = $derived(zustand.strom ? saldo(zustand.strom, zustand.viertel) : null);
  const g = $derived(zustand.guenstig);
</script>

{#if s && zustand.strom}
  <header class="kopfzeile">
    <h2>Deutschland</h2>
    <span class="art">{s.mess ? "Messwert" : "Prognose"}{s.mess && zustand.rueckstand ? `, ${zustand.rueckstand} Std. alt` : ""}</span>
  </header>
  <div class="paar">
    <div><small>Erzeugung</small><Zahl wert={oderStrich(s.summe)} einheit="GW" gross /></div>
    <div><small>Verbrauch</small><Zahl wert={oderStrich(s.last)} einheit="GW" gross /></div>
  </div>
  <div class="mix">
    {#each mix as { art, gw } (art)}
      <div class="mixzeile">
        <span>{MIX[art].name}</span><span class="w">{oderStrich(gw)}</span><Rinne anteil={(gw ?? 0) / groesster} farbe="var(--k-{art})" />
      </div>
    {/each}
  </div>
  <div class="werte">
    <Zeile name={s.mess ? "Erneuerbar" : "Wind und Solar"} wert={oderStrich(s.erneuerbar, 0, 100)} einheit="%" />
    {#if s.mess}
      <Zeile name="CO2, geschätzt" wert={oderStrich(s.co2, 0)} einheit="g/kWh" />
      <Zeile name={handel === null ? "Export oder Import" : handel >= 0 ? "Export" : "Import"} wert={oderStrich(handel === null ? null : Math.abs(handel))} einheit="GW" />
    {/if}
  </div>
  <div class="preis">
    <div><small>Börsenpreis</small><Zahl wert={oderStrich(s.preis)} einheit="ct/kWh" gross /></div>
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
