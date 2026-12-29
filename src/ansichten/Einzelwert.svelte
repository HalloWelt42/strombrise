<script lang="ts">
  /** Eine angetippte Anlage oder ein Nachbarland */
  import Rinne from "../bausteine/Rinne.svelte";
  import Symbol from "../bausteine/Symbol.svelte";
  import Zahl from "../bausteine/Zahl.svelte";
  import Zeile from "../bausteine/Zeile.svelte";
  import { de } from "../rechnung/zahlen";
  import type { Reihe } from "../typen";
  import { BAUARTEN, MIX } from "../wissen/bezeichnungen";
  import { zustand } from "../zustand.svelte";

  const B = 280;
  const H = 70;
  const HERAN = 1.6;

  // Die Karte rechnet die Werte beim Zeichnen; Zeit und Daten stoßen das Lesen neu an.
  let b = $state.raw(zustand.beschreibe());
  $effect(() => {
    void [zustand.viertel, zustand.wahl, zustand.strom, zustand.daten.feld];
    const id = requestAnimationFrame(() => (b = zustand.beschreibe()));
    return () => cancelAnimationFrame(id);
  });

  function verlauf(r: Reihe, ab: number, bis: number): { punkte: string; null0: number } {
    const teil = r.slice(ab, bis + 1);
    const werte = teil.filter((v) => v !== null);
    const oben = Math.max(0.1, ...werte);
    const unten = Math.min(0, ...werte);
    const y = (v: number) => 4 + ((oben - v) / (oben - unten)) * (H - 8);
    return { punkte: teil.flatMap((v, i) => (v === null ? [] : [`${(i / (bis - ab)) * B},${y(v)}`])).join(" "), null0: y(0) };
  }
</script>

{#if b}
  <header class="kopfzeile">
    <h2>{b.name}</h2>
    <button type="button" class="taste eckig" title="Schließen" aria-label="Schließen" onclick={() => zustand.waehle(null)}><Symbol code="f00d" /></button>
  </header>
  {#if b.art === "land"}
    {#if b.gw !== null && zustand.strom}
      {@const v = verlauf(zustand.strom.handel[b.i], zustand.strom.ab, zustand.strom.jetzt)}
      <div class="paar">
        <div><small>{b.gw >= 0 ? "Export" : "Import"}</small><Zahl wert={de(Math.abs(b.gw))} einheit="GW" gross /></div>
      </div>
      <svg viewBox="0 0 {B} {H}" class="verlaufbild" role="img" aria-label="Verlauf der letzten 24 Stunden">
        <line x1="0" x2={B} y1={v.null0} y2={v.null0} class="null" />
        <polyline points={v.punkte} fill="none" stroke-width="2" style:stroke="var(--{b.gw >= 0 ? 'raus' : 'rein'})" />
      </svg>
    {/if}
  {:else}
    <div class="klasse" style:--f="var(--k-{b.klasse})">
      <Symbol code={MIX[b.klasse].symbol} />{BAUARTEN[b.bauart]}{b.see ? " auf See" : ""}
      {#if b.anteil !== null}<span class="art">geschätzt</span>{/if}
    </div>
    {#if b.anteil !== null}
      <div class="paar">
        <div><small>Leistung</small><Zahl wert={de(b.mw * b.anteil, 0)} einheit="MW" gross /></div>
        <div><small>Auslastung</small><Zahl wert={de(b.anteil * 100, 0)} einheit="%" gross /></div>
      </div>
      <Rinne anteil={b.anteil} farbe="var(--k-{b.klasse})" />
    {/if}
    <div class="werte">
      <Zeile name="Installiert" wert={de(b.mw, b.mw < 100 ? 1 : 0)} einheit="MW" />
      {#if b.nurLandkreis}<Zeile name="Lage" wert="nur Landkreis bekannt" />{/if}
      {#if b.anzahl}<Zeile name="Windräder" wert={String(b.anzahl)} />{/if}
      {#if b.wetter}
        <Zeile name="Wind in 120 m" wert={de(b.wetter.wind)} einheit="m/s" />
        <Zeile name="Sonne" wert={de(b.wetter.sonne, 0)} einheit="W/m²" />
        <Zeile name="Temperatur" wert={de(b.wetter.temperatur)} einheit="°C" />
      {/if}
    </div>
    {@const ort = b}
    <button type="button" class="taste fenster" onclick={() => zustand.karte?.ansicht.zu(ort.x, ort.y, Math.max(zustand.karte.ansicht.v.k, HERAN))}>
      <Symbol code="f689" /><span><b>Heranzoomen</b></span>
    </button>
    <button type="button" class="taste fenster" onclick={() => zustand.oeffne("technik", ort.bauart)}>
      <Symbol code="f275" /><span><b>So funktioniert es</b></span>
    </button>
  {/if}
{/if}
