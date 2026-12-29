<script lang="ts">
  /** Erzeugung, Verbrauch und Preis über die Zeit. Zugleich der Regler für den Zeitpunkt auf der Karte. */
  import { ersetztAb, erzeugtBis, FENSTER, gemeinsam, zeitpunkt } from "../rechnung/strom";
  import { de, klemme } from "../rechnung/zahlen";
  import { datum, uhrzeit, VIERTEL } from "../rechnung/zeit";
  import type { Reihe, Reihenname, Strom } from "../typen";
  import { zustand } from "../zustand.svelte";
  import Datenalter from "./Datenalter.svelte";

  const LINKS = 58;
  const FUSS = 16;
  const PREISBLOCK = 4;
  const TASTEN: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, PageDown: -4, PageUp: 4 };

  let breite = $state(0);
  let hoehe = $state(0);
  let zieht = false;

  type Schicht = { art: string; werte: number[] };

  /** Kurze Lücken schließt der letzte bekannte Wert, sonst risse die Fläche ein. Wo Messwerte länger fehlen, steht die Prognose. */
  const gefuellt = (r: Reihe) => {
    let letzter = 0;
    return r.map((v) => (letzter = v ?? letzter));
  };

  function schichten(s: Strom): { gemessen: Schicht[]; prognose: Schicht[] } {
    const r = (name: Reihenname) => gefuellt(s.reihen[name]);
    const plus = (a: number[], b: number[]) => a.map((v, i) => v + b[i]);
    const wind = plus(r("p_land"), r("p_see"));
    const solar = r("p_solar");
    const rest = r("p_alles").map((v, i) => Math.max(0, v - wind[i] - solar[i]));
    return {
      gemessen: [
        { art: "kohle", werte: r("kohle") },
        { art: "gas", werte: r("gas") },
        { art: "bio", werte: r("bio") },
        { art: "wind", werte: plus(r("windland"), r("windsee")) },
        { art: "solar", werte: r("solar") },
      ],
      prognose: [
        { art: "rest", werte: rest },
        { art: "wind", werte: wind },
        { art: "solar", werte: solar },
      ],
    };
  }

  const bild = $derived.by(() => {
    const s = zustand.strom;
    if (!s || !breite || !hoehe) return null;
    const { ab: anfang } = s;
    const { gemessen, prognose } = schichten(s);
    const x = (i: number) => LINKS + ((i - anfang) / (s.n - 1 - anfang)) * (breite - LINKS);
    const preisHoehe = Math.round(hoehe * 0.3);
    const unten = hoehe - preisHoehe - 26;
    const gestapelt = (l: Schicht[], ab: number, bis: number) => {
      const summe = new Array<number>(s.n).fill(0);
      return l.map(({ art, werte }) => {
        const boden = [...summe];
        for (let i = ab; i <= bis; i++) summe[i] += werte[i];
        return { art, boden, decke: [...summe], ab, bis };
      });
    };
    const bekannt = erzeugtBis(s);
    const wechsel = klemme(ersetztAb(s), anfang, Math.max(anfang, bekannt));
    const flaechen = [
      ...(bekannt > anfang ? gestapelt(gemessen, anfang, wechsel) : []).map((f) => ({ ...f, klasse: "mess" })),
      ...(bekannt > wechsel ? gestapelt(gemessen, wechsel, bekannt) : []).map((f) => ({ ...f, klasse: "teils" })),
      ...gestapelt(prognose, Math.max(anfang, bekannt), s.n - 1).map((f) => ({ ...f, klasse: "prog" })),
    ];
    const { last, p_last: lastVoraus } = s.reihen;
    const lastBis = Math.max(anfang, gemeinsam([last], s.jetzt));
    const sichtbar = (r: Reihe) => r.slice(anfang).map((v) => v ?? 0);
    const hoechste = Math.max(10, ...flaechen.flatMap((f) => f.decke), ...sichtbar(last), ...sichtbar(lastVoraus)) * 1.06;
    const y = (v: number) => 6 + (1 - v / hoechste) * (unten - 6);
    const p = (i: number, v: number) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`;
    const strecke = (ab: number, bis: number) => Array.from({ length: bis - ab + 1 }, (_, k) => ab + k);
    const linie = (r: Reihe, ab: number) =>
      r
        .map((v, i) => (v === null || i < ab ? "" : p(i, v)))
        .filter(Boolean)
        .join(" ");
    const schritt = y(0) - y(20) < 15 ? 40 : 20;
    const stufen = strecke(1, Math.floor(hoechste / schritt)).map((n) => ({ gw: n * schritt, y: y(n * schritt) }));

    const preise = s.reihen.preis.slice(anfang).filter((v) => v !== null);
    const teuerster = Math.max(...preise, 1);
    const billigster = Math.min(0, ...preise);
    const py = (v: number) => unten + 14 + ((teuerster - v) / (teuerster - billigster)) * (preisHoehe - 6);
    const g = zustand.guenstig;
    const balken = strecke(0, Math.floor((s.n - 1 - anfang) / PREISBLOCK)).flatMap((k) => {
      const i = anfang + k * PREISBLOCK;
      const teil = s.reihen.preis.slice(i, i + PREISBLOCK).filter((v) => v !== null);
      if (!teil.length) return [];
      const m = teil.reduce((a, b) => a + b, 0) / teil.length;
      const mitte = i + PREISBLOCK / 2;
      return {
        x: x(i) + 1,
        b: Math.max(1, Math.min(x(anfang + PREISBLOCK) - x(anfang), breite - x(i)) - 2),
        y: Math.min(py(m), py(0)),
        h: Math.max(1.5, Math.abs(py(m) - py(0))),
        gut: g !== null && mitte >= g.i && mitte < g.i + FENSTER,
      };
    });
    const enge = breite / (((s.n - anfang) * VIERTEL) / 86_400_000) < 240;
    const zeiten = strecke(anfang, s.n - 1).flatMap((i) => {
      const ms = zeitpunkt(s, i);
      const t = uhrzeit(ms);
      const tagesanfang = t === "00:00";
      if (!(enge ? /^(00|12):00$/ : /^(00|06|12|18):00$/).test(t) || x(i) > breite - 30 || x(i) < 10) return [];
      return { x: x(i), wort: tagesanfang ? datum(ms) : t, tagesanfang };
    });
    return {
      x, stufen, balken, zeiten,
      flaechen: flaechen.map(({ art, klasse, boden, decke, ab, bis }) => ({
        art, klasse,
        d: `M${strecke(ab, bis).map((i) => p(i, decke[i])).join("L")}L${strecke(ab, bis).reverse().map((i) => p(i, boden[i])).join("L")}Z`,
      })),
      last: linie(last, anfang),
      lastVoraus: linie(lastVoraus, lastBis),
      jetzt: x(s.jetzt),
      preismarken: [{ y: py(teuerster) + 9, wort: `${de(teuerster, 0)} ct` }, { y: py(0) + 1, wort: "0" }],
    }; // prettier-ignore
  });

  function ziehe(e: PointerEvent): void {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const { ab, n } = zustand.strom ?? { ab: 0, n: 1 };
    zustand.springe(Math.round(ab + klemme((e.clientX - r.left - LINKS) / (r.width - LINKS), 0, 1) * (n - 1 - ab)));
  }
  function taste(e: KeyboardEvent): void {
    const weiter = TASTEN[e.key];
    if (!weiter) return;
    e.preventDefault();
    zustand.springe(zustand.viertel + weiter);
  }
</script>

<div class="schirm">
  <Datenalter />
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div
    id="verlauf"
    role="slider"
    tabindex="0"
    aria-label="Zeitpunkt"
    aria-valuemin={zustand.strom?.ab ?? 0}
    aria-valuemax={(zustand.strom?.n ?? 1) - 1}
    aria-valuenow={zustand.viertel}
    aria-valuetext="{datum(zustand.anzeige)} {uhrzeit(zustand.anzeige)}"
    bind:clientWidth={breite}
    bind:clientHeight={hoehe}
    onpointerdown={(e) => {
      zieht = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      ziehe(e);
    }}
    onpointermove={(e) => zieht && ziehe(e)}
    onpointerup={() => (zieht = false)}
    onpointercancel={() => (zieht = false)}
    onkeydown={taste}
  >
    {#if bild}
      <svg width={breite} height={hoehe} aria-hidden="true">
        {#each bild.stufen as s (s.gw)}<line x1={LINKS} x2={breite} y1={s.y} y2={s.y} class="gitter" />{/each}
        {#each bild.flaechen as f (f.klasse + f.art)}<path d={f.d} class={f.klasse} style:fill="var(--k-{f.art})" />{/each}
        <polyline points={bild.last} class="last" />
        <polyline points={bild.lastVoraus} class="last vor" />
        {#each bild.stufen as s (s.gw)}
          {#if s.y > 14}<text x={LINKS - 8} y={s.y + 5} class="achse" text-anchor="end">{s.gw} GW</text>{/if}
        {/each}
        {#each bild.balken as b (b.x)}<rect x={b.x} y={b.y} width={b.b} height={b.h} class="pb" class:gut={b.gut} />{/each}
        {#each bild.preismarken as m (m.wort)}<text x={LINKS - 8} y={m.y} class="achse" text-anchor="end">{m.wort}</text>{/each}
        {#each bild.zeiten as z (z.x)}
          <line x1={z.x} x2={z.x} y1="0" y2={hoehe - FUSS} class="gitter" class:tag={z.tagesanfang} />
          <text x={z.x} y={hoehe - 3} class="achse" text-anchor="middle">{z.wort}</text>
        {/each}
        <rect x={bild.jetzt} y="0" width={Math.max(0, breite - bild.jetzt)} height={hoehe - FUSS} class="zukunft" />
      </svg>
      <div id="jetztlinie" style:transform="translateX({bild.jetzt}px)"></div>
      <div id="zeiger" style:transform="translateX({bild.x(zustand.zeit)}px)"></div>
    {/if}
  </div>
</div>
