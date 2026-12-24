<script lang="ts">
  import Symbol from "../bausteine/Symbol.svelte";
  import Zahl from "../bausteine/Zahl.svelte";
  import Zeichnung from "../bausteine/Zeichnung.svelte";
  import { de, summe } from "../rechnung/zahlen";
  import type { Bauart } from "../typen";
  import { BAUARTEN } from "../wissen/bezeichnungen";
  import { schnitt } from "../wissen/schnitte";
  import { BELEGE, TECHNIK, VERGLEICH, type Beleg, type Vergleich } from "../wissen/technik";
  import { zustand } from "../zustand.svelte";

  const FARBE: Partial<Record<string, string>> = { oel: "gas", muell: "gas", wasser: "bio" };
  const farbe = (art: string) => `var(--k-${FARBE[art] ?? art})`;
  const arten = Object.entries(BAUARTEN) as [Bauart, string][];

  const art = $derived(zustand.bauart);
  const t = $derived(art && TECHNIK[art]);

  /** Alle Anlagen dieser Art auf der Karte und die größte davon */
  const bestand = $derived.by(() => {
    const orte = zustand.daten.festes?.standorte;
    if (!art || !orte) return null;
    const liste = art === "wind" || art === "solar" ? art : ("kraft" as const);
    const meine = orte[liste].flatMap((o, i) => (liste !== "kraft" || o[5] === art ? [{ i, name: o[0], mw: o[3], genau: liste !== "kraft" || !o[6] }] : []));
    const genau = meine.filter((m) => m.genau);
    if (!genau.length) return null;
    const groesste = genau.reduce((a, b) => (b.mw > a.mw ? b : a));
    return { liste, groesste, anzahl: meine.length, gw: summe(meine.map((m) => m.mw)) / 1000 };
  });
  const mehrzahl = $derived(art === "wind" ? "Windparks" : art === "solar" ? "Solarparks" : "Kraftwerke");
  const spanne = (z: Vergleich["l"][number]) => z[4] ?? (z[3] ? `${de(z[2], 0)} bis ${de(z[3], 0)}` : de(z[2], 0));

  let rollfeld: HTMLElement;
  $effect(() => {
    void art;
    rollfeld.scrollTop = 0;
  });
</script>

{#snippet belege(liste: Beleg[])}
  <p class="belege">
    <Symbol code="f02d" />
    {#each liste as b (b)}<a href={BELEGE[b][1]} target="_blank" rel="noopener">{BELEGE[b][0]}</a>{/each}
  </p>
{/snippet}
{#snippet wahltaste(id: Bauart | null, wort: string)}
  <button type="button" class="taste wahltaste" title={wort} aria-label={wort} aria-current={id === art ? "page" : undefined} onclick={() => zustand.oeffne("technik", id)}>
    {#if id}<Zeichnung bauart={id} groesse={26} />{:else}<span class="zeichnung sym"><Symbol code="f080" /></span>{/if}
    <span class="wort">{wort}</span>
  </button>
{/snippet}

<nav class="wahl glas" aria-label="Kraftwerksarten">
  {@render wahltaste(null, "Vergleich")}
  {#each arten as [id, wort] (id)}{@render wahltaste(id, wort)}{/each}
</nav>
<div class="rollfeld" bind:this={rollfeld}>
  <div class="inhalt" style:--art={art ? farbe(art) : undefined}>
    {#if !t || !art}
      <h2 class="gross">Kraftwerke im Vergleich</h2>
      <div class="vergleiche">
        {#each VERGLEICH as v (v.t)}
          <section class="karte glas">
            <h3>{v.t}</h3>
            {#each v.l as z (z[0])}
              <div class="vzeile">
                <span>{z[0]}</span>
                <span class="spanne" style:--a="{(z[2] / v.max) * 100}%" style:--b="{((z[3] ?? z[2]) / v.max) * 100}%" style:--f="var(--k-{z[1]})"></span>
                <b>{spanne(z)}</b><span class="einheit">{v.e === "Stunden" ? "h" : v.e}</span>
              </div>
            {/each}
            <p class="hinweis">{v.hin}</p>
            {@render belege(v.q)}
          </section>
        {/each}
      </div>
    {:else}
      <header class="titelzeile">
        <div>
          <h2 class="gross">{t.titel}</h2>
          <p class="lead">{t.kurz}</p>
        </div>
        {#if bestand}
          {@const { liste, groesste } = bestand}
          <button type="button" class="taste fenster" onclick={() => zustand.aufKarte({ art: liste, i: groesste.i })}>
            <Symbol code="f3c5" /><span><b>{groesste.name}</b>Größte Anlage auf der Karte, {de(groesste.mw, 0)} MW</span>
          </button>
        {/if}
      </header>
      <div class="schirm szene">
        <!-- eslint-disable-next-line svelte/no-at-html-tags: eigene Zeichnung, kein fremder Text -->
        <div class="rolle">{@html schnitt(art, t.titel)}</div>
      </div>
      <ol class="schritte">
        {#each t.schritte as [name, text], i (name)}
          <li><span class="ziffer">{i + 1}</span><b>{name}</b><p>{text}</p></li>
        {/each}
      </ol>
      <div class="kennzahlen">
        {#each t.zahlen as [wert, einheit, text] (text)}
          <div class="glas kennzahl"><Zahl {wert} {einheit} gross /><span>{text}</span></div>
        {/each}
      </div>
      <div class="mehr">
        {#each t.mehr as [titel, text] (titel)}<section><h3>{titel}</h3><p>{text}</p></section>{/each}
      </div>
      {#if bestand}<p class="hinweis">Auf der Karte stehen {de(bestand.anzahl, 0)} {mehrzahl} mit zusammen {de(bestand.gw)} GW.</p>{/if}
      {@render belege(t.q)}
    {/if}
  </div>
</div>
