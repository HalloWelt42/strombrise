<script lang="ts">
  import { tick, untrack } from "svelte";
  import Blatt from "./ansichten/Blatt.svelte";
  import Diagramm from "./ansichten/Diagramm.svelte";
  import Ebenen from "./ansichten/Ebenen.svelte";
  import Einzelwert from "./ansichten/Einzelwert.svelte";
  import Kartentasten from "./ansichten/Kartentasten.svelte";
  import Kopf from "./ansichten/Kopf.svelte";
  import Laden from "./ansichten/Laden.svelte";
  import Legende, { eintraege } from "./ansichten/Legende.svelte";
  import Meldungen from "./ansichten/Meldungen.svelte";
  import { ordne } from "./ansichten/ordnung";
  import Quellen from "./ansichten/Quellen.svelte";
  import Technik from "./ansichten/Technik.svelte";
  import Werte from "./ansichten/Werte.svelte";
  import Zeichen from "./ansichten/Zeichen.svelte";
  import Zeitkopf from "./ansichten/Zeitkopf.svelte";
  import Anfasser from "./bausteine/Anfasser.svelte";
  import { Karte } from "./karte/karte";
  import type { Rand } from "./karte/ansicht";
  import { zustand, type Fenster } from "./zustand.svelte";

  const AUSBLENDEN_MS = 600;
  const LUFT_PX = 8;
  /** so lange fährt das Blatt am Telefon hoch, siehe handy.css */
  const BLATT_MS = 320;
  const { daten } = zustand;

  let flaeche: HTMLElement;
  let kopf = $state<HTMLElement>();
  let seite = $state<HTMLElement>();
  let zeichen = $state<HTMLElement>();
  let unten = $state<HTMLElement>();
  let ebenen = $state<HTMLElement>();
  let zeit = $state<HTMLElement>();
  let legende = $state<HTMLElement>();
  let info = $state<HTMLElement>();
  let seitenhoehe = $state(0);

  let weicht = $state<Fenster | null>(null);
  let geladen = $state(false);
  let ladeEnde = $state(false);
  const gefaltet = (f: Fenster) => zustand.voll || zustand.zu.has(f) || weicht === f;
  const falte = (f: Fenster) => (gefaltet(f) ? "ja" : "nein");
  const legendeDa = $derived(eintraege().length > 0);

  void daten.starte();

  /* --- Karte mit Daten versorgen --- */
  $effect(() => {
    const { festes } = daten;
    if (!festes || untrack(() => zustand.karte)) return;
    zustand.karte = new Karte(flaeche, festes, { wahl: (w) => zustand.waehle(w), nah: (n) => (zustand.nah = n) });
  });
  let vorher: { ms: number; aufJetzt: boolean } | null = null;
  $effect(() => {
    if (!daten.strom) return;
    untrack(() => zustand.ordneZeit(vorher));
  });
  $effect(() => {
    vorher = daten.strom ? { ms: zustand.ms, aufJetzt: zustand.viertel === zustand.jetzt } : null;
  });
  $effect(() => zustand.karte?.setze({ strom: daten.strom, feld: daten.feld, bilder: daten.bilder, zeit: zustand.zeit }));
  $effect(() => zustand.karte?.setze({ ebenen: new Set(zustand.ebenen), flaeche: zustand.flaeche, wahl: zustand.wahl }));
  $effect(() => zustand.karte?.setze({ zeichner: zustand.zeichner, dichte: zustand.dichte }));
  $effect(() => {
    if (zustand.karte) zustand.karte.pause = zustand.seite !== null;
  });
  $effect(() => {
    if (!daten.bereit || !zustand.karte) return;
    geladen = true;
    setTimeout(() => (ladeEnde = true), AUSBLENDEN_MS);
  });

  /* --- Farbe, Schrift und Platz --- */
  $effect(() => {
    const w = document.documentElement;
    w.dataset.thema = zustand.thema;
    w.dataset.handy = zustand.handy ? "ja" : "nein";
    w.dataset.voll = zustand.voll ? "ja" : "nein";
    w.style.fontSize = `${zustand.handy ? 100 : zustand.schrift}%`;
  });
  /** Misst, ob die Wörter in die Zeilen passen, sonst bleiben die Symbole. */
  function messe(): void {
    const w = document.documentElement.dataset;
    const lupe = zustand.schrift / 100;
    w.flach = zustand.hoehe / lupe < 900 ? "ja" : "nein";
    w.kopfschmal = zustand.breite / lupe < 960 ? "ja" : "nein";
    w.schmal = "nein";
    if (!zustand.handy && ebenen && unten) w.schmal = ebenen.offsetWidth > unten.clientWidth ? "ja" : "nein";
  }

  function raeume(weich: boolean): void {
    const { karte } = zustand;
    if (!karte) return;
    if (zustand.handy) {
      weicht = null;
      return karte.setzeRand(randAmHandy(), weich);
    }
    if (!kopf || !seite || !zeichen || !unten || !ebenen || !zeit) return;
    const o = ordne({ kopf, seite, zeichen, unten, ebenen, zeit, legende }, zustand);
    weicht = o.weicht;
    karte.setzeRand(o.rand, weich);
  }
  function randAmHandy(): Rand {
    if (zustand.voll || !kopf || !ebenen) return { l: 0, r: 0, o: LUFT_PX, u: LUFT_PX };
    return { l: 0, r: 0, o: kopf.offsetHeight, u: zustand.hoehe - ebenen.getBoundingClientRect().top };
  }
  /** Am Telefon deckt das Blatt den unteren Teil der Karte zu. Eine angetippte Anlage rückt dann darüber. */
  $effect(() => {
    const { wahl, karte, handy, blatt } = zustand;
    if (!handy || !blatt || !wahl || wahl.art === "land" || !karte) return;
    const warten = setTimeout(() => {
      const b = zustand.beschreibe();
      if (b && b.art !== "land") karte.ansicht.holeHervor(b.x, b.y, randAmHandy());
    }, BLATT_MS);
    return () => clearTimeout(warten);
  });
  let schriftDa = $state(false);
  void document.fonts.ready.then(() => (schriftDa = true));
  $effect(() => {
    void [zustand.breite, zustand.hoehe, zustand.schrift, zustand.handy, schriftDa, zustand.karte];
    void tick().then(() => {
      messe();
      raeume(false);
    });
  });
  $effect(() => {
    void [zustand.voll, zustand.zu.size, zustand.vorn, legendeDa, seitenhoehe];
    void tick().then(() => untrack(() => raeume(true)));
  });
  $effect(() => {
    if (zustand.seite) info?.focus({ preventScroll: true });
  });

  function taste(e: KeyboardEvent): void {
    if (e.key !== "Escape") return;
    if (zustand.seite) zustand.oeffne(null);
    else zustand.voll = false;
  }
