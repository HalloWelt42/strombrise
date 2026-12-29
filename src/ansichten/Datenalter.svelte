<script lang="ts">
  /** Wie alt jeder Datensatz zur aktuellen Uhrzeit ist: Symbol und Stunden, Veraltetes hebt sich ab. */
  import Symbol from "../bausteine/Symbol.svelte";
  import { alterJeSatz, veraltet, zeitpunkt, type Satz } from "../rechnung/strom";
  import { datum, STUNDE, uhrzeit, VIERTEL } from "../rechnung/zeit";
  import { SAETZE } from "../wissen/bezeichnungen";
  import { zustand } from "../zustand.svelte";

  const saetze = $derived.by(() => {
    const s = zustand.strom;
    if (!s) return [];
    const alter = alterJeSatz(s);
    return (Object.keys(SAETZE) as Satz[]).map((id) => {
      const a = alter[id];
      const ms = a === null ? null : zeitpunkt(s, s.jetzt - a);
      return {
        id,
        ...SAETZE[id],
        alt: a === null || veraltet(a),
        stunden: a === null ? "-" : `${Math.floor((a * VIERTEL) / STUNDE)} h`,
        hinweis: `${SAETZE[id].name}: ${ms === null ? "keine Daten" : `Stand ${datum(ms)} ${uhrzeit(ms)}`}`,
      };
    });
  });
</script>

<ul id="datenalter" aria-label="Alter der Daten">
  {#each saetze as { id, symbol, farbe, alt, stunden, hinweis } (id)}
    <li class:alt title={hinweis}>
      <span class="satz" style:color={farbe}><Symbol code={symbol} /></span><span aria-hidden="true">{stunden}</span><span class="nurvorlesen">{hinweis}</span>
    </li>
  {/each}
</ul>
