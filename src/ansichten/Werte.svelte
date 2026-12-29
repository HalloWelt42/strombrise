<script lang="ts">
  /** Werte für ganz Deutschland zum gewählten Zeitpunkt */
  import Kennzeichen from "../bausteine/Kennzeichen.svelte";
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
  const art = $derived(!s?.mess ? "Prognose" : s.ersatz.summe || s.ersatz.last ? "Teils geschätzt" : "Messwert");
  const mix = $derived((Object.keys(MIX) as Mixart[]).flatMap((art) => {
    const gw = s?.mix[art];
    return gw === undefined ? [] : [{ art, gw }];
  }));
  const groesster = $derived(Math.max(0.1, ...mix.map((m) => m.gw ?? 0)));
  const austausch = $derived(zustand.strom && saldo(zustand.strom, zustand.viertel));
  const handel = $derived(austausch?.wert ?? null);
  const g = $derived(zustand.guenstig);
</script>

{#if s && zustand.strom}
  <header class="kopfzeile">
    <h2>Deutschland</h2>
    <span class="art">{art}</span>
  </header>
  <div class="paar">
    <div><small>Erzeugung <Kennzeichen alter={s.alter.summe} ersatz={s.ersatz.summe} /></small><Zahl wert={oderStrich(s.summe)} einheit="GW" gross /></div>
    <div><small>Verbrauch <Kennzeichen alter={s.alter.last} ersatz={s.ersatz.last} /></small><Zahl wert={oderStrich(s.last)} einheit="GW" gross /></div>
  </div>
  <div class="mix">
    {#each mix as { art, gw } (art)}
      <div class="mixzeile">
        <span>{MIX[art].name} <Kennzeichen alter={s.alter[art]} ersatz={s.ersatz[art]} /></span><span class="w">{oderStrich(gw)}</span><Rinne anteil={(gw ?? 0) / groesster} farbe="var(--k-{art})" />
      </div>
    {/each}
  </div>
  <div class="werte">
    <Zeile name={s.mess ? "Erneuerbar" : "Wind und Solar"} wert={oderStrich(s.erneuerbar, 0, 100)} einheit="%" alter={s.alter.summe} ersatz={s.ersatz.summe} />
    {#if s.mess}
      <Zeile name="CO2, geschätzt" wert={oderStrich(s.co2, 0)} einheit="g/kWh" alter={s.alter.summe} ersatz={s.ersatz.summe} />
      <Zeile name={handel === null ? "Export oder Import" : handel >= 0 ? "Export" : "Import"} wert={oderStrich(handel === null ? null : Math.abs(handel))} einheit="GW" alter={austausch?.alter} />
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