</script>

<svelte:window onkeydown={taste} />

<main id="karte" aria-label="Karte" bind:this={flaeche}></main>
<header id="kopf" class="glas" bind:this={kopf}><Kopf /></header>
<div id="kartentasten" class="glas" role="group" aria-label="Kartenausschnitt"><Kartentasten /></div>

{#if zustand.handy}
  <div id="unten">
    {#if legendeDa}<div id="legende" class="glas" data-zu={zustand.voll ? "ja" : "nein"}><Legende /></div>{/if}
    <nav id="ebenen" class="glas" aria-label="Ebenen" bind:this={ebenen}><Ebenen /></nav>
    <Blatt />
  </div>
{:else}
  <aside id="seite" class="glas" aria-label="Werte" data-zu={falte("seite")} bind:this={seite} bind:clientHeight={seitenhoehe}>
    <Anfasser fenster="seite" gefaltet={gefaltet("seite")} />
    {#if zustand.wahl}<Einzelwert />{:else}<Werte />{/if}
  </aside>
  <aside id="zeichen" class="glas" aria-label="Zeichen auf der Karte" data-zu={falte("zeichen")} bind:this={zeichen}>
    <Anfasser fenster="zeichen" gefaltet={gefaltet("zeichen")} />
    <Zeichen />
  </aside>
  <div id="unten" bind:this={unten}>
    {#if legendeDa}
      <div id="legende" class="glas" data-zu={falte("legende")} bind:this={legende}>
        <Anfasser fenster="legende" gefaltet={gefaltet("legende")} />
        <Legende />
      </div>
    {/if}
    <nav id="ebenen" class="glas" aria-label="Ebenen" bind:this={ebenen}><Ebenen /></nav>
    <footer id="zeit" class="glas" data-zu={falte("zeit")} bind:this={zeit}>
      <Anfasser fenster="zeit" gefaltet={gefaltet("zeit")} />
      <Zeitkopf />
      <Diagramm />
    </footer>
  </div>
{/if}

<Meldungen />
{#if zustand.seite}
  <section id="info" class:mitwahl={zustand.seite === "technik"} tabindex="-1" aria-label={zustand.seite === "technik" ? "Technik" : "Quellen"} bind:this={info}>
    {#if zustand.seite === "technik"}<Technik />{:else}<Quellen />{/if}
  </section>
{/if}
{#if !ladeEnde}<Laden weg={geladen} />{/if}
