<script lang="ts">
  import Veraltet from "./Veraltet.svelte";
  import Zahl from "./Zahl.svelte";
  let { name, wert, einheit = "", alter }: { name: string; wert: string; einheit?: string; alter?: number | null } = $props();
</script>

<div class="zeile"><span>{name} <Veraltet {alter} /></span><Zahl {wert} {einheit} /></div>
