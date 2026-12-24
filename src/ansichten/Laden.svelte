<script lang="ts">
  /** Ladebildschirm: jeder Haken steht für eine Quelle, die wirklich geantwortet hat. Deutschland füllt sich mit seinen Windparks. */
  import Rinne from "../bausteine/Rinne.svelte";
  import Symbol from "../bausteine/Symbol.svelte";
  import { FARBEN } from "../karte/farben";
  import type { Festes } from "../typen";
  import { zustand } from "../zustand.svelte";

  const LUFT = 150;
  let { weg }: { weg: boolean } = $props();
  const { daten } = zustand;
  const anteil = $derived(daten.schritte.length ? daten.schritte.reduce((a, s) => a + s.anteil, 0) / daten.schritte.length : 0);

  let gezeigt = $state(0);
  $effect(() => {
    let bild = 0;
    const lauf = () => {
      if (gezeigt < anteil) gezeigt = Math.min(anteil, gezeigt + 0.025);
      bild = requestAnimationFrame(lauf);
    };
    lauf();
    return () => cancelAnimationFrame(bild);
  });

  const umriss = $derived(daten.festes && zeichneUmriss(daten.festes));
  function zeichneUmriss({ grenzen }: Festes) {
    const ringe = grenzen.laender.DE;
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const r of ringe)
      for (let i = 0; i < r.length; i += 2) {
        x0 = Math.min(x0, r[i]);
        x1 = Math.max(x1, r[i]);
        y0 = Math.min(y0, r[i + 1]);
        y1 = Math.max(y1, r[i + 1]);
      }
    const punkte = (r: number[]) => Array.from({ length: r.length / 2 }, (_, i) => `${r[i * 2] - x0},${y1 - r[i * 2 + 1]}`);
    return { pfad: ringe.map((r) => `M${punkte(r).join("L")}Z`).join(""), x0, y1, b: x1 - x0 + 2 * LUFT, h: y1 - y0 + 2 * LUFT };
  }

  const parks = $derived(daten.festes ? [...daten.festes.standorte.wind].sort((a, b) => b[2] - a[2]) : []);
  let lichter: HTMLCanvasElement;
  let gemalt = 0;
  $effect(() => {
    if (!umriss || !parks.length) return;
    const bis = Math.round(parks.length * gezeigt);
    const dpr = zustand.zeichner.dpr;
    const x = lichter.getContext("2d")!;
    if (!gemalt) {
      const r = lichter.getBoundingClientRect();
      lichter.width = r.width * dpr;
      lichter.height = r.height * dpr;
    }
    const k = Math.min(lichter.width / umriss.b, lichter.height / umriss.h);
    const links = (lichter.width - (umriss.b - 2 * LUFT) * k) / 2;
    const oben = (lichter.height - (umriss.h - 2 * LUFT) * k) / 2;
    x.fillStyle = `rgba(${FARBEN[zustand.thema].wind},.6)`;
    for (; gemalt < bis; gemalt++) {
      const [, wx, wy, mw] = parks[gemalt];
      x.beginPath();
      x.arc(links + (wx - umriss.x0) * k, oben + (umriss.y1 - wy) * k, (0.35 + Math.sqrt(mw) * 0.11) * dpr, 0, Math.PI * 2);
      x.fill();
    }
  });
</script>

<div id="laden" class:weg role="status" aria-label="Daten werden geladen">
  <div class="ladebild">
    <canvas id="ladelichter" bind:this={lichter}></canvas>
    {#if umriss}
      <svg viewBox="{-LUFT} {-LUFT} {umriss.b} {umriss.h}" aria-hidden="true">
        <path d={umriss.pfad} class="grundriss" />
        <path d={umriss.pfad} class="umriss" pathLength="100" style:stroke-dashoffset={100 - gezeigt * 100} />
      </svg>
    {/if}
  </div>
  <div class="ladetext glas">
    <h1>Strombrise</h1>
    {#if daten.gescheitert}
      <p>Die Karte ließ sich nicht laden. Vielleicht fehlt gerade die Verbindung ins Netz.</p>
      <button type="button" class="taste" onclick={() => location.reload()}><Symbol code="f2f9" />Noch einmal</button>
    {:else}
      <ul id="ladeliste">
        {#each daten.schritte as s (s.name)}
          <li data-s={s.anteil >= 1 ? "fertig" : "laeuft"}><Symbol code={s.symbol} /><span>{s.name}</span><span class="haken"><Symbol code="f00c" /></span></li>
        {/each}
      </ul>
      <div class="ladefuss"><Rinne anteil={gezeigt} farbe="var(--k-wind)" /><b id="ladeprozent">{Math.round(gezeigt * 100)} %</b></div>
    {/if}
  </div>
</div>
