<script lang="ts">
  import Symbol from "../bausteine/Symbol.svelte";
  import { GERECHNET, QUELLEN } from "../wissen/quellen";
  import { zustand } from "../zustand.svelte";
</script>

<div class="rollfeld">
  <div class="inhalt schmal">
    <h2 class="gross">Quellen</h2>
    <table class="quelltafel">
      <thead><tr><th>Inhalt</th><th>Quelle</th><th>Lizenz</th><th>Aktualisierung</th></tr></thead>
      {#each QUELLEN as g (g.name)}
        <tbody>
          <tr><th class="gruppenkopf" colspan="4"><Symbol code={g.symbol} /> {g.name}</th></tr>
          {#each g.liste as q (q.was)}
            <tr>
              <td class="was">{q.was}</td>
              <td><a href={q.adresse} target="_blank" rel="noopener">{q.wer}</a></td>
              <td><a href={q.lizenz[1]} target="_blank" rel="noopener">{q.lizenz[0]}</a></td>
              <td>{q.takt}</td>
            </tr>
          {/each}
        </tbody>
      {/each}
    </table>
    <h2>Selbst gerechnet</h2>
    <div class="mehr">
      {#each GERECHNET as [titel, text] (titel)}<section><h3>{titel}</h3><p>{text}</p></section>{/each}
    </div>
    <p class="hinweis">Eine App von HalloWelt42. Es gibt keine Anmeldung, keine Werbung und keine Zählung der Besucher. Einstellungen und geladene Daten bleiben in deinem Browser.</p>
    <div class="seitenende">{#if zustand.handy}<seiten-teilen></seiten-teilen>{/if}<seiten-fuss></seiten-fuss></div>
  </div>
</div>
